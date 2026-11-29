// ===== Down + special (part 2) =====
Object.assign(DOWN_SPC, {
  griella: { name: 'Moo-quake', desc: 'Stomp the floor: two shockwaves race along the ground in both directions', make(f) {
    return {
      dur: 38, update(f, t) {
        f.vx *= 0.7;
        if (t !== 12 || !f.ground) return;
        sfx.boom(); shake = Math.max(shake, 9); floatText(f.x, f.y - f.h - 20, 'MOOO!', '#b98f68');
        [-1, 1].forEach(d => fx(f, { x: f.x + d * 20, y: f.y - 2, vx: d * 7, landed: true, life: 42, r: 18, trap: true, pierce: true, dmg: 7, kb: 6, growth: 0.09, ang: 80,
          upd(p) { if (!hug(p, 2)) p.life = 0; else if (p.t % 2 === 0) parts.push({ x: p.x, y: p.y, vx: 0, vy: -2, life: 14, max: 14, col: '#8a5a2b', size: 4, type: 'dot' }); },
          drawFn(c, p) { c.globalAlpha = Math.min(1, p.life / 10); ell(c, 0, 0, 16, 7, '#9c6a3a'); ell(c, -4, -3, 6, 3, '#b98f68'); } }));
      }, box: () => null, ctrl: false, cool: 40
    };
  } },
  holliedee: { name: 'Green Flag', desc: 'Wave the green flag: 5 seconds of extra speed and higher jumps', make(f) {
    return {
      dur: 26, update(f, t) {
        f.vx *= 0.7;
        if (t !== 10) return;
        f.boost = 300; tone(660, 0.12, 'square', 0.05); setTimeout(() => tone(990, 0.25, 'square', 0.05), 120);
        floatText(f.x, f.y - f.h - 24, 'GO GO GO!', '#2a9d58'); ring(f.x, f.y - f.h / 2, '#2a9d58', 80);
        fx(f, { life: 24, upd: follow(f, 10, -f.h - 10), drawFn(c, p) { c.scale(p.face, 1); line(c, 0, 20, 0, -20, '#8a8f98', 2.5); c.fillStyle = '#2a9d58'; c.beginPath(); c.moveTo(0, -20); c.quadraticCurveTo(12, -24 + Math.sin(p.t * 0.6) * 4, 26, -18); c.lineTo(26, -4); c.quadraticCurveTo(12, -10 + Math.sin(p.t * 0.6) * 4, 0, -6); c.fill(); } });
      }, box: () => null, ctrl: false, cool: 600
    };
  } },
  owa: { name: 'Banana Bomb', desc: 'Drop a ticking bunch of bananas: it explodes after a moment', make(f) {
    return {
      dur: 22, update(f, t) {
        if (t !== 7) return;
        capOwned(f, 'bbomb', 1); sfx.throw();
        dropThing(f, 20, { kind: 'bbomb', life: 110,
          upd(p) {
            if (!p.landed) settle(p, 0);
            if (p.life % (p.life < 40 ? 8 : 20) === 0) tone(1000, 0.04, 'square', 0.04);
            if (p.life === 1) { sfx.boom(); shake = Math.max(shake, 10); burst(p.x, p.y - 10, '#ffd23f', 20, 6, 5); ring(p.x, p.y - 10, '#ff9f1c', 90); fx(p.owner, { type: 'blast', x: p.x, y: p.y - 14, life: 6, r: 72, pierce: true, landed: true, dmg: 11, kb: 7, growth: 0.1, ang: 55 }); }
          },
          drawFn(c, p) {
            const s = p.life < 40 && frame % 8 < 4 ? 1.12 : 1; c.scale(s, s);
            [-0.6, -0.2, 0.2, 0.6].forEach(a => { c.save(); c.rotate(a); c.beginPath(); c.arc(-2, -6, 10, -Math.PI * 0.6, Math.PI * 0.35); c.strokeStyle = p.life < 40 && frame % 8 < 4 ? '#ff6b35' : '#ffd23f'; c.lineWidth = 5; c.stroke(); c.restore(); });
            ell(c, 0, -15, 3, 3, '#6a4a12'); line(c, 0, -17, 3, -24, '#6a4a12', 1.5); if (frame % 6 < 3) ell(c, 3, -25, 2, 2, '#ff9f1c');
          } });
      }, box: () => null, ctrl: true, cool: 60
    };
  } },
  mickey: { name: 'Pogo Bounce', desc: 'Bounce three times on a pogo stick, hitting whoever is underneath', make(f) {
    return {
      dur: 100, update(f, t) {
        if (t === 1) { this.b = 0; this.lastB = -99; if (!f.ground) f.vy = 9; }
        if (t === 1 && f.ground || f.ground && t - this.lastB > 6 && t > 2) {
          this.b++; this.lastB = t; f.vy = -10.5; f.ground = null; this.hit.clear(); sfx.boing(); ring(f.x, f.y, '#ffcf33', 30);
          if (this.b > 3) { f.vy = -6; this.dur = t + 12; }
        }
      }, box(t) { return t - this.lastB < 6 && this.b <= 3 ? { ox: 0, oy: -6, w: 72, h: 26, dmg: 5, kb: 5.5, growth: 0.07, ang: 75, both: true } : null; }, ctrl: true, cool: 40
    };
  } },
  sheppard: { name: 'Substitution', desc: 'Counter: if hit, he leaves a plush log behind and strikes from behind the attacker', make(f) {
    return {
      dur: 40, update(f, t) { f.vx *= 0.7; if (!f.ground) f.vy = Math.min(f.vy, 2); if (t === 3) tone(880, 0.08, 'triangle', 0.04); if (t >= 4 && t < 24 && t % 4 === 0) parts.push({ x: f.x + (Math.random() - 0.5) * 40, y: f.y - Math.random() * 50, vx: 0, vy: -0.5, life: 14, max: 14, col: '#b8b8c8', size: 3, type: 'dot' }); },
      counter(f, h, atk) {
        if (this.t < 4 || this.t >= 24) return false;
        sfx.poof(); burst(f.x, f.y - 28, '#b8b8c8', 18, 3, 7);
        fx(f, { x: f.x, y: f.y - 16, vy: -3, g: 0.4, life: 50, drawFn(c, p) { c.rotate(p.t * 0.2); c.fillStyle = '#8a5a2b'; c.beginPath(); c.roundRect(-16, -6, 32, 12, 5); c.fill(); ell(c, 16, 0, 4, 6, '#c8955c'); ell(c, 16, 0, 2, 3.5, '#8a5a2b'); } });
        floatText(f.x, f.y - f.h - 30, 'Substitution!', '#3a6fc4');
        const s = atk.facing || 1;
        f.x = atk.x - s * (atk.w / 2 + 30); f.y = atk.y; f.ground = atk.ground; f.vx = f.vy = 0; f.facing = s; f.inv = 20; f.act = null; f.cool = Math.round(50 * COOL_SCALE);
        burst(f.x, f.y - 28, '#b8b8c8', 14, 3, 6);
        hitDirect(atk, f, { dmg: 10, kb: 7, growth: 0.1, ang: 40 }, s);
        return true;
      }, box: () => null, ctrl: false, cool: 50
    };
  } },
  waddles: { name: 'Coffee Break', desc: 'Take a sip: his next hit within 5 seconds is much stronger', make(f) {
    return {
      dur: 48, update(f, t) {
        f.vx *= 0.7;
        if (t % 6 === 0) parts.push({ x: f.x + f.facing * 26, y: f.y - 60, vx: 0, vy: -1, life: 24, max: 24, col: 'rgba(255,255,255,.85)', size: 4, type: 'dot' });
        if (t === 20) tone(500, 0.2, 'sine', 0.05, -200);
        if (t === 38) { f.powerUp = 300; floatText(f.x, f.y - f.h - 24, 'Caffeinated!', '#c47a1e'); ring(f.x, f.y - f.h / 2, '#c47a1e', 60); }
      }, box: () => null, ctrl: false, cool: 360
    };
  } },
  pato: { name: 'Submarine', desc: 'Dive into the floor and swim toward the foe unseen, then pop up with an uppercut', make(f) {
    return {
      dur: 64, vanish: 44, update(f, t) {
        if (t === 1) { noise(0.3, 0.1, 1800); burst(f.x, f.y, '#9fd8f5', 14, 4, 4); fx(f, { life: 43, upd: follow(f, 0, 0), drawFn(c, p) { if (!p.owner.ground) return; line(c, 0, 0, 0, -16, '#4b5563', 3); line(c, 0, -16, 6, -16, '#4b5563', 3); ell(c, 7, -16, 2.2, 2.2, '#9fd8f5'); if (frame % 4 === 0) parts.push({ x: p.x, y: p.y, vx: -p.face, vy: -1, life: 14, max: 14, col: '#9fd8f5', size: 3, type: 'dot' }); } }); }
        if (t < 44) {
          f.inv = Math.max(f.inv, 2);
          const o = nearestFoe(f);
          f.vx = o ? Math.max(-5, Math.min(5, (o.x - f.x) * 0.08)) : 0; if (f.vx) f.facing = Math.sign(f.vx);
          if (f.ground) f.x = Math.max(f.ground.x1 + 12, Math.min(f.ground.x2 - 12, f.x));
        }
        if (t === 44) { f.vx = 0; f.vy = -11; f.ground = null; sfx.up(); burst(f.x, f.y, '#9fd8f5', 18, 5, 4); }
      }, box: t => t >= 44 && t < 52 ? { ox: 0, oy: -40, w: 56, h: 70, dmg: 10, kb: 7, growth: 0.1, ang: 85 } : null, ctrl: false, cool: 60
    };
  } }
});
