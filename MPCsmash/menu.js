// ===== Menus =====
const $ = id => document.getElementById(id);
function show(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id));
  if (id) scr = id;
  if (id !== 'select') hideHoverStats();
}
const sel = { pick: [0, 1], cur: [0, 1], ready: [false, false], skin: [0, 0], stage: 0, stageCur: 0, hidden: [false, false] };
const isHidden = s => sel.ready[s] && sel.hidden[s]; // random picks stay secret until the fight starts

// ----- unlock progress (kept in this browser) -----
const SAVE_KEY = 'mpcSmash.v1';
let save = { matches: 0, unlocked: {} };
try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s) save = Object.assign(save, s); } catch (e) { }
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { } }
const isLocked = c => !!(c.lock && !save.unlocked[c.lock.key]);
function recordMatch(g) {
  save.matches++;
  g.newly = [];
  const unlock = k => { if (!save.unlocked[k]) { save.unlocked[k] = true; g.newly.push(CHARS.find(c => c.lock && c.lock.key === k)); } };
  if (save.matches >= 2) unlock('mickey');
  if (g.mode === 'bot' && g.botLevel >= 1 && g.winner && !g.winner.brain) unlock('sheppard');
  // secret fighters
  save.kos = (save.kos || 0) + g.fighters.filter(f => !f.brain).reduce((n, f) => n + f.kos, 0);
  const champ = g.winner && !g.winner.brain ? g.winner.def.id : null;
  if (['nono', 'gale', 'holliedee', 'waddles'].includes(champ)) unlock('waddles');
  if (save.matches >= 5) unlock('pato');
  if (champ && STAGE.id === 'reef') unlock('verano');
  if (save.kos >= 10) unlock('rosa');
  if (champ === 'owa') unlock('platana');
  if (['pato', 'verano', 'rosa', 'platana'].every(k => save.unlocked[k])) unlock('mi');
  if (g.mode === 'bot' && g.botLevel === 2 && champ) save.hardWins = (save.hardWins || 0) + 1;
  if (champ === 'holliedee') unlock('peanut');
  if (champ === 'cocodun') unlock('ebidun');
  if (save.matches >= 15) unlock('sambammerham');
  if (champ && STAGE.id === 'street') unlock('pumpkindun');
  if (save.unlocked.ebidun && save.unlocked.pumpkindun) unlock('pisangdun');
  if ((save.hardWins || 0) >= 3) unlock('happyping');
  if (save.matches >= 25) unlock('xping');
  if (champ === 'pumpkindun') unlock('brocodun');
  // the newest secret fighters (Platte Tys to Celeste)
  if (champ === 'owen') unlock('plattetys');
  if (save.matches >= 10) unlock('heyman');
  if (save.kos >= 25) unlock('artis');
  if (champ && STAGE.id === 'koefort') unlock('cptdodo');
  if (champ === 'minnie' || champ === 'mickey') unlock('simo');
  if (champ && STAGE.id === 'cherry') unlock('hope');
  if (save.matches >= 20) unlock('pongo');
  if (champ === 'heyman') unlock('celeste');
  // Fonjum & Adelie, Leon, Slalie and Ben
  if (save.matches >= 30) unlock('fonjum');
  if (champ === 'bagheera') unlock('leon');
  if (champ === 'hope') unlock('slalie');
  if (champ && STAGE.id === 'street') unlock('ben');
  // stats for each in-game name
  save.nameStats = save.nameStats || {};
  g.fighters.forEach(f => {
    if (f.brain || !f.tag) return;
    const s = save.nameStats[f.tag] = save.nameStats[f.tag] || { matches: 0, wins: 0, kos: 0, falls: 0, dmg: 0, fav: {} };
    s.matches++; if (g.winner === f) s.wins++;
    s.kos += f.kos; s.falls += f.falls; s.dmg += Math.round(f.dealt);
    s.fav[f.def.id] = (s.fav[f.def.id] || 0) + 1;
  });
  persist();
}

