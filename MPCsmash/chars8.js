// ===== Secret fighter: Celeste, an orange owl astronomer =====
// she reads the sky: a shooting star that homes in on a foe, a telescope with a sweet spot at the tip,
// an orbit of little planets to fly up with, and a meteor shower called down in front of her
function celStar(c, x, y, r, col, rot) { // a five-pointed star
  c.beginPath();
  for (let i = 0; i < 10; i++) { const a = (rot || 0) - Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  c.closePath(); c.fillStyle = col; c.fill();
}
function drawCeleste(c, p) {
  const fs = p.run ? Math.sin(p.t * 0.32) * 5 : 0, bob = p.run ? -Math.abs(Math.sin(p.t * 0.32)) * 3 : Math.sin(p.t * 0.06) * 1.2;
  const flow = (p.run || p.air ? 8 : 0) + Math.sin(p.t * 0.15) * 2;
  ell(c, -8 + fs, -3, 7, 3.5, '#f4b41a'); ell(c, 9 - fs, -3, 7, 3.5, '#f4b41a');
  c.save(); c.translate(0, bob);
  // starry night-blue cape
  c.beginPath(); c.moveTo(-6, -48); c.quadraticCurveTo(-30 - flow, -30, -26 - flow, -6); c.lineTo(-4, -10); c.closePath(); c.fillStyle = '#23306b'; c.fill();
  [[-17 - flow * 0.6, -26], [-21 - flow * 0.8, -13], [-12, -38]].forEach(([x, y], i) => celStar(c, x, y, 2.6, i === 1 ? '#ffffff' : '#ffd23f', p.t * 0.04 + i));
  // back wing (flaps in the air)
  const flap = p.air ? Math.sin(p.t * 0.5) * 0.6 : 0;
  flipper(c, -22, -36, 0.45 + flap, 7, 15, '#c8641a');
  // one round orange ball of an owl (head and body in one), with a pale, feathery chest
  ell(c, 0, -30, 26, 26, '#f28c28'); ell(c, 3, -18, 15, 11, '#ffd8a8');
  c.strokeStyle = 'rgba(200,100,26,.5)'; c.lineWidth = 1.2;
  for (let r = 0; r < 2; r++) for (let k = -1; k <= 1; k++) { c.beginPath(); c.arc(3 + k * 6 + (r % 2) * 3, -22 + r * 6, 2.8, 0.2, Math.PI - 0.2); c.stroke(); }
  // ear tufts, face disc, big eyes behind round golden glasses, beak
  poly(c, [[-15, -48], [-20, -62], [-6, -54]], '#c8641a'); poly(c, [[17, -48], [23, -62], [10, -54]], '#c8641a');
  ell(c, 3, -38, 17, 11.5, '#ffe7c7');
  eye(c, -4, -39, 5, p, '#2b3a8c'); eye(c, 10, -39, 5, p, '#2b3a8c');
  c.strokeStyle = '#c9a227'; c.lineWidth = 1.6;
  [-4, 10].forEach(x => { c.beginPath(); c.arc(x, -39, 6.6, 0, Math.PI * 2); c.stroke(); });
  poly(c, [[0, -34], [6, -34], [3, -27]], '#f4b41a');
  // a little pointed stargazer's hat with a crescent moon and a star on top
  poly(c, [[-9, -54], [15, -54], [5, -75]], '#23306b');
  c.fillStyle = '#c9a227'; c.fillRect(-9, -56, 24, 3);
  ell(c, 3, -63, 3.2, 3.2, '#ffd23f'); ell(c, 4.6, -64, 2.8, 2.8, '#23306b');
  celStar(c, 5, -76, 3.2, '#ffd23f', p.t * 0.05);
  // front wing, or the long brass telescope
  if (p.anim === 'telescope') {
    const t = p.actT, ext = t < 6 ? 0 : t < 10 ? (t - 6) / 4 : t < 20 ? 1 : Math.max(0, 1 - (t - 20) / 8), L = 22 + ext * 84;
    [[0, 0.45, 7], [0.4, 0.75, 5.5], [0.7, 1, 4.2]].forEach(([u0, u1, w], i) => line(c, 10 + L * u0, -40, 10 + L * u1, -40, i % 2 ? '#d9b44a' : '#b8902a', w));
    [0.45, 0.75].forEach(u => line(c, 10 + L * u, -43.5, 10 + L * u, -36.5, '#7a5c14', 1.5));
    ell(c, 10 + L, -40, 2.4, 3.4, '#bfe3f2');
    if (ext >= 1 && t < 14) { c.save(); c.globalAlpha *= 0.7; celStar(c, 12 + L, -40, 9 + (t % 3) * 2, '#fff6c4', t * 0.3); c.restore(); }
    flipper(c, 14, -38, -1.5, 6, 12, '#d9701f');
  } else flipper(c, 20, -32, p.atk ? limbAngle(p) : 0.35 + Math.sin(p.t * 0.08) * 0.08, 6, 13, '#d9701f');
  c.restore();
}

// ----- her moves -----
Object.assign(SPECIALS, {
  comet(f) { // a shooting star: floats up, then dives at wherever the nearest foe is
    return {
      dur: 26, update(f, t) {
        if (!f.ground) f.vy = Math.min(f.vy, 2);
        if (t !== 8) return;
        tone(1200, 0.2, 'triangle', 0.05, 600);
        fx(f, { kind: 'comet', x: f.x + f.facing * 22, y: f.y - 46, vx: f.facing * 6, vy: -7, life: 100, r: 11, dmg: 7, kb: 5.5, growth: 0.09, ang: 40,
          upd(p) {
            if (p.t < 16) { p.vy *= 0.88; p.vx *= 0.97; }
            if (p.t === 16) {
              const o = nearestFoe(p.owner);
              if (o) { const dx = o.x - p.x, dy = (o.y - o.h / 2) - p.y, d = Math.hypot(dx, dy) || 1; p.vx = dx / d * 11; p.vy = dy / d * 11; }
              else { p.vx = (Math.sign(p.vx) || 1) * 11; p.vy = 4; }
              tone(1600, 0.1, 'triangle', 0.04, -400);
            }
            if (p.t % 2 === 0) parts.push({ x: p.x, y: p.y, vx: -p.vx * 0.2, vy: -p.vy * 0.2, life: 14, max: 14, col: p.t % 4 ? '#ffd23f' : '#ffffff', size: 3, type: 'dot' });
          },
          drawFn(c, p) { c.globalAlpha = 0.35; ell(c, 0, 0, 16, 16, '#fff6c4'); c.globalAlpha = 1; celStar(c, 0, 0, 12, '#ffd23f', p.t * 0.2); celStar(c, 0, 0, 5.5, '#fffaf0', p.t * 0.2); } });
      }, box: () => null, ctrl: true, cool: 40
    };
  }
});
RANGED.add('comet');
SPC_DESC.comet = 'A shooting star that floats up for a moment, then dives straight at the nearest foe';

Object.assign(UPS, {
  orbit(f) { // flies up in a wobbly spiral while two little planets circle her and bump foes
    return {
      dur: 40, multi: 6, update(f, t) {
        if (t === 2) {
          tone(500, 0.3, 'sine', 0.05, 600);
          fx(f, { life: 36, upd: follow(f, 0, -32), drawFn(c, p) {
            c.globalAlpha = Math.min(1, p.life / 6);
            const a = p.t * 0.35;
            [[a, 8, '#f4b41a', true], [a + Math.PI, 6, '#9fd8f5', false]].forEach(([b, r, col, rings]) => {
              const x = Math.cos(b) * 44, y = Math.sin(b) * 16, s = Math.sin(b) < 0 ? 0.8 : 1; // a bit smaller when behind her
              ell(c, x, y, r * s, r * s, col);
              if (rings) { c.beginPath(); c.ellipse(x, y, 13 * s, 4 * s, -0.3, 0, Math.PI * 2); c.strokeStyle = '#ffe7a0'; c.lineWidth = 2; c.stroke(); }
              else ell(c, x - 2, y - 2, 2, 2, '#ffffff');
            });
          } });
        }
        if (t >= 3 && t < 32) {
          f.vy = -7.8; f.vx = f.facing * 1.2 + Math.sin(t * 0.35) * 3.5;
          if (t % 4 === 0) parts.push({ x: f.x + (Math.random() - 0.5) * 30, y: f.y - Math.random() * 20, vx: 0, vy: 1, life: 18, max: 18, col: t % 8 ? '#ffd23f' : '#ffffff', size: 3, type: 'dot' });
        }
        if (t === 32) { this.hit.clear(); sfx.note(5); ring(f.x, f.y - 32, '#ffd23f', 60); burst(f.x, f.y - 32, '#ffd23f', 10, 4, 3); }
      },
      box: t => t >= 3 && t < 32 ? { ox: 0, oy: -32, w: 100, h: 50, dmg: 2, kb: 3, growth: 0.02, ang: 80, both: true } : t >= 32 && t < 36 ? { ox: 0, oy: -32, w: 90, h: 90, dmg: 6, kb: 6.5, growth: 0.09, ang: 75, both: true } : null, ctrl: true
    };
  }
});
UP_DESC.orbit = 'Flies up in a wobbly spiral while two little planets circle her and bump foes, then a starburst';

SIDE_SPC.celeste = { name: 'Telescope Bonk', desc: 'Pulls out her long brass telescope. The far tip is a sweet spot that hits very hard; up close it only taps', make(f) {
  return { dur: 30, anim: 'telescope', update(f, t) {
      f.vx *= 0.7;
      if (t === 8) sfx.swing();
      if (t < 10 || t >= 14) return;
      // two parts: the tip (strong) and the tube (weak), checked by hand
      const tip = boxWorld(f, { ox: 96, oy: -40, w: 36, h: 32 }), tube = boxWorld(f, { ox: 50, oy: -40, w: 64, h: 26 });
      for (const o of foesOf(f)) {
        if (this.hit.has(o) || o.inv > 0 || o.grabbedBy) continue;
        const hb = o.hurtbox();
        if (overlap(tip, hb)) {
          this.hit.add(o); hitDirect(o, f, { dmg: 14, kb: 8, growth: 0.15, ang: 36 }, f.facing);
          tone(1800, 0.12, 'triangle', 0.06); ring(o.x, o.y - o.h / 2, '#ffd23f', 50); floatText(o.x, o.y - o.h - 24, 'Twinkle!', '#ffd23f'); hitstop = Math.max(hitstop, 6);
        } else if (overlap(tube, hb)) { this.hit.add(o); hitDirect(o, f, { dmg: 5, kb: 4, growth: 0.05, ang: 50 }, f.facing); }
      }
    }, box: () => null, ctrl: false, cool: 34 };
} };

DOWN_SPC.celeste = { name: 'Meteor Shower', desc: 'Calls down three little meteors that crash in front of her, one after another, further out each time', make(f) {
  return { dur: 40, update(f, t) {
      f.vx *= 0.6; if (!f.ground) f.vy = Math.min(f.vy, 1.5);
      if (t === 4) { tone(300, 0.5, 'sine', 0.04, 900); ring(f.x, f.y - f.h - 14, '#ffd23f', 30); }
      if (t !== 12 && t !== 20 && t !== 28) return;
      const n = (t - 12) / 8, x = f.x + f.facing * (70 + n * 70), fl = floorUnder(x, f.y - 2);
      noise(0.3, 0.05, 2500);
      fx(f, { kind: 'meteor', x: x - f.facing * 60, y: f.y - 420, vx: f.facing * 2.1, vy: 15, life: 70, r: 13, dmg: 6, kb: 5.5, growth: 0.08, ang: 65, fl,
        upd(p) {
          if (p.t % 2 === 0) parts.push({ x: p.x, y: p.y - 8, vx: -p.vx * 0.3, vy: -3, life: 12, max: 12, col: p.t % 4 ? '#ff8c1a' : '#ffd23f', size: 4, type: 'dot' });
          if (!p.fl || p.y + p.vy < p.fl.y - 6) return; // crash one step early so it never sinks into the floor first
          // crash: a small blast on the floor (anyone the meteor already hit is left alone)
          p.life = 0; p.y = p.fl.y - 8; sfx.boom(); shake = Math.max(shake, 4);
          burst(p.x, p.fl.y, '#c8b890', 8, 3, 3); burst(p.x, p.fl.y, '#ff8c1a', 6, 3, 3); ring(p.x, p.fl.y - 6, '#ffd23f', 34);
          fx(p.owner, { type: 'blast', x: p.x, y: p.fl.y - 12, life: 5, r: 34, pierce: true, landed: true, dmg: 4, kb: 5, growth: 0.06, ang: 75, hitSet: new Set(p.hitSet) });
        },
        drawFn(c, p) {
          c.globalAlpha = 0.5; c.fillStyle = '#ff8c1a'; c.beginPath(); c.moveTo(-9, -4); c.lineTo(-p.vx * 2.5, -30); c.lineTo(9, -4); c.closePath(); c.fill(); c.globalAlpha = 1;
          ell(c, 0, 0, 11, 10, '#6d5a4a'); ell(c, -3, -3, 3, 2.5, '#8a7563'); ell(c, 4, 2, 2.2, 2, '#4f4035'); ell(c, 0, 0, 13, 12, 'rgba(255,140,26,.25)');
        } });
    }, box: () => null, ctrl: false, cool: 70 };
} };

// ----- the fighter -----
const CELESTE = {
  id: 'celeste', name: 'Celeste', tag: 'Stargazing owl astronomer', color: '#f28c28', accent: '#ffd23f', draw: drawCeleste,
  w: 50, h: 66, weight: 0.9, speed: 4.6, airSpeed: 5.0, jump: 13.2, airJumps: 2, fall: 0.5,
  special: 'comet', upSpecial: 'orbit', specialName: 'Shooting Star', upName: 'Orbit Flight', jabName: 'Wing Tap', sideName: 'Star Atlas Swat',
  stats: { power: 3, speed: 3, weight: 2 }, lock: { key: 'celeste', text: 'Win a match with Hey man!' },
  atk: { fwd: A(30, -34, 40, 30, 6, 4.5, 0.1, 40, 3, 3, 8), side: A(40, -34, 52, 32, 9, 6, 0.12, 32, 7, 4, 14), up: A(4, -78, 52, 36, 8, 6, 0.12, 88, 5, 4, 11), down: A(2, -2, 44, 30, 9, 5.5, 0.1, -72, 6, 5, 13, true) },
  skins: [['Classic', 'none', '#f28c28'], ['Nebula', 'hue-rotate(250deg) saturate(1.2)', '#9b5de5'], ['Moonlight', 'grayscale(.75) brightness(1.15)', '#d8d8e8'], ['Solar Flare', 'saturate(1.6) hue-rotate(-18deg)', '#e63946']].map(([name, f, dot]) => ({ name, f, dot }))
};
CHARS.push(CELESTE);
