// ===== Secret fighter: T-Rexie, a heavy, slow and very strong green T-rex =====
const TR_GREEN = '#43a047', TR_DARK = '#2e7d32', TR_BELLY = '#c5e1a5';
function trTeeth(c, x1, x2, y, dir) { // a row of little white triangles; dir -1 points down, 1 points up
  c.fillStyle = '#ffffff';
  for (let x = x1; x < x2; x += 4.5) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + 4, y); c.lineTo(x + 2, y - dir * 4.5); c.closePath(); c.fill(); }
}
function drawTRexie(c, p) {
  const st = p.run ? Math.sin(p.t * 0.3) * 5 : 0, bob = p.run ? -Math.abs(Math.sin(p.t * 0.3)) * 3 : Math.sin(p.t * 0.05) * 1;
  // tail swaying behind
  const tw = Math.sin(p.t * 0.08) * 4;
  c.fillStyle = TR_DARK;
  c.beginPath(); c.moveTo(-12, -42); c.quadraticCurveTo(-34, -34 + tw, -46, -18 + tw); c.quadraticCurveTo(-30, -20, -10, -20); c.closePath(); c.fill();
  // thick legs and feet with claws
  [[-9 + st, TR_DARK], [9 - st, TR_GREEN]].forEach(([x, col]) => {
    ell(c, x, -12, 8, 11, col); ell(c, x + 3, -2, 9, 3.5, col);
    line(c, x + 10, -2, x + 13, -1, '#ffffff', 1.5);
  });
  c.save(); c.translate(0, bob);
  // body and belly
  ell(c, 0, -34, 20, 22, TR_GREEN);
  ell(c, 6, -30, 11, 16, TR_BELLY);
  // back spots
  ell(c, -10, -44, 3, 2, TR_DARK); ell(c, -14, -34, 2.5, 2, TR_DARK); ell(c, -6, -52, 2.5, 1.8, TR_DARK);
  // big head with an open red mouth and white teeth
  const open = p.atk ? 7 : 3.5 + Math.sin(p.t * 0.07) * 1;
  ell(c, 10, -60, 12, 9, TR_GREEN); // neck / back of head
  c.fillStyle = TR_GREEN; c.beginPath(); c.roundRect(4, -78, 30, 15, 7); c.fill(); // upper jaw
  c.fillStyle = '#c62828'; c.beginPath(); c.roundRect(10, -64, 23, open + 3, 3); c.fill(); // inside of the mouth
  ell(c, 22, -62 + open * 0.6, 6, 1.8, '#ef5350'); // tongue
  trTeeth(c, 12, 33, -63.5, -1);
  c.fillStyle = TR_GREEN; c.beginPath(); c.roundRect(6, -62 + open, 26, 7, 4); c.fill(); // lower jaw
  trTeeth(c, 13, 31, -62 + open, 1);
  ell(c, 30, -74, 1.4, 1, TR_DARK); // nostril
  // black eye
  if (p.hurt) eye(c, 16, -72, 3, p);
  else if (((p.t + 60) % 210) < 6) line(c, 13, -72, 19, -72, '#111', 1.8);
  else { ell(c, 16, -72, 3, 3.6, '#111'); ell(c, 15, -73.4, 1, 1, '#ffffff'); }
  // tiny arms
  const aa = p.atk ? limbAngle(p) : 0.3 + Math.sin(p.t * 0.1) * 0.15;
  c.save(); c.translate(14, -42); c.rotate(aa); line(c, 0, 0, 9, 3, TR_DARK, 4); line(c, 9, 3, 12, 6, '#ffffff', 1.2); c.restore();
  c.restore();
}

