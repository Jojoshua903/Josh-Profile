// ===== Stages =====
const W = 1280, H = 720;
const BLAST = { l: -280, r: 1560, t: -420, b: 960 };

function skyGrad(c, stops) {
  const g = c.createLinearGradient(0, -200, 0, 760);
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
  c.fillStyle = g; c.fillRect(-560, -200, 2400, 1000);
}
function glow(c, x, y, r, col) {
  const g = c.createRadialGradient(x, y, 4, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
}
function hills(c, y, amp, col, f) {
  c.fillStyle = col; c.beginPath(); c.moveTo(-560, 800);
  for (let x = -560; x <= 1840; x += 30) c.lineTo(x, y - Math.sin(x * f) * amp - Math.sin(x * f * 2.7 + 1) * amp * 0.35);
  c.lineTo(1840, 800); c.closePath(); c.fill();
}
function houses(c, base, skipA, skipB, cols) {
  let x = -560, i = 0;
  while (x < 1840) {
    const w = 70 + ((i * 37) % 50), h = 120 + ((i * 53) % 90);
    if (x > skipA && x < skipB) { x += w; i++; continue; }
    c.fillStyle = cols[i % cols.length]; c.fillRect(x, base - h, w, h);
    if (i % 3 === 0) for (let s = 0; s < 3; s++) c.fillRect(x + s * w / 7, base - h - (s + 1) * 12, w - s * 2 * w / 7, 12);
    else poly(c, [[x, base - h], [x + w / 2, base - h - 40], [x + w, base - h]], i % 2 ? '#7a4f45' : '#5d6b73');
    c.fillStyle = '#ffd98a';
    for (let wy = base - h + 18; wy < base - 30; wy += 30) for (let wx = x + 10; wx < x + w - 16; wx += 22) c.fillRect(wx, wy, 11, 16);
    x += w; i++;
  }
}
function sintJan(c, x) {
  c.fillStyle = '#c8443a'; c.fillRect(x, 160, 70, 330); c.fillRect(x + 8, 100, 54, 70); c.fillRect(x + 16, 50, 38, 60);
  poly(c, [[x + 14, 52], [x + 35, -40], [x + 56, 52]], '#8f2f28');
  c.fillStyle = '#efe0cf'; for (let k = 0; k < 4; k++) c.fillRect(x + 16 + k * 11, 205, 5, 32);
  ell(c, x + 35, 130, 10, 10, '#efe0cf');
}

// --- Vrijthof christmas market ---
function bgVrijthof(c) {
  skyGrad(c, ['#b9dcf2', '#e7eef5', '#fde3cf']);
  glow(c, 980, 250, 260, 'rgba(255,214,170,.9)'); ell(c, 980, 250, 46, 46, '#ffe2c2');
  hills(c, 400, 50, '#cfdce6', 0.004);
  const stone = '#b7aea4';
  c.fillStyle = stone; c.fillRect(1040, 250, 170, 230); c.fillRect(1050, 180, 50, 80); c.fillRect(1150, 180, 50, 80);
  poly(c, [[1050, 180], [1075, 120], [1100, 180]], '#7c8a8f'); poly(c, [[1150, 180], [1175, 120], [1200, 180]], '#7c8a8f');
  c.fillStyle = stone; c.fillRect(1095, 140, 60, 120); poly(c, [[1095, 140], [1125, 70], [1155, 140]], '#7c8a8f');
  sintJan(c, 880);
  houses(c, 500, 860, 1230, ['#e9d8c4', '#d9b99b', '#c97c5d', '#efe6d6', '#b9857a', '#e3c9a8', '#a9b8b3']);
}
function dynVrijthof(c, t) {
  drawFerris(c, t);
  drawLights(c, t, -200, 420, 180, 30); drawLights(c, t, 1240, 1700, 200, 30);
}

// --- Sint Servaasbrug over the Maas ---
function bgBridge(c) {
  skyGrad(c, ['#a7d3f5', '#dff0fb', '#fff1d6']);
  glow(c, 300, 120, 220, 'rgba(255,240,190,.9)'); ell(c, 300, 120, 40, 40, '#fff4c9');
  hills(c, 380, 40, '#c4dccb', 0.003);
  houses(c, 470, 2000, 2000, ['#efe6d6', '#e3c9a8', '#d9b99b', '#c97c5d', '#a9b8b3']);
  sintJan(c, 1300);
  // river
  const g = c.createLinearGradient(0, 470, 0, 800); g.addColorStop(0, '#7fb6d6'); g.addColorStop(1, '#4f8fb8');
  c.fillStyle = g; c.fillRect(-560, 470, 2400, 400);
  // distant bridge arches
  c.fillStyle = '#c9b49a'; c.fillRect(-560, 420, 2400, 26);
  for (let x = -520; x < 1840; x += 180) { c.beginPath(); c.moveTo(x, 446); c.lineTo(x + 30, 446); c.lineTo(x + 30, 540); c.lineTo(x, 540); c.fill(); }
  c.fillStyle = '#7fb6d6';
  for (let x = -490; x < 1840; x += 180) { c.beginPath(); c.ellipse(x + 75, 470, 75, 28, 0, Math.PI, 0); c.fill(); }
  c.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 40; i++) c.fillRect(-560 + (i * 137) % 2400, 560 + (i * 53) % 200, 40, 3);
}
function dynBridge(c, t) {
  const bx = ((t * 0.6) % 2600) - 700;
  c.fillStyle = '#2a6fdb'; c.beginPath(); c.moveTo(bx, 520); c.lineTo(bx + 150, 520); c.lineTo(bx + 130, 545); c.lineTo(bx + 15, 545); c.fill();
  c.fillStyle = '#fffaf1'; c.fillRect(bx + 30, 495, 80, 25); c.fillStyle = '#e63946'; c.fillRect(bx + 100, 478, 10, 20);
  for (let k = 0; k < 4; k++) ell(c, bx + 42 + k * 18, 506, 5, 5, '#7fb6d6');
  for (let k = 0; k < 3; k++) {
    const dx = ((t * 0.3 + k * 400) % 2200) - 500, dy = 600 + k * 30 + Math.sin(t * 0.05 + k) * 2;
    ell(c, dx, dy, 12, 6, '#fffaf1'); ell(c, dx + 9, dy - 6, 5, 5, '#fffaf1'); poly(c, [[dx + 13, dy - 7], [dx + 19, dy - 5], [dx + 13, dy - 4]], '#f4a261');
  }
}

