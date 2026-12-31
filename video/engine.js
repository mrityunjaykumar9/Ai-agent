// Flat 2D cartoon toolkit. Everything is a pure function of time, so frames can render in any order.
const cv = document.getElementById('c'), g = cv.getContext('2d');
const W = 1080, H = 1920, INK = '#3a2440';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const prog = (t, a, b) => clamp((t - a) / (b - a));
const ease = k => k * k * (3 - 2 * k);
const back = k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
const bounce = k => 1 - Math.abs(Math.cos(k * Math.PI * 2.5)) * (1 - k) ** 2;
const rnd = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

function shape(fill, build, lw = 7, stroke = INK) {
  g.beginPath(); build(g);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (lw) { g.lineWidth = lw; g.strokeStyle = stroke; g.lineJoin = g.lineCap = 'round'; g.stroke(); }
}
const oval = (x, y, rx, ry, fill, lw = 7, rot = 0) => shape(fill, c => c.ellipse(x, y, Math.max(rx, .1), Math.max(ry, .1), rot, 0, 7), lw);
const box = (x, y, w, h, r, fill, lw = 7) => shape(fill, c => c.roundRect(x, y, w, h, r), lw);
const poly = (pts, fill, lw = 7) => shape(fill, c => { pts.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.closePath(); }, lw);
const line = (pts, color, lw) => shape(null, c => pts.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)), lw, color);
const at = (x, y, s, rot, fn, sx = 1) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s * sx, s); fn(); g.restore(); };
// Thick rounded limb with an outline
function limb(pts, w, fill) {
  const c = () => { g.beginPath(); g.moveTo(...pts[0]); pts.length === 3 ? g.quadraticCurveTo(...pts[1], ...pts[2]) : g.lineTo(...pts[1]); };
  g.lineCap = 'round'; c(); g.lineWidth = w + 13; g.strokeStyle = INK; g.stroke(); c(); g.lineWidth = w; g.strokeStyle = fill; g.stroke();
}
const blinkAt = (t, seed) => { const p = (t + seed * 1.7) % 3.1; return p < .13 ? 1 - Math.abs(p - .065) / .065 * .9 : 0; };

// ---------- backgrounds ----------
const SKY = { day: ['#5ec8f2', '#c9f1ff'], gold: ['#ff9a5a', '#ffe3a0'] };
function village(t, { mood = 'day', horizon = 1050, trees = false } = {}) {
  const s = g.createLinearGradient(0, 0, 0, horizon); s.addColorStop(0, SKY[mood][0]); s.addColorStop(1, SKY[mood][1]);
  g.fillStyle = s; g.fillRect(-600, -600, W + 1200, horizon + 700);
  oval(850, 330, 105, 105, '#fff3a8', 0); oval(850, 330, 80, 80, '#ffd94a', 0);
  for (let i = 0; i < 3; i++) {
    const x = ((i * 520 + t * 14) % 1700) - 300, y = 250 + i * 150;
    [[0, 0, 80], [75, -28, 62], [-75, 5, 52], [140, 8, 45]].forEach(([a, b, r]) => oval(x + a, y + b, r, r * .72, '#ffffffdd', 0));
  }
  oval(200, horizon + 130, 560, 300, mood === 'gold' ? '#c7a24e' : '#7cc46a', 0);
  oval(980, horizon + 150, 620, 360, mood === 'gold' ? '#b8913f' : '#69b65c', 0);
  hut(150, horizon + 20, .8, '#e8a867'); hut(900, horizon + 40, .95, '#f0c08a');
  g.fillStyle = mood === 'gold' ? '#d9b45a' : '#8fd46b'; g.fillRect(-600, horizon + 20, W + 1200, 2000);
  g.fillStyle = '#e9c98f'; g.beginPath(); g.ellipse(540, horizon + 560, 780, 270, 0, 0, 7); g.fill();
  for (let i = 0; i < 46; i++) {
    const x = rnd(i) * 1500 - 200, y = horizon + 70 + rnd(i + 90) * 900, w = Math.sin(t * 2 + i) * 5;
    line([[x - 9, y], [x - 14 + w, y - 24]], '#4f9a45', 5); line([[x, y], [x + w, y - 34]], '#4f9a45', 5); line([[x + 9, y], [x + 15 + w, y - 22]], '#4f9a45', 5);
  }
  if (trees) { tree(95, horizon + 420, t); tree(985, horizon + 420, t + 2); }
}
function hut(x, y, s, wall) {
  at(x, y, s, 0, () => {
    box(-120, -150, 240, 170, 6, wall); box(-32, -90, 64, 110, 8, '#7a4a35');
    poly([[-165, -140], [0, -290], [165, -140]], '#b9793f');
    for (let i = -3; i < 4; i++) line([[i * 14, -262], [i * 40, -150]], '#8d5629', 5);
  });
}
function tree(x, y, t) {
  shape('#8a5a3c', c => { c.moveTo(x - 62, y); c.quadraticCurveTo(x - 32, y - 200, x - 38, y - 620); c.lineTo(x + 38, y - 620); c.quadraticCurveTo(x + 32, y - 200, x + 62, y); c.closePath(); });
  const w = Math.sin(t * 1.3) * 8;
  [[-120, -650, 130], [110, -670, 140], [0, -770, 165], [-40, -620, 120]].forEach(([a, b, r]) => oval(x + a + w, y + b, r, r * .9, '#3f9d56'));
  [[-60, -720, 60], [70, -760, 70]].forEach(([a, b, r]) => oval(x + a + w, y + b, r, r * .6, '#5dbb6c', 0));
}

