// Episode 7 assets: primary school classroom, crime scene props, podcast desk, new camera footage. Original designs.
Object.assign(BG, {
  primary:`<defs>${lg('prw',[[0,'#fff3b8'],[1,'#ffe38a']])}${lg('prsky',[[0,'#9adcff'],[1,'#e4f6ff']])}</defs>
    <rect width="1280" height="720" fill="url(#prw)"/>
    <g>${'ABCDEFGHIJKLM'.split('').map((c,i)=>`<g transform="translate(${30+i*96},24) rotate(${(i%3)-1})"><rect width="80" height="70" rx="8" fill="${['#ff8a5c','#7fd1ff','#b6f07a','#ff8fc8','#ffd21f','#c8b6ff'][i%6]}" stroke="#1b1b1b" stroke-width="3"/><text x="40" y="52" text-anchor="middle" font-family="Marker Felt,Chalkboard SE,cursive" font-size="44" fill="#1b1b1b">${c}</text></g>`).join('')}</g>
    <g transform="translate(80,140)"><rect width="200" height="220" fill="url(#prsky)" stroke="#1b1b1b" stroke-width="5"/><path d="M100,0 V220 M0,110 H200" stroke="#1b1b1b" stroke-width="6"/><circle cx="160" cy="44" r="22" fill="#ffd21f" stroke="#1b1b1b" stroke-width="3"/><path d="M0,190 Q100,160 200,190 V220 H0 Z" fill="#8fd07a"/></g>
    <g transform="translate(400,150)"><rect width="480" height="230" rx="10" fill="#fffaf0" stroke="#1b1b1b" stroke-width="5"/><text x="240" y="54" text-anchor="middle" font-family="Marker Felt,cursive" font-size="40" fill="#c22">SHOW AND TELL!</text>
      <text x="240" y="100" text-anchor="middle" font-family="Marker Felt,cursive" font-size="24" fill="#1f56b0">Today: RENAS</text>
      ${[[70,170,'#ff8a5c'],[160,180,'#7fd1ff'],[250,165,'#b6f07a'],[340,178,'#ff8fc8'],[420,168,'#ffd21f']].map(([x,y,c])=>`<g transform="translate(${x},${y})"><circle r="22" fill="${c}" stroke="#1b1b1b" stroke-width="3"/><circle cx="-7" cy="-4" r="3" fill="#1b1b1b"/><circle cx="7" cy="-4" r="3" fill="#1b1b1b"/><path d="M-8,6 Q0,14 8,6" stroke="#1b1b1b" stroke-width="2.5" fill="none"/></g>`).join('')}</g>
    <g transform="translate(980,140)"><rect width="230" height="250" fill="#c8864a" stroke="#1b1b1b" stroke-width="4"/>${[0,1,2].map(r=>`<rect x="10" y="${20+r*78}" width="210" height="60" fill="#fffaf0" stroke="#1b1b1b" stroke-width="2"/>`+[0,1,2,3].map(i=>`<rect x="${20+i*50}" y="${30+r*78}" width="40" height="40" rx="6" fill="${['#ff8a5c','#7fd1ff','#b6f07a','#ff8fc8'][(i+r)%4]}" stroke="#1b1b1b" stroke-width="2"/>`).join('')).join('')}</g>
    <rect y="470" width="1280" height="90" fill="#ffd8e8"/><path d="M0,470 H1280" stroke="#1b1b1b" stroke-width="4"/>
    <g>${Array.from({length:10},(_,i)=>{const x=60+i*126, c=['#ff8a5c','#7fd1ff','#b6f07a','#ff8fc8','#ffd21f','#c8b6ff'][i%6], hc=['#3a2a1a','#d8b65e','#111','#8a3a1a','#5a3a22'][i%5];return `<g transform="translate(${x},${510+(i%2)*14})"><rect x="-26" y="-6" width="52" height="40" rx="12" fill="${c}" stroke="#1b1b1b" stroke-width="3"/><circle cx="0" cy="-28" r="24" fill="${['#f6d3b3','#d09a6c','#e8b98f','#a8714a'][i%4]}" stroke="#1b1b1b" stroke-width="3"/><path d="M-24,-34 Q0,-62 24,-34 Q10,-44 -24,-34 Z" fill="${hc}"/><circle cx="-8" cy="-28" r="3.5" fill="#1b1b1b"/><circle cx="8" cy="-28" r="3.5" fill="#1b1b1b"/><path d="M-7,-16 Q0,-10 7,-16" stroke="#1b1b1b" stroke-width="2.5" fill="none"/></g>`;}).join('')}</g>
    <rect y="560" width="1280" height="160" fill="#7fc8a0"/><path d="M0,560 H1280" stroke="#1b1b1b" stroke-width="4"/>${Array.from({length:16},(_,i)=>`<rect x="${i*80}" y="560" width="40" height="160" fill="#6ab88e"/>`).join('')}`,
});

