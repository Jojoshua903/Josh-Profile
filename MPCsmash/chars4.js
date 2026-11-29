// ===== Six more secret fighters =====
// CocoDun's face: eyes side by side and a diamond beak
function dunFace(c, x, y, p, beak) {
  if (p.hurt) { eye(c, x - 4, y, 3, p); eye(c, x + 4, y, 3, p); }
  else if (((p.t + 100) % 200) < 6) { line(c, x - 7, y, x - 1, y, '#111', 1.6); line(c, x + 1, y, x + 7, y, '#111', 1.6); }
  else { ell(c, x - 4, y, 3, 3.3, '#111'); ell(c, x + 4, y, 3, 3.3, '#111'); ell(c, x - 3, y - 1.2, 1, 1, '#fff'); ell(c, x + 5, y - 1.2, 1, 1, '#fff'); }
  poly(c, [[x, y + 3], [x + 4.5, y + 7.5], [x, y + 12], [x - 4.5, y + 7.5]], beak || '#f2a541'); line(c, x - 4.5, y + 7.5, x + 4.5, y + 7.5, 'rgba(120,50,10,.6)', 1);
}
function chickLegs(c, p, col) {
  const fs = p.run ? Math.sin(p.t * 0.4) * 5 : 0;
  [-7 + fs, 8 - fs].forEach(x => { line(c, x, -10, x, -3, col, 3); line(c, x, -2, x - 5, 0, col, 2.4); line(c, x, -2, x + 6, 0, col, 2.4); line(c, x, -2, x + 1, 1, col, 2.4); });
}
const dunBob = p => p.run ? -Math.abs(Math.sin(p.t * 0.4)) * 3 : Math.sin(p.t * 0.07) * 0.8;

// --- Peanut: HollieDee's son, a smaller HollieDee who loves peanuts ---
function drawPeanutShell(c, x, y, s, rot) {
  c.save(); c.translate(x, y); c.rotate(rot || 0); c.scale(s, s);
  ell(c, 0, -5, 5, 6, '#d8a860'); ell(c, 0, 5, 5.5, 6.5, '#d8a860'); ell(c, 0, 0, 3.6, 2.5, '#d8a860');
  c.strokeStyle = 'rgba(120,80,30,.45)'; c.lineWidth = 0.8; [-6, -2, 2, 6].forEach(yy => { c.beginPath(); c.moveTo(-3.5, yy); c.lineTo(3.5, yy + 1); c.stroke(); });
  c.restore();
}
function drawPeanut(c, p) {
  const fs = p.run ? Math.sin(p.t * 0.4) * 5 : 0, bob = p.run ? -Math.abs(Math.sin(p.t * 0.4)) * 3 : Math.sin(p.t * 0.07) * 0.8;
  const blue = '#1f2a5a', orange = '#f28c28';
  ell(c, -6 + fs, -2.5, 7, 3, orange); ell(c, 8 - fs, -2.5, 7, 3, orange);
  c.save(); c.translate(0, bob);
  flipper(c, -9, -30, p.air ? -0.9 + Math.sin(p.t * 0.45) * 0.5 : 0.35, 4, 10, '#18224a');
  // midnight-blue body with a white belly
  ell(c, 0, -24, 15, 20, blue);
  ell(c, 3, -20, 10, 14, '#ffffff');
  // white head
  ell(c, 3, -46, 12.5, 12, blue); ell(c, 4, -45.5, 10.5, 10, '#ffffff');
  // small black eyes and a horizontal oval beak
  if (p.hurt) { eye(c, 4, -48, 2.4, p); eye(c, 10, -48, 2.4, p); }
  else if (((p.t + 100) % 200) < 6) { line(c, 2.5, -48, 5.5, -48, '#111', 1.4); line(c, 8.5, -48, 11.5, -48, '#111', 1.4); }
  else { ell(c, 4, -48, 1.6, 1.8, '#111'); ell(c, 10, -48, 1.6, 1.8, '#111'); }
  ell(c, 12, -42.5, 6, 2.6, orange); line(c, 7, -42.5, 17, -42.5, '#c4661a', 0.8);
  flipper(c, 9, -30, p.atk ? limbAngle(p) : -0.3, 4, 10, blue);
  c.restore();
  if (!p.atk || p.atk === 'spc') drawPeanutShell(c, 17, -24, 0.7, 0.4);
}

