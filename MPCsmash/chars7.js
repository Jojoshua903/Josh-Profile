// ===== Seven new fighters: Platte Tys, Hey man!, Artis, Cpt. Dodo, Simo, Hope and Pongo =====
// drawings face right with the feet at y = 0; p.sub / p.actT tell a drawing which special is playing and for how long
{
  const base = Fighter.prototype.pose;
  Fighter.prototype.pose = function () { const p = base.call(this); p.actT = this.act ? this.act.t : 0; return p; };
}
// arm/leg end point for a limb of length L at angle a (0 = down, -1.57 = forward, -3 = up)
const limbEnd = (x, y, a, L) => [x - Math.sin(a) * L, y + Math.cos(a) * L];
// big shiny plush eyes (like the little Ty stuffed animals)
function tyEye(c, x, y, r, iris, p) {
  if (p.hurt) return eye(c, x, y, r * 0.8, p);
  if (((p.t + 40) % 200) < 6) return line(c, x - r, y, x + r, y, '#111', 1.6);
  ell(c, x, y, r, r * 1.12, iris); ell(c, x + r * 0.12, y + r * 0.05, r * 0.62, r * 0.68, '#111');
  ell(c, x - r * 0.25, y - r * 0.38, r * 0.32, r * 0.32, '#fff'); ell(c, x + r * 0.35, y + r * 0.35, r * 0.14, r * 0.14, '#fff');
}
function heart(c, x, y, s, col) { ell(c, x - s * 0.5, y, s * 0.55, s * 0.55, col); ell(c, x + s * 0.5, y, s * 0.55, s * 0.55, col); poly(c, [[x - s * 1.02, y + s * 0.15], [x + s * 1.02, y + s * 0.15], [x, y + s * 1.3]], col); }

// ---------- Platte Tys: a penguin, zebra, rooster and owl stacked up ----------
function drawPlatteTys(c, p) {
  const run = p.run ? Math.sin(p.t * 0.3) : 0, sway = Math.sin(p.t * 0.07) * 1.4 + run * 1.6;
  const topple = p.sub === 'topple' ? Math.min(1, p.actT / 12) * (p.actT < 30 ? 1 : Math.max(0, 1 - (p.actT - 30) / 10)) : 0;
  c.save(); if (topple) { c.rotate(topple * 1.2); }
  const lx = k => sway * k; // higher animals wobble more
  // penguin at the bottom
  ell(c, -6 + run * 4, -2, 6, 3, '#f28c28'); ell(c, 7 - run * 4, -2, 6, 3, '#f28c28');
  ell(c, 0, -13, 14, 13, '#1f2a44'); ell(c, 3, -10, 9, 9, '#fffaf0');
  flipper(c, -10, -16, p.atk ? limbAngle(p) : 0.3, 3.5, 7, '#161f36');
  tyEye(c, 1, -17, 3.6, '#4aa3df', p); tyEye(c, 9, -17, 3.6, '#4aa3df', p);
  poly(c, [[12, -13], [17, -11.5], [12, -10]], '#f28c28');
  heart(c, -13, -8, 3, '#d62839'); // the little red tag
  // zebra
  c.save(); c.translate(lx(1), 0);
  ell(c, 0, -37, 13, 11.5, '#fbfbf7');
  [[-9, -44, -6, -29], [-3, -47, -1, -28], [-12, -38, -9, -30], [4, -47, 4, -42]].forEach(([a, b, d, e]) => line(c, a, b, d, e, '#1d1d24', 2.4));
  ell(c, 10, -33, 5.5, 4.5, '#3b3b44'); ell(c, 12, -34, 1, 1, '#111');
  poly(c, [[-7, -47], [-3, -53], [1, -48]], '#1d1d24'); poly(c, [[1, -48], [4, -53], [7, -47]], '#1d1d24');
  tyEye(c, 1, -40, 3.4, '#e0559a', p); tyEye(c, 8, -40, 3.4, '#e0559a', p);
  c.restore();
  // rooster
  c.save(); c.translate(lx(2), 0);
  [['#2a7a4b', -14, -58], ['#c0392b', -15, -63], ['#1d4f8a', -12, -67]].forEach(([col, x, y]) => ell(c, x, y, 6, 3, col, -0.5));
  ell(c, 0, -59, 12, 11, '#f2c14e');
  ell(c, -3, -71, 3, 3.5, '#d62828'); ell(c, 1, -72, 3, 4, '#d62828'); ell(c, 5, -70.5, 2.6, 3, '#d62828');
  poly(c, [[10, -60], [17, -58], [10, -56]], '#f4a300'); ell(c, 11, -54, 2, 3, '#d62828');
  tyEye(c, 1, -62, 3.2, '#2a9d58', p); tyEye(c, 7.5, -62, 3.2, '#2a9d58', p);
  c.restore();
  // owl on top
  c.save(); c.translate(lx(3), 0);
  const flap = p.sub === 'owllift' ? Math.sin(p.t * 0.9) * 1.1 : 0.2;
  [[-1, 1], [1, -1]].forEach(([s, r]) => { c.save(); c.translate(s * 10, -82); c.rotate(-s * (0.3 + flap)); ell(c, s * 4, 0, 6, 3.5, '#6b4423'); c.restore(); });
  ell(c, 0, -81, 11.5, 11, '#8b5e3c');
  poly(c, [[-9, -88], [-8, -97], [-3, -90]], '#6b4423'); poly(c, [[9, -88], [8, -97], [3, -90]], '#6b4423');
  ell(c, -1, -82, 5.5, 5.5, '#ecd3ac'); ell(c, 7, -82, 5.5, 5.5, '#ecd3ac');
  tyEye(c, -1, -82, 3.6, '#f4b41a', p); tyEye(c, 7, -82, 3.6, '#f4b41a', p);
  poly(c, [[2, -78], [5, -78], [3.5, -74]], '#f4a300');
  c.restore();
  c.restore();
}

