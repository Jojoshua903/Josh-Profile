// ===== Down + special (part 1) =====
// something dropped in front that falls and stays on the floor
const dropThing = (f, dx, o) => fx(f, Object.assign({ x: f.x + f.facing * dx, y: f.y - 4, vy: 0, g: 0.5 }, o));
Object.assign(DOWN_SPC, {
  nono: { name: 'Penguin Parade', desc: 'Three little MPC penguins waddle forward in a line and bump into foes', make(f) {
    return {
      dur: 20, update(f, t) {
        if (t !== 4 && t !== 8 && t !== 12) return;
        if (t === 4) capOwned(f, 'parade', 1), projs.forEach(q => { if (q.owner === f && q.kind === 'marcher') q.life = 0; });
        sfx.note((t - 4) / 4);
        dropThing(f, 22, { kind: t === 4 ? 'parade' : 'marcher', dir: f.facing, life: 200, r: 13, dmg: 8, kb: 5, growth: 0.07, ang: 50,
          upd(p) { if (!p.landed) { settle(p, 0); return; } p.vx = p.dir * 4.4; if (!hug(p, 0)) { p.landed = false; p.g = 0.5; p.vx = p.dir * 4.4; } },
          drawFn(c, p) {
            c.scale(p.dir, 1); c.rotate(Math.sin(p.t * 0.55) * 0.15);
            ell(c, -3, -1, 4, 1.8, '#f28c28'); ell(c, 4, -1, 4, 1.8, '#f28c28');
            ell(c, 0, -12, 9, 11, '#22305a'); ell(c, 2, -10, 6, 8, '#fffaf0'); ell(c, 4, -17, 1.6, 1.8, '#111');
            poly(c, [[7, -15], [12, -13.5], [7, -12]], '#f28c28'); ell(c, 2, -9, 1.8, 1.8, '#f4b41a');
          } });
      }, box: () => null, ctrl: true, cool: 60
    };
  } },
  minnie: { name: 'Cheese Wheel', desc: 'Roll a heavy wheel of cheese along the floor', make(f) {
    return {
      dur: 24, update(f, t) {
        if (t !== 8) return;
        capOwned(f, 'wheel', 1); sfx.throw();
        fx(f, { kind: 'wheel', x: f.x + f.facing * 26, y: f.y - 18, vx: f.facing * 7.5, vy: -3, g: 0.45, roll: true, life: 150, r: 16, dmg: 9, kb: 6, growth: 0.1, ang: 40,
          drawFn(c, p) { c.rotate(p.x * 0.06); ell(c, 0, 0, 16, 16, '#e9b500'); ell(c, 0, 0, 13, 13, '#ffd23f'); [[-5, -4], [4, -6], [6, 4], [-4, 6], [0, 0]].forEach(([x, y]) => ell(c, x, y, 2.2, 2, '#e9b500')); } });
      }, box: () => null, ctrl: true, cool: 40
    };
  } },
  gale: { name: 'Snowman Buddy', desc: 'Build a snowman that throws snowballs at the foe for a while', make(f) {
    return {
      dur: 30, update(f, t) {
        f.vx *= 0.7;
        if (t !== 12) return;
        capOwned(f, 'snowman', 1); noise(0.3, 0.06, 3000);
        dropThing(f, 40, { kind: 'snowman', life: 380,
          upd(p) {
            if (!p.landed) { settle(p, 0); return; }
            if (p.t % 70 !== 35) return;
            const o = nearestFoe(p.owner); if (!o || Math.abs(o.x - p.x) > 650) return;
            const d = Math.sign(o.x - p.x) || 1; p.face = d; sfx.throw();
            fx(p.owner, { x: p.x + d * 12, y: p.y - 34, vx: d * 7, vy: -3 + Math.max(-2, Math.min(2, (o.y - p.y) / 120)), g: 0.15, life: 90, r: 8, dmg: 4, kb: 3.5, growth: 0.05, ang: 40,
              drawFn(c) { ell(c, 0, 0, 7, 7, '#ffffff'); ell(c, -2, -2, 2.5, 2, '#e3ecff'); } });
          },
          drawFn(c, p) {
            if (p.life < 90 && frame % 10 < 5) c.globalAlpha = 0.5;
            c.scale(p.face || 1, 1);
            ell(c, 0, -12, 14, 12, '#ffffff'); ell(c, 0, -32, 10, 9.5, '#f7fbff'); ell(c, 0, -46, 7.5, 7, '#ffffff');
            ell(c, 2, -48, 1.2, 1.2, '#111'); ell(c, 6, -48, 1.2, 1.2, '#111'); poly(c, [[5, -45], [13, -44], [5, -43]], '#f28c28');
            c.fillStyle = '#e63946'; c.fillRect(-8, -41, 16, 3); [-28, -34].forEach(y => ell(c, 3, y, 1.3, 1.3, '#2b2d42'));
            line(c, -9, -32, -18, -40, '#7a4a22', 1.6); line(c, 9, -32, 17, -38, '#7a4a22', 1.6);
          } });
      }, box: () => null, ctrl: true, cool: 70
    };
  } },
  owen: { name: 'Owl Drop', desc: 'Rise up a little, then plummet talons-first; the landing shakes the floor', make(f) {
    return {
      dur: 90, update(f, t) {
        if (t === 1) { f.vy = f.ground ? -9 : -3; f.ground = null; sfx.up(); }
        if (t < 14) { f.vx *= 0.85; return; }
        if (t === 14) { f.vx = 0; f.vy = 25; noise(0.3, 0.06, 2000); }
        if (!this.boom && !f.ground) { f.vy = 25; if (t % 2 === 0) parts.push({ x: f.x + (Math.random() - 0.5) * 20, y: f.y - f.h, vx: 0, vy: -3, life: 12, max: 12, col: '#ffffff', size: 4, type: 'streak' }); }
        if (!this.boom && f.ground) {
          this.boom = true; this.dur = t + 16; sfx.boom(); shake = Math.max(shake, 10);
          burst(f.x, f.y, '#ffca3a', 14, 5, 4); ring(f.x, f.y - 10, '#ff924c', 90);
          fx(f, { type: 'blast', x: f.x, y: f.y - 20, life: 6, r: 80, pierce: true, landed: true, dmg: 10, kb: 10, growth: 0.14, ang: 70 });
        }
      }, box(t) { return t >= 14 && !this.boom ? { ox: 0, oy: -10, w: 62, h: 30, dmg: 9, kb: 7.5, growth: 0.11, ang: -70 } : null; }, ctrl: false, cool: 40
    };
  } },
  seahorse: { name: 'Coral Spring', desc: 'Grow a coral spring pad: Seahorse bounces high on it, foes get bounced away', make(f) {
    return {
      dur: 26, update(f, t) {
        if (t !== 8) return;
        capOwned(f, 'coral', 1); sfx.boing();
        dropThing(f, 0, { kind: 'coral', life: 420, cd: new Map(),
          upd(p) {
            if (!p.landed) { settle(p, 0); return; }
            for (const o of game.fighters) {
              if (o.dead || o.vy < 0 || Math.abs(o.x - p.x) > 26 || Math.abs(o.y - p.y) > 5 || (p.cd.get(o) || 0) > frame) continue;
              p.cd.set(o, frame + 30); p.sq = 8; sfx.boing(); ring(p.x, p.y, '#ff7b54', 36);
              if (o === p.owner) { o.vy = -17; o.ground = null; o.usedUp = false; o.helpless = false; o.jumps = o.def.airJumps; }
              else hitDirect(o, p.owner, { dmg: 4, kb: 11, growth: 0.03, ang: 88 });
            }
            if (p.sq > 0) p.sq--;
          },
          drawFn(c, p) {
            if (p.life < 90 && frame % 10 < 5) c.globalAlpha = 0.5;
            const s = 1 - (p.sq || 0) * 0.04; c.scale(1 / s, s);
            [[-14, -1.2], [-6, -0.4], [4, 0.3], [13, 1.1]].forEach(([x, a]) => { c.save(); c.translate(x * 0.6, 0); c.rotate(a * 0.5); c.fillStyle = '#ff7b54'; c.beginPath(); c.roundRect(-3, -18, 6, 18, 3); c.fill(); ell(c, 0, -18, 4, 4, '#ff9f70'); c.restore(); });
            c.fillStyle = '#ff7b54'; c.beginPath(); c.roundRect(-24, -8, 48, 8, 4); c.fill(); ell(c, 0, -8, 22, 3, '#ffb38a');
          } });
      }, box: () => null, ctrl: true, cool: 60
    };
  } },
  travelpen: { name: 'Power Nap', desc: 'A quick nap that heals up to 9%. Getting hit wakes him up', make(f) {
    return {
      dur: 90, update(f, t) {
        f.vx *= 0.7;
        if (t % 15 === 0 && f.dmg > 0) { f.dmg = Math.max(0, f.dmg - 1.5); floatText(f.x, f.y - f.h - 10, 'z', '#86b9e0'); ring(f.x, f.y - f.h / 2, '#b9e2f8', 30); }
        if (t === 1) tone(300, 0.6, 'sine', 0.04, -150);
      }, box: () => null, ctrl: false, cool: 300
    };
  } },
  cocodun: { name: 'Shell Hide', desc: 'Hide inside the coconut: nothing can hurt him, then he pops out hitting all around', make(f) {
    return {
      dur: 50, shell: t => t >= 3 && t < 36, update(f, t) {
        f.vx *= 0.6; if (!f.ground) f.vy = Math.min(f.vy, 3);
        if (t === 3) sfx.block();
        if (t === 36) { sfx.boing(); burst(f.x, f.y - 30, '#a6dc6e', 14, 4, 4); }
      }, box: t => t >= 36 && t < 41 ? { ox: 0, oy: -30, w: 96, h: 72, dmg: 8, kb: 6.5, growth: 0.09, ang: 70, both: true } : null, ctrl: false, cool: 50
    };
  } },
  bagheera: { name: 'Jungle Roar', desc: 'A mighty roar: nearby foes freeze in fear for a moment', make(f) {
    return {
      dur: 40, update(f, t) {
        f.vx *= 0.7;
        if (t !== 10) return;
        noise(0.6, 0.2, 500); tone(90, 0.6, 'sawtooth', 0.08, -30); shake = Math.max(shake, 6);
        [50, 100, 150].forEach((r, i) => setTimeout(() => ring(f.x + f.facing * 30, f.y - 34, '#d6e05a', r * 1.4), i * 80));
        for (const o of foesOf(f)) if (Math.hypot(o.x - f.x, (o.y - o.h / 2) - (f.y - 30)) < 175) hitDirect(o, f, { dmg: 2, kb: 3, ang: 45, stun: 50, stunText: 'Scared!' });
      }, box: () => null, ctrl: false, cool: 90
    };
  } }
});