// --- MPC Iceberg ---
function bgIceberg(c) {
  skyGrad(c, ['#cdeef0', '#eaf7f7', '#f9efe6']);
  for (let k = 0; k < 6; k++) { // distant bergs
    const x = -500 + k * 420, w = 160 + (k * 70) % 120, h = 80 + (k * 40) % 90;
    poly(c, [[x, 470], [x + w * 0.3, 470 - h], [x + w * 0.55, 470 - h * 0.7], [x + w * 0.75, 470 - h * 1.1], [x + w, 470]], '#f4fbff');
    poly(c, [[x + w * 0.55, 470 - h * 0.7], [x + w * 0.75, 470 - h * 1.1], [x + w, 470]], '#d3ecf5');
  }
  const g = c.createLinearGradient(0, 470, 0, 800); g.addColorStop(0, '#7cc6d6'); g.addColorStop(1, '#3f93b0');
  c.fillStyle = g; c.fillRect(-560, 470, 2400, 400);
  c.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 50; i++) c.fillRect(-560 + (i * 151) % 2400, 490 + (i * 37) % 240, 30, 2);
}
function dynIceberg(c, t) {
  c.save(); c.globalAlpha = 0.35;
  ['#7cffcb', '#8ab6ff', '#ffb3e6'].forEach((col, k) => {
    c.beginPath(); c.moveTo(-560, 60 + k * 40);
    for (let x = -560; x <= 1840; x += 40) c.lineTo(x, 60 + k * 40 + Math.sin(x * 0.004 + t * 0.01 + k) * 40);
    c.lineTo(1840, 140 + k * 40); c.lineTo(-560, 140 + k * 40); c.closePath(); c.fillStyle = col; c.fill();
  });
  c.restore();
  for (let k = 0; k < 5; k++) { // penguin spectators bobbing on a floe
    const x = 1150 + k * 26, y = 462 + Math.sin(t * 0.08 + k) * 2;
    ell(c, x, y - 14, 9, 14, '#22305a'); ell(c, x + 2, y - 12, 6, 10, '#fff'); poly(c, [[x + 7, y - 21], [x + 13, y - 19], [x + 7, y - 17]], '#f28c28');
  }
  c.fillStyle = '#f4fbff'; c.beginPath(); c.ellipse(1200, 466, 90, 10, 0, 0, Math.PI * 2); c.fill();
}

