#!/usr/bin/env python3
"""Render individual question crops and extract the original PDF text."""
import json, re, pathlib, time, unicodedata, requests, fitz, subprocess, tempfile
ROOT=pathlib.Path(__file__).resolve().parent
html=(ROOT/'index.html').read_text(encoding='utf-8')
papers=json.loads(re.search(r'const papers=(\{.*?\});const questions=',html,re.S).group(1))
qs=json.loads(re.search(r'const questions=(\[.*?\]);const subjects=',html,re.S).group(1))
out=ROOT/'question-images'
out.mkdir(exist_ok=True)
def normalize(s): return unicodedata.normalize('NFKC',s).strip()
def getdoc(url):
    for i in range(3):
        try:
            r=requests.get(url,headers={'User-Agent':'Mozilla/5.0'},timeout=60);r.raise_for_status()
            if not r.content.startswith(b'%PDF'): raise ValueError('not a PDF')
            return fitz.open(stream=r.content,filetype='pdf')
        except Exception:
            if i==2: raise
            time.sleep(2)
def lines(page):
    result=[]
    for b in page.get_text('dict')['blocks']:
        if 'lines' not in b: continue
        for l in b['lines']:
            s=''.join(x['text'] for x in l['spans'])
            result.append((fitz.Rect(l['bbox']),normalize(s)))
    return sorted(result,key=lambda x:(round(x[0].y0,1),x[0].x0))
def markers(page):
    result=[]
    for r,s in lines(page):
        if not (page.rect.width*.075 <= r.x0 <= page.rect.width*.19 and page.rect.height*.07 < r.y0 < page.rect.height*.94):continue
        m=re.match(r'^(\d{1,2})\s*[.．、]\s*',s)
        g=re.match(r'^(\d{1,2})\s*[-–~至－]\s*(\d{1,2})\s*題為題組',s)
        if g:result.append((r.y0,int(g[1]),int(g[2]),'group'))
        elif m and 1<=int(m[1])<=60:result.append((r.y0,int(m[1]),int(m[1]),'q'))
    return result
def text_rect(page,r):
    return page.get_text('text',clip=r,sort=True).strip()
def render(page,start,end,name):
    rect=fitz.Rect(page.rect.width*.085,max(0,start-4),page.rect.width*.925,min(page.rect.height,end+2))
    if rect.height<15:raise ValueError('invalid crop')
    pix=page.get_pixmap(matrix=fitz.Matrix(2.5,2.5),clip=rect,alpha=False)
    path=out/name
    pix.save(path)
    txt=text_rect(page,rect)
    # OCR is reserved for pages whose embedded text layer is absent or corrupt.
    if len(re.findall(r'[\u3400-\u9fff]',txt))<5 or '\ufffd' in txt:
        try:
            txt=subprocess.check_output(['tesseract',str(path),'stdout','-l','chi_tra+eng','--psm','6'],text=True,stderr=subprocess.DEVNULL,timeout=40)
        except Exception:pass
    return txt
manifest={}
for year in sorted({str(q['year']) for q in qs}):
    try:doc=getdoc(papers[year][0])
    except Exception as e:
        print(f'{year}: download failed: {e}');continue
    allmarks=[markers(page) for page in doc]
    for q in (q for q in qs if str(q['year'])==year):
        try:
            n=q['num']; hits=[(pi,y) for pi,marks in enumerate(allmarks) for y,a,b,k in marks if k=='q' and a==n]
            if not hits:raise ValueError('question number not detected')
            pi,y=min(hits,key=lambda h:abs(h[0]-q['page']))
            page=doc[pi];marks=allmarks[pi]
            subsequent=[v for v,a,b,k in marks if v>y+6 and (k=='group' or a>n)]
            end=min(subsequent,default=page.rect.height*.925)
            imgs=[];text=[]
            # Locate a relevant shared passage, including cross-page groups.
            gh=[(j,v,a,b) for j in range(max(0,pi-2),pi+1) for v,a,b,k in allmarks[j] if k=='group' and a<=n<=b and (j<pi or v<y)]
            if gh:
                j,gy,a,b=gh[-1]
                first=[v for v,x,z,k in allmarks[j] if k=='q' and x==a and v>gy]
                endcontext=min(first,default=doc[j].rect.height*.925)
                if endcontext-gy>12:
                    name=f'{q["id"]:02d}-context.png';text.append(render(doc[j],gy,endcontext,name));imgs.append(name)
            name=f'{q["id"]:02d}.png';text.append(render(page,y,end,name));imgs.append(name)
            # Keep source imagery authoritative; extracted text may have layout errors.
            manifest[str(q['id'])]={'images':imgs,'text':'\n\n'.join(text),'year':year,'number':n,'pdfPage':pi+1}
            print(f'{year} #{n}: {imgs}')
        except Exception as e:print(f'{year} #{q["num"]}: {e}')
if not manifest:raise SystemExit('No question crops could be generated; existing site untouched.')
(out/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf-8')
print(f'Generated {len(manifest)}/{len(qs)} question crops.')
