// ===== Drawing helpers =====
function ell(c, x, y, rx, ry, fill, rot) {
  c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, Math.PI * 2);
  c.fillStyle = fill; c.fill();
}
function poly(c, pts, fill) {
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath(); c.fillStyle = fill; c.fill();
}
function line(c, x1, y1, x2, y2, col, w) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.stroke();
}
// limb angle: 0 = hanging down, -1.57 = pointing forward, -3 = raised up
function limbAngle(p, idle) {
  if (p.atk === 'charge') return 0.9 + Math.sin(p.t * 1.3) * 0.12;
  if (p.atk === 'side') return -1.5 - Math.min(1, p.atkT / 6) * 0.3;
  if (p.atk === 'fwd') return -1.75 + Math.min(1, p.atkT / 8) * 0.5;
  if (p.atk === 'up') return -2.9;
  if (p.atk === 'down') return 0.1;
  if (p.atk === 'spc' || p.atk === 'grab') return -1.5;
  if (p.atk === 'upspc') return -2.6 + Math.sin(p.t * 0.9) * 0.5;
  if (p.hurt) return -2.4 + Math.sin(p.t * 0.6) * 0.4;
  if (p.air) return -0.9 + Math.sin(p.t * 0.45) * 0.6;
  return (idle || 0.35) + Math.sin(p.t * 0.08) * 0.08 + (p.run ? Math.sin(p.t * 0.35) * 0.4 : 0);
}
function flipper(c, x, y, a, rx, ry, col) {
  c.save(); c.translate(x, y); c.rotate(a); ell(c, 0, ry * 0.8, rx, ry, col); c.restore();
}
function eye(c, x, y, r, p, iris) {
  if (p.hurt) {
    line(c, x - r * 0.7, y - r * 0.7, x + r * 0.7, y + r * 0.7, '#111', 2.2);
    line(c, x + r * 0.7, y - r * 0.7, x - r * 0.7, y + r * 0.7, '#111', 2.2);
    return;
  }
  const blink = ((p.t + 100) % 190) < 6;
  ell(c, x, y, r, blink ? 0.8 : r * 1.08, '#fff');
  if (blink) return;
  if (iris) ell(c, x + r * 0.2, y, r * 0.66, r * 0.7, iris);
  ell(c, x + r * 0.3, y, r * 0.42, r * 0.48, '#111');
  ell(c, x + r * 0.45, y - r * 0.3, r * 0.18, r * 0.18, '#fff');
}

// ===== Nono: leader penguin =====
function drawNono(c, p) {
  const fs = p.run ? Math.sin(p.t * 0.35) * 6 : 0;
  const bob = p.run ? -Math.abs(Math.sin(p.t * 0.35)) * 3 : Math.sin(p.t * 0.06);
  // royal cape
  const flow = (p.run || p.air ? 10 : 0) + Math.sin(p.t * 0.18) * 3;
  c.beginPath(); c.moveTo(-6, -52 + bob); c.quadraticCurveTo(-30 - flow, -34, -28 - flow, -6);
  c.lineTo(-2, -10); c.closePath(); c.fillStyle = '#d62839'; c.fill();
  c.beginPath(); c.moveTo(-28 - flow, -6); c.lineTo(-2, -10); c.lineWidth = 3; c.strokeStyle = '#f4b41a'; c.stroke();
  ell(c, -8 + fs, -3, 9, 4, '#f28c28'); ell(c, 10 - fs, -3, 9, 4, '#f28c28');
  c.save(); c.translate(0, bob);
  if (p.slide) { c.translate(0, 18); c.rotate(1.35); }
  ell(c, 0, -31, 23, 29, '#22305a');
  ell(c, 5, -26, 15, 21, '#fffaf0');
  eye(c, 9, -46, 6, p);
  line(c, 3, -54, 15, -51.5, '#0f1730', 2.6);
  poly(c, [[17, -41], [31, -37], [17, -33]], '#f28c28');
  // MPC medal
  ell(c, 6, -30, 5, 5, '#f4b41a'); ell(c, 6, -30, 2.6, 2.6, '#d62839');
  flipper(c, -3, -38, limbAngle(p), 6.5, 15, '#18223f');
  // crown
  poly(c, [[-11, -55], [-13, -70], [-6, -62], [0, -74], [6, -62], [13, -70], [11, -55]], '#f4b41a');
  ell(c, 0, -60, 2.6, 2.6, '#d62839');
  c.restore();
}

