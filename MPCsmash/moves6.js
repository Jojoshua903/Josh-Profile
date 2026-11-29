// ===== Side + special (part 1) =====
Object.assign(SIDE_SPC, {
  nono: { name: 'Cape Twirl', desc: 'Swirl the royal cape: turns the foe around and bounces projectiles back', make(f) {
    return {
      dur: 28, update(f, t) {
        f.vx *= 0.8; if (!f.ground) f.vy = Math.min(f.vy, 2);
        if (t === 4) { sfx.swing(); fx(f, { life: 14, upd: follow(f, 22, -34), drawFn(c, p) { c.scale(p.face, 1); c.globalAlpha = Math.min(1, p.life / 6); c.beginPath(); c.arc(0, 0, 34, -1.3 + p.t * 0.2, 1.3 + p.t * 0.2); c.strokeStyle = '#d62839'; c.lineWidth = 12; c.lineCap = 'round'; c.stroke(); c.strokeStyle = '#f4b41a'; c.lineWidth = 2.5; c.stroke(); } }); }
        if (t >= 4 && t < 16) for (const q of projs) {
          if (q.owner === f || q.r <= 0 || q.landed || q.type === 'blast') continue;
          if (Math.abs(q.x - (f.x + f.facing * 30)) < 46 && Math.abs(q.y - (f.y - 34)) < 50) { q.owner = f; q.vx = (Math.abs(q.vx) || 6) * f.facing * 1.15; q.boom = false; q.hitSet = new Set(); floatText(q.x, q.y - 20, 'Reflect!', '#f4b41a'); }
        }
      }, box: t => t >= 5 && t < 14 ? { ox: 28, oy: -34, w: 60, h: 58, dmg: 9, kb: 6, growth: 0.08, ang: 40, onHit(t) { t.facing = -t.facing; } } : null, ctrl: false, cool: 30
    };
  } },
  minnie: { name: 'Mouse Trap', desc: 'Set a cheesy mouse trap on the floor: it snaps shut on whoever walks in (8%, stuck for a moment)', make(f) {
    return {
      dur: 22, update(f, t) {
        if (t !== 7) return;
        capOwned(f, 'mousetrap', 1); sfx.throw();
        fx(f, { kind: 'mousetrap', x: f.x + f.facing * 34, y: f.y - 20, vx: f.facing * 2, vy: -2, g: 0.4, life: 900, trap: true, dmg: 8, kb: 3, growth: 0.04, ang: 80, stun: 50, stunText: 'SNAP!',
          upd(p) { if (settle(p, 4)) p.r = 15; },
          onHit() { tone(1400, 0.06, 'square', 0.06); noise(0.1, 0.12, 4000); },
          drawFn(c, p) {
            if (p.landed && p.life < 120 && frame % 10 < 5) c.globalAlpha = 0.4;
            c.fillStyle = '#c8955c'; c.beginPath(); c.roundRect(-16, -2, 32, 7, 2); c.fill();
            c.strokeStyle = '#8a8f98'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-12, -1); c.lineTo(-12, -9); c.lineTo(12, -9); c.lineTo(12, -1); c.stroke();
            poly(c, [[2, -2], [12, -2], [10, -9]], '#ffd23f'); ell(c, 7, -4, 1.2, 1, '#e9b500');
          } });
      }, box: () => null, ctrl: true, cool: 30
    };
  } },
  gale: { name: 'Controller Lasso', desc: 'Fling the controller on its cable and yank the foe over to you', make(f) {
    return {
      dur: 30, update(f, t) {
        f.vx *= 0.8; if (!f.ground) f.vy = Math.min(f.vy, 2.5);
        if (t !== 6) return;
        sfx.throw();
        fx(f, { x: f.x + f.facing * 20, y: f.y - 30, vx: f.facing * 13, life: 18, r: 12, dmg: 8, kb: 1, growth: 0, ang: 30,
          onHit(t, p) { const d = Math.sign(p.vx) || 1; t.vx = -d * 9; t.vy = -3.5; t.hitstun = 18; sfx.grab(); },
          drawFn(c, p) {
            c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo((p.owner.x - p.x) / 2, 14, p.owner.x - p.x, p.owner.y - 30 - p.y); c.strokeStyle = '#3a3d52'; c.lineWidth = 2; c.stroke();
            c.fillStyle = '#5c6178'; c.beginPath(); c.roundRect(-10, -5, 20, 10, 5); c.fill(); ell(c, 5, -1, 1.6, 1.6, '#ff4d6d'); ell(c, 2, 2, 1.6, 1.6, '#4cc9f0');
          } });
      }, box: () => null, ctrl: true, cool: 35
    };
  } },
  owen: { name: 'Hoot Wave', desc: 'A rainbow HOOT: sound rings that grow as they travel and push foes away', make(f) {
    return {
      dur: 32, update(f, t) {
        f.vx *= 0.8; if (!f.ground) f.vy = Math.min(f.vy, 2);
        if (t !== 9) return;
        tone(330, 0.35, 'sine', 0.08, -120); tone(250, 0.4, 'triangle', 0.05, -80);
        fx(f, { x: f.x + f.facing * 36, y: f.y - 44, vx: f.facing * 6, life: 45, r: 12, pierce: true, dmg: 6, kb: 7, growth: 0.06, ang: 30,
          upd(p) { p.r = Math.min(46, p.r + 0.9); },
          drawFn(c, p) { c.scale(Math.sign(p.vx), 1); c.globalAlpha = Math.min(1, p.life / 15); OWEN_BANDS.forEach((col, i) => { c.beginPath(); c.arc(-p.r * 0.5, 0, p.r - i * 4, -1, 1); c.strokeStyle = col; c.lineWidth = 3; c.stroke(); }); } });
      }, box: () => null, ctrl: true, cool: 40
    };
  } },
  seahorse: { name: 'Bubble Trap', desc: 'A slow, big bubble: whoever it catches floats helplessly upward', make(f) {
    return {
      dur: 26, update(f, t) {
        if (t !== 8) return;
        sfx.note(4);
        fx(f, { x: f.x + f.facing * 30, y: f.y - 44, vx: f.facing * 3.2, vy: -0.3, life: 120, r: 18, dmg: 3, kb: 0.5, growth: 0, ang: 90,
          onHit(t) { t.bubbled = 60; t.hitstun = 0; t.vx = 0; floatText(t.x, t.y - t.h - 24, 'Bubbled!', '#7cc6e8'); },
          drawFn(c, p) { const w = 1 + Math.sin(p.t * 0.2) * 0.06; c.scale(w, 1 / w); c.beginPath(); c.arc(0, 0, 18, 0, Math.PI * 2); c.fillStyle = 'rgba(189,224,254,.35)'; c.fill(); c.strokeStyle = 'rgba(120,180,230,.9)'; c.lineWidth = 2; c.stroke(); ell(c, -6, -7, 5, 3, 'rgba(255,255,255,.85)', -0.6); } });
      }, box: () => null, ctrl: true, cool: 50
    };
  } },
  travelpen: { name: 'Boarding Dash', desc: 'Zoom forward like a jet plane, hitting several times', make(f) {
    return {
      dur: 36, slide: true, multi: 6, update(f, t) {
        if (t < 6) { f.vx *= 0.6; return; }
        if (t === 6) tone(200, 0.5, 'sawtooth', 0.04, 400);
        if (t < 28) { f.vx = f.facing * 12; f.vy = 0; if (t % 2 === 0) parts.push({ x: f.x - f.facing * 26, y: f.y - 28, vx: -f.facing * 3, vy: 0, life: 22, max: 22, col: '#ffffff', size: 5, type: 'streak' }); }
        else f.vx *= 0.8;
      }, box: t => t >= 6 && t < 24 ? { ox: 14, oy: -28, w: 58, h: 40, dmg: 2, kb: 2.5, growth: 0.01, ang: 40 } : t >= 24 && t < 28 ? { ox: 18, oy: -28, w: 62, h: 44, dmg: 5, kb: 6, growth: 0.09, ang: 38 } : null, ctrl: false, cool: 30
    };
  } },
  cocodun: { name: 'Palm Shake', desc: 'Shake a palm tree: three coconuts drop down in front', make(f) {
    return {
      dur: 30, update(f, t) {
        f.vx *= 0.8;
        if (t !== 8) return;
        const tx = f.x + f.facing * 120, base = f.y;
        noise(0.3, 0.08, 1500);
        fx(f, { x: tx, y: base, life: 34, drawFn(c, p) { const s = Math.sin(p.t * 0.9) * 0.08 * (p.life / 34); c.globalAlpha = Math.min(1, p.life / 8); c.rotate(s); line(c, 0, 0, 6, -150, '#8a5a2b', 9); [-2.4, -1.6, -0.9, -0.2, 0.5].forEach(a => { c.save(); c.translate(6, -150); c.rotate(a - 1.57); ell(c, 24, 0, 26, 6, '#3f9a3a'); c.restore(); }); } });
        [-45, 0, 45].forEach((dx, i) => fx(f, { x: tx + dx, y: base - 170 - i * 30, vy: 1, g: 0.45, life: 120, r: 12, dmg: 7, kb: 5, growth: 0.07, ang: 70, spin: i,
          drawFn(c, p) { c.rotate(p.t * 0.1 + p.spin); ell(c, 0, 0, 12, 11, '#7a4a22'); ell(c, -3, -3, 3, 2, '#9c6a3a'); [[-3, 4], [2, 5], [5, 1]].forEach(([x, y]) => ell(c, x, y, 1.2, 1.2, '#3a2212')); } }));
      }, box: () => null, ctrl: true, cool: 45
    };
  } },
  bagheera: { name: 'Shadow Step', desc: 'Vanish and reappear behind the foe, then claw them', make(f) {
    return {
      dur: 34, vanish: 9, update(f, t) {
        if (t === 1) { sfx.poof(); burst(f.x, f.y - 24, '#1c2430', 14, 3, 6); }
        if (t < 9) { f.vx = 0; f.vy = Math.min(f.vy, 0); }
        if (t === 9) {
          const o = foesOf(f).find(o => Math.abs(o.x - f.x) < 320 && Math.abs(o.y - f.y) < 140);
          if (o) { const s = Math.sign(o.x - f.x) || f.facing; f.x = o.x + s * (o.w / 2 + 34); f.y = o.y; f.ground = o.ground; f.facing = -s; }
          else f.x += f.facing * 120;
          f.vy = 0; sfx.poof(); burst(f.x, f.y - 24, '#1c2430', 14, 3, 6);
        }
      }, box: t => t >= 12 && t < 18 ? { ox: 34, oy: -26, w: 56, h: 38, dmg: 9, kb: 6, growth: 0.11, ang: 38 } : null, ctrl: false, cool: 45
    };
  } }
});
