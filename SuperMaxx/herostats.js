import { HEROES, archOf } from './heroes.js?v=20261129i';
import { MAPS, SURVIVOR_MAP } from './data.js?v=20261129i';
import { headshot } from './portraits.js?v=20261129i';

// Your stats: lifetime numbers for every hero you've played (matches, wins, knockouts, damage,
// healing, time), which modes and stages go best with them, and who you beat and who beats you.
// Counts every match except the tutorial and practice. Saved under a "supermaxx-" key, so it
// follows your account between devices.

const KEY = 'supermaxx-herostats';
const S = (() => { try { const v = JSON.parse(localStorage.getItem(KEY) || '{}'); return { h: v.h || {} }; } catch { return { h: {} }; } })();
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const rec = id => (S.h[id] ||= { m: 0, w: 0, k: 0, d: 0, a: 0, dmg: 0, heal: 0, secs: 0, best: 0, modes: {}, maps: {}, vs: {} });

// during a match: you knocked out `foe`, or `foe` knocked you out
export function statKill(hero, foe) { if (!hero || !foe) return; const v = (rec(hero).vs[foe] ||= [0, 0]); v[0]++; persist(); }
export function statDeath(hero, foe) { if (!hero || !foe) return; const v = (rec(hero).vs[foe] ||= [0, 0]); v[1]++; persist(); }
// at the end of a match
export function statMatch({ hero, win, kills = 0, deaths = 0, assists = 0, dmg = 0, heal = 0, secs = 0, mode, map }) {
  if (!hero) return;
  const r = rec(hero);
  r.m++; if (win) r.w++;
  r.k += kills; r.d += deaths; r.a += assists; r.dmg += Math.round(dmg); r.heal += Math.round(heal); r.secs += Math.round(secs);
  r.best = Math.max(r.best, kills);
  for (const [bag, k] of [[r.modes, mode], [r.maps, map]]) if (k) { const v = (bag[k] ||= [0, 0]); v[0]++; if (win) v[1]++; }
  persist();
}
export const statsPlayed = () => Object.values(S.h).reduce((s, r) => s + r.m, 0);

// ---------- the page ----------
const $ = id => document.getElementById(id);
const MODE_NAME = { lane: 'Lane Breaker', survivor: 'Survivor', hill: 'Hill Rush', cart: 'Payload', potato: 'Hot Potato', ball: 'Smash Ball', raid: 'Boss Raid', duel: 'Duel', story: 'Story' };
const hex = c => '#' + c.toString(16).padStart(6, '0');
const pct = (a, b) => b ? Math.round(a / b * 100) + '%' : '–';
const per = (a, b) => b ? (a / b).toFixed(1) : '–';
const big = n => n >= 10000 ? (n / 1000).toFixed(n >= 100000 ? 0 : 1) + 'k' : n.toLocaleString();
const time = s => s >= 3600 ? `${Math.floor(s / 3600)}h ${Math.floor(s % 3600 / 60)}m` : `${Math.floor(s / 60)}m`;
const heroOf = id => HEROES.find(h => h.id === id);
let sel = null, sort = 'm', wired = false, api = null;

export function enterStats(opts) {
  api = opts;
  if (!wired) {
    wired = true;
    $('stList').onclick = e => { const b = e.target.closest('[data-h]'); if (!b) return; sel = b.dataset.h; api?.blip?.(700); render(); };
    $('stSort').onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; sort = b.dataset.s; api?.blip?.(600); render(); };
  }
  render();
}

function total() {
  const t = { m: 0, w: 0, k: 0, d: 0, a: 0, dmg: 0, heal: 0, secs: 0, modes: {}, maps: {}, vs: {} };
  for (const r of Object.values(S.h)) {
    for (const k of ['m', 'w', 'k', 'd', 'a', 'dmg', 'heal', 'secs']) t[k] += r[k];
    for (const bag of ['modes', 'maps', 'vs']) for (const [k, [a, b]] of Object.entries(r[bag])) { const v = (t[bag][k] ||= [0, 0]); v[0] += a; v[1] += b; }
  }
  return t;
}

