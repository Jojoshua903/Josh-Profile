// ===== Two more secret fighters: X-Ping and BrocoDun =====
// --- X-Ping: a christmas penguin with swaying reindeer ears ---
const XP_RED = '#d62839';
function xEar(c, x, y, a) { // red reindeer antler with two golden stripes
  c.save(); c.translate(x, y); c.rotate(a); c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = XP_RED; c.lineWidth = 4;
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-1, -12, 2, -24); c.stroke();
  c.lineWidth = 3;
  c.beginPath(); c.moveTo(-0.5, -9); c.quadraticCurveTo(-6, -11, -8, -17); c.stroke();
  c.beginPath(); c.moveTo(1, -16); c.quadraticCurveTo(6, -18, 8, -25); c.stroke();
  line(c, -2.6, -5, 2.4, -5.6, '#f4c430', 1.8); line(c, -2.2, -13, 2.6, -13.6, '#f4c430', 1.8);
  c.restore();
}
function xFlip(c, x, y, a) {
  c.save(); c.translate(x, y); c.rotate(a);
  c.beginPath(); c.ellipse(0, 8, 4.5, 10.5, 0, 0, Math.PI * 2); c.fillStyle = '#1b1b1f'; c.fill(); c.clip();
  c.fillStyle = XP_RED; c.fillRect(-5, 13, 10, 7);
  c.restore();
}
function xScarf(c, x, y, w, h) { // vertical red-green-white stripes
  c.save(); c.beginPath(); c.roundRect(x, y, w, h, 3); c.clip();
  const cols = [XP_RED, '#2a9d58', '#ffffff'];
  for (let k = 0; k * 4 < w; k++) { c.fillStyle = cols[k % 3]; c.fillRect(x + k * 4, y, 4, h); }
  c.restore();
}
function drawXPing(c, p) {
  const fs = p.run ? Math.sin(p.t * 0.4) * 5 : 0, bob = p.run ? -Math.abs(Math.sin(p.t * 0.4)) * 3 : Math.sin(p.t * 0.06) * 0.9;
  ell(c, -6 + fs, -3, 7, 3, '#26262b'); ell(c, 8 - fs, -3, 7, 3, '#26262b');
  c.save(); c.translate(0, bob);
  // reindeer ears swaying from right to left
  const sw = Math.sin(p.t * 0.1) * 0.35;
  xEar(c, -6, -48, -0.45 + sw); xEar(c, 12, -49, 0.45 + sw);
  xFlip(c, -12, -34, p.air ? -0.9 + Math.sin(p.t * 0.45) * 0.5 : 0.35);
  ell(c, 0, -28, 18, 25, '#1b1b1f');
  ell(c, 3, -20, 12, 15, '#ffffff');
  ell(c, 6, -42, 10.5, 8.5, '#ffffff');
  // oval black eyes with a little white dot at the bottom
  if (p.hurt) { eye(c, 2, -45, 3, p); eye(c, 10, -45, 3, p); }
  else if (((p.t + 100) % 200) < 6) { line(c, 0, -45, 4.5, -45, '#111', 1.5); line(c, 8, -45, 12.5, -45, '#111', 1.5); }
  else { [2, 10].forEach(x => { ell(c, x, -45, 2.4, 3.4, '#111'); ell(c, x, -43.1, 0.9, 0.9, '#ffffff'); }); }
  // large horizontal oval beak
  ell(c, 9, -38.5, 7.5, 3.2, '#f28c28'); line(c, 2.5, -38.5, 15.5, -38.5, '#c4661a', 0.8);
  // striped scarf and its hanging end
  xScarf(c, -18, -35, 36, 6);
  c.save(); c.translate(-9, -31); c.rotate(0.15 + (p.run ? Math.sin(p.t * 0.4) * 0.2 : 0)); xScarf(c, -3.5, 0, 8, 15); c.restore();
  xFlip(c, 11, -32, p.atk ? limbAngle(p) : -0.3);
  c.restore();
}

