// ===== Emotes: a speech bubble with an emoji above the fighter =====
// Keyboard: Player 1 uses 1 2 3 4, Player 2 uses 6 7 8 9. Controller: D-pad up / right / down / left.
const EMOTES = [
  { e: '😂', snd: () => { [0, 1, 2].forEach(k => setTimeout(() => tone(700 - k * 60, 0.07, 'square', 0.035), k * 90)); } },
  { e: '😎', snd: () => { tone(400, 0.12, 'triangle', 0.05); setTimeout(() => tone(600, 0.2, 'triangle', 0.05), 110); } },
  { e: '😡', snd: () => tone(160, 0.3, 'sawtooth', 0.05, -60) },
  { e: '👋', snd: () => { tone(880, 0.08, 'sine', 0.05); setTimeout(() => tone(1100, 0.12, 'sine', 0.05), 100); } }
];
const EMOTE_KEYS = [['Digit1', 'Digit2', 'Digit3', 'Digit4'], ['Digit6', 'Digit7', 'Digit8', 'Digit9']];
const EMOTE_PAD = ['dpU', 'dpR', 'dpD', 'dpL'];
const EMOTE_LIFE = 90;
function doEmote(i, k) {
  if (scr !== 'fight' || !game) return;
  const f = game.fighters[i];
  if (!f || f.dead || f.brain || (f.emoteCool || 0) > 0) return;
  f.emote = { k, t: EMOTE_LIFE }; f.emoteCool = 40;
  EMOTES[k].snd();
}
addEventListener('keydown', e => {
  if (e.target && /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
  EMOTE_KEYS.forEach((row, i) => { const k = row.indexOf(e.code); if (k >= 0) doEmote(i, k); });
});
{
  const base = step;
  step = function () {
    base();
    if (scr !== 'fight' || !game) return;
    [0, 1].forEach(i => { if (PAD.use[i]) EMOTE_PAD.forEach((b, k) => { if (padEdge(b, i)) doEmote(i, k); }); });
    game.fighters.forEach(f => {
      if (f.emoteCool > 0) f.emoteCool--;
      if (f.emote && --f.emote.t <= 0) f.emote = null;
      if (f.dead) f.emote = null;
    });
  };
}
{
  const base = drawFighter;
  drawFighter = function (f) {
    base(f);
    if (!f.emote || f.dead) return;
    const t = EMOTE_LIFE - f.emote.t, pop = t < 8 ? 0.4 + t / 8 * 0.75 : t < 12 ? 1.15 - (t - 8) / 4 * 0.15 : 1;
    const fade = Math.min(1, f.emote.t / 12), x = f.x, y = f.y - f.h - 34 + Math.sin(t * 0.15) * 2;
    cx.save(); cx.globalAlpha = fade; cx.translate(x, y); cx.scale(pop, pop);
    cx.fillStyle = '#fffaf1'; cx.strokeStyle = '#1d2340'; cx.lineWidth = 3;
    cx.beginPath(); cx.roundRect(-24, -22, 48, 40, 14); cx.fill(); cx.stroke();
    cx.beginPath(); cx.moveTo(-6, 17); cx.lineTo(0, 27); cx.lineTo(6, 17); cx.closePath(); cx.fill(); cx.stroke();
    cx.fillRect(-7, 14, 14, 5); // hide the line where the tail joins the bubble
    cx.font = '26px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.fillText(EMOTES[f.emote.k].e, 0, -1);
    cx.restore();
  };
}