// rows of "name · played · win rate", best first (needs a few matches to count)
function places(bag, name) {
  return Object.entries(bag).map(([k, [m, w]]) => ({ k, name: name(k), m, w, r: w / m })).filter(x => x.name)
    .sort((a, b) => (b.m >= 2) - (a.m >= 2) || b.r - a.r || b.m - a.m);
}
function placeRows(list, empty) {
  if (!list.length) return `<p class="st-none">${empty}</p>`;
  return list.slice(0, 5).map(x => `<div class="st-row"><b>${x.name}</b><i><u style="width:${Math.round(x.r * 100)}%"></u></i><span>${pct(x.w, x.m)}</span><small>${x.m} played</small></div>`).join('');
}
// matchups: enemies you've met at least 3 times, by your share of the knockouts between you
function matchups(vs) {
  const all = Object.entries(vs).map(([id, [k, d]]) => ({ h: heroOf(id), k, d, r: k / Math.max(1, k + d) })).filter(x => x.h && x.k + x.d >= 3);
  const best = [...all].sort((a, b) => b.r - a.r || b.k - a.k).slice(0, 3);
  const worst = [...all].sort((a, b) => a.r - b.r || b.d - a.d).filter(x => !best.includes(x) || all.length < 4).slice(0, 3);
  const chip = (x, good) => `<div class="st-mu ${good ? 'good' : 'bad'}" style="--hc:${hex(x.h.color)}"><img src="${headshot(x.h)}" alt=""><b>${x.h.callsign}</b><span>${x.k} KO · ${x.d} KO’d by</span></div>`;
  if (!all.length) return `<p class="st-none">Meet an enemy hero a few times (3 knockouts between you) and they’ll show up here.</p>`;
  return `<div class="st-mus"><div><h6>You beat</h6>${best.map(x => chip(x, true)).join('')}</div><div><h6>Beats you</h6>${worst.map(x => chip(x, false)).join('') || '<p class="st-none">Nobody yet.</p>'}</div></div>`;
}

function render() {
  const t = total();
  $('stHead').innerHTML = [
    ['Matches', t.m], ['Win rate', pct(t.w, t.m)], ['Knockouts', big(t.k)], ['KO / match', per(t.k, t.m)],
    ['KO / KO’d', t.d ? (t.k / t.d).toFixed(2) : t.k ? t.k.toFixed(2) : '–'], ['Damage', big(t.dmg)], ['Healing', big(t.heal)], ['Time played', time(t.secs)],
  ].map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`).join('');
  const SORTS = [['m', 'Most played'], ['w', 'Win rate'], ['k', 'KO / match']];
  $('stSort').innerHTML = SORTS.map(([k, l]) => `<button data-s="${k}" class="${sort === k ? 'on' : ''}">${l}</button>`).join('');
  const played = Object.entries(S.h).filter(([id, r]) => r.m && heroOf(id)).map(([id, r]) => ({ id, r }));
  const key = x => sort === 'w' ? (x.r.m >= 3 ? x.r.w / x.r.m : -1 + x.r.m / 1000) : sort === 'k' ? x.r.k / x.r.m : x.r.m;
  played.sort((a, b) => key(b) - key(a) || b.r.m - a.r.m);
  if (!sel || !S.h[sel]) sel = played[0]?.id || null;
  $('stList').innerHTML = played.length ? played.map(({ id, r }) => {
    const h = heroOf(id);
    return `<button data-h="${id}" class="${id === sel ? 'on' : ''}" style="--hc:${hex(h.color)}"><img src="${headshot(h)}" alt=""><span><b>${h.callsign}</b><small>${r.m} played · ${pct(r.w, r.m)} won</small></span><em>${per(r.k, r.m)}<i>KO</i></em></button>`;
  }).join('') : `<p class="st-none">Play a match and your heroes will show up here.</p>`;
  const r = sel && S.h[sel], h = sel && heroOf(sel);
  if (!r || !h) { $('stHero').innerHTML = `<div class="st-empty"><b>📊</b><p>No matches yet. Your numbers start counting from your next match (the tutorial and practice runs don’t count).</p></div>`; return; }
  const a = archOf(h);
  $('stHero').innerHTML = `
    <header class="st-id" style="--hc:${hex(h.color)}"><img src="${headshot(h)}" alt=""><div><small>${a ? a.icon + ' ' + a.name : ''} · ${h.role}</small><h3>${h.callsign}</h3></div></header>
    <div class="st-nums">${[
      ['Matches', r.m], ['Wins', `${r.w} <i>${pct(r.w, r.m)}</i>`], ['KO / match', per(r.k, r.m)], ['KO’d / match', per(r.d, r.m)],
      ['Assists / match', per(r.a, r.m)], ['Best match', `${r.best} KO`], ['Damage / match', big(Math.round(r.dmg / r.m))], ['Healing / match', big(Math.round(r.heal / r.m))],
      ['Total knockouts', big(r.k)], ['Time played', time(r.secs)],
    ].map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`).join('')}</div>
    <div class="st-cols">
      <section><h5>Best modes</h5>${placeRows(places(r.modes, k => MODE_NAME[k]), 'No modes yet.')}</section>
      <section><h5>Best stages</h5>${placeRows(places(r.maps, k => [...MAPS, SURVIVOR_MAP].find(m => m.id === k)?.name), 'No stages yet.')}</section>
    </div>
    <section><h5>Matchups as ${h.callsign}</h5>${matchups(r.vs)}</section>`;
}
