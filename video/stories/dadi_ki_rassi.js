// "Dadi's new rope". Shots start on spoken lines; T = timing.json lines.
function draw(t, T) {
  const talk = id => { const l = T[id], f = Math.floor((t - l.start) * 30); return t >= l.start && t < l.end ? clamp((l.mouth[f] || 0) * 1.25) : 0; };
  const S = id => T[id].start;
  const cut = [['intro', 0], ['arrive', S('arrive') - .12], ['scare', S('scare') - .12], ['lost', S('lost') - .12], ['rope', S('rope') - .15],
    ['tie', S('tie') - .1], ['hang', S('hang') - .05], ['plead', S('plead') - .12], ['found', S('found') - .12], ['so', S('so') - .15], ['twist', S('twist') - .12]];
  const [shot, t0] = cut.filter(c => t >= c[1]).pop(), u = t - t0;
  const coil = (x, y, up, sway = 0) => k => k < .55
    ? [x + Math.cos(k * 23) * (150 - k * 90), y - k * 90 + Math.sin(k * 23) * 38]
    : [x + Math.sin((k - .55) * 7) * 42 + sway * (k - .55) * 2, y - 50 - (k - .55) / .45 * up];
  // The snake as a washing line between the trees
  const rope = sag => k => { const x = lerp(1010, 120, k); return [x, 985 + Math.sin(k * Math.PI) * sag + Math.sin(t * 3 + k * 6) * 4]; };
  const tied = (sag, head) => {
    const p = rope(sag); tube(k => p(k * .93), 34);
    [[985, 985], [120, 985]].forEach(([x, y]) => { oval(x, y, 58, 48, '#7be07f'); oval(x, y, 24, 18, '#38b56a', 6); });
    snakeHead(235, 940 + Math.sin(t * 3) * 6, { s: .95, t, ...head });
  };
  const wash = [['shirt', 440], ['chaddi', 610], ['pants', 775], ['sock', 895]];
  const ropeY = (x, sag) => 985 + Math.sin((1010 - x) / 890 * Math.PI) * sag + 22;

  if (shot === 'intro') camera(560 + u * 8, 960 - u * 6, lerp(1.32, 1.12, ease(prog(u, 0, 3))), Math.sin(u) * .012, () => {
    village(t, { mood: 'gold' });
    const [x, y] = tube(coil(540, 1500, 620, Math.sin(t * 2) * 60), 60);
    snakeHead(x + 20, y - 40, { s: 2, t, rot: Math.sin(t * 2) * .06, mood: 'evil' });
  });
  if (shot === 'arrive') { const k = ease(prog(u, 0, 2.2)); camera(540, 960, 1.05 + u * .02, 0, () => {
    village(t); dadi(820, 1640, { s: .8, t, glasses: 'head', dir: -1, L: [-120, -300], R: [100 + Math.sin(t * 7) * 40, -260] });
    // washing tub
    shape('#6cb8e8', c => { c.moveTo(560, 1560); c.lineTo(590, 1690); c.lineTo(770, 1690); c.lineTo(800, 1560); c.closePath(); });
    for (let i = 0; i < 9; i++) oval(585 + i * 24, 1552 + Math.sin(t * 5 + i) * 7, 24, 22, '#fff', 4);
    const hx = lerp(-160, 370, k); tube(q => [hx - (1 - q) * 620, 1690 + Math.sin(q * 13 - t * 11) * 46 * (1 - q * .55) - Math.max(0, q - .8) * 420], 36);
    snakeHead(hx + 15, 1590, { s: .95, t, mood: 'evil' });
  }); }
  if (shot === 'scare') { const k = back(prog(u, 0, .28)); camera(540, 900, 1.05 + ease(prog(u, 0, 1.6)) * .12, u < .9 ? Math.sin(u * 60) * .012 : 0, () => {
    g.fillStyle = '#7a1f5c'; g.fillRect(-900, -900, 3000, 4000); rays(540, 850, '#a92f6f', t);
    const [x, y] = tube(coil(540, 1650, 650 * k, Math.sin(t * 9) * 25), 74);
    snakeHead(x, y - 60, { s: 2.75 * k, t, mouth: talk('scare'), mood: 'evil' });
  }); }
  if (shot === 'lost') camera(540, 1010, 1.18 + u * .04, 0, () => {
    village(t); // she pats around for the glasses sitting on her head
    const f = Math.sin(t * 6);
    dadi(540, 1800, { s: 1.12, t, mood: 'puzzled', glasses: 'head', tilt: Math.sin(t * 2.5) * .05, L: [-250 + f * 40, -430 - f * 40], R: [250 + f * 40, -430 + f * 40] });
    [-1, 1].forEach((q, i) => { g.font = '900 130px sans-serif'; g.lineWidth = 16; g.strokeStyle = INK; g.fillStyle = '#ffd94a'; const y = 700 + Math.sin(t * 4 + i) * 22; g.strokeText('?', 505 + q * 350, y); g.fillText('?', 505 + q * 350, y); });
  });
  if (shot === 'rope') { const k = back(prog(u, .05, .4)); camera(540, 980, 1.08 + u * .03, 0, () => {
    village(t);
    const hx = 215, hy = 900 + Math.sin(t * 8) * 8; // hand grabs his neck; the body dangles
    dadi(640, 1780, { s: 1.08, t, mouth: talk('rope'), glasses: 'head', L: [-150 - 230 * k, -560 - 170 * k], R: [170, -520 + Math.sin(t * 7) * 30] });
    tube(q => [hx + 12 + Math.sin(q * 5 + t * 7) * 60 * (1 - q), lerp(1640, hy + 90, q)], 40);
    snakeHead(hx, hy, { s: 1.2, t, mood: 'shock', sweat: 1, rot: Math.sin(t * 8) * .08 });
    [0, 1, 2, 3].forEach(i => oval(hx + 45, hy + 100 + i * 21, 27, 12, '#d79a6c', 5));
  }); }
  if (shot === 'tie') { const k = ease(prog(u, .1, 1.7)); camera(540, 1010, 1.02, 0, () => {
    village(t, { trees: true });
    const end = lerp(180, 1000, k), hy = 985 + Math.sin(k * Math.PI) * -40;
    tube(q => [lerp(end, 120, q * .93), 985 + Math.sin(q * Math.PI) * (90 - 40 * k) + Math.sin(q * 25 + t * 25) * 9 * (1 - k)], 34);
    oval(120, 985, 58, 48, '#7be07f'); oval(120, 985, 24, 18, '#38b56a', 6);
    snakeHead(235, 940, { s: .95, t, mood: 'shock', sweat: 1, rot: Math.sin(t * 20) * .05 });
    const dx = lerp(430, 830, k);
    dadi(dx, 1740, { s: .85, t, glasses: 'head', walk: k < 1 ? u * 13 : 0, L: [-140, -350], R: [(end - dx) / .85, (hy - 1740) / .85] });
    if (k >= 1) { oval(985, 985, 58, 48, '#7be07f'); oval(985, 985, 24, 18, '#38b56a', 6); }
    dust(985, 985, prog(u, 1.7, 2.3)); stars(985, 960, t, 5, 110 * prog(u, 1.7, 2));
  }); }
  const drops = wash.map((_, i) => prog(t, S('hang') + .2 + i * .42, S('hang') + .75 + i * .42));
  if (shot === 'hang') { const sag = 45 + drops.reduce((a, b) => a + b) * 32; camera(540, 1030, 1.02 + u * .02, 0, () => {
    village(t, { trees: true }); const beat = Math.sin(u * 7.5);
    tied(sag, { mood: 'shock', rot: Math.sin(t * 14) * .06, sweat: 1 });
    wash.forEach(([c, x], i) => cloth(c, x, ropeY(x, sag), t, i, drops[i]));
    dadi(265, 1810, { s: .8, t, walk: u * 7, glasses: 'head', L: [-190, -420 + beat * 60], R: [230, -640 + beat * 110] });
  }); }
  if (shot === 'plead') camera(lerp(400, 330, ease(prog(u, 0, 1))), 1000, lerp(1.35, 1.75, ease(prog(u, 0, 1.6))), Math.sin(t * 12) * .008, () => {
    village(t, { trees: true }); tied(173, { mood: 'cry', mouth: talk('plead'), rot: Math.sin(t * 10) * .07, s: 1.15 });
    wash.forEach(([c, x], i) => cloth(c, x, ropeY(x, 173), t, i));
  });
  if (shot === 'found') { const k = ease(prog(u, .9, 1.5)); camera(540, 1000, lerp(1.2, 1.38, ease(prog(u, 0, 2.6))), 0, () => {
    village(t); if (k > .5) rays(540, 1030, '#fff6b344', t);
    const on = k >= 1, reach = ease(prog(u, .3, .8)), gy = lerp(-805, -655, k); // glasses slide from hair to eyes
    dadi(540, 1800, { s: 1.12, t, mood: on ? 'happy' : 'puzzled', glasses: on ? 'on' : k > 0 ? 'none' : 'head',
      L: [lerp(-190, -168, reach), on ? lerp(-655, -400, ease(prog(u, 1.6, 2))) : lerp(-380, gy, reach)], R: [lerp(190, 168, reach), on ? lerp(-655, -400, ease(prog(u, 1.6, 2))) : lerp(-380, gy, reach)] });
    if (k > 0 && !on) spectacles(540, 1800 + (gy + Math.sin(t * 2.4) * 5) * 1.12, 1.08);
    if (on) stars(540, 850, t, 7, 300);
  }); }
  if (shot === 'so') camera(560, 1010, 1.06 + u * .03, 0, () => {
    village(t, { trees: true }); tied(150, { mood: 'shock', sweat: 1, rot: -.05 });
    wash.slice(2).forEach(([c, x], i) => cloth(c, x + 60, ropeY(x, 150), t, i));
    dadi(560, 1800, { s: .98, t, glasses: 'on', mouth: talk('so'), tilt: Math.sin(t * 5) * .03, L: [-250, -520 + Math.sin(t * 6) * 20], R: [250, -520 - Math.sin(t * 6) * 20] });
  });
  if (shot === 'twist') { const hit = prog(u, 1.55, 1.95), z = ease(prog(u, 1.7, 2.4)); camera(lerp(540, 440, z), lerp(1040, 1290, z), lerp(1.02, 1.24, z), z * -.03, () => {
    village(t, { trees: true });
    // a mountain of sheets thuds down beside her
    const by = lerp(200, 1790, bounce(hit));
    if (hit > 0) ['#ffd1e0', '#bfe3ff', '#fff2b8', '#d8c8ff', '#c9f2cf'].forEach((c, i) => box(150 + (i % 2) * 18, by - 70 - i * 62, 300 - i * 14, 66, 26, c));
    dust(300, 1780, prog(u, 1.75, 2.3));
    tied(160, { mood: hit > .5 ? 'cry' : 'shock', mouth: hit > .5 ? .75 : 0, rot: Math.sin(t * 11) * .07 });
    wash.forEach(([c, x], i) => cloth(c, x, ropeY(x, 160), t, i));
    dadi(760, 1800, { s: .9, t, glasses: 'on', mouth: talk('twist'), L: [-230, -560 + Math.sin(t * 7) * 25], R: [200, -430] });
  }); }
  // white flash on the punchy cuts
  if (['scare', 'plead'].includes(shot) && u < .1) { g.fillStyle = `rgba(255,255,255,${.8 - u * 8})`; g.fillRect(0, 0, W, H); }
}
