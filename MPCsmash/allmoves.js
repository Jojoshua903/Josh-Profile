// ===== Pause menu: "All moves" shows one fighter at a time; arrows flip through them =====
let amIdx = 0;
function renderAllMoves() {
  const c = CHARS[amIdx], box = $('allMovesCols');
  box.innerHTML = isLocked(c)
    ? `<div class="mcol locked"><div class="mhead"><canvas width="128" height="128"></canvas><div><span>Secret fighter</span><b>???</b></div></div><div class="tip">🔒 ${c.lock.text}</div></div>`
    : movesHTML({ def: c, idx: 0, brain: false, skin: 0 }).replace(/<span style="color:[^"]*">Player 1<\/span>/, '<span style="color:var(--ink)">Fighter</span>');
  const cv2 = box.querySelector('canvas');
  drawPortrait(cv2, c, 0, false, 0);
  if (isLocked(c)) cv2.style.filter = 'brightness(0) opacity(.45)';
  $('amCount').textContent = `${amIdx + 1} / ${CHARS.length}`;
}
function stepAllMoves(d) { amIdx = (amIdx + d + CHARS.length) % CHARS.length; tone(660, 0.05, 'triangle', 0.04); renderAllMoves(); }
function showAllMoves() {
  if (game) amIdx = Math.max(0, CHARS.indexOf(game.fighters[0].def)); // start at Player 1's fighter
  renderAllMoves();
  $('pauseMain').style.display = 'none'; $('movesBox').style.display = 'none'; $('allMovesBox').style.display = '';
}
const allMovesOpen = () => $('allMovesBox').style.display !== 'none';
{
  const base = togglePausePanel;
  togglePausePanel = function (moves) { $('allMovesBox').style.display = 'none'; base(moves); };
}
$('btnAllMoves').onclick = showAllMoves;
$('btnAllMovesBack').onclick = () => togglePausePanel(false);
$('btnResume3').onclick = () => { togglePausePanel(false); resumeFight(); };
$('amPrev').onclick = () => stepAllMoves(-1);
$('amNext').onclick = () => stepAllMoves(1);
{
  const base = onMenuKey;
  onMenuKey = function (code) {
    if (scr === 'paused') {
      if (code === 'KeyN') { if (allMovesOpen()) togglePausePanel(false); else showAllMoves(); return; }
      if (allMovesOpen()) {
        if (code === 'KeyA' || code === 'ArrowLeft') { stepAllMoves(-1); return; }
        if (code === 'KeyD' || code === 'ArrowRight') { stepAllMoves(1); return; }
      }
      if (code === 'Escape') togglePausePanel(false);
    }
    base(code);
  };
}