// ---------- snake ----------
// Smooth tube through a path function p(k), k from tail 0 to neck 1
function tube(p, r = 38, n = 70) {
  const pts = [...Array(n + 1)].map((_, i) => p(i / n));
  const rad = i => r * Math.min(1, .15 + i / n * 4);
  const layer = (extra, col) => { g.fillStyle = col; pts.forEach(([x, y], i) => { g.beginPath(); g.arc(x, y, rad(i) + extra, 0, 7); g.fill(); }); };
  layer(7, INK);
  pts.forEach(([x, y], i) => { g.fillStyle = Math.floor(i / 5) % 2 ? '#38b56a' : '#7be07f'; g.beginPath(); g.arc(x, y, rad(i), 0, 7); g.fill(); });
  return pts[n];
}
function snakeHead(x, y, { s = 1, rot = 0, mouth = 0, mood = 'evil', t = 0, dir = 1, sweat = 0 } = {}) {
  at(x, y, s, rot, () => {
    shape('#38b56a', c => { c.moveTo(-80, 70); c.bezierCurveTo(-130, -60, -80, -120, 0, -120); c.bezierCurveTo(90, -120, 135, -50, 128, 5); c.bezierCurveTo(124, 60, 40, 85, -80, 70); });
    oval(-20, -92, 40, 14, '#7be07f', 0);
    const tongue = Math.sin(t * 9) > .3 && mouth < .12 && mood === 'evil';
    if (tongue) line([[120, 28], [175, 34], [198, 18]], '#ff4d6d', 8), line([[175, 34], [200, 46]], '#ff4d6d', 8);
    if (mouth > .05) {
      shape('#7a1f3d', c => c.ellipse(52, 34, 52, 8 + 34 * mouth, .05, 0, 7));
      oval(52, 40 + 22 * mouth, 28, 10 * mouth + 1, '#ff7a90', 0);
      if (mood !== 'cry') [28, 76].forEach(fx => poly([[fx - 8, 26 - 24 * mouth], [fx + 8, 26 - 24 * mouth], [fx, 40 - 8 * mouth]], '#fff', 4));
    } else shape(null, c => mood === 'evil' || mood === 'happy' ? (c.moveTo(0, 30), c.quadraticCurveTo(70, 66, 118, 14)) : (c.moveTo(8, 50), c.quadraticCurveTo(60, 14, 112, 42)), 7);
    const b = blinkAt(t, 1), big = mood === 'shock' || mood === 'cry';
    [[-12, -48], [66, -48]].forEach(([ex, ey], i) => {
      const r = big ? 40 : 33;
      if (b >= .5) shape(null, c => { c.moveTo(ex - r, ey); c.quadraticCurveTo(ex, ey + 20, ex + r, ey); }, 9);
      else { oval(ex, ey, r, r * (1 - b) + 2, '#fff'); oval(ex + (big ? 0 : 9), ey + 4, big ? 10 : 15, big ? 10 : 18, '#2a1830', 0); oval(ex + (big ? 3 : 14), ey - 4, 5, 5, '#fff', 0); }
      const tilt = mood === 'happy' ? 0 : mood === 'evil' ? (i ? -14 : 14) : (i ? 16 : -16);
      line([[ex - 32, ey - r - 14 - tilt], [ex + 32, ey - r - 14 + tilt]], INK, 11);
    });
    if (mood === 'cry') [-26, 80].forEach((q, i) => { const k = (t * 1.8 + i * .5) % 1; oval(q, -10 + k * 120, 9, 14, '#7fd6ff', 4); });
    if (sweat) { const k = (t * 1.2) % 1; oval(-95, -90 + k * 60, 10, 16, '#7fd6ff', 4); }
  }, dir);
}