// ----- his moves -----
Object.assign(SPECIALS, {
  roar(f) { // a huge roar: sound rings fly forward and push foes away
    return {
      dur: 34, update(f, t) {
        f.vx *= 0.7;
        if (t !== 12) return;
        tone(95, 0.45, 'sawtooth', 0.07); noise(0.4, 0.06, 500); shake = Math.max(shake, 5);
        fx(f, { kind: 'roar', x: f.x + f.facing * 40, y: f.y - 66, vx: f.facing * 7, life: 34, r: 26, pierce: true, dmg: 9, kb: 7.5, growth: 0.12, ang: 35,
          drawFn(c, p) {
            c.globalAlpha = Math.min(1, p.life / 12); c.lineCap = 'round';
            [0, 1, 2].forEach(k => { const r = 10 + k * 9 + (p.t % 6); c.beginPath(); c.arc(-Math.sign(p.vx) * 12, 0, r, -0.8, 0.8); c.strokeStyle = k === 1 ? '#c62828' : '#ffffff'; c.lineWidth = 4 - k; c.stroke(); });
          } });
      }, box: () => null, ctrl: true, cool: 40
    };
  }
});
RANGED.add('roar');
Object.assign(UPS, {
  dinoleap(f) { // a mighty jump with a chomp on the way up
    return {
      dur: 34, update(f, t) {
        if (t === 4) { sfx.boing(); f.vy = -16; f.vx = f.facing * 3; burst(f.x, f.y, '#8a5a2b', 8, 3, 3); }
      }, box: t => t >= 4 && t < 16 ? { ox: 14, oy: -82, w: 58, h: 46, dmg: 11, kb: 7, growth: 0.12, ang: 82 } : null, ctrl: true
    };
  }
});
Object.assign(SIDE_SPC, {
  trexie: { name: 'Tail Spin', desc: 'Spin around and smack everything nearby with the big heavy tail', make(f) {
    return {
      dur: 40, update(f, t) {
        if (t < 10) { f.vx *= 0.6; return; }
        if (t === 10) { sfx.swing(); fx(f, { life: 18, upd: follow(f, 0, 0), drawFn(c, p) { c.globalAlpha = 0.5 * p.life / 18; c.beginPath(); c.ellipse(0, -26, 56, 20, 0, 0, Math.PI * 2); c.strokeStyle = TR_GREEN; c.lineWidth = 6; c.stroke(); } }); }
        if (t < 26) { f.vx = f.facing * 3.5; if (t % 4 === 0) f.facing = -f.facing; } else f.vx *= 0.8;
      }, box: t => t >= 10 && t < 26 ? { ox: 0, oy: -26, w: 112, h: 40, dmg: 13, kb: 8, growth: 0.14, ang: 40, both: true } : null, ctrl: false, cool: 36
    };
  } }
});
Object.assign(DOWN_SPC, {
  trexie: { name: 'Dino Stomp', desc: 'Stomp so hard the floor shakes and foes on both sides fly up', make(f) {
    return {
      dur: 40, update(f, t) {
        f.vx *= 0.6;
        if (!f.ground && t < 14) f.vy = Math.max(f.vy, 14); // in the air he slams down first
        if (t !== 14) return;
        sfx.boom(); shake = Math.max(shake, 12);
        burst(f.x - 30, f.y, '#8a5a2b', 10, 4, 4); burst(f.x + 30, f.y, '#8a5a2b', 10, 4, 4); ring(f.x, f.y - 8, '#ffffff', 90);
        fx(f, { type: 'blast', x: f.x, y: f.y - 14, life: 6, r: 88, pierce: true, landed: true, dmg: 13, kb: 8.5, growth: 0.14, ang: 72 });
      }, box: () => null, ctrl: false, cool: 60
    };
  } }
});
if (typeof SPC_DESC !== 'undefined') SPC_DESC.roar = 'A huge roar: sound rings fly forward and push foes away';

// ----- the fighter -----
const TREXIE = {
  id: 'trexie', name: 'T-Rexie', color: TR_GREEN, accent: '#c62828', draw: drawTRexie,
  w: 56, h: 80, weight: 1.32, speed: 3.6, airSpeed: 3.6, jump: 12.4, airJumps: 1, fall: 0.68,
  special: 'roar', upSpecial: 'dinoleap', specialName: 'Mighty Roar', upName: 'Dino Leap', upDesc: 'A mighty jump that chomps foes on the way up', jabName: 'Snap', sideName: 'Big Chomp',
  stats: { power: 5, speed: 1, weight: 5 }, lock: { key: 'trexie', text: 'Win 5 matches against the Hard bot' },
  atk: { fwd: A(34, -44, 46, 36, 9, 6, 0.12, 38, 6, 4, 14), side: A(44, -56, 60, 42, 14, 7.5, 0.15, 32, 11, 5, 21), up: A(10, -94, 56, 38, 12, 7, 0.13, 86, 8, 4, 16), down: A(4, -2, 52, 30, 13, 6.5, 0.12, -72, 9, 5, 18, true) },
  skins: [['Classic', 'none', TR_GREEN], ['Lava', 'hue-rotate(-100deg) saturate(1.3)', '#e76f51'], ['Ice Age', 'hue-rotate(80deg)', '#4fc3f7'], ['Fossil', 'grayscale(1) brightness(1.15)', '#cfcfcf']].map(([name, f, dot]) => ({ name, f, dot }))
};
CHARS.push(TREXIE);
{
  const base = recordMatch;
  recordMatch = function (g) {
    base(g);
    if ((save.hardWins || 0) >= 5 && !save.unlocked.trexie) { save.unlocked.trexie = true; g.newly.push(TREXIE); persist(); }
  };
}
