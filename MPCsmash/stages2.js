// ===== Three new stages: Mergelgrotten, Helpoort and Club Iglo Disco =====

// ---------------- Mergelgrotten: the marl caves under the Sint-Pietersberg ----------------
function caveCarving(c, x, y, k) { // charcoal drawings and carvings on the pillars, like the real ones
  c.save(); c.strokeStyle = 'rgba(50,36,20,.7)'; c.fillStyle = 'rgba(50,36,20,.7)'; c.lineWidth = 2.2; c.textAlign = 'center';
  if (k % 4 === 0) { // a penguin
    c.beginPath(); c.ellipse(x, y, 12, 18, 0, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.arc(x + 1, y - 25, 9, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.moveTo(x + 9, y - 25); c.lineTo(x + 16, y - 23); c.lineTo(x + 9, y - 21); c.stroke();
    c.beginPath(); c.moveTo(x - 12, y - 4); c.lineTo(x - 20, y + 8); c.moveTo(x - 5, y + 18); c.lineTo(x - 9, y + 23); c.moveTo(x + 5, y + 18); c.lineTo(x + 9, y + 23); c.stroke();
  } else if (k % 4 === 1) { c.font = 'bold 26px Georgia, serif'; c.fillText('MPC', x, y); c.font = 'italic 12px Georgia, serif'; c.fillText('anno 1923', x, y + 18); }
  else if (k % 4 === 2) { for (let g = 0; g < 3; g++) { const gx = x - 26 + g * 20; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(gx + i * 3.5, y - 10); c.lineTo(gx + i * 3.5, y + 10); c.stroke(); } c.beginPath(); c.moveTo(gx - 3, y + 6); c.lineTo(gx + 14, y - 6); c.stroke(); } }
  else { // a cow face, crossed out: the MPC's old enemy
    c.beginPath(); c.ellipse(x, y, 14, 12, 0, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.moveTo(x - 12, y - 8); c.quadraticCurveTo(x - 22, y - 16, x - 18, y - 24); c.moveTo(x + 12, y - 8); c.quadraticCurveTo(x + 22, y - 16, x + 18, y - 24); c.stroke();
    c.beginPath(); c.ellipse(x, y + 5, 7, 4, 0, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = 'rgba(140,30,20,.6)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 22, y - 22); c.lineTo(x + 22, y + 20); c.moveTo(x + 22, y - 22); c.lineTo(x - 22, y + 20); c.stroke();
  }
  c.restore();
}
function bgCaves(c) {
  const R = rng(4242);
  c.fillStyle = lg(c, 0, -200, 0, 800, [[0, '#1a140e'], [0.5, '#3a2d1e'], [1, '#2a2016']]); c.fillRect(-560, -200, 2400, 1000);
  c.fillStyle = lg(c, 0, -100, 0, 520, [[0, '#6e5f42'], [0.5, '#a8966a'], [1, '#8a7a55']]); c.fillRect(-560, -120, 2400, 640);
  for (let i = 0; i < 1400; i++) { c.fillStyle = `rgba(${R() < 0.5 ? '60,45,25' : '240,225,180'},${0.05 + R() * 0.08})`; c.fillRect(-560 + R() * 2400, -120 + R() * 640, 2 + R() * 6, 1 + R() * 2); }
  for (let k = 0; k < 9; k++) {
    const x = -520 + k * 290, w = 170, top = 150 + R() * 40;
    c.fillStyle = rg(c, x + w / 2, 420, 10, 260, [[0, '#0d0a07'], [1, '#2a2115']]);
    c.beginPath(); c.moveTo(x, 520); c.lineTo(x, top + w / 2); c.arc(x + w / 2, top + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w, 520); c.fill();
    c.strokeStyle = 'rgba(70,55,35,.35)'; c.lineWidth = 1.5;
    for (let yy = -100; yy < 520; yy += 34) { c.beginPath(); c.moveTo(x + w, yy); c.lineTo(x + w + 120, yy); c.stroke(); }
    caveCarving(c, x + w + 60, 250 + R() * 90, k);
  }
  c.fillStyle = '#2a2116'; c.beginPath(); c.moveTo(-560, -200); c.lineTo(1840, -200); c.lineTo(1840, -60);
  for (let x = 1840; x > -560; x -= 60) c.quadraticCurveTo(x - 30, -30 + R() * 40, x - 60, -60 + R() * 20);
  c.closePath(); c.fill();
  [-300, 180, 640, 1100, 1560].forEach(x => { c.fillStyle = rg(c, x, 200, 5, 220, [[0, 'rgba(255,190,100,.4)'], [1, 'rgba(255,160,60,0)']]); c.fillRect(x - 230, -20, 460, 460); });
  c.fillStyle = lg(c, 0, 480, 0, 800, [[0, '#7a6844'], [1, '#3a2e1e']]); c.fillRect(-560, 480, 2400, 320);
  for (let i = 0; i < 200; i++) ell(c, -560 + R() * 2400, 500 + R() * 290, 3 + R() * 10, 1 + R() * 3, `rgba(40,30,18,${0.15 + R() * 0.2})`);
  c.fillStyle = rg(c, 640, 330, 250, 1100, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.65)']]); c.fillRect(-560, -200, 2400, 1000);
}
function dynCaves(c, t) {
  // hanging lanterns with flickering flames
  [-300, 180, 640, 1100, 1560].forEach((x, k) => {
    const sw = Math.sin(t * 0.02 + k) * 3, fl = Math.sin(t * 0.31 + k * 1.7) * 1.5 + Math.sin(t * 0.57 + k) * 1;
    line(c, x, -50, x + sw, 100, '#3a2c1c', 2);
    c.fillStyle = rg(c, x + sw, 118, 3, 70, [[0, 'rgba(255,200,110,.5)'], [1, 'rgba(255,170,70,0)']]); c.fillRect(x + sw - 70, 48, 140, 140);
    c.fillStyle = '#2a2016'; c.fillRect(x + sw - 9, 100, 18, 4); c.fillRect(x + sw - 9, 132, 18, 4);
    c.fillStyle = 'rgba(255,214,140,.55)'; c.fillRect(x + sw - 7, 104, 14, 28);
    ell(c, x + sw, 120 - fl * 0.4, 3.5, 7 + fl, '#ffb347'); ell(c, x + sw, 122, 2, 4, '#fff2c4');
  });
  // water drips from the ceiling
  for (let k = 0; k < 8; k++) {
    const ph = (t * 3 + k * 211) % 700, x = -400 + ((k * 337) % 2200);
    if (ph < 560) ell(c, x, -40 + ph, 1.6, 3, 'rgba(200,225,240,.7)');
    else { c.globalAlpha = 1 - (ph - 560) / 140; c.strokeStyle = 'rgba(200,225,240,.7)'; c.lineWidth = 1; c.beginPath(); c.ellipse(x, 520, (ph - 560) * 0.15, (ph - 560) * 0.04, 0, 0, Math.PI * 2); c.stroke(); c.globalAlpha = 1; }
  }
  // a few bats flutter past now and then
  for (let k = 0; k < 3; k++) {
    const x = ((t * 2.4 + k * 70) % 4200) - 700, y = 40 + k * 26 + Math.sin(t * 0.08 + k) * 18, fl = Math.sin(t * 0.6 + k * 2) * 6;
    if (x < -600 || x > 1900) continue;
    c.fillStyle = '#120d08'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - 8, y - 6 - fl, x - 16, y - fl); c.quadraticCurveTo(x - 8, y - 1, x, y + 3);
    c.quadraticCurveTo(x + 8, y - 1, x + 16, y - fl); c.quadraticCurveTo(x + 8, y - 6 - fl, x, y); c.fill();
  }
}
STAGES.push({
  id: 'caves', name: 'Mergelgrotten', sub: 'The marl caves under the Sint-Pietersberg', weather: 'dust', grav: 1, bg: bgCaves, dyn: dynCaves,
  main: { x1: 260, x2: 1020, y: 500, bottom: 595, solid: true }, plats: [{ x1: 330, x2: 500, y: 385 }, { x1: 780, x2: 950, y: 385 }, { x1: 560, x2: 720, y: 272 }],
  look: { plat: '#a8966a', platTop: '#e3d6b0', lights: false }
});
{ const s = STAGES[STAGES.length - 1]; s.all = [s.main, ...s.plats]; s.blast = BLAST; s.cx = (s.main.x1 + s.main.x2) / 2; }
BODY.caves = { blocks: ['#d8c79a', '#cbb98a', '#e2d3a8'], mortar: '#9c8a62', top: 'sand' };

// ---------------- Helpoort: the oldest city gate of the Netherlands, in autumn ----------------
const AUTUMN = ['#d9582b', '#e8913a', '#f2c14e', '#b8432a', '#9c6b2f'];
function autumnTree(c, x, base, s, R) {
  line(c, x, base, x + (R() - 0.5) * 10, base - 90 * s, '#4a3222', 12 * s);
  for (let i = 0; i < 34; i++) {
    const a = R() * Math.PI * 2, d = R() * 58 * s;
    c.globalAlpha = 0.75 + R() * 0.25; ell(c, x + Math.cos(a) * d * 1.2, base - 110 * s + Math.sin(a) * d * 0.8, (12 + R() * 14) * s, (10 + R() * 12) * s, AUTUMN[Math.floor(R() * 5)]);
  }
  c.globalAlpha = 1;
}
function gateTower(c, x, top, base, w) {
  c.fillStyle = lg(c, x, 0, x + w, 0, [[0, '#9f9172'], [0.35, '#dccca4'], [1, '#8f8266']]); c.fillRect(x, top, w, base - top);
  c.fillStyle = 'rgba(70,80,90,.55)'; c.fillRect(x, top + 70, w, 12); c.fillRect(x, top + 190, w, 12); // bands of blue-grey Namur stone
  c.strokeStyle = 'rgba(80,70,55,.25)'; c.lineWidth = 1; for (let yy = top + 16; yy < base; yy += 16) { c.beginPath(); c.moveTo(x, yy); c.lineTo(x + w, yy); c.stroke(); }
  c.fillStyle = '#2d2620'; c.beginPath(); c.roundRect(x + w / 2 - 5, top + 110, 10, 22, [5, 5, 0, 0]); c.fill();
  c.fillStyle = lg(c, x - 6, 0, x + w + 6, 0, [[0, '#3c4650'], [0.4, '#66727e'], [1, '#2f3740']]);
  c.beginPath(); c.moveTo(x - 6, top + 2); c.lineTo(x + w / 2, top - 92); c.lineTo(x + w + 6, top + 2); c.closePath(); c.fill();
}
function bgHelpoort(c) {
  const R = rng(1229);
  c.fillStyle = lg(c, 0, -200, 0, 520, [[0, '#7fa7cf'], [0.55, '#f3c9a0'], [1, '#f6dcb8']]); c.fillRect(-560, -200, 2400, 1000);
  c.fillStyle = rg(c, 1100, 170, 10, 380, [[0, 'rgba(255,236,200,.9)'], [1, 'rgba(255,220,180,0)']]); c.fillRect(-560, -200, 2400, 1000);
  clouds(c, R, 8, -170, 140, 'rgba(255,245,235,.85)', 'rgba(210,170,150,.45)');
  blurred(c, 2.5, c => { // the old town behind the wall
    for (let x = -560; x < 1840; x += 64) {
      const h = 50 + R() * 60; c.fillStyle = R() < 0.5 ? '#b9a59a' : '#a8958c'; c.fillRect(x, 420 - h, 60, h);
      c.fillStyle = '#7d6a66'; c.beginPath(); c.moveTo(x - 2, 420 - h); c.lineTo(x + 30, 420 - h - 30); c.lineTo(x + 62, 420 - h); c.fill();
    }
    c.fillStyle = '#8f7f78'; c.fillRect(180, 200, 46, 220); c.beginPath(); c.moveTo(176, 200); c.lineTo(203, 110); c.lineTo(230, 200); c.fill();
  });
  haze(c, 250, 470, 'rgba(246,210,180,.5)');
  blurred(c, 1.8, c => { for (let k = 0; k < 12; k++) autumnTree(c, -540 + k * 210 + R() * 60, 420, 0.7 + R() * 0.2, R); });
  // the city wall with battlements
  c.fillStyle = lg(c, 0, 380, 0, 480, [[0, '#d4c49c'], [1, '#a89874']]); c.fillRect(-560, 380, 2400, 100);
  for (let x = -560; x < 1840; x += 30) { c.fillStyle = '#c9b990'; c.fillRect(x, 366, 18, 16); }
  c.fillStyle = 'rgba(90,80,60,.18)'; for (let yy = 392; yy < 480; yy += 15) for (let xx = -560 + ((yy / 15) % 2) * 18; xx < 1840; xx += 36) c.fillRect(xx, yy, 34, 1.4);
  // the Helpoort: a gatehouse between two round towers with pointed slate roofs
  c.fillStyle = lg(c, 0, 230, 0, 480, [[0, '#dccca4'], [1, '#b5a581']]); c.fillRect(560, 230, 160, 250);
  c.fillStyle = 'rgba(70,80,90,.55)'; c.fillRect(560, 300, 160, 12);
  c.fillStyle = lg(c, 0, 170, 0, 232, [[0, '#66727e'], [1, '#3c4650']]); c.beginPath(); c.moveTo(552, 232); c.lineTo(728, 232); c.lineTo(696, 176); c.lineTo(584, 176); c.fill();
  c.fillStyle = '#2a221c'; c.beginPath(); c.moveTo(605, 480); c.lineTo(605, 410); c.arc(640, 410, 35, Math.PI, 0); c.lineTo(675, 480); c.fill();
  [[596, 330], [668, 330]].forEach(([wx, wy]) => { c.fillStyle = '#2d2620'; c.beginPath(); c.roundRect(wx, wy, 16, 26, [8, 8, 0, 0]); c.fill(); });
  gateTower(c, 486, 200, 480, 78); gateTower(c, 716, 200, 480, 78);
  // trees in front, grass with fallen leaves, and the little river Jeker
  for (let k = 0; k < 5; k++) autumnTree(c, [-420, -120, 1400, 1640, 1080][k], 490, 1 + R() * 0.3, R);
  c.fillStyle = lg(c, 0, 480, 0, 800, [[0, '#9aa656'], [1, '#6f7a3c']]); c.fillRect(-560, 480, 2400, 320);
  for (let i = 0; i < 450; i++) { c.globalAlpha = 0.6 + R() * 0.4; ell(c, -560 + R() * 2400, 490 + R() * 300, 3 + R() * 3, 1.6 + R() * 1.4, AUTUMN[Math.floor(R() * 5)], R() * 3); }
  c.globalAlpha = 1;
  c.fillStyle = lg(c, 0, 600, 0, 660, [[0, '#7fb0c8'], [1, '#4f7f98']]); c.fillRect(-560, 604, 2400, 52);
  c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.5; for (let i = 0; i < 60; i++) { const x = -560 + R() * 2400, y = 612 + R() * 36; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 18 + R() * 20, y); c.stroke(); }
}
function dynHelpoort(c, t) {
  // the Maastricht flag (red with a white star) waving on top of a tower
  const fx0 = 525, fy0 = 108;
  line(c, fx0, fy0, fx0, fy0 - 50, '#3a3a3a', 2.5);
  c.fillStyle = '#d62828'; c.beginPath(); c.moveTo(fx0, fy0 - 50);
  for (let i = 0; i <= 8; i++) c.lineTo(fx0 + i * 5, fy0 - 50 + Math.sin(t * 0.12 - i * 0.6) * 2.5);
  for (let i = 8; i >= 0; i--) c.lineTo(fx0 + i * 5, fy0 - 28 + Math.sin(t * 0.12 - i * 0.6) * 2.5);
  c.fill(); celStarIfAny(c, fx0 + 14, fy0 - 39 + Math.sin(t * 0.12 - 1.7) * 2.5);
  // ducks paddling down the Jeker
  for (let k = 0; k < 3; k++) {
    const x = ((t * 0.45 + k * 820) % 2700) - 650, y = 622 + (k % 2) * 16 + Math.sin(t * 0.05 + k) * 1.5;
    ell(c, x, y, 12, 6, k === 1 ? '#8a6a4a' : '#7a6248'); ell(c, x + 10, y - 7, 5, 5, k === 1 ? '#8a6a4a' : '#2e6b3a'); poly(c, [[x + 14, y - 8], [x + 20, y - 6.5], [x + 14, y - 5]], '#f4a300');
    ell(c, x + 11, y - 8, 1, 1, '#111'); c.globalAlpha = 0.35; ell(c, x - 16, y + 4, 6, 1.2, '#ffffff'); c.globalAlpha = 1;
  }
  // birds
  for (let k = 0; k < 4; k++) {
    const x = ((t * 1.1 + k * 300) % 2800) - 700, y = 20 + k * 22 + Math.sin(t * 0.03 + k) * 10, w = Math.sin(t * 0.25 + k) * 4;
    c.strokeStyle = '#4a3a3a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x - 7, y - w); c.quadraticCurveTo(x - 3, y - 3, x, y); c.quadraticCurveTo(x + 3, y - 3, x + 7, y - w); c.stroke();
  }
}
function celStarIfAny(c, x, y) { // the white star on the flag (uses Celeste's star shape)
  if (typeof celStar === 'function') celStar(c, x, y, 5, '#ffffff', 0); else ell(c, x, y, 4, 4, '#ffffff');
}
STAGES.push({
  id: 'helpoort', name: 'Helpoort', sub: 'The oldest city gate of the Netherlands, in autumn', weather: 'leaves', grav: 1, bg: bgHelpoort, dyn: dynHelpoort,
  main: { x1: 250, x2: 1030, y: 505, bottom: 595, solid: true }, plats: [{ x1: 330, x2: 510, y: 390 }, { x1: 770, x2: 950, y: 390 }, { x1: 560, x2: 720, y: 272 }],
  look: { plat: '#7a6a58', platTop: '#d9c9a2', lights: false }
});
{ const s = STAGES[STAGES.length - 1]; s.all = [s.main, ...s.plats]; s.blast = BLAST; s.cx = (s.main.x1 + s.main.x2) / 2; }
BODY.helpoort = { blocks: ['#cdbb94', '#b9a983', '#d8c9a2'], mortar: '#7f735f', top: 'cobble' };

// ---------------- Club Iglo Disco: party night at the MPC clubhouse ----------------
const DISCO = ['#ff4fd8', '#4cc9f0', '#ffd23f', '#9b5de5', '#72efdd'];
function neon(c, txt, x, y, size, col) {
  c.save(); c.font = `bold ${size}px "Cooper Black", Georgia, serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.shadowColor = col; c.shadowBlur = 28; c.strokeStyle = col; c.lineWidth = size * 0.06; c.strokeText(txt, x, y);
  c.shadowBlur = 0; c.strokeStyle = '#ffffff'; c.lineWidth = size * 0.02; c.strokeText(txt, x, y); c.restore();
}
function bgDisco(c) {
  const R = rng(777);
  c.fillStyle = lg(c, 0, -200, 0, 800, [[0, '#120a24'], [0.6, '#2a1450'], [1, '#120a24']]); c.fillRect(-560, -200, 2400, 1000);
  for (let x = -560; x < 1840; x += 120) { c.fillStyle = 'rgba(255,255,255,.035)'; c.fillRect(x, -200, 60, 680); }
  neon(c, 'MPC', 640, 60, 110, '#ff4fd8'); neon(c, 'CLUB IGLO', 640, 140, 34, '#4cc9f0');
  // neon penguins on the walls
  [[60, 200], [1220, 200]].forEach(([x, y]) => {
    c.save(); c.shadowColor = '#4cc9f0'; c.shadowBlur = 20; c.strokeStyle = '#8fe3ff'; c.lineWidth = 4;
    c.beginPath(); c.ellipse(x, y + 40, 32, 46, 0, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.arc(x, y - 20, 24, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = '#ffd23f'; c.beginPath(); c.moveTo(x + 20, y - 20); c.lineTo(x + 34, y - 16); c.lineTo(x + 20, y - 12); c.stroke(); c.restore();
  });
  // big speaker stacks at the sides
  [[-420, 200], [-260, 280], [1440, 200], [1600, 280]].forEach(([x, y]) => {
    c.fillStyle = '#0d0818'; c.beginPath(); c.roundRect(x, y, 140, 480 - y, 8); c.fill();
    for (let yy = y + 20; yy < 440; yy += 90) { ell(c, x + 70, yy + 36, 40, 40, '#241a3a'); ell(c, x + 70, yy + 36, 16, 16, '#3a2d5a'); }
  });
  // DJ booth in the middle
  c.fillStyle = lg(c, 0, 290, 0, 480, [[0, '#2f2350'], [1, '#160f2a']]); c.fillRect(540, 300, 200, 180);
  for (let k = 0; k < 6; k++) { c.fillStyle = DISCO[k % 5]; c.globalAlpha = 0.6; c.fillRect(552 + k * 31, 330, 22, 6); } c.globalAlpha = 1;
  c.fillStyle = lg(c, 0, 480, 0, 800, [[0, '#1c1236'], [1, '#07040e']]); c.fillRect(-560, 480, 2400, 320);
  for (let i = 0; i < 80; i++) { c.fillStyle = DISCO[Math.floor(R() * 5)]; c.globalAlpha = 0.08 + R() * 0.1; c.fillRect(-560 + R() * 2400, 520 + R() * 260, 40 + R() * 80, 2); }
  c.globalAlpha = 1;
}
function dynDisco(c, t) {
  // sweeping spotlights
  [[100, 0], [420, 1], [860, 2], [1180, 3]].forEach(([x, k]) => {
    const a = Math.sin(t * 0.012 + k * 1.3) * 0.6, L = 900;
    c.globalAlpha = 0.11; c.fillStyle = DISCO[k];
    c.beginPath(); c.moveTo(x, -160); c.lineTo(x + Math.sin(a - 0.12) * L, -160 + Math.cos(a - 0.12) * L); c.lineTo(x + Math.sin(a + 0.12) * L, -160 + Math.cos(a + 0.12) * L); c.closePath(); c.fill();
  });
  c.globalAlpha = 1;
  // light specks from the disco ball moving over the walls
  for (let k = 0; k < 34; k++) {
    const x = ((k * 137 + t * 1.4) % 2400) - 560, y = ((k * 89) % 560) - 120;
    c.globalAlpha = 0.55; ell(c, x, y, 3, 2, DISCO[(k + (t >> 4)) % 5]);
  }
  c.globalAlpha = 1;
  // the disco ball
  const bx = 640, by = -70;
  line(c, bx, -200, bx, by - 40, '#888', 2);
  ell(c, bx, by, 40, 40, '#9aa3b5');
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
    const x = bx + j * 10.5, y = by + i * 10.5; if ((x - bx) ** 2 + (y - by) ** 2 > 34 * 34) continue;
    c.fillStyle = (i * 7 + j * 3 + (t >> 3)) % 5 === 0 ? '#ffffff' : (i + j) % 2 ? '#c8cfdc' : '#7b8496'; c.fillRect(x - 4.5, y - 4.5, 9, 9);
  }
  // the crowd of penguins bobbing to the beat (120 beats per minute = every 30 frames)
  for (let k = 0; k < 26; k++) {
    const x = -540 + k * 92 + (k % 2) * 30; if (x > 470 && x < 810) continue;
    const bob = Math.abs(Math.sin((t + k * 7) * Math.PI / 30)) * 6, y = 486 - bob;
    ell(c, x, y - 20, 17, 24, '#0a0614'); ell(c, x, y - 52, 13, 12, '#0a0614');
    c.globalAlpha = 0.5; c.strokeStyle = DISCO[k % 5]; c.lineWidth = 2; c.beginPath(); c.arc(x, y - 52, 13, Math.PI * 1.1, Math.PI * 1.7); c.stroke(); c.globalAlpha = 1;
    if (k % 3 === 0) line(c, x + 12, y - 30, x + 22, y - 60 - bob, '#0a0614', 5); // a flipper in the air
  }
}
// the dance floor on top of the stage lights up to the beat
function foreDisco(c, t) {
  const m = STAGE.main, beat = Math.floor(t / 30), n = Math.floor((m.x2 - m.x1) / 40);
  for (let i = 0; i < n; i++) {
    const on = (i + beat) % 3 !== 0;
    c.globalAlpha = on ? 0.55 : 0.18; c.fillStyle = DISCO[(i * 2 + beat) % 5];
    c.fillRect(m.x1 + i * 40 + 2, m.y - 8, 36, 9);
  }
  c.globalAlpha = 1;
}
STAGES.push({
  id: 'disco', name: 'Club Iglo Disco', sub: 'Party night at the MPC clubhouse: the floor lights up!', weather: 'none', grav: 1, bg: bgDisco, dyn: dynDisco, fore: foreDisco,
  main: { x1: 250, x2: 1030, y: 505, bottom: 595, solid: true }, plats: [{ x1: 300, x2: 460, y: 395 }, { x1: 820, x2: 980, y: 395 }, { x1: 540, x2: 740, y: 290 }],
  look: { plat: '#2a2340', platTop: '#ff4fd8', lights: true }
});
{ const s = STAGES[STAGES.length - 1]; s.all = [s.main, ...s.plats]; s.blast = BLAST; s.cx = (s.main.x1 + s.main.x2) / 2; }
BODY.disco = { blocks: ['#3a2f5a', '#2f2650', '#463a6a'], mortar: '#1a1530', top: 'wood' };

// ---------------- new weather: falling autumn leaves and cave dust ----------------
{
  const base = drawWeather;
  drawWeather = function (c, t, kind) {
    if (kind !== 'leaves' && kind !== 'dust') return base(c, t, kind);
    const n = typeof WX_STEPS === 'number' ? Math.min(4, WX_STEPS) : 1;
    for (const f of flakes) {
      if (kind === 'leaves') { f.y += f.s * 0.9 * n; f.x += Math.sin(t * 0.015 + f.p) * 1.2 * n; }
      else { f.y += f.s * 0.12 * n; f.x += Math.sin(t * 0.008 + f.p) * 0.25 * n; }
      if (f.y > H + 5) { f.y = -5; f.x = Math.random() * W; }
      if (kind === 'leaves') ell(c, f.x, f.y, f.r * 2.2, f.r * 1.1, AUTUMN[Math.floor(f.p * 10) % 5], t * 0.03 + f.p);
      else { c.globalAlpha = 0.35; ell(c, f.x, f.y, f.r * 0.7, f.r * 0.7, '#ffe6b0'); c.globalAlpha = 1; }
    }
  };
}
