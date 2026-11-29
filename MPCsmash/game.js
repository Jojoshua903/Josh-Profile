// ===== Canvas & input =====
const cv = document.getElementById('game'), cx = cv.getContext('2d', { alpha: false });
let DPR = 1, SC = 1, OX = 0, OY = 0;
// Sharpness steps: canvas pixels per screen pixel. A Retina screen used to get 2 (four times the pixels of 1).
// During a fight the game drops a step when frames come in late and climbs back once it runs smoothly again.
const QUALITY = [1.5, 1.25, 1, 0.85, 0.7];
const QKEY = 'mpc_quality';
let qLevel = Math.max(0, Math.min(QUALITY.length - 1, +localStorage.getItem(QKEY) || 0));
const qScale = l => Math.min(window.devicePixelRatio || 1, QUALITY[l]);
let needDraw = true; // resizing wipes the canvas, so the next frame must always draw
function resize() {
  DPR = qScale(qLevel);
  cv.width = Math.round(innerWidth * DPR); cv.height = Math.round(innerHeight * DPR);
  SC = Math.min(cv.width / W, cv.height / H); OX = (cv.width - W * SC) / 2; OY = (cv.height - H * SC) / 2;
  needDraw = true;
}
addEventListener('resize', resize); resize();
function setQuality(l) {
  l = Math.max(0, Math.min(QUALITY.length - 1, l));
  if (l === qLevel) return;
  qLevel = l; resize();
  try { localStorage.setItem(QKEY, String(l)); } catch (e) { }
}

