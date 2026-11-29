// ===== Victory screen: the winner gets a spotlight and their own celebration, the others clap behind =====
// Each fighter's celebration (VICTORY in victory2.js) mixes an entrance, a looping victory pose,
// attack poses at set moments, a shower of their own things, an extra effect and a quote.
const VIC = { on: false, t: 0, w: null, losers: [], rain: [], cv: null, last: 0, shown: false };
const V_INTRO = 100; // frames until the stats panel slides in

// ----- movements: return an offset in the fighter's own units (h = fighter height) -----
const vEase = x => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
const VMOVE = {
  stand: () => ({}),
  dropIn: (t, h) => { const k = Math.min(1, t / 26); return t < 26 ? { y: -h * 5 * (1 - k * k), air: true } : { sy: 1 - 0.28 * Math.max(0, 1 - (t - 26) / 10), sx: 1 + 0.2 * Math.max(0, 1 - (t - 26) / 10) }; },
  slideIn: (t, h) => ({ x: -h * 4 * (1 - vEase(t / 34)), run: t < 34 }),
  rollIn: (t, h) => ({ x: -h * 5 * (1 - vEase(t / 40)), rot: t < 40 ? -(1 - vEase(t / 40)) * 14 : 0 }),
  riseUp: (t, h) => ({ y: h * 1.4 * (1 - vEase(t / 40)) }),
  flipIn: (t, h) => { const k = Math.min(1, t / 40); return { y: -Math.sin(k * Math.PI) * h * 1.6, rot: k * Math.PI * 2, air: k < 1 }; },
  spinIn: (t, h) => { const k = Math.min(1, t / 46); return { sx: Math.cos(k * Math.PI * 6), y: -Math.sin(k * Math.PI) * h * 0.5 }; },
  zipIn: (t, h) => ({ x: t < 14 ? h * 8 * (1 - t / 14) : t < 22 ? -h * 0.15 * Math.sin((t - 14) * 1.5) : 0, run: t < 14 }),
  beamIn: (t, h) => ({ y: -h * 3 * (1 - vEase(t / 50)), air: t < 50, alpha: Math.min(1, t / 30) }),
  poofIn: (t) => ({ alpha: t < 12 ? 0 : 1, sx: t < 18 ? 1.3 - (t - 12) * 0.05 : 1 }),
  stretchIn: (t, h) => ({ sy: t < 30 ? 0.3 + vEase(t / 30) * 0.7 + Math.sin(t * 0.5) * 0.08 * (1 - t / 30) : 1 }),
  wobbleIn: (t, h) => ({ y: -h * 3 * (1 - vEase(t / 30)), rot: Math.sin(t * 0.35) * 0.3 * Math.max(0, 1 - t / 70) }),
  // loops (t starts again at 0 after the entrance)
  hop: (t, h) => ({ y: -Math.abs(Math.sin(t * 0.12)) * h * 0.35, air: Math.abs(Math.sin(t * 0.12)) > 0.2 }),
  bigHop: (t, h) => { const k = (t % 70) / 70; return k < 0.45 ? { y: -Math.sin(k / 0.45 * Math.PI) * h * 1.1, air: true, rot: k / 0.45 * Math.PI * 2 } : {}; },
  bob: (t, h) => ({ y: Math.sin(t * 0.06) * h * 0.06 }),
  float: (t, h) => ({ y: -h * 0.3 + Math.sin(t * 0.05) * h * 0.12, rot: Math.sin(t * 0.04) * 0.08, air: true }),
  sway: (t) => ({ rot: Math.sin(t * 0.08) * 0.14 }),
  flex: (t) => { const k = Math.max(0, Math.sin(t * 0.1)); return { sx: 1 + k * 0.1, sy: 1 - k * 0.06 }; },
  spin: (t) => ({ sx: Math.cos(t * 0.15) }),
  shake: (t) => ({ x: Math.sin(t * 2.1) * 2 * (Math.floor(t / 40) % 2) }),
  bow: (t) => { const k = (t % 120) / 120; return { rot: k < 0.5 ? Math.sin(k * 2 * Math.PI) * 0.45 : 0 }; },
  moonwalk: (t, h) => ({ x: Math.sin(t * 0.03) * h * 0.8, run: true }),
  tilt: (t) => ({ rot: Math.sin(t * 0.05) * 0.06, sx: 1 + Math.sin(t * 0.1) * 0.03 }),
  wobble: (t) => ({ rot: Math.sin(t * 0.09) * 0.12 + Math.sin(t * 0.23) * 0.04 }),
  stretch: (t) => ({ sy: 1 + Math.max(0, Math.sin(t * 0.07)) * 0.3, sx: 1 - Math.max(0, Math.sin(t * 0.07)) * 0.1 }),
  snooze: (t, h) => ({ rot: Math.sin(t * 0.03) * 0.08 + 0.12, y: Math.sin(t * 0.03) * h * 0.03 }),
  kick: (t, h) => ({ y: -Math.abs(Math.sin(t * 0.09)) * h * 0.15 })
};

