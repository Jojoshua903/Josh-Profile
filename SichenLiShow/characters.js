// Cutout-style character builder. Origin = feet center. Original designs.
const SKIN = { light:'#f6d3b3', tan:'#e8b98f', med:'#d09a6c', brown:'#a8714a' };
const CHARS = {
  N:{name:'Nathan', skin:SKIN.light, hair:'curly', hc:'#6b3f1f', top:'tee', shirt:'#1f56b0', text:'KU', tc:'#e8000d', tco:'#fff', pants:'#41557a', shoes:'#e8e8e8', s:1},
  L:{name:'Lars', skin:SKIN.light, hair:'curlysmall', hc:'#b08350', top:'stripe', shirt:'#f29e1b', stripe2:'#fff1cf', pants:'#5a6a3a', shoes:'#c0392b', s:0.84},
  C:{name:'Chemmy', skin:SKIN.light, hair:'straight', hc:'#6e4426', top:'track', shirt:'#b3202a', trim:'#fff', pants:'#1f1f2a', shoes:'#fff', s:1},
  J:{name:'Josh', skin:SKIN.light, hair:'fringe', hc:'#7a4b28', top:'hoodie', shirt:'#2f8a57', glasses:true, pants:'#2b3c66', shoes:'#222', board:true, s:1},
  F:{name:'Fyon', skin:SKIN.light, hair:'egg', hc:'#c9a26b', top:'vest', shirt:'#f1ead2', vest:'#6a4c93', tie:'#2d5aa0', pants:'#6a5a46', shoes:'#5a3a22', egg:true, pens:true, s:1},
  D:{name:'Daniel', skin:SKIN.tan, hair:'fringe', hc:'#151515', top:'tee', shirt:'#d33a2c', text:'⚡', tc:'#ffd21f', pants:'#2a2a2a', shoes:'#111', s:1},
  R:{name:'Reshman', skin:SKIN.brown, hair:'short', hc:'#111', top:'tee', shirt:'#ff7a29', pocket:true, pants:'#334466', shoes:'#fff', phone:true, s:1},
  M:{name:'Milo', skin:SKIN.light, hair:'messy', hc:'#141414', top:'tee', shirt:'#26262e', text:'♫', tc:'#ff4fa0', pants:'#3a2e5a', shoes:'#ff4fa0', headphones:true, chain:true, s:1},
  Z:{name:'Deniz', skin:SKIN.tan, hair:'long', hc:'#121212', top:'turtle', shirt:'#1f3550', pants:'#1a1a1a', shoes:'#111', glasses:true, ice:true, s:1.02},
  S:{name:'Sichen', skin:SKIN.light, hair:'messyfringe', hc:'#101010', top:'tee', shirt:'#ffd21f', text:'LOL', tc:'#d12', pants:'#2d4a7a', shoes:'#d12', s:0.95},
  A:{name:'ATI', skin:SKIN.light, hair:'knot', hc:'#9a9a9a', top:'dress', dress:'#7b2fa8', pearls:true, s:1.12, shoes:'#2a1a2a'},
  B:{name:'RBI', skin:SKIN.light, hair:'fringe', hc:'#7a4b28', top:'tee', shirt:'#4fb3e8', text:'★', tc:'#fff', pants:'#c33', shoes:'#fff', backpack:true, s:0.68},
  P:{name:'Maciej', skin:SKIN.light, hair:'buzz', hc:'#d8b65e', top:'tee', shirt:'#5e6b3a', text:'🦖', pants:'#4a4430', camo:true, shoes:'#3a2a1a', s:1.12},
  T:{name:'Thomas', skin:SKIN.light, hair:'side', hc:'#c8551e', top:'polo', shirt:'#a6d930', pants:'#666', shoes:'#333', freckles:true, s:0.9},
  G:{name:'Girl', skin:SKIN.med, hair:'ponytail', hc:'#2a1a10', top:'tee', shirt:'#ff8fc8', pants:'#4a4ab0', shoes:'#fff', s:0.95, lashes:true},
  K:{name:'Mr. Hare', skin:SKIN.light, hair:'bald', hc:'#777', top:'suit', shirt:'#8a8f99', tie:'#a22', pants:'#3a3d45', shoes:'#111', s:1.1, mustache:true},
  // recurring characters for future episodes
  W:{name:'Raaf', skin:SKIN.light, hair:'short', hc:'#e8c860', top:'tee', shirt:'#7fd1ff', text:'BYTE ME', tc:'#1b1b1b', pants:'#556070', shoes:'#e8e8e8', glasses:true, lanyard:'TECH', s:1.02},
  I:{name:'Lina', skin:SKIN.light, hair:'long', front:'bangs', hc:'#0e0e12', top:'tee', shirt:'#c8b6ff', pants:'#2e3a5a', shoes:'#fff', lashes:true, hairclip:'#ff4fa0', s:0.92},
  Q:{name:'Anna', skin:SKIN.light, hair:'long', front:'part', hc:'#f0d27a', top:'polo', shirt:'#1f3f7a', pants:'#8a8f99', shoes:'#5a3a22', lashes:true, headband:'#e8202a', book:true, s:0.94},
  U:{name:'Julie', skin:SKIN.light, hair:'bob', hc:'#7a4520', top:'trench', shirt:'#c9a46a', belt:'#7a5a30', pants:'#3a3a3a', shoes:'#5a3a22', lashes:true, magnifier:true, pear:true, s:0.92},
  E:{name:'Eldgie', skin:SKIN.brown, hair:'short', hc:'#111', top:'jersey', shirt:'#f29e1b', trim:'#1f3f7a', text:'7', tc:'#1f3f7a', tco:'#fff', pants:'#f29e1b', shoes:'#e8202a', headband:'#fff', s:1.18},
  O:{name:'Duco', skin:SKIN.light, hair:'wavy', hc:'#d2601e', top:'hoodie', shirt:'#3a3a48', pants:'#2b3c66', shoes:'#111', freckles:true, shades:true, s:0.98},
};