// ---------- Hey man!: a small round purple alien ----------
function drawHeyMan(c, p) {
  const hov = Math.sin(p.t * 0.1) * 2.5 - 3, wig = Math.sin(p.t * 0.12);
  ell(c, 0, -1, 14, 3, 'rgba(110,60,180,.25)'); // hover glow on the floor
  c.save(); c.translate(0, hov);
  ell(c, -7, -4, 5, 3.5, '#5a2f9e'); ell(c, 8, -4, 5, 3.5, '#5a2f9e');
  // antennae
  [[-5, -1], [6, 1]].forEach(([x, s]) => { line(c, x, -38, x + s * 5 + wig * 2, -50, '#6a3fb5', 2); ell(c, x + s * 5 + wig * 2, -51, 3.5, 3.5, '#b8f25c'); ell(c, x + s * 5 + wig * 2 - 1, -52, 1.2, 1.2, '#fff'); });
  ell(c, 0, -22, 20, 19, '#8e5cd9'); ell(c, 3, -15, 12, 9, '#a983e6');
  ell(c, -12, -30, 4, 2.5, 'rgba(255,255,255,.35)', -0.6);
  // big black alien eyes
  if (p.hurt) { eye(c, 2, -26, 5, p); eye(c, 13, -26, 4.5, p); }
  else if (((p.t + 20) % 180) < 6) { line(c, -3, -26, 7, -26, '#111', 2); line(c, 10, -26, 16, -26, '#111', 2); }
  else {
    ell(c, 2, -26, 6, 4, '#16121f', -0.35); ell(c, 13, -26, 4.6, 3.6, '#16121f', 0.35);
    ell(c, 0, -27.5, 1.6, 1.2, '#fff'); ell(c, 11.5, -27.3, 1.3, 1, '#fff');
  }
  // grin
  c.beginPath(); c.arc(8, -17, 4.5, 0.2, Math.PI - 0.2); c.strokeStyle = '#3b1d6e'; c.lineWidth = 1.8; c.stroke();
  const a = p.atk ? limbAngle(p) : 0.5 + wig * 0.15, [ex, ey] = limbEnd(14, -18, a, 12);
  line(c, 14, -18, ex, ey, '#7a4cc7', 3.4); ell(c, ex, ey, 2.6, 2.6, '#7a4cc7');
  c.restore();
}

// ---------- Artis: a long, human-like creature with very long limbs ----------
function drawArtis(c, p) {
  const SK = '#9cc5a1', DK = '#5f8f6a', st = p.run ? Math.sin(p.t * 0.25) : 0, bob = p.run ? -Math.abs(st) * 3 : Math.sin(p.t * 0.05);
  const wheel = p.sub === 'cartwheel' ? p.actT * 0.45 : 0;
  c.save(); if (wheel) { c.translate(0, -50); c.rotate(wheel); c.translate(0, 50); }
  // long legs with knees
  [[-1, DK], [1, SK]].forEach(([s, col]) => {
    const sw = st * s * 0.55, kx = 2 + Math.sin(sw) * 18 + 4, ky = -26, fx2 = Math.sin(sw) * 26, fy = -2;
    line(c, 0, -50 + bob, kx, ky + bob * 0.5, col, 5); line(c, kx, ky + bob * 0.5, fx2, fy, col, 4.5); ell(c, fx2 + 4, -1.5, 6, 2.5, col);
  });
  // thin torso, scarf, small head
  c.save(); c.translate(0, bob);
  c.fillStyle = SK; c.beginPath(); c.roundRect(-7, -88, 14, 42, 7); c.fill();
  c.fillStyle = '#f28c28'; c.beginPath(); c.roundRect(-8, -88, 16, 6, 3); c.fill();
  poly(c, [[-6, -84], [-16 - Math.sin(p.t * 0.15) * 3, -74], [-10, -72], [-2, -83]], '#e07a1f');
  line(c, 0, -90, 0, -95, SK, 4);
  ell(c, 2, -103, 9, 11, SK); ell(c, -4, -110, 3, 2, 'rgba(255,255,255,.35)');
  if (p.hurt) { eye(c, 4, -105, 2.6, p); eye(c, 10, -105, 2.6, p); }
  else if (((p.t + 70) % 230) < 6) { line(c, 2, -105, 6, -105, '#111', 1.4); line(c, 8, -105, 12, -105, '#111', 1.4); }
  else { ell(c, 4, -105, 1.7, 2.6, '#111'); ell(c, 10, -105, 1.7, 2.6, '#111'); }
  c.beginPath(); c.arc(8, -99, 2.4, 0.3, Math.PI - 0.3); c.strokeStyle = '#2f4a35'; c.lineWidth = 1.2; c.stroke();
  // very long arms that bend at the elbow
  const reach = p.sub === 'noodle' ? Math.min(1, p.actT / 10) * (p.actT < 18 ? 1 : 0) : 0;
  [[-1, DK, 0.15 + Math.sin(p.t * 0.06) * 0.08], [1, SK, p.atk ? limbAngle(p) : -0.12 + Math.sin(p.t * 0.06 + 1) * 0.08]].forEach(([s, col, a]) => {
    const L = s > 0 && reach ? 26 + reach * 60 : 26, aa = s > 0 && reach ? -1.57 : a;
    const [ex, ey] = limbEnd(0, -84, aa, L), [hx, hy] = limbEnd(ex, ey, aa + (reach && s > 0 ? 0 : 0.25), L);
    line(c, 0, -84, ex, ey, col, 4); line(c, ex, ey, hx, hy, col, 3.6); ell(c, hx, hy, 4, 4, col);
  });
  c.restore(); c.restore();
}

// ---------- Cpt. Dodo: a red superhero dodo ----------
function drawCptDodo(c, p) {
  const st = p.run ? Math.sin(p.t * 0.32) * 5 : 0, bob = p.run ? -Math.abs(Math.sin(p.t * 0.32)) * 3 : Math.sin(p.t * 0.06);
  const flow = (p.run || p.air ? 12 : 2) + Math.sin(p.t * 0.2) * 3;
  // cape
  c.beginPath(); c.moveTo(-4, -50 + bob); c.quadraticCurveTo(-30 - flow, -36, -30 - flow, -6); c.lineTo(-4, -12); c.closePath(); c.fillStyle = '#2a6fdb'; c.fill();
  line(c, -30 - flow, -6, -4, -12, '#1b4fa8', 3);
  line(c, -4 + st, -14, -6 + st, -2, '#e9a23b', 3.5); line(c, 6 - st, -14, 8 - st, -2, '#e9a23b', 3.5);
  ell(c, -3 + st, -1.5, 6, 2.5, '#e9a23b'); ell(c, 11 - st, -1.5, 6, 2.5, '#e9a23b');
  c.save(); c.translate(0, bob);
  // curly tail tuft
  ell(c, -21, -30, 5, 4, '#f6f0e0'); ell(c, -24, -35, 4, 3.5, '#f6f0e0');
  ell(c, 0, -32, 22, 21, '#d62828'); ell(c, 5, -26, 13, 13, '#f28482');
  // hero badge
  ell(c, 5, -28, 7.5, 7.5, '#f4b41a'); c.fillStyle = '#d62828'; c.font = 'bold 10px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('D', 5, -27.5);
  // head, mask and big hooked beak
  ell(c, 8, -56, 13, 12, '#d62828');
  c.fillStyle = '#16121f'; c.beginPath(); c.roundRect(3, -62, 16, 7, 3.5); c.fill(); poly(c, [[3, -60], [-4, -63], [-3, -57]], '#16121f');
  if (p.hurt) eye(c, 13, -59, 3, p);
  else if (((p.t + 30) % 200) < 6) line(c, 10, -59, 16, -59, '#fff', 1.5);
  else { ell(c, 13, -59, 2.8, 2.6, '#fff'); ell(c, 14, -59, 1.4, 1.5, '#111'); }
  c.fillStyle = '#e9c46a'; c.beginPath(); c.moveTo(18, -58); c.quadraticCurveTo(34, -60, 34, -50); c.quadraticCurveTo(30, -46, 18, -49); c.closePath(); c.fill();
  c.fillStyle = '#6d4c2f'; c.beginPath(); c.moveTo(30, -56); c.quadraticCurveTo(36, -54, 33, -47); c.quadraticCurveTo(31, -50, 29, -50); c.closePath(); c.fill();
  // tiny wing
  const a = p.atk ? limbAngle(p) : 0.35 + Math.sin(p.t * 0.1) * 0.1;
  c.save(); c.translate(-6, -38); c.rotate(a); ell(c, 0, 8, 6, 11, '#b51f1f'); c.restore();
  c.restore();
}

