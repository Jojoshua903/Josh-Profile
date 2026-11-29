// ===== Polish: more animation and quality-of-life touches =====
// animation: dust when landing, jumping, running and turning · sparks on every hit · a light beam when someone is KO'd
//            smoke behind fighters flying from a big hit · a squash right before attacks · a soft idle breath
// quality of life: controller rumble · Restart in the pause menu (or R) · auto-pause when the window loses focus
//            or a controller disconnects · keys pressed while paused no longer leak into the fight
//            · the game remembers your last fighters, skins, stage, stocks, bot level, stage size and music

// ----- new particle looks: dust puffs, hit sparks, KO beams and quick screen flashes -----
const DUST_COL = '#ebe4d6';
function dust(x, y, n, spread, dir) {
  for (let i = 0; i < n; i++) parts.push({
    x: x + (Math.random() - 0.5) * spread, y: y - 2, vx: dir === undefined ? (Math.random() - 0.5) * 2.4 : dir * (0.6 + Math.random() * 1.6), vy: -0.3 - Math.random() * 0.6,
    life: 20 + Math.random() * 10, max: 30, col: DUST_COL, size: 4 + Math.random() * 4, type: 'dust'
  });
}
{
  const base = drawParts;
  drawParts = function () {
    base();
    for (const p of parts) {
      const a = Math.max(0, p.life / p.max);
      if (p.type === 'dust') { cx.globalAlpha = a * 0.55; const r = p.size * (1.7 - a * 0.7); ell(cx, p.x, p.y, r, r * 0.75, p.col); }
      else if (p.type === 'spark') { // a star-shaped flash where the hit landed
        cx.globalAlpha = a; const r = p.r * (1.25 - a * 0.6);
        cx.save(); cx.translate(p.x, p.y); cx.rotate(p.rot);
        for (let i = 0; i < 8; i++) { const g = i * Math.PI / 4, l = i % 2 ? r * 0.55 : r; line(cx, Math.cos(g) * r * 0.25, Math.sin(g) * r * 0.25, Math.cos(g) * l, Math.sin(g) * l, i % 2 ? p.col : '#ffffff', 3 * a + 1); }
        cx.restore();
      } else if (p.type === 'kobeam') { // a wide beam of light shooting in from where the fighter flew out
        cx.save(); cx.translate(p.x, p.y); cx.rotate(p.ang); cx.globalAlpha = a * 0.85;
        const L = 900, w = 70 * a + 10, g = cx.createLinearGradient(0, 0, L, 0);
        g.addColorStop(0, '#ffffff'); g.addColorStop(0.15, p.col); g.addColorStop(1, 'rgba(255,255,255,0)');
        cx.fillStyle = g; cx.beginPath(); cx.moveTo(0, -w * 0.15); cx.lineTo(L, -w); cx.lineTo(L, w); cx.lineTo(0, w * 0.15); cx.closePath(); cx.fill();
        cx.restore();
      } else if (p.type === 'flash') { cx.globalAlpha = a * 0.35; cx.fillStyle = p.col; cx.fillRect(cam.x - 3000, cam.y - 3000, 6000, 6000); }
    }
    cx.globalAlpha = 1;
  };
}