// colour helpers
function shade(hex,amt){ let h=hex.replace('#',''); if(h.length===3)h=h.split('').map(x=>x+x).join(''); const n=parseInt(h,16);
  const f=v=>Math.max(0,Math.min(255,Math.round(v+(amt<0?v*amt:(255-v)*amt))));
  return '#'+[f(n>>16),f((n>>8)&255),f(n&255)].map(v=>v.toString(16).padStart(2,'0')).join(''); }
const OL='stroke="#1b1b1b" stroke-width="3" stroke-linejoin="round"';

function hairSVG(c){
  const h=c.hc, d=shade(h,-.35), hi=shade(h,.35);
  const curl=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${h}" stroke="${d}" stroke-width="3"/><path d="M${x-r*.5},${y-r*.2} q${r*.4},-${r*.5} ${r*.8},0" stroke="${hi}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
  switch(c.hair){
    case 'curly': { let o=`<path d="M-62,-186 Q-66,-256 0,-258 Q66,-256 62,-186 Z" fill="${d}"/>`; for(let i=0;i<11;i++){const a=Math.PI*(1.04+i*0.092); o+=curl(Math.cos(a)*56,-190+Math.sin(a)*52,17);} return o+curl(-26,-236,18)+curl(26,-236,18)+curl(0,-244,21); }
    case 'curlysmall': { let o=''; for(let i=0;i<9;i++){const a=Math.PI*(1.1+i*0.1); o+=curl(Math.cos(a)*50,-194+Math.sin(a)*50,12);} return o+curl(-12,-242,11)+curl(12,-242,11); }
    case 'fringe': return `<path d="M-60,-186 Q-62,-254 0,-254 Q62,-254 60,-186 L50,-200 L39,-210 L28,-200 L16,-214 L4,-203 L-8,-216 L-20,-203 L-32,-214 L-45,-200 Z" fill="${h}" ${OL}/><path d="M-30,-240 Q0,-250 30,-242" stroke="${hi}" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/>`;
    case 'messyfringe': return `<path d="M-60,-186 L-68,-216 L-50,-228 L-60,-252 L-30,-246 L-20,-268 L0,-250 L20,-270 L30,-246 L60,-254 L52,-226 L68,-212 L60,-186 L46,-204 L34,-196 L22,-211 L8,-198 L-6,-213 L-20,-198 L-34,-211 L-46,-196 Z" fill="${h}" ${OL}/><path d="M-26,-236 L-6,-242 M10,-240 L28,-234" stroke="${hi}" stroke-width="3" stroke-linecap="round" opacity=".6"/>`;
    case 'straight': return `<path d="M-62,-176 Q-66,-256 0,-254 Q66,-256 62,-176 L54,-176 Q52,-214 20,-222 L-30,-212 Q-52,-206 -54,-176 Z" fill="${h}" ${OL}/><path d="M-40,-232 Q-10,-246 26,-238" stroke="${hi}" stroke-width="4" fill="none" stroke-linecap="round" opacity=".6"/>`;
    case 'egg': return `<path d="M-14,-270 Q0,-286 12,-272" stroke="${h}" stroke-width="5" fill="none" stroke-linecap="round"/><ellipse cx="-22" cy="-246" rx="14" ry="8" fill="#fff" opacity=".45" transform="rotate(-25 -22 -246)"/>`;
    case 'short': return `<path d="M-57,-196 Q-60,-252 0,-252 Q60,-252 57,-196 Q40,-226 0,-224 Q-40,-226 -57,-196 Z" fill="${h}" ${OL}/><path d="M-20,-242 Q0,-246 20,-242" stroke="${hi}" stroke-width="3" fill="none" opacity=".6"/>`;
    case 'buzz': return `<path d="M-56,-200 Q-58,-250 0,-250 Q58,-250 56,-200 Q30,-230 0,-230 Q-30,-230 -56,-200 Z" fill="${h}" opacity=".9"/>${Array.from({length:14},(_,i)=>`<circle cx="${-44+i*6.8}" cy="${-236+Math.abs(i-6.5)*1.6}" r="1.4" fill="${d}"/>`).join('')}`;
    case 'messy': return `<path d="M-60,-190 L-74,-222 L-48,-226 L-62,-260 L-28,-244 L-18,-278 L4,-250 L26,-280 L32,-246 L68,-258 L52,-224 L74,-214 L60,-190 Q40,-220 0,-222 Q-40,-220 -60,-190 Z" fill="${h}" ${OL}/><path d="M-30,-238 L-14,-250 M8,-246 L24,-256" stroke="${hi}" stroke-width="3" stroke-linecap="round" opacity=".5"/>`;
    case 'long': return `<path d="M-64,-104 Q-70,-150 -66,-200 Q-66,-256 0,-256 Q66,-256 66,-200 Q70,-150 64,-104 L46,-108 L48,-196 Q30,-222 0,-222 Q-30,-222 -48,-196 L-46,-108 Z" fill="${h}" ${OL}/><path d="M-56,-180 Q-58,-140 -54,-114 M56,-180 Q58,-140 54,-114" stroke="${hi}" stroke-width="3" fill="none" opacity=".35"/>`;
    case 'knot': return `<circle cx="0" cy="-264" r="23" fill="${h}" ${OL}/><path d="M-12,-276 Q0,-262 12,-276 M-16,-262 Q0,-252 16,-262" stroke="${d}" stroke-width="3" fill="none"/><path d="M-59,-196 Q-62,-254 0,-254 Q62,-254 59,-196 Q30,-234 0,-234 Q-30,-234 -59,-196 Z" fill="${h}" ${OL}/><path d="M-40,-226 Q-20,-240 0,-238 M0,-238 Q20,-240 40,-226" stroke="${d}" stroke-width="2.5" fill="none"/>`;
    case 'side': return `<path d="M-59,-190 Q-62,-254 0,-254 Q62,-254 59,-198 Q22,-212 -10,-238 Q-30,-214 -59,-190 Z" fill="${h}" ${OL}/><path d="M-6,-244 Q20,-246 40,-232" stroke="${hi}" stroke-width="3" fill="none" opacity=".6"/>`;
    case 'ponytail': return `<path d="M50,-232 Q100,-222 86,-150 Q76,-196 52,-208 Z" fill="${h}" ${OL}/><circle cx="54" cy="-222" r="7" fill="#ff4fa0" stroke="#1b1b1b" stroke-width="2"/><path d="M-59,-190 Q-62,-254 0,-254 Q62,-254 59,-190 Q30,-228 -42,-216 Z" fill="${h}" ${OL}/>`;
    case 'bob': return `<path d="M-64,-150 Q-70,-200 -60,-226 Q-40,-258 0,-256 Q40,-258 60,-226 Q70,-200 64,-150 Q54,-146 48,-152 L50,-200 Q20,-214 -8,-226 Q-30,-210 -50,-200 L-48,-152 Q-56,-146 -64,-150 Z" fill="${h}" ${OL}/><path d="M-30,-238 Q0,-250 34,-236" stroke="${hi}" stroke-width="4" fill="none" opacity=".55"/>`;
    case 'wavy': return `<path d="M-60,-186 Q-70,-214 -56,-230 Q-58,-252 -32,-254 Q-18,-270 4,-258 Q24,-272 40,-254 Q66,-250 60,-226 Q72,-208 60,-186 Q52,-206 38,-206 Q30,-220 14,-212 Q0,-224 -14,-212 Q-30,-222 -40,-206 Q-54,-206 -60,-186 Z" fill="${h}" ${OL}/><path d="M-36,-238 q10,-8 20,0 M6,-244 q10,-8 20,0" stroke="${hi}" stroke-width="3" fill="none" opacity=".6"/>`;
    case 'bald': return `<path d="M-58,-186 Q-62,-206 -52,-212 L-50,-180 Z M58,-186 Q62,-206 52,-212 L50,-180 Z" fill="${h}"/><ellipse cx="-20" cy="-238" rx="16" ry="8" fill="#fff" opacity=".45" transform="rotate(-20 -20 -238)"/>`;
    default: return '';
  }
}