// ===== Minnie Mouse: cheese lover =====
function drawMinnie(c, p) {
  const fs = p.run ? Math.sin(p.t * 0.45) * 6 : 0;
  const bob = p.run ? -Math.abs(Math.sin(p.t * 0.45)) * 3 : Math.sin(p.t * 0.07);
  c.beginPath(); c.moveTo(-9, -16);
  c.quadraticCurveTo(-30, -14 + Math.sin(p.t * 0.15) * 4, -28, -34 + Math.sin(p.t * 0.12) * 3);
  c.strokeStyle = '#111'; c.lineWidth = 2.2; c.stroke();
  line(c, -4, -14, -5 + fs, -5, '#111', 4); line(c, 4, -14, 6 - fs, -5, '#111', 4);
  ell(c, -4 + fs, -3, 7.5, 4, '#ffcf33'); ell(c, 8 - fs, -3, 7.5, 4, '#ffcf33');
  c.save(); c.translate(0, bob);
  poly(c, [[-15, -9], [15, -9], [9, -27], [-9, -27]], '#e63946');
  [[-8, -13], [0, -16], [8, -13], [-3, -22], [5, -22]].forEach(d => ell(c, d[0], d[1], 1.8, 1.8, '#fff'));
  ell(c, 0, -29, 8, 6, '#111');
  // arm + cheese
  const a = limbAngle(p, 0.6);
  c.save(); c.translate(3, -29); c.rotate(a);
  line(c, 0, 0, 0, 13, '#111', 3.2); ell(c, 0, 15, 4, 4, '#fff');
  if (!p.atk || p.atk === 'spc') poly(c, [[-2, 14], [9, 22], [-2, 25]], '#ffd23f');
  c.restore();
  ell(c, -6, -56, 8.5, 8.5, '#111'); ell(c, 11, -57, 8.5, 8.5, '#111');
  ell(c, 2, -41, 12, 12, '#111');
  ell(c, 8, -38, 8, 8, '#f6d3b3'); ell(c, 12, -35, 6.5, 4.5, '#f6d3b3');
  ell(c, 18, -37, 2.6, 2.1, '#111');
  if (p.hurt) { eye(c, 7, -42, 2.5, p); eye(c, 12, -42, 2.5, p); }
  else { ell(c, 6, -42, 1.8, 3.4, '#111'); ell(c, 11.5, -42, 1.8, 3.4, '#111'); }
  c.beginPath(); c.arc(12, -35, 3.5, 0.2, 1.6); c.strokeStyle = '#111'; c.lineWidth = 1.3; c.stroke();
  // bow
  poly(c, [[2, -52], [-9, -59], [-8, -46]], '#e63946'); poly(c, [[2, -52], [13, -60], [13, -46]], '#e63946');
  ell(c, 2, -52, 3.4, 3.4, '#c1121f');
  [[-5, -53], [9, -54], [9, -49]].forEach(d => ell(c, d[0], d[1], 1.4, 1.4, '#fff'));
  c.restore();
}

