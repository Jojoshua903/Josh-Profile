// ===== Street Food Market =====
const STALLS = [
  { sign: 'FRITES', aw: ['#e63946', '#fff'], food: 'cones' }, { sign: 'TACOS', aw: ['#2a9d58', '#fff3d6'], food: 'tacos' },
  { sign: 'RAMEN', aw: ['#1d3557', '#f1faee'], food: 'bowls' }, { sign: 'KEBAB', aw: ['#f4a261', '#fff'], food: 'skewer' },
  { sign: 'DIM SUM', aw: ['#c1121f', '#ffd23f'], food: 'baskets' }, { sign: 'WAFFLES', aw: ['#8d5524', '#ffe8c2'], food: 'waffles' },
  { sign: 'PIZZA', aw: ['#2a9d58', '#e63946'], food: 'pizza' }, { sign: 'CHURROS', aw: ['#7b2cbf', '#ffd6ff'], food: 'churros' }
];
function stallFood(c, x, y, kind, R) {
  for (let k = 0; k < 4; k++) {
    const fx = x + 12 + k * 22;
    if (kind === 'cones') { poly(c, [[fx - 6, y - 10], [fx + 6, y - 10], [fx, y + 4]], '#f4f1de'); for (let m = 0; m < 4; m++) c.fillStyle = '#f6bd60', c.fillRect(fx - 5 + m * 3, y - 16 - (m % 2) * 2, 2, 8); }
    else if (kind === 'tacos') { c.beginPath(); c.arc(fx, y, 8, Math.PI, 0); c.fillStyle = '#f6bd60'; c.fill(); ell(c, fx, y - 3, 6, 2, '#2a9d58'); ell(c, fx - 2, y - 4, 2, 1.5, '#e63946'); }
    else if (kind === 'bowls') { c.beginPath(); c.arc(fx, y - 4, 8, 0, Math.PI); c.fillStyle = '#f1faee'; c.fill(); ell(c, fx, y - 4, 8, 2.4, '#e9c46a'); line(c, fx + 2, y - 6, fx + 8, y - 16, '#8d5524', 1.4); }
    else if (kind === 'skewer') { line(c, fx, y + 2, fx, y - 18, '#8d5524', 1.5); for (let m = 0; m < 3; m++) ell(c, fx, y - 4 - m * 5, 3.6, 2.4, ['#9c4221', '#e76f51', '#2a9d58'][m]); }
    else if (kind === 'baskets') { c.fillStyle = '#d4a373'; c.fillRect(fx - 8, y - 6, 16, 8); for (let m = 0; m < 3; m++) ell(c, fx - 5 + m * 5, y - 7, 2.6, 2.4, '#fefae0'); }
    else if (kind === 'waffles') { c.fillStyle = '#e9b872'; c.fillRect(fx - 7, y - 10, 14, 10); c.strokeStyle = '#b5833f'; c.lineWidth = 1; for (let m = 1; m < 3; m++) { c.beginPath(); c.moveTo(fx - 7 + m * 4.6, y - 10); c.lineTo(fx - 7 + m * 4.6, y); c.moveTo(fx - 7, y - 10 + m * 3.3); c.lineTo(fx + 7, y - 10 + m * 3.3); c.stroke(); } }
    else if (kind === 'pizza') { poly(c, [[fx - 7, y - 10], [fx + 7, y - 10], [fx, y + 3]], '#f6bd60'); ell(c, fx - 2, y - 6, 1.6, 1.6, '#c1121f'); ell(c, fx + 2, y - 4, 1.6, 1.6, '#c1121f'); c.fillStyle = '#d4a373'; c.fillRect(fx - 7, y - 11, 14, 2); }
    else { for (let m = 0; m < 3; m++) { c.save(); c.translate(fx - 4 + m * 4, y); c.rotate(-0.2 + m * 0.2); c.fillStyle = '#c68b59'; c.fillRect(-1.6, -16, 3.2, 16); c.restore(); } }
  }
}
function foodStall(c, x, base, s, R) {
  const w = 120, top = base - 120;
  c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(x + w / 2, base + 2, w * 0.6, 6, 0, 0, Math.PI * 2); c.fill();
  line(c, x + 6, top + 8, x + 6, base, '#5a4636', 4); line(c, x + w - 6, top + 8, x + w - 6, base, '#5a4636', 4);
  // back wall + warm light
  c.fillStyle = lg(c, 0, top + 34, 0, base - 34, [[0, '#ffe3a3'], [1, '#f2a65a']]); c.fillRect(x + 8, top + 34, w - 16, 52);
  c.fillStyle = rg(c, x + w / 2, top + 60, 4, 110, [[0, 'rgba(255,214,140,.45)'], [1, 'rgba(255,214,140,0)']]); c.fillRect(x - 60, top - 20, w + 120, 160);
  ell(c, x + w / 2, top + 40, 5, 5, '#fff7d6');
  // menu board
  c.fillStyle = '#2f3e46'; c.fillRect(x + 16, top + 42, 34, 26); c.fillStyle = 'rgba(255,255,255,.75)'; for (let k = 0; k < 4; k++) c.fillRect(x + 20, top + 47 + k * 5, 12 + R() * 14, 1.5);
  // counter
  c.fillStyle = lg(c, 0, base - 34, 0, base, [[0, '#a47148'], [1, '#6f4518']]); c.fillRect(x + 2, base - 34, w - 4, 34);
  c.fillStyle = 'rgba(0,0,0,.15)'; for (let p = x + 12; p < x + w - 4; p += 14) c.fillRect(p, base - 30, 1.5, 28);
  c.fillStyle = '#d9c4a0'; c.fillRect(x - 2, base - 37, w + 4, 5);
  stallFood(c, x, base - 38, s.food, R);
  // striped awning with scalloped edge
  for (let k = 0; k < 8; k++) { c.fillStyle = s.aw[k % 2]; c.beginPath(); c.moveTo(x - 8 + k * 17, top + 10); c.lineTo(x + 9 + k * 17, top + 10); c.lineTo(x + 7 + k * 17, top + 34); c.lineTo(x - 6 + k * 17, top + 34); c.fill(); c.beginPath(); c.arc(x + 0.5 + k * 17, top + 34, 6.5, 0, Math.PI); c.fill(); }
  c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(x - 8, top + 30, w + 16, 4);
  // sign
  c.fillStyle = '#fffaf1'; c.beginPath(); c.roundRect(x + 14, top - 16, w - 28, 24, 6); c.fill();
  c.strokeStyle = s.aw[0]; c.lineWidth = 2.5; c.stroke();
  c.fillStyle = s.aw[0] === '#fff' ? '#e63946' : s.aw[0]; c.font = 'bold 15px "Cooper Black", Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s.sign, x + w / 2, top - 3);
}
function bgStreet(c) {
  const R = rng(321);
  c.fillStyle = lg(c, 0, -200, 0, 500, [[0, '#9cc6e8'], [0.5, '#f3d9c4'], [1, '#ffc896']]); c.fillRect(-560, -200, 2400, 1000);
  c.fillStyle = rg(c, 640, 260, 10, 600, [[0, 'rgba(255,220,170,.9)'], [0.35, 'rgba(255,205,160,.35)'], [1, 'rgba(255,205,160,0)']]); c.fillRect(-560, -200, 2400, 1000);
  clouds(c, R, 8, -170, 120, 'rgba(255,248,240,.8)', 'rgba(220,180,170,.4)');
  // city behind: tall blurred blocks, then shop houses
  blurred(c, 3, () => {
    for (let x = -560; x < 1840; x += 70 + R() * 60) { const h = 200 + R() * 200, w = 60 + R() * 50; c.fillStyle = ['#c9b8b0', '#b7a8a6', '#d6c4b4', '#a9a3a8'][Math.floor(R() * 4)]; c.fillRect(x, 470 - h, w, h);
      c.fillStyle = 'rgba(255,240,200,.55)'; for (let yy = 470 - h + 10; yy < 450; yy += 18) for (let xx = x + 6; xx < x + w - 8; xx += 14) if (R() < 0.5) c.fillRect(xx, yy, 7, 9); }
  });
  haze(c, 150, 470, 'rgba(255,220,190,.55)');
  let x = -560; const R2 = rng(77);
  blurred(c, 1, () => { while (x < 1840) { const w = 60 + Math.floor(R2() * 46), h = 120 + Math.floor(R2() * 70); facade(c, x, 470, w, h, R2, { lit: 0.45 }); x += w; } });
  // pavement + street
  c.fillStyle = lg(c, 0, 468, 0, 500, [[0, '#cfc6b8'], [1, '#b3a999']]); c.fillRect(-560, 468, 2400, 32);
  c.fillStyle = lg(c, 0, 500, 0, 800, [[0, '#8a8d91'], [1, '#5f6266']]); c.fillRect(-560, 500, 2400, 300);
  c.fillStyle = 'rgba(255,255,255,.55)'; for (let k = -560; k < 1840; k += 120) c.fillRect(k, 640, 60, 6);
  // two rows of stalls along the street
  for (let k = 0; k < 15; k++) foodStall(c, -540 + k * 165, 498, STALLS[k % STALLS.length], R2);
  // a food truck
  const tx = 1500;
  c.fillStyle = lg(c, 0, 380, 0, 490, [[0, '#ffd23f'], [1, '#f4a300']]); c.beginPath(); c.roundRect(tx, 390, 200, 96, 12); c.fill();
  c.fillStyle = '#3d405b'; c.fillRect(tx + 30, 405, 110, 40); c.fillStyle = '#ffe8a8'; c.fillRect(tx + 34, 409, 102, 32);
  c.fillStyle = '#e63946'; c.font = 'bold 16px "Cooper Black", Georgia, serif'; c.textAlign = 'center'; c.fillText('POFFERTJES', tx + 100, 468);
  ell(c, tx + 40, 488, 15, 15, '#222'); ell(c, tx + 160, 488, 15, 15, '#222'); ell(c, tx + 40, 488, 6, 6, '#aaa'); ell(c, tx + 160, 488, 6, 6, '#aaa');
}
function dynStreet(c, t) {
  // steam rising from the stalls
  for (let k = 0; k < 15; k++) {
    const bx = -540 + k * 165 + 60;
    for (let m = 0; m < 3; m++) {
      const ph = ((t * 0.6 + m * 40 + k * 17) % 120) / 120;
      c.globalAlpha = 0.35 * (1 - ph); ell(c, bx + Math.sin(t * 0.03 + m + k) * 8, 455 - ph * 90, 8 + ph * 14, 6 + ph * 10, '#ffffff');
    }
  }
  c.globalAlpha = 1;
  // passers-by
  for (let k = 0; k < 6; k++) {
    const dir = k % 2 ? 1 : -1, px = ((t * (0.5 + k * 0.08) * dir + k * 420) % 2400 + 2400) % 2400 - 560, py = 520 + (k % 3) * 18;
    const col = ['#e07a5f', '#3d405b', '#81b29a', '#f2cc8f', '#9a8c98', '#457b9d'][k], step = Math.sin(t * 0.2 + k) * 3;
    c.globalAlpha = 0.85;
    line(c, px - 3, py - 14, px - 3 + step, py, '#3a3a3a', 4); line(c, px + 3, py - 14, px + 3 - step, py, '#3a3a3a', 4);
    c.fillStyle = col; c.beginPath(); c.roundRect(px - 9, py - 40, 18, 28, 7); c.fill();
    ell(c, px, py - 47, 7, 7, '#e8b796');
    c.globalAlpha = 1;
  }
  drawLights(c, t, -560, 300, 330, 34); drawLights(c, t, 300, 1100, 320, 40); drawLights(c, t, 1100, 1840, 330, 34);
}
STAGES.push({
  id: 'street', name: 'Street Food Market', sub: 'A street full of food stands', weather: 'none', grav: 1, bg: bgStreet, dyn: dynStreet,
  main: { x1: 250, x2: 1030, y: 505, bottom: 595, solid: true }, plats: [{ x1: 320, x2: 520, y: 390 }, { x1: 760, x2: 960, y: 390 }, { x1: 560, x2: 720, y: 270 }],
  look: { plat: '#e63946', platTop: '#fff', lights: true, awning: true }
});
{ const s = STAGES[STAGES.length - 1]; s.all = [s.main, ...s.plats]; s.blast = BLAST; s.cx = (s.main.x1 + s.main.x2) / 2; }
BODY.street = { blocks: ['#9a9a9a', '#8b8b8b', '#a7a39b'], mortar: '#5f5f5f', top: 'cobble' };