// ----- extra effects, drawn around the winner (wx, wy = feet, S = scale, h = height in screen px) -----
const VFX = {
  none() { },
  spot(c, t, wx, wy, S, h, d) { // a second coloured spotlight
    c.save(); c.globalAlpha = 0.25 + Math.sin(t * 0.1) * 0.08; c.fillStyle = d.accent;
    c.beginPath(); c.moveTo(wx - h * 0.2, -10); c.lineTo(wx + h * 0.2, -10); c.lineTo(wx + h * 0.9, wy + 10); c.lineTo(wx - h * 0.9, wy + 10); c.fill(); c.restore();
  },
  rings(c, t, wx, wy, S, h, d) {
    for (let i = 0; i < 3; i++) { const k = ((t + i * 30) % 90) / 90; c.globalAlpha = (1 - k) * 0.6; c.strokeStyle = d.accent; c.lineWidth = 6; c.beginPath(); c.ellipse(wx, wy, h * (0.3 + k * 1.4), h * (0.08 + k * 0.35), 0, 0, Math.PI * 2); c.stroke(); }
    c.globalAlpha = 1;
  },
  aura(c, t, wx, wy, S, h, d) {
    const g = c.createRadialGradient(wx, wy - h / 2, h * 0.1, wx, wy - h / 2, h * (0.9 + Math.sin(t * 0.2) * 0.08));
    g.addColorStop(0, d.accent + 'aa'); g.addColorStop(1, d.accent + '00'); c.fillStyle = g; c.fillRect(wx - h * 1.2, wy - h * 1.7, h * 2.4, h * 2.2);
  },
  beam(c, t, wx, wy, S, h) { // flying saucer up top
    const y0 = wy - h * 3.3;
    c.save(); c.globalAlpha = 0.28; c.fillStyle = '#b8f25c'; c.beginPath(); c.moveTo(wx - h * 0.25, y0); c.lineTo(wx + h * 0.25, y0); c.lineTo(wx + h * 0.8, wy); c.lineTo(wx - h * 0.8, wy); c.fill(); c.restore();
    c.fillStyle = '#9aa3b5'; c.beginPath(); c.ellipse(wx, y0, h * 0.7, h * 0.16, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(184,242,92,.8)'; c.beginPath(); c.ellipse(wx, y0 - h * 0.1, h * 0.3, h * 0.2, 0, Math.PI, 0); c.fill();
    for (let i = 0; i < 5; i++) { c.fillStyle = (Math.floor(t / 6) + i) % 2 ? '#ffd23f' : '#ff595e'; c.beginPath(); c.arc(wx + (i - 2) * h * 0.25, y0 + h * 0.04, h * 0.04, 0, Math.PI * 2); c.fill(); }
  },
  fireworks(c, t, wx, wy, S, h, d) {
    for (let i = 0; i < 3; i++) {
      const k = ((t + i * 37) % 80) / 80, fx = wx + (i - 1) * h * 1.6, fy = wy - h * (2 + i % 2 * 0.6);
      if (k < 0.3) { c.fillStyle = '#fff'; c.beginPath(); c.arc(fx, wy - (wy - fy) * k / 0.3, 4, 0, Math.PI * 2); c.fill(); continue; }
      const r = (k - 0.3) / 0.7; c.globalAlpha = 1 - r;
      for (let j = 0; j < 12; j++) { const a = j / 12 * Math.PI * 2; c.fillStyle = j % 2 ? d.accent : d.color === '#111111' ? '#fff' : d.color; c.beginPath(); c.arc(fx + Math.cos(a) * r * h * 0.7, fy + Math.sin(a) * r * h * 0.7 + r * r * 20, 5 * (1 - r) + 1, 0, Math.PI * 2); c.fill(); }
      c.globalAlpha = 1;
    }
  },
  trophy(c, t, wx, wy, S, h) { // a trophy held up overhead
    const x = wx, y = wy - h * 1.35 + Math.sin(t * 0.1) * 4, s = h * 0.32;
    c.fillStyle = '#f4b41a'; c.strokeStyle = '#1d2340'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(x - s * 0.5, y - s); c.lineTo(x + s * 0.5, y - s); c.quadraticCurveTo(x + s * 0.45, y - s * 0.2, x, y - s * 0.1); c.quadraticCurveTo(x - s * 0.45, y - s * 0.2, x - s * 0.5, y - s); c.fill(); c.stroke();
    c.fillRect(x - s * 0.08, y - s * 0.12, s * 0.16, s * 0.3); c.fillRect(x - s * 0.3, y + s * 0.16, s * 0.6, s * 0.14); c.strokeRect(x - s * 0.3, y + s * 0.16, s * 0.6, s * 0.14);
    c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(x - s * 0.3, y - s * 0.9, s * 0.08, s * 0.5);
  },
  zzz(c, t, wx, wy, S, h) {
    c.fillStyle = '#5aa9d9'; c.font = `bold ${Math.round(h * 0.18)}px ${V_FONT}`;
    for (let i = 0; i < 3; i++) { const k = ((t + i * 25) % 75) / 75; c.globalAlpha = 1 - k; c.fillText('Z', wx + h * (0.4 + k * 0.5), wy - h * (1 + k * 0.9)); }
    c.globalAlpha = 1;
  },
  lightning(c, t, wx, wy, S, h, d) {
    if (t % 50 > 6) return;
    c.strokeStyle = '#fff6a0'; c.lineWidth = 5; c.beginPath(); let x = wx + h * 0.9, y = 0; c.moveTo(x, y);
    while (y < wy - h) { y += h * 0.3; x += (Math.random() - 0.5) * h * 0.5; c.lineTo(x, y); } c.stroke();
    c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(0, 0, c.canvas.width, c.canvas.height);
  },
  ball(c, t, wx, wy, S, h) { // a football kept up with little hops
    const k = (t % 40) / 40, bx = wx + h * 0.55, by = wy - h * 0.15 - Math.sin(k * Math.PI) * h * 0.9, r = h * 0.12;
    c.fillStyle = '#fff'; c.strokeStyle = '#1d2340'; c.lineWidth = 3; c.beginPath(); c.arc(bx, by, r, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = '#1d2340'; c.beginPath(); c.arc(bx, by, r * 0.38, 0, Math.PI * 2); c.fill();
  },
  steam(c, t, wx, wy, S, h) {
    for (let i = 0; i < 3; i++) { const k = ((t + i * 20) % 60) / 60; c.globalAlpha = (1 - k) * 0.6; c.fillStyle = '#ffffff'; c.beginPath(); c.arc(wx + h * 0.45 + Math.sin(k * 6 + i) * 8, wy - h * (0.8 + k * 0.6), h * 0.06 * (1 + k), 0, Math.PI * 2); c.fill(); }
    c.globalAlpha = 1;
  },
  shockwave(c, t, wx, wy, S, h) {
    const k = (t % 60) / 60; c.globalAlpha = 1 - k; c.strokeStyle = '#ffffff'; c.lineWidth = 8 * (1 - k) + 1;
    c.beginPath(); c.ellipse(wx, wy, h * 2 * k, h * 0.4 * k, 0, 0, Math.PI * 2); c.stroke(); c.globalAlpha = 1;
  },
  water(c, t, wx, wy, S, h) { // waves along the floor
    c.fillStyle = 'rgba(124,198,232,.55)'; c.beginPath(); c.moveTo(wx - h * 2, wy + 30);
    for (let x = -2; x <= 2.001; x += 0.1) c.lineTo(wx + x * h, wy - 6 + Math.sin(x * 4 + t * 0.12) * 8);
    c.lineTo(wx + h * 2, wy + 30); c.fill();
  },
  afterimage() { }, // handled by the winner drawing (ghost copies)
  smoke(c, t, wx, wy, S, h) { // Sheppard: woolly smoke puffs burst out around the feet, again and again
    for (let i = 0; i < 8; i++) {
      const k = ((t + i * 11) % 90) / 90, a = i / 8 * Math.PI * 2, r = 0.3 + k * 0.9;
      c.globalAlpha = (1 - k) * 0.7; c.fillStyle = i % 2 ? '#e8e6f0' : '#ffffff';
      c.beginPath(); c.arc(wx + Math.cos(a) * h * r, wy - h * 0.35 + Math.sin(a) * h * 0.3 * r - k * h * 0.3, h * (0.12 + k * 0.12), 0, Math.PI * 2); c.fill();
    }
    c.globalAlpha = 1;
  },
  palm(c, t, wx, wy, S, h) { // CocoDun: a palm tree swaying behind, coconuts and all
    const bx = wx - h * 1.5, sw = Math.sin(t * 0.03) * h * 0.08, tx = bx + h * 0.35 + sw, ty = wy - h * 2.4;
    c.strokeStyle = '#8a5a2b'; c.lineWidth = h * 0.12; c.lineCap = 'round';
    c.beginPath(); c.moveTo(bx, wy); c.quadraticCurveTo(bx - h * 0.1, wy - h * 1.3, tx, ty); c.stroke();
    [2.8, 3.4, 4.0, 4.7, 5.4, 6.0, 0.4].forEach((a, i) => { c.save(); c.translate(tx, ty); c.rotate(a + Math.sin(t * 0.04 + i) * 0.08); ell(c, h * 0.42, 0, h * 0.45, h * 0.09, i % 2 ? '#2e7d32' : '#43a047', 0.15); c.restore(); });
    ell(c, tx - h * 0.08, ty + h * 0.07, h * 0.07, h * 0.07, '#6d4c2f'); ell(c, tx + h * 0.07, ty + h * 0.08, h * 0.07, h * 0.07, '#5a3d24');
  },
  vines(c, t, wx, wy, S, h) { // Owa: jungle vines swinging down from the top, one with a banana
    [[-1.4, 1.6], [1.3, 1.3], [2.1, 1.9]].forEach(([o, l], i) => {
      const x0 = wx + o * h, len = h * l, sw = Math.sin(t * 0.04 + i * 2) * h * 0.25;
      c.strokeStyle = '#3f7a3a'; c.lineWidth = h * 0.04; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x0, -10); c.quadraticCurveTo(x0, len * 0.5, x0 + sw, len); c.stroke();
      for (let k = 1; k <= 5; k++) { const u = k / 6; ell(c, x0 + u * u * sw + (k % 2 ? h * 0.05 : -h * 0.05), u * len, h * 0.06, h * 0.03, '#5aa64a', k % 2 ? 0.5 : -0.5); }
      if (i === 1) { c.beginPath(); c.arc(x0 + sw, len + h * 0.08, h * 0.09, Math.PI * 1.1, Math.PI * 1.9, true); c.strokeStyle = '#ffd23f'; c.lineWidth = h * 0.05; c.stroke(); }
    });
  },
  sparkle(c, t, wx, wy, S, h, d) { // Peanut: little twinkling stars all around
    for (let i = 0; i < 10; i++) {
      const a = i * 2.39, r = h * (0.6 + (i % 3) * 0.25), x = wx + Math.cos(a) * r, y = wy - h * 0.5 + Math.sin(a) * r * 0.8;
      const k = (Math.sin(t * 0.12 + i * 1.7) + 1) / 2, s = h * 0.07 * k;
      c.globalAlpha = k; c.fillStyle = i % 2 ? '#fff6a0' : d.accent;
      c.beginPath(); c.moveTo(x, y - s * 2); c.quadraticCurveTo(x, y, x + s * 2, y); c.quadraticCurveTo(x, y, x, y + s * 2); c.quadraticCurveTo(x, y, x - s * 2, y); c.quadraticCurveTo(x, y, x, y - s * 2); c.fill();
    }
    c.globalAlpha = 1;
  },
  sandwich(c, t, wx, wy, S, h) { // SamBammerHam: a giant sandwich stacks itself up, layer by layer
    const L = [['#e9b872', 0.13], ['#7cc24a', 0.06], ['#e63946', 0.07], ['#ffd23f', 0.05], ['#f4a6a6', 0.06], ['#e9b872', 0.14]];
    const cyc = t % 240, x = wx + h * 0.95, w = h * 0.55;
    c.globalAlpha = cyc > 220 ? (240 - cyc) / 20 : 1; c.strokeStyle = '#1d2340'; c.lineWidth = 2;
    let y = wy;
    for (let i = 0; i < L.length; i++) {
      const start = i * 28; if (cyc < start) break;
      const k = Math.min(1, (cyc - start) / 20), th = h * L[i][1], bread = i === 0 || i === L.length - 1;
      c.fillStyle = L[i][0]; c.beginPath(); c.roundRect(x - w / 2, y - th - (1 - k * k) * h * 2, w, th, bread ? th * 0.45 : 3); c.fill(); c.stroke();
      y -= th;
    }
    if (cyc > 190) { line(c, x, y + h * 0.05, x, y - h * 0.12, '#c9a227', 2.5); ell(c, x, y - h * 0.12, h * 0.03, h * 0.03, '#2a9d58'); } // the toothpick on top
    c.globalAlpha = 1;
  },
  hearts(c, t, wx, wy, S, h) { // Platte Tys: little hearts like the red Ty tag float up
    for (let i = 0; i < 8; i++) {
      const k = ((t + i * 19) % 110) / 110;
      c.globalAlpha = Math.min(1, k * 5) * (1 - k);
      heart(c, wx + (i - 3.5) * h * 0.28 + Math.sin(t * 0.05 + i) * h * 0.06, wy - h * 0.2 - k * h * 1.8, h * 0.05 * (1 + k * 0.5), i % 2 ? '#d62839' : '#ff8fab');
    }
    c.globalAlpha = 1;
  },
  risingSun(c, t, wx, wy, S, h) { // Hope: a big red sun rises behind, like the flag of Japan
    const k = vEase(t / 70), x = wx, y = wy - h * 0.75 + (1 - k) * h * 1.2, r = h * 0.85;
    c.save(); c.translate(x, y); c.rotate(t * 0.002); c.globalAlpha = 0.16 * k; c.fillStyle = '#d62828';
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, h * 3, a, a + Math.PI / 32); c.fill(); }
    c.restore();
    c.globalAlpha = 0.9 * k; c.fillStyle = '#fffaf1'; c.beginPath(); c.arc(x, y, r * 1.18, 0, Math.PI * 2); c.fill();
    c.globalAlpha = k; c.fillStyle = '#d62828'; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    c.globalAlpha = 1;
  },
  moon(c, t, wx, wy, S, h) { // Griella: a crescent moon, and now and then a cow jumps over it
    const x = wx + h * 1.1, y = wy - h * 2 + Math.sin(t * 0.03) * h * 0.04, r = h * 0.5;
    const g = c.createRadialGradient(x, y, r * 0.5, x, y, r * 1.8); g.addColorStop(0, 'rgba(255,243,176,.35)'); g.addColorStop(1, 'rgba(255,243,176,0)');
    c.fillStyle = g; c.fillRect(x - r * 2, y - r * 2, r * 4, r * 4);
    c.save(); c.beginPath(); c.rect(x - r * 3, y - r * 3, r * 6, r * 6); c.arc(x + r * 0.45, y - r * 0.2, r * 0.85, 0, Math.PI * 2, true); c.clip();
    c.fillStyle = '#fff3b0'; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.restore();
    const k = (t % 150) / 150;
    if (k < 0.6) {
      const u = k / 0.6;
      c.font = `${Math.round(h * 0.22)}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('🐄', x - r * 1.6 + u * r * 3.2, y - Math.sin(u * Math.PI) * r * 1.4 + r * 0.2);
    }
  },
  flashes(c, t, wx, wy, S, h) { // Platana: camera flashes pop from the crowd, like the end of a runway
    for (let i = 0; i < 6; i++) {
      const local = (t + i * 17) % 23; if (local >= 5) continue;
      const seed = Math.floor((t + i * 17) / 23), x = wx + (((seed * 73 + i * 31) % 200) / 100 - 1) * h * 2.2, y = wy - h * 0.1 - ((seed * 41 + i * 13) % 100) / 100 * h * 1.6;
      const a = 1 - local / 5, g = c.createRadialGradient(x, y, 0, x, y, h * 0.25);
      g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(x - h * 0.25, y - h * 0.25, h * 0.5, h * 0.5);
      c.globalAlpha = a; line(c, x - h * 0.18, y, x + h * 0.18, y, '#ffffff', 2); line(c, x, y - h * 0.18, x, y + h * 0.18, '#ffffff', 2); c.globalAlpha = 1;
    }
  },
  constellation(c, t, wx, wy, S, h) { // Celeste: stars light up one by one and join into an owl-shaped constellation
    const P = [[-1.6, -2.2], [-0.9, -2.7], [-0.2, -2.45], [0.5, -2.75], [1.2, -2.3], [0.9, -1.6], [-0.6, -1.55], [-1.3, -1.7]];
    const lit = Math.min(P.length, Math.floor(t / 10)), pt = i => [wx + P[i][0] * h, wy + P[i][1] * h];
    c.strokeStyle = 'rgba(255,246,196,.55)'; c.lineWidth = 2; c.beginPath();
    for (let i = 0; i < lit; i++) { const [x, y] = pt(i); i ? c.lineTo(x, y) : c.moveTo(x, y); }
    if (lit === P.length) c.closePath();
    c.stroke();
    for (let i = 0; i < lit; i++) {
      const [x, y] = pt(i), k = 0.6 + 0.4 * Math.sin(t * 0.15 + i * 1.3);
      c.globalAlpha = k; celStar(c, x, y, h * 0.06, i % 3 ? '#ffd23f' : '#ffffff', t * 0.02 + i);
    }
    c.globalAlpha = 1;
  }
};
const V_FONT = '"Cooper Black","Rockwell Extra Bold","Arial Rounded MT Bold",Georgia,serif';