// ----- roster cards -----
const roster = $('roster');
function buildRoster() {
  roster.innerHTML = '';
  CHARS.forEach((c, i) => {
    const el = document.createElement('div'), lk = isLocked(c);
    el.className = 'card' + (lk ? ' locked' : ''); el.dataset.i = i;
    const bar = (k, v) => `<div class="stat">${k}<i><b style="width:${v * 20}%;background:${c.color}"></b></i></div>`;
    el.innerHTML = `<span class="cur c1">P1</span><span class="cur c2">P2</span>
      <canvas width="200" height="150" style="background:${c.id === 'cocodun' ? 'transparent' : c.accent + '22'}"></canvas>` + (lk
        ? `<h3>???</h3><div class="tag">🔒 ${c.lock.text}</div>`
        : `<h3 style="color:${c.color}">${c.cardName || c.name}</h3>`);
    el.onclick = () => { ac(); const s = activeSlot(); if (s < 0) return; sel.cur[s] = i; lock(s); };
    el.onmouseenter = () => { showHoverStats(c, lk); const s = activeSlot(); if (s >= 0) { sel.cur[s] = i; refreshSelect(); } };
    el.onmouseleave = hideHoverStats;
    roster.appendChild(el);
  });
}
const activeSlot = () => !sel.ready[0] ? 0 : !sel.ready[1] ? 1 : -1;
// stats panel at the bottom left, shown while the mouse is over a fighter
function showHoverStats(c, lk) {
  const box = $('hoverStats');
  const bar = (k, v) => `<div class="hrow"><span>${k}</span><i><b style="width:${v * 20}%;background:${c.color}"></b></i><em>${v}/5</em></div>`;
  box.innerHTML = lk
    ? `<h4>???</h4><div class="hlock">🔒 ${c.lock.text}</div>`
    : `<h4 style="color:${c.color};text-align:center;line-height:1.05">${c.cardName || c.name}</h4><div class="hbars">${bar('Power', c.stats.power)}${bar('Speed', c.stats.speed)}${bar('Weight', c.stats.weight)}</div>
       <div class="hmoves"><b>Neutral special:</b> ${c.specialName}<br><b>Up special:</b> ${c.upName}</div>`;
  box.classList.add('on');
}
function hideHoverStats() { $('hoverStats').classList.remove('on'); }

function chips(id, vals, key, labels) {
  const box = $(id); box.innerHTML = '';
  vals.forEach((v, k) => {
    const b = document.createElement('button'); b.className = 'chip' + (cfg[key] === v ? ' sel' : '');
    b.textContent = labels ? labels[k] : v;
    b.onclick = () => { cfg[key] = v; chips(id, vals, key, labels); if (scr === 'select') refreshSelect(); };
    box.appendChild(b);
  });
}
chips('stockChips', [1, 2, 3, 5], 'stocks');
chips('botChips', [0, 1, 2], 'botLevel', ['Easy', 'Normal', 'Hard']);

