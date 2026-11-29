// ===== New neutral specials: EbiDun's chopsticks and PisangDun's mouldy smoothie =====
{ // let fighter drawings know which kind of special is happening
  const base = Fighter.prototype.pose;
  Fighter.prototype.pose = function () { const p = base.call(this); p.sub = this.act ? this.act.sub : null; return p; };
}
Object.assign(SPECIALS, {
  chopsticks(f) {
    return {
      dur: 24, update(f, t) {
        if (t !== 8) return;
        capOwned(f, 'chop', 1); tone(900, 0.06, 'triangle', 0.05); setTimeout(() => tone(700, 0.06, 'triangle', 0.05), 70);
        dropThing(f, 70, { kind: 'chop', dir: f.facing, life: 900,
          upd(p) {
            if (!p.landed) { settle(p, 0); return; }
            if (p.snap) { if (++p.snap > 14) p.life = 0; return; }
            for (const o of foesOf(p.owner)) {
              if (!o.ground || o.inv > 0 || Math.abs(o.x - p.x) > 28 || Math.abs(o.y - p.y) > 4) continue;
              p.snap = 1; tone(1300, 0.05, 'square', 0.06); noise(0.08, 0.12, 4000);
              floatText(o.x, o.y - o.h - 24, 'PINCH!', '#c8955c');
              hitDirect(o, p.owner, { dmg: 6, kb: 11, growth: 0.15, ang: 60 }, Math.sign(o.x - p.owner.x) || p.dir);
              break;
            }
          },
          drawFn(c, p) {
            if (p.life < 120 && frame % 10 < 5) c.globalAlpha = 0.45;
            const close = p.snap ? Math.min(1, p.snap / 4) : 0;
            [-1, 1].forEach(s => {
              c.save(); c.translate(s * 35 * (1 - close * 0.8), 0); c.rotate(s * (0.12 - close * 0.5));
              c.fillStyle = '#c8955c'; c.beginPath(); c.moveTo(-2.6, 0); c.lineTo(2.6, 0); c.lineTo(1.6, -52); c.lineTo(-1.6, -52); c.closePath(); c.fill();
              c.fillStyle = '#8a5a2b'; c.fillRect(-1.8, -52, 3.6, 14);
              c.restore();
            });
            ell(c, -35, 1, 6, 1.6, 'rgba(0,0,0,.15)'); ell(c, 35, 1, 6, 1.6, 'rgba(0,0,0,.15)');
          } });
      }, box: () => null, ctrl: true, cool: 40
    };
  },
  smoothie(f) {
    return {
      dur: 30, update(f, t) {
        if (!f.ground) f.vy = Math.min(f.vy, 3);
        if (t === 3) noise(0.35, 0.05, 3000);
        if (t !== 14) return;
        sfx.throw();
        fx(f, { x: f.x + f.facing * 26, y: f.y - 42, vx: f.facing * 7.5, vy: -4.5, g: 0.3, life: 100, r: 12, dmg: 6, kb: 4, growth: 0.06, ang: 40, stun: 25, stunText: 'Yuck!',
          upd(p) {
            if (p.t % 3 === 0) parts.push({ x: p.x, y: p.y + 6, vx: 0, vy: 1, life: 14, max: 14, col: '#a9b45a', size: 3, type: 'dot' });
            if (settle(p, 8)) { p.life = 0; noise(0.2, 0.1, 900); burst(p.x, p.y + 6, '#c9c46a', 12, 3, 4); burst(p.x, p.y + 6, '#6b8e23', 6, 2, 3); }
          },
          onHit(t) { burst(t.x, t.y - t.h * 0.7, '#9acd32', 10, 2, 4); },
          drawFn(c, p) {
            c.rotate(p.t * 0.1);
            c.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5, r = 11 + Math.sin(k * 2.3 + p.t * 0.3) * 2.2; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fillStyle = '#d9cf7a'; c.fill();
            [[-4, -3, 3], [4, 2, 2.4], [-1, 5, 2], [5, -5, 1.6]].forEach(([x, y, r]) => ell(c, x, y, r, r * 0.8, '#6b8e23'));
            ell(c, -3, -6, 2.5, 1.5, 'rgba(255,255,255,.5)');
          } });
      }, box: () => null, ctrl: true, cool: 30
    };
  }
});
RANGED.add('smoothie');
{
  const eb = CHARS.find(c => c.id === 'ebidun'), pd = CHARS.find(c => c.id === 'pisangdun');
  Object.assign(eb, { special: 'chopsticks', specialName: 'Chopstick Pinch' });
  Object.assign(pd, { special: 'smoothie', specialName: 'Mouldy Smoothie' });
}
