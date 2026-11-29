// ===== Save codes: move an account (or the guest profile) to another computer =====
function checksum(s) { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 1296; return h.toString(36).toUpperCase().padStart(2, '0'); }
function makeSaveCode() {
  const d = {
    v: 1, n: user || '', p: user ? accounts[user.toLowerCase()].pw : '',
    m: save.matches || 0, k: save.kos || 0,
    u: Object.keys(save.unlocked || {}).filter(k => save.unlocked[k]), t: save.names || [], s: save.nameStats || {}
  };
  const b = btoa(unescape(encodeURIComponent(JSON.stringify(d)))).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  return ('MPC' + checksum(b) + b).match(/.{1,5}/g).join(' ');
}
function readSaveCode(code) {
  const raw = code.replace(/\s+/g, '');
  if (!/^MPC/i.test(raw) || raw.length < 8) throw new Error("That doesn't look like an MPC Smash save code.");
  const sum = raw.slice(3, 5).toUpperCase(), b = raw.slice(5);
  if (checksum(b) !== sum) throw new Error('The code has a typo somewhere. Check it and try again.');
  let d;
  try { d = JSON.parse(decodeURIComponent(escape(atob(b.replace(/-/g, '+').replace(/_/g, '/'))))); } catch (e) { throw new Error('The code could not be read. Check it and try again.'); }
  if (!d || d.v !== 1) throw new Error('This save code is from a different version.');
  return d;
}
function mergeInto(target, d) {
  target.matches = Math.max(target.matches || 0, d.m || 0);
  target.kos = Math.max(target.kos || 0, d.k || 0);
  target.unlocked = target.unlocked || {}; (d.u || []).forEach(k => target.unlocked[k] = true);
  target.names = Array.from(new Set([...(target.names || []), ...(d.t || [])])).slice(0, 40);
  target.nameStats = target.nameStats || {};
  Object.entries(d.s || {}).forEach(([n, st]) => { // keep the bigger record for each name
    const cur = target.nameStats[n];
    if (!cur || (st.matches || 0) > (cur.matches || 0)) target.nameStats[n] = st;
  });
  return target;
}
function loadSaveCode(code) {
  const d = readSaveCode(code);
  if (!d.n) { // guest profile
    mergeInto(guestSave, d); try { localStorage.setItem(SAVE_KEY, JSON.stringify(guestSave)); } catch (e) { }
    enterAs(null); return 'Guest progress loaded.';
  }
  const key = d.n.toLowerCase(), a = accounts[key];
  if (a && a.pw !== d.p) throw new Error(`There is already a different account called "${a.name}" on this computer.`);
  accounts[key] = a || { name: d.n, pw: d.p, save: { matches: 0, unlocked: {} } };
  mergeInto(accounts[key].save, d); storeAccounts();
  enterAs(accounts[key].name);
  return `Welcome back, ${d.n}! Your progress is loaded.`;
}

// --- UI ---
$('btnHaveCode').onclick = () => { ac(); accForm(null); $('accChoice').style.display = 'none'; $('codeForm').style.display = ''; $('codeIn').value = ''; $('codeErr').textContent = ''; setTimeout(() => $('codeIn').focus(), 30); };
$('codeBack').onclick = () => { $('codeForm').style.display = 'none'; accForm(null); };
$('codeForm').onsubmit = e => {
  e.preventDefault();
  try { const msg = loadSaveCode($('codeIn').value); sfx.count(true); $('codeForm').style.display = 'none'; accForm(null); toast(msg); }
  catch (err) { $('codeErr').textContent = err.message; tone(110, 0.2, 'square', 0.05); }
};
$('btnSaveCode').onclick = () => {
  $('codeOut').value = makeSaveCode();
  $('codeWho').textContent = user ? `the account "${user}"` : 'the guest profile';
  $('codeModal').style.display = 'flex'; $('copyMsg').textContent = '';
  setTimeout(() => $('codeOut').select(), 30);
};
$('btnCopyCode').onclick = async () => {
  try { await navigator.clipboard.writeText($('codeOut').value); $('copyMsg').textContent = 'Copied!'; }
  catch (e) { $('codeOut').select(); document.execCommand && document.execCommand('copy'); $('copyMsg').textContent = 'Selected: press Ctrl+C to copy.'; }
};
$('btnCloseCode').onclick = () => { $('codeModal').style.display = 'none'; };
function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('on'), 3200);
}