const keys = {}, pressed = {};
const MAPS = [
  { l: ['KeyA'], r: ['KeyD'], u: ['KeyW'], d: ['KeyS'], atk: ['KeyF'], spc: ['KeyG'], smash: ['KeyC'], shield: ['KeyE'], grab: ['Space'] },
  { l: ['ArrowLeft'], r: ['ArrowRight'], u: ['ArrowUp'], d: ['ArrowDown'], atk: ['KeyK', 'Numpad1', 'Period'], spc: ['KeyL', 'Numpad2', 'Slash'], smash: ['Semicolon', 'Numpad3', 'Comma'], shield: ['ShiftRight'], grab: ['Enter', 'NumpadEnter'] }
];
const GAMEKEYS = new Set(Object.values(MAPS[0]).concat(Object.values(MAPS[1])).flat().concat(['Space']));
addEventListener('keydown', e => {
  if (e.target && /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return; // let people type in forms
  if (GAMEKEYS.has(e.code)) e.preventDefault();
  if (!keys[e.code]) pressed[e.code] = true;
  keys[e.code] = true; ac(); onMenuKey(e.code);
});
addEventListener('keyup', e => { keys[e.code] = false; });
const any = (arr, set) => arr.some(k => set[k]);
function readHuman(i) {
  const m = MAPS[i];
  return { l: any(m.l, keys), r: any(m.r, keys), u: any(m.u, keys), d: any(m.d, keys), jumpP: any(m.u, pressed), downP: any(m.d, pressed), atkP: any(m.atk, pressed), spcP: any(m.spc, pressed), smash: any(m.smash, keys), smashP: any(m.smash, pressed),
    shield: any(m.shield, keys), shieldP: any(m.shield, pressed), grabP: any(m.grab, pressed), lP: any(m.l, pressed), rP: any(m.r, pressed) };
}

// ===== Match state =====
let scr ='title', game = null;
const cfg = { mode: '2p', stocks: 3, botLevel: 1 };
const cam = { x: 640, y: 380, z: 1 };

function startMatch() {
  const [a, b] = sel.pick.map(i => CHARS[i]);
  STAGE = sizedStage(STAGES[sel.stage] || STAGES[0], cfg.stageSize);
  const f1 = new Fighter(a, 0, cfg.stocks, false, sel.skin[0]), f2 = new Fighter(b, 1, cfg.stocks, cfg.mode === 'bot', sel.skin[1]);
  if (f2.bot) f2.brain = new Bot(f2, cfg.botLevel);
  f1.tag = sel.names[0] || null; f2.tag = f2.bot ? null : sel.names[1] || null;
  game = { fighters: [f1, f2], count: 200, over: 0, winner: null, slowmo: 0, botLevel: cfg.botLevel, mode: cfg.mode };
  parts = []; projs = [];
  Object.assign(cam, { x: STAGE.cx, y: 380, z: 1 });
  Music.play(sel.music === 'auto' ? STAGE_SONG[STAGE.id] : sel.music);
  show(null); scr ='fight';
}

function step() {
  frame++;
  if (scr !== 'fight' || !game) { for (const k in pressed) pressed[k] = false; parts = parts.filter(p => --p.life > 0); return; }
  const [f1, f2] = game.fighters;
  if (game.count > 0) {
    game.count--;
    if (game.count > 50 && (game.count - 50) % 50 === 0) sfx.count(false);
    if (game.count === 50) sfx.count(true);
  }
  if (game.slowmo > 0 && game.slowmo-- % 3 !== 0) return;
  const frozen = game.count > 50;
  const inputs = game.fighters.map((f, i) => frozen || game.over ? {} : (f.brain ? f.brain.think(game.fighters[1 - i]) : readHuman(i)));
  for (const k in pressed) pressed[k] = false;
  if (hitstop > 0) { hitstop--; return; }
  game.fighters.forEach((f, i) => f.update(inputs[i]));
  // melee hits
  for (const a of game.fighters) {
    if (!a.act || !a.act.box || a.dead || a.lag > 0) continue;
    const b = a.act.box(a.act.t); if (!b) continue;
    const r = boxWorld(a, b);
    for (const t of game.fighters) {
      if (t === a || t.dead || t.inv > 0 || a.act.hit.has(t) || t.grabbedBy) continue;
      if (overlap(r, t.hurtbox())) {
        a.act.hit.add(t);
        if (b.grab) { if (t.ground && !t.grabbing) a.startGrab(t); break; }
        applyHit(t, b, a, b.both ? Math.sign(t.x - a.x) || a.facing : a.facing);
        if (a.act.smash) { shake = Math.max(shake, 10 + a.act.k * 14); hitstop = Math.round(4 + a.act.k * 8); ring(t.x, t.y - t.h / 2, a.def.accent, 90); }
      }
    }
  }
  updateProjs();
  parts = parts.filter(p => { p.life--; if (p.vx !== undefined) { p.x += p.vx; p.y += p.vy; if (p.type === 'dot') { p.vy += 0.15; p.vx *= 0.96; } } return p.life > 0; });
  if (shake > 0) shake *= 0.86;
  // game over
  if (!game.over) {
    const out = game.fighters.find(f => f.stocks <= 0);
    if (out) { game.over = 1; game.winner = game.fighters.find(f => f !== out); game.slowmo = 60; recordMatch(game); }
  } else if (++game.over > 150) showResults();
}

function updateProjs() {
  const m = STAGE.main;
  for (const p of projs) {
    p.t++; p.life--;
    if (p.boom) { // boomerangs fly out, slow down, then come back to their thrower
      p.vx += p.ax;
      if (!p.turned && Math.sign(p.vx) !== p.vx0) { p.turned = true; p.hitSet.clear(); }
      if (p.turned) { p.y += ((p.owner.y - 34) - p.y) * 0.04; if (Math.abs(p.x - p.owner.x) < 28 && Math.abs(p.y - (p.owner.y - 34)) < 50) p.life = 0; }
    }
    const plants = p.type === 'peel' || p.type === 'pseed';
    if (plants && p.landed) { p.vx = p.vy = 0; }
    else { p.vy += p.g; p.x += p.vx; }
    if (p.type === 'note' || p.type === 'zzz') p.y = p.baseY + Math.sin(p.t * (p.type === 'zzz' ? 0.08 : 0.28) + p.phase) * (p.type === 'zzz' ? 10 : 16);
    else if (!p.landed) p.y += p.vy;
    if (plants && !p.landed && p.vy > 0) {
      const s = STAGE.all.find(s => p.x > s.x1 && p.x < s.x2 && p.y >= s.y - 6 && p.y - p.vy <= s.y + 2);
      if (s) { p.landed = true; p.y = s.y - (p.type === 'pseed' ? 3 : 5); p.vx = p.vy = 0; if (p.type === 'pseed') burst(p.x, s.y, '#8a5a2b', 3, 1, 2); }
    }
    if (p.roll && p.vy > 0) { // Chabwick bounces and rolls along floors
      const s = STAGE.all.find(s => p.x > s.x1 && p.x < s.x2 && p.y + p.r >= s.y && p.y + p.r - p.vy <= s.y + 2);
      if (s) { p.y = s.y - p.r; p.vy = p.vy > 3 ? -p.vy * 0.35 : 0; p.vx *= 0.985; }
    }
    let explode = false;
    if (p.type !== 'blast' && !p.landed) {
      const inMain = p.x > m.x1 && p.x < m.x2 && p.y > m.y && p.y < m.bottom;
      const onPlat = p.type === 'present' && p.vy > 0 && STAGE.all.some(s => p.x > s.x1 && p.x < s.x2 && Math.abs(p.y - s.y) < p.vy + 2);
      if (inMain || onPlat) { if (p.type === 'present') explode = true; else { burst(p.x, p.y, '#ffd23f', 5, 2, 3); p.life = 0; } }
    }
    for (const f of game.fighters) {
      if (f === p.owner || f.dead || f.inv > 0 || p.hitSet.has(f) || p.life <= 0 || f.grabbedBy || (p.trap && p.landed && !f.ground)) continue;
      const hb = f.hurtbox();
      const nx = Math.max(hb.x, Math.min(p.x, hb.x + hb.w)), ny = Math.max(hb.y, Math.min(p.y, hb.y + hb.h));
      if ((nx - p.x) ** 2 + (ny - p.y) ** 2 < p.r * p.r) {
        p.hitSet.add(f);
        applyHit(f, p, p.owner, p.type === 'blast' ? Math.sign(f.x - p.x) || 1 : Math.sign(p.vx) || p.owner.facing);
        if (p.type === 'present') explode = true; else if (!p.pierce) p.life = 0;
        if (p.type === 'pseed') { sfx.poof(); burst(p.x, p.y, '#ff8c1a', 10, 3, 3); burst(p.x, p.y, '#fff3c4', 6, 2.5, 2); ring(p.x, p.y, '#ffb347', 34); shake = Math.max(shake, 3); }
      }
    }
    if (explode) {
      p.life = 0; sfx.boom(); burst(p.x, p.y, '#e63946', 16, 5, 4); burst(p.x, p.y, '#2a9d58', 12, 5, 4); ring(p.x, p.y, '#ffd23f', 70);
      addProj({ type: 'blast', owner: p.owner, x: p.x, y: p.y, vx: 0, vy: 0, r: 62, dmg: 9, kb: 6, growth: 0.11, ang: 60, life: 6, pierce: true, hitSet: new Set(p.hitSet) });
      shake = Math.max(shake, 8);
    }
    if (p.x < -400 || p.x > 1700 || p.y > 1000) p.life = 0;
  }
  projs = projs.filter(p => p.life > 0);
}

// ===== Rendering =====
function updCam() {
  if (!game) return;
  const al = game.fighters.filter(f => !f.dead);
  let tx = STAGE.cx, ty = 380, tz = 1;
  const F = STAGE.sizeF || 1;
  if (al.length) {
    const xs = al.map(f => f.x), ys = al.map(f => f.y - f.h / 2);
    const minx = Math.min(...xs), maxx = Math.max(...xs), miny = Math.min(...ys), maxy = Math.max(...ys);
    tx = Math.max(STAGE.cx - 140 * F * F, Math.min(STAGE.cx + 140 * F * F, (minx + maxx) / 2)); ty = Math.max(260, Math.min(420, (miny + maxy) / 2));
    tz = Math.max(0.78 / Math.pow(F, 0.9), Math.min(1.12, 1 / Math.max((maxx - minx + 480) / W, (maxy - miny + 360) / H)));
  }
  cam.x += (tx - cam.x) * 0.06; cam.y += (ty - cam.y) * 0.06; cam.z += (tz - cam.z) * 0.05;
}

function render() {
  cx.setTransform(1, 0, 0, 1, 0, 0);
  cx.fillStyle = '#e7eef5'; cx.fillRect(0, 0, cv.width, cv.height);
  updCam();
  const sx = (Math.random() - 0.5) * shake, sy = (Math.random() - 0.5) * shake;
  const base = Math.max(cv.width / W, cv.height / H); // background covers the whole window
  // parallax background
  cx.setTransform(base, 0, 0, base, (cv.width - W * base) / 2, (cv.height - H * base) / 2);
  cx.translate(W / 2, H / 2); const bz = 1 + (cam.z - 1) * 0.3; cx.scale(bz, bz);
  cx.translate(-(640 + (cam.x - 640) * 0.3), -(360 + (cam.y - 380) * 0.3));
  cx.drawImage(stageBg(STAGE), -560, -200);
  STAGE.dyn(cx, frame);
  // world
  cx.setTransform(SC, 0, 0, SC, OX, OY);
  cx.translate(W / 2 + sx, H / 2 + sy); cx.scale(cam.z, cam.z); cx.translate(-cam.x, -cam.y);
  drawMainStage(cx, STAGE);
  if (STAGE.fore) STAGE.fore(cx, frame);
  STAGE.plats.forEach(p => drawPlat(cx, p, frame, STAGE.look));
  if (game) {
    game.fighters.forEach(drawShadow);
    projs.forEach(drawProj);
    game.fighters.forEach(drawFighter);
  }
  drawParts();
  // screen-space
  cx.setTransform(SC, 0, 0, SC, OX, OY);
  drawWeather(cx, frame, STAGE.weather);
  if (game && scr !== 'title' && scr !== 'select' && scr !== 'stages') { drawHUD(); drawOffscreen(); drawCountdown(); }
}

function drawShadow(f) {
  if (f.dead) return;
  const m = STAGE.main;
  let gy = null;
  for (const p of STAGE.all) if (f.x > p.x1 && f.x < p.x2 && p.y >= f.y - 1 && (gy === null || p.y < gy)) gy = p.y;
  if (gy === null) return;
  const d = Math.min(1, (gy - f.y) / 300);
  cx.globalAlpha = 0.25 * (1 - d); ell(cx, f.x, gy, f.w * 0.55 * (1 - d * 0.5), 5, '#1d2340'); cx.globalAlpha = 1;
}

function drawFighter(f) {
  if (f.dead) return;
  if (f.act && f.act.vanish && f.act.t < f.act.vanish) return;
  const p = f.pose(), d = f.def;
  const ch = f.act && f.act.kind === 'charge' ? f.act.charge / 60 : 0;
  if (ch > 0) { // charge glow
    const pulse = 0.5 + 0.5 * Math.sin(frame * (0.3 + ch * 0.5));
    cx.globalAlpha = 0.25 + ch * 0.4 * pulse; ell(cx, f.x, f.y - f.h / 2, f.w * (0.8 + ch * 0.5), f.h * (0.65 + ch * 0.3), ch >= 1 ? '#ffffff' : d.accent); cx.globalAlpha = 1;
  }
  cx.save();
  if (f.hold > 0) { // respawn halo platform
    ell(cx, f.x, f.y + 4, 40, 7, 'rgba(255,255,255,.9)'); ell(cx, f.x, f.y + 4, 30, 4, d.accent);
  }
  const jit = (f.shakeDmg > 0 && f.lag > 0) || ch > 0 ? (Math.random() - 0.5) * (2 + ch * 4) : 0;
  cx.translate(f.x + jit, f.y);
  if (f.inv > 0 && Math.floor(f.inv / 4) % 2) cx.globalAlpha = 0.45;
  const sk = d.skins[f.skin].f;
  cx.filter = (sk === 'none' ? '' : sk + ' ') + (f.helpless ? 'saturate(0.4) brightness(0.9)' : '') + (ch >= 1 && frame % 8 < 4 ? ' brightness(1.6)' : '') || 'none';
  if (f.hitstun > 0) { cx.translate(0, -f.h / 2); cx.rotate(f.spin); cx.translate(0, f.h / 2); }
  if (f.act && (f.act.spinY && f.act.t >= 6 && f.act.t < 30 || f.act.kind === 'upspc' && (d.upSpecial === 'twister' || d.upSpecial === 'bow' || d.upSpecial === 'flagspin'))) { cx.scale(Math.cos(f.act.t * 0.6), 1); }
  if (f.act && f.act.dive && f.act.t >= 6 && f.act.t < 30) { cx.translate(0, -f.h / 2); cx.rotate(1.25 * f.facing); cx.translate(0, f.h / 2); }
  if (f.act && f.act.roll && f.act.t >= 6 && f.act.t < 34) { cx.translate(0, -f.h / 2); cx.rotate(f.act.t * 0.45 * f.facing); cx.translate(0, f.h / 2); }
  if (f.act && f.act.vine && f.act.t < 22) { line(cx, 0, -f.h, f.facing * -30, -f.h - 160, '#3f7a3a', 4); }
  const sq = f.squash; cx.scale(f.facing / Math.sqrt(sq) , sq);
  d.draw(cx, p);
  cx.restore(); cx.filter = 'none';
  // bubble shell
  if (f.shielding) {
    const k = Math.max(0, f.shieldHp) / 100, r = f.h * 0.62 * (0.45 + 0.55 * k), sy = f.y - f.h / 2;
    const col = f.brain ? '107,114,128' : f.idx ? '42,111,219' : '230,57,70';
    cx.fillStyle = rg(cx, f.x - r * 0.3, sy - r * 0.3, 2, r, [[0, `rgba(255,255,255,.55)`], [0.6, `rgba(${col},.22)`], [1, `rgba(${col},.5)`]]);
    cx.beginPath(); cx.arc(f.x, sy, r, 0, Math.PI * 2); cx.fill();
    cx.strokeStyle = `rgba(${col},${0.5 + (1 - k) * 0.5 * (frame % 10 < 5 && k < 0.3 ? 1 : 0.4)})`; cx.lineWidth = 3; cx.stroke();
  }
  if (f.stun > 0) { // dizzy stars
    for (let k = 0; k < 3; k++) {
      const a = frame * 0.12 + k * 2.1, sx2 = f.x + Math.cos(a) * 22, sy2 = f.y - f.h - 8 + Math.sin(a) * 6;
      cx.save(); cx.translate(sx2, sy2); cx.rotate(frame * 0.1);
      poly(cx, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => { const rr = i % 2 ? 3 : 7, aa = i * Math.PI / 5; return [Math.cos(aa) * rr, Math.sin(aa) * rr]; }), '#ffd23f');
      cx.restore();
    }
  }
  if (f.act && f.act.bubble && f.act.t < 40) {
    cx.beginPath(); cx.arc(f.x, f.y - f.h / 2 - 4, 44, 0, Math.PI * 2);
    cx.fillStyle = 'rgba(189,224,254,.25)'; cx.fill(); cx.strokeStyle = 'rgba(120,180,230,.8)'; cx.lineWidth = 2; cx.stroke();
    ell(cx, f.x - 16, f.y - f.h / 2 - 22, 7, 4, 'rgba(255,255,255,.8)', -0.6);
  }
  // attack swoosh
  if (f.act && f.act.box) {
    const b = f.act.box(f.act.t);
    if (b && !f.act.bubble && !b.grab) {
      const r = boxWorld(f, b);
      const sm = f.act.smash;
      cx.save(); cx.globalAlpha = sm ? 0.8 : 0.55; cx.strokeStyle = sm && f.act.k > 0.9 ? '#ffffff' : d.accent; cx.lineWidth = sm ? 10 : 6; cx.lineCap = 'round';
      cx.beginPath();
      const ccx = r.x + r.w / 2, ccy = r.y + r.h / 2, rr = Math.max(r.w, r.h) / 2;
      if (b.both) cx.ellipse(ccx, ccy, r.w / 2, r.h / 2, 0, 0, Math.PI * 2);
      else if (f.act.kind === 'up') cx.arc(ccx, ccy + rr * 0.5, rr, Math.PI * 1.1, Math.PI * 1.9);
      else if (f.act.kind === 'down') cx.arc(ccx, ccy - rr * 0.5, rr, Math.PI * 0.15, Math.PI * 0.85);
      else if (f.act.kind === 'upspc' || d.special === 'gust' && f.act.kind === 'spc') cx.ellipse(ccx, ccy, r.w / 2, r.h / 2, 0, 0, Math.PI * 2);
      else cx.arc(ccx - f.facing * rr * 0.5, ccy, rr, f.facing > 0 ? -1.1 : Math.PI - 1.1 + 0.2, f.facing > 0 ? 1.1 : Math.PI + 1.1);
      cx.stroke(); cx.globalAlpha = 0.25; cx.lineWidth = sm ? 30 : 16; cx.stroke(); cx.restore();
    }
  }
  // player tag
  const col = f.brain ? '#6b7280' : (f.idx === 0 ? '#e63946' : '#2a6fdb');
  const ty = f.y - f.h - 24 + Math.sin(frame * 0.1) * 2;
  poly(cx, [[f.x - 7, ty], [f.x + 7, ty], [f.x, ty + 9]], col);
  cx.fillStyle = col; cx.font = 'bold 15px Bahnschrift, "Trebuchet MS", sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'alphabetic';
  cx.fillText(f.brain ? 'CPU' : 'P' + (f.idx + 1), f.x, ty - 3);
  if (f.tag) { // tiny name tag
    cx.font = '600 9px Bahnschrift, "Trebuchet MS", sans-serif'; cx.globalAlpha = 0.85;
    cx.lineWidth = 2.5; cx.strokeStyle = 'rgba(255,250,241,.9)'; cx.lineJoin = 'round';
    cx.strokeText(f.tag, f.x, ty - 19); cx.fillStyle = '#1d2340'; cx.fillText(f.tag, f.x, ty - 19); cx.globalAlpha = 1;
  }
}

