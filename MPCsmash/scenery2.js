// ===== Realistic scenery, part 2: Iceberg, Reef, stage bodies =====
function iceberg(c, x, base, w, h, R, sink) {
  const pts = [[x, base]]; const n = 6;
  for (let i = 1; i < n; i++) pts.push([x + w * i / n + (R() - 0.5) * w * 0.08, base - h * (0.45 + R() * 0.55) * Math.sin(Math.PI * i / n) ** 0.6]);
  pts.push([x + w, base]);
  c.fillStyle = lg(c, x, base - h, x + w, base, [[0, '#ffffff'], [0.55, '#e6f4fa'], [1, '#a9d6e8']]);
  c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.fill();
  for (let i = 1; i < pts.length - 1; i++) { // shadowed facets
    if (R() < 0.5) continue;
    c.fillStyle = `rgba(120,180,210,${0.15 + R() * 0.25})`;
    c.beginPath(); c.moveTo(pts[i][0], pts[i][1]); c.lineTo(pts[i + 1][0], pts[i + 1][1]); c.lineTo(pts[i][0] + w * 0.05, base); c.fill();
  }
  if (sink) { // underwater mass
    c.fillStyle = lg(c, 0, base, 0, base + h * 0.9, [[0, 'rgba(120,210,220,.55)'], [1, 'rgba(60,150,180,0)']]);
    c.beginPath(); c.moveTo(x - w * 0.1, base); c.quadraticCurveTo(x + w / 2, base + h * 1.2, x + w * 1.1, base); c.fill();
  }
}
function bgIcebergReal(c) {
  const R = rng(5);
  c.fillStyle = lg(c, 0, -200, 0, 470, [[0, '#7fb2d9'], [0.55, '#c6e2ef'], [1, '#f1f4f2']]); c.fillRect(-560, -200, 2400, 1000);
  c.fillStyle = rg(c, 1250, 380, 10, 600, [[0, 'rgba(255,240,215,.9)'], [0.3, 'rgba(255,235,210,.35)'], [1, 'rgba(255,235,210,0)']]); c.fillRect(-560, -200, 2400, 1000);
  clouds(c, R, 10, -160, 140, 'rgba(255,255,255,.8)', 'rgba(170,195,220,.4)');
  // Antarctic mountains
  blurred(c, 2.5, () => {
    c.fillStyle = '#b8cfdf'; c.beginPath(); c.moveTo(-560, 470);
    const peaks = []; for (let x = -560; x <= 1840; x += 70) { const y = 300 + R() * 110 - Math.sin(x * 0.002) * 60; peaks.push([x, y]); c.lineTo(x, y); }
    c.lineTo(1840, 470); c.fill();
    peaks.forEach(([px, py], i) => { if (i % 2) { c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.moveTo(px, py); c.lineTo(px + 34, py + 40); c.lineTo(px + 10, py + 32); c.lineTo(px - 20, py + 44); c.closePath(); c.fill(); } else { c.fillStyle = 'rgba(110,140,170,.35)'; c.beginPath(); c.moveTo(px, py); c.lineTo(px + 70, 470); c.lineTo(px + 20, 470); c.fill(); } });
  });
  haze(c, 250, 470, 'rgba(235,244,248,.7)');
  // ocean
  const top = 470;
  c.fillStyle = lg(c, 0, top, 0, 800, [[0, '#8fc3d4'], [0.3, '#5d9fb8'], [1, '#2f6f8f']]); c.fillRect(-560, top, 2400, 330);
  for (let i = 0; i < 260; i++) { const yy = top + 3 + R() * 330, k = (yy - top) / 330; c.fillStyle = `rgba(255,255,255,${0.15 + (1 - k) * 0.3})`; c.fillRect(-560 + R() * 2400, yy, 8 + k * 50 * R(), 1 + k * 1.5); }
  c.fillStyle = 'rgba(255,248,225,.55)'; for (let i = 0; i < 90; i++) c.fillRect(1250 + (R() - 0.5) * 360, top + 4 + R() * 220, 6 + R() * 22, 2);
  [[-460, 220, 120], [-120, 160, 70], [1380, 260, 140], [1700, 150, 80]].forEach(([x, w, h]) => iceberg(c, x, top + 2, w, h, R, true));
}
function dynIcebergReal(c, t) {
  c.save(); c.globalCompositeOperation = 'screen';
  [['rgba(120,255,200,.22)', 0], ['rgba(140,180,255,.18)', 1.4], ['rgba(255,170,230,.12)', 2.6]].forEach(([col, ph], k) => {
    c.beginPath(); c.moveTo(-560, -40 + k * 30);
    for (let x = -560; x <= 1840; x += 40) c.lineTo(x, -40 + k * 30 + Math.sin(x * 0.0035 + t * 0.008 + ph) * 50);
    for (let x = 1840; x >= -560; x -= 40) c.lineTo(x, 60 + k * 30 + Math.sin(x * 0.0035 + t * 0.008 + ph + 0.6) * 60);
    c.closePath(); c.fillStyle = col; c.fill();
  });
  c.restore();
  // emperor penguins on a floe
  const fx = 1180, fy = 476 + Math.sin(t * 0.02) * 1.5;
  iceberg(c, fx - 110, fy, 230, 20, rng(3), false);
  for (let k = 0; k < 6; k++) {
    const x = fx - 70 + k * 26, y = fy - 4 + Math.sin(t * 0.07 + k) * 1.2;
    ell(c, x, y - 17, 9, 17, '#1e2530'); ell(c, x + 2.5, y - 14, 6, 12.5, '#fbf7ee'); ell(c, x + 3, y - 27, 3, 2, '#f2b632');
    poly(c, [[x + 6, y - 30], [x + 13, y - 28], [x + 6, y - 26]], '#3a3a3a');
  }
}

