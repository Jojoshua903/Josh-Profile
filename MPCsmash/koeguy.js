// ===== Koeguy: the enemy of the MPC =====
// A white cow-shaped squeeze flashlight: a round-topped cylinder on four little nub feet, big cartoon eyes
// (one with a black patch), a light-brown snout, little brown ears, one black spot and a button on the side,
// and a big oval lamp on his front that lights up when he is squeezed.
function drawKoeguy(c, p) {
  const t = p.actT, an = p.anim;
  // how squeezed he is (0 = normal, 1 = fully squashed) and how bright the lamp shines
  let sq = 0, glow = 0.15 + Math.sin(p.t * 0.05) * 0.05;
  if (an === 'squeeze') { sq = t < 10 ? Math.abs(Math.sin(t * 0.9)) * 0.5 : 0; glow = t < 10 ? 0.4 + (t % 3) * 0.15 : t < 26 ? 1 : Math.max(0.15, 1 - (t - 26) / 10); }
  else if (an === 'dash') { sq = t < 8 ? t / 8 : t < 12 ? 1 - (t - 8) / 4 : 0; glow = t < 20 ? 0.7 : 0.2; }
  else if (an === 'spring') { sq = t < 6 ? t / 6 : 0; glow = 0.5; }
  else if (an === 'quake') { sq = t < 10 ? t / 12 : t < 18 ? 0.8 - (t - 10) / 10 : 0; glow = t >= 14 && t < 22 ? 1 : 0.3; }
  else if (p.atk === 'down') sq = 0.4;
  const stretch = an === 'spring' && t >= 6 && t < 16 ? 0.2 : p.atk === 'up' ? 0.12 : 0;
  const lean = p.atk === 'fwd' || p.atk === 'side' || p.atk === 'grab' ? 0.22 : 0;
  const bob = p.run ? -Math.abs(Math.sin(p.t * 0.3)) * 2 : 0, fs = p.run ? Math.sin(p.t * 0.3) * 2.5 : 0;
  // four little nub feet
  [[-14, -fs], [-5, fs], [5, -fs], [14, fs]].forEach(([x, dy]) => { ell(c, x, -2 + Math.min(0, dy), 4.2, 3, '#e9e9e4'); });
  c.save(); c.translate(0, bob - 3); c.rotate(lean); c.scale(1 + sq * 0.18, 1 - sq * 0.22 + stretch);
  // body: a cylinder with a rounded top (shaded so it looks round)
  c.beginPath(); c.moveTo(-20, -4); c.lineTo(-20, -40); c.bezierCurveTo(-20, -63, 20, -63, 20, -40); c.lineTo(20, -4); c.quadraticCurveTo(20, 1, 15, 1); c.lineTo(-15, 1); c.quadraticCurveTo(-20, 1, -20, -4); c.closePath();
  c.fillStyle = lg(c, -20, 0, 20, 0, [[0, '#d6d6d0'], [0.45, '#ffffff'], [0.8, '#f4f4ef'], [1, '#cfcfc8']]); c.fill();
  c.strokeStyle = '#b9b9b2'; c.lineWidth = 1.2; c.stroke();
  // the seam between head and body
  c.beginPath(); c.moveTo(-20, -35); c.quadraticCurveTo(0, -32, 20, -35); c.strokeStyle = '#c4c4bd'; c.lineWidth = 1.2; c.stroke();
  // ears
  poly(c, [[-19, -50], [-28, -48], [-19, -43]], '#c9a27a'); poly(c, [[19, -50], [28, -48], [19, -43]], '#c9a27a');
  // eyes: the one on the right has a big black patch around it
  ell(c, 9, -47, 8, 7, '#1a1a1a');
  eye(c, -3, -47, 5, p); eye(c, 9, -47, 5, p);
  // light-brown snout with two nostrils
  ell(c, 4, -38, 10, 5, '#d9b48a'); ell(c, 0, -38, 1.3, 1.7, '#2b1a10'); ell(c, 8, -38, 1.3, 1.7, '#2b1a10');
  // one black spot and the button on his right side
  c.save(); c.beginPath(); c.rect(-20, -34, 40, 34); c.clip(); ell(c, 17, -22, 5, 7, '#1a1a1a'); c.restore();
  c.fillStyle = '#ececea'; c.fillRect(18, -30, 3.5, 7); c.strokeStyle = '#b9b9b2'; c.lineWidth = 0.8; c.strokeRect(18, -30, 3.5, 7);
  // the big oval lamp on the front
  ell(c, 2, -18, 13, 11, '#e9e9e4');
  c.fillStyle = rg(c, 2, -18, 1, 13, [[0, '#ffffff'], [0.6, `rgba(255,250,215,${0.6 + glow * 0.4})`], [1, `rgba(255,236,150,${0.3 + glow * 0.5})`]]);
  c.beginPath(); c.ellipse(2, -18, 12, 10, 0, 0, Math.PI * 2); c.fill();
  if (glow > 0.3) { c.save(); c.globalAlpha *= Math.min(1, glow) * 0.5; ell(c, 2, -18, 22, 19, 'rgba(255,248,200,.7)'); c.restore(); }
  c.restore();
}