// ===== Gale: christmas gamer penguin =====
function drawGale(c, p) {
  const fs = p.run ? Math.sin(p.t * 0.35) * 6 : 0;
  const bob = p.run ? -Math.abs(Math.sin(p.t * 0.35)) * 3 : Math.sin(p.t * 0.06 + 1);
  ell(c, -8 + fs, -3, 9, 4, '#f28c28'); ell(c, 10 - fs, -3, 9, 4, '#f28c28');
  c.save(); c.translate(0, bob);
  ell(c, 0, -31, 23, 29, '#2b2d42');
  ell(c, 5, -26, 15, 21, '#fff8ec');
  eye(c, 9, -44, 6, p);
  poly(c, [[17, -40], [30, -36], [17, -32]], '#f28c28');
  // scarf
  c.fillStyle = '#2a9d58'; c.beginPath(); c.roundRect(-19, -39, 38, 7, 3); c.fill();
  const sw = Math.sin(p.t * 0.2) * 3 - (p.run ? 6 : 0);
  poly(c, [[-14, -36], [-24 + sw, -20], [-17 + sw, -18], [-8, -34]], '#2a9d58');
  [-12, -2, 8].forEach(x => { c.fillStyle = '#e63946'; c.fillRect(x, -39, 3, 7); });
  // controller
  if (!p.atk && !p.hurt) {
    c.fillStyle = '#5c6178'; c.beginPath(); c.roundRect(8, -27, 20, 10, 5); c.fill();
    ell(c, 23, -23, 1.6, 1.6, '#ff4d6d'); ell(c, 20, -20, 1.6, 1.6, '#4cc9f0'); line(c, 11, -22, 15, -22, '#d9dbe8', 1.6); line(c, 13, -24, 13, -20, '#d9dbe8', 1.6);
  }
  flipper(c, -3, -36, p.atk || p.hurt || p.air ? limbAngle(p) : -1.2, 6.5, 14, '#1f2033');
  // santa hat
  const flop = Math.sin(p.t * 0.1) * 3 + (p.run ? -5 : 0);
  poly(c, [[-15, -55], [15, -55], [6, -68], [-20 + flop, -70]], '#e63946');
  ell(c, -21 + flop, -70, 5, 5, '#fff');
  c.fillStyle = '#fff'; c.beginPath(); c.roundRect(-17, -58, 34, 7, 3.5); c.fill();
  // gaming headset
  c.beginPath(); c.arc(-1, -48, 14, Math.PI * 1.05, Math.PI * 1.95); c.strokeStyle = '#3a3d52'; c.lineWidth = 3; c.stroke();
  ell(c, -3, -46, 5.5, 6.5, '#3a3d52'); ell(c, -3, -46, 2.8, 3.5, '#7cff6b');
  c.beginPath(); c.moveTo(-1, -42); c.quadraticCurveTo(6, -32, 15, -33); c.strokeStyle = '#3a3d52'; c.lineWidth = 2; c.stroke();
  ell(c, 15, -33, 2.2, 2.2, '#7cff6b');
  c.restore();
}

