// ===== Swaps and replacements: Nono's specials, X-Ping's Christmas cake =====
// Nono: Cape Twirl becomes his neutral special, Belly Slide moves to side special
{
  const twirl = SIDE_SPC.nono;
  SPECIALS.capetwirl = f => twirl.make(f);
  SPC_DESC.capetwirl = twirl.desc;
  SIDE_SPC.nono = { name: 'Belly Slide', desc: SPC_DESC.slide, make: f => SPECIALS.slide(f) };
  Object.assign(CHARS.find(c => c.id === 'nono'), { special: 'capetwirl', specialName: twirl.name });
}
// Bagheera: Shadow Step becomes his neutral special, Shadow Pounce moves to side special
{
  const step = SIDE_SPC.bagheera;
  SPECIALS.shadowstep = f => step.make(f);
  SPC_DESC.shadowstep = step.desc;
  SIDE_SPC.bagheera = { name: 'Shadow Pounce', desc: SPC_DESC.pounce, make: f => SPECIALS.pounce(f) };
  Object.assign(CHARS.find(c => c.id === 'bagheera'), { special: 'shadowstep', specialName: step.name });
}
// HappyPing & Chabwick: Piñata Swing becomes the neutral special, Chabwick Change moves to side special
{
  const swing = SIDE_SPC.happyping;
  SPECIALS.pinata = f => swing.make(f);
  SPC_DESC.pinata = swing.desc;
  SIDE_SPC.happyping = { name: 'Chabwick Change', desc: SPC_DESC.material, make: f => SPECIALS.material(f) };
  Object.assign(CHARS.find(c => c.id === 'happyping'), { special: 'pinata', specialName: swing.name });
}
// Verano: build a water slide in front and ride down it
SPECIALS.waterslide = function (f) {
  return {
    dur: 56, slide: true, update(f, t) {
      if (t === 1) {
        noise(0.5, 0.06, 2500);
        const s = f.ground, dir = f.facing, x0 = f.x - dir * 20, y0 = f.y;
        fx(f, { x: x0, y: y0, dir, life: 70, len: 0,
          drawFn(c, p) {
            const L = Math.min(300, p.t * 40), a = Math.min(1, p.life / 12); c.globalAlpha = a; c.scale(p.dir, 1);
            // supports
            for (let k = 0; k < L - 20; k += 70) line(c, k + 10, -34 + k * 0.1, k + 10, 0, '#e9c46a', 3);
            // the slide tube: starts high, ends at the floor
            c.lineCap = 'round';
            c.beginPath(); c.moveTo(0, -46); c.quadraticCurveTo(L * 0.4, -40, L, -4); c.strokeStyle = '#2a6fdb'; c.lineWidth = 14; c.stroke();
            c.beginPath(); c.moveTo(0, -48); c.quadraticCurveTo(L * 0.4, -42, L, -6); c.strokeStyle = '#9fd8f5'; c.lineWidth = 6; c.stroke();
            c.setLineDash([6, 10]); c.lineDashOffset = -p.t * 4; c.beginPath(); c.moveTo(0, -49); c.quadraticCurveTo(L * 0.4, -43, L, -7); c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.stroke(); c.setLineDash([]);
          } });
        this.dir = dir; this.floor = s;
      }
      if (t < 10) { f.vx *= 0.5; return; }
      if (t === 10) { tone(300, 0.5, 'sine', 0.05, 500); sfx.jump(); }
      if (t < 44) {
        const v = 6 + (t - 10) * 0.25;
        f.vx = this.dir * Math.min(12, v); f.facing = this.dir;
        const g = f.ground; // stop at the edge instead of sliding off
        if (g && (this.dir > 0 ? f.x + 14 > g.x2 : f.x - 14 < g.x1)) { f.vx = 0; this.dur = t + 8; }
        if (t % 2 === 0) parts.push({ x: f.x - this.dir * 18, y: f.y - 6, vx: -this.dir * 2 + (Math.random() - 0.5), vy: -2 - Math.random() * 2, life: 18, max: 18, col: Math.random() < 0.5 ? '#9fd8f5' : '#ffffff', size: 4, type: 'dot' });
      } else f.vx *= 0.8;
    }, box: t => t >= 10 && t < 44 ? { ox: 16, oy: -24, w: 56, h: 40, dmg: 10, kb: 7, growth: 0.11, ang: 38 } : null, ctrl: false, cool: 40
  };
};
SPC_DESC.waterslide = 'Build a water slide in front and ride it: hitting a foe does 10% and big knockback';
DASH.add('waterslide');
// Verano: Beach Ball is the neutral special, Water Slide the side special
{
  const ball = SIDE_SPC.verano;
  SPECIALS.beachball = f => ball.make(f);
  SPC_DESC.beachball = ball.desc;
  RANGED.add('beachball');
  SIDE_SPC.verano = { name: 'Water Slide', desc: SPC_DESC.waterslide, make: f => SPECIALS.waterslide(f) };
  Object.assign(CHARS.find(c => c.id === 'verano'), { special: 'beachball', specialName: ball.name });
}

