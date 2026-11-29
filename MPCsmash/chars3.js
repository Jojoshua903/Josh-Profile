// ===== Six secret fighters: Waddles and the Spanish ducklings =====

// --- Waddles: tall black penguin, blue eyes and flippers, coffee mug with a mackerel ---
function drawWaddles(c, p) {
  const fs = p.run ? Math.sin(p.t * 0.32) * 6 : 0, bob = p.run ? -Math.abs(Math.sin(p.t * 0.32)) * 3 : Math.sin(p.t * 0.05) * 1;
  ell(c, -8 + fs, -3, 9, 4, '#2563eb'); ell(c, 10 - fs, -3, 9, 4, '#3b82f6');
  c.save(); c.translate(0, bob);
  // left flipper (far side) reaching forward with the mug
  c.save(); c.translate(-2, -50); c.rotate(-1.15 + (p.atk ? -0.3 : Math.sin(p.t * 0.06) * 0.05)); ell(c, 0, 14, 5.5, 17, '#2563eb'); c.restore();
  c.fillStyle = lg(c, -20, 0, 22, 0, [[0, '#0b0c10'], [0.6, '#1c1f26'], [1, '#2a2e37']]);
  c.beginPath(); c.ellipse(0, -38, 21, 37, 0, 0, Math.PI * 2); c.fill();
  ell(c, 5, -32, 13, 27, '#fbfbf7');
  // big blue eyes
  if (p.hurt) { eye(c, 7, -62, 5, p); eye(c, 17, -62, 4.5, p); }
  else {
    const blink = ((p.t + 100) % 210) < 6;
    [[7, -62, 5.8], [17.5, -62, 5]].forEach(([x, y, r]) => {
      if (blink) { line(c, x - r, y, x + r, y, '#111', 1.8); return; }
      ell(c, x, y, r, r * 1.12, '#fff'); ell(c, x + r * 0.15, y + 0.5, r * 0.72, r * 0.78, '#3b82f6'); ell(c, x + r * 0.25, y + 0.5, r * 0.36, r * 0.4, '#0b1d3a'); ell(c, x + r * 0.4, y - r * 0.35, r * 0.2, r * 0.2, '#fff');
    });
  }
  // horizontal oval beak
  ell(c, 21, -53.5, 8.5, 3.6, '#f59e0b'); line(c, 14, -53.5, 28, -53.5, '#c2410c', 0.9);
  // mug with a mackerel
  const mx = 27, my = p.atk ? -48 : -40;
  ell(c, mx - 4, my + 6, 4, 4, '#2563eb');
  c.fillStyle = '#7fa6c4'; c.beginPath(); c.ellipse(mx + 1, my - 10, 3.6, 9, 0.15, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#1f3b57'; c.lineWidth = 0.9; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(mx - 2, my - 15 + k * 3); c.quadraticCurveTo(mx + 1, my - 13 + k * 3, mx + 4, my - 15 + k * 3); c.stroke(); }
  poly(c, [[mx + 2, my - 18], [mx - 3, my - 25], [mx + 7, my - 24]], '#5b84a6');
  c.fillStyle = '#f8f5ee'; c.beginPath(); c.roundRect(mx - 6, my - 4, 14, 15, 3); c.fill();
  c.beginPath(); c.arc(mx + 9, my + 3, 4, -Math.PI / 2, Math.PI / 2); c.strokeStyle = '#f8f5ee'; c.lineWidth = 2.4; c.stroke();
  ell(c, mx + 1, my - 3.5, 6.5, 1.8, '#6b3e1f');
  c.fillStyle = '#e63946'; c.fillRect(mx - 6, my + 3, 14, 2.5);
  // right flipper (near side)
  flipper(c, -3, -46, limbAngle(p, 0.3), 6, 18, '#3b82f6');
  c.restore();
}

// --- shared duckling body ---
const DUCK = '#fde68a';
function swimRing(c, cols, front) {
  const seg = 12;
  for (let i = 0; i < seg; i++) {
    const a0 = (front ? 0 : Math.PI) + i * Math.PI / seg, a1 = a0 + Math.PI / seg + 0.02;
    c.beginPath(); c.ellipse(0, -19, 27, 8, 0, a0, a1); c.strokeStyle = cols[i % cols.length]; c.lineWidth = 9; c.lineCap = 'butt'; c.stroke();
  }
  if (front) { c.beginPath(); c.ellipse(0, -21.5, 24, 5, 0, 0.3, Math.PI - 0.3); c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 2; c.lineCap = 'round'; c.stroke(); }
}
function drawDuck(c, p, acc) {
  const fs = p.run ? Math.sin(p.t * 0.4) * 5 : 0, bob = p.run ? -Math.abs(Math.sin(p.t * 0.4)) * 3 : Math.sin(p.t * 0.07) * 0.9;
  ell(c, -9 + fs, -3, 9, 3.5, '#f59e42'); ell(c, 10 - fs, -3, 9, 3.5, '#f59e42');
  c.save(); c.translate(0, bob);
  if (acc.back) acc.back(c, p);
  poly(c, [[-22, -30], [-31, -36], [-26, -24]], '#f6d55c');
  c.fillStyle = rg(c, -6, -34, 3, 28, [[0, '#fff6c4'], [0.7, DUCK], [1, '#f2d25a']]);
  c.beginPath(); c.ellipse(0, -24, 24, 20, 0, 0, Math.PI * 2); c.fill();
  if (acc.waist) acc.waist(c, p);
  const flap = p.air ? Math.sin(p.t * 0.6) * 0.5 : 0;
  c.save(); c.translate(-6, -28); c.rotate(p.atk ? limbAngle(p) + 1.6 : -0.25 - flap); ell(c, 0, 0, 12, 7, '#f7d774'); c.restore();
  // head
  c.fillStyle = rg(c, 4, -54, 3, 17, [[0, '#fff6c4'], [0.7, DUCK], [1, '#f2d25a']]);
  c.beginPath(); c.arc(8, -48, 15, 0, Math.PI * 2); c.fill();
  [[3, 0], [7, 0.3], [11, 0.6]].forEach(([x, a]) => { c.beginPath(); c.moveTo(x, -61); c.quadraticCurveTo(x - 3, -68, x + 2, -69 + a * 2); c.strokeStyle = '#f2d25a'; c.lineWidth = 2.2; c.lineCap = 'round'; c.stroke(); });
  // eye
  if (p.hurt) eye(c, 14, -51, 2.8, p);
  else if (acc.joy) { c.beginPath(); c.arc(14, -50, 3.2, Math.PI * 1.1, Math.PI * 1.9); c.strokeStyle = '#2a1a0a'; c.lineWidth = 2; c.stroke(); }
  else { ell(c, 14, -51, 2.6, 3, '#2a1a0a'); ell(c, 14.8, -52, 0.9, 0.9, '#fff'); }
  ell(c, 11, -44, 3, 1.8, 'rgba(255,140,140,.55)');
  // duck bill
  c.fillStyle = '#f59e42'; c.beginPath(); c.ellipse(26, -46, 8, 3.8, 0.05, 0, Math.PI * 2); c.fill();
  line(c, 19, -45.5, 32, -45.5, '#c76a1c', 0.9); ell(c, 24, -48, 0.9, 0.7, '#c76a1c');
  if (acc.head) acc.head(c, p);
  c.restore();
}

function drawPato(c, p) {
  drawDuck(c, p, {
    head(c) {
      // candy-cane strap around the head
      for (let i = 0; i < 10; i++) { const a0 = Math.PI * 0.95 + i * 0.13; c.beginPath(); c.arc(8, -48, 15.5, a0, a0 + 0.14); c.strokeStyle = i % 2 ? '#ffffff' : '#e63946'; c.lineWidth = 3.4; c.stroke(); }
      c.beginPath(); c.moveTo(-6, -51); c.lineTo(-11, -53); c.strokeStyle = '#e63946'; c.lineWidth = 3; c.stroke();
      // see-through light blue lens
      c.beginPath(); c.arc(15, -51, 6.2, 0, Math.PI * 2); c.fillStyle = 'rgba(150,215,245,.45)'; c.fill();
      c.strokeStyle = '#7cc6e8'; c.lineWidth = 2.2; c.stroke();
      c.beginPath(); c.arc(13.5, -53, 2.2, Math.PI, Math.PI * 1.6); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1.2; c.stroke();
    }
  });
}
function drawVerano(c, p) {
  drawDuck(c, p, {
    joy: true,
    back(c) { swimRing(c, ['#2a6fdb', '#ffffff'], false); },
    waist(c) { swimRing(c, ['#2a6fdb', '#ffffff'], true); }
  });
}
function drawRosa(c, p) {
  const pinks = ['#ff8fab', '#ffb3c6'];
  drawDuck(c, p, {
    back(c) { swimRing(c, pinks, false); },
    waist(c, p) {
      swimRing(c, pinks, true);
      // flamingo head and neck rising from the ring
      c.beginPath(); c.moveTo(24, -19); c.bezierCurveTo(34, -24, 26, -36, 32, -42); c.strokeStyle = '#ff6f91'; c.lineWidth = 4.5; c.lineCap = 'round'; c.stroke();
      ell(c, 33, -43, 4, 3.4, '#ff6f91'); ell(c, 34, -44, 0.9, 0.9, '#2a1a0a');
      poly(c, [[36, -43.5], [41, -41], [36, -41]], '#fff'); poly(c, [[39.5, -42], [41, -41], [39.5, -40]], '#2a1a0a');
    },
    head(c) { ell(c, 3, -60, 3.4, 2.2, '#ff8fab', -0.4); ell(c, 7, -60, 3.4, 2.2, '#ff8fab', 0.4); ell(c, 5, -60, 1.5, 1.5, '#e05a7a'); }
  });
}
function drawPlatana(c, p) {
  drawDuck(c, p, {
    waist(c, p) { // banana skirt
      for (let k = 0; k < 7; k++) {
        const x = -20 + k * 7, sw = Math.sin(p.t * 0.15 + k) * 0.08;
        c.save(); c.translate(x, -22); c.rotate(-0.15 + k * 0.05 + sw);
        c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(5, 7, 1, 14); c.quadraticCurveTo(-2, 7, 0, 0); c.fillStyle = k % 2 ? '#ffd23f' : '#f7c62f'; c.fill();
        ell(c, 1, 14, 1, 1, '#6a4a12'); c.restore();
      }
      c.fillStyle = '#7bbf3a'; c.fillRect(-21, -24, 42, 3);
    },
    head(c, p) { // peeled banana on the head
      const sw = Math.sin(p.t * 0.1) * 0.06;
      c.save(); c.translate(7, -61); c.rotate(sw);
      [[-1, -0.9], [1, 0.9], [0, 0.15]].forEach(([s, a]) => { c.save(); c.rotate(a); c.beginPath(); c.moveTo(-3, 0); c.quadraticCurveTo(-4, 6, 0, 9); c.quadraticCurveTo(4, 6, 3, 0); c.closePath(); c.fillStyle = '#ffd23f'; c.fill(); c.restore(); });
      c.fillStyle = '#fff4d0'; c.beginPath(); c.moveTo(-3.5, 1); c.quadraticCurveTo(-4, -12, 0, -15); c.quadraticCurveTo(4, -12, 3.5, 1); c.closePath(); c.fill();
      ell(c, 0, -14, 1.6, 1.4, '#e8d7a0');
      c.restore();
    }
  });
}
function drawMi(c, p) {
  drawDuck(c, p, {
    waist(c) { // watermelon pouch on a strap
      c.beginPath(); c.moveTo(-23, -26); c.quadraticCurveTo(0, -18, 22, -24); c.strokeStyle = '#2f7d32'; c.lineWidth = 2.2; c.stroke();
      c.save(); c.translate(13, -18);
      c.beginPath(); c.arc(0, 0, 9, 0, Math.PI); c.closePath(); c.fillStyle = '#2f9e44'; c.fill();
      c.beginPath(); c.arc(0, 0, 7, 0, Math.PI); c.closePath(); c.fillStyle = '#f9fbe7'; c.fill();
      c.beginPath(); c.arc(0, 0, 6, 0, Math.PI); c.closePath(); c.fillStyle = '#ef4b5c'; c.fill();
      [[-3, 2], [0, 3.5], [3, 2]].forEach(([x, y]) => ell(c, x, y, 0.8, 1.2, '#1b1b1b'));
      c.restore();
    },
    head(c) { // watermelon sunglasses
      line(c, -6, -52, 9, -53, '#2f9e44', 2.2);
      c.save(); c.translate(15, -52);
      c.beginPath(); c.arc(0, -2, 7, 0, Math.PI); c.closePath(); c.fillStyle = '#2f9e44'; c.fill();
      c.beginPath(); c.arc(0, -2, 5.4, 0, Math.PI); c.closePath(); c.fillStyle = '#ef4b5c'; c.fill();
      [[-2.5, 0], [0.5, 1.6], [2.8, -0.2]].forEach(([x, y]) => ell(c, x, y, 0.7, 1.1, '#1b1b1b'));
      line(c, -2, -1.5, 2, -1.5, 'rgba(255,255,255,.5)', 1);
      c.restore();
    }
  });
}

const duckAtk = () => ({ fwd: A(32, -30, 42, 32, 7, 5, 0.11, 38, 4, 4, 10), side: A(40, -30, 52, 34, 9, 6, 0.125, 33, 7, 5, 14), up: A(4, -76, 50, 34, 7, 6, 0.11, 87, 5, 4, 11), down: A(2, -2, 44, 30, 9, 5, 0.1, -72, 6, 5, 13, true) });
const duckBase = (o) => Object.assign({ w: 54, h: 64, weight: 1.05, speed: 4.9, airSpeed: 4.8, jump: 13.2, airJumps: 2, fall: 0.58, jabName: 'Wing Slap', sideName: 'Duckling Dash', stats: { power: 3, speed: 3, weight: 3 }, atk: duckAtk() }, o);
const SECRET_CHARS = [
  {
    id: 'waddles', name: 'Waddles', tag: 'Tall penguin with coffee and a mackerel', color: '#1c1f26', accent: '#3b82f6', draw: drawWaddles,
    w: 44, h: 78, weight: 1.1, speed: 4.8, airSpeed: 4.6, jump: 13.2, airJumps: 1, fall: 0.64,
    special: 'mackerel', upSpecial: 'spring', specialName: 'Mackerel Toss', upName: 'Caffeine Rocket', upDesc: 'One sip and he blasts upward', jabName: 'Mug Bash', sideName: 'Coffee Swing',
    stats: { power: 3, speed: 3, weight: 3 }, lock: { key: 'waddles', text: 'Win a match as a penguin' },
    atk: { fwd: A(32, -42, 44, 36, 8, 5, 0.12, 38, 5, 4, 12), side: A(40, -42, 52, 38, 10, 6, 0.13, 32, 8, 5, 15), up: A(4, -92, 54, 36, 8, 6, 0.11, 86, 5, 5, 12), down: A(2, -4, 44, 30, 9, 5, 0.1, -72, 7, 5, 14, true) }
  },
  duckBase({
    id: 'pato', name: 'Pato', tag: 'Goggles on, ready to dive', color: '#e0b93a', accent: '#7cc6e8', draw: drawPato,
    special: 'dive', upSpecial: 'bubble', specialName: 'Goggle Dive', upName: 'Snorkel Bubble', lock: { key: 'pato', text: 'Finish 5 matches' }
  }),
  duckBase({
    id: 'verano', name: 'Verano', tag: 'Forever on summer holiday', color: '#2a6fdb', accent: '#ffd23f', draw: drawVerano,
    special: 'ringtoss', upSpecial: 'spring', specialName: 'Swim Ring Boomerang', upName: 'Belly Flop Bounce', upDesc: 'Big bouncy jump', lock: { key: 'verano', text: 'Win a match on Seahorse Reef' }
  }),
  duckBase({
    id: 'rosa', name: 'Rosa', tag: 'Flamingo float fan', color: '#ff6f91', accent: '#ff8fab', draw: drawRosa,
    special: 'flamingo', upSpecial: 'twister', specialName: 'Flamingo Twirl', upName: 'Flamingo Spin', upDesc: 'Spinning lift that hits all around', lock: { key: 'rosa', text: 'Get 10 KOs in total' }
  }),
  duckBase({
    id: 'platana', name: 'Platana', tag: 'Banana fashion icon', color: '#d4a017', accent: '#7bbf3a', draw: drawPlatana,
    special: 'bananarang', upSpecial: 'vine', specialName: 'Bananarang', upName: 'Banana Swing', upDesc: 'Swing up on a banana vine', lock: { key: 'platana', text: 'Win a match as OWA' }
  }),
  duckBase({
    id: 'mi', name: 'Mi', tag: 'Too cool, extra juicy', color: '#2f9e44', accent: '#ef4b5c', draw: drawMi,
    special: 'seeds', upSpecial: 'leap', specialName: 'Seed Spitter', upName: 'Melon Hop', upDesc: 'A juicy high hop', lock: { key: 'mi', text: 'Unlock the other four ducklings' }
  })
];
const DUCK_SKINS = [['Classic', 'none', '#fde68a'], ['Mint', 'hue-rotate(80deg)', '#b7ecc4'], ['Peach', 'hue-rotate(-22deg) saturate(.85) brightness(1.06)', '#ffc4a3'], ['Lilac', 'hue-rotate(220deg) saturate(.8)', '#d8c8f0']];
const SECRET_SKINS = { waddles: [['Classic', 'none'], ['Emperor', 'sepia(.5) saturate(2) hue-rotate(-10deg)'], ['Arctic', 'invert(.9) hue-rotate(180deg)'], ['Barista', 'hue-rotate(160deg)']] };
SECRET_CHARS.forEach(c => { c.skins = (SECRET_SKINS[c.id] || DUCK_SKINS).map(([name, f, dot]) => ({ name, f, dot })); });
CHARS.push(...SECRET_CHARS);
// Mickey is mostly black, which hides colour shifts; show his skins on his red shorts colour
CHARS.find(c => c.id === 'mickey').dotColor = '#e63946';
