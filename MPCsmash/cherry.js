// ===== Cherry Heights =====
const PINKS = ['#f7c6d9', '#f2a7c3', '#fbe1ea', '#e98fb0', '#ffd9e6'];
function cherryTree(c, x, base, s, R) {
  const ends = [];
  const br = (x0, y0, a, len, w, d) => {
    const x1 = x0 + Math.cos(a) * len, y1 = y0 + Math.sin(a) * len;
    c.strokeStyle = '#4a2f2a'; c.lineWidth = w; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2 + (R() - 0.5) * len * 0.35, (y0 + y1) / 2, x1, y1); c.stroke();
    if (d >= 4 || len < 9) { ends.push([x1, y1]); return; }
    const n = 2 + (R() < 0.4 ? 1 : 0);
    for (let i = 0; i < n; i++) br(x1, y1, a + (R() - 0.5) * 1.4, len * (0.62 + R() * 0.15), w * 0.65, d + 1);
  };
  br(x, base, -Math.PI / 2 + (R() - 0.5) * 0.25, 75 * s, 13 * s, 0);
  ends.forEach(([ex, ey]) => {
    for (let k = 0; k < 10; k++) {
      c.globalAlpha = 0.7 + R() * 0.3; c.fillStyle = PINKS[Math.floor(R() * PINKS.length)];
      c.beginPath(); c.arc(ex + (R() - 0.5) * 44 * s, ey + (R() - 0.5) * 32 * s, (6 + R() * 10) * s, 0, Math.PI * 2); c.fill();
    }
    c.globalAlpha = 1;
  });
}
function torii(c, x, base, h, w) {
  const red = lg(c, x, 0, x + w, 0, [[0, '#d9473a'], [1, '#a8322a']]);
  c.fillStyle = red; c.fillRect(x + w * 0.12, base - h, 10, h); c.fillRect(x + w * 0.88 - 10, base - h, 10, h);
  c.fillRect(x + w * 0.05, base - h * 0.78, w * 0.9, 8);
  c.fillStyle = '#2a2523'; c.beginPath(); c.moveTo(x - 10, base - h - 4); c.quadraticCurveTo(x + w / 2, base - h + 8, x + w + 10, base - h - 4);
  c.lineTo(x + w + 6, base - h + 6); c.quadraticCurveTo(x + w / 2, base - h + 16, x - 6, base - h + 6); c.fill();
  c.fillStyle = red; c.fillRect(x - 2, base - h + 6, w + 4, 7);
}
function bgCherry(c) {
  const R = rng(808);
  c.fillStyle = lg(c, 0, -200, 0, 520, [[0, '#9fc3e6'], [0.5, '#e6d7e6'], [0.85, '#fbe3e2'], [1, '#fde8dc']]); c.fillRect(-560, -200, 2400, 1000);
  c.fillStyle = rg(c, 300, 180, 10, 420, [[0, 'rgba(255,240,230,.95)'], [0.3, 'rgba(255,225,225,.4)'], [1, 'rgba(255,225,225,0)']]); c.fillRect(-560, -200, 2400, 1000);
  clouds(c, R, 9, -170, 160, 'rgba(255,250,252,.8)', 'rgba(220,190,210,.4)');
  // snow-capped mountain
  blurred(c, 3, c => {
    c.fillStyle = lg(c, 0, 110, 0, 470, [[0, '#8297b8'], [1, '#a9b8cf']]);
    c.beginPath(); c.moveTo(380, 470); c.quadraticCurveTo(760, 260, 880, 110); c.lineTo(960, 110); c.quadraticCurveTo(1080, 260, 1480, 470); c.fill();
    c.fillStyle = '#f7f8fc'; c.beginPath(); c.moveTo(822, 172); c.quadraticCurveTo(855, 135, 880, 110); c.lineTo(960, 110); c.quadraticCurveTo(985, 135, 1018, 172);
    for (let k = 0; k <= 8; k++) c.lineTo(1018 - k * 24.5, 172 + (k % 2 ? 22 : 4) + R() * 8); c.fill();
  });
  haze(c, 150, 470, 'rgba(250,228,232,.6)');
  blurred(c, 2.2, c => { // misty hills + distant pagoda
    hills(c, 430, 26, '#b9c7c6', 0.005);
    const px = -260; for (let k = 0; k < 5; k++) { const ww = 70 - k * 10, yy = 420 - k * 34; c.fillStyle = '#6f7a80'; c.fillRect(px - ww * 0.35, yy - 22, ww * 0.7, 22); c.beginPath(); c.moveTo(px - ww / 2 - 8, yy - 18); c.lineTo(px + ww / 2 + 8, yy - 18); c.lineTo(px + ww * 0.3, yy - 34); c.lineTo(px - ww * 0.3, yy - 34); c.fill(); }
    line(c, px, 250, px, 210, '#6f7a80', 3);
  });
  blurred(c, 2.4, c => { for (let k = 0; k < 16; k++) cherryTree(c, -540 + k * 160 + R() * 60, 470, 0.55 + R() * 0.2, R); });
  haze(c, 300, 480, 'rgba(250,230,236,.45)');
  blurred(c, 1, c => torii(c, 1330, 498, 170, 150));
  // ground: moss, stone path, fallen petals
  c.fillStyle = lg(c, 0, 480, 0, 800, [[0, '#c9d7b8'], [1, '#93ab86']]); c.fillRect(-560, 480, 2400, 320);
  c.fillStyle = lg(c, 0, 490, 0, 800, [[0, '#d8d2c6'], [1, '#b7afa1']]); c.beginPath(); c.moveTo(1380, 495); c.lineTo(1430, 495); c.lineTo(1700, 800); c.lineTo(1260, 800); c.fill();
  for (let i = 0; i < 400; i++) { c.globalAlpha = 0.6 + R() * 0.4; ell(c, -560 + R() * 2400, 490 + R() * 300, 2 + R() * 2.5, 1.2 + R(), PINKS[Math.floor(R() * 5)], R() * 3); }
  c.globalAlpha = 1;
  for (let k = 0; k < 7; k++) cherryTree(c, -520 + k * 390 + R() * 80, 500, 0.95 + R() * 0.35, R);
}
function dynCherry(c, t) {
  // hanging blossom branches swaying at the top corners
  [[-420, 1], [1700, -1]].forEach(([bx, dir], k) => {
    const sway = Math.sin(t * 0.012 + k) * 0.06, R = rng(55 + k);
    c.save(); c.translate(bx, -210); c.rotate(sway * dir);
    c.strokeStyle = '#3e2723'; c.lineWidth = 9; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(dir * 160, 120, dir * 360, 150); c.stroke();
    for (let i = 0; i < 70; i++) { const u = R(), px = dir * 360 * u + (R() - 0.5) * 40, py = 150 * u * u + 30 + (R() - 0.5) * 50; c.globalAlpha = 0.75 + R() * 0.25; ell(c, px, py, 8 + R() * 8, 7 + R() * 7, PINKS[Math.floor(R() * 5)]); }
    c.restore(); c.globalAlpha = 1;
  });
}
// foreground pagoda: its two roofs are the floating platforms
function foreCherryStatic(c) {
  const m = STAGE.main, [low, up] = STAGE.plats;
  const wall = (x1, x2, top, bot) => {
    c.fillStyle = lg(c, 0, top, 0, bot, [[0, '#fbf6ec'], [1, '#e4dccb']]); c.fillRect(x1, top, x2 - x1, bot - top);
    const n = Math.round((x2 - x1) / 56);
    for (let k = 0; k <= n; k++) { const px = x1 + (x2 - x1) * k / n - 6; c.fillStyle = lg(c, px, 0, px + 12, 0, [[0, '#d24a3a'], [1, '#9c2f25']]); c.fillRect(px, top, 12, bot - top); }
    for (let k = 0; k < n; k++) { // lattice windows
      const wx = x1 + (x2 - x1) * (k + 0.5) / n - 14, wy = top + 14;
      c.fillStyle = '#5a3b2a'; c.fillRect(wx, wy, 28, 30); c.fillStyle = '#f7ead0'; c.fillRect(wx + 2, wy + 2, 24, 26);
      c.strokeStyle = '#5a3b2a'; c.lineWidth = 1.2; for (let g = 1; g < 4; g++) { c.beginPath(); c.moveTo(wx + g * 7, wy); c.lineTo(wx + g * 7, wy + 30); c.moveTo(wx, wy + g * 7.5); c.lineTo(wx + 28, wy + g * 7.5); c.stroke(); }
    }
    c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x1, top, x2 - x1, 6);
  };
  wall(low.x1 + 30, low.x2 - 30, low.y + 24, m.y);
  c.fillStyle = '#3a2a22'; c.beginPath(); c.roundRect(STAGE.cx - 26, m.y - 70, 52, 70, [8, 8, 0, 0]); c.fill(); // doorway
  c.fillStyle = 'rgba(255,200,120,.35)'; c.fillRect(STAGE.cx - 20, m.y - 62, 40, 62);
  wall(up.x1 + 28, up.x2 - 28, up.y + 24, low.y - 6);
  c.fillStyle = '#7a5a3a'; c.fillRect(low.x1 + 10, low.y - 26, low.x2 - low.x1 - 20, 4); // balcony rail
  for (let x = low.x1 + 14; x < low.x2 - 10; x += 12) c.fillRect(x, low.y - 24, 2, 18);
  // spire (sorin)
  line(c, STAGE.cx, up.y - 6, STAGE.cx, up.y - 120, '#8a6d2a', 5);
  for (let k = 0; k < 6; k++) ell(c, STAGE.cx, up.y - 24 - k * 13, 11 - k, 3.2, '#d4af37');
  ell(c, STAGE.cx, up.y - 126, 6, 7, '#e8c14e');
  // stone lanterns on the terrace
  [m.x1 + 40, m.x2 - 70].forEach(sx => {
    c.fillStyle = lg(c, sx, 0, sx + 30, 0, [[0, '#b9b3a8'], [1, '#86807a']]);
    c.fillRect(sx + 10, m.y - 22, 10, 22); c.fillRect(sx + 2, m.y - 40, 26, 18);
    c.fillStyle = 'rgba(255,214,140,.8)'; c.fillRect(sx + 9, m.y - 36, 12, 10);
    c.fillStyle = '#8f897f'; c.beginPath(); c.moveTo(sx - 6, m.y - 40); c.lineTo(sx + 36, m.y - 40); c.lineTo(sx + 15, m.y - 56); c.fill();
  });
}
// the paper lanterns sway, so they are drawn fresh every frame (the rest of the pagoda never changes)
function foreCherryLanterns(c, t) {
  const low = STAGE.plats[0];
  // paper lanterns hanging from the eaves
  [low.x1 - 6, low.x2 + 6].forEach((lx, k) => {
    const sw = Math.sin(t * 0.04 + k * 2) * 3;
    line(c, lx, low.y + 18, lx + sw, low.y + 34, '#3a2a22', 1.5);
    c.fillStyle = rg(c, lx + sw, low.y + 48, 2, 16, [[0, '#fff1c4'], [1, '#e5533d']]); c.beginPath(); c.ellipse(lx + sw, low.y + 48, 10, 14, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#2a2523'; c.fillRect(lx + sw - 6, low.y + 33, 12, 3); c.fillRect(lx + sw - 6, low.y + 61, 12, 3);
  });
}
function foreCherry(c, t) { foreCherryStatic(c); foreCherryLanterns(c, t); }
STAGES.push({
  id: 'cherry', name: 'Cherry Heights', sub: 'A temple among the blossoms', weather: 'petals', grav: 1, bg: bgCherry, dyn: dynCherry, fore: foreCherry,
  main: { x1: 270, x2: 1010, y: 505, bottom: 595, solid: true }, plats: [{ x1: 470, x2: 810, y: 395 }, { x1: 545, x2: 735, y: 265 }],
  look: { top: '#8a6a4a', body: ['#a7a39b', '#7d786f'], line: 'rgba(0,0,0,.2)', plat: '#3e4a4a', platTop: '#2c3535', lights: false, roof: true }
});
{ const s = STAGES[STAGES.length - 1]; s.all = [s.main, ...s.plats]; s.blast = BLAST; s.cx = (s.main.x1 + s.main.x2) / 2; }
BODY.cherry = { blocks: ['#aaa69e', '#99958c', '#b7b3a9'], mortar: '#6f6a62', top: 'wood' };

// curved temple-roof platforms
const _drawPlat = drawPlat;
drawPlat = function (c, p, t, L) {
  if (!L.roof) return _drawPlat(c, p, t, L);
  const { x1, x2, y } = p;
  c.fillStyle = lg(c, 0, y - 6, 0, y + 20, [[0, '#56635f'], [1, '#2b3432']]);
  c.beginPath(); c.moveTo(x1 + 6, y - 5); c.lineTo(x2 - 6, y - 5);
  c.quadraticCurveTo(x2 + 6, y + 10, x2 + 30, y + 2); c.lineTo(x2 + 22, y + 20); c.lineTo(x1 - 22, y + 20); c.lineTo(x1 - 30, y + 2);
  c.quadraticCurveTo(x1 - 6, y + 10, x1 + 6, y - 5); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 1.5;
  for (let x = x1 - 14; x < x2 + 14; x += 8) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + (x - (x1 + x2) / 2) * 0.06, y + 19); c.stroke(); }
  c.fillStyle = lg(c, 0, y + 20, 0, y + 27, [[0, '#c0392b'], [1, '#8e2a20']]); c.fillRect(x1 - 18, y + 20, x2 - x1 + 36, 7);
  c.fillStyle = '#20282a'; c.beginPath(); c.roundRect(x1, y - 8, x2 - x1, 6, 3); c.fill();
  [x1 - 30, x2 + 30].forEach(ex => ell(c, ex, y + 2, 4, 4, '#d4af37'));
};
const _drawStagePreview = drawStagePreview;
drawStagePreview = function (canvas, s, t) {
  if (!s.fore) return _drawStagePreview(canvas, s, t);
  const c = canvas.getContext('2d'), k = canvas.width / W, prev = STAGE; STAGE = s;
  c.setTransform(k, 0, 0, k, 0, 0); c.drawImage(stageBg(s), -560, -200);
  s.dyn(c, t); drawMainStage(c, s); s.fore(c, t); s.plats.forEach(p => drawPlat(c, p, t, s.look));
  c.setTransform(1, 0, 0, 1, 0, 0); STAGE = prev;
};
