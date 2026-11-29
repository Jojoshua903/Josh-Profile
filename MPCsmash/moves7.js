// ===== Side + special (part 2) =====
Object.assign(SIDE_SPC, {
  griella: { name: 'Milk Bucket', desc: 'Toss a bucket of milk: the puddle makes foes slip and fall over', make(f) {
    return {
      dur: 24, update(f, t) {
        if (t !== 7) return;
        capOwned(f, 'milk', 1); sfx.throw();
        fx(f, { kind: 'milk', x: f.x + f.facing * 26, y: f.y - 40, vx: f.facing * 5.5, vy: -5, g: 0.35, life: 420, r: 12, dmg: 4, kb: 3, growth: 0.04, ang: 50, cd: new Map(),
          upd(p) {
            if (!p.landed) { if (settle(p, 2)) { p.r = 0; p.dmg = 0; noise(0.25, 0.1, 900); } return; }
            for (const o of foesOf(p.owner)) {
              if (!o.ground || o.hitstun > 0 || Math.abs(o.x - p.x) > 48 || Math.abs(o.y - (p.y + 2)) > 4 || (p.cd.get(o) || 0) > frame) continue;
              p.cd.set(o, frame + 70); hitDirect(o, p.owner, { dmg: 3, kb: 4, growth: 0.02, ang: 80, stun: 30, stunText: 'Slipped!' });
            }
          },
          drawFn(c, p) {
            if (!p.landed) { c.rotate(p.t * 0.25); c.fillStyle = '#9aa3ad'; c.beginPath(); c.moveTo(-9, -9); c.lineTo(9, -9); c.lineTo(7, 9); c.lineTo(-7, 9); c.closePath(); c.fill(); ell(c, 0, -9, 9, 3, '#ffffff'); return; }
            if (p.life < 120 && frame % 10 < 5) c.globalAlpha = 0.5;
            ell(c, 0, 1, 48, 5, '#fbfbf7'); ell(c, -12, 0, 20, 3, '#ffffff'); ell(c, 18, 0.5, 9, 2, 'rgba(200,215,230,.8)');
          } });
      }, box: () => null, ctrl: true, cool: 40
    };
  } },
  holliedee: { name: 'Mom Hug', desc: 'A big mom hug that goes straight through shields: squeeze, squeeze, then toss', make(f) {
    return {
      dur: 56, update(f, t) {
        if (!this.hug) {
          if (t >= 4 && t < 16) f.vx = f.facing * 6; else f.vx *= 0.8;
          if (t >= 6 && t < 16) {
            const r = { x: f.x + f.facing * (f.w / 2 + 14) - 25, y: f.y - f.h * 0.8, w: 50, h: f.h * 0.8 };
            const o = foesOf(f).find(o => o.inv <= 0 && !o.grabbedBy && overlap(r, o.hurtbox()));
            if (o) { this.hug = o; this.ht = t; o.shielding = false; o.act = null; sfx.grab(); floatText(o.x, o.y - o.h - 20, 'MOM HUG!', '#ff8fab'); }
          }
          if (t === 30 && !this.hug) this.dur = 31;
          return;
        }
        const o = this.hug; f.vx = 0;
        o.x = f.x + f.facing * (f.w / 2 + o.w / 2 - 12); o.y = f.y; o.vx = o.vy = 0; o.ground = f.ground; o.hitstun = Math.max(o.hitstun, 2); o.act = null;
        if ((t - this.ht) % 9 === 0) { o.dmg = Math.min(999, o.dmg + 2); f.dealt += 2; o.shakeDmg = 8; sfx.hit(2); burst(o.x, o.y - o.h / 2, '#ff8fab', 5, 2, 3); }
        if (t - this.ht >= 36 || o.dead) { this.hug = null; this.dur = t + 10; if (!o.dead) hitDirect(o, f, { dmg: 6, kb: 8, growth: 0.11, ang: 40 }, f.facing); }
      }, box: () => null, ctrl: false, cool: 40
    };
  } },
  owa: { name: 'Monkey See, Monkey Do', desc: "Copies the opponent's own special move and uses it against them", make(f) {
    const o = nearestFoe(f), sp = o && o.def.special !== 'peel' ? o.def.special : 'peel';
    floatText(f.x, f.y - f.h - 24, 'Copycat!', '#ffd23f'); burst(f.x, f.y - f.h / 2, '#ffd23f', 8, 2, 3);
    const a = SPECIALS[sp](f); a.cool = Math.max(a.cool || 0, 35); return a;
  } },
  mickey: { name: 'Sorcerer Spark', desc: 'A magic star that curves toward the foe', make(f) {
    return {
      dur: 26, update(f, t) {
        if (t !== 8) return;
        tone(1200, 0.25, 'triangle', 0.05, 600);
        fx(f, { x: f.x + f.facing * 26, y: f.y - 44, vx: f.facing * 7, life: 110, r: 10, dmg: 6, kb: 5, growth: 0.07, ang: 40,
          upd(p) {
            const o = nearestFoe(p.owner); if (!o) return;
            const a = Math.atan2(o.y - o.h / 2 - p.y, o.x - p.x), sp = 7;
            p.vx += (Math.cos(a) * sp - p.vx) * 0.06; p.vy += (Math.sin(a) * sp - p.vy) * 0.06;
            if (p.t % 2 === 0) parts.push({ x: p.x, y: p.y, vx: 0, vy: 0.3, life: 16, max: 16, col: p.t % 4 ? '#ffe066' : '#7b5cff', size: 2.5, type: 'dot' });
          },
          drawFn(c, p) { c.rotate(p.t * 0.2); poly(c, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => { const r = i % 2 ? 4.5 : 11, a = i * Math.PI / 5; return [Math.cos(a) * r, Math.sin(a) * r]; }), '#ffd23f'); ell(c, 0, 0, 3, 3, '#ffffff'); } });
      }, box: () => null, ctrl: true, cool: 40
    };
  } },
  sheppard: { name: 'Shadow Clone', desc: 'A see-through clone dashes forward and slices through foes', make(f) {
    return {
      dur: 24, update(f, t) {
        if (t !== 6) return;
        sfx.poof(); burst(f.x + f.facing * 20, f.y - 28, '#b8b8c8', 10, 2, 5);
        fx(f, { x: f.x + f.facing * 20, y: f.y - 28, vx: f.facing * 11, life: 32, r: 24, pierce: true, dmg: 7, kb: 5.5, growth: 0.08, ang: 35,
          drawFn(c, p) { c.globalAlpha = 0.45 * Math.min(1, p.life / 8); c.translate(0, 28); c.scale(Math.sign(p.vx), 1); drawSheppard(c, { t: frame, run: true, air: false, atk: 'side', atkT: 6, hurt: false }); } });
      }, box: () => null, ctrl: true, cool: 35
    };
  } },
  waddles: { name: 'Hot Coffee Splash', desc: 'Splash hot coffee: foes keep burning a little for a while', make(f) {
    return {
      dur: 24, update(f, t) {
        if (t !== 8) return;
        noise(0.25, 0.08, 1200);
        for (let i = 0; i < 6; i++) fx(f, { x: f.x + f.facing * 28, y: f.y - 46, vx: f.facing * (5 + i * 0.9), vy: -3 + i * 0.6, g: 0.25, life: 32, r: 7, dmg: 2, kb: 2, growth: 0.02, ang: 30,
          onHit(t, p) { t.burn = 92; t.burnBy = p.owner; },
          drawFn(c, p) { ell(c, 0, 0, 4.5, 3.5, '#6b3e1f'); ell(c, -1, -1, 1.5, 1, 'rgba(255,255,255,.5)'); } });
      }, box: () => null, ctrl: true, cool: 35
    };
  } },
  pato: { name: 'Cannonball', desc: 'Cannonball jump forward and land with a big splash', make(f) {
    return {
      dur: 70, roll: true, update(f, t) {
        if (t === 4) { sfx.jump(); f.vx = f.facing * 7; f.vy = -10; f.ground = null; }
        if (t > 8 && f.ground && !this.splash) {
          this.splash = true; this.dur = t + 12; sfx.boom(); shake = Math.max(shake, 6);
          burst(f.x, f.y, '#9fd8f5', 22, 6, 5); ring(f.x, f.y - 10, '#7cc6e8', 70);
          fx(f, { type: 'blast', x: f.x, y: f.y - 20, life: 6, r: 64, pierce: true, landed: true, dmg: 9, kb: 6.5, growth: 0.1, ang: 65 });
        }
      }, box: t => t > 4 && t < 60 ? { ox: 0, oy: -22, w: 50, h: 44, dmg: 6, kb: 4, growth: 0.05, ang: 50 } : null, ctrl: true, cool: 40
    };
  } },
  verano: { name: 'Beach Ball', desc: 'A bouncy beach ball that sends foes flying (8%)', make(f) {
    return {
      dur: 22, update(f, t) {
        if (t !== 7) return;
        capOwned(f, 'beachball', 1); sfx.throw();
        fx(f, { kind: 'beachball', x: f.x + f.facing * 26, y: f.y - 40, vx: f.facing * 6, vy: -6, g: 0.3, life: 220, r: 14, dmg: 8, kb: 9, growth: 0.05, ang: 50, bounces: 0,
          upd(p) {
            if (p.vy <= 0) return;
            const s = STAGE.all.find(s => p.x > s.x1 && p.x < s.x2 && p.y + p.r <= s.y + 2 && p.y + p.r + p.vy + p.g >= s.y);
            if (s) { p.y = s.y - p.r - 0.5; p.vy = -Math.max(6, p.vy * 0.85); sfx.boing(); if (++p.bounces > 4) p.life = 0; }
          },
          drawFn(c, p) { c.rotate(p.x * 0.05); ['#e63946', '#ffffff', '#2a6fdb', '#ffffff', '#ffd23f', '#ffffff'].forEach((col, i) => { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 14, i * Math.PI / 3, (i + 1) * Math.PI / 3); c.closePath(); c.fillStyle = col; c.fill(); }); ell(c, 0, 0, 3, 3, '#ffffff'); } });
      }, box: () => null, ctrl: true, cool: 30
    };
  } }
});
