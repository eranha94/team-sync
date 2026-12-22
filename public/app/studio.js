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

// ---------- quick design: details + style + colours -> a finished design ----------
// The manager fills in only what changes. Each style lays the same details out in its own way.
const THEMES = {
  night: { n: 'נייטמר', p: '#2a0f55', s: '#7c3aed', a: '#fbbf24', ink: '#ffffff' },
  villa: { n: 'בורדו ותכלת', p: '#6b1d3a', s: '#9fd0f0', a: '#ffffff', ink: '#ffffff' },
  cream: { n: 'קרם ובורדו', p: '#efe8dc', s: '#6e1a26', a: '#b8924a', ink: '#6e1a26', light: true },
  red: { n: 'אדום', p: '#b3122e', s: '#ffffff', a: '#ffd166', ink: '#ffffff' },
  gold: { n: 'שחור וזהב', p: '#120d05', s: '#d4a73c', a: '#ffe08a', ink: '#ffffff' },
  green: { n: 'ירוק', p: '#0b3d2a', s: '#4ade80', a: '#ffffff', ink: '#ffffff' },
  blue: { n: 'כחול', p: '#0b1f4d', s: '#38bdf8', a: '#ffffff', ink: '#ffffff' },
  mono: { n: 'שחור לבן', p: '#0a0a0a', s: '#ffffff', a: '#a3a3a3', ink: '#ffffff' },
};
const KINDS = { matchday: 'יום משחק', result: 'תוצאה', motm: 'שחקן המשחק', lineup: 'הרכב', fixtures: 'כמה משחקים' };
const TITLES = { matchday: ['MATCH', 'DAY'], result: ['FULL', 'TIME'], motm: ['MAN OF', 'THE MATCH'], lineup: ['STARTING', 'XI'], fixtures: ['MATCH', 'DAY'] };
const C = { kind: 'matchday', opp: '', oppLogo: '', comp: 'IPL', date: '', time: '', venue: '', sa: '3', sb: '1', scorers: '', player: '', pname: '', pnum: '10', rating: '9.5', stats: '2 גולים · בישול', fixtures: [] };
let theme = 'night', style = 'brush';
const T = () => THEMES[theme];
const isHe = (t) => /[\u0590-\u05FF]/.test(t);

// English poster date: SAT 15 JAN
function posterDate() {
  const m = match(); if (!m.date) return '';
  const d = new Date(m.date + 'T12:00');
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '').toUpperCase();
}
function fillFromBoard() {
  C.opp = match().opp || ''; C.date = posterDate(); C.time = match().time || '';
  const st = Object.values(lineup(formKey())).find(Boolean); if (st && !C.pname) C.pname = st;
  const lg = assets.find((x) => x.kind === 'logo' && x.name.trim() === C.opp.trim()); if (lg) C.oppLogo = lg.img;
}

// Sizes in design units (1080 = the short side). Pictures are fitted by their real shape
const U = () => Math.min(dims()[0], dims()[1]) / 1080;
function imgSize(id) { const im = Art.IMG[id]; return Art.ready(im) ? [im.naturalWidth || im.width, im.naturalHeight || im.height] : [1, 1]; }
// Scale for a picture so it fits in a box of w x h design units
function fitImg(id, w, h) { const [iw, ih] = imgSize(id); return Math.min(w / 600, h / (600 * ih / iw)); }
const logoL = (o) => make.image({ img: 'logo', ...o });
// The opponent: their logo if we have it, otherwise a badge with their initials
function oppMark(box, o) {
  if (C.oppLogo && Art.IMG[C.oppLogo]) return make.image({ img: C.oppLogo, s: fitImg(C.oppLogo, box, box), ...o });
  return make.badge({ text: initials(C.opp || 'יריבה'), c1: '#1f2937', c2: '#f3f4f6', s: box / 500, ...o });
}
// Our player: the photo if there is one, otherwise our shirt with his name and number
function playerL(x, y, h, o = {}) {
  const t = T();
  if (C.player && Art.IMG[C.player]) {
    const [iw, ih] = imgSize(C.player), s = h / (600 * ih / iw);
    // Anchored at the feet: y is the bottom of the picture
    return make.image({ img: C.player, x, y: y - (h / 2) * U() / dims()[1], s, shadow: 26, anim: 'zoom', ...o });
  }
  return make.shirt({ name: C.pname && !isHe(C.pname) ? C.pname : 'NIGHTMARE', num: C.pnum || '10', c1: t.light ? t.s : t.p, c2: t.light ? t.s : t.s, c3: t.a, tc: t.light ? '#ffffff' : t.a, pattern: 'plain', x: x + (x < .5 ? .06 : x > .5 ? -.06 : 0), y: y - (h * .42) * U() / dims()[1], s: Math.min(h * .5 / 640, 1.45), rot: -3, anim: 'zoom', ...o });
}
// Text helper; Hebrew text gets a Hebrew font of the same feeling
const tx = (text, font, size, c1, o = {}) => make.text({ text, font: isHe(text) && ['anton', 'bebas', 'oswald', 'marker', 'serif', 'playfair'].includes(font) ? ({ marker: 'amatic', serif: 'suez', playfair: 'suez' }[font] || 'secular') : font, size, c1, ...o });

