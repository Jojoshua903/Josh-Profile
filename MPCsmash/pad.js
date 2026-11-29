// ===== Nintendo Switch Pro Controllers for Player 1 and Player 2 =====
// Button numbers follow the browser's standard layout. A Pro Controller is seen by where the buttons sit:
// 0 = B (bottom), 1 = A (right), 2 = Y (left), 3 = X (top), 4 = L, 5 = R, 6 = ZL, 7 = ZR, 8 = −, 9 = +, 12-15 = D-pad
// Each player picks Keyboard or controller. Controllers are handed out in the order they were connected:
// if both players use one, P1 gets the first and P2 the second; if only one player does, they get the first.
const CTRL_KEYS = ['mpc_ctrl', 'mpc_ctrl2'];
const PAD = {
  use: CTRL_KEYS.map(k => localStorage.getItem(k) === 'pad'),
  cur: [{}, {}], prev: [{}, {}], connected: [false, false], count: 0
};
function padList() { return navigator.getGamepads ? [...navigator.getGamepads()].filter(g => g && g.connected) : []; }
function padFor(p, list) {
  if (!PAD.use[p]) return null;
  const slot = p === 1 && PAD.use[0] ? 1 : 0;
  return list[slot] || null;
}
function readOne(gp) {
  if (!gp) return {};
  const b = i => !!(gp.buttons[i] && gp.buttons[i].pressed), ax = i => gp.axes[i] || 0, DZ = 0.5;
  const lx = ax(0), ly = ax(1), rx = ax(2), ry = ax(3), rOn = Math.hypot(rx, ry) > 0.55;
  return { // the D-pad is only for emotes in a fight (dpU/dpR/dpD/dpL); the left stick moves
    l: lx < -DZ, r: lx > DZ, u: ly < -DZ, d: ly > DZ, dpU: b(12), dpD: b(13), dpL: b(14), dpR: b(15),
    jump: b(2) || b(3), atk: b(1), spc: b(0), shield: b(6) || b(7), grab: b(4) || b(5), plus: b(9), minus: b(8),
    smash: rOn, sl: rOn && rx < -0.4, sr: rOn && rx > 0.4, su: rOn && ry < -0.4, sd: rOn && ry > 0.4
  };
}
function readPads() {
  const list = padList(); PAD.count = list.length;
  return [0, 1].map(p => { const gp = padFor(p, list); PAD.connected[p] = !!gp; return readOne(gp); });
}
const padEdge = (k, p = 0) => !!PAD.cur[p][k] && !PAD.prev[p][k];
// in menus each controller acts like its player's keys
const MENU_CODES = [
  { l: 'KeyA', r: 'KeyD', u: 'KeyW', d: 'KeyS', atk: 'KeyF', spc: 'KeyG' },
  { l: 'ArrowLeft', r: 'ArrowRight', u: 'ArrowUp', d: 'ArrowDown', atk: 'KeyK', spc: 'KeyL' }
];
function pollPad() {
  PAD.prev = PAD.cur; PAD.cur = PAD.use[0] || PAD.use[1] ? readPads() : [{}, {}];
  [0, 1].forEach(p => {
    if (!PAD.use[p]) return;
    const e = k => padEdge(k, p), send = code => onMenuKey(code), M = MENU_CODES[p];
    const DP = { l: 'dpL', r: 'dpR', u: 'dpU', d: 'dpD' }, em = k => e(k) || (DP[k] && e(DP[k])); // menus: stick or D-pad
    if (['atk', 'spc', 'jump', 'plus', 'minus', 'l', 'r', 'u', 'd', 'dpL', 'dpR', 'dpU', 'dpD'].some(e) && typeof ac === 'function') ac();
    if (scr === 'fight') { if (e('plus')) send('Escape'); return; }
    if (scr === 'paused') {
      if (e('plus') || e('spc')) send('Escape');
      if (e('minus')) send('KeyM');
      if (e('jump')) send('KeyN');
      if (em('l')) send('KeyA'); if (em('r')) send('KeyD');
      return;
    }
    if (scr === 'select') { // stick picks the fighter (up / down jumps a row), D-pad changes the skin
      if (e('l')) send(M.l); if (e('r')) send(M.r);
      if (e('u')) rosterRow(p, -1); if (e('d')) rosterRow(p, 1);
      if (e('dpU') || e('dpL')) send(M.u); if (e('dpD') || e('dpR')) send(M.d);
      if (e('atk')) send(M.atk); if (e('spc')) send(M.spc);
      if (e('plus')) send('Escape');
      return;
    }
    ['l', 'r', 'u', 'd', 'atk', 'spc'].forEach(k => { if (em(k)) send(M[k]); });
    if (e('plus')) send('Escape');
    if (e('jump') && scr === 'results') send('KeyR');
  });
}
// move a player's cursor one row up or down the fighter grid
function rosterRow(p, dir) {
  const s = cfg.mode === 'bot' ? (p === 0 ? (sel.ready[0] ? 1 : 0) : -1) : p; // in Vs Bot, P1 also picks the CPU
  if (s < 0 || sel.ready[s]) return;
  const r = document.getElementById('roster'), n = CHARS.length, cols = Math.max(1, +(r && r.dataset.cols) || 1);
  let i = sel.cur[s] + dir * cols;
  if (i >= n) { if (Math.floor(sel.cur[s] / cols) < Math.floor((n - 1) / cols)) i = n - 1; else return; } // short last row: land on its last fighter
  if (i < 0) return;
  sel.cur[s] = i; sel.skin[s] = 0; refreshSelect();
}
{
  const base = step;
  step = function () { pollPad(); base(); };
}
{
  const base = readHuman;
  readHuman = function (i) {
    const r = base(i);
    if (i > 1 || !PAD.use[i]) return r;
    const c = PAD.cur[i], e = k => padEdge(k, i);
    r.l = r.l || !!c.l || !!c.sl; r.r = r.r || !!c.r || !!c.sr; r.u = r.u || !!c.u || !!c.su; r.d = r.d || !!c.d || !!c.sd;
    r.jumpP = r.jumpP || e('jump'); r.downP = r.downP || e('d'); // stick up only aims (up attack / up special), X or Y jumps
    r.atkP = r.atkP || e('atk'); r.spcP = r.spcP || e('spc');
    r.smash = r.smash || !!c.smash; r.smashP = r.smashP || e('smash');
    r.shield = r.shield || !!c.shield; r.shieldP = r.shieldP || e('shield'); r.grabP = r.grabP || e('grab');
    r.lP = r.lP || e('l') || e('sl'); r.rP = r.rP || e('r') || e('sr');
    return r;
  };
}