// ===== Owen: big round colorful owl =====
const OWEN_BANDS = ['#ff595e', '#ff924c', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93'];
function drawOwen(c, p) {
  const fs = p.run ? Math.sin(p.t * 0.28) * 5 : 0;
  const bob = p.run ? -Math.abs(Math.sin(p.t * 0.28)) * 4 : Math.sin(p.t * 0.05) * 1.5;
  ell(c, -12 + fs, -3, 10, 4.5, '#f4a261'); ell(c, 12 - fs, -3, 10, 4.5, '#f4a261');
  c.save(); c.translate(0, bob);
  const flap = p.air ? Math.sin(p.t * 0.5) * 0.7 : 0;
  flipper(c, -26, -50, 0.5 + flap, 11, 22, '#6a4c93');
  // rainbow body
  c.save(); c.beginPath(); c.arc(0, -38, 35, 0, Math.PI * 2); c.clip();
  const bh = 70 / OWEN_BANDS.length;
  OWEN_BANDS.forEach((col, i) => {
    c.fillStyle = col; c.beginPath();
    const y0 = -73 + i * bh;
    c.moveTo(-40, y0 + 4);
    for (let x = -40; x <= 40; x += 10) c.lineTo(x, y0 + Math.sin(x * 0.12 + p.t * 0.03) * 2.5);
    c.lineTo(40, y0 + bh + 6); c.lineTo(-40, y0 + bh + 6); c.closePath(); c.fill();
  });
  ell(c, 7, -26, 20, 19, 'rgba(255,250,235,0.75)');
  c.strokeStyle = 'rgba(200,150,90,0.5)'; c.lineWidth = 1.4;
  for (let r = 0; r < 3; r++) for (let k = -2; k <= 2; k++) {
    c.beginPath(); c.arc(7 + k * 7 + (r % 2) * 3.5, -34 + r * 8, 3.4, 0.2, Math.PI - 0.2); c.stroke();
  }
  c.restore();
  // face disc + eyes
  ell(c, 4, -50, 24, 15, 'rgba(255,255,255,0.35)');
  eye(c, -6, -50, 10, p, '#ffb703'); eye(c, 15, -50, 10, p, '#ffb703');
  poly(c, [[2, -44], [10, -44], [6, -34]], '#f4a261');
  flipper(c, 18, -46, limbAngle(p, 0.25), 9, 19, '#7b4fa8');
  c.restore();
}

// ===== Seahorse: musical seahorse =====
function drawSeahorse(c, p) {
  const bob = -5 + Math.sin(p.t * 0.1) * 3;
  c.save(); c.translate(0, bob);
  // tail curl
  c.beginPath(); c.moveTo(-1, -22);
  c.bezierCurveTo(-4, -6, 12, -2, 12, -11);
  c.arc(7, -11, 5, 0, Math.PI * 1.5, true);
  c.strokeStyle = '#ff7b54'; c.lineWidth = 8; c.lineCap = 'round'; c.stroke();
  // dorsal fin
  const fl = 1 + Math.sin(p.t * 0.6) * 0.25;
  ell(c, -12, -34, 6 * fl, 11, '#7b5cff');
  c.strokeStyle = '#b8a6ff'; c.lineWidth = 1;
  for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(-9, -34 + i * 4); c.lineTo(-12 - 5 * fl, -34 + i * 4.5); c.stroke(); }
  ell(c, 0, -34, 12, 17, '#ff7b54');
  for (let i = 0; i < 5; i++) ell(c, 7, -45 + i * 5, 4.5, 2, '#ffd166');
  ell(c, 3, -54, 10, 9, '#ff7b54');
  c.fillStyle = '#ff7b54'; c.beginPath(); c.roundRect(8, -58, 15, 6.5, 3); c.fill();
  ell(c, 23, -55, 2.6, 3.8, '#e85d3a');
  poly(c, [[-5, -61], [-3, -69], [1, -62], [4, -70], [7, -61]], '#7b5cff');
  eye(c, 5, -56, 3.2, p);
  // headphones
  c.beginPath(); c.arc(1, -54, 11, Math.PI * 1.1, Math.PI * 1.9); c.strokeStyle = '#222'; c.lineWidth = 2.6; c.stroke();
  ell(c, -1, -52, 4.2, 5.2, '#2ec4b6');
  // little fin arm
  flipper(c, 6, -36, limbAngle(p, 0.5), 3.5, 7, '#7b5cff');
  // floating note
  if (!p.hurt) {
    const ny = -78 + Math.sin(p.t * 0.08) * 4, na = 0.5 + Math.sin(p.t * 0.05) * 0.5;
    c.save(); c.globalAlpha *= na; drawNote(c, 14, ny, 0.7, '#7b5cff'); c.restore();
  }
  c.restore();
}
function drawNote(c, x, y, s, col) {
  c.save(); c.translate(x, y); c.scale(s, s);
  ell(c, 0, 0, 6, 4.5, col, -0.4);
  line(c, 5, -1, 5, -20, col, 2.4);
  c.beginPath(); c.moveTo(5, -20); c.quadraticCurveTo(13, -16, 11, -8); c.strokeStyle = col; c.stroke();
  c.restore();
}

