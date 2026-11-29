// ===== Victory screen: drawing and hooks =====
const V_IN_END = 60; // the entrance runs this long, then the victory pose loops
{
  const st = document.createElement('style');
  // "#results #winStage" so the small-portrait rule "#results canvas" in index.html can't shrink the full-screen canvas
  st.textContent = `#results #winStage{position:absolute;inset:0;width:100%;height:100%;z-index:0;cursor:pointer}
#results.victory{background:none;justify-content:flex-end;padding-right:4vw}
#results.victory .box{position:relative;z-index:1;max-width:min(440px,36vw);animation:vPanel .45s cubic-bezier(.2,1.4,.4,1) both}
#results.victory #winCanvas,#results.victory #winText{display:none}
#results.vIntro .box{display:none}
@keyframes vPanel{from{transform:translateX(70px);opacity:0}to{transform:none;opacity:1}}
@media (max-aspect-ratio:6/5){#results.victory{justify-content:center;align-items:flex-end;padding:0 3vw 3vh}#results.victory .box{max-width:94vw;max-height:46vh;overflow:hidden}}`;
  document.head.appendChild(st);
}

function vicStart(g) {
  const r = $('results');
  if (!VIC.cv) { VIC.cv = document.createElement('canvas'); VIC.cv.id = 'winStage'; r.prepend(VIC.cv); VIC.cv.onclick = vicReveal; }
  VIC.run = (VIC.run || 0) + 1; const run = VIC.run;
  Object.assign(VIC, { on: true, t: 0, w: g.winner, losers: g.fighters.filter(f => f !== g.winner), rain: [], shown: false, last: performance.now() });
  r.classList.add('victory', 'vIntro');
  vicDraw();
  requestAnimationFrame(now => vicLoop(now, run));
}
function vicReveal() { if (VIC.shown) return; VIC.shown = true; $('results').classList.remove('vIntro'); }
function vicStop() { VIC.on = false; $('results').classList.remove('victory', 'vIntro'); }

function vicTick() {
  const t = ++VIC.t, V = victoryOf(VIC.w.def), d = VIC.w.def, W = innerWidth;
  if (t === V_IN_END + 2) { (EMOTE_SND[V.snd] || EMOTE_SND.wave)(emotePitch(d)); noise(1.4, 0.04, 1800); } // crowd cheer
  if (V.heavy && t === 26) shakeV = 18;
  if (t === V_INTRO) vicReveal();
  if (t > 20 && t % 4 === 0 && VIC.rain.length < 70) {
    const emo = Math.random() < 0.55;
    VIC.rain.push({ x: Math.random() * W, y: -30, vx: Math.random() - 0.5, vy: 2 + Math.random() * 3, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.15,
      e: emo ? V.rain[Math.floor(Math.random() * V.rain.length)] : null, s: emo ? 22 + Math.random() * 22 : 8 + Math.random() * 6, col: Math.random() < 0.5 ? d.accent : '#fff6e6' });
  }
  const H = innerHeight;
  VIC.rain = VIC.rain.filter(p => { p.x += p.vx + Math.sin((t + p.s * 9) * 0.05) * 0.6; p.y += p.vy; p.r += p.vr; return p.y < H + 40; });
  if (shakeV > 0) shakeV *= 0.85;
}
let shakeV = 0;

function vicLoop(now, run) {
  if (!VIC.on || run !== VIC.run) return;
  if (scr !== 'results') { vicStop(); return; }
  const n = Math.min(4, Math.floor((now - VIC.last) / (1000 / 60)));
  if (n > 0) { VIC.last += n * 1000 / 60; for (let i = 0; i < n; i++) vicTick(); }
  if (now - VIC.last > 200) VIC.last = now;
  if (n > 0 || VIC.dirty) { VIC.dirty = false; vicDraw(); } // nothing moved since the last picture: don't draw it again (fast screens)
  requestAnimationFrame(now2 => vicLoop(now2, run));
}
addEventListener('resize', () => { VIC.dirty = true; });

