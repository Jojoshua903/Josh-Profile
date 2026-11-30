
;// ==================== fixes.js ====================
// ===== Fixes: long names on fighter select, Adelie's hair, Artis's face, Sheppard's belly button, victory poses =====

// skin filters are slow on lots of little shapes: same speed-up as perf2.js, for the drawings replaced below
const fixSprite = (() => {
  const SPR = document.createElement('canvas'), SX = SPR.getContext('2d');
  const BOX = { x: -100, y: -165, w: 200, h: 205 };
  return orig => function (c, p) {
    const flt = c.filter;
    if (!flt || flt === 'none' || c === SX) return orig(c, p);
    const m = c.getTransform(), s = Math.min(3, Math.max(0.6, Math.hypot(m.a, m.b), Math.hypot(m.c, m.d)));
    const w = Math.ceil(BOX.w * s), h = Math.ceil(BOX.h * s);
    if (SPR.width < w) SPR.width = w; if (SPR.height < h) SPR.height = h;
    SX.setTransform(1, 0, 0, 1, 0, 0); SX.clearRect(0, 0, w, h); SX.filter = 'none'; SX.globalAlpha = 1;
    SX.setTransform(s, 0, 0, s, -BOX.x * s, -BOX.y * s);
    if (p.mirror === undefined) p.mirror = m.a * m.d - m.b * m.c < 0;
    orig(SX, p);
    c.drawImage(SPR, 0, 0, w, h, BOX.x, BOX.y, BOX.w, BOX.h);
  };
})();

// ----- fighter select: long names wrap onto two lines and shrink until they fit their box -----
{
  const st = document.createElement('style');
  st.textContent = '.roster .card h3{white-space:normal;line-height:1.05;overflow:hidden;overflow-wrap:normal;flex:none;padding:0 1px}' +
    '.slot .nm{white-space:normal;line-height:1.05;overflow-wrap:normal}';
  document.head.appendChild(st);
}
function fitLines(el, max, min, lines) {
  let s = max; el.style.fontSize = s + 'px';
  if (!el.clientWidth) return; // not on screen yet: it gets fitted again once the grid is laid out
  const over = () => el.scrollWidth > el.clientWidth + 0.5 || el.scrollHeight > s * 1.05 * lines + 2;
  while (over() && s > min) { s -= 0.5; el.style.fontSize = s + 'px'; }
}
{
  const base = fitText;
  fitText = function (el, max, min) {
    if (el.matches && el.matches('.roster .card h3')) return fitLines(el, Math.min(max, 14), 7, 2);
    if (el.matches && el.matches('.slot .nm')) return fitLines(el, max, min, 2);
    return base(el, max, min);
  };
}
// the names used to be fitted before the grid had its final tile size; fit them again right after the layout
function fitCardNames() {
  document.querySelectorAll('.roster .card h3').forEach(h => {
    if (/<br/i.test(h.innerHTML)) h.innerHTML = h.innerHTML.replace(/<br\s*\/?>/gi, ' '); // HappyPing / & / Chabwick was three lines
    fitText(h, 14, 7);
  });
}
if (typeof layoutRoster === 'function') {
  const base = layoutRoster;
  layoutRoster = function () { base(); if (scr === 'select') fitCardNames(); };
}

// ----- victory screen: arms and flippers go up in a cheer instead of lying across the belly -----
{
  const base = limbAngle;
  const CHEER = new Set(['fwd', 'side', 'spc', 'grab']);
  limbAngle = function (p, idle) {
    if (typeof VIC !== 'undefined' && VIC.on && scr === 'results' && !p.hurt && CHEER.has(p.atk))
      return -2.55 + Math.sin(p.t * 0.25 + (p.atkT || 0) * 0.3) * 0.3;
    return base(p, idle);
  };
}

