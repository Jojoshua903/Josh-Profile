// ===== Revamped menus: everything fits on one screen, nothing scrolls =====

// ----- fighter grid: picks the column count that gives the biggest tiles that still fit -----
const TILE_RATIO = 0.86, TILE_MAX = 150; // tile width / height, biggest tile width in px
function layoutRoster() {
  const r = $('roster');
  if (!r || scr !== 'select') return;
  const n = r.children.length, W0 = r.clientWidth, H0 = r.clientHeight;
  if (!n || !W0 || !H0) return;
  const gap = Math.round(Math.max(6, Math.min(11, H0 / 50)));
  let best = null, roomy = null;
  for (let cols = 3; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const w = Math.min((W0 - gap * (cols - 1)) / cols, (H0 - gap * (rows - 1)) / rows * TILE_RATIO);
    if (!best || w > best.w) best = { cols, w };
    if (w >= TILE_MAX) roomy = { cols, w: TILE_MAX }; // big window: as few rows as possible at full size
  }
  const pick = roomy || best, w = Math.floor(Math.min(pick.w, TILE_MAX));
  r.style.gap = gap + 'px';
  r.dataset.cols = pick.cols; // controllers use this to move up and down a row
  r.style.gridTemplateColumns = `repeat(${pick.cols}, ${w}px)`;
  r.style.gridAutoRows = Math.floor(w / TILE_RATIO) + 'px';
}
{
  const base = buildRoster;
  buildRoster = function () { base(); requestAnimationFrame(layoutRoster); };
}
addEventListener('resize', () => requestAnimationFrame(layoutRoster));
// names on the small tiles start smaller
{
  const base = fitText;
  fitText = function (el, max, min) {
    if (el.closest && el.closest('.roster')) return base(el, Math.min(max, 14), Math.min(min, 8));
    return base(el, max, min);
  };
}

// controller players see controller buttons in their slot's hint line
{
  const base = refreshSelect;
  const PAD_HINT = 'stick fighter · <kbd>D-pad</kbd> skin · <kbd>A</kbd> lock · <kbd>X</kbd> options';
  refreshSelect = function () {
    base();
    [0, 1].forEach(s => {
      const p = cfg.mode === 'bot' ? 0 : s, st = document.querySelector('#slot' + (s + 1) + ' .st');
      if (!st || !PAD.use[p] || sel.ready[s] || !st.querySelector('kbd')) return; // only swap the key hints
      st.innerHTML = cfg.mode === 'bot' && s === 1 ? 'P1 picks the CPU: ' + PAD_HINT : PAD_HINT;
    });
  };
}


// ----- how to play panel (H on the title screen) -----
function setHow(on) { $('howTo').style.display = on ? 'flex' : 'none'; }
const howOpen = () => $('howTo').style.display === 'flex';
$('btnHow').onclick = () => { ac(); setHow(true); };
$('btnHowClose').onclick = () => setHow(false);
$('howTo').onclick = e => { if (e.target.id === 'howTo') setHow(false); };
{
  const base = onMenuKey;
  onMenuKey = function (code) {
    if (scr === 'title' && $('title').classList.contains('on')) {
      if (code === 'KeyH') { setHow(!howOpen()); return; }
      if (howOpen() && code === 'Escape') { setHow(false); return; }
    }
    base(code);
  };
}

// ----- stage screen: the big card shows the stage under the cursor -----
function updateStageInfo() {
  const s = STAGES[sel.stageCur]; if (!s) return;
  $('stageName').textContent = s.name;
  $('stageSub').textContent = s.sub;
  $('stageNum').textContent = ` ${sel.stageCur + 1}/${STAGES.length}`;
}
{
  const base = refreshStages;
  refreshStages = function () { base(); updateStageInfo(); };
}

// ----- hooks when a screen opens -----
{
  const base = show;
  show = function (id) {
    base(id);
    if (id === 'select') requestAnimationFrame(layoutRoster);
    if (id === 'title') setHow(false);
    if (id === 'stages') updateStageInfo();
  };
}
updateStageInfo();

// ----- pause screen moves: a card per fighter with only their four special moves -----
function specialMoves(f) {
  const d = f.def, p = f.idx ? 1 : 0, K = KEYS[p], pad = PAD.use[p];
  const B = pad ? 'B' : K.spc, L = pad ? '←' : K.l, R = pad ? '→' : K.r, U = pad ? '↑' : K.u, D = pad ? '↓' : K.d;
  const k = s => `<kbd>${s}</kbd>`, side = SIDE_SPC[d.id], down = DOWN_SPC[d.id];
  return [
    ['neutral', 'Neutral', k(B), d.specialName, SPC_DESC[d.special]],
    ['side', 'Side', k(L) + k(R) + '+' + k(B), side && side.name, side && side.desc],
    ['up', 'Up · recovery', k(U) + '+' + k(B), d.upName, d.upDesc || UP_DESC[d.upSpecial]],
    ['down', 'Down', k(D) + '+' + k(B), down && down.name, down && down.desc]
  ].filter(m => m[3]);
}
movesHTML = function (f) {
  const d = f.def, who = f.brain ? 'CPU' : 'Player ' + (f.idx + 1), col = f.brain ? 'var(--cpu)' : f.idx ? 'var(--p2)' : 'var(--p1)';
  const tiles = specialMoves(f).map(([cls, label, keys, name, desc]) =>
    `<div class="stile ${cls}"><div class="sk">${keys}<i>${label}</i></div><b>${name}</b>${desc ? `<p>${desc}</p>` : ''}</div>`).join('');
  return `<div class="mcol" style="--fc:${d.color}"><div class="mhead"><canvas width="128" height="128" data-i="${f.idx}"></canvas>` +
    `<div><span style="color:${col}">${who}</span><b>${d.name}</b>${d.tag ? `<em>${d.tag}</em>` : ''}</div></div><div class="sgrid">${tiles}</div></div>`;
};

// ----- fighter stats live inside each player panel, for whichever fighter that player is on -----
function slotStatsHTML(c) {
  if (isLocked(c)) return `<div class="slock">🔒 ${c.lock.text}</div>`;
  const st = c.stats || {}, bar = (k, v) => `<div class="srow"><span>${k}</span><i><b style="width:${(v || 0) * 20}%;background:${c.color}"></b></i><em>${v || 0}/5</em></div>`;
  const side = SIDE_SPC[c.id], down = DOWN_SPC[c.id], mv = (k, n) => n ? `<div class="smv"><b>${k}</b>${n}</div>` : '';
  return bar('Power', st.power) + bar('Speed', st.speed) + bar('Weight', st.weight) +
    mv('Special', c.specialName) + mv('Side', side && side.name) + mv('Up', c.upName) + mv('Down', down && down.name);
}
{
  const base = refreshSelect;
  refreshSelect = function () {
    base();
    [0, 1].forEach(s => {
      const slot = $('slot' + (s + 1)); if (!slot) return;
      let box = slot.querySelector('.sStats');
      if (!box) { box = document.createElement('div'); box.className = 'sStats'; slot.appendChild(box); }
      const c = CHARS[sel.ready[s] ? sel.pick[s] : sel.cur[s]];
      const hidden = !c || (s === 1 && cfg.mode === 'bot' && !sel.ready[0]) || isHidden(s);
      const html = hidden ? '' : slotStatsHTML(c);
      if (box.innerHTML !== html) box.innerHTML = html;
    });
  };
}
