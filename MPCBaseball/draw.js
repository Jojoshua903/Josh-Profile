// ===== MPC Baseball: drawing, HUD and input =====
function geo() {
  const u = Math.min(W, H * 1.5) / 900;
  return { u, hz: H * .36, wall: H * .4, home: [W / 2, H * .9], mound: [W / 2, H * .55], b1: [W / 2 + W * .22, H * .63], b2: [W / 2, H * .47], b3: [W / 2 - W * .22, H * .63],
    zone: [W / 2, H * .72], S: Math.min(W, H) * .042 };
}
function spotXY(dx, dist, g) { return [W / 2 + dx * W * .45, g.home[1] - (g.home[1] - g.wall) * Math.min(dist, 1.2) - Math.max(0, dist - 1) * 160 * g.u]; }
function scaleAtY(y, g) { const dist = (g.home[1] - y) / (g.home[1] - g.wall); return g.u * clamp(1.02 - .68 * dist, .3, 1); }
function lerp2(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
function ballScreen(b, g) {
  let u = clamp(b.t / b.T, 0, 1.15), p = u; const ty = b.type;
  if (ty === 'change') p = u < .5 ? u * 1.4 : .7 + (u - .5) * .6;
  if (ty === 'lag') p = u < .4 ? u : u < .62 ? .4 : .4 + (u - .62) * (.6 / .38);
  const sx = g.mound[0] + 8 * g.u, sy = g.mound[1] - 60 * g.u;
  const tx = g.zone[0] + b.x * g.S, ty2 = g.zone[1] + b.y * g.S;
  let x = sx + (tx - sx) * p, y = sy + (ty2 - sy) * p - Math.sin(Math.min(p, 1) * Math.PI) * 18 * g.u;
  const bulge = Math.sin(Math.min(p, 1) * Math.PI);
  // late break: ball looks headed one way, then breaks onto the target (k higher = later, sharper)
  const LB = k => { const q = Math.min(p, 1), pk = Math.pow(1 / k, 1 / (k - 1)); return (q - Math.pow(q, k)) / (pk - Math.pow(pk, k)); };
  if (ty === 'slider') { x += LB(4) * 55 * g.u; y -= LB(4) * 14 * g.u; }        // glove side, a little down
  if (ty === 'sweeper') x += LB(3) * 125 * g.u;                                    // big flat sweep
  if (ty === 'cutter') x += LB(8) * 28 * g.u;                                      // tiny, very late
  if (ty === 'twelve6') y -= LB(4) * 105 * g.u;                                    // straight down, top to bottom
  if (ty === 'kncv') { y -= LB(7) * 90 * g.u; x += LB(7) * 14 * g.u; }             // sharp late dive
  if (ty === 'sinker') { y -= LB(4) * 45 * g.u; x -= LB(4) * 34 * g.u; }           // arm side and down
  if (ty === 'twoseam') { x -= LB(4) * 30 * g.u; y -= LB(4) * 16 * g.u; }          // arm-side run
  if (ty === 'change') x -= LB(4) * 18 * g.u;                                      // fades arm side
  if (ty === 'bigcurve') x += b.cd * bulge * 120 * g.u;
  if (ty === 'zig') x += Math.sin(u * Math.PI * 4) * 40 * g.u * (1 - u * .7);
  if (ty === 'drop') y -= Math.sin(Math.min(p, 1) * Math.PI * .5 + .2) * (1 - p) * 120 * g.u;
  if (ty === 'rise') y += (1 - p) * p * 160 * g.u;
  const r = (3 + p * p * 10) * g.u * 1.2;
  let alpha = 1; if (ty === 'ghost' && u > .3 && u < .78) alpha = .06;
  return { x, y, r, alpha };
}
function drawBallAt(x, y, r) {
  ell(cx, x, y, r, r, '#fff'); cx.strokeStyle = '#c62828'; cx.lineWidth = Math.max(1, r * .15); cx.beginPath(); cx.arc(x - r * .9, y, r * .7, -.9, .9); cx.arc(x + r * .9, y, r * .7, Math.PI - .9, Math.PI + .9); cx.stroke();
}

function drawScene(g, t) {
  const c = cx;
  let sky = c.createLinearGradient(0, 0, 0, g.hz); sky.addColorStop(0, '#8ec9ee'); sky.addColorStop(1, '#fbe9cf'); c.fillStyle = sky; c.fillRect(0, 0, W, g.hz + 5);
  ell(c, W * .82, H * .1, 30 * g.u, 30 * g.u, '#fff6c8');
  for (let i = 0; i < 4; i++) { const x = ((i * 290 + t * 8) % (W + 300)) - 150; ell(c, x, H * (.07 + i * .04), 60 * g.u, 14 * g.u, 'rgba(255,255,255,.8)'); }
  for (let i = 0, x = 0; x < W; i++) { const w = (40 + (i * 37) % 30) * g.u, h = (50 + (i * 53) % 40) * g.u; c.fillStyle = ['#c9a77c', '#b98b66', '#d8c19a', '#a8745a'][i % 4]; c.fillRect(x, g.hz - h, w, h);
    c.beginPath(); c.moveTo(x, g.hz - h); c.lineTo(x + w / 2, g.hz - h - 16 * g.u); c.lineTo(x + w, g.hz - h); c.fill(); c.fillStyle = 'rgba(60,40,30,.35)'; for (let k = 0; k < 2; k++) c.fillRect(x + w * .25 + k * w * .32, g.hz - h * .7, w * .16, h * .2); x += w; }
  const jx = W * .3, by = g.hz; c.fillStyle = '#c0392b'; c.fillRect(jx - 18 * g.u, by - 200 * g.u, 36 * g.u, 200 * g.u); c.fillRect(jx - 13 * g.u, by - 250 * g.u, 26 * g.u, 50 * g.u);
  c.beginPath(); c.moveTo(jx - 15 * g.u, by - 250 * g.u); c.lineTo(jx, by - 300 * g.u); c.lineTo(jx + 15 * g.u, by - 250 * g.u); c.fill();
  c.fillStyle = '#7b241c'; for (let k = 0; k < 3; k++) c.fillRect(jx - 5 * g.u, by - (180 - k * 50) * g.u, 10 * g.u, 22 * g.u);
  c.fillStyle = '#9e9a8f'; const sx = W * .42; c.fillRect(sx, by - 150 * g.u, 70 * g.u, 150 * g.u); [sx + 8 * g.u, sx + 50 * g.u].forEach(x => { c.fillRect(x, by - 185 * g.u, 14 * g.u, 40 * g.u); c.beginPath(); c.moveTo(x, by - 185 * g.u); c.lineTo(x + 7 * g.u, by - 210 * g.u); c.lineTo(x + 14 * g.u, by - 185 * g.u); c.fill(); });
  const fx = W * .72, fy = by - 95 * g.u, fr = 80 * g.u; c.strokeStyle = '#e8e2d4'; c.lineWidth = 3; c.beginPath(); c.arc(fx, fy, fr, 0, 7); c.stroke();
  for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2 + t * .15; c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx + Math.cos(a) * fr, fy + Math.sin(a) * fr); c.stroke(); ell(c, fx + Math.cos(a) * fr, fy + Math.sin(a) * fr + 6, 7 * g.u, 6 * g.u, ['#b3202a', '#17325c', '#e0a526'][k % 3]); }
  c.fillStyle = '#17325c'; c.fillRect(0, g.hz - 6, W, g.wall - g.hz + 6);
  for (let x = 4; x < W; x += 12 * g.u) { const bob = Math.sin(t * 6 + x) * (G && G.phase === 'flight' ? 3 : .8); ell(c, x, g.hz + 6 + ((x * 7) % 9) + bob, 4 * g.u, 4.5 * g.u, ['#fff', '#f2c14e', '#e57373', '#90caf9', '#1d2230'][Math.floor(x) % 5]); }
  c.fillStyle = '#2f6b33'; c.fillRect(0, g.wall - 14 * g.u, W, 18 * g.u); c.fillStyle = '#fffaf0'; c.font = `bold ${11 * g.u}px "Cooper Black",Georgia`; c.textAlign = 'center';
  ['MPC', 'MAASTRICHT', '★ PENGUIN CLUB ★', 'VRIJTHOF', 'MPC'].forEach((s, i) => c.fillText(s, W * (i + .5) / 5, g.wall - 2 * g.u));
  c.fillStyle = '#4c9a42'; c.fillRect(0, g.wall + 4, W, H);
  for (let i = -10; i < 10; i += 2) { c.fillStyle = 'rgba(255,255,255,.06)'; c.beginPath(); c.moveTo(W / 2 + i * W * .05, g.wall + 4); c.lineTo(W / 2 + (i + 1) * W * .05, g.wall + 4); c.lineTo(W / 2 + (i + 1) * W * .3, H); c.lineTo(W / 2 + i * W * .3, H); c.fill(); }
  c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(g.home[0], g.home[1]); c.lineTo(-W * .3, g.wall); c.moveTo(g.home[0], g.home[1]); c.lineTo(W * 1.3, g.wall); c.stroke();
  c.fillStyle = '#c98e57'; c.beginPath(); c.moveTo(g.home[0], g.home[1] + 30 * g.u); c.lineTo(g.b1[0] + 40 * g.u, g.b1[1]); c.lineTo(g.b2[0], g.b2[1] - 22 * g.u); c.lineTo(g.b3[0] - 40 * g.u, g.b3[1]); c.closePath(); c.fill();
  c.fillStyle = '#4c9a42'; c.beginPath(); c.moveTo(g.home[0], g.home[1] - 40 * g.u); c.lineTo(g.b1[0] - 40 * g.u, g.b1[1]); c.lineTo(g.b2[0], g.b2[1] + 18 * g.u); c.lineTo(g.b3[0] + 40 * g.u, g.b3[1]); c.closePath(); c.fill();
  ell(c, g.mound[0], g.mound[1], 50 * g.u, 14 * g.u, '#c98e57');
  [g.b1, g.b2, g.b3].forEach(b => { c.fillStyle = '#fff'; c.save(); c.translate(b[0], b[1]); c.scale(1, .45); c.rotate(Math.PI / 4); c.fillRect(-8 * g.u, -8 * g.u, 16 * g.u, 16 * g.u); c.restore(); });
  c.fillStyle = '#fff'; c.beginPath(); const hx = g.home[0], hy = g.home[1]; c.moveTo(hx - 26 * g.u, hy - 8 * g.u); c.lineTo(hx + 26 * g.u, hy - 8 * g.u); c.lineTo(hx + 26 * g.u, hy); c.lineTo(hx, hy + 10 * g.u); c.lineTo(hx - 26 * g.u, hy); c.fill();
}
function drawZone(g) {
  const c = cx, S = g.S, [zx, zy] = g.zone;
  c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2; c.setLineDash([6, 5]); c.strokeRect(zx - 1.5 * S, zy - 1.5 * S, 3 * S, 3 * S); c.setLineDash([]);
  if (G.phase === 'ready' && human(fld())) {
    c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 1;
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) c.strokeRect(zx + (i - .5) * S, zy + (j - .5) * S, S, S);
    const ax = zx + G.aim.x * S, ay = zy + G.aim.y * S, pul = 1 + Math.sin(G.clock * 8) * .1;
    c.strokeStyle = '#b3202a'; c.lineWidth = 3; c.beginPath(); c.arc(ax, ay, S * .42 * pul, 0, 7); c.moveTo(ax - S * .6, ay); c.lineTo(ax + S * .6, ay); c.moveTo(ax, ay - S * .6); c.lineTo(ax, ay + S * .6); c.stroke();
  }
  if (human(bat()) && (G.phase === 'ready' || G.phase === 'pitch')) { // bat sweet-spot circle
    const a = G.batAim, con = batter().con, col = G.bunt ? '#e0a526' : '#17325c', bx = zx + a.x * S, by = zy + a.y * S;
    c.fillStyle = G.bunt ? 'rgba(224,165,38,.28)' : 'rgba(23,50,92,.2)'; c.strokeStyle = col; c.lineWidth = 3;
    c.beginPath(); c.arc(bx, by, .45 * (1 + con * .07) * S, 0, 7); c.fill(); c.stroke();
    c.lineWidth = 1.5; c.setLineDash([3, 4]); c.beginPath(); c.arc(bx, by, .8 * (1 + con * .07) * S, 0, 7); c.stroke(); c.setLineDash([]);
    ell(c, bx, by, 3, 3, col);
    c.font = `bold ${Math.max(11, S * .3)}px "Trebuchet MS"`; c.textAlign = 'center'; c.fillStyle = col; c.fillText(G.bunt ? 'BUNT' : 'BAT', bx, by - .85 * (1 + con * .07) * S - 4);
  }
}
function drawBall(g) {
  const b = G.ball; if (!b || G.phase === 'flight' || G.flight || b.t < 0) return;
  const s = ballScreen(b, g); cx.globalAlpha = s.alpha;
  ell(cx, s.x, g.zone[1] + 2.4 * g.S - (1 - clamp(b.t / b.T, 0, 1)) * 60 * g.u, s.r, s.r * .3, 'rgba(0,0,0,.2)');
  drawBallAt(s.x, s.y, s.r); cx.globalAlpha = 1;
}
function drawFlight(g) {
  const f = G.flight; if (!f) return;
  if (f.done === 'caught') { const [fx, fy] = spotXY(f.fp[0], f.fp[1], g), s = scaleAtY(fy, g); drawBallAt(fx + 22 * s, fy - 50 * s, Math.max(3, 7 * s)); return; }
  const u = clamp(f.t / (f.T0 || f.dur), 0, 1), p = 1 - Math.pow(1 - u, 2), [x, groundY] = spotXY(f.dx * p, f.dist * p, g);
  if (f.human && f.kind !== 'ground') { // landing marker so the fielder knows where to run
    const [lx, ly] = spotXY(f.dx, f.dist, g), s = scaleAtY(ly, g); cx.strokeStyle = 'rgba(255,255,255,.85)'; cx.lineWidth = 2; cx.setLineDash([4, 4]);
    cx.beginPath(); cx.ellipse(lx, ly, 26 * s, 9 * s, 0, 0, 7); cx.stroke(); cx.setLineDash([]);
  }
  const peak = (f.high * 220 + Math.min(f.dist, 1.2) * 80) * g.u * (f.bunt ? .2 : 1);
  let y = groundY - Math.sin(u * Math.PI) * peak * (f.res === 'hr' ? 1.3 : 1);
  if (f.kind === 'ground') y = groundY - Math.abs(Math.sin(u * Math.PI * 3)) * 14 * g.u * (1 - u);
  const r = Math.max(2, 12 * g.u * (1 - p * .8));
  ell(cx, x, groundY, r, r * .35, 'rgba(0,0,0,.25)'); drawBallAt(x, y, r);
  if (f.res === 'hr' && u > .7) for (let i = 0; i < 12; i++) { const a = i / 12 * 7 + G.clock; ell(cx, W / 2 + Math.cos(a) * W * .3 * u, H * .2 + Math.sin(a * 1.3) * H * .1, 5 * g.u, 5 * g.u, ['#b3202a', '#e0a526', '#17325c', '#fff'][i % 4]); }
}
function ring(x, y, s) {
  cx.strokeStyle = '#e0a526'; cx.lineWidth = 4; cx.beginPath(); cx.ellipse(x, y, 46 * s, 14 * s, 0, 0, 7); cx.stroke();
  const ty = y - 128 * s; cx.fillStyle = '#e0a526'; cx.strokeStyle = '#1d1a16'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(x - 10, ty - 14); cx.lineTo(x + 10, ty - 14); cx.lineTo(x, ty); cx.closePath(); cx.fill(); cx.stroke();
}
function drawPeople(g) {
  const t = G.clock, ft = G.teams[fld()], f = G.flight, list = [];
  const basesXY = [g.b1, g.b2, g.b3, g.home];
  // seven fielders (pitcher and catcher drawn separately)
  for (let i = 2; i < 9; i++) {
    let [dx, dist] = SPOT[i];
    const me = f && f.human && f.fi === i;
    if (me) [dx, dist] = f.fp;
    else if (f && !f.human && f.fi === i && f.res !== 'foul') { const u = clamp(f.t / f.dur * 1.25, 0, 1); dx += (f.dx - dx) * u * .92; dist += (Math.min(f.dist, .97) - dist) * u * .92; }
    if (G.pick && [2, 5, 4][G.pick.base] === i) { const u = clamp(G.pick.t / .3, 0, 1), bs = BASE_SPOT[G.pick.base]; dx += (bs[0] - dx) * u; dist += (bs[1] - dist) * u; }
    const [x, y] = spotXY(dx, dist, g);
    list.push({ y, fn: () => { if (me) ring(x, y, scaleAtY(y, g)); drawBatter(cx, ft[i], x, y, scaleAtY(y, g), t * (me ? 3 : 1) + i, null, dx > .05 ? -1 : 1); } });
  }
  // runners with leads; stealing runners take off with the pitch
  G.bases.forEach((r, i) => {
    if (!r) return; let lead = .07;
    const going = G.steal && G.steal.runners.includes(i);
    if (going) lead = G.phase === 'pitch' && G.ball ? .2 + clamp((G.ball.t + .45) / (G.ball.T + .6), 0, 1) * .72 : .2;
    if (G.pick && G.pick.base === i) lead *= 1 - clamp(G.pick.t / G.pick.dur, 0, 1);
    const [x, y] = lerp2(basesXY[i], basesXY[i + 1], lead);
    list.push({ y: y + 1, fn: () => drawBatter(cx, r, x, y + 4 * g.u, scaleAtY(y, g) * .9, t * (going ? 3 : 1) + i, null, i === 2 ? 1 : -1) });
  });
  // pitcher
  let ph = null; if (G.phase === 'pitch' && G.ball && G.ball.t < .1) ph = clamp((G.ball.t + .45) / .55, 0, 1);
  if (G.phase === 'pickoff') ph = clamp(G.pick.t / .25, 0, 1);
  if (f && f.human && f.fi === 0) { const [x, y] = spotXY(f.fp[0], f.fp[1], g), s = scaleAtY(y, g); list.push({ y, fn: () => { ring(x, y, s); drawBatter(cx, pitcher(), x, y, s, t * 3, null, 1); } }); }
  else list.push({ y: g.mound[1], fn: () => drawPitcher(cx, pitcher(), g.mound[0], g.mound[1], g.u * .62, t, ph) });
  list.sort((a, b) => a.y - b.y).forEach(o => o.fn());
  // pickoff throw
  if (G.pick) { const u = clamp((G.pick.t - .15) / (G.pick.dur - .25), 0, 1); if (u > 0 && u < 1) { const [x, y] = lerp2([g.mound[0], g.mound[1] - 40 * g.u], basesXY[G.pick.base], u); drawBallAt(x, y - Math.sin(u * Math.PI) * 30 * g.u, 5 * g.u); } }
  // batter and catcher
  const bt = batter(); let sw = G.swing ? G.swing.a : 0;
  if ((G.bunt && !G.swing) || (f && f.bunt)) sw = 1.07;
  drawBatter(cx, bt, g.home[0] - 120 * g.u, g.home[1] + 10 * g.u, g.u * 1.35, t, sw, 1);
  drawBatter(cx, catcher(), g.home[0] + 100 * g.u, g.home[1] + 30 * g.u, g.u * .95, t, null, -1);
}
function drawBasesMini() {
  const c = cx, x = W / 2, y = 60, s = 18;
  c.fillStyle = 'rgba(255,250,240,.94)'; c.strokeStyle = '#1d1a16'; c.lineWidth = 3; c.beginPath(); c.roundRect ? c.roundRect(x - 58, 10, 116, 92, 12) : c.rect(x - 58, 10, 116, 92); c.fill(); c.stroke();
  [[x + s, y], [x, y - s], [x - s, y]].forEach((p, i) => { c.save(); c.translate(p[0], p[1]); c.rotate(Math.PI / 4); c.fillStyle = G.bases[i] ? G.bases[i].col : '#fff'; c.fillRect(-7, -7, 14, 14); c.strokeRect(-7, -7, 14, 14); c.restore(); });
  c.fillStyle = '#1d1a16'; c.font = 'bold 11px "Trebuchet MS"'; c.textAlign = 'center'; c.fillText('OUTS', x, y + 27);
  for (let i = 0; i < 3; i++) ell(c, x - 16 + i * 16, y + 35, 5, 5, i < G.outs ? '#b3202a' : '#e7dcc4');
}
function render(t) {
  cx.clearRect(0, 0, W, H);
  if (!G) return;
  const g = geo(); drawScene(g, t); drawPeople(g); drawZone(g); drawBall(g); drawFlight(g); drawBasesMini();
}