// ----- Fonjum & Adelie: Adelie gets six strands of hair standing straight up -----
function drawDuoHair(c, p) {
  const t = p.actT, an = p.anim, fs = p.run ? Math.sin(p.t * 0.35) * 5 : 0;
  const groove = p.run || p.air ? 0 : Math.sin(p.t * 0.2) * 1.2; // they bob to the beat
  const fly = an === 'fly' && t >= 3 && t < 32, sing = an === 'sing' && t < 22, beat = an === 'beat' && t < 20;
  const flap = fly ? Math.sin(p.t * 1.3) * 0.9 : 0;
  // --- Adelie, behind ---
  c.save(); c.translate(0, groove + (fly ? 8 : 0));
  ell(c, -17 - fs * 0.6, -2, 5, 2.5, '#f4a261'); ell(c, -8 + fs * 0.6, -2, 5, 2.5, '#f4a261');
  flipper(c, -24, -30, 0.5 + flap, 3.5, 9, '#1c2030');
  ell(c, -13, -24, 13, 20, '#1c2030'); ell(c, -10, -20, 9, 15, '#ffffff');
  ell(c, -6, -36, 7, 6, '#ffffff');
  eye(c, -6, -37, 3, p); poly(c, [[-1, -35], [5, -34], [-1, -32]], '#f28c28');
  // six thin black strands of hair standing straight up along the top of the head
  for (let i = 0; i < 6; i++) {
    const x = -19.5 + i * 2.6, u = (x + 13) / 13, top = -24 - 20 * Math.sqrt(Math.max(0, 1 - u * u));
    const sw = Math.sin(p.t * 0.1 + i) * 0.8, len = i === 2 || i === 3 ? 10 : 8;
    line(c, x, top + 2, x + sw, top - len, '#111111', 0.9);
  }
  // microphone arm: up to the beak when singing, bops forward on attacks
  const ma = sing ? -2.3 : p.atk && !an ? limbAngle(p) : beat ? -2.8 : -0.9 + Math.sin(p.t * 0.08) * 0.1;
  const [mx, my] = limbEnd(-3, -27, ma, 11);
  line(c, -3, -27, mx, my, '#1c2030', 5);
  line(c, mx, my, mx - Math.sin(ma) * 6, my + Math.cos(ma) * 6, '#3a3f4a', 2.5); ell(c, mx - Math.sin(ma) * 8, my + Math.cos(ma) * 8, 3.2, 3.2, '#9aa3b5');
  c.restore();
  // --- Fonjum the puffin, in front ---
  c.save(); c.translate(0, -groove);
  ell(c, 7 + fs, -2, 5.5, 2.6, '#ff7a1a'); ell(c, 17 - fs, -2, 5.5, 2.6, '#ff7a1a');
  ell(c, 12, -22, 14, 19, '#15161c'); ell(c, 15, -17, 9, 13, '#ffffff');
  ell(c, 12, -40, 12, 10, '#15161c'); ell(c, 17, -37, 8.5, 7.5, '#f2f2f2');
  eye(c, 18, -39, 2.6, p); poly(c, [[16, -42], [21, -41], [18, -40]], '#3a3f4a');
  // the big colourful puffin beak
  poly(c, [[22, -41], [35, -35.5], [22, -29]], '#f26b1d');
  poly(c, [[22, -41], [27, -39], [27, -31], [22, -29]], '#f4c430');
  line(c, 22, -41, 22, -29, '#8a8f98', 1.6);
  // wings: flap hard when flying, otherwise one holds the guitar
  if (fly) { flipper(c, 4, -30, -2.4 + flap, 4, 11, '#15161c'); flipper(c, 20, -30, 2.4 - flap, 4, 11, '#15161c'); }
  const swing = an === 'guitar';
  const ga = swing ? (t < 10 ? -2.7 : t < 16 ? -2.7 + (t - 10) / 6 * 3.3 : 0.6) : p.atk === 'side' || p.atk === 'fwd' ? limbAngle(p) : null;
  if (ga !== null) { // guitar used as a bat
    c.save(); c.translate(14, -28); c.rotate(ga);
    line(c, 0, 0, 0, 14, '#7a4e24', 3); ell(c, 0, 24, 8, 10, '#b5651d'); ell(c, 0, 26, 3, 3, '#3a2210');
    line(c, -2, 14, -2, 32, '#e9e9e9', 0.6); line(c, 2, 14, 2, 32, '#e9e9e9', 0.6);
    c.restore();
  } else if (!fly) { // guitar held across the body, strumming
    c.save(); c.translate(15, -18); c.rotate(-0.55);
    line(c, 4, 0, 26, 0, '#7a4e24', 3); poly(c, [[25, -2.5], [31, -3], [31, 3], [25, 2.5]], '#3a2210');
    ell(c, 0, 0, 9, 7.5, '#b5651d'); ell(c, 1, 0, 2.8, 2.8, '#3a2210');
    line(c, 4, -0.8, 28, -0.8, '#e9e9e9', 0.5); line(c, 4, 0.8, 28, 0.8, '#e9e9e9', 0.5);
    c.restore();
    flipper(c, 8, -28, -0.9 + (sing ? Math.sin(p.t * 0.9) * 0.4 : Math.sin(p.t * 0.2) * 0.15), 4, 10, '#15161c');
  }
  if (sing && typeof duoNote === 'function') { c.save(); c.translate(-8, -62 - (t % 11)); c.globalAlpha *= 0.8; duoNote(c, '♪', '#9b5de5', 13); c.restore(); }
  c.restore();
}
{ const d = CHARS.find(c => c.id === 'fonjum'); if (d) d.draw = fixSprite(drawDuoHair); }

