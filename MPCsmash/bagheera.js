// ===== Bagheera, remade: a small, cute panther cub with big yellow eyes and a brand-new moveset =====
// Hiss! (neutral), Pounce & Scratch (side), Treetop Flip (up), Catnap (down)
function bagEye(c, x, y, p, slit) { // big yellow cat eyes with black pupils and a shine
  if (p.hurt) { line(c, x - 3, y - 3, x + 3, y + 3, '#ffd60a', 1.8); line(c, x + 3, y - 3, x - 3, y + 3, '#ffd60a', 1.8); return; }
  if (((p.t + 15) % 170) < 6) return line(c, x - 4, y, x + 4, y, '#ffd60a', 1.8);
  ell(c, x, y, 4.4, 5.2, '#ffd60a');
  ell(c, x + 0.7, y + 0.5, slit ? 1 : 2.6, slit ? 3.8 : 3.4, '#0a0a0a');
  ell(c, x - 1.3, y - 2.2, 1.4, 1.4, '#ffffff'); ell(c, x + 1.6, y + 2, 0.6, 0.6, '#ffffff');
}
function drawBagheeraCub(c, p) {
  const t = p.actT, an = p.anim, g = p.t * 0.45, run = p.run;
  const nap = an === 'catnap' && t < 50, stretch = an === 'catnap' && t >= 50 && t < 66;
  const hiss = an === 'hiss' && t < 22, pounce = an === 'wallpounce', flip = an === 'treeflip' && t >= 3 && t < 24;
  const bob = run ? -Math.abs(Math.sin(g)) * 2 : nap ? Math.sin(p.t * 0.05) * 0.8 : Math.sin(p.t * 0.07) * 0.8;
  const G = lg(c, 0, -46, 0, 0, [[0, '#7fb3d9'], [0.32, '#33425a'], [0.66, '#15171f'], [1, '#08080c']]);
  c.save();
  if (flip) { c.translate(0, -18); c.rotate((t - 3) / 21 * Math.PI * 2); c.translate(0, 18); }
  c.translate(0, bob);
  if (nap) { // curled up in a ball, tail wrapped around, fast asleep
    ell(c, 0, -10, 20, 10.5, G);
    c.beginPath(); c.moveTo(-18, -6); c.quadraticCurveTo(-4, 4, 20, -3); c.strokeStyle = G; c.lineWidth = 4.5; c.lineCap = 'round'; c.stroke();
    poly(c, [[4, -18], [6, -28], [11, -21]], G); poly(c, [[12, -21], [17, -28], [19, -17]], G);
    ell(c, 12, -14, 11, 9, G);
    c.globalAlpha *= 0.3; ell(c, 9, -20, 6, 2, '#dff3ff'); ell(c, -4, -18, 10, 2, '#dff3ff'); c.globalAlpha /= 0.3;
    c.strokeStyle = '#d4b400'; c.lineWidth = 1.5;
    [9, 16].forEach(x => { c.beginPath(); c.arc(x, -15, 2.4, 0.2, Math.PI - 0.2); c.stroke(); });
    poly(c, [[18, -12], [21, -12], [19.5, -10]], '#e88fa6');
    c.restore(); return;
  }
  // tail: swishes, puffs straight up when hissing
  const sw = Math.sin(p.t * 0.1) * 4;
  c.beginPath(); c.moveTo(-15, -13);
  if (hiss) c.bezierCurveTo(-24, -16, -26, -30, -22, -42);
  else c.bezierCurveTo(-27, -13, -30 + sw, -26, -24 + sw, -34);
  c.strokeStyle = G; c.lineWidth = hiss ? 6 : 4.5; c.lineCap = 'round'; c.stroke();
  // little legs
  const leg = (x, ph, dk) => {
    const s = run ? Math.sin(ph) * 5 : p.air ? 3 : 0, lift = run ? Math.max(0, Math.cos(ph)) * 3 : 0;
    line(c, x, -10, x + s, -3 - lift, dk ? '#0f1016' : G, 6); ell(c, x + s + 1.5, -2.5 - lift, 4, 2.4, '#0d0d12');
  };
  leg(-11, g + Math.PI, true); leg(7, g + 0.6 + Math.PI, true);
  leg(-6, g); if (!stretch) leg(11, g + 0.6);
  // body, arched up when hissing, stretched long when pouncing
  const arch = hiss ? 5 : 0, len = pounce ? 22 : 18;
  ell(c, -1, -14 - arch * 0.6, len, 10 + arch * 0.4, G);
  if (hiss) for (let i = -3; i <= 2; i++) poly(c, [[-3 + i * 5, -22 - arch], [-1 + i * 5, -29 - arch], [1 + i * 5, -22 - arch]], '#15171f');
  c.globalAlpha *= 0.3; ell(c, -3, -21 - arch, 12, 2.2, '#dff3ff'); c.globalAlpha /= 0.3;
  // front paw: swipes on attacks, reaches out with claws when pouncing, stretches forward on the floor after a nap
  const swipe = p.atk && p.atk !== 'charge' && !hiss && an !== 'catnap' && !flip;
  if (stretch) { line(c, 10, -8, 27, -3, G, 6); ell(c, 29, -2.5, 4.5, 2.6, '#0d0d12'); }
  else if (swipe || pounce) {
    const a = pounce ? -1.6 + Math.sin(p.t * 0.9) * 0.5 : limbAngle(p), [ex, ey] = limbEnd(11, -14, a, 13);
    line(c, 11, -14, ex, ey, G, 6); ell(c, ex, ey, 4.2, 3.6, '#0d0d12');
    const nx = -Math.sin(a), ny = Math.cos(a);
    [-2.2, 0, 2.2].forEach(k => line(c, ex + nx * 3 - ny * k, ey + ny * 3 + nx * k, ex + nx * 6 - ny * k * 1.3, ey + ny * 6 + nx * k * 1.3, '#f2f2f8', 1.2));
  }
  // big round head
  const hx = 14 + (pounce ? 6 : 0), hy = -27 + (stretch ? 9 : 0) - (hiss ? 3 : 0);
  poly(c, [[hx - 11, hy - 5], [hx - 8, hy - 18], [hx - 1, hy - 10]], G); poly(c, [[hx - 8.5, hy - 7], [hx - 7.5, hy - 14], [hx - 3, hy - 9]], '#e88fa6');
  poly(c, [[hx + 2, hy - 10], [hx + 8, hy - 18], [hx + 11, hy - 5]], G); poly(c, [[hx + 4, hy - 9], [hx + 7.5, hy - 14], [hx + 8.5, hy - 7]], '#e88fa6');
  ell(c, hx, hy, 13, 12, G);
  c.globalAlpha *= 0.3; ell(c, hx - 3, hy - 8, 6, 2, '#dff3ff'); c.globalAlpha /= 0.3;
  ell(c, hx + 6, hy + 5, 5.5, 3.8, '#262b3a');
  poly(c, [[hx + 7, hy + 2], [hx + 11, hy + 2], [hx + 9, hy + 4.5]], '#e88fa6');
  if (hiss) { ell(c, hx + 8, hy + 8, 3.4, 3, '#c2415d'); poly(c, [[hx + 6, hy + 5.5], [hx + 7, hy + 8], [hx + 7.6, hy + 5.5]], '#fff'); poly(c, [[hx + 9, hy + 5.5], [hx + 9.8, hy + 8], [hx + 10.6, hy + 5.5]], '#fff'); }
  else { c.strokeStyle = '#8a90a0'; c.lineWidth = 1; c.beginPath(); c.arc(hx + 7.5, hy + 5.5, 1.5, 0.2, Math.PI - 0.2); c.arc(hx + 10.5, hy + 5.5, 1.5, 0.2, Math.PI - 0.2); c.stroke(); }
  bagEye(c, hx - 3, hy - 2, p, hiss); bagEye(c, hx + 6, hy - 2, p, hiss);
  c.strokeStyle = 'rgba(220,225,235,.45)'; c.lineWidth = 0.8;
  [-2, 0.5, 3].forEach(dy => { c.beginPath(); c.moveTo(hx + 10, hy + 5); c.lineTo(hx + 20, hy + 4 + dy * 1.4); c.stroke(); });
  c.restore();
}

