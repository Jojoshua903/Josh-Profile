// ===== Sound =====
let AC = null;
function ac() { try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { } return AC; }
function tone(f, d = 0.1, type = 'square', v = 0.05, slide = 0) {
  const a = ac(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + d + 0.02);
}
// noise samples are made once per length and reused (3 versions each so hits don't all sound identical)
const NOISE_BUFS = {};
function noiseBuf(a, d) {
  const list = NOISE_BUFS[d] || (NOISE_BUFS[d] = []);
  if (list.length < 3) {
    const b = a.createBuffer(1, Math.max(1, Math.floor(a.sampleRate * d)), a.sampleRate), ch = b.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length);
    list.push(b); return b;
  }
  return list[Math.floor(Math.random() * list.length)];
}
function noise(d = 0.2, v = 0.15, freq = 1200) {
  const a = ac(); if (!a) return;
  const b = noiseBuf(a, d);
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = v;
  s.buffer = b; s.connect(f).connect(g).connect(a.destination); s.start();
}
const SCALE = [523, 587, 659, 784, 880, 1047];
const sfx = {
  jump: () => tone(380, 0.12, 'triangle', 0.05, 300),
  swing: () => noise(0.08, 0.06, 2500),
  hit: (p) => { tone(160 + p * 3, 0.12, 'square', 0.07, -80); noise(0.1, 0.12, 1800); },
  ko: () => { noise(0.7, 0.3, 700); tone(90, 0.6, 'sawtooth', 0.08, -50); },
  note: (i) => tone(SCALE[i % SCALE.length], 0.25, 'triangle', 0.06),
  throw: () => tone(600, 0.08, 'triangle', 0.04, -200),
  boom: () => { noise(0.35, 0.22, 900); tone(120, 0.25, 'square', 0.05, -60); },
  count: (hi) => tone(hi ? 880 : 440, hi ? 0.45 : 0.18, 'square', 0.05),
  charge: (t) => tone(180 + t * 9, 0.07, 'sawtooth', 0.025),
  smash: (k) => { noise(0.25, 0.12 + k * 0.1, 1400); tone(140, 0.3, 'square', 0.05 + k * 0.03, -90); },
  boing: () => tone(250, 0.3, 'sine', 0.08, 700),
  poof: () => noise(0.25, 0.1, 600),
  block: () => tone(900, 0.08, 'sine', 0.06, -300),
  shieldBreak: () => { tone(1200, 0.5, 'square', 0.05, -1000); noise(0.4, 0.15, 3000); },
  grab: () => tone(220, 0.1, 'square', 0.05, 120),
  up: () => tone(300, 0.25, 'triangle', 0.05, 600)
};

// ===== Particles & projectiles =====
let parts = [], projs = [], shake = 0, hitstop = 0, frame = 0;
function burst(x, y, col, n, spd, size) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = spd * (0.3 + Math.random());
    parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 30 + Math.random() * 20, max: 50, col, size: size * (0.5 + Math.random()), type: 'dot' });
  }
}
function ring(x, y, col, r) { parts.push({ x, y, life: 18, max: 18, col, r, type: 'ring' }); }
function floatText(x, y, txt, col) { parts.push({ x, y, vy: -1.2, vx: 0, life: 45, max: 45, txt, col, type: 'text' }); }

function addProj(o) { projs.push(Object.assign({ t: 0, life: 120, g: 0, r: 12, pierce: false, hitSet: new Set() }, o)); }