// --- BrocoDun: a chicken in a broccoli suit that looks like a little tree ---
function drawBrocoDun(c, p) {
  const fs = p.run ? Math.sin(p.t * 0.4) * 4 : 0;
  [-6 + fs, 7 - fs].forEach(x => { line(c, x, -9, x, -3, '#f28c28', 2.5); line(c, x, -2, x - 4, 0, '#f28c28', 2); line(c, x, -2, x + 5, 0, '#f28c28', 2); });
  c.save(); c.translate(0, dunBob(p));
  // stalk body
  c.fillStyle = lg(c, -18, 0, 18, 0, [[0, '#5f9e3f'], [0.5, '#8bc34a'], [1, '#4f8a33']]);
  c.beginPath(); c.moveTo(-17, -10); c.bezierCurveTo(-20, -28, -15, -46, -11, -54); c.lineTo(11, -54); c.bezierCurveTo(15, -46, 20, -28, 17, -10); c.quadraticCurveTo(0, -4, -17, -10); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(40,90,20,.25)'; c.lineWidth = 1.2; [-8, 0, 8].forEach(x => { c.beginPath(); c.moveTo(x * 1.3, -10); c.quadraticCurveTo(x * 0.9, -32, x * 0.6, -54); c.stroke(); });
  flipper(c, -14, -32, 0.45 + (p.air ? Math.sin(p.t * 0.6) * 0.6 : 0.2), 5, 9, '#b5e48c');
  // broccoli crown on top, like a tree
  const sw = Math.sin(p.t * 0.07) * 0.6;
  [[-24, -62, 9], [24, -62, 9], [-15, -58, 11], [15, -58, 11], [-12, -72, 12], [12, -72, 12], [0, -80, 13], [0, -62, 13]].forEach(([x, y, r], i) => {
    x += sw * (y + 54) / -20;
    ell(c, x, y, r, r * 0.92, '#2e7d32');
    for (let k = 0; k < 6; k++) { const a = k * 1.05 + i; ell(c, x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.5, r * 0.32, r * 0.3, k % 2 ? '#3f9a3a' : '#43a047'); }
    ell(c, x - r * 0.35, y - r * 0.4, r * 0.25, r * 0.18, 'rgba(160,220,120,.55)');
  });
  dunFace(c, 9, -38, p);
  flipper(c, 15, -32, p.atk ? limbAngle(p) : -0.4, 5, 9, '#b5e48c');
  c.restore();
}

