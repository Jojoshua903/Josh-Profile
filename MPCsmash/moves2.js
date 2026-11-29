// ===== Specials for the six new starters =====
Object.assign(SPECIALS, {
  zzz(f) {
    return {
      dur: 26, update(f, t) {
        if (t === 8) { sfx.throw(); addProj({ type: 'zzz', owner: f, x: f.x + f.facing * 26, y: f.y - 52, baseY: f.y - 52, vx: f.facing * 3.2, vy: 0, r: 17, dmg: 3, kb: 1.5, growth: 0, ang: 80, life: 150, phase: 0, stun: 60, stunText: 'Zzz…' }); }
        if (!f.ground) f.vy = Math.min(f.vy, 3);
      }, box: () => null, ctrl: true, cool: 70
    };
  },
  squirt(f) {
    return {
      dur: 30, update(f, t) {
        if (t >= 6 && t <= 24 && t % 3 === 0) {
          if (t === 6) noise(0.4, 0.06, 2500);
          addProj({ type: 'water', owner: f, x: f.x + f.facing * 12, y: f.y - f.h - 14, vx: f.facing * (10 + Math.random() * 2), vy: -2 + Math.random() * 1.5, g: 0.2, r: 7, dmg: 2, kb: 2.5, growth: 0.02, ang: 20, life: 45 });
        }
        if (!f.ground) f.vy = Math.min(f.vy, 2);
      }, box: () => null, ctrl: true, cool: 25
    };
  },
  pounce(f) {
    return {
      dur: 34, slide: true, update(f, t) {
        if (t < 6) f.vx *= 0.6;
        if (t === 6) { sfx.swing(); f.vx = f.facing * 11; f.vy = -7; f.ground = null; }
        if (t === 8) this.air = true;
      }, box: t => t >= 6 && t < 24 ? { ox: 30, oy: -24, w: 58, h: 36, dmg: 10, kb: 6, growth: 0.11, ang: 35 } : null, ctrl: false
    };
  },
  roll(f) {
    return {
      dur: 42, slide: true, roll: true, update(f, t) {
        if (t < 6) f.vx *= 0.7; else if (t < 34) f.vx = f.facing * 10 * (1 - (t - 6) / 60); else f.vx *= 0.8;
        if (t === 6) sfx.boing();
      }, box: t => t >= 6 && t < 34 ? { ox: 0, oy: -30, w: 62, h: 60, dmg: 10, kb: 6.5, growth: 0.1, ang: 35 } : null, ctrl: false, cool: 20
    };
  },
  race(f) {
    return {
      dur: 46, slide: true, update(f, t) {
        if (t < 14) { f.vx *= 0.6; if (t % 2 === 0) parts.push({ x: f.x - f.facing * 30, y: f.y - 4, vx: -f.facing * (1 + Math.random() * 2), vy: -Math.random(), life: 24, max: 24, col: '#cfd6dc', size: 6, type: 'dot' }); if (t === 1) tone(110, 0.4, 'sawtooth', 0.05, 220); }
        else if (t < 38) { f.vx = f.facing * 12.5; if (t % 3 === 0) parts.push({ x: f.x - f.facing * 40, y: f.y - 20 - Math.random() * 60, vx: -f.facing * 6, vy: 0, life: 12, max: 12, col: t % 6 ? '#111' : '#fff', size: 4, type: 'streak' }); }
        else f.vx *= 0.75;
      }, box: t => t >= 14 && t < 38 ? { ox: 30, oy: -50, w: 72, h: 90, dmg: 12, kb: 7, growth: 0.11, ang: 30 } : null, ctrl: false, cool: 30
    };
  },
  peel(f) {
    return {
      dur: 20, update(f, t) {
        if (t === 6) {
          projs = projs.filter(p => !(p.owner === f && p.type === 'peel'));
          sfx.throw(); addProj({ type: 'peel', owner: f, x: f.x + f.facing * 20, y: f.y - 40, vx: f.facing * 4.5, vy: -5, g: 0.35, r: 13, dmg: 12, kb: 5, growth: 0.07, ang: 75, life: 720, trap: true });
        }
      }, box: () => null, ctrl: true, cool: 40
    };
  }
});
Object.assign(UPS, {
  pillow(f) { return { dur: 28, update(f, t) { if (t === 3) { sfx.boing(); f.vy = -16.5; ring(f.x, f.y, '#86b9e0', 32); } }, box: t => t >= 3 && t < 12 ? { ox: 0, oy: -56, w: 50, h: 36, dmg: 7, kb: 6, growth: 0.09, ang: 84 } : null, ctrl: true }; },
  straw(f) {
    return {
      dur: 32, update(f, t) {
        if (t === 4) { noise(0.5, 0.1, 2500); f.vy = -15.5; }
        if (t >= 4 && t < 16) parts.push({ x: f.x + (Math.random() - 0.5) * 10, y: f.y, vx: (Math.random() - 0.5) * 2, vy: 4 + Math.random() * 3, life: 22, max: 22, col: '#9fd8f5', size: 4, type: 'dot' });
      }, box: t => t >= 4 && t < 14 ? { ox: 0, oy: 4, w: 40, h: 34, dmg: 6, kb: 5, growth: 0.08, ang: -75 } : null, ctrl: true
    };
  },
  leap(f) { return { dur: 30, update(f, t) { if (t === 4) { sfx.swing(); f.vy = -16; f.vx = f.facing * 5; } }, box: t => t >= 4 && t < 14 ? { ox: 20, oy: -40, w: 54, h: 50, dmg: 8, kb: 6, growth: 0.09, ang: 70 } : null, ctrl: true }; },
  moon(f) {
    return {
      dur: 32, update(f, t) {
        if (t === 5) { sfx.up(); f.vy = -16.5; }
        if (t >= 5 && t < 20 && t % 3 === 0) parts.push({ x: f.x + (Math.random() - 0.5) * 50, y: f.y - 30, vx: 0, vy: 1, life: 26, max: 26, col: '#ffe066', size: 4, type: 'dot' });
      }, box: t => t >= 5 && t < 16 ? { ox: 0, oy: -66, w: 62, h: 40, dmg: 7, kb: 6, growth: 0.09, ang: 85 } : null, ctrl: true
    };
  },
  flagspin(f) { return { dur: 36, update(f, t) { if (t === 6) { sfx.up(); f.vy = -13; } }, box: t => t >= 6 && t < 22 ? { ox: 0, oy: -50, w: 124, h: 104, dmg: 10, kb: 6.5, growth: 0.09, ang: 75 } : null, ctrl: true }; },
  vine(f) {
    return {
      dur: 30, update(f, t) { if (t === 3) { sfx.swing(); f.vy = -15.5; f.vx = f.facing * 6; } },
      box: t => t >= 3 && t < 13 ? { ox: 16, oy: -50, w: 50, h: 48, dmg: 7, kb: 6, growth: 0.09, ang: 72 } : null, ctrl: true, vine: true
    };
  }
});
const RANGED = new Set(['cheese', 'notes', 'present', 'cubes', 'shuriken', 'zzz', 'squirt', 'peel']);
const DASH = new Set(['slide', 'pounce', 'roll', 'race']);