function openSelect(mode) {
  if (mode) cfg.mode = mode;
  sel.ready = [false, false]; sel.hidden = [false, false];
  CHARS.forEach((c, i) => { if (isLocked(c)) sel.cur = sel.cur.map(v => v === i ? 0 : v); });
  $('botGrp').style.display = cfg.mode === 'bot' ? '' : 'none';
  buildRoster(); show('select'); refreshSelect(); renderNameRow(0); renderNameRow(1); fitNames();
}
// ----- in-game names, saved on the player's account -----
sel.names = [null, null];
const escHTML = s => s.replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
function savedNames() { if (!Array.isArray(save.names)) save.names = []; return save.names; }
function renderNameRow(s) {
  const row = document.querySelector('#slot' + (s + 1) + ' .nameRow');
  if (row._stats) { row._stats.remove(); row._stats = null; }
  if (s === 1 && cfg.mode === 'bot') { row.innerHTML = ''; sel.names[1] = null; return; }
  const names = savedNames();
  if (sel.names[s] && !names.includes(sel.names[s])) sel.names[s] = null;
  row.innerHTML = `<span class="lbl">Name</span><select><option value="">no name</option>${names.map(n => `<option value="${escHTML(n)}"${n === sel.names[s] ? ' selected' : ''}>${escHTML(n)}</option>`).join('')}<option value="__new">+ New name…</option></select>
    <span class="newName" style="display:none"><input maxlength="12" placeholder="Type a name"> <button class="chip" type="button">OK</button></span>`;
  const ns = sel.names[s] && (save.nameStats || {})[sel.names[s]];
  if (sel.names[s]) {
    const st = document.createElement('div'); st.className = 'nstats';
    if (ns && ns.matches) {
      const favId = Object.entries(ns.fav || {}).sort((a, b) => b[1] - a[1])[0], fav = favId && CHARS.find(c => c.id === favId[0]);
      st.innerHTML = `<b>${ns.matches}</b> matches · <b>${ns.wins}</b> wins (${Math.round(ns.wins / ns.matches * 100)}%) · <b>${ns.kos}</b> KOs · <b>${ns.falls}</b> falls · <b>${ns.dmg}%</b> dealt${fav ? ` · fav: <b>${fav.name}</b>` : ''}`;
    } else st.textContent = 'No matches yet with this name';
    row.after(st); row._stats = st;
  }
  const pick = row.querySelector('select'), box = row.querySelector('.newName'), inp = box.querySelector('input');
  pick.onchange = () => {
    if (pick.value === '__new') { pick.style.display = 'none'; box.style.display = ''; inp.focus(); }
    else { sel.names[s] = pick.value || null; if (sel.names[s] && sel.names[1 - s] === sel.names[s]) sel.names[1 - s] = null; renderNameRow(0); renderNameRow(1); }
  };
  const done = () => {
    const v = inp.value.trim().slice(0, 12);
    if (v) {
      const ex = names.find(n => n.toLowerCase() === v.toLowerCase());
      if (!ex) { names.push(v); persist(); }
      sel.names[s] = ex || v;
      if (sel.names[1 - s] === sel.names[s]) sel.names[1 - s] = null;
      sfx.count(true);
    }
    renderNameRow(0); renderNameRow(1);
  };
  box.querySelector('button').onclick = done;
  inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); done(); } else if (e.key === 'Escape') renderNameRow(s); };
}
// shrink names that don't fit their box
function fitText(el, max, min) {
  let s = max; el.style.fontSize = s + 'px';
  while (el.scrollWidth > el.clientWidth + 0.5 && s > min) { s -= 0.5; el.style.fontSize = s + 'px'; }
}
function fitNames() {
  if (scr !== 'select') return;
  document.querySelectorAll('.card h3').forEach(h => fitText(h, 20, 9));
  document.querySelectorAll('.slot .nm').forEach(n => fitText(n, 26, 12));
}
addEventListener('resize', fitNames);
function lock(s) {
  const c = CHARS[sel.cur[s]];
  if (isLocked(c)) { tone(110, 0.2, 'square', 0.05); return; }
  sel.hidden[s] = false;
  if (sel.pick[s] !== sel.cur[s] && !sel.ready[s]) sel.skin[s] = sel.skin[s] % c.skins.length;
  sel.ready[s] = true; sel.pick[s] = sel.cur[s];
  // mirror match: give the second player a different skin
  if (sel.ready[0] && sel.ready[1] && sel.pick[0] === sel.pick[1] && sel.skin[0] === sel.skin[1]) sel.skin[1] = (sel.skin[1] + 1) % c.skins.length;
  sfx.count(s === 1);
  refreshSelect();
}
function unlock() {
  if (sel.ready[1]) { sel.ready[1] = false; sel.hidden[1] = false; } else { sel.ready[0] = false; sel.hidden[0] = false; }
  refreshSelect();
}
function cycleSkin(s, d) {
  const c = CHARS[sel.cur[s]]; if (isLocked(c)) return;
  sel.skin[s] = (sel.skin[s] + d + c.skins.length) % c.skins.length; tone(660 + sel.skin[s] * 80, 0.06, 'triangle', 0.04);
  refreshSelect();
}
function moveCur(s, d) {
  sel.cur[s] = (sel.cur[s] + d + CHARS.length) % CHARS.length; sel.skin[s] = 0; refreshSelect();
}
function refreshSelect() {
  document.querySelectorAll('.card').forEach((el, i) => {
    el.classList.toggle('h1', sel.cur[0] === i && !isHidden(0)); el.classList.toggle('h2', sel.cur[1] === i && !isHidden(1) && (cfg.mode === '2p' || sel.ready[0]));
    el.querySelector('.c2').textContent = cfg.mode === 'bot' ? 'CPU' : 'P2';
    el.querySelector('.c2').style.background = cfg.mode === 'bot' ? 'var(--cpu)' : '';
  });
  [0, 1].forEach(s => {
    const slot = $('slot' + (s + 1)), c = CHARS[sel.ready[s] ? sel.pick[s] : sel.cur[s]], hidden = s === 1 && cfg.mode === 'bot' && !sel.ready[0] || isHidden(s);
    const lk = isLocked(c);
    slot.classList.toggle('ready', sel.ready[s]);
    slot.querySelector('.nm').textContent = isHidden(s) ? 'Random' : hidden ? '?' : lk ? '???' : c.name;
    slot.querySelector('.nm').style.color = isHidden(s) ? 'var(--ink)' : c.color;
    slot.querySelector('.info').innerHTML = ''; // move names are shown in the hover panel instead
    const sk = slot.querySelector('.skins');
    sk.innerHTML = hidden || lk ? '' : c.skins.map((k, j) => `<span class="dot${j === sel.skin[s] ? ' on' : ''}" data-j="${j}" title="${k.name}" style="${k.dot ? `background:${k.dot}` : `background:${c.dotColor || c.color};filter:${k.f}`}"></span>`).join('') + `<em>${c.skins[sel.skin[s]].name}</em>`;
    sk.querySelectorAll('.dot').forEach(dn => dn.onclick = e => { e.stopPropagation(); sel.skin[s] = +dn.dataset.j; refreshSelect(); });
    const st = slot.querySelector('.st');
    if (s === 1) {
      slot.querySelector('.who').textContent = cfg.mode === 'bot' ? 'CPU · ' + ['Easy', 'Normal', 'Hard'][cfg.botLevel] : 'Player 2';
      slot.querySelector('.who').style.color = cfg.mode === 'bot' ? 'var(--cpu)' : '';
      slot.style.borderColor = cfg.mode === 'bot' ? 'var(--cpu)' : 'var(--p2)';
    }
    if (sel.ready[s]) st.textContent = isHidden(s) ? '✓ Ready! (secret random pick)' : '✓ Ready!';
    else if (lk) st.textContent = '🔒 ' + c.lock.text;
    else if (s === 0) st.innerHTML = '<kbd>A</kbd><kbd>D</kbd> fighter · <kbd>W</kbd><kbd>S</kbd> skin · <kbd>F</kbd> lock';
    else st.innerHTML = cfg.mode === 'bot' ? (sel.ready[0] ? 'P1 picks the CPU: <kbd>A</kbd><kbd>D</kbd> <kbd>W</kbd><kbd>S</kbd> <kbd>F</kbd>' : 'Waiting for P1…') : '<kbd>←</kbd><kbd>→</kbd> fighter · <kbd>↑</kbd><kbd>↓</kbd> skin · <kbd>K</kbd> lock';
  });
  $('btnFight').disabled = !(sel.ready[0] && sel.ready[1]);
  document.querySelectorAll('.slot .nm').forEach(n => { if (scr === 'select') fitText(n, 26, 12); });
}

