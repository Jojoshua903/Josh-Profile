// ===== Koefort hazard: every 10 seconds fire bursts out of the floor =====
// the fire is not a fighter, so it hits with a stand-in attacker
const KOE_FIRE = { def: { id: 'koefire', accent: '#ff7a1a', weight: 1 }, dealt: 0, lag: 0, kos: 0, x: 0, y: 0, w: 0, h: 0, facing: 1, inv: 999, act: null, release() { } };
STAGE_SONG.koefort = 'brawl';
function koeVent(x, floor) {
  fx(KOE_FIRE, { x, y: floor.y, landed: true, life: 168, cd: new Map(),
    upd(p) {
      if (p.t === 1) { noise(0.6, 0.06, 300); }
      if (p.t < 96) { if (p.t % 8 === 0) parts.push({ x: p.x + (Math.random() - 0.5) * 30, y: p.y - 4, vx: 0, vy: -1.2, life: 26, max: 26, col: 'rgba(90,80,80,.7)', size: 5, type: 'dot' }); return; }
      if (p.t === 96) { sfx.boom(); shake = Math.max(shake, 8); }
      const h = Math.min(230, (p.t - 96) * 26) * Math.min(1, p.life / 12);
      if (p.t % 2 === 0) parts.push({ x: p.x + (Math.random() - 0.5) * 34, y: p.y - Math.random() * h, vx: (Math.random() - 0.5) * 2, vy: -3 - Math.random() * 3, life: 20, max: 20, col: Math.random() < 0.5 ? '#ffd23f' : '#ff6b1a', size: 4, type: 'dot' });
      if (h < 30) return;
      const r = { x: p.x - 28, y: p.y - h, w: 56, h };
      for (const o of game.fighters) {
        if (o.dead || o.inv > 0 || (p.cd.get(o) || 0) > frame || !overlap(r, o.hurtbox())) continue;
        p.cd.set(o, frame + 40); KOE_FIRE.x = p.x; KOE_FIRE.y = p.y;
        applyHit(o, { dmg: 12, kb: 9, growth: 0.07, ang: 88 }, KOE_FIRE, Math.sign(o.x - p.x) || 1);
        o.burn = 60; o.burnBy = null; floatText(o.x, o.y - o.h - 20, 'HOT!', '#ff7a1a');
      }
    },
    drawFn(c, p) {
      if (p.t < 96) { // warning: a glowing crack that pulses faster and faster
        const k = p.t / 96, pulse = 0.5 + 0.5 * Math.sin(p.t * (0.15 + k * 0.6));
        c.globalAlpha = 0.35 + pulse * 0.5;
        c.fillStyle = rg(c, 0, 0, 2, 40, [[0, 'rgba(255,200,80,.9)'], [1, 'rgba(255,80,20,0)']]); c.fillRect(-40, -30, 80, 34);
        c.strokeStyle = '#ffb347'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-22, -1); c.lineTo(-10, -3); c.lineTo(-4, 0); c.lineTo(6, -3); c.lineTo(14, -1); c.lineTo(22, -3); c.stroke();
        if (p.t > 60 && frame % 12 < 6) { c.globalAlpha = 1; c.fillStyle = '#ffd23f'; c.font = 'bold 18px "Cooper Black", Georgia, serif'; c.textAlign = 'center'; c.fillText('!', 0, -14); }
        return;
      }
      const h = Math.min(230, (p.t - 96) * 26) * Math.min(1, p.life / 12), wob = Math.sin(p.t * 0.9) * 4;
      c.globalAlpha = 0.9;
      c.fillStyle = lg(c, 0, -h, 0, 0, [[0, 'rgba(255,90,20,0)'], [0.25, '#ff5a1a'], [0.7, '#ff9a2a'], [1, '#ffe066']]);
      c.beginPath(); c.moveTo(-26, 0); c.quadraticCurveTo(-34 + wob, -h * 0.5, -6, -h); c.quadraticCurveTo(0, -h * 1.05, 6, -h); c.quadraticCurveTo(34 - wob, -h * 0.5, 26, 0); c.closePath(); c.fill();
      c.fillStyle = lg(c, 0, -h * 0.7, 0, 0, [[0, 'rgba(255,240,150,0)'], [1, '#fff6c4']]);
      c.beginPath(); c.moveTo(-12, 0); c.quadraticCurveTo(-16 - wob, -h * 0.35, 0, -h * 0.7); c.quadraticCurveTo(16 + wob, -h * 0.35, 12, 0); c.closePath(); c.fill();
    } });
}
{
  const base = updateProjs;
  updateProjs = function () {
    if (game && STAGE.id === 'koefort' && game.count <= 0 && !game.over) {
      game.hz = (game.hz || 0) + 1;
      if (game.hz % 600 === 0) { // every 10 seconds: 3 random vents on the main floor (plus one on a platform from time to time)
        const m = STAGE.main, spots = [0.1, 0.28, 0.5, 0.72, 0.9].sort(() => Math.random() - 0.5).slice(0, 3);
        spots.forEach(u => koeVent(m.x1 + (m.x2 - m.x1) * u, m));
        if (Math.random() < 0.5) { const pl = STAGE.plats[Math.floor(Math.random() * STAGE.plats.length)]; koeVent((pl.x1 + pl.x2) / 2, pl); }
        tone(220, 0.25, 'square', 0.05, -60); setTimeout(() => tone(220, 0.25, 'square', 0.05, -60), 350);
      }
    }
    base();
  };
}