// ---------- Simo: a small grey rat ----------
function drawSimo(c, p) {
  const st = p.run ? Math.sin(p.t * 0.5) * 4 : 0, bob = p.run ? -Math.abs(Math.sin(p.t * 0.5)) * 2 : Math.sin(p.t * 0.08) * 0.6;
  // long pink tail
  const tw = Math.sin(p.t * 0.12) * 5;
  c.beginPath(); c.moveTo(-14, -9); c.quadraticCurveTo(-30, -6 + tw, -36, -18 - tw); c.strokeStyle = '#e8a3a8'; c.lineWidth = 2.4; c.lineCap = 'round'; c.stroke();
  ell(c, -6 + st, -1.5, 4.5, 2, '#e8a3a8'); ell(c, 8 - st, -1.5, 4.5, 2, '#e8a3a8');
  c.save(); c.translate(0, bob);
  ell(c, -2, -11, 16, 10, '#9a9ca3'); ell(c, 1, -8, 9, 5, '#c9cbd1');
  // head with pointy snout
  ell(c, 12, -18, 9, 8, '#9a9ca3'); poly(c, [[17, -22], [28, -16], [17, -12]], '#9a9ca3'); ell(c, 28, -16, 2.2, 2, '#f06a8a');
  ell(c, 6, -27, 6, 6, '#9a9ca3'); ell(c, 6, -27, 3.8, 3.8, '#f2b8c0');
  ell(c, 12, -27, 5, 5, '#8b8d94'); ell(c, 12, -27, 3, 3, '#f2b8c0');
  eye(c, 16, -20, 2.4, p);
  [[-2, -1], [0, 1.5], [2, 3.5]].forEach(([d, e]) => line(c, 24, -15, 33, -15 + d * 1.5 + e * 0.2, 'rgba(40,40,50,.55)', 0.8));
  ell(c, 21, -12, 1.6, 1, '#fff');
  const a = p.atk ? limbAngle(p) : 0.3, [ex, ey] = limbEnd(8, -10, a, 7);
  line(c, 8, -10, ex, ey, '#8b8d94', 2.6);
  c.restore();
}

// ---------- shared penguin body for Hope and Pongo ----------
function penguinBase(c, p, body, feetCol) {
  const fs = p.run ? Math.sin(p.t * 0.35) * 6 : 0, bob = p.run ? -Math.abs(Math.sin(p.t * 0.35)) * 3 : Math.sin(p.t * 0.06);
  ell(c, -8 + fs, -3, 9, 4, feetCol); ell(c, 10 - fs, -3, 9, 4, feetCol);
  c.save(); c.translate(0, bob);
  ell(c, 0, -31, 22, 28, body); ell(c, 5, -26, 14, 20, '#fffaf0');
  return bob;
}
// ---------- Hope: a Japanese martial artist penguin ----------
function drawHope(c, p) {
  // headband tails flutter behind
  const fl = Math.sin(p.t * 0.25) * 4 + (p.run || p.air ? 6 : 0);
  penguinBase(c, p, '#1b1f2e', '#f28c28');
  // white gi with a black belt
  c.fillStyle = '#f6f3ea'; c.beginPath(); c.moveTo(-20, -44); c.quadraticCurveTo(0, -50, 20, -42); c.lineTo(19, -16); c.quadraticCurveTo(0, -8, -20, -16); c.closePath(); c.fill();
  line(c, -2, -46, 12, -26, '#d8d2c2', 2); line(c, 14, -44, 6, -30, '#d8d2c2', 2);
  c.fillStyle = '#16121f'; c.fillRect(-21, -24, 42, 5);
  line(c, 8, -22, 12, -12, '#16121f', 3); line(c, 8, -22, 4, -12, '#16121f', 3);
  // red hachimaki
  c.fillStyle = '#d62828'; c.fillRect(-16, -56, 32, 5);
  line(c, -15, -54, -26 - fl, -50 + Math.sin(p.t * 0.3) * 3, '#d62828', 3); line(c, -15, -54, -24 - fl, -45 + Math.sin(p.t * 0.3 + 1) * 3, '#b51f1f', 3);
  ell(c, 4, -53.5, 2.4, 2, '#fff');
  eye(c, 9, -45, 5.5, p);
  line(c, 3, -51, 15, -49, '#0f1730', 2.8); // focused brow
  poly(c, [[17, -40], [29, -37], [17, -34]], '#f28c28');
  const a = p.atk ? limbAngle(p) : 0.35;
  flipper(c, -3, -38, a, 6.5, 15, '#141826'); c.save(); c.translate(-3, -38); c.rotate(a); c.fillStyle = '#f6f3ea'; c.fillRect(-6.5, -2, 13, 7); c.restore();
  c.restore();
}
// ---------- Pongo: a sport-obsessed penguin ----------
function drawPongo(c, p) {
  penguinBase(c, p, '#22305a', '#ffffff');
  // sneakers' stripe
  // orange jersey with number 10
  c.fillStyle = '#ff7f11'; c.beginPath(); c.moveTo(-17, -44); c.lineTo(-8, -46); c.quadraticCurveTo(4, -38, 14, -46); c.lineTo(20, -42); c.lineTo(19, -12); c.quadraticCurveTo(0, -6, -20, -12); c.closePath(); c.fill();
  c.fillStyle = '#fff'; c.font = 'bold 13px "Trebuchet MS", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('10', 6, -26);
  line(c, -18, -42, -6, -44, '#fff', 1.5);
  // headband and whistle
  c.fillStyle = '#fff'; c.fillRect(-16, -55, 32, 5); c.fillStyle = '#e63946'; c.fillRect(-16, -53.5, 32, 2);
  line(c, 2, -44, 12, -36, '#2a6fdb', 1.2); ell(c, 13, -35, 3, 2.2, '#c0c7cf');
  eye(c, 9, -45, 5.8, p);
  line(c, 4, -52, 15, -51, '#0f1730', 2.2);
  poly(c, [[17, -41], [30, -38], [17, -34]], '#f28c28');
  const a = p.atk ? limbAngle(p) : 0.3 + Math.sin(p.t * 0.1) * 0.1;
  flipper(c, -3, -38, a, 6.5, 15, '#18223f'); c.save(); c.translate(-3, -38); c.rotate(a); c.fillStyle = '#e63946'; c.fillRect(-6, 12, 12, 4); c.restore();
  c.restore();
  line(c, -14, -3, -2, -3, '#2a6fdb', 1.5); line(c, 4, -3, 16, -3, '#2a6fdb', 1.5);
}