// ----- controller rumble (only on controllers that support it; everything else ignores it) -----
function rumble(f, strength, ms) {
  if (!f || f.brain || !(f.idx === 0 || f.idx === 1) || typeof PAD === 'undefined' || !PAD.use[f.idx]) return;
  try {
    const gp = padFor(f.idx, padList()), act = gp && gp.vibrationActuator;
    if (!act || !act.playEffect) return;
    const pr = act.playEffect('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: Math.min(1, strength), weakMagnitude: Math.min(1, strength * 0.7) });
    if (pr && pr.catch) pr.catch(() => { });
  } catch (e) { }
}

// ----- fighter animation -----
{
  const base = Fighter.prototype.update;
  Fighter.prototype.update = function (inp) {
    const wasGround = this.ground, wasAct = this.act, jumps0 = this.jumps, face0 = this.facing;
    base.call(this, inp);
    if (this.dead || !game) return;
    if (wasGround && !this.ground && this.vy < -6 && !this.hitstun) dust(this.x, wasGround.y, 5, this.w * 0.6); // jumped off the floor
    else if (!this.ground && this.jumps < jumps0) dust(this.x, this.y, 4, this.w * 0.5); // double jump: a puff under the feet
    if (this.ground && !this.act && !this.hitstun) {
      const sp = Math.abs(this.vx);
      if (sp > this.def.speed * 0.75 && (frame + this.idx * 5) % 9 === 0) dust(this.x - Math.sign(this.vx) * this.w * 0.3, this.y, 1, 6, -Math.sign(this.vx));
      if (this.facing !== face0 && sp > 2.5) dust(this.x, this.y, 3, 10, -this.facing); // skid when turning around at speed
    }
    // a quick squash as an attack starts, and a soft breath while standing still
    const a = this.act;
    if (a && a !== wasAct) {
      const s = { side: 0.86, fwd: 0.93, spc: 0.92, up: 1.14, upspc: 1.16, down: 1.08, charge: 0.9, grab: 0.94 }[a.kind];
      if (s) this.squash = s;
    } else if (!a && this.ground && !this.hitstun && !this.stun && !this.shielding && Math.abs(this.vx) < 0.5 && Math.abs(this.squash - 1) < 0.03) {
      this.squash = 1 + Math.sin((frame + this.idx * 40) * 0.07) * 0.018;
    }
    // flying away after a big hit leaves a trail of smoke
    if (this.hitstun > 0 && Math.hypot(this.vx, this.vy) > 9 && frame % 2 === 0) parts.push({ x: this.x, y: this.y - this.h / 2, vx: 0, vy: -0.2, life: 26, max: 26, col: '#d9d4cc', size: 6 + Math.random() * 3, type: 'dust' });
  };
}
{ // landing dust, more for harder landings
  const base = Fighter.prototype.land;
  Fighter.prototype.land = function (p) {
    const vy = this.vy, hurt = this.hitstun > 0;
    base.call(this, p);
    if (this.ground !== p || hurt || vy <= 3) return;
    dust(this.x, p.y, Math.min(8, 2 + Math.round(vy / 2)), this.w * 0.9);
    if (vy > 9) shake = Math.max(shake, 1.5);
  };
}
{ // hit sparks and rumble
  const base = applyHit;
  applyHit = function (t, h, atk, dirX) {
    const blocked = t.shielding, before = t.dmg;
    const r = base(t, h, atk, dirX);
    const dealt = t.dmg - before;
    if (!blocked && dealt > 0) {
      parts.push({ x: t.x - (dirX || 1) * t.w * 0.25, y: t.y - t.h / 2, life: 10, max: 10, r: 18 + dealt * 1.6, rot: Math.random(), col: atk && atk.def ? atk.def.accent : '#ffd23f', type: 'spark' });
      if (dealt >= 12) parts.push({ life: 6, max: 6, col: '#ffffff', type: 'flash' });
      rumble(t, 0.25 + dealt / 18, 90 + dealt * 8); rumble(atk, 0.2, 60);
    } else if (blocked) rumble(t, 0.15, 50);
    return r;
  };
}
{ // KO: a beam of light, a flash and a big rumble
  const base = Fighter.prototype.ko;
  Fighter.prototype.ko = function () {
    if (this.dead) return base.call(this);
    const killer = this.lastHitBy, x = Math.max(-60, Math.min(W + 60, this.x)), y = Math.max(-40, Math.min(H + 40, this.y - this.h / 2));
    base.call(this);
    parts.push({ x, y, ang: Math.atan2((STAGE.main.y - 160) - y, STAGE.cx - x), life: 40, max: 40, col: this.def.accent, type: 'kobeam' });
    parts.push({ life: 8, max: 8, col: '#ffffff', type: 'flash' });
    rumble(this, 1, 320); rumble(killer, 0.5, 160);
  };
}

// ----- pause menu: Restart, a controller hint, and no leftover key presses after moving on -----
function restartMatch() {
  if (!game) return;
  togglePausePanel(false);
  for (const k in pressed) pressed[k] = false;
  startMatch();
}
$('btnRestart').onclick = restartMatch;
{
  const base = resumeFight;
  resumeFight = function () { for (const k in pressed) pressed[k] = false; base(); };
  $('btnResume').onclick = () => resumeFight();
  $('btnResume2').onclick = () => resumeFight();
}
{
  const base = openPause;
  openPause = function () {
    base();
    const pads = PAD.use[0] || PAD.use[1];
    $('pausePadTip').style.display = pads ? '' : 'none';
    $('pauseKeysTip').style.display = PAD.use[0] && PAD.use[1] ? 'none' : '';
  };
}
{
  const base = onMenuKey;
  onMenuKey = function (code) {
    if (scr === 'paused' && code === 'KeyR' && !allMovesOpen() && $('movesBox').style.display === 'none') { restartMatch(); return; }
    base(code);
  };
}

// ----- auto-pause when the window loses focus or a controller drops out mid-fight -----
function autoPause() { if (scr === 'fight' && game && !game.over) openPause(); }
addEventListener('blur', autoPause);
document.addEventListener('visibilitychange', () => { if (document.hidden) autoPause(); });
addEventListener('gamepaddisconnected', () => {
  if (!(PAD.use[0] || PAD.use[1]) || scr !== 'fight') return;
  autoPause(); toast('Controller disconnected: the game is paused');
});

// ----- remember the last setup -----
const LAST_KEY = 'mpc_last';
{
  try {
    const L = JSON.parse(localStorage.getItem(LAST_KEY) || 'null');
    if (L) {
      if ([1, 2, 3, 5].includes(L.stocks)) cfg.stocks = L.stocks;
      if ([0, 1, 2].includes(L.botLevel)) cfg.botLevel = L.botLevel;
      if (STAGE_SIZES[L.stageSize]) cfg.stageSize = L.stageSize;
      if (MUSIC_LIST.some(m => m.id === L.music)) sel.music = L.music;
      const si = STAGES.findIndex(s => s.id === L.stage);
      if (si >= 0) sel.stage = sel.stageCur = si;
      (L.fighters || []).slice(0, 2).forEach((id, s) => {
        const i = CHARS.findIndex(c => c.id === id); if (i < 0) return;
        sel.cur[s] = sel.pick[s] = i;
        sel.skin[s] = Math.max(0, Math.min(CHARS[i].skins.length - 1, (L.skins || [])[s] || 0));
      });
      chips('stockChips', [1, 2, 3, 5], 'stocks'); chips('botChips', [0, 1, 2], 'botLevel', ['Easy', 'Normal', 'Hard']);
      renderSizeChips(); renderMusic();
    }
  } catch (e) { }
  const base = startMatch;
  startMatch = function () {
    base();
    try {
      localStorage.setItem(LAST_KEY, JSON.stringify({
        stocks: cfg.stocks, botLevel: cfg.botLevel, stageSize: cfg.stageSize, music: sel.music,
        stage: STAGES[sel.stage] && STAGES[sel.stage].id, fighters: sel.pick.map(i => CHARS[i] && CHARS[i].id), skins: sel.skin
      }));
    } catch (e) { }
  };
}
