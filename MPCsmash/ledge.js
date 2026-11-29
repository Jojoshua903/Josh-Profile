// ===== Ledge grab: falling fighters catch the corner of the main stage =====
DASH.add('shadowstep');
const LEDGE_HANG = 300; // frames before they lose grip and drop
function ledgeTaken(side, me) { return game && game.fighters.some(o => o !== me && o.ledge && o.ledge.side === side); }
function ledgeSpot(f, side) { const m = STAGE.main; return { x: side < 0 ? m.x1 - f.w / 2 - 1 : m.x2 + f.w / 2 + 1, y: m.y + f.h * 0.62 }; }
{
  const base = Fighter.prototype.update;
  Fighter.prototype.update = function (inp) {
    if (this.dead || !this.ledge) {
      if (this.dead) this.ledge = null;
      base.call(this, inp);
      if (this.ledgeCd > 0) this.ledgeCd--;
      if (!this.dead && !this.ledge) this.tryLedge(inp);
      return;
    }
    // hanging on the ledge
    const L = this.ledge, m = STAGE.main, s = L.side, sp = ledgeSpot(this, s);
    L.t++; if (this.inv > 0) this.inv--; if (this.cool > 0) this.cool--;
    this.x = sp.x; this.y = sp.y; this.vx = this.vy = 0; this.ground = null; this.facing = -s; this.act = null;
    const toward = s < 0 ? inp.r : inp.l, away = s < 0 ? inp.lP : inp.rP;
    if (inp.jumpP || inp.atkP || inp.spcP || (toward && L.t > 8)) { // climb up onto the stage
      this.ledge = null; this.x = s < 0 ? m.x1 + this.w / 2 + 6 : m.x2 - this.w / 2 - 6; this.y = m.y; this.ground = m;
      this.inv = Math.max(this.inv, 10); this.squash = 1.15; sfx.jump(); this.ledgeCd = 20;
      if (inp.jumpP) { this.vy = -this.def.jump * 0.85; this.ground = null; }
    } else if (inp.downP || away || L.t > LEDGE_HANG) { // let go
      this.ledge = null; this.ledgeCd = 40; this.vy = 1; this.x += s * 6;
    }
  };
  Fighter.prototype.tryLedge = function (inp) {
    if (this.ledgeCd > 0 || this.ground || this.vy <= 0 || this.hitstun > 0 || this.grabbedBy || this.grabbing || this.stun > 0 || this.bubbled > 0 || inp.d) return;
    if (this.act && !this.act.isUp && this.act.kind !== 'dodge') return; // only while falling freely (or after a recovery move)
    const m = STAGE.main, top = this.y - this.h;
    if (top > m.y + 8 || this.y < m.y + 4) return; // the corner has to be at hand height
    for (const s of [-1, 1]) {
      const edge = s < 0 ? m.x1 : m.x2, dx = (this.x - edge) * s; // positive = outside the stage
      if (dx < -6 || dx > this.w / 2 + 34 || ledgeTaken(s, this)) continue;
      this.ledge = { side: s, t: 0 }; this.act = null;
      this.jumps = this.def.airJumps; this.usedUp = false; this.helpless = false; this.usedSide = false; this.usedDodge = false;
      this.inv = Math.max(this.inv, 40);
      const sp = ledgeSpot(this, s); this.x = sp.x; this.y = sp.y; this.vx = this.vy = 0;
      tone(500, 0.06, 'triangle', 0.05); ring(edge, m.y, '#ffffff', 22);
      return;
    }
  };
}
// getting hit or grabbed knocks you off the ledge
{
  const base = applyHit;
  applyHit = function (t, h, atk, dirX) { t.ledge = null; t.ledgeCd = 30; return base(t, h, atk, dirX); };
}
// hanging pose: flippers/arms reaching up to the corner
{
  const basePose = Fighter.prototype.pose;
  Fighter.prototype.pose = function () { const p = basePose.call(this); if (this.ledge) { p.atk = 'up'; p.air = true; p.run = false; } return p; };
}