function bodySVG(c,id,flip,opts){
  const sh=c.shirt, sd=c.shirt?shade(c.shirt,-.22):'', pd=c.pants?shade(c.pants,-.25):'';
  const shoes=`<path d="M-46,2 Q-46,-14 -26,-14 L-8,-14 Q-2,-14 -2,-4 L-2,2 Z" fill="${c.shoes||'#222'}" ${OL}/><path d="M46,2 Q46,-14 26,-14 L8,-14 Q2,-14 2,-4 L2,2 Z" fill="${c.shoes||'#222'}" ${OL}/>
    <path d="M-44,0 H-4 M44,0 H4" stroke="${shade(c.shoes||'#222',-.4)}" stroke-width="4"/>`;
  if(c.top==='dress'){
    const dd=shade(c.dress,-.25);
    return `${shoes}<rect x="-26" y="-22" width="14" height="12" fill="${c.skin}" ${OL}/><rect x="12" y="-22" width="14" height="12" fill="${c.skin}" ${OL}/>
      <path d="M-46,-140 Q0,-150 46,-140 L72,-16 Q0,-6 -72,-16 Z" fill="${c.dress}" ${OL}/>
      <path d="M20,-140 L46,-140 L72,-16 Q54,-13 40,-12 Z" fill="${dd}" opacity=".6"/>
      <path d="M-30,-70 Q0,-60 30,-70" stroke="${dd}" stroke-width="3" fill="none"/>
      <path d="M-16,-144 L0,-124 L16,-144" fill="#fff" ${OL}/>
      <path d="M-50,-40 Q-48,-30 -40,-20 M0,-50 V-12 M48,-40 Q46,-30 38,-20" stroke="${dd}" stroke-width="2.5" fill="none"/>`;
  }
  let o=shoes;
  // legs
  o+=`<path d="M-38,-58 L-36,-14 L-8,-14 L-4,-58 Z" fill="${c.pants}" ${OL}/><path d="M38,-58 L36,-14 L8,-14 L4,-58 Z" fill="${c.pants}" ${OL}/>
      <path d="M-10,-56 L-9,-16 M10,-56 L9,-16" stroke="${pd}" stroke-width="5" opacity=".7"/>`;
  if(c.camo) o+=`<g fill="${pd}" opacity=".8"><ellipse cx="-24" cy="-40" rx="7" ry="4"/><ellipse cx="-18" cy="-24" rx="5" ry="3"/><ellipse cx="24" cy="-44" rx="6" ry="4"/><ellipse cx="20" cy="-26" rx="7" ry="3"/></g>`;
  // torso
  const torso='M-50,-138 Q0,-150 50,-138 Q58,-98 56,-52 Q0,-44 -56,-52 Q-58,-98 -50,-138 Z';
  o+=`<path d="${torso}" fill="${sh}" ${OL}/>`;
  o+=`<path d="M22,-142 Q44,-142 50,-138 Q58,-98 56,-52 Q40,-48 26,-47 Q34,-96 22,-142 Z" fill="${sd}" opacity=".55"/>`;
  if(c.top==='stripe'){ const cid='torso-'+id+'-'+(++bodySVG.n); o+=`<g clip-path="url(#${cid})">${[0,1,2,3].map(i=>`<rect x="-60" y="${-128+i*20}" width="120" height="9" fill="${c.stripe2}"/>`).join('')}</g><clipPath id="${cid}"><path d="${torso}"/></clipPath><path d="${torso}" fill="none" ${OL}/>`; }
  if(c.top==='track') o+=`<path d="M0,-146 V-50" stroke="#ddd" stroke-width="3"/><circle cx="0" cy="-122" r="3.5" fill="#ddd" stroke="#1b1b1b" stroke-width="1.5"/><path d="M-18,-148 L0,-136 L18,-148" fill="none" stroke="#1b1b1b" stroke-width="3"/>`;
  if(c.top==='hoodie') o+=`<path d="M-34,-146 Q0,-122 34,-146 Q30,-160 0,-158 Q-30,-160 -34,-146 Z" fill="${sd}" ${OL}/><path d="M-10,-134 L-12,-104 M10,-134 L12,-104" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="-12" cy="-102" r="3" fill="#fff"/><circle cx="12" cy="-102" r="3" fill="#fff"/><path d="M-32,-60 L-28,-84 L28,-84 L32,-60" fill="none" stroke="${shade(sh,-.4)}" stroke-width="3"/>`;
  if(c.top==='vest') o+=`<path d="M-50,-136 L-16,-140 L0,-100 L16,-140 L50,-136 Q58,-98 56,-52 Q0,-44 -56,-52 Q-58,-98 -50,-136 Z" fill="${c.vest}" ${OL}/>
      <g stroke="${shade(c.vest,.35)}" stroke-width="2" fill="none" opacity=".8"><path d="M-46,-110 L-26,-90 L-46,-70 M-26,-90 L-6,-70 M46,-110 L26,-90 L46,-70 M26,-90 L6,-70"/></g>
      <path d="M-6,-140 L6,-140 L8,-104 L0,-94 L-8,-104 Z" fill="${c.tie}" ${OL}/><path d="M-18,-146 L-4,-136 L-16,-130 Z M18,-146 L4,-136 L16,-130 Z" fill="#fff" ${OL}/>`;
  if(c.top==='polo') o+=`<path d="M-20,-148 L-4,-134 L-18,-128 Z M20,-148 L4,-134 L18,-128 Z" fill="${shade(sh,.25)}" ${OL}/><path d="M0,-136 V-114" stroke="#1b1b1b" stroke-width="2"/><circle cx="0" cy="-124" r="2" fill="#fff"/><circle cx="0" cy="-116" r="2" fill="#fff"/>`;
  if(c.top==='turtle') o+=`<path d="M-24,-152 Q0,-158 24,-152 L26,-134 Q0,-128 -26,-134 Z" fill="${sd}" ${OL}/><path d="M-20,-146 Q0,-150 20,-146 M-22,-140 Q0,-144 22,-140" stroke="${shade(sh,-.4)}" stroke-width="2" fill="none"/>`;
  if(c.top==='suit') o+=`<path d="M-14,-146 L0,-110 L14,-146 Z" fill="#fff" ${OL}/><path d="M-5,-140 L5,-140 L8,-90 L0,-80 L-8,-90 Z" fill="${c.tie}" ${OL}/><path d="M-50,-138 L-14,-146 L0,-110 L-6,-50 M50,-138 L14,-146 L0,-110 L6,-50" fill="none" stroke="#1b1b1b" stroke-width="3"/><circle cx="-4" cy="-72" r="3" fill="#1b1b1b"/>`;
  if(c.top==='tee') o+=`<path d="M-18,-147 Q0,-134 18,-147" fill="none" stroke="#1b1b1b" stroke-width="3"/>`;
  if(c.pocket) o+=`<path d="M18,-120 h20 v18 q-10,4 -20,0 Z" fill="${sd}" stroke="#1b1b1b" stroke-width="2"/>`;
  if(c.pens) o+=`<rect x="22" y="-130" width="4" height="16" fill="#c22"/><rect x="29" y="-128" width="4" height="14" fill="#225"/>`;
  if(c.chain) o+=`<path d="M-18,-146 Q0,-112 18,-146" fill="none" stroke="#e0c060" stroke-width="3" stroke-dasharray="3 2"/>`;
  if(c.top==='trench') o+=`<path d="M-56,-52 L-62,-20 Q0,-12 62,-20 L56,-52 Z" fill="${sh}" ${OL}/><path d="M-18,-148 L-2,-120 L-24,-112 Z M18,-148 L2,-120 L24,-112 Z" fill="${sd}" ${OL}/><path d="M0,-120 V-20" stroke="#1b1b1b" stroke-width="2.5"/><rect x="-56" y="-78" width="112" height="10" fill="${c.belt}" ${OL}/><rect x="-7" y="-80" width="14" height="14" fill="none" stroke="#e0c060" stroke-width="3"/>${[-12,12].map(x=>`<circle cx="${x}" cy="-104" r="3" fill="#5a3a22"/><circle cx="${x}" cy="-58" r="3" fill="#5a3a22"/>`).join('')}`;
  if(c.top==='jersey') o+=`<path d="M-30,-146 Q-28,-104 -48,-100 M30,-146 Q28,-104 48,-100" stroke="${c.trim}" stroke-width="6" fill="none"/><path d="M-22,-148 Q0,-122 22,-148" fill="none" stroke="${c.trim}" stroke-width="6"/><rect x="-58" y="-58" width="116" height="8" fill="${c.trim}"/>`;
  if(c.lanyard) o+=`<path d="M-20,-146 L-4,-100 M20,-146 L4,-100" stroke="#e8202a" stroke-width="4"/><g transform="rotate(${flip<0?0:0})"><rect x="-17" y="-102" width="34" height="24" rx="3" fill="#fff" stroke="#1b1b1b" stroke-width="2.5"/><text x="0" y="-85" text-anchor="middle" font-family="Arial Black,sans-serif" font-size="10" fill="#1f56b0" transform="scale(${flip},1)">${c.lanyard}</text></g>`;
  if(c.text){ const big=c.text.length<=2; o+=`<text x="0" y="${c.lanyard?-60:-80}" text-anchor="middle" font-family="Impact,Arial Black,sans-serif" font-size="${big?36:c.text.length>9?15:c.text.length>6?18:c.text.length>5?20:28}" fill="${c.tc||'#fff'}" ${c.tco?`stroke="${c.tco}" stroke-width="2" paint-order="stroke"`:''} transform="scale(${flip},1)">${c.text}</text>`; }
  if(c.backpack) o+=`<path d="M-40,-136 L-30,-56 M40,-136 L30,-56" stroke="#e8a020" stroke-width="7" stroke-linecap="round"/>`;
  return o;
}