// ===================== moves =====================
Object.assign(SPECIALS, {
  crow(f) { // Platte Tys: the rooster crows so loud that foes get dizzy
    return {
      dur: 30, update(f, t) {
        f.vx *= 0.8;
        if (t !== 10) return;
        tone(700, 0.12, 'square', 0.05, 300); setTimeout(() => tone(1000, 0.3, 'square', 0.05, -400), 120);
        fx(f, { x: f.x + f.facing * 30, y: f.y - 62, vx: f.facing * 6, life: 18, r: 30, pierce: true, dmg: 4, kb: 3, growth: 0.03, ang: 30, stun: 34, stunText: 'Cock-a-doodle!',
          drawFn(c, p) { c.globalAlpha = Math.min(1, p.life / 8); [0, 1, 2].forEach(k => { c.beginPath(); c.arc(-Math.sign(p.vx) * 14, 0, 10 + k * 8 + p.t % 5, -0.9, 0.9); c.strokeStyle = k === 1 ? '#d62828' : '#f2c14e'; c.lineWidth = 3.5 - k; c.stroke(); }); } });
      }, box: () => null, ctrl: true, cool: 44
    };
  },
  raygun(f) { // Hey man!: a quick laser shot
    return {
      dur: 22, update(f, t) {
        if (t !== 6) return;
        tone(1400, 0.12, 'square', 0.04, -900);
        fx(f, { x: f.x + f.facing * 26, y: f.y - 24, vx: f.facing * 13, life: 50, r: 9, dmg: 5, kb: 3.5, growth: 0.05, ang: 20,
          drawFn(c, p) { const s = Math.sign(p.vx); c.lineCap = 'round'; line(c, -s * 22, 0, 0, 0, 'rgba(184,242,92,.5)', 9); line(c, -s * 20, 0, 0, 0, '#e9ffb8', 3.5); } });
      }, box: () => null, ctrl: true, cool: 18
    };
  },
  noodle(f) { // Artis: an arm that stretches really far
    return {
      dur: 34, sub: 'noodle', update(f, t) { f.vx *= 0.7; if (t === 9) sfx.swing(); },
      box: t => t >= 10 && t < 17 ? { ox: 96, oy: -84, w: 60, h: 28, dmg: 10, kb: 6.5, growth: 0.12, ang: 30 } : null, ctrl: false, cool: 28
    };
  },
  eggtoss(f) { // Cpt. Dodo: throws a big dodo egg in an arc
    return {
      dur: 26, update(f, t) {
        if (t !== 8) return;
        sfx.throw();
        fx(f, { x: f.x + f.facing * 20, y: f.y - 50, vx: f.facing * 7, vy: -6, g: 0.35, life: 90, r: 11, dmg: 8, kb: 5.5, growth: 0.1, ang: 45,
          drawFn(c, p) { c.rotate(p.t * 0.15 * Math.sign(p.vx)); ell(c, 0, 0, 8, 10.5, '#f6f0e0'); ell(c, -2, -3, 2, 1.6, '#c9b99a'); ell(c, 3, 2, 1.6, 1.3, '#c9b99a'); } });
      }, box: () => null, ctrl: true, cool: 28
    };
  },
  nibble(f) { // Simo: lots of tiny bites
    return {
      dur: 30, multi: 4, update(f, t) { f.vx *= 0.8; if (t % 4 === 0 && t < 26) tone(900 + Math.random() * 300, 0.03, 'square', 0.03); },
      box: t => t >= 4 && t < 24 ? { ox: 26, oy: -14, w: 34, h: 26, dmg: 1, kb: 1.5, growth: 0, ang: 30 } : t >= 24 && t < 28 ? { ox: 28, oy: -14, w: 38, h: 30, dmg: 4, kb: 5, growth: 0.08, ang: 40 } : null, ctrl: false, cool: 24
    };
  },
  kiblast(f) { // Hope: gathers energy and pushes a glowing ball forward
    return {
      dur: 30, update(f, t) {
        f.vx *= 0.7;
        if (t < 12 && t % 2 === 0) parts.push({ x: f.x + f.facing * 26 + (Math.random() - 0.5) * 30, y: f.y - 36 + (Math.random() - 0.5) * 30, vx: 0, vy: 0, life: 8, max: 8, col: '#8fd3ff', size: 3, type: 'dot' });
        if (t !== 12) return;
        tone(500, 0.25, 'sine', 0.06, 400); noise(0.15, 0.05, 2500);
        fx(f, { x: f.x + f.facing * 30, y: f.y - 36, vx: f.facing * 9, life: 60, r: 14, dmg: 8, kb: 5.5, growth: 0.1, ang: 30,
          drawFn(c, p) { ell(c, 0, 0, 15, 15, 'rgba(143,211,255,.35)'); ell(c, 0, 0, 10, 10, '#8fd3ff'); ell(c, 0, 0, 5, 5, '#ffffff'); } });
      }, box: () => null, ctrl: false, cool: 30
    };
  },
  soccer(f) { // Pongo: a power shot that bounces along the floor
    return {
      dur: 26, update(f, t) {
        if (t !== 8) return;
        noise(0.08, 0.12, 1500); tone(200, 0.08, 'square', 0.04);
        fx(f, { x: f.x + f.facing * 24, y: f.y - 12, vx: f.facing * 9, vy: -3, g: 0.45, roll: true, life: 110, r: 11, dmg: 7, kb: 5, growth: 0.09, ang: 35,
          drawFn(c, p) { c.rotate(p.t * 0.3 * Math.sign(p.vx)); ell(c, 0, 0, 10, 10, '#ffffff'); c.strokeStyle = '#1d2340'; c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, 10, 0, Math.PI * 2); c.stroke(); poly(c, [[0, -4], [4, -1], [2.5, 4], [-2.5, 4], [-4, -1]], '#1d2340'); } });
      }, box: () => null, ctrl: true, cool: 30
    };
  }
});
['crow', 'raygun', 'eggtoss', 'kiblast', 'soccer'].forEach(k => RANGED.add(k));
Object.assign(SPC_DESC, {
  crow: 'The rooster crows so loudly that nearby foes get dizzy',
  raygun: 'A quick laser shot straight ahead',
  noodle: 'Stretches one arm really far to punch foes at a distance',
  eggtoss: 'Throws a big dodo egg in an arc',
  nibble: 'A flurry of tiny bites, finished with a big chomp',
  kiblast: 'Gathers energy and pushes a glowing ki ball forward',
  soccer: 'A power shot: the ball bounces along the floor'
});

