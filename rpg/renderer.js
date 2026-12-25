/* Realistic Painterly High-Fantasy 2D Side-Scroller Renderer for Physics Daily RPG */
(function () {
  "use strict";

  const BIOME_KEYS = ["meadow", "sky", "snow", "lava", "astral", "fortress"];

  const BIOME_META = {
    meadow: {
      mist: "rgba(214,226,184,0.28)",
      skyFallback: ["#2f5d8a", "#c9b584"],
      stoneTop: "#6d6656",
      stoneMid: "#4d483e",
      stoneDark: "#2f2c26",
      rimMain: "#4d7c34",
      rimHi: "#84a94f",
      rimEdge: "#2d4c1f",
      accent: "#facc15",
      particle: "mote",
      particleColor: "rgba(255,244,196,0.72)",
      sunbeam: true,
      shadowTint: "rgba(28,36,22,0.45)",
      trimStyle: "grass",
      mortar: "rgba(22,20,16,0.55)",
    },
    sky: {
      mist: "rgba(222,238,255,0.34)",
      skyFallback: ["#3b82c4", "#dceeff"],
      stoneTop: "#cbd5e1",
      stoneMid: "#94a3b8",
      stoneDark: "#64748b",
      rimMain: "#e2e8f0",
      rimHi: "#f8fafc",
      rimEdge: "#64748b",
      accent: "#38bdf8",
      particle: "mote",
      particleColor: "rgba(255,255,255,0.75)",
      sunbeam: true,
      shadowTint: "rgba(30,58,95,0.35)",
      trimStyle: "marble",
      mortar: "rgba(71,85,105,0.38)",
    },
    snow: {
      mist: "rgba(196,220,242,0.30)",
      skyFallback: ["#1b3556", "#7cb2d8"],
      stoneTop: "#5a6f86",
      stoneMid: "#3e5166",
      stoneDark: "#243344",
      rimMain: "#d8eaf7",
      rimHi: "#f4faff",
      rimEdge: "#7ea5c4",
      accent: "#67e8f9",
      particle: "snow",
      particleColor: "rgba(240,249,255,0.88)",
      sunbeam: false,
      shadowTint: "rgba(15,30,52,0.48)",
      trimStyle: "snow",
      mortar: "rgba(15,28,44,0.55)",
    },
    lava: {
      mist: "rgba(92,32,20,0.32)",
      skyFallback: ["#2d0c0e", "#9a3412"],
      stoneTop: "#443635",
      stoneMid: "#2b2020",
      stoneDark: "#1a1212",
      rimMain: "#613022",
      rimHi: "#ea580c",
      rimEdge: "#fb923c",
      accent: "#fb923c",
      particle: "ember",
      particleColor: "rgba(255,176,72,0.92)",
      sunbeam: false,
      shadowTint: "rgba(18,6,4,0.62)",
      trimStyle: "magma",
      mortar: "rgba(234,88,12,0.32)",
    },
    astral: {
      mist: "rgba(62,40,104,0.30)",
      skyFallback: ["#161133", "#4c1d95"],
      stoneTop: "#524c6b",
      stoneMid: "#37324b",
      stoneDark: "#211d30",
      rimMain: "#7c6ea3",
      rimHi: "#d4af37",
      rimEdge: "#2e244d",
      accent: "#d8b4fe",
      particle: "star",
      particleColor: "rgba(233,213,255,0.88)",
      sunbeam: false,
      shadowTint: "rgba(14,8,28,0.56)",
      trimStyle: "astral",
      mortar: "rgba(212,175,55,0.28)",
    },
    fortress: {
      mist: "rgba(30,26,40,0.36)",
      skyFallback: ["#11131e", "#3a2b2e"],
      stoneTop: "#3f3c46",
      stoneMid: "#292730",
      stoneDark: "#16151b",
      rimMain: "#5c4a32",
      rimHi: "#f59e0b",
      rimEdge: "#1c1917",
      accent: "#fbbf24",
      particle: "ember",
      particleColor: "rgba(251,191,36,0.88)",
      sunbeam: false,
      shadowTint: "rgba(10,8,14,0.68)",
      trimStyle: "gold",
      mortar: "rgba(245,158,11,0.22)",
    },
  };

  const HERO_IDS = ["novice", "warrior", "mage", "archer", "thief"];
  const NPC_IDS = ["elder", "mentor"];
  const MOB_MAP = {
    slime: "wave",
    mushroom: "mech",
    ghost: "em",
    golem: "golem",
    eye: "quantum",
    boss: "boss",
  };
  const MOB_FILES = ["wave", "mech", "em", "golem", "quantum", "boss"];
  const PET_IDS = ["slime", "apple", "cat", "demon", "owl", "dragon"];

  const imgs = {};
  const loaded = {};
  const loading = {};
  const tileCache = {};
  const propCache = {};

  function loadImg(key, src) {
    if (loaded[key]) return Promise.resolve(imgs[key]);
    if (loading[key]) return loading[key];
    loading[key] = new Promise((resolve) => {
      const im = new Image();
      im.decoding = "async";
      im.onload = () => {
        imgs[key] = im;
        loaded[key] = true;
        resolve(im);
      };
      im.onerror = () => {
        loaded[key] = false;
        resolve(null);
      };
      im.src = src;
    });
    return loading[key];
  }

  function getBiomeKey(vs, setIndex) {
    if (vs === "nat" || vs === "nt") return "fortress";
    if (["ck", "tf", "tcf", "tn1", "tn3"].includes(vs)) return "astral";
    return BIOME_KEYS[((setIndex || 0) % BIOME_KEYS.length + BIOME_KEYS.length) % BIOME_KEYS.length];
  }

  function getHeroSrc(jobId) {
    return `./assets/hero_${HERO_IDS.includes(jobId) ? jobId : "novice"}.webp`;
  }

  function getMobFileKey(monId) {
    return MOB_MAP[monId] || "wave";
  }

  function getMonsterSrc(monId) {
    return `./assets/mob_${getMobFileKey(monId)}.webp`;
  }

  function getBiomeSrc(biomeKey) {
    return `./assets/bg_${BIOME_META[biomeKey] ? biomeKey : "meadow"}.webp`;
  }

  function ensureBiome(biomeKey) {
    const k = BIOME_META[biomeKey] ? biomeKey : "meadow";
    return loadImg(`bg_${k}`, `./assets/bg_${k}.webp`);
  }

  function preload(initialBiomeKey, onProgress) {
    const tasks = [];
    const initBk = BIOME_META[initialBiomeKey] ? initialBiomeKey : "meadow";
    tasks.push([`bg_${initBk}`, `./assets/bg_${initBk}.webp`]);
    HERO_IDS.forEach((id) => tasks.push([`hero_${id}`, `./assets/hero_${id}.webp`]));
    NPC_IDS.forEach((id) => tasks.push([`npc_${id}`, `./assets/npc_${id}.webp`]));
    MOB_FILES.forEach((id) => tasks.push([`mob_${id}`, `./assets/mob_${id}.webp`]));
    PET_IDS.forEach((id) => tasks.push([`pet_${id}`, `./assets/pet_${id}.webp`]));

    let done = 0;
    const total = tasks.length;
    const promise = Promise.all(
      tasks.map(([k, src]) =>
        loadImg(k, src).then((res) => {
          done++;
          if (onProgress) onProgress(done, total);
          return res;
        })
      )
    ).then(() => {
      // Lazy-preload remaining biomes in the background without blocking startup
      BIOME_KEYS.forEach((bk) => {
        if (bk !== initBk) ensureBiome(bk);
      });
      // Optional future drop-in overrides for props
      loadImg("prop_market", "./assets/prop_market.webp");
      loadImg("prop_bounty", "./assets/prop_bounty.webp");
    });
    return promise;
  }

  // Deterministic pseudo-random helper for painterly procedural textures
  function hash(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }

  function getGroundTile(biomeKey) {
    if (tileCache[biomeKey]) return tileCache[biomeKey];
    const m = BIOME_META[biomeKey] || BIOME_META.meadow;
    const W = 256;
    const H = 160;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const g = c.getContext("2d");

    // Deep earth/stone gradient
    const base = g.createLinearGradient(0, 0, 0, H);
    base.addColorStop(0, m.stoneTop);
    base.addColorStop(0.28, m.stoneMid);
    base.addColorStop(1, m.stoneDark);
    g.fillStyle = base;
    g.fillRect(0, 0, W, H);

    // Subtle painterly stone masonry blocks
    const rows = [
      { y: 18, h: 30, bw: 64, off: 0 },
      { y: 48, h: 34, bw: 64, off: 32 },
      { y: 82, h: 36, bw: 64, off: 14 },
      { y: 118, h: 42, bw: 64, off: 44 },
    ];
    rows.forEach((row, ri) => {
      for (let x = -row.bw; x < W + row.bw; x += row.bw) {
        const bx = x + row.off;
        const n = hash(ri * 31 + x * 0.13);
        // Block body shading
        const bg = g.createLinearGradient(0, row.y, 0, row.y + row.h);
        bg.addColorStop(0, `rgba(255,255,255,${0.05 + n * 0.08})`);
        bg.addColorStop(0.55, `rgba(0,0,0,${0.02 + (1 - n) * 0.06})`);
        bg.addColorStop(1, `rgba(0,0,0,${0.22 + (1 - n) * 0.12})`);
        g.fillStyle = bg;
        g.fillRect(bx + 2, row.y + 2, row.bw - 4, row.h - 4);

        // Chiseled top highlight
        g.fillStyle = `rgba(255,255,255,${0.06 + n * 0.06})`;
        g.fillRect(bx + 3, row.y + 2, row.bw - 6, 2);

        // Mortar seam
        g.strokeStyle = m.mortar;
        g.lineWidth = 2;
        g.strokeRect(bx + 1, row.y + 1, row.bw - 2, row.h - 2);
      }
    });

    // Surface noise grain for tactile oil-painting feel
    for (let i = 0; i < 650; i++) {
      const px = hash(i * 3.17) * W;
      const py = 14 + hash(i * 7.91) * (H - 14);
      const r = 1 + hash(i * 1.73) * 2.4;
      g.fillStyle = hash(i * 5.3) > 0.5 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.08)";
      g.fillRect(px, py, r, r * 0.7);
    }

    // Top overhanging rim lip
    const rimGrad = g.createLinearGradient(0, 0, 0, 22);
    rimGrad.addColorStop(0, m.rimHi);
    rimGrad.addColorStop(0.55, m.rimMain);
    rimGrad.addColorStop(1, m.rimEdge);
    g.fillStyle = rimGrad;
    g.fillRect(0, 0, W, 16);

    // Organic lip silhouette (grass tufts / snow drifts / jagged rock / golden cornice)
    g.fillStyle = m.rimMain;
    for (let x = 0; x < W; x += 8) {
      const h = 4 + hash(x * 0.37 + 11) * (m.trimStyle === "grass" || m.trimStyle === "snow" ? 10 : 5);
      g.beginPath();
      g.moveTo(x, 14);
      g.lineTo(x + 4, 14 + h);
      g.lineTo(x + 8, 14);
      g.closePath();
      g.fill();
    }

    // Rim specular & biome accent blades/veins
    if (m.trimStyle === "grass") {
      for (let x = 0; x < W; x += 6) {
        const bh = 4 + hash(x * 1.9) * 8;
        const lean = (hash(x * 2.7) - 0.5) * 6;
        g.strokeStyle = hash(x * 4.1) > 0.45 ? "#8fb359" : "#3f6a28";
        g.lineWidth = 1.6;
        g.beginPath();
        g.moveTo(x, 4);
        g.quadraticCurveTo(x + lean * 0.5, -bh * 0.4, x + lean, -bh + 4);
        g.stroke();
      }
      // Small warm wildflowers
      for (let i = 0; i < 6; i++) {
        const fx = hash(i * 19.3) * W;
        g.fillStyle = i % 2 ? "#fde68a" : "#f8fafc";
        g.beginPath();
        g.arc(fx, 4 + hash(i * 7.1) * 5, 1.8, 0, 6.28);
        g.fill();
      }
    } else if (m.trimStyle === "magma" || m.trimStyle === "gold" || m.trimStyle === "astral") {
      g.strokeStyle = m.rimHi;
      g.lineWidth = 1.8;
      g.globalAlpha = 0.65;
      g.beginPath();
      g.moveTo(0, 15);
      g.lineTo(W, 15);
      g.stroke();
      g.globalAlpha = 1;
      for (let x = 16; x < W; x += 64) {
        g.strokeStyle = m.trimStyle === "magma" ? "#fb923c" : "#d4af37";
        g.lineWidth = 1.5;
        g.globalAlpha = 0.5;
        g.beginPath();
        g.moveTo(x, 22);
        g.lineTo(x + 8, 34);
        g.lineTo(x + 2, 46);
        g.stroke();
      }
      g.globalAlpha = 1;
    }

    // Soft top highlight edge
    g.fillStyle = "rgba(255,255,255,0.22)";
    g.fillRect(0, 0, W, 2);

    tileCache[biomeKey] = c;
    return c;
  }

  function getMarketProp() {
    if (propCache.market) return propCache.market;
    const W = 240;
    const H = 190;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const g = c.getContext("2d");

    // Stone foundation plinth
    const stGrad = g.createLinearGradient(0, H - 22, 0, H);
    stGrad.addColorStop(0, "#6f6a5f");
    stGrad.addColorStop(1, "#33302b");
    g.fillStyle = stGrad;
    g.beginPath();
    g.roundRect(14, H - 20, W - 28, 20, 4);
    g.fill();
    g.strokeStyle = "rgba(0,0,0,0.5)";
    g.lineWidth = 1.5;
    g.stroke();

    // Recessed dark interior behind counter
    g.fillStyle = "#1c1512";
    g.fillRect(30, 68, W - 60, H - 88);
    // Warm interior lantern wash
    const iw = g.createRadialGradient(W / 2, 102, 8, W / 2, 102, 78);
    iw.addColorStop(0, "rgba(251,191,36,0.34)");
    iw.addColorStop(1, "rgba(28,21,18,0)");
    g.fillStyle = iw;
    g.fillRect(30, 68, W - 60, H - 88);

    // Shelves of alchemical potions
    g.fillStyle = "#3f2a1d";
    g.fillRect(42, 106, W - 84, 5);
    const flaskColors = ["#38bdf8", "#f59e0b", "#ef4444", "#a855f7", "#22c55e", "#facc15"];
    flaskColors.forEach((fc, idx) => {
      const fx = 58 + idx * 24;
      g.fillStyle = fc;
      g.globalAlpha = 0.85;
      g.beginPath();
      g.arc(fx, 101, 5, 0, 6.28);
      g.fill();
      g.fillStyle = "#e2e8f0";
      g.fillRect(fx - 1.5, 92, 3, 5);
      g.globalAlpha = 1;
    });

    // Dark oak timber support posts
    const postGrad = g.createLinearGradient(0, 0, 14, 0);
    postGrad.addColorStop(0, "#2c1c12");
    postGrad.addColorStop(0.5, "#5d3d26");
    postGrad.addColorStop(1, "#26180f");
    [26, W - 40].forEach((px) => {
      g.fillStyle = postGrad;
      g.fillRect(px, 50, 14, H - 68);
      g.strokeStyle = "#160d08";
      g.lineWidth = 1.5;
      g.strokeRect(px, 50, 14, H - 68);
      // Wrought iron corner brackets
      g.fillStyle = "#334155";
      g.fillRect(px - 2, 56, 18, 4);
      g.fillRect(px - 2, H - 30, 18, 4);
    });

    // Wooden merchant counter front
    const ctGrad = g.createLinearGradient(0, H - 64, 0, H - 18);
    ctGrad.addColorStop(0, "#6c482c");
    ctGrad.addColorStop(0.3, "#4f331e");
    ctGrad.addColorStop(1, "#2c1c11");
    g.fillStyle = ctGrad;
    g.fillRect(22, H - 62, W - 44, 44);
    g.strokeStyle = "#1e120a";
    g.lineWidth = 2;
    g.strokeRect(22, H - 62, W - 44, 44);
    // Plank lines
    g.strokeStyle = "rgba(0,0,0,0.35)";
    for (let x = 44; x < W - 26; x += 22) {
      g.beginPath();
      g.moveTo(x, H - 62);
      g.lineTo(x, H - 18);
      g.stroke();
    }
    // Countertop lip
    g.fillStyle = "#8a603b";
    g.fillRect(16, H - 67, W - 32, 7);
    g.fillStyle = "rgba(255,235,200,0.22)";
    g.fillRect(16, H - 67, W - 32, 2);

    // Antique brass balance scales & astrolabe on counter
    g.strokeStyle = "#d4af37";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(74, H - 67);
    g.lineTo(74, H - 88);
    g.moveTo(60, H - 83);
    g.lineTo(88, H - 83);
    g.stroke();
    g.fillStyle = "#d4af37";
    g.beginPath();
    g.arc(60, H - 77, 4, 0, Math.PI);
    g.arc(88, H - 77, 4, 0, Math.PI);
    g.fill();
    // Brass astrolabe ring on right side
    g.strokeStyle = "#eab308";
    g.lineWidth = 1.8;
    g.beginPath();
    g.arc(166, H - 79, 10, 0, 6.28);
    g.ellipse(166, H - 79, 10, 4, 0.5, 0, 6.28);
    g.stroke();

    // Draped burgundy-and-cream striped cloth awning
    const stripes = 8;
    const sw = (W - 20) / stripes;
    for (let i = 0; i < stripes; i++) {
      const sx = 10 + i * sw;
      const isBurgundy = i % 2 === 0;
      const ag = g.createLinearGradient(0, 20, 0, 68);
      if (isBurgundy) {
        ag.addColorStop(0, "#7f1d1d");
        ag.addColorStop(0.65, "#991b1b");
        ag.addColorStop(1, "#450a0a");
      } else {
        ag.addColorStop(0, "#f5ead6");
        ag.addColorStop(0.65, "#e2d1b2");
        ag.addColorStop(1, "#bfa67e");
      }
      g.fillStyle = ag;
      g.beginPath();
      g.moveTo(sx + (sx < W / 2 ? 10 : 0), 22);
      g.lineTo(sx + sw - (sx + sw > W / 2 ? 10 : 0), 22);
      g.lineTo(sx + sw, 62);
      g.lineTo(sx, 62);
      g.closePath();
      g.fill();

      // Scalloped drape flap
      g.beginPath();
      g.arc(sx + sw / 2, 62, sw / 2, 0, Math.PI);
      g.fill();
      g.strokeStyle = "rgba(0,0,0,0.35)";
      g.lineWidth = 1;
      g.stroke();
    }

    // Ornate carved timber signboard above awning
    g.fillStyle = "#2b1c12";
    g.beginPath();
    g.roundRect(42, 4, W - 84, 24, 5);
    g.fill();
    g.strokeStyle = "#d4af37";
    g.lineWidth = 2;
    g.stroke();
    g.font = "800 11.5px 'Noto Serif TC', serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#fef08a";
    g.fillText("物 理 商 城", W / 2, 16);

    propCache.market = c;
    return c;
  }

  function getBountyProp() {
    if (propCache.bounty) return propCache.bounty;
    const W = 120;
    const H = 120;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const g = c.getContext("2d");

    // Timber posts
    [16, W - 26].forEach((px) => {
      const pg = g.createLinearGradient(px, 0, px + 10, 0);
      pg.addColorStop(0, "#24160e");
      pg.addColorStop(0.5, "#5c3d26");
      pg.addColorStop(1, "#1e120a");
      g.fillStyle = pg;
      g.fillRect(px, 18, 10, H - 18);
    });

    // Dark weathered plank board
    const bg = g.createLinearGradient(0, 22, 0, 86);
    bg.addColorStop(0, "#4a3222");
    bg.addColorStop(1, "#2a1b12");
    g.fillStyle = bg;
    g.beginPath();
    g.roundRect(10, 22, W - 20, 62, 4);
    g.fill();
    g.strokeStyle = "#180f0a";
    g.lineWidth = 2;
    g.stroke();

    // Small sloped shingled hood roof
    g.fillStyle = "#33221a";
    g.beginPath();
    g.moveTo(4, 24);
    g.lineTo(W / 2, 6);
    g.lineTo(W - 4, 24);
    g.closePath();
    g.fill();
    g.strokeStyle = "#78573a";
    g.lineWidth = 1.5;
    g.stroke();

    // Wrought-iron brackets
    g.fillStyle = "#334155";
    g.fillRect(10, 22, 8, 6);
    g.fillRect(W - 18, 22, 8, 6);

    // Pinned parchment wanted posters with crimson wax seals
    const posters = [
      { x: 18, y: 31, w: 22, h: 30, rot: -0.07 },
      { x: 46, y: 34, w: 26, h: 34, rot: 0.04 },
      { x: 76, y: 30, w: 24, h: 32, rot: -0.05 },
    ];
    posters.forEach((p) => {
      g.save();
      g.translate(p.x + p.w / 2, p.y + p.h / 2);
      g.rotate(p.rot);
      g.fillStyle = "#eadcc0";
      g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      g.strokeStyle = "#8c7250";
      g.lineWidth = 1;
      g.strokeRect(-p.w / 2, -p.h / 2, p.w, p.h);
      // Abstract ink sketch lines
      g.fillStyle = "rgba(45,32,20,0.55)";
      g.fillRect(-p.w / 2 + 4, -p.h / 2 + 6, p.w - 8, 8);
      g.fillRect(-p.w / 2 + 4, -p.h / 2 + 18, p.w - 10, 2);
      g.fillRect(-p.w / 2 + 4, -p.h / 2 + 22, p.w - 8, 2);
      // Crimson wax seal
      g.fillStyle = "#991b1b";
      g.beginPath();
      g.arc(0, -p.h / 2 + 2, 3, 0, 6.28);
      g.fill();
      g.restore();
    });

    // Hanging lantern on right edge
    g.strokeStyle = "#334155";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(W - 8, 26);
    g.lineTo(W - 2, 26);
    g.lineTo(W - 2, 36);
    g.stroke();
    g.fillStyle = "#fde68a";
    g.beginPath();
    g.roundRect(W - 6, 36, 8, 11, 2);
    g.fill();

    propCache.bounty = c;
    return c;
  }

  function drawGroundedSprite(ctx, img, x, footY, targetH, dir, nativeDir, opts) {
    if (!img) return false;
    opts = opts || {};
    const ratio = img.width / img.height;
    const h = targetH;
    const w = h * ratio;
    const sx = (opts.sx || 1) * (dir * nativeDir);
    const sy = opts.sy || 1;
    const rot = opts.rot || 0;
    const bob = opts.bob || 0;
    const alpha = opts.alpha !== undefined ? opts.alpha : 1;

    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(x, footY - bob);
    if (rot) ctx.rotate(rot);
    ctx.scale(sx, sy);
    ctx.drawImage(img, -w / 2, -h, w, h);
    ctx.restore();
    return true;
  }

  function drawContactShadow(ctx, x, groundY, radiusX, radiusY, distAbove, tint) {
    const f = Math.max(0.32, 1 - distAbove / 190);
    ctx.save();
    ctx.fillStyle = tint || "rgba(0,0,0,0.45)";
    ctx.globalAlpha *= f;
    ctx.beginPath();
    ctx.ellipse(x, groundY + 3, radiusX * f, radiusY * f, 0, 0, 6.28);
    ctx.fill();
    ctx.restore();
  }

  function drawNameplate(ctx, text, x, y, borderCol, textCol, bgCol) {
    ctx.save();
    ctx.font = "700 10.5px 'Noto Sans TC', sans-serif";
    const tw = ctx.measureText(text).width + 14;
    ctx.fillStyle = bgCol || "rgba(10,14,26,0.82)";
    ctx.strokeStyle = borderCol || "rgba(212,175,55,0.68)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(x - tw / 2, y - 9, tw, 18, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = textCol || "#fef08a";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  }

  function drawQuestBadge(ctx, symbol, x, y, bg, border, ink) {
    ctx.save();
    const g = ctx.createRadialGradient(x, y - 2, 2, x, y, 16);
    g.addColorStop(0, "rgba(250,204,21,0.42)");
    g.addColorStop(1, "rgba(250,204,21,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 16, 0, 6.28);
    ctx.fill();

    ctx.fillStyle = bg || "#d97706";
    ctx.strokeStyle = border || "#fef08a";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(x - 11, y - 10, 22, 18, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = ink || "#fffbeb";
    ctx.font = "900 11px 'IBM Plex Mono', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(symbol, x, y - 0.5);
    ctx.restore();
  }

  function drawMobPhysicsAura(ctx, mobFileKey, x, midY, sc, T) {
    ctx.save();
    if (mobFileKey === "em") {
      // Crackling cyan Faraday lightning arcs hugging silhouette
      ctx.strokeStyle = "#67e8f9";
      ctx.shadowColor = "#06b6d4";
      ctx.shadowBlur = 10;
      ctx.lineWidth = 1.8;
      for (let i = 0; i < 2; i++) {
        if ((Math.floor(T / 3) + i * 7) % 3 === 0) continue;
        const a0 = T * 0.08 + i * 3.14;
        ctx.beginPath();
        for (let s = 0; s <= 4; s++) {
          const ang = a0 + s * 0.45;
          const r = (28 + (hash(T * 0.5 + s * 11 + i) - 0.5) * 14) * sc;
          const px = x + Math.cos(ang) * r;
          const py = midY + Math.sin(ang) * r * 1.15;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
    } else if (mobFileKey === "golem") {
      // Subtle magnetized golden field ellipse
      ctx.strokeStyle = "rgba(251,191,36,0.48)";
      ctx.lineWidth = 1.8;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.ellipse(x, midY, 44 * sc, 16 * sc, Math.sin(T * 0.03) * 0.14, 0, 6.28);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (mobFileKey === "quantum") {
      // Counter-rotating astral probability orbitals
      ctx.strokeStyle = "rgba(216,180,254,0.62)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(x, midY, 42 * sc, 13 * sc, T * 0.025, 0, 6.28);
      ctx.stroke();
      ctx.strokeStyle = "rgba(250,204,21,0.55)";
      ctx.beginPath();
      ctx.ellipse(x, midY, 42 * sc, 13 * sc, -T * 0.03 + 1.1, 0, 6.28);
      ctx.stroke();
    } else if (mobFileKey === "boss") {
      // Infernal molten aura ring
      const bg = ctx.createRadialGradient(x, midY + 12, 12, x, midY + 12, 76 * sc);
      bg.addColorStop(0, "rgba(249,115,22,0.24)");
      bg.addColorStop(0.6, "rgba(220,38,38,0.12)");
      bg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(x, midY + 12, 76 * sc, 0, 6.28);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawHeroAttackVfx(ctx, jobId, hx, hy, dr, aT, accent) {
    if (aT <= 0.15) return;
    ctx.save();
    ctx.translate(hx, hy - 54);
    ctx.scale(dr, 1);
    ctx.globalAlpha = Math.min(1, aT * 1.15);

    if (jobId === "mage") {
      // Crackling arcane lightning arc
      ctx.strokeStyle = "#e0f2fe";
      ctx.shadowColor = "#38bdf8";
      ctx.shadowBlur = 16;
      ctx.lineWidth = 4 * aT;
      ctx.beginPath();
      ctx.moveTo(18, -14);
      ctx.lineTo(44, -26 + Math.sin(aT * 14) * 6);
      ctx.lineTo(66, -4);
      ctx.lineTo(94, -18 + Math.cos(aT * 12) * 8);
      ctx.stroke();
    } else if (jobId === "archer") {
      // Refracted prism arrow beam
      const bg = ctx.createLinearGradient(12, 0, 112, 0);
      bg.addColorStop(0, "#fef08a");
      bg.addColorStop(0.5, "#5eead4");
      bg.addColorStop(1, "rgba(56,189,248,0)");
      ctx.strokeStyle = bg;
      ctx.lineWidth = 8 * aT;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(12, -4);
      ctx.lineTo(110, -4);
      ctx.stroke();
    } else if (jobId === "thief") {
      // Twin crossed void-glass crescents
      ctx.strokeStyle = "#d8b4fe";
      ctx.shadowColor = "#7c3aed";
      ctx.shadowBlur = 14;
      ctx.lineWidth = 5 * aT;
      ctx.beginPath();
      ctx.arc(28, 0, 42, -0.95, 0.72);
      ctx.stroke();
      ctx.strokeStyle = "#5eead4";
      ctx.beginPath();
      ctx.arc(36, 4, 34, -0.65, 1.05);
      ctx.stroke();
    } else {
      // Heavy steel/gold crescent greatsword slash
      const sg = ctx.createRadialGradient(22, 0, 18, 22, 0, 58);
      sg.addColorStop(0, "rgba(255,255,255,0)");
      sg.addColorStop(0.6, accent || "rgba(254,240,138,0.85)");
      sg.addColorStop(1, "rgba(245,158,11,0)");
      ctx.strokeStyle = sg;
      ctx.lineWidth = 14 * aT;
      ctx.beginPath();
      ctx.arc(16, 2, 48, -1.2, 0.95);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPortal(ctx, x, gy, T) {
    ctx.save();
    ctx.translate(x, gy - 58);

    // Subtle stone dais beneath portal
    ctx.fillStyle = "rgba(15,23,42,0.72)";
    ctx.strokeStyle = "rgba(212,175,55,0.55)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 56, 38, 9, 0, 0, 6.28);
    ctx.fill();
    ctx.stroke();

    // Outer arcane glow
    const pulse = 1 + Math.sin(T * 0.08) * 0.08;
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 58 * pulse);
    g.addColorStop(0, "rgba(224,242,254,0.92)");
    g.addColorStop(0.35, "rgba(56,189,248,0.68)");
    g.addColorStop(0.7, "rgba(124,58,237,0.32)");
    g.addColorStop(1, "rgba(56,189,248,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, 44 * pulse, 60 * pulse, 0, 0, 6.28);
    ctx.fill();

    // Rotating golden rune rings
    ctx.save();
    ctx.rotate(T * 0.02);
    ctx.strokeStyle = "rgba(253,224,71,0.78)";
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.ellipse(0, 0, 30, 44, 0, 0, 6.28);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.rotate(-T * 0.03);
    ctx.strokeStyle = "rgba(125,211,252,0.82)";
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 34, 0, 0, 6.28);
    ctx.stroke();
    ctx.restore();

    // Floating rising sparks
    for (let i = 0; i < 6; i++) {
      const ph = ((T * 0.03 + i * 0.17) % 1);
      const sx = Math.sin(T * 0.07 + i * 2.1) * 18;
      const sy = 44 - ph * 86;
      ctx.globalAlpha = (1 - ph) * 0.85;
      ctx.fillStyle = i % 2 ? "#fef08a" : "#7dd3fc";
      ctx.beginPath();
      ctx.arc(sx, sy, 2.2, 0, 6.28);
      ctx.fill();
    }
    ctx.restore();

    drawNameplate(ctx, "⇄ 傳送陣・換地圖", x, gy - 122, "rgba(125,211,252,0.72)", "#e0f2fe");
  }

  function draw(ctx, st) {
    const {
      VW, VH, WW, gy, cam, T, biomeKey,
      PL, NP, mobs, hr, r, jobInfo, skin,
      amb, pts, cns, dms,
    } = st;
    const bm = BIOME_META[biomeKey] || BIOME_META.meadow;
    ensureBiome(biomeKey);

    ctx.save();
    if (hr.sh > 0) {
      ctx.translate((Math.random() - 0.5) * hr.sh, (Math.random() - 0.5) * hr.sh);
    }

    // 1. Background panorama with smooth 0.28x parallax
    const bgImg = imgs[`bg_${biomeKey}`];
    if (bgImg) {
      const parallax = Math.max(0, Math.min(1, cam / Math.max(1, WW - VW)));
      const bgScale = Math.max((VW * 1.24) / bgImg.width, (VH * 0.96) / bgImg.height);
      const bw = bgImg.width * bgScale;
      const bh = bgImg.height * bgScale;
      const maxShift = Math.max(0, bw - VW);
      const bx = -parallax * maxShift;
      const by = Math.min(0, gy - bh * 0.84);
      ctx.drawImage(bgImg, bx, by, bw, bh);
    } else {
      const sky = ctx.createLinearGradient(0, 0, 0, VH);
      sky.addColorStop(0, bm.skyFallback[0]);
      sky.addColorStop(1, bm.skyFallback[1]);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, VW, VH);
    }

    // Soft volumetric diagonal sunbeams for sunlit biomes
    if (bm.sunbeam) {
      ctx.save();
      const beamAlpha = biomeKey === "meadow" ? 0.11 : 0.08;
      for (let i = 0; i < 3; i++) {
        const bx = ((i * 390 - cam * 0.14 + T * 0.05) % (VW + 420)) - 120;
        const bg = ctx.createLinearGradient(bx, 0, bx + 180, gy);
        bg.addColorStop(0, `rgba(255,244,200,${beamAlpha})`);
        bg.addColorStop(1, "rgba(255,244,200,0)");
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.moveTo(bx, 0);
        ctx.lineTo(bx + 115, 0);
        ctx.lineTo(bx + 310, gy);
        ctx.lineTo(bx + 150, gy);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // Horizon atmospheric mist band for depth separation
    const mist = ctx.createLinearGradient(0, gy - 170, 0, gy + 12);
    mist.addColorStop(0, "rgba(0,0,0,0)");
    mist.addColorStop(1, bm.mist);
    ctx.fillStyle = mist;
    ctx.fillRect(0, gy - 170, VW, 182);

    // Subtle cinematic edge vignette (keeps center crisp)
    const vig = ctx.createRadialGradient(VW / 2, VH * 0.45, Math.min(VW, VH) * 0.32, VW / 2, VH * 0.5, Math.max(VW, VH) * 0.78);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(6,10,20,0.34)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, VW, VH);

    // World space
    ctx.save();
    ctx.translate(-cam, 0);

    // 2. Textured ground terrain
    const tile = getGroundTile(biomeKey);
    const pat = ctx.createPattern(tile, "repeat");
    if (pat) {
      ctx.save();
      ctx.translate(0, gy - 4);
      ctx.fillStyle = pat;
      ctx.fillRect(-160, 0, WW + 320, VH - gy + 64);
      ctx.restore();
    }
    // Deep ambient darkening toward bottom of screen
    const gShade = ctx.createLinearGradient(0, gy + 24, 0, VH);
    gShade.addColorStop(0, "rgba(0,0,0,0)");
    gShade.addColorStop(1, "rgba(6,8,14,0.55)");
    ctx.fillStyle = gShade;
    ctx.fillRect(-160, gy + 24, WW + 320, VH - gy + 20);

    // 3. Textured floating stone platforms with depth drop shadow
    PL.forEach((p) => {
      const py = gy - p[1];
      // Cast shadow on floor/air below
      ctx.save();
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.beginPath();
      ctx.roundRect(p[0] + 6, py + 8, p[2], 24, 6);
      ctx.fill();

      // Platform beveled body clipped to tile pattern
      ctx.beginPath();
      ctx.roundRect(p[0], py, p[2], 26, 6);
      ctx.clip();
      ctx.drawImage(tile, 0, 0, 256, 36, p[0], py, p[2], 32);
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = "rgba(0,0,0,0.58)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(p[0], py, p[2], 26, 6);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(p[0] + 6, py + 1.5);
      ctx.lineTo(p[0] + p[2] - 6, py + 1.5);
      ctx.stroke();
      ctx.restore();
    });

    // 4. Village structures (Market Pavilion & Bounty Board)
    // Merchant Pavilion behind NPC "market" (x=915)
    const mkImg = imgs.prop_market || getMarketProp();
    const mkX = 915;
    drawContactShadow(ctx, mkX, gy, 108, 12, 0, bm.shadowTint);
    if (imgs.prop_market) {
      drawGroundedSprite(ctx, mkImg, mkX, gy + 2, 185, 1, 1);
    } else {
      ctx.drawImage(mkImg, mkX - 118, gy - 186, 236, 188);
    }
    // Warm flickering lantern glow around pavilion
    const lGlow = 0.22 + Math.sin(T * 0.11) * 0.04;
    const mg = ctx.createRadialGradient(mkX, gy - 90, 8, mkX, gy - 90, 125);
    mg.addColorStop(0, `rgba(251,191,36,${lGlow})`);
    mg.addColorStop(1, "rgba(251,191,36,0)");
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(mkX, gy - 90, 125, 0, 6.28);
    ctx.fill();

    // Bounty Notice Board at x=1080
    const btImg = imgs.prop_bounty || getBountyProp();
    const btX = 1080;
    drawContactShadow(ctx, btX, gy, 48, 8, 0, bm.shadowTint);
    if (imgs.prop_bounty) {
      drawGroundedSprite(ctx, btImg, btX, gy + 2, 118, 1, 1);
    } else {
      ctx.drawImage(btImg, btX - 58, gy - 118, 116, 118);
    }
    const bglow = ctx.createRadialGradient(btX + 54, gy - 78, 2, btX + 54, gy - 78, 42);
    bglow.addColorStop(0, `rgba(253,224,71,${0.32 + Math.sin(T * 0.14) * 0.05})`);
    bglow.addColorStop(1, "rgba(253,224,71,0)");
    ctx.fillStyle = bglow;
    ctx.beginPath();
    ctx.arc(btX + 54, gy - 78, 42, 0, 6.28);
    ctx.fill();

    // 5. Arcane Map Portal
    const portalNpc = NP.find((n) => n[0] === "portal");
    if (portalNpc) drawPortal(ctx, portalNpc[1], gy, T);

    // 6. Realistic NPCs & badges
    NP.forEach((n, i) => {
      if (n[0] === "portal") return;
      const ny = gy - n[2];
      const bobBadge = Math.sin(T * 0.08 + i) * 3;
      const breath = 1 + Math.sin(T * 0.05 + i * 1.4) * 0.015;

      if (n[0] === "job") {
        drawContactShadow(ctx, n[1], ny, 24, 6, 0, bm.shadowTint);
        drawGroundedSprite(ctx, imgs.npc_elder, n[1], ny + 2, 102, 1, 1, { sy: breath });
        drawQuestBadge(ctx, n[5], n[1], ny - 118 + bobBadge, "#1d4ed8", "#93c5fd");
        drawNameplate(ctx, n[3], n[1], ny + 14, "rgba(147,197,253,0.7)", "#e0f2fe");
      } else if (n[0] === "quest") {
        drawContactShadow(ctx, n[1], ny, 24, 6, 0, bm.shadowTint);
        drawGroundedSprite(ctx, imgs.npc_mentor, n[1], ny + 2, 102, 1, 1, { sy: breath });
        drawQuestBadge(ctx, n[5], n[1], ny - 118 + bobBadge, "#0f766e", "#5eead4");
        drawNameplate(ctx, n[3], n[1], ny + 14, "rgba(94,234,212,0.7)", "#ccfbf1");
      } else if (n[0] === "bounty") {
        drawQuestBadge(ctx, n[5], n[1], ny - 126 + bobBadge, "#b91c1c", "#fda4af");
        drawNameplate(ctx, n[3], n[1], ny + 14, "rgba(253,164,175,0.75)", "#ffe4e6");
      } else if (n[0] === "market") {
        drawQuestBadge(ctx, n[5], n[1], ny - 196 + bobBadge, "#b45309", "#fde047");
        drawNameplate(ctx, n[3], n[1], ny + 14, "rgba(253,224,71,0.75)", "#fef08a");
      }
    });

    // 7. Realistic Patrolling Monsters (natively facing LEFT)
    mobs.forEach((mb) => {
      if (!mb.al) return;
      const m = mb.mf;
      const mobFileKey = getMobFileKey(m.m[0]);
      const img = imgs[`mob_${mobFileKey}`];
      const sc = m.boss ? 1.0 : 1.0;
      const targetH = m.boss ? 148 : mobFileKey === "quantum" ? 84 : 96;
      const isHover = mobFileKey === "wave" || mobFileKey === "em" || mobFileKey === "quantum" || m.boss;
      const hoverY = isHover ? 12 + Math.sin(T * 0.08 + mb.ph) * 6 : Math.abs(Math.sin(T * 0.14 + mb.ph)) * 3.5;
      const groundY = gy - mb.yo;

      // Ground highlight ring for special mobs (Daily / Bounty / Boss)
      if (mb.day || mb.bnt || m.boss) {
        ctx.save();
        ctx.strokeStyle = mb.bnt ? "rgba(251,113,133,0.85)" : mb.day ? "rgba(253,224,71,0.88)" : "rgba(251,146,60,0.8)";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(mb.x, groundY + 3, (m.boss ? 48 : 32), (m.boss ? 11 : 8), 0, 0, 6.28);
        ctx.stroke();
        ctx.restore();
      }

      drawContactShadow(ctx, mb.x, groundY, m.boss ? 44 : 28, m.boss ? 9 : 6, hoverY, bm.shadowTint);

      // Physics aura behind/around creature
      drawMobPhysicsAura(ctx, mobFileKey, mb.x, groundY - hoverY - targetH * 0.5, sc, T);

      const tilt = isHover ? Math.sin(T * 0.05 + mb.ph) * 0.04 : mb.dr * 0.03;
      drawGroundedSprite(ctx, img, mb.x, groundY + 2, targetH, mb.dr, -1, {
        bob: hoverY,
        rot: tilt,
        sy: 1 + Math.sin(T * 0.07 + mb.ph) * 0.02,
      });

      const lb = `${mb.bnt ? "🎯" : mb.day ? "⭐" : ""}[${mb.q.no.replace(" ", "")}] ${m.dn}`;
      drawNameplate(
        ctx,
        lb,
        mb.x,
        groundY - hoverY - targetH - 12,
        mb.bnt ? "#fb7185" : mb.day ? "#fde047" : "rgba(255,255,255,0.45)",
        mb.bnt ? "#fecdd3" : mb.day ? "#fef08a" : "#f8fafc"
      );
    });

    // 8. Companion Pet Familiar (natively facing RIGHT)
    const petImg = imgs[`pet_${r.pet}`] || imgs.pet_slime;
    const px = hr.x - hr.dr * 48;
    const pHover = 16 + Math.sin(T * 0.1 + 0.5) * 6;
    drawContactShadow(ctx, px, hr.y, 16, 4.5, pHover + (gy - hr.y > 0 ? 10 : 0), bm.shadowTint);
    if (r.pet === "dragon") {
      ctx.save();
      ctx.strokeStyle = "rgba(251,191,36,0.72)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(px, hr.y - pHover - 22, 24, 6, -0.25 + Math.sin(T * 0.05) * 0.1, 0, 6.28);
      ctx.stroke();
      ctx.restore();
    }
    drawGroundedSprite(ctx, petImg, px, hr.y, 48, hr.dr, 1, {
      bob: pHover,
      alpha: r.pet === "cat" ? 0.72 + 0.25 * Math.sin(T * 0.12) : 1,
      rot: Math.sin(T * 0.07) * 0.05,
    });

    // 9. Hero (natively facing RIGHT)
    const heroImg = imgs[`hero_${jobInfo.j.id}`] || imgs.hero_novice;
    const isMoving = Math.abs(hr.vx) > 0.2 && hr.g;
    const hx = hr.x + (hr.aT > 0 ? Math.sin(hr.aT * Math.PI) * 14 * hr.dr : 0);
    const walkBob = isMoving ? Math.abs(Math.sin(T * 0.28)) * 5 : 0;
    const breathSy = isMoving ? 1 : 1 + Math.sin(T * 0.065) * 0.015;
    const heroTilt = isMoving ? hr.dr * 0.045 : hr.aT > 0 ? hr.dr * 0.08 * hr.aT : 0;

    // StarForce rotating ground rune ring
    if (r.starForce > 0) {
      ctx.save();
      ctx.translate(hx, hr.y + 3);
      ctx.scale(1, 0.3);
      ctx.rotate(T * 0.03);
      const rc = r.starForce >= 15 ? "#f59e0b" : r.starForce >= 10 ? "#c084fc" : r.starForce >= 5 ? "#38bdf8" : "#4ade80";
      ctx.strokeStyle = rc;
      ctx.globalAlpha = 0.42 + Math.min(0.4, r.starForce * 0.02);
      ctx.lineWidth = 3.5;
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, 32 + Math.min(14, r.starForce * 0.6), 0, 6.28);
      ctx.stroke();
      ctx.restore();
    }

    drawContactShadow(ctx, hx, gy - (hr.y > gy ? 0 : Math.min(gy - hr.y, 0)), 26, 6.5, Math.max(0, gy - hr.y), bm.shadowTint);
    drawGroundedSprite(ctx, heroImg, hx, hr.y + 2, 108, hr.dr, 1, {
      bob: walkBob,
      sy: breathSy * (hr.g ? 1 : 1.03),
      sx: hr.g ? 1 : 0.97,
      rot: heroTilt,
    });

    // Job-specific realistic attack VFX
    drawHeroAttackVfx(ctx, jobInfo.j.id, hx, hr.y, hr.dr, hr.aT, jobInfo.j.a);

    // Equipped title ribbon above hero
    if (r.equippedTitle) {
      drawNameplate(ctx, `🏅 ${r.equippedTitle}`, hx, hr.y - 126, "#d4af37", "#fef08a", "rgba(15,20,36,0.88)");
    }

    // LEVEL UP! golden pillar of light
    if (hr.lT > 0) {
      const pg = ctx.createLinearGradient(hx - 54, 0, hx + 54, 0);
      pg.addColorStop(0, "rgba(253,224,71,0)");
      pg.addColorStop(0.5, `rgba(253,224,71,${Math.min(1, hr.lT) * 0.55})`);
      pg.addColorStop(1, "rgba(253,224,71,0)");
      ctx.fillStyle = pg;
      ctx.fillRect(hx - 54, 0, 108, hr.y + 6);
      ctx.font = "900 24px 'IBM Plex Mono', monospace";
      ctx.textAlign = "center";
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#78350f";
      ctx.fillStyle = "#fef08a";
      ctx.strokeText("LEVEL UP!", hx, hr.y - 132 - (2 - hr.lT) * 16);
      ctx.fillText("LEVEL UP!", hx, hr.y - 132 - (2 - hr.lT) * 16);
    }

    // 10. Dynamic Biome Atmospheric Particles
    ctx.save();
    amb.forEach((p, idx) => {
      if (bm.particle === "snow") {
        p[0] = (p[0] + Math.sin(T * 0.02 + idx) * 0.6 - 0.3 + WW) % WW;
        p[1] = (p[1] + 0.0014 + (idx % 3) * 0.0004) % 0.85;
      } else if (bm.particle === "ember") {
        p[0] = (p[0] + Math.sin(T * 0.04 + idx) * 0.45 + 0.25 + WW) % WW;
        p[1] = (p[1] - 0.0016 - (idx % 3) * 0.0005 + 0.85) % 0.85;
      } else {
        p[0] = (p[0] + p[2] + WW) % WW;
        p[1] = (p[1] + p[3] + 0.78) % 0.78;
      }
      ctx.fillStyle = bm.particleColor;
      ctx.globalAlpha = bm.particle === "star"
        ? 0.28 + 0.62 * Math.abs(Math.sin(T * 0.04 + p[5]))
        : 0.38 + 0.42 * Math.sin(T * 0.05 + p[5]);
      ctx.beginPath();
      ctx.arc(p[0], p[1] * VH, bm.particle === "snow" ? p[4] * 1.15 : p[4], 0, 6.28);
      ctx.fill();
    });
    ctx.restore();

    // 11. Combat sparks, coins & damage numbers
    for (let i = pts.length - 1; i >= 0; i--) {
      const p = pts[i];
      p[0] += p[2]; p[1] += p[3]; p[3] += 0.12; p[6] -= p[7];
      if (p[6] <= 0) { pts.splice(i, 1); continue; }
      ctx.globalAlpha = p[6];
      ctx.fillStyle = p[5];
      ctx.beginPath();
      ctx.arc(p[0], p[1], p[4], 0, 6.28);
      ctx.fill();
    }
    for (let i = cns.length - 1; i >= 0; i--) {
      const c = cns[i];
      c[0] += c[2]; c[1] += c[3]; c[3] += 0.22;
      if (c[1] > gy - 5) { c[1] = gy - 5; c[3] *= -0.42; c[2] *= 0.82; }
      c[4] -= 0.014;
      if (c[4] <= 0) { cns.splice(i, 1); continue; }
      ctx.globalAlpha = Math.min(1, c[4]);
      ctx.fillStyle = "#facc15";
      ctx.strokeStyle = "#92400e";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(c[0], c[1], 6 * Math.max(0.3, Math.abs(Math.cos(T * 0.22 + c[5]))), 6, 0, 0, 6.28);
      ctx.fill();
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    const rb = ["#ef4444", "#f97316", "#facc15", "#22c55e", "#38bdf8", "#a855f7"];
    for (let i = dms.length - 1; i >= 0; i--) {
      const d = dms[i];
      if (d[5] > 0) { d[5]--; continue; }
      d[2] += d[3]; d[3] *= 0.96; d[6] -= 0.018;
      if (d[6] <= 0) { dms.splice(i, 1); continue; }
      ctx.globalAlpha = Math.min(1, d[6] * 1.4);
      const sz = d[4] ? 32 : 22;
      ctx.font = `900 ${sz}px 'IBM Plex Mono', monospace`;
      ctx.textAlign = "center";
      ctx.lineWidth = d[4] ? 5 : 4;
      ctx.strokeStyle = d[4] ? skin[6] : skin[4];
      ctx.fillStyle = skin[9] ? rb[(d[7] + Math.floor(T / 6)) % 6] : (d[4] ? skin[5] : skin[3]);
      const tx = d[0].toLocaleString();
      ctx.strokeText(tx, d[1], d[2]);
      ctx.fillText(tx, d[1], d[2]);
      if (d[4] && !d[7]) {
        ctx.font = "900 11px 'IBM Plex Mono', monospace";
        ctx.lineWidth = 3;
        ctx.strokeText(skin[7], d[1], d[2] - sz * 0.78);
        ctx.fillStyle = "#fef08a";
        ctx.fillText(skin[7], d[1], d[2] - sz * 0.78);
      }
    }
    ctx.globalAlpha = 1;

    if (hr.bT > 0 && hr.bn) {
      drawNameplate(ctx, `✦ ${hr.bn} ✦`, hx, hr.y - 148, "#d4af37", "#fef08a", "rgba(12,18,34,0.9)");
    }

    ctx.restore();
    ctx.restore();
  }

  window.RpgRenderer = {
    preload,
    ensureBiome,
    getBiomeKey,
    getBiomeSrc,
    getHeroSrc,
    getMonsterSrc,
    getMobFileKey,
    draw,
  };
})();