// ----- Artis: an egg-shaped head, mostly taken up by a big dark-to-green nose, with two black eyes on top -----
function drawArtisHost(c, p) {
  const SK = '#b4b8bf', DK = '#7b8089', st = p.run ? Math.sin(p.t * 0.25) : 0, bob = p.run ? -Math.abs(st) * 3 : Math.sin(p.t * 0.05);
  c.save();
  // long legs with knees
  [[-1, DK], [1, SK]].forEach(([s, col]) => {
    const sw = st * s * 0.55, kx = 2 + Math.sin(sw) * 18 + 4, ky = -26, fx2 = Math.sin(sw) * 26, fy = -2;
    line(c, 0, -50 + bob, kx, ky + bob * 0.5, col, 5); line(c, kx, ky + bob * 0.5, fx2, fy, col, 4.5); ell(c, fx2 + 4, -1.5, 6, 2.5, col);
  });
  // thin torso
  c.save(); c.translate(0, bob);
  c.fillStyle = SK; c.beginPath(); c.roundRect(-7, -88, 14, 42, 7); c.fill();
  line(c, 0, -90, 0, -95, SK, 4);
  // egg-shaped head: narrow at the top, wide at the bottom
  c.beginPath(); c.moveTo(2, -120);
  c.bezierCurveTo(9, -120, 13, -104, 13, -99); c.bezierCurveTo(13, -93, 8, -90, 2, -90);
  c.bezierCurveTo(-4, -90, -9, -93, -9, -99); c.bezierCurveTo(-9, -104, -5, -120, 2, -120);
  c.closePath(); c.fillStyle = SK; c.fill();
  ell(c, -3, -113, 2.6, 1.8, 'rgba(255,255,255,.35)');
  // the big nose: the lower two thirds of the head, dark at the back turning green at the tip
  c.fillStyle = lg(c, -4, -106, 20, -94, [[0, '#14251a'], [0.45, '#2f6b3c'], [1, '#62c66f']]);
  c.beginPath(); c.ellipse(8, -99, 11, 9.5, -0.1, 0, Math.PI * 2); c.fill();
  ell(c, 12, -103, 3.2, 2, 'rgba(255,255,255,.3)', -0.3);
  ell(c, 15.5, -96, 1.6, 1.1, 'rgba(10,20,12,.6)');
  // two black eyes on top of the nose
  if (p.hurt) { eye(c, 3, -112, 2.2, p); eye(c, 9, -112, 2.2, p); }
  else if (((p.t + 70) % 230) < 6) { line(c, 1.5, -112, 4.5, -112, '#111', 1.4); line(c, 7.5, -112, 10.5, -112, '#111', 1.4); }
  else { ell(c, 3, -112, 1.7, 2.3, '#111'); ell(c, 9, -112, 1.7, 2.3, '#111'); ell(c, 3.5, -112.9, 0.6, 0.6, '#fff'); ell(c, 9.5, -112.9, 0.6, 0.6, '#fff'); }
  // a red bow tie
  poly(c, [[0, -86], [-8, -90], [-8, -82]], '#d62828'); poly(c, [[0, -86], [8, -90], [8, -82]], '#d62828'); ell(c, 0, -86, 2.4, 2.4, '#a61b1b');
  // very long arms that bend at the elbow; the front hand holds his microphone, which can fly out on its cord
  const cord = p.anim === 'noodle' ? Math.min(1, p.actT / 10) * (p.actT < 18 ? 1 : Math.max(0, 1 - (p.actT - 18) / 8)) : 0;
  const cards = p.anim === 'cards' && p.actT < 16, applause = p.anim === 'applause' && p.actT < 30;
  const back = cards ? -2.4 + Math.min(1, p.actT / 8) * 1.3 : applause ? -2.7 : 0.15 + Math.sin(p.t * 0.06) * 0.08;
  const front = cord ? -1.57 : applause ? -2.7 : p.atk ? limbAngle(p) : -0.3 + Math.sin(p.t * 0.06 + 1) * 0.08;
  [[-1, DK, back], [1, SK, front]].forEach(([s, col, a]) => {
    const [ex, ey] = limbEnd(0, -84, a, 26), [hx, hy] = limbEnd(ex, ey, a + 0.25, 26);
    line(c, 0, -84, ex, ey, col, 4); line(c, ex, ey, hx, hy, col, 3.6); ell(c, hx, hy, 4, 4, col);
    if (s < 0) return;
    const mx = hx + cord * 80, my = hy - cord * 4;
    if (cord) { c.beginPath(); c.moveTo(hx, hy); c.quadraticCurveTo((hx + mx) / 2, hy + 6 + 14 * (1 - cord), mx, my); c.strokeStyle = '#1d2340'; c.lineWidth = 1.4; c.stroke(); }
    line(c, mx - 1, my + 3, mx + 3, my - 6, '#2b2b33', 3); ell(c, mx + 4, my - 8, 3.8, 3.8, '#c0c7cf'); ell(c, mx + 3, my - 9, 1.2, 1.2, '#ffffff');
  });
  c.restore(); c.restore();
}
{ const d = CHARS.find(c => c.id === 'artis'); if (d) d.draw = fixSprite(drawArtisHost); }

