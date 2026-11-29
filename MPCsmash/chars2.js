// ===== Six new starters =====
const TILT = { fwd: 0.35, side: 0.5, up: -0.25, down: 0.45, spc: 0.15, grab: 0.25, charge: -0.3 };

// --- Travel Pen: a U-shaped neck pillow that hops around ---
function drawTravelPen(c, p) {
  const hop = p.run ? Math.abs(Math.sin(p.t * 0.3)) * 7 : 0;
  ell(c, -9, -1, 7, 2.2, 'rgba(0,0,0,.12)'); ell(c, 9, -1, 7, 2.2, 'rgba(0,0,0,.12)');
  c.save();
  c.translate(0, -hop);
  if (p.run) { const sq = 1 - Math.cos(p.t * 0.6) * 0.04; c.scale(1 / sq, sq); }
  const tilt = TILT[p.atk] || 0; c.translate(0, -20); c.rotate(tilt); c.translate(0, 20);
  c.lineCap = 'round';
  const u = () => { c.beginPath(); c.moveTo(-13, -5); c.lineTo(-13, -30); c.arc(0, -30, 13, Math.PI, 0); c.lineTo(13, -5); };
  u(); c.strokeStyle = '#8cc8ec'; c.lineWidth = 19; c.stroke();
  u(); c.strokeStyle = '#b9e2f8'; c.lineWidth = 15; c.stroke();
  c.save(); c.translate(-2, -2); u(); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 4; c.stroke(); c.restore();
  // face on top of the U
  if (p.hurt) { line(c, 0, -46, 4, -42, '#1d2340', 1.8); line(c, 4, -46, 0, -42, '#1d2340', 1.8); line(c, 8, -46, 12, -42, '#1d2340', 1.8); line(c, 12, -46, 8, -42, '#1d2340', 1.8); }
  else if (((p.t + 100) % 200) < 7) { line(c, 0, -44, 4, -44, '#1d2340', 1.8); line(c, 8, -44, 12, -44, '#1d2340', 1.8); }
  else { ell(c, 2, -44, 2, 2.6, '#1d2340'); ell(c, 10, -44, 2, 2.6, '#1d2340'); ell(c, 2.6, -45, 0.7, 0.7, '#fff'); ell(c, 10.6, -45, 0.7, 0.7, '#fff'); }
  ell(c, -2, -39.5, 3.2, 1.9, 'rgba(255,120,150,.75)'); ell(c, 14.5, -39.5, 3.2, 1.9, 'rgba(255,120,150,.75)');
  poly(c, [[3.5, -41.5], [17, -38.5], [3.5, -35.5]], '#f5a623'); line(c, 4.5, -38.5, 15, -38.5, '#c47a1e', 0.9);
  c.restore();
}

