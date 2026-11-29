// ===== Speed-ups =====
// Skin colours use canvas filters, which are very slow when applied to every little shape of a fighter.
// Draw the fighter once without a filter into a small offscreen picture, then put that picture on screen with the filter in one go.
{
  const SPR = document.createElement('canvas'), SX = SPR.getContext('2d');
  const BOX = { x: -100, y: -165, w: 200, h: 205 };
  CHARS.forEach(d => {
    const orig = d.draw;
    d.draw = function (c, p) {
      const flt = c.filter;
      if (!flt || flt === 'none' || c === SX) return orig(c, p);
      const m = c.getTransform(), s = Math.min(3, Math.max(0.6, Math.hypot(m.a, m.b), Math.hypot(m.c, m.d)));
      const w = Math.ceil(BOX.w * s), h = Math.ceil(BOX.h * s);
      if (SPR.width < w) SPR.width = w; if (SPR.height < h) SPR.height = h;
      SX.setTransform(1, 0, 0, 1, 0, 0); SX.clearRect(0, 0, w, h); SX.filter = 'none'; SX.globalAlpha = 1;
      SX.setTransform(s, 0, 0, s, -BOX.x * s, -BOX.y * s);
      if (p.mirror === undefined) p.mirror = m.a * m.d - m.b * m.c < 0; // drawings with writing on them (Hope) need to know the picture gets flipped
      orig(SX, p);
      c.drawImage(SPR, 0, 0, w, h, BOX.x, BOX.y, BOX.w, BOX.h);
    };
  });
}
// keep the number of little particles in check
{
  const base = updateProjs;
  updateProjs = function () { base(); if (parts.length > 450) parts.splice(0, parts.length - 450); if (projs.length > 160) projs.splice(0, projs.length - 160); };
}
