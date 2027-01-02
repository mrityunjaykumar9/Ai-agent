// Reusable characters, props and shots, so a story can be plain JSON with no drawing code.
const CAST = {
  chintu: { human: 1, skin: '#e0a070', hair: '#33222e', top: '#ffcf3f', low: '#3f7fd9' },
  papa: { human: 1, skin: '#c98a5e', hair: '#2b2230', top: '#5aa9e6', low: '#6b5a4b', stache: 1, big: 1.12 },
  mummy: { human: 1, skin: '#dea274', hair: '#2b2230', top: '#2fae8f', low: '#2fae8f', saree: '#a8ecd6', big: 1.06 },
  kutta: { fur: '#d9924e', light: '#ffe3bd', ears: 'flop' },
  billi: { fur: '#9aa3b5', light: '#f1f3f8', ears: 'point', whiskers: 1 },
  bandar: { fur: '#96603c', light: '#f3cc9f', ears: 'round', mask: 1 },
  gai: { fur: '#fbf7f0', light: '#ffc9c9', ears: 'side', horns: 1, spots: '#6d4c3d' },
  sher: { fur: '#f3b33f', light: '#fff0c9', ears: 'round', mane: '#b9602a' },
};
const TILT = { happy: 0, sad: 16, cry: 18, angry: -18, sly: -10, shock: 6, love: 0, sleepy: 6 };

function face(y, { mood, mouth, t, seed, skin }) {
  const b = mood === 'sleepy' ? .8 : blinkAt(t, seed), big = mood === 'shock';
  [-58, 58].forEach((x, i) => {
    const r = big ? 46 : 38;
    if (b >= .5) shape(null, c => { c.moveTo(x - 32, y); c.quadraticCurveTo(x, y + 20, x + 32, y); }, 9);
    else if (mood === 'love') at(x, y, 1.15, 0, () => heart('#ff3d68'));
    else { oval(x, y, r, r * (1 - b) + 2, '#fff', 6); const p = big ? 11 : 17; oval(x + (mood === 'sly' ? 12 : 0), y + 3, p, p * 1.15, '#2a1830', 0); oval(x + 6, y - 5, 6, 6, '#fff', 0); }
    const k = TILT[mood] * (i ? 1 : -1);
    line([[x - 32, y - r - 20 - k], [x + 32, y - r - 20 + k]], INK, 12);
    if (mood === 'cry') { const q = (t * 1.6 + i * .5) % 1; oval(x + (i ? 24 : -24), y + 34 + q * 110, 9, 14, '#7fd6ff', 4); }
  });
  const m = y + 112;
  if (mouth > .08) { shape('#7a1f3d', c => c.ellipse(0, m, 42, 7 + 34 * mouth, 0, 0, 7)); oval(0, m + 18 * mouth, 24, 11 * mouth + 1, '#ff7a90', 0); }
  else if (mood === 'shock') oval(0, m, 20, 26, '#7a1f3d');
  else { const up = { happy: 26, love: 26, sly: 18, sleepy: 6 }[mood] ?? -22; shape(null, c => { c.moveTo(-42, m - up / 3); c.quadraticCurveTo(0, m + up, 42, m - up / 3); }, 9); }
}
function heart(col) { shape(col, c => { c.moveTo(0, 34); c.bezierCurveTo(-60, -8, -34, -46, 0, -16); c.bezierCurveTo(34, -46, 60, -8, 0, 34); }, 6); }

