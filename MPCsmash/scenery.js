// ===== Realistic scenery, part 1: helpers, Vrijthof, Sint Servaasbrug =====
function rng(seed) { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => (s = s * 16807 % 2147483647) / 2147483647; }
function lg(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; }
function rg(c, x, y, r0, r1, stops) { const g = c.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; }
// Blurring every little shape on its own is very slow (a big background has thousands of them).
// Instead the shapes are drawn sharp onto a spare layer (passed to fn), and that whole layer is blurred once.
const BLUR_LAYER = { cv: null, busy: false };
function blurred(c, px, fn) {
  if (BLUR_LAYER.busy) { c.save(); c.filter = `blur(${px}px)`; fn(c); c.restore(); return; }
  const w = c.canvas.width, h = c.canvas.height;
  let L = BLUR_LAYER.cv;
  if (!L) L = BLUR_LAYER.cv = document.createElement('canvas');
  if (L.width !== w || L.height !== h) { L.width = w; L.height = h; }
  const l = L.getContext('2d');
  l.setTransform(1, 0, 0, 1, 0, 0); l.clearRect(0, 0, w, h);
  l.setTransform(c.getTransform());
  for (const k of ['fillStyle', 'strokeStyle', 'lineWidth', 'lineCap', 'lineJoin', 'font', 'textAlign', 'textBaseline', 'globalAlpha']) l[k] = c[k];
  l.filter = 'none'; l.globalCompositeOperation = 'source-over';
  BLUR_LAYER.busy = true;
  try { l.save(); fn(l); l.restore(); } finally { BLUR_LAYER.busy = false; }
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.filter = `blur(${px}px)`; c.drawImage(L, 0, 0); c.restore();
}
function haze(c, y0, y1, col) { c.fillStyle = lg(c, 0, y0, 0, y1, [[0, 'rgba(0,0,0,0)'], [1, col]]); c.fillRect(-560, y0, 2400, y1 - y0); }