Object.assign(UPS, {
  owllift(f) { // the owl flaps and lifts the whole stack
    return {
      dur: 42, multi: 8, sub: 'owllift', update(f, t) {
        if (t === 2) tone(500, 0.2, 'sine', 0.05, 300);
        if (t >= 2 && t < 34) { f.vy = -7.6; f.vx = f.facing * 1.5; if (t % 8 === 2) sfx.jump(); }
      }, box: t => t >= 2 && t < 34 ? { ox: 0, oy: -100, w: 50, h: 30, dmg: 2, kb: 3, growth: 0.02, ang: 85 } : t >= 34 && t < 38 ? { ox: 0, oy: -96, w: 60, h: 40, dmg: 6, kb: 6, growth: 0.09, ang: 85 } : null, ctrl: true
    };
  },
  ufohop(f) { // a mini UFO appears underneath and zooms up
    return {
      dur: 36, multi: 6, update(f, t) {
        if (t === 2) { tone(600, 0.35, 'sine', 0.05, 900); fx(f, { life: 28, upd: follow(f, 0, 4), drawFn(c, p) { c.globalAlpha = Math.min(1, p.life / 6); ell(c, 0, 0, 22, 6, '#c0c7cf'); ell(c, 0, -4, 10, 6, 'rgba(184,242,92,.8)'); [-12, 0, 12].forEach(x => ell(c, x, 2, 2, 2, (p.t >> 2) % 2 ? '#ffd23f' : '#e63946')); } }); }
        if (t >= 3 && t < 27) { f.vy = -8.6; f.vx = f.facing * 2; }
      }, box: t => t >= 3 && t < 27 ? { ox: 0, oy: 6, w: 50, h: 20, dmg: 3, kb: 3.5, growth: 0.03, ang: 90 } : null, ctrl: true
    };
  },
  stilts(f) { // Artis's legs stretch like stilts for a launch upward
    return {
      dur: 34, update(f, t) { if (t === 4) { sfx.up(); f.vy = -17; f.vx = f.facing * 2.5; burst(f.x, f.y, '#c8b890', 6, 2, 3); } },
      box: t => t >= 4 && t < 10 ? { ox: 0, oy: 0, w: 40, h: 50, dmg: 7, kb: 5.5, growth: 0.08, ang: -70 } : t >= 10 && t < 20 ? { ox: 0, oy: -118, w: 40, h: 36, dmg: 6, kb: 6, growth: 0.08, ang: 85 } : null, ctrl: true
    };
  },
  cantfly(f) { // dodos can't fly... three desperate flaps
    return {
      dur: 42, update(f, t) {
        if (t === 3 || t === 15 || t === 27) { this.hit.clear(); f.vy = -10.6; f.vx = f.facing * 2; sfx.jump(); burst(f.x, f.y - 30, '#d62828', 5, 2, 3); }
        if (t === 3) floatText(f.x, f.y - f.h - 20, 'I CAN FLY!', '#2a6fdb');
        if (t === 30) floatText(f.x, f.y - f.h - 20, '...sort of', '#6b7280');
      }, box: t => (t >= 3 && t < 9) || (t >= 15 && t < 21) || (t >= 27 && t < 33) ? { ox: 6, oy: -40, w: 64, h: 44, dmg: 4, kb: 4.5, growth: 0.06, ang: 75 } : null, ctrl: true
    };
  },
  scramble(f) { // Simo scrambles straight up, clawing
    return {
      dur: 30, multi: 5, update(f, t) { if (t >= 3 && t < 22) { f.vy = -10.4; f.vx = f.facing * 1; if (t % 3 === 0) tone(1200, 0.03, 'square', 0.02); } },
      box: t => t >= 3 && t < 20 ? { ox: 8, oy: -30, w: 36, h: 40, dmg: 2, kb: 3, growth: 0.02, ang: 80 } : t >= 20 && t < 24 ? { ox: 8, oy: -34, w: 42, h: 42, dmg: 5, kb: 5.5, growth: 0.08, ang: 80 } : null, ctrl: true
    };
  },
  risingfist(f) { // Hope: a rising uppercut, strongest right at the start
    return {
      dur: 34, update(f, t) { if (t === 4) { sfx.up(); f.vy = -16.6; f.vx = f.facing * 3.5; ring(f.x, f.y - 30, '#8fd3ff', 30); } if (t >= 4 && t < 16 && t % 2 === 0) parts.push({ x: f.x, y: f.y - 20, vx: 0, vy: 2, life: 12, max: 12, col: '#8fd3ff', size: 3, type: 'dot' }); },
      box: t => t >= 4 && t < 8 ? { ox: 18, oy: -40, w: 40, h: 50, dmg: 12, kb: 7.5, growth: 0.13, ang: 80 } : t >= 8 && t < 18 ? { ox: 10, oy: -60, w: 40, h: 40, dmg: 4, kb: 4.5, growth: 0.05, ang: 85 } : null, ctrl: true
    };
  },
  polevault(f) { // Pongo plants a pole and vaults up and forward
    return {
      dur: 38, update(f, t) {
        if (t === 1) fx(f, { x: f.x + f.facing * 30, y: f.y, face: f.facing, life: 22, drawFn(c, p) { c.globalAlpha = Math.min(1, p.life / 6); const a = Math.min(1, p.t / 8) * 1.1; c.rotate(-p.face * (0.5 - a)); line(c, 0, 0, 0, -110, '#e9c46a', 3.5); } });
        if (t < 8) { f.vx *= 0.7; f.vy = Math.min(f.vy, 1); }
        if (t === 8) { sfx.boing(); f.vy = -17.4; f.vx = f.facing * 6.5; }
      }, box: t => t >= 8 && t < 18 ? { ox: 10, oy: -30, w: 50, h: 50, dmg: 8, kb: 6, growth: 0.09, ang: 70 } : null, ctrl: true
    };
  }
});
Object.assign(UP_DESC, {
  owllift: 'The owl flaps hard and lifts the whole stack up, bopping foes above',
  ufohop: 'Rides a mini UFO upward; foes under it get bumped',
  stilts: 'Legs stretch like stilts: spikes foes below, then bonks foes above',
  cantfly: "Three desperate flaps (dodos can't really fly), each one hits",
  scramble: 'Scrambles straight up, clawing at foes on the way',
  risingfist: 'A rising uppercut; strongest right at the start',
  polevault: 'Plants a pole and vaults up and forward'
});