// Origin at the feet, about 850 units tall
function being(kind, { t, mouth = 0, mood = 'happy', L = [-165, -270], R = [165, -270], walk = 0, prop }) {
  const c = CAST[kind], seed = kind.length + kind.charCodeAt(0) % 5, hy = -600;
  const skin = c.human ? c.skin : c.fur, sleeve = c.human ? c.top : c.fur;
  g.scale(c.big || 1, c.big || 1);
  if (!c.human) { // tail
    const w = Math.sin(t * 5 + seed) * 40;
    limb([[100, -110], [240, -90], [250 + w, -270]], kind === 'gai' ? 16 : 28, c.fur);
    if (kind === 'sher' || kind === 'gai') oval(250 + w, -285, 28, 34, c.mane || c.spots);
  }
  [-62, 62].forEach((x, i) => { const st = Math.sin(walk + i * 3.14) * 30;
    limb([[x, -170], [x + st, -28]], 62, c.saree ? c.low : c.human ? c.low : c.fur); oval(x + st + 6, -14, 52, 25, c.human ? '#5a3a34' : c.light); });
  g.translate(0, Math.sin(t * 2.6 + seed) * 5 - Math.abs(Math.sin(walk)) * 16);
  limb([[-105, -400], [lerp(-105, L[0], .5) - 40, lerp(-400, L[1], .5) + 25], L], 48, sleeve);
  if (c.saree) shape(c.top, q => { q.moveTo(-105, -440); q.quadraticCurveTo(-160, -200, -165, -70); q.quadraticCurveTo(0, -30, 165, -70); q.quadraticCurveTo(160, -200, 105, -440); q.closePath(); });
  else shape(c.human ? c.top : c.fur, q => { q.moveTo(-100, -440); q.bezierCurveTo(-165, -300, -165, -150, -130, -120); q.quadraticCurveTo(0, -80, 130, -120); q.bezierCurveTo(165, -150, 165, -300, 100, -440); q.closePath(); });
  if (c.saree) shape(c.saree, q => { q.moveTo(-100, -445); q.quadraticCurveTo(20, -330, 150, -120); q.lineTo(158, -250); q.quadraticCurveTo(140, -390, 98, -445); q.closePath(); });
  if (!c.human) oval(0, -250, 88, 118, c.light, 0);
  if (c.human && !c.saree) { line([[0, -420], [0, -130]], '#00000033', 6); [-380, -300, -220].forEach(y => oval(0, y, 7, 7, '#fff', 3)); }
  if (c.spots) { oval(-95, -330, 40, 50, c.spots, 0); oval(88, -190, 38, 32, c.spots, 0); }
  limb([[105, -400], [lerp(105, R[0], .5) + 40, lerp(-400, R[1], .5) + 25], R], 48, sleeve);
  // head
  if (c.mane) for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; oval(Math.cos(a) * 178, hy + Math.sin(a) * 172, 62, 62, c.mane); }
  if (c.mane) oval(0, hy, 180, 176, c.mane, 0);
  if (c.saree) oval(0, hy - 175, 66, 56, c.hair);
  const ear = { flop: x => oval(x * 158, hy - 25, 42, 98, '#a9642f', 7, x * -.25), round: x => { oval(x * 158, hy - 20, 48, 50, c.fur); oval(x * 158, hy - 20, 26, 28, c.light, 0); },
    point: x => poly([[x * 60, hy - 135], [x * 148, hy - 235], [x * 156, hy - 75]], c.fur), side: x => oval(x * 192, hy - 45, 58, 30, c.fur, 7, x * -.25) }[c.ears];
  if (c.horns) [-1, 1].forEach(x => shape('#ead9b0', q => { q.moveTo(x * 60, hy - 135); q.quadraticCurveTo(x * 145, hy - 170, x * 118, hy - 250); q.quadraticCurveTo(x * 80, hy - 190, x * 25, hy - 150); q.closePath(); }));
  if (ear) [-1, 1].forEach(ear); else [-1, 1].forEach(x => oval(x * 156, hy + 15, 28, 34, c.skin));
  oval(0, hy, 160, 155, skin);
  if (c.spots) { g.save(); g.beginPath(); g.ellipse(0, hy, 157, 152, 0, 0, 7); g.clip(); oval(85, hy - 50, 95, 105, c.spots, 0); g.restore(); }
  if (c.mask) { oval(-52, hy - 12, 72, 78, c.light, 0); oval(52, hy - 12, 72, 78, c.light, 0); }
  if (!c.human) { oval(0, hy + 72, 94, 66, c.light, 0); }
  if (c.human) {
    if (c.saree) shape(c.hair, q => { q.moveTo(-162, hy + 20); q.bezierCurveTo(-170, hy - 200, 170, hy - 200, 162, hy + 20); q.quadraticCurveTo(120, hy - 85, 0, hy - 120); q.quadraticCurveTo(-120, hy - 85, -162, hy + 20); });
    else shape(c.hair, q => { q.moveTo(-160, hy - 25); q.bezierCurveTo(-170, hy - 210, 165, hy - 215, 160, hy - 25); q.lineTo(110, hy - 92); q.lineTo(60, hy - 72); q.lineTo(5, hy - 100); q.lineTo(-60, hy - 72); q.lineTo(-110, hy - 92); q.closePath(); });
    if (c.saree) { oval(0, hy - 82, 12, 12, '#d3264f', 0); [-1, 1].forEach(x => oval(x * 160, hy + 50, 11, 16, '#ffd34d', 5)); }
  }
  face(hy - 8, { mood, mouth, t, seed, skin });
  if (c.human) oval(0, hy + 46, 19, 15, '#00000022', 5); else oval(0, hy + 44, 27, 18, c.horns ? '#f59a9a' : '#4a2b35', 5);
  if (c.stache) shape(c.hair, q => { q.moveTo(0, hy + 64); q.quadraticCurveTo(-60, hy + 58, -92, hy + 92); q.quadraticCurveTo(-40, hy + 96, 0, hy + 80); q.quadraticCurveTo(40, hy + 96, 92, hy + 92); q.quadraticCurveTo(60, hy + 58, 0, hy + 64); }, 5);
  if (c.whiskers) [-1, 1].forEach(x => [-8, 12].forEach(y => line([[x * 70, hy + 62 + y], [x * 165, hy + 54 + y * 2.2]], INK, 4)));
  if (prop) at(R[0], R[1] - 30, 1, 0, PROPS[prop]);
  oval(...L, 33, 31, c.human ? c.skin : c.light); oval(...R, 33, 31, c.human ? c.skin : c.light);
}