// ----- his moves -----
Object.assign(SPECIALS, {
  hiss(f) { // puffs up and hisses: a short cone that shoves foes away hard; a get-off-me move
    return {
      dur: 30, anim: 'hiss', update(f, t) {
        f.vx *= 0.7; if (!f.ground) f.vy = Math.min(f.vy, 1.2);
        if (t === 6) { noise(0.35, 0.09, 4200); tone(220, 0.2, 'sawtooth', 0.03, -80); ring(f.x + f.facing * 30, f.y - 24, '#ffd60a', 34); floatText(f.x + f.facing * 20, f.y - f.h - 26, 'HSSSS!', '#ffd60a'); }
        if (t >= 6 && t < 16 && t % 2 === 0) parts.push({ x: f.x + f.facing * 26, y: f.y - 24 + (Math.random() - 0.5) * 20, vx: f.facing * 5, vy: (Math.random() - 0.5) * 2, life: 10, max: 10, col: '#e9f4ff', size: 3, type: 'streak' });
      },
      box: t => t >= 6 && t < 16 ? { ox: 38, oy: -22, w: 64, h: 44, dmg: 3, kb: 7.5, growth: 0.04, ang: 25 } : null, ctrl: false, cool: 40
    };
  }
});
SPC_DESC.hiss = 'Puffs up and hisses: a short blast in front that shoves foes away hard';