// ===== Specials =====
const SPECIALS = {
  slide(f) {
    sfx.swing();
    return {
      dur: 36, update(f, t) {
        if (t < 6) f.vx *= 0.7;
        else if (t < 28) { f.vx = f.facing * 11 * (1 - (t - 6) / 45); if (!f.ground) f.vy = Math.min(f.vy, 2.5); }
        else f.vx *= 0.8;
      },
      box: t => t >= 6 && t < 28 ? { ox: 16, oy: -16, w: 64, h: 30, dmg: 9, kb: 6, growth: 0.1, ang: 32 } : null, slide: true, ctrl: false
    };
  },
  cheese(f) {
    return {
      dur: 22, update(f, t) {
        if (t === 6) {
          if (projs.filter(p => p.owner === f && p.type === 'cheese').length < 2) {
            sfx.throw(); addProj({ type: 'cheese', owner: f, x: f.x + f.facing * 22, y: f.y - 30, vx: f.facing * 9.5, vy: -2, g: 0.12, r: 11, dmg: 6, kb: 4, growth: 0.07, ang: 30, life: 90 });
          }
        }
        if (!f.ground) f.vy = Math.min(f.vy, 4);
      }, box: () => null, ctrl: true
    };
  },
  present(f) {
    return {
      dur: 26, update(f, t) {
        if (t === 8) { sfx.throw(); addProj({ type: 'present', owner: f, x: f.x + f.facing * 20, y: f.y - 40, vx: f.facing * 6.5, vy: -8, g: 0.38, r: 13, dmg: 4, kb: 3, growth: 0.05, ang: 45, life: 150 }); }
      }, box: () => null, ctrl: true, cool: 50
    };
  },
  gust(f) {
    return {
      dur: 42, update(f, t) {
        f.vx *= 0.85; if (!f.ground) f.vy = Math.min(f.vy, 1.5);
        if (t === 10) { sfx.boom(); }
        if (t >= 10 && t < 28 && t % 2 === 0) parts.push({ x: f.x + f.facing * 30, y: f.y - 20 - Math.random() * 40, vx: f.facing * (9 + Math.random() * 4), vy: 0, life: 18, max: 18, col: OWEN_BANDS[(t / 2) % 6 | 0], size: 4, type: 'streak' });
      },
      box: t => t >= 10 && t < 26 ? { ox: 80, oy: -38, w: 120, h: 84, dmg: 5, kb: 9.5, growth: 0.05, ang: 18 } : null, ctrl: false, cool: 30
    };
  },
  notes(f) {
    return {
      dur: 36, update(f, t) {
        if (t === 6 || t === 14 || t === 22) {
          const i = (t - 6) / 8; sfx.note(i * 2 + (frame % 2));
          addProj({ type: 'note', owner: f, x: f.x + f.facing * 24, y: f.y - 46, baseY: f.y - 46, vx: f.facing * 7.5, vy: 0, r: 11, dmg: 4, kb: 3.5, growth: 0.06, ang: 40, life: 70, phase: i * 2, col: ['#7b5cff', '#2ec4b6', '#ff7b54'][i] });
        }
        if (!f.ground) f.vy = Math.min(f.vy, 2.5);
      }, box: () => null, ctrl: true, cool: 20
    };
  },
  cubes(f) {
    return {
      dur: 30, update(f, t) {
        if (t === 8) {
          sfx.throw();
          addProj({ type: 'plate', owner: f, x: f.x + f.facing * 22, y: f.y - 30, vx: f.facing * 8.5, vy: 0, g: 0.04, r: 14, dmg: 5, kb: 4.5, growth: 0.08, ang: 35, life: 80 });
          for (let i = 0; i < 4; i++) addProj({ type: 'cube', owner: f, x: f.x + f.facing * 20, y: f.y - 34, vx: f.facing * (3 + i * 1.6), vy: -6 - i * 0.8, g: 0.35, r: 7, dmg: 3, kb: 3, growth: 0.04, ang: 45, life: 90, spin: i });
        }
        if (!f.ground) f.vy = Math.min(f.vy, 3);
      }, box: () => null, ctrl: true, cool: 45
    };
  },
  shuriken(f) {
    return {
      dur: 16, update(f, t) {
        if (t === 4) { sfx.throw(); addProj({ type: 'shuriken', owner: f, x: f.x + f.facing * 24, y: f.y - 36, vx: f.facing * 13, vy: 0, r: 9, dmg: 4, kb: 3, growth: 0.05, ang: 25, life: 60 }); }
      }, box: () => null, ctrl: true, cool: 18
    };
  }
};
const UPS = {
  rally(f) {
    return { dur: 30, update(f, t) { if (t === 4) { sfx.up(); f.vy = -15.5; f.vx = f.facing * 2.5; } }, box: t => t >= 4 && t < 16 ? { ox: 0, oy: -44, w: 58, h: 62, dmg: 6, kb: 6, growth: 0.08, ang: 80 } : null, ctrl: true };
  },
  bow(f) {
    sfx.up();
    return { dur: 42, update(f, t) { if (t > 2 && t < 34) f.vy = -7.6; }, box: t => t > 2 && t < 34 && t % 8 < 2 ? { ox: 0, oy: -50, w: 50, h: 40, dmg: 2, kb: 3, growth: 0.02, ang: 85 } : null, ctrl: true, multi: 8 };
  },
  cane(f) {
    return { dur: 30, update(f, t) { if (t === 5) { sfx.up(); f.vy = -16; f.vx = f.facing * 5; } }, box: t => t >= 5 && t < 15 ? { ox: 10, oy: -50, w: 52, h: 56, dmg: 8, kb: 6, growth: 0.09, ang: 70 } : null, ctrl: true };
  },
  twister(f) {
    return { dur: 34, update(f, t) { if (t === 6) { sfx.up(); f.vy = -13.5; } }, box: t => t >= 6 && t < 22 ? { ox: 0, oy: -40, w: 110, h: 90, dmg: 9, kb: 6.5, growth: 0.09, ang: 75 } : null, ctrl: true };
  },
  bubble(f) {
    return {
      dur: 50, update(f, t) {
        if (t < 40) { f.vy = -6; }
        if (t === 1) sfx.up();
        if (t === 40) { sfx.note(5); burst(f.x, f.y - 40, '#bde0fe', 14, 4, 4); }
      }, box: t => t >= 40 && t < 45 ? { ox: 0, oy: -38, w: 96, h: 96, dmg: 8, kb: 7, growth: 0.1, ang: 70 } : null, ctrl: true, bubble: true
    };
  },
  spring(f) {
    return { dur: 28, update(f, t) { if (t === 3) { sfx.boing(); f.vy = -17; ring(f.x, f.y, '#ffcf33', 30); } }, box: t => t >= 3 && t < 12 ? { ox: 0, oy: -12, w: 46, h: 32, dmg: 7, kb: 6, growth: 0.09, ang: 80 } : null, ctrl: true, kick: 'up' };
  },
  smoke(f) {
    return {
      dur: 30, vanish: 10, update(f, t) {
        if (t === 1) { sfx.poof(); burst(f.x, f.y - 30, '#b8b8c8', 18, 3, 7); }
        if (t < 10) { f.vx = 0; f.vy = 0; f.inv = Math.max(f.inv, 2); }
        if (t === 10) { f.x += f.facing * 110; f.y -= 170; f.vy = -3; sfx.poof(); burst(f.x, f.y - 30, '#b8b8c8', 18, 3, 7); }
      }, box: t => t >= 10 && t < 16 ? { ox: 0, oy: -30, w: 72, h: 72, dmg: 7, kb: 6, growth: 0.09, ang: 70 } : null, ctrl: true
    };
  }
};

