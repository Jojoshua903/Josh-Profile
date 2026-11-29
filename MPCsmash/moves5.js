// ===== Side + special and down + special: shared helpers and hooks =====
const SIDE_SPC = {}, DOWN_SPC = {};
const foesOf = f => game ? game.fighters.filter(o => o !== f && !o.dead) : [];
const nearestFoe = f => foesOf(f).sort((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x))[0];
// the floor directly under a point (or null)
function floorUnder(x, y) { let best = null; for (const s of STAGE.all) if (x > s.x1 && x < s.x2 && s.y >= y - 2 && (!best || s.y < best.y)) best = s; return best; }
// spawn an effect/projectile with a custom look; r: 0 means it never touches anyone by itself
function fx(f, o) { const p = Object.assign({ type: 'fx', owner: f, vx: 0, vy: 0, g: 0, r: 0, dmg: 0, kb: 0, growth: 0, ang: 45, life: 60 }, o); addProj(p); return projs[projs.length - 1]; }
// hit a fighter straight away (used by zones, traps and grabs)
function hitDirect(t, f, h, dir) {
  if (t.dead || t.inv > 0 || t.grabbedBy) return false;
  applyHit(t, Object.assign({ dmg: 0, kb: 0, growth: 0, ang: 45 }, h), f, dir || Math.sign(t.x - f.x) || f.facing);
  return true;
}
// a falling object settles on the first floor it reaches
function settle(p, off) {
  if (p.landed || p.vy < 0) return false;
  const ny = p.y + p.vy + (p.g || 0);
  const s = STAGE.all.find(s => p.x > s.x1 && p.x < s.x2 && p.y + off <= s.y + 2 && ny + off >= s.y - 1);
  if (!s) return false;
  p.landed = true; p.y = s.y - off; p.vx = p.vy = 0; p.g = 0; p.floor = s;
  return true;
}
// keeps a ground-crawler glued to the floor; returns false when it runs off the edge
function hug(p, off) {
  const s = floorUnder(p.x, p.y + off - 4);
  if (!s || s.y - (p.y + off) > 6) return false;
  p.y = s.y - off; return true;
}
// remove an owner's older copies of something so only `max` exist at once
function capOwned(f, kind, max) {
  const mine = projs.filter(q => q.owner === f && q.kind === kind && q.life > 0);
  while (mine.length >= max) { const q = mine.shift(); q.life = 0; burst(q.x, q.y, '#ffffff', 6, 2, 3); }
}
const follow = (f, dx, dy) => p => { p.x = f.x + f.facing * dx; p.y = f.y + dy; p.face = f.facing; };