// Info blocks, placed around (x, y) in fractions of the picture; w is the width in design units
function infoBlock(x, y, w, look) {
  const t = T(), ink = look.ink ?? t.ink, acc = look.acc ?? t.a, out = [], H = dims()[1], u = U();
  const fy = (d) => y + d * u / H; // d design units below the block's top
  const fx = (d) => x + d * u / dims()[0];
  const big = look.big || 'oswald', small = look.small || 'oswald';
  if (C.kind === 'matchday' || C.kind === 'result') {
    const lb = Math.min(240, w * .36);
    const res = C.kind === 'result';
    out.push(logoL({ x: fx(-w * .3), y: fy(lb / 2), s: lb / 600 * 1.05, anim: 'left' }));
    out.push(oppMark(lb, { x: fx(w * .3), y: fy(lb / 2), anim: 'right' }));
    out.push(res ? tx(`${C.sa} : ${C.sb}`, 'anton', lb * .72, acc, { x, y: fy(lb / 2), fill: look.metal ? 'gold' : 'solid', anim: 'zoom' }) : tx(look.vs || 'V', look.vsFont || big, lb * .34, acc, { x, y: fy(lb / 2), anim: 'zoom' }));
    let yy = lb + 60;
    if (res && C.scorers) { out.push(tx(C.scorers, 'rubikm', 40, ink, { x, y: fy(yy + 30), lh: 1.3 })); yy += 70 + 46 * C.scorers.split('\n').length; }
    else if (!res) {
      const line = [C.date, C.time].filter(Boolean).join('  /  ');
      if (line) { out.push(tx(line, big, look.dateSize || 62, ink, { x, y: fy(yy), anim: 'up' })); yy += 70; }
    }
    if (C.venue) { out.push(tx(C.venue.toUpperCase(), small, 34, look.muted ?? ink, { x, y: fy(yy), spacing: isHe(C.venue) ? 0 : 8, op: .85, anim: 'up' })); yy += 50; }
    if (C.comp) out.push(tx(C.comp, small, 32, acc, { x, y: fy(yy + 10), spacing: isHe(C.comp) ? 0 : 6, anim: 'up' }));
  }
  if (C.kind === 'motm') {
    out.push(tx(C.pname || 'שם השחקן', isHe(C.pname || 'ש') ? 'secular' : big, 92, ink, { x, y: fy(50), upper: true, anim: 'up' }));
    out.push(make.shape({ kind: 'circle', w: 170, h: 170, c1: acc, x: fx(-w * .28), y: fy(190), anim: 'zoom' }));
    out.push(tx(C.rating, 'anton', 82, t.light ? '#ffffff' : t.p, { x: fx(-w * .28), y: fy(190), anim: 'zoom' }));
    out.push(tx(C.stats, 'rubikm', 46, ink, { x: fx(w * .12), y: fy(190), anim: 'up' }));
    if (C.opp) out.push(tx(`NIGHTMARECAMP ${C.sa}-${C.sb} ${C.opp}`, small, 32, look.muted ?? ink, { x, y: fy(300), op: .8, anim: 'up' }));
  }
  if (C.kind === 'fixtures') {
    const rows = C.fixtures.length ? C.fixtures : [{ comp: C.comp || 'IPL', time: C.time || '21:00', opp: C.opp, logo: C.oppLogo }];
    rows.slice(0, 4).forEach((r, i) => {
      const ry = i * 190 + 80;
      out.push(tx(r.comp || '', small, 40, ink, { x: fx(-w * .22), y: fy(ry - 32), anim: 'left' }));
      out.push(tx(r.time || '', big, 80, ink, { x: fx(-w * .22), y: fy(ry + 28), anim: 'left' }));
      out.push(make.shape({ kind: 'line', w: 6, h: 150, c1: ink, x: fx(w * .06), y: fy(ry), anim: 'fade' }));
      const o = { x: fx(w * .3), y: fy(ry), anim: 'right' };
      out.push(r.logo && Art.IMG[r.logo] ? make.image({ img: r.logo, s: fitImg(r.logo, 150, 150), ...o }) : make.badge({ text: initials(r.opp || '?'), c1: '#1f2937', c2: '#f3f4f6', s: 150 / 500, ...o }));
    });
  }
  return out;
}

