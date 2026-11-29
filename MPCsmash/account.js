// ===== Accounts (stored only in this browser) =====
const ACC_KEY = 'mpcSmash.accounts';
let accounts = {}, user = null, accMode = null;
try { accounts = JSON.parse(localStorage.getItem(ACC_KEY)) || {}; } catch (e) { }
const guestSave = save;
function hashPw(name, pw) { // simple scramble so passwords aren't stored as plain text
  let h = 2166136261; const s = name.toLowerCase() + ':' + pw + ':mpc';
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36);
}
function storeAccounts() { try { localStorage.setItem(ACC_KEY, JSON.stringify(accounts)); } catch (e) { } }
// unlock progress follows whoever is logged in
persist = function () {
  if (user) { accounts[user.toLowerCase()].save = save; storeAccounts(); }
  else { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { } }
};
function enterAs(name) {
  user = name;
  save = name ? Object.assign({ matches: 0, unlocked: {} }, accounts[name.toLowerCase()].save) : guestSave;
  $('whoName').textContent = name || 'Guest';
  $('whoBadge').classList.toggle('guest', !name);
  rememberSession();
  show('title');
}
// remember who is playing, so a reload of an already-open game skips the login screen
const SESSION_KEY = 'mpcSmash.session', STILL_OPEN_MS = 5 * 60 * 1000;
function rememberSession() {
  const s = JSON.stringify({ user, at: Date.now() });
  try { sessionStorage.setItem(SESSION_KEY, s); } catch (e) { }
  try { localStorage.setItem(SESSION_KEY, s); } catch (e) { }
}
function lastSession() {
  let s = null;
  try { s = JSON.parse(sessionStorage.getItem(SESSION_KEY)); } catch (e) { }
  if (!s) { try { const l = JSON.parse(localStorage.getItem(SESSION_KEY)); if (l && Date.now() - l.at < STILL_OPEN_MS) s = l; } catch (e) { } }
  return s;
}
setInterval(() => { if (scr !== 'account') rememberSession(); }, 15000);
function accForm(mode) {
  accMode = mode;
  $('accChoice').style.display = mode ? 'none' : '';
  $('accForm').style.display = mode ? '' : 'none';
  $('accErr').textContent = '';
  if (!mode) return;
  $('accTitle').textContent = mode === 'login' ? 'Log in' : 'Create an account';
  $('accSubmit').textContent = mode === 'login' ? 'Log in' : 'Create account';
  $('accConfirmRow').style.display = mode === 'create' ? '' : 'none';
  $('accName').value = ''; $('accPw').value = ''; $('accPw2').value = '';
  setTimeout(() => $('accName').focus(), 30);
}
function submitAcc(e) {
  e.preventDefault();
  const name = $('accName').value.trim(), pw = $('accPw').value, key = name.toLowerCase(), err = $('accErr');
  if (!name || !pw) { err.textContent = 'Fill in a name and a password.'; return; }
  if (accMode === 'login') {
    const a = accounts[key];
    if (!a) { err.textContent = 'No account with that name on this device.'; return; }
    if (a.pw !== hashPw(name, pw)) { err.textContent = 'Wrong password, try again.'; return; }
    sfx.count(true); enterAs(a.name);
  } else {
    if (name.length < 2 || name.length > 16) { err.textContent = 'Pick a name of 2 to 16 characters.'; return; }
    if (accounts[key]) { err.textContent = 'That name is taken. Try logging in instead.'; return; }
    if (pw.length < 3) { err.textContent = 'Use a password of at least 3 characters.'; return; }
    if (pw !== $('accPw2').value) { err.textContent = "The passwords don't match."; return; }
    accounts[key] = { name, pw: hashPw(name, pw), save: { matches: 0, unlocked: {} } }; storeAccounts();
    sfx.count(true); enterAs(name);
  }
}
$('btnLogin').onclick = () => { ac(); accForm('login'); };
$('btnCreate').onclick = () => { ac(); accForm('create'); };
$('btnIgnore').onclick = () => { ac(); enterAs(null); };
$('accBack').onclick = () => accForm(null);
$('accForm').onsubmit = submitAcc;
$('btnSwitch').onclick = () => { accForm(null); show('account'); };
// the Nicedropje account has every fighter unlocked (also fighters added later)
const ALL_UNLOCKED = ['nicedropje'];
function unlockAllFor(name) {
  if (!name || !ALL_UNLOCKED.includes(name.toLowerCase())) return;
  CHARS.forEach(c => { if (c.lock) save.unlocked[c.lock.key] = true; });
  persist();
}
{
  const base = enterAs;
  enterAs = function (name) { base(name); unlockAllFor(name); };
}
// fighters from files that load later are included once everything has loaded
addEventListener('load', () => unlockAllFor(user));
{
  const prev = lastSession();
  if (prev && (prev.user === null || accounts[String(prev.user).toLowerCase()])) enterAs(prev.user);
  else show('account');
}