// ----- his moves -----
const koeSqueak = () => { tone(130, 0.06, 'sawtooth', 0.035, 40); noise(0.05, 0.03, 2500); };
Object.assign(SPECIALS, {
  squeezebeam(f) { // squeezes himself a few times, then a long beam of light shines out of the lamp
    return {
      dur: 40, multi: 4, anim: 'squeeze', update(f, t) {
        f.vx *= 0.7; if (!f.ground) f.vy = Math.min(f.vy, 1.2);
        if (t < 10 && t % 3 === 0) koeSqueak();
        if (t === 10) {
          tone(900, 0.4, 'sine', 0.04, 400);
          fx(f, { life: 17, upd: follow(f, 0, -21), drawFn(c, p) {
            c.scale(p.face, 1); c.globalAlpha = Math.min(1, p.life / 5) * 0.75;
            c.fillStyle = lg(c, 14, 0, 300, 0, [[0, 'rgba(255,255,240,.95)'], [0.5, 'rgba(255,245,190,.6)'], [1, 'rgba(255,240,170,0)']]);
            c.beginPath(); c.moveTo(14, -8); c.lineTo(300, -26); c.lineTo(300, 26); c.lineTo(14, 8); c.closePath(); c.fill();
          } });
        }
      },
      box: t => t >= 11 && t < 24 ? { ox: 150, oy: -21, w: 270, h: 36, dmg: 2, kb: 2, growth: 0.01, ang: 20 } : t >= 24 && t < 27 ? { ox: 150, oy: -21, w: 270, h: 44, dmg: 4, kb: 6, growth: 0.08, ang: 35 } : null, ctrl: false, cool: 40
    };
  }
});
RANGED.add('squeezebeam');
SPC_DESC.squeezebeam = 'Squeezes himself (squeak squeak!) and a long beam of light shines out of his lamp: several hits, then a push';

Object.assign(UPS, {
  springsqueeze(f) { // squashes down and springs up high
    return {
      dur: 36, anim: 'spring', update(f, t) {
        if (t < 6) { f.vx *= 0.7; f.vy = Math.min(f.vy, 1); if (t === 2) koeSqueak(); }
        if (t === 6) { sfx.boing(); f.vy = -17; f.vx = f.facing * 3; burst(f.x, f.y, '#ffffff', 6, 2, 3); }
      },
      box: t => t >= 6 && t < 16 ? { ox: 0, oy: -52, w: 50, h: 42, dmg: 9, kb: 7, growth: 0.1, ang: 85 } : null, ctrl: true
    };
  }
});
UP_DESC.springsqueeze = 'Squashes himself flat and springs up high, headbutting foes above';