Object.assign(SIDE_SPC, {
  plattetys: { name: 'Zebra Buck', desc: 'The zebra kicks out to both sides at once', make(f) {
    return { dur: 30, update(f, t) { f.vx *= 0.7; if (t === 8) { sfx.swing(); noise(0.1, 0.08, 1200); } },
      box: t => t >= 8 && t < 14 ? { ox: 0, oy: -38, w: 96, h: 28, dmg: 11, kb: 7, growth: 0.12, ang: 40, both: true } : null, ctrl: false, cool: 30 };
  } },
  heyman: { name: 'Tractor Beam', desc: 'A green beam that pulls foes in close', make(f) {
    return { dur: 36, update(f, t) {
        f.vx *= 0.6;
        if (t === 6) { tone(300, 0.4, 'sine', 0.05, 500); fx(f, { life: 20, upd: follow(f, 0, -24), drawFn(c, p) { c.scale(p.face, 1); c.globalAlpha = 0.45 * Math.min(1, p.life / 6); c.fillStyle = '#b8f25c'; c.beginPath(); c.moveTo(16, -6); c.lineTo(130, -26); c.lineTo(130, 26); c.lineTo(16, 6); c.closePath(); c.fill(); } }); }
      },
      box: t => t >= 8 && t < 24 ? { ox: 74, oy: -24, w: 110, h: 44, dmg: 3, kb: 1, growth: 0, ang: 10, onHit: o => { o.vx = Math.sign(f.x - o.x) * 8; o.vy = -2; o.hitstun = Math.max(o.hitstun, 16); } } : null, ctrl: false, cool: 40 };
  } },
  artis: { name: 'Cartwheel', desc: 'Cartwheels forward with those long limbs, hitting several times', make(f) {
    return { dur: 36, multi: 8, sub: 'cartwheel', update(f, t) { if (t >= 6 && t < 30) f.vx = f.facing * 7.5; else f.vx *= 0.7; if (t % 8 === 6) sfx.swing(); },
      box: t => t >= 6 && t < 30 ? { ox: 0, oy: -54, w: 96, h: 96, dmg: 4, kb: 4, growth: 0.05, ang: 50, both: true } : null, ctrl: false, cool: 30 };
  } },
  cptdodo: { name: 'Super Dash', desc: 'Flies forward fist first like a real superhero', make(f) {
    return { dur: 34, update(f, t) {
        if (t < 6) { f.vx *= 0.5; f.vy = Math.min(f.vy, 1); return; }
        if (t < 22) { f.vx = f.facing * 12; f.vy = 0; if (t % 2 === 0) parts.push({ x: f.x - f.facing * 20, y: f.y - 30 + (Math.random() - 0.5) * 20, vx: -f.facing * 3, vy: 0, life: 10, max: 10, col: t % 4 ? '#2a6fdb' : '#f4b41a', size: 3, type: 'streak' }); }
        else f.vx *= 0.8;
      },
      box: t => t >= 6 && t < 22 ? { ox: 30, oy: -34, w: 50, h: 40, dmg: 11, kb: 7, growth: 0.13, ang: 35 } : null, ctrl: false, cool: 36 };
  } },
  simo: { name: 'Scurry', desc: 'Darts forward between legs, tripping foes up', make(f) {
    return { dur: 26, update(f, t) { if (t >= 3 && t < 16) { f.vx = f.facing * 14; if (t % 2) parts.push({ x: f.x - f.facing * 14, y: f.y - 4, vx: 0, vy: -0.5, life: 10, max: 10, col: '#c8b890', size: 3, type: 'dot' }); } else f.vx *= 0.7; },
      box: t => t >= 3 && t < 16 ? { ox: 4, oy: -14, w: 44, h: 28, dmg: 6, kb: 5, growth: 0.07, ang: 70 } : null, ctrl: false, cool: 26 };
  } },
  hope: { name: 'Whirlwind Kick', desc: 'A spinning flying kick that hits on both sides, with a strong last hit', make(f) {
    return { dur: 38, multi: 7, update(f, t) { if (t >= 6 && t < 32) { f.vx = f.facing * 6.5; f.vy = Math.min(f.vy, 0.6); if (t % 7 === 6) sfx.swing(); } else f.vx *= 0.7; },
      box: t => t >= 6 && t < 28 ? { ox: 0, oy: -34, w: 80, h: 34, dmg: 3, kb: 3.5, growth: 0.03, ang: 50, both: true } : t >= 28 && t < 32 ? { ox: 10, oy: -34, w: 84, h: 38, dmg: 6, kb: 6.5, growth: 0.1, ang: 40 } : null, ctrl: false, cool: 34 };
  } },
  pongo: { name: 'Tennis Smash', desc: 'Swings a racket: hits hard and sends projectiles straight back', make(f) {
    return { dur: 30, update(f, t) {
        f.vx *= 0.7;
        if (t === 6) fx(f, { life: 14, upd: follow(f, 0, -40), drawFn(c, p) { c.scale(p.face, 1); c.rotate(-1.2 + Math.min(1, p.t / 5) * 2); line(c, 0, 0, 22, 0, '#1d2340', 3); c.beginPath(); c.ellipse(34, 0, 13, 9, 0, 0, Math.PI * 2); c.strokeStyle = '#e63946'; c.lineWidth = 3; c.stroke(); } });
        if (t === 9) sfx.swing();
        if (t >= 9 && t < 14) projs.forEach(q => {
          if (q.owner === f || !q.r || q.type === 'blast' || Math.abs(q.x - (f.x + f.facing * 40)) > 50 || Math.abs(q.y - (f.y - 40)) > 50) return;
          q.owner = f; q.vx = f.facing * Math.max(8, Math.abs(q.vx) * 1.3); q.vy = Math.min(q.vy, 0); q.hitSet = new Set(); q.life = Math.max(q.life, 60);
          tone(1500, 0.08, 'square', 0.05); floatText(q.x, q.y - 20, 'RETURN!', '#e63946');
        });
      },
      box: t => t >= 9 && t < 14 ? { ox: 44, oy: -40, w: 58, h: 50, dmg: 12, kb: 7.5, growth: 0.13, ang: 30 } : null, ctrl: false, cool: 32 };
  } }
});

