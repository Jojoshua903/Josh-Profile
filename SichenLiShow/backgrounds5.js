// Episode 5 locations: the gym (basketball court) and the detention room. Original designs.
Object.assign(BG, {
  gym:`<defs>${lg('gyw',[[0,'#e8e0d0'],[1,'#cfc4ae']])}${lg('gyfl',[[0,'#e8b46a'],[1,'#c98a42']])}${rg('gylamp',[[0,'#fffbe6',.6],[1,'#fffbe6',0]])}</defs>
    <rect width="1280" height="720" fill="url(#gyw)"/>${Array.from({length:14},(_,i)=>`<rect x="${i*96}" y="0" width="4" height="250" fill="#bdb29a"/>`).join('')}
    ${[220,640,1060].map(x=>`<rect x="${x-60}" y="6" width="120" height="16" rx="4" fill="#fffde8" stroke="#1b1b1b" stroke-width="3"/><ellipse cx="${x}" cy="60" rx="220" ry="90" fill="url(#gylamp)"/>`).join('')}
    <g transform="translate(470,40)"><rect width="340" height="60" rx="8" fill="#1f3f7a" stroke="#1b1b1b" stroke-width="4"/><text x="170" y="42" text-anchor="middle" font-family="Impact,sans-serif" font-size="34" fill="#f29e1b">GO WOMBATS!</text></g>
    <g transform="translate(80,40)"><rect width="200" height="80" rx="8" fill="#111" stroke="#1b1b1b" stroke-width="4"/><text x="50" y="30" text-anchor="middle" font-family="Impact,sans-serif" font-size="16" fill="#fff">HOME</text><text x="150" y="30" text-anchor="middle" font-family="Impact,sans-serif" font-size="16" fill="#fff">GUEST</text><text x="50" y="68" text-anchor="middle" font-family="Courier New,monospace" font-weight="bold" font-size="32" fill="#ff5a1f">00</text><text x="150" y="68" text-anchor="middle" font-family="Courier New,monospace" font-weight="bold" font-size="32" fill="#ff5a1f">00</text></g>
    <g>${[0,1,2,3].map(r=>`<rect x="0" y="${250+r*48}" width="900" height="48" fill="${r%2?'#8a8f99':'#9aa0aa'}" stroke="#1b1b1b" stroke-width="3"/>`).join('')}
      ${Array.from({length:30},(_,i)=>{const r=i%4,x=30+((i*67)%860),y=250+r*48;return `<g transform="translate(${x},${y})"><circle cx="0" cy="-8" r="13" fill="#3a3f4a"/><rect x="-14" y="2" width="28" height="22" rx="8" fill="#3a3f4a"/></g>`;}).join('')}</g>
    <rect y="440" width="1280" height="280" fill="url(#gyfl)"/>${Array.from({length:20},(_,i)=>`<path d="M${i*70},440 L${i*70-90},720" stroke="#b8803e" stroke-width="2.5" opacity=".7"/>`).join('')}
    <path d="M0,440 H1280" stroke="#1b1b1b" stroke-width="4"/>
    <g fill="none" stroke="#fff" stroke-width="6"><path d="M360,440 Q200,600 360,720"/><path d="M1280,500 H940 V680 H1280"/><path d="M940,590 m-70,0 a70,40 0 1,0 140,0 a70,40 0 1,0 -140,0" stroke-dasharray="14 10"/><path d="M1280,470 Q760,590 1280,720"/></g>
    <g transform="translate(1180,0)"><rect x="40" y="120" width="22" height="440" fill="#555" stroke="#1b1b1b" stroke-width="3"/><path d="M50,180 L-20,200" stroke="#555" stroke-width="12"/>
      <rect x="-110" y="130" width="170" height="120" rx="6" fill="#fffaf0" stroke="#1b1b1b" stroke-width="4"/><rect x="-62" y="170" width="70" height="52" fill="none" stroke="#c22" stroke-width="5"/>
      <ellipse cx="-60" cy="290" rx="56" ry="12" fill="none" stroke="#ff5a1f" stroke-width="7"/>
      <g class="net"><path d="M-112,292 L-96,350 L-24,350 L-8,292 M-96,292 L-84,350 M-76,294 L-70,350 M-56,295 L-56,350 M-38,294 L-44,350 M-22,292 L-34,350 M-104,320 H-16" stroke="#fff" stroke-width="3" fill="none"/></g></g>
    <rect x="0" y="420" width="1280" height="20" fill="#c22" opacity=".85"/><text x="640" y="436" text-anchor="middle" font-family="Impact,sans-serif" font-size="16" fill="#fff" letter-spacing="10">WOMBAT VALLEY · WOMBAT VALLEY · WOMBAT VALLEY</text>`,

  detention:`<defs>${lg('dtw',[[0,'#b8c4ac'],[1,'#9aa890']])}${lg('dtsky',[[0,'#7a8494'],[1,'#a8b0bc']])}</defs>
    <rect width="1280" height="720" fill="url(#dtw)"/>${Array.from({length:8},(_,i)=>`<rect x="0" y="${i*70}" width="1280" height="3" fill="#8a9880" opacity=".6"/>`).join('')}
    <g transform="translate(340,70)"><rect width="600" height="260" rx="6" fill="#2a3a2e" stroke="#7a5a34" stroke-width="14"/><rect width="600" height="260" rx="6" fill="none" stroke="#1b1b1b" stroke-width="3"/>
      ${Array.from({length:6},(_,i)=>`<text x="24" y="${42+i*38}" font-family="Marker Felt,Chalkboard SE,cursive" font-size="24" fill="#f2f2e8" opacity="${1-i*.1}">I will not yell at vending machines.${i===5?' ...or staplers.':''}</text>`).join('')}</g>
    <g transform="translate(80,90)"><rect width="190" height="250" fill="url(#dtsky)" stroke="#1b1b1b" stroke-width="4"/><path d="M95,0 V250 M0,125 H190" stroke="#1b1b1b" stroke-width="6"/>
      <g class="rain" stroke="#dfe6ee" stroke-width="2" opacity=".8">${Array.from({length:16},(_,i)=>`<path d="M${(i*29)%180+8},${(i*41)%220} l-6,22"/>`).join('')}</g></g>
    <g transform="translate(1100,110)"><circle r="62" fill="#fffaf0" stroke="#1b1b1b" stroke-width="5"/>${Array.from({length:12},(_,i)=>`<path d="M${Math.cos(i/12*6.283)*50},${Math.sin(i/12*6.283)*50} L${Math.cos(i/12*6.283)*56},${Math.sin(i/12*6.283)*56}" stroke="#1b1b1b" stroke-width="4"/>`).join('')}
      <path d="M0,0 L0,-32" stroke="#1b1b1b" stroke-width="6" stroke-linecap="round"/><path class="clockhand" d="M0,0 L0,-46" stroke="#c22" stroke-width="3" stroke-linecap="round"/><circle r="5" fill="#1b1b1b"/></g>
    <g transform="translate(980,210)"><rect width="250" height="70" rx="6" fill="#d33a2c" stroke="#1b1b1b" stroke-width="4" transform="rotate(2)"/><text x="125" y="32" text-anchor="middle" font-family="Impact,sans-serif" font-size="28" fill="#fff" transform="rotate(2)">DETENTION</text><text x="125" y="58" text-anchor="middle" font-family="Marker Felt,cursive" font-size="16" fill="#fff" transform="rotate(2)">silence is golden</text></g>
    <rect y="560" width="1280" height="160" fill="#7a7a6e"/><path d="M0,560 H1280" stroke="#1b1b1b" stroke-width="4"/>${Array.from({length:12},(_,i)=>`<path d="M${i*110},560 V720" stroke="#6a6a5e" stroke-width="3"/>`).join('')}`,
});

