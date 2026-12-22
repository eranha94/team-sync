// Drawing for the design studio. Everything is drawn on a canvas so the export matches the preview.
// Units: u = min(width, height) / 1080, so a design looks the same in every size.
const Art = (() => {
const TAU = Math.PI * 2;
const rng = (seed) => { let s = (seed >>> 0) || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const hexA = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
const mix = (a, b, t) => { const p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16); const c = (s) => Math.round(((p >> s) & 255) * (1 - t) + ((q >> s) & 255) * t); return '#' + ((1 << 24) + (c(16) << 16) + (c(8) << 8) + c(0)).toString(16).slice(1); };
const HE = /[\u0590-\u05FF]/;

// Pictures in memory, by id. The studio fills it from uploads and saved pictures
const IMG = {};
const logo = new Image(); logo.src = '/logo.webp'; IMG.logo = logo;
const ready = (img) => img && img.complete !== false && (img.naturalWidth || img.width);

// ---------- backgrounds ----------
// Static layers are drawn once into a cache; a change in their settings makes a new one
const cache = new Map();
function cached(key, W, H, draw) {
  const k = key + '|' + W + 'x' + H;
  let c = cache.get(k);
  if (!c) {
    c = document.createElement('canvas'); c.width = W; c.height = H;
    draw(c.getContext('2d'), W, H);
    if (cache.size > 40) cache.delete(cache.keys().next().value);
    cache.set(k, c);
  }
  return c;
}

function stadium(g, W, H, c1, c2, r) {
  const u = Math.min(W, H) / 1080;
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, mix(c1, '#000000', .55)); bg.addColorStop(.55, c1); bg.addColorStop(1, mix(c1, '#000000', .8));
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  // Crowd: tiny lights in rows
  for (let i = 0; i < 900; i++) {
    const y = H * (.18 + Math.pow(r(), 1.4) * .36), x = r() * W;
    g.fillStyle = hexA(r() < .15 ? c2 : '#ffffff', .05 + r() * .25);
    g.fillRect(x, y, 2 * u, 2 * u);
  }
  // Floodlights
  for (const x of [.12, .88]) {
    const lg = g.createRadialGradient(W * x, H * .1, 0, W * x, H * .1, 380 * u);
    lg.addColorStop(0, 'rgba(255,255,255,.9)'); lg.addColorStop(.08, hexA(c2, .55)); lg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = lg; g.fillRect(0, 0, W, H);
  }
  // Pitch at the bottom
  const p = g.createLinearGradient(0, H * .62, 0, H);
  p.addColorStop(0, 'rgba(20,60,30,0)'); p.addColorStop(.3, 'rgba(25,70,40,.55)'); p.addColorStop(1, 'rgba(5,15,10,.95)');
  g.fillStyle = p; g.fillRect(0, H * .6, W, H * .4);
  g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 3 * u;
  g.beginPath(); g.ellipse(W / 2, H * .86, W * .32, H * .05, 0, 0, TAU); g.stroke();
  g.beginPath(); g.moveTo(0, H * .86); g.lineTo(W, H * .86); g.stroke();
}

function smoke(g, W, H, c1, c2, r) {
  g.fillStyle = mix(c1, '#000000', .78); g.fillRect(0, 0, W, H);
  const u = Math.min(W, H) / 1080;
  for (let i = 0; i < 70; i++) {
    const x = r() * W, y = r() * H, rad = (120 + r() * 380) * u;
    const sg = g.createRadialGradient(x, y, 0, x, y, rad);
    const c = r() < .3 ? c2 : c1;
    sg.addColorStop(0, hexA(c, .06 + r() * .12)); sg.addColorStop(1, hexA(c, 0));
    g.fillStyle = sg; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .2, W / 2, H / 2, Math.max(W, H) * .75);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.7)');
  g.fillStyle = v; g.fillRect(0, 0, W, H);
}

function pitchBg(g, W, H, c1, c2) {
  const u = Math.min(W, H) / 1080;
  g.fillStyle = mix('#0f3d22', c1, .25); g.fillRect(0, 0, W, H);
  const n = 12;
  for (let i = 0; i < n; i++) { if (i % 2) { g.fillStyle = 'rgba(255,255,255,.035)'; g.fillRect(0, (H / n) * i, W, H / n); } }
  g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 4 * u;
  const m = 60 * u;
  g.strokeRect(m, m, W - 2 * m, H - 2 * m);
  g.beginPath(); g.moveTo(m, H / 2); g.lineTo(W - m, H / 2); g.stroke();
  g.beginPath(); g.arc(W / 2, H / 2, 150 * u, 0, TAU); g.stroke();
  const bw = Math.min(W * .55, 600 * u), bh = 170 * u;
  g.strokeRect(W / 2 - bw / 2, m, bw, bh); g.strokeRect(W / 2 - bw / 2, H - m - bh, bw, bh);
  const v = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * .7);
  v.addColorStop(0, hexA(c2, .12)); v.addColorStop(1, 'rgba(0,0,0,.75)');
  g.fillStyle = v; g.fillRect(0, 0, W, H);
}

function lightningBg(g, W, H, c1, c2, r) {
  smoke(g, W, H, c1, c2, r);
  for (let k = 0; k < 3; k++) bolt(g, W * (.15 + r() * .7), 0, H * (.5 + r() * .4), Math.min(W, H) / 1080, c2, r);
}
function bolt(g, x, y, len, u, color, r) {
  const pts = [[x, y]];
  while (y < len) { y += (30 + r() * 60) * u; x += (r() - .5) * 90 * u; pts.push([x, y]); }
  for (const [w, a] of [[18, .12], [7, .35], [2.5, 1]]) {
    g.strokeStyle = a === 1 ? '#ffffff' : hexA(color, a); g.lineWidth = w * u; g.lineJoin = 'round';
    g.beginPath(); pts.forEach(([px, py], i) => i ? g.lineTo(px, py) : g.moveTo(px, py)); g.stroke();
  }
}

