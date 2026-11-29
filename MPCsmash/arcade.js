// ===== Arcade: climb a ladder of 8 fights alone. 7 CPUs that get harder, then Koeguy at Koefort =====
// Win a round to go on, lose and you may try again (a continue costs points). Clearing it unlocks Koeguy.
const ARC = { on: false, picking: false, me: 0, skin: 0, round: 1, total: 8, ladder: [], score: 0, continues: 0, state: 'new', lastGain: 0 };
{
  const st = document.createElement('style');
  st.textContent = '.ticket.blue{background:#2a6fdb;color:#fff}' +
    '.stageGrid{grid-auto-flow:row!important;grid-template-columns:repeat(5,minmax(0,1fr))}' +
    '#arcBanner{position:fixed;left:50%;top:18%;transform:translate(-50%,0);z-index:60;pointer-events:none;text-align:center;font-family:var(--display);color:#fff;' +
    'text-shadow:3px 3px 0 #1d2340,-1px -1px 0 #1d2340;opacity:0;transition:opacity .35s}' +
    '#arcBanner.on{opacity:1}#arcBanner b{display:block;font-size:clamp(34px,7vh,64px);font-weight:normal}#arcBanner span{font-size:clamp(16px,2.8vh,26px)}' +
    '#arcInfo{margin:8px auto 4px;padding:8px 14px;border:3px dashed var(--ink);border-radius:12px;background:#fff6e6;font-weight:700;max-width:520px}' +
    '#arcInfo .big{font-family:var(--display);font-size:22px;font-weight:normal;color:#2a6fdb}';
  document.head.appendChild(st);
  // the ticket on the title screen
  const b = document.createElement('button'); b.className = 'ticket blue'; b.id = 'btnArcade';
  b.innerHTML = '<span class="tNum">3</span><span class="tTxt"><b>Arcade</b><small>8 fights in a row, one player</small></span>';
  document.querySelector('#title .modes').appendChild(b);
  b.onclick = () => { ac(); arcOpen(); };
  const ban = document.createElement('div'); ban.id = 'arcBanner'; document.body.appendChild(ban);
  const info = document.createElement('div'); info.id = 'arcInfo'; info.style.display = 'none'; $('winStats').after(info);
}
function arcSave() { save.arcade = save.arcade || { best: {}, clears: {} }; return save.arcade; }
function arcOpen() { openSelect('bot'); ARC.picking = true; refreshSelect(); }
function arcBegin(me, skin) {
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const koe = CHARS.findIndex(c => c.id === 'koeguy'), fort = STAGES.findIndex(s => s.id === 'koefort');
  const foes = shuffle(CHARS.map((c, i) => i).filter(i => i !== me && i !== koe)).slice(0, ARC.total - 1);
  const stages = shuffle(STAGES.map((s, i) => i).filter(i => i !== fort));
  ARC.ladder = foes.map((f, i) => ({ foe: f, skin: Math.floor(Math.random() * CHARS[f].skins.length), stage: stages[i % stages.length], level: i < 2 ? 0 : i < 5 ? 1 : 2 }));
  ARC.ladder.push({ foe: koe, skin: 0, stage: fort, level: 2, boss: true });
  Object.assign(ARC, { on: true, picking: false, me, skin, round: 1, score: 0, continues: 0, state: 'new' });
  startMatch();
}
function arcBanner(big, small) {
  const b = $('arcBanner'); b.innerHTML = `<b>${big}</b><span>${small}</span>`; b.classList.add('on');
  clearTimeout(arcBanner._t); arcBanner._t = setTimeout(() => b.classList.remove('on'), 2600);
}
function arcEnd() { ARC.on = false; ARC.picking = false; $('arcBanner').classList.remove('on'); }