// ----- stage select -----
const stageGrid = $('stageGrid');
STAGES.forEach((s, i) => {
  const el = document.createElement('div'); el.className = 'scard';
  el.innerHTML = `<canvas width="384" height="216"></canvas><h3>${s.name}</h3><div class="tag">${s.sub}</div>`;
  el.onclick = () => { sel.stageCur = i; pickStage(); };
  el.onmouseenter = () => { sel.stageCur = i; refreshStages(); };
  stageGrid.appendChild(el);
});
let previewT = 0;
function openStages() { show('stages'); thumbsDone = 0; refreshStages(); }
function refreshStages() {
  document.querySelectorAll('.scard').forEach((el, i) => el.classList.toggle('on', i === sel.stageCur));
  if (!game) STAGE = STAGES[sel.stageCur]; // live backdrop behind the menu
}
function pickStage() { closeMusic(); sel.stage = sel.stageCur; sfx.count(true); startMatch(); }

// ----- music menu (press 1 on the stage screen) -----
sel.music = 'auto'; let musicOpen = false, musicCur = 0;
function renderMusic() {
  $('musicList').innerHTML = MUSIC_LIST.map((m, i) => `<div class="song${i === musicCur ? ' on' : ''}${m.id === sel.music ? ' picked' : ''}" data-i="${i}"><div class="ic">${m.id === 'off' ? '✕' : '♪'}</div><div><b>${m.name}</b><span>${m.desc}</span></div></div>`).join('');
  $('musicList').querySelectorAll('.song').forEach(el => {
    el.onclick = () => { musicCur = +el.dataset.i; chooseMusic(); };
    el.onmouseenter = () => { if (musicCur !== +el.dataset.i) { musicCur = +el.dataset.i; renderMusic(); preview(); } };
  });
  $('musicName').textContent = MUSIC_LIST.find(m => m.id === sel.music).name;
}
function preview() { const m = MUSIC_LIST[musicCur].id; Music.play(m === 'auto' ? STAGE_SONG[STAGES[sel.stageCur].id] : m); }
function openMusic() { musicOpen = true; musicCur = MUSIC_LIST.findIndex(m => m.id === sel.music); $('musicMenu').style.display = ''; renderMusic(); preview(); }
function closeMusic() { if (!musicOpen) return; musicOpen = false; $('musicMenu').style.display = 'none'; Music.stop(); }
function chooseMusic() { sel.music = MUSIC_LIST[musicCur].id; sfx.count(true); renderMusic(); closeMusic(); }
$('btnMusic').onclick = () => musicOpen ? closeMusic() : openMusic();
renderMusic();

