// ===== Side + special (part 3) =====
Object.assign(SIDE_SPC, {
  rosa: { name: 'One-Leg Lunge', desc: 'Hop forward on one leg and stretch out a long flamingo kick', make(f) {
    return {
      dur: 34, update(f, t) {
        if (t === 8) { sfx.swing(); f.vx = f.facing * 8; if (f.ground) { f.vy = -3; f.ground = null; } }
        if (t > 16) f.vx *= 0.85;
        if (t >= 10 && t < 16 && t % 2 === 0) parts.push({ x: f.x + f.facing * (40 + Math.random() * 30), y: f.y - 16, vx: f.facing, vy: -1, life: 18, max: 18, col: '#ff8fab', size: 4, type: 'dot' });
      }, box: t => t >= 10 && t < 16 ? { ox: 50, oy: -16, w: 74, h: 22, dmg: 11, kb: 7, growth: 0.12, ang: 30 } : null, ctrl: false, cool: 30
    };
  } },
  platana: { name: 'Paparazzi Flash', desc: 'Strike a pose: the camera flash blinds every foe in front of her', make(f) {
    return {
      dur: 32, update(f, t) {
        f.vx *= 0.7;
        if (t !== 10) return;
        tone(2000, 0.08, 'square', 0.05); noise(0.15, 0.1, 5000);
        fx(f, { x: f.x + f.facing * 20, y: f.y - 44, life: 14, face: f.facing, drawFn(c, p) { c.scale(p.face, 1); c.globalAlpha = p.life / 14; c.fillStyle = lg(c, 0, 0, 220, 0, [[0, 'rgba(255,255,255,1)'], [1, 'rgba(255,255,220,0)']]); c.beginPath(); c.moveTo(0, -6); c.lineTo(220, -90); c.lineTo(220, 90); c.lineTo(0, 6); c.fill(); ell(c, 0, 0, 12, 12, '#ffffff'); } });
        for (const o of foesOf(f)) { const dx = (o.x - f.x) * f.facing, dy = Math.abs((o.y - o.h / 2) - (f.y - 44)); if (dx > 0 && dx < 230 && dy < 30 + dx * 0.4) hitDirect(o, f, { dmg: 3, kb: 2, ang: 30, stun: 45, stunText: 'Blinded!' }, f.facing); }
      }, box: () => null, ctrl: false, cool: 60
    };
  } },
  mi: { name: 'Melon Smash', desc: 'Lob a whole watermelon: it bursts into juicy slices that fly everywhere', make(f) {
    const shatter = p => {
      if (p.done) return; p.done = true; p.life = 0; noise(0.25, 0.12, 1200); burst(p.x, p.y, '#ef4b5c', 12, 4, 4);
      for (let i = 0; i < 5; i++) fx(p.owner, { x: p.x, y: p.y - 6, vx: (i - 2) * 2.2, vy: -5 - Math.random() * 3, g: 0.35, life: 50, r: 7, dmg: 3, kb: 3, growth: 0.04, ang: 55, spin: i,
        drawFn(c, q) { c.rotate(q.t * 0.3 + q.spin); c.beginPath(); c.arc(0, -3, 8, 0, Math.PI); c.closePath(); c.fillStyle = '#2f9e44'; c.fill(); c.beginPath(); c.arc(0, -3, 6, 0, Math.PI); c.closePath(); c.fillStyle = '#ef4b5c'; c.fill(); } });
    };
    return {
      dur: 26, update(f, t) {
        if (t !== 8) return;
        sfx.throw();
        fx(f, { x: f.x + f.facing * 24, y: f.y - 46, vx: f.facing * 6, vy: -7, g: 0.35, life: 120, r: 14, dmg: 8, kb: 5, growth: 0.07, ang: 45,
          upd(p) { if (settle(p, 12)) shatter(p); },
          onHit(t, p) { shatter(p); },
          drawFn(c, p) { c.rotate(p.t * 0.12); ell(c, 0, 0, 15, 12, '#2f9e44'); c.strokeStyle = '#1f6e2f'; c.lineWidth = 2; for (let k = -1; k <= 1; k++) { c.beginPath(); c.ellipse(k * 5, 0, 3, 11, 0, 0, Math.PI * 2); c.stroke(); } } });
      }, box: () => null, ctrl: true, cool: 45
    };
  } },
  peanut: { name: 'Tantrum', desc: 'Flail both flippers forward in a little tantrum, lots of tiny hits', make(f) {
    return {
      dur: 42, multi: 5, update(f, t) {
        f.vx = f.ground ? f.facing * 3.5 : f.vx * 0.9;
        if (t % 6 === 0) { tone(700 + Math.random() * 300, 0.05, 'square', 0.03); parts.push({ x: f.x + f.facing * 6, y: f.y - 40, vx: -f.facing * 2, vy: -2, life: 20, max: 20, col: '#7cc6f0', size: 3, type: 'dot' }); }
      }, box: t => t >= 6 && t < 34 ? { ox: 28, oy: -22, w: 44, h: 36, dmg: 2, kb: 2.5, growth: 0.01, ang: 50 } : t >= 34 && t < 38 ? { ox: 30, oy: -22, w: 48, h: 40, dmg: 4, kb: 5.5, growth: 0.09, ang: 40 } : null, ctrl: false, cool: 30
    };
  } },
  ebidun: { name: 'Wasabi Bomb', desc: 'A sticky blob of wasabi: it sticks to the foe and goes off a moment later', make(f) {
    return {
      dur: 24, update(f, t) {
        if (t !== 7) return;
        sfx.throw();
        fx(f, { x: f.x + f.facing * 26, y: f.y - 30, vx: f.facing * 8, vy: -2.5, g: 0.18, life: 70, r: 9, dmg: 2, kb: 0.5, growth: 0, ang: 30,
          onHit(t, p) {
            floatText(t.x, t.y - t.h - 20, 'Spicy!', '#7cc24a');
            fx(p.owner, { life: 80, stuck: t, upd(q) { if (q.stuck.dead) { q.life = 0; return; } q.x = q.stuck.x; q.y = q.stuck.y - q.stuck.h * 0.6;
              if (q.life === 1) { sfx.boom(); burst(q.x, q.y, '#7cc24a', 16, 5, 4); ring(q.x, q.y, '#b9e28c', 60); fx(q.owner, { type: 'blast', x: q.x, y: q.y, life: 6, r: 50, pierce: true, landed: true, dmg: 8, kb: 6, growth: 0.1, ang: 60 }); } },
              drawFn(c, q) { const s = 1 + (q.life < 30 && frame % 6 < 3 ? 0.25 : 0); c.scale(s, s); ell(c, 0, 0, 7, 6, '#7cc24a'); ell(c, -2, -2, 2, 1.4, '#c8ec9c'); } });
          },
          drawFn(c, p) { ell(c, 0, 0, 8, 6.5, '#7cc24a'); ell(c, -2, -2, 2.4, 1.6, '#c8ec9c'); } });
      }, box: () => null, ctrl: true, cool: 50
    };
  } },
  sambammerham: { name: 'Mustard Squirt', desc: 'Squirt sticky mustard: hit foes move slowly for a few seconds', make(f) {
    return {
      dur: 26, update(f, t) {
        if (!f.ground) f.vy = Math.min(f.vy, 2.5);
        if (t < 6 || t > 18 || t % 3) return;
        if (t === 6) noise(0.3, 0.06, 2200);
        fx(f, { x: f.x + f.facing * 26, y: f.y - 34, vx: f.facing * 10, vy: -1.5 + Math.random(), g: 0.15, life: 36, r: 7, dmg: 1, kb: 1.5, growth: 0.01, ang: 20,
          onHit(t) { if (!(t.slow > 0)) floatText(t.x, t.y - t.h - 20, 'Sticky!', '#e9b500'); t.slow = 160; },
          drawFn(c, p) { c.rotate(Math.atan2(p.vy, p.vx)); ell(c, 0, 0, 7, 3.5, '#ffcc1a'); ell(c, 2, -1, 2, 1, '#fff3b0'); } });
      }, box: () => null, ctrl: true, cool: 35
    };
  } },
  pumpkindun: { name: 'Vine Snare', desc: 'A vine creeps along the floor and roots the first foe it reaches', make(f) {
    return {
      dur: 24, update(f, t) {
        if (t !== 7) return;
        tone(260, 0.3, 'triangle', 0.05, 200);
        fx(f, { x: f.x + f.facing * 20, y: f.y - 2, sx: f.x + f.facing * 20, dir: f.facing, vy: 0, g: 0.5, life: 60, r: 0, trap: true, dmg: 4, kb: 1, growth: 0, ang: 80, stun: 55, stunText: 'Rooted!',
          upd(p) {
            if (!p.landed) { if (settle(p, 2)) { p.vx = p.dir * 8; p.r = 14; p.sx = p.x; } return; }
            p.vx = p.dir * 8; if (!hug(p, 2)) p.life = 0;
          },
          drawFn(c, p) {
            if (!p.landed) { ell(c, 0, 0, 4, 4, '#4caf50'); return; }
            const len = p.sx - p.x; c.beginPath(); c.moveTo(0, 0); for (let k = 0; k <= 10; k++) c.lineTo(len * k / 10, -Math.sin(k * 1.4 + p.t * 0.3) * 3); c.strokeStyle = '#3f7a3a'; c.lineWidth = 3; c.stroke();
            for (let k = 1; k < 6; k++) ell(c, len * k / 6, -5, 4, 2, '#6db04a', k % 2 ? 0.5 : -0.5);
            ell(c, 0, -3, 5, 5, '#4caf50');
          } });
      }, box: () => null, ctrl: true, cool: 45
    };
  } },
  pisangdun: { name: 'Banana Rocket', desc: 'The banana launches out of its peel like a rocket and pops on impact', make(f) {
    const pop = p => { if (p.done) return; p.done = true; p.life = 0; sfx.boom(); burst(p.x, p.y, '#ffe066', 14, 5, 4); fx(p.owner, { type: 'blast', x: p.x, y: p.y, life: 6, r: 44, pierce: true, landed: true, dmg: 7, kb: 6, growth: 0.09, ang: 45 }); };
    return {
      dur: 26, update(f, t) {
        if (t !== 9) return;
        tone(180, 0.4, 'sawtooth', 0.04, 500);
        fx(f, { x: f.x + f.facing * 24, y: f.y - 46, vx: f.facing * 5, life: 60, r: 10, dmg: 5, kb: 3, growth: 0.04, ang: 40,
          upd(p) { p.vx *= 1.06; if (Math.abs(p.vx) > 16) p.vx = Math.sign(p.vx) * 16; parts.push({ x: p.x - Math.sign(p.vx) * 14, y: p.y, vx: -Math.sign(p.vx) * 1.5, vy: (Math.random() - 0.5), life: 16, max: 16, col: p.t % 2 ? '#d9d9d9' : '#ff9f1c', size: 4, type: 'dot' }); if (p.life === 1) pop(p); },
          onHit(t, p) { pop(p); },
          drawFn(c, p) { c.scale(Math.sign(p.vx), 1); c.beginPath(); c.moveTo(14, 0); c.quadraticCurveTo(0, -9, -14, -2); c.quadraticCurveTo(0, 4, 14, 0); c.fillStyle = '#fff4d0'; c.fill(); ell(c, 14, 0, 2, 2, '#b8954a'); } });
      }, box: () => null, ctrl: true, cool: 40
    };
  } },
  happyping: { name: 'Piñata Swing', desc: 'Whack with a piñata: candy spills out and pelts the foe', make(f) {
    return {
      dur: 30, update(f, t) {
        f.vx *= 0.8;
        if (t === 5) { sfx.swing(); fx(f, { life: 12, upd: follow(f, 34, -40), drawFn(c, p) { c.scale(p.face, 1); c.rotate(-0.8 + p.t * 0.15); line(c, -20, 10, 0, 0, '#8a5a2b', 3); ['#e63946', '#ffd23f', '#2a9d58', '#2a6fdb'].forEach((col, i) => { c.fillStyle = col; c.fillRect(i * 5, -9, 5, 16); }); c.fillStyle = '#ff8fab'; c.fillRect(16, -14, 8, 9); } }); }
      }, box: t => t >= 8 && t < 13 ? { ox: 40, oy: -32, w: 56, h: 46, dmg: 8, kb: 6, growth: 0.1, ang: 40,
        onHit(t, h, atk) { for (let i = 0; i < 4; i++) fx(atk, { x: t.x, y: t.y - t.h, vx: (i - 1.5) * 2.4, vy: -6 - i, g: 0.35, life: 60, r: 6, dmg: 1, kb: 1.5, growth: 0.01, ang: 60, col: ['#e63946', '#ffd23f', '#2a9d58', '#ff8fab'][i], drawFn(c, p) { c.rotate(p.t * 0.3); ell(c, 0, 0, 5, 3.5, p.col); poly(c, [[-5, 0], [-9, -3], [-9, 3]], p.col); poly(c, [[5, 0], [9, -3], [9, 3]], p.col); } }); } } : null, ctrl: false, cool: 30
    };
  } }
});
