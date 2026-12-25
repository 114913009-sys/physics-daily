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
  const AVATAR_IDS = [0, 1, 2, 3, 4, 5, 6, 7];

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

  function getAvatarSrc(r) {
    if (r && Number.isInteger(r.avatar) && r.avatar >= 0 && r.avatar <= 7) {
      return `./assets/avatar_${r.avatar}.webp`;
    }
    return getHeroSrc(r ? r.job : "novice");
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
    AVATAR_IDS.forEach((id) => tasks.push([`avatar_${id}`, `./assets/avatar_${id}.webp`]));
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
      // Soft cyan sparkles floating gently around Stone Spirit
      for (let i = 0; i < 3; i++) {
        const ang = T * 0.04 + i * 2.09;
        const px = x + Math.cos(ang) * 44 * sc;
        const py = midY + Math.sin(ang) * 28 * sc;
        ctx.globalAlpha = 0.45 + 0.35 * Math.sin(T * 0.1 + i);
        ctx.fillStyle = "#7dd3fc";
        ctx.beginPath();
        ctx.arc(px, py, 3.2, 0, 6.28);
        ctx.fill();
      }
    } else if (mobFileKey === "quantum") {
      // Delicate orbiting stardust rings around Pink Bean
      ctx.strokeStyle = "rgba(216,180,254,0.45)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(x, midY, 46 * sc, 13 * sc, Math.sin(T * 0.025) * 0.25, 0, 6.28);
      ctx.stroke();
    } else if (mobFileKey === "boss") {
      // Royal golden-magenta aura behind King Pink Bean
      const bg = ctx.createRadialGradient(x, midY + 6, 12, x, midY + 6, 78 * sc);
      bg.addColorStop(0, "rgba(253,224,71,0.28)");
      bg.addColorStop(0.55, "rgba(217,70,239,0.16)");
      bg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(x, midY + 6, 78 * sc, 0, 6.28);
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

  function drawGhosts(ctx, ghosts, fallbackHeroImg) {
    if (!ghosts || !ghosts.length) return;
    ctx.save();
    for (let i = 0; i < ghosts.length; i++) {
      const g = ghosts[i];
      const dur = g.dur || 18;
      const ratio = Math.max(0, Math.min(1, g.t / dur));
      const color = g.color || "#c084fc";
      const gx = g.x;
      const gy = g.y;
      const dir = g.dr || 1;
      const img = g.img || fallbackHeroImg;

      ctx.save();
      const aura = ctx.createRadialGradient(gx, gy - 44, 6, gx, gy - 44, 54);
      aura.addColorStop(0, color);
      aura.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalAlpha = ratio * 0.42;
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.ellipse(gx, gy - 42, 34, 52, 0, 0, 6.28);
      ctx.fill();
      ctx.restore();

      if (img) {
        drawGroundedSprite(ctx, img, gx, gy + 2, 88, dir, -1, {
          alpha: ratio * 0.65,
          rot: g.rot || 0,
        });
      }

      ctx.save();
      ctx.globalAlpha = ratio * 0.55;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(gx - dir * 18, gy - 58);
      ctx.lineTo(gx - dir * 40, gy - 58);
      ctx.moveTo(gx - dir * 12, gy - 32);
      ctx.lineTo(gx - dir * 32, gy - 32);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  function hasAnyBuff(sb) {
    if (!sb) return false;
    return !!(
      sb.shred > 0 ||
      sb.freeStep > 0 ||
      sb.expMul > 1 ||
      sb.mesoMul > 1 ||
      sb.critBonus > 0 ||
      sb.ultDiscount > 0 ||
      sb.stepMpBonus > 0 ||
      sb.stepHpBonus > 0 ||
      sb.soloMesoBonus > 0 ||
      sb.escapeMesoBonus > 0
    );
  }

  function drawBuffAura(ctx, hx, hy, T, skillBuff) {
    if (!hasAnyBuff(skillBuff)) return;
    const col = skillBuff.auraColor || "#38bdf8";
    const pulse = 1 + Math.sin(T * 0.14) * 0.08;
    ctx.save();

    // Soft radial aura behind hero
    const g = ctx.createRadialGradient(hx, hy - 44, 8, hx, hy - 44, 62 * pulse);
    g.addColorStop(0, "rgba(255,255,255,0)");
    g.addColorStop(0.55, col + "2a");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(hx, hy - 44, 62 * pulse, 0, 6.28);
    ctx.fill();

    // Ground pulsing ellipse ring
    ctx.save();
    ctx.translate(hx, hy + 2);
    ctx.scale(1, 0.28);
    ctx.strokeStyle = col;
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 38 * pulse, 0, 6.28);
    ctx.stroke();
    ctx.restore();

    // 3 orbiting arcane sparks
    for (let i = 0; i < 3; i++) {
      const ang = T * 0.075 + i * 2.094;
      const sx = hx + Math.cos(ang) * 42;
      const sy = hy - 44 + Math.sin(ang) * 18;
      ctx.fillStyle = i === 0 ? "#ffffff" : col;
      ctx.shadowColor = col;
      ctx.shadowBlur = 10;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(sx, sy, i === 0 ? 3.5 : 2.8, 0, 6.28);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawProjectiles(ctx, projs, T) {
    if (!projs || !projs.length) return;
    ctx.save();
    for (let i = 0; i < projs.length; i++) {
      const pr = projs[i];
      const ang = Math.atan2(pr.vy || 0, pr.vx || pr.dir || 1);

      if (pr.type === "sine_arrow") {
        const dir = pr.dir || (pr.vx >= 0 ? 1 : -1);
        const tailLen = 135;
        const segs = 18;
        const amp = 14;
        const basePh = pr.ph || 0;

        // Outer glowing sinusoidal ribbon
        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.strokeStyle = "rgba(45,212,191,0.78)";
        ctx.shadowColor = "#2dd4bf";
        ctx.shadowBlur = 14;
        ctx.lineWidth = 7;
        ctx.beginPath();
        for (let k = 0; k <= segs; k++) {
          const frac = k / segs;
          const sx = pr.x - dir * frac * tailLen;
          const sy = (pr.baseY !== undefined ? pr.baseY : pr.y) + Math.sin(basePh - frac * 6.8) * amp * (1 - frac * 0.45);
          if (k === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();

        // Inner golden core wave
        ctx.strokeStyle = "#fef08a";
        ctx.shadowColor = "#facc15";
        ctx.shadowBlur = 8;
        ctx.lineWidth = 2.6;
        ctx.stroke();

        // Complementary faint phase wave
        ctx.globalAlpha = 0.45;
        ctx.strokeStyle = "#67e8f9";
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let k = 0; k <= segs; k++) {
          const frac = k / segs;
          const sx = pr.x - dir * frac * tailLen;
          const sy = (pr.baseY !== undefined ? pr.baseY : pr.y) - Math.sin(basePh - frac * 6.8) * amp * 0.65 * (1 - frac * 0.45);
          if (k === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
        ctx.restore();

        // Trailing diffraction sparkles
        for (let k = 1; k <= 4; k++) {
          const spx = pr.x - dir * k * 28 + Math.sin(T * 0.4 + k) * 4;
          const spy = (pr.baseY !== undefined ? pr.baseY : pr.y) + Math.cos(basePh + k * 1.4) * 16;
          ctx.fillStyle = k % 2 ? "#99f6e4" : "#fef08a";
          ctx.globalAlpha = 0.75 - k * 0.14;
          ctx.beginPath();
          ctx.arc(spx, spy, 2.5 - k * 0.3, 0, 6.28);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Sharp prism arrowhead
        ctx.save();
        ctx.translate(pr.x, pr.y);
        ctx.rotate(dir >= 0 ? 0 : Math.PI);
        const pg = ctx.createLinearGradient(-8, 0, 20, 0);
        pg.addColorStop(0, "#2dd4bf");
        pg.addColorStop(0.6, "#fef08a");
        pg.addColorStop(1, "#ffffff");
        ctx.fillStyle = pg;
        ctx.shadowColor = "#5eead4";
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.moveTo(22, 0);
        ctx.lineTo(-8, -10);
        ctx.lineTo(-2, 0);
        ctx.lineTo(-8, 10);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else {
        // slit_arrow — spectral light arrow with transverse interference bands
        const col = pr.color || "#5eead4";
        ctx.save();
        ctx.translate(pr.x, pr.y);
        ctx.rotate(ang);

        const streak = ctx.createLinearGradient(-84, 0, 14, 0);
        streak.addColorStop(0, "rgba(255,255,255,0)");
        streak.addColorStop(0.45, col + "88");
        streak.addColorStop(0.85, col);
        streak.addColorStop(1, "#ffffff");
        ctx.strokeStyle = streak;
        ctx.shadowColor = col;
        ctx.shadowBlur = 12;
        ctx.lineWidth = 4.5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-84, 0);
        ctx.lineTo(14, 0);
        ctx.stroke();

        // Subtle interference cross-bands
        ctx.strokeStyle = "rgba(255,255,255,0.65)";
        ctx.lineWidth = 1.6;
        for (let b = -1; b <= 1; b++) {
          ctx.beginPath();
          ctx.moveTo(-22 + b * 14, -6);
          ctx.lineTo(-22 + b * 14, 6);
          ctx.stroke();
        }

        // Bright arrow tip flare
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.moveTo(20, 0);
        ctx.lineTo(-4, -7);
        ctx.lineTo(0, 0);
        ctx.lineTo(-4, 7);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function drawSkillVfx(ctx, vfx, hr, gy, T) {
    if (!vfx || !vfx.length) return;
    ctx.save();
    for (let i = 0; i < vfx.length; i++) {
      const v = vfx[i];
      const dur = Math.max(1, v.dur || 24);
      const p = Math.max(0, Math.min(1, 1 - v.t / dur));
      const fade = Math.max(0, Math.min(1, v.t / dur));
      const dir = v.dir || 1;
      const vx = v.x;
      const vy = v.y;

      ctx.save();
      if (v.type === "dash_burst") {
        ctx.translate(vx, vy);
        ctx.scale(dir, 1);
        ctx.globalAlpha = fade;
        // Directional sonic wind cones
        for (let r = 0; r < 3; r++) {
          const ox = -r * 28 - p * 40;
          const ry = 24 + r * 12 + p * 14;
          ctx.strokeStyle = r === 0 ? "#e0f2fe" : "#38bdf8";
          ctx.shadowColor = "#38bdf8";
          ctx.shadowBlur = 12;
          ctx.lineWidth = Math.max(1, (5 - r) * fade);
          ctx.beginPath();
          ctx.ellipse(ox, 0, 12 + p * 8, ry, 0, -Math.PI * 0.45, Math.PI * 0.45);
          ctx.stroke();
        }
        // Horizontal speed lines
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = "#bae6fd";
        for (let k = -2; k <= 2; k++) {
          const ly = k * 14;
          ctx.beginPath();
          ctx.moveTo(-10 - p * 20, ly);
          ctx.lineTo(-95 - Math.abs(k) * 18 - p * 45, ly);
          ctx.stroke();
        }
      } else if (v.type === "spring") {
        const stretch = 1 + Math.sin(p * Math.PI) * 0.85;
        const h = 58 * stretch;
        // Expanding ground shock ring
        ctx.save();
        ctx.translate(vx, vy + 2);
        ctx.scale(1, 0.28);
        ctx.globalAlpha = fade * 0.85;
        ctx.strokeStyle = "#4ade80";
        ctx.shadowColor = "#4ade80";
        ctx.shadowBlur = 12;
        ctx.lineWidth = 5 * fade;
        ctx.beginPath();
        ctx.arc(0, 0, 18 + p * 78, 0, 6.28);
        ctx.stroke();
        ctx.restore();

        // Coiled golden-emerald spring zig-zag
        ctx.globalAlpha = fade;
        ctx.strokeStyle = "#fde047";
        ctx.shadowColor = "#4ade80";
        ctx.shadowBlur = 12;
        ctx.lineWidth = 4.2;
        ctx.lineJoin = "round";
        ctx.beginPath();
        const coils = 7;
        for (let k = 0; k <= coils; k++) {
          const cy = vy - (k / coils) * h;
          const cxOff = k === 0 || k === coils ? 0 : (k % 2 ? 18 : -18) * (1 - p * 0.35);
          if (k === 0) ctx.moveTo(vx, cy);
          else ctx.lineTo(vx + cxOff, cy);
        }
        ctx.stroke();
        ctx.strokeStyle = "#4ade80";
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (v.type === "slash_arc") {
        ctx.translate(vx + dir * (22 + p * 44), vy - 6);
        ctx.scale(dir, 1);
        ctx.globalAlpha = Math.min(1, fade * 1.25);

        // Radial heat bloom
        const bloom = ctx.createRadialGradient(34, 0, 10, 34, 0, 165);
        bloom.addColorStop(0, "rgba(251,146,60,0.42)");
        bloom.addColorStop(0.55, "rgba(220,38,38,0.20)");
        bloom.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = bloom;
        ctx.beginPath();
        ctx.arc(34, 0, 165, -1.35, 1.35);
        ctx.fill();

        const rad1 = 122 + p * 46;
        // Outer molten crimson crescent
        ctx.strokeStyle = "#dc2626";
        ctx.shadowColor = "#ea580c";
        ctx.shadowBlur = 24;
        ctx.lineWidth = 28 * fade + 4;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(-8, 4, rad1, -1.28, 1.05);
        ctx.stroke();

        // Mid golden-orange crescent
        ctx.strokeStyle = "#f59e0b";
        ctx.shadowColor = "#fde047";
        ctx.shadowBlur = 18;
        ctx.lineWidth = 14 * fade + 2;
        ctx.beginPath();
        ctx.arc(-2, 4, rad1 + 2, -1.18, 0.96);
        ctx.stroke();

        // Inner white-hot edge
        ctx.strokeStyle = "#fffbeb";
        ctx.lineWidth = 5 * fade + 1;
        ctx.beginPath();
        ctx.arc(3, 4, rad1 + 6, -1.06, 0.85);
        ctx.stroke();

        // Scorched ground crackle sparks
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 2.5 * fade;
        for (let s = 0; s < 5; s++) {
          const sx = 30 + s * 28 + p * 26;
          ctx.beginPath();
          ctx.moveTo(sx, 48);
          ctx.lineTo(sx + 10, 32 - (s % 2) * 14);
          ctx.lineTo(sx + 20, 48);
          ctx.stroke();
        }
      } else if (v.type === "whirlwind") {
        const hx = hr ? hr.x : vx;
        const hy = hr ? hr.y - 42 : vy;
        ctx.translate(hx, hy);
        ctx.globalAlpha = Math.min(1, fade * 1.2);

        // 3 tilted elliptical red-gold vortex rings
        const tilts = [-0.28, 0.05, 0.34];
        const cols = ["#dc2626", "#f59e0b", "#fde047"];
        for (let r = 0; r < 3; r++) {
          ctx.save();
          ctx.rotate(tilts[r] + Math.sin(T * 0.1 + r) * 0.08);
          ctx.strokeStyle = cols[r];
          ctx.shadowColor = cols[r];
          ctx.shadowBlur = 14;
          ctx.lineWidth = (7 - r * 1.4) * fade + 1;
          ctx.beginPath();
          ctx.ellipse(0, (r - 1) * 18, 92 + r * 26 + p * 34, 24 + r * 6, 0, 0, 6.28);
          ctx.stroke();
          ctx.restore();
        }

        // 4 fast-orbiting flame-blade arcs
        for (let b = 0; b < 4; b++) {
          const ang = T * 0.32 + b * (Math.PI / 2);
          ctx.save();
          ctx.scale(1, 0.42);
          ctx.strokeStyle = b % 2 ? "#fef08a" : "#fb923c";
          ctx.shadowColor = "#ea580c";
          ctx.shadowBlur = 16;
          ctx.lineWidth = 10 * fade + 2;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.arc(0, 0, 128 + p * 36, ang, ang + 0.95);
          ctx.stroke();
          ctx.restore();
        }
      } else if (v.type === "gravity_sword") {
        // Ground gravitational singularity ellipse
        ctx.save();
        ctx.translate(vx, vy + 2);
        ctx.scale(1, 0.28);
        const sg = ctx.createRadialGradient(0, 0, 8, 0, 0, 150);
        sg.addColorStop(0, "rgba(127,29,29,0.92)");
        sg.addColorStop(0.5, "rgba(245,158,11,0.55)");
        sg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.globalAlpha = fade;
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(0, 0, 150, 0, 6.28);
        ctx.fill();

        // Crater shock rings
        for (let c = 0; c < 3; c++) {
          const rr = 30 + ((p * 180 + c * 52) % 180);
          ctx.strokeStyle = c === 0 ? "#fef08a" : "#f59e0b";
          ctx.lineWidth = 5 * fade;
          ctx.beginPath();
          ctx.arc(0, 0, rr, 0, 6.28);
          ctx.stroke();
        }
        ctx.restore();

        // Inward pulling gravitational rays
        ctx.save();
        ctx.globalAlpha = fade * 0.78;
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 2;
        for (let k = 0; k < 8; k++) {
          const ang = k * (Math.PI / 4) + p * 1.4;
          const rOut = 155 * (1 - p * 0.45);
          ctx.beginPath();
          ctx.moveTo(vx + Math.cos(ang) * rOut, vy - 12 + Math.sin(ang) * rOut * 0.26);
          ctx.lineTo(vx + Math.cos(ang) * 20, vy - 6);
          ctx.stroke();
        }
        ctx.restore();

        // Huge descending golden-crimson energy greatsword pillar
        const drop = Math.min(1, p / 0.28);
        const bladeBottom = vy - (1 - drop) * 320;
        const bladeTop = bladeBottom - 360;
        ctx.save();
        ctx.globalAlpha = fade;
        const beam = ctx.createLinearGradient(vx - 46, 0, vx + 46, 0);
        beam.addColorStop(0, "rgba(220,38,38,0)");
        beam.addColorStop(0.28, "rgba(245,158,11,0.75)");
        beam.addColorStop(0.5, "#fffbeb");
        beam.addColorStop(0.72, "rgba(245,158,11,0.75)");
        beam.addColorStop(1, "rgba(220,38,38,0)");
        ctx.fillStyle = beam;
        ctx.fillRect(vx - 46, bladeTop, 92, 360);

        // Sword shape silhouette
        ctx.fillStyle = "#fef08a";
        ctx.shadowColor = "#ea580c";
        ctx.shadowBlur = 24;
        ctx.beginPath();
        ctx.moveTo(vx, bladeBottom + 8);
        ctx.lineTo(vx - 20, bladeBottom - 44);
        ctx.lineTo(vx - 16, bladeBottom - 210);
        ctx.lineTo(vx - 54, bladeBottom - 210);
        ctx.lineTo(vx - 54, bladeBottom - 228);
        ctx.lineTo(vx - 8, bladeBottom - 228);
        ctx.lineTo(vx - 8, bladeBottom - 285);
        ctx.lineTo(vx + 8, bladeBottom - 285);
        ctx.lineTo(vx + 8, bladeBottom - 228);
        ctx.lineTo(vx + 54, bladeBottom - 228);
        ctx.lineTo(vx + 54, bladeBottom - 210);
        ctx.lineTo(vx + 16, bladeBottom - 210);
        ctx.lineTo(vx + 20, bladeBottom - 44);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Expanding hemispherical impact dome
        if (p > 0.2) {
          const dp = (p - 0.2) / 0.8;
          ctx.save();
          ctx.globalAlpha = (1 - dp) * 0.85;
          ctx.strokeStyle = "#fb923c";
          ctx.shadowColor = "#fde047";
          ctx.shadowBlur = 18;
          ctx.lineWidth = 8 * (1 - dp) + 2;
          ctx.beginPath();
          ctx.arc(vx, vy + 2, 30 + dp * 155, Math.PI, 0);
          ctx.stroke();
          ctx.restore();
        }
      } else if (v.type === "shockwave") {
        const rad = 28 + p * 212;
        ctx.globalAlpha = fade;
        // Outer indigo ring
        ctx.strokeStyle = "#6366f1";
        ctx.shadowColor = "#38bdf8";
        ctx.shadowBlur = 22;
        ctx.lineWidth = 10 * fade + 2;
        ctx.beginPath();
        ctx.arc(vx, vy, rad, 0, 6.28);
        ctx.stroke();

        // Inner electric cyan ring
        ctx.strokeStyle = "#a5f3fc";
        ctx.lineWidth = 4 * fade + 1;
        ctx.beginPath();
        ctx.arc(vx, vy, Math.max(12, rad * 0.78), 0, 6.28);
        ctx.stroke();

        // 8 jagged static lightning arcs radiating outward
        ctx.strokeStyle = "#e0f2fe";
        ctx.lineWidth = 2.6 * fade + 1;
        for (let k = 0; k < 8; k++) {
          const ang = k * (Math.PI / 4) + p * 0.35;
          ctx.beginPath();
          ctx.moveTo(vx + Math.cos(ang) * 18, vy + Math.sin(ang) * 18);
          for (let s = 1; s <= 4; s++) {
            const rr = 18 + (rad - 18) * (s / 4);
            const jit = (hash(k * 17 + s * 31 + Math.floor(T / 2)) - 0.5) * 0.24;
            ctx.lineTo(vx + Math.cos(ang + jit) * rr, vy + Math.sin(ang + jit) * rr);
          }
          ctx.stroke();
        }
      } else if (v.type === "lightning_bolt") {
        const topY = vy - 420;
        // Brief vertical flash column
        const colG = ctx.createLinearGradient(vx - 36, 0, vx + 36, 0);
        colG.addColorStop(0, "rgba(56,189,248,0)");
        colG.addColorStop(0.5, `rgba(186,230,253,${fade * 0.62})`);
        colG.addColorStop(1, "rgba(56,189,248,0)");
        ctx.fillStyle = colG;
        ctx.fillRect(vx - 36, topY, 72, 424);

        // Main jagged lightning bolt
        const seed = v.seed || (vx * 0.31);
        const ptsB = [];
        const segs = 10;
        for (let s = 0; s <= segs; s++) {
          const frac = s / segs;
          const jx = s === 0 || s === segs ? 0 : (hash(seed + s * 13.7 + Math.floor(T / 2)) - 0.5) * 52;
          ptsB.push([vx + jx, topY + frac * 420]);
        }

        ctx.globalAlpha = Math.min(1, fade * 1.35);
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        // Outer blue glow
        ctx.strokeStyle = "#38bdf8";
        ctx.shadowColor = "#0ea5e9";
        ctx.shadowBlur = 24;
        ctx.lineWidth = 11 * fade + 3;
        ctx.beginPath();
        ptsB.forEach(([px, py], idx) => (idx === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
        ctx.stroke();

        // Blinding white core
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 4 * fade + 1.5;
        ctx.stroke();

        // 2 side forks
        ctx.lineWidth = 2.6 * fade + 1;
        ctx.strokeStyle = "#bae6fd";
        [3, 6].forEach((fi, fIdx) => {
          const [fx, fy] = ptsB[fi];
          const side = fIdx === 0 ? -1 : 1;
          ctx.beginPath();
          ctx.moveTo(fx, fy);
          ctx.lineTo(fx + side * 34, fy + 44);
          ctx.lineTo(fx + side * 58, fy + 96);
          ctx.stroke();
        });

        // Sizzling ground electric ring
        ctx.save();
        ctx.translate(vx, vy + 2);
        ctx.scale(1, 0.28);
        ctx.strokeStyle = "#e0f2fe";
        ctx.lineWidth = 5 * fade;
        ctx.beginPath();
        ctx.arc(0, 0, 20 + p * 68, 0, 6.28);
        ctx.stroke();
        ctx.restore();
      } else if (v.type === "flux_vortex") {
        const hx = hr ? hr.x : vx;
        const hy = hr ? hr.y - 44 : vy;
        ctx.translate(hx, hy);
        ctx.globalAlpha = Math.min(1, fade * 1.25);

        // Expanding outer magnetic pulse ring
        ctx.strokeStyle = "#38bdf8";
        ctx.shadowColor = "#38bdf8";
        ctx.shadowBlur = 18;
        ctx.lineWidth = 5 * fade + 1;
        ctx.beginPath();
        ctx.arc(0, 0, 48 + p * 195, 0, 6.28);
        ctx.stroke();

        // Two intersecting tilted magnetic field ellipses (cyan & gold)
        ctx.save();
        ctx.rotate(0.45 + T * 0.04);
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 6 * fade + 1.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, 120 + p * 30, 38 + p * 10, 0, 0, 6.28);
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.rotate(-0.45 - T * 0.04);
        ctx.strokeStyle = "#facc15";
        ctx.shadowColor = "#f59e0b";
        ctx.shadowBlur = 16;
        ctx.lineWidth = 5.5 * fade + 1.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, 118 + p * 28, 36 + p * 10, 0, 0, 6.28);
        ctx.stroke();
        ctx.restore();

        // 6 fast-orbiting plasma nodes
        for (let k = 0; k < 6; k++) {
          const ang = T * 0.24 + k * (Math.PI / 3);
          const tilt = k % 2 ? 0.45 : -0.45;
          const rx = Math.cos(ang) * (120 + p * 26);
          const ry = Math.sin(ang) * (38 + p * 10);
          const nx = rx * Math.cos(tilt) - ry * Math.sin(tilt);
          const ny = rx * Math.sin(tilt) + ry * Math.cos(tilt);
          ctx.fillStyle = k % 2 ? "#fef08a" : "#e0f2fe";
          ctx.beginPath();
          ctx.arc(nx, ny, 5.5 * fade + 1.5, 0, 6.28);
          ctx.fill();
        }
      } else if (v.type === "laser_beam") {
        const len = v.len || 650;
        const bw = 38 * Math.sin(Math.min(1, p * 4) * (Math.PI / 2)) * (0.4 + 0.6 * fade);
        const endX = vx + dir * len;

        ctx.globalAlpha = Math.min(1, fade * 1.3);
        // Chromatic magenta-emerald outer aura
        ctx.strokeStyle = "rgba(45,212,191,0.52)";
        ctx.shadowColor = "#2dd4bf";
        ctx.shadowBlur = 28;
        ctx.lineWidth = bw * 1.45 + 6;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(vx, vy);
        ctx.lineTo(endX, vy);
        ctx.stroke();

        // Secondary magenta chromatic halo
        ctx.strokeStyle = "rgba(244,114,182,0.42)";
        ctx.lineWidth = bw * 0.95 + 4;
        ctx.beginPath();
        ctx.moveTo(vx, vy - 2);
        ctx.lineTo(endX, vy + 2);
        ctx.stroke();

        // Blinding white inner core
        ctx.strokeStyle = "#ffffff";
        ctx.shadowColor = "#99f6e4";
        ctx.shadowBlur = 14;
        ctx.lineWidth = bw * 0.42 + 3;
        ctx.beginPath();
        ctx.moveTo(vx, vy);
        ctx.lineTo(endX, vy);
        ctx.stroke();

        // Origin charging flare
        const fg = ctx.createRadialGradient(vx, vy, 2, vx, vy, 46 * fade + 18);
        fg.addColorStop(0, "#ffffff");
        fg.addColorStop(0.45, "#5eead4");
        fg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(vx, vy, 46 * fade + 18, 0, 6.28);
        ctx.fill();

        // 4 glowing elliptical diffraction rings spaced along the beam
        for (let k = 1; k <= 4; k++) {
          const rx = vx + dir * (k * 135 + p * 40);
          ctx.strokeStyle = k % 2 ? "#fef08a" : "#99f6e4";
          ctx.lineWidth = 3 * fade + 1;
          ctx.beginPath();
          ctx.ellipse(rx, vy, 9, 24 + k * 4 + p * 12, 0, 0, 6.28);
          ctx.stroke();
        }
      } else if (v.type === "shadow_cross") {
        ctx.globalAlpha = Math.min(1, fade * 1.3);
        // Pulsing Schrödinger wave-packet ring
        ctx.strokeStyle = "#c084fc";
        ctx.shadowColor = "#7c3aed";
        ctx.shadowBlur = 20;
        ctx.lineWidth = 4 * fade + 1;
        ctx.setLineDash([10, 7]);
        ctx.beginPath();
        ctx.arc(vx, vy, 58 + p * 125, 0, 6.28);
        ctx.stroke();
        ctx.setLineDash([]);

        // Twin flanking translucent violet/teal phantom slashes at x ± 64
        [-64, 64].forEach((off, idx) => {
          ctx.save();
          ctx.translate(vx + off, vy);
          ctx.scale(idx === 0 ? 1 : -1, 1);
          ctx.strokeStyle = idx === 0 ? "#d8b4fe" : "#5eead4";
          ctx.shadowColor = idx === 0 ? "#7c3aed" : "#0d9488";
          ctx.shadowBlur = 18;
          ctx.lineWidth = 10 * fade + 2;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.arc(10, 0, 56 + p * 16, -1.1, 0.9);
          ctx.stroke();
          ctx.restore();
        });

        // Intersecting center double crescent void blades
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 5 * fade + 1.5;
        ctx.beginPath();
        ctx.moveTo(vx - 88, vy - 56);
        ctx.quadraticCurveTo(vx, vy + 10, vx + 88, vy + 56);
        ctx.moveTo(vx + 88, vy - 56);
        ctx.quadraticCurveTo(vx, vy + 10, vx - 88, vy + 56);
        ctx.stroke();
      } else if (v.type === "collapse_slash") {
        // Spatial tear portal at origin (v.ox, v.oy)
        if (v.ox !== undefined && v.oy !== undefined) {
          ctx.save();
          ctx.translate(v.ox, v.oy - 44);
          ctx.globalAlpha = fade * 0.88;
          const tg = ctx.createRadialGradient(0, 0, 2, 0, 0, 44);
          tg.addColorStop(0, "#1e1b4b");
          tg.addColorStop(0.55, "#7c3aed");
          tg.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = tg;
          ctx.beginPath();
          ctx.ellipse(0, 0, 26 + p * 10, 52, 0, 0, 6.28);
          ctx.fill();
          ctx.strokeStyle = "#e9d5ff";
          ctx.lineWidth = 2.5 * fade;
          ctx.beginPath();
          ctx.ellipse(0, 0, 18, 42, 0, 0, 6.28);
          ctx.stroke();
          ctx.restore();
        }

        // Dark-violet imploding singularity ring around target (vx, vy)
        const sRad = Math.max(16, 138 * (1 - p * 0.72));
        ctx.globalAlpha = fade;
        const ig = ctx.createRadialGradient(vx, vy, 8, vx, vy, sRad);
        ig.addColorStop(0, "rgba(15,8,30,0.88)");
        ig.addColorStop(0.65, "rgba(124,58,237,0.48)");
        ig.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = ig;
        ctx.beginPath();
        ctx.arc(vx, vy, sRad, 0, 6.28);
        ctx.fill();

        ctx.strokeStyle = "#5eead4";
        ctx.shadowColor = "#c084fc";
        ctx.shadowBlur = 22;
        ctx.lineWidth = 5 * fade + 1.5;
        ctx.beginPath();
        ctx.arc(vx, vy, sRad, 0, 6.28);
        ctx.stroke();

        // Blazing 4-point star-cross void slash
        const arm = 128 + p * 54;
        ctx.save();
        ctx.translate(vx, vy);
        ctx.rotate(p * 0.25);
        // Lavender wide slashes
        ctx.fillStyle = "#e9d5ff";
        ctx.shadowColor = "#7c3aed";
        ctx.shadowBlur = 26;
        for (let k = 0; k < 2; k++) {
          ctx.save();
          ctx.rotate(k === 0 ? -0.62 : 0.62);
          ctx.beginPath();
          ctx.moveTo(-arm, 0);
          ctx.quadraticCurveTo(0, -16 * fade - 4, arm, 0);
          ctx.quadraticCurveTo(0, 16 * fade + 4, -arm, 0);
          ctx.fill();
          ctx.restore();
        }
        // Mint secondary cross
        ctx.fillStyle = "#5eead4";
        for (let k = 0; k < 2; k++) {
          ctx.save();
          ctx.rotate(k === 0 ? 0 : Math.PI / 2);
          ctx.beginPath();
          ctx.moveTo(-arm * 0.72, 0);
          ctx.quadraticCurveTo(0, -9 * fade - 2, arm * 0.72, 0);
          ctx.quadraticCurveTo(0, 9 * fade + 2, -arm * 0.72, 0);
          ctx.fill();
          ctx.restore();
        }
        // Golden core burst
        ctx.fillStyle = "#fef08a";
        ctx.beginPath();
        ctx.arc(0, 0, 16 * fade + 4, 0, 6.28);
        ctx.fill();
        ctx.restore();
      } else if (v.type === "impact_ring") {
        const col = v.color || "#5eead4";
        ctx.globalAlpha = fade;
        ctx.strokeStyle = col;
        ctx.shadowColor = col;
        ctx.shadowBlur = 16;
        ctx.lineWidth = 6 * fade + 1;
        ctx.beginPath();
        ctx.arc(vx, vy, 14 + p * 74, 0, 6.28);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function draw(ctx, st) {
    const {
      VW, VH, WW, gy, cam, T, biomeKey,
      PL, NP, mobs, hr, r, jobInfo, skin,
      amb, pts, cns, dms,
    } = st;
    const vfx = st.vfx || [];
    const projs = st.projs || [];
    const ghosts = st.ghosts || [];
    const skillBuff = st.skillBuff || null;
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
        drawGroundedSprite(ctx, imgs.npc_elder, n[1], ny + 2, 86, 1, -1, { sy: breath });
        drawQuestBadge(ctx, n[5], n[1], ny - 102 + bobBadge, "#1d4ed8", "#93c5fd");
        drawNameplate(ctx, n[3], n[1], ny + 14, "rgba(147,197,253,0.7)", "#e0f2fe");
      } else if (n[0] === "quest") {
        drawContactShadow(ctx, n[1], ny, 24, 6, 0, bm.shadowTint);
        drawGroundedSprite(ctx, imgs.npc_mentor, n[1], ny + 2, 86, 1, -1, { sy: breath });
        drawQuestBadge(ctx, n[5], n[1], ny - 102 + bobBadge, "#0f766e", "#5eead4");
        drawNameplate(ctx, n[3], n[1], ny + 14, "rgba(94,234,212,0.7)", "#ccfbf1");
      } else if (n[0] === "bounty") {
        drawQuestBadge(ctx, n[5], n[1], ny - 126 + bobBadge, "#b91c1c", "#fda4af");
        drawNameplate(ctx, n[3], n[1], ny + 14, "rgba(253,164,175,0.75)", "#ffe4e6");
      } else if (n[0] === "market") {
        drawQuestBadge(ctx, n[5], n[1], ny - 196 + bobBadge, "#b45309", "#fde047");
        drawNameplate(ctx, n[3], n[1], ny + 14, "rgba(253,224,71,0.75)", "#fef08a");
      }
    });

    // 7. Classic MapleStory Patrolling Monsters (natively facing LEFT)
    mobs.forEach((mb) => {
      if (!mb.al) return;
      const m = mb.mf;
      const mobFileKey = getMobFileKey(m.m[0]);
      const img = imgs[`mob_${mobFileKey}`];
      const sc = m.boss ? 1.1 : 1.0;
      const targetH = m.boss ? 124 : mobFileKey === "wave" ? 74 : mobFileKey === "em" ? 84 : 80;
      const hoverY = m.boss
        ? 8 + Math.sin(T * 0.08 + mb.ph) * 6
        : Math.abs(Math.sin(T * 0.1 + mb.ph)) * 6;
      const groundY = gy - mb.yo;

      // Ground highlight ring for special mobs (Daily / Bounty / Boss)
      if (mb.day || mb.bnt || m.boss) {
        ctx.save();
        ctx.strokeStyle = mb.bnt ? "rgba(251,113,133,0.85)" : mb.day ? "rgba(253,224,71,0.88)" : "rgba(251,146,60,0.8)";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(mb.x, groundY + 3, (m.boss ? 48 : 34), (m.boss ? 11 : 8), 0, 0, 6.28);
        ctx.stroke();
        ctx.restore();
      }

      drawContactShadow(ctx, mb.x, groundY, m.boss ? 44 : 30, m.boss ? 9 : 6.5, hoverY, bm.shadowTint);

      // Physics aura behind/around creature
      drawMobPhysicsAura(ctx, mobFileKey, mb.x, groundY - hoverY - targetH * 0.5, sc, T);

      const hitOff = mb.hitFlash > 0 ? Math.sin(mb.hitFlash * 1.9) * 5 : 0;
      const sq = m.boss ? 1 + Math.sin(T * 0.08 + mb.ph) * 0.025 : 1 + Math.sin(T * 0.2 + mb.ph) * 0.03;
      if (mb.hitFlash > 0) {
        ctx.save();
        const hf = ctx.createRadialGradient(mb.x + hitOff, groundY - hoverY - targetH * 0.48, 6, mb.x + hitOff, groundY - hoverY - targetH * 0.48, targetH * 0.72);
        hf.addColorStop(0, "rgba(255,255,255,0.85)");
        hf.addColorStop(0.45, "rgba(253,224,71,0.45)");
        hf.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = hf;
        ctx.beginPath();
        ctx.arc(mb.x + hitOff, groundY - hoverY - targetH * 0.48, targetH * 0.72, 0, 6.28);
        ctx.fill();
        ctx.restore();
      }
      drawGroundedSprite(ctx, img, mb.x + hitOff, groundY + 2, targetH, mb.dr, -1, {
        bob: hoverY,
        rot: m.boss ? Math.sin(T * 0.05 + mb.ph) * 0.04 : 0,
        sy: sq,
        sx: 1 / Math.sqrt(sq),
      });
      if (mb.stunT > 0) {
        ctx.save();
        const stunY = groundY - hoverY - targetH + 4;
        ctx.strokeStyle = "#67e8f9";
        ctx.shadowColor = "#38bdf8";
        ctx.shadowBlur = 8;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(mb.x + hitOff, stunY, 26, 7, Math.sin(T * 0.16) * 0.12, 0, 6.28);
        ctx.stroke();
        for (let si = 0; si < 3; si++) {
          const sa = T * 0.22 + si * 2.094;
          const sx = mb.x + hitOff + Math.cos(sa) * 26;
          const sy = stunY + Math.sin(sa) * 7;
          ctx.fillStyle = si === 0 ? "#fef08a" : "#a5f3fc";
          ctx.beginPath();
          ctx.arc(sx, sy, 3.2, 0, 6.28);
          ctx.fill();
        }
        ctx.restore();
      }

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

    // 8. Companion Pet Familiar (natively facing LEFT for Maple monsters, RIGHT for pet_apple)
    const petImg = imgs[`pet_${r.pet}`] || imgs.pet_slime;
    const px = hr.x - hr.dr * 48;
    const pHover = 10 + Math.abs(Math.sin(T * 0.1 + 0.5)) * 7;
    const petNativeDir = r.pet === "apple" ? 1 : -1;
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
    drawGroundedSprite(ctx, petImg, px, hr.y, 44, hr.dr, petNativeDir, {
      bob: pHover,
      alpha: r.pet === "cat" ? 0.86 + 0.14 * Math.sin(T * 0.12) : 1,
      rot: Math.sin(T * 0.07) * 0.04,
    });

    // 9. Hero (MapleStory academy avatars natively face front-LEFT -> nativeDir = -1)
    const customAv = Number.isInteger(r.avatar) && r.avatar >= 0 && r.avatar <= 7 ? imgs[`avatar_${r.avatar}`] : null;
    const heroImg = customAv || imgs[`hero_${jobInfo.j.id}`] || imgs.hero_novice;
    drawGhosts(ctx, ghosts, heroImg);
    const isMoving = Math.abs(hr.vx) > 0.2 && hr.g;
    const hx = hr.x + (hr.aT > 0 ? Math.sin(hr.aT * Math.PI) * 14 * hr.dr : 0);
    const walkBob = isMoving ? Math.abs(Math.sin(T * 0.28)) * 6 : 0;
    const breathSy = isMoving ? 1 : 1 + Math.sin(T * 0.065) * 0.015;
    const heroTilt = isMoving ? hr.dr * 0.045 : hr.aT > 0 ? hr.dr * 0.08 * hr.aT : 0;

    drawBuffAura(ctx, hx, hr.y, T, skillBuff);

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

    drawContactShadow(ctx, hx, gy - (hr.y > gy ? 0 : Math.min(gy - hr.y, 0)), 24, 6, Math.max(0, gy - hr.y), bm.shadowTint);
    drawGroundedSprite(ctx, heroImg, hx, hr.y + 2, 88, hr.dr, -1, {
      bob: walkBob,
      sy: breathSy * (hr.g ? 1 : 1.03),
      sx: hr.g ? 1 : 0.97,
      rot: heroTilt,
    });

    // Job-specific realistic attack VFX
    drawHeroAttackVfx(ctx, jobInfo.j.id, hx, hr.y, hr.dr, hr.aT, jobInfo.j.a);

    // Equipped title ribbon above hero
    if (r.equippedTitle) {
      drawNameplate(ctx, `🏅 ${r.equippedTitle}`, hx, hr.y - 108, "#d4af37", "#fef08a", "rgba(15,20,36,0.88)");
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

    // 10b. Projectiles & skill VFX
    drawProjectiles(ctx, projs, T);
    drawSkillVfx(ctx, vfx, hr, gy, T);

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
    getAvatarSrc,
    getMonsterSrc,
    getMobFileKey,
    draw,
  };
})();