// Drawn around the holding hand
const PROPS = {
  laddoo: () => { oval(0, -30, 52, 50, '#ffa928'); [[-18, -42], [14, -52], [20, -18], [-12, -14]].forEach(p => oval(...p, 6, 6, '#e07b10', 0)); },
  mobile: () => { box(-42, -120, 84, 150, 14, '#2d2a3e'); box(-32, -106, 64, 112, 5, '#8fe3ff', 0); oval(0, 16, 6, 6, '#fff', 0); },
  danda: () => limb([[-10, 90], [20, -260]], 24, '#a8713f'),
  chappal: () => { oval(0, -45, 40, 82, '#ff6b5e'); line([[-30, -50], [0, -88], [30, -50]], '#fff', 11); },
  matka: () => { oval(0, -65, 90, 82, '#c8693c'); box(-48, -168, 96, 34, 14, '#de8250'); line([[-74, -72], [74, -72]], '#fff3dc', 8); },
  kela: () => shape('#ffe14d', c => { c.moveTo(-60, -70); c.quadraticCurveTo(0, 30, 80, -60); c.quadraticCurveTo(5, -25, -40, -82); c.closePath(); }),
  aam: () => { oval(0, -45, 52, 62, '#ffb52e'); oval(22, -108, 30, 13, '#4fb04f', 5, -.4); },
  roti: () => { oval(0, -55, 78, 74, '#f0cf96'); [[-25, -75], [20, -40], [28, -88], [-18, -28]].forEach(p => oval(...p, 11, 8, '#b9803f', 0)); },
  doodh: () => { poly([[-42, -130], [42, -130], [32, 0], [-32, 0]], '#e8f7ff'); poly([[-38, -98], [38, -98], [31, -4], [-31, -4]], '#fff', 0); },
  paisa: () => { [18, 0, -18].forEach(d => box(-75 + d, -95 + d, 150, 78, 8, '#8fd694')); g.fillStyle = INK; g.font = '900 52px sans-serif'; g.textAlign = 'center'; g.fillText('₹', -18, -56); g.textAlign = 'left'; },
  chhata: () => { limb([[0, 30], [0, -210]], 14, '#6b4a3a'); shape('#ff5d7d', c => { c.arc(0, -190, 165, Math.PI, 0); c.quadraticCurveTo(110, -235, 55, -190); c.quadraticCurveTo(0, -235, -55, -190); c.quadraticCurveTo(-110, -235, -165, -190); }); },
  gift: () => { box(-65, -125, 130, 125, 8, '#b277ff'); box(-12, -125, 24, 125, 0, '#ffe14d', 4); oval(-26, -142, 28, 17, '#ffe14d', 5, .4); oval(26, -142, 28, 17, '#ffe14d', 5, -.4); },
  chashma: () => spectacles(0, -40, .8),
  jhadu: () => { limb([[0, 60], [0, -110]], 20, '#a8713f'); poly([[-24, -105], [-62, -260], [62, -260], [24, -105]], '#f1cf6b'); },
};