// ----- their moves -----
Object.assign(SPECIALS, {
  candycane(f) { // a spinning candy cane that flies out and comes back
    return {
      dur: 22, update(f, t) {
        if (t !== 6 || projs.some(q => q.owner === f && q.kind === 'ccane')) return;
        sfx.throw();
        fx(f, { kind: 'ccane', dir: f.facing, x: f.x + f.facing * 24, y: f.y - 34, vx: f.facing * 10, life: 110, r: 13, pierce: true, dmg: 7, kb: 4.5, growth: 0.07, ang: 40,
          upd(p) {
            p.vx -= p.dir * 0.32;
            if (p.t > 30) { p.vy += (p.owner.y - 34 - p.y) * 0.01; p.vy *= 0.9; if (Math.abs(p.x - p.owner.x) < 24 && Math.abs(p.y - (p.owner.y - 34)) < 40) p.life = 0; }
            if (p.t === 31 && p.hitSet) p.hitSet.clear();
            if (p.t % 8 === 0) tone(1600 + (p.t % 16) * 20, 0.04, 'triangle', 0.02);
          },
          drawFn(c, p) {
            c.rotate(p.t * 0.35); c.lineCap = 'round';
            const path = () => { c.beginPath(); c.moveTo(0, 12); c.lineTo(0, -4); c.arc(-5, -4, 5, 0, Math.PI, true); };
            path(); c.strokeStyle = '#ffffff'; c.lineWidth = 5; c.stroke();
            c.setLineDash([3, 3]); path(); c.strokeStyle = XP_RED; c.stroke(); c.setLineDash([]);
          } });
      }, box: () => null, ctrl: true, cool: 20
    };
  },
  florets(f) { // three broccoli florets in a short spread
    return {
      dur: 24, update(f, t) {
        if (t !== 7) return;
        sfx.throw();
        [-3.2, -1.6, 0].forEach((vy, i) => fx(f, { x: f.x + f.facing * 24, y: f.y - 40, vx: f.facing * (8 + i), vy, g: 0.25, life: 42, r: 8, dmg: 4, kb: 3.5, growth: 0.05, ang: 40, spin: i,
          drawFn(c, p) { c.rotate(p.t * 0.25 + p.spin); line(c, 0, 2, 0, 8, '#8bc34a', 3); ell(c, 0, -1, 7, 6, '#2e7d32'); ell(c, -3, -2, 2.6, 2.4, '#43a047'); ell(c, 3, -1, 2.6, 2.4, '#43a047'); ell(c, 0, -4, 2.6, 2.4, '#3f9a3a'); } }));
      }, box: () => null, ctrl: true, cool: 28
    };
  }
});
['candycane', 'florets'].forEach(s => RANGED.add(s));
Object.assign(UPS, {
  sleigh(f) { // a flying sleigh carries him up
    return {
      dur: 34, update(f, t) {
        if (t === 3) { tone(1300, 0.08, 'triangle', 0.04); setTimeout(() => tone(1500, 0.08, 'triangle', 0.04), 90); fx(f, { life: 24, upd: follow(f, 0, 2), drawFn(c, p) { c.scale(p.face, 1); c.fillStyle = XP_RED; c.beginPath(); c.roundRect(-24, -10, 40, 10, 4); c.fill(); c.fillStyle = '#f4c430'; c.fillRect(-24, -10, 40, 2.5); c.beginPath(); c.moveTo(-28, 4); c.lineTo(20, 4); c.quadraticCurveTo(30, 4, 28, -6); c.strokeStyle = '#c9a227'; c.lineWidth = 2.5; c.stroke(); } }); }
        if (t >= 3 && t < 26) { f.vy = -8.6; f.vx = f.facing * 4.5; if (t % 3 === 0) parts.push({ x: f.x - f.facing * 20, y: f.y, vx: -f.facing, vy: 0.5, life: 22, max: 22, col: t % 6 ? '#f4c430' : '#ffffff', size: 3, type: 'dot' }); }
      }, box: t => t >= 3 && t < 26 ? { ox: 6, oy: -24, w: 64, h: 52, dmg: 8, kb: 6, growth: 0.09, ang: 75 } : null, ctrl: true
    };
  },
  sprout(f) { // a broccoli stalk shoots up out of the floor
    return {
      dur: 32, update(f, t) {
        if (t !== 3) return;
        sfx.boing(); f.vy = -16; f.vx = f.facing * 2;
        const x = f.x, y = f.y;
        fx(f, { x, y, life: 26, drawFn(c, p) { const h = Math.min(90, p.t * 12); c.globalAlpha = Math.min(1, p.life / 8); c.fillStyle = '#8bc34a'; c.fillRect(-5, -h, 10, h); ell(c, 0, -h, 12, 9, '#2e7d32'); ell(c, -4, -h - 2, 4, 3.5, '#43a047'); ell(c, 4, -h - 1, 4, 3.5, '#43a047'); } });
      }, box: t => t >= 3 && t < 13 ? { ox: 0, oy: -50, w: 54, h: 70, dmg: 7, kb: 6, growth: 0.09, ang: 85 } : null, ctrl: true
    };
  }
});
Object.assign(SIDE_SPC, {
  xping: { name: 'Sled Dash', desc: 'Belly-slide forward on a little sled, bowling foes over', make(f) {
    return {
      dur: 36, slide: true, update(f, t) {
        if (t < 6) { f.vx *= 0.6; return; }
        if (t === 6) { noise(0.4, 0.06, 3000); fx(f, { life: 22, upd: follow(f, 0, 0), drawFn(c, p) { c.scale(p.face, 1); c.fillStyle = '#8a5a2b'; c.fillRect(-22, -6, 40, 5); c.beginPath(); c.moveTo(-24, 1); c.lineTo(18, 1); c.quadraticCurveTo(28, 1, 26, -8); c.strokeStyle = '#9aa3ad'; c.lineWidth = 2.5; c.stroke(); } }); }
        if (t < 28) { f.vx = f.facing * 10.5; if (t % 2 === 0) parts.push({ x: f.x - f.facing * 22, y: f.y - 2, vx: -f.facing * 2, vy: -1.5, life: 18, max: 18, col: '#ffffff', size: 4, type: 'dot' }); }
        else f.vx *= 0.8;
      }, box: t => t >= 6 && t < 28 ? { ox: 20, oy: -16, w: 60, h: 30, dmg: 9, kb: 6, growth: 0.1, ang: 40 } : null, ctrl: false, cool: 30
    };
  } },
  brocodun: { name: 'Healthy Headbutt', desc: 'Lean forward and ram the foe with the big broccoli crown', make(f) {
    return {
      dur: 34, update(f, t) {
        if (t === 8) { sfx.swing(); f.vx = f.facing * 8; }
        if (t > 18) f.vx *= 0.8;
      }, box: t => t >= 8 && t < 18 ? { ox: 30, oy: -56, w: 56, h: 42, dmg: 11, kb: 6.5, growth: 0.12, ang: 38 } : null, ctrl: false, cool: 30
    };
  } }
});
Object.assign(DOWN_SPC, {
  xping: { name: 'Present Surprise', desc: 'Drop a wrapped present: it explodes when a foe touches it', make(f) {
    return {
      dur: 22, update(f, t) {
        if (t !== 7) return;
        capOwned(f, 'gift', 1); sfx.throw();
        dropThing(f, 30, { kind: 'gift', life: 600,
          upd(p) {
            if (!p.landed) { settle(p, 0); return; }
            for (const o of foesOf(p.owner)) if (Math.abs(o.x - p.x) < 14 + o.w / 2 && o.y > p.y - 20 && o.y - o.h < p.y) {
              p.life = 0; sfx.boom(); shake = Math.max(shake, 7); burst(p.x, p.y - 10, XP_RED, 10, 5, 4); burst(p.x, p.y - 10, '#2a9d58', 10, 5, 4); burst(p.x, p.y - 10, '#f4c430', 8, 4, 3);
              fx(p.owner, { type: 'blast', x: p.x, y: p.y - 12, life: 6, r: 52, pierce: true, landed: true, dmg: 10, kb: 6.5, growth: 0.1, ang: 60 });
              break;
            }
          },
          drawFn(c, p) {
            if (p.life < 120 && frame % 10 < 5) c.globalAlpha = 0.45;
            c.fillStyle = '#2a9d58'; c.fillRect(-12, -22, 24, 22); c.fillStyle = XP_RED; c.fillRect(-2.5, -22, 5, 22); c.fillRect(-12, -13, 24, 4);
            ell(c, -5, -24, 5, 3, XP_RED, 0.4); ell(c, 5, -24, 5, 3, XP_RED, -0.4); ell(c, 0, -23, 2, 2, '#f4c430');
          } });
      }, box: () => null, ctrl: true, cool: 50
    };
  } },
  brocodun: { name: 'Steam Cloud', desc: 'A cloud of hot broccoli steam that keeps nibbling foes inside it', make(f) {
    return {
      dur: 26, update(f, t) {
        f.vx *= 0.7;
        if (t !== 9) return;
        capOwned(f, 'steam', 1); noise(0.5, 0.06, 2500);
        fx(f, { kind: 'steam', x: f.x + f.facing * 55, y: f.y - 30, life: 160,
          upd(p) { if (p.t % 20 === 10) for (const o of foesOf(p.owner)) if (Math.abs(o.x - p.x) < 55 && Math.abs(o.y - o.h / 2 - p.y) < 50) hitDirect(o, p.owner, { dmg: 2, kb: 1.5, growth: 0.01, ang: 80 }); },
          drawFn(c, p) { c.globalAlpha = 0.55 * Math.min(1, p.life / 30, p.t / 10); [[-30, 10, 22], [0, -8, 28], [28, 8, 22], [-14, 20, 18], [16, 22, 18]].forEach(([x, y, r], i) => ell(c, x + Math.sin(p.t * 0.05 + i) * 4, y - Math.sin(p.t * 0.04 + i) * 3, r, r * 0.8, i % 2 ? '#e8f5e0' : '#ffffff')); } });
      }, box: () => null, ctrl: false, cool: 60
    };
  } }
});