// fighter pictures on the select screen stand still; each one is only redrawn when it changes
setInterval(() => {
  if (scr === 'select') {
    document.querySelectorAll('.card canvas').forEach((cv2, i) => { if (!cv2.dataset.drawn) { drawPortrait(cv2, CHARS[i], 0, false, 0); cv2.dataset.drawn = '1'; } });
    [0, 1].forEach(s => {
      const c = CHARS[sel.ready[s] ? sel.pick[s] : sel.cur[s]], cvs = document.querySelector('#slot' + (s + 1) + ' canvas');
      const empty = s === 1 && cfg.mode === 'bot' && !sel.ready[0];
      const key = isHidden(s) ? 'hidden' : empty ? 'empty' : c.id + ':' + sel.skin[s] + ':' + isLocked(c);
      if (cvs.dataset.key === key) return;
      cvs.dataset.key = key;
      cvs.style.filter = isLocked(c) && !isHidden(s) ? 'brightness(0) opacity(.45)' : '';
      if (isHidden(s)) { // secret random pick: just a big question mark
        const g = cvs.getContext('2d'); g.clearRect(0, 0, 192, 192);
        g.font = '120px "Cooper Black", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.lineWidth = 8; g.strokeStyle = '#1d2340'; g.strokeText('?', 96, 100); g.fillStyle = '#f4b41a'; g.fillText('?', 96, 100);
      } else if (empty) cvs.getContext('2d').clearRect(0, 0, 192, 192);
      else drawPortrait(cvs, c, 0, s === 1, sel.skin[s]);
    });
  } else if (scr === 'stages') {
    drawThumbs();
  }
}, 60);

// stage thumbnails: rendered once per stage; each layer is drawn on its own so one problem can't blank the picture
const thumbCache = {};
function makeThumb(s) {
  const cv2 = document.createElement('canvas'); cv2.width = 384; cv2.height = 216;
  const c = cv2.getContext('2d'), k = cv2.width / W, prev = STAGE;
  c.fillStyle = lg(c, 0, 0, 0, 216, [[0, '#b9dcf2'], [1, '#fde3cf']]); c.fillRect(0, 0, 384, 216);
  STAGE = s;
  const layer = fn => { c.save(); c.setTransform(k, 0, 0, k, 0, 0); try { fn(); } catch (e) { console.warn('thumbnail layer failed for', s.id, e); } c.restore(); };
  layer(() => c.drawImage(stageBg(s), -560, -200));
  layer(() => s.dyn(c, 400));
  layer(() => drawMainStage(c, s));
  if (s.fore) layer(() => s.fore(c, 400));
  layer(() => s.plats.forEach(p => drawPlat(c, p, 400, s.look)));
  STAGE = prev;
  return cv2;
}
let thumbsDone = 0;
function drawThumbs() {
  const cards = document.querySelectorAll('.scard canvas');
  if (thumbsDone >= cards.length) return;
  // build one per tick so the menu stays responsive
  const i = thumbsDone++, s = STAGES[i];
  if (!thumbCache[s.id]) thumbCache[s.id] = makeThumb(s);
  const c = cards[i].getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 384, 216); c.drawImage(thumbCache[s.id], 0, 0);
}