Object.assign(PROPS, {
  tape:`<g class="prop tape"><path d="M-260,-120 L260,-40" stroke="#1b1b1b" stroke-width="30"/><path d="M-260,-120 L260,-40" stroke="#ffd21f" stroke-width="24"/>
    ${[-200,-70,60,190].map((x,i)=>`<text x="${x}" y="${-104+(x+260)*.154}" font-family="Impact,sans-serif" font-size="18" fill="#1b1b1b" transform="rotate(8.7 ${x} ${-104+(x+260)*.154})">DO NOT CROSS</text>`).join('')}
    <path d="M-260,-60 L260,-130" stroke="#1b1b1b" stroke-width="30"/><path d="M-260,-60 L260,-130" stroke="#ffd21f" stroke-width="24"/>
    ${[-190,-60,70].map(x=>`<text x="${x}" y="${-66-(x+260)*.135}" font-family="Impact,sans-serif" font-size="18" fill="#1b1b1b" transform="rotate(-7.7 ${x} ${-66-(x+260)*.135})">JULIE INVESTIGATES</text>`).join('')}</g>`,
  outline:`<g class="prop outline"><path d="M-160,-6 Q-170,-40 -140,-50 L140,-50 Q170,-40 160,-6 Z M-60,-50 Q-60,-90 0,-90 Q50,-90 50,-50 M50,-74 L190,-74" fill="none" stroke="#fffaf0" stroke-width="6" stroke-dasharray="4 6" stroke-linecap="round" opacity=".9"/>
    ${[[-40,-10],[-20,-22],[0,-10],[20,-22],[40,-10],[70,-22],[100,-10]].map(([x,y])=>`<ellipse cx="${x+240}" cy="${y}" rx="7" ry="4" fill="#5a4a3a" opacity=".55"/>`).join('')}</g>`,
  mics:`<g class="prop mics"><rect x="-220" y="-120" width="440" height="22" rx="4" fill="#3a2e5a" stroke="#1b1b1b" stroke-width="4"/><path d="M-200,-98 L-180,0 L180,0 L200,-98 Z" fill="#2a2244" stroke="#1b1b1b" stroke-width="4"/>
    <text x="0" y="-50" text-anchor="middle" font-family="Impact,sans-serif" font-size="26" fill="#ff4fa0">TANK YOU FOR LISTENING</text><text x="0" y="-22" text-anchor="middle" font-family="Marker Felt,cursive" font-size="16" fill="#fff">a true crime podcast (episode 1 of 1)</text>
    ${[-110,110].map(x=>`<g transform="translate(${x},-120)"><path d="M0,0 V-40" stroke="#555" stroke-width="5"/><rect x="-14" y="-82" width="28" height="44" rx="14" fill="#333" stroke="#1b1b1b" stroke-width="3"/><path d="M-10,-70 H10 M-10,-62 H10 M-10,-54 H10" stroke="#777" stroke-width="2"/></g>`).join('')}
    <g transform="translate(0,-170)"><rect x="-56" y="-18" width="112" height="34" rx="8" fill="#c22" stroke="#1b1b1b" stroke-width="3" class="led"/><text x="0" y="7" text-anchor="middle" font-family="Impact,sans-serif" font-size="20" fill="#fff">ON AIR</text></g></g>`,
});
FRONT_PROPS.push('tape','mics');

// Thursday 4:05 PM security footage (techroom monitor)
Object.assign(MONITOR, {
  tiny:()=>`<rect width="420" height="270" fill="#9aa890"/><rect x="40" y="30" width="300" height="130" fill="#2a3a2e"/><rect y="200" width="420" height="70" fill="#7a7a6e"/>
    <g opacity=".55"><g transform="translate(260,236) scale(.4)">${PROPS.tank}</g></g>
    <g transform="translate(130,240)"><ellipse cx="0" cy="-30" rx="16" ry="30" fill="#1b1b1b" opacity=".75"/><circle cx="0" cy="-74" r="16" fill="#1b1b1b" opacity=".75"/><path d="M14,-40 L60,-14" stroke="#1b1b1b" stroke-width="6" opacity=".7"/></g>
    ${Array.from({length:30},(_,i)=>`<rect x="0" y="${i*9}" width="420" height="2" fill="#fff" opacity=".12"/>`).join('')}
    <text x="12" y="258" font-family="Courier New,monospace" font-size="16" font-weight="bold" fill="#fff" stroke="#1b1b1b" stroke-width="3" paint-order="stroke">CAM 4 · DETENTION · THU 16:05</text>
    <text x="12" y="24" font-family="Courier New,monospace" font-size="16" fill="#1fe0a0">SUBJECT: SMALL</text>`,
  tiny2:()=>`<rect width="420" height="270" fill="#9aa890"/><rect x="40" y="30" width="300" height="130" fill="#2a3a2e"/><rect y="200" width="420" height="70" fill="#7a7a6e"/>
    <g transform="translate(300,244) scale(.42)">${PROPS.tank}</g>
    <g transform="translate(140,250) scale(.5)">${charSVG('B',{x:0,y:0,ex:'h'})}</g>
    <path d="M168,198 L240,224" stroke="#1b1b1b" stroke-width="4"/>
    <circle cx="390" cy="22" r="8" fill="#e8202a" class="led"/><text x="300" y="28" font-family="Courier New,monospace" font-size="16" font-weight="bold" fill="#e8202a">REC</text>
    <text x="12" y="258" font-family="Courier New,monospace" font-size="16" font-weight="bold" fill="#fff" stroke="#1b1b1b" stroke-width="3" paint-order="stroke">CAM 5 · DETENTION · THU 16:05</text>`,
});

// Bronia, back home, with the gold star the primary school kids gave her
PROPS.tankstar = PROPS.tank.replace(/<\/g>$/, `<g transform="translate(36,-126) rotate(-12)"><path d="M0,-16 L4.7,-6.5 15.2,-4.9 7.6,2.5 9.4,12.9 0,8 -9.4,12.9 -7.6,2.5 -15.2,-4.9 -4.7,-6.5 Z" fill="#ffd21f" stroke="#1b1b1b" stroke-width="2.5" stroke-linejoin="round"/><circle cx="-4" cy="-6" r="2.4" fill="#fff" opacity=".8"/></g></g>`);