// ===== Roster =====
const A = (ox, oy, w, h, dmg, kb, growth, ang, start, active, end, air) => ({ ox, oy, w, h, dmg, kb, growth, ang, start, active, end, air: !!air });
const CHARS = [
  {
    id: 'nono', name: 'Nono', tag: 'Leader of the MPC', color: '#22305a', accent: '#f4b41a', draw: drawNono,
    w: 46, h: 62, weight: 1.05, speed: 5.0, airSpeed: 4.6, jump: 13.4, airJumps: 1, fall: 0.62,
    special: 'slide', upSpecial: 'rally', specialName: 'Belly Slide', upName: 'Rally Flap',
    stats: { power: 4, speed: 3, weight: 3 },
    atk: { fwd: A(32, -32, 44, 34, 8, 5, 0.12, 38, 5, 4, 12), up: A(4, -70, 56, 36, 7, 6, 0.11, 85, 5, 5, 12), down: A(2, -4, 42, 30, 9, 5, 0.1, -72, 7, 5, 14, true) }
  },
  {
    id: 'minnie', name: 'Minnie Mouse', tag: 'Says cheese. Means it.', color: '#e63946', accent: '#ffd23f', draw: drawMinnie,
    w: 38, h: 56, weight: 0.8, speed: 6.2, airSpeed: 5.4, jump: 13.8, airJumps: 1, fall: 0.6,
    special: 'cheese', upSpecial: 'bow', specialName: 'Cheese Toss', upName: 'Bow Copter',
    stats: { power: 2, speed: 5, weight: 1 },
    atk: { fwd: A(28, -28, 38, 30, 6, 4.5, 0.11, 40, 3, 4, 8), up: A(2, -64, 46, 32, 6, 5.5, 0.11, 88, 4, 4, 9), down: A(2, -4, 34, 28, 7, 4, 0.1, -70, 5, 4, 11, true) }
  },
  {
    id: 'gale', name: 'Gale', tag: 'Christmas penguin, pro gamer', color: '#2a9d58', accent: '#e63946', draw: drawGale,
    w: 46, h: 62, weight: 1.0, speed: 5.3, airSpeed: 4.9, jump: 13.4, airJumps: 1, fall: 0.62,
    special: 'present', upSpecial: 'cane', specialName: 'Combo Present', upName: 'Candy Cane Rocket',
    stats: { power: 3, speed: 4, weight: 3 },
    atk: { fwd: A(32, -32, 42, 32, 7, 5, 0.115, 36, 4, 4, 10), up: A(4, -72, 52, 36, 7, 5.5, 0.115, 86, 5, 4, 11), down: A(2, -4, 40, 30, 8, 5, 0.1, -72, 6, 5, 13, true) }
  },
  {
    id: 'owen', name: 'Owen', tag: 'Big, round, every colour', color: '#ff924c', accent: '#1982c4', draw: drawOwen,
    w: 66, h: 74, weight: 1.12, speed: 3.9, airSpeed: 4.0, jump: 12.6, airJumps: 3, fall: 0.46,
    special: 'gust', upSpecial: 'twister', specialName: 'Rainbow Gust', upName: 'Feather Twister',
    stats: { power: 5, speed: 2, weight: 5 },
    atk: { fwd: A(46, -38, 54, 46, 10, 6, 0.13, 36, 8, 5, 16), up: A(4, -88, 70, 40, 10, 6.5, 0.12, 86, 7, 5, 15), down: A(2, -4, 56, 34, 11, 5.5, 0.11, -74, 9, 5, 17, true) }
  },
  {
    id: 'seahorse', name: 'Seahorse', tag: 'Plays the bubble bass', color: '#ff7b54', accent: '#7b5cff', draw: drawSeahorse,
    w: 38, h: 66, weight: 0.85, speed: 4.7, airSpeed: 5.2, jump: 12.8, airJumps: 2, fall: 0.5,
    special: 'notes', upSpecial: 'bubble', specialName: 'Melody Wave', upName: 'Bubble Float',
    stats: { power: 3, speed: 3, weight: 2 },
    atk: { fwd: A(30, -30, 42, 30, 7, 5, 0.11, 30, 5, 4, 11), up: A(2, -76, 46, 34, 6, 6, 0.11, 88, 4, 5, 10), down: A(2, -4, 36, 30, 8, 4.5, 0.1, -70, 6, 5, 12, true) }
  }
];

