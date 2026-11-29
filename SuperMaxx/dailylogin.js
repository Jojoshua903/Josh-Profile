import { addTokens } from './slots.js?v=20261129i';
import { addPlayerXp } from './level.js?v=20261129i';
import { award } from './pass.js?v=20261129i';

// Daily login rewards: a seven-day calendar. The first time you open the game each day, the next
// day's reward is ready to claim. Missing a day never resets your progress; the calendar just waits
// for you. After day 7 it starts over. Saved under a "supermaxx-" key, so it follows your account.

const KEY = 'supermaxx-login';
export const LOGIN_DAYS = [
  { icon: '⭐', label: '150 player XP', xp: 150 },
  { icon: '🎰', label: '1 slot token', tokens: 1 },
  { icon: '🎫', label: '300 season pass XP', pass: 300 },
  { icon: '⭐', label: '300 player XP', xp: 300 },
  { icon: '🎰', label: '2 slot tokens', tokens: 2 },
  { icon: '🎫', label: '500 season pass XP', pass: 500 },
  { icon: '🎁', label: '3 slot tokens + 500 pass XP', tokens: 3, pass: 500, big: true },
];
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const S = (() => { try { const v = JSON.parse(localStorage.getItem(KEY) || '{}'); return { next: v.next || 0, last: v.last || '', total: v.total || 0 }; } catch { return { next: 0, last: '', total: 0 }; } })();
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };

export const loginState = () => ({ ...S, ready: S.last !== today() });
// claim today's reward; returns it, or null if it's already been claimed today
export function claimLogin() {
  if (S.last === today()) return null;
  const r = LOGIN_DAYS[S.next];
  if (r.tokens) addTokens(r.tokens);
  if (r.xp) addPlayerXp(r.xp);
  if (r.pass) award([['Daily login', r.pass]]);
  S.last = today(); S.total++; const day = S.next; S.next = (S.next + 1) % LOGIN_DAYS.length;
  persist();
  return { ...r, day };
}

// ---------- the calendar pop-up ----------
const $ = id => document.getElementById(id);
export function showLogin(api, force = false) {
  const st = loginState();
  if (!st.ready && !force) return false;
  const el = $('loginCal');
  const draw = (claimed = null) => {
    const s = loginState(), cur = claimed ? claimed.day : s.next;
    el.innerHTML = `<div class="lg-card" role="dialog" aria-label="Daily rewards">
      <button class="lg-x" id="lgX" aria-label="Close">✕</button>
      <div class="lg-top"><small>Daily rewards</small><h2>${claimed ? 'Claimed!' : s.ready ? 'Today’s reward' : 'See you tomorrow'}</h2>
        <p>${claimed ? `Day ${claimed.day + 1}: ${claimed.label}. Come back tomorrow for the next one.` : s.ready ? 'Come back each day for the next reward. Missing a day never resets your progress.' : 'Your next reward is ready tomorrow. Missing a day never resets your progress.'}</p></div>
      <div class="lg-days">${LOGIN_DAYS.map((d, i) => {
        const got = claimed ? i <= claimed.day : i < s.next || (!s.ready && s.next === 0 && s.total > 0), now = !claimed && s.ready && i === s.next;
        return `<div class="lg-day${got ? ' got' : ''}${now ? ' now' : ''}${d.big ? ' big' : ''}${claimed && i === claimed.day ? ' pop' : ''}"><small>Day ${i + 1}</small><b>${got ? '✓' : d.icon}</b><span>${d.label}</span></div>`;
      }).join('')}</div>
      <div class="lg-btns">${!claimed && s.ready ? `<button class="lg-go" id="lgClaim">Claim day ${cur + 1}</button>` : `<button class="lg-go alt" id="lgClose">Close</button>`}</div>
    </div>`;
    $('lgX').onclick = () => hideLogin(api);
    const c = $('lgClaim');
    if (c) c.onclick = () => { const got = claimLogin(); if (!got) return; api?.blip?.(900); api?.claimed?.(got); draw(got); };
    const x = $('lgClose'); if (x) x.onclick = () => hideLogin(api);
  };
  draw();
  el.onclick = e => { if (e.target === el) hideLogin(api); };
  el.classList.remove('hidden');
  return true;
}
export function hideLogin(api) { $('loginCal').classList.add('hidden'); api?.closed?.(); }
export const loginOpen = () => !$('loginCal').classList.contains('hidden');
