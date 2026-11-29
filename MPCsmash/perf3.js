// ===== More speed-ups: parts of the stage that never change are drawn once and reused =====
// Pictures are made a little sharper than the screen needs (zooming in stays crisp) and remade when the window size changes.
const CACHE_SHARP = 1.15;
function cachedPic(bx, by, bw, bh, draw) {
  const s = Math.min(4, SC * CACHE_SHARP), cv2 = document.createElement('canvas');
  cv2.width = Math.max(1, Math.ceil(bw * s)); cv2.height = Math.max(1, Math.ceil(bh * s));
  const c2 = cv2.getContext('2d'); c2.setTransform(s, 0, 0, s, -bx * s, -by * s);
  draw(c2);
  return { cv: cv2, s, bx, by, bw, bh };
}
// floating platforms: the platform itself is a picture, the twinkling lights on it are still drawn live
{
  const base = drawPlat;
  drawPlat = function (c, p, t, L) {
    if (c !== cx || p.temp) return base(c, p, t, L);
    const s = Math.min(4, SC * CACHE_SHARP);
    let k = p._pic;
    if (!k || k.L !== L || k.s !== s || k.x1 !== p.x1 || k.x2 !== p.x2 || k.y !== p.y) {
      const noLights = Object.assign({}, L, { lights: false });
      k = p._pic = cachedPic(p.x1 - 40, p.y - 24, p.x2 - p.x1 + 80, 72, c2 => base(c2, p, t, noLights));
      Object.assign(k, { L, x1: p.x1, x2: p.x2, y: p.y });
    }
    c.drawImage(k.cv, k.bx, k.by, k.bw, k.bh);
    if (L.lights) drawLights(c, t, p.x1 + 6, p.x2 - 6, p.y + (L.awning ? 26 : 12), L.awning ? 8 : 10);
  };
}
// Cherry Heights pagoda: walls, windows, spire and stone lanterns as one picture; the paper lanterns sway live
{
  const cherry = STAGES.find(s => s.id === 'cherry'), pics = {};
  if (cherry && typeof foreCherryStatic === 'function') cherry.fore = function (c, t) {
    if (c !== cx) return foreCherry(c, t);
    const st = STAGE, m = st.main, [low, up] = st.plats, s = Math.min(4, SC * CACHE_SHARP);
    const key = st.key || st.id;
    if (!pics[key] || pics[key].s !== s) {
      const x1 = Math.min(m.x1, low.x1) - 40, x2 = Math.max(m.x2, low.x2) + 40, y1 = up.y - 150, y2 = m.y + 6;
      pics[key] = cachedPic(x1, y1, x2 - x1, y2 - y1, c2 => foreCherryStatic(c2));
    }
    const k = pics[key];
    c.drawImage(k.cv, k.bx, k.by, k.bw, k.bh);
    foreCherryLanterns(c, t);
  };
}