// ===== Mickey Mouse: kicks and cheese platters =====
function drawMickey(c, p) {
  const fs = p.run ? Math.sin(p.t * 0.42) * 6 : 0;
  const bob = p.run ? -Math.abs(Math.sin(p.t * 0.42)) * 3 : Math.sin(p.t * 0.07 + 2);
  c.beginPath(); c.moveTo(-9, -16);
  c.quadraticCurveTo(-30, -12 + Math.sin(p.t * 0.15) * 4, -27, -32);
  c.strokeStyle = '#111'; c.lineWidth = 2.2; c.stroke();
  line(c, -4, -14, -5 + fs, -5, '#111', 4.5); ell(c, -4 + fs, -3, 8, 4.5, '#ffcf33');
  const kick = { fwd: -1.35, side: -1.6, up: -2.7, upspc: -2.9, down: -0.05 }[p.atk];
  if (kick !== undefined) {
    c.save(); c.translate(4, -15); c.rotate(kick);
    line(c, 0, 0, 0, 17, '#111', 4.5); ell(c, 3, 19, 8.5, 5, '#ffcf33', -0.3);
    c.restore();
  } else { line(c, 4, -14, 6 - fs, -5, '#111', 4.5); ell(c, 9 - fs, -3, 8, 4.5, '#ffcf33'); }
  c.save(); c.translate(0, bob);
  c.fillStyle = '#e63946'; c.beginPath(); c.roundRect(-12, -27, 24, 15, 6); c.fill();
  ell(c, 4, -21, 2.2, 3, '#fff'); ell(c, 9, -21, 2.2, 3, '#fff');
  ell(c, 0, -30, 9, 7, '#111');
  c.save(); c.translate(3, -30); c.rotate(p.atk === 'spc' ? -1.6 : limbAngle(p, 0.6));
  line(c, 0, 0, 0, 13, '#111', 3.4); ell(c, 0, 16, 4.8, 4.8, '#fff');
  if (p.atk === 'spc' || (!p.atk && !p.hurt && !p.run)) { ell(c, 0, 21, 11, 3, '#e8eef5'); [-5, 0, 5].forEach(x => { c.fillStyle = '#ffd23f'; c.fillRect(x - 2, 15, 4, 4); }); }
  c.restore();
  ell(c, -7, -57, 9.5, 9.5, '#111'); ell(c, 11, -58, 9.5, 9.5, '#111');
  ell(c, 2, -42, 12.5, 12.5, '#111');
  ell(c, 8, -39, 8.5, 8, '#f6d3b3'); ell(c, 12, -36, 7, 4.8, '#f6d3b3');
  ell(c, 19, -38, 3, 2.4, '#111');
  if (p.hurt) { eye(c, 7, -43, 2.6, p); eye(c, 12, -43, 2.6, p); }
  else { ell(c, 6, -43, 2, 3.8, '#fff'); ell(c, 11.5, -43, 2, 3.8, '#fff'); ell(c, 6.6, -42, 1.3, 2.3, '#111'); ell(c, 12.1, -42, 1.3, 2.3, '#111'); }
  c.beginPath(); c.arc(12, -36, 4, 0.2, 1.7); c.strokeStyle = '#111'; c.lineWidth = 1.4; c.stroke();
  c.restore();
}