// ---------- settings ----------
function setting(name, t) {
  if (name === 'gaon' || name === 'ped' || name === 'shaam') return village(t, { mood: name === 'shaam' ? 'gold' : 'day', trees: name === 'ped' });
  if (name === 'ghar') {
    g.fillStyle = '#ffd9a0'; g.fillRect(-900, -900, 2900, 2300); g.fillStyle = '#d98f63'; g.fillRect(-900, 1330, 2900, 1700);
    for (let i = -4; i < 12; i++) line([[i * 190, 1330], [i * 330 - 450, 2400]], '#bd7449', 5);
    g.fillStyle = '#c45f4a'; g.fillRect(-900, 1290, 2900, 44);
    box(110, 480, 300, 340, 10, '#8a5a3c'); box(134, 504, 252, 292, 4, '#8fdcff'); oval(320, 590, 36, 36, '#ffe14d', 0); line([[260, 504], [260, 796]], '#8a5a3c', 14);
    box(660, 520, 250, 200, 10, '#fff'); oval(735, 630, 50, 50, '#ff9f8a'); oval(835, 625, 44, 44, '#9ad0ff');
    for (let i = 0; i < 12; i++) poly([[i * 110 - 120, 180], [i * 110 - 20, 180], [i * 110 - 70, 280 + Math.sin(t * 2 + i) * 8]], ['#ff5d7d', '#ffd94a', '#3fc18c'][i % 3], 5);
    line([[-300, 180], [1400, 180]], INK, 8); return;
  }
  if (name === 'raat') {
    const s = g.createLinearGradient(0, 0, 0, 1100); s.addColorStop(0, '#1d1f52'); s.addColorStop(1, '#5a4d9e'); g.fillStyle = s; g.fillRect(-900, -900, 2900, 2100);
    for (let i = 0; i < 60; i++) oval(rnd(i) * 1700 - 300, rnd(i + 70) * 950 - 100, 3 + 3 * Math.abs(Math.sin(t * 2 + i)), 4, '#fff7cf', 0);
    oval(830, 330, 110, 110, '#fff3c4', 0); oval(785, 305, 95, 95, '#2c2c66', 0);
    oval(200, 1180, 560, 300, '#2f5a57', 0); oval(980, 1200, 620, 360, '#28504f', 0); hut(150, 1070, .8, '#a8765a'); hut(900, 1090, .95, '#b5836a');
    g.fillStyle = '#3f7a5e'; g.fillRect(-900, 1070, 2900, 2000); oval(540, 1610, 780, 270, '#6f7f73', 0); return;
  }
  if (name === 'nadi') {
    village(t); g.fillStyle = '#4fb8ea'; g.fillRect(-900, 1130, 2900, 260);
    for (let i = 0; i < 16; i++) { const x = ((i * 170 + t * 60) % 2200) - 500; line([[x, 1165 + (i % 4) * 56], [x + 80, 1165 + (i % 4) * 56]], '#c9f1ff', 8); } return;
  }
  if (name === 'bazaar') {
    village(t); [[-20, '#ff5d7d'], [380, '#ffb52e'], [780, '#3fc18c']].forEach(([x, c], j) => {
      box(x, 900, 320, 330, 8, '#c58a58'); for (let i = 0; i < 6; i++) box(x - 20 + i * 60, 760, 60, 100, 12, i % 2 ? '#fff' : c, 6);
      for (let i = 0; i < 12; i++) oval(x + 40 + (i % 6) * 48, 905 - Math.floor(i / 6) * 34, 25, 25, ['#ff7043', '#ffd94a', '#8bd450'][j], 5); }); return;
  }
  g.fillStyle = '#7a1f5c'; g.fillRect(-900, -900, 3000, 4000); rays(540, 850, '#a92f6f', t); // 'drama'
}