// ---------- dadi ----------
// Origin at the feet, about 900 units tall. Arms are given as hand positions.
function dadi(x, y, { s = 1, t = 0, mouth = 0, glasses = 'head', mood = 'happy', L = [-150, -330], R = [150, -330], dir = 1, tilt = 0, walk = 0 } = {}) {
  const bob = Math.sin(t * 2.4) * 5 - Math.abs(Math.sin(walk)) * 14;
  oval(x, y + 6, 190 * s, 32 * s, '#00000030', 0);
  at(x, y, s, tilt, () => {
    [-55, 55].forEach((f, i) => oval(f + Math.sin(walk + i * 3.14) * 22, -8, 46, 22, '#c98a5e'));
    g.translate(0, bob);
    limb([[-115, -470], [lerp(-115, L[0], .5) - 45, lerp(-470, L[1], .5) + 25], L], 48, '#e0487b'); oval(...L, 33, 31, '#d79a6c');
    shape('#f2578c', c => { c.moveTo(-120, -500); c.bezierCurveTo(-190, -250, -190, -120, -180, -25); c.quadraticCurveTo(0, 20, 180, -25); c.bezierCurveTo(190, -120, 190, -250, 120, -500); c.closePath(); });
    shape(null, c => { c.moveTo(-178, -62); c.quadraticCurveTo(0, -18, 178, -62); }, 20, '#ffd34d');
    shape('#ffb3cf', c => { c.moveTo(-118, -515); c.quadraticCurveTo(20, -400, 165, -150); c.lineTo(178, -300); c.quadraticCurveTo(160, -440, 112, -515); c.closePath(); });
    limb([[115, -470], [lerp(115, R[0], .5) + 45, lerp(-470, R[1], .5) + 25], R], 48, '#e0487b'); oval(...R, 33, 31, '#d79a6c');
    // head
    oval(-8, -690, 178, 185, '#f2f0f5'); oval(0, -880, 62, 54, '#f2f0f5');
    oval(0, -650, 152, 158, '#e3a878');
    shape('#f2f0f5', c => { c.moveTo(-152, -668); c.bezierCurveTo(-140, -840, -20, -830, 0, -782); c.bezierCurveTo(20, -830, 140, -840, 152, -668); c.quadraticCurveTo(90, -745, 0, -768); c.quadraticCurveTo(-90, -745, -152, -668); });
    oval(-160, -620, 13, 17, '#ffd34d', 5); oval(160, -620, 13, 17, '#ffd34d', 5);
    oval(0, -722, 13, 13, '#d3264f', 0);
    [-95, 95].forEach(q => oval(q, -598, 28, 18, '#f0846e88', 0));
    const b = blinkAt(t, 2);
    [-60, 60].forEach((q, i) => {
      if (glasses === 'on') {
        oval(q, -655, 44, 44 * (1 - b) + 3, '#fff', 5);
        if (b < .5) { oval(q, -652, 17, 20, '#2a1830', 0); oval(q + 6, -660, 6, 6, '#fff', 0); }
      } else shape(null, c => { c.moveTo(q - 30, -650); c.quadraticCurveTo(q, mood === 'puzzled' ? -646 : -676, q + 30, -650); }, 9); // squinting
      const up = mood === 'puzzled' ? (i ? 14 : -10) : 0;
      line([[q - 32, -712 - up], [q + 32, -712 + up]], '#cfc9d6', 12);
    });
    if (glasses === 'on') spectacles(0, -655, 1); else if (glasses === 'head') spectacles(0, -805, .92);
    shape('#d8956a', c => c.ellipse(0, -608, 25, 20, 0, 0, 7), 5);
    if (mouth > .08) { shape('#7a1f3d', c => c.ellipse(0, -548, 38, 6 + 30 * mouth, 0, 0, 7)); box(-10, -553 - 24 * mouth, 20, 14, 4, '#fff', 3); }
    else shape(null, c => { c.moveTo(-42, -556); c.quadraticCurveTo(0, mood === 'puzzled' ? -566 : -522, 42, -556); }, 8);
    line([[-112, -560], [-98, -545]], '#b87a52', 5); line([[112, -560], [98, -545]], '#b87a52', 5);
  }, dir);
}
function spectacles(x, y, s) {
  at(x, y, s, 0, () => {
    [-62, 62].forEach(q => { oval(q, 0, 57, 55, '#bfeaff55', 11); line([[q - 25, -14], [q - 6, -32]], '#ffffffcc', 7); });
    line([[-8, -5], [8, -5]], INK, 11); line([[-118, -8], [-150, -16]], INK, 10); line([[118, -8], [150, -16]], INK, 10);
  });
}