// --- Seahorse Reef (underwater, floaty) ---
function bgReef(c) {
  skyGrad(c, ['#9be7e4', '#7fd3dd', '#5bb8cf']);
  hills(c, 520, 30, '#e9d7a8', 0.005);
  const cor = ['#ff7b54', '#ff8fab', '#ffd166', '#7b5cff', '#2ec4b6'];
  for (let k = 0; k < 18; k++) {
    const x = -520 + k * 140 + (k * 31) % 60, h = 60 + (k * 47) % 80, col = cor[k % 5];
    c.strokeStyle = col; c.lineWidth = 10; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x, 520); c.lineTo(x, 520 - h); c.moveTo(x, 520 - h * 0.5); c.lineTo(x - 22, 520 - h * 0.8); c.moveTo(x, 520 - h * 0.6); c.lineTo(x + 20, 520 - h); c.stroke();
  }
}
function dynReef(c, t) {
  c.save(); c.globalAlpha = 0.18; c.fillStyle = '#fff';
  for (let k = 0; k < 6; k++) { const x = -300 + k * 380 + Math.sin(t * 0.005 + k) * 60; poly(c, [[x, -200], [x + 90, -200], [x + 260, 700], [x + 140, 700]], '#fff'); }
  c.restore();
  for (let k = 0; k < 14; k++) {
    const x = -500 + k * 170; c.beginPath(); c.moveTo(x, 560);
    for (let s = 1; s <= 8; s++) c.lineTo(x + Math.sin(t * 0.03 + s * 0.6 + k) * s * 3, 560 - s * 40);
    c.strokeStyle = '#3f9a6b'; c.lineWidth = 7; c.stroke();
  }
  for (let k = 0; k < 4; k++) { // fish
    const fx = ((t * (0.8 + k * 0.2) + k * 600) % 2400) - 600, fy = 180 + k * 70 + Math.sin(t * 0.04 + k) * 10;
    ell(c, fx, fy, 16, 8, ['#ffd166', '#ff7b54', '#7b5cff', '#fffaf1'][k]); poly(c, [[fx - 14, fy], [fx - 26, fy - 8], [fx - 26, fy + 8]], ['#ffd166', '#ff7b54', '#7b5cff', '#fffaf1'][k]);
    ell(c, fx + 8, fy - 2, 2, 2, '#111');
  }
}