function showResults() {
  const g = game, w = g.winner;
  scr = 'results'; show('results'); Music.duck(0.35);
  const who = w.brain ? 'CPU' : w.tag || 'P' + (w.idx + 1);
  $('winText').textContent = `${w.def.name} wins!`;
  $('winText').style.color = w.def.color;
  $('winStats').innerHTML = g.fighters.map(f => `<div><b style="color:${f.def.color}">${f.brain ? 'CPU' : 'P' + (f.idx + 1)} · ${f.def.name}</b><br>KOs: ${f.kos} · Falls: ${f.falls}<br>Damage dealt: ${Math.round(f.dealt)}%</div>`).join('');
  document.querySelector('#results .confetti').textContent = `★ ${who} takes ${STAGE.name} ★`;
  drawPortrait($('winCanvas'), w.def, frame, false, w.skin);
  const nc = $('newChallenger');
  if (g.newly && g.newly.length) {
    nc.style.display = '';
    nc.innerHTML = g.newly.map(c => `<div class="nc"><canvas width="120" height="120" data-id="${c.id}"></canvas><div><div class="flash">A new challenger approaches!</div><b style="color:${c.color}">${c.name}</b> is now unlocked</div></div>`).join('');
    nc.querySelectorAll('canvas').forEach(cv2 => drawPortrait(cv2, CHARS.find(c => c.id === cv2.dataset.id), 0));
    setTimeout(() => [0, 1, 2, 3].forEach(k => setTimeout(() => tone(440 + k * 220, 0.18, 'square', 0.05), k * 120)), 600);
  } else nc.style.display = 'none';
  tone(523, 0.15, 'triangle', 0.06); setTimeout(() => tone(659, 0.15, 'triangle', 0.06), 150); setTimeout(() => tone(784, 0.4, 'triangle', 0.06), 300);
}

$('btn2p').onclick = () => { ac(); openSelect('2p'); };
$('btnBot').onclick = () => { ac(); openSelect('bot'); };
$('btnBack').onclick = () => { if (sel.ready[0] || sel.ready[1]) unlock(); else { show('title'); game = null; } };
$('btnRandom').onclick = () => {
  const open = CHARS.map((c, i) => i).filter(i => !isLocked(CHARS[i]));
  [0, 1].forEach(s => { if (!sel.ready[s]) { sel.cur[s] = open[Math.floor(Math.random() * open.length)]; sel.skin[s] = Math.floor(Math.random() * 4); lock(s); sel.hidden[s] = true; } });
  refreshSelect();
};
$('btnFight').onclick = openStages;
$('btnStageBack').onclick = () => { closeMusic(); show('select'); refreshSelect(); };
$('btnStageRandom').onclick = () => { sel.stageCur = Math.floor(Math.random() * STAGES.length); refreshStages(); setTimeout(pickStage, 250); };
$('btnResume').onclick = resumeFight;
$('btnResume2').onclick = resumeFight;
$('btnMoves').onclick = showMoves;
$('btnMovesBack').onclick = () => togglePausePanel(false);