// ---------- HUD ----------
function teamLabel(i) { return i ? (G.cfg.mode === '2p' ? 'P2' : 'BOT') : 'P1'; }
function updateHUD() {
  if (!G) return; const T = G.teams;
  document.getElementById('scoreBox').innerHTML = `<span>${G.half ? '▼' : '▲'} ${G.inning} / ${G.cfg.innings}</span><span style="font-size:12px;opacity:.8">R · H · E</span>` +
    [0, 1].map(i => `<span style="color:${i ? '#9ecbff' : '#ff9a9a'}">${teamLabel(i)} · ${T[i][0].name}'s Nine${G.half === i ? ' ⚾' : ''}</span><span class="r">${G.score[i]} <small style="color:#dfe6ee;font-size:13px">· ${G.hits[i]} · ${G.errs[i]}</small></span>`).join('');
  const dots = (n, m, col) => Array.from({ length: m }, (_, i) => `<span style="background:${i < n ? col : '#fff'}"></span>`).join('');
  const b = batter(), p = pitcher(), pc = G.pitches[fld()];
  document.getElementById('count').innerHTML =
    `<div>At bat: <b style="color:${b.col}">${b.name}</b> <small>${POS[batSlot()]} · batting ${G.order[bat()] % 9 + 1}</small></div>` +
    `<div>Pitching: <b>${p.name}</b> <small>${pc} pitches${pc > 35 ? ' · tiring' : ''} · C ${catcher().name}</small></div>` +
    `<div><small>On deck: ${onDeck().name}</small></div>` +
    `<div class="dots">B ${dots(G.balls, 3, '#3f8f3a')} &nbsp; S ${dots(G.strikes, 2, '#e0a526')} &nbsp; O ${dots(G.outs, 2, '#b3202a')}</div>` +
    (G.bunt ? '<div style="color:#b3202a">Squared to bunt</div>' : '') + (G.steal ? '<div style="color:#b3202a">Runner leaning to steal!</div>' : '');
  const hb = human(bat()), hp = human(fld()); let s = '';
  if (hb) s += `<div><b>${bat() ? 'P2' : 'P1'} batting:</b> ${bat() ? 'arrows aim bat · Enter swing · M bunt · K steal' : 'WASD or mouse aim bat · Space / click swing · B bunt · E steal'}</div>`;
  if (hp) s += `<div><b>${fld() ? 'P2' : 'P1'} pitching:</b> ${fld() ? '6-0 pitch · arrows aim · L throw · , . / pickoff' : '1-5 pitch · WASD aim · F throw · Z X C pickoff'}</div>` +
    `<div><b>${fld() ? 'P2' : 'P1'} fielding:</b> ${fld() ? 'arrows run the ▼ fielder · Enter switch fielder' : 'WASD runs the ▼ fielder · Q switch fielder'}</div>`;
  if (G.phase === 'flight' && G.flight && G.flight.human) s = `<div style="font-size:15px"><b>FIELD IT!</b> Run the ▼ fielder to the ball (${fld() ? 'arrows' : 'WASD'} or stick)</div>` + s;
  if (window.padsConnected && window.padsConnected()) {
    const pb = [];
    if (hb) pb.push('Bat: stick aim · A swing · X bunt · Y steal');
    if (hp) pb.push('Pitch: stick aim · LB/RB pitch · A throw · X/Y/B pickoff 1st/2nd/3rd', 'Field: stick run · X switch');
    s += `<div><b>🎮 Controller</b><br>${pb.join('<br>')}<br>Start: pause</div>`;
  }
  document.getElementById('help').innerHTML = s;
}
function pitchUI() {
  const el = document.getElementById('pitchUI');
  if (!G || G.phase !== 'ready' || !human(fld())) { el.style.display = 'none'; return; }
  const p = pitcher(), base = fld() ? 6 : 1, p1 = fld() === 0, pk = p1 ? ['Z', 'X', 'C'] : [',', '.', '/'];
  el.style.display = 'flex';
  el.innerHTML = `<div class="uiLabel">${p1 ? 'P1' : 'P2'} pitching · ${p.name}</div>` +
    arsenal(p).map((k, i) => `<button class="btn ${G.ptype === i ? 'sel' : ''}" data-p="${i}" title="${pitchName(p, k)}" ${i === STAR_IDX && G.starUsed ? 'disabled' : ''}>${(base + i) % 10} · ${pitchName(p, k, true)}</button>`).join('') +
    `<button class="btn red" data-throw>Throw (${p1 ? 'F' : 'L'})</button>` +
    [0, 1, 2].filter(i => G.bases[i]).map(i => `<button class="btn navy" data-pk="${i}">Pickoff ${['1st', '2nd', '3rd'][i]} (${pk[i]})</button>`).join('');
}
function batUI() {
  const el = document.getElementById('batUI');
  if (!G || !human(bat()) || !(G.phase === 'ready' || G.phase === 'pitch')) { el.style.display = 'none'; return; }
  const p1 = bat() === 0, s = stealers();
  el.style.display = 'flex';
  el.innerHTML = `<div class="uiLabel">${p1 ? 'P1' : 'P2'} batting · ${batter().name}</div>` +
    `<button class="btn red" data-act="swing" ${G.swing ? 'disabled' : ''}>Swing (${p1 ? 'Space' : 'Enter'})</button>` +
    `<button class="btn ${G.bunt ? 'sel' : ''}" data-act="bunt" ${G.swing ? 'disabled' : ''}>${G.bunt ? 'Bunting ✓' : 'Bunt'} (${p1 ? 'B' : 'M'})</button>` +
    (s.length ? `<button class="btn navy" data-act="steal" ${G.steal || G.phase !== 'ready' ? 'disabled' : ''}>${G.steal ? 'Runners going!' : s.length > 1 ? 'Double steal' : 'Steal ' + ['2nd', '3rd'][s[0]]} (${p1 ? 'E' : 'K'})</button>` : '');
}
document.getElementById('pitchUI').addEventListener('pointerdown', e => { const b = e.target.closest('button'); e.preventDefault(); if (!b || b.disabled || !G) return;
  if (b.dataset.throw != null) throwPitch(); else if (b.dataset.pk != null) pickoff(+b.dataset.pk); else { G.ptype = +b.dataset.p; pitchUI(); } });
