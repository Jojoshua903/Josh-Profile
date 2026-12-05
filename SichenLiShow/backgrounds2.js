// Episode 2 locations: Room 2B classroom, the Student Tech Team closet, Julie's detective office.
Object.assign(BG, {
  classroom:`<defs>${lg('crw',[[0,'#fdf0d0'],[1,'#f2dcae']])}${lg('crsky',[[0,'#a8dcff'],[1,'#e4f5ff']])}${rg('crsun',[[0,'#fff8d0',.6],[1,'#fff8d0',0]])}</defs>
    <rect width="1280" height="720" fill="url(#crw)"/>
    <rect y="0" width="1280" height="40" fill="#e8cfa0"/><rect y="440" width="1280" height="120" fill="#c9e0b0"/><path d="M0,440 H1280" stroke="#1b1b1b" stroke-width="4"/>
    ${[80,1030].map(x=>`<g transform="translate(${x},100)"><rect width="170" height="230" fill="url(#crsky)" ${OLb}/><ellipse cx="60" cy="70" rx="40" ry="14" fill="#fff"/><path d="M0,200 Q60,170 170,190 V230 H0 Z" fill="#8fd07a"/><path d="M85,0 V230 M0,115 H170" stroke="#1b1b1b" stroke-width="6"/><rect x="-10" y="226" width="190" height="14" fill="#fffaf0" stroke="#1b1b1b" stroke-width="3"/></g><ellipse cx="${x+85}" cy="420" rx="160" ry="60" fill="url(#crsun)"/>`).join('')}
    <g transform="translate(350,70)"><rect width="580" height="300" rx="8" fill="#fbfdff" stroke="#8a8f99" stroke-width="14"/><rect width="580" height="300" rx="8" fill="none" stroke="#1b1b1b" stroke-width="3"/>
      <text x="40" y="70" font-family="Marker Felt,cursive" font-size="34" fill="#1f56b0">E = mc² … probably</text>
      <text x="40" y="130" font-family="Marker Felt,cursive" font-size="28" fill="#c22">QUIZ FRIDAY!!!</text>
      <path d="M380,110 q30,-40 60,0 t60,0" stroke="#1aa39a" stroke-width="4" fill="none"/><circle cx="470" cy="200" r="46" fill="none" stroke="#7b2fa8" stroke-width="4"/><path d="M424,200 H516 M470,154 V246" stroke="#7b2fa8" stroke-width="2"/>
      <text x="40" y="210" font-family="Marker Felt,cursive" font-size="24" fill="#333">Sub today: Mr. Hare</text><text x="40" y="250" font-family="Marker Felt,cursive" font-size="20" fill="#888">(do not ask him things)</text>
      <rect x="20" y="300" width="540" height="14" fill="#c8ccd4" stroke="#1b1b1b" stroke-width="3"/><rect x="60" y="292" width="30" height="8" rx="3" fill="#c22"/><rect x="100" y="292" width="30" height="8" rx="3" fill="#1f56b0"/></g>
    <g transform="translate(1160,40)"><circle cx="0" cy="40" r="34" fill="#fff" ${OLb}/><path d="M0,40 V18 M0,40 L14,48" stroke="#1b1b1b" stroke-width="4" stroke-linecap="round"/></g>
    <g transform="translate(250,40)"><rect width="70" height="90" fill="#ffd21f" stroke="#1b1b1b" stroke-width="3" transform="rotate(-5)"/><text x="35" y="50" text-anchor="middle" font-family="Marker Felt,cursive" font-size="16" fill="#1b1b1b" transform="rotate(-5)">READ!</text></g>
    ${floorTiles(560,160,'#b9a07a','#9e8762',18)}<rect y="556" width="1280" height="10" fill="#6d5a3e"/>
    ${[[90,600],[330,610],[950,610],[1190,600]].map(([x,y])=>`<g transform="translate(${x},${y})"><rect x="-80" y="-34" width="160" height="16" rx="3" fill="#e0a860" ${OLb}/><rect x="-70" y="-18" width="10" height="56" fill="#8a8f99" stroke="#1b1b1b" stroke-width="2.5"/><rect x="60" y="-18" width="10" height="56" fill="#8a8f99" stroke="#1b1b1b" stroke-width="2.5"/></g>`).join('')}`,

  techroom:`<defs>${lg('trw',[[0,'#3a4a5c'],[1,'#26313e']])}${rg('trglow',[[0,'#7fe0ff',.35],[1,'#7fe0ff',0]])}</defs>
    <rect width="1280" height="720" fill="url(#trw)"/>${Array.from({length:12},(_,i)=>`<rect x="${i*110}" y="0" width="2" height="560" fill="#2a3644"/>`).join('')}
    <ellipse cx="960" cy="290" rx="380" ry="230" fill="url(#trglow)"/>
    ${[40,170].map(x=>`<g transform="translate(${x},150)"><rect width="110" height="410" rx="6" fill="#1b232c" ${OLb}/>${Array.from({length:10},(_,i)=>`<rect x="10" y="${12+i*39}" width="90" height="30" rx="3" fill="#2c3846" stroke="#111" stroke-width="2"/><circle class="led" style="animation-delay:${((i*7+x)%13)/10}s" cx="22" cy="${27+i*39}" r="4" fill="${['#1fe0a0','#ffd21f','#ff4fa0'][i%3]}"/><circle class="led" style="animation-delay:${((i*3+x)%11)/9}s" cx="34" cy="${27+i*39}" r="4" fill="#1fe0a0"/><rect x="50" y="${23+i*39}" width="40" height="6" rx="2" fill="#111"/>`).join('')}</g>`).join('')}
    <g transform="translate(740,130)"><rect x="-20" y="-20" width="460" height="320" rx="14" fill="#11161c" ${OLb}/>
      <rect x="0" y="0" width="420" height="270" fill="#0a1a14"/><g id="mon"></g><rect x="0" y="0" width="420" height="270" fill="none" stroke="#1b1b1b" stroke-width="3"/>
      <rect x="190" y="300" width="40" height="40" fill="#11161c" stroke="#1b1b1b" stroke-width="3"/><rect x="140" y="336" width="140" height="14" rx="5" fill="#11161c" stroke="#1b1b1b" stroke-width="3"/></g>
    <g transform="translate(480,180)">${[0,1].map(i=>`<g transform="translate(${i*130},0)"><rect width="110" height="76" rx="6" fill="#11161c" ${OLb}/><rect x="8" y="8" width="94" height="60" fill="#0e2a3a"/><path d="M14,${30+i*8} h40 M14,${42-i*6} h60 M14,54 h30" stroke="#1fe0a0" stroke-width="3" opacity=".8"/></g>`).join('')}</g>
    <g transform="translate(470,40)"><rect width="300" height="74" rx="8" fill="#ffd21f" ${OLb}/><text x="150" y="34" text-anchor="middle" font-family="Impact,sans-serif" font-size="26" fill="#1b1b1b">STUDENT TECH TEAM</text><text x="150" y="60" text-anchor="middle" font-family="Marker Felt,cursive" font-size="17" fill="#1b1b1b">authorized nerds only</text></g>
    <path d="M300,560 Q340,470 420,520 T560,500 T700,560" stroke="#111" stroke-width="7" fill="none"/><path d="M320,560 Q380,500 470,540" stroke="#c22" stroke-width="5" fill="none"/>
    <rect y="560" width="1280" height="160" fill="#4a5560"/><path d="M0,560 H1280" stroke="#1b1b1b" stroke-width="4"/>${Array.from({length:9},(_,i)=>`<path d="M${i*160},560 L${i*160-60},720" stroke="#3e4852" stroke-width="3"/>`).join('')}
    <g transform="translate(560,600)"><rect x="-120" y="-50" width="240" height="20" rx="4" fill="#6a7682" ${OLb}/><rect x="-60" y="-80" width="90" height="32" rx="4" fill="#d8dce2" stroke="#1b1b1b" stroke-width="3"/>${Array.from({length:8},(_,i)=>`<rect x="${-54+i*10}" y="-74" width="7" height="6" fill="#8a8f99"/>`).join('')}<circle cx="70" cy="-62" r="12" fill="#c22" stroke="#1b1b1b" stroke-width="3"/><path d="M64,-66 l12,8 M64,-58 l12,-8" stroke="#fff" stroke-width="2"/></g>`,

  office:`<defs>${rg('ofbulb',[[0,'#ffe9a0',.75],[.5,'#ffe9a0',.25],[1,'#ffe9a0',0]])}${lg('ofw',[[0,'#4a3a5a'],[1,'#2a2236']])}</defs>
    <rect width="1280" height="720" fill="url(#ofw)"/>
    <g opacity=".22">${Array.from({length:9},(_,i)=>`<path d="M${880+i*14},${80+i*44} L${1280},${60+i*44} L1280,${84+i*44} L${880+i*14},${102+i*44} Z" fill="#ffe9a0"/>`).join('')}</g>
    <ellipse cx="640" cy="230" rx="520" ry="330" fill="url(#ofbulb)"/>
    <path d="M640,0 V90" stroke="#1b1b1b" stroke-width="3"/><path d="M610,90 H670 L690,120 H590 Z" fill="#333" stroke="#1b1b1b" stroke-width="3"/><circle cx="640" cy="128" r="14" fill="#fff3c0" stroke="#1b1b1b" stroke-width="3"/>
    <g transform="translate(360,150)"><rect width="560" height="300" rx="6" fill="#b8865a" stroke="#6a4a2a" stroke-width="14"/><rect width="560" height="300" rx="6" fill="none" stroke="#1b1b1b" stroke-width="3"/>
      ${[[60,40,'#1f3550'],[230,30,'#ffd21f'],[420,50,'#d33a2c'],[90,170,'#c8e05a'],[300,160,'#7fd1ff'],[450,180,'#ff8fc8']].map(([x,y,c],i)=>`<g transform="translate(${x},${y}) rotate(${(i%2?4:-5)})"><rect width="90" height="80" fill="#fffaf0" stroke="#1b1b1b" stroke-width="2.5"/><rect x="8" y="8" width="74" height="48" fill="${c}"/><circle cx="45" cy="0" r="6" fill="#c22" stroke="#1b1b1b" stroke-width="1.5"/></g>`).join('')}
      <path d="M105,40 L275,30 L465,50 M105,40 L135,170 L345,160 L275,30 M345,160 L495,180 L465,50" stroke="#e8202a" stroke-width="3" fill="none"/>
      <text x="280" y="280" text-anchor="middle" font-family="Marker Felt,cursive" font-size="24" fill="#fffaf0">WHY DID HE SMILE?</text>
      <g transform="translate(64,120)"><path d="M12,0 Q0,0 2,14 Q4,26 14,26 Q24,26 24,14 Q24,4 12,0 Z" fill="#1f3550"/></g>
      <text x="105" y="128" font-family="Marker Felt,cursive" font-size="14" fill="#1b1b1b">THE DUKE</text></g>
    <g transform="translate(160,170)"><rect x="-6" y="0" width="12" height="390" fill="#c8a070" stroke="#1b1b1b" stroke-width="3"/><path d="M-50,380 Q0,350 50,380 L44,400 L-44,400 Z" fill="#8a8f99" stroke="#1b1b1b" stroke-width="3"/>${Array.from({length:9},(_,i)=>`<path d="M${-40+i*10},392 Q${-40+i*10},420 ${-46+i*12},440" stroke="#ddd" stroke-width="5" fill="none"/>`).join('')}</g>
    <g transform="translate(120,500)"><path d="M-40,0 L40,0 L32,60 L-32,60 Z" fill="#ffd21f" stroke="#1b1b1b" stroke-width="3"/><path d="M-36,0 Q0,-30 36,0" fill="none" stroke="#1b1b1b" stroke-width="3"/></g>
    <g transform="translate(1100,470)"><rect x="-90" y="0" width="180" height="90" fill="#a47a4a" ${OLb}/><path d="M-90,30 H90 M-90,60 H90" stroke="#7a5a34" stroke-width="3"/><text x="0" y="52" text-anchor="middle" font-family="Impact,sans-serif" font-size="24" fill="#5a3a1a">PEARS</text>
      ${[-60,-20,20,60].map(x=>`<g transform="translate(${x},-6)"><path d="M0,-30 Q-18,-28 -16,-8 Q-14,10 0,10 Q14,10 16,-8 Q18,-28 0,-30 Z" fill="#c8e05a" stroke="#1b1b1b" stroke-width="2.5"/><path d="M0,-30 l2,-10" stroke="#5a3a22" stroke-width="3"/></g>`).join('')}</g>
    <g transform="translate(640,40)"><rect x="-150" y="0" width="300" height="46" rx="6" fill="#1b1b1b" stroke="#ffd21f" stroke-width="3"/><text x="0" y="32" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="24" fill="#ffd21f">J U L I E · Investigations</text></g>
    <rect y="560" width="1280" height="160" fill="#3a2e3e"/><path d="M0,560 H1280" stroke="#1b1b1b" stroke-width="4"/>
    <g transform="translate(640,610)"><rect x="-200" y="-56" width="400" height="22" rx="4" fill="#6a4a2a" ${OLb}/><rect x="-186" y="-34" width="14" height="90" fill="#4a3220" stroke="#1b1b1b" stroke-width="3"/><rect x="172" y="-34" width="14" height="90" fill="#4a3220" stroke="#1b1b1b" stroke-width="3"/>
      <g transform="translate(120,-56)"><path d="M-10,0 L-26,-50 L10,-50 Z" fill="#333" stroke="#1b1b1b" stroke-width="3"/><rect x="-4" y="-50" width="6" height="50" fill="#333"/></g>
      <rect x="-150" y="-70" width="80" height="14" fill="#fffaf0" stroke="#1b1b1b" stroke-width="2" transform="rotate(-6 -110 -63)"/></g>`,
});