// ---------- acting ----------
function act(a, u, d, t, side, alone) {
  const o = { dx: 0, dy: 0, rot: 0, walk: 0, L: [-165, -270], R: [165, -270] }, e = ease(prog(u, 0, .9)), from = side < 0 ? -900 : 900;
  if (a === 'aana') { o.dx = from * (1 - e); o.walk = e < 1 ? u * 16 : 0; }
  if (a === 'jaana') { const k = ease(prog(u, d * .35, d)); o.dx = from * k; o.walk = k > 0 ? u * 16 : 0; }
  if (a === 'bhaagna') { const k = prog(u, .15, 1); o.dx = from * 1.2 * k * k; o.walk = u * 30; o.rot = side * .15 * k; o.L = [-200, -420]; o.R = [200, -420]; }
  if (a === 'kudna') o.dy = -Math.abs(Math.sin(u * 6)) * 130, o.L = [-220, -560], o.R = [220, -560];
  if (a === 'naachna') { o.rot = Math.sin(t * 8) * .11; o.dy = -Math.abs(Math.sin(t * 8)) * 40; o.L = [-215, -430 - Math.sin(t * 8) * 150]; o.R = [215, -430 + Math.sin(t * 8) * 150]; }
  if (a === 'kaanpna') { o.dx = Math.sin(t * 48) * 9; o.L = [-85, -430]; o.R = [85, -430]; }
  if (a === 'girna') { const k = bounce(prog(u, .25, .95)); o.rot = side * -1.45 * k; o.dx = side * 200 * k; o.dy = -110 * k; o.L = [-230, -480]; o.R = [230, -480]; }
  if (a === 'ishara') o.R = [side > 0 && !alone ? -290 : 290, -430 + Math.sin(t * 7) * 14];
  if (a === 'uthana') { const k = back(prog(u, .1, .5)); o.R = [lerp(165, 225, k), lerp(-270, -540, k)]; }
  if (a === 'hasna') { o.rot = Math.sin(t * 15) * .05; o.L = [-60, -250]; o.R = [60, -250]; o.dy = -Math.abs(Math.sin(t * 15)) * 14; }
  if (a === 'sochna') { o.R = [75, -455]; o.rot = .05; }
  if (a === 'sona') { o.rot = Math.sin(t * 1.5) * .04; o.dy = Math.sin(t * 1.5) * 8; }
  return o;
}
function perform(a, x, y, s, u, d, t, mouth, side, alone) {
  const o = act(a.action, u, d, t, side, alone); let mood = a.mood || 'happy';
  if (a.action === 'sona') mood = 'sleepy';
  const m = mood === 'sleepy' ? mouth * .5 : mouth;
  if (a.action !== 'girna') oval(x + o.dx, y + 4, 175 * s, 28 * s, '#00000030', 0);
  g.save(); g.translate(x + o.dx, y + o.dy * s); g.rotate(o.rot); g.scale(s, s);
  if (a.who === 'kalu') {
    const sway = Math.sin(t * 2.4) * 50 + (a.action === 'naachna' ? Math.sin(t * 8) * 90 : 0);
    const [hx, hy] = tube(k => k < .55 ? [Math.cos(k * 23) * (150 - k * 90), -45 - k * 90 + Math.sin(k * 23) * 38]
      : [Math.sin((k - .55) * 7) * 42 + sway * (k - .55) * 2, -95 - (k - .55) / .45 * 400], 46);
    snakeHead(hx, hy - 40, { s: 1.5, t, mouth: m, dir: side > 0 ? -1 : 1, mood: { angry: 'evil', sly: 'evil', happy: 'happy', love: 'happy', sleepy: 'happy' }[mood] || (mood === 'cry' ? 'cry' : 'shock') });
    if (a.prop) at(hx + (side > 0 ? -190 : 190), hy + 60, 1, 0, PROPS[a.prop]);
  } else if (a.who === 'dadi') {
    dadi(0, 0, { s: .93, t, mouth: m, glasses: 'on', walk: o.walk, mood: ['happy', 'love', 'sly', 'sleepy'].includes(mood) ? 'happy' : 'puzzled', L: o.L, R: o.R });
    if (a.prop) at(o.R[0] * .93, (o.R[1] - 25) * .93, 1, 0, PROPS[a.prop]);
  } else being(a.who, { t, mouth: m, mood, L: o.L, R: o.R, walk: o.walk, prop: a.prop });
  if (a.action === 'sona') [0, 1, 2].forEach(i => { const k = (t * .5 + i / 3) % 1; g.globalAlpha = 1 - k; g.font = `900 ${50 + k * 60}px sans-serif`; g.lineWidth = 12; g.strokeStyle = INK; g.fillStyle = '#fff'; g.strokeText('Z', 130 + k * 110, -720 - k * 220); g.fillText('Z', 130 + k * 110, -720 - k * 220); g.globalAlpha = 1; });
  g.restore();
}
function effect(name, x, y, u, t) {
  if (name === 'taare') stars(x, y, t, 7, 270);
  if (name === 'dhool') dust(x, 1660, prog(u, .3, 1.1));
  if (name === 'sawaal') [-1, 1].forEach((q, i) => { g.font = '900 150px sans-serif'; g.lineWidth = 18; g.strokeStyle = INK; g.fillStyle = '#ffd94a'; const yy = y - 60 + Math.sin(t * 4 + i) * 22; g.strokeText('?', x - 40 + q * 270, yy); g.fillText('?', x - 40 + q * 270, yy); });
  if (name === 'dil') for (let i = 0; i < 7; i++) { const k = (t * .6 + i / 7) % 1; g.globalAlpha = 1 - k; at(x + (rnd(i) - .5) * 620, y + 260 - k * 560, 1.1 + rnd(i + 5), Math.sin(t * 3 + i) * .3, () => heart('#ff5d7d')); g.globalAlpha = 1; }
  if (name === 'paisa_baarish') for (let i = 0; i < 16; i++) { const k = (t * .45 + rnd(i)) % 1; at(rnd(i + 30) * 1080, k * 2100 - 100, .7, Math.sin(t * 4 + i) * .6, PROPS.paisa); }
  if (name === 'baarish') for (let i = 0; i < 90; i++) { const k = (t * 1.7 + rnd(i)) % 1, px = rnd(i + 40) * 1500 - 200; line([[px, k * 2300 - 200], [px - 14, k * 2300 - 130]], '#d8f3ffcc', 6); }
}