// ----- pause menu: move on / moves -----
function openPause() { togglePausePanel(false); show('pause'); scr = 'paused'; Music.duck(0.3); }
function resumeFight() { show(null); scr = 'fight'; Music.duck(1); }
function togglePausePanel(moves) { $('pauseMain').style.display = moves ? 'none' : ''; $('movesBox').style.display = moves ? '' : 'none'; }
const SPC_DESC = {
  slide: 'Belly-slide across the floor', cheese: 'Lob a cheese wedge (two at a time)', present: 'Arcing present that explodes',
  gust: 'Rainbow wind blast that pushes far', notes: 'Three wavy music notes', cubes: 'Frisbee plate plus a spray of cheese cubes', shuriken: 'Fast wool shuriken',
  zzz: 'Slow sleepy cloud that puts foes to sleep for a moment', squirt: 'Spray coconut water from the straw', pounce: 'Leaping panther pounce',
  roll: 'Curl up and roll like a cannonball', race: 'Rev the engine, then race forward', peel: 'Toss a banana peel trap: whoever steps on it takes 12%',
  mackerel: 'Fling the mackerel from the coffee mug', dive: 'Goggles down, dive forward', ringtoss: 'Throw the swim ring; it comes back like a boomerang',
  flamingo: 'Twirl the flamingo float, many small hits then a launch', bananarang: 'A banana boomerang that flies back', seeds: 'Rapid-fire watermelon seeds',
  peanuts: 'Toss a handful of three peanuts', ebi: 'Throw a shrimp that boomerangs back', veggies: 'Fling a tomato, a lettuce leaf and a slice of cheese',
  material: 'Chabwick changes material (gold, stone, ice, jelly or wood) and rolls into the foe; ice freezes them',
  pseeds: 'Plant 3 pumpkin seeds in the ground; each one explodes for 3% when a foe walks on it. Max 2 batches: a 3rd removes the oldest',
  candycane: 'Throw a spinning candy cane that flies out and comes back to X-Ping',
  florets: 'Fire three broccoli florets in a short spread',
  smoothie: 'Pour a mouldy banana smoothie out of the blender and throw it: hit foes feel sick for a moment',
  chopsticks: 'Place two chopsticks on the floor: a foe who walks between them gets pinched and flung far. One pair at a time'
};
const UP_DESC = {
  pillow: 'Bouncy pillow spring', straw: 'Water-jet rocket from the straw (spikes below)', leap: 'Tree-climber leap', moon: 'Jump over the moon',
  flagspin: 'Spinning checkered-flag lift', vine: 'Swing up on a jungle vine',
  rally: 'Big flap upward', bow: 'Spinning bow lift, hits several times', cane: 'Diagonal rocket boost', twister: 'Spinning feather tornado',
  bubble: 'Float up in a bubble that pops', spring: 'Boing! High jump kick', smoke: 'Vanish, then reappear higher up'
};
const KEYS = [
  { atk: 'F', spc: 'G', smash: 'C', shield: 'E', grab: 'Space', l: 'A', r: 'D', u: 'W', d: 'S' },
  { atk: 'K', spc: 'L', smash: ';', shield: 'Right Shift', grab: 'Enter', l: '←', r: '→', u: '↑', d: '↓' }
];
function movesHTML(f) {
  const d = f.def, K = KEYS[f.idx], k = s => `<kbd>${s}</kbd>`;
  const row = (keys, name, desc) => `<tr><td>${keys}</td><td><b>${name}</b>${desc ? '<br>' + desc : ''}</td></tr>`;
  const grp = t => `<tr class="grp"><td colspan="2">${t}</td></tr>`;
  return `<div class="mcol"><div class="mhead"><canvas width="128" height="128" data-i="${f.idx}"></canvas><div><span style="color:${f.brain ? 'var(--cpu)' : f.idx ? 'var(--p2)' : 'var(--p1)'}">${f.brain ? 'CPU' : 'Player ' + (f.idx + 1)}</span><b style="color:${d.color}">${d.name}</b></div></div><table>
    ${grp('Attacks')}
    ${row(k(K.atk), d.jabName, 'Quick neutral attack')}
    ${row(k(K.l) + '/' + k(K.r) + ' + ' + k(K.atk), d.sideName, 'Lunging side attack, hits harder')}
    ${row(k(K.u) + ' + ' + k(K.atk), 'Uppercut', 'Launches upward')}
    ${row(k(K.d) + ' + ' + k(K.atk) + ' in air', 'Spike', 'Slams opponents downward')}
    ${row('hold ' + k(K.smash), 'Smash attack', 'Longer hold = more damage (up to about 2×). Add ' + k(K.u) + ' or ' + k(K.d) + ' to aim')}
    ${grp('Specials')}
    ${row(k(K.spc), d.specialName, SPC_DESC[d.special])}
    ${row(k(K.u) + ' + ' + k(K.spc), d.upName, (d.upDesc || UP_DESC[d.upSpecial]) + ' (recovery)')}
    ${grp('Defence & grabs')}
    ${row('hold ' + k(K.shield), 'Shield', 'Blocks hits and projectiles. Shrinks little by little while held; if it breaks you are knocked out for 3 seconds')}
    ${row(k(K.shield) + ' in air', 'Air dodge', 'Dash in any direction and pass through attacks. Once per jump')}
    ${row(k(K.grab), 'Grab', 'Counters shields. Then ' + k(K.atk) + ' to pummel, ' + k(K.l) + k(K.r) + k(K.u) + k(K.d) + ' to throw')}
  </table></div>`;
}
function showMoves() {
  $('movesCols').innerHTML = game.fighters.map(movesHTML).join('');
  $('movesCols').querySelectorAll('canvas').forEach(cv2 => { const f = game.fighters[+cv2.dataset.i]; drawPortrait(cv2, f.def, frame, false, f.skin); });
  togglePausePanel(true);
}
$('btnQuit').onclick = () => { Music.stop(); game = null; openSelect(); };
$('btnRematch').onclick = startMatch;
$('btnReselect').onclick = () => { Music.stop(); game = null; openSelect(); };
$('btnMenu').onclick = () => { Music.stop(); game = null; show('title'); };

