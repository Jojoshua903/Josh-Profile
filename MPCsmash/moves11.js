// ===== Down + special (part 3) =====
Object.assign(DOWN_SPC, {
  verano: { name: 'Seagull Call', desc: 'Whistle for a seagull: it swoops in from behind and flies straight through foes', make(f) {
    return {
      dur: 26, update(f, t) {
        f.vx *= 0.7;
        if (t !== 8) return;
        tone(1500, 0.12, 'sine', 0.05, 500); setTimeout(() => tone(1700, 0.15, 'sine', 0.05, 400), 150);
        fx(f, { x: f.x - f.facing * 420, y: f.y - 50, vx: f.facing * 10, life: 100, r: 16, pierce: true, dmg: 7, kb: 6, growth: 0.08, ang: 45,
          upd(p) { p.y += Math.sin(p.t * 0.15) * 1.2; },
          drawFn(c, p) { c.scale(Math.sign(p.vx), 1); const w = Math.sin(p.t * 0.5) * 9; ell(c, 0, 0, 13, 6, '#fffaf1'); poly(c, [[-4, -2], [-14, -10 - w], [6, -2]], '#e3e7ec'); poly(c, [[-4, 1], [-16, 4], [-12, -1]], '#9aa3ad'); ell(c, 11, -3, 5, 4.5, '#fffaf1'); ell(c, 13, -4, 1, 1, '#111'); poly(c, [[15, -3], [22, -2], [15, -0.5]], '#f4a261'); } });
      }, box: () => null, ctrl: true, cool: 50
    };
  } },
  rosa: { name: 'Float Party', desc: 'Pop out a flamingo float you can stand on; in the air it appears right under her', make(f) {
    return {
      dur: 20, update(f, t) {
        if (t !== 6) return;
        capOwned(f, 'pfloat', 1); sfx.boing();
        const y = f.ground ? f.y - 110 : f.y + 6;
        const p = fx(f, { kind: 'pfloat', x: f.x, y, landed: true, life: 300, drawFn(c, p) { if (p.life < 80 && frame % 10 < 5) c.globalAlpha = 0.5; c.beginPath(); c.ellipse(0, 6, 46, 10, 0, 0, Math.PI * 2); c.strokeStyle = '#ff8fab'; c.lineWidth = 10; c.stroke(); c.beginPath(); c.ellipse(0, 4, 46, 8, 0, Math.PI * 1.1, Math.PI * 1.9); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; c.stroke(); c.beginPath(); c.moveTo(38, 2); c.bezierCurveTo(50, -6, 40, -20, 47, -28); c.strokeStyle = '#ff6f91'; c.lineWidth = 5; c.stroke(); ell(c, 48, -29, 4.5, 4, '#ff6f91'); poly(c, [[51, -30], [57, -27], [51, -27]], '#2a1a0a'); } });
        p.plat = { x1: f.x - 50, x2: f.x + 50, y, temp: true, src: p };
        STAGE.all.push(p.plat);
        if (!f.ground) { f.vy = 0; f.y = y; f.ground = p.plat; f.jumps = f.def.airJumps; f.usedUp = false; f.helpless = false; }
      }, box: () => null, ctrl: true, cool: 360
    };
  } },
  platana: { name: 'Banana Split', desc: 'Drop into the splits and kick out low on both sides', make(f) {
    return {
      dur: 30, update(f, t) { f.vx *= 0.7; if (t >= 6 && t < 16) f.squash = 0.6; if (t === 7) { sfx.swing(); burst(f.x, f.y - 4, '#ffd23f', 10, 4, 3); } },
      box: t => t >= 7 && t < 14 ? { ox: 0, oy: -8, w: 132, h: 22, dmg: 9, kb: 6, growth: 0.1, ang: 35, both: true } : null, ctrl: false, cool: 30
    };
  } },
  mi: { name: 'Too Cool', desc: 'Shades on: for 3 seconds hits still do damage but cannot knock Mi back', make(f) {
    return {
      dur: 26, update(f, t) {
        f.vx *= 0.7;
        if (t !== 10) return;
        f.armor = 180; floatText(f.x, f.y - f.h - 24, 'Too cool.', '#2f9e44'); tone(220, 0.3, 'square', 0.04, -60); ring(f.x, f.y - f.h / 2, '#ef4b5c', 60);
      }, box: () => null, ctrl: false, cool: 480
    };
  } },
  peanut: { name: 'Call Mum', desc: 'Shout for mum: HollieDee belly-flops down from the sky in front of him', make(f) {
    return {
      dur: 34, update(f, t) {
        f.vx *= 0.7;
        if (t === 4) floatText(f.x, f.y - f.h - 20, 'MUUUM!', '#6b7783');
        if (t !== 14) return;
        const land = p => { if (p.done) return; p.done = true; p.life = 0; sfx.boom(); shake = Math.max(shake, 14); burst(p.x, p.y + 20, '#c9d1d9', 22, 6, 5); ring(p.x, p.y + 20, '#ffffff', 110); fx(p.owner, { type: 'blast', x: p.x, y: p.y, life: 6, r: 70, pierce: true, landed: true, dmg: 8, kb: 7, growth: 0.1, ang: 60 }); };
        fx(f, { x: f.x + f.facing * 100, y: f.y - 460, vy: 12, g: 0.5, face: f.facing, life: 70, r: 44, pierce: true, dmg: 14, kb: 7.5, growth: 0.12, ang: 70,
          upd(p) { if (settle(p, 36)) land(p); },
          drawFn(c, p) { c.scale(p.face, 1); c.rotate(1.35); c.translate(0, 46); c.scale(0.75, 0.75); drawHollieDee(c, { t: frame, run: false, air: true, atk: null, atkT: 0, hurt: false }); } });
      }, box: () => null, ctrl: false, cool: 300
    };
  } },
  ebidun: { name: 'Sushi Conveyor', desc: 'Lay down a sushi conveyor belt that carries foes away toward the edge', make(f) {
    return {
      dur: 24, update(f, t) {
        if (t !== 8) return;
        capOwned(f, 'belt', 1); noise(0.3, 0.05, 1500);
        dropThing(f, 90, { kind: 'belt', dir: f.facing, life: 330,
          upd(p) {
            if (!p.landed) { settle(p, 0); return; }
            for (const o of foesOf(p.owner)) if (o.ground && Math.abs(o.x - p.x) < 80 && Math.abs(o.y - p.y) < 3) o.x += p.dir * 2.8;
          },
          drawFn(c, p) {
            if (p.life < 80 && frame % 10 < 5) c.globalAlpha = 0.5;
            c.fillStyle = '#4b5563'; c.beginPath(); c.roundRect(-80, -8, 160, 8, 4); c.fill();
            for (let k = 0; k < 8; k++) ell(c, -70 + k * 20, -4, 3, 3, '#9aa3ad');
            for (let k = 0; k < 4; k++) { const x = ((p.t * 2.8 * p.dir + k * 40) % 160 + 160) % 160 - 80; ell(c, x, -11, 7, 4, '#ffffff'); ell(c, x, -14, 6, 2.5, k % 2 ? '#ff8c69' : '#ff6b6b'); }
          } });
      }, box: () => null, ctrl: true, cool: 60
    };
  } },
  sambammerham: { name: 'Panic Attack', desc: 'He panics! Sweat drops fly out in every direction', make(f) {
    return {
      dur: 38, update(f, t) {
        f.vx *= 0.6; if (t < 10) f.x += (Math.random() - 0.5) * 3;
        if (t !== 10) return;
        tone(900, 0.3, 'square', 0.04, -500); floatText(f.x, f.y - f.h - 20, 'AAAH!', '#7cc6f0');
        for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; fx(f, { x: f.x, y: f.y - f.h / 2, vx: Math.cos(a) * 7, vy: Math.sin(a) * 7 - 1, g: 0.15, life: 40, r: 7, dmg: 3, kb: 3.5, growth: 0.04, ang: 45, drawFn(c, p) { c.rotate(Math.atan2(p.vy, p.vx) + Math.PI / 2); c.beginPath(); c.moveTo(0, -7); c.quadraticCurveTo(5, 1, 0, 5); c.quadraticCurveTo(-5, 1, 0, -7); c.fillStyle = '#7cc6f0'; c.fill(); } }); }
      }, box: () => null, ctrl: false, cool: 45
    };
  } },
  pumpkindun: { name: 'Pumpkin Patch', desc: 'A giant pumpkin bursts out of the floor in front and launches foes upward', make(f) {
    return {
      dur: 36, update(f, t) {
        f.vx *= 0.7;
        if (t !== 10) return;
        const x = f.x + f.facing * 64, s = floorUnder(x, f.y - 4);
        if (!s || s.y - f.y > 40) return;
        sfx.boom(); shake = Math.max(shake, 7); burst(x, s.y, '#8a5a2b', 14, 4, 4);
        fx(f, { type: 'blast', x, y: s.y - 30, life: 34, r: 34, pierce: true, landed: true, dmg: 11, kb: 7.5, growth: 0.11, ang: 85,
          upd(p) { if (p.t > 8) p.r = 0; },
          drawFn(c, p) {
            const k = Math.min(1, p.t / 6); c.globalAlpha = Math.min(1, p.life / 10); c.translate(0, 30); c.scale(k, k);
            [[-20, 15], [20, 15], [-10, 17], [10, 17], [0, 18]].forEach(([lx, rx]) => { c.beginPath(); c.ellipse(lx, -30, rx, 30, 0, 0, Math.PI * 2); c.fillStyle = '#f28a24'; c.fill(); c.strokeStyle = 'rgba(150,70,10,.4)'; c.lineWidth = 1.5; c.stroke(); });
            c.fillStyle = '#7a4a22'; c.fillRect(-3, -68, 6, 10);
          } });
      }, box: () => null, ctrl: false, cool: 40
    };
  } },
  pisangdun: { name: 'Monkey Bait', desc: 'Drop a shiny banana: nearby foes are pulled toward it for 4 seconds', make(f) {
    return {
      dur: 22, update(f, t) {
        if (t !== 7) return;
        capOwned(f, 'bait', 1); sfx.throw();
        dropThing(f, 30, { kind: 'bait', life: 240,
          upd(p) {
            if (!p.landed) { settle(p, 0); return; }
            for (const o of foesOf(p.owner)) { const dx = p.x - o.x; if (Math.abs(dx) < 230 && Math.abs(dx) > 6 && Math.abs(o.y - p.y) < 120 && o.hitstun <= 0) o.x += Math.sign(dx) * 1.9; }
            if (p.t % 20 === 0) ring(p.x, p.y - 8, 'rgba(255,224,102,.9)', 120);
          },
          drawFn(c, p) { c.globalAlpha = 0.35 + 0.2 * Math.sin(p.t * 0.15); ell(c, 0, -8, 18, 14, '#fff1a6'); c.globalAlpha = 1; c.beginPath(); c.arc(0, -2, 11, Math.PI * 1.1, Math.PI * 1.95); c.strokeStyle = '#ffd23f'; c.lineWidth = 6; c.lineCap = 'round'; c.stroke(); ell(c, -10, -6, 1.6, 1.6, '#6a4a12'); ell(c, 2, -12, 2, 1, 'rgba(255,255,255,.9)'); } });
      }, box: () => null, ctrl: true, cool: 60
    };
  } },
  happyping: { name: 'Chabwick Guard', desc: 'Chabwick plants himself in front as a wall that stops projectiles and foes', make(f) {
    return {
      dur: 22, update(f, t) {
        if (t !== 6) return;
        projs.forEach(q => { if (q.owner === f && q.type === 'chab') q.life = 0; });
        sfx.poof();
        dropThing(f, 40, { type: 'chab', kind: 'guard', mat: f.mat || 0, life: 200,
          upd(p) {
            if (!p.landed) { settle(p, 0); return; }
            for (const q of projs) if (q.owner !== p.owner && q.r > 0 && !q.landed && q.type !== 'blast' && Math.abs(q.x - p.x) < 22 && q.y > p.y - 46 && q.y < p.y + 4) { q.life = 0; burst(q.x, q.y, '#ffffff', 6, 2, 3); sfx.block(); }
            for (const o of foesOf(p.owner)) if (Math.abs(o.x - p.x) < 16 + o.w / 2 && o.y > p.y - 44 && o.y - o.h < p.y) { o.x = p.x + (o.x < p.x ? -1 : 1) * (16 + o.w / 2); o.vx = 0; }
          },
          drawFn(c, p) { if (p.life < 60 && frame % 10 < 5) c.globalAlpha = 0.5; drawChabwick(c, 0, -18, 18, p.mat, p.t); } });
      }, box: () => null, ctrl: true, cool: 60
    };
  } }
});