// Monitor feed states for the "Enhance" scene (drawn into #mon, 420x270)
const MONITOR = {
  off:'',
  static:`<g class="static">${Array.from({length:34},(_,i)=>`<rect x="0" y="${i*8}" width="420" height="${2+(i*7)%5}" fill="#${['8a8f99','c8ccd4','4a4f59','e8e8e8'][i%4]}" opacity=".7"/>`).join('')}</g>`,
  blur:(()=>{ const cols=['#26313e','#1f3550','#e8b98f','#121212','#2a3644','#d8c8a0']; let o=''; for(let y=0;y<4;y++)for(let x=0;x<6;x++){ o+=`<rect x="${x*70}" y="${y*68}" width="70" height="68" fill="${cols[(x*3+y*5+(x===2&&y===1?2:0))%cols.length]}"/>`; } return o+`<text x="12" y="24" font-family="Courier New,monospace" font-size="16" fill="#1fe0a0">ENHANCE 1x</text>`; })(),
  blur2:(()=>{ let o=''; for(let y=0;y<9;y++)for(let x=0;x<14;x++){ const inFace=(x>=4&&x<=6&&y>=2&&y<=4), hair=(x>=4&&x<=6&&y===1)||((x===3||x===7)&&y>=2&&y<=5), body=(x>=4&&x<=6&&y>=5), s2=(x>=9&&x<=11&&y>=2); const c=inFace?'#e8b98f':hair?'#121212':body?'#1f3550':s2?(y<=4?'#f6d3b3':'#ffd21f'):((x+y)%2?'#c8d0b4':'#b8c4a0'); o+=`<rect x="${x*30}" y="${y*30}" width="30" height="30" fill="${c}"/>`; } return o+`<text x="12" y="24" font-family="Courier New,monospace" font-size="16" fill="#1b1b1b">ENHANCE 2x</text>`; })(),
  clear:()=>`<rect width="420" height="270" fill="#d9e4c8"/>${Array.from({length:6},(_,i)=>`<rect x="${i*70}" y="40" width="66" height="170" fill="#3f7fbf" stroke="#1b1b1b" stroke-width="2"/>`).join('')}<rect y="210" width="420" height="60" fill="#b8a07a"/>
    <g transform="translate(150,262) scale(.62)">${charSVG('Z',{x:0,y:0,ex:'h'})}</g><g transform="translate(290,262) scale(.6)">${charSVG('S',{x:0,y:0,ex:'h',flip:true})}</g>
    <g transform="translate(250,70)"><rect x="-6" y="-26" width="120" height="40" rx="12" fill="#fff" stroke="#1b1b1b" stroke-width="3"/><path d="M14,14 L4,30 L28,14" fill="#fff" stroke="#1b1b1b" stroke-width="3"/><text x="54" y="2" text-anchor="middle" font-family="Marker Felt,cursive" font-size="18" fill="#1b1b1b">*whisper*</text></g>
    <circle cx="390" cy="22" r="8" fill="#e8202a" class="led"/><text x="300" y="28" font-family="Courier New,monospace" font-size="16" font-weight="bold" fill="#e8202a">REC</text>
    <text x="12" y="258" font-family="Courier New,monospace" font-size="16" font-weight="bold" fill="#fff" stroke="#1b1b1b" stroke-width="3" paint-order="stroke">CAM 2 · EAST HALL · 08:02</text>`,
};

// Julie's secret bookshelf (classroom)
PROPS.bookshelf=`<g class="prop bookshelf"><rect x="-110" y="-330" width="220" height="330" rx="6" fill="#8a5a3a" stroke="#1b1b1b" stroke-width="4"/><rect x="-96" y="-316" width="192" height="302" fill="#5a3a22"/>
  ${[0,1,2,3].map(r=>`<rect x="-100" y="${-246+r*76}" width="200" height="10" fill="#8a5a3a" stroke="#1b1b1b" stroke-width="2.5"/>`+Array.from({length:9},(_,i)=>{const h=44+((i*7+r*5)%22),w=14+((i*3+r)%8);return `<rect x="${-90+i*20}" y="${-246+r*76-h}" width="${w}" height="${h}" fill="${['#c22','#1f56b0','#1aa39a','#ffd21f','#7b2fa8','#ff8a5c'][(i+r)%6]}" stroke="#1b1b1b" stroke-width="2"/>`;}).join('')).join('')}
  <path d="M96,-320 L104,-300 M96,-20 L104,-40" stroke="#ffd21f" stroke-width="3"/><circle cx="80" cy="-170" r="5" fill="#ffd21f" stroke="#1b1b1b" stroke-width="2"/></g>`;
