// Episode 4 location: the Wombat Quiz Bowl (gym stage) + podiums. Original designs.
Object.assign(BG, {
  quizhall:`<defs>${lg('qzw',[[0,'#1f3f7a'],[1,'#122650']])}${rg('qzspot',[[0,'#fff6c8',.5],[1,'#fff6c8',0]])}${lg('qzfl',[[0,'#d8a868'],[1,'#a87a42']])}</defs>
    <rect width="1280" height="720" fill="url(#qzw)"/>
    ${Array.from({length:22},(_,i)=>`<circle cx="${30+i*58}" cy="${30+(i%2)*14}" r="7" fill="${['#ffd21f','#ff4fa0','#1fe0a0'][i%3]}" class="led" style="animation-delay:${(i%5)*.2}s"/>`).join('')}
    <g transform="translate(640,170)"><rect x="-300" y="-110" width="600" height="200" rx="16" fill="#111" stroke="#1b1b1b" stroke-width="6"/><rect x="-286" y="-96" width="572" height="172" rx="10" fill="#0a0a0a" stroke="#ffd21f" stroke-width="3"/>
      <text x="0" y="-60" text-anchor="middle" font-family="Impact,sans-serif" font-size="30" fill="#ffd21f">WOMBAT QUIZ BOWL</text>
      <text x="-150" y="-22" text-anchor="middle" font-family="Impact,sans-serif" font-size="22" fill="#7fd1ff">FYON</text><text x="150" y="-22" text-anchor="middle" font-family="Impact,sans-serif" font-size="22" fill="#ff8fc8">ANNA</text>
      <text id="scoreF" x="-150" y="56" text-anchor="middle" font-family="Courier New,monospace" font-weight="bold" font-size="70" fill="#ff5a1f">0</text><text id="scoreQ" x="150" y="56" text-anchor="middle" font-family="Courier New,monospace" font-weight="bold" font-size="70" fill="#ff5a1f">0</text>
      <path d="M0,-36 V70" stroke="#333" stroke-width="4"/><path d="M-120,90 L-150,140 M120,90 L150,140" stroke="#333" stroke-width="6"/></g>
    <path d="M200,0 L60,560 L420,560 Z" fill="#7fd1ff" opacity=".08"/><path d="M1080,0 L860,560 L1220,560 Z" fill="#ff8fc8" opacity=".08"/>
    ${[[60,'#7fd1ff','TEAM FYON 🥚'],[1000,'#ff8fc8','TEAM ANNA 📚']].map(([x,c,t])=>`<g transform="translate(${x},320) rotate(${x<500?-4:4})"><rect width="220" height="70" rx="8" fill="${c}" stroke="#1b1b1b" stroke-width="4"/><text x="110" y="45" text-anchor="middle" font-family="Marker Felt,cursive" font-size="26" fill="#1b1b1b">${t}</text></g>`).join('')}
    <ellipse cx="640" cy="560" rx="460" ry="70" fill="url(#qzspot)"/>
    <rect y="540" width="1280" height="70" fill="url(#qzfl)"/>${Array.from({length:12},(_,i)=>`<path d="M${i*110},540 V610" stroke="#8a5a2a" stroke-width="2"/>`).join('')}<rect y="536" width="1280" height="10" fill="#5a3a1a" stroke="#1b1b1b" stroke-width="3"/><rect y="606" width="1280" height="20" fill="#3a2410"/>
    <g>${Array.from({length:24},(_,i)=>{const x=i*56+10,y=690-(i%3)*12;return `<g transform="translate(${x},${y})"><ellipse cx="0" cy="40" rx="34" ry="40" fill="#0a1430"/><circle cx="0" cy="-8" r="26" fill="#0e1a3a"/>${i%5===2?`<rect x="-26" y="-74" width="52" height="30" rx="4" fill="${i%2?'#7fd1ff':'#ff8fc8'}" stroke="#1b1b1b" stroke-width="2"/><path d="M0,-44 V-30" stroke="#1b1b1b" stroke-width="4"/>`:''}</g>`;}).join('')}</g>`,
});

const podium=(name,col,id)=>`<g class="prop podium"><path d="M-90,-150 L90,-150 L76,0 L-76,0 Z" fill="${col}" stroke="#1b1b1b" stroke-width="4"/><rect x="-100" y="-166" width="200" height="22" rx="4" fill="#fffaf0" stroke="#1b1b1b" stroke-width="4"/>
  <rect x="-66" y="-118" width="132" height="44" rx="6" fill="#1b1b1b"/><text x="0" y="-86" text-anchor="middle" font-family="Impact,sans-serif" font-size="30" fill="#fff">${name}</text>
  <g class="buzzer" id="buzz${id}"><ellipse cx="50" cy="-170" rx="24" ry="9" fill="#555" stroke="#1b1b1b" stroke-width="3"/><path d="M28,-172 Q50,-200 72,-172 Z" fill="#c22" stroke="#1b1b1b" stroke-width="3"/></g>
  <path d="M-70,-40 H70 M-60,-20 H60" stroke="#1b1b1b" stroke-width="3" opacity=".25"/></g>`;
Object.assign(PROPS, {
  podiumF: podium('FYON','#7fd1ff','F'),
  podiumQ: podium('ANNA','#ff8fc8','Q'),
});
FRONT_PROPS.push('podiumF','podiumQ');