// ----- Sheppard: a big wooden belly button with an X on it -----
{
  const d = CHARS.find(c => c.id === 'sheppard');
  if (d) {
    const base = d.draw;
    d.draw = function (c, p) {
      base(c, p);
      // the same waddle as the star body, so the button moves with it
      const rock = p.run ? Math.sin(p.t * 0.45) * 0.16 : p.air ? -0.08 : Math.sin(p.t * 0.05) * 0.02;
      c.save(); c.translate(0, -2); c.rotate(rock); c.translate(0, 2);
      const x = 0, y = -27, r = 6.5; // the middle of the star body
      c.fillStyle = rg(c, x - 2, y - 2, 1, r, [[0, '#d9a86c'], [0.7, '#a8733f'], [1, '#7a4c24']]);
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#5a3418'; c.lineWidth = 1.3; c.stroke();
      c.beginPath(); c.arc(x, y, r - 2, 0, Math.PI * 2); c.strokeStyle = 'rgba(90,52,24,.35)'; c.lineWidth = 0.8; c.stroke();
      line(c, x - 2.6, y - 2.6, x + 2.6, y + 2.6, '#4a2a12', 1.7); line(c, x + 2.6, y - 2.6, x - 2.6, y + 2.6, '#4a2a12', 1.7);
      c.restore();
    };
  }
}