// ===== Sheppard: the ninja sheep, a flat star-shaped plush with blue & white stripes =====
function starPts(cy, ro, ri) { const pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? ri : ro; pts.push([Math.cos(a) * r, cy + Math.sin(a) * r]); } return pts; }
function drawSheppard(c, p) {
  const run = p.run, cy = -27;
  const pts = starPts(cy, 31, 15.5);
  // rounded star: soft, round point ends and gently rounded inner corners
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const path = () => {
    c.beginPath(); const s = mid(pts[9], pts[0]); c.moveTo(s[0], s[1]);
    for (let i = 0; i < 10; i++) { const p = pts[i], m = mid(p, pts[(i + 1) % 10]); c.arcTo(p[0], p[1], m[0], m[1], i % 2 ? 5 : 9); }
    c.closePath();
  };
  const tip = i => { const a = pts[(i + 9) % 10], b = pts[i], d = pts[(i + 1) % 10]; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(d[0], d[1]); c.closePath(); };
  c.save();
  // waddle: rock on the two bottom points
  const rock = run ? Math.sin(p.t * 0.45) * 0.16 : p.air ? -0.08 : Math.sin(p.t * 0.05) * 0.02;
  c.translate(0, -2); c.rotate(rock); c.translate(0, 2);
  if (!p.atk) { line(c, -26, -52, 8, -10, '#d9e2ec', 2.6); line(c, -30, -56, -24, -50, '#6b3f2a', 4); line(c, -27, -49, -23, -53, '#f4b41a', 2); }
  // soft shadow edge
  c.save(); c.translate(1.5, 2); path(); c.fillStyle = 'rgba(40,60,110,.18)'; c.fill(); c.restore();
  // stripes inside the star
  c.save(); path(); c.clip();
  for (let y = -60, k = 0; y < 0; y += 5, k++) { c.fillStyle = k % 2 ? '#5b8fd9' : '#f7f4ee'; c.fillRect(-34, y, 68, 5); }
  // white head (top point) and legs (two bottom points)
  [0, 4, 6].forEach(i => { tip(i); c.fillStyle = '#fbf9f4'; c.fill(); });
  // brown ends on both arms and both legs
  [2, 4, 6, 8].forEach(i => { const [x, y] = pts[i]; ell(c, x + (0 - x) * 0.1, y + (cy - y) * 0.1, 9, 9, '#7a4a2a'); });
  c.fillStyle = rg(c, -8, cy - 10, 4, 36, [[0, 'rgba(255,255,255,.25)'], [1, 'rgba(0,0,0,.12)']]); c.fillRect(-34, -60, 68, 62);
  c.restore();
  path(); c.strokeStyle = 'rgba(40,60,110,.4)'; c.lineWidth = 1.4; c.lineJoin = 'round'; c.stroke();
  // face on the head point
  const hx = 2;
  ell(c, hx - 9, -48, 4, 2.2, '#fbf9f4', -0.5); ell(c, hx - 9, -48, 2.2, 1.1, '#f4b6c2', -0.5);
  const wv = Math.sin(p.t * 0.3) * 4 - (run ? 5 : 0);
  poly(c, [[hx - 6, -50], [hx - 20 + wv, -55], [hx - 18 + wv, -50]], '#e63946'); poly(c, [[hx - 6, -49], [hx - 18 + wv, -45], [hx - 15 + wv, -42]], '#c1121f');
  c.fillStyle = '#e63946'; c.fillRect(hx - 7, -51, 14, 3);
  c.fillStyle = '#111'; c.beginPath(); c.roundRect(hx - 8, -47, 16, 5.5, 2.5); c.fill();
  if (p.hurt) { line(c, hx + 1, -46.5, hx + 4, -43, '#fff', 1.4); line(c, hx + 4, -46.5, hx + 1, -43, '#fff', 1.4); }
  else { ell(c, hx + 3, -44.3, 2.8, 1.4, '#fff'); ell(c, hx + 3.8, -44.3, 1.1, 1.1, '#111'); }
  ell(c, hx + 4, -39, 1.4, 1, '#f4b6c2');
  // katana held in the front arm point
  if (p.atk) {
    const [ax, ay] = pts[2];
    c.save(); c.translate(ax, ay); c.rotate(limbAngle(p, 0.5) + 1.57);
    line(c, 0, 0, 34, 0, '#d9e2ec', 3); line(c, 3, -5, 3, 5, '#f4b41a', 3); line(c, -5, 0, 2, 0, '#6b3f2a', 4);
    c.restore();
  }
  c.restore();
}