function rays(g, W, H, c1, c2) {
  g.fillStyle = mix(c1, '#000000', .6); g.fillRect(0, 0, W, H);
  const cx = W / 2, cy = H * .42, R = Math.hypot(W, H);
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * TAU;
    g.fillStyle = i % 2 ? hexA(c1, .35) : hexA(c2, .12);
    g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, a, a + TAU / 56); g.closePath(); g.fill();
  }
  const v = g.createRadialGradient(cx, cy, 0, cx, cy, R * .6);
  v.addColorStop(0, hexA(c2, .35)); v.addColorStop(.4, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.8)');
  g.fillStyle = v; g.fillRect(0, 0, W, H);
}

function grid(g, W, H, c1, c2) {
  const u = Math.min(W, H) / 1080;
  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, mix(c1, '#000000', .75)); bg.addColorStop(1, mix(c1, '#000000', .45));
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.strokeStyle = hexA(c2, .09); g.lineWidth = 2 * u;
  for (let x = 0; x < W; x += 60 * u) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
  for (let y = 0; y < H; y += 60 * u) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  g.fillStyle = hexA(c2, .1);
  for (let i = -H; i < W; i += 140 * u) { g.beginPath(); g.moveTo(i, H); g.lineTo(i + 40 * u, H); g.lineTo(i + 40 * u + H, 0); g.lineTo(i + H, 0); g.fill(); }
}

function gradient(g, W, H, c1, c2) {
  const bg = g.createLinearGradient(0, 0, W * .3, H);
  bg.addColorStop(0, c1); bg.addColorStop(1, c2);
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
}