function drawProj(p) {
  cx.save(); cx.translate(p.x, p.y);
  if (p.type === 'peanut') {
    drawPeanutShell(cx, 0, 0, 0.8, p.t * 0.3 + p.spin);
  } else if (p.type === 'ebib') {
    cx.rotate(p.t * 0.4);
    for (let i = 0; i < 7; i++) { const a = -1.6 + i * 0.42; ell(cx, Math.cos(a) * 9, Math.sin(a) * 9, 4.4 - i * 0.35, 3.2, i % 2 ? '#ffffff' : '#ffb38a'); }
    poly(cx, [[Math.cos(1.3) * 9, Math.sin(1.3) * 9], [Math.cos(1.3) * 9 - 6, Math.sin(1.3) * 9 + 5], [Math.cos(1.3) * 9 + 3, Math.sin(1.3) * 9 + 6]], '#ffb38a');
  } else if (p.type === 'veg') {
    cx.rotate(p.t * 0.25 * Math.sign(p.vx || 1));
    if (p.kind === 'tomato') { ell(cx, 0, 0, 9, 9, '#e63946'); ell(cx, 0, 0, 6.5, 6.5, '#ff6b6b'); [[-2, -2], [2, 1], [-1, 3], [3, -3]].forEach(([x, y]) => ell(cx, x, y, 0.9, 1.4, '#ffd6a5')); }
    else if (p.kind === 'lettuce') { cx.beginPath(); for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, r = k % 2 ? 8 : 11; cx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } cx.closePath(); cx.fillStyle = '#7cc24a'; cx.fill(); line(cx, -7, 0, 7, 0, '#b9e28c', 1.2); }
    else { poly(cx, [[-8, 6], [8, 6], [6, -6], [-8, -2]], '#ffd23f'); ell(cx, -2, 1, 1.6, 1.4, '#e9b500'); ell(cx, 3, -2, 1.3, 1.1, '#e9b500'); }
  } else if (p.type === 'chab') {
    cx.rotate(p.x * 0.05 * Math.sign(p.vx || 1)); drawChabwick(cx, 0, 0, 11, p.mat, p.t);
  } else if (p.type === 'mackerel') {
    cx.rotate(p.t * 0.2 * Math.sign(p.vx || 1));
    ell(cx, 0, 0, 13, 5, '#7fa6c4'); ell(cx, 1, 1.5, 11, 2.5, '#e6eef4');
    cx.strokeStyle = '#1f3b57'; cx.lineWidth = 1; for (let k = -2; k <= 2; k++) { cx.beginPath(); cx.moveTo(k * 4 - 2, -4); cx.quadraticCurveTo(k * 4, -2, k * 4 + 2, -4); cx.stroke(); }
    poly(cx, [[-12, 0], [-19, -6], [-19, 6]], '#5b84a6'); ell(cx, 8, -1, 1.3, 1.3, '#111');
  } else if (p.type === 'ringb') {
    cx.rotate(p.t * 0.35);
    for (let i = 0; i < 8; i++) { cx.beginPath(); cx.arc(0, 0, 11, i * Math.PI / 4, (i + 1) * Math.PI / 4); cx.strokeStyle = i % 2 ? '#ffffff' : '#2a6fdb'; cx.lineWidth = 7; cx.stroke(); }
  } else if (p.type === 'bananab') {
    cx.rotate(p.t * 0.4);
    cx.beginPath(); cx.arc(0, 4, 11, Math.PI * 1.1, Math.PI * 1.9); cx.strokeStyle = '#ffd23f'; cx.lineWidth = 6; cx.lineCap = 'round'; cx.stroke();
    ell(cx, -9, -1.5, 1.6, 1.6, '#6a4a12');
  } else if (p.type === 'seed') {
    cx.rotate(Math.atan2(p.vy, p.vx)); ell(cx, 0, 0, 4.5, 2.6, '#1b1b1b'); ell(cx, 1, -0.8, 1.4, 0.8, 'rgba(255,255,255,.5)');
  } else if (p.type === 'zzz') {
    const a = Math.min(1, p.life / 30);
    cx.globalAlpha = 0.55 * a; ell(cx, 0, 0, 22, 15, '#e3ecff'); ell(cx, -12, 3, 12, 10, '#e3ecff'); ell(cx, 12, 2, 13, 10, '#e3ecff');
    cx.globalAlpha = a; cx.fillStyle = '#3d78a8'; cx.font = 'bold 16px "Cooper Black", Georgia, serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.fillText('Z', -7, 3); cx.font = 'bold 12px "Cooper Black", Georgia, serif'; cx.fillText('z', 5, -2); cx.font = 'bold 9px "Cooper Black", Georgia, serif'; cx.fillText('z', 13, -7);
  } else if (p.type === 'water') {
    cx.rotate(Math.atan2(p.vy, p.vx)); ell(cx, 0, 0, 7, 4, 'rgba(140,210,245,.9)'); ell(cx, 2, -1, 2.5, 1.4, '#ffffff');
  } else if (p.type === 'pseed') {
    if (p.landed) { // planted: a little soil mound with the seed tip and a sprout poking out
      if (p.life < 120 && frame % 10 < 5) cx.globalAlpha = 0.4;
      ell(cx, 0, 2, 9, 3.5, '#7a4e26'); ell(cx, -1, 1, 6, 2, '#94633a');
      cx.save(); cx.rotate(-0.25); ell(cx, 0, -1.5, 2.6, 4, '#f6ecc8'); ell(cx, 0.6, -2, 1, 2.2, '#fffaf0'); cx.restore();
      const sw = Math.sin(frame * 0.08 + p.x * 0.1) * 0.15;
      cx.save(); cx.rotate(sw); line(cx, 1, -3, 1, -9, '#4f8a3a', 1.4); ell(cx, -2, -9, 3, 1.6, '#6db04a', 0.4); ell(cx, 4, -10, 3, 1.6, '#6db04a', -0.4); cx.restore();
    } else {
      cx.rotate(p.t * 0.35 + p.spin);
      ell(cx, 0, 0, 3.4, 5.2, '#f6ecc8'); ell(cx, 0.8, -0.8, 1.3, 3, '#fffaf0'); ell(cx, 0, 4.6, 1.3, 0.9, '#d9c79a');
    }
  } else if (p.type === 'peel') {
    if (!p.landed) cx.rotate(p.t * 0.3);
    ell(cx, 0, 2, 7, 4, '#f4d03f');
    [-1, 1].forEach(s => { cx.save(); cx.rotate(s * 0.9); ell(cx, 0, -6, 3.5, 8, '#ffd23f'); cx.restore(); });
    ell(cx, 0, -1, 2, 2, '#7a5a12');
    if (p.landed && p.life < 120 && frame % 10 < 5) cx.globalAlpha = 0.4;
  } else if (p.type === 'plate') {
    cx.scale(1, 0.45); cx.rotate(p.t * 0.4);
    ell(cx, 0, 0, 16, 16, '#e8eef5'); ell(cx, 0, 0, 11, 11, '#ffffff');
    [[-5, -3], [4, -5], [0, 5], [6, 3]].forEach(([x, y]) => { cx.fillStyle = '#ffd23f'; cx.fillRect(x - 2.5, y - 2.5, 5, 5); });
  } else if (p.type === 'cube') {
    cx.rotate(p.t * 0.3 + p.spin);
    cx.fillStyle = '#ffd23f'; cx.fillRect(-6, -6, 12, 12); ell(cx, 2, -1, 1.8, 1.6, '#e9b500'); ell(cx, -2, 3, 1.4, 1.3, '#e9b500');
  } else if (p.type === 'shuriken') {
    cx.rotate(p.t * 0.6);
    for (let k = 0; k < 4; k++) { cx.rotate(Math.PI / 2); poly(cx, [[0, -3], [13, 0], [0, 3]], '#8a94a6'); }
    ell(cx, 0, 0, 4.5, 4.5, '#f7f4ee'); ell(cx, 0, 0, 1.8, 1.8, '#3a3a48');
  } else if (p.type === 'cheese') {
    cx.rotate(p.t * 0.25 * Math.sign(p.vx));
    poly(cx, [[-12, 8], [12, 8], [10, -9]], '#ffd23f');
    ell(cx, 2, 3, 2.4, 2, '#e9b500'); ell(cx, 7, -2, 1.8, 1.6, '#e9b500'); ell(cx, -4, 5, 1.6, 1.4, '#e9b500');
  } else if (p.type === 'present') {
    cx.rotate(p.t * 0.15);
    cx.fillStyle = '#e63946'; cx.fillRect(-12, -12, 24, 24);
    cx.fillStyle = '#2a9d58'; cx.fillRect(-3, -12, 6, 24); cx.fillRect(-12, -3, 24, 6);
    ell(cx, -5, -14, 5, 3, '#ffd23f', -0.5); ell(cx, 5, -14, 5, 3, '#ffd23f', 0.5);
  } else if (p.type === 'note') {
    drawNote(cx, 0, 6, 1.2, p.col);
    cx.globalAlpha = 0.25; ell(cx, 0, 0, 16, 16, p.col);
  }
  cx.restore();
}