// ===== Extra data: side attacks, unlockables, skins =====
const SIDE = {
  nono: [A(36, -34, 46, 36, 10, 6, 0.13, 32, 8, 5, 16), 'Crown Charge'],
  minnie: [A(32, -28, 42, 30, 8, 5, 0.12, 34, 6, 4, 12), 'Cheese Swing'],
  gale: [A(36, -32, 46, 32, 9, 5.5, 0.125, 34, 7, 4, 14), 'Controller Smack'],
  owen: [A(52, -38, 60, 50, 12, 6.5, 0.14, 32, 10, 5, 18), 'Wing Wallop'],
  seahorse: [A(34, -28, 46, 30, 9, 5.5, 0.12, 28, 7, 5, 14), 'Tail Strum']
};
CHARS.forEach(c => { c.atk.side = SIDE[c.id][0]; c.sideName = SIDE[c.id][1]; c.jabName = 'Quick jab'; });
CHARS.push(
  {
    id: 'mickey', name: 'Mickey Mouse', tag: 'Kicks first, serves cheese after', color: '#111111', accent: '#e63946', draw: drawMickey,
    w: 38, h: 58, weight: 0.92, speed: 5.7, airSpeed: 5.1, jump: 13.7, airJumps: 1, fall: 0.6,
    special: 'cubes', upSpecial: 'spring', specialName: 'Cheese Cube Platter', upName: 'Spring Shoes', jabName: 'Foot Kick', sideName: 'Flying Kick',
    stats: { power: 3, speed: 4, weight: 2 }, lock: { key: 'mickey', text: 'Finish 2 matches' },
    atk: { fwd: A(30, -12, 42, 26, 7, 5, 0.11, 38, 4, 4, 10), side: A(36, -24, 48, 30, 10, 6, 0.13, 32, 8, 5, 15), up: A(4, -70, 48, 36, 7, 6, 0.11, 86, 5, 5, 11), down: A(2, -2, 40, 30, 9, 5, 0.1, -72, 6, 5, 13, true) }
  },
  {
    id: 'sheppard', name: 'Sheppard', tag: 'Ninja sheep. Silent. Fluffy.', color: '#3a6fc4', accent: '#e63946', draw: drawSheppard, pscale: 1,
    w: 54, h: 58, weight: 0.86, speed: 6.6, airSpeed: 5.6, jump: 14, airJumps: 2, fall: 0.64,
    special: 'shuriken', upSpecial: 'smoke', specialName: 'Wool Shuriken', upName: 'Smoke Step', jabName: 'Katana Flick', sideName: 'Blade Dash',
    stats: { power: 3, speed: 5, weight: 2 }, lock: { key: 'sheppard', text: 'Beat the CPU on Normal or Hard' },
    atk: { fwd: A(30, -30, 44, 30, 6, 4.5, 0.11, 40, 3, 3, 8), side: A(42, -30, 60, 28, 9, 5.5, 0.125, 30, 6, 4, 12), up: A(2, -66, 52, 36, 6, 6, 0.11, 88, 4, 4, 9), down: A(2, -4, 38, 28, 7, 4.5, 0.1, -70, 5, 4, 10, true) }
  }
);
const SKINS = {
  nono: [['Classic', 'none'], ['Emperor Gold', 'sepia(.8) saturate(2.2) hue-rotate(-15deg)'], ['Glacier', 'hue-rotate(170deg) saturate(1.3) brightness(1.15)'], ['Midnight', 'grayscale(.6) brightness(.8) contrast(1.2)']],
  minnie: [['Classic', 'none'], ['Bubblegum', 'hue-rotate(310deg) saturate(1.2) brightness(1.1)'], ['Ocean', 'hue-rotate(200deg)'], ['Mint', 'hue-rotate(130deg) brightness(1.05)']],
  gale: [['Classic', 'none'], ['Elf', 'hue-rotate(100deg)'], ['Frost', 'hue-rotate(190deg) brightness(1.1)'], ['Candy', 'hue-rotate(290deg) saturate(1.4)']],
  owen: [['Classic', 'none'], ['Sunset', 'sepia(.5) saturate(2) hue-rotate(-20deg)'], ['Galaxy', 'hue-rotate(220deg) saturate(1.3) brightness(.9)'], ['Pastel', 'saturate(.55) brightness(1.15)']],
  seahorse: [['Classic', 'hue-rotate(150deg)'], ['Cinnamon', 'none'], ['Gold Record', 'sepia(.7) saturate(2.5)'], ['Synthwave', 'hue-rotate(260deg) saturate(1.6)']],
  mickey: [['Classic', 'none'], ['Steamboat', 'grayscale(1) contrast(1.1)'], ['Sorcerer', 'hue-rotate(230deg) saturate(1.3)'], ['Holiday', 'hue-rotate(120deg)']],
  sheppard: [['Classic', 'none'], ['Shadow', 'brightness(.6) contrast(1.3)'], ['Crimson', 'sepia(.6) saturate(3) hue-rotate(-40deg)'], ['Jade', 'sepia(.6) hue-rotate(80deg) saturate(2)']]
};
CHARS.forEach(c => { c.skins = SKINS[c.id].map(([name, f]) => ({ name, f })); });

function drawPortrait(canvas, def, t, flip, skin) {
  const c = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
  c.clearRect(0, 0, w, h);
  c.save();
  const s = (h / 100) * (def.id === 'owen' ? 0.95 : 1.15);
  c.translate(w / 2 - (flip ? -6 : 6) * s, h * 0.9);
  c.scale(s * (flip ? -1 : 1), s);
  c.filter = def.skins[skin || 0].f;
  def.draw(c, { t: t || 0, run: false, air: false, atk: null, atkT: 0, hurt: false });
  c.restore();
}
