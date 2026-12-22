// Design studio for the manager: match graphics made of layers, exported as a picture or a short video.
{
const $ = (id) => document.getElementById(id);
const SIZES = { story: [1080, 1920, 'סטורי', 'אינסטגרם / וואטסאפ'], post: [1080, 1350, 'פוסט', '4:5 אינסטגרם'], square: [1080, 1080, 'ריבוע', '1:1'], wide: [1920, 1080, 'באנר רחב', 'דיסקורד / X'] };
const TYPES = { bg: 'רקע', text: 'טקסט', image: 'תמונה', shirt: 'חולצה', sil: 'צללית', shape: 'צורה', badge: 'סמל יריבה', formation: 'הרכב', fx: 'אפקט' };
const ANIMS = { up: 'עולה מלמטה', zoom: 'קופץ', fade: 'מופיע', left: 'נכנס מימין', right: 'נכנס משמאל', none: 'בלי' };
const BLENDS = { 'source-over': 'רגיל', screen: 'הבהרה', lighter: 'זוהר', multiply: 'הכהיה', overlay: 'שכבת על', 'soft-light': 'אור רך', color: 'צבע' };
const BRAND = { pur: '#7c3aed', dark: '#2a0f55', lav: '#c9a2ff', gold: '#fbbf24', white: '#ffffff' };

const S = { size: 'story', layers: [], sel: null, id: null, name: '', tpl: 'matchday', undo: [], redo: [], board: {}, boxes: {} };
let NC = null;
const dims = () => SIZES[S.size];
const uid = () => Math.random().toString(36).slice(2, 10);
const seed = () => 1 + Math.floor(Math.random() * 1e6);

// ---------- layers ----------
const base = (type, o) => ({ id: uid(), type, x: .5, y: .5, s: 1, rot: 0, op: 1, blend: 'source-over', anim: 'up', glowC: '', glowB: 0, hidden: false, locked: false, ...o });
const make = {
  bg: (o) => base('bg', { kind: 'stadium', c1: '#3b1478', c2: '#c9a2ff', seed: seed(), anim: 'none', locked: true, zoom: 1, ox: 0, oy: 0, blur: 0, dark: 0, tint: 0, ...o }),
  text: (o) => base('text', { text: 'טקסט', font: 'karantina', size: 120, fill: 'solid', c1: '#ffffff', c2: BRAND.lav, stroke: 0, sc: '#000000', spacing: 0, italic: false, skew: 0, upper: false, align: 'center', lh: 1, ...o }),
  image: (o) => base('image', { img: '', frame: '', flip: false, duo: 0, c1: BRAND.pur, anim: 'zoom', ...o }),
  shirt: (o) => base('shirt', { c1: '#1a0b33', c2: BRAND.pur, c3: BRAND.gold, tc: '#ffffff', pattern: 'plain', name: 'NIGHTMARE', num: '10', anim: 'zoom', ...o }),
  sil: (o) => base('sil', { kind: 'player', c1: '#1a0b33', c2: BRAND.lav, num: '', anim: 'zoom', ...o }),
  shape: (o) => base('shape', { kind: 'round', w: 600, h: 120, c1: BRAND.pur, c2: '', bw: 8, anim: 'fade', ...o }),
  badge: (o) => base('badge', { text: '?', c1: '#26314f', c2: '#e5e7eb', anim: 'zoom', ...o }),
  formation: (o) => base('formation', { form: '3-5-2', style: 'circle', pitch: true, wide: false, c1: BRAND.pur, c2: BRAND.gold, tc: '#ffffff', nc: '#ffffff', ms: 1, names: {}, nums: true, anim: 'fade', ...o }),
  fx: (o) => base('fx', { kind: 'particles', c1: BRAND.lav, c2: BRAND.gold, amt: 1, seed: seed(), anim: 'none', locked: true, ...o }),
};
const moveable = (L) => !['bg', 'fx'].includes(L.type) || (L.type === 'fx' && ['flare', 'lightning'].includes(L.kind));
const nameOf = (L) => L.type === 'text' ? L.text.split('\n')[0].slice(0, 22) || 'טקסט' : L.type === 'bg' ? 'רקע · ' + Art.BG[L.kind][0] : L.type === 'fx' ? Art.FX[L.kind] : L.type === 'image' ? (L.img === 'logo' ? 'הלוגו שלנו' : 'תמונה') : L.type === 'shirt' ? 'חולצה ' + (L.num || '') : L.type === 'sil' ? Art.SIL[L.kind] : L.type === 'shape' ? Art.SHAPES[L.kind] : L.type === 'badge' ? 'סמל ' + L.text : L.type === 'formation' ? 'הרכב ' + L.form : TYPES[L.type];

// ---------- board data ----------
const board = () => S.board || {};
const match = () => board().match || {};
const opp = () => match().opp || 'היריבה';
const formKey = () => (match().f && F[match().f]) ? match().f : (F['3-5-2'] ? '3-5-2' : Object.keys(F)[0]);
function lineup(form) {
  const out = {};
  for (const p of F[form].p) out[p[0]] = (form === match().f && match().p?.[p[0]]) || board().names?.[form + ':' + p[0]]?.n || '';
  return out;
}
const when = () => {
  const m = match(); let d = '';
  if (m.date) { const [y, mo, da] = m.date.split('-'); d = `${+da}.${+mo}`; }
  return [d, m.time].filter(Boolean).join(' · ') || 'היום · 21:00';
};
const initials = (t) => { const w = t.trim().split(/\s+/); return (w.length > 1 ? w.map((x) => x[0]).join('') : t.slice(0, 3)).slice(0, 3); };

// ---------- templates ----------
// Each one builds its layers for the chosen size. a = height / width
const TPL = {
  matchday: ['MATCH DAY', (a) => {
    const wide = a < 1, tall = a > 1.5;
    return [
      make.bg({ kind: 'stadium', c1: '#3b1478', c2: '#c9a2ff' }),
      make.fx({ kind: 'beams', c1: '#c9a2ff', amt: .9 }),
      make.fx({ kind: 'smoke', c1: '#7c3aed', amt: .8 }),
      make.text({ text: tall ? 'MATCH\nDAY' : 'MATCH DAY', font: 'anton', size: tall ? 230 : wide ? 190 : 170, fill: 'chrome', lh: .92, x: wide ? .3 : .5, y: tall ? .2 : wide ? .32 : .17, glowC: '#7c3aed', glowB: 40, anim: 'zoom' }),
      make.text({ text: 'PRO CLUBS · 11V11', font: 'oswald', size: 44, c1: BRAND.gold, spacing: 10, x: wide ? .3 : .5, y: tall ? .335 : wide ? .55 : .3, anim: 'fade' }),
      make.image({ img: 'logo', x: wide ? .6 : .27, y: tall ? .52 : wide ? .48 : .55, s: tall ? .6 : wide ? .55 : .5, glowC: '#7c3aed', glowB: 50, anim: 'left' }),
      make.text({ text: 'VS', font: 'anton', size: 130, fill: 'gold', x: wide ? .75 : .5, y: tall ? .53 : wide ? .48 : .55, glowC: '#000000', glowB: 30, anim: 'zoom' }),
      make.badge({ text: initials(opp()), x: wide ? .9 : .73, y: tall ? .52 : wide ? .48 : .55, s: tall ? .62 : wide ? .55 : .5, anim: 'right' }),
      make.text({ text: 'NIGHTMARECAMP', font: 'oswald', size: 40, x: wide ? .6 : .27, y: tall ? .63 : wide ? .78 : .75, anim: 'up' }),
      make.text({ text: opp(), font: 'rubik', size: 46, x: wide ? .9 : .73, y: tall ? .63 : wide ? .78 : .75, upper: true, anim: 'up' }),
      make.shape({ kind: 'ribbon', w: wide ? 760 : 820, h: 120, c1: BRAND.gold, x: wide ? .3 : .5, y: tall ? .8 : wide ? .74 : .88 }),
      make.text({ text: when(), font: 'rubik', size: 64, c1: '#1a0b33', x: wide ? .3 : .5, y: tall ? .8 : wide ? .74 : .88 }),
      make.fx({ kind: 'particles', c1: '#e9d5ff', amt: .7 }),
      make.fx({ kind: 'grain', amt: .8 }),
      make.fx({ kind: 'vignette', amt: .8 }),
    ];
  }],
  motm: ['MAN OF THE MATCH', (a) => {
    const wide = a < 1, tall = a > 1.5;
    const star = Object.values(lineup(formKey())).find(Boolean) || 'שם השחקן';
    return [
      make.bg({ kind: 'rays', c1: '#2a0f55', c2: BRAND.gold }),
      make.fx({ kind: 'glow', c1: '#7c3aed', amt: 1 }),
      make.text({ text: tall ? 'MAN OF\nTHE MATCH' : 'MAN OF THE MATCH', font: 'anton', size: tall ? 170 : wide ? 130 : 120, fill: 'gold', lh: .95, x: wide ? .3 : .5, y: tall ? .14 : wide ? .3 : .1, glowC: '#000000', glowB: 40, anim: 'zoom' }),
      make.shirt({ name: /[a-z]/i.test(star) ? star : 'NIGHTMARE', num: '10', c1: '#1a0b33', c2: '#3b1478', c3: BRAND.gold, tc: BRAND.gold, x: wide ? .72 : .5, y: tall ? .5 : wide ? .6 : .52, s: tall ? 1.3 : wide ? 1.05 : .9, rot: -4, glowC: BRAND.gold, glowB: 60 }),
      make.fx({ kind: 'flare', c1: BRAND.gold, x: wide ? .86 : .78, y: tall ? .32 : wide ? .28 : .3, s: .7, amt: .8, locked: false }),
      make.shape({ kind: 'slash', w: wide ? 820 : 900, h: 150, c1: '#120a24', c2: '#3b1478', x: wide ? .3 : .5, y: tall ? .82 : wide ? .55 : .83, op: .92 }),
      make.text({ text: star, font: 'rubik', size: 96, x: wide ? .3 : .5, y: tall ? .82 : wide ? .55 : .83, upper: true, glowC: '#7c3aed', glowB: 30 }),
      make.shape({ kind: 'circle', w: 190, h: 190, c1: BRAND.gold, x: wide ? .53 : .82, y: tall ? .72 : wide ? .3 : .68, anim: 'zoom' }),
      make.text({ text: '9.5', font: 'anton', size: 90, c1: '#1a0b33', x: wide ? .53 : .82, y: tall ? .72 : wide ? .3 : .68, anim: 'zoom' }),
      make.text({ text: '2 גולים · בישול', font: 'rubikm', size: 52, c1: BRAND.lav, x: wide ? .3 : .5, y: tall ? .89 : wide ? .7 : .93 }),
      make.image({ img: 'logo', x: wide ? .08 : .12, y: wide ? .12 : tall ? .06 : .08, s: .22, anim: 'fade' }),
      make.fx({ kind: 'particles', c1: BRAND.gold, amt: .8 }),
      make.fx({ kind: 'grain', amt: .7 }),
      make.fx({ kind: 'vignette', amt: .7 }),
    ];
  }],
  lineup: ['LINEUP', (a) => {
    const wide = a < 1, tall = a > 1.5, sq = a === 1, f = formKey();
    return [
      make.bg({ kind: 'grid', c1: '#2a0f55', c2: '#c9a2ff' }),
      make.fx({ kind: 'beams', c1: '#a78bfa', amt: .5 }),
      make.text({ text: 'STARTING XI', font: 'anton', size: tall ? 150 : wide ? 150 : sq ? 96 : 110, fill: 'chrome', x: wide ? .22 : .5, y: tall ? .09 : wide ? .3 : .07, glowC: '#7c3aed', glowB: 30, anim: 'zoom' }),
      make.text({ text: `${f} · נגד ${opp()}`, font: 'rubik', size: wide ? 56 : sq ? 42 : 50, c1: BRAND.gold, x: wide ? .22 : .5, y: tall ? .155 : wide ? .45 : sq ? .125 : .135, anim: 'fade' }),
      make.formation({ form: f, names: lineup(f), wide, x: wide ? .66 : .5, y: tall ? .58 : wide ? .5 : sq ? .585 : .57, s: tall ? 1.05 : wide ? .62 : sq ? .66 : .87 }),
      make.image({ img: 'logo', x: wide ? .22 : .88, y: wide ? .72 : tall ? .06 : .07, s: wide ? .45 : .18, anim: 'fade' }),
      make.text({ text: when(), font: 'rubikm', size: 44, c1: '#e9d5ff', x: wide ? .22 : .5, y: tall ? .965 : wide ? .9 : .975, anim: 'fade' }),
      make.fx({ kind: 'grain', amt: .6 }),
      make.fx({ kind: 'vignette', amt: .6 }),
    ];
  }],
  result: ['FULL TIME', (a) => {
    const wide = a < 1, tall = a > 1.5;
    return [
      make.bg({ kind: 'lightning', c1: '#2a0f55', c2: '#c4b5fd' }),
      make.fx({ kind: 'confetti', c1: BRAND.gold, c2: '#a78bfa', amt: .6 }),
      make.text({ text: 'FULL TIME', font: 'anton', size: tall ? 200 : 160, fill: 'chrome', x: .5, y: tall ? .16 : wide ? .17 : .14, glowC: '#7c3aed', glowB: 40, anim: 'zoom' }),
      make.image({ img: 'logo', x: wide ? .2 : .17, y: tall ? .45 : .48, s: tall ? .42 : .4, anim: 'left' }),
      make.badge({ text: initials(opp()), x: wide ? .8 : .83, y: tall ? .45 : .48, s: tall ? .42 : .4, anim: 'right' }),
      make.text({ text: '3 : 1', font: 'anton', size: tall ? 200 : 190, fill: 'gold', x: .5, y: tall ? .45 : .48, glowC: '#000000', glowB: 40, anim: 'zoom' }),
      make.text({ text: 'NIGHTMARECAMP', font: 'oswald', size: 34, x: wide ? .2 : .17, y: tall ? .55 : .69, anim: 'up' }),
      make.text({ text: opp(), font: 'rubik', size: 40, upper: true, x: wide ? .8 : .83, y: tall ? .55 : .69, anim: 'up' }),
      make.shape({ kind: 'round', w: 860, h: 230, c1: '#120a24', op: .75, x: .5, y: tall ? .76 : .86, anim: 'fade' }),
      make.text({ text: '⚽ שם 12׳  ⚽ שם 54׳\n⚽ שם 88׳', font: 'rubikm', size: 50, lh: 1.25, x: .5, y: tall ? .76 : .86 }),
      make.fx({ kind: 'grain', amt: .7 }),
      make.fx({ kind: 'vignette', amt: .7 }),
    ];
  }],
  blank: ['ריק', () => [make.bg({ kind: 'smoke', c1: '#2a0f55', c2: '#7c3aed' }), make.fx({ kind: 'grain', amt: .6 })]],
};

// ---------- drawing ----------
const ease = (p, k) => k === 'zoom' ? 1 + 2.2 * Math.pow(p - 1, 3) + 1.2 * Math.pow(p - 1, 2) : 1 - Math.pow(1 - p, 3);
function render(g, W, H, t, boxes) {
  const u = Math.min(W, H) / 1080;
  let order = 0;
  for (const L of S.layers) {
    if (L.hidden) continue;
    let op = L.op, dx = 0, dy = 0, sc = 1;
    if (t != null && L.anim !== 'none' && L.type !== 'bg' && L.type !== 'fx') {
      const p = Math.min(1, Math.max(0, (t - .25 - order * .14) / .7)), e = ease(p, L.anim);
      if (p <= 0) { order++; continue; }
      op *= L.anim === 'zoom' ? Math.min(1, p * 3) : p;
      if (L.anim === 'up') dy = (1 - e) * 160 * u;
      if (L.anim === 'left') dx = (1 - e) * 300 * u;
      if (L.anim === 'right') dx = -(1 - e) * 300 * u;
      if (L.anim === 'zoom') sc = .35 + .65 * e;
      order++;
    }
    g.save();
    g.globalAlpha = op; g.globalCompositeOperation = L.blend || 'source-over';
    if (L.type === 'bg') { Art.drawBg(g, L, W, H); g.restore(); continue; }
    if (L.type === 'fx') { Art.drawFx(g, L, W, H, t || 0); g.restore(); if (boxes && moveable(L)) boxes[L.id] = { cx: L.x * W, cy: L.y * H, w: 300 * u * L.s, h: 300 * u * L.s, rot: 0 }; continue; }
    g.translate(L.x * W + dx, L.y * H + dy); g.rotate(L.rot * Math.PI / 180); g.scale(L.s * sc, L.s * sc);
    if (L.glowB) { g.shadowColor = L.glowC || '#7c3aed'; g.shadowBlur = L.glowB * u * L.s; }
    const draw = { text: Art.drawText, image: Art.drawImage, shirt: Art.drawShirt, sil: Art.drawSil, shape: Art.drawShape, badge: Art.drawBadge, formation: (gg, LL, uu) => Art.drawFormation(gg, LL, uu, F) }[L.type];
    const box = draw(g, L, u);
    g.restore();
    if (boxes) boxes[L.id] = { cx: L.x * W, cy: L.y * H, w: box.w * L.s, h: box.h * L.s, rot: L.rot };
  }
}

// ---------- stage ----------
const cv = $('cv'), g = cv.getContext('2d');
let view = 1; // canvas pixels per design pixel
function fit() {
  const [W, H] = dims(), box = $('stage').getBoundingClientRect(), pad = 16;
  const k = Math.min((box.width - pad * 2) / W, (box.height - pad * 2) / H);
  cv.style.width = Math.floor(W * k) + 'px'; cv.style.height = Math.floor(H * k) + 'px';
  const dpr = Math.min(devicePixelRatio || 1, 2);
  view = Math.min(1, (W * k * dpr) / W);
  cv.width = Math.round(W * view); cv.height = Math.round(H * view);
  draw();
}
let queued = false, guides = [];
function draw() {
  if (queued) return; queued = true;
  requestAnimationFrame(() => {
    queued = false;
    const [W, H] = dims();
    g.setTransform(view, 0, 0, view, 0, 0); g.clearRect(0, 0, W, H);
    S.boxes = {};
    render(g, W, H, null, S.boxes);
    overlay(W, H);
  });
}
const shown = () => cv.getBoundingClientRect().width / dims()[0];
function overlay(W, H) {
  const L = S.layers.find((l) => l.id === S.sel), b = L && S.boxes[L.id];
  g.save(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  const px = 1 / shown();
  for (const [kind, v] of guides) { g.strokeStyle = '#f472b6'; g.lineWidth = 2 * px; g.beginPath(); if (kind === 'x') { g.moveTo(v, 0); g.lineTo(v, H); } else { g.moveTo(0, v); g.lineTo(W, v); } g.stroke(); }
  if (b && !L.hidden) {
    g.translate(b.cx, b.cy); g.rotate(b.rot * Math.PI / 180);
    g.strokeStyle = '#fbbf24'; g.lineWidth = 2 * px; g.setLineDash([8 * px, 6 * px]);
    g.strokeRect(-b.w / 2, -b.h / 2, b.w, b.h); g.setLineDash([]);
    if (!L.locked && L.type !== 'fx') for (const [hx, hy] of handles(b)) { g.fillStyle = '#fbbf24'; g.beginPath(); g.arc(hx, hy, 11 * px, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#000'; g.lineWidth = 2 * px; g.stroke(); }
  }
  g.restore();
}
// Scale handle at a corner, rotate handle above the box
const handles = (b) => [[b.w / 2, b.h / 2], [0, -b.h / 2 - 46 / shown()]];

const toDesign = (e) => { const r = cv.getBoundingClientRect(), [W] = dims(), k = r.width / W; return [(e.clientX - r.left) / k, (e.clientY - r.top) / k]; };
const local = (b, x, y) => { const a = -b.rot * Math.PI / 180, dx = x - b.cx, dy = y - b.cy; return [dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)]; };
function hit(x, y) {
  for (let i = S.layers.length - 1; i >= 0; i--) {
    const L = S.layers[i], b = S.boxes[L.id];
    if (!b || L.hidden || !moveable(L)) continue;
    const [lx, ly] = local(b, x, y);
    if (Math.abs(lx) <= b.w / 2 && Math.abs(ly) <= b.h / 2) return L;
  }
  return null;
}

const pts = new Map(); let drag = null;
cv.addEventListener('pointerdown', (e) => {
  cv.setPointerCapture(e.pointerId);
  const [x, y] = toDesign(e); pts.set(e.pointerId, [x, y]);
  const cur = S.layers.find((l) => l.id === S.sel), b = cur && S.boxes[cur.id];
  if (pts.size === 2 && cur && !cur.locked) {
    const [a, c] = [...pts.values()];
    drag = { mode: 'pinch', L: cur, d0: Math.hypot(c[0] - a[0], c[1] - a[1]), a0: Math.atan2(c[1] - a[1], c[0] - a[0]), s0: cur.s, r0: cur.rot };
    return;
  }
  if (cur && b && !cur.locked && cur.type !== 'fx') {
    const [lx, ly] = local(b, x, y), r = 26 / shown();
    const [sh, rh] = handles(b);
    if (Math.hypot(lx - sh[0], ly - sh[1]) < r) { mark(); drag = { mode: 'scale', L: cur, d0: Math.hypot(x - b.cx, y - b.cy), s0: cur.s }; return; }
    if (Math.hypot(lx - rh[0], ly - rh[1]) < r) { mark(); drag = { mode: 'rotate', L: cur, cx: b.cx, cy: b.cy }; return; }
  }
  const L = hit(x, y);
  if (L) { if (S.sel !== L.id) select(L.id); if (!L.locked) { mark(); drag = { mode: 'move', L, x0: x, y0: y, lx: L.x, ly: L.y }; } }
  else if (pts.size === 1) select(null);
});
cv.addEventListener('pointermove', (e) => {
  if (!pts.has(e.pointerId)) return;
  const [x, y] = toDesign(e); pts.set(e.pointerId, [x, y]);
  if (!drag) return;
  const [W, H] = dims(), L = drag.L;
  if (drag.mode === 'move') {
    let nx = drag.lx + (x - drag.x0) / W, ny = drag.ly + (y - drag.y0) / H;
    guides = []; const snap = 10 / shown();
    if (Math.abs(nx * W - W / 2) < snap) { nx = .5; guides.push(['x', W / 2]); }
    if (Math.abs(ny * H - H / 2) < snap) { ny = .5; guides.push(['y', H / 2]); }
    L.x = nx; L.y = ny;
  } else if (drag.mode === 'scale') {
    const b = S.boxes[L.id]; L.s = Math.max(.05, Math.min(8, drag.s0 * Math.hypot(x - b.cx, y - b.cy) / drag.d0));
  } else if (drag.mode === 'rotate') {
    let r = Math.atan2(y - drag.cy, x - drag.cx) * 180 / Math.PI + 90;
    r = ((r + 180) % 360 + 360) % 360 - 180;
    for (const s of [-180, -90, 0, 90, 180]) if (Math.abs(r - s) < 4) r = s;
    L.rot = Math.round(r);
  } else if (drag.mode === 'pinch' && pts.size === 2) {
    const [a, c] = [...pts.values()];
    L.s = Math.max(.05, Math.min(8, drag.s0 * Math.hypot(c[0] - a[0], c[1] - a[1]) / drag.d0));
    L.rot = Math.round(drag.r0 + (Math.atan2(c[1] - a[1], c[0] - a[0]) - drag.a0) * 180 / Math.PI);
  }
  draw(); syncFields();
});
const up = (e) => { pts.delete(e.pointerId); if (pts.size === 0) { drag = null; guides = []; draw(); } else if (drag?.mode === 'pinch') drag = null; };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', (e) => { const L = S.layers.find((l) => l.id === S.sel); if (!L || L.locked || !moveable(L)) return; e.preventDefault(); mark(); L.s = Math.max(.05, Math.min(8, L.s * (e.deltaY < 0 ? 1.06 : 1 / 1.06))); draw(); syncFields(); }, { passive: false });
new ResizeObserver(fit).observe($('stage'));

// ---------- history ----------
let lastMark = 0;
const snap = () => JSON.stringify({ size: S.size, layers: S.layers });
function mark() {
  const now = Date.now();
  if (now - lastMark > 700) { S.undo.push(snap()); if (S.undo.length > 60) S.undo.shift(); S.redo = []; }
  lastMark = now; dirty(true); tools();
}
function restore(json) { const o = JSON.parse(json); S.size = o.size; S.layers = o.layers; if (!S.layers.some((l) => l.id === S.sel)) S.sel = null; sizes(); fit(); layersList(); props(); tools(); }
$('undo').onclick = () => { if (!S.undo.length) return; S.redo.push(snap()); restore(S.undo.pop()); lastMark = 0; };
$('redo').onclick = () => { if (!S.redo.length) return; S.undo.push(snap()); restore(S.redo.pop()); lastMark = 0; };
function tools() { $('undo').disabled = !S.undo.length; $('redo').disabled = !S.redo.length; }
let isDirty = false;
const dirty = (v) => { isDirty = v; $('save').classList.toggle('on', v); };
addEventListener('beforeunload', (e) => { if (isDirty) e.preventDefault(); });
addEventListener('keydown', (e) => {
  if (e.target.closest('input,textarea,select')) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); (e.shiftKey ? $('redo') : $('undo')).click(); }
  if ((e.key === 'Delete' || e.key === 'Backspace') && S.sel) { e.preventDefault(); act('del'); }
  const L = S.layers.find((l) => l.id === S.sel);
  if (L && !L.locked && moveable(L) && e.key.startsWith('Arrow')) { e.preventDefault(); mark(); const st = e.shiftKey ? .02 : .003; if (e.key === 'ArrowLeft') L.x -= st; if (e.key === 'ArrowRight') L.x += st; if (e.key === 'ArrowUp') L.y -= st; if (e.key === 'ArrowDown') L.y += st; draw(); }
});

// ---------- panels ----------
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function tab(name) {
  for (const b of document.querySelectorAll('#tabs [data-t]')) b.setAttribute('aria-selected', b.dataset.t === name);
  for (const p of document.querySelectorAll('.pane')) p.hidden = p.id !== 'p-' + name;
  document.body.dataset.tab = name;
  if (name === 'layers') layersList();
  if (name === 'edit') props();
  if (name === 'tpl') thumbs();
}
$('tabs').onclick = (e) => {
  const b = e.target.closest('[data-t]'); if (!b) return;
  if (b.dataset.t !== 'bg') return tab(b.dataset.t);
  // The background is a layer like any other; this opens its settings
  const bg = S.layers.find((l) => l.type === 'bg'); if (!bg) return;
  select(bg.id); for (const x of $('tabs').children) x.setAttribute('aria-selected', x === b);
};

function select(id) {
  S.sel = id; draw();
  if (id) tab('edit'); else if (document.body.dataset.tab === 'edit') props();
  layersList();
}

// Layer list: top of the picture first
function layersList() {
  const el = $('p-layers');
  el.innerHTML = `<p class="hint">גרור באצבע על התמונה כדי להזיז. שתי אצבעות מגדילות ומסובבות.</p><ol class="ll">${[...S.layers].reverse().map((L) => `<li class="${L.id === S.sel ? 'on' : ''}${L.hidden ? ' off' : ''}" data-id="${L.id}">
<button class="nm" data-a="pick"><span class="ty">${TYPES[L.type]}</span>${esc(nameOf(L))}</button>
<button class="ic" data-a="eye" aria-label="${L.hidden ? 'הצג' : 'הסתר'}" aria-pressed="${!L.hidden}">${L.hidden ? '◌' : '◉'}</button>
<button class="ic" data-a="lock" aria-label="${L.locked ? 'שחרר נעילה' : 'נעל'}" aria-pressed="${L.locked}">${L.locked ? '🔒' : '🔓'}</button>
<button class="ic" data-a="up" aria-label="למעלה">▲</button><button class="ic" data-a="down" aria-label="למטה">▼</button></li>`).join('')}</ol>`;
}
$('p-layers').onclick = (e) => {
  const b = e.target.closest('[data-a]'), li = e.target.closest('[data-id]'); if (!b || !li) return;
  const L = S.layers.find((l) => l.id === li.dataset.id), i = S.layers.indexOf(L);
  if (b.dataset.a === 'pick') return select(L.id);
  mark();
  if (b.dataset.a === 'eye') L.hidden = !L.hidden;
  if (b.dataset.a === 'lock') L.locked = !L.locked;
  if (b.dataset.a === 'up' && i < S.layers.length - 1) S.layers.splice(i, 2, S.layers[i + 1], L);
  if (b.dataset.a === 'down' && i > 0) S.layers.splice(i - 1, 2, L, S.layers[i - 1]);
  draw(); layersList();
};

// Property editor for the selected layer
const F_ = {
  color: (k, t) => `<label class="cl"><input type="color" data-k="${k}"><span>${t}</span></label>`,
  range: (k, t, a, b, s) => `<label class="rg"><span>${t}<output data-o="${k}"></output></span><input type="range" data-k="${k}" min="${a}" max="${b}" step="${s}"></label>`,
  select: (k, t, o) => `<label class="sl"><span>${t}</span><select data-k="${k}">${Object.entries(o).map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select></label>`,
  text: (k, t, big) => `<label class="tx"><span>${t}</span>${big ? `<textarea data-k="${k}" rows="2"></textarea>` : `<input data-k="${k}">`}</label>`,
  check: (k, t) => `<label class="ck"><input type="checkbox" data-k="${k}"><span>${t}</span></label>`,
  chips: (k, o) => `<div class="chips" data-chips="${k}">${Object.entries(o).map(([v, n]) => `<button data-v="${v}">${n}</button>`).join('')}</div>`,
};
const FILLS = { solid: 'צבע', gold: 'זהב', chrome: 'כרום', grad: 'מעבר צבע' };
function fieldsFor(L) {
  const h = [];
  if (L.type === 'text') h.push(F_.text('text', 'הטקסט', true), F_.select('font', 'גופן', Object.fromEntries(Object.entries(Art.FONTS).map(([k, v]) => [k, v[2]]))), F_.chips('fill', FILLS), `<div class="row">${F_.color('c1', 'צבע')}${F_.color('c2', 'צבע 2')}</div>`, F_.range('spacing', 'ריווח אותיות', -10, 60, 1), F_.range('stroke', 'קו מתאר', 0, 20, 1), F_.color('sc', 'צבע קו מתאר'), F_.range('skew', 'הטיה', 0, .45, .01), F_.range('lh', 'מרווח שורות', .7, 1.8, .02), F_.select('align', 'יישור', { center: 'מרכז', start: 'התחלה', end: 'סוף' }), `<div class="row">${F_.check('upper', 'אותיות גדולות')}${F_.check('outline', 'רק קו מתאר')}</div>`);
  if (L.type === 'image') h.push(`<div class="row"><button class="wide" data-do="replace">החלפת תמונה</button>${L.img !== 'logo' ? '<button class="wide" data-do="cut">הסרת רקע</button>' : ''}</div>`, F_.select('frame', 'מסגרת', { '': 'בלי', circle: 'עיגול', round: 'פינות מעוגלות' }), F_.range('duo', 'צביעה בצבע', 0, .9, .05), F_.color('c1', 'צבע הצביעה'), F_.check('flip', 'היפוך'));
  if (L.type === 'shirt') h.push(F_.text('name', 'שם על החולצה'), F_.text('num', 'מספר'), F_.select('pattern', 'דוגמה', Art.PATTERNS), `<div class="row">${F_.color('c1', 'צבע ראשי')}${F_.color('c2', 'צבע דוגמה')}</div><div class="row">${F_.color('c3', 'צווארון')}${F_.color('tc', 'שם ומספר')}</div>`);
  if (L.type === 'sil') h.push(F_.chips('kind', Art.SIL), F_.text('num', 'מספר על הגוף'), `<div class="row">${F_.color('c1', 'גוף')}${F_.color('c2', 'אור')}</div>`, '<button class="wide" data-do="swap-photo">החלפה בתמונה של שחקן</button>', '<button class="wide" data-do="swap-shirt">החלפה בחולצה</button>');
  if (L.type === 'shape') h.push(F_.chips('kind', Art.SHAPES), F_.range('w', 'רוחב', 10, 2200, 5), F_.range('h', 'גובה', 4, 2200, 2), `<div class="row">${F_.color('c1', 'צבע')}${F_.color('c2', 'צבע 2')}</div>`, '<button class="wide" data-do="nograd">בלי מעבר צבע</button>', F_.range('bw', 'עובי מסגרת', 2, 60, 1));
  if (L.type === 'badge') h.push(F_.text('text', 'אותיות (עד 4)'), `<div class="row">${F_.color('c1', 'רקע')}${F_.color('c2', 'אותיות ומסגרת')}</div>`, '<button class="wide" data-do="swap-logo">החלפה בלוגו של היריבה</button>');
  if (L.type === 'formation') h.push(F_.select('form', 'מערך', Object.fromEntries(Object.keys(F).map((k) => [k, k]))), '<button class="wide" data-do="fill">מילוי השמות מההרכב בלוח</button>', F_.chips('style', { circle: 'עיגולים', shirt: 'חולצות' }), `<div class="row">${F_.check('pitch', 'מגרש')}${F_.check('wide', 'לרוחב')}${F_.check('nums', 'מספרים')}</div>`, `<div class="row">${F_.color('c1', 'שחקן')}${F_.color('c2', 'מסגרת')}</div><div class="row">${F_.color('tc', 'מספר')}${F_.color('nc', 'שם')}</div>`, F_.range('ms', 'גודל השחקנים', .5, 1.8, .05), `<details><summary>שמות לפי עמדה</summary>${F[L.form].p.map((p) => `<label class="tx"><span>${p[3]} · ${p[4]}</span><input data-name="${p[0]}" value="${esc(L.names[p[0]] || '')}"></label>`).join('')}</details>`);
  if (L.type === 'fx') h.push(F_.select('kind', 'אפקט', Art.FX), F_.color('c1', 'צבע'), F_.range('amt', 'עוצמה', 0, 2, .05), '<button class="wide" data-do="reseed">ערבוב</button>');
  if (L.type === 'bg') h.push(F_.chips('kind', Object.fromEntries(Object.entries(Art.BG).map(([k, v]) => [k, v[0]]))), `<div class="row">${F_.color('c1', 'צבע ראשי')}${F_.color('c2', 'צבע אור')}</div>`, '<div class="row"><button class="wide" data-do="bgimg">העלאת תמונת רקע</button><button class="wide" data-do="reseed">ערבוב</button></div>');
  if (L.type === 'bg' && L.kind === 'image') h.push(F_.range('zoom', 'זום', 1, 3, .02), F_.range('ox', 'הזזה לרוחב', -.5, .5, .01), F_.range('oy', 'הזזה לגובה', -.5, .5, .01), F_.range('blur', 'טשטוש', 0, 30, 1), F_.range('dark', 'הכהיה', 0, .9, .05), F_.range('tint', 'צביעה בצבע הראשי', 0, 1, .05));
  // Shared settings
  const common = [];
  if (moveable(L) && L.type !== 'fx') common.push(F_.range('s', 'גודל', .05, 4, .01), F_.range('rot', 'סיבוב', -180, 180, 1));
  if (L.type === 'fx' && moveable(L)) common.push(F_.range('s', 'גודל', .2, 4, .05));
  common.push(F_.range('op', 'שקיפות', 0, 1, .02), F_.select('blend', 'מיזוג', BLENDS));
  if (!['bg', 'fx'].includes(L.type)) common.push(`<div class="row">${F_.color('glowC', 'צבע זוהר')}</div>`, F_.range('glowB', 'זוהר וצל', 0, 160, 2), F_.select('anim', 'כניסה בסרטון', ANIMS));
  return h.join('') + `<h3>כללי</h3>` + common.join('');
}
function props() {
  const el = $('p-edit'), L = S.layers.find((l) => l.id === S.sel);
  if (!L) { el.innerHTML = '<p class="empty">בחר שכבה: לחיצה על משהו בתמונה, או ברשימת השכבות.</p>'; return; }
  el.innerHTML = `<div class="eh"><b>${TYPES[L.type]}</b><div class="acts">
${moveable(L) ? '<button data-act="center" title="מרכוז">מרכוז</button>' : ''}<button data-act="dup">שכפול</button><button data-act="front">קדימה</button><button data-act="back">אחורה</button><button data-act="lock">${L.locked ? 'שחרור' : 'נעילה'}</button><button data-act="del" class="danger">מחיקה</button></div></div>` + fieldsFor(L);
  syncFields();
}
function syncFields() {
  const L = S.layers.find((l) => l.id === S.sel), el = $('p-edit'); if (!L) return;
  for (const i of el.querySelectorAll('[data-k]')) {
    const v = L[i.dataset.k];
    if (i === document.activeElement && i.type !== 'range') continue;
    if (i.type === 'checkbox') i.checked = i.dataset.k === 'nums' ? v !== false : !!v;
    else if (i.type === 'color') i.value = /^#[0-9a-f]{6}$/i.test(v || '') ? v : '#000000';
    else i.value = v ?? '';
  }
  for (const o of el.querySelectorAll('[data-o]')) { const v = L[o.dataset.o]; o.value = typeof v === 'number' ? (Math.abs(v) < 5 && !Number.isInteger(v) ? v.toFixed(2) : v) : ''; }
  for (const c of el.querySelectorAll('[data-chips]')) for (const b of c.children) b.setAttribute('aria-pressed', String(L[c.dataset.chips]) === b.dataset.v);
}
$('p-edit').addEventListener('input', (e) => {
  const L = S.layers.find((l) => l.id === S.sel); if (!L) return;
  const i = e.target;
  if (i.dataset.name) { mark(); L.names = { ...L.names, [i.dataset.name]: i.value }; draw(); return; }
  if (!i.dataset.k) return;
  mark();
  const k = i.dataset.k;
  L[k] = i.type === 'checkbox' ? i.checked : i.type === 'range' ? +i.value : i.value;
  if (k === 'glowC' && !L.glowB) L.glowB = 40;
  syncFields(); draw();
  if (k === 'text' || k === 'kind' || k === 'form') layersList();
  if (k === 'form') props();
});
$('p-edit').addEventListener('click', async (e) => {
  const L = S.layers.find((l) => l.id === S.sel); if (!L) return;
  const chip = e.target.closest('[data-chips] button');
  if (chip) { mark(); L[chip.parentElement.dataset.chips] = chip.dataset.v; if (L.type === 'bg' && chip.dataset.v === 'image' && !L.img) pickImage('bg', L); draw(); props(); layersList(); return; }
  const a = e.target.closest('[data-act]'); if (a) return act(a.dataset.act);
  const d = e.target.closest('[data-do]')?.dataset.do; if (!d) return;
  if (d === 'reseed') { mark(); L.seed = seed(); draw(); }
  if (d === 'nograd') { mark(); L.c2 = ''; draw(); }
  if (d === 'fill') { mark(); L.names = lineup(L.form); props(); draw(); }
  if (d === 'bgimg') pickImage('bg', L);
  if (d === 'replace') pickImage('replace', L);
  if (d === 'cut') cutLayer(L);
  if (d === 'swap-photo') pickImage('swap', L);
  if (d === 'swap-shirt') swap(L, make.shirt({ num: L.num || '10' }));
  if (d === 'swap-logo') pickImage('swap', L, false);
});
function swap(L, N) {
  mark();
  Object.assign(N, { x: L.x, y: L.y, s: L.s * (L.type === 'sil' ? 1.1 : 1), rot: L.rot, glowC: L.glowC, glowB: L.glowB, anim: L.anim });
  S.layers[S.layers.indexOf(L)] = N; select(N.id); draw();
}
function act(a) {
  const L = S.layers.find((l) => l.id === S.sel); if (!L) return;
  const i = S.layers.indexOf(L); mark();
  if (a === 'del') { S.layers.splice(i, 1); S.sel = null; props(); }
  if (a === 'dup') { const c = { ...JSON.parse(JSON.stringify(L)), id: uid(), x: L.x + .03, y: L.y + .03, locked: false }; S.layers.splice(i + 1, 0, c); S.sel = c.id; props(); }
  if (a === 'front') { S.layers.splice(i, 1); S.layers.push(L); }
  if (a === 'back') { S.layers.splice(i, 1); S.layers.splice(S.layers[0]?.type === 'bg' ? 1 : 0, 0, L); }
  if (a === 'lock') { L.locked = !L.locked; props(); }
  if (a === 'center') { L.x = .5; L.y = .5; syncFields(); }
  draw(); layersList();
}

// Add menu
function addPane() {
  $('p-add').innerHTML = `<h3>טקסט</h3><div class="grid3">
<button data-add="title"><b class="pv t1">MATCH</b>כותרת</button><button data-add="he"><b class="pv t2">כותרת</b>כותרת בעברית</button><button data-add="small"><b class="pv t3">טקסט רגיל</b>טקסט</button>
<button data-add="score"><b class="pv t1" dir="ltr">3 : 1</b>תוצאה</button><button data-add="date"><b class="pv t3">${esc(when())}</b>תאריך ושעה</button><button data-add="oppname"><b class="pv t3">${esc(opp())}</b>שם היריבה</button></div>
<h3>שחקנים וקבוצות</h3><div class="grid3">
<button data-add="photo"><b class="pv ic">📷</b>תמונה של שחקן</button><button data-add="shirt"><b class="pv ic">👕</b>חולצה</button><button data-add="sil"><b class="pv ic">👤</b>צללית</button>
<button data-add="logo"><b class="pv lg"><img src="/logo.webp" alt=""></b>הלוגו שלנו</button><button data-add="opplogo"><b class="pv ic">🛡️</b>לוגו יריבה</button><button data-add="badge"><b class="pv ic">${esc(initials(opp()))}</b>סמל בלי לוגו</button>
<button data-add="formation"><b class="pv ic">⚽</b>הרכב</button><button data-add="pic"><b class="pv ic">🖼️</b>תמונה כלשהי</button></div>
<h3>צורות</h3><div class="grid3">${Object.entries(Art.SHAPES).map(([k, v]) => `<button data-shape="${k}"><b class="pv sh sh-${k}"></b>${v}</button>`).join('')}</div>
<h3>אפקטים</h3><div class="grid3">${Object.entries(Art.FX).map(([k, v]) => `<button data-fx="${k}">${v}</button>`).join('')}</div>`;
}
$('p-add').onclick = (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const [W, H] = dims(), wide = W > H;
  const add = (L, above) => { mark(); const at = above ? S.layers.length : S.layers.length; S.layers.splice(at, 0, L); select(L.id); draw(); layersList(); };
  const k = b.dataset.add;
  if (k === 'title') add(make.text({ text: 'MATCH DAY', font: 'anton', size: 150, fill: 'chrome', glowC: BRAND.pur, glowB: 30, y: .3 }));
  if (k === 'he') add(make.text({ text: 'כותרת', font: 'karantina', size: 200, c1: '#ffffff', glowC: BRAND.pur, glowB: 30, y: .3 }));
  if (k === 'small') add(make.text({ text: 'טקסט', font: 'rubikm', size: 56 }));
  if (k === 'score') add(make.text({ text: '3 : 1', font: 'anton', size: 230, fill: 'gold', glowC: '#000000', glowB: 30, anim: 'zoom' }));
  if (k === 'date') add(make.text({ text: when(), font: 'rubik', size: 60, c1: BRAND.gold, y: .8 }));
  if (k === 'oppname') add(make.text({ text: opp(), font: 'rubik', size: 70, upper: true }));
  if (k === 'shirt') add(make.shirt({ s: wide ? .7 : .9 }));
  if (k === 'sil') add(make.sil({ s: wide ? .8 : 1 }));
  if (k === 'logo') add(make.image({ img: 'logo', s: .6 }));
  if (k === 'badge') add(make.badge({ text: initials(opp()), s: .6 }));
  if (k === 'formation') { const f = formKey(); add(make.formation({ form: f, names: lineup(f), wide, s: wide ? .6 : .8 })); }
  if (k === 'photo') pickImage('new', null, true);
  if (k === 'opplogo' || k === 'pic') pickImage('new', null, false);
  if (b.dataset.shape) add(make.shape({ kind: b.dataset.shape, w: b.dataset.shape === 'line' ? 700 : b.dataset.shape === 'circle' ? 300 : b.dataset.shape === 'frame' ? Math.round(W / (Math.min(W, H) / 1080)) - 80 : 700, h: b.dataset.shape === 'line' ? 10 : b.dataset.shape === 'circle' ? 300 : b.dataset.shape === 'frame' ? Math.round(H / (Math.min(W, H) / 1080)) - 80 : 150, c1: b.dataset.shape === 'frame' ? BRAND.gold : BRAND.pur }));
  if (b.dataset.fx) add(make.fx({ kind: b.dataset.fx, c1: b.dataset.fx === 'confetti' || b.dataset.fx === 'flare' ? BRAND.gold : BRAND.lav, x: .5, y: .3, locked: !['flare', 'lightning'].includes(b.dataset.fx) }));
};

// ---------- pictures ----------
const busy = (t) => { $('busy').hidden = !t; $('busyt').textContent = t || ''; };
const toast = (t) => { const el = $('toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => (el.hidden = true), 3200); };
let picking = null;
function pickImage(mode, L, person) {
  picking = { mode, L, person };
  $('cutq').hidden = !(person ?? (mode === 'swap' && L?.type === 'sil'));
  $('cutq').querySelector('input').checked = true;
  $('file').value = '';
  if ($('cutq').hidden) $('file').click(); else $('pick').showModal();
}
$('pickgo').onclick = () => { $('pick').close(); $('file').click(); };
$('file').onchange = async () => {
  const file = $('file').files[0]; if (!file || !picking) return;
  const { mode, L } = picking, cut = !$('cutq').hidden && $('cutq').querySelector('input').checked;
  try {
    busy('מכין את התמונה…');
    let c = await toCanvas(file, mode === 'bg' ? 1920 : 1400);
    if (cut) { busy('מסיר את הרקע… בפעם הראשונה זה לוקח כחצי דקה'); c = await (await ai()).cutout(c); }
    const id = await store(c, cut);
    mark();
    if (mode === 'bg') { L.kind = 'image'; L.img = id; props(); }
    else if (mode === 'replace') L.img = id;
    else if (mode === 'swap') swap(L, make.image({ img: id, glowC: L.c2 || BRAND.pur, glowB: 40 }));
    else { const N = make.image({ img: id, s: .9, glowC: cut ? BRAND.pur : '', glowB: cut ? 40 : 0 }); S.layers.push(N); select(N.id); }
    draw(); layersList();
  } catch (err) { toast(err.shown ? err.message : 'לא הצלחנו לטעון את התמונה'); console.error(err); }
  busy('');
};
async function toCanvas(file, max) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return c;
}
let aiMod = null;
const ai = () => aiMod || (aiMod = import('/studio-ai/studio-ai.js').catch((e) => { aiMod = null; throw e; }));
async function cutLayer(L) {
  const img = Art.IMG[L.img]; if (!Art.ready(img)) return;
  try {
    busy('מסיר את הרקע… בפעם הראשונה זה לוקח כחצי דקה');
    const c = document.createElement('canvas'); c.width = img.naturalWidth || img.width; c.height = img.naturalHeight || img.height;
    c.getContext('2d').drawImage(img, 0, 0);
    const id = await store(await (await ai()).cutout(c), true);
    mark(); L.img = id; if (!L.glowB) { L.glowC = BRAND.pur; L.glowB = 40; } draw(); props();
  } catch (err) { toast(err.shown ? err.message : 'הסרת הרקע לא הצליחה'); console.error(err); }
  busy('');
}
// Pictures are saved in the database as WebP, small enough for one document
async function store(c, alpha) {
  let q = .88, w = c.width, data;
  for (let n = 0; n < 8; n++) {
    let src = c;
    if (w !== c.width) { src = document.createElement('canvas'); src.width = w; src.height = Math.round(c.height * w / c.width); src.getContext('2d').drawImage(c, 0, 0, src.width, src.height); }
    data = src.toDataURL('image/webp', q);
    if (!data.startsWith('data:image/webp')) data = src.toDataURL(alpha ? 'image/png' : 'image/jpeg', q);
    if (data.length < 950000) { c = src; break; }
    if (q > .7) q -= .08; else w = Math.round(w * .8);
  }
  const id = uid() + uid();
  const img = new Image(); img.src = data; await img.decode();
  Art.IMG[id] = img;
  try { await NC.studio.putImage(id, data, img.naturalWidth, img.naturalHeight); }
  catch (err) { toast('התמונה לא נשמרה בענן. היא תופיע רק עד שתסגור את הדף'); console.error(err); }
  return id;
}
async function loadImages(layers) {
  const need = [...new Set(layers.flatMap((L) => (L.img && L.img !== 'logo' && !Art.IMG[L.img]) ? [L.img] : []))];
  await Promise.all(need.map(async (id) => {
    try { const d = await NC.studio.image(id); if (!d) return; const img = new Image(); img.src = d.data; await img.decode(); Art.IMG[id] = img; } catch (e) { console.error(e); }
  }));
}

// ---------- templates, sizes, saved designs ----------
function sizes() {
  $('sizes').innerHTML = Object.entries(SIZES).map(([k, v]) => `<button data-s="${k}" aria-pressed="${k === S.size}"><i class="r r-${k}"></i><span>${v[2]}</span></button>`).join('');
}
$('sizes').onclick = (e) => {
  const b = e.target.closest('[data-s]'); if (!b || b.dataset.s === S.size) return;
  mark();
  const [W0, H0] = dims(), u0 = Math.min(W0, H0); S.size = b.dataset.s; const [W, H] = dims(), u1 = Math.min(W, H);
  // Keeps every layer where it was relative to the picture
  for (const L of S.layers) if (L.type === 'shape' && L.kind === 'frame') { L.w = Math.round(W / (u1 / 1080)) - 80; L.h = Math.round(H / (u1 / 1080)) - 80; }
  void u0;
  sizes(); fit(); thumbs(true);
};
function useTemplate(k) {
  mark();
  const [W, H] = dims();
  S.tpl = k; S.layers = TPL[k][1](H / W); S.sel = null; S.id = null; S.name = '';
  draw(); layersList(); props(); $('dname').textContent = TPL[k][0];
}
let thumbsFor = '';
function thumbs(force) {
  const [W, H] = dims(), key = S.size;
  if (!force && thumbsFor === key && $('tg').children.length) return;
  thumbsFor = key;
  const keep = S.layers;
  $('tg').innerHTML = Object.entries(TPL).map(([k, v]) => `<button data-tpl="${k}"><canvas width="${Math.round(240 * Math.min(1, W / H))}" height="${Math.round(240 * Math.min(1, H / W))}"></canvas><span>${v[0]}</span></button>`).join('');
  for (const b of $('tg').children) {
    const c = b.querySelector('canvas'), cg = c.getContext('2d');
    S.layers = TPL[b.dataset.tpl][1](H / W);
    cg.setTransform(c.width / W, 0, 0, c.width / W, 0, 0); render(cg, W, H, null, null);
  }
  S.layers = keep;
}
$('tg').onclick = (e) => {
  const b = e.target.closest('[data-tpl]'); if (!b) return;
  const had = isDirty && S.layers.length > 2;
  useTemplate(b.dataset.tpl);
  if (had) toast('העיצוב הקודם הוחלף. אפשר להחזיר אותו עם כפתור הביטול');
};
async function savedList() {
  const el = $('saved');
  try {
    const list = await NC.studio.designs();
    el.innerHTML = list.length ? list.map((d) => `<li data-id="${d.id}"><button data-a="open">${d.thumb ? `<img src="${d.thumb}" alt="">` : ''}<span>${esc(d.name)}<small>${SIZES[d.size]?.[2] || ''}</small></span></button><button class="ic danger" data-a="del" aria-label="מחיקה">✕</button></li>`).join('') : '<li class="hint">עוד אין עיצובים שמורים.</li>';
    savedList.data = list;
  } catch (e) { el.innerHTML = '<li class="hint">לא הצלחנו לטעון עיצובים שמורים.</li>'; console.error(e); }
}
$('saved').onclick = async (e) => {
  const b = e.target.closest('[data-a]'), li = e.target.closest('[data-id]'); if (!b || !li) return;
  const d = savedList.data.find((x) => x.id === li.dataset.id);
  if (b.dataset.a === 'del') { if (!confirm(`למחוק את "${d.name}"?`)) return; await NC.studio.deleteDesign(d.id); if (S.id === d.id) S.id = null; savedList(); return; }
  if (isDirty && !confirm('לפתוח את העיצוב השמור? שינויים שלא שמרת יאבדו')) return;
  busy('פותח…');
  const layers = JSON.parse(d.json);
  await loadImages(layers);
  S.undo = []; S.redo = []; S.layers = layers; S.size = d.size; S.id = d.id; S.name = d.name; S.sel = null;
  $('dname').textContent = d.name; sizes(); fit(); layersList(); props(); tools(); dirty(false); busy('');
};
$('save').onclick = async () => {
  const name = prompt('שם לעיצוב', S.name || $('dname').textContent);
  if (!name) return;
  busy('שומר…');
  try {
    const [W, H] = dims(), c = document.createElement('canvas'); c.width = 270; c.height = Math.round(270 * H / W);
    const cg = c.getContext('2d'); cg.setTransform(270 / W, 0, 0, 270 / W, 0, 0); render(cg, W, H, null, null);
    if (!S.id || name !== S.name) S.id = S.id && name === S.name ? S.id : uid() + uid();
    await NC.studio.saveDesign(S.id, { name, size: S.size, layers: S.layers, thumb: c.toDataURL('image/jpeg', .7) });
    S.name = name; $('dname').textContent = name; dirty(false); toast('נשמר'); savedList();
  } catch (err) { toast(err.shown ? err.message : 'השמירה לא הצליחה'); console.error(err); }
  busy('');
};

// ---------- export ----------
const fileName = (ext) => `nightmarecamp-${(S.name || TPL[S.tpl]?.[0] || 'design').toLowerCase().replace(/[^a-z0-9א-ת]+/g, '-')}-${S.size}.${ext}`;
async function deliver(blob, name) {
  const file = new File([blob], name, { type: blob.type });
  last = file;
  $('share').hidden = !(navigator.canShare && navigator.canShare({ files: [file] }));
  const a = $('dl'); URL.revokeObjectURL(a.href); a.href = URL.createObjectURL(blob); a.download = name; a.hidden = false;
  $('xo').textContent = 'מוכן. אפשר לשתף או לשמור.';
}
let last = null;
$('export').onclick = () => { $('dl').hidden = true; $('share').hidden = true; $('xo').textContent = ''; $('xp').hidden = true; $('xd').showModal(); };
$('xpng').onclick = async () => {
  const [W, H] = dims(), c = document.createElement('canvas'); c.width = W; c.height = H;
  $('xo').textContent = 'מכין תמונה…';
  render(c.getContext('2d'), W, H, null, null);
  c.toBlob((b) => deliver(b, fileName('png')), 'image/png');
};
$('xvid').onclick = async () => {
  const [W, H] = dims(), k = Math.min(1, 1280 / Math.max(W, H));
  const c = document.createElement('canvas'); c.width = Math.round(W * k / 2) * 2; c.height = Math.round(H * k / 2) * 2;
  const cg = c.getContext('2d');
  const type = ['video/mp4;codecs=avc1.42E01F', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find((t) => window.MediaRecorder && MediaRecorder.isTypeSupported(t));
  if (!type) { $('xo').textContent = 'הדפדפן הזה לא יודע להקליט סרטון. נסה בכרום'; return; }
  const len = Math.max(4, Math.min(12, +$('xlen').value || 6));
  const stream = c.captureStream(30), rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 8e6 }), parts = [];
  rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
  const done = new Promise((r) => (rec.onstop = r));
  $('xp').hidden = false; $('xo').textContent = 'מקליט…'; $('xvid').disabled = $('xpng').disabled = true;
  rec.start();
  const t0 = performance.now();
  await new Promise((resolve) => {
    const frame = () => {
      const t = (performance.now() - t0) / 1000;
      cg.setTransform(k, 0, 0, k, 0, 0); render(cg, W, H, t, null);
      $('xp').value = t / len;
      if (t < len) requestAnimationFrame(frame); else resolve();
    };
    frame();
  });
  rec.stop(); await done;
  $('xvid').disabled = $('xpng').disabled = false; $('xp').hidden = true;
  const blob = new Blob(parts, { type: type.split(';')[0] });
  deliver(blob, fileName(type.includes('mp4') ? 'mp4' : 'webm'));
  if (!type.includes('mp4')) $('xo').textContent = 'מוכן (WebM). אינסטגרם מעדיף MP4 – בטלפון אנדרואיד עם כרום עדכני יוצא MP4.';
};
$('share').onclick = async () => { try { await navigator.share({ files: [last], title: 'NightmareCamp' }); } catch {} };
$('xx').onclick = () => $('xd').close();
$('play').onclick = async () => {
  // Preview of the video animation inside the editor
  const [W, H] = dims(), t0 = performance.now(), sel = S.sel; S.sel = null;
  $('play').disabled = true;
  await new Promise((resolve) => { const fr = () => { const t = (performance.now() - t0) / 1000; g.setTransform(view, 0, 0, view, 0, 0); g.clearRect(0, 0, W, H); render(g, W, H, t, null); if (t < 4.5) requestAnimationFrame(fr); else resolve(); }; fr(); });
  S.sel = sel; $('play').disabled = false; draw();
};

// ---------- start ----------
async function start() {
  const result = await gate();
  if (!result.admin) { location.replace('/'); return; }
  NC = await NCP; S.board = result.data || {};
  await Promise.all([['700 40px Karantina', 'אב'], ['900 40px Rubik', 'אבAB'], ['500 40px Rubik', 'אבAB'], ['400 40px Anton', 'AB'], ['400 40px "Bebas Neue"', 'AB'], ['700 40px Oswald', 'AB'], ['700 40px Assistant', 'אבAB']].map(([f, t]) => document.fonts.load(f, t).catch(() => {})));
  await Art.IMG.logo.decode().catch(() => {});
  sizes(); addPane(); useTemplate('matchday'); S.undo = []; tools(); dirty(false);
  fit(); tab('tpl'); savedList();
}
start();
}