// awning-style platforms for this stage
const _drawPlat2 = drawPlat;
drawPlat = function (c, p, t, L) {
  if (!L.awning) return _drawPlat2(c, p, t, L);
  const w = p.x2 - p.x1, n = Math.max(4, Math.round(w / 22)), sw = w / n;
  c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(p.x1 + 4, p.y + 22, w, 6);
  for (let k = 0; k < n; k++) {
    c.fillStyle = k % 2 ? '#fffaf1' : L.plat;
    c.beginPath(); c.moveTo(p.x1 + k * sw, p.y - 4); c.lineTo(p.x1 + (k + 1) * sw, p.y - 4); c.lineTo(p.x1 + (k + 1) * sw + 2, p.y + 16); c.lineTo(p.x1 + k * sw + 2, p.y + 16); c.fill();
    c.beginPath(); c.arc(p.x1 + k * sw + sw / 2 + 2, p.y + 16, sw / 2, 0, Math.PI); c.fill();
  }
  c.fillStyle = lg(c, 0, p.y - 4, 0, p.y + 16, [[0, 'rgba(255,255,255,.25)'], [1, 'rgba(0,0,0,.15)']]); c.fillRect(p.x1, p.y - 4, w + 2, 20);
  c.fillStyle = '#5a4636'; c.beginPath(); c.roundRect(p.x1 - 4, p.y - 8, w + 8, 6, 3); c.fill();
  if (L.lights) drawLights(c, t, p.x1 + 6, p.x2 - 6, p.y + 26, 8);
};