// ----- the fighters themselves -----
const XMAS_SECRET = [
  {
    id: 'xping', name: 'X-Ping', color: XP_RED, accent: '#2a9d58', draw: drawXPing,
    w: 44, h: 64, weight: 1.0, speed: 5.0, airSpeed: 4.9, jump: 13.4, airJumps: 1, fall: 0.6,
    special: 'candycane', upSpecial: 'sleigh', specialName: 'Candy Cane Boomerang', upName: 'Sleigh Ride', upDesc: 'A flying sleigh carries him upward', jabName: 'Jingle Slap', sideName: 'Snow Swipe',
    stats: { power: 3, speed: 3, weight: 3 }, lock: { key: 'xping', text: 'Finish 25 matches' },
    atk: { fwd: A(30, -32, 42, 30, 7, 5, 0.11, 38, 4, 4, 10), side: A(38, -32, 52, 32, 9, 6, 0.125, 33, 7, 5, 14), up: A(2, -72, 54, 32, 7, 6, 0.11, 87, 5, 4, 11), down: A(2, -2, 42, 28, 9, 5, 0.1, -72, 6, 5, 13, true) },
    skins: [['Classic', 'none', XP_RED], ['Elf', 'hue-rotate(110deg) saturate(1.2)', '#2a9d58'], ['Frosty', 'hue-rotate(190deg)', '#7cc6e8'], ['Golden', 'sepia(.6) saturate(2) hue-rotate(5deg)', '#e9c46a']]
  },
  {
    id: 'brocodun', name: 'BrocoDun', color: '#4c9a2a', accent: '#b5e48c', draw: drawBrocoDun,
    w: 50, h: 80, weight: 1.05, speed: 4.6, airSpeed: 4.6, jump: 13, airJumps: 1, fall: 0.62,
    special: 'florets', upSpecial: 'sprout', specialName: 'Floret Burst', upName: 'Sprout Up', upDesc: 'A broccoli stalk shoots out of the floor and launches him', jabName: 'Floret Bop', sideName: 'Stalk Smack',
    stats: { power: 4, speed: 2, weight: 3 }, lock: { key: 'brocodun', text: 'Win a match as PumpkinDun' },
    atk: { fwd: A(32, -34, 42, 34, 7, 5, 0.11, 38, 5, 4, 11), side: A(40, -36, 50, 38, 10, 6, 0.13, 32, 8, 5, 16), up: A(4, -88, 52, 36, 8, 6, 0.11, 86, 6, 4, 12), down: A(2, -2, 44, 30, 10, 5.5, 0.1, -72, 7, 5, 14, true) },
    skins: DUN_SKINS('#4c9a2a')
  }
];
XMAS_SECRET.forEach(c => { c.skins = c.skins.map(([name, f, dot]) => ({ name, f, dot })); });
CHARS.push(...XMAS_SECRET);