Object.assign(UPS, {
  treeflip(f) { // a spinning front flip straight up, as if jumping into a tree; leaves fly off
    return {
      dur: 32, multi: 5, anim: 'treeflip', update(f, t) {
        if (t === 3) { sfx.jump(); tone(520, 0.18, 'triangle', 0.04, 400); f.vy = -15.2; f.vx = f.facing * 3; }
        if (t >= 3 && t < 20 && t % 3 === 0) parts.push({ x: f.x + (Math.random() - 0.5) * 30, y: f.y - 18, vx: (Math.random() - 0.5) * 2, vy: 1.2, life: 26, max: 26, col: t % 2 ? '#3a7d44' : '#6fbf4a', size: 4, type: 'dot' });
        if (t === 18) this.hit.clear();
      },
      box: t => t >= 3 && t < 18 ? { ox: 0, oy: -20, w: 50, h: 50, dmg: 2, kb: 3, growth: 0.02, ang: 85, both: true } : t >= 18 && t < 23 ? { ox: 16, oy: -24, w: 46, h: 38, dmg: 6, kb: 6, growth: 0.09, ang: 60 } : null, ctrl: true
    };
  }
});
UP_DESC.treeflip = 'A spinning flip up into the treetops; several little hits, then a kick at the end';

SIDE_SPC.bagheera = { name: 'Pounce & Scratch', desc: 'Pounces forward. If he lands on a foe he clings on, scratches four times, then kicks off', make(f) {
  let foe = null;
  const a = {
    dur: 60, slide: true, anim: 'wallpounce', lt: 0, update(f, t) {
      if (!foe) {
        if (t < 6) f.vx *= 0.6;
        if (t === 6) { sfx.swing(); f.vx = f.facing * 10; f.vy = f.ground ? -5 : -2; f.ground = null; }
        if (t === 26) this.dur = 36; // missed: a short landing
        return;
      }
      const k = t - this.lt;
      if (foe.dead || foe.shielding || !game.fighters.includes(foe)) { foe = null; this.dur = t + 8; return; }
      f.x = foe.x - f.facing * (foe.w / 2 + 8); f.y = foe.y - foe.h * 0.25; f.vx = 0; f.vy = 0;
      foe.vx = 0; foe.vy = 0; foe.hitstun = Math.max(foe.hitstun, 6);
      if (k > 0 && k % 6 === 0 && k <= 24) {
        hitDirect(foe, f, { dmg: 2, kb: 0.3, growth: 0, ang: 80 }, f.facing);
        noise(0.05, 0.08, 3500);
        for (let i = 0; i < 3; i++) parts.push({ x: foe.x + (Math.random() - 0.5) * 14, y: foe.y - foe.h / 2 + (i - 1) * 6, vx: f.facing * 3, vy: 1.5, life: 8, max: 8, col: '#ffffff', size: 3, type: 'streak' });
      }
      if (k === 30) {
        hitDirect(foe, f, { dmg: 5, kb: 7, growth: 0.1, ang: 40 }, f.facing);
        sfx.boing(); ring(foe.x, foe.y - foe.h / 2, '#ffd60a', 30);
        f.vy = -8; f.vx = -f.facing * 4.5; foe = null; this.dur = t + 12;
      }
    },
    box: t => !foe && t >= 6 && t < 26 ? { ox: 20, oy: -16, w: 40, h: 30, dmg: 3, kb: 0.5, growth: 0, ang: 80,
      onHit: o => { if (o.shielding) return; foe = o; a.lt = a.t; floatText(o.x, o.y - o.h - 30, 'Got you!', '#ffd60a'); } } : null,
    ctrl: false, cool: 34
  };
  return a;
} };

