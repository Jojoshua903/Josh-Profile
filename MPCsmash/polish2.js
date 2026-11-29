// ===== Simple aerials, no more attack pop-up words, and a song for the menus =====

// ----- aerials: press attack (F) in the air -----
// neutral = a flip that hits all around, forward / back = a swipe that side, up = a hit above, down = a hit below that sends foes down
function airSwoosh(f, a0, a1, r, dy) { // a quick white arc so you can see the hit
  fx(f, { life: 9, a0, a1, r, upd: follow(f, 0, dy), drawFn(c, p) {
    c.scale(p.face, 1); c.globalAlpha = p.life / 9 * 0.7; c.strokeStyle = '#ffffff'; c.lineCap = 'round';
    c.lineWidth = 5; c.beginPath(); c.arc(0, 0, p.r, p.a0, p.a0 + (p.a1 - p.a0) * Math.min(1, (9 - p.life) / 4 + 0.25)); c.stroke();
  } });
}
function makeAerial(f, type) {
  const w = f.w, h = f.h, B = {
    nair: { kind: 'fwd', start: 4, active: 9, end: 9, roll: true, box: { ox: 0, oy: -h / 2, w: w + 34, h: h + 18, dmg: 7, kb: 5, growth: 0.09, ang: 50, both: true } },
    fair: { kind: 'side', start: 5, active: 5, end: 10, box: { ox: w / 2 + 16, oy: -h * 0.55, w: 46, h: 40, dmg: 9, kb: 6, growth: 0.1, ang: 40 } },
    bair: { kind: 'side', start: 6, active: 5, end: 11, box: { ox: -(w / 2 + 16), oy: -h * 0.5, w: 46, h: 40, dmg: 10, kb: 6.5, growth: 0.11, ang: 38, both: true } },
    uair: { kind: 'up', start: 4, active: 6, end: 9, box: { ox: 0, oy: -h - 14, w: w + 22, h: 36, dmg: 8, kb: 6, growth: 0.1, ang: 85 } },
    dair: { kind: 'down', start: 7, active: 6, end: 12, box: { ox: 0, oy: 10, w: Math.max(36, w), h: 32, dmg: 10, kb: 5.5, growth: 0.09, ang: -70, both: true } }
  }[type];
  const S = B.start, E = S + B.active;
  return { kind: B.kind, aerial: type, roll: B.roll, t: 0, dur: E + B.end, air: true, hit: new Set(), ctrl: true,
    update(f, t) {
      if (t !== S) return;
      sfx.swing();
      if (type === 'nair') airSwoosh(f, -Math.PI, Math.PI, Math.max(w, h) * 0.6, -h / 2);
      else if (type === 'fair') airSwoosh(f, -1.3, 0.9, w / 2 + 22, -h * 0.55);
      else if (type === 'bair') airSwoosh(f, Math.PI + 1.3, Math.PI - 0.9, w / 2 + 22, -h * 0.5);
      else if (type === 'uair') airSwoosh(f, -Math.PI + 0.3, -0.3, w / 2 + 14, -h * 0.75);
      else airSwoosh(f, 0.3, Math.PI - 0.3, w / 2 + 10, -h * 0.25);
    },
    box: t => t >= S && t < E ? B.box : null };
}
{
  const base = Fighter.prototype.update;
  Fighter.prototype.update = function (inp) {
    const free = inp && inp.atkP && !this.ground && !this.act && !this.helpless && !this.dead && !this.grabbedBy && !this.grabbing && !this.ledge &&
      !(this.hitstun > 0) && !(this.stun > 0) && !(this.lag > 0) && !(this.hold > 0);
    if (free) inp = Object.assign({}, inp, { atkP: 0 }); // the normal attack code would do a ground move in the air
    base.call(this, inp);
    if (free && !this.act && !this.ground && !this.dead) {
      const dir = (inp.r ? 1 : 0) - (inp.l ? 1 : 0);
      this.act = makeAerial(this, inp.u ? 'uair' : inp.d ? 'dair' : !dir ? 'nair' : dir === this.facing ? 'fair' : 'bair');
    }
    // landing during an aerial cancels it, with a tiny landing lag
    if (this.act && this.act.aerial && this.ground) { this.act = null; this.lag = Math.max(this.lag || 0, 4); }
  };
}

// ----- no words popping up from attacks ("Snap!", "TWANG!", "Dizzy!" and so on) -----
floatText = function () { };

// ----- a song on the menus -----
{
  const MENU_SCREENS = ['account', 'title', 'select', 'stages'];
  const menuSong = () => { if (MENU_SCREENS.includes(scr) && !game) Music.play('menu'); };
  const base = show;
  show = function (id) { const r = base(id); if (MENU_SCREENS.includes(id)) menuSong(); return r; };
  // browsers only allow sound after the first click or key press
  const first = () => { removeEventListener('pointerdown', first); removeEventListener('keydown', first); ac(); menuSong(); };
  addEventListener('pointerdown', first); addEventListener('keydown', first);
  // leaving the music menu on the stage screen goes back to the menu song
  const close = closeMusic;
  closeMusic = function () { const was = musicOpen; close(); if (was && scr === 'stages' && !game) Music.play('menu'); };
}