// --- CocoDun: a chicken in a young-coconut costume ---
function drawCocoDun(c, p) {
  const fs = p.run ? Math.sin(p.t * 0.4) * 5 : 0;
  const bob = p.run ? -Math.abs(Math.sin(p.t * 0.4)) * 3 : Math.sin(p.t * 0.07) * 0.8;
  [[-7 + fs, 1], [8 - fs, 1]].forEach(([x]) => { line(c, x, -10, x, -3, '#f2a541', 3); line(c, x, -2, x - 5, 0, '#f2a541', 2.4); line(c, x, -2, x + 6, 0, '#f2a541', 2.4); line(c, x, -2, x + 1, 1, '#f2a541', 2.4); });
  c.save(); c.translate(0, bob);
  const flap = p.air ? Math.sin(p.t * 0.6) * 0.6 : 0.2;
  c.fillStyle = rg(c, -8, -44, 4, 34, [[0, '#a6dc6e'], [0.6, '#6fb23f'], [1, '#4a8a28']]);
  c.beginPath(); c.ellipse(0, -32, 24, 26, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(40,90,20,.25)'; c.lineWidth = 1.5;
  for (let k = -2; k <= 2; k++) { c.beginPath(); c.ellipse(0, -32, Math.abs(k) * 8 + 2, 25, 0, -Math.PI / 2 - 0.5, Math.PI / 2 + 0.5); c.stroke(); }
  // flipper in front of the coconut
  flipper(c, -11, -34, 0.45 + flap, 6, 10, '#2f6b1f');
  c.save(); c.translate(-11, -34); c.rotate(0.45 + flap); c.beginPath(); c.ellipse(0, 8, 6, 10, 0, 0, Math.PI * 2); c.strokeStyle = 'rgba(20,50,10,.6)'; c.lineWidth = 1.2; c.stroke(); c.restore();
  // white cut-open top + straw
  ell(c, 0, -56, 17, 5.5, '#f7f6ea'); ell(c, 0, -56, 12, 3.6, '#e7efd4');
  c.beginPath(); c.moveTo(1, -56); c.lineTo(3, -72); c.lineTo(11, -80); c.strokeStyle = '#ffd23f'; c.lineWidth = 4; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
  c.beginPath(); c.moveTo(1, -56); c.lineTo(3, -72); c.lineTo(11, -80); c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 1.2; c.stroke();
  // face: eyes side by side, diamond beak
  if (p.hurt) { eye(c, 7, -40, 3, p); eye(c, 15, -40, 3, p); }
  else { ell(c, 7, -40, 3, 3.3, '#111'); ell(c, 15, -40, 3, 3.3, '#111'); ell(c, 8, -41.2, 1, 1, '#fff'); ell(c, 16, -41.2, 1, 1, '#fff'); }
  poly(c, [[11, -37], [15.5, -32.5], [11, -28], [6.5, -32.5]], '#f2a541'); line(c, 6.5, -32.5, 15.5, -32.5, '#c47a1e', 1);
  flipper(c, 18, -34, p.atk ? limbAngle(p) : -0.4 - flap, 6, 9, '#2f6b1f');
  c.restore();
}

// --- Bagheera: the black panther ---
function drawBagheera(c, p) {
  const g = p.t * 0.38, run = p.run, crouch = p.atk === 'spc' ? 4 : 0;
  c.beginPath(); c.moveTo(-28, -32 + crouch);
  c.bezierCurveTo(-46, -30, -54, -40 + Math.sin(p.t * 0.08) * 4, -50, -56 + Math.sin(p.t * 0.08) * 5);
  c.strokeStyle = lg(c, -28, -32, -50, -58, [[0, '#16161c'], [1, '#a8dcf5']]); c.lineWidth = 5; c.lineCap = 'round'; c.stroke();
  const legP = (x, ph, col) => {
    const s = run ? Math.sin(ph) * 7 : p.air ? 4 : 0, lift = run ? Math.max(0, Math.cos(ph)) * 4 : 0;
    line(c, x, -24 + crouch, x + s * 0.4, -12 - lift * 0.4, col, 7); line(c, x + s * 0.4, -12 - lift * 0.4, x + s, -3 - lift, col, 6);
    ell(c, x + s + 2, -2.5 - lift, 5, 2.6, col);
  };
  const G = lg(c, 0, -56, 0, -2, [[0, '#a8dcf5'], [0.3, '#5f97bd'], [0.62, '#1c2430'], [1, '#08080c']]);
  legP(-18, g + Math.PI, G); legP(18, g, G);
  c.save(); c.translate(0, crouch);
  c.fillStyle = G;
  c.beginPath(); c.ellipse(0, -29, 31, 12.5, 0, 0, Math.PI * 2); c.fill();
  ell(c, 22, -30, 12, 12, G);
  c.globalAlpha = 0.35; ell(c, -2, -38, 22, 3, '#e4f5ff'); c.globalAlpha = 1;
  ell(c, 34, -37, 12, 10.5, G);
  ell(c, 43, -33, 6.5, 5, '#3b5a72'); ell(c, 48.5, -35, 2, 1.6, '#0d0d12');
  poly(c, [[26, -44], [28, -53], [33, -46]], '#9fd3ee'); poly(c, [[34, -46], [37, -54], [40, -45]], '#9fd3ee');
  if (p.hurt) { line(c, 37, -41, 42, -37, '#d6e05a', 2); line(c, 42, -41, 37, -37, '#d6e05a', 2); }
  else { ell(c, 39.5, -39, 3.6, 2.2, '#d6e05a', -0.2); ell(c, 40, -39, 0.8, 2, '#111'); }
  c.strokeStyle = 'rgba(200,200,210,.35)'; c.lineWidth = 0.8;
  [[-1, -31], [1, -33.5], [0, -36]].forEach(([dx, yy]) => { c.beginPath(); c.moveTo(45, -33); c.lineTo(56, yy + dx); c.stroke(); });
  // front paw swipe
  const a = p.atk === 'fwd' || p.atk === 'side' || p.atk === 'grab' ? -1.4 : p.atk === 'up' ? -2.6 : null;
  if (a !== null) { c.save(); c.translate(24, -26); c.rotate(a); line(c, 0, 0, 0, 20, '#1c2430', 7); ell(c, 0, 22, 5, 4, '#0d0d12'); [-3, 0, 3].forEach(k => line(c, k, 25, k * 1.3, 29, '#e8e8f0', 1.3)); c.restore(); }
  else legP(26, g + 0.6, G);
  c.restore();
  legP(-10, g + 0.6 + Math.PI, G);
}

// --- Griella: round light-brown cow, one eye winking ---
function drawGriella(c, p) {
  const fs = p.run ? Math.sin(p.t * 0.35) * 4 : 0, bob = p.run ? -Math.abs(Math.sin(p.t * 0.35)) * 3 : Math.sin(p.t * 0.06) * 1;
  [[-14 + fs], [12 - fs]].forEach(([x]) => { c.fillStyle = '#b98f68'; c.fillRect(x - 4, -12, 9, 10); c.fillStyle = '#4a3527'; c.fillRect(x - 4.5, -4, 10, 4); });
  c.save(); c.translate(0, bob);
  c.beginPath(); c.moveTo(-27, -30); c.quadraticCurveTo(-36, -28 + Math.sin(p.t * 0.12) * 3, -36, -18); c.strokeStyle = '#7a5434'; c.lineWidth = 2.5; c.stroke();
  ell(c, -36, -17, 3, 4, '#5a3a22');
  c.fillStyle = rg(c, -8, -44, 4, 34, [[0, '#ead1b2'], [0.65, '#d6b18a'], [1, '#b98f68']]);
  c.beginPath(); c.arc(0, -31, 28, 0, Math.PI * 2); c.fill();
  ell(c, -12, -38, 6, 4.5, 'rgba(150,100,60,.35)'); ell(c, -16, -22, 4, 3, 'rgba(150,100,60,.3)');
  // white patch with coloured dots
  ell(c, 6, -18, 16, 10.5, '#fffaf0');
  [['#ff595e', 0, -20], ['#1982c4', 8, -15], ['#8ac926', -6, -14], ['#ffca3a', 13, -21], ['#6a4c93', 2, -12], ['#ff924c', -3, -22]].forEach(([col, x, y]) => ell(c, 6 + x * 0.9, y, 1.9, 1.9, col));
  // horns + ears
  poly(c, [[-4, -56], [-8, -66], [1, -58]], '#f4ead2'); poly(c, [[12, -57], [16, -67], [18, -57]], '#f4ead2');
  ell(c, -10, -52, 6, 3, '#b98f68', -0.5); ell(c, 24, -52, 6, 3, '#b98f68', 0.5);
  // eyes: left open, right winking
  if (p.hurt) { eye(c, 2, -46, 3.5, p); eye(c, 16, -46, 3.5, p); }
  else {
    ell(c, 2, -46, 3.6, 4, '#111'); ell(c, 3, -47.3, 1.2, 1.2, '#fff');
    const wink = (p.t % 90) < 45;
    if (wink) { c.beginPath(); c.arc(16, -46, 3.6, Math.PI * 0.15, Math.PI * 0.85); c.strokeStyle = '#111'; c.lineWidth = 2; c.stroke(); }
    else { ell(c, 16, -46, 3.6, 4, '#111'); ell(c, 17, -47.3, 1.2, 1.2, '#fff'); }
  }
  // smiley nose
  ell(c, 9, -36, 10, 6, '#f2a8a8');
  ell(c, 5.5, -37, 1.6, 1.8, '#8a4a4a'); ell(c, 12.5, -37, 1.6, 1.8, '#8a4a4a');
  c.beginPath(); c.arc(9, -36.5, 4, 0.25, Math.PI - 0.25); c.strokeStyle = '#8a4a4a'; c.lineWidth = 1.4; c.stroke();
  c.restore();
}

// --- HollieDee: an extra-big grey penguin with a checkered-flag bandana ---
function drawHollieDee(c, p, opt) {
  const fs = p.run ? Math.sin(p.t * 0.26) * 7 : 0, bob = p.run ? -Math.abs(Math.sin(p.t * 0.26)) * 4 : Math.sin(p.t * 0.05) * 1.2;
  ell(c, -14 + fs, -4, 15, 6, '#f2a93b'); ell(c, 16 - fs, -4, 15, 6, '#f2a93b');
  c.save(); c.translate(0, bob);
  c.fillStyle = rg(c, -14, -64, 8, 60, [[0, '#a9b3bd'], [0.7, '#86929e'], [1, '#6b7783']]);
  c.beginPath(); c.ellipse(0, -46, 40, 46, 0, 0, Math.PI * 2); c.fill();
  ell(c, 9, -38, 25, 33, '#c9d1d9');
  flipper(c, -18, -62, limbAngle(p, 0.3), 10, 26, '#6b7783');
  // white head
  c.fillStyle = rg(c, 0, -90, 4, 26, [[0, '#ffffff'], [1, '#e6e9ec']]); c.beginPath(); c.arc(7, -80, 23, 0, Math.PI * 2); c.fill();
  // bandana with checkered pattern
  if (!(opt && opt.noBandana)) {
  c.save(); c.beginPath(); c.moveTo(-15, -86); c.quadraticCurveTo(7, -112, 30, -87); c.lineTo(30, -92); c.quadraticCurveTo(7, -118, -15, -92); c.closePath(); c.clip();
  c.fillStyle = '#fff'; c.fillRect(-16, -118, 48, 34);
  c.fillStyle = '#111'; for (let y = -118; y < -84; y += 5) for (let x = -16 + (((y + 118) / 5) % 2) * 5; x < 32; x += 10) c.fillRect(x, y, 5, 5);
  c.restore();
  c.beginPath(); c.moveTo(-15, -86); c.quadraticCurveTo(7, -112, 30, -87); c.strokeStyle = '#111'; c.lineWidth = 1.5; c.stroke();
  const fl = Math.sin(p.t * 0.25) * 3 - (p.run ? 5 : 0);
  [[-14, -90, -28 + fl, -96], [-14, -88, -26 + fl, -80]].forEach(([x1, y1, x2, y2]) => {
    c.save(); c.beginPath(); c.moveTo(x1, y1 - 3); c.lineTo(x2, y2 - 3); c.lineTo(x2, y2 + 3); c.lineTo(x1, y1 + 3); c.closePath(); c.clip();
    c.fillStyle = '#fff'; c.fillRect(Math.min(x1, x2) - 2, Math.min(y1, y2) - 6, 20, 22);
    c.fillStyle = '#111'; for (let y = Math.min(y1, y2) - 6; y < Math.max(y1, y2) + 6; y += 3) for (let x = Math.min(x1, x2) - 2 + ((y % 6 + 6) % 6 < 3 ? 0 : 3); x < Math.max(x1, x2) + 2; x += 6) c.fillRect(x, y, 3, 3);
    c.restore();
  });
  }
  if (p.hurt) { eye(c, 10, -82, 3.6, p); eye(c, 21, -82, 3.6, p); }
  else { ell(c, 10, -82, 3.4, 4.2, '#111'); ell(c, 21, -82, 3.4, 4.2, '#111'); ell(c, 11, -83.5, 1.1, 1.1, '#fff'); ell(c, 22, -83.5, 1.1, 1.1, '#fff'); }
  poly(c, [[24, -76], [39, -72], [24, -67]], '#f2a93b'); line(c, 25, -72, 37, -72, '#c47a1e', 1);
  flipper(c, 26, -58, p.atk ? limbAngle(p) : 0.5 + Math.sin(p.t * 0.08) * 0.1, 9, 24, '#7a8692');
  c.restore();
}

// --- OWA: monkey with a banana in his right hand ---
function drawOwa(c, p) {
  const fs = p.run ? Math.sin(p.t * 0.45) * 6 : 0, bob = p.run ? -Math.abs(Math.sin(p.t * 0.45)) * 3 : Math.sin(p.t * 0.07) * 1;
  c.beginPath(); c.moveTo(-12, -22); c.bezierCurveTo(-34, -20, -36, -50, -24, -52);
  c.arc(-24, -46, 6, -Math.PI / 2, Math.PI * 0.9); c.strokeStyle = '#6a3f22'; c.lineWidth = 3.5; c.lineCap = 'round'; c.stroke();
  line(c, -5, -16, -8 + fs, -5, '#6a3f22', 6); line(c, 5, -16, 7 - fs, -5, '#7a4a2a', 6);
  ell(c, -6 + fs, -3, 6, 3, '#d9a877'); ell(c, 9 - fs, -3, 6, 3, '#d9a877');
  c.save(); c.translate(0, bob);
  flipper(c, -6, -36, p.air ? -2.2 : 0.4, 3.5, 11, '#5e371d');
  ell(c, 0, -28, 14, 16, '#7a4a2a'); ell(c, 4, -26, 9, 11, '#d9a877');
  ell(c, -10, -50, 6, 6, '#7a4a2a'); ell(c, -10, -50, 3.4, 3.4, '#d9a877');
  ell(c, 3, -48, 14, 13.5, '#7a4a2a');
  ell(c, 9, -45, 10, 10, '#e0b384');
  // barely visible eyes
  if (p.hurt) { line(c, 4, -53, 8, -50, '#3a2212', 1.5); line(c, 8, -53, 4, -50, '#3a2212', 1.5); }
  else { line(c, 4, -51, 8, -51.5, '#2a160a', 1.6); line(c, 11, -51.5, 15, -51, '#2a160a', 1.6); }
  line(c, 3, -54.5, 8, -55.5, '#5e371d', 2); line(c, 11, -55.5, 16, -54.5, '#5e371d', 2);
  ell(c, 12, -46, 1.2, 1, '#5e371d'); ell(c, 15, -46, 1.2, 1, '#5e371d');
  // open mouth with a bit of red
  ell(c, 12, -40, 5, 4.2, '#4a1414'); ell(c, 12, -38.5, 3.4, 2.2, '#d63a3a');
  // right arm holding the banana
  c.save(); c.translate(5, -34); c.rotate(limbAngle(p, 0.7));
  line(c, 0, 0, 0, 14, '#7a4a2a', 4.5); ell(c, 0, 15.5, 3.6, 3.2, '#d9a877');
  c.beginPath(); c.arc(-2, 22, 9, -Math.PI * 0.55, Math.PI * 0.35); c.strokeStyle = '#ffd23f'; c.lineWidth = 4.5; c.stroke();
  c.beginPath(); c.arc(-2, 22, 9, -Math.PI * 0.55, Math.PI * 0.35); c.strokeStyle = 'rgba(200,150,0,.5)'; c.lineWidth = 1.2; c.stroke();
  ell(c, -2 + Math.cos(-Math.PI * 0.55) * 9, 22 + Math.sin(-Math.PI * 0.55) * 9, 1.6, 1.6, '#6a4a12');
  c.restore();
  c.restore();
}

const NEW_CHARS = [
  {
    id: 'travelpen', name: 'TravelPen', tag: 'A neck pillow on the move', color: '#5aa9d9', accent: '#b9e2f8', draw: drawTravelPen,
    w: 40, h: 54, weight: 0.95, speed: 5.1, airSpeed: 4.8, jump: 13.5, airJumps: 1, fall: 0.58,
    special: 'zzz', upSpecial: 'pillow', specialName: 'Snooze Cloud', upName: 'Pillow Spring', jabName: 'Pillow Bonk', sideName: 'Neck Wrap', stats: { power: 3, speed: 3, weight: 2 },
    atk: { fwd: A(30, -34, 40, 32, 6, 5, 0.11, 40, 4, 4, 10), side: A(38, -34, 52, 34, 9, 6, 0.125, 34, 7, 5, 14), up: A(2, -70, 50, 34, 7, 6, 0.11, 88, 5, 4, 11), down: A(2, -4, 40, 28, 8, 5, 0.1, -72, 6, 5, 12, true) }
  },
  {
    id: 'cocodun', name: 'CocoDun', tag: 'Chicken in a coconut suit', color: '#4a8a28', accent: '#ffd23f', draw: drawCocoDun,
    w: 48, h: 60, weight: 1.15, speed: 4.4, airSpeed: 4.4, jump: 13, airJumps: 1, fall: 0.62,
    special: 'squirt', upSpecial: 'straw', specialName: 'Coconut Squirt', upName: 'Straw Rocket', jabName: 'Shell Bump', sideName: 'Husk Smash', stats: { power: 3, speed: 2, weight: 4 },
    atk: { fwd: A(32, -32, 42, 32, 7, 5, 0.11, 38, 5, 4, 11), side: A(40, -32, 50, 36, 10, 6, 0.13, 32, 8, 5, 16), up: A(4, -74, 48, 34, 8, 6, 0.11, 86, 6, 4, 12), down: A(2, -2, 44, 30, 10, 5.5, 0.1, -72, 7, 5, 14, true) }
  },
  {
    id: 'bagheera', name: 'Bagheera', tag: 'The panther from the jungle', color: '#3b6f95', accent: '#d6e05a', draw: drawBagheera, pscale: 0.82,
    w: 70, h: 46, weight: 1.0, speed: 6.8, airSpeed: 5.4, jump: 14, airJumps: 1, fall: 0.7,
    special: 'pounce', upSpecial: 'leap', specialName: 'Shadow Pounce', upName: 'Tree Leap', jabName: 'Paw Swipe', sideName: 'Claw Rake', stats: { power: 3, speed: 5, weight: 3 },
    atk: { fwd: A(42, -28, 42, 28, 6, 4.5, 0.11, 35, 3, 3, 8), side: A(52, -26, 60, 28, 9, 6, 0.125, 30, 6, 4, 12), up: A(24, -58, 50, 36, 7, 6, 0.11, 82, 4, 4, 10), down: A(6, -2, 52, 28, 9, 5, 0.1, -70, 5, 5, 11, true) }
  },
  {
    id: 'griella', name: 'Griella', tag: 'Round cow, permanent wink', color: '#b98f68', accent: '#ff595e', draw: drawGriella,
    w: 56, h: 60, weight: 1.35, speed: 3.9, airSpeed: 4.2, jump: 12.8, airJumps: 2, fall: 0.55,
    special: 'roll', upSpecial: 'moon', specialName: 'Cannonball Roll', upName: 'Over the Moon', jabName: 'Headbutt', sideName: 'Horn Charge', stats: { power: 4, speed: 2, weight: 4 },
    atk: { fwd: A(36, -30, 44, 36, 8, 5.5, 0.12, 38, 6, 4, 13), side: A(44, -30, 54, 40, 11, 6.5, 0.135, 32, 9, 5, 17), up: A(2, -76, 58, 36, 9, 6.5, 0.12, 88, 6, 5, 14), down: A(2, -2, 54, 32, 11, 5.5, 0.11, -74, 8, 5, 16, true) }
  },
  {
    id: 'holliedee', name: 'HollieDee', tag: 'Extra-big mom penguin', color: '#6b7783', accent: '#111111', draw: drawHollieDee,
    w: 80, h: 100, weight: 1.7, speed: 3.5, airSpeed: 3.8, jump: 12.6, airJumps: 1, fall: 0.68,
    special: 'race', upSpecial: 'flagspin', specialName: 'Race Start', upName: 'Flag Spin', jabName: 'Flipper Slap', sideName: 'Checkered Charge', stats: { power: 5, speed: 1, weight: 5 },
    atk: { fwd: A(50, -50, 56, 50, 10, 6, 0.13, 38, 8, 5, 16), side: A(60, -48, 66, 54, 13, 7, 0.14, 32, 11, 6, 19), up: A(4, -118, 74, 42, 11, 6.5, 0.12, 86, 8, 5, 16), down: A(2, -4, 64, 36, 13, 6, 0.11, -74, 10, 5, 18, true) }
  },
  {
    id: 'owa', name: 'OWA', tag: 'Monkey with a banana plan', color: '#7a4a2a', accent: '#ffd23f', draw: drawOwa,
    w: 40, h: 62, weight: 0.88, speed: 6.2, airSpeed: 5.6, jump: 14.2, airJumps: 2, fall: 0.62,
    special: 'peel', upSpecial: 'vine', specialName: 'Banana Peel', upName: 'Vine Swing', jabName: 'Banana Bop', sideName: 'Monkey Punch', stats: { power: 2, speed: 5, weight: 2 },
    atk: { fwd: A(30, -32, 40, 30, 6, 4.5, 0.11, 40, 3, 4, 9), side: A(38, -30, 52, 30, 8, 5.5, 0.12, 34, 6, 4, 12), up: A(2, -68, 46, 34, 6, 6, 0.11, 88, 4, 4, 9), down: A(2, -2, 38, 28, 8, 4.5, 0.1, -70, 5, 4, 11, true) }
  }
];
const NEW_SKINS = {
  travelpen: [['Classic', 'none'], ['Mint', 'hue-rotate(-60deg)'], ['Sunset', 'hue-rotate(150deg) saturate(1.3)'], ['Lavender', 'hue-rotate(50deg)']],
  cocodun: [['Classic', 'none'], ['Ripe', 'sepia(.8) saturate(1.5) hue-rotate(-20deg)'], ['Lime', 'hue-rotate(-30deg) saturate(1.4) brightness(1.1)'], ['Tropical', 'hue-rotate(160deg)']],
  bagheera: [['Classic', 'none'], ['Golden', 'sepia(1) saturate(2.2) brightness(1.7)'], ['Snow', 'invert(.85) hue-rotate(180deg)'], ['Midnight Blue', 'sepia(.5) hue-rotate(190deg) saturate(3) brightness(1.3)']],
  griella: [['Classic', 'none'], ['Chocolate', 'brightness(.72) saturate(1.3)'], ['Strawberry', 'hue-rotate(-40deg) saturate(1.6)'], ['Moonlight', 'grayscale(.7) brightness(1.15)']],
  holliedee: [['Classic', 'none'], ['Pole Position', 'sepia(.6) saturate(2.5) hue-rotate(-30deg)'], ['Pit Crew', 'sepia(.4) hue-rotate(170deg) saturate(2.2)'], ['Night Race', 'brightness(.7) contrast(1.3)']],
  owa: [['Classic', 'none'], ['Golden', 'sepia(.6) saturate(2) brightness(1.15)'], ['Silverback', 'grayscale(.9) brightness(.85)'], ['Jungle', 'hue-rotate(80deg) saturate(1.2)']]
};
NEW_CHARS.forEach(c => { c.skins = NEW_SKINS[c.id].map(([name, f]) => ({ name, f })); });
CHARS.splice(5, 0, ...NEW_CHARS); // starters go before the unlockables

function portraitScale(def) { return def.pscale || Math.min(1.15, 80 / def.h); }
drawPortrait = function (canvas, def, t, flip, skin) {
  const c = canvas.getContext('2d'), w = canvas.width, h = canvas.height, s = (h / 100) * portraitScale(def);
  c.clearRect(0, 0, w, h); c.save();
  c.translate(w / 2 - (flip ? -6 : 6) * s, h * 0.9); c.scale(s * (flip ? -1 : 1), s);
  c.filter = def.skins[skin || 0].f;
  def.draw(c, { t: t || 0, run: false, air: false, atk: null, atkT: 0, hurt: false });
  c.restore();
};