const STAGES = [
  {
    id: 'vrijthof', name: 'Vrijthof', sub: 'Magisch Maastricht christmas market', weather: 'snow', grav: 1, bg: bgVrijthof, dyn: dynVrijthof,
    main: { x1: 260, x2: 1020, y: 500, bottom: 590 }, plats: [[340, 520, 365], [760, 940, 365], [555, 725, 235]],
    look: { top: '#ffffff', body: ['#d9c6ad', '#a88f76'], line: 'rgba(90,60,40,.25)', plat: '#9c6b4a', platTop: '#ffffff', lights: true }
  },
  {
    id: 'bridge', name: 'Sint Servaasbrug', sub: 'The old bridge over the Maas', weather: 'petals', grav: 1, bg: bgBridge, dyn: dynBridge,
    main: { x1: 220, x2: 1060, y: 510, bottom: 600 }, plats: [[300, 470, 385], [810, 980, 385]],
    look: { top: '#c9b79c', body: ['#c98a68', '#9a5f45'], line: 'rgba(60,30,20,.3)', plat: '#7a5038', platTop: '#d9c6ad', lights: false }
  },
  {
    id: 'iceberg', name: 'MPC Iceberg', sub: 'Club HQ, far, far south', weather: 'snow', grav: 1, bg: bgIceberg, dyn: dynIceberg,
    main: { x1: 320, x2: 960, y: 490, bottom: 600 }, plats: [[545, 735, 335], [150, 250, 430], [1030, 1130, 430]],
    look: { top: '#ffffff', body: ['#e8f7fd', '#8fd0e6'], line: 'rgba(80,150,190,.3)', plat: '#bfe3f2', platTop: '#ffffff', lights: false }
  },
  {
    id: 'reef', name: 'Seahorse Reef', sub: 'Underwater: everyone floats', weather: 'bubbles', grav: 0.78, bg: bgReef, dyn: dynReef,
    main: { x1: 260, x2: 1020, y: 505, bottom: 595 }, plats: [[300, 450, 400], [830, 980, 400], [520, 760, 290]],
    look: { top: '#f2dfae', body: ['#ff9f80', '#c75b4a'], line: 'rgba(120,40,40,.25)', plat: '#ff8fab', platTop: '#ffd166', lights: false }
  }
];
STAGES.forEach(s => {
  s.main.solid = true;
  s.plats = s.plats.map(p => Array.isArray(p) ? { x1: p[0], x2: p[1], y: p[2] } : p);
  s.all = [s.main, ...s.plats]; s.blast = BLAST; s.cx = (s.main.x1 + s.main.x2) / 2;
});
let STAGE = STAGES[0];

const bgCache = {};
function stageBg(s) {
  if (!bgCache[s.id]) {
    const cv = document.createElement('canvas'); cv.width = 2400; cv.height = 1000;
    const c = cv.getContext('2d'); c.translate(560, 200); s.bg(c); bgCache[s.id] = cv;
  }
  return bgCache[s.id];
}

function drawFerris(c, t) {
  const cx = 160, cy = 290, r = 150;
  c.save(); c.globalAlpha = 0.9;
  line(c, cx, cy, cx - 70, 500, '#8fa3b0', 6); line(c, cx, cy, cx + 70, 500, '#8fa3b0', 6);
  c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.strokeStyle = '#d0dde6'; c.lineWidth = 5; c.stroke();
  const a0 = t * 0.003;
  for (let k = 0; k < 12; k++) {
    const a = a0 + k * Math.PI / 6, px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
    line(c, cx, cy, px, py, '#d0dde6', 2);
    c.fillStyle = ['#e63946', '#f4b41a', '#2a9d58', '#2a6fdb'][k % 4]; c.beginPath(); c.roundRect(px - 10, py, 20, 18, 5); c.fill();
  }
  ell(c, cx, cy, 10, 10, '#8fa3b0');
  c.restore();
}

function drawLights(c, t, x1, x2, y, sag) {
  c.beginPath(); c.moveTo(x1, y); c.quadraticCurveTo((x1 + x2) / 2, y + sag * 2, x2, y);
  c.strokeStyle = 'rgba(40,40,60,.5)'; c.lineWidth = 1.5; c.stroke();
  const n = Math.floor((x2 - x1) / 22);
  for (let k = 1; k < n; k++) {
    const u = k / n, px = x1 + (x2 - x1) * u, py = y + sag * 4 * u * (1 - u);
    ell(c, px, py + 4, 3.4, 4.2, ['#ff595e', '#ffca3a', '#8ac926', '#4cc9f0'][k % 4]);
    if ((Math.floor(t / 14) + k) % 4 !== 0) { c.globalAlpha = .35; ell(c, px, py + 4, 8, 8, '#fff3b0'); c.globalAlpha = 1; }
  }
}