const THROWS = {
  fwd: { dmg: 8, kb: 6.5, growth: 0.11, ang: 40 }, back: { dmg: 10, kb: 7, growth: 0.12, ang: 42 },
  up: { dmg: 7, kb: 7, growth: 0.12, ang: 90 }, down: { dmg: 6, kb: 5.5, growth: 0.08, ang: 75 }
};
function makeSmash(f, dir, k) {
  const base = f.def.atk[dir === 'up' ? 'up' : 'side'], m = 1 + k, ds = dir === 'dsmash';
  const b = {
    ox: ds ? 0 : base.ox * 1.15, oy: ds ? -14 : base.oy, w: ds ? f.w + base.w * 1.6 : base.w * 1.3, h: ds ? 34 : base.h * 1.3,
    dmg: Math.round(base.dmg * 1.4 * m), kb: base.kb + 2 + k * 2, growth: base.growth * (1.2 + k * 0.35), ang: dir === 'up' ? 88 : ds ? 25 : 38, both: ds
  };
  sfx.smash(k);
  return { kind: dir === 'up' ? 'up' : 'side', t: 0, dur: 31, hit: new Set(), smash: true, k, ctrl: false, air: !f.ground, box: t => t >= 5 && t < 11 ? b : null };
}

// ===== Fighter =====
// every special's cooldown is multiplied by this (0.5 = half as long, for a faster game; 1 = the original timings)
const COOL_SCALE = 0.5;
class Fighter {
  constructor(def, idx, stocks, bot, skin) {
    Object.assign(this, { def, idx, stocks, bot, skin: skin || 0, dmg: 0, kos: 0, dealt: 0, falls: 0 });
    this.reset(true);
  }
  reset(first) {
    const m = STAGE.main;
    this.x = first ? (this.idx === 0 ? m.x1 + 210 : m.x2 - 210) : STAGE.cx; this.y = first ? m.y : m.y - 390;
    this.vx = 0; this.vy = 0; this.facing = this.idx === 0 ? 1 : -1;
    this.ground = first ? m : null; this.jumps = this.def.airJumps;
    this.act = null; this.hitstun = 0; this.lag = 0; this.usedUp = false; this.helpless = false;
    this.inv = first ? 0 : 120; this.hold = first ? 0 : 90; this.cool = 0; this.drop = 0;
    this.dead = false; this.respawn = 0; this.squash = 1; this.spin = 0; this.shakeDmg = 0;
    this.shieldHp = 100; this.shielding = false; this.stun = 0; this.grabbing = null; this.grabbedBy = null; this.grabT = 0; this.pummelT = 0;
  }
  startGrab(t) {
    if (t.shielding) floatText(t.x, t.y - t.h - 24, 'SHIELD GRAB!', '#ffd23f');
    this.act = null; this.grabbing = t; this.grabT = 100; this.vx = 0;
    t.grabbedBy = this; t.act = null; t.shielding = false; t.hitstun = 0; t.stun = 0; t.vx = t.vy = 0; t.facing = -this.facing;
    sfx.grab(); ring(t.x, t.y - t.h / 2, '#ffffff', 30);
  }
  release() { if (this.grabbing) { this.grabbing.grabbedBy = null; this.grabbing = null; } }
  updateGrab(inp) {
    const t = this.grabbing; this.vx = 0;
    t.x = this.x + this.facing * (this.w / 2 + t.w / 2 - 4); t.y = this.y; t.vx = t.vy = 0; t.ground = this.ground;
    this.grabT--; if (this.pummelT > 0) this.pummelT--;
    let dir = null;
    if (inp.jumpP) dir = 'up'; else if (inp.downP) dir = 'down';
    else if (inp.lP) dir = this.facing < 0 ? 'fwd' : 'back'; else if (inp.rP) dir = this.facing > 0 ? 'fwd' : 'back';
    if (!dir && inp.atkP && this.pummelT === 0) { // pummel
      t.dmg += 1.5; this.dealt += 1.5; t.shakeDmg = 8; this.pummelT = 10;
      burst(t.x, t.y - t.h / 2, this.def.accent, 5, 2, 3); sfx.hit(2);
    }
    if (dir) {
      this.release();
      if (dir === 'back') this.facing = -this.facing;
      applyHit(t, THROWS[dir], this, this.facing);
      this.act = { kind: dir === 'up' ? 'up' : 'side', t: 0, dur: 16, hit: new Set(), ctrl: false, box: () => null };
    } else if (this.grabT <= 0) { // they wriggled free
      this.release(); t.vx = this.facing * 5; t.hitstun = 12; this.vx = -this.facing * 3; this.lag = 8;
    }
  }
  breakShield() {
    this.shielding = false; this.shieldHp = 35; this.stun = 180; this.vy = -9; this.ground = null;
    burst(this.x, this.y - this.h / 2, '#9be7ff', 24, 6, 5); ring(this.x, this.y - this.h / 2, '#ffffff', 80);
    sfx.shieldBreak(); shake = Math.max(shake, 12); floatText(this.x, this.y - this.h - 20, 'KNOCKED OUT!', '#9be7ff');
  }
  get w() { return this.def.w; } get h() { return this.def.h; }
  update(inp) {
    const d = this.def;
    if (this.dead) { if (this.stocks > 0 && --this.respawn <= 0) { this.reset(false); this.dmg = 0; } return; }
    if (this.inv > 0) this.inv--;
    if (this.cool > 0) this.cool--;
    if (this.shakeDmg > 0) this.shakeDmg--;
    this.squash += (1 - this.squash) * 0.2;
    if (this.lag > 0) { this.lag--; return; }
    if (this.hold > 0) { // respawn platform
      this.hold--; this.vx = this.vy = 0;
      if (inp.l || inp.r || inp.jumpP || inp.downP || inp.atkP || inp.spcP || inp.smashP) this.hold = 0;
      else return;
    }
    const grav = d.fall * (STAGE.grav || 1);
    if (this.grabbedBy) { // held: mash buttons to escape sooner
      if (inp.atkP || inp.spcP || inp.jumpP || inp.lP || inp.rP || inp.downP || inp.grabP) this.grabbedBy.grabT -= 5;
      return;
    }
    if (this.hitstun > 0) {
      this.hitstun--; this.spin += this.vx * 0.02;
      this.vy += grav; this.vx *= 0.985;
      if (this.vy > 15) this.vy = 15;
      this.move(inp); return;
    }
    this.spin = 0;
    if (this.stun > 0) { // dizzy after a shield break
      this.stun--; this.vx *= 0.8; if (!this.ground) this.vy += grav;
      this.move(inp); return;
    }
    if (this.grabbing) { this.updateGrab(inp); return; }
    const dir = (inp.r ? 1 : 0) - (inp.l ? 1 : 0);
    // shield: hold to block; it shrinks little by little and breaks if it runs out
    if (!this.shielding) this.shieldHp = Math.min(100, this.shieldHp + 0.15);
    if (inp.shield && this.ground && !this.act && !this.helpless) {
      this.shielding = true; this.shieldHp -= 0.32; this.vx *= 0.7;
      if (this.shieldHp <= 0) { this.breakShield(); return; }
      if (inp.grabP || inp.jumpP) this.shielding = false; // shield-grab or jump out of shield
      else { this.move(inp); return; }
    } else this.shielding = false;
    // air dodge: shield in the air
    if (inp.shieldP && !this.ground && !this.act && !this.helpless && !this.usedDodge) {
      const dy = (inp.d ? 1 : 0) - (inp.u ? 1 : 0), len = Math.hypot(dir, dy);
      this.usedDodge = true; this.inv = Math.max(this.inv, 18);
      if (len) { this.vx = dir / len * 9; this.vy = dy / len * 9; } else { this.vx *= 0.3; this.vy = Math.min(this.vy, 0) * 0.3; }
      this.act = { kind: 'dodge', t: 0, dur: 28, air: true, hit: new Set(), ctrl: false, box: () => null, update(f, t) { if (t < 16) { f.vx *= 0.9; f.vy *= 0.9; } } };
      burst(this.x, this.y - this.h / 2, '#ffffff', 10, 3, 4); noise(0.12, 0.05, 3000);
    }
    if (this.act && this.act.kind === 'charge') {
      // smash attack: charge while the key is held, release to strike
      const a = this.act; a.t++;
      if (inp.u) a.dir = 'up'; else if (inp.d) a.dir = 'dsmash'; else if (dir) { a.dir = 'side'; this.facing = dir; }
      a.charge = Math.min(60, a.t);
      if (a.t % 6 === 0 && a.t <= 60) sfx.charge(a.t);
      if (a.t % 4 === 0) parts.push({ x: this.x + (Math.random() - 0.5) * this.w * 1.6, y: this.y - Math.random() * this.h, vx: 0, vy: -1.5, life: 16, max: 16, col: a.t >= 60 ? '#ffffff' : d.accent, size: 3 + a.charge / 15, type: 'dot' });
      if (!inp.smash || a.t >= 100) this.act = makeSmash(this, a.dir, a.charge / 60);
    } else if (this.act) {
      const a = this.act; a.t++;
      if (a.update) a.update(this, a.t);
      if (a.multi && a.t % a.multi === 0) a.hit.clear();
      if (a.t >= a.dur) {
        this.act = null;
        if (a.isUp && !this.ground) this.helpless = true;
        if (a.cool) this.cool = Math.round(a.cool * COOL_SCALE);
      }
    }
    const canAct = !this.act;
    // horizontal
    if (this.ground) {
      if (canAct) {
        this.vx += (dir * d.speed - this.vx) * 0.28;
        if (dir) this.facing = dir;
      } else if (!this.act.slide) this.vx *= 0.8;
    } else if (canAct || this.act.ctrl) {
      const cap = this.helpless ? d.airSpeed * 0.6 : d.airSpeed;
      if (dir) { if (Math.abs(this.vx + dir * 0.5) <= cap || Math.sign(dir) !== Math.sign(this.vx)) this.vx += dir * 0.5; }
      else this.vx *= 0.96;
      if (Math.abs(this.vx) > cap + 0.5) this.vx *= 0.97;
    }
    // jumping
    if (inp.jumpP && canAct && !this.helpless) {
      if (this.ground) { this.vy = -d.jump; this.ground = null; this.squash = 1.25; sfx.jump(); }
      else if (this.jumps > 0) { this.jumps--; this.vy = -d.jump * 0.92; this.squash = 1.2; sfx.jump(); ring(this.x, this.y, 'rgba(255,255,255,.8)', 22); if (dir) this.vx = dir * d.airSpeed; }
    }
    if (inp.downP && this.ground && !this.ground.solid) { this.ground = null; this.drop = 10; this.y += 2; }
    // attacks: neutral jab, left/right side attack, up, down (air), smash (charge)
    if (inp.grabP && canAct && !this.helpless && this.ground) {
      if (dir) this.facing = dir;
      const gw = this.w / 2 + 16, gh = this.h * 0.7;
      this.act = { kind: 'grab', t: 0, dur: 28, hit: new Set(), ctrl: false, box: t => t >= 4 && t < 9 ? { ox: gw, oy: -this.h * 0.5, w: 36, h: gh, grab: true } : null };
      sfx.swing();
    } else if (inp.smashP && canAct && !this.helpless) {
      if (dir) this.facing = dir;
      this.act = { kind: 'charge', t: 0, dur: 1e9, hit: new Set(), ctrl: false, charge: 0, dir: inp.u ? 'up' : inp.d ? 'dsmash' : 'side', box: () => null };
    } else if (inp.atkP && canAct && !this.helpless) {
      const type = inp.u ? 'up' : (inp.d && !this.ground ? 'down' : dir ? 'side' : 'fwd');
      if (dir) this.facing = dir;
      const ad = d.atk[type];
      if (type === 'side' && this.ground) this.vx = dir * 9;
      this.act = { kind: type, t: 0, dur: ad.start + ad.active + ad.end, air: !this.ground, hit: new Set(), ctrl: true, box: t => t >= ad.start && t < ad.start + ad.active ? ad : null };
      setTimeout(sfx.swing, 0);
    } else if (inp.spcP && canAct && !this.helpless && this.cool === 0) {
      if (dir) this.facing = dir;
      if (inp.u) {
        if (!this.usedUp) { this.usedUp = true; this.act = Object.assign(UPS[d.upSpecial](this), { kind: 'upspc', t: 0, hit: new Set(), isUp: true }); this.ground = null; }
      } else if (inp.d && typeof DOWN_SPC !== 'undefined' && DOWN_SPC[d.id]) this.act = Object.assign(DOWN_SPC[d.id].make(this), { kind: 'spc', sub: 'down', t: 0, hit: new Set() });
      else if (dir && typeof SIDE_SPC !== 'undefined' && SIDE_SPC[d.id]) {
        if (!this.usedSide) { if (!this.ground) this.usedSide = true; this.act = Object.assign(SIDE_SPC[d.id].make(this), { kind: 'spc', sub: 'side', t: 0, hit: new Set() }); }
      } else this.act = Object.assign(SPECIALS[d.special](this), { kind: 'spc', t: 0, hit: new Set() });
    }
    // gravity
    if (!this.ground) {
      this.vy += this.helpless ? grav * 0.8 : grav;
      const maxF = inp.d && this.vy > 0 && !this.act ? 15 : 11;
      if (inp.d && this.vy > 0 && !this.act) this.vy = Math.max(this.vy, 10);
      if (this.vy > maxF) this.vy = maxF;
    }
    this.move(inp);
  }
  move(inp) {
    const prevY = this.y, hw = this.w / 2;
    if (this.drop > 0) this.drop--;
    if (this.ground) {
      const g = this.ground;
      if (this.vy < 0 || this.x < g.x1 - hw * 0.3 || this.x > g.x2 + hw * 0.3) this.ground = null;
      else { this.y = g.y; this.vy = Math.min(0, this.vy); }
    }
    this.x += this.vx; this.y += this.vy;
    if (!this.ground && this.vy >= 0) {
      for (const p of STAGE.all) {
        if (!p.solid && (this.drop > 0 || (this.hitstun > 0 && inp.d))) continue;
        if (this.x > p.x1 - hw * 0.3 && this.x < p.x2 + hw * 0.3 && prevY <= p.y + 0.5 && this.y >= p.y) { this.land(p); break; }
      }
    }
    const m = STAGE.main;
    if (this.y > m.y + 1 && this.y - this.h < m.bottom && this.x + hw > m.x1 && this.x - hw < m.x2) {
      if (prevY - this.h >= m.bottom - 1 && this.vy < 0) { this.y = m.bottom + this.h; this.vy = 0; }
      else if (this.x < STAGE.cx) { this.x = m.x1 - hw; this.vx = Math.min(0, this.vx); }
      else { this.x = m.x2 + hw; this.vx = Math.max(0, this.vx); }
    }
    const b = STAGE.blast;
    if (this.x < b.l || this.x > b.r || this.y > b.b || this.y < b.t) this.ko();
  }
  land(p) {
    if (this.hitstun > 0 && this.vy > 9) { this.vy = -this.vy * 0.35; this.y = p.y - 1; burst(this.x, p.y, '#ffffff', 6, 3, 3); return; }
    this.ground = p; this.y = p.y; this.vy = 0; this.jumps = this.def.airJumps;
    this.squash = 0.78; this.usedDodge = false; this.usedSide = false;
    const keepUp = this.act && this.act.isUp && this.act.t <= 8;
    if (!keepUp) { this.usedUp = false; this.helpless = false; }
    if (this.act && this.act.isUp && !keepUp) this.act = null;
    if (this.act && this.act.air) { this.act = null; this.lag = 5; }
  }
  ko() {
    if (this.dead) return;
    this.release(); if (this.grabbedBy) this.grabbedBy.release();
    this.shielding = false; this.stun = 0;
    this.dead = true; this.stocks--; this.falls++; this.respawn = 80; this.act = null; this.hitstun = 0;
    const cx = Math.max(-60, Math.min(W + 60, this.x)), cy = Math.max(-40, Math.min(H + 40, this.y));
    burst(cx, cy, this.def.color, 40, 9, 6); burst(cx, cy, this.def.accent, 30, 7, 5); ring(cx, cy, this.def.accent, 140);
    shake = 22; sfx.ko();
    if (this.lastHitBy) this.lastHitBy.kos++;
    this.lastHitBy = null;
  }
  hurtbox() { return { x: this.x - this.w / 2, y: this.y - this.h, w: this.w, h: this.h }; }
  pose() {
    return { t: frame + this.idx * 37, run: !!this.ground && Math.abs(this.vx) > 1 && !this.act, air: !this.ground, atk: this.grabbing ? (this.pummelT > 4 ? 'fwd' : 'grab') : this.act ? this.act.kind : null, atkT: this.act ? this.act.t : 0, hurt: this.hitstun > 0 || !!this.grabbedBy || this.stun > 0, mat: this.mat, chabOut: this.def.special === 'material' && projs.some(q => q.owner === this && q.type === 'chab'), slide: this.act && this.act.slide };
  }
}