const STYLES = {
  // Big brush title, diagonal stripes, player on the side (like Premier League clubs)
  brush: ['מכחול ופסים', (a) => {
    const t = T(), wide = a < 1, tall = a > 1.5, light = t.light, bgc = light ? t.s : t.p, acc = light ? t.p : t.s;
    const [w1, w2] = TITLES[C.kind], title = C.kind === 'motm' ? 'MOTM' : C.kind === 'lineup' ? 'LINEUP' : C.kind === 'result' ? 'FULLTIME' : 'MATCHDAY';
    const L = [make.bg({ kind: 'stripes', c1: bgc, c2: acc })];
    if (C.kind === 'lineup') {
      const f = formKey();
      L.push(tx(title, 'marker', wide ? 220 : tall ? 210 : 200, acc, { x: wide ? .28 : .5, y: wide ? .2 : .09, rot: -5, anim: 'left' }));
      L.push(make.formation({ form: f, names: lineup(f), wide, x: wide ? .64 : .5, y: wide ? .55 : .57, s: wide ? .6 : tall ? 1.02 : a === 1 ? .68 : .85, c1: acc, c2: '#ffffff', tc: bgc, pitch: true, pc: '#000000' }));
      L.push(logoL({ x: wide ? .12 : .88, y: wide ? .8 : .93, s: .22 }));
      return [...L, make.fx({ kind: 'grain', amt: .6 })];
    }
    void w1; void w2;
    L.push(tx(title, 'marker', wide ? 190 : title.length > 8 ? 150 : 175, acc, { x: wide ? .68 : .5, y: wide ? .13 : tall ? .075 : .09, rot: -4, op: .97, anim: 'left' }));
    L.push(playerL(wide ? .27 : .32, 1.02, wide ? 960 : tall ? 1400 : a === 1 ? 860 : 1080, { glowC: '', glowB: 0 }));
    L.push(...infoBlock(wide ? .72 : .74, wide ? .32 : tall ? .3 : .26, wide ? 760 : 560, { big: 'oswald', vs: C.kind === 'matchday' ? 'v' : 'VS', ink: light ? t.p : '#ffffff', acc: light ? t.p : '#ffffff' }));
    L.push(make.shape({ kind: 'bars', w: 120, h: 90, c1: acc, x: .93, y: wide ? .1 : .2, rot: -30, op: .8, anim: 'fade' }));
    return [...L, make.fx({ kind: 'grain', amt: .5 })];
  }],
  // Elegant poster on paper, two colour serif title, list of matches (like top Pro Clubs teams)
  paper: ['פוסטר נייר', (a) => {
    const t = T(), wide = a < 1, tall = a > 1.5;
    const paperC = t.light ? t.p : '#ede7dd', main = t.light ? t.s : t.p === '#0a0a0a' ? '#111111' : t.p, acc = t.light ? t.a : t.s;
    const ink = mixC(main, '#000000', .2);
    const [w1, w2] = TITLES[C.kind];
    const L = [make.bg({ kind: 'marble', c1: paperC, c2: '#9d9384' })];
    const lx = wide ? .28 : .35;
    L.push(logoL({ x: lx, y: wide ? .14 : .1, s: .3, anim: 'zoom' }));
    L.push(tx(w1, 'playfair', wide ? 170 : tall ? 150 : 150, main, { x: lx, y: wide ? .33 : tall ? .22 : .25, anim: 'left' }));
    L.push(tx(w2, 'playfair', wide ? 170 : tall ? 150 : 150, acc, { x: lx, y: wide ? .5 : tall ? .3 : .37, anim: 'left' }));
    if (C.date) L.push(tx(C.date, 'oswald', 34, ink, { x: .88, y: .04, anim: 'fade' }));
    if (C.kind === 'lineup') { const f = formKey(); L.push(make.formation({ form: f, names: lineup(f), wide: false, x: wide ? .72 : .68, y: .58, s: wide ? .68 : tall ? .78 : .62, c1: main, c2: acc, tc: '#ffffff', nc: '#ffffff', pitch: true, pc: main })); }
    else {
      L.push(playerL(wide ? .74 : .72, 1.0, wide ? 1020 : tall ? 1450 : a === 1 ? 880 : 1120, { shadow: 30 }));
      L.push(...infoBlock(lx, wide ? .62 : tall ? .42 : .5, wide ? 640 : 560, { big: 'oswald', small: 'oswald', ink, acc: main, vs: 'VS', vsFont: 'serif', muted: ink }));
    }
    return [...L, make.fx({ kind: 'vignette', amt: .35 })];
  }],
  // Black and gold awards night with a metallic title (like esports leagues)
  gold: ['זהב ונצנצים', (a) => {
    const t = T(), wide = a < 1, tall = a > 1.5;
    const gold = t.a !== '#ffffff' ? t.a : t.s !== '#ffffff' ? t.s : '#d4a73c';
    const [w1, w2] = TITLES[C.kind];
    const L = [make.bg({ kind: 'glitter', c1: '#0b0905', c2: gold }), make.fx({ kind: 'beams', c1: gold, amt: .45 })];
    if (C.kind === 'lineup') {
      const f = formKey(); L.push(make.formation({ form: f, names: lineup(f), wide, x: wide ? .65 : .5, y: wide ? .55 : .6, s: wide ? .6 : tall ? 1 : a === 1 ? .64 : .82, c1: '#1a1408', c2: gold, tc: gold, pitch: true, pc: '#000000' }));
    } else L.push(playerL(wide ? .5 : .5, wide ? .86 : tall ? .78 : .74, wide ? 860 : tall ? 1250 : a === 1 ? 720 : 930, { glowC: gold, glowB: 30 }));
    const ty = C.kind === 'lineup' ? (wide ? .2 : .1) : wide ? .66 : tall ? .62 : .63;
    L.push(tx(C.kind === 'lineup' || wide ? `${w1} ${w2}` : w1, 'anton', wide ? 150 : 150, '#ffffff', { x: wide && C.kind === 'lineup' ? .25 : .5, y: ty - (wide || C.kind === 'lineup' ? 0 : .06), fill: 'chrome', skew: .12, glowC: '#000000', glowB: 30, anim: 'zoom' }));
    if (!(C.kind === 'lineup' || wide)) L.push(tx(w2, 'anton', 210, gold, { x: .5, y: ty + .05, fill: 'gold', skew: .12, glowC: '#000000', glowB: 30, anim: 'zoom' }));
    if (C.kind !== 'lineup') {
      const by = wide ? .9 : tall ? .86 : .9, bw = wide ? 1500 : 980;
      L.push(make.shape({ kind: 'box', w: bw, h: wide ? 220 : 260, c1: '#0a0805', c2: gold, bw: 4, x: .5, y: by, op: .92, anim: 'up' }));
      const sub = { ...C };
      L.push(...infoBlockGold(by, bw, gold, sub));
    }
    return [...L, make.fx({ kind: 'particles', c1: gold, amt: .6 }), make.fx({ kind: 'vignette', amt: .6 })];
  }],
  // Cream poster with a woven border and a hand-drawn title (like cup tournaments)
  frame: ['מסגרת וכתב יד', (a) => {
    const t = T(), wide = a < 1, tall = a > 1.5;
    const cream = t.light ? t.p : '#f1ebe0', main = t.light ? t.s : (t.p === '#0a0a0a' ? '#222222' : t.p), acc = t.light ? t.a : t.s;
    const L = [make.bg({ kind: 'ornament', c1: cream, c2: main })];
    const ttl = { matchday: 'Match Day', result: 'Full Time', motm: 'Man of the Match', lineup: 'Line Up', fixtures: 'Match Day' }[C.kind];
    const lx = wide ? .3 : .5;
    L.push(logoL({ x: lx, y: wide ? .15 : .1, s: .2, anim: 'zoom' }));
    L.push(tx(ttl, 'marker', wide ? 140 : C.kind === 'motm' ? 110 : 150, main, { x: lx, y: wide ? .32 : tall ? .2 : .23, rot: -3, depth: 6, dc: mixC(main, '#000000', .45), anim: 'zoom' }));
    if (C.comp) L.push(tx(C.comp, 'serif', 52, acc === '#ffffff' ? main : acc, { x: wide ? lx : .3, y: wide ? .45 : tall ? .29 : .34, anim: 'fade' }));
    if (C.kind === 'lineup') { const f = formKey(); L.push(make.formation({ form: f, names: lineup(f), wide: false, x: wide ? .72 : .5, y: wide ? .55 : .62, s: wide ? .66 : tall ? .9 : a === 1 ? .5 : .62, c1: main, c2: acc, tc: '#ffffff', pitch: true, pc: main })); }
    else {
      L.push(playerL(wide ? .76 : .7, .965, wide ? 940 : tall ? 1250 : a === 1 ? 650 : 860, { shadow: 24 }));
      L.push(...infoBlock(wide ? lx : .3, wide ? .55 : tall ? .36 : .42, wide ? 620 : 470, { big: 'oswald', vs: 'X', vsFont: 'serif', ink: mixC(main, '#000000', .25), acc: main, muted: mixC(main, '#000000', .25) }));
    }
    return [...L];
  }],
  // Solid club colour, giant faded crest, stacked outline title (like English clubs)
  bold: ['צבע אחד וכותרת ענקית', (a) => {
    const t = T(), wide = a < 1, tall = a > 1.5;
    const bgc = t.light ? t.s : t.p, ink = '#ffffff';
    const [w1, w2] = TITLES[C.kind];
    const L = [make.bg({ kind: 'solid', c1: bgc }), make.fx({ kind: 'glow', c1: mixC(bgc, '#ffffff', .25), amt: .8 })];
    L.push(logoL({ x: wide ? .78 : .78, y: .5, s: 2.2, op: .09, rot: -12, anim: 'none', locked: true, blend: 'luminosity' }));
    if (C.date) { L.push(make.shape({ kind: 'panel', w: 420, h: 84, c1: '#111111', x: .5, y: .03 * (wide ? 1.2 : 1) })); L.push(tx(C.date, 'oswald', 46, ink, { x: .5, y: .03 * (wide ? 1.2 : 1) })); }
    const lx = wide ? .3 : .3;
    L.push(tx(w1, 'anton', wide ? 210 : tall ? 220 : 200, ink, { x: lx, y: wide ? .3 : tall ? .2 : .22, anim: 'left' }));
    L.push(tx(w2, 'anton', wide ? 210 : tall ? 220 : 200, ink, { x: lx, y: wide ? .49 : tall ? .31 : .38, outline: true, anim: 'left' }));
    if (C.kind === 'lineup') { const f = formKey(); L.push(make.formation({ form: f, names: lineup(f), wide: false, x: wide ? .72 : .7, y: .6, s: wide ? .68 : tall ? .82 : a === 1 ? .55 : .66, c1: '#ffffff', c2: bgc, tc: bgc, pitch: false })); }
    else {
      L.push(playerL(wide ? .74 : .72, 1.0, wide ? 1000 : tall ? 1500 : a === 1 ? 900 : 1150, { shadow: 0, fade: .18 }));
      L.push(...infoBlock(lx, wide ? .62 : tall ? .42 : .55, wide ? 620 : 520, { big: 'oswald', ink, acc: ink, vs: 'V' }));
    }
    return [...L, make.fx({ kind: 'grain', amt: .5 })];
  }],
  // Our own look: stadium at night, purple and gold
  night: ['נייטמר באצטדיון', (a) => {
    const t = T(), wide = a < 1, tall = a > 1.5;
    const [w1, w2] = TITLES[C.kind];
    const L = [make.bg({ kind: 'stadium', c1: t.light ? t.s : t.p, c2: mixC(t.light ? t.s : t.s, '#ffffff', .4) }), make.fx({ kind: 'beams', c1: mixC(t.s, '#ffffff', .4), amt: .9 }), make.fx({ kind: 'smoke', c1: t.s, amt: .7 })];
    L.push(tx(tall ? `${w1}\n${w2}` : `${w1} ${w2}`, 'anton', tall ? 180 : wide ? 170 : 130, '#ffffff', { fill: 'chrome', lh: .92, x: wide ? .3 : .5, y: tall ? .11 : wide ? .2 : .08, glowC: t.s, glowB: 40, anim: 'zoom' }));
    if (C.kind === 'lineup') { const f = formKey(); L.push(make.formation({ form: f, names: lineup(f), wide, x: wide ? .66 : .5, y: wide ? .55 : .6, s: wide ? .6 : tall ? 1 : a === 1 ? .64 : .82, c1: t.s, c2: t.a, pitch: true })); }
    else {
      L.push(playerL(wide ? .74 : .5, wide ? 1.0 : tall ? .72 : .66, wide ? 1000 : tall ? 900 : a === 1 ? 520 : 680, { glowC: t.s, glowB: 50 }));
      L.push(...infoBlock(wide ? .3 : .5, wide ? .38 : tall ? .7 : .68, wide ? 720 : 700, { big: 'oswald', acc: t.a, vs: 'VS', vsFont: 'anton', metal: true }));
    }
    return [...L, make.fx({ kind: 'particles', c1: '#e9d5ff', amt: .6 }), make.fx({ kind: 'grain', amt: .7 }), make.fx({ kind: 'vignette', amt: .7 })];
  }],
};
const mixC = (a, b, t) => Art.mix(a, b, t);
// The gold style puts the match details in a framed bar at the bottom
function infoBlockGold(by, bw, gold) {
  const H = dims()[1], W = dims()[0], u = U(), out = [], X = (d) => .5 + d * u / W, Y = (d) => by + d * u / H;
  if (C.kind === 'motm') {
    out.push(tx(C.pname || 'שם השחקן', isHe(C.pname || 'ש') ? 'secular' : 'oswald', 80, '#ffffff', { x: X(-bw * .18), y: Y(-20), upper: true }));
    out.push(tx(C.stats, 'rubikm', 40, gold, { x: X(-bw * .18), y: Y(50) }));
    out.push(make.shape({ kind: 'box', w: 190, h: 150, c1: '#000000', c2: gold, bw: 3, x: X(bw * .32), y: by }));
    out.push(tx(C.rating, 'anton', 96, gold, { x: X(bw * .32), y: by, fill: 'gold' }));
    return out;
  }
  if (C.kind === 'fixtures') {
    const rows = (C.fixtures.length ? C.fixtures : [{ comp: C.comp, time: C.time, opp: C.opp, logo: C.oppLogo }]).slice(0, 3), cw = bw / rows.length;
    rows.forEach((r, i) => { const cx = -bw / 2 + cw * (i + .5); out.push(tx(r.time || '', 'anton', 64, '#ffffff', { x: X(cx), y: Y(-30) })); out.push(tx(r.opp || '', isHe(r.opp || '') ? 'secular' : 'oswald', 36, gold, { x: X(cx), y: Y(40), upper: true })); });
    return out;
  }
  // Three columns: us, the time or score in a framed box, them; names under the logos
  const lb = 140, side = bw * .33;
  out.push(logoL({ x: X(-side), y: Y(-28), s: lb / 600 * 1.1 }));
  out.push(oppMark(lb, { x: X(side), y: Y(-28) }));
  out.push(tx('NIGHTMARECAMP', 'oswald', 28, '#ffffff', { x: X(-side), y: Y(78) }));
  out.push(tx(C.opp || 'OPPONENT', isHe(C.opp || '') ? 'secular' : 'oswald', 30, '#ffffff', { x: X(side), y: Y(78), upper: true }));
  out.push(make.shape({ kind: 'box', w: 280, h: 130, c1: '#000000', c2: gold, bw: 3, x: .5, y: Y(-22) }));
  out.push(C.kind === 'result' ? tx(`${C.sa} - ${C.sb}`, 'anton', 96, gold, { x: .5, y: Y(-22), fill: 'gold' }) : tx(C.time || 'VS', 'anton', 78, '#ffffff', { x: .5, y: Y(-22) }));
  const sub = [C.date, C.comp].filter(Boolean).join(' · ');
  if (sub) out.push(tx(sub, isHe(sub) ? 'secular' : 'oswald', 28, gold, { x: .5, y: Y(78), spacing: isHe(sub) ? 0 : 3 }));
  return out;
}