function drawParts() {
  for (const p of parts) {
    const a = p.life / p.max; cx.globalAlpha = Math.max(0, a);
    if (p.type === 'dot') ell(cx, p.x, p.y, p.size * a + 0.5, p.size * a + 0.5, p.col);
    else if (p.type === 'ring') { cx.beginPath(); cx.arc(p.x, p.y, p.r * (1.2 - a), 0, Math.PI * 2); cx.strokeStyle = p.col; cx.lineWidth = 5 * a; cx.stroke(); }
    else if (p.type === 'streak') line(cx, p.x, p.y, p.x - p.vx * 3, p.y, p.col, p.size);
    else if (p.type === 'text') {
      cx.font = 'bold 22px "Cooper Black", Georgia, serif'; cx.textAlign = 'center';
      cx.lineWidth = 4; cx.strokeStyle = '#1d2340'; cx.strokeText(p.txt, p.x, p.y); cx.fillStyle = p.col; cx.fillText(p.txt, p.x, p.y);
    }
  }
  cx.globalAlpha = 1;
}

const hudCanvas = {};
function dmgColor(d) { const k = Math.min(1, d / 150); return `rgb(${Math.round(255 - k * 80)},${Math.round(250 - k * 210)},${Math.round(240 - k * 200)})`; }
// Each player's card is drawn into its own little picture and only redrawn when something on it changes
// (damage, stocks, charge, getting hit); the portrait's idle animation updates 15 times a second.
const hudCache = [{}, {}], HUD_PAD = 14;
function drawHUD() {
  game.fighters.forEach((f, i) => {
    const x = i === 0 ? 24 : W - 324, y = 20;
    const ch = f.act && f.act.kind === 'charge' ? f.act.charge / 60 : -1;
    const key = [SC, Math.floor(f.dmg), f.stocks, cfg.stocks, f.hitstun > 0, f.shakeDmg > 0 ? frame : 0,
      ch < 0 ? -1 : ch >= 1 ? 'max' + (frame % 8 < 4) : Math.round(ch * 40), frame >> 2, f.skin, f.def.id, f.tag, !!f.brain].join('|');
    const hc = hudCache[i];
    if (!hc.cv) hc.cv = document.createElement('canvas');
    if (hc.key !== key) {
      hc.key = key;
      const cw = Math.ceil((305 + HUD_PAD * 2) * SC), chh = Math.ceil((97 + HUD_PAD * 2) * SC);
      if (hc.cv.width !== cw || hc.cv.height !== chh) { hc.cv.width = cw; hc.cv.height = chh; }
      const c = hc.cv.getContext('2d');
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cw, chh);
      c.setTransform(SC, 0, 0, SC, HUD_PAD * SC, HUD_PAD * SC);
      drawHUDCard(c, f, i);
    }
    cx.drawImage(hc.cv, x - HUD_PAD, y - HUD_PAD, hc.cv.width / SC, hc.cv.height / SC);
  });
}
function drawHUDCard(c, f, i) {
  const w = 300, h = 92;
  const pc = f.brain ? '#6b7280' : (i === 0 ? '#e63946' : '#2a6fdb');
  c.save(); c.rotate(i === 0 ? -0.015 : 0.015);
  c.fillStyle = '#1d2340'; c.beginPath(); c.roundRect(5, 5, w, h, 18); c.fill();
  c.fillStyle = '#fffaf1'; c.beginPath(); c.roundRect(0, 0, w, h, 18); c.fill();
  c.strokeStyle = '#1d2340'; c.lineWidth = 3; c.stroke();
  c.fillStyle = pc; c.beginPath(); c.roundRect(0, 0, 92, h, [18, 0, 0, 18]); c.fill();
  c.save(); c.beginPath(); c.roundRect(0, 0, 92, h, [18, 0, 0, 18]); c.clip();
  c.translate(46, h - 6); const s = portraitScale(f.def); c.scale(s, s);
  c.filter = f.def.skins[f.skin].f;
  f.def.draw(c, { t: frame, atk: null, hurt: f.hitstun > 0 }); c.restore(); c.filter = 'none';
  if (f.act && f.act.kind === 'charge') { // smash charge meter
    const k = f.act.charge / 60;
    c.fillStyle = '#eadfcb'; c.beginPath(); c.roundRect(104, 80, 120, 7, 3.5); c.fill();
    c.fillStyle = k >= 1 ? (frame % 8 < 4 ? '#e63946' : '#f4b41a') : '#f4b41a'; c.beginPath(); c.roundRect(104, 80, Math.max(7, 120 * k), 7, 3.5); c.fill();
  }
  c.fillStyle = '#1d2340'; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  c.font = 'bold 13px Bahnschrift, "Trebuchet MS", sans-serif';
  const who = f.brain ? 'CPU' : f.tag ? f.tag.toUpperCase() : 'PLAYER ' + (i + 1);
  if (f.def.cardName) { // long double names are stacked on the right: HappyPing / & / Chabwick
    c.fillText(who, 104, 22);
    c.textAlign = 'right'; c.font = 'bold 12px Bahnschrift, "Trebuchet MS", sans-serif';
    f.def.cardName.replace(/&amp;/g, '&').split('<br>').forEach((ln, k) => c.fillText(ln.toUpperCase(), 292, 22 + k * 14));
    c.textAlign = 'left';
  } else c.fillText(who + '  ·  ' + f.def.name.toUpperCase(), 104, 22);
  const js = f.shakeDmg > 0 ? (Math.random() - 0.5) * 5 : 0;
  c.font = '48px "Cooper Black", "Rockwell Extra Bold", Georgia, serif';
  c.lineWidth = 6; c.strokeStyle = '#1d2340'; c.lineJoin = 'round';
  const txt = Math.floor(f.dmg) + '%';
  c.strokeText(txt, 104 + js, 70 + js); c.fillStyle = dmgColor(f.dmg); c.fillText(txt, 104 + js, 70 + js);
  for (let k = 0; k < cfg.stocks; k++) {
    const alive = k < f.stocks;
    ell(c, 280 - k * 22, 76, 8, 8, alive ? f.def.color : '#e2d7c3');
    if (alive) ell(c, 280 - k * 22, 76, 3, 3, f.def.accent);
  }
  c.restore();
}

