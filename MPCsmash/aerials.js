// ===== Aerial smash attacks: hold smash in the air for a different move per direction =====
// charging in the air hovers (the fall is slowed) and fills up faster than on the ground
const AIR_CHARGE = 36; // frames to a full charge in the air (60 on the ground)
const AIR_SMASH = {
  side: 'Comet Dash', spin: 'Cyclone', up: 'Sky Splitter', down: 'Meteor Slam'
};

// scales a fighter's own attack so heavy hitters stay heavy in the air too
function airBox(src, k, o) {
  const m = 1 + k;
  return Object.assign({ dmg: Math.round(src.dmg * 1.35 * m), kb: src.kb + 2 + k * 2, growth: src.growth * (1.2 + k * 0.35) }, o);
}
function airTrail(f, col, n) {
  for (let i = 0; i < n; i++) parts.push({ x: f.x + (Math.random() - 0.5) * f.w, y: f.y - Math.random() * f.h, vx: -f.vx * 0.3, vy: -f.vy * 0.3, life: 14, max: 14, col, size: 3 + Math.random() * 3, type: 'dot' });
}

const AIR_MAKERS = {
  // forward: a fast lunge through the air, sends at a low angle
  side(f, k) {
    const src = f.def.atk.side, b = airBox(src, k, { ox: f.w / 2 + 24, oy: -f.h * 0.5, w: 74 + k * 16, h: 52, ang: 30 });
    return {
      kind: 'side', dur: 30, box: t => t >= 6 && t < 13 ? b : null,
      update(f, t) {
        if (t < 6) { f.vx *= 0.6; f.vy = Math.min(f.vy, 0.5); }
        if (t === 6) { f.vx = f.facing * (8 + k * 4); f.vy = -1.5; sfx.swing(); }
        if (t >= 6 && t < 13) { f.vy = Math.min(f.vy, 1); airTrail(f, f.def.accent, 2); }
        if (t >= 13) f.vx *= 0.9;
      }
    };
  },
  // no direction: spins in place, a few small hits that pull in, then a big final hit
  spin(f, k) {
    const src = f.def.atk.fwd || f.def.atk.side, rr = f.w + 46 + k * 12;
    const pull = { ox: 0, oy: -f.h * 0.5, w: rr, h: f.h + 30, dmg: 2, kb: 3, growth: 0, ang: 80, both: true };
    const fin = airBox(src, k, { ox: 0, oy: -f.h * 0.5, w: rr + 14, h: f.h + 40, ang: 50, both: true });
    return {
      kind: 'side', dur: 34, multi: 5, spinY: true,
      box: t => t >= 6 && t < 20 ? pull : t >= 20 && t < 25 ? fin : null,
      update(f, t) {
        f.vx *= 0.9; f.vy = Math.min(f.vy, 1.2);
        if (t === 6 || t === 13) sfx.swing();
        if (t === 20) { sfx.smash(k); ring(f.x, f.y - f.h / 2, f.def.accent, rr * 0.7); }
        if (t >= 6 && t < 25 && t % 2 === 0) airTrail(f, '#ffffff', 1);
      }
    };
  },
  // up: a short rise into a wide arc above the head
  up(f, k) {
    const src = f.def.atk.up, b = airBox(src, k, { ox: 4, oy: -f.h - 16, w: f.w + 56 + k * 14, h: 62, ang: 86 });
    return {
      kind: 'up', dur: 30, box: t => t >= 5 && t < 12 ? b : null,
      update(f, t) {
        if (t < 5) { f.vx *= 0.7; f.vy = Math.min(f.vy, 0.5); }
        if (t === 5) { f.vy = -7 - k * 2; sfx.swing(); }
        if (t >= 5 && t < 12) airTrail(f, f.def.accent, 1);
      }
    };
  },
  // down: freeze, then dive straight down; spikes anyone below and shakes the floor on landing
  down(f, k) {
    const src = f.def.atk.down || f.def.atk.up, b = airBox(src, k, { ox: 0, oy: -f.h * 0.2, w: f.w + 22, h: f.h * 0.6 + 26, ang: -75 });
    return {
      kind: 'down', dur: 40, meteor: true, box: t => t >= 8 && t < 32 && !(f.act && f.act.done) ? b : null,
      update(f, t) {
        const a = f.act;
        if (t < 8) { f.vx *= 0.5; f.vy = -0.6; }
        if (t === 8) { sfx.swing(); ring(f.x, f.y - f.h / 2, '#ffffff', 34); }
        if (a.hit.size && !a.done) { a.done = true; f.vy = -8; f.vx *= 0.3; } // hit someone: bounce back up, dive is over
        if (t >= 8 && t < 32 && !a.done) { f.vy = 15 + k * 3; f.vx *= 0.85; airTrail(f, frame % 2 ? '#ff8c1a' : '#ffd23f', 2); }
      }
    };
  }
};