function clouds(c, R, n, y0, y1, lit, shade) {
  blurred(c, 10, c => {
    for (let i = 0; i < n; i++) {
      const x = -560 + R() * 2400, y = y0 + R() * (y1 - y0), w = 120 + R() * 220;
      for (let k = 0; k < 7; k++) {
        const ox = (R() - 0.5) * w, oy = (R() - 0.5) * w * 0.18, r = w * (0.18 + R() * 0.16);
        c.fillStyle = shade; c.beginPath(); c.ellipse(x + ox, y + oy + r * 0.25, r, r * 0.55, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = lit; c.beginPath(); c.ellipse(x + ox, y + oy - r * 0.1, r * 0.9, r * 0.5, 0, 0, Math.PI * 2); c.fill();
      }
    }
  });
}

// wall with subtle brick / marl texture
function texWall(c, x, y, w, h, col, R, brick) {
  c.fillStyle = col; c.fillRect(x, y, w, h);
  c.fillStyle = lg(c, 0, y, 0, y + h, [[0, 'rgba(255,255,255,.12)'], [1, 'rgba(0,0,0,.12)']]); c.fillRect(x, y, w, h);
  const bh = brick ? 5 : 9, bw = brick ? 12 : 22;
  for (let yy = y; yy < y + h; yy += bh) for (let xx = x - ((yy / bh) % 2) * bw / 2; xx < x + w; xx += bw) {
    const v = R(); if (v < 0.5) continue;
    c.fillStyle = v > 0.8 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.07)';
    c.fillRect(Math.max(x, xx), yy, Math.min(bw - 1, x + w - Math.max(x, xx)), bh - 1);
  }
}
function windowPane(c, x, y, w, h, lit, R) {
  c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x + 1.5, y + 1.5, w, h);
  c.fillStyle = '#f4efe6'; c.fillRect(x - 2, y - 2, w + 4, h + 4);
  c.fillStyle = lit ? lg(c, 0, y, 0, y + h, [[0, '#ffe7a8'], [1, '#f2a65a']]) : lg(c, 0, y, 0, y + h, [[0, '#cfe2ee'], [0.5, '#6f8ea3'], [1, '#3d5466']]);
  c.fillRect(x, y, w, h);
  if (!lit) { c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(x, y + h * 0.6); c.lineTo(x + w * 0.6, y); c.lineTo(x + w, y); c.lineTo(x, y + h); c.closePath(); c.globalAlpha = 0.4; c.fill(); c.globalAlpha = 1; }
  c.fillStyle = '#f4efe6'; c.fillRect(x + w / 2 - 1, y, 2, h); c.fillRect(x, y + h * 0.4, w, 2);
  c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x - 3, y + h + 2, w + 6, 2);
}
function roof(c, x, top, w, type, R) {
  const slate = lg(c, 0, top - 50, 0, top, [[0, '#4d5a63'], [1, '#2f3a42']]);
  if (type === 0) { // stepped gable
    c.fillStyle = c._wall; const st = 4;
    for (let s = 0; s < st; s++) c.fillRect(x + s * w / (st * 2), top - (s + 1) * 13, w - s * w / st, 13);
    c.fillStyle = 'rgba(255,255,255,.25)'; for (let s = 0; s < st; s++) c.fillRect(x + s * w / (st * 2), top - (s + 1) * 13, w - s * w / st, 2);
  } else if (type === 1) { // gable with slate
    c.fillStyle = slate; c.beginPath(); c.moveTo(x - 4, top); c.lineTo(x + w / 2, top - w * 0.45); c.lineTo(x + w + 4, top); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 1; for (let k = 4; k < w * 0.45; k += 5) { c.beginPath(); c.moveTo(x + k / 0.9, top - k); c.lineTo(x + w - k / 0.9, top - k); c.stroke(); }
  } else { // mansard with dormers
    c.fillStyle = slate; c.beginPath(); c.moveTo(x - 3, top); c.lineTo(x + 8, top - 34); c.lineTo(x + w - 8, top - 34); c.lineTo(x + w + 3, top); c.fill();
    for (let dx = x + 14; dx < x + w - 20; dx += 26) { c.fillStyle = '#e8e2d6'; c.fillRect(dx, top - 28, 13, 18); poly(c, [[dx - 2, top - 28], [dx + 6.5, top - 36], [dx + 15, top - 28]], '#3a464e'); c.fillStyle = '#6f8ea3'; c.fillRect(dx + 2, top - 25, 9, 13); }
  }
  c.fillStyle = '#7d6b5d'; c.fillRect(x + w * 0.7, top - (type === 1 ? w * 0.4 : 44), 8, 18); // chimney
}
function facade(c, x, base, w, h, R, opt = {}) {
  const walls = opt.walls || ['#e9dcc6', '#d8b48f', '#b9775a', '#efe8db', '#c99f86', '#e2c8a4', '#a8b7b2', '#d6c1a3'];
  const col = walls[Math.floor(R() * walls.length)]; c._wall = col;
  roof(c, x, base - h, w, Math.floor(R() * 3), R);
  texWall(c, x, base - h, w, h, col, R, col === '#b9775a' || col === '#c99f86');
  c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(x, base - h, w, 3);
  c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(x, base - h + 3, w, 2);
  const cols = Math.max(2, Math.floor(w / 26)), ww = 13, gap = (w - cols * ww) / (cols + 1);
  for (let wy = base - h + 16; wy < base - 52; wy += 34) for (let k = 0; k < cols; k++) windowPane(c, x + gap + k * (ww + gap), wy, ww, 20, R() < (opt.lit || 0.22), R);
  // shop front
  c.fillStyle = '#3b2f2a'; c.fillRect(x + 4, base - 40, w - 8, 40);
  c.fillStyle = lg(c, 0, base - 36, 0, base, [[0, '#ffe2a0'], [1, '#e48d4c']]); c.fillRect(x + 8, base - 34, w - 16, 30);
  const aw = ['#2a6b4f', '#8c2f39', '#2f4b7c', '#b5651d'][Math.floor(R() * 4)];
  for (let k = 0; k < w - 4; k += 10) { c.fillStyle = (k / 10) % 2 ? aw : '#f4efe6'; poly(c, [[x + 2 + k, base - 44], [x + 12 + k, base - 44], [x + 14 + k, base - 34], [x + 4 + k, base - 34]], c.fillStyle); }
  c.fillStyle = lg(c, x, 0, x + 10, 0, [[0, 'rgba(0,0,0,.25)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(x, base - h, 10, h);
}
function gothicWindow(c, x, y, w, h, col) {
  c.fillStyle = col; c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + w / 2); c.quadraticCurveTo(x + w / 2, y - w * 0.4, x + w, y + w / 2); c.lineTo(x + w, y + h); c.fill();
}
function sintJanReal(c, x, R) { // Sint-Janskerk, red Gothic tower
  const red = lg(c, x, 0, x + 80, 0, [[0, '#d65a4a'], [0.55, '#c2453a'], [1, '#8f2f28']]);
  c.fillStyle = red; c.fillRect(x, 150, 80, 350); c.fillRect(x + 8, 80, 64, 80); c.fillRect(x + 16, 30, 48, 60);
  c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x + 56, 150, 24, 350); c.fillRect(x + 54, 80, 18, 80); c.fillRect(x + 50, 30, 14, 60);
  for (const [yy, ww] of [[150, 80], [80, 64], [30, 48]]) { c.fillStyle = '#e9ddc9'; c.fillRect(x + (80 - ww) / 2 - 3, yy - 4, ww + 6, 5); }
  for (let k = 0; k < 2; k++) gothicWindow(c, x + 14 + k * 30, 190, 18, 70, '#3a2522');
  for (let k = 0; k < 2; k++) gothicWindow(c, x + 18 + k * 26, 95, 14, 46, '#3a2522');
  ell(c, x + 40, 300, 15, 15, '#f2ead8'); line(c, x + 40, 300, x + 40, 290, '#2a1a18', 2); line(c, x + 40, 300, x + 47, 303, '#2a1a18', 2);
  c.fillStyle = lg(c, x + 16, 0, x + 64, 0, [[0, '#7a3b35'], [0.5, '#9b4a42'], [1, '#5e2a25']]);
  c.beginPath(); c.moveTo(x + 14, 32); c.lineTo(x + 40, -70); c.lineTo(x + 66, 32); c.fill();
  [x + 14, x + 66].forEach(px => poly(c, [[px - 5, 32], [px, 6], [px + 5, 32]], '#5e2a25'));
  line(c, x + 40, -70, x + 40, -88, '#c9a24a', 2);
}
function servaasReal(c, x) { // Sint Servaas westwork
  const st = lg(c, x, 0, x + 220, 0, [[0, '#cfc4b4'], [0.6, '#b9ad9b'], [1, '#948a7b']]);
  c.fillStyle = st; c.fillRect(x, 230, 220, 270); c.fillRect(x + 10, 150, 60, 90); c.fillRect(x + 150, 150, 60, 90); c.fillRect(x + 70, 110, 80, 130);
  c.fillStyle = 'rgba(0,0,0,.12)'; for (let yy = 240; yy < 500; yy += 10) c.fillRect(x, yy, 220, 1);
  [[x + 10, 150, 60], [x + 150, 150, 60], [x + 70, 110, 80]].forEach(([tx, ty, tw]) => {
    c.fillStyle = lg(c, tx, 0, tx + tw, 0, [[0, '#6f7f86'], [1, '#46545b']]);
    c.beginPath(); c.moveTo(tx - 2, ty); c.lineTo(tx + tw / 2, ty - tw * 1.1); c.lineTo(tx + tw + 2, ty); c.fill();
  });
  for (let k = 0; k < 5; k++) { c.fillStyle = '#4a4640'; c.beginPath(); c.arc(x + 26 + k * 42, 300, 11, Math.PI, 0); c.fillRect(x + 15 + k * 42, 300, 22, 34); c.fill(); }
  c.fillStyle = '#3f3a34'; c.beginPath(); c.arc(x + 110, 440, 30, Math.PI, 0); c.fillRect(x + 80, 440, 60, 60); c.fill();
}

function bgVrijthofReal(c) {
  const R = rng(42);
  c.fillStyle = lg(c, 0, -200, 0, 520, [[0, '#86afd0'], [0.45, '#c8dbe6'], [0.8, '#f4dcc4'], [1, '#f6c9a2']]); c.fillRect(-560, -200, 2400, 1000);
  c.fillStyle = rg(c, 1000, 330, 10, 520, [[0, 'rgba(255,226,180,.95)'], [0.3, 'rgba(255,210,160,.45)'], [1, 'rgba(255,200,150,0)']]); c.fillRect(-560, -200, 2400, 1000);
  clouds(c, R, 9, -150, 180, 'rgba(255,250,245,.75)', 'rgba(214,190,190,.45)');
  blurred(c, 2.5, c => { servaasReal(c, 1040); sintJanReal(c, 860, R); });
  haze(c, 200, 500, 'rgba(246,214,186,.55)');
  // facades around the square
  let x = -560; const R2 = rng(7);
  blurred(c, 0.8, c => {
    while (x < 1840) { const w = 64 + Math.floor(R2() * 50), h = 130 + Math.floor(R2() * 90); if (x + w > 850 && x < 1270) { x = 1270; continue; } facade(c, x, 500, w, h, R2, { lit: 0.3 }); x += w; }
  });
  // christmas market chalets
  for (let k = 0; k < 11; k++) {
    const cx0 = -520 + k * 230 + R2() * 40, w = 120, y = 500;
    c.fillStyle = lg(c, 0, y - 60, 0, y, [[0, '#8a5a3c'], [1, '#5d3b27']]); c.fillRect(cx0, y - 56, w, 56);
    c.fillStyle = 'rgba(0,0,0,.15)'; for (let p = cx0; p < cx0 + w; p += 8) c.fillRect(p, y - 56, 1, 56);
    c.fillStyle = lg(c, 0, y - 46, 0, y - 18, [[0, '#ffe8a8'], [1, '#f0a050']]); c.fillRect(cx0 + 10, y - 46, w - 20, 26);
    c.fillStyle = rg(c, cx0 + w / 2, y - 30, 4, 90, [[0, 'rgba(255,200,120,.35)'], [1, 'rgba(255,200,120,0)']]); c.fillRect(cx0 - 40, y - 120, w + 80, 120);
    c.fillStyle = '#4b2f20'; c.beginPath(); c.moveTo(cx0 - 10, y - 54); c.lineTo(cx0 + w / 2, y - 92); c.lineTo(cx0 + w + 10, y - 54); c.fill();
    c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(cx0 - 12, y - 56); c.lineTo(cx0 + w / 2, y - 95); c.lineTo(cx0 + w + 12, y - 56); c.lineTo(cx0 + w + 8, y - 50); c.quadraticCurveTo(cx0 + w / 2, y - 80, cx0 - 8, y - 50); c.fill();
  }
  // snowy square below the stage
  c.fillStyle = lg(c, 0, 500, 0, 800, [[0, '#eef3f6'], [1, '#c9d6de']]); c.fillRect(-560, 500, 2400, 300);
  c.strokeStyle = 'rgba(120,140,160,.15)'; c.lineWidth = 1;
  for (let k = -20; k < 40; k++) { c.beginPath(); c.moveTo(640 + k * 30, 500); c.lineTo(640 + k * 120, 800); c.stroke(); }
  // christmas tree
  const tx = 1560;
  for (let k = 0; k < 6; k++) { const yy = 230 + k * 45, ww = 30 + k * 22; c.fillStyle = lg(c, tx - ww, 0, tx + ww, 0, [[0, '#1f5a3a'], [0.5, '#2f7a4d'], [1, '#16422a']]); c.beginPath(); c.moveTo(tx, yy - 40); c.lineTo(tx + ww, yy + 30); c.lineTo(tx - ww, yy + 30); c.fill(); c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(tx - ww * 0.7, yy + 26, ww * 1.4, 3); }
  c.fillStyle = '#5d3b27'; c.fillRect(tx - 10, 480, 20, 20);
}
function dynVrijthofReal(c, t) {
  // ferris wheel with trusses
  const cx0 = 140, cy0 = 270, r = 170, a0 = t * 0.0025;
  c.save();
  c.strokeStyle = '#9aa7b2'; c.lineWidth = 7; c.beginPath(); c.moveTo(cx0 - 90, 500); c.lineTo(cx0, cy0); c.lineTo(cx0 + 90, 500); c.stroke();
  c.strokeStyle = '#c7d0d8'; c.lineWidth = 4; c.beginPath(); c.arc(cx0, cy0, r, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.arc(cx0, cy0, r - 12, 0, Math.PI * 2); c.stroke();
  c.lineWidth = 1.5;
  for (let k = 0; k < 16; k++) {
    const a = a0 + k * Math.PI / 8, px = cx0 + Math.cos(a) * r, py = cy0 + Math.sin(a) * r;
    c.strokeStyle = 'rgba(199,208,216,.8)'; c.beginPath(); c.moveTo(cx0, cy0); c.lineTo(px, py); c.stroke();
    const on = (Math.floor(t / 10) + k) % 3;
    ell(c, cx0 + Math.cos(a) * (r - 6), cy0 + Math.sin(a) * (r - 6), 3, 3, on ? '#fff2b8' : '#ffc46b');
    if (k % 2 === 0) {
      c.fillStyle = ['#b23a48', '#2f6690', '#3a7d44', '#d9a441'][k / 2 % 4]; c.beginPath(); c.roundRect(px - 11, py + 4, 22, 20, 6); c.fill();
      c.fillStyle = 'rgba(255,240,200,.7)'; c.fillRect(px - 7, py + 8, 14, 7); line(c, px, py, px, py + 4, '#9aa7b2', 2);
    }
  }
  ell(c, cx0, cy0, 12, 12, '#9aa7b2');
  c.restore();
  // twinkling tree lights
  for (let k = 0; k < 40; k++) { const R = rng(k + 3), yy = 200 + R() * 290, sp = (yy - 190) * 0.48, xx = 1560 + (R() - 0.5) * 2 * sp; const on = (Math.floor(t / 12) + k) % 3; c.globalAlpha = on ? 1 : 0.4; ell(c, xx, yy, 2.6, 2.6, ['#ffd166', '#ff6b6b', '#8be9fd', '#ffffff'][k % 4]); }
  c.globalAlpha = 1;
  drawLights(c, t, -300, 520, 170, 26); drawLights(c, t, 1240, 1760, 180, 26);
}

function bgBridgeReal(c) {
  const R = rng(99);
  c.fillStyle = lg(c, 0, -200, 0, 470, [[0, '#6fa4d4'], [0.5, '#a9cbe6'], [1, '#e6eef2']]); c.fillRect(-560, -200, 2400, 1000);
  c.fillStyle = rg(c, 260, 60, 10, 420, [[0, 'rgba(255,248,220,.95)'], [0.25, 'rgba(255,245,210,.4)'], [1, 'rgba(255,245,210,0)']]); c.fillRect(-560, -200, 2400, 1000);
  clouds(c, R, 12, -170, 220, 'rgba(255,255,255,.85)', 'rgba(170,190,210,.45)');
  // far bank: hills + skyline (blurred, hazy)
  blurred(c, 3, c => {
    c.fillStyle = '#9fb7a8'; c.beginPath(); c.moveTo(-560, 470); for (let x = -560; x <= 1840; x += 30) c.lineTo(x, 330 - Math.sin(x * 0.003) * 30 - R() * 6); c.lineTo(1840, 470); c.fill();
    sintJanReal(c, 1180, R); servaasReal(c, 1320);
  });
  haze(c, 200, 470, 'rgba(225,236,240,.6)');
  let x = -560; const R2 = rng(11);
  blurred(c, 1, c => { while (x < 1840) { const w = 56 + Math.floor(R2() * 44), h = 90 + Math.floor(R2() * 70); if (x + w > 1170 && x < 1560) { x = 1560; continue; } facade(c, x, 470, w, h, R2, { lit: 0.1 }); x += w; } });
  // quay wall
  c.fillStyle = lg(c, 0, 455, 0, 475, [[0, '#a89880'], [1, '#7d6d58']]); c.fillRect(-560, 455, 2400, 20);
  // trees along the quay (all crowns blurred together in one go)
  const crowns = [];
  for (let k = 0; k < 14; k++) { const tx = -540 + k * 180 + R2() * 40; line(c, tx, 456, tx, 400, '#5a4a3c', 5); crowns.push(tx); }
  blurred(c, 1.5, c => crowns.forEach(tx => { ell(c, tx, 385, 34, 30, 'rgba(110,140,90,.9)'); ell(c, tx - 14, 395, 22, 18, 'rgba(90,120,75,.9)'); }));
  // river with reflections
  const top = 475;
  const snap = document.createElement('canvas'); snap.width = 2400; snap.height = 300;
  snap.getContext('2d').drawImage(c.canvas, 0, top + 200 - 300, 2400, 300, 0, 0, 2400, 300);
  c.fillStyle = lg(c, 0, top, 0, 800, [[0, '#7fa9bf'], [1, '#3f6c86']]); c.fillRect(-560, top, 2400, 330);
  c.save(); c.globalAlpha = 0.38;
  for (let y = 0; y < 300; y += 3) { const off = Math.sin(y * 0.25) * (2 + y * 0.03); c.drawImage(snap, 0, 299 - y, 2400, 3, -560 + off, top + y, 2400, 3); }
  c.restore();
  c.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 160; i++) { const yy = top + 6 + R() * 320, w = 10 + R() * 40 * (1 + (yy - top) / 200); c.fillRect(-560 + R() * 2400, yy, w, 1.5); }
  // glints from the sun
  c.fillStyle = 'rgba(255,250,220,.6)'; for (let i = 0; i < 60; i++) c.fillRect(160 + (R() - 0.5) * 260, top + 10 + R() * 200, 6 + R() * 18, 2);
  // the old bridge in mid-distance, arches + reflections
  c.save(); c.translate(0, 0);
  const deckY = 420;
  c.fillStyle = lg(c, 0, deckY, 0, 480, [[0, '#b8a184'], [1, '#8f7a60']]); c.fillRect(-560, deckY, 2400, 22);
  c.fillStyle = '#cdb898'; c.fillRect(-560, deckY - 10, 2400, 10);
  for (let px = -560; px < 1840; px += 14) { c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(px, deckY - 10, 2, 10); }
  for (let ax = -520; ax < 1840; ax += 190) {
    c.fillStyle = lg(c, ax, 0, ax + 40, 0, [[0, '#a8916f'], [1, '#7f6b52']]); c.fillRect(ax, deckY + 22, 40, 80);
    poly(c, [[ax - 6, deckY + 102], [ax + 20, deckY + 86], [ax + 46, deckY + 102]], '#7f6b52');
  }
  c.restore();
}
function dynBridgeReal(c, t) {
  const bx = ((t * 0.5) % 2800) - 800, by = 540;
  c.save();
  c.fillStyle = 'rgba(30,50,70,.25)'; c.beginPath(); c.ellipse(bx + 100, by + 26, 120, 8, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = lg(c, 0, by, 0, by + 26, [[0, '#f4f1ea'], [1, '#c9c3b6']]); c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + 210, by); c.lineTo(bx + 190, by + 24); c.lineTo(bx + 18, by + 24); c.fill();
  c.fillStyle = '#1f4e79'; c.fillRect(bx + 4, by + 14, 196, 5);
  c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(bx + 30, by - 26, 140, 26, 4); c.fill();
  for (let k = 0; k < 8; k++) { c.fillStyle = lg(c, 0, by - 20, 0, by - 8, [[0, '#cfe2ee'], [1, '#4d6b80']]); c.fillRect(bx + 38 + k * 16, by - 20, 11, 11); }
  c.fillStyle = '#c0392b'; c.fillRect(bx + 150, by - 46, 12, 22);
  c.fillStyle = 'rgba(255,255,255,.5)'; for (let k = 0; k < 6; k++) c.fillRect(bx - 10 - k * 14 - (t % 14), by + 22 + (k % 2) * 3, 10, 2);
  c.restore();
  for (let k = 0; k < 3; k++) {
    const dx = ((t * 0.25 + k * 500) % 2400) - 500, dy = 640 + k * 30 + Math.sin(t * 0.05 + k) * 1.5;
    ell(c, dx, dy, 12, 5.5, '#6b4f36'); ell(c, dx + 10, dy - 6, 4.5, 4.5, '#2f6b3f'); poly(c, [[dx + 13, dy - 7], [dx + 19, dy - 5], [dx + 13, dy - 4]], '#e0a040');
    c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(dx - 18, dy + 5, 30, 1.5);
  }
}
