// ===== Show the side and down specials in the menus =====
{
  const base = movesHTML;
  movesHTML = function (f) {
    const html = base(f), d = f.def, K = KEYS[f.idx], k = s => `<kbd>${s}</kbd>`;
    const s = SIDE_SPC[d.id], dn = DOWN_SPC[d.id];
    const rows = (s ? `<tr><td>${k(K.l)}/${k(K.r)} + ${k(K.spc)}</td><td><b>${s.name}</b><br>${s.desc}</td></tr>` : '') +
      (dn ? `<tr><td>${k(K.d)} + ${k(K.spc)}</td><td><b>${dn.name}</b><br>${dn.desc}</td></tr>` : '');
    return html.replace('<tr class="grp"><td colspan="2">Defence & grabs</td></tr>', rows + '<tr class="grp"><td colspan="2">Defence & grabs</td></tr>');
  };
}
{
  const base = showHoverStats;
  showHoverStats = function (c, lk) {
    base(c, lk);
    const m = !lk && document.querySelector('#hoverStats .hmoves'), s = SIDE_SPC[c.id], dn = DOWN_SPC[c.id];
    if (m && (s || dn)) m.innerHTML += `<br><b>Side special:</b> ${s ? s.name : '–'}<br><b>Down special:</b> ${dn ? dn.name : '–'}`;
  };
}
