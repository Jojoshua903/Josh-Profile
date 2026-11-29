// ===== Specials for the newest secret fighters =====
Object.assign(SPECIALS, {
  peanuts(f) {
    return {
      dur: 26, update(f, t) {
        if (t === 7) { sfx.throw(); [[5, -6.5], [7, -5.5], [9, -4.5]].forEach(([vx, vy], i) => addProj({ type: 'peanut', owner: f, x: f.x + f.facing * 18, y: f.y - 34, vx: f.facing * vx, vy, g: 0.35, r: 7, dmg: 3, kb: 3, growth: 0.04, ang: 45, life: 90, spin: i })); }
      }, box: () => null, ctrl: true, cool: 30
    };
  },
  ebi(f) { return boomerang(f, 'ebib', 8, 14); },
  veggies(f) {
    return {
      dur: 28, update(f, t) {
        if (t === 8) {
          sfx.throw();
          addProj({ type: 'veg', kind: 'tomato', owner: f, x: f.x + f.facing * 24, y: f.y - 38, vx: f.facing * 9, vy: -2, g: 0.15, r: 9, dmg: 4, kb: 4, growth: 0.06, ang: 35, life: 80 });
          addProj({ type: 'veg', kind: 'lettuce', owner: f, x: f.x + f.facing * 24, y: f.y - 44, vx: f.facing * 6.5, vy: -4, g: 0.12, r: 11, dmg: 3, kb: 3, growth: 0.04, ang: 50, life: 90 });
          addProj({ type: 'veg', kind: 'cheese', owner: f, x: f.x + f.facing * 24, y: f.y - 32, vx: f.facing * 11, vy: -1, g: 0.1, r: 8, dmg: 5, kb: 4.5, growth: 0.07, ang: 30, life: 70 });
        }
        if (!f.ground) f.vy = Math.min(f.vy, 3);
      }, box: () => null, ctrl: true, cool: 30
    };
  },
  material(f) {
    return {
      dur: 30, update(f, t) {
        if (t === 1) { f.mat = (f.mat || 0) % (CHAB_MATS.length - 1) + 1; sfx.poof(); burst(f.x - f.facing * 27, f.y - 12, '#ffffff', 10, 2, 3); floatText(f.x - f.facing * 20, f.y - 40, CHAB_MATS[f.mat].name + '!', '#e63946'); }
        if (t === 10 && !projs.some(q => q.owner === f && q.type === 'chab')) {
          const m = CHAB_MATS[f.mat]; sfx.throw();
          addProj({ type: 'chab', owner: f, mat: f.mat, x: f.x + f.facing * 16, y: f.y - 20, vx: f.facing * 8, vy: -5, g: 0.45, r: 11, roll: true, dmg: m.dmg, kb: m.kb, growth: 0.1, ang: m.ang || 38, stun: m.stun, stunText: m.stun ? 'Frozen!' : null, life: 100 });
        }
      }, box: () => null, ctrl: true, cool: 40
    };
  },
  pseeds(f) { // plant 3 seeds; only 2 batches can be in the ground, a 3rd removes the oldest
    return {
      dur: 24, update(f, t) {
        if (t === 7) {
          const mine = projs.filter(q => q.owner === f && q.type === 'pseed');
          const batches = [...new Set(mine.map(q => q.batch))].sort((a, b) => a - b);
          if (batches.length >= 2) { const old = batches[0]; projs.forEach(q => { if (q.owner === f && q.type === 'pseed' && q.batch === old) { q.life = 0; burst(q.x, q.y, '#94633a', 3, 1, 2); } }); }
          f.seedBatch = (f.seedBatch || 0) + 1; sfx.throw();
          for (let i = 0; i < 3; i++) addProj({ type: 'pseed', owner: f, batch: f.seedBatch, x: f.x + f.facing * 16, y: f.y - 28, vx: f.facing * (2 + i * 2.2), vy: -3.5, g: 0.35, r: 9, dmg: 3, kb: 3, growth: 0.03, ang: 70, life: 900, trap: true, spin: i });
        }
      }, box: () => null, ctrl: true, cool: 34
    };
  }
});
['peanuts', 'ebi', 'veggies', 'material', 'pseeds'].forEach(s => RANGED.add(s));