Object.assign(DOWN_SPC, {
  plattetys: { name: 'Stack Topple', desc: 'TIMBER! The whole tower falls forward onto foes', make(f) {
    return { dur: 44, sub: 'topple', update(f, t) {
        f.vx *= 0.6;
        if (t === 4) floatText(f.x, f.y - f.h - 20, 'TIMBER!', '#8b5e3c');
        if (t === 13) { sfx.boom(); shake = Math.max(shake, 7); burst(f.x + f.facing * 70, f.y, '#c8b890', 10, 3, 4); }
      },
      box: t => t >= 10 && t < 17 ? { ox: 62, oy: -22, w: 104, h: 44, dmg: 13, kb: 7.5, growth: 0.14, ang: 50 } : null, ctrl: false, cool: 44 };
  } },
  heyman: { name: 'Probe Zap', desc: 'An electric zap all around that stuns foes', make(f) {
    return { dur: 34, update(f, t) {
        f.vx *= 0.6;
        if (t !== 10) return;
        tone(1800, 0.2, 'sawtooth', 0.04, -1200); noise(0.2, 0.08, 4000); ring(f.x, f.y - 24, '#b8f25c', 60);
        fx(f, { type: 'blast', x: f.x, y: f.y - 24, life: 6, r: 58, pierce: true, landed: true, dmg: 6, kb: 4, growth: 0.04, ang: 80, stun: 40, stunText: 'Zapped!' });
      }, box: () => null, ctrl: false, cool: 50 };
  } },
  artis: { name: 'Leg Sweep', desc: 'A very wide low sweep that pops foes on both sides up', make(f) {
    return { dur: 32, update(f, t) { f.vx *= 0.6; if (t === 8) sfx.swing(); },
      box: t => t >= 8 && t < 14 ? { ox: 0, oy: -8, w: 170, h: 24, dmg: 9, kb: 6, growth: 0.1, ang: 75, both: true } : null, ctrl: false, cool: 30 };
  } },
  cptdodo: { name: 'Hero Landing', desc: 'Slams down in a superhero landing; the shockwave launches foes', make(f) {
    return { dur: 44, update(f, t) {
        f.vx *= 0.7;
        if (t === 2 && f.ground) f.vy = -8;
        if (t > 6 && t < 16 && !f.ground) f.vy = Math.max(f.vy, 15);
        if (t !== 16) return;
        sfx.boom(); shake = Math.max(shake, 10); burst(f.x, f.y, '#c8b890', 14, 4, 4); ring(f.x, f.y - 8, '#f4b41a', 90);
        fx(f, { type: 'blast', x: f.x, y: f.y - 14, life: 6, r: 86, pierce: true, landed: true, dmg: 12, kb: 7.5, growth: 0.13, ang: 70 });
      }, box: () => null, ctrl: false, cool: 50 };
  } },
  simo: { name: 'Mousetrap', desc: 'Sets a mousetrap on the floor; it snaps the next foe who walks on it', make(f) {
    return { dur: 24, update(f, t) {
        f.vx *= 0.6;
        if (t !== 8) return;
        const x = f.x + f.facing * 34, s = floorUnder(x, f.y - 4);
        if (!s) return;
        capOwned(f, 'trap', 1); tone(700, 0.05, 'square', 0.04);
        fx(f, { kind: 'trap', x, y: s.y - 4, trap: true, landed: true, life: 420, r: 18, dmg: 9, kb: 6, growth: 0.1, ang: 80,
          onHit: o => { noise(0.08, 0.2, 2500); floatText(o.x, o.y - o.h - 20, 'SNAP!', '#e63946'); },
          drawFn(c, p) { c.fillStyle = '#c8955c'; c.fillRect(-14, -3, 28, 6); line(c, -10, -3, 10, -8, '#c0c7cf', 2); ell(c, 4, -4, 3, 2, '#f4d35e'); } });
      }, box: () => null, ctrl: false, cool: 60 };
  } },
  hope: { name: 'Iron Stance', desc: 'Counter: if hit while braced, parries and strikes right back', make(f) {
    return { dur: 40, update(f, t) { f.vx *= 0.6; if (!f.ground) f.vy = Math.min(f.vy, 2); if (t === 3) { ring(f.x, f.y - 30, '#8fd3ff', 40); tone(900, 0.08, 'triangle', 0.04); } },
      counter(f, h, atk) {
        if (this.t < 3 || this.t >= 22) return false;
        f.facing = Math.sign(atk.x - f.x) || f.facing;
        tone(1200, 0.1, 'square', 0.05); ring(f.x, f.y - 30, '#ffffff', 60); floatText(f.x, f.y - f.h - 30, 'Parry!', '#2a6fdb');
        hitDirect(atk, f, { dmg: Math.round(h.dmg * 1.2) + 5, kb: 7.5, growth: 0.14, ang: 40 }, f.facing);
        f.inv = 14; f.act = null; f.cool = Math.round(40 * COOL_SCALE);
        return true;
      }, box: () => null, ctrl: false, cool: 40 };
  } },
  pongo: { name: 'Slam Dunk', desc: 'Jumps up and dunks downward: spikes foes in the air, bounces them on the floor', make(f) {
    return { dur: 46, update(f, t) {
        if (t === 2) { f.vy = f.ground ? -11 : -4; sfx.jump(); }
        if (t >= 14 && !this.slam) { f.vy = Math.max(f.vy, 14); f.vx *= 0.9; }
        if (t >= 14 && f.ground && !this.slam) {
          this.slam = true; sfx.boom(); shake = Math.max(shake, 6); ring(f.x, f.y - 6, '#ff7f11', 60);
          fx(f, { type: 'blast', x: f.x, y: f.y - 12, life: 6, r: 58, pierce: true, landed: true, dmg: 8, kb: 6, growth: 0.1, ang: 78 });
        }
      },
      box: t => t >= 14 && t < 40 ? { ox: 8, oy: 0, w: 48, h: 36, dmg: 11, kb: 6, growth: 0.11, ang: -75 } : null, ctrl: true, cool: 44 };
  } }
});