// ---------- asset library: players and logos, saved once and reused ----------
let assets = [];
async function loadAssets() {
  try { assets = await NC.studio.assets(); } catch (e) { assets = []; console.error(e); }
}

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
  if (name === 'tpl') gallery();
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
  $('pick').querySelector('h2').textContent = person === false || mode === 'qlogo' ? 'תמונה' : 'תמונה של שחקן';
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
    if (!mode.startsWith('q')) mark();
    if (mode === 'qplayer' || mode === 'qlogo') {
      const kind = mode === 'qplayer' ? 'player' : 'logo', name = (kind === 'player' ? C.pname : C.opp) || (kind === 'player' ? 'שחקן' : 'יריבה');
      const a = { id: uid() + uid(), kind, name, img: id, thumb: thumbOf(Art.IMG[id]) };
      assets.unshift(a); NC.studio.saveAsset(a.id, a).catch((er) => { console.error(er); toast('הספרייה לא נשמרה בענן'); });
      if (kind === 'player') C.player = id; else C.oppLogo = id;
      busy(''); quick(); apply(); gallery(); return;
    }
    if (mode === 'bg') { L.kind = 'image'; L.img = id; props(); }
    else if (mode === 'replace') L.img = id;
    else if (mode === 'swap') swap(L, make.image({ img: id, glowC: L.c2 || BRAND.pur, glowB: 40 }));
    else { const N = make.image({ img: id, s: .9, glowC: cut ? BRAND.pur : '', glowB: cut ? 40 : 0 }); S.layers.push(N); select(N.id); }
    draw(); layersList();
  } catch (err) { toast(err.shown ? err.message : 'לא הצלחנו לטעון את התמונה'); console.error(err); }
  busy('');
};
function thumbOf(img) {
  const c = document.createElement('canvas'), w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, k = 140 / Math.max(w, h);
  c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/webp', .8);
}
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
  sizes(); fit(); apply(true); gallery();
};
// The quick tab: what kind of post, the details, the player, the opponent, colours and style
function apply(keepUndo) {
  if (!keepUndo) mark();
  const [W, H] = dims();
  S.layers = STYLES[style][1](H / W); S.sel = null;
  $('dname').textContent = `${KINDS[C.kind]} · ${STYLES[style][0]}`;
  draw(); layersList(); props();
}
const FIELDS = {
  matchday: [['opp', 'היריבה'], ['date', 'תאריך'], ['time', 'שעה'], ['comp', 'ליגה / מחזור'], ['venue', 'שורה נוספת (מגרש, שידור)']],
  result: [['opp', 'היריבה'], ['sa', 'אנחנו'], ['sb', 'הם'], ['scorers', 'כובשים (שורה לכל אחד)', 1], ['comp', 'ליגה / מחזור'], ['date', 'תאריך']],
  motm: [['pname', 'שם השחקן'], ['pnum', 'מספר'], ['rating', 'ציון'], ['stats', 'נתונים'], ['opp', 'היריבה'], ['sa', 'אנחנו'], ['sb', 'הם']],
  lineup: [['opp', 'היריבה'], ['date', 'תאריך'], ['time', 'שעה']],
  fixtures: [['date', 'תאריך'], ['comp', 'ליגה']],
};
function quick() {
  const el = $('quick'), t = T();
  const f = FIELDS[C.kind].map(([k, n, big]) => `<label class="tx${['sa', 'sb', 'pnum', 'rating', 'time'].includes(k) ? ' sm' : ''}"><span>${n}</span>${big ? `<textarea data-c="${k}" rows="2">${esc(C[k])}</textarea>` : `<input data-c="${k}" value="${esc(C[k])}">`}</label>`).join('');
  const fx = C.kind === 'fixtures' ? `<div class="fxr">${[0, 1, 2].map((i) => { const r = C.fixtures[i] || {}; return `<div class="row3"><input data-fx="${i}" data-f="comp" placeholder="ליגה" value="${esc(r.comp || '')}"><input data-fx="${i}" data-f="time" placeholder="שעה" value="${esc(r.time || '')}"><input data-fx="${i}" data-f="opp" placeholder="יריבה" value="${esc(r.opp || '')}"></div>`; }).join('')}</div><p class="hint">הלוגו של כל יריבה נלקח מספריית הלוגואים לפי השם.</p>` : '';
  const players = assets.filter((x) => x.kind === 'player'), logos = assets.filter((x) => x.kind === 'logo');
  const lib = (list, kind, cur) => `<div class="lib">${list.map((x) => `<button data-asset="${x.id}" aria-pressed="${x.img === cur}" title="${esc(x.name)}"><img src="${x.thumb}" alt=""><span>${esc(x.name)}</span></button>`).join('')}<button class="up" data-up="${kind}">＋<span>${kind === 'player' ? 'תמונה חדשה' : 'לוגו חדש'}</span></button>${cur ? `<button class="up" data-none="${kind}">✕<span>${kind === 'player' ? 'בלי תמונה' : 'בלי לוגו'}</span></button>` : ''}</div>`;
  el.innerHTML = `<div class="chips kinds">${Object.entries(KINDS).map(([k, v]) => `<button data-kind="${k}" aria-pressed="${k === C.kind}">${v}</button>`).join('')}</div>
<div class="form">${f}</div>${fx}
${C.kind !== 'lineup' ? `<h3>השחקן</h3><p class="hint">צילום מסך של הפרו מהמשחק. הרקע יוסר אוטומטית. בלי תמונה תופיע החולצה שלנו.</p>${lib(players, 'player', C.player)}` : ''}
${['matchday', 'result', 'motm'].includes(C.kind) ? `<h3>הלוגו של היריבה</h3>${lib(logos, 'logo', C.oppLogo)}` : ''}
<h3>צבעים</h3><div class="themes">${Object.entries(THEMES).map(([k, v]) => `<button data-theme="${k}" aria-pressed="${k === theme}" title="${v.n}"><i style="background:linear-gradient(135deg,${v.p} 50%,${v.s} 50%)"></i><span>${v.n}</span></button>`).join('')}</div>
<h3>סגנון</h3>`;
  void t;
}
let regen = 0;
function changed() { clearTimeout(regen); regen = setTimeout(() => { apply(); gallery(); }, 250); }
$('quick').addEventListener('input', (e) => {
  const i = e.target;
  if (i.dataset.c) C[i.dataset.c] = i.value;
  if (i.dataset.fx) { const n = +i.dataset.fx; C.fixtures[n] = { ...(C.fixtures[n] || {}), [i.dataset.f]: i.value }; const lg = assets.find((x) => x.kind === 'logo' && x.name.trim() === (C.fixtures[n].opp || '').trim()); C.fixtures[n].logo = lg?.img || ''; C.fixtures = C.fixtures.filter((r, k) => k <= n || r); }
  if (i.dataset.c === 'opp') { const lg = assets.find((x) => x.kind === 'logo' && x.name.trim() === C.opp.trim()); if (lg) { C.oppLogo = lg.img; useAsset(lg).then(changed); } }
  changed();
});
$('quick').addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.kind) { C.kind = b.dataset.kind; quick(); apply(); gallery(); }
  if (b.dataset.theme) { theme = b.dataset.theme; for (const x of $('quick').querySelectorAll('[data-theme]')) x.setAttribute('aria-pressed', x === b); apply(); gallery(); }
  if (b.dataset.asset) { const x = assets.find((a) => a.id === b.dataset.asset); busy('טוען…'); await useAsset(x); busy(''); if (x.kind === 'player') C.player = x.img; else C.oppLogo = x.img; quick(); apply(); gallery(); }
  if (b.dataset.none) { if (b.dataset.none === 'player') C.player = ''; else C.oppLogo = ''; quick(); apply(); gallery(); }
  if (b.dataset.up) pickImage(b.dataset.up === 'player' ? 'qplayer' : 'qlogo', null, b.dataset.up === 'player');
});
async function useAsset(x) { if (!Art.IMG[x.img]) await loadImages([{ img: x.img }]); }
function gallery() {
  const [W, H] = dims(), keep = S.layers;
  const tw = Math.round(200 * Math.min(1, W / H)), th = Math.round(200 * Math.min(1, H / W));
  if ($('tg').children.length !== Object.keys(STYLES).length || $('tg').dataset.size !== S.size) {
    $('tg').dataset.size = S.size;
    $('tg').innerHTML = Object.entries(STYLES).map(([k, v]) => `<button data-style="${k}" aria-pressed="${k === style}"><canvas width="${tw * 2}" height="${th * 2}"></canvas><span>${v[0]}</span></button>`).join('');
  }
  for (const b of $('tg').children) {
    b.setAttribute('aria-pressed', b.dataset.style === style);
    const c = b.querySelector('canvas'), cg = c.getContext('2d');
    S.layers = STYLES[b.dataset.style][1](H / W);
    cg.setTransform(c.width / W, 0, 0, c.width / W, 0, 0); cg.clearRect(0, 0, W, H); render(cg, W, H, null, null);
  }
  S.layers = keep;
}
$('tg').onclick = (e) => { const b = e.target.closest('[data-style]'); if (!b) return; style = b.dataset.style; for (const x of $('tg').children) x.setAttribute('aria-pressed', x === b); apply(); };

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
const fileName = (ext) => `nightmarecamp-${(S.name || C.kind || 'design').toLowerCase().replace(/[^a-z0-9א-ת]+/g, '-')}-${S.size}.${ext}`;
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
  await Promise.all([['700 40px Karantina', 'אב'], ['900 40px Rubik', 'אבAB'], ['500 40px Rubik', 'אבAB'], ['400 40px Anton', 'AB'], ['400 40px "Bebas Neue"', 'AB'], ['700 40px Oswald', 'AB'], ['700 40px Assistant', 'אבAB'], ['400 40px "Permanent Marker"', 'AB'], ['400 40px "DM Serif Display"', 'AB'], ['900 40px "Playfair Display"', 'AB'], ['400 40px "Suez One"', 'אבAB'], ['400 40px "Secular One"', 'אבAB'], ['700 40px "Amatic SC"', 'אבAB']].map(([f, t]) => document.fonts.load(f, t).catch(() => {})));
  await Art.IMG.logo.decode().catch(() => {});
  await loadAssets(); fillFromBoard();
  sizes(); addPane(); quick(); apply(true); S.undo = []; tools(); dirty(false);
  fit(); tab('tpl'); gallery(); savedList();
}
start();
}
