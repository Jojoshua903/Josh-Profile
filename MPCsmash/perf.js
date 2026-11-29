// ===== Stage sizes: small (2 players), medium (3-4), big (5-6) =====
const STAGE_SIZES = {
  small: { f: 1, label: 'Small', who: '2 players' },
  medium: { f: 1.4, label: 'Medium', who: '3–4 players' },
  big: { f: 1.8, label: 'Big', who: '5–6 players' }
};
cfg.stageSize = 'small';
function sizedStage(s, size) {
  const f = (STAGE_SIZES[size] || STAGE_SIZES.small).f;
  if (f === 1) return s;
  const cx = s.cx, sc = x => cx + (x - cx) * f;
  const main = Object.assign({}, s.main, { x1: sc(s.main.x1), x2: sc(s.main.x2) });
  const plats = s.plats.map(p => Object.assign({}, p, { x1: sc(p.x1), x2: sc(p.x2) }));
  if (size === 'big') { // extra high ledges near both ends
    const w = 150, y = Math.min(...s.plats.map(p => p.y)) + 10;
    plats.push({ x1: main.x1 + 50, x2: main.x1 + 50 + w, y }, { x1: main.x2 - 50 - w, x2: main.x2 - 50, y });
  }
  const blast = { l: cx - (cx - BLAST.l) * f, r: cx + (BLAST.r - cx) * f, t: BLAST.t - (f - 1) * 220, b: BLAST.b + (f - 1) * 160 };
  return Object.assign(Object.create(s), { main, plats, all: [main, ...plats], blast, key: s.id + '-' + size, sizeF: f });
}
function renderSizeChips() {
  const box = $('sizeChips'); box.innerHTML = '';
  Object.entries(STAGE_SIZES).forEach(([k, v]) => {
    const b = document.createElement('button'); b.className = 'chip' + (cfg.stageSize === k ? ' sel' : '');
    b.innerHTML = `${v.label}<small>${v.who}</small>`;
    b.onclick = () => { cfg.stageSize = k; renderSizeChips(); tone(520 + v.f * 200, 0.07, 'triangle', 0.04); };
    box.appendChild(b);
  });
}
renderSizeChips();
function cycleSize() { const ks = Object.keys(STAGE_SIZES); cfg.stageSize = ks[(ks.indexOf(cfg.stageSize) + 1) % ks.length]; renderSizeChips(); tone(620, 0.07, 'triangle', 0.04); }
{ // press 2 on the stage screen to change size
  const prevKey = onMenuKey;
  onMenuKey = function (code) { if (scr === 'stages' && !musicOpen && code === 'Digit2') { cycleSize(); return; } prevKey(code); };
}

// ===== Smooth stage select: build backgrounds in the background, cache thumbnails =====
const THUMB_KEY = 'mpcSmash.thumbs.v3';
let thumbStore = {};
try { thumbStore = JSON.parse(localStorage.getItem(THUMB_KEY)) || {}; } catch (e) { }
// thumbnails saved from an earlier visit load instantly as pictures
STAGES.forEach(s => {
  if (!thumbStore[s.id]) return;
  const img = new Image(); img.onload = () => { if (!thumbCache[s.id]) thumbCache[s.id] = img; }; img.src = thumbStore[s.id];
});
const whenIdle = window.requestIdleCallback ? fn => requestIdleCallback(fn, { timeout: 1200 }) : fn => setTimeout(fn, 40);
const warmQueue = []; let warming = false;
function warm(s, urgent) {
  if (bgCache[s.id] && thumbCache[s.id]) return;
  const i = warmQueue.indexOf(s); if (i >= 0) warmQueue.splice(i, 1);
  urgent ? warmQueue.unshift(s) : warmQueue.push(s);
  pump();
}
function pump() {
  if (warming || !warmQueue.length) return;
  warming = true;
  whenIdle(() => {
    const s = warmQueue.shift();
    try {
      stageBg(s);
      if (!bodyCache[s.id]) bodyCache[s.id] = renderBody(s);
      if (!thumbCache[s.id]) {
        const cv2 = makeThumb(s); thumbCache[s.id] = cv2;
        try { thumbStore[s.id] = cv2.toDataURL('image/jpeg', 0.82); localStorage.setItem(THUMB_KEY, JSON.stringify(thumbStore)); } catch (e) { }
      }
    } catch (e) { console.warn('stage warm-up failed', s.id, e); }
    warming = false;
    if (scr === 'stages') { thumbsDone = 0; refreshStages(); }
    setTimeout(pump, 30);
  });
}
// start preparing every stage while players are still on the menus
setTimeout(() => STAGES.forEach(s => warm(s)), 800);

drawThumbs = function () {
  document.querySelectorAll('.scard canvas').forEach((cv2, i) => {
    const s = STAGES[i], c = cv2.getContext('2d'), img = thumbCache[s.id];
    if (cv2.dataset.done === s.id) return;
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (img) { c.clearRect(0, 0, 384, 216); c.drawImage(img, 0, 0, 384, 216); cv2.dataset.done = s.id; return; }
    // placeholder while it's being prepared
    c.fillStyle = lg(c, 0, 0, 0, 216, [[0, '#cfe6f5'], [1, '#fde3cf']]); c.fillRect(0, 0, 384, 216);
    c.fillStyle = 'rgba(29,35,64,.55)'; c.font = 'bold 18px Bahnschrift, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('Preparing' + '.'.repeat(1 + Math.floor(frame / 20) % 3), 192, 108);
    warm(s);
  });
};
// only switch the big backdrop once that stage is ready, so hovering never freezes the menu
refreshStages = function () {
  document.querySelectorAll('.scard').forEach((el, i) => el.classList.toggle('on', i === sel.stageCur));
  const s = STAGES[sel.stageCur];
  if (game) return;
  if (bgCache[s.id]) STAGE = s; else warm(s, true);
};
