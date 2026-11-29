// ===== Dev code: unlocks every fighter for whoever is playing =====
// type MPCDEV on the title screen, or enter it in the "I have a save code" box
const DEV_CODE = 'MPCDEV';
function devUnlockAll() {
  const before = CHARS.filter(isLocked).length;
  CHARS.forEach(c => { if (c.lock) save.unlocked[c.lock.key] = true; });
  persist();
  EMOTE_SND.jingle(1);
  toast(before ? `Dev code: all ${before} locked fighters are unlocked!` : 'Dev code: everything was already unlocked.');
}
// the save code box on the login screen
{
  const base = $('codeForm').onsubmit;
  $('codeForm').onsubmit = e => {
    if ($('codeIn').value.replace(/\s+/g, '').toUpperCase() !== DEV_CODE) return base(e);
    e.preventDefault();
    $('codeForm').style.display = 'none'; accForm(null);
    enterAs(null); devUnlockAll();
  };
}
// typed on the title screen (letters do nothing else there)
{
  let typed = '';
  addEventListener('keydown', e => {
    if (e.key.length !== 1 || /^(INPUT|TEXTAREA)$/.test(document.activeElement && document.activeElement.tagName)) return;
    if (scr !== 'title') return;
    typed = (typed + e.key.toUpperCase()).slice(-DEV_CODE.length);
    if (typed === DEV_CODE) { typed = ''; devUnlockAll(); }
  });
}