{
  const base = makeSmash;
  makeSmash = function (f, dir, k) {
    if (f.ground) return base(f, dir, k);
    const c = f.act && f.act.kind === 'charge' ? f.act : null;
    const aim = (c && c.aim) || (dir === 'up' ? 'up' : dir === 'dsmash' ? 'down' : 'side');
    k = Math.min(1, k * 60 / AIR_CHARGE);
    const a = AIR_MAKERS[aim](f, k);
    if (k > 0.9) floatText(f.x, f.y - f.h - 30, AIR_SMASH[aim] + '!', f.def.accent);
    sfx.smash(k);
    return Object.assign({ t: 0, hit: new Set(), smash: true, k, ctrl: false, air: true, airSmash: aim }, a);
  };
}

// charging in the air: track the aim (no direction = Cyclone), hover, release on its own when full
{
  const base = Fighter.prototype.update;
  Fighter.prototype.update = function (inp) {
    const a = this.act;
    if (a && a.kind === 'charge' && !this.ground && !this.dead) {
      const dir = (inp.r ? 1 : 0) - (inp.l ? 1 : 0);
      if (inp.u) a.aim = 'up'; else if (inp.d) a.aim = 'down'; else if (dir) a.aim = 'side'; else if (!a.aim) a.aim = 'spin';
      if (a.t >= AIR_CHARGE + 20) inp = Object.assign({}, inp, { smash: false }); // can't hold forever in the air
    }
    base.call(this, inp);
    const b = this.act;
    if (b && b.kind === 'charge' && !this.ground && !this.dead) {
      if (this.vy > 1.4) this.vy = 1.4;
      b.charge = Math.min(60, b.t * 60 / AIR_CHARGE); // fills the meter at the air speed
    }
  };
}

// Meteor Slam hitting the floor: shockwave that pops up anyone close by, plus a longer landing
{
  const base = Fighter.prototype.land;
  Fighter.prototype.land = function (p) {
    const a = this.act, slam = a && a.meteor && !a.done && a.t >= 8 && this.hitstun <= 0;
    base.call(this, p);
    if (!slam) return;
    const k = a.k || 0, src = this.def.atk.down || this.def.atk.up;
    this.lag = 14; shake = Math.max(shake, 8 + k * 8); sfx.smash(k);
    ring(this.x, p.y, '#ffffff', 70 + k * 30); burst(this.x, p.y, '#c9b28a', 16, 5, 4); burst(this.x, p.y, this.def.accent, 10, 4, 3);
    const reach = 80 + this.w * 0.5 + k * 30;
    for (const o of foesOf(this)) {
      if (a.hit.has(o) || Math.abs(o.x - this.x) > reach || Math.abs(o.y - p.y) > 30) continue;
      hitDirect(o, this, { dmg: Math.round(src.dmg * 0.6 + k * 4), kb: 6 + k * 2, growth: 0.08, ang: 70 });
    }
  };
}