// the winner's pose at time t: movement plus an attack pose now and then
function vicPose(V, t, h) {
  const m = t < V_IN_END ? VMOVE[V.in](t, h) : VMOVE[V.loop](t - V_IN_END, h);
  let atk = null, atkT = 0;
  const hit = (V.hit || []).find(([f]) => t >= f && t < f + 22);
  if (hit) { atk = hit[1]; atkT = t - hit[0]; }
  else if (t >= V_IN_END && V.beat && V.beat[0] && V.beat[1]) { const lt = (t - V_IN_END) % V.beat[0]; if (lt < 22) { atk = V.beat[1]; atkT = lt; } }
  return [m || {}, { t, run: !!(m && m.run), air: !!(m && m.air), atk, atkT, actT: atkT, hurt: false }];
}
// Skins use a canvas filter, which gets slow on a big picture. The fighter is drawn into its own picture at the size it
// shows on screen (never bigger than V_MAX pixels) and the filter goes on in one go; the clapping fighters behind are
// dimmed with a dark wash over that picture instead of a second filter.
const V_SPR = document.createElement('canvas'), V_SX = V_SPR.getContext('2d'), V_MAX = 1600;
function vicSprite(c, d, p, flt, dim) {
  const m = c.getTransform(), bx = d.h * 1.2 + 30, top = d.h * 1.6 + 30, bot = d.h * 0.4 + 12;
  const s = Math.min(Math.max(0.5, Math.hypot(m.a, m.b), Math.hypot(m.c, m.d)), V_MAX / (bx * 2), V_MAX / (top + bot));
  const w = Math.ceil(bx * 2 * s), hh = Math.ceil((top + bot) * s);
  if (V_SPR.width < w) V_SPR.width = w; if (V_SPR.height < hh) V_SPR.height = hh;
  V_SX.setTransform(1, 0, 0, 1, 0, 0); V_SX.clearRect(0, 0, w, hh); V_SX.filter = 'none'; V_SX.globalAlpha = 1;
  V_SX.setTransform(s, 0, 0, s, bx * s, top * s);
  p.mirror = m.a * m.d - m.b * m.c < 0; // drawings with writing on them (Hope) need to know the picture gets flipped
  d.draw(V_SX, p);
  if (dim) { V_SX.setTransform(1, 0, 0, 1, 0, 0); V_SX.globalCompositeOperation = 'source-atop'; V_SX.fillStyle = 'rgba(16,20,44,.42)'; V_SX.fillRect(0, 0, w, hh); V_SX.globalCompositeOperation = 'source-over'; }
  c.filter = flt || 'none'; c.drawImage(V_SPR, 0, 0, w, hh, -bx, -top, bx * 2, top + bot); c.filter = 'none';
}
function vicFighter(c, f, x, y, S, m, p, dim) {
  const d = f.def;
  c.save(); c.translate(x + (m.x || 0) * S, y + (m.y || 0) * S);
  if (m.rot) { c.translate(0, -d.h * S / 2); c.rotate(m.rot); c.translate(0, d.h * S / 2); }
  const sx = m.sx === undefined ? 1 : m.sx;
  c.scale(S * (Math.abs(sx) < 0.05 ? 0.05 : sx), S * (m.sy === undefined ? 1 : m.sy));
  c.globalAlpha *= m.alpha === undefined ? 1 : m.alpha;
  const sk = d.skins[f.skin] ? d.skins[f.skin].f : 'none', flt = sk && sk !== 'none' ? sk : '';
  try { if (flt || dim) vicSprite(c, d, p, flt, dim); else d.draw(c, p); } catch (e) { }
  c.restore();
}
// falling emoji are drawn once per size into a little picture and reused (drawing emoji text every frame is slow)
const V_EMO = {};
function vicEmoji(e, size) {
  const s = Math.max(12, Math.round(size / 6) * 6), key = e + '|' + s;
  if (V_EMO[key]) return V_EMO[key];
  const cv2 = document.createElement('canvas'), px = Math.ceil(s * 1.5) * 2;
  cv2.width = cv2.height = px;
  const g = cv2.getContext('2d'); g.scale(2, 2);
  g.font = `${s}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(e, px / 4, px / 4);
  return (V_EMO[key] = cv2);
}
function vicWrap(c, text, maxW) {
  const out = []; let line = '';
  for (const w of text.split(' ')) { const tryL = line ? line + ' ' + w : w; if (c.measureText(tryL).width > maxW && line) { out.push(line); line = w; } else line = tryL; }
  if (line) out.push(line); return out;
}

function vicDraw() {
  const cv = VIC.cv, dpr = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const c = cv.getContext('2d'), f = VIC.w, d = f.def, V = victoryOf(d), t = VIC.t;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const wide = W > H * 1.2, wx = W * (wide ? 0.33 : 0.5), wy = H * (wide ? 0.82 : 0.5);
  const S = Math.min(H * (wide ? 0.4 : 0.26), W * 0.3) / d.h, hp = d.h * S;
  if (shakeV > 0.5) c.translate((Math.random() - 0.5) * shakeV, (Math.random() - 0.5) * shakeV);
  // backdrop: fighter colour into night, turning light rays
  const bg = c.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, d.color); bg.addColorStop(1, '#1d2340');
  c.fillStyle = bg; c.fillRect(-20, -20, W + 40, H + 40);
  c.save(); c.translate(wx, wy - hp * 0.6); c.rotate(t * 0.004); c.fillStyle = d.accent; c.globalAlpha = 0.14;
  const R = Math.hypot(W, H);
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R, a, a + Math.PI / 16); c.fill(); }
  c.restore();
  // giant faded name behind everything
  c.save(); c.globalAlpha = 0.09; c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = `${Math.round(H * 0.34)}px ${V_FONT}`; c.fillText(d.name.toUpperCase(), wx + Math.sin(t * 0.01) * 20, H * 0.45); c.restore();
  // stage floor and spotlight
  c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(wx, wy + 6, hp * 1.5, hp * 0.22, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = 'rgba(255,246,230,.16)'; c.beginPath(); c.ellipse(wx, wy + 2, hp * 1.05, hp * 0.14, 0, 0, Math.PI * 2); c.fill();
  c.save(); c.globalAlpha = 0.16; c.fillStyle = '#fff6e6';
  c.beginPath(); c.moveTo(wx - hp * 0.15, -10); c.lineTo(wx + hp * 0.15, -10); c.lineTo(wx + hp * 1.05, wy); c.lineTo(wx - hp * 1.05, wy); c.fill(); c.restore();
  // the others clap in the background, a little dimmed
  VIC.losers.forEach((l, i) => {
    const LS = Math.min(H * (wide ? 0.19 : 0.13), W * 0.15) / l.def.h, side = wide ? -1 : (i % 2 ? 1 : -1);
    const lx = wx + side * (hp * 1.2 + (wide ? i : Math.floor(i / 2)) * H * 0.17 + H * 0.12), ly = wy - H * 0.05;
    const clap = Math.floor((t + i * 7) / 9) % 2;
    c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(lx, ly + 3, l.def.w * LS * 0.6, 8, 0, 0, Math.PI * 2); c.fill();
    vicFighter(c, l, lx, ly, LS, { y: clap ? -2 : 0, sx: lx > wx ? -1 : 1 }, { t, atk: clap ? 'fwd' : null, atkT: 3, actT: 3, hurt: false }, true);
  });
  // the winner, with any effect
  const fx = VFX[V.fx] || VFX.none;
  c.save(); fx(c, t, wx, wy, S, hp, d); c.restore();
  if (V.fx === 'afterimage') for (let k = 3; k >= 1; k--) { const [m, p] = vicPose(V, Math.max(0, t - k * 4), d.h); c.save(); c.globalAlpha = 0.18 * (4 - k) / 3; vicFighter(c, f, wx, wy, S, m, p); c.restore(); }
  const [m, p] = vicPose(V, t, d.h);
  vicFighter(c, f, wx, wy, S, m, p);
  // falling confetti and the fighter's own things
  c.save(); c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const q of VIC.rain) {
    c.save(); c.translate(q.x, q.y); c.rotate(q.r);
    if (q.e) { const im = vicEmoji(q.e, q.s), d2 = im.width / 2; c.drawImage(im, -d2 / 2, -d2 / 2, d2, d2); }
    else { c.fillStyle = q.col; c.fillRect(-q.s / 2, -q.s / 4, q.s, q.s / 2); }
    c.restore();
  }
  c.restore();
  // banner: THE WINNER IS … NAME
  if (t >= 50) {
    const k = vEase((t - 50) / 12), bx = wx, by = H * (wide ? 0.2 : 0.12);
    const name = d.name.toUpperCase(), size = Math.min(H * 0.13, (wide ? W * 0.55 : W * 0.9) / Math.max(4, name.length * 0.62));
    c.save(); c.translate(bx, by); c.scale(1 + (1 - k) * 2.2, 1 + (1 - k) * 2.2); c.globalAlpha = k;
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.font = `bold ${Math.round(size * 0.26)}px Bahnschrift, "Trebuchet MS", sans-serif`; c.fillStyle = '#f4b41a';
    const who = f.brain ? 'CPU' : f.tag ? f.tag.toUpperCase() : 'PLAYER ' + (f.idx + 1);
    c.fillText(`THE WINNER IS ${who}`, 0, -size * 0.78);
    c.font = `${Math.round(size)}px ${V_FONT}`;
    c.lineWidth = size * 0.14; c.strokeStyle = '#1d2340'; c.strokeText(name, 0, 0);
    c.fillStyle = '#fff6e6'; c.fillText(name, 0, 0);
    c.restore();
  }
  // their victory line in a speech bubble
  if (t >= 92) {
    const a = Math.min(1, (t - 92) / 12), fs = Math.max(14, Math.round(H * 0.026));
    c.save(); c.globalAlpha = a; c.font = `italic bold ${fs}px Bahnschrift, "Trebuchet MS", sans-serif`;
    const lines = vicWrap(c, V.quote, Math.min(W * 0.26, 340)), bw = Math.max(...lines.map(l => c.measureText(l).width)) + fs * 1.6, bh = lines.length * fs * 1.3 + fs;
    let qx = wx + hp * 0.45, qy = wy - hp - bh - 24 + (1 - a) * 10;
    if (qy < H * 0.3) qy = H * 0.3;
    if (qx + bw > W - 10) qx = W - 10 - bw;
    c.fillStyle = '#fff6e6'; c.strokeStyle = '#1d2340'; c.lineWidth = 3;
    c.beginPath(); c.roundRect(qx, qy, bw, bh, 16); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(qx + 22, qy + bh - 1); c.lineTo(qx + 10, qy + bh + 16); c.lineTo(qx + 40, qy + bh - 1); c.fill();
    c.beginPath(); c.moveTo(qx + 22, qy + bh); c.lineTo(qx + 10, qy + bh + 16); c.lineTo(qx + 40, qy + bh); c.stroke();
    c.fillStyle = '#1d2340'; c.textAlign = 'left'; c.textBaseline = 'top';
    lines.forEach((l, i) => c.fillText(l, qx + fs * 0.8, qy + fs * 0.5 + i * fs * 1.3));
    c.restore();
  }
  if (t < 12) { c.fillStyle = `rgba(255,255,255,${1 - t / 12})`; c.fillRect(-20, -20, W + 40, H + 40); }
}

// ----- hooks -----
{
  const base = showResults;
  showResults = function () { base(); vicStart(game); };
}
{ // any key during the celebration just brings in the results panel
  const base = onMenuKey;
  onMenuKey = function (code) { if (scr === 'results' && VIC.on && !VIC.shown) { vicReveal(); return; } base(code); };
}
{
  const base = pollPad;
  pollPad = function () {
    base();
    if (scr === 'results' && VIC.on && !VIC.shown && [0, 1].some(p => PAD.use[p] && ['atk', 'spc', 'jump', 'plus'].some(k => padEdge(k, p)))) vicReveal();
  };
}
