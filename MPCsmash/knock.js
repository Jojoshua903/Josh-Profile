// ===== Knockback tuning: fighters fly out at lower percentages =====
// smash attacks scale hardest (an uncharged smash KOs a mid-weight fighter around 125%), everything else a bit more too
{
  const base = applyHit;
  applyHit = function (t, h, atk, dirX) {
    const k = atk && atk.act && atk.act.smash ? 1.35 : 1.15, g = h.growth;
    if (!g) return base(t, h, atk, dirX);
    h.growth = g * k;
    try { return base(t, h, atk, dirX); } finally { h.growth = g; }
  };
}