function drawMainStage(c, s) {
  const m = s.main, L = s.look, mid = s.cx;
  const g = c.createLinearGradient(0, m.y, 0, m.bottom + 60);
  g.addColorStop(0, L.body[0]); g.addColorStop(1, L.body[1]);
  c.fillStyle = g; c.beginPath();
  c.moveTo(m.x1, m.y); c.lineTo(m.x2, m.y); c.lineTo(m.x2 - 30, m.bottom); c.quadraticCurveTo(mid, m.bottom + 90, m.x1 + 30, m.bottom); c.closePath(); c.fill();
  c.strokeStyle = L.line; c.lineWidth = 2;
  for (let row = 0; row < 3; row++) for (let k = 0; k < 16; k++) {
    const bx = m.x1 + 30 + k * 52 + (row % 2) * 26, by = m.y + 16 + row * 24;
    if (bx < m.x2 - 76) { c.beginPath(); c.roundRect(bx, by, 46, 20, 6); c.stroke(); }
  }
  ell(c, mid, m.y + 52, 38, 30, '#22305a'); ell(c, mid, m.y + 52, 32, 24, '#fffaf0');
  c.fillStyle = '#22305a'; c.font = 'bold 22px "Cooper Black", Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('MPC', mid, m.y + 54);
  c.fillStyle = L.top; c.beginPath(); c.moveTo(m.x1 - 8, m.y + 2);
  for (let x = m.x1 - 8; x <= m.x2 + 8; x += 26) c.quadraticCurveTo(x + 13, m.y + 14 + Math.sin(x) * 4, x + 26, m.y + 4);
  c.lineTo(m.x2 + 8, m.y - 8); c.lineTo(m.x1 - 8, m.y - 8); c.closePath(); c.fill();
}

function drawPlat(c, p, t, L) {
  c.fillStyle = L.plat; c.beginPath(); c.roundRect(p.x1, p.y, p.x2 - p.x1, 12, 5); c.fill();
  c.fillStyle = 'rgba(0,0,0,.18)'; for (let x = p.x1 + 20; x < p.x2 - 10; x += 30) c.fillRect(x, p.y + 2, 2, 9);
  c.fillStyle = L.platTop; c.beginPath(); c.roundRect(p.x1 - 3, p.y - 5, p.x2 - p.x1 + 6, 8, 4); c.fill();
  if (L.lights) drawLights(c, t, p.x1 + 6, p.x2 - 6, p.y + 12, 10);
}

// full scene used for stage previews
function drawStagePreview(canvas, s, t) {
  const c = canvas.getContext('2d'), k = canvas.width / W;
  c.setTransform(k, 0, 0, k, 0, 0);
  c.drawImage(stageBg(s), -560, -200);
  s.dyn(c, t); drawMainStage(c, s); s.plats.forEach(p => drawPlat(c, p, t, s.look));
  c.setTransform(1, 0, 0, 1, 0, 0);
}

const flakes = Array.from({ length: 90 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * 2.6, s: 0.3 + Math.random() * 0.9, p: Math.random() * 6 }));
function drawWeather(c, t, kind) {
  if (kind === 'none') return;
  const n = typeof WX_STEPS === 'number' ? Math.min(4, WX_STEPS) : 1; // flakes move by game ticks, not by drawn frames
  for (const f of flakes) {
    const up = kind === 'bubbles';
    f.y += (up ? -f.s * 1.2 : f.s) * n; f.x += Math.sin(t * 0.01 + f.p) * (kind === 'petals' ? 1 : 0.4) * n;
    if (f.y > H + 5) { f.y = -5; f.x = Math.random() * W; }
    if (f.y < -5) { f.y = H + 5; f.x = Math.random() * W; }
    if (kind === 'bubbles') { c.beginPath(); c.arc(f.x, f.y, f.r * 1.8, 0, Math.PI * 2); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.2; c.stroke(); }
    else if (kind === 'petals') ell(c, f.x, f.y, f.r * 1.6, f.r, 'rgba(255,170,200,.85)', t * 0.02 + f.p);
    else { c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.arc(f.x, f.y, f.r, 0, Math.PI * 2); c.fill(); }
  }
}