// Big captions, a few words at a time, for people watching without sound
function caption(text, k) {
  const words = text.split(' '), per = 4, size = Math.ceil(words.length / per);
  const page = Math.min(size - 1, Math.floor(clamp(k) * size)), show = words.slice(page * per, page * per + per);
  g.save(); g.font = "900 82px 'Noto Sans Devanagari', sans-serif"; g.textAlign = 'center'; g.lineJoin = 'round';
  const rows = [''];
  show.forEach(w => { const i = rows.length - 1, next = (rows[i] + ' ' + w).trim(); if (g.measureText(next).width > 920 && rows[i]) rows.push(w); else rows[i] = next; });
  rows.forEach((r, i) => { g.lineWidth = 20; g.strokeStyle = INK; g.strokeText(r, 540, 300 + i * 112); g.fillStyle = '#fff36b'; g.fillText(r, 540, 300 + i * 112); });
  g.restore();
}

// One line of the story = one shot
function draw(t, T) {
  const L = STORY.lines, last = L.filter((l, i) => !i || t >= T[l.id].start - .12).pop(), i = L.indexOf(last);
  const t0 = i ? T[last.id].start - .12 : 0, end = i + 1 < L.length ? T[L[i + 1].id].start - .12 : DURATION, u = t - t0, d = end - t0;
  const talk = T[last.id], f = Math.floor((t - talk.start) * 30), open = f >= 0 && t < talk.end ? clamp((talk.mouth[f] || 0) * 1.25) : 0;
  const shot = last.shot, A = shot.actors, n = A.length, s = [1.12, .84, .66][n - 1], floor = 1700;
  const xs = [[540], [285, 795], [185, 515, 835]][n - 1], focus = clamp(shot.focus ?? 0, 0, n - 1);
  const mine = Math.max(A.findIndex(a => a.who === last.who), 0), fx = xs[last.who === 'narrator' ? focus : mine], headY = floor - 600 * s;
  const close = shot.camera === 'close', k = ease(prog(u, 0, d));
  const z = close ? lerp(1.32, 1.5, k) * (n > 1 ? 1.12 : 1) : shot.camera === 'pull' ? lerp(1.3, 1.02, ease(prog(u, 0, .9))) : lerp(1.02, 1.09, k);
  const shake = shot.shake && u < .7 ? Math.sin(u * 62) * .014 * (1 - u / .7) : 0;
  camera(close ? lerp(540, fx, .92) : 540, close ? headY + 110 : 1010, z, shake, () => {
    setting(shot.setting, t);
    // whoever falls is drawn last, in front of the others
    [...A.keys()].sort((p, q) => (A[p].action === 'girna') - (A[q].action === 'girna')).forEach(j => { const a = A[j]; perform(a, xs[j], floor, s, u, d, t, a.who === last.who ? open : 0, n === 1 ? 1 : j === 0 ? -1 : j === n - 1 ? 1 : -1, n === 1); });
    if (shot.effect) effect(shot.effect, fx, headY - 190 * s, u, t);
  });
  if (f >= 0) caption(last.text, (t - talk.start) / (talk.end - talk.start));
  if (shot.shake && u < .1) { g.fillStyle = `rgba(255,255,255,${.8 - u * 8})`; g.fillRect(0, 0, W, H); }
}