// Light paper with fibres, like a printed poster
function paper(g, W, H, c1, c2, r) {
  g.fillStyle = c1; g.fillRect(0, 0, W, H);
  const u = Math.min(W, H) / 1080;
  for (let i = 0; i < 2600; i++) { g.fillStyle = hexA(r() < .5 ? '#000000' : '#ffffff', r() * .05); g.fillRect(r() * W, r() * H, (1 + r() * 3) * u, (1 + r() * 3) * u); }
  g.lineWidth = 1 * u;
  for (let i = 0; i < 260; i++) { const x = r() * W, y = r() * H, l = (20 + r() * 70) * u, a = r() * TAU; g.strokeStyle = hexA(c2, .05 + r() * .06); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .6 + (r() - .5) * 20 * u, y + Math.sin(a) * l * .6, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .3, W / 2, H / 2, Math.max(W, H) * .75);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(60,40,20,.18)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
}
// Marble: soft cloudy veins
function marble(g, W, H, c1, c2, r) {
  paper(g, W, H, c1, c2, r);
  const u = Math.min(W, H) / 1080;
  for (let k = 0; k < 14; k++) {
    let x = r() * W, y = r() * H, a = r() * TAU;
    g.strokeStyle = hexA(c2, .06 + r() * .1); g.lineWidth = (1 + r() * 4) * u; g.beginPath(); g.moveTo(x, y);
    for (let i = 0; i < 40; i++) { a += (r() - .5) * .7; x += Math.cos(a) * 30 * u; y += Math.sin(a) * 30 * u; g.lineTo(x, y); }
    g.stroke();
  }
}
// Diagonal bands in the second colour
function stripes(g, W, H, c1, c2) {
  g.fillStyle = c1; g.fillRect(0, 0, W, H);
  const u = Math.min(W, H) / 1080;
  g.save(); g.translate(W * .7, H * .78); g.rotate(-.5);
  for (let i = 0; i < 6; i++) { g.fillStyle = hexA(c2, i % 2 ? .55 : .85); g.fillRect(-W * 1.5, i * 95 * u, W * 3, 48 * u); }
  g.restore();
  g.save(); g.translate(W * .06, H * .4); g.rotate(-.5); g.fillStyle = hexA(c2, .35);
  for (let i = 0; i < 4; i++) g.fillRect(i * 26 * u, -120 * u, 9 * u, 240 * u);
  g.restore();
  const v = g.createLinearGradient(0, 0, 0, H); v.addColorStop(0, 'rgba(0,0,0,.18)'); v.addColorStop(.5, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.2)');
  g.fillStyle = v; g.fillRect(0, 0, W, H);
}
// Black with gold sparkle, like an awards night
function glitter(g, W, H, c1, c2, r) {
  g.fillStyle = mix(c1, '#000000', .85); g.fillRect(0, 0, W, H);
  const u = Math.min(W, H) / 1080;
  for (let i = 0; i < 1800; i++) {
    const x = r() * W, y = r() * H, s = Math.pow(r(), 4) * 7 * u + .6 * u;
    g.fillStyle = hexA(r() < .8 ? c2 : '#ffffff', .15 + r() * .6);
    g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill();
  }
  for (let i = 0; i < 40; i++) { const x = r() * W, y = r() * H, rad = (30 + r() * 90) * u, bg = g.createRadialGradient(x, y, 0, x, y, rad); bg.addColorStop(0, hexA(c2, .18)); bg.addColorStop(1, hexA(c2, 0)); g.fillStyle = bg; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
  const v = g.createRadialGradient(W / 2, H * .45, 0, W / 2, H * .45, Math.max(W, H) * .7);
  v.addColorStop(0, hexA(c2, .14)); v.addColorStop(1, 'rgba(0,0,0,.65)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
}
// Cream paper inside a woven border
function ornament(g, W, H, c1, c2, r) {
  paper(g, W, H, c1, c2, r);
  const u = Math.min(W, H) / 1080, b = 46 * u, t = 23 * u;
  g.save();
  const band = (x, y, w, h) => { g.fillStyle = c2; g.fillRect(x, y, w, h); };
  band(0, 0, W, b); band(0, H - b, W, b); band(0, 0, b, H); band(W - b, 0, b, H);
  g.fillStyle = mix(c1, '#ffffff', .2);
  for (let x = 0; x < W; x += t * 2) for (const y of [0, H - b]) { g.beginPath(); g.moveTo(x, y + b / 2); g.lineTo(x + t, y + 6 * u); g.lineTo(x + t * 2, y + b / 2); g.lineTo(x + t, y + b - 6 * u); g.closePath(); g.fill(); }
  for (let y = 0; y < H; y += t * 2) for (const x of [0, W - b]) { g.beginPath(); g.moveTo(x + b / 2, y); g.lineTo(x + b - 6 * u, y + t); g.lineTo(x + b / 2, y + t * 2); g.lineTo(x + 6 * u, y + t); g.closePath(); g.fill(); }
  g.strokeStyle = c2; g.lineWidth = 3 * u; g.strokeRect(b + 12 * u, b + 12 * u, W - 2 * b - 24 * u, H - 2 * b - 24 * u);
  g.restore();
}

const BG = {
  paper: ['נייר', paper], marble: ['שיש', marble], stripes: ['פסים אלכסוניים', stripes], glitter: ['נצנצים', glitter], ornament: ['מסגרת מעוטרת', ornament],
  stadium: ['אצטדיון', stadium], smoke: ['עשן', smoke], pitch: ['מגרש', pitchBg], lightning: ['ברקים', lightningBg],
  rays: ['קרניים', rays], grid: ['רשת', grid], gradient: ['מעבר צבע', gradient], solid: ['צבע אחד', (g, W, H, c1) => { g.fillStyle = c1; g.fillRect(0, 0, W, H); }],
  image: ['תמונה', null],
};

function drawBg(g, L, W, H) {
  if (L.kind === 'image') {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const img = IMG[L.img];
    if (!ready(img)) return;
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    const s = Math.max(W / iw, H / ih) * (L.zoom || 1);
    g.save();
    if (L.blur) g.filter = `blur(${L.blur * Math.min(W, H) / 1080}px)`;
    g.drawImage(img, W / 2 - iw * s / 2 + (L.ox || 0) * W, H / 2 - ih * s / 2 + (L.oy || 0) * H, iw * s, ih * s);
    g.restore();
    if (L.tint) { g.save(); g.globalCompositeOperation = 'color'; g.globalAlpha = L.tint; g.fillStyle = L.c1; g.fillRect(0, 0, W, H); g.restore(); }
    if (L.dark) { g.fillStyle = `rgba(0,0,0,${L.dark})`; g.fillRect(0, 0, W, H); }
    return;
  }
  const c = cached(['bg', L.kind, L.c1, L.c2, L.seed].join(), W, H, (cg) => BG[L.kind][1](cg, W, H, L.c1, L.c2, rng(L.seed)));
  g.drawImage(c, 0, 0);
}

// ---------- effects ----------
// t is seconds for video; 0 for still pictures
const FX = {
  beams: 'אורות במה', particles: 'ניצוצות', smoke: 'ערפל', flare: 'הבזק אור', lightning: 'ברק', grain: 'גרעיניות', vignette: 'הכהיית שוליים',
  scan: 'קווי סריקה', halftone: 'נקודות דפוס', glow: 'זוהר תחתון', confetti: 'קונפטי',
};
function drawFx(g, L, W, H, t) {
  const u = Math.min(W, H) / 1080, k = L.amt ?? 1, c = L.c1, r = rng(L.seed);
  switch (L.kind) {
    case 'beams': {
      g.save(); g.globalCompositeOperation = 'screen';
      for (let i = 0; i < 4; i++) {
        const fromLeft = i % 2 === 0, x0 = fromLeft ? -W * .05 : W * 1.05, sway = Math.sin(t * .8 + i * 1.7) * .08;
        const ang = (fromLeft ? .35 : -.35) + sway + (r() - .5) * .25, len = Math.hypot(W, H) * 1.1, wid = (.06 + r() * .05);
        g.translate(x0, -H * .05); g.rotate(ang);
        const bg = g.createLinearGradient(0, 0, 0, len);
        bg.addColorStop(0, hexA(c, .5 * k)); bg.addColorStop(1, hexA(c, 0));
        g.fillStyle = bg;
        g.beginPath(); g.moveTo(-8 * u, 0); g.lineTo(8 * u, 0); g.lineTo(len * wid, len); g.lineTo(-len * wid, len); g.fill();
        g.setTransform(1, 0, 0, 1, 0, 0);
      }
      g.restore(); break;
    }
    case 'particles': case 'confetti': {
      const n = Math.round((L.kind === 'confetti' ? 140 : 120) * k);
      g.save(); if (L.kind === 'particles') g.globalCompositeOperation = 'lighter';
      const cols = [c, '#ffffff', L.c2 || c];
      for (let i = 0; i < n; i++) {
        const sp = .02 + r() * .06, x0 = r(), y0 = r(), sz = (L.kind === 'confetti' ? 8 + r() * 14 : 1 + Math.pow(r(), 3) * 5) * u, ph = r() * TAU;
        const y = ((y0 - (L.kind === 'confetti' ? -sp : sp) * t) % 1 + 1) % 1, x = x0 + Math.sin(t * .9 + ph) * .01;
        if (L.kind === 'confetti') {
          g.save(); g.translate(x * W, y * H); g.rotate(ph + t * 2); g.fillStyle = cols[i % 3]; g.fillRect(-sz / 2, -sz / 4, sz, sz / 2); g.restore();
        } else {
          const a = (.4 + .6 * Math.abs(Math.sin(t * 2 + ph))) * .9;
          const pg = g.createRadialGradient(x * W, y * H, 0, x * W, y * H, sz * 3);
          pg.addColorStop(0, hexA(i % 4 ? c : '#ffffff', a)); pg.addColorStop(1, hexA(c, 0));
          g.fillStyle = pg; g.fillRect(x * W - sz * 3, y * H - sz * 3, sz * 6, sz * 6);
        }
      }
      g.restore(); break;
    }
    case 'smoke': {
      g.save(); g.globalCompositeOperation = 'screen';
      for (let i = 0; i < 26; i++) {
        const x = (r() + t * .015 * (r() - .3)) * W, y = H * (.55 + r() * .5), rad = (200 + r() * 360) * u;
        const sg = g.createRadialGradient(x, y, 0, x, y, rad);
        sg.addColorStop(0, hexA(c, .16 * k)); sg.addColorStop(1, hexA(c, 0));
        g.fillStyle = sg; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
      g.restore(); break;
    }
    case 'flare': {
      const x = L.x * W, y = L.y * H, s = (L.s || 1) * u, p = 1 + Math.sin(t * 3) * .06;
      g.save(); g.globalCompositeOperation = 'lighter';
      const fg = g.createRadialGradient(x, y, 0, x, y, 260 * s * p);
      fg.addColorStop(0, 'rgba(255,255,255,' + .95 * k + ')'); fg.addColorStop(.12, hexA(c, .6 * k)); fg.addColorStop(1, hexA(c, 0));
      g.fillStyle = fg; g.fillRect(x - 260 * s * p, y - 260 * s * p, 520 * s * p, 520 * s * p);
      const sg = g.createLinearGradient(x - 420 * s, y, x + 420 * s, y);
      sg.addColorStop(0, hexA(c, 0)); sg.addColorStop(.5, 'rgba(255,255,255,' + .8 * k + ')'); sg.addColorStop(1, hexA(c, 0));
      g.fillStyle = sg; g.fillRect(x - 420 * s, y - 2.5 * s, 840 * s, 5 * s);
      g.restore(); break;
    }
    case 'lightning': {
      const flash = t ? (Math.sin(t * 7) > .7 ? 1 : .35) : 1;
      g.save(); g.globalAlpha = flash; g.globalCompositeOperation = 'lighter';
      bolt(g, L.x * W, 0, H * (.35 + .4 * k), u, c, rng(L.seed + Math.floor(t * 2)));
      g.restore(); break;
    }
    case 'grain': {
      const cv = cached('grain' + L.seed, 512, 512, (cg) => {
        const d = cg.createImageData(512, 512), rr = rng(L.seed);
        for (let i = 0; i < d.data.length; i += 4) { const v = rr() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 40; }
        cg.putImageData(d, 0, 0);
      });
      g.save(); g.globalAlpha = .55 * k; g.globalCompositeOperation = 'overlay';
      const off = t ? Math.floor(t * 24) * 37 % 512 : 0;
      for (let x = -off; x < W; x += 512) for (let y = -off; y < H; y += 512) g.drawImage(cv, x, y);
      g.restore(); break;
    }
    case 'vignette': {
      const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .25, W / 2, H / 2, Math.max(W, H) * .72);
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${.85 * k})`);
      g.fillStyle = v; g.fillRect(0, 0, W, H); break;
    }
    case 'scan': {
      g.save(); g.globalAlpha = .18 * k; g.fillStyle = '#000';
      for (let y = (t * 40 * u) % (6 * u); y < H; y += 6 * u) g.fillRect(0, y, W, 2 * u);
      g.restore(); break;
    }
    case 'halftone': {
      g.save(); g.fillStyle = hexA(c, .22 * k);
      const st = 22 * u;
      for (let y = 0; y < H; y += st) for (let x = (y / st) % 2 ? st / 2 : 0; x < W; x += st) {
        const d = Math.max(0, 1 - y / H) * st * .38; if (d < .6) continue;
        g.beginPath(); g.arc(x, y, d, 0, TAU); g.fill();
      }
      g.restore(); break;
    }
    case 'glow': {
      const gg = g.createRadialGradient(W / 2, H * 1.05, 0, W / 2, H * 1.05, Math.max(W, H) * .65);
      gg.addColorStop(0, hexA(c, .75 * k)); gg.addColorStop(1, hexA(c, 0));
      g.save(); g.globalCompositeOperation = 'screen'; g.fillStyle = gg; g.fillRect(0, 0, W, H); g.restore(); break;
    }
  }
}

// ---------- text ----------
const FONTS = {
  karantina: ['Karantina', 700, 'קרנטינה (כותרות)'], rubik: ['Rubik', 900, 'רוביק שחור'], rubikm: ['Rubik', 500, 'רוביק'],
  assistant: ['Assistant', 700, 'אסיסטנט'], secular: ['Secular One', 400, 'סקולר (עברית מודגשת)'], suez: ['Suez One', 400, 'סואץ (עברית עם סריפים)'], amatic: ['Amatic SC', 700, 'אמטיק (כתב יד)'],
  bebas: ['Bebas Neue', 400, 'Bebas Neue'], anton: ['Anton', 400, 'Anton'], oswald: ['Oswald', 700, 'Oswald'], marker: ['Permanent Marker', 400, 'מכחול (Marker)'], serif: ['DM Serif Display', 400, 'סריף אלגנטי'], playfair: ['Playfair Display', 900, 'סריף שחור'],
};
const fontOf = (L, u) => { const f = FONTS[L.font] || FONTS.karantina; return `${L.italic ? 'italic ' : ''}${f[1]} ${L.size * u}px "${f[0]}"`; };
function textLines(g, L, u) {
  g.font = fontOf(L, u);
  const text = L.upper ? L.text.toUpperCase() : L.text;
  return text.split('\n').map((s) => ({ s, w: measure(g, s, L, u) }));
}
function measure(g, s, L, u) {
  const sp = (L.spacing || 0) * u;
  return g.measureText(s).width + Math.max(0, [...s].length - 1) * sp;
}
function textBox(g, L, u) {
  const lines = textLines(g, L, u), lh = L.size * u * (L.lh || 1.02);
  return { w: Math.max(...lines.map((l) => l.w), 10) + L.size * u * .1, h: lh * lines.length, lines, lh };
}
// Metal fills are made per line, with a sharp horizon in the middle like polished metal
function fillFor(g, L, y, lh) {
  if (L.fill === 'gold' || L.fill === 'chrome' || L.fill === 'grad') {
    const gr = g.createLinearGradient(0, y - lh * .42, 0, y + lh * .42);
    const stops = L.fill === 'gold' ? ['#fffbe6', '#ffd75e', '#9a6a00', '#ffe28a'] : L.fill === 'chrome' ? ['#ffffff', '#e8e4f7', '#55506b', '#ffffff'] : [L.c1, L.c1, L.c2, L.c2];
    stops.forEach((s, i) => gr.addColorStop([0, .48, .52, 1][i], s));
    return gr;
  }
  return L.c1;
}
function drawText(g, L, u) {
  const { w, h, lines, lh } = textBox(g, L, u);
  g.font = fontOf(L, u); g.textBaseline = 'middle';
  const rtl = HE.test(L.text);
  g.direction = rtl ? 'rtl' : 'ltr';
  if (L.skew) g.transform(1, 0, -L.skew, 1, 0, 0);
  lines.forEach((ln, i) => {
    const y = -h / 2 + lh * (i + .5);
    const x = L.align === 'start' ? (rtl ? w / 2 : -w / 2) : L.align === 'end' ? (rtl ? -w / 2 : w / 2) : 0;
    g.textAlign = L.align === 'start' ? (rtl ? 'right' : 'left') : L.align === 'end' ? (rtl ? 'left' : 'right') : 'center';
    const put = (fn) => {
      if (!L.spacing) return fn(ln.s, x, y);
      // Letter spacing: draw letter by letter
      let cx = g.textAlign === 'center' ? x - ln.w / 2 : g.textAlign === 'right' ? x - ln.w : x;
      const ta = g.textAlign; g.textAlign = 'left';
      const chars = rtl ? [...ln.s].reverse() : [...ln.s];
      for (const ch of chars) { fn(ch, cx, y); cx += g.measureText(ch).width + L.spacing * u; }
      g.textAlign = ta;
    };
    if (L.depth) { g.save(); g.shadowColor = 'transparent'; g.fillStyle = L.dc || '#000000'; for (let d = L.depth; d > 0; d--) { g.save(); g.translate(d * u * .9, d * u * .9); put((s, a, b) => g.fillText(s, a, b)); g.restore(); } g.restore(); }
    if (L.stroke) { g.lineJoin = 'round'; g.strokeStyle = L.sc || '#000'; g.lineWidth = L.stroke * u * 2; put((s, a, b) => g.strokeText(s, a, b)); }
    if (L.outline) { g.save(); g.shadowColor = 'transparent'; g.lineJoin = 'round'; g.strokeStyle = L.c1; g.lineWidth = 3 * u; put((s, a, b) => g.strokeText(s, a, b)); g.restore(); }
    else { g.fillStyle = fillFor(g, L, y, lh); put((s, a, b) => g.fillText(s, a, b)); }
  });
  return { w, h };
}

// ---------- shirt ----------
const PATTERNS = { plain: 'חלקה', stripes: 'פסים', hoops: 'פסים לרוחב', halves: 'חצי חצי', sash: 'אלכסון', sleeves: 'שרוולים בצבע' };
function shirtPath(w, h) {
  const p = new Path2D();
  p.moveTo(-w * .17, -h / 2);
  p.quadraticCurveTo(0, -h / 2 + h * .07, w * .17, -h / 2);
  p.lineTo(w * .5, -h / 2 + h * .1); p.lineTo(w * .46, -h / 2 + h * .34); p.lineTo(w * .32, -h / 2 + h * .32);
  p.lineTo(w * .33, h / 2); p.quadraticCurveTo(0, h / 2 + h * .02, -w * .33, h / 2);
  p.lineTo(-w * .32, -h / 2 + h * .32); p.lineTo(-w * .46, -h / 2 + h * .34); p.lineTo(-w * .5, -h / 2 + h * .1);
  p.closePath();
  return p;
}
function drawShirt(g, L, u) {
  const w = 600 * u, h = 640 * u, path = shirtPath(w, h);
  g.save();
  if (L.glow) { g.shadowColor = L.glow; g.shadowBlur = 60 * u; }
  g.fillStyle = L.c1; g.fill(path); g.shadowBlur = 0; g.clip(path);
  g.fillStyle = L.c2;
  const pat = L.pattern;
  if (pat === 'stripes') for (let x = -w / 2; x < w / 2; x += w / 7) g.fillRect(x, -h, w / 14, h * 2);
  if (pat === 'hoops') for (let y = -h / 2; y < h / 2; y += h / 6) g.fillRect(-w, y, w * 2, h / 12);
  if (pat === 'halves') g.fillRect(0, -h, w, h * 2);
  if (pat === 'sash') { g.save(); g.rotate(-.75); g.fillRect(-w, -h * .07, w * 2, h * .14); g.restore(); }
  if (pat === 'sleeves') { g.fillRect(-w, -h, w * .68, h * 2); g.fillRect(w * .32, -h, w, h * 2); }
  // Shading for depth
  const sh = g.createLinearGradient(-w / 2, 0, w / 2, 0);
  sh.addColorStop(0, 'rgba(0,0,0,.35)'); sh.addColorStop(.3, 'rgba(255,255,255,.08)'); sh.addColorStop(.7, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.4)');
  g.fillStyle = sh; g.fillRect(-w, -h, w * 2, h * 2);
  // Collar and sleeve trim
  g.strokeStyle = L.c3 || L.c2; g.lineWidth = 12 * u;
  g.beginPath(); g.moveTo(-w * .17, -h / 2); g.quadraticCurveTo(0, -h / 2 + h * .07, w * .17, -h / 2); g.stroke();
  g.lineWidth = 10 * u;
  g.beginPath(); g.moveTo(w * .46, -h / 2 + h * .34); g.lineTo(w * .32, -h / 2 + h * .32); g.stroke();
  g.beginPath(); g.moveTo(-w * .46, -h / 2 + h * .34); g.lineTo(-w * .32, -h / 2 + h * .32); g.stroke();
  g.restore();
  // Name and number on the back
  g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = L.tc; g.strokeStyle = L.c3 || 'rgba(0,0,0,.4)';
  if (L.name) {
    const nm = L.name.toUpperCase(), rtl = HE.test(nm);
    let fs = 64 * u; g.font = `700 ${fs}px "${rtl ? 'Rubik' : 'Oswald'}"`;
    while (g.measureText(nm).width > w * .58 && fs > 20 * u) { fs -= 2 * u; g.font = `700 ${fs}px "${rtl ? 'Rubik' : 'Oswald'}"`; }
    g.direction = rtl ? 'rtl' : 'ltr'; g.fillText(nm, 0, -h * .23);
  }
  if (L.num !== '') {
    g.font = `400 ${300 * u}px "Anton"`; g.lineWidth = 8 * u; g.lineJoin = 'round';
    g.strokeText(String(L.num), 0, h * .1); g.fillText(String(L.num), 0, h * .1);
  }
  g.restore();
  return { w, h };
}

// ---------- silhouettes ----------
const SIL = { player: 'שחקן', hood: 'דמות בברדס', keeper: 'שוער' };
function silPath(kind, w, h) {
  const p = new Path2D();
  if (kind === 'hood') {
    p.moveTo(0, -h / 2);
    p.bezierCurveTo(w * .26, -h / 2, w * .36, -h * .2, w * .3, -h * .02);
    p.bezierCurveTo(w * .42, h * .06, w * .5, h * .2, w * .5, h / 2);
    p.lineTo(-w * .5, h / 2);
    p.bezierCurveTo(-w * .5, h * .2, -w * .42, h * .06, -w * .3, -h * .02);
    p.bezierCurveTo(-w * .36, -h * .2, -w * .26, -h / 2, 0, -h / 2); p.closePath();
    return p;
  }
  // Head, neck and shoulders of a player; the keeper has raised arms
  p.moveTo(0, -h * .5);
  p.bezierCurveTo(w * .11, -h * .5, w * .14, -h * .41, w * .13, -h * .33);
  p.bezierCurveTo(w * .125, -h * .26, w * .1, -h * .2, w * .075, -h * .175);
  p.lineTo(w * .08, -h * .11);
  p.bezierCurveTo(w * .2, -h * .085, w * .34, -h * .07, w * .41, -h * .02);
  if (kind === 'keeper') { p.bezierCurveTo(w * .46, -h * .2, w * .48, -h * .38, w * .5, -h * .48); p.lineTo(w * .42, -h * .5); p.bezierCurveTo(w * .38, -h * .34, w * .33, -h * .2, w * .3, -h * .06); }
  else p.bezierCurveTo(w * .47, h * .02, w * .5, h * .12, w * .5, h * .24);
  p.lineTo(w * .5, h / 2); p.lineTo(-w * .5, h / 2);
  if (kind === 'keeper') { p.lineTo(-w * .5, h * .24); p.lineTo(-w * .3, -h * .06); p.bezierCurveTo(-w * .33, -h * .2, -w * .38, -h * .34, -w * .42, -h * .5); p.lineTo(-w * .5, -h * .48); p.bezierCurveTo(-w * .48, -h * .38, -w * .46, -h * .2, -w * .41, -h * .02); }
  else { p.lineTo(-w * .5, h * .24); p.bezierCurveTo(-w * .5, h * .12, -w * .47, h * .02, -w * .41, -h * .02); }
  p.bezierCurveTo(-w * .34, -h * .07, -w * .2, -h * .085, -w * .08, -h * .11);
  p.lineTo(-w * .075, -h * .175);
  p.bezierCurveTo(-w * .1, -h * .2, -w * .125, -h * .26, -w * .13, -h * .33);
  p.bezierCurveTo(-w * .14, -h * .41, -w * .11, -h * .5, 0, -h * .5); p.closePath();
  return p;
}
function drawSil(g, L, u) {
  const w = 640 * u, h = 760 * u, p = silPath(L.kind, w, h);
  g.save();
  g.shadowColor = L.c2; g.shadowBlur = 70 * u;
  const gr = g.createLinearGradient(0, -h / 2, 0, h / 2);
  gr.addColorStop(0, mix(L.c1, '#ffffff', .1)); gr.addColorStop(1, mix(L.c1, '#000000', .6));
  g.fillStyle = gr; g.fill(p); g.shadowBlur = 0;
  g.clip(p);
  // Rim light on the edges
  g.strokeStyle = hexA(L.c2, .9); g.lineWidth = 10 * u; g.stroke(p);
  if (L.kind === 'hood') {
    // Glowing eyes like the team logo
    g.fillStyle = mix(L.c1, '#000000', .75);
    g.beginPath(); g.ellipse(0, -h * .2, w * .17, h * .16, 0, 0, TAU); g.fill();
    g.shadowColor = L.c2; g.shadowBlur = 30 * u; g.fillStyle = '#ffffff';
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * w * .06, -h * .2, w * .035, h * .012, s * -.25, 0, TAU); g.fill(); }
  }
  if (L.num) { g.shadowBlur = 0; g.font = `400 ${220 * u}px "Anton"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = hexA(L.c2, .5); g.fillText(L.num, 0, h * .24); }
  g.restore();
  return { w, h };
}

// ---------- shapes ----------
const SHAPES = { panel: 'לוח', round: 'לוח מעוגל', ribbon: 'סרט', circle: 'עיגול', line: 'קו', slash: 'פס אלכסוני', frame: 'מסגרת', bars: 'פסים מקבילים', box: 'תיבה עם מסגרת' };
function drawShape(g, L, u) {
  const w = L.w * u, h = L.h * u;
  const fill = L.c2 && L.c2 !== L.c1 ? (() => { const gr = g.createLinearGradient(-w / 2, 0, w / 2, 0); gr.addColorStop(0, L.c1); gr.addColorStop(1, L.c2); return gr; })() : L.c1;
  g.fillStyle = fill; g.strokeStyle = L.c1;
  g.beginPath();
  if (L.kind === 'panel') g.rect(-w / 2, -h / 2, w, h);
  if (L.kind === 'round') g.roundRect(-w / 2, -h / 2, w, h, Math.min(w, h) * .2);
  if (L.kind === 'circle') g.ellipse(0, 0, w / 2, h / 2, 0, 0, TAU);
  if (L.kind === 'ribbon') { const k = h * .45; g.moveTo(-w / 2, -h / 2); g.lineTo(w / 2, -h / 2); g.lineTo(w / 2 - k, 0); g.lineTo(w / 2, h / 2); g.lineTo(-w / 2, h / 2); g.lineTo(-w / 2 + k, 0); g.closePath(); }
  if (L.kind === 'slash') { const k = h * .6; g.moveTo(-w / 2 + k, -h / 2); g.lineTo(w / 2, -h / 2); g.lineTo(w / 2 - k, h / 2); g.lineTo(-w / 2, h / 2); g.closePath(); }
  if (L.kind === 'line') { g.rect(-w / 2, -h / 2, w, h); }
  if (L.kind === 'bars') { const n = 5, bw = w / (n * 2 - 1); for (let i = 0; i < n; i++) g.rect(-w / 2 + i * bw * 2, -h / 2, bw, h); }
  if (L.kind === 'box') { g.fillStyle = L.c1; g.roundRect(-w / 2, -h / 2, w, h, 10 * u); g.fill(); g.lineWidth = (L.bw || 4) * u; g.strokeStyle = L.c2 || L.c1; g.stroke(); return { w, h }; }
  if (L.kind === 'frame') { g.rect(-w / 2, -h / 2, w, h); g.lineWidth = (L.bw || 8) * u; g.stroke(); return { w, h }; }
  g.fill();
  return { w, h };
}

// ---------- badge for a team without a logo ----------
function drawBadge(g, L, u) {
  const w = 420 * u, h = 500 * u;
  const p = new Path2D();
  p.moveTo(0, -h / 2); p.lineTo(w / 2, -h * .38); p.lineTo(w / 2, h * .02); p.quadraticCurveTo(w * .45, h * .34, 0, h / 2); p.quadraticCurveTo(-w * .45, h * .34, -w / 2, h * .02); p.lineTo(-w / 2, -h * .38); p.closePath();
  g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 40 * u;
  const gr = g.createLinearGradient(0, -h / 2, 0, h / 2); gr.addColorStop(0, mix(L.c1, '#ffffff', .15)); gr.addColorStop(1, mix(L.c1, '#000000', .45));
  g.fillStyle = gr; g.fill(p); g.shadowBlur = 0;
  g.strokeStyle = L.c2; g.lineWidth = 14 * u; g.stroke(p);
  g.fillStyle = L.c2; g.textAlign = 'center'; g.textBaseline = 'middle';
  const t = (L.text || '?').toUpperCase().slice(0, 4), rtl = HE.test(t);
  let fs = 210 * u; g.font = `400 ${fs}px "${rtl ? 'Rubik' : 'Anton'}"`;
  while (g.measureText(t).width > w * .72) { fs -= 6 * u; g.font = `${rtl ? 900 : 400} ${fs}px "${rtl ? 'Rubik' : 'Anton'}"`; }
  g.direction = rtl ? 'rtl' : 'ltr'; g.fillText(t, 0, h * .02);
  g.restore();
  return { w, h };
}

// ---------- picture ----------
function drawImage(g, L, u) {
  const img = IMG[L.img];
  const base = 600 * u;
  if (!ready(img)) {
    g.fillStyle = 'rgba(255,255,255,.08)'; g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 3 * u; g.setLineDash([14 * u, 10 * u]);
    g.strokeRect(-base / 2, -base / 2, base, base); g.setLineDash([]);
    g.fillStyle = '#fff'; g.font = `700 ${40 * u}px Assistant`; g.textAlign = 'center'; g.fillText('טוען…', 0, 0);
    return { w: base, h: base };
  }
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  const w = base, h = base * ih / iw;
  g.save();
  if (L.flip) g.scale(-1, 1);
  if (L.frame === 'circle' || L.frame === 'round') {
    g.beginPath();
    if (L.frame === 'circle') g.ellipse(0, 0, w / 2, h / 2, 0, 0, TAU); else g.roundRect(-w / 2, -h / 2, w, h, w * .08);
    g.clip();
  }
  let src = img;
  if (L.fade) {
    // Fades the bottom of the picture into the background
    const k = Math.min(1, 1200 / Math.max(iw, ih)), c = document.createElement('canvas'); c.width = Math.round(iw * k); c.height = Math.round(ih * k);
    const cg = c.getContext('2d'); cg.drawImage(img, 0, 0, c.width, c.height); cg.globalCompositeOperation = 'destination-out';
    const fg = cg.createLinearGradient(0, c.height * (1 - L.fade), 0, c.height); fg.addColorStop(0, 'rgba(0,0,0,0)'); fg.addColorStop(1, 'rgba(0,0,0,1)');
    cg.fillStyle = fg; cg.fillRect(0, 0, c.width, c.height); src = c;
  }
  if (L.shadow) { g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 40 * u; g.shadowOffsetX = L.shadow * u; g.shadowOffsetY = L.shadow * u * .6; g.drawImage(src, -w / 2, -h / 2, w, h); g.restore(); }
  if (L.glow) { g.shadowColor = L.glow; g.shadowBlur = 50 * u; }
  g.drawImage(src, -w / 2, -h / 2, w, h);
  if (L.glow && !L.frame) {
    // A second pass makes the outline glow stronger on cut out players
    g.globalAlpha = .6; g.drawImage(src, -w / 2, -h / 2, w, h);
  }
  g.restore();
  if (L.duo) { // Colour wash in the team colour
    g.save(); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = L.duo; g.fillStyle = L.c1 || '#7c3aed'; g.fillRect(-w / 2, -h / 2, w, h); g.restore();
  }
  return { w, h };
}

// ---------- formation ----------
function drawFormation(g, L, u, F) {
  const w = (L.wide ? 1500 : 940) * u, h = (L.wide ? 900 : 1180) * u;
  const f = F[L.form] || F[Object.keys(F)[0]];
  if (L.pitch) {
    g.save();
    g.fillStyle = hexA(L.pc || '#0d3b24', .55); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 4 * u;
    g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 24 * u); g.fill(); g.stroke();
    if (L.wide) { g.beginPath(); g.moveTo(0, -h / 2); g.lineTo(0, h / 2); g.stroke(); g.beginPath(); g.arc(0, 0, h * .14, 0, TAU); g.stroke(); g.strokeRect(-w / 2, -h * .25, w * .14, h * .5); g.strokeRect(w / 2 - w * .14, -h * .25, w * .14, h * .5); }
    else { g.beginPath(); g.moveTo(-w / 2, 0); g.lineTo(w / 2, 0); g.stroke(); g.beginPath(); g.arc(0, 0, w * .14, 0, TAU); g.stroke(); g.strokeRect(-w * .25, h / 2 - h * .14, w * .5, h * .14); g.strokeRect(-w * .25, -h / 2, w * .5, h * .14); }
    g.restore();
  }
  const ms = (L.ms || 1) * u;
  for (const p of f.p) {
    const [id, , , num] = p;
    // Pitch coordinates: x 0..68 across, y 0..105 from our goal
    const px = p[5] / 68, py = p[6] / 105;
    const x = L.wide ? (-w / 2 + w * (.06 + py * .86)) : (-w / 2 + w * (.08 + px * .84));
    const y = L.wide ? (-h / 2 + h * (.08 + (1 - px) * .84)) : (h / 2 - h * (.07 + py * .84));
    const name = (L.names && L.names[id]) || '';
    g.save(); g.translate(x, y);
    if (L.style === 'shirt') {
      g.scale(.2 * ms / u, .2 * ms / u);
      drawShirt(g, { c1: L.c1, c2: L.c2, c3: L.c2, tc: L.tc, pattern: L.pattern || 'plain', name: '', num: L.nums === false ? '' : num }, u);
      g.restore(); g.save(); g.translate(x, y);
    } else {
      g.shadowColor = hexA(L.c1, .9); g.shadowBlur = 26 * ms;
      g.fillStyle = L.c1; g.beginPath(); g.arc(0, 0, 44 * ms, 0, TAU); g.fill(); g.shadowBlur = 0;
      g.lineWidth = 5 * ms; g.strokeStyle = L.c2; g.stroke();
      if (L.nums !== false) { g.fillStyle = L.tc; g.font = `400 ${46 * ms}px "Anton"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(num, 0, 2 * ms); }
    }
    if (name) {
      const rtl = HE.test(name), fs = 34 * ms;
      g.font = `${rtl ? 900 : 700} ${fs}px "${rtl ? 'Rubik' : 'Oswald'}"`; g.direction = rtl ? 'rtl' : 'ltr';
      const t = L.upper && !rtl ? name.toUpperCase() : name, tw = g.measureText(t).width + 22 * ms;
      g.fillStyle = hexA('#000000', .62); g.beginPath(); g.roundRect(-tw / 2, 62 * ms, tw, fs + 16 * ms, 10 * ms); g.fill();
      g.fillStyle = L.nc || '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 0, 62 * ms + (fs + 16 * ms) / 2 + 1);
    }
    g.restore();
  }
  return { w, h };
}

return { IMG, ready, rng, hexA, mix, BG, FX, FONTS, PATTERNS, SIL, SHAPES, drawBg, drawFx, drawText, textBox, drawShirt, drawSil, drawShape, drawBadge, drawImage, drawFormation, fontOf };
})();
