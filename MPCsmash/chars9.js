// ===== Four new fighters: Fonjum & Adelie, Leon, Slalie and Ben =====
// all of them are secret (unlocked in menu.js); drawings face right with the feet at y = 0

// ----------------------------------------------------------------------------------------------
// Fonjum & Adelie: a musical duo. Fonjum is a puffin with a guitar, Adelie a fluffy-haired penguin with a microphone.
function duoNote(c, glyph, col, size) {
  c.font = `bold ${size}px Georgia, serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineWidth = 3; c.strokeStyle = '#ffffff'; c.strokeText(glyph, 0, 0); c.fillStyle = col; c.fillText(glyph, 0, 0);
}
function drawDuo(c, p) {
  const t = p.actT, an = p.anim, fs = p.run ? Math.sin(p.t * 0.35) * 5 : 0;
  const groove = p.run || p.air ? 0 : Math.sin(p.t * 0.2) * 1.2; // they bob to the beat
  const fly = an === 'fly' && t >= 3 && t < 32, sing = an === 'sing' && t < 22, beat = an === 'beat' && t < 20;
  const flap = fly ? Math.sin(p.t * 1.3) * 0.9 : 0;
  // --- Adelie, behind ---
  c.save(); c.translate(0, groove + (fly ? 8 : 0));
  ell(c, -17 - fs * 0.6, -2, 5, 2.5, '#f4a261'); ell(c, -8 + fs * 0.6, -2, 5, 2.5, '#f4a261');
  flipper(c, -24, -30, 0.5 + flap, 3.5, 9, '#1c2030');
  ell(c, -13, -24, 13, 20, '#1c2030'); ell(c, -10, -20, 9, 15, '#ffffff');
  ell(c, -6, -36, 7, 6, '#ffffff');
  eye(c, -6, -37, 3, p); poly(c, [[-1, -35], [5, -34], [-1, -32]], '#f28c28');
  // the fluffy hair-do
  [[-20, -43, 6, 5], [-14, -48, 7, 6], [-6, -45, 6, 5], [-18, -51, 5, 4.5], [-9, -52, 5.5, 4.5], [-24, -38, 4, 4]].forEach(([x, y, rx, ry], i) => {
    ell(c, x + Math.sin(p.t * 0.1 + i) * 0.6, y, rx, ry, i % 2 ? '#efe2ff' : '#fbf6ff');
  });
  // microphone arm: up to the beak when singing, bops forward on attacks
  const ma = sing ? -2.3 : p.atk && !an ? limbAngle(p) : beat ? -2.8 : -0.9 + Math.sin(p.t * 0.08) * 0.1;
  const [mx, my] = limbEnd(-3, -27, ma, 11);
  line(c, -3, -27, mx, my, '#1c2030', 5);
  line(c, mx, my, mx - Math.sin(ma) * 6, my + Math.cos(ma) * 6, '#3a3f4a', 2.5); ell(c, mx - Math.sin(ma) * 8, my + Math.cos(ma) * 8, 3.2, 3.2, '#9aa3b5');
  c.restore();
  // --- Fonjum the puffin, in front ---
  c.save(); c.translate(0, -groove);
  ell(c, 7 + fs, -2, 5.5, 2.6, '#ff7a1a'); ell(c, 17 - fs, -2, 5.5, 2.6, '#ff7a1a');
  ell(c, 12, -22, 14, 19, '#15161c'); ell(c, 15, -17, 9, 13, '#ffffff');
  ell(c, 12, -40, 12, 10, '#15161c'); ell(c, 17, -37, 8.5, 7.5, '#f2f2f2');
  eye(c, 18, -39, 2.6, p); poly(c, [[16, -42], [21, -41], [18, -40]], '#3a3f4a');
  // the big colourful puffin beak
  poly(c, [[22, -41], [35, -35.5], [22, -29]], '#f26b1d');
  poly(c, [[22, -41], [27, -39], [27, -31], [22, -29]], '#f4c430');
  line(c, 22, -41, 22, -29, '#8a8f98', 1.6);
  // wings: flap hard when flying, otherwise one holds the guitar
  if (fly) { flipper(c, 4, -30, -2.4 + flap, 4, 11, '#15161c'); flipper(c, 20, -30, 2.4 - flap, 4, 11, '#15161c'); }
  const swing = an === 'guitar';
  const ga = swing ? (t < 10 ? -2.7 : t < 16 ? -2.7 + (t - 10) / 6 * 3.3 : 0.6) : p.atk === 'side' || p.atk === 'fwd' ? limbAngle(p) : null;
  if (ga !== null) { // guitar used as a bat
    c.save(); c.translate(14, -28); c.rotate(ga);
    line(c, 0, 0, 0, 14, '#7a4e24', 3); ell(c, 0, 24, 8, 10, '#b5651d'); ell(c, 0, 26, 3, 3, '#3a2210');
    line(c, -2, 14, -2, 32, '#e9e9e9', 0.6); line(c, 2, 14, 2, 32, '#e9e9e9', 0.6);
    c.restore();
  } else if (!fly) { // guitar held across the body, strumming
    c.save(); c.translate(15, -18); c.rotate(-0.55);
    line(c, 4, 0, 26, 0, '#7a4e24', 3); poly(c, [[25, -2.5], [31, -3], [31, 3], [25, 2.5]], '#3a2210');
    ell(c, 0, 0, 9, 7.5, '#b5651d'); ell(c, 1, 0, 2.8, 2.8, '#3a2210');
    line(c, 4, -0.8, 28, -0.8, '#e9e9e9', 0.5); line(c, 4, 0.8, 28, 0.8, '#e9e9e9', 0.5);
    c.restore();
    flipper(c, 8, -28, -0.9 + (sing ? Math.sin(p.t * 0.9) * 0.4 : Math.sin(p.t * 0.2) * 0.15), 4, 10, '#15161c');
  }
  if (sing) { c.save(); c.translate(-8, -62 - (t % 11)); c.globalAlpha *= 0.8; duoNote(c, '♪', '#9b5de5', 13); c.restore(); }
  c.restore();
}

Object.assign(SPECIALS, {
  duet(f) { // both sing: Adelie a high note that sways up and down, Fonjum a low note that flies straight
    return {
      dur: 30, anim: 'sing', update(f, t) {
        if (!f.ground) f.vy = Math.min(f.vy, 1.5);
        if (t !== 10) return;
        sfx.note(4); setTimeout(() => sfx.note(0), 90);
        const mk = (dx, dy, vx, glyph, col, high) => fx(f, { kind: 'duonote', x: f.x + f.facing * dx, y: f.y + dy, baseY: f.y + dy, vx: f.facing * vx, life: 70, r: 11, dmg: 5, kb: high ? 4 : 5, growth: 0.06, ang: high ? 55 : 30, glyph, col, high,
          upd(p) { if (p.high) p.y = p.baseY - Math.sin(p.t * 0.18) * 22; },
          drawFn(c, p) { c.globalAlpha = Math.min(1, p.life / 8); c.rotate(Math.sin(p.t * 0.3) * 0.25); duoNote(c, p.glyph, p.col, 24); } });
        mk(6, -50, 6, '♪', '#9b5de5', true);
        mk(24, -24, 7.2, '♫', '#ff7a1a', false);
      }, box: () => null, ctrl: true, cool: 30
    };
  }
});
RANGED.add('duet');
SPC_DESC.duet = 'They sing together: Adelie sends a high note that sways up and down, Fonjum a low note that flies straight';

Object.assign(UPS, {
  puffinlift(f) { // puffins can fly (penguins can't): Fonjum flaps hard and carries Adelie up
    return {
      dur: 40, multi: 6, anim: 'fly', update(f, t) {
        if (t === 2) tone(520, 0.25, 'triangle', 0.05, 400);
        if (t >= 3 && t < 30) { f.vy = -8.2; f.vx = f.facing * 1.6; if (t % 6 === 3) sfx.jump(); }
        if (t === 30) { this.hit.clear(); sfx.note(6); }
      }, box: t => t >= 3 && t < 30 ? { ox: 4, oy: -50, w: 60, h: 30, dmg: 2, kb: 3, growth: 0.02, ang: 85 } : t >= 30 && t < 34 ? { ox: 4, oy: -50, w: 66, h: 40, dmg: 6, kb: 6.5, growth: 0.09, ang: 82 } : null, ctrl: true
    };
  }
});
UP_DESC.puffinlift = 'Puffins can fly! Fonjum flaps hard and carries Adelie up, bopping foes above';

SIDE_SPC.fonjum = { name: 'Guitar Smash', desc: 'Fonjum swings his guitar like a bat. Rock and roll', make(f) {
  return { dur: 34, anim: 'guitar', update(f, t) { f.vx *= 0.7; if (t === 11) sfx.swing(); },
    box: t => t >= 12 && t < 17 ? { ox: 42, oy: -30, w: 62, h: 54, dmg: 12, kb: 7.5, growth: 0.13, ang: 38,
      onHit: o => { tone(196, 0.35, 'sawtooth', 0.05, -20); tone(294, 0.35, 'sawtooth', 0.03, -20); floatText(o.x, o.y - o.h - 26, 'TWANG!', '#ff7a1a'); } } : null, ctrl: false, cool: 30 };
} };

DOWN_SPC.fonjum = { name: 'Drop the Beat', desc: 'They stomp to the beat: a bass wave rolls along the floor both ways (only a small boom in the air)', make(f) {
  return { dur: 34, anim: 'beat', update(f, t) {
      f.vx *= 0.6; if (!f.ground) f.vy = Math.min(f.vy, 1.5);
      if (t !== 10) return;
      tone(70, 0.4, 'sine', 0.12, -20); noise(0.15, 0.12, 400); shake = Math.max(shake, 4);
      ring(f.x, f.y - 20, '#9b5de5', 50);
      fx(f, { type: 'blast', x: f.x, y: f.y - 20, life: 5, r: 48, pierce: true, landed: true, dmg: 5, kb: 5, growth: 0.06, ang: 70 });
      if (!f.ground) return;
      [-1, 1].forEach(dir => fx(f, { kind: 'beat', x: f.x + dir * 24, y: f.y - 10, vx: dir * 7, life: 42, r: 14, pierce: true, landed: true, dmg: 7, kb: 6, growth: 0.09, ang: 75,
        upd(p) { if (!hug(p, 10)) p.life = 0; },
        drawFn(c, p) {
          c.globalAlpha = Math.min(1, p.life / 8); c.strokeStyle = '#9b5de5'; c.lineCap = 'round';
          for (let i = 0; i < 3; i++) { c.lineWidth = 3 - i * 0.7; c.beginPath(); c.arc(-Math.sign(p.vx) * i * 7, 4, 8 + i * 4, -Math.PI / 2 - 0.9, -Math.PI / 2 + 0.9); c.stroke(); }
        } }));
    }, box: () => null, ctrl: false, cool: 50 };
} };

// ----------------------------------------------------------------------------------------------
// Leon: a chameleon. A long sticky tongue, a curly tail, eyes that roll around, and he can turn (almost) invisible.
const LEON_RAINBOW = ['#e63946', '#f4b41a', '#2a9d58', '#2a6fdb', '#9b5de5'];
function drawLeon(c, p) {
  const t = p.actT, an = p.anim, g = p.t * 0.4, run = p.run;
  const flash = an === 'flash' && t < 30;
  const body = flash ? LEON_RAINBOW[(p.t >> 2) % 5] : '#57b846', dark = flash ? '#1d2340' : '#2f7d32';
  // curly tail
  c.beginPath(); c.moveTo(-14, -18); c.quadraticCurveTo(-32, -20, -31, -9); c.arc(-25, -9, 6, Math.PI, Math.PI * 2.7);
  c.strokeStyle = body; c.lineWidth = 5; c.lineCap = 'round'; c.stroke();
  ell(c, -25, -9, 1.8, 1.8, dark);
  const leg = (x, ph) => { const s = run ? Math.sin(ph) * 5 : p.air ? 2 : 0; line(c, x, -13, x + s, -3, dark, 4.5); ell(c, x + s + 1, -2, 3.6, 2, dark); };
  leg(-10, g + Math.PI); leg(12, g + 0.6 + Math.PI);
  // body with a spiky crest
  ell(c, 0, -18, 19, 10, body); ell(c, 2, -13, 14, 4.5, '#c9e86a');
  for (let i = -3; i <= 2; i++) poly(c, [[i * 5 - 2, -26], [i * 5 + 0.5, -31], [i * 5 + 3, -26]], dark);
  c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 1;
  [-10, -4, 2, 8].forEach(x => { c.beginPath(); c.moveTo(x, -26); c.lineTo(x + 2, -11); c.stroke(); });
  leg(-4, g);
  // front leg: pokes on attacks
  if (p.atk && !an) { const a = limbAngle(p), [ex, ey] = limbEnd(12, -14, a, 12); line(c, 12, -14, ex, ey, dark, 4.5); ell(c, ex, ey, 3.4, 3, dark); }
  else leg(16, g + 0.6);
  // head with its helmet-like casque
  poly(c, [[10, -28], [15, -39], [25, -30]], body);
  ell(c, 19, -24, 11, 9, body);
  line(c, 22, -20, 30, -21, dark, 1.3);
  // the turret eye that rolls around
  ell(c, 19, -26, 6, 6, '#7fd36a'); c.strokeStyle = dark; c.lineWidth = 1.2; c.beginPath(); c.arc(19, -26, 6, 0, Math.PI * 2); c.stroke();
  if (p.hurt) { line(c, 16, -29, 22, -23, '#111', 1.8); line(c, 22, -29, 16, -23, '#111', 1.8); }
  else { const ea = p.t * 0.05; ell(c, 19 + Math.cos(ea) * 2.2, -26 + Math.sin(ea * 1.3) * 2.2, 2.2, 2.2, '#111'); }
  // the tongue
  let tx = null, ty = null;
  if (an === 'tongue') { const e = t < 6 ? t / 6 : t < 11 ? 1 : Math.max(0, 1 - (t - 11) / 7); if (e > 0) { tx = 29 + e * 96; ty = -21; } }
  if (an === 'grapple') { const e = t < 5 ? t / 5 : t < 10 ? 1 : Math.max(0, 1 - (t - 10) / 4); if (e > 0) { tx = 29 + e * 56; ty = -21 - e * 88; } }
  if (tx !== null) { line(c, 29, -21, tx, ty, '#ff6f91', 3); ell(c, tx, ty, 4.8, 4.8, '#ff4f7b'); }
}

Object.assign(SPECIALS, {
  tonguesnap(f) { // the tongue shoots out far; only the sticky tip hits
    return {
      dur: 26, anim: 'tongue', update(f, t) {
        f.vx *= 0.7; if (!f.ground) f.vy = Math.min(f.vy, 1.5);
        if (t === 5) tone(500, 0.12, 'sine', 0.05, 900);
      },
      box: t => t >= 6 && t < 11 ? { ox: 112, oy: -21, w: 36, h: 26, dmg: 9, kb: 6.5, growth: 0.11, ang: 38,
        onHit: o => { floatText(o.x, o.y - o.h - 26, 'Snap!', '#ff6f91'); tone(300, 0.1, 'sine', 0.05, -200); } } : null, ctrl: false, cool: 22
    };
  }
});
SPC_DESC.tonguesnap = 'His sticky tongue shoots out very far. Only the tip hits, but it hits hard';

Object.assign(UPS, {
  tonguegrapple(f) { // the tongue sticks to the air above and yanks him up
    return {
      dur: 34, anim: 'grapple', update(f, t) {
        if (t < 7) { f.vx *= 0.8; f.vy = Math.min(f.vy, 1); }
        if (t === 3) tone(600, 0.12, 'sine', 0.05, 900);
        if (t === 7) { sfx.up(); f.vy = -16.5; f.vx = f.facing * 5.5; }
      },
      box: t => t >= 4 && t < 9 ? { ox: 72, oy: -108, w: 40, h: 40, dmg: 6, kb: 6, growth: 0.08, ang: 80 } : t >= 9 && t < 18 ? { ox: 6, oy: -24, w: 44, h: 36, dmg: 5, kb: 5, growth: 0.07, ang: 70 } : null, ctrl: true
    };
  }
});
UP_DESC.tonguegrapple = 'Shoots his tongue up and forward and yanks himself after it; the tip bonks foes';

SIDE_SPC.leon = { name: 'Camouflage', desc: 'Blends in and turns almost invisible for 4 seconds. His first hit out of hiding does 50% more. Getting hit ends it', make(f) {
  return { dur: 20, anim: 'camo', update(f, t) {
      f.vx *= 0.7;
      if (t !== 6) return;
      f.camo = 240; noise(0.2, 0.06, 2500); tone(900, 0.25, 'sine', 0.03, -600);
      LEON_RAINBOW.forEach(col => burst(f.x, f.y - 18, col, 2, 2, 3));
    }, box: () => null, ctrl: true, cool: 60 };
} };

DOWN_SPC.leon = { name: 'Colour Flash', desc: 'Flashes through every colour at once. Foes close by are dazzled for a moment', make(f) {
  return { dur: 34, anim: 'flash', update(f, t) {
      f.vx *= 0.6; if (!f.ground) f.vy = Math.min(f.vy, 1.5);
      if (t !== 12) return;
      EMOTE_SND.sparkle(1);
      LEON_RAINBOW.forEach((col, i) => ring(f.x, f.y - 20, col, 30 + i * 12));
      fx(f, { type: 'blast', x: f.x, y: f.y - 20, life: 5, r: 78, pierce: true, landed: true, dmg: 3, kb: 2, growth: 0, ang: 70, stun: 40, stunText: 'Dazzled!' });
    }, box: () => null, ctrl: false, cool: 70 };
} };

// camouflage: nearly invisible, a bonus on the first hit out of hiding, ends when hit
{
  const base = Fighter.prototype.update;
  Fighter.prototype.update = function (inp) {
    if (this.camo > 0) {
      if (this.dead || this.hitstun > 0 || this.grabbedBy) this.camo = 0;
      else if (--this.camo === 0) { burst(this.x, this.y - this.h / 2, '#57b846', 6, 2, 3); sfx.poof(); }
    }
    base.call(this, inp);
  };
}
{
  const base = applyHit;
  applyHit = function (t, h, atk, dirX) {
    if (!(atk && atk !== t && atk.camo > 0 && h.dmg > 0 && !t.shielding)) return base(t, h, atk, dirX);
    atk.camo = 0;
    const dmg = h.dmg, kb = h.kb;
    h.dmg = Math.round(h.dmg * 1.5); h.kb *= 1.2;
    floatText(t.x, t.y - t.h - 30, 'Surprise!', '#57b846'); LEON_RAINBOW.forEach(col => burst(t.x, t.y - t.h / 2, col, 2, 4, 3));
    try { return base(t, h, atk, dirX); } finally { h.dmg = dmg; h.kb = kb; }
  };
}
{
  const base = drawFighter;
  drawFighter = function (f) {
    if (!(f.camo > 0) || f.dead) return base(f);
    cx.save(); cx.globalAlpha *= f.camo < 30 && f.camo % 6 < 3 ? 0.5 : 0.14; base(f); cx.restore();
  };
}

// ----------------------------------------------------------------------------------------------
// Slalie: a penguin with a very big head (and big ideas)
function drawSlalie(c, p) {
  const t = p.actT, an = p.anim, fs = p.run ? Math.sin(p.t * 0.35) * 5 : 0, bob = p.run ? -Math.abs(Math.sin(p.t * 0.35)) * 2 : Math.sin(p.t * 0.06);
  c.save();
  if (an === 'roll' && t >= 4 && t < 34) { c.translate(0, -26); c.rotate((t - 4) * 0.55); c.translate(0, 26); }
  if (an === 'copter' && t >= 3 && t < 32) { c.translate(0, -32); c.rotate(Math.PI); c.scale(Math.cos(t * 0.9), 1); c.translate(0, 32); }
  c.translate(0, bob);
  ell(c, -6 + fs, -2, 6, 2.8, '#f28c28'); ell(c, 7 - fs, -2, 6, 2.8, '#f28c28');
  flipper(c, -11, -22, 0.4 + Math.sin(p.t * 0.08) * 0.1, 3.5, 8, '#1c2030');
  ell(c, 0, -15, 13, 14, '#1c2030'); ell(c, 2, -13, 9, 10, '#ffffff');
  const fa = p.atk && !an ? limbAngle(p) : 0.35 + Math.sin(p.t * 0.08) * 0.1;
  flipper(c, 9, -22, fa, 3.5, 8, '#1c2030');
  // the big head (leans back to wind up a headbutt, then snaps forward)
  const lean = an === 'headbutt' ? (t < 14 ? -0.3 * Math.min(1, t / 8) : t < 24 ? 0.45 : 0) : 0;
  c.save(); c.translate(2, -28); c.rotate(lean); c.translate(-2, 28);
  ell(c, 2, -46, 21, 19, '#1c2030'); ell(c, 7, -43, 15, 14, '#ffffff');
  poly(c, [[-1, -64], [2, -71], [5, -64]], '#1c2030');
  eye(c, 2, -46, 4.6, p, '#5b3a29'); eye(c, 13, -46, 4.6, p, '#5b3a29');
  ell(c, 0, -38, 3, 1.8, 'rgba(255,120,150,.5)'); ell(c, 16, -38, 3, 1.8, 'rgba(255,120,150,.5)');
  ell(c, 19, -40, 4, 2.2, '#f4a300');
  if (an === 'brain' && t < 16) { // a big idea!
    const k = Math.min(1, t / 5);
    c.save(); c.globalAlpha *= k; ell(c, 4, -78, 5.5, 5.5, '#ffe066'); c.fillStyle = '#9aa3b5'; c.fillRect(1.5, -73, 5, 3);
    [[-8, -80], [16, -80], [4, -90]].forEach(([x, y]) => line(c, 4 + (x - 4) * 0.6, -78 + (y + 78) * 0.6, x, y, '#ffe066', 1.5)); c.restore();
  }
  c.restore();
  c.restore();
}

Object.assign(SPECIALS, {
  brainwave(f) { // a slow wave of brain power that grows as it travels and goes through foes
    return {
      dur: 28, anim: 'brain', update(f, t) {
        if (!f.ground) f.vy = Math.min(f.vy, 1.5);
        if (t !== 12) return;
        tone(440, 0.4, 'sine', 0.05, 300);
        fx(f, { kind: 'brainwave', x: f.x + f.facing * 30, y: f.y - 46, vx: f.facing * 4.2, life: 70, r: 10, pierce: true, dmg: 6, kb: 5, growth: 0.08, ang: 40,
          upd(p) { p.r = 10 + p.t * 0.28; },
          drawFn(c, p) {
            c.globalAlpha = Math.min(1, p.life / 10) * 0.8; c.strokeStyle = '#ff8fab';
            for (let i = 0; i < 3; i++) { const r = p.r * (1 - i * 0.28); c.lineWidth = 3 - i * 0.7; c.beginPath(); c.ellipse(0, 0, r * 0.45, r, 0, -Math.PI / 2, Math.PI / 2, Math.sign(p.vx) < 0); c.stroke(); }
          } });
      }, box: () => null, ctrl: true, cool: 34
    };
  }
});
RANGED.add('brainwave');
SPC_DESC.brainwave = 'Has a big idea: a slow wave of brain power that grows bigger as it travels and goes through foes';

Object.assign(UPS, {
  headcopter(f) { // spins on that big head like a breakdancer and helicopters upward
    return {
      dur: 40, multi: 5, anim: 'copter', update(f, t) {
        if (t >= 3 && t < 30) { f.vy = -8; f.vx = f.facing * 1.5; if (t % 4 === 0) tone(300 + t * 8, 0.05, 'square', 0.02); }
        if (t === 30) { this.hit.clear(); sfx.boing(); }
      },
      box: t => t >= 3 && t < 30 ? { ox: 0, oy: -20, w: 70, h: 32, dmg: 2, kb: 3, growth: 0.02, ang: 85, both: true } : t >= 30 && t < 34 ? { ox: 0, oy: -24, w: 70, h: 44, dmg: 6, kb: 6.5, growth: 0.09, ang: 80, both: true } : null, ctrl: true
    };
  }
});
UP_DESC.headcopter = 'Spins upside down on his big head like a breakdancer and helicopters up, hitting all around';

SIDE_SPC.slalie = { name: 'Head Roll', desc: 'Tucks in and rolls forward head first like a bowling ball', make(f) {
  return { dur: 40, slide: true, anim: 'roll', update(f, t) {
      if (t < 4) f.vx *= 0.6;
      if (t === 4) sfx.swing();
      if (t >= 4 && t < 32) { f.vx = f.facing * 8.5; if (t % 6 === 0 && f.ground) burst(f.x, f.y, '#d8dee6', 2, 1.5, 2); }
    }, box: t => t >= 4 && t < 32 ? { ox: 6, oy: -26, w: 48, h: 48, dmg: 9, kb: 6.5, growth: 0.11, ang: 38 } : null, ctrl: false, cool: 30 };
} };

DOWN_SPC.slalie = { name: 'Mega Headbutt', desc: 'Winds up and slams that big head forward. Very strong. In the air he dives head first and spikes foes down', make(f) {
  const air = !f.ground;
  return { dur: 40, anim: 'headbutt', update(f, t) {
      if (t < 14) { f.vx *= 0.5; if (air) f.vy = Math.min(f.vy, 0.8); }
      if (t === 6) sfx.charge(10);
      if (t === 14) { sfx.swing(); f.vx = f.facing * 7; if (air) f.vy = 12; }
    },
    box: t => t >= 14 && t < 22 ? { ox: 30, oy: air ? -30 : -44, w: 46, h: 42, dmg: 15, kb: 8.5, growth: 0.15, ang: air ? -60 : 38,
      onHit: o => { floatText(o.x, o.y - o.h - 26, 'BONK!', '#ff8fab'); shake = Math.max(shake, 6); sfx.smash(1); } } : null, ctrl: false, cool: 40 };
} };

// ----------------------------------------------------------------------------------------------
// Ben: a beaver in a purple cape who fights with food
function benPie(c) { ell(c, 0, 2, 12, 4, '#c8862a'); ell(c, 0, -1, 11, 4, '#fffaf0'); ell(c, -5, -2.5, 3, 2, '#ffffff'); ell(c, 0, -5, 2.5, 2.5, '#e63946'); }
function drawBen(c, p) {
  const t = p.actT, an = p.anim, fs = p.run ? Math.sin(p.t * 0.33) * 5 : 0, bob = p.run ? -Math.abs(Math.sin(p.t * 0.33)) * 2.5 : Math.sin(p.t * 0.06);
  const flow = (p.run || p.air ? 8 : 0) + Math.sin(p.t * 0.15) * 2;
  // flat paddle tail
  ell(c, -22, -6, 12, 4.5, '#5a3b22', -0.25);
  c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 0.8;
  for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(-22 + i * 4, -10); c.lineTo(-20 + i * 4, -2); c.stroke(); }
  ell(c, -8 + fs, -2, 6, 2.6, '#3e2a18'); ell(c, 8 - fs, -2, 6, 2.6, '#3e2a18');
  c.save(); c.translate(0, bob);
  // purple cape
  c.beginPath(); c.moveTo(-4, -44); c.quadraticCurveTo(-27 - flow, -28, -23 - flow, -5); c.lineTo(4, -10); c.closePath(); c.fillStyle = '#6a2c91'; c.fill();
  c.beginPath(); c.moveTo(-23 - flow, -5); c.lineTo(4, -10); c.strokeStyle = '#b07ad0'; c.lineWidth = 2; c.stroke();
  // body and head
  ell(c, 0, -22, 17, 20, '#8b5a2b'); ell(c, 4, -18, 11, 14, '#d9b48a');
  ell(c, -2, -53, 3.5, 3.5, '#6b4423'); ell(c, 10, -54, 3.5, 3.5, '#6b4423');
  ell(c, 6, -44, 13, 11, '#8b5a2b');
  ell(c, 15, -41, 7, 5, '#d9b48a'); ell(c, 20, -44, 2.6, 2, '#2b1a10');
  poly(c, [[13, -37], [19, -37], [19, -32], [13, -32]], '#fffaf0'); line(c, 16, -37, 16, -32, '#c9b9a0', 0.8);
  eye(c, 10, -47, 3, p);
  ell(c, 2, -35, 2.6, 2.6, '#f4c430');
  // arm with today's food weapon
  const sx = 6, sy = -28;
  let a, weapon = null;
  if (an === 'hammer') { a = t < 10 ? -2.8 : t < 16 ? -2.8 + (t - 10) / 6 * 2 : -0.8; weapon = 'jelly'; }
  else if (an === 'pie') { a = t < 9 ? -2.6 : -1.4; weapon = t < 9 ? 'pie' : null; }
  else if (an === 'soda') { a = t < 8 ? -1.6 + Math.sin(t * 2) * 0.4 : 0; weapon = t < 30 ? 'soda' : null; }
  else if (an === 'spaghetti') { a = t < 7 ? -1.5 : -0.6; weapon = t < 7 ? 'plate' : null; }
  else if (p.atk && !an) { a = limbAngle(p); weapon = p.atk === 'side' ? 'baguette' : 'spoon'; }
  else a = 0.3 + Math.sin(p.t * 0.08) * 0.08;
  const [hx, hy] = limbEnd(sx, sy, a, 12);
  line(c, sx, sy, hx, hy, '#7a4e24', 5.5); ell(c, hx, hy, 3.5, 3.5, '#6b4423');
  if (weapon) {
    c.save(); c.translate(hx, hy); c.rotate(a);
    if (weapon === 'jelly') { // a wobbly jelly hammer
      line(c, 0, 0, 0, 20, '#c9a26b', 3);
      const w = 1 + Math.sin(p.t * 0.8) * 0.12;
      c.fillStyle = 'rgba(230,57,70,.85)'; c.beginPath(); c.roundRect(-12 * w, 20, 24 * w, 16 / w, 5); c.fill();
      ell(c, -6 * w, 24, 3, 2, 'rgba(255,255,255,.6)');
    } else if (weapon === 'spoon') { line(c, 0, 0, 0, 16, '#c9a26b', 2.5); ell(c, 0, 19, 3.6, 4.6, '#c9a26b'); }
    else if (weapon === 'baguette') { c.fillStyle = '#d99a4e'; c.beginPath(); c.roundRect(-3.5, -2, 7, 34, 3.5); c.fill(); [8, 16, 24].forEach(y => line(c, -2.5, y, 2.5, y - 3, '#f3d29a', 1.2)); }
    else if (weapon === 'pie') { c.translate(0, 6); benPie(c); }
    else if (weapon === 'soda') { c.fillStyle = '#2a9d58'; c.beginPath(); c.roundRect(-3.5, 0, 7, 16, 2); c.fill(); c.fillStyle = '#e63946'; c.fillRect(-3.5, 6, 7, 4); line(c, 0, 16, 0, 20, '#2a9d58', 3); }
    else if (weapon === 'plate') { ell(c, 0, 6, 10, 3, '#f2f2f2'); ell(c, 0, 3.5, 6, 3, '#f4c96b'); ell(c, 1, 2, 2, 2, '#7a3b1e'); }
    c.restore();
  }
  c.restore();
}

Object.assign(SPECIALS, {
  pietoss(f) { // a cream pie thrown in an arc; a pie in the face stops foes for a moment
    return {
      dur: 26, anim: 'pie', update(f, t) {
        if (t !== 9) return;
        sfx.throw();
        fx(f, { kind: 'pie', x: f.x + f.facing * 24, y: f.y - 46, vx: f.facing * 7.5, vy: -5, g: 0.32, life: 90, r: 12, dmg: 6, kb: 4, growth: 0.06, ang: 45, stun: 22, stunText: 'Splat!',
          onHit(o) { noise(0.12, 0.12, 900); burst(o.x, o.y - o.h * 0.7, '#fffaf0', 10, 3, 4); },
          drawFn(c, p) { c.rotate(p.t * 0.12 * Math.sign(p.vx)); benPie(c); } });
      }, box: () => null, ctrl: true, cool: 26
    };
  }
});
RANGED.add('pietoss');
SPC_DESC.pietoss = 'Throws a cream pie in an arc. A pie in the face stops the foe for a moment';

Object.assign(UPS, {
  sodarocket(f) { // shakes up a soda bottle and rockets up on the fizz
    return {
      dur: 36, multi: 5, anim: 'soda', update(f, t) {
        if (t < 8) { f.vx *= 0.7; f.vy = Math.min(f.vy, 1); if (t % 2 === 0) noise(0.04, 0.04, 2500); }
        if (t === 8) { noise(0.2, 0.14, 3500); tone(800, 0.2, 'sine', 0.04, 600); floatText(f.x, f.y + 10, 'FSSSHH!', '#2a9d58'); }
        if (t >= 8 && t < 28) {
          f.vy = -10; f.vx = f.facing * 1.5;
          for (let i = 0; i < 2; i++) parts.push({ x: f.x + (Math.random() - 0.5) * 10, y: f.y + 4, vx: (Math.random() - 0.5) * 2, vy: 4 + Math.random() * 2, life: 16, max: 16, col: i ? '#ffffff' : '#bfe9ff', size: 3, type: 'dot' });
        }
      },
      box: t => t >= 8 && t < 28 ? { ox: 0, oy: 12, w: 34, h: 36, dmg: 2, kb: 2.5, growth: 0.02, ang: -60, both: true } : null, ctrl: true
    };
  }
});
UP_DESC.sodarocket = 'Shakes up a soda bottle and rockets up on the fizz; the spray hits foes below';

SIDE_SPC.ben = { name: 'Jelly Hammer', desc: 'A big swing of his wobbly jelly hammer. Slow, but foes go BOING', make(f) {
  return { dur: 38, anim: 'hammer', update(f, t) { f.vx *= 0.7; if (t === 11) sfx.swing(); },
    box: t => t >= 12 && t < 18 ? { ox: 44, oy: -30, w: 64, h: 56, dmg: 13, kb: 8, growth: 0.14, ang: 42,
      onHit: o => { sfx.boing(); floatText(o.x, o.y - o.h - 26, 'BOING!', '#e63946'); burst(o.x, o.y - o.h / 2, '#e63946', 6, 3, 3); } } : null, ctrl: false, cool: 30 };
} };

DOWN_SPC.ben = { name: 'Spaghetti Trap', desc: 'Puts a plate of spaghetti on the floor. Whoever walks into it gets tangled up (5%, stuck for a moment)', make(f) {
  return { dur: 22, anim: 'spaghetti', update(f, t) {
      if (t !== 7) return;
      capOwned(f, 'spag', 1); sfx.throw();
      fx(f, { kind: 'spag', x: f.x + f.facing * 30, y: f.y - 20, vx: f.facing * 2, vy: -2, g: 0.4, life: 720, trap: true, dmg: 5, kb: 2, growth: 0.02, ang: 80, stun: 55, stunText: 'Tangled!',
        upd(p) { if (settle(p, 4)) p.r = 16; },
        onHit() { EMOTE_SND.slurp(1); },
        drawFn(c, p) {
          if (p.landed && p.life < 120 && frame % 10 < 5) c.globalAlpha = 0.4;
          ell(c, 0, 2, 16, 4, '#f2f2f2'); ell(c, 0, 0, 11, 4, '#f4c96b');
          c.strokeStyle = '#e0b04a'; c.lineWidth = 1;
          for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(-6 + i * 4, -1, 3, 0.3 + i, Math.PI + i); c.stroke(); }
          ell(c, -2, -3, 3.4, 2, '#c0392b'); ell(c, 3, -3.5, 2.4, 2.4, '#7a3b1e');
        } });
    }, box: () => null, ctrl: true, cool: 30 };
} };

// ----------------------------------------------------------------------------------------------
const NEW_FIGHTERS_2 = [
  { id: 'fonjum', name: 'Fonjum & Adelie', tag: 'A puffin and a penguin. One band.', color: '#1c2030', accent: '#ff7a1a', draw: drawDuo,
    w: 60, h: 56, weight: 1.05, speed: 4.8, airSpeed: 4.4, jump: 13.0, airJumps: 1, fall: 0.62,
    special: 'duet', upSpecial: 'puffinlift', specialName: 'Duet', upName: 'Puffin Lift', jabName: 'Mic Bop', sideName: 'Power Chord',
    stats: { power: 3, speed: 3, weight: 4 }, lock: { key: 'fonjum', text: 'Finish 30 matches' },
    atk: { fwd: A(34, -30, 40, 30, 6, 4.5, 0.1, 40, 3, 3, 9), side: A(44, -30, 56, 34, 10, 6.5, 0.13, 32, 7, 4, 14), up: A(6, -64, 56, 36, 8, 6.5, 0.12, 88, 5, 4, 11), down: A(2, -2, 56, 30, 9, 5.5, 0.1, -72, 6, 5, 13, true) },
    skins: [['Classic', 'none', '#ff7a1a'], ['Neon', 'hue-rotate(180deg) saturate(1.4)', '#1ad6ff'], ['Gold Record', 'sepia(.7) saturate(2)', '#e0b33a'], ['Unplugged', 'grayscale(.8)', '#9aa0a8']] },
  { id: 'leon', name: 'Leon', tag: 'Now you see him...', color: '#57b846', accent: '#ff6f91', draw: drawLeon,
    w: 46, h: 40, weight: 0.85, speed: 5.6, airSpeed: 5.0, jump: 13.8, airJumps: 1, fall: 0.6,
    special: 'tonguesnap', upSpecial: 'tonguegrapple', specialName: 'Tongue Snap', upName: 'Tongue Grapple', jabName: 'Claw Poke', sideName: 'Tail Whip',
    stats: { power: 3, speed: 4, weight: 2 }, lock: { key: 'leon', text: 'Win a match with Bagheera' },
    atk: { fwd: A(28, -20, 36, 24, 5, 4.5, 0.1, 40, 3, 3, 8), side: A(38, -20, 52, 26, 9, 6, 0.12, 32, 6, 4, 13), up: A(8, -46, 44, 30, 7, 6, 0.11, 86, 4, 4, 10), down: A(2, -2, 48, 24, 8, 5, 0.1, -70, 5, 5, 12, true) },
    skins: [['Classic', 'none', '#57b846'], ['Sunset', 'hue-rotate(-90deg)', '#e07a3a'], ['Ocean', 'hue-rotate(80deg)', '#3a8fe0'], ['Ghost', 'grayscale(.6) brightness(1.3)', '#cfd6dd']] },
  { id: 'slalie', name: 'Slalie', tag: 'Big head, bigger ideas', color: '#1c2030', accent: '#ff8fab', draw: drawSlalie,
    w: 42, h: 66, weight: 0.95, speed: 4.9, airSpeed: 4.5, jump: 13.2, airJumps: 1, fall: 0.64,
    special: 'brainwave', upSpecial: 'headcopter', specialName: 'Brain Wave', upName: 'Head Copter', jabName: 'Flipper Pat', sideName: 'Big Head Bonk',
    stats: { power: 4, speed: 3, weight: 3 }, lock: { key: 'slalie', text: 'Win a match with Hope' },
    atk: { fwd: A(28, -26, 36, 28, 6, 4.5, 0.1, 40, 3, 3, 8), side: A(36, -44, 50, 40, 11, 6.5, 0.14, 34, 8, 5, 16), up: A(4, -74, 56, 36, 9, 6.5, 0.12, 88, 5, 4, 12), down: A(2, -2, 44, 30, 9, 5.5, 0.1, -72, 6, 5, 13, true) },
    skins: [['Classic', 'none', '#ff8fab'], ['Mint', 'sepia(.6) hue-rotate(100deg) saturate(1.5)', '#6fcf97'], ['Berry', 'sepia(.6) hue-rotate(260deg) saturate(1.8)', '#9b5de5'], ['Snow', 'invert(.85) hue-rotate(180deg)', '#e8eef5']] },
  { id: 'ben', name: 'Ben', tag: 'Caped chef of the river', color: '#8b5a2b', accent: '#8e44ad', draw: drawBen,
    w: 46, h: 58, weight: 1.1, speed: 4.6, airSpeed: 4.2, jump: 12.8, airJumps: 1, fall: 0.66,
    special: 'pietoss', upSpecial: 'sodarocket', specialName: 'Pie Toss', upName: 'Soda Rocket', jabName: 'Spoon Bonk', sideName: 'Baguette Bash',
    stats: { power: 4, speed: 2, weight: 4 }, lock: { key: 'ben', text: 'Win a match on the Street Food Market' },
    atk: { fwd: A(32, -30, 40, 30, 7, 5, 0.11, 40, 4, 3, 10), side: A(44, -30, 60, 32, 11, 7, 0.14, 32, 8, 5, 16), up: A(6, -66, 54, 36, 9, 6.5, 0.12, 88, 6, 4, 12), down: A(2, -2, 50, 30, 10, 6, 0.11, -72, 7, 5, 14, true) },
    skins: [['Classic', 'none', '#8e44ad'], ['Royal Red', 'hue-rotate(70deg)', '#c0392b'], ['Mint', 'hue-rotate(-140deg)', '#2a9d8f'], ['Golden', 'sepia(.6) saturate(1.8)', '#e0b33a']] }
];
NEW_FIGHTERS_2.forEach(d => { d.skins = d.skins.map(([name, f, dot]) => ({ name, f, dot })); CHARS.push(d); });