Object.assign(PROPS, {
  // school desk drawn in front so detention kids look seated
  schooldesk:`<g class="prop schooldesk"><rect x="-90" y="-96" width="180" height="16" rx="3" fill="#e0a860" stroke="#1b1b1b" stroke-width="4"/><path d="M-80,-80 V0 M80,-80 V0" stroke="#8a8f99" stroke-width="8"/><rect x="-80" y="-80" width="160" height="30" fill="#c89048" stroke="#1b1b1b" stroke-width="3"/></g>`,
  schooldesk2:`<g class="prop schooldesk"><rect x="-90" y="-96" width="180" height="16" rx="3" fill="#e0a860" stroke="#1b1b1b" stroke-width="4"/><path d="M-80,-80 V0 M80,-80 V0" stroke="#8a8f99" stroke-width="8"/><rect x="-80" y="-80" width="160" height="30" fill="#c89048" stroke="#1b1b1b" stroke-width="3"/><text x="0" y="-58" text-anchor="middle" font-family="Marker Felt,cursive" font-size="13" fill="#5a3a1a">T WAS HERE</text></g>`,
  // the school mascot costume (worn by a mystery student)
  wombatsuit:`<g class="prop wombatsuit"><ellipse cx="0" cy="-12" rx="70" ry="14" fill="rgba(0,0,0,.2)"/>
    <path d="M-62,-170 Q-80,-60 -60,-8 L60,-8 Q80,-60 62,-170 Z" fill="#8a6a4a" stroke="#1b1b1b" stroke-width="4"/><ellipse cx="0" cy="-90" rx="40" ry="56" fill="#c8a882" stroke="#1b1b1b" stroke-width="3"/>
    <ellipse cx="-34" cy="-6" rx="30" ry="12" fill="#6a4a2a" stroke="#1b1b1b" stroke-width="3"/><ellipse cx="34" cy="-6" rx="30" ry="12" fill="#6a4a2a" stroke="#1b1b1b" stroke-width="3"/>
    <path d="M-60,-150 Q-96,-120 -88,-80 M60,-150 Q96,-120 88,-80" stroke="#8a6a4a" stroke-width="22" fill="none" stroke-linecap="round"/><path d="M-60,-150 Q-96,-120 -88,-80 M60,-150 Q96,-120 88,-80" stroke="#1b1b1b" stroke-width="3" fill="none" opacity=".4"/>
    <ellipse cx="0" cy="-232" rx="82" ry="72" fill="#8a6a4a" stroke="#1b1b1b" stroke-width="4"/><circle cx="-62" cy="-290" r="20" fill="#8a6a4a" stroke="#1b1b1b" stroke-width="4"/><circle cx="62" cy="-290" r="20" fill="#8a6a4a" stroke="#1b1b1b" stroke-width="4"/><circle cx="-62" cy="-290" r="9" fill="#e8a8a0"/><circle cx="62" cy="-290" r="9" fill="#e8a8a0"/>
    <ellipse cx="0" cy="-206" rx="44" ry="32" fill="#c8a882" stroke="#1b1b1b" stroke-width="3"/><ellipse cx="0" cy="-222" rx="18" ry="12" fill="#2a1a10"/><path d="M-14,-196 Q0,-184 14,-196" stroke="#1b1b1b" stroke-width="4" fill="none" stroke-linecap="round"/>
    <circle cx="-30" cy="-252" r="12" fill="#fff" stroke="#1b1b1b" stroke-width="3"/><circle cx="30" cy="-252" r="12" fill="#fff" stroke="#1b1b1b" stroke-width="3"/><circle cx="-28" cy="-250" r="5" fill="#111"/><circle cx="32" cy="-250" r="5" fill="#111"/>
    <rect x="-46" y="-136" width="92" height="30" rx="6" fill="#c22" stroke="#1b1b1b" stroke-width="3"/><text x="0" y="-114" text-anchor="middle" font-family="Impact,sans-serif" font-size="20" fill="#fff">GO W!</text></g>`,
});
FRONT_PROPS.push('schooldesk','schooldesk2','wombatsuit');