function onMenuKey(code) {
  if (scr === 'title') {
    if (code === 'Digit1' || code === 'Enter') openSelect('2p');
    else if (code === 'Digit2') openSelect('bot');
  } else if (scr === 'select') {
    // P1 controls their own slot, or the CPU slot once locked in
    const s1 = cfg.mode === 'bot' && sel.ready[0] ? 1 : 0;
    if (!sel.ready[s1]) {
      if (code === 'KeyA') moveCur(s1, -1);
      if (code === 'KeyD') moveCur(s1, 1);
      if (code === 'KeyW') cycleSkin(s1, -1);
      if (code === 'KeyS') cycleSkin(s1, 1);
      if (code === 'KeyF') lock(s1);
    }
    if (code === 'KeyG') unlock();
    if (cfg.mode === '2p') {
      if (!sel.ready[1]) {
        if (code === 'ArrowLeft') moveCur(1, -1);
        if (code === 'ArrowRight') moveCur(1, 1);
        if (code === 'ArrowUp') cycleSkin(1, -1);
        if (code === 'ArrowDown') cycleSkin(1, 1);
        if (MAPS[1].atk.includes(code)) lock(1);
      } else if (MAPS[1].spc.includes(code)) { sel.ready[1] = false; refreshSelect(); }
    }
    if ((code === 'Enter' || code === 'Space') && sel.ready[0] && sel.ready[1]) openStages();
    if (code === 'Escape') show('title');
  } else if (scr === 'stages' && musicOpen) {
    const n = MUSIC_LIST.length;
    if (code === 'KeyW' || code === 'ArrowUp') { musicCur = (musicCur + n - 1) % n; renderMusic(); preview(); }
    if (code === 'KeyS' || code === 'ArrowDown') { musicCur = (musicCur + 1) % n; renderMusic(); preview(); }
    if (code === 'KeyF' || code === 'Enter' || code === 'Space' || MAPS[1].atk.includes(code)) chooseMusic();
    if (code === 'Digit1' || code === 'Escape' || code === 'KeyG' || MAPS[1].spc.includes(code)) closeMusic();
  } else if (scr === 'stages') {
    const n = STAGES.length;
    if (code === 'Digit1') { openMusic(); return; }
    if (code === 'KeyA' || code === 'ArrowLeft') { sel.stageCur = (sel.stageCur + n - 1) % n; refreshStages(); }
    if (code === 'KeyD' || code === 'ArrowRight') { sel.stageCur = (sel.stageCur + 1) % n; refreshStages(); }
    if (code === 'KeyF' || code === 'Enter' || code === 'Space' || MAPS[1].atk.includes(code)) pickStage();
    if (code === 'KeyG' || code === 'Escape' || MAPS[1].spc.includes(code)) { show('select'); refreshSelect(); }
  } else if (scr === 'fight') {
    if (code === 'Escape') openPause();
  } else if (scr === 'paused') {
    if (code === 'Escape') resumeFight();
    else if (code === 'KeyM') { if ($('movesBox').style.display === 'none') showMoves(); else togglePausePanel(false); }
  } else if (scr === 'results') {
    if (code === 'KeyR' || code === 'Enter') startMatch();
  }
}
