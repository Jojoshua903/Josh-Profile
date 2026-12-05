// Episode 8 (season finale) assets: the End-of-Term Assembly hall with a settable clock. Original designs.
Object.assign(BG, {
  assembly:`<defs>${lg('acurt',[[0,'#173a7a'],[.5,'#2456a8'],[1,'#173a7a']],1,0)}${rg('aspot',[[0,'#fff6c8',.6],[1,'#fff6c8',0]])}${lg('awood',[[0,'#c28a4e'],[1,'#8e5e30']])}${lg('awall',[[0,'#e8dcc0'],[1,'#cfc2a2']])}</defs>
    <rect width="1280" height="720" fill="url(#awall)"/>
    ${Array.from({length:10},(_,i)=>`<path d="M${200+i*88},70 Q${244+i*88},300 ${200+i*88},540 L${288+i*88},540 Q${244+i*88},300 ${288+i*88},70 Z" fill="url(#acurt)" stroke="#0e2650" stroke-width="2"/>`).join('')}
    <path d="M180,40 H1100 V96 Q960,150 820,100 Q640,150 460,100 Q320,150 180,96 Z" fill="#ffd21f" ${OLb}/><path d="M180,90 Q320,144 460,94 Q640,144 820,94 Q960,144 1100,90" stroke="#c22" stroke-width="6" fill="none"/>
    <path d="M180,40 V560 M1100,40 V560" stroke="#7a5a34" stroke-width="22"/><path d="M180,40 V560 M1100,40 V560" stroke="#1b1b1b" stroke-width="3" opacity=".5"/>
    <g transform="rotate(-1.5 640 150)"><rect x="330" y="118" width="620" height="78" rx="10" fill="#fffaf0" ${OLb}/>
      <text x="640" y="160" text-anchor="middle" font-family="Impact,sans-serif" font-size="38" fill="#173a7a">HAPPY SUMMER, WOMBATS!</text>
      <text x="640" y="186" text-anchor="middle" font-family="Marker Felt,cursive" font-size="18" fill="#c22">End-of-Term Assembly · 2:00 to 3:00 SHARP</text></g>
    ${[[230,210,'#ff4fa0'],[262,250,'#ffd21f'],[1050,214,'#7fd1ff'],[1018,256,'#b6f07a'],[1070,290,'#ff8a5c'],[210,300,'#c8b6ff']].map(([x,y,c])=>`<g class="balloon"><path d="M${x},${y+44} q10,40 -6,90" stroke="#1b1b1b" stroke-width="2" fill="none"/><ellipse cx="${x}" cy="${y}" rx="30" ry="38" fill="${c}" stroke="#1b1b1b" stroke-width="3"/><ellipse cx="${x-10}" cy="${y-14}" rx="7" ry="11" fill="#fff" opacity=".5"/><path d="M${x-5},${y+38} l5,8 l5,-8 z" fill="${c}" stroke="#1b1b1b" stroke-width="2"/></g>`).join('')}
    <path d="M200,220 Q420,270 640,220 Q860,270 1080,220" stroke="#1b1b1b" stroke-width="2" fill="none"/>
    ${Array.from({length:16},(_,i)=>{const t=i/15,x=200+t*880,y=220+Math.sin(t*Math.PI*2)**2*0+((t<.5?t:1-t)*2)*0+Math.abs(Math.sin(t*Math.PI*2))*24;return `<path d="M${x-14},${y} L${x+14},${y} L${x},${y+28} Z" fill="${['#c22','#ffd21f','#2456a8','#fffaf0'][i%4]}" stroke="#1b1b1b" stroke-width="2"/>`;}).join('')}
    <g transform="translate(90,150)"><circle r="70" fill="#fffaf0" stroke="#1b1b1b" stroke-width="6"/><circle r="62" fill="none" stroke="#c22" stroke-width="3"/>
      ${Array.from({length:12},(_,i)=>`<path d="M${Math.cos(i/12*6.283)*52},${Math.sin(i/12*6.283)*52} L${Math.cos(i/12*6.283)*60},${Math.sin(i/12*6.283)*60}" stroke="#1b1b1b" stroke-width="${i%3?3:6}"/>`).join('')}
      <text y="-30" text-anchor="middle" font-family="Impact,sans-serif" font-size="14" fill="#1b1b1b">12</text><text x="38" y="6" text-anchor="middle" font-family="Impact,sans-serif" font-size="14" fill="#1b1b1b">3</text>
      <path id="acH" d="M0,6 L0,-32" stroke="#1b1b1b" stroke-width="8" stroke-linecap="round" class="ahand" style="transform:rotate(60deg)"/>
      <path id="acM" d="M0,8 L0,-52" stroke="#1b1b1b" stroke-width="5" stroke-linecap="round" class="ahand" style="transform:rotate(0deg)"/>
      <path class="clockhand" d="M0,0 L0,-56" stroke="#c22" stroke-width="2.5" stroke-linecap="round"/><circle r="6" fill="#c22" stroke="#1b1b1b" stroke-width="2"/></g>
    <g transform="translate(1190,120)"><rect x="-58" y="-34" width="116" height="200" rx="8" fill="#fffaf0" stroke="#1b1b1b" stroke-width="4" transform="rotate(3)"/>
      <g transform="rotate(3)" font-family="Marker Felt,cursive" fill="#1b1b1b"><text y="-8" text-anchor="middle" font-size="16" fill="#c22">RUNNING</text><text y="10" text-anchor="middle" font-size="16" fill="#c22">ORDER</text>
      ${['Welcome','Tank (8 min)','Awards','Slideshow','Year review','CLOSING WORDS'].map((t,i)=>`<text x="-48" y="${36+i*22}" font-size="${i===5?13:13}" ${i===5?'fill="#2456a8" font-weight="bold"':''}>${i+1}. ${t}</text>`).join('')}</g></g>
    <ellipse cx="640" cy="560" rx="420" ry="66" fill="url(#aspot)"/>
    <rect y="540" width="1280" height="70" fill="url(#awood)"/>${Array.from({length:12},(_,i)=>`<path d="M${i*110},540 V610" stroke="#7a4a22" stroke-width="2"/>`).join('')}<rect y="536" width="1280" height="10" fill="#5a3a1a" stroke="#1b1b1b" stroke-width="3"/>
    <rect y="606" width="1280" height="114" fill="#3a2a1a"/>
    <g>${Array.from({length:24},(_,i)=>{const x=i*56+10,y=690-(i%3)*12,c=['#2a2238','#1f2a3a','#2a1a22'][i%3];return `<g transform="translate(${x},${y})"><ellipse cx="0" cy="40" rx="34" ry="40" fill="${c}"/><circle cx="0" cy="-8" r="26" fill="${c}"/>${i%5===2?`<path d="M-14,-30 L-20,-58 M14,-30 L20,-58" stroke="${c}" stroke-width="8" stroke-linecap="round"/>`:''}</g>`;}).join('')}</g>`,
});

Object.assign(PROPS, {
  lectern:`<g class="prop lectern"><path d="M-70,-150 L70,-150 L56,0 L-56,0 Z" fill="#7a5a34" stroke="#1b1b1b" stroke-width="4"/><path d="M-84,-170 L84,-170 L70,-150 L-70,-150 Z" fill="#9a7444" stroke="#1b1b1b" stroke-width="4"/>
    <g transform="translate(0,-90)"><circle r="34" fill="#ffd21f" stroke="#1b1b1b" stroke-width="3"/><text y="9" text-anchor="middle" font-family="Impact,sans-serif" font-size="24" fill="#173a7a">W</text></g>
    <path d="M30,-170 Q40,-210 20,-236" stroke="#333" stroke-width="5" fill="none"/><rect x="8" y="-256" width="22" height="26" rx="10" fill="#333" stroke="#1b1b1b" stroke-width="2" transform="rotate(-20 19 -243)"/></g>`,
});
FRONT_PROPS.push('lectern');

// Same hall after the bell: no audience
BG.assemblyempty = BG.assembly.slice(0, BG.assembly.lastIndexOf('<g>'));