// --- EbiDun: flat yellow duck with two striped shrimps on top ---
function drawShrimp(c, x, base, len, lean, t) {
  const segs = 8;
  for (let i = segs - 1; i >= 0; i--) {
    const u = i / (segs - 1), yy = base - u * len, xx = x + Math.sin(u * 2.2) * 6 * lean, r = 5.6 - u * 2.4;
    ell(c, xx, yy, r + 0.6, 3.6, i % 2 ? '#ffffff' : '#ffb38a');
    c.strokeStyle = 'rgba(200,110,70,.35)'; c.lineWidth = 0.7; c.beginPath(); c.ellipse(xx, yy, r + 0.6, 3.6, 0, 0, Math.PI * 2); c.stroke();
  }
  const tx = x + Math.sin(2.2) * 6 * lean, ty = base - len - 3;
  poly(c, [[tx, ty + 2], [tx - 6, ty - 6], [tx - 1, ty - 3]], '#ffb38a'); poly(c, [[tx, ty + 2], [tx + 6, ty - 6], [tx + 1, ty - 3]], '#ffb38a'); poly(c, [[tx - 1, ty], [tx, ty - 8], [tx + 1, ty]], '#fff');
  // head end with antennae and an eye
  ell(c, x + 1, base + 2, 5, 4, '#ffb38a'); ell(c, x + 3, base + 1, 1, 1, '#2a1a0a');
  c.beginPath(); c.moveTo(x + 4, base + 3); c.quadraticCurveTo(x + 14, base + 4 + Math.sin(t * 0.1) * 2, x + 18, base - 4); c.strokeStyle = '#e88a5a'; c.lineWidth = 0.9; c.stroke();
}
// a realistic shrimp lying on its side: curved segmented body, carapace, rostrum, long feelers, legs and a tail fan
function drawShrimpReal(c, x, y, len, t) {
  const N = 26, sp = [], top = [], bot = [], U = [];
  for (let i = 0; i <= N; i++) { const u = i / N; U.push(u); sp.push([x - u * len, y - Math.sin(u * Math.PI * 0.85) * len * 0.15 + u * u * len * 0.13]); }
  const thick = u => u < 0.34 ? 6.4 - u * 1.5 : 5.9 * (1 - (u - 0.34) * 0.95);
  sp.forEach((p, i) => {
    const a = sp[Math.max(0, i - 1)], b = sp[Math.min(N, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1, nx = ty / l, ny = -tx / l, th = thick(U[i]);
    top.push([p[0] - nx * th, p[1] - ny * th]); bot.push([p[0] + nx * th, p[1] + ny * th]);
  });
  // antennae sweep back over the body
  const wv = Math.sin(t * 0.08) * 2;
  c.strokeStyle = 'rgba(232,120,80,.85)'; c.lineWidth = 0.8;
  c.beginPath(); c.moveTo(x + 3, y - 3); c.bezierCurveTo(x + 16, y - 10, x + 6, y - 18 + wv, x - len * 0.6, y - 16 + wv); c.stroke();
  c.beginPath(); c.moveTo(x + 3, y - 2); c.bezierCurveTo(x + 18, y - 6, x + 10, y - 14 - wv, x - len * 0.35, y - 14 - wv); c.stroke();
  // walking legs and swimmerets underneath
  c.strokeStyle = 'rgba(230,120,85,.9)'; c.lineWidth = 0.9;
  for (let k = 0; k < 5; k++) { const p = bot[2 + k]; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[0] + 2, p[1] + 4); c.lineTo(p[0] + 4, p[1] + 5); c.stroke(); }
  for (let k = 0; k < 4; k++) { const p = bot[11 + k * 3]; c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo(p[0] - 1, p[1] + 3, p[0] - 3, p[1] + 4); c.stroke(); }
  // tail fan
  const e = sp[N], pe = sp[N - 2], ang = Math.atan2(e[1] - pe[1], e[0] - pe[0]);
  c.save(); c.translate(e[0], e[1]); c.rotate(ang);
  [-0.55, -0.2, 0.2, 0.55].forEach(a => { c.save(); c.rotate(a); ell(c, 5, 0, 5.5, 2, '#ff9f70'); c.strokeStyle = 'rgba(200,90,60,.5)'; c.lineWidth = 0.6; c.beginPath(); c.ellipse(5, 0, 5.5, 2, 0, 0, Math.PI * 2); c.stroke(); c.restore(); });
  ell(c, 5.5, 0, 6, 1.6, '#fff4ee');
  c.restore();
  // body
  const body = () => { c.beginPath(); top.forEach(([px, py], i) => i ? c.lineTo(px, py) : c.moveTo(px, py)); for (let i = N; i >= 0; i--) c.lineTo(bot[i][0], bot[i][1]); c.closePath(); };
  body(); c.fillStyle = lg(c, 0, y - 8, 0, y + 6, [[0, '#ffc2a0'], [0.5, '#ffab7a'], [1, '#f08a5d']]); c.fill();
  c.save(); body(); c.clip();
  // white stripes on alternating abdominal segments
  const segAt = [0.34, 0.43, 0.52, 0.61, 0.7, 0.79, 0.88, 1].map(u => Math.round(u * N));
  for (let k = 0; k < segAt.length - 1; k++) {
    if (k % 2) continue;
    const a = segAt[k], b = segAt[k + 1];
    c.beginPath(); for (let i = a; i <= b; i++) c.lineTo(top[i][0], top[i][1]); for (let i = b; i >= a; i--) c.lineTo(bot[i][0], bot[i][1]); c.closePath();
    c.fillStyle = 'rgba(255,248,242,.92)'; c.fill();
  }
  c.strokeStyle = 'rgba(190,90,55,.45)'; c.lineWidth = 0.8;
  segAt.slice(0, -1).forEach(i => { c.beginPath(); c.moveTo(top[i][0], top[i][1]); c.quadraticCurveTo(sp[i][0] + 1.5, sp[i][1], bot[i][0], bot[i][1]); c.stroke(); });
  // glossy highlight along the back
  c.beginPath(); for (let i = 1; i < N - 3; i++) c.lineTo(top[i][0] + (sp[i][0] - top[i][0]) * 0.3, top[i][1] + (sp[i][1] - top[i][1]) * 0.3);
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.2; c.stroke();
  c.restore();
  body(); c.strokeStyle = 'rgba(190,90,55,.55)'; c.lineWidth = 0.8; c.stroke();
  // rostrum spike and stalked eye
  c.beginPath(); c.moveTo(top[1][0], top[1][1] + 1); c.lineTo(x + 13, y - 7); c.lineTo(top[3][0], top[3][1] + 1.5); c.closePath(); c.fillStyle = '#ff9f70'; c.fill();
  line(c, x - 1, y - 3, x + 1.5, y - 5, '#e88a5a', 1.2); ell(c, x + 2, y - 5.5, 1.7, 1.7, '#1b1b1b'); ell(c, x + 2.4, y - 6, 0.5, 0.5, '#fff');
}
// a simple cartoon shrimp: just a curled, striped body (no face, legs or tail)
function drawShrimpToon(c, x, y, r) {
  const segs = 6, a0 = Math.PI * 1.08, a1 = Math.PI * 1.92;
  c.lineCap = 'round';
  c.beginPath(); c.arc(x, y + r, r, a0, a1); c.strokeStyle = 'rgba(205,110,70,.55)'; c.lineWidth = 11; c.stroke();
  for (let i = 0; i < segs; i++) {
    const s = a0 + (a1 - a0) * i / segs, e = a0 + (a1 - a0) * (i + 1) / segs + 0.02;
    c.beginPath(); c.arc(x, y + r, r, s, e); c.strokeStyle = i % 2 ? '#ffffff' : '#ffb38a'; c.lineWidth = 9 - i * 0.5; c.lineCap = i === 0 || i === segs - 1 ? 'round' : 'butt'; c.stroke();
  }
  c.beginPath(); c.arc(x, y + r - 2, r, a0 + 0.2, a1 - 0.25); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.5; c.lineCap = 'round'; c.stroke();
}
// a shrimp lying down: tail fan at the back, head and feelers at the front
function drawShrimpFlat(c, x, y, len, t) {
  const segs = 8;
  for (let i = 0; i < segs; i++) {
    const u = i / (segs - 1), xx = x + u * len, yy = y - Math.sin(u * Math.PI) * 3, r = 2.8 + u * 2.6;
    ell(c, xx, yy, 3.8, r + 0.4, i % 2 ? '#ffffff' : '#ffb38a');
    c.strokeStyle = 'rgba(200,110,70,.35)'; c.lineWidth = 0.7; c.beginPath(); c.ellipse(xx, yy, 3.8, r + 0.4, 0, 0, Math.PI * 2); c.stroke();
  }
  poly(c, [[x - 1, y], [x - 9, y - 6], [x - 5, y]], '#ffb38a'); poly(c, [[x - 1, y], [x - 9, y + 5], [x - 5, y]], '#ffb38a'); poly(c, [[x - 1, y - 1], [x - 10, y], [x - 1, y + 1]], '#fff');
  const hx = x + len + 4;
  ell(c, hx, y, 5, 4.6, '#ffb38a'); ell(c, hx + 1.5, y - 1.5, 1, 1, '#2a1a0a');
  c.beginPath(); c.moveTo(hx + 4, y - 1); c.quadraticCurveTo(hx + 12, y - 8 + Math.sin(t * 0.1) * 2, hx + 18, y - 4); c.strokeStyle = '#e88a5a'; c.lineWidth = 0.9; c.stroke();
  c.beginPath(); c.moveTo(hx + 4, y + 1); c.quadraticCurveTo(hx + 12, y - 3 + Math.sin(t * 0.1 + 1) * 2, hx + 17, y + 2); c.stroke();
  for (let k = 0; k < 4; k++) line(c, x + 8 + k * 5, y + 4, x + 7 + k * 5, y + 7, '#e88a5a', 0.9);
}
// a cartoon shrimp lying flat: a low, gently arched striped body (no face, legs or tail)
function drawShrimpLie(c, x, y, len, dir) {
  const segs = 6, pts = [];
  for (let i = 0; i <= segs; i++) { const u = i / segs; pts.push([x + (u - 0.5) * len * dir, y - Math.sin(u * Math.PI) * 3.5]); }
  c.lineCap = 'round';
  c.beginPath(); pts.forEach(([px, py], i) => i ? c.lineTo(px, py) : c.moveTo(px, py)); c.strokeStyle = 'rgba(205,110,70,.55)'; c.lineWidth = 9.5; c.stroke();
  for (let i = 0; i < segs; i++) {
    c.beginPath(); c.moveTo(pts[i][0], pts[i][1]); c.lineTo(pts[i + 1][0], pts[i + 1][1]);
    c.strokeStyle = i % 2 ? '#ffffff' : '#ffb38a'; c.lineWidth = 8 - i * 0.6; c.lineCap = i === 0 || i === segs - 1 ? 'round' : 'butt'; c.stroke();
  }
  c.beginPath(); for (let i = 1; i < segs; i++) c.lineTo(pts[i][0], pts[i][1] - 2.2); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.3; c.lineCap = 'round'; c.stroke();
}
// EbiDun: a flat yellow block with round corners, no legs, two shrimps lying flat on top
function drawEbiDun(c, p) {
  const hop = p.run ? Math.abs(Math.sin(p.t * 0.35)) * 6 : 0;
  ell(c, 0, -1, 28 - hop, 3, 'rgba(0,0,0,.12)');
  c.save(); c.translate(0, -hop + Math.sin(p.t * 0.07) * 0.6);
  if (p.run) { const sq = 1 + Math.cos(p.t * 0.7) * 0.04; c.translate(0, -16); c.scale(1 / sq, sq); c.translate(0, 16); }
  c.fillStyle = lg(c, 0, -34, 0, 0, [[0, '#fff1a6'], [0.5, '#ffd84d'], [1, '#e9b824']]);
  c.beginPath(); c.roundRect(-30, -32, 60, 32, 11); c.fill();
  c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.roundRect(-26, -30, 40, 5, 3); c.fill();
  c.save(); c.translate(-10, -16); c.rotate(p.atk ? limbAngle(p) + 1.6 : -0.15 + (p.air ? Math.sin(p.t * 0.6) * 0.4 : 0)); ell(c, 0, 0, 11, 5.5, '#f4c430'); c.restore();
  // the two ebis lying flat on top
  drawShrimpLie(c, -10, -35, 28, 1);
  drawShrimpLie(c, 12, -35.5, 24, -1);
  dunFace(c, 17, -22, p);
  c.restore();
}

// --- SamBammerHam: a worried sandwich with a bite out of his right corner ---
function drawSamBammerHam(c, p) {
  const fs = p.run ? Math.sin(p.t * 0.42) * 5 : 0, bob = p.run ? -Math.abs(Math.sin(p.t * 0.42)) * 3 : Math.sin(p.t * 0.06) * 0.8;
  line(c, -8, -14, -9 + fs, -3, '#7a5230', 3.5); line(c, 8, -14, 9 - fs, -3, '#7a5230', 3.5);
  ell(c, -8 + fs, -2.5, 5, 2.6, '#5a3a22'); ell(c, 10 - fs, -2.5, 5, 2.6, '#5a3a22');
  c.save(); c.translate(0, bob);
  const L = -22, T = -60, S = 44;
  // back slice + fillings peeking out
  c.fillStyle = '#c8955c'; c.beginPath(); c.roundRect(L + 3, T + 3, S, S, 9); c.fill();
  c.fillStyle = '#7cc24a'; c.beginPath(); c.moveTo(L - 3, T + 6);
  for (let k = 0; k <= 10; k++) c.lineTo(L - 3 - (k % 2) * 3, T + 6 + k * 4.2);
  for (let k = 0; k <= 12; k++) c.lineTo(L + k * 4.2, T + S + 3 + (k % 2) * 3);
  c.lineTo(L + S + 4, T + S); c.lineTo(L + S + 4, T + 4); c.closePath(); c.fill();
  c.fillStyle = '#ffd23f'; c.beginPath(); c.moveTo(L + S - 6, T - 2); c.lineTo(L + S + 5, T + 6); c.lineTo(L + S + 2, T + 18); c.lineTo(L + S - 16, T + 8); c.fill();
  ell(c, L + S - 4, T + 10, 9, 8, '#e63946'); ell(c, L + S - 4, T + 10, 6, 5, '#ff6b6b'); [[-2, -2], [2, 1], [-1, 3]].forEach(([x, y]) => ell(c, L + S - 4 + x, T + 10 + y, 0.9, 1.3, '#ffd6a5'));
  // front slice with a bite out of the top-right corner
  const front = new Path2D(); front.roundRect(L, T, S, S, 9);
  const bite = new Path2D(); bite.arc(L + S, T, 15, 0, Math.PI * 2);
  c.save(); c.beginPath(); c.rect(L - 10, T - 10, S + 20, S + 20); c.arc(L + S, T, 15, 0, Math.PI * 2, true); c.clip();
  c.fillStyle = '#b5773e'; c.fill(front);
  c.fillStyle = lg(c, 0, T, 0, T + S, [[0, '#fbe7c2'], [1, '#f1d29b']]); c.beginPath(); c.roundRect(L + 3.5, T + 3.5, S - 7, S - 7, 7); c.fill();
  c.fillStyle = 'rgba(180,130,70,.25)'; [[-8, 12], [6, 26], [-12, 30], [10, 14], [0, 34]].forEach(([x, y]) => ell(c, x, T + y, 0.9, 0.6, c.fillStyle));
  c.restore();
  // bite marks
  c.strokeStyle = '#b5773e'; c.lineWidth = 1.5; c.beginPath(); c.arc(L + S, T, 15, Math.PI * 0.52, Math.PI * 0.98); c.stroke();
  // worried face
  const fx = 2, fy = -36;
  line(c, fx - 10, fy - 9, fx - 4, fy - 11, '#5a3a22', 1.6); line(c, fx + 4, fy - 11, fx + 10, fy - 9, '#5a3a22', 1.6);
  if (p.hurt) { eye(c, fx - 6, fy - 4, 2.6, p); eye(c, fx + 6, fy - 4, 2.6, p); }
  else { ell(c, fx - 6, fy - 4, 2.6, 3, '#2a1a0a'); ell(c, fx + 6, fy - 4, 2.6, 3, '#2a1a0a'); ell(c, fx - 5.2, fy - 5, 0.9, 0.9, '#fff'); ell(c, fx + 6.8, fy - 5, 0.9, 0.9, '#fff'); }
  c.beginPath(); c.moveTo(fx - 6, fy + 6); c.quadraticCurveTo(fx - 3, fy + 3, fx, fy + 6); c.quadraticCurveTo(fx + 3, fy + 9, fx + 6, fy + 5); c.strokeStyle = '#5a3a22'; c.lineWidth = 1.6; c.stroke();
  const sw = (p.t % 120) / 120; c.globalAlpha = 1 - sw * 0.5;
  c.beginPath(); c.moveTo(fx - 15, fy - 10 + sw * 6); c.quadraticCurveTo(fx - 18, fy - 4 + sw * 6, fx - 15, fy - 2 + sw * 6); c.quadraticCurveTo(fx - 12, fy - 4 + sw * 6, fx - 15, fy - 10 + sw * 6); c.fillStyle = '#7cc6f0'; c.fill();
  c.globalAlpha = 1;
  // little arm
  c.save(); c.translate(L + S - 4, T + 28); c.rotate(limbAngle(p, 0.5)); line(c, 0, 0, 0, 12, '#7a5230', 3); ell(c, 0, 13, 2.8, 2.8, '#fbe7c2'); c.restore();
  c.restore();
}

// --- PumpkinDun: a chicken in a pumpkin suit ---
function drawPumpkinDun(c, p) {
  chickLegs(c, p, '#f2a541');
  c.save(); c.translate(0, dunBob(p));
  // pumpkin made of lobes; the outer segments bulge out the most
  const lobes = [[-17, 12.5, 23], [17, 12.5, 23], [-8.5, 10.5, 24.5], [8.5, 10.5, 24.5], [0, 9, 25]];
  lobes.forEach(([lx, rx, ry]) => {
    c.fillStyle = rg(c, lx - rx * 0.35, -40, 2, ry * 1.3, [[0, '#ffb35c'], [0.6, '#f28a24'], [1, '#c8641a']]);
    c.beginPath(); c.ellipse(lx, -31, rx, ry, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(150,70,10,.35)'; c.lineWidth = 1.4; c.stroke();
  });
  flipper(c, -12, -32, 0.45 + (p.air ? Math.sin(p.t * 0.6) * 0.6 : 0.2), 6, 10, '#b84a12');
  // stem and leaf on top
  c.fillStyle = '#7a4a22'; c.beginPath(); c.roundRect(1, -62, 6, 9, 2); c.fill();
  c.save(); c.translate(-2, -56); c.rotate(-0.5 + Math.sin(p.t * 0.06) * 0.08);
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-10, -9, -18, -2); c.quadraticCurveTo(-9, 5, 0, 0); c.fillStyle = '#4caf50'; c.fill();
  line(c, 0, 0, -15, -2, '#2e7d32', 1); c.restore();
  dunFace(c, 11, -40, p, '#b84a12');
  flipper(c, 19, -32, p.atk ? limbAngle(p) : -0.4, 6, 9, '#b84a12');
  c.restore();
}

// --- PisangDun: a chicken in a peeled-banana suit ---
function drawPisangDun(c, p) {
  chickLegs(c, p, '#f2a541');
  c.save(); c.translate(0, dunBob(p));
  const sw = Math.sin(p.t * 0.12) * 0.05 + (p.run ? Math.sin(p.t * 0.4) * 0.08 : 0);
  // peeled from the bottom: the creamy fruit shows underneath
  c.fillStyle = lg(c, -18, 0, 18, 0, [[0, '#f3e2a8'], [0.45, '#fff6d8'], [1, '#ead593']]);
  c.beginPath(); c.moveTo(-16.5, -58); c.bezierCurveTo(-18, -34, -12, -18, 0, -17); c.bezierCurveTo(12, -18, 18, -34, 16.5, -58); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(190,160,90,.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-5, -40); c.quadraticCurveTo(-6, -28, -2, -21); c.stroke();
  ell(c, 0, -18, 2.4, 1.8, '#b8954a');
  // strips of peel hanging down the sides and curling outward at the bottom
  [-1, 1].forEach(s => {
    c.save(); c.translate(s * 16, -44); c.rotate(-s * sw);
    c.beginPath(); c.moveTo(-s * 3, 0); c.quadraticCurveTo(s * 3, 14, s * 12, 22); c.quadraticCurveTo(s * 5, 14, s * 3, 0); c.closePath();
    c.fillStyle = '#ffd23f'; c.fill(); c.strokeStyle = '#d9a61c'; c.lineWidth = 1; c.stroke();
    c.beginPath(); c.moveTo(s * 1, 6); c.quadraticCurveTo(s * 5, 15, s * 10, 20); c.quadraticCurveTo(s * 5, 13, s * 3, 5); c.closePath(); c.fillStyle = '#fff4d0'; c.fill();
    c.restore();
  });
  // the yellow peel still on top, with peeled tongues pointing down
  c.fillStyle = lg(c, -20, 0, 20, 0, [[0, '#f2c230'], [0.5, '#ffe066'], [1, '#e0ac1c']]);
  c.beginPath(); c.moveTo(-18.5, -44); c.bezierCurveTo(-20, -62, -12, -73, 0, -74); c.bezierCurveTo(12, -73, 20, -62, 18.5, -44);
  c.lineTo(11, -31); c.lineTo(6, -43); c.lineTo(0, -29); c.lineTo(-6, -43); c.lineTo(-11, -31); c.closePath(); c.fill();
  c.strokeStyle = '#d9a61c'; c.lineWidth = 1; c.stroke();
  c.strokeStyle = 'rgba(160,110,10,.35)'; [[-11, -33], [0, -31], [11, -33]].forEach(([x, y]) => { c.beginPath(); c.moveTo(x * 0.3, -72); c.quadraticCurveTo(x * 1.1, -55, x, y - 2); c.stroke(); });
  c.fillStyle = '#6a4a12'; c.beginPath(); c.roundRect(-2.5, -80, 5, 8, 2); c.fill();
  dunFace(c, 6, -60, p);
  if (p.atk === 'spc' && !p.sub) { // blender full of mouldy banana smoothie
    c.save(); c.translate(26, -30); c.rotate(p.atkT >= 12 ? 0.9 : Math.sin(p.atkT * 1.2) * 0.08);
    c.fillStyle = '#4b5563'; c.beginPath(); c.roundRect(-7, 4, 14, 8, 2); c.fill();
    c.fillStyle = 'rgba(220,235,245,.55)'; c.beginPath(); c.moveTo(-6, 4); c.lineTo(6, 4); c.lineTo(8, -16); c.lineTo(-8, -16); c.closePath(); c.fill();
    c.fillStyle = '#d9cf7a'; c.beginPath(); c.moveTo(-5.5, 3); c.lineTo(5.5, 3); c.lineTo(6.6, -8); c.lineTo(-6.6, -8); c.closePath(); c.fill();
    ell(c, -2, -3, 1.6, 1.2, '#6b8e23'); ell(c, 3, -6, 1.3, 1, '#6b8e23');
    c.fillStyle = '#374151'; c.fillRect(-8.5, -19, 17, 3); ell(c, 4, 8, 1.2, 1.2, '#e63946');
    c.restore();
  }
  c.restore();
}

// --- HappyPing & Chabwick ---
const CHAB_MATS = [
  { name: 'Fluff', body: '#1d1d21', face: '#f4f6f8' }, { name: 'Gold', body: '#e9c46a', face: '#fff1b8', shine: true, dmg: 10, kb: 6.5 },
  { name: 'Stone', body: '#8d8d8d', face: '#bdbdbd', dmg: 12, kb: 6 }, { name: 'Ice', body: 'rgba(170,225,255,.85)', face: 'rgba(230,248,255,.9)', shine: true, dmg: 8, kb: 5, stun: 35 },
  { name: 'Jelly', body: 'rgba(255,120,180,.8)', face: 'rgba(255,200,225,.85)', dmg: 6, kb: 7.5, ang: 80 }, { name: 'Wood', body: '#a0703c', face: '#d9b382', dmg: 9, kb: 6 }
];
function drawChabwick(c, x, y, r, mat, t) {
  const m = CHAB_MATS[mat || 0];
  ell(c, x - r * 0.15, y + r * 0.95, r * 0.35, r * 0.15, '#f2a541'); ell(c, x + r * 0.45, y + r * 0.95, r * 0.35, r * 0.15, '#f2a541');
  ell(c, x, y, r, r, m.body);
  if (m.name === 'Wood') { c.strokeStyle = 'rgba(90,50,20,.45)'; c.lineWidth = 0.8; for (let k = -2; k <= 2; k++) { c.beginPath(); c.ellipse(x - 2, y, r * 0.7 + k, r * 0.35, 0.4, 0, Math.PI * 2); c.stroke(); } }
  if (m.name === 'Stone') { [[-4, -3], [3, 4], [5, -4]].forEach(([dx, dy]) => ell(c, x + dx, y + dy, 1.6, 1.1, 'rgba(60,60,60,.35)')); }
  ell(c, x + r * 0.25, y + r * 0.1, r * 0.62, r * 0.6, m.face);
  ell(c, x + r * 0.05, y - r * 0.15, r * 0.12, r * 0.15, '#111'); ell(c, x + r * 0.5, y - r * 0.15, r * 0.12, r * 0.15, '#111');
  ell(c, x + r * 0.32, y + r * 0.12, r * 0.18, r * 0.1, '#f2a541');
  if (m.shine) { ell(c, x - r * 0.4, y - r * 0.45, r * 0.22, r * 0.12, 'rgba(255,255,255,.8)', -0.6); }
}
function drawHappyPing(c, p) {
  const fs = p.run ? Math.sin(p.t * 0.38) * 5 : 0, bob = p.run ? -Math.abs(Math.sin(p.t * 0.38)) * 3 : Math.sin(p.t * 0.06) * 0.9;
  // Chabwick tags along behind (unless he's been thrown)
  if (!p.chabOut) { const hop = p.run ? Math.abs(Math.sin(p.t * 0.5 + 1)) * 5 : 0; drawChabwick(c, -27, -11 - hop, 10, p.atk === 'spc' ? (p.mat || 1) : 0, p.t); }
  ell(c, -6 + fs, -3, 7, 3, '#f2a541'); ell(c, 8 - fs, -3, 7, 3, '#f2a541');
  c.save(); c.translate(0, bob);
  // crocheted black body, nice and round
  ell(c, 0, -27, 22, 24, '#1d1d21');
  c.strokeStyle = 'rgba(255,255,255,.10)'; c.lineWidth = 1;
  for (let y = -49; y < -5; y += 4) for (let x = -20; x < 20; x += 4) {
    if ((x * x) / 441 + ((y + 27) * (y + 27)) / 529 > 1) continue;
    c.beginPath(); c.arc(x + ((y / 4) % 2) * 2, y, 1.6, Math.PI, 0); c.stroke();
  }
  ell(c, 5, -20, 13, 14, '#ffffff'); // white belly
  // white eyes, small horizontal orange beak
  if (p.hurt) { eye(c, 5, -40, 3.2, p); eye(c, 13, -40, 3.2, p); }
  else if (((p.t + 100) % 200) < 6) { line(c, 2, -40, 8, -40, '#fff', 1.6); line(c, 10, -40, 16, -40, '#fff', 1.6); }
  else { ell(c, 5, -40, 3.2, 3.6, '#ffffff'); ell(c, 13, -40, 3.2, 3.6, '#ffffff'); ell(c, 5.8, -39.5, 1, 1.2, '#111'); ell(c, 13.8, -39.5, 1, 1.2, '#111'); }
  ell(c, 15, -34, 4, 2, '#f2a541');
  // sombrero
  const tilt = Math.sin(p.t * 0.05) * 0.04;
  c.save(); c.translate(2, -52); c.rotate(tilt);
  ell(c, 0, 0, 27, 5.5, '#8fd46a'); ell(c, 0, -1, 25, 4, '#b9f09a');
  c.strokeStyle = 'rgba(60,120,40,.4)'; c.lineWidth = 0.8; for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(k * 7, -3); c.lineTo(k * 8, 3); c.stroke(); }
  c.fillStyle = lg(c, -10, 0, 10, 0, [[0, '#8fd46a'], [0.5, '#c8f5a8'], [1, '#7cc25a']]); c.beginPath(); c.ellipse(0, -7, 11, 10, 0, Math.PI, 0); c.fill();
  ['#e63946', '#2a9d58', '#ffffff', '#e63946'].forEach((col, k) => { c.fillStyle = col; c.fillRect(-11 + k * 5.5, -6, 5.5, 3); });
  for (let k = -4; k <= 4; k++) ell(c, k * 6, 4.5, 1.4, 1.4, k % 2 ? '#e63946' : '#2a9d58');
  c.restore();
  c.restore();
}