function armSVG(c,side,held=''){
  const col=c.dress||c.shirt, sk=c.skin, s=side==='L'?-1:1, slv=shade(col,-.3);
  const sleeveLong=['hoodie','track','turtle','suit','dress','trench'].includes(c.top);
  const cap=c.top==='jersey'?'':`<path d="M${42*s},-140 Q${66*s},-138 ${70*s},-112 L${54*s},-106 Q${50*s},-122 ${40*s},-124 Z" fill="${col}" ${OL}/><path d="M${54*s},-106 L${70*s},-112" stroke="${slv}" stroke-width="2"/>`;
  const sleeve=sleeveLong
    ? `<path d="M${46*s},-132 Q${76*s},-104 ${66*s},-70" stroke="#1b1b1b" stroke-width="24" fill="none" stroke-linecap="round"/><path d="M${46*s},-132 Q${76*s},-104 ${66*s},-70" stroke="${col}" stroke-width="18" fill="none" stroke-linecap="round"/>${c.top==='track'?`<path d="M${50*s},-130 Q${78*s},-102 ${68*s},-72" stroke="${c.trim}" stroke-width="4" fill="none"/>`:''}`
    : `<path d="M${46*s},-132 Q${74*s},-104 ${66*s},-68" stroke="#1b1b1b" stroke-width="13" fill="none" stroke-linecap="round"/><path d="M${46*s},-132 Q${74*s},-104 ${66*s},-68" stroke="${sk}" stroke-width="8" fill="none" stroke-linecap="round"/>
       ${cap}`;
  return `<g class="arm arm${side}">${sleeve}${held}<circle cx="${66*s}" cy="-64" r="11" fill="${sk}" ${OL}/><path d="M${60*s},-72 q${-6*s},-4 ${-8*s},2" stroke="#1b1b1b" stroke-width="2.5" fill="none"/></g>`;
}