// ----- pause menu: one highlighted cursor for keyboard, controller and mouse -----
// keyboard: W/S/A/D or arrows choose · Enter/Space/F select · G back · controller: stick/D-pad choose · A select · B back · + move on
let pauseLock = 0; // ignore controllers for a moment after pausing, so a button held in the fight doesn't press anything
{
  const base = openPause;
  openPause = function () {
    base(); pauseLock = 10; NAV.rep = [{}, {}]; navClear();
    const L = navLayer(); if (L) navSet(navCands(L).find(e => e.id === 'btnResume') || null);
  };
  $('pauseKeysTip').innerHTML = '<kbd>W</kbd><kbd>S</kbd> / <kbd>↑</kbd><kbd>↓</kbd> choose · <kbd>Enter</kbd> / <kbd>F</kbd> select · <kbd>G</kbd> back · <kbd>Esc</kbd> move on · <kbd>M</kbd> moves · <kbd>N</kbd> all moves · <kbd>R</kbd> restart';
  $('pausePadTip').innerHTML = 'Controller: stick or <kbd>D-pad</kbd> choose · <kbd>A</kbd> select · <kbd>B</kbd> back · <kbd>+</kbd> move on · <kbd>−</kbd> moves · <kbd>X</kbd>/<kbd>Y</kbd> all moves';
}
const pauseResume = () => { if (settingsOpen()) closeSettings(); else { togglePausePanel(false); resumeFight(); } };
function pausePad() {
  PAD.prev = PAD.cur; PAD.cur = PAD.use[0] || PAD.use[1] ? readPads() : [{}, {}];
  const L = allMovesOpen() ? null : navLayer(), cands = L ? navSync(L) : null;
  if (!L && NAV.el) navClear();
  if (pauseLock > 0) { pauseLock--; return; }
  for (const p of [0, 1]) {
    if (!PAD.use[p] || scr !== 'paused') continue;
    const c = PAD.cur[p], e = k => padEdge(k, p), DP = { l: 'dpL', r: 'dpR', u: 'dpU', d: 'dpD' };
    const rp = k => { const n = NAV.rep[p][k] = c[k] || c[DP[k]] ? (NAV.rep[p][k] || 0) + 1 : 0; return n === 1 || n > 20 && n % 6 === 0; };
    const dir = [['l', -1, 0], ['r', 1, 0], ['u', 0, -1], ['d', 0, 1]].filter(([k]) => rp(k))[0];
    if (e('plus')) return pauseResume();
    if (e('minus')) return onMenuKey('KeyM');
    if (!L) { // All moves: left / right flips fighters, A / B / X / Y go back
      if (dir && dir[1]) stepAllMoves(dir[1]);
      if (e('atk') || e('spc') || e('jump')) return togglePausePanel(false);
      continue;
    }
    if (dir) { const nx = navStep(cands, dir[1], dir[2]); if (nx) { navSet(nx); tone(880, 0.03, 'triangle', 0.025); } }
    if (e('atk')) return navPress(NAV.el);
    if (e('spc')) return navBack(L[0]);
    if (e('jump') && L[0].id === 'pauseMain') return onMenuKey('KeyN');
  }
}
{
  const base = onMenuKey, OK = ['Enter', 'Space', 'KeyF', 'KeyK'], BACK = ['KeyG', 'KeyL', 'Backspace'];
  const DIR = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
  onMenuKey = function (code) {
    const L = scr === 'paused' && !allMovesOpen() ? navLayer() : null;
    if (!L || !(DIR[code] || OK.includes(code) || BACK.includes(code))) return base(code);
    const cands = navSync(L);
    if (DIR[code]) { const nx = navStep(cands, ...DIR[code]); if (nx) { navSet(nx); tone(880, 0.03, 'triangle', 0.025); } }
    else if (OK.includes(code)) { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); navPress(NAV.el); }
    else navBack(L[0]);
  };
}
addEventListener('mouseover', e => { // the mouse moves the same cursor
  const b = scr === 'paused' && e.target.closest && e.target.closest('#pause button, #setModal button');
  if (b && navShown(b)) navSet(b);
});
{ // the whole pause screen goes through pausePad; X / Y start the fight once both fighters are locked in
  const base = pollPad;
  pollPad = function () {
    if (scr === 'paused') return pausePad();
    base();
    if (scr === 'select' && fightReady() && [0, 1].some(p => PAD.use[p] && padEdge('jump', p))) openStages();
  };
}

// ----- fighter select: a Random card, and a "ready" screen over the roster instead of the FIGHT! button -----
function drawRandomCard(c, p) {
  ell(c, 0, -2, 18, 4, 'rgba(29,35,64,.18)');
  c.save(); c.translate(0, -34 + Math.sin(p.t * 0.08) * 2); c.rotate(Math.sin(p.t * 0.05) * 0.08);
  ell(c, 0, 0, 28, 28, '#1d2340'); ell(c, 0, 0, 24, 24, '#f4b41a');
  c.font = 'bold 40px "Cooper Black", Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineWidth = 5; c.strokeStyle = '#1d2340'; c.strokeText('?', 0, 3); c.fillStyle = '#fff'; c.fillText('?', 0, 3);
  c.restore();
}
CHARS.push({ id: 'random', name: 'Random', color: '#d68a00', accent: '#f4b41a', draw: drawRandomCard, w: 44, h: 64, stats: {}, atk: {},
  specialName: '?', upName: '?', skins: [{ name: 'Surprise', f: 'none', dot: '#f4b41a' }] });