const DUN_SKINS = (classic) => [['Classic', 'none', classic], ['Night', 'brightness(.7) saturate(1.2)', '#5a4a3a'], ['Candy', 'hue-rotate(300deg) saturate(1.3)', '#ff8fc8'], ['Mint', 'hue-rotate(100deg)', '#9be3b4']];
const MORE_SECRET = [
  {
    id: 'peanut', name: 'Peanut', color: '#6b7783', accent: '#d8a860', draw: drawPeanut,
    w: 36, h: 58, weight: 0.85, speed: 5.6, airSpeed: 5.2, jump: 13.6, airJumps: 2, fall: 0.6,
    special: 'peanuts', upSpecial: 'leap', specialName: 'Peanut Toss', upName: 'Happy Hop', upDesc: 'A big happy hop like mum taught him', jabName: 'Little Slap', sideName: 'Mini Charge',
    stats: { power: 2, speed: 4, weight: 2 }, lock: { key: 'peanut', text: 'Win a match as HollieDee' },
    atk: { fwd: A(30, -30, 40, 30, 6, 4.5, 0.11, 40, 3, 4, 9), side: A(38, -30, 50, 32, 8, 5.5, 0.12, 34, 6, 4, 12), up: A(2, -68, 46, 32, 6, 6, 0.11, 88, 4, 4, 9), down: A(2, -2, 38, 28, 8, 4.5, 0.1, -70, 5, 4, 11, true) },
    skins: [['Classic', 'none', '#1f2a5a'], ['Pole Position', 'sepia(.6) saturate(2.5) hue-rotate(-30deg)', '#e07a3a'], ['Pit Crew', 'sepia(.4) hue-rotate(170deg) saturate(2.2)', '#3aa0b8'], ['Night Race', 'brightness(.7) contrast(1.3)', '#3a3f45']]
  },
  {
    id: 'ebidun', name: 'EbiDun', color: '#e9b824', accent: '#ffb38a', draw: drawEbiDun,
    w: 60, h: 46, weight: 1.0, speed: 5.0, airSpeed: 5.0, jump: 13.2, airJumps: 2, fall: 0.58,
    special: 'ebi', upSpecial: 'twister', specialName: 'Ebi Boomerang', upName: 'Shrimp Spin', upDesc: 'Spinning shrimp lift that hits all around', jabName: 'Block Bump', sideName: 'Flat Slide',
    stats: { power: 3, speed: 3, weight: 3 }, lock: { key: 'ebidun', text: 'Win a match as CocoDun' },
    atk: { fwd: A(34, -18, 44, 28, 7, 5, 0.11, 38, 4, 4, 10), side: A(44, -16, 56, 30, 9, 6, 0.125, 30, 7, 5, 14), up: A(2, -56, 56, 32, 7, 6, 0.11, 87, 5, 4, 11), down: A(2, -2, 54, 26, 9, 5, 0.1, -72, 6, 5, 13, true) },
    skins: DUN_SKINS('#ffd84d')
  },
  {
    id: 'sambammerham', name: 'Sam', color: '#b5773e', accent: '#7cc24a', draw: drawSamBammerHam,
    w: 48, h: 64, weight: 1.1, speed: 4.6, airSpeed: 4.6, jump: 13, airJumps: 1, fall: 0.62,
    special: 'veggies', upSpecial: 'spring', specialName: 'Veggie Volley', upName: 'Toaster Pop', upDesc: 'Pops up like toast from a toaster', jabName: 'Crust Bonk', sideName: 'Panic Slap',
    stats: { power: 3, speed: 3, weight: 3 }, lock: { key: 'sambammerham', text: 'Finish 15 matches' },
    atk: { fwd: A(32, -34, 42, 34, 7, 5, 0.11, 38, 4, 4, 10), side: A(40, -34, 52, 36, 10, 6, 0.13, 32, 8, 5, 15), up: A(2, -76, 52, 34, 7, 6, 0.11, 87, 5, 4, 11), down: A(2, -2, 46, 30, 9, 5, 0.1, -72, 6, 5, 13, true) },
    skins: [['Classic', 'none', '#f1d29b'], ['Toasted', 'sepia(.6) brightness(.8) saturate(1.4)', '#b5773e'], ['Rye', 'brightness(.65) saturate(.8)', '#6b4a32'], ['Rainbow Bread', 'hue-rotate(200deg) saturate(1.5)', '#9bb8ff']]
  },
  {
    id: 'pumpkindun', name: 'PumpkinDun', color: '#e07a1f', accent: '#4caf50', draw: drawPumpkinDun,
    w: 52, h: 64, weight: 1.05, speed: 4.4, airSpeed: 4.4, jump: 13, airJumps: 1, fall: 0.62,
    special: 'pseeds', upSpecial: 'leap', specialName: 'Pumpkin Seeds', upName: 'Vine Hop', upDesc: 'A springy hop on the pumpkin vine', jabName: 'Shell Bump', sideName: 'Gourd Smash',
    stats: { power: 4, speed: 2, weight: 3 }, lock: { key: 'pumpkindun', text: 'Win a match on Street Food Market' },
    atk: { fwd: A(32, -32, 42, 32, 7, 5, 0.11, 38, 5, 4, 11), side: A(40, -32, 50, 36, 10, 6, 0.13, 32, 8, 5, 16), up: A(4, -74, 48, 34, 8, 6, 0.11, 86, 6, 4, 12), down: A(2, -2, 44, 30, 10, 5.5, 0.1, -72, 7, 5, 14, true) },
    skins: DUN_SKINS('#f28a24')
  },
  {
    id: 'pisangdun', name: 'PisangDun', color: '#e0ac1c', accent: '#6a4a12', draw: drawPisangDun,
    w: 42, h: 70, weight: 0.95, speed: 5.4, airSpeed: 5.2, jump: 13.6, airJumps: 2, fall: 0.6,
    special: 'bananarang', upSpecial: 'vine', specialName: 'Bananarang', upName: 'Peel Swing', upDesc: 'Swing up on a banana vine', jabName: 'Peel Slap', sideName: 'Banana Bash',
    stats: { power: 3, speed: 4, weight: 2 }, lock: { key: 'pisangdun', text: 'Unlock EbiDun and PumpkinDun' },
    atk: { fwd: A(30, -36, 40, 32, 6, 4.5, 0.11, 40, 3, 4, 9), side: A(38, -36, 50, 34, 9, 5.5, 0.125, 33, 6, 4, 13), up: A(2, -80, 46, 34, 7, 6, 0.11, 88, 4, 4, 10), down: A(2, -2, 40, 30, 8, 5, 0.1, -72, 5, 4, 12, true) },
    skins: DUN_SKINS('#ffe066')
  },
  {
    id: 'happyping', name: 'HappyPing & Chabwick', cardName: 'HappyPing<br>&amp;<br>Chabwick', color: '#1d1d21', accent: '#e63946', dotColor: '#9be07a', draw: drawHappyPing,
    w: 44, h: 64, weight: 1.0, speed: 5.0, airSpeed: 4.9, jump: 13.4, airJumps: 1, fall: 0.6,
    special: 'material', upSpecial: 'bow', specialName: 'Chabwick Change', upName: 'Sombrero Spin', upDesc: 'Spin the sombrero like a helicopter, many small hits', jabName: 'Crochet Slap', sideName: 'Fiesta Swing',
    stats: { power: 3, speed: 3, weight: 3 }, lock: { key: 'happyping', text: 'Beat the CPU on Hard 3 times' },
    atk: { fwd: A(30, -32, 42, 30, 7, 5, 0.11, 38, 4, 4, 10), side: A(38, -32, 52, 32, 9, 6, 0.125, 33, 7, 5, 14), up: A(2, -72, 54, 32, 7, 6, 0.11, 87, 5, 4, 11), down: A(2, -2, 42, 28, 9, 5, 0.1, -72, 6, 5, 13, true) },
    skins: [['Classic', 'none', '#9be07a'], ['Fiesta', 'hue-rotate(-40deg) saturate(1.6)', '#e63946'], ['Cactus', 'hue-rotate(70deg) saturate(1.3)', '#6aaa3a'], ['Midnight', 'hue-rotate(190deg) brightness(.85)', '#3a6aa8']]
  }
];
MORE_SECRET.forEach(c => { c.skins = c.skins.map(([name, f, dot]) => ({ name, f, dot })); });
CHARS.push(...MORE_SECRET);