// ----- the select screen: only Player 1 picks, then the ladder begins -----
{
  const base = openSelect;
  openSelect = function (mode) { arcEnd(); base(mode); };
}
{
  const base = show;
  show = function (id) { if (id === 'title') arcEnd(); return base(id); };
}
{
  const base = lock;
  lock = function (s) { base(s); if (ARC.picking && s === 0 && sel.ready[0]) arcBegin(sel.pick[0], sel.skin[0]); };
}
{
  const base = refreshSelect;
  refreshSelect = function () {
    base();
    if (!ARC.picking) return;
    $('botGrp').style.display = 'none';
    const slot = $('slot2'), c = CHARS[sel.cur[0]], best = arcSave().best[c.id];
    slot.querySelector('.nm').textContent = 'Arcade'; slot.querySelector('.nm').style.color = '#2a6fdb';
    slot.querySelector('.who').textContent = 'Arcade · 8 rounds'; slot.querySelector('.who').style.color = '#2a6fdb';
    slot.querySelector('.skins').innerHTML = '';
    slot.querySelector('.st').innerHTML = `7 CPUs, then the final boss${best ? ` · best with ${c.name}: <b>${best.toLocaleString()}</b>` : ''}${arcSave().clears[c.id] ? ' ★' : ''}`;
    slot.style.borderColor = '#2a6fdb';
  };
}
{ // R / Enter, or the Rematch button: next round, try again, or play the ladder again
  const base = startMatch;
  startMatch = function () {
    if (!ARC.on) return base();
    if (ARC.state === 'won') { if (ARC.round >= ARC.total) return arcBegin(ARC.me, ARC.skin); ARC.round++; }
    else if (ARC.state === 'lost') { ARC.continues++; ARC.score = Math.max(0, ARC.score - 2000); }
    ARC.state = 'playing';
    const R = ARC.ladder[ARC.round - 1];
    const keep = { mode: cfg.mode, stocks: cfg.stocks, botLevel: cfg.botLevel, stageSize: cfg.stageSize, pick: sel.pick.slice(), skin: sel.skin.slice(), stage: sel.stage, music: sel.music };
    let last = null; try { last = localStorage.getItem(LAST_KEY); } catch (e) { }
    Object.assign(cfg, { mode: 'bot', stocks: R.boss ? 3 : 2, botLevel: R.level, stageSize: 'small' });
    sel.pick = [ARC.me, R.foe]; sel.skin = [ARC.skin, R.skin]; sel.stage = R.stage; sel.music = R.boss ? 'showdown' : 'auto';
    base();
    Object.assign(cfg, { mode: keep.mode, stocks: keep.stocks, botLevel: keep.botLevel, stageSize: keep.stageSize });
    Object.assign(sel, { pick: keep.pick, skin: keep.skin, stage: keep.stage, music: keep.music });
    try { if (last) localStorage.setItem(LAST_KEY, last); } catch (e) { } // an arcade round doesn't change your remembered setup
    game.arcade = true;
    if (R.boss) { game.fighters[1].arcBoss = true; arcBanner('FINAL ROUND', 'Koeguy, the enemy of the MPC, waits at Koefort!'); }
    else arcBanner(`ROUND ${ARC.round} / ${ARC.total}`, `vs ${CHARS[R.foe].name} · ${STAGES[R.stage].name} · ${['Easy', 'Normal', 'Hard'][R.level]}`);
  };
}
// the boss hits harder and is harder to launch
{
  const base = applyHit;
  applyHit = function (t, h, atk, dirX) {
    const mine = atk && atk.arcBoss && h.dmg > 0, tough = t.arcBoss;
    if (!mine && !tough) return base(t, h, atk, dirX);
    const dmg = h.dmg, kb = h.kb;
    if (mine) h.dmg = Math.round(h.dmg * 1.25);
    if (tough) h.kb *= 0.85;
    try { return base(t, h, atk, dirX); } finally { h.dmg = dmg; h.kb = kb; }
  };
}
// scoring, best scores, and unlocking Koeguy
{
  const base = recordMatch;
  recordMatch = function (g) {
    base(g);
    if (!g.arcade || !ARC.on) return;
    const me = g.fighters[0], R = ARC.ladder[ARC.round - 1];
    ARC.state = g.winner === me ? 'won' : 'lost'; ARC.lastGain = 0;
    if (ARC.state !== 'won') return;
    ARC.lastGain = Math.round((1000 + me.stocks * 500 + Math.max(0, 150 - me.dmg) * 4) * (1 + R.level * 0.5) * (R.boss ? 2 : 1));
    ARC.score += ARC.lastGain;
    if (ARC.round < ARC.total) return;
    const A = arcSave(), id = CHARS[ARC.me].id;
    A.clears[id] = true; A.best[id] = Math.max(A.best[id] || 0, ARC.score);
    if (!save.unlocked.koeguy) { save.unlocked.koeguy = true; g.newly.push(CHARS.find(c => c.id === 'koeguy')); }
    persist();
  };
}
// the results screen tells you how the ladder is going
{
  const base = showResults;
  const btn = $('btnRematch'), normal = btn.innerHTML;
  showResults = function () {
    base();
    const info = $('arcInfo');
    if (!game || !game.arcade || !ARC.on) { info.style.display = 'none'; btn.innerHTML = normal; return; }
    info.style.display = '';
    const next = ARC.ladder[ARC.round];
    if (ARC.state === 'won' && ARC.round >= ARC.total) {
      const best = arcSave().best[CHARS[ARC.me].id];
      info.innerHTML = `<div class="big">ARCADE CLEAR!</div>You beat Koeguy and saved the MPC!<br>Final score: <b>${ARC.score.toLocaleString()}</b> (best: ${best.toLocaleString()}) · continues used: ${ARC.continues}`;
      btn.innerHTML = 'Play Arcade again <kbd>R</kbd>';
      document.querySelector('#results .confetti').textContent = '★ ARCADE CLEAR ★';
    } else if (ARC.state === 'won') {
      info.innerHTML = `<div class="big">Round ${ARC.round} of ${ARC.total} cleared!</div>+${ARC.lastGain.toLocaleString()} points · score: <b>${ARC.score.toLocaleString()}</b><br>Next: ${next.boss ? '<b>FINAL ROUND</b>: Koeguy at Koefort' : `<b>${CHARS[next.foe].name}</b> on ${STAGES[next.stage].name}`}`;
      btn.innerHTML = 'Next fight <kbd>R</kbd>';
    } else {
      info.innerHTML = `<div class="big">Not this time...</div>Round ${ARC.round} of ${ARC.total} · score: <b>${ARC.score.toLocaleString()}</b><br>Try again for a continue (costs 2,000 points), or give up with Main menu`;
      btn.innerHTML = 'Try again <kbd>R</kbd>';
    }
  };
}
// press 3 on the title screen
{
  const base = onMenuKey;
  onMenuKey = function (code) { if (scr === 'title' && code === 'Digit3') { arcOpen(); return; } base(code); };
}
// the Rematch button was linked to the very first version of startMatch, so point it at the current one
$('btnRematch').onclick = () => startMatch();