function boxWorld(f, b) { return { x: f.x + b.ox * f.facing - b.w / 2, y: f.y + b.oy - b.h / 2, w: b.w, h: b.h }; }
function overlap(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }

function applyHit(t, h, atk, dirX) {
  if (t.shielding) { // blocked
    t.shieldHp -= h.dmg * 1.7; t.lag = 4; atk.lag = Math.max(atk.lag, 4);
    t.vx = (dirX || 1) * Math.min(6, 1.5 + h.dmg * 0.25);
    ring(t.x, t.y - t.h / 2, '#9be7ff', 40); sfx.block();
    if (t.shieldHp <= 0) t.breakShield();
    return;
  }
  t.release(); if (atk.grabbing === t) atk.release();
  t.dmg = Math.min(999, t.dmg + h.dmg); atk.dealt += h.dmg; t.lastHitBy = atk;
  const kb = (h.kb + t.dmg * h.growth) / Math.pow(t.def.weight, 0.6);
  const a = h.ang * Math.PI / 180;
  t.vx = Math.cos(a) * kb * (dirX || 1); t.vy = -Math.sin(a) * kb;
  if (t.vy < 0) t.ground = null;
  t.hitstun = Math.floor(kb * 1.7) + 4; t.act = null; t.usedUp = false; t.helpless = false; t.hold = 0; t.stun = 0; t.shielding = false; t.usedDodge = false;
  if (h.stun) { t.hitstun = 4; t.stun = h.stun; t.vx *= 0.3; floatText(t.x, t.y - t.h - 30, h.stunText || 'Dizzy!', '#7b5cff'); }
  const lag = Math.min(12, 3 + Math.floor(h.dmg * 0.4));
  t.lag = lag; atk.lag = Math.max(atk.lag, lag); t.shakeDmg = 14;
  const hx = t.x, hy = t.y - t.h / 2;
  burst(hx, hy, atk.def.accent, 10 + h.dmg, 4 + kb * 0.2, 4); ring(hx, hy, '#ffffff', 26 + kb * 2);
  floatText(hx, hy - 30, h.dmg + '%', atk.def.accent);
  shake = Math.max(shake, Math.min(16, kb * 0.6)); sfx.hit(kb);
}