function bgReefReal(c) {
  const R = rng(77);
  c.fillStyle = lg(c, 0, -200, 0, 800, [[0, '#bff0ef'], [0.25, '#6fcfd8'], [0.7, '#2f8fb5'], [1, '#1e6a95']]); c.fillRect(-560, -200, 2400, 1000);
  // surface ripples
  c.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 120; i++) { const y = -190 + R() * 60; c.beginPath(); c.ellipse(-560 + R() * 2400, y, 20 + R() * 40, 3, 0, 0, Math.PI * 2); c.fill(); }
  // distant rocks
  blurred(c, 5, () => {
    c.fillStyle = 'rgba(40,110,140,.7)'; c.beginPath(); c.moveTo(-560, 560);
    for (let x = -560; x <= 1840; x += 50) c.lineTo(x, 380 - R() * 90 - Math.sin(x * 0.004) * 50); c.lineTo(1840, 560); c.fill();
  });
  blurred(c, 2.5, () => {
    c.fillStyle = 'rgba(70,130,150,.85)'; c.beginPath(); c.moveTo(-560, 560);
    for (let x = -560; x <= 1840; x += 40) c.lineTo(x, 450 - R() * 50); c.lineTo(1840, 560); c.fill();
  });
  // sand floor
  c.fillStyle = lg(c, 0, 470, 0, 800, [[0, '#e6d3a3'], [1, '#b89e6e']]); c.beginPath(); c.moveTo(-560, 500);
  for (let x = -560; x <= 1840; x += 40) c.lineTo(x, 490 - Math.sin(x * 0.006) * 14); c.lineTo(1840, 800); c.lineTo(-560, 800); c.fill();
  c.strokeStyle = 'rgba(140,110,70,.25)'; c.lineWidth = 1.5;
  for (let k = 0; k < 60; k++) { const y = 520 + R() * 260, x = -560 + R() * 2400; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 30, y - 5, x + 60, y); c.stroke(); }
  // corals
  for (let k = 0; k < 22; k++) {
    const x = -540 + k * 112 + R() * 40, y = 500 + R() * 10, type = Math.floor(R() * 4);
    if (type === 0) { // brain coral
      c.fillStyle = rg(c, x - 8, y - 30, 4, 46, [[0, '#f3b37a'], [1, '#b9683f']]); c.beginPath(); c.ellipse(x, y - 20, 40, 28, 0, Math.PI, 0); c.fill();
      c.strokeStyle = 'rgba(120,60,30,.45)'; c.lineWidth = 1.5; for (let m = 0; m < 6; m++) { c.beginPath(); c.arc(x, y - 4, 10 + m * 5, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
    } else if (type === 1) { // sea fan
      c.strokeStyle = ['#d94f70', '#9b5de5', '#f15bb5'][k % 3]; c.lineCap = 'round';
      const br = (bx, by, a, len, d) => { if (d > 5) return; const ex = bx + Math.cos(a) * len, ey = by + Math.sin(a) * len; c.lineWidth = 5 - d * 0.8; c.beginPath(); c.moveTo(bx, by); c.lineTo(ex, ey); c.stroke(); br(ex, ey, a - 0.35 - R() * 0.2, len * 0.78, d + 1); br(ex, ey, a + 0.35 + R() * 0.2, len * 0.78, d + 1); };
      br(x, y, -Math.PI / 2, 34, 0);
    } else if (type === 2) { // tube sponges
      for (let m = 0; m < 4; m++) { const tx = x + m * 13 - 20, th = 30 + R() * 50; c.fillStyle = lg(c, tx - 6, 0, tx + 6, 0, [[0, '#ffb347'], [1, '#e07b24']]); c.beginPath(); c.roundRect(tx - 6, y - th, 12, th, 5); c.fill(); ell(c, tx, y - th + 2, 5, 2.4, '#8a3d10'); }
    } else { // anemone
      for (let m = 0; m < 16; m++) { const a = -Math.PI + m * Math.PI / 15; line(c, x, y - 10, x + Math.cos(a) * 26, y - 10 + Math.sin(a) * 30, '#ff8fab', 3.5); ell(c, x + Math.cos(a) * 26, y - 10 + Math.sin(a) * 30, 2.5, 2.5, '#ffd6e0'); }
      ell(c, x, y - 6, 14, 8, '#c94b6d');
    }
  }
  haze(c, 300, 560, 'rgba(60,150,190,.25)');
}
function dynReefReal(c, t) {
  c.save(); c.globalCompositeOperation = 'screen';
  for (let k = 0; k < 7; k++) {
    const x = -300 + k * 330 + Math.sin(t * 0.004 + k) * 70, a = 0.08 + 0.05 * Math.sin(t * 0.01 + k * 2);
    c.fillStyle = lg(c, 0, -200, 0, 600, [[0, `rgba(255,255,240,${a * 2})`], [1, 'rgba(255,255,240,0)']]);
    c.beginPath(); c.moveTo(x, -200); c.lineTo(x + 90, -200); c.lineTo(x + 280, 620); c.lineTo(x + 120, 620); c.fill();
  }
  // caustic shimmer on the sand
  c.strokeStyle = 'rgba(255,255,230,.18)'; c.lineWidth = 2;
  for (let k = 0; k < 40; k++) { const R = rng(k + 9), x = -560 + R() * 2400, y = 500 + R() * 280, r = 12 + R() * 22; c.beginPath(); c.ellipse(x + Math.sin(t * 0.03 + k) * 6, y, r, r * 0.35, 0, 0, Math.PI * 2); c.stroke(); }
  c.restore();
  for (let k = 0; k < 16; k++) { // kelp
    const x = -520 + k * 160; c.beginPath(); c.moveTo(x, 520);
    for (let s = 1; s <= 10; s++) c.lineTo(x + Math.sin(t * 0.02 + s * 0.5 + k) * s * 2.6, 520 - s * 34);
    c.strokeStyle = 'rgba(46,110,70,.85)'; c.lineWidth = 6; c.stroke();
    for (let s = 2; s <= 10; s += 2) ell(c, x + Math.sin(t * 0.02 + s * 0.5 + k) * s * 2.6 + 6, 520 - s * 34, 8, 3.5, 'rgba(70,140,80,.85)', -0.5);
  }
  for (let k = 0; k < 9; k++) { // school of fish
    const sp = 0.7 + (k % 3) * 0.15, fx = ((t * sp + k * 40) % 2600) - 700, fy = 160 + (k % 3) * 24 + Math.floor(k / 3) * 14 + Math.sin(t * 0.05 + k) * 6;
    c.fillStyle = lg(c, 0, fy - 6, 0, fy + 6, [[0, '#d7e7ef'], [1, '#7f9fb0']]); c.beginPath(); c.ellipse(fx, fy, 14, 5.5, 0, 0, Math.PI * 2); c.fill();
    poly(c, [[fx - 12, fy], [fx - 22, fy - 6], [fx - 22, fy + 6]], '#8fb0c2'); c.fillStyle = '#f4d35e'; c.fillRect(fx - 4, fy - 1, 12, 2); ell(c, fx + 8, fy - 1.5, 1.6, 1.6, '#111');
  }
}

// ----- stage bodies (pre-rendered) -----
const BODY = {
  vrijthof: { blocks: ['#e6d6b4', '#d9c49c', '#cdb68c'], mortar: '#b19d7c', top: 'snow' },
  bridge: { blocks: ['#b48a6e', '#a2795f', '#c09a7c'], mortar: '#7c5d48', top: 'cobble' },
  iceberg: { ice: true, top: 'snow' },
  reef: { blocks: ['#c98c74', '#b97a66', '#d79e85'], mortar: '#8f5446', top: 'sand' }
};
const bodyCache = {};
function bodyPath(c, m, mid) { c.beginPath(); c.moveTo(m.x1, m.y); c.lineTo(m.x2, m.y); c.lineTo(m.x2 - 30, m.bottom); c.quadraticCurveTo(mid, m.bottom + 90, m.x1 + 30, m.bottom); c.closePath(); }
function renderBody(s) {
  const m = s.main, B = BODY[s.id], R = rng(m.x1 + m.y), pad = 30;
  const cv = document.createElement('canvas'); cv.width = m.x2 - m.x1 + pad * 2; cv.height = m.bottom - m.y + 150;
  const c = cv.getContext('2d'); c.translate(pad - m.x1, 40 - m.y);
  c.save(); bodyPath(c, m, s.cx); c.clip();
  if (B.ice) {
    c.fillStyle = lg(c, 0, m.y, 0, m.bottom + 80, [[0, '#f4fbff'], [0.4, '#bfe6f3'], [1, '#4fa3c4']]); c.fillRect(m.x1, m.y, m.x2 - m.x1, 300);
    for (let k = 0; k < 40; k++) { const x = m.x1 + R() * (m.x2 - m.x1), y = m.y + R() * 120; c.fillStyle = `rgba(${R() < 0.5 ? '255,255,255' : '90,160,200'},${0.15 + R() * 0.25})`; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 40 + R() * 60, y + 10 + R() * 40); c.lineTo(x + R() * 30, y + 50 + R() * 40); c.fill(); }
    c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1.2; for (let k = 0; k < 14; k++) { const x = m.x1 + R() * (m.x2 - m.x1); c.beginPath(); c.moveTo(x, m.y + 10); c.lineTo(x + (R() - 0.5) * 30, m.y + 50 + R() * 50); c.stroke(); }
  } else {
    for (let y = m.y, row = 0; y < m.bottom + 90; y += 22, row++) for (let x = m.x1 - (row % 2) * 24; x < m.x2; x += 48) {
      const w = 46 + (R() - 0.5) * 6;
      c.fillStyle = B.mortar; c.fillRect(x, y, 48, 22);
      c.fillStyle = lg(c, x, y, x + w, y + 20, [[0, B.blocks[Math.floor(R() * 3)]], [1, B.blocks[Math.floor(R() * 3)]]]);
      c.beginPath(); c.roundRect(x + 1, y + 1, w - 2, 20, 3); c.fill();
      c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(x + 2, y + 2, w - 4, 2);
      for (let p = 0; p < 5; p++) { c.fillStyle = `rgba(0,0,0,${0.05 + R() * 0.08})`; c.beginPath(); c.arc(x + R() * w, y + R() * 20, 1 + R() * 2, 0, Math.PI * 2); c.fill(); }
    }
    if (s.id === 'reef') for (let k = 0; k < 30; k++) { const x = m.x1 + R() * (m.x2 - m.x1), y = m.y + 20 + R() * 80; ell(c, x, y, 4 + R() * 6, 3 + R() * 4, ['#f15bb5', '#fee440', '#9b5de5', '#00bbf9'][k % 4]); }
    if (s.id === 'bridge') { c.fillStyle = 'rgba(40,70,40,.25)'; for (let k = 0; k < 18; k++) { c.beginPath(); c.ellipse(m.x1 + R() * (m.x2 - m.x1), m.bottom + R() * 40, 20 + R() * 30, 5 + R() * 6, 0, 0, Math.PI * 2); c.fill(); } }
  }
  c.fillStyle = lg(c, 0, m.y, 0, m.bottom + 90, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.35)']]); c.fillRect(m.x1, m.y, m.x2 - m.x1, 300);
  c.fillStyle = lg(c, m.x1, 0, m.x2, 0, [[0, 'rgba(0,0,0,.18)'], [0.15, 'rgba(0,0,0,0)'], [0.85, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.25)']]); c.fillRect(m.x1, m.y, m.x2 - m.x1, 300);
  c.restore();
  // carved MPC plaque
  const mid = s.cx, py = m.y + 52;
  c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(mid + 2, py + 3, 40, 30, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = lg(c, 0, py - 30, 0, py + 30, [[0, '#2f3f72'], [1, '#18234a']]); c.beginPath(); c.ellipse(mid, py, 40, 30, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#d9a93a'; c.lineWidth = 3; c.stroke();
  c.fillStyle = lg(c, 0, py - 12, 0, py + 12, [[0, '#ffe08a'], [1, '#c8902a']]); c.font = 'bold 22px "Cooper Black", Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('MPC', mid, py + 2);
  // top surface
  if (B.top === 'snow') {
    c.fillStyle = lg(c, 0, m.y - 10, 0, m.y + 16, [[0, '#ffffff'], [0.7, '#eef6fb'], [1, '#c9dcea']]);
    c.beginPath(); c.moveTo(m.x1 - 8, m.y - 8); c.lineTo(m.x2 + 8, m.y - 8); c.lineTo(m.x2 + 8, m.y + 2);
    for (let x = m.x2 + 8; x >= m.x1 - 8; x -= 18) c.quadraticCurveTo(x - 9, m.y + 8 + R() * 10, x - 18, m.y + 2 + R() * 3);
    c.closePath(); c.fill();
    for (let k = 0; k < 8; k++) { const x = m.x1 + R() * (m.x2 - m.x1); c.fillStyle = lg(c, 0, m.y, 0, m.y + 26, [[0, '#ffffff'], [1, '#d7e8f2']]); c.beginPath(); c.moveTo(x - 4, m.y + 4); c.quadraticCurveTo(x, m.y + 30 + R() * 10, x + 4, m.y + 4); c.fill(); }
  } else if (B.top === 'cobble') {
    c.fillStyle = '#8a7a66'; c.fillRect(m.x1 - 6, m.y - 8, m.x2 - m.x1 + 12, 12);
    for (let x = m.x1 - 6; x < m.x2 + 6; x += 11) { c.fillStyle = lg(c, 0, m.y - 8, 0, m.y + 2, [[0, '#cdbfa8'], [1, '#9d8c74']]); c.beginPath(); c.roundRect(x + 0.5, m.y - 7.5 + R() * 1.5, 10, 9, 3); c.fill(); }
  } else if (B.top === 'wood') {
    c.fillStyle = '#4a3222'; c.fillRect(m.x1 - 10, m.y - 9, m.x2 - m.x1 + 20, 14);
    for (let x = m.x1 - 10; x < m.x2 + 10; x += 40) {
      c.fillStyle = lg(c, 0, m.y - 9, 0, m.y + 4, [[0, ['#a77a52', '#9a6e48', '#b3875d'][Math.floor(R() * 3)]], [1, '#6e4a30']]);
      c.fillRect(x + 1, m.y - 8, 38, 11); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(x + 1, m.y - 8, 38, 2);
    }
    c.fillStyle = '#c0392b'; c.fillRect(m.x1 - 10, m.y + 5, m.x2 - m.x1 + 20, 5);
  } else {
    c.fillStyle = lg(c, 0, m.y - 8, 0, m.y + 10, [[0, '#f6e7bf'], [1, '#d8bf86']]);
    c.beginPath(); c.moveTo(m.x1 - 8, m.y - 7); c.lineTo(m.x2 + 8, m.y - 7); c.lineTo(m.x2 + 4, m.y + 4); for (let x = m.x2; x > m.x1; x -= 30) c.quadraticCurveTo(x - 15, m.y + 9, x - 30, m.y + 4); c.closePath(); c.fill();
  }
  return { cv, ox: m.x1 - pad, oy: m.y - 40 };
}
// override the flat stage drawing with the textured, cached version
drawMainStage = function (c, s) {
  const key = s.key || s.id;
  if (!bodyCache[key]) bodyCache[key] = renderBody(s);
  const b = bodyCache[key]; c.drawImage(b.cv, b.ox, b.oy);
};
drawPlat = function (c, p, t, L) {
  const w = p.x2 - p.x1;
  c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.roundRect(p.x1 + 4, p.y + 6, w, 12, 5); c.fill();
  c.fillStyle = lg(c, 0, p.y, 0, p.y + 12, [[0, L.plat], [1, 'rgba(0,0,0,.35)']]); c.fillStyle = L.plat; c.beginPath(); c.roundRect(p.x1, p.y, w, 12, 4); c.fill();
  c.fillStyle = lg(c, 0, p.y, 0, p.y + 12, [[0, 'rgba(255,255,255,.18)'], [1, 'rgba(0,0,0,.3)']]); c.fillRect(p.x1, p.y, w, 12);
  c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 1; for (let x = p.x1 + 6; x < p.x2 - 6; x += 9) { c.beginPath(); c.moveTo(x, p.y + 3); c.lineTo(x + 7, p.y + 3 + Math.sin(x) * 1.5); c.stroke(); }
  c.fillStyle = lg(c, 0, p.y - 6, 0, p.y + 2, [[0, L.platTop], [1, 'rgba(200,215,225,.9)']]); c.beginPath(); c.roundRect(p.x1 - 3, p.y - 6, w + 6, 8, 4); c.fill();
  if (L.lights) drawLights(c, t, p.x1 + 6, p.x2 - 6, p.y + 12, 10);
};
const REAL = { vrijthof: [bgVrijthofReal, dynVrijthofReal], bridge: [bgBridgeReal, dynBridgeReal], iceberg: [bgIcebergReal, dynIcebergReal], reef: [bgReefReal, dynReefReal] };
STAGES.forEach(s => { [s.bg, s.dyn] = REAL[s.id]; });
STAGES[1].look.plat = '#6b4a35'; STAGES[1].look.platTop = '#b6a58c';
STAGES[2].look.plat = '#9fd3e6'; STAGES[3].look.plat = '#d9667f'; STAGES[3].look.platTop = '#f6e7bf';