SIDE_SPC.koeguy = { name: 'Squeeze Dash', desc: 'Squashes himself, then shoots forward like a squeezed toy', make(f) {
  return { dur: 34, slide: true, anim: 'dash', update(f, t) {
      if (t < 8) { f.vx *= 0.6; if (!f.ground) f.vy = Math.min(f.vy, 1); }
      if (t === 4) koeSqueak();
      if (t === 8) { noise(0.15, 0.08, 1500); tone(300, 0.12, 'sawtooth', 0.04, 300); f.vx = f.facing * 13; }
      if (t > 20) f.vx *= 0.85;
    }, box: t => t >= 8 && t < 20 ? { ox: 16, oy: -26, w: 46, h: 50, dmg: 10, kb: 7, growth: 0.12, ang: 40 } : null, ctrl: false, cool: 30 };
} };

DOWN_SPC.koeguy = { name: 'Koe Quake', desc: 'MOO! Stomps all four feet: the floor shakes and launches every foe standing on it nearby. In the air he drops down first', make(f) {
  let done = false;
  return { dur: 46, anim: 'quake', update(f, t) {
      f.vx *= 0.6;
      if (!f.ground && t >= 8 && !done) { f.vy = 14; this.t = Math.min(this.t, 12); } // in the air: drop straight down until he lands
      if (done || t < 14 || !f.ground) return;
      done = true;
      sfx.boom(); shake = Math.max(shake, 10); floatText(f.x, f.y - f.h - 26, 'MOOO!', '#1a1a1a');
      tone(160, 0.6, 'sawtooth', 0.06, -60);
      [-1, 1].forEach(d => { burst(f.x + d * 40, f.y, '#c8b890', 8, 3, 4); burst(f.x + d * 120, f.y, '#c8b890', 5, 3, 3); });
      ring(f.x, f.y - 10, '#ffffff', 80);
      for (const o of foesOf(f)) {
        const dx = Math.abs(o.x - f.x);
        if (o.ground && o.ground === f.ground && dx < 230) hitDirect(o, f, { dmg: 9, kb: 8, growth: 0.1, ang: 88 }, Math.sign(o.x - f.x) || f.facing);
        else if (dx < 60 && Math.abs(o.y - f.y) < 60) hitDirect(o, f, { dmg: 6, kb: 6, growth: 0.08, ang: 70 }, Math.sign(o.x - f.x) || f.facing);
      }
    }, box: () => null, ctrl: false, cool: 60 };
} };

const KOEGUY = {
  id: 'koeguy', name: 'Koeguy', tag: 'The enemy of the MPC', color: '#4a4a4a', accent: '#ffe9a0', draw: drawKoeguy, dotColor: '#f4f4ef',
  w: 46, h: 62, weight: 1.25, speed: 4.3, airSpeed: 4.0, jump: 12.4, airJumps: 1, fall: 0.7,
  special: 'squeezebeam', upSpecial: 'springsqueeze', specialName: 'Squeeze Beam', upName: 'Spring Squeeze', jabName: 'Head Bump', sideName: 'Body Slam',
  stats: { power: 4, speed: 2, weight: 5 }, lock: { key: 'koeguy', text: 'Clear Arcade mode' },
  atk: { fwd: A(28, -30, 36, 30, 7, 5, 0.11, 40, 4, 3, 9), side: A(36, -30, 48, 40, 11, 7, 0.14, 32, 8, 5, 15), up: A(4, -66, 52, 34, 9, 6.5, 0.12, 88, 5, 4, 12), down: A(2, -2, 52, 26, 10, 6, 0.11, -72, 7, 5, 14, true) },
  skins: [['Classic', 'none', '#f4f4ef'], ['Night Light', 'brightness(.7) sepia(.4) hue-rotate(200deg) saturate(1.5)', '#5a6fa8'], ['Chocolate Milk', 'sepia(.8) saturate(1.4) brightness(.8)', '#8d5a3b'], ['Strawberry', 'sepia(.5) hue-rotate(300deg) saturate(2)', '#ff8fab']].map(([name, f, dot]) => ({ name, f, dot }))
};
CHARS.push(KOEGUY);