function charSVG(id, opts={}){
  const c=CHARS[id]; const flip=opts.flip?-1:1;
  const sk=c.skin, skd=shade(sk,-.18), outline=OL;
  const headRy=c.egg?72:56, headCy=c.egg?-202:-190;
  let extras='';
  // phone sits in the right hand so it moves with the arm
  const phone=c.phone?`<ellipse cx="72" cy="-78" rx="26" ry="20" fill="#7fe0ff" opacity=".18"/><g transform="rotate(-10 72 -76)"><rect x="60" y="-100" width="26" height="42" rx="5" fill="#1b1b1b"/><rect x="63" y="-96" width="20" height="32" rx="2" fill="#7fe0ff"/><path d="M66,-88 h14 M66,-82 h10 M66,-76 h12" stroke="#fff" stroke-width="2" opacity=".8"/></g>`:'';
  // held items: right hand / left hand
  let heldR=phone, heldL='';
  if(c.magnifier) heldR+=`<path d="M70,-60 L84,-90" stroke="#5a3a22" stroke-width="7" stroke-linecap="round"/><circle cx="92" cy="-106" r="19" fill="#bfe8ff" fill-opacity=".55" stroke="#1b1b1b" stroke-width="5"/><path d="M84,-114 q6,-6 14,-2" stroke="#fff" stroke-width="3" fill="none"/>`;
  if(c.pear) heldL+=`<path d="M-70,-74 Q-86,-74 -84,-56 Q-82,-40 -66,-42 Q-52,-44 -56,-60 Q-60,-70 -70,-74 Z" fill="#c8e05a" stroke="#1b1b1b" stroke-width="2.5"/><path d="M-68,-74 l2,-10" stroke="#5a3a22" stroke-width="3" stroke-linecap="round"/><path d="M-66,-82 q8,-6 12,0 q-8,4 -12,0" fill="#4aa040"/>`;
  if(c.book) heldL+=`<g transform="rotate(-12 -70 -70)"><rect x="-94" y="-96" width="40" height="52" rx="3" fill="#7b2fa8" stroke="#1b1b1b" stroke-width="2.5"/><rect x="-90" y="-92" width="4" height="44" fill="#fff" opacity=".5"/><text x="-74" y="-66" text-anchor="middle" font-family="Georgia,serif" font-size="11" fill="#ffd21f" transform="scale(${flip},1)" ${flip<0?'':''}>FACTS</text></g>`;
  // temporary props set per scene with the hold:ID:item effect
  if(c.hold==="clipboard") heldR+=`<g transform="rotate(-14 74 -80)"><rect x="54" y="-118" width="46" height="62" rx="4" fill="#c8864a" stroke="#1b1b1b" stroke-width="2.5"/><rect x="60" y="-110" width="34" height="46" fill="#fffaf0"/><rect x="66" y="-124" width="22" height="10" rx="3" fill="#8a8f99" stroke="#1b1b1b" stroke-width="2"/><path d="M64,-100 h26 M64,-92 h20 M64,-84 h24 M64,-76 h16" stroke="#1f56b0" stroke-width="2"/><rect x="62" y="-70" width="30" height="8" fill="#ff4fa0"/></g>`;
  if(c.hold==="glove") heldL+=`<path d="M-88,-84 Q-96,-62 -80,-46 Q-64,-38 -52,-48 Q-44,-60 -50,-80 L-56,-92 L-62,-80 L-66,-96 L-72,-82 L-78,-96 L-82,-80 Z" fill="#a8642a" stroke="#1b1b1b" stroke-width="2.5"/><path d="M-80,-62 Q-68,-54 -58,-62" stroke="#e8c890" stroke-width="2.5" fill="none"/>`;
  if(c.hold==="ball") heldR+=`<circle cx="76" cy="-82" r="20" fill="#f29e1b" stroke="#1b1b1b" stroke-width="3"/><path d="M56,-82 H96 M76,-102 V-62 M62,-96 Q76,-82 62,-68 M90,-96 Q76,-82 90,-68" stroke="#1b1b1b" stroke-width="2" fill="none"/>`;
  if(c.hold==="cards") heldR+=`<g transform="rotate(8 76 -80)"><rect x="58" y="-104" width="40" height="28" rx="3" fill="#fffaf0" stroke="#1b1b1b" stroke-width="2.5"/><rect x="62" y="-100" width="40" height="28" rx="3" fill="#ffd21f" stroke="#1b1b1b" stroke-width="2.5"/><text x="82" y="-80" text-anchor="middle" font-family="Impact,sans-serif" font-size="14" fill="#1b1b1b">?</text></g>`;
  if(c.hold==="walkie") heldR+=`<g transform="rotate(-8 74 -84)"><rect x="62" y="-112" width="24" height="44" rx="5" fill="#ffd21f" stroke="#1b1b1b" stroke-width="2.5"/><rect x="66" y="-106" width="16" height="12" fill="#1b1b1b"/><path d="M68,-88 h12 M68,-82 h12 M68,-76 h12" stroke="#1b1b1b" stroke-width="2"/><path d="M80,-112 V-136" stroke="#1b1b1b" stroke-width="4" stroke-linecap="round"/></g>`;
  if(c.hold==="camcorder") heldR+=`<g transform="rotate(-6 80 -84)"><rect x="56" y="-106" width="60" height="34" rx="6" fill="#2a2a2a" stroke="#1b1b1b" stroke-width="3"/><circle cx="118" cy="-89" r="12" fill="#444" stroke="#1b1b1b" stroke-width="3"/><circle cx="118" cy="-89" r="6" fill="#7fd1ff"/><circle cx="64" cy="-100" r="3" fill="#e8202a" class="led"/><rect x="44" y="-104" width="14" height="22" rx="2" fill="#7fe0ff" stroke="#1b1b1b" stroke-width="2"/></g>`;
  if(c.hold==="clapper") heldR+=`<g transform="rotate(-14 76 -90)"><rect x="52" y="-110" width="56" height="38" fill="#1b1b1b" stroke="#1b1b1b" stroke-width="2"/><path d="M58,-104 h44 M58,-96 h30 M58,-88 h38" stroke="#fff" stroke-width="2"/><path d="M52,-112 L108,-124 L108,-114 L52,-102 Z" fill="#fff" stroke="#1b1b1b" stroke-width="2"/><path d="M62,-114 l8,-2 l4,8 M80,-118 l8,-2 l4,8 M96,-121 l8,-2" stroke="#1b1b1b" stroke-width="3"/></g>`;
  if(c.board && !opts.noBoard) extras+=`<g transform="translate(-96,-8) rotate(-72)"><rect x="-56" y="-9" width="112" height="18" rx="9" fill="#e4572e" stroke="#1b1b1b" stroke-width="3"/><rect x="-46" y="-6" width="92" height="5" rx="2" fill="#1b1b1b" opacity=".75"/><path d="M-20,9 L-20,-4 M20,9 L20,-4" stroke="#ffd21f" stroke-width="3"/><rect x="-40" y="9" width="18" height="5" fill="#999"/><rect x="22" y="9" width="18" height="5" fill="#999"/><circle cx="-36" cy="18" r="6" fill="#fffbe0" stroke="#1b1b1b" stroke-width="2"/><circle cx="-26" cy="18" r="6" fill="#fffbe0" stroke="#1b1b1b" stroke-width="2"/><circle cx="26" cy="18" r="6" fill="#fffbe0" stroke="#1b1b1b" stroke-width="2"/><circle cx="36" cy="18" r="6" fill="#fffbe0" stroke="#1b1b1b" stroke-width="2"/></g>`;
  if(c.pearls) extras+=`<g fill="#fff" stroke="#999" stroke-width="1">${Array.from({length:9},(_,i)=>{const a=Math.PI*(.15+i*.0875);return `<circle cx="${Math.cos(a)*30}" cy="${-150+Math.sin(a)*16}" r="4"/>`;}).join('')}</g>`;
  const L_=`stroke="#1b1b1b" stroke-width="5" fill="none" stroke-linecap="round"`;
  const bp=(cls,a,b)=>`<g class="br ${cls}"><path d="${a}" ${L_}/><path d="${b}" ${L_}/></g>`;
  const brow = bp('br-n','M-36,-214 Q-24,-220 -12,-214','M12,-214 Q24,-220 36,-214')
    + bp('br-a','M-38,-218 L-10,-203','M38,-218 L10,-203')
    + bp('br-w','M-38,-206 L-10,-219','M38,-206 L10,-219')
    + bp('br-u','M-36,-226 Q-24,-236 -12,-226','M12,-226 Q24,-236 36,-226')
    + bp('br-s','M-36,-213 L-12,-213','M12,-223 Q24,-233 36,-221');
  const lid=(cls,dl,dr)=>`<g class="lid ${cls}" fill="${sk}" stroke="#1b1b1b" stroke-width="2.5"><path d="${dl}"/><path d="${dr}"/></g>`;
  const eyes=`<g class="eyes"><ellipse cx="-22" cy="-192" rx="15" ry="17" fill="#fff" stroke="#1b1b1b" stroke-width="2.5"/><ellipse cx="22" cy="-192" rx="15" ry="17" fill="#fff" stroke="#1b1b1b" stroke-width="2.5"/>
    <g class="pupils"><circle cx="-20" cy="-190" r="5.5" fill="#111"/><circle cx="20" cy="-190" r="5.5" fill="#111"/><circle cx="-18" cy="-193" r="1.8" fill="#fff"/><circle cx="22" cy="-193" r="1.8" fill="#fff"/></g>
    ${lid('lid-a','M-38,-212 L-5,-212 L-5,-196 Z','M38,-212 L5,-212 L5,-196 Z')}
    ${lid('lid-w','M-39,-196 L-39,-212 L-5,-212 Z','M39,-196 L39,-212 L5,-212 Z')}
    ${lid('lid-s','M-38,-212 L-5,-212 L-5,-194 L-38,-194 Z','M38,-212 L5,-212 L5,-194 L38,-194 Z')}
    <g class="blink" fill="${sk}" stroke="#1b1b1b" stroke-width="2.5"><ellipse cx="-22" cy="-192" rx="16" ry="18"/><ellipse cx="22" cy="-192" rx="16" ry="18"/></g></g>
    <g class="eyes-laugh"><path d="M-36,-186 Q-22,-206 -8,-186" ${L_}/><path d="M8,-186 Q22,-206 36,-186" ${L_}/></g>`;
  const lashes=c.lashes?`<path d="M-36,-204 l-6,-5 M36,-204 l6,-5" stroke="#1b1b1b" stroke-width="3" stroke-linecap="round"/>`:'';
  const glasses=c.glasses?`<g fill="none" stroke="#111" stroke-width="4"><circle cx="-22" cy="-192" r="19"/><circle cx="22" cy="-192" r="19"/><path d="M-3,-194 L3,-194 M-41,-194 L-56,-198 M41,-194 L56,-198"/></g><path d="M-32,-202 l8,-6 M12,-202 l8,-6" stroke="#fff" stroke-width="3" opacity=".7" stroke-linecap="round"/>`:'';
  const DK='#5a1414';
  const mouth=`<g class="mouth">
    <path class="mo mo-n" d="M-14,-152 Q0,-144 14,-152" stroke="#1b1b1b" stroke-width="4" fill="none" stroke-linecap="round"/>
    <g class="mo mo-h"><path d="M-24,-158 Q0,-124 24,-158 Z" fill="${DK}" stroke="#1b1b1b" stroke-width="3"/><path d="M-21,-157 L21,-157 L18,-151 L-18,-151 Z" fill="#fff"/></g>
    <g class="mo mo-a"><rect x="-20" y="-162" width="40" height="15" rx="4" fill="#fff" stroke="#1b1b1b" stroke-width="3"/><path d="M-20,-154.5 H20 M-10,-162 V-147 M0,-162 V-147 M10,-162 V-147" stroke="#1b1b1b" stroke-width="2"/></g>
    <ellipse class="mo mo-o" cx="0" cy="-148" rx="11" ry="15" fill="${DK}" stroke="#1b1b1b" stroke-width="3"/>
    <path class="mo mo-sad" d="M-15,-143 Q0,-158 15,-143" stroke="#1b1b1b" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path class="mo mo-s" d="M-12,-150 Q6,-147 17,-159" stroke="#1b1b1b" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path class="mo mo-c" d="M-15,-150 Q-7,-157 0,-150 Q7,-143 15,-150" stroke="#1b1b1b" stroke-width="4" fill="none" stroke-linecap="round"/>
    <ellipse class="op op-r" cx="0" cy="-150" rx="14" ry="10" fill="${DK}" stroke="#1b1b1b" stroke-width="3"/>
    <g class="op op-w"><path d="M-24,-162 Q0,-165 24,-162 Q19,-130 0,-128 Q-19,-130 -24,-162 Z" fill="${DK}" stroke="#1b1b1b" stroke-width="3"/><path d="M-21,-161 L21,-161 L19,-155 L-19,-155 Z" fill="#fff"/><ellipse cx="0" cy="-136" rx="9" ry="4" fill="#e0606a"/></g>
    <ellipse class="op op-o" cx="0" cy="-147" rx="15" ry="19" fill="${DK}" stroke="#1b1b1b" stroke-width="3"/></g>
    <g class="emote em-a"><path d="M40,-246 l10,10 m0,-10 l-10,10 M34,-241 h22 M45,-252 v22" stroke="#e8202a" stroke-width="5" stroke-linecap="round" transform="rotate(20 45 -241)"/></g>
    <g class="emote em-o"><path d="M58,-232 Q66,-216 58,-208 Q50,-216 58,-232 Z" fill="#7fd1ff" stroke="#1b1b1b" stroke-width="2"/></g>
    <g class="emote em-sad"><path d="M-40,-176 Q-36,-164 -40,-158 Q-44,-164 -40,-176 Z" fill="#7fd1ff"/></g>
    <g class="emote em-c"><text x="54" y="-232" font-family="Marker Felt,cursive" font-size="40" fill="#1b1b1b">?</text></g>`;
  const must=c.mustache?`<path d="M-26,-160 Q-12,-172 0,-163 Q12,-172 26,-160 Q14,-153 0,-158 Q-14,-153 -26,-160 Z" fill="#666" ${OL}/>`:'';
  const hp=c.headphones?`<path d="M-62,-200 Q-62,-266 0,-266 Q62,-266 62,-200" stroke="#1b1b1b" stroke-width="11" fill="none"/><path d="M-62,-200 Q-62,-266 0,-266 Q62,-266 62,-200" stroke="#ff4fa0" stroke-width="6" fill="none"/><rect x="-74" y="-214" width="18" height="32" rx="7" fill="#ff4fa0" ${OL}/><rect x="56" y="-214" width="18" height="32" rx="7" fill="#ff4fa0" ${OL}/>`:'';
  const back = c.hair==='long'?hairSVG(c):'';
  const ears=`<ellipse cx="-58" cy="${headCy+2}" rx="9" ry="13" fill="${sk}" ${OL}/><ellipse cx="58" cy="${headCy+2}" rx="9" ry="13" fill="${sk}" ${OL}/>`;
  const face=`<ellipse cx="-34" cy="-164" rx="10" ry="6" fill="#ff8a8a" opacity=".3"/><ellipse cx="34" cy="-164" rx="10" ry="6" fill="#ff8a8a" opacity=".3"/>
    <path d="M-3,-176 Q2,-168 -3,-166" stroke="${shade(sk,-.35)}" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${c.freckles?`<g fill="#c0703a" opacity=".7"><circle cx="-36" cy="-170" r="1.8"/><circle cx="-30" cy="-166" r="1.8"/><circle cx="-40" cy="-164" r="1.8"/><circle cx="36" cy="-170" r="1.8"/><circle cx="30" cy="-166" r="1.8"/><circle cx="40" cy="-164" r="1.8"/></g>`:''}`;
  const headShade=`<path d="M30,${headCy-headRy+14} Q62,${headCy} 30,${headCy+headRy-6} Q50,${headCy} 30,${headCy-headRy+14} Z" fill="${skd}" opacity=".5"/>`;
  const ice=c.ice?`<g class="frost" fill="#bfe8ff" opacity=".85"><text x="-84" y="-232" font-size="22">❄</text><text x="72" y="-150" font-size="16">❄</text><text x="-80" y="-118" font-size="14">❄</text></g>`:'';
  const bpack=c.backpack?`<rect x="-46" y="-136" width="92" height="80" rx="16" fill="#e8a020" ${OL}/>`:'';
  const neck=['turtle','dress'].includes(c.top)?'':`<path d="M-14,-156 L-13,-138 Q0,-133 13,-138 L14,-156 Z" fill="${skd}" ${OL}/>`;
  // long hair: back layer sits behind the head, this front cap sits on top so the head isn't bald
  const hcHi=shade(c.hc,.35);
  const FRONTS={
    bangs:`<path d="M-60,-180 Q-64,-256 0,-256 Q64,-256 60,-180 L54,-190 L54,-208 L-54,-208 L-54,-190 Z" fill="${c.hc}" ${OL}/><path d="M-30,-240 Q0,-250 30,-240" stroke="${hcHi}" stroke-width="3" fill="none" opacity=".5"/>`,
    part:`<path d="M-60,-176 Q-64,-256 0,-256 Q64,-256 60,-176 Q54,-212 14,-226 L8,-246 Q-4,-222 -40,-216 Q-56,-206 -54,-180 Z" fill="${c.hc}" ${OL}/><path d="M-40,-232 Q-20,-246 0,-244 M20,-242 Q40,-236 50,-220" stroke="${hcHi}" stroke-width="3" fill="none" opacity=".6"/>`,
    def:`<path d="M-60,-178 Q-64,-254 0,-254 Q64,-254 60,-178 Q56,-214 26,-222 Q4,-208 -6,-226 Q-40,-220 -54,-196 Z" fill="${c.hc}" ${OL}/><path d="M-36,-236 Q-10,-246 20,-240" stroke="${hcHi}" stroke-width="3" fill="none" opacity=".5"/>`};
  const longFront=c.hair==='long'?(FRONTS[c.front]||FRONTS.def):'';
  let acc='';
  if(c.headband) acc+=`<path d="M-60,-212 Q0,${c.hair==='long'?-262:-252} 60,-212" stroke="#1b1b1b" stroke-width="12" fill="none"/><path d="M-60,-212 Q0,${c.hair==='long'?-262:-252} 60,-212" stroke="${c.headband}" stroke-width="7" fill="none"/>`;
  if(c.hairclip) acc+=`<g transform="translate(40,-226) rotate(20)"><path d="M0,0 l10,-8 l0,16 Z M0,0 l-10,-8 l0,16 Z" fill="${c.hairclip}" stroke="#1b1b1b" stroke-width="2"/><circle r="3.5" fill="#fff" stroke="#1b1b1b" stroke-width="1.5"/></g>`;
  if(c.shades) acc+=`<g transform="translate(0,-238)"><rect x="-40" y="-9" width="34" height="18" rx="8" fill="#1b1b1b"/><rect x="6" y="-9" width="34" height="18" rx="8" fill="#1b1b1b"/><path d="M-6,-2 H6" stroke="#1b1b1b" stroke-width="4"/><path d="M-34,-4 l8,-2 M12,-4 l8,-2" stroke="#fff" stroke-width="2.5" opacity=".6"/></g>`;
  return `<g class="char ex-${opts.ex||'n'}" data-id="${id}" transform="translate(${opts.x ?? 0},${opts.y ?? 0}) scale(${c.s*flip},${c.s})">
    <ellipse cx="0" cy="4" rx="66" ry="10" fill="rgba(0,0,0,.2)"/>
    <g class="bod">${back}${bpack}${neck}${armSVG(c,'L',heldL)}${bodySVG(c,id,flip,opts)}${armSVG(c,'R',heldR)}${extras}
    <g class="head">${ears}<ellipse cx="0" cy="${headCy}" rx="58" ry="${headRy}" fill="${sk}" ${outline}/>${headShade}
    ${face}${c.hair!=='long'?hairSVG(c):longFront}${acc}${eyes}${lashes}${glasses}${brow}${must}${mouth}${hp}</g>${ice}</g>
  </g>`;
}

bodySVG.n=0;