// ---------- washing: hangs from (0,0) ----------
const CLOTHES = {
  shirt: () => { poly([[-60, 0], [-130, 60], [-95, 115], [-65, 90], [-65, 230], [65, 230], [65, 90], [95, 115], [130, 60], [60, 0]], '#4aa3ff'); line([[0, 25], [0, 215]], '#2368b8', 6); },
  pants: () => { poly([[-65, 0], [-78, 250], [-14, 250], [0, 90], [14, 250], [78, 250], [65, 0]], '#ff9f43'); line([[-62, 25], [62, 25]], '#c96d18', 7); },
  chaddi: () => { poly([[-75, 0], [-95, 125], [-22, 135], [0, 85], [22, 135], [95, 125], [75, 0]], '#fff'); [[-45, 40], [30, 30], [60, 85], [-60, 95], [0, 55]].forEach(([a, b]) => oval(a, b, 11, 11, '#ff5d7d', 0)); },
  sock: () => shape('#a66bff', c => { c.moveTo(-26, 0); c.lineTo(-26, 105); c.quadraticCurveTo(-26, 150, 20, 150); c.lineTo(65, 150); c.quadraticCurveTo(75, 105, 28, 95); c.lineTo(28, 0); c.closePath(); }),
};
function cloth(kind, x, y, t, seed, drop = 1, s = 1) {
  if (drop <= 0) return;
  at(x, y - (1 - bounce(drop)) * 500, s, Math.sin(t * 2.6 + seed) * .09, () => { CLOTHES[kind](); [-38, 38].forEach(q => box(q * (kind === 'sock' ? .3 : 1) - 8, -26, 16, 46, 5, '#ffe08a', 5)); });
}

// ---------- effects ----------
const stars = (x, y, t, n = 6, r = 150) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + t * 3; at(x + Math.cos(a) * r, y + Math.sin(a) * r * .35, 1, a, () => poly([...Array(10)].map((_, j) => { const q = j / 10 * 6.283, d = j % 2 ? 11 : 26; return [Math.cos(q) * d, Math.sin(q) * d]; }), '#ffd94a', 5)); } };
const rays = (x, y, col, t) => { for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + t * .25; g.fillStyle = col; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 2600, y + Math.sin(a) * 2600); g.lineTo(x + Math.cos(a + .2) * 2600, y + Math.sin(a + .2) * 2600); g.fill(); } };
const dust = (x, y, k) => { if (k > 0 && k < 1) for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; g.globalAlpha = 1 - k; oval(x + Math.cos(a) * 190 * ease(k), y + Math.sin(a) * 55 * ease(k) - 40 * k, 45 * (1 - k * .5), 38 * (1 - k * .5), '#fff4dc', 5); g.globalAlpha = 1; } };
const camera = (cx, cy, z, rot, fn) => { g.save(); g.translate(W / 2, H / 2); g.rotate(rot); g.scale(z, z); g.translate(-cx, -cy); fn(); g.restore(); };