// ===================== the fighters =====================
const sk = list => list.map(([name, f, dot]) => ({ name, f, dot }));
const NEW_FIGHTERS = [
  { id: 'plattetys', name: 'Platte Tys', tag: 'Four plushies, one tower', color: '#8b5e3c', accent: '#f2c14e', draw: drawPlatteTys,
    w: 40, h: 96, weight: 0.95, speed: 4.2, airSpeed: 4.0, jump: 12.8, airJumps: 1, fall: 0.6, pscale: 0.82,
    special: 'crow', upSpecial: 'owllift', specialName: 'Rooster Crow', upName: 'Owl Lift', jabName: 'Penguin Pat', sideName: 'Zebra Kick',
    stats: { power: 3, speed: 2, weight: 3 },
    atk: { fwd: A(30, -20, 40, 30, 7, 5, 0.11, 38, 4, 4, 10), side: A(42, -40, 54, 34, 10, 6.5, 0.13, 34, 8, 5, 15), up: A(4, -104, 56, 34, 8, 6.5, 0.12, 88, 5, 4, 12), down: A(2, -2, 44, 30, 9, 5.5, 0.1, -70, 6, 5, 14, true) },
    skins: sk([['Classic', 'none', '#8b5e3c'], ['Rainbow', 'hue-rotate(150deg) saturate(1.4)', '#4fc3f7'], ['Night', 'brightness(.65) contrast(1.2)', '#3b3b55'], ['Sparkle', 'saturate(1.6) brightness(1.1)', '#ff8fab']]) },
  { id: 'heyman', name: 'Hey man!', tag: 'Came in peace. Mostly.', color: '#8e5cd9', accent: '#b8f25c', draw: drawHeyMan,
    w: 42, h: 46, weight: 0.78, speed: 5.4, airSpeed: 5.0, jump: 13.6, airJumps: 2, fall: 0.5,
    special: 'raygun', upSpecial: 'ufohop', specialName: 'Ray Gun', upName: 'UFO Hop', jabName: 'Zap Poke', sideName: 'Antenna Whip',
    stats: { power: 2, speed: 4, weight: 1 },
    atk: { fwd: A(28, -24, 36, 28, 5, 4.5, 0.1, 40, 3, 3, 8), side: A(38, -26, 50, 30, 8, 6, 0.12, 34, 6, 4, 12), up: A(2, -58, 44, 30, 6, 6, 0.11, 88, 4, 4, 10), down: A(2, -2, 40, 28, 7, 5, 0.1, -70, 5, 5, 12, true) },
    skins: sk([['Classic', 'none', '#8e5cd9'], ['Martian', 'hue-rotate(-110deg)', '#e05a47'], ['Neptune', 'hue-rotate(-50deg)', '#4f7be0'], ['Glow', 'hue-rotate(130deg) saturate(1.4)', '#5cd97a']]) },
  { id: 'artis', name: 'Artis', tag: 'All arms and legs', color: '#5f8f6a', accent: '#f28c28', draw: drawArtis,
    w: 34, h: 110, weight: 0.92, speed: 4.6, airSpeed: 4.0, jump: 13.0, airJumps: 1, fall: 0.6, pscale: 0.72,
    special: 'noodle', upSpecial: 'stilts', specialName: 'Noodle Punch', upName: 'Stilt Stretch', jabName: 'Long Poke', sideName: 'Reach Slap',
    stats: { power: 3, speed: 3, weight: 2 },
    atk: { fwd: A(46, -70, 56, 26, 6, 4.5, 0.1, 35, 5, 4, 11), side: A(62, -60, 80, 30, 9, 6, 0.12, 30, 9, 5, 16), up: A(4, -128, 56, 34, 8, 6, 0.12, 88, 6, 4, 13), down: A(2, -2, 46, 40, 9, 5.5, 0.1, -72, 7, 5, 14, true) },
    skins: sk([['Classic', 'none', '#9cc5a1'], ['Twilight', 'hue-rotate(140deg)', '#a68fd6'], ['Clay', 'hue-rotate(-110deg) saturate(.8)', '#c79a76'], ['Shadow', 'brightness(.6) contrast(1.2)', '#3f5a46']]) },
  { id: 'cptdodo', name: 'Cpt. Dodo', tag: "Hero of the skies (can't fly)", color: '#d62828', accent: '#f4b41a', draw: drawCptDodo,
    w: 50, h: 66, weight: 1.15, speed: 4.4, airSpeed: 4.0, jump: 12.6, airJumps: 1, fall: 0.66,
    special: 'eggtoss', upSpecial: 'cantfly', specialName: 'Egg Toss', upName: "Can't Fly!", jabName: 'Beak Jab', sideName: 'Hero Punch',
    stats: { power: 4, speed: 2, weight: 4 },
    atk: { fwd: A(34, -50, 44, 30, 8, 5, 0.12, 38, 5, 4, 12), side: A(42, -36, 56, 36, 11, 7, 0.14, 32, 9, 5, 18), up: A(6, -76, 58, 36, 9, 6.5, 0.12, 86, 6, 4, 13), down: A(2, -2, 50, 30, 11, 6, 0.11, -75, 7, 5, 15, true) },
    skins: sk([['Classic', 'none', '#d62828'], ['Night Hero', 'hue-rotate(-140deg) brightness(.8)', '#3949ab'], ['Golden', 'sepia(.8) saturate(2.2) hue-rotate(5deg)', '#e0b33a'], ['Villain', 'hue-rotate(110deg) brightness(.75)', '#2e7d32']]) },
  { id: 'simo', name: 'Simo', tag: 'Small, grey and everywhere', color: '#9a9ca3', accent: '#f06a8a', draw: drawSimo,
    w: 38, h: 34, weight: 0.7, speed: 6.2, airSpeed: 5.2, jump: 13.8, airJumps: 2, fall: 0.62, pscale: 1.15,
    special: 'nibble', upSpecial: 'scramble', specialName: 'Nibble Frenzy', upName: 'Wall Scramble', jabName: 'Whisker Flick', sideName: 'Tail Lash',
    stats: { power: 1, speed: 5, weight: 1 },
    atk: { fwd: A(26, -16, 32, 24, 4, 4, 0.1, 40, 2, 3, 6), side: A(34, -16, 46, 24, 7, 5.5, 0.12, 34, 5, 4, 10), up: A(6, -44, 36, 28, 5, 5.5, 0.1, 88, 3, 4, 8), down: A(2, -2, 36, 24, 6, 4.5, 0.09, -70, 4, 4, 10, true) },
    skins: sk([['Classic', 'none', '#9a9ca3'], ['Lab White', 'brightness(1.5) saturate(.4)', '#eeeeee'], ['Sewer', 'sepia(.6) hue-rotate(40deg) saturate(1.4)', '#7f8a4a'], ['Cocoa', 'sepia(.9) saturate(1.5) brightness(.8)', '#8d5a3b']]) },
  { id: 'hope', name: 'Hope', tag: 'Black belt. White belly.', color: '#1b1f2e', accent: '#d62828', draw: drawHope,
    w: 46, h: 62, weight: 1.0, speed: 5.0, airSpeed: 4.6, jump: 13.4, airJumps: 1, fall: 0.62,
    special: 'kiblast', upSpecial: 'risingfist', specialName: 'Ki Blast', upName: 'Rising Fist', jabName: 'Palm Strike', sideName: 'Front Kick',
    stats: { power: 4, speed: 4, weight: 3 },
    atk: { fwd: A(30, -32, 40, 30, 6, 4.5, 0.1, 38, 3, 3, 8), side: A(42, -30, 54, 28, 10, 6.5, 0.13, 32, 6, 4, 13), up: A(6, -72, 50, 36, 8, 6.5, 0.12, 88, 4, 4, 10), down: A(2, -2, 44, 30, 10, 5.5, 0.1, -75, 5, 5, 13, true) },
    skins: sk([['Classic', 'none', '#f6f3ea'], ['Blue Gi', 'hue-rotate(200deg) saturate(1.3)', '#2a6fdb'], ['Shadow', 'brightness(.6) contrast(1.3)', '#3a3a48'], ['Sakura', 'hue-rotate(-30deg) saturate(.7) brightness(1.15)', '#f4a7b9']]) },
  { id: 'pongo', name: 'Pongo', tag: 'Has never skipped leg day', color: '#ff7f11', accent: '#2a6fdb', draw: drawPongo, dotColor: '#ff7f11',
    w: 46, h: 62, weight: 1.02, speed: 5.3, airSpeed: 4.8, jump: 13.6, airJumps: 1, fall: 0.64,
    special: 'soccer', upSpecial: 'polevault', specialName: 'Power Shot', upName: 'Pole Vault', jabName: 'Quick Pass', sideName: 'Shoulder Charge',
    stats: { power: 3, speed: 4, weight: 3 },
    atk: { fwd: A(30, -32, 40, 30, 6, 5, 0.1, 40, 4, 3, 9), side: A(36, -30, 50, 40, 9, 6.5, 0.13, 28, 6, 6, 13), up: A(4, -72, 54, 34, 8, 6.5, 0.12, 88, 5, 4, 11), down: A(2, -2, 42, 30, 9, 5.5, 0.1, -72, 6, 5, 13, true) },
    skins: sk([['Classic', 'none', '#ff7f11'], ['Home Kit', 'hue-rotate(190deg)', '#2a6fdb'], ['Away Kit', 'hue-rotate(110deg)', '#2a9d58'], ['Champion', 'sepia(.7) saturate(2) hue-rotate(10deg)', '#e0b33a']]) }
];
CHARS.push(...NEW_FIGHTERS);
