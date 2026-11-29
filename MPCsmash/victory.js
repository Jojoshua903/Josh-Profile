// ===== Victory screen: the winner gets a spotlight and their own celebration, the others clap behind =====
// Each fighter's celebration (VICTORY in victory2.js) mixes an entrance, a looping victory pose,
// attack poses at set moments, a shower of their own things, an extra effect and a quote.
const VIC = { on: false, t: 0, w: null, losers: [], rain: [], cv: null, last: 0, shown: false };
const V_INTRO = 100; // frames until the stats panel slides in

// ----- movements: return an offset in the fighter's own units (h = fighter height) -----
const ease = x => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
const VMOVE = {
  stand: () => ({}),
  dropIn: (t, h) => { const k = Math.min(1, t / 26); return t < 26 ? { y: -h * 5 * (1 - k * k), air: true } : { sy: 1 - 0.28 * Math.max(0, 1 - (t - 26) / 10), sx: 1 + 0.2 * Math.max(0, 1 - (t - 26) / 10) }; },
  slideIn: (t, h) => ({ x: -h * 4 * (1 - ease(t / 34)), run: t < 34 }),
  rollIn: (t, h) => ({ x: -h * 5 * (1 - ease(t / 40)), rot: t < 40 ? -(1 - ease(t / 40)) * 14 : 0 }),
  riseUp: (t, h) => ({ y: h * 1.4 * (1 - ease(t / 40)) }),
  flipIn: (t, h) => { const k = Math.min(1, t / 40); return { y: -Math.sin(k * Math.PI) * h * 1.6, rot: k * Math.PI * 2, air: k < 1 }; },
  spinIn: (t, h) => { const k = Math.min(1, t / 46); return { sx: Math.cos(k * Math.PI * 6), y: -Math.sin(k * Math.PI) * h * 0.5 }; },
  zipIn: (t, h) => ({ x: t < 14 ? h * 8 * (1 - t / 14) : t < 22 ? -h * 0.15 * Math.sin((t - 14) * 1.5) : 0, run: t < 14 }),
  beamIn: (t, h) => ({ y: -h * 3 * (1 - ease(t / 50)), air: t < 50, alpha: Math.min(1, t / 30) }),
  poofIn: (t) => ({ alpha: t < 12 ? 0 : 1, sx: t < 18 ? 1.3 - (t - 12) * 0.05 : 1 }),
  stretchIn: (t, h) => ({ sy: t < 30 ? 0.3 + ease(t / 30) * 0.7 + Math.sin(t * 0.5) * 0.08 * (1 - t / 30) : 1 }),
  wobbleIn: (t, h) => ({ y: -h * 3 * (1 - ease(t / 30)), rot: Math.sin(t * 0.35) * 0.3 * Math.max(0, 1 - t / 70) }),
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
  afterimage() { } // handled by the winner drawing (ghost copies)
};
const V_FONT = '"Cooper Black","Rockwell Extra Bold","Arial Rounded MT Bold",Georgia,serif';
