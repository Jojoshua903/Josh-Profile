// ===== Koefort: the fortress of the MPC's foes =====
function koeBanner(c, x, y, h) { // black banner with a red bull-horn emblem
  c.fillStyle = '#1c1416'; c.beginPath(); c.moveTo(x - 18, y); c.lineTo(x + 18, y); c.lineTo(x + 18, y + h); c.lineTo(x, y + h - 14); c.lineTo(x - 18, y + h); c.closePath(); c.fill();
  c.fillStyle = '#8f1d1d'; c.fillRect(x - 18, y, 36, 5);
  const ey = y + h * 0.42;
  c.beginPath(); c.moveTo(x - 4, ey); c.quadraticCurveTo(x - 16, ey - 2, x - 14, ey - 14); c.quadraticCurveTo(x - 10, ey - 6, x - 3, ey - 5); c.closePath(); c.fillStyle = '#d62828'; c.fill();
  c.beginPath(); c.moveTo(x + 4, ey); c.quadraticCurveTo(x + 16, ey - 2, x + 14, ey - 14); c.quadraticCurveTo(x + 10, ey - 6, x + 3, ey - 5); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(x - 6, ey - 5); c.lineTo(x + 6, ey - 5); c.lineTo(x + 4, ey + 8); c.lineTo(x - 4, ey + 8); c.closePath(); c.fill();
  ell(c, x - 2.5, ey + 1, 1.2, 1.2, '#1c1416'); ell(c, x + 2.5, ey + 1, 1.2, 1.2, '#1c1416');
}
function koeTower(c, x, base, w, h, R) {
  c.fillStyle = lg(c, x, 0, x + w, 0, [[0, '#3a3034'], [0.5, '#4a3e42'], [1, '#2a2226']]); c.fillRect(x, base - h, w, h);
  c.fillStyle = 'rgba(0,0,0,.18)'; for (let yy = base - h + 12; yy < base; yy += 14) c.fillRect(x, yy, w, 1.5);
  for (let k = 0; k < w; k += 14) { c.fillStyle = (k / 14) % 2 ? 'rgba(0,0,0,0)' : '#3a3034'; c.fillRect(x + k, base - h - 12, 10, 12); }
  for (let wy = base - h + 30; wy < base - 40; wy += 46) { c.fillStyle = '#ff8a2a'; c.beginPath(); c.roundRect(x + w / 2 - 5, wy, 10, 18, [5, 5, 0, 0]); c.fill(); c.fillStyle = rg(c, x + w / 2, wy + 9, 2, 30, [[0, 'rgba(255,140,40,.45)'], [1, 'rgba(255,140,40,0)']]); c.fillRect(x + w / 2 - 30, wy - 20, 60, 60); }
  koeBanner(c, x + w / 2, base - h + 10, 64);
}
function bgKoefort(c) {
  const R = rng(666);
  c.fillStyle = lg(c, 0, -200, 0, 520, [[0, '#1d0f18'], [0.45, '#4a1a1f'], [0.8, '#9a3a1f'], [1, '#d8641f']]); c.fillRect(-560, -200, 2400, 1000);
  c.fillStyle = rg(c, 640, 480, 20, 700, [[0, 'rgba(255,120,40,.55)'], [0.4, 'rgba(200,60,30,.2)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(-560, -200, 2400, 1000);
  clouds(c, R, 9, -170, 120, 'rgba(90,40,45,.75)', 'rgba(30,12,18,.6)');
  // volcanoes far away
  blurred(c, 3, () => {
    [[-380, 300, 260], [260, 360, 200], [980, 330, 230], [1560, 300, 260]].forEach(([x, w, h]) => {
      c.fillStyle = '#2a171b'; c.beginPath(); c.moveTo(x - w / 2, 470); c.lineTo(x - 26, 470 - h); c.lineTo(x + 26, 470 - h); c.lineTo(x + w / 2, 470); c.fill();
      c.fillStyle = 'rgba(255,110,30,.7)'; c.beginPath(); c.moveTo(x - 24, 470 - h); c.lineTo(x + 24, 470 - h); c.lineTo(x + 8, 470 - h + 40); c.lineTo(x - 10, 470 - h + 60); c.fill();
    });
  });
  haze(c, 200, 470, 'rgba(150,50,30,.45)');
  // fortress wall with towers
  c.fillStyle = lg(c, 0, 300, 0, 480, [[0, '#3d3236'], [1, '#231c1f']]); c.fillRect(-560, 330, 2400, 150);
  for (let k = -560; k < 1840; k += 28) { c.fillStyle = '#3d3236'; c.fillRect(k, 316, 18, 16); }
  c.fillStyle = 'rgba(0,0,0,.18)'; for (let yy = 344; yy < 480; yy += 16) for (let xx = -560 + ((yy / 16) % 2) * 20; xx < 1840; xx += 40) c.fillRect(xx, yy, 38, 1.5);
  [[-420, 90, 260], [-40, 80, 220], [520, 240, 300], [1180, 80, 230], [1560, 90, 260]].forEach(([x, w, h]) => koeTower(c, x, 480, w, h, R));
  // the big gate in the middle tower
  c.fillStyle = '#140d10'; c.beginPath(); c.moveTo(580, 480); c.lineTo(580, 400); c.quadraticCurveTo(640, 340, 700, 400); c.lineTo(700, 480); c.fill();
  c.strokeStyle = '#5a4a40'; c.lineWidth = 3; for (let x = 592; x < 700; x += 16) { c.beginPath(); c.moveTo(x, 480); c.lineTo(x, 392 - Math.sin((x - 580) / 120 * Math.PI) * 30); c.stroke(); }
  // lava moat below the stage
  c.fillStyle = lg(c, 0, 480, 0, 800, [[0, '#2a1a1a'], [0.12, '#ff7a1a'], [0.5, '#d9361a'], [1, '#6e1010']]); c.fillRect(-560, 480, 2400, 320);
  for (let i = 0; i < 120; i++) { c.fillStyle = `rgba(255,${200 + R() * 55},${80 + R() * 80},${0.25 + R() * 0.4})`; c.beginPath(); c.ellipse(-560 + R() * 2400, 500 + R() * 280, 10 + R() * 40, 2 + R() * 3, 0, 0, Math.PI * 2); c.fill(); }
}
function dynKoefort(c, t) {
  // flickering torches along the wall
  for (let k = 0; k < 12; k++) {
    const x = -500 + k * 210, y = 370, fl = Math.sin(t * 0.3 + k * 1.7) * 2 + Math.sin(t * 0.53 + k) * 1.5;
    line(c, x, y, x, y + 26, '#3a2a22', 4);
    c.fillStyle = rg(c, x, y - 6, 2, 40, [[0, 'rgba(255,170,60,.55)'], [1, 'rgba(255,120,40,0)']]); c.fillRect(x - 40, y - 46, 80, 80);
    ell(c, x, y - 6 - fl * 0.5, 6, 11 + fl, '#ff7a1a'); ell(c, x, y - 4 - fl * 0.3, 3.5, 7 + fl * 0.6, '#ffd23f');
  }
  // lava bubbles popping in the moat
  for (let k = 0; k < 10; k++) {
    const ph = ((t * 0.8 + k * 53) % 90) / 90, x = -500 + ((k * 263) % 2300);
    c.globalAlpha = 1 - ph; ell(c, x, 560 + (k % 4) * 50 - ph * 10, 4 + ph * 10, 3 + ph * 6, '#ffb347'); c.globalAlpha = 1;
  }
  // embers drifting up
  for (let k = 0; k < 40; k++) {
    const x = ((k * 97 + t * 0.4 * (1 + (k % 3) * 0.3)) % 2400) - 560 + Math.sin(t * 0.02 + k) * 20, y = 760 - ((t * (0.6 + (k % 5) * 0.15) + k * 71) % 900);
    c.globalAlpha = 0.7; ell(c, x, y, 1.6, 1.6, k % 2 ? '#ffb347' : '#ff6b1a'); c.globalAlpha = 1;
  }
}
STAGES.push({
  id: 'koefort', name: 'Koefort', sub: 'Base of the MPC\'s foes: fire bursts from the floor!', weather: 'none', grav: 1, bg: bgKoefort, dyn: dynKoefort,
  main: { x1: 250, x2: 1030, y: 500, bottom: 592, solid: true }, plats: [{ x1: 330, x2: 510, y: 380 }, { x1: 770, x2: 950, y: 380 }, { x1: 560, x2: 720, y: 262 }],
  look: { plat: '#3a3034', platTop: '#7a6a66', lights: false }
});
{ const s = STAGES[STAGES.length - 1]; s.all = [s.main, ...s.plats]; s.blast = BLAST; s.cx = (s.main.x1 + s.main.x2) / 2; }
BODY.koefort = { blocks: ['#3a3034', '#2f272a', '#463a3c'], mortar: '#7a2a1a', top: 'cobble' };