// ----- title screen choice per player: Keyboard or Nintendo controller -----
function renderCtrlPick() {
  readPads();
  document.querySelectorAll('#ctrlPick .ctrlRow').forEach(row => {
    const p = +row.dataset.p, on = PAD.use[p];
    row.querySelectorAll('.chip').forEach(b => b.classList.toggle('sel', (b.dataset.c === 'pad') === on));
    const both = PAD.use[0] && PAD.use[1];
    $(p ? 'padStatus2' : 'padStatus').textContent = !on ? '' : PAD.connected[p] ? '✓ Controller connected'
      : p === 1 && both && PAD.count === 1 ? 'Connect a second controller' : 'Connect the controller and press any button';
    $('p' + (p + 1) + 'Keys').style.display = on ? 'none' : '';
    $('p' + (p + 1) + 'Pad').style.display = on ? '' : 'none';
    $('p' + (p + 1) + 'Head').textContent = 'Player ' + (p + 1) + (on ? ' · Nintendo controller' : '');
  });
}
document.querySelectorAll('#ctrlPick .ctrlRow').forEach(row => row.querySelectorAll('.chip').forEach(b => b.onclick = () => {
  const p = +row.dataset.p;
  PAD.use[p] = b.dataset.c === 'pad'; localStorage.setItem(CTRL_KEYS[p], PAD.use[p] ? 'pad' : 'kb'); renderCtrlPick();
}));
addEventListener('gamepadconnected', renderCtrlPick);
addEventListener('gamepaddisconnected', renderCtrlPick);
setInterval(() => {
  if (scr !== 'title' || !(PAD.use[0] || PAD.use[1])) return;
  const was = PAD.connected.join() + PAD.count; readPads();
  if (was !== PAD.connected.join() + PAD.count) renderCtrlPick();
}, 500);
renderCtrlPick();