DOWN_SPC.bagheera = { name: 'Catnap', desc: 'Curls up for a quick nap and heals 4%, then wakes with a big stretch that knocks foes away. In the air he only stretches', make(f) {
  return {
    dur: 72, anim: 'catnap', update(f, t) {
      f.vx *= 0.5;
      if (t === 1 && !f.ground) this.t = 50; // no time to nap in the air
      if (t < 50) {
        if (t % 12 === 0) { f.dmg = Math.max(0, f.dmg - 1); floatText(f.x + 10, f.y - f.h - 6, 'z', '#86b9e0'); ring(f.x, f.y - 12, '#b9e2f8', 22); }
        if (t === 2) tone(300, 0.4, 'sine', 0.03, -120);
      }
      if (t === 56) {
        noise(0.2, 0.1, 1200); tone(180, 0.25, 'triangle', 0.05, 200); floatText(f.x, f.y - f.h - 24, 'Mrrrow!', '#ffd60a');
        ring(f.x + f.facing * 14, f.y - 10, '#ffd60a', 70);
        fx(f, { type: 'blast', x: f.x + f.facing * 14, y: f.y - 10, life: 6, r: 66, pierce: true, landed: true, dmg: 7, kb: 6.5, growth: 0.1, ang: 55 });
      }
    }, box: () => null, ctrl: false, cool: 90
  };
} };

Object.assign(CHARS.find(c => c.id === 'bagheera'), {
  draw: drawBagheeraCub, pscale: 1, tag: 'A little panther cub from the jungle', w: 44, h: 34, weight: 0.8, speed: 6.4, airSpeed: 5.4, jump: 14, airJumps: 1, fall: 0.66,
  special: 'hiss', upSpecial: 'treeflip', specialName: 'Hiss!', upName: 'Treetop Flip', jabName: 'Kitten Swat', sideName: 'Paw Flurry',
  stats: { power: 2, speed: 5, weight: 2 },
  atk: { fwd: A(26, -18, 32, 22, 5, 4.5, 0.1, 38, 3, 3, 7), side: A(32, -16, 44, 24, 8, 6, 0.12, 32, 6, 4, 12), up: A(10, -40, 40, 30, 7, 6, 0.11, 85, 4, 4, 10), down: A(4, -2, 44, 24, 8, 5, 0.1, -70, 5, 5, 11, true) }
});