// ===== Bot =====
class Bot {
  constructor(f, level) { this.f = f; this.lv = level; this.react = [26, 13, 5][level]; this.timer = 0; this.hold = 0; this.jcd = 0; this.queue = {}; this.flipped = false; }
  think(o) {
    const f = this.f, M = STAGE.main, inp = { l: 0, r: 0, u: 0, d: 0, jumpP: 0, atkP: 0, spcP: 0, downP: 0 };
    if (this.jcd > 0) this.jcd--;
    if (f.dead || f.hold > 0 && Math.random() > 0.02) return inp;
    if (f.grabbedBy) { if (Math.random() < [0.08, 0.25, 0.5][this.lv]) inp.atkP = 1; return inp; }
    if (f.grabbing) { // pummel a bit, then throw toward the closest edge (or up at high %)
      if (f.grabT < 100 - this.react * 2) {
        if (o.dmg > 110 && Math.random() < 0.5) inp.jumpP = 1;
        else if (f.x < STAGE.cx) inp.lP = 1; else inp.rP = 1;
      } else if (Math.random() < 0.15) inp.atkP = 1;
      return inp;
    }
    if (this.shieldT > 0) { this.shieldT--; inp.shield = 1; if (o.shielding === false && !o.act && this.shieldT < 8 && Math.random() < 0.3) { inp.grabP = 1; this.shieldT = 0; } return inp; }
    if (o.def.special === 'cubes' && f.hitstun === 0) {
      // extra wary of Mickey's cheese platter: jump over it, air dodge through it, or block it
      const skill = [0.55, 0.8, 0.95][this.lv];
      const threat = projs.find(p => p.owner === o && (p.type === 'plate' || p.type === 'cube') && Math.sign(f.x - p.x) === Math.sign(p.vx || 1) && Math.abs(f.x - p.x) < 190 && Math.abs((f.y - f.h / 2) - p.y) < 90);
      const windup = o.act && o.act.kind === 'spc' && o.act.t < 8 && Math.sign(f.x - o.x) === o.facing && Math.abs(f.x - o.x) < 480;
      if ((threat || windup) && (this.dodgeCd || 0) <= 0 && Math.random() < skill) {
        this.dodgeCd = 30;
        const away = Math.sign(f.x - o.x) || 1;
        if (!f.ground && !f.usedDodge) { inp.shieldP = 1; inp.u = 1; inp.l = away < 0; inp.r = away > 0; }
        else if (f.ground && (windup || Math.random() < 0.65)) { inp.jumpP = 1; inp.l = away < 0; inp.r = away > 0; }
        else if (f.ground) { this.shieldT = 22; inp.shield = 1; }
        else if (f.jumps > 0) inp.jumpP = 1;
        return inp;
      }
      if (this.dodgeCd > 0) this.dodgeCd--;
      if (f.ground && !threat && Math.abs(o.x - f.x) > 220 && Math.abs(o.y - f.y) < 60 && Math.random() < 0.02 * (this.lv + 1)) { inp.jumpP = 1; return inp; } // don't stand in the line of fire
    }
    {
      // react to an incoming attack by shielding
      const ddx = Math.abs(o.x - f.x), ddy = Math.abs(o.y - f.y);
      if (f.ground && o.act && o.act.box && o.act.t < 6 && ddx < 140 && ddy < 70 && f.shieldHp > 30 && Math.random() < [0.03, 0.12, 0.3][this.lv]) {
        this.shieldT = 14 + Math.floor(Math.random() * 10); inp.shield = 1; return inp;
      }
    }
    if (this.smashT > 0) { this.smashT--; inp.smash = this.smashT > 0; return inp; }
    // recover to stage
    const off = f.x < M.x1 + 5 || f.x > M.x2 - 5;
    if (!f.ground && (off && f.y > M.y - 140 || f.y > M.y)) {
      if (f.x < STAGE.cx) inp.r = 1; else inp.l = 1;
      if (f.vy > -1 && f.hitstun === 0) {
        if (f.jumps > 0 && this.jcd === 0) { inp.jumpP = 1; this.jcd = this.lv === 0 ? 24 : 14; }
        else if (!f.usedUp && f.y > M.y - 40) { inp.u = 1; inp.spcP = 1; }
      }
      return inp;
    }
    Object.assign(inp, { l: this.hold < 0, r: this.hold > 0 });
    if (--this.timer > 0) return inp;
    this.timer = this.react + Math.floor(Math.random() * this.react);
    if (o.dead) { this.hold = Math.sign(STAGE.cx - f.x) * (Math.abs(STAGE.cx - f.x) > 60); inp.l = this.hold < 0; inp.r = this.hold > 0; return inp; }
    const dx = o.x - f.x, dy = (o.y - o.h / 2) - (f.y - f.h / 2), adx = Math.abs(dx), face = Math.sign(dx) || 1;
    const range = 40 + f.w * 0.6 + (f.def.id === 'owen' ? 20 : 0);
    if (this.lv === 0 && Math.random() < 0.3) { this.hold = 0; inp.l = inp.r = 0; return inp; }
    if (o.inv > 0 && adx < 200 && Math.random() < 0.6) { this.hold = -face; inp.l = this.hold < 0; inp.r = this.hold > 0; return inp; }
    if (adx < range * 1.2 && Math.abs(dy) < 55 && f.ground && o.dmg > 70 && f.cool === 0 && Math.random() < [0.08, 0.25, 0.4][this.lv]) {
      // charged smash on a high-percent target
      this.hold = 0; inp.l = face < 0; inp.r = face > 0; inp.u = dy < -30; inp.smashP = 1; inp.smash = 1;
      this.smashT = [30, 20, 10][this.lv] + Math.floor(Math.random() * 20);
      return inp;
    }
    if (adx < range && Math.abs(dy) < 55) {
      this.hold = 0;
      if (f.ground && o.ground && (o.shielding || Math.random() < 0.12)) { inp.l = face < 0; inp.r = face > 0; inp.grabP = 1; return inp; }
      if (adx > range * 0.55 || Math.random() < 0.5) { inp.l = face < 0; inp.r = face > 0; }
      if (dy < -30) inp.u = 1;
      if (f.def.id === 'owen' && Math.random() < 0.25 && o.dmg > 60) inp.spcP = 1; else inp.atkP = 1;
      this.timer = Math.max(4, this.react - 2);
      return inp;
    }
    if (!f.ground && adx < 40 && dy > 15 && dy < 110) { inp.d = 1; inp.atkP = 1; return inp; }
    if (adx < range * 1.4 && dy < -40 && dy > -140) { inp.u = 1; inp.atkP = Math.random() < 0.5; inp.jumpP = f.ground && !inp.atkP; }
    const sp = f.def.special, roll = Math.random() < [0.15, 0.3, 0.45][this.lv];
    if (roll && Math.abs(dy) < 70 && f.cool === 0 && (RANGED.has(sp) && adx > 160 && adx < 560 || DASH.has(sp) && adx < 280 && adx > 80 && f.ground)) {
      this.hold = 0; inp.l = inp.r = false; if (f.facing !== face) { this.timer = 1; inp.l = face < 0; inp.r = face > 0; return inp; } inp.spcP = 1; return inp;
    }
    // side and down specials now and then
    if (f.cool === 0 && f.ground && adx < 420 && Math.abs(dy) < 80 && Math.random() < [0.05, 0.1, 0.15][this.lv] && typeof SIDE_SPC !== 'undefined') {
      this.hold = 0; inp.l = inp.r = false;
      if (Math.random() < 0.5 && SIDE_SPC[f.def.id] && f.x > M.x1 + 120 && f.x < M.x2 - 120) { inp.l = face < 0; inp.r = face > 0; }
      else if (DOWN_SPC[f.def.id]) { if (f.facing !== face) { this.timer = 1; inp.l = face < 0; inp.r = face > 0; return inp; } inp.d = 1; }
      inp.spcP = 1; return inp;
    }
    this.hold = adx > range * 0.7 ? face : 0;
    // edge safety
    if (f.ground === M && ((this.hold < 0 && f.x < M.x1 + 40) || (this.hold > 0 && f.x > M.x2 - 40)) && !(o.ground === null && this.lv === 2 && o.y > M.y - 50)) this.hold = 0;
    inp.l = this.hold < 0; inp.r = this.hold > 0;
    if (dy < -90 && f.ground && Math.random() < 0.6) inp.jumpP = 1;
    if (dy > 70 && f.ground && !f.ground.solid) inp.downP = 1;
    if (!f.ground && dy < -60 && f.jumps > 0 && f.vy > 0 && Math.random() < 0.4) inp.jumpP = 1;
    return inp;
  }
}