// projectiles: custom per-frame behaviour, then the normal rules; clear away temporary platforms
{
  const base = updateProjs;
  updateProjs = function () {
    for (const p of projs) if (p.upd && p.life > 0) p.upd(p);
    base();
    for (let i = STAGE.all.length - 1; i >= 0; i--) {
      const s = STAGE.all[i];
      if (s.temp && !projs.includes(s.src)) {
        STAGE.all.splice(i, 1);
        if (game) game.fighters.forEach(o => { if (o.ground === s) o.ground = null; });
      }
    }
  };
}
// projectiles with their own drawing
{
  const base = drawProj;
  drawProj = function (p) {
    if (!p.drawFn) return base(p);
    cx.save(); cx.translate(p.x, p.y);
    try { p.drawFn(cx, p); } catch (e) { }
    cx.restore();
  };
}
// hits: counters, shells, armour, power-ups and on-hit effects
{
  const base = applyHit;
  applyHit = function (t, h, atk, dirX) {
    const a = t.act;
    if (a && a.counter && !t.shielding && atk !== t && a.counter(t, h, atk)) return;
    if (a && a.shell && a.shell(a.t)) { // fully protected
      ring(t.x, t.y - t.h / 2, '#a6dc6e', 46); sfx.block(); atk.lag = Math.max(atk.lag, 6);
      if (atk !== t && Math.abs(atk.x - t.x) < 120) atk.vx = Math.sign(atk.x - t.x) * 5;
      return;
    }
    if (atk.powerUp > 0 && h.dmg > 0) {
      h = Object.assign({}, h, { dmg: Math.round(h.dmg * 1.6), kb: h.kb * 1.25 }); atk.powerUp = 0;
      floatText(t.x, t.y - t.h - 40, 'ESPRESSO POWER!', '#c47a1e');
    }
    if (t.armor > 0 && !t.shielding) { // takes the damage but doesn't budge
      t.dmg = Math.min(999, t.dmg + h.dmg); atk.dealt += h.dmg; t.lastHitBy = atk; t.shakeDmg = 10;
      floatText(t.x, t.y - t.h / 2 - 30, h.dmg + '%', atk.def.accent); ring(t.x, t.y - t.h / 2, '#ffd23f', 36); sfx.block();
      return;
    }
    const blocked = t.shielding;
    base(t, h, atk, dirX);
    if (!blocked) { t.usedSide = false; t.bubbled = 0; if (h.onHit) h.onHit(t, h, atk, dirX); }
  };
}
// timed effects on fighters: speed boost, slowness, burning, armour, power-up, bubble
{
  const base = Fighter.prototype.update;
  Fighter.prototype.update = function (inp) {
    if (this.dead) { this.boost = this.slow = this.burn = this.armor = this.powerUp = this.bubbled = 0; return base.call(this, inp); }
    if (this.burn > 0 && --this.burn % 30 === 0) {
      this.dmg = Math.min(999, this.dmg + 1); if (this.burnBy) this.burnBy.dealt += 1;
      floatText(this.x, this.y - this.h - 10, '1%', '#ff8c1a');
    }
    if (this.armor > 0) this.armor--;
    if (this.powerUp > 0) this.powerUp--;
    if (this.bubbled > 0) { this.bubbled--; this.vy = -1.4; this.vx *= 0.9; this.ground = null; this.stun = Math.max(this.stun, 2); if (!this.bubbled) { sfx.poof(); burst(this.x, this.y - this.h / 2, '#bde0fe', 12, 3, 4); this.stun = 0; } }
    const boost = this.boost > 0, slow = this.slow > 0;
    if (boost) this.boost--; if (slow) this.slow--;
    if (!boost && !slow) return base.call(this, inp);
    const d = this.def, k = (boost ? 1.45 : 1) * (slow ? 0.5 : 1);
    this.def = Object.assign(Object.create(d), { speed: d.speed * k, airSpeed: d.airSpeed * k, jump: d.jump * (boost ? 1.12 : slow ? 0.85 : 1) });
    try { base.call(this, inp); } finally { this.def = d; }
  };
}
// status looks around fighters
{
  const base = drawFighter;
  drawFighter = function (f) {
    if (!f.dead && f.armor > 0) { cx.globalAlpha = 0.25 + 0.12 * Math.sin(frame * 0.3); ell(cx, f.x, f.y - f.h / 2, f.w * 0.8, f.h * 0.65, '#ffd23f'); cx.globalAlpha = 1; }
    base(f);
    if (f.dead) return;
    const a = f.act;
    if (a && a.shell && a.shell(a.t)) { // CocoDun hiding inside the coconut
      cx.fillStyle = rg(cx, f.x - 8, f.y - 40, 4, 36, [[0, '#a6dc6e'], [0.6, '#6fb23f'], [1, '#4a8a28']]);
      cx.beginPath(); cx.ellipse(f.x, f.y - 28, 28, 29, 0, 0, Math.PI * 2); cx.fill();
      ell(cx, f.x, f.y - 54, 15, 4.5, '#f7f6ea');
      cx.strokeStyle = 'rgba(40,90,20,.3)'; cx.lineWidth = 1.5; for (let k = -2; k <= 2; k++) { cx.beginPath(); cx.ellipse(f.x, f.y - 28, Math.abs(k) * 9 + 2, 28, 0, -Math.PI / 2, Math.PI / 2); cx.stroke(); }
    }
    if (f.bubbled > 0) { cx.beginPath(); cx.arc(f.x, f.y - f.h / 2, f.h * 0.7, 0, Math.PI * 2); cx.fillStyle = 'rgba(189,224,254,.3)'; cx.fill(); cx.strokeStyle = 'rgba(120,180,230,.85)'; cx.lineWidth = 2.5; cx.stroke(); ell(cx, f.x - f.h * 0.25, f.y - f.h * 0.8, 6, 3.5, 'rgba(255,255,255,.85)', -0.6); }
    if (f.boost > 0 && frame % 3 === 0) parts.push({ x: f.x - f.facing * f.w * 0.5, y: f.y - Math.random() * f.h, vx: -f.facing * 4, vy: 0, life: 10, max: 10, col: frame % 6 ? '#111' : '#fff', size: 3, type: 'streak' });
    if (f.burn > 0 && frame % 4 === 0) parts.push({ x: f.x + (Math.random() - 0.5) * f.w, y: f.y - Math.random() * f.h, vx: 0, vy: -1.5, life: 18, max: 18, col: Math.random() < 0.5 ? '#ff8c1a' : '#ffd23f', size: 3, type: 'dot' });
    if (f.slow > 0 && frame % 6 === 0) parts.push({ x: f.x + (Math.random() - 0.5) * f.w, y: f.y - f.h * 0.3, vx: 0, vy: 0.6, life: 20, max: 20, col: '#e9b500', size: 3, type: 'dot' });
    if (f.powerUp > 0 && frame % 5 === 0) parts.push({ x: f.x + (Math.random() - 0.5) * 16, y: f.y - f.h - 4, vx: 0, vy: -1, life: 24, max: 24, col: 'rgba(255,255,255,.8)', size: 4, type: 'dot' });
  };
}