// X-Ping: throws a Christmas cake that explodes
SPECIALS.xcake = function (f) {
  const boom = p => {
    if (p.done) return; p.done = true; p.life = 0;
    sfx.boom(); shake = Math.max(shake, 8);
    burst(p.x, p.y, '#ffffff', 14, 5, 4); burst(p.x, p.y, XP_RED, 10, 5, 4); burst(p.x, p.y, '#2a9d58', 8, 4, 3); burst(p.x, p.y, '#8a5a2b', 8, 4, 4);
    ring(p.x, p.y, '#ffd23f', 70);
    fx(p.owner, { type: 'blast', x: p.x, y: p.y, life: 6, r: 58, pierce: true, landed: true, dmg: 10, kb: 6.5, growth: 0.1, ang: 55 });
  };
  return {
    dur: 26, update(f, t) {
      if (t !== 8 || projs.some(q => q.owner === f && q.kind === 'xcake')) return;
      sfx.throw();
      fx(f, { kind: 'xcake', x: f.x + f.facing * 24, y: f.y - 40, vx: f.facing * 6.5, vy: -6.5, g: 0.33, life: 130, r: 13, dmg: 4, kb: 2, growth: 0, ang: 45,
        upd(p) { if (settle(p, 10)) boom(p); },
        onHit(t, p) { boom(p); },
        drawFn(c, p) {
          c.rotate(Math.sin(p.t * 0.25) * 0.35);
          c.fillStyle = '#7a4a22'; c.beginPath(); c.roundRect(-13, -6, 26, 16, 4); c.fill();          // chocolate sponge
          c.fillStyle = '#5a3418'; c.fillRect(-13, 1, 26, 2.5);
          c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(-14, -3);                                 // white icing with drips
          for (let k = 0; k <= 7; k++) c.quadraticCurveTo(-14 + k * 4 + 2, k % 2 ? 4 : -2, -14 + (k + 1) * 4, -3);
          c.lineTo(14, -8); c.quadraticCurveTo(0, -12, -14, -8); c.closePath(); c.fill();
          ell(c, -3, -11, 4.5, 2.4, '#2a9d58', -0.5); ell(c, 3, -11, 4.5, 2.4, '#2a9d58', 0.5);         // holly leaves and berries
          ell(c, -1, -12.5, 1.8, 1.8, XP_RED); ell(c, 1.8, -13, 1.8, 1.8, XP_RED); ell(c, 0.4, -10.8, 1.8, 1.8, XP_RED);
        } });
    }, box: () => null, ctrl: true, cool: 40
  };
};
SPC_DESC.xcake = 'Throw a Christmas cake that explodes when it hits a foe or the floor';
RANGED.add('xcake');
Object.assign(CHARS.find(c => c.id === 'xping'), { special: 'xcake', specialName: 'Christmas Cake' });