const isRnd = i => !!CHARS[i] && CHARS[i].id === 'random';
const fightReady = () => sel.ready[0] && sel.ready[1] && !(typeof ARC !== 'undefined' && ARC.picking);
// code that picks from every fighter (arcade ladder, Random button) never sees the Random card
const noRandom = fn => function (...a) {
  const i = CHARS.findIndex(c => c.id === 'random'); if (i < 0) return fn.apply(this, a);
  const [r] = CHARS.splice(i, 1);
  try { return fn.apply(this, a); } finally { CHARS.splice(i, 0, r); }
};
arcBegin = noRandom(arcBegin);
$('btnRandom').onclick = noRandom($('btnRandom').onclick);
sel.rndCard = [false, false];
{ // locking in the Random card picks a secret random unlocked fighter and skin
  const base = lock;
  lock = function (s) {
    if (!isRnd(sel.cur[s])) { sel.rndCard[s] = false; return base(s); }
    const open = CHARS.map((c, i) => i).filter(i => !isRnd(i) && !isLocked(CHARS[i])), i = open[Math.floor(Math.random() * open.length)];
    sel.cur[s] = i; sel.skin[s] = Math.floor(Math.random() * CHARS[i].skins.length); sel.rndCard[s] = true;
    base(s);
    if (sel.ready[s]) { sel.hidden[s] = true; refreshSelect(); }
  };
}
{ // picking again puts the cursor back on the Random card
  const base = unlock;
  unlock = function () {
    base();
    [0, 1].forEach(s => { if (!sel.ready[s] && sel.rndCard[s]) { sel.rndCard[s] = false; sel.cur[s] = CHARS.length - 1; sel.skin[s] = 0; } });
    refreshSelect();
  };
}
{ const base = slotStatsHTML; slotStatsHTML = c => c.id === 'random' ? '<div class="slock">🎲 Picks a random unlocked fighter and skin. It stays secret until the fight starts.</div>' : base(c); }
stepAllMoves = function (d) {
  const n = CHARS.length; amIdx = (amIdx + d + n) % n; if (isRnd(amIdx)) amIdx = (amIdx + d + n) % n;
  tone(660, 0.05, 'triangle', 0.04); renderAllMoves();
};
{ const base = renderAllMoves; renderAllMoves = function () { if (isRnd(amIdx)) amIdx = 0; base(); $('amCount').textContent = `${amIdx + 1} / ${CHARS.length - 1}`; }; }
{
  const base = openSelect;
  openSelect = function (mode) { base(mode); const n = $('rosterCount'); if (n) n.textContent = `${CHARS.filter(c => c.id !== 'random' && !isLocked(c)).length} / ${CHARS.length - 1} unlocked`; };
}
{ // the ready screen covers only the fighter grid, so both players' stats stay visible
  const st = document.createElement('style');
  st.textContent = '#btnFight{display:none!important}#select>.sHead{grid-row:1}#roster{grid-row:2;grid-column:1}#select>.slots{grid-row:3}' +
    '#fightGo{grid-row:2;grid-column:1;z-index:4;display:none;align-items:center;justify-content:center;background:rgba(29,35,64,.55);border-radius:18px;cursor:pointer}#fightGo.on{display:flex}' +
    '#fightGo .box{padding:18px 34px;text-align:center;display:flex;flex-direction:column;gap:9px;align-items:center;transform:rotate(-1.5deg)}' +
    '#fightGo h3{font-family:var(--display);font-weight:normal;font-size:clamp(34px,8vh,64px);margin:0;color:var(--red);text-shadow:3px 3px 0 var(--ink)}' +
    '#fightGo .how{font-weight:700;font-size:17px}#fightGo .how kbd{font-size:15px}';
  document.head.appendChild(st);
  const go = document.createElement('div'); go.id = 'fightGo';
  go.innerHTML = '<div class="box sticker"><h3>Ready to fight!</h3><div class="how">Controller: press <kbd>X</kbd> or <kbd>Y</kbd> to start</div>' +
    '<div class="how">Keyboard: press <kbd>Enter</kbd> or <kbd>Space</kbd> to start (or click here)</div>' +
    '<div class="pauseBtns"><button class="red" id="fightGoStart">Start! <kbd>Enter</kbd></button><button id="fightGoBack">Pick again</button></div>' +
    '<div class="tip">Changed your mind? <kbd>B</kbd> on the controller, <kbd>G</kbd> for Player 1 or <kbd>L</kbd> for Player 2 picks again. Clicking next to this box lets both players pick again.</div></div>';
  $('roster').after(go);
  go.onclick = e => { if (e.target === go) unlockAll(); }; // the dimmed area around the box: change your mind
  $('fightGoStart').onclick = () => openStages();
  $('fightGoBack').onclick = () => unlockAll();
  const base = refreshSelect;
  refreshSelect = function () { base(); go.classList.toggle('on', fightReady()); };
}
// unlock one player's own fighter (a Random pick goes back to the Random card)
function unlockSlot(s) {
  if (!sel.ready[s]) return;
  sel.ready[s] = false; sel.hidden[s] = false;
  if (sel.rndCard[s]) { sel.rndCard[s] = false; sel.cur[s] = CHARS.length - 1; sel.skin[s] = 0; }
  tone(440, 0.06, 'triangle', 0.04); refreshSelect();
}
function unlockAll() { [1, 0].forEach(unlockSlot); }
// B (G / L on the keyboard) unlocks your fighter if it is locked in; with nothing locked it goes back to the main menu
function selectToMenu() { tone(440, 0.06, 'triangle', 0.04); show('title'); game = null; }
{
  const base = onMenuKey;
  onMenuKey = function (code) {
    if (scr === 'select' && !(typeof settingsOpen === 'function' && settingsOpen())) {
      const p2 = cfg.mode === '2p' && MAPS[1].spc.includes(code);
      if (code === 'KeyG' || p2) {
        const s = p2 ? 1 : cfg.mode === '2p' ? 0 : sel.ready[1] ? 1 : sel.ready[0] ? 0 : -1;
        if (s >= 0 && sel.ready[s]) unlockSlot(s); else selectToMenu();
        return;
      }
      // when both are locked in, left / right (stick, A/D or arrows) change the stocks
      const d = { KeyA: -1, ArrowLeft: -1, KeyD: 1, ArrowRight: 1 }[code];
      if (d && fightReady()) { const v = [1, 2, 3, 5], i = v.indexOf(cfg.stocks); cfg.stocks = v[Math.max(0, Math.min(v.length - 1, i + d))]; chips('stockChips', v, 'stocks'); tone(620 + d * 60, 0.06, 'triangle', 0.04); return; }
    }
    base(code);
  };
}
{ // no Random / Back buttons; the stocks are only chosen on the ready screen, once both fighters are locked in
  const st = document.createElement('style');
  st.textContent = '#btnRandom,#btnBack{display:none!important}#fightGo .grp{display:flex;align-items:center;gap:8px;font-weight:700;font-size:15px;text-transform:uppercase;letter-spacing:.08em}' +
    '#fightGo .grp>span{display:flex;gap:6px;text-transform:none;letter-spacing:0}';
  document.head.appendChild(st);
  const grp = $('stockChips').closest('.grp');
  $('fightGo').querySelector('h3').after(grp);
  grp.insertAdjacentHTML('beforeend', '<em class="tip" style="font-style:normal">stick / <kbd>A</kbd><kbd>D</kbd> / <kbd>←</kbd><kbd>→</kbd></em>');
  $('fightGo').querySelector('.box > .tip').innerHTML = 'Changed your mind? <kbd>B</kbd> on the controller, <kbd>G</kbd> for Player 1 or <kbd>L</kbd> for Player 2 picks again. With nothing locked in, <kbd>B</kbd> / <kbd>G</kbd> goes back to the main menu.';
}

