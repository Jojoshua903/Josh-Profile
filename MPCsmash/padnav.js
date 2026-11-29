// ===== Controllers can drive every menu: a highlighted cursor moves between the buttons =====
// stick or D-pad moves the cursor (hold to repeat), A presses, B goes back, + also backs out / starts.
// Fighter select and stage select keep their own grids; push up (or press X/Y) to reach their buttons and options.
const NAV = { el: null, root: null, pt: null, opts: false, rep: [{}, {}] };
{
  const st = document.createElement('style');
  st.textContent = '.padFocus{outline:4px solid #f4b41a!important;outline-offset:3px;filter:brightness(1.08)}' +
    '.padOpts .roster,.padOpts .stageGrid{opacity:.55;transition:opacity .15s}';
  document.head.appendChild(st);
}
const navShown = el => !!el && !el.disabled && el.getClientRects().length > 0 && el.getBoundingClientRect().width > 0;
function navLayer() { // [root, which elements the cursor can land on]
  if ($('codeModal').style.display !== 'none') return [$('codeModal'), 'button'];
  if (scr === 'account') return [$('account'), 'button, input, textarea'];
  if (scr === 'title') {
    if (howOpen()) return [$('howTo'), 'button'];
    const lp = $('langPick');
    if (lp && lp.classList.contains('open')) return [lp, 'button'];
    return [document.body, '#title button, #langBtn'];
  }
  if (scr === 'paused') {
    if (allMovesOpen()) return null; // flip through fighters with left / right instead
    return [navShown($('movesBox')) ? $('movesBox') : $('pauseMain'), 'button'];
  }
  if (scr === 'results') return [$('results'), 'button'];
  if (scr === 'select' && NAV.opts) return [$('select'), '.sHead button, .opts button, .nameRow select'];
  if (scr === 'stages' && NAV.opts && !musicOpen) return [$('stages'), '.stOpts button'];
  return null;
}
const navCands = L => [...L[0].querySelectorAll(L[1])].filter(navShown);
function navSet(el) {
  if (NAV.el && NAV.el !== el) NAV.el.classList.remove('padFocus');
  NAV.el = el;
  if (el) { el.classList.add('padFocus'); const r = el.getBoundingClientRect(); NAV.pt = [r.left + r.width / 2, r.top + r.height / 2]; }
}
function navClear() { navSet(null); NAV.root = null; NAV.pt = null; }
// keep the cursor on something visible: after a button rebuilds itself, land on whatever is now in the same spot
function navSync(L) {
  const cands = navCands(L);
  if (L[0] !== NAV.root) { NAV.root = L[0]; NAV.pt = null; }
  if (NAV.el && cands.includes(NAV.el)) return cands;
  let pick = null;
  if (NAV.pt) {
    let bd = 1e9;
    for (const e of cands) { const r = e.getBoundingClientRect(), d = Math.hypot(r.left + r.width / 2 - NAV.pt[0], r.top + r.height / 2 - NAV.pt[1]); if (d < bd) { bd = d; pick = e; } }
  }
  navSet(pick || cands.find(e => e.classList.contains('red') || e.classList.contains('ticket')) || cands.find(e => e.classList.contains('sel')) || cands[0] || null);
  return cands;
}
// the nearest button in a direction, favouring ones lined up with the cursor
function navStep(cands, dx, dy) {
  if (!NAV.el) return null;
  const c = NAV.el.getBoundingClientRect(), x0 = c.left + c.width / 2, y0 = c.top + c.height / 2;
  let best = null, bs = 1e9;
  for (const e of cands) {
    if (e === NAV.el) continue;
    const r = e.getBoundingClientRect(), x = r.left + r.width / 2 - x0, y = r.top + r.height / 2 - y0;
    const along = x * dx + y * dy, side = Math.abs(x * dy - y * dx);
    if (along <= 6) continue;
    const s = along + side * 2.2;
    if (s < bs) { bs = s; best = e; }
  }
  return best;
}
function navPress(el) {
  if (!el) return;
  if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') { el.focus(); return; } // type with the keyboard
  if (el.tagName === 'SELECT') { // name picker: A steps to the next saved name
    const opts = [...el.options].filter(o => o.value !== '__new');
    if (opts.length < 2) return;
    const i = opts.findIndex(o => o.selected);
    el.value = opts[(i + 1) % opts.length].value; el.dispatchEvent(new Event('change'));
    tone(660, 0.05, 'triangle', 0.04); return;
  }
  el.click();
}
function navEnter() { navClear(); NAV.opts = true; document.body.classList.add('padOpts'); tone(520, 0.05, 'triangle', 0.04); }
function navExit() { NAV.opts = false; navClear(); document.body.classList.remove('padOpts'); tone(440, 0.05, 'triangle', 0.04); }
function navBack(root) {
  if (root.id === 'codeModal') return $('btnCloseCode').click();
  if (root.id === 'howTo') return setHow(false);
  if (root.id === 'langPick') return $('langBtn').click(); // close the language list
  if (scr === 'account') { const b = [$('codeBack'), $('accBack')].find(navShown); if (b) b.click(); return; }
  if (scr === 'paused') { if (navShown($('btnMovesBack'))) $('btnMovesBack').click(); else onMenuKey('Escape'); return; }
  if (NAV.opts) navExit();
}
// is this controller's fighter cursor on the top row of the grid (or already locked in)?
function selTopRow(p) {
  const s = cfg.mode === 'bot' ? (p === 0 ? (sel.ready[0] ? 1 : 0) : -1) : p;
  if (s < 0) return false;
  const r = $('roster'), cols = Math.max(1, +(r && r.dataset.cols) || 1);
  return sel.ready[s] || sel.cur[s] < cols;
}