function drawOffscreen() {
  game.fighters.forEach(f => {
    if (f.dead) return;
    const sx = (f.x - cam.x) * cam.z + W / 2, sy = (f.y - f.h / 2 - cam.y) * cam.z + H / 2;
    if (sx > 0 && sx < W && sy > 0 && sy < H) return;
    const px = Math.max(40, Math.min(W - 40, sx)), py = Math.max(140, Math.min(H - 70, sy));
    ell(cx, px, py, 28, 28, '#fffaf1'); cx.beginPath(); cx.arc(px, py, 28, 0, Math.PI * 2); cx.strokeStyle = f.brain ? '#6b7280' : (f.idx ? '#2a6fdb' : '#e63946'); cx.lineWidth = 4; cx.stroke();
    cx.save(); cx.beginPath(); cx.arc(px, py, 26, 0, Math.PI * 2); cx.clip(); cx.translate(px, py + 22); cx.scale(0.55 * f.facing, 0.55); cx.filter = f.def.skins[f.skin].f; f.def.draw(cx, f.pose()); cx.restore(); cx.filter = 'none';
  });
}

function drawCountdown() {
  let txt = null, s = 1;
  if (game.count > 50) { const n = Math.ceil((game.count - 50) / 50); txt = String(n); s = 1 + ((game.count - 50) % 50) / 50; }
  else if (game.count > 0) { txt = 'GO!'; s = 1 + game.count / 80; }
  if (game.over) { txt = 'GAME!'; s = 1 + Math.max(0, 30 - game.over) / 30; }
  if (!txt) return;
  cx.save(); cx.translate(W / 2, H / 2 - 40); cx.scale(s, s); cx.rotate(-0.05);
  cx.font = '120px "Cooper Black", "Rockwell Extra Bold", Georgia, serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
  cx.lineWidth = 14; cx.strokeStyle = '#1d2340'; cx.lineJoin = 'round'; cx.strokeText(txt, 0, 0);
  cx.fillStyle = txt === 'GO!' || txt === 'GAME!' ? '#e63946' : '#f4b41a'; cx.fillText(txt, 0, 0);
  cx.restore();
}