document.getElementById('batUI').addEventListener('pointerdown', e => { const b = e.target.closest('button'); e.preventDefault(); if (!b || b.disabled || !G) return; ac();
  ({ swing: doSwing, bunt: toggleBunt, steal: callSteal })[b.dataset.act](); });

// ---------- input ----------
addEventListener('keydown', e => {
  if (!G) return; ac();
  if (e.key === 'Escape') { window.togglePause && window.togglePause(); return; }
  if (paused) return;
  const k = e.key.toLowerCase(), code = e.code;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'Slash', 'Quote'].includes(code)) e.preventDefault();
  if (e.repeat) return;
  if (human(bat())) {
    const p1 = bat() === 0;
    if (p1 ? code === 'Space' : (code === 'Enter' || code === 'NumpadEnter')) doSwing();
    if (k === (p1 ? 'b' : 'm')) toggleBunt();
    if (k === (p1 ? 'e' : 'k')) callSteal();
  }
  if (human(fld()) && G.phase === 'flight' && (fld() === 0 ? k === 'q' : (code === 'Enter' || code === 'NumpadEnter'))) switchFielder();
  if (human(fld()) && G.phase === 'ready') {
    const p1 = fld() === 0, map = p1 ? { w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] } : { arrowup: [0, -1], arrowdown: [0, 1], arrowleft: [-1, 0], arrowright: [1, 0] };
    if (map[k]) { G.aim.x = clamp(G.aim.x + map[k][0], -2, 2); G.aim.y = clamp(G.aim.y + map[k][1], -2, 2); }
    const nums = p1 ? ['1', '2', '3', '4', '5'] : ['6', '7', '8', '9', '0'], ni = nums.indexOf(e.key);
    if (ni >= 0 && !(ni === STAR_IDX && G.starUsed)) { G.ptype = ni; pitchUI(); }
    const pk = (p1 ? ['z', 'x', 'c'] : [',', '.', '/']).indexOf(k); if (pk >= 0) pickoff(pk);
    if (k === (p1 ? 'f' : 'l')) throwPitch();
  }
});
cv.addEventListener('mousedown', () => { ac(); if (G && !paused && human(bat())) doSwing(); });
cv.addEventListener('mousemove', e => { // P1 can also aim the bat with the mouse
  if (!G || paused || bat() !== 0 || G.swing || !(G.phase === 'ready' || G.phase === 'pitch')) return;
  const g = geo(); G.batAim.x = clamp((e.clientX - g.zone[0]) / g.S, -2.3, 2.3); G.batAim.y = clamp((e.clientY - g.zone[1]) / g.S, -2.3, 2.3);
});

let hudSig = '';
function updateHUDLite() { const s = [G.score, G.balls, G.strikes, G.outs, G.inning, G.half, G.order, G.bases.map(Boolean), !!G.steal, G.bunt, G.phase].join(); if (s !== hudSig) { hudSig = s; updateHUD(); batUI(); } }
function loop(ts) { const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts; update(dt); if (G) updateHUDLite(); render(ts / 1000); requestAnimationFrame(loop); }
requestAnimationFrame(loop);