// ----- the ready box: only how to start, plus stocks and (in Vs Bot) the bot level; the controller cursor stays inside it -----
{
  const go = $('fightGo'), box = go.querySelector('.box'), hows = box.querySelectorAll('.how');
  const st = document.createElement('style');
  st.textContent = '#fightGo .pauseBtns,#fightGo .box>.tip,#fightGo .grp>em{display:none!important}#fightGo .box{cursor:pointer}' +
    '#fightGo .grp .chip{cursor:pointer}.nameRow select:disabled{opacity:.55;cursor:not-allowed}';
  document.head.appendChild(st);
  const bot = $('botGrp'); bot.classList.add('grp'); box.querySelector('.grp').after(bot); // keeps its own show / hide for Vs Bot
  hows[0].innerHTML = 'Controller: stick to choose · <kbd>A</kbd> to set · <kbd>X</kbd> or <kbd>Y</kbd> to start';
  hows[1].innerHTML = 'Keyboard: <kbd>A</kbd><kbd>D</kbd> stocks' + ' <span class="botKeys">· <kbd>W</kbd><kbd>S</kbd> bot level</span> · <kbd>Enter</kbd> or <kbd>Space</kbd> to start';
  go.onclick = e => { if (e.target === go) unlockAll(); else if (!e.target.closest('button')) openStages(); }; // click the box to start
  const base = refreshSelect;
  refreshSelect = function () {
    base();
    const on = fightReady();
    box.querySelector('.botKeys').style.display = cfg.mode === 'bot' ? '' : 'none';
    // names can't be changed on the ready screen
    document.querySelectorAll('.nameRow select, .nameRow input, .nameRow button').forEach(el => { el.disabled = on; });
    if (!on && NAV.root === go) navClear();
  };
}
{ // keyboard W / S changes the bot level on the ready screen
  const base = onMenuKey;
  onMenuKey = function (code) {
    const d = { KeyW: -1, ArrowUp: -1, KeyS: 1, ArrowDown: 1 }[code];
    if (d && scr === 'select' && fightReady() && cfg.mode === 'bot') {
      cfg.botLevel = Math.max(0, Math.min(2, cfg.botLevel + d)); chips('botChips', [0, 1, 2], 'botLevel', ['Easy', 'Normal', 'Hard']); refreshSelect(); tone(620 - d * 60, 0.06, 'triangle', 0.04); return;
    }
    base(code);
  };
}
// controllers on the ready screen: the stick only moves between the stock and bot level chips
function readyPad() {
  PAD.prev = PAD.cur; PAD.cur = readPads();
  const go = $('fightGo'), cands = navSync([go, '.grp button']);
  for (const p of [0, 1]) {
    if (!PAD.use[p]) continue;
    const c = PAD.cur[p], e = k => padEdge(k, p), DP = { l: 'dpL', r: 'dpR', u: 'dpU', d: 'dpD' };
    const rp = k => { const n = NAV.rep[p][k] = c[k] || c[DP[k]] ? (NAV.rep[p][k] || 0) + 1 : 0; return n === 1 || n > 20 && n % 6 === 0; };
    if (['atk', 'spc', 'jump', 'plus'].some(e) && typeof ac === 'function') ac();
    const dir = [['l', -1, 0], ['r', 1, 0], ['u', 0, -1], ['d', 0, 1]].filter(([k]) => rp(k))[0];
    if (dir) { const nx = navStep(cands, dir[1], dir[2]); if (nx) { navSet(nx); tone(880, 0.03, 'triangle', 0.025); } }
    if (e('jump') || e('plus')) return openStages();
    if (e('atk')) { navPress(NAV.el); return; }
    if (e('spc')) return onMenuKey(cfg.mode === '2p' && p === 1 ? 'KeyL' : 'KeyG');
  }
}
{
  const base = pollPad;
  pollPad = function () {
    if (scr === 'select' && fightReady() && (PAD.use[0] || PAD.use[1])) return readyPad();
    if (NAV.root === $('fightGo')) navClear();
    base();
  };
}
{ // in 2 Players, G (or Player 1's B) unlocks Player 1's own fighter, L (or Player 2's B) unlocks Player 2's
  const base = onMenuKey;
  onMenuKey = function (code) {
    if (scr === 'select' && cfg.mode === '2p' && !(typeof ARC !== 'undefined' && ARC.picking)) {
      if (code === 'KeyG' && sel.ready[0]) return unlockSlot(0);
      if (MAPS[1].spc.includes(code) && sel.ready[1]) return unlockSlot(1);
    }
    base(code);
  };
}