pollPad = function () {
  PAD.prev = PAD.cur; PAD.cur = PAD.use[0] || PAD.use[1] ? readPads() : [{}, {}];
  if (!(PAD.use[0] || PAD.use[1])) { if (NAV.el) navClear(); return; }
  if (NAV.opts && scr !== 'select' && scr !== 'stages') { NAV.opts = false; document.body.classList.remove('padOpts'); }
  const L = navLayer(), cands = L ? navSync(L) : null;
  if (!L && NAV.el) navClear();
  [0, 1].forEach(p => {
    if (!PAD.use[p]) return;
    const c = PAD.cur[p], e = k => padEdge(k, p), send = code => onMenuKey(code), M = MENU_CODES[p];
    const DP = { l: 'dpL', r: 'dpR', u: 'dpU', d: 'dpD' }, em = k => e(k) || (DP[k] && e(DP[k]));
    // menu directions repeat while held
    const rp = k => { const h = c[k] || c[DP[k]], n = NAV.rep[p][k] = h ? (NAV.rep[p][k] || 0) + 1 : 0; return n === 1 || n > 22 && n % 6 === 0; };
    const dirs = { l: rp('l'), r: rp('r'), u: rp('u'), d: rp('d') };
    if (['atk', 'spc', 'jump', 'plus', 'minus', 'grab', 'l', 'r', 'u', 'd', 'dpL', 'dpR', 'dpU', 'dpD'].some(e) && typeof ac === 'function') ac();
    if (scr === 'fight') { if (e('plus')) send('Escape'); return; }

    if (L) { // cursor menus
      if (scr === 'paused' && L[0].id === 'pauseMain') { if (e('minus')) { send('KeyM'); return; } if (e('jump')) { send('KeyN'); return; } }
      if (scr === 'results' && e('jump')) { send('KeyR'); return; }
      const mv = [['l', -1, 0], ['r', 1, 0], ['u', 0, -1], ['d', 0, 1]].find(([k]) => dirs[k]);
      if (mv) {
        const nx = navStep(cands, mv[1], mv[2]);
        if (nx) { if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); navSet(nx); tone(880, 0.03, 'triangle', 0.025); }
        else if (NAV.opts && mv[0] === 'd') navExit(); // nothing further down: back to the grid
      }
      if (e('atk')) navPress(NAV.el);
      else if (e('spc')) navBack(L[0]);
      else if (e('jump') && NAV.opts) navExit();
      else if (e('plus')) { if (scr === 'paused') send('Escape'); else if (NAV.opts) navExit(); else navBack(L[0]); }
      return;
    }
    if (scr === 'paused') { // All moves: left / right flips fighters, A moves on, B goes back
      if (dirs.l) send('KeyA'); if (dirs.r) send('KeyD');
      if (e('atk') || e('plus')) send('Escape');
      if (e('spc')) $('btnAllMovesBack').click();
      if (e('minus')) send('KeyM');
      return;
    }
    if (scr === 'select') { // stick picks the fighter (up / down jumps a row), D-pad changes the skin
      const both = sel.ready[0] && sel.ready[1];
      if (both && (e('atk') || e('plus'))) { openStages(); return; }
      if (e('jump') || e('u') && selTopRow(p)) { navEnter(); return; }
      if (e('l')) send(M.l); if (e('r')) send(M.r);
      if (e('u')) rosterRow(p, -1); if (e('d')) rosterRow(p, 1);
      if (e('dpU') || e('dpL')) send(M.u); if (e('dpD') || e('dpR')) send(M.d);
      if (e('atk')) send(M.atk); if (e('spc')) send(M.spc);
      if (e('plus')) send('Escape');
      return;
    }
    if (scr === 'stages' && !musicOpen) { // left / right browse, A fights, B back; up reaches size, music and the buttons
      if (dirs.u || e('jump')) { navEnter(); return; }
      if (dirs.l) send(M.l); if (dirs.r) send(M.r);
      if (e('atk')) send(M.atk); if (e('spc') || e('plus')) send(M.spc);
      return;
    }
    // anything else (the music list): stick acts like that player's keys
    ['l', 'r', 'u', 'd', 'atk', 'spc'].forEach(k => { if (em(k)) send(M[k]); });
    if (e('plus')) send('Escape');
  });
};
// leaving a screen drops the options cursor
{
  const base = show;
  show = function (id) { base(id); if (NAV.opts) { NAV.opts = false; document.body.classList.remove('padOpts'); } };
}
