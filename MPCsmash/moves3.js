// ===== Specials for the secret fighters =====
Object.assign(SPECIALS, {
  mackerel(f) {
    return {
      dur: 24, update(f, t) {
        if (t === 7) { sfx.throw(); addProj({ type: 'mackerel', owner: f, x: f.x + f.facing * 26, y: f.y - 50, vx: f.facing * 10, vy: -1.5, g: 0.08, r: 12, dmg: 7, kb: 5, growth: 0.08, ang: 35, life: 80 }); }
        if (!f.ground) f.vy = Math.min(f.vy, 3);
      }, box: () => null, ctrl: true, cool: 30
    };
  },
  dive(f) {
    return {
      dur: 38, slide: true, dive: true, update(f, t) {
        if (t < 6) f.vx *= 0.7;
        else if (t < 30) { f.vx = f.facing * 11.5 * (1 - (t - 6) / 50); if (!f.ground) f.vy = Math.min(f.vy, 2); if (t % 3 === 0) parts.push({ x: f.x - f.facing * 20, y: f.y - 20, vx: -f.facing * 2, vy: -1, life: 18, max: 18, col: '#9fd8f5', size: 4, type: 'dot' }); }
        else f.vx *= 0.8;
        if (t === 6) noise(0.3, 0.08, 1800);
      }, box: t => t >= 6 && t < 30 ? { ox: 18, oy: -24, w: 66, h: 34, dmg: 9, kb: 6, growth: 0.1, ang: 30 } : null, ctrl: false, cool: 15
    };
  },
  ringtoss(f) { return boomerang(f, 'ringb', 6, 16); },
  bananarang(f) { return boomerang(f, 'bananab', 7, 13); },
  flamingo(f) {
    return {
      dur: 36, spinY: true, multi: 5, update(f, t) {
        f.vx *= 0.85; if (!f.ground) f.vy = Math.min(f.vy, 1.5);
        if (t === 6) sfx.swing();
        if (t >= 6 && t < 30 && t % 3 === 0) parts.push({ x: f.x + (Math.random() - 0.5) * 80, y: f.y - 30 + (Math.random() - 0.5) * 40, vx: (Math.random() - 0.5) * 3, vy: -1, life: 22, max: 22, col: '#ff8fab', size: 4, type: 'dot' });
      },
      box: t => t >= 6 && t < 26 ? { ox: 0, oy: -32, w: 96, h: 62, dmg: 2, kb: 3, growth: 0.02, ang: 60 } : t >= 26 && t < 30 ? { ox: 0, oy: -32, w: 100, h: 66, dmg: 6, kb: 6.5, growth: 0.1, ang: 45 } : null, ctrl: false, cool: 25
    };
  },
  seeds(f) {
    return {
      dur: 30, update(f, t) {
        if (t >= 6 && t <= 24 && t % 4 === 2) { tone(500 + Math.random() * 200, 0.04, 'square', 0.03); addProj({ type: 'seed', owner: f, x: f.x + f.facing * 30, y: f.y - 46, vx: f.facing * 12, vy: -0.5 + Math.random() * 1, g: 0.05, r: 5, dmg: 2, kb: 2, growth: 0.02, ang: 25, life: 50 }); }
        if (!f.ground) f.vy = Math.min(f.vy, 2);
      }, box: () => null, ctrl: true, cool: 24
    };
  }
});
function boomerang(f, type, dmg, r) {
  return {
    dur: 22, update(f, t) {
      if (t === 6) {
        if (projs.some(p => p.owner === f && p.type === type)) return;
        sfx.throw();
        addProj({ type, owner: f, x: f.x + f.facing * 24, y: f.y - 34, vx: f.facing * 10, vx0: f.facing, ax: -f.facing * 0.32, vy: 0, r, dmg, kb: 4.5, growth: 0.07, ang: 40, life: 120, pierce: true, boom: true });
      }
    }, box: () => null, ctrl: true, cool: 20
  };
}
['mackerel', 'ringtoss', 'bananarang', 'seeds'].forEach(s => RANGED.add(s));
DASH.add('dive');