// ===== Loop =====
// The game runs 60 ticks a second. A picture is only drawn when a tick has happened, so 120 Hz screens
// no longer draw every scene twice; behind the menus the backdrop is drawn every other tick.
let last = performance.now(), acc = 0, ticks = 0, WX_STEPS = 0;
const speed = { avg: 1000 / 60, slow: 0, fast: 0, wait: 120, failed: [] };
function watchSpeed(dt) {
  if (scr !== 'fight' || document.hidden || dt > 90) { speed.slow = speed.fast = 0; speed.avg = 1000 / 60; return; }
  speed.avg += (dt - speed.avg) * 0.05;
  if (speed.wait > 0) { speed.wait--; return; }
  if (speed.avg > 21) { // frames are coming in late: draw fewer pixels
    if (++speed.slow > 45) {
      let l = qLevel; while (l < QUALITY.length - 1 && qScale(l) >= qScale(qLevel)) l++;
      if (qScale(l) < qScale(qLevel)) { speed.failed[qLevel] = (speed.failed[qLevel] || 0) + 1; setQuality(l); }
      speed.slow = 0; speed.fast = 0; speed.avg = 1000 / 60; speed.wait = 120;
    }
  } else speed.slow = 0;
  if (speed.avg < 17.6) { // smooth for a while: try one step sharper (not a step that already failed twice)
    if (++speed.fast > 900 && qLevel > 0) {
      let l = qLevel; while (l > 0 && qScale(l) <= qScale(qLevel)) l--;
      if (qScale(l) > qScale(qLevel) && (speed.failed[l] || 0) < 2) setQuality(l);
      speed.fast = 0; speed.wait = 120;
    }
  } else speed.fast = 0;
}
function loop(now) {
  const dt = now - last;
  acc += Math.min(100, dt); last = now;
  let steps = 0; // never try to catch up more than 2 steps at once (avoids a slow-down spiral)
  // while paused the fight stands still, but controllers still have to be read so they can drive the pause menu
  while (acc >= 1000 / 60 && steps < 2) { if (scr !== 'paused') step(); else if (typeof pollPad === 'function') pollPad(); acc -= 1000 / 60; steps++; }
  if (acc > 1000 / 60) acc = 0;
  watchSpeed(dt);
  if (steps) { ticks++; WX_STEPS += steps; }
  // the victory celebration covers the whole window with its own picture, so the stage behind it isn't drawn
  const hidden = scr === 'results' && typeof VIC !== 'undefined' && VIC.on;
  if (!hidden && (needDraw || steps && (scr === 'fight' || ticks % 2 === 0))) { needDraw = false; render(); WX_STEPS = 0; }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
