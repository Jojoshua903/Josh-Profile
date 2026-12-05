(() => {
const $ = id => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
const stage=$('stage'), world=$('world'), bgL=$('bg'), propL=$('props'), charL=$('chars'), fxL=$('fx');
const sub=$('sub'), tag=$('tag'), camEl=$('cam'), wipe=$('wipe');
stage.insertAdjacentHTML('afterbegin',`<defs><filter id="ice"><feColorMatrix type="matrix" values="0.45 0.35 0.3 0 0.15  0.4 0.5 0.35 0 0.2  0.4 0.45 0.6 0 0.35  0 0 0 1 0"/></filter>
  <filter id="cutout" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="4" dy="5" stdDeviation="0" flood-color="#1b1b1b" flood-opacity=".22"/></filter></defs>`);
charL.setAttribute('filter','url(#cutout)'); propL.setAttribute('filter','url(#cutout)');
const frontL=document.createElementNS(NS,'g'); frontL.setAttribute('id','front'); frontL.setAttribute('filter','url(#cutout)'); charL.after(frontL);
const vfL=document.createElementNS(NS,'g'); vfL.setAttribute('id','viewfinder'); stage.appendChild(vfL);
function viewfinder(on){ vfL.innerHTML=on?`<g class="fadein" fill="none" stroke="#fff" stroke-width="6" opacity=".95"><path d="M60,120 V60 H120 M1160,60 H1220 V120 M1220,600 V660 H1160 M120,660 H60 V600"/><path d="M620,360 H660 M640,340 V380" stroke-width="3"/></g><circle cx="100" cy="100" r="12" fill="#e8202a" class="led"/><text x="124" y="110" font-family="Courier New,monospace" font-weight="bold" font-size="30" fill="#fff" stroke="#1b1b1b" stroke-width="3" paint-order="stroke">REC</text><text x="1180" y="110" text-anchor="end" font-family="Courier New,monospace" font-weight="bold" font-size="24" fill="#fff" stroke="#1b1b1b" stroke-width="3" paint-order="stroke">MIDNIGHT CEREAL · TAKE 47</text><rect x="1080" y="620" width="90" height="30" rx="4" fill="none" stroke="#fff" stroke-width="3"/><rect x="1086" y="626" width="50" height="18" fill="#1fe0a0"/>`:''; }

// ---------- camera ----------
const cam={s:1,x:640,y:360}; let camRaf=0;
function camApply(s,fx,fy){ const tx=Math.min(0,Math.max(1280*(1-s),640-fx*s)); const ty=Math.min(0,Math.max(720*(1-s),390-fy*s)); camEl.setAttribute('transform',`translate(${tx.toFixed(1)},${ty.toFixed(1)}) scale(${s.toFixed(4)})`); }
function camTo(s,fx,fy,ms=700){ cancelAnimationFrame(camRaf); const a={...cam}, t0=performance.now();
  if(ms<=0){ Object.assign(cam,{s,x:fx,y:fy}); camApply(s,fx,fy); return; }
  const step=now=>{ const p=Math.min(1,(now-t0)/ms), e=p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2;
    cam.s=a.s+(s-a.s)*e; cam.x=a.x+(fx-a.x)*e; cam.y=a.y+(fy-a.y)*e; camApply(cam.s,cam.x,cam.y); if(p<1) camRaf=requestAnimationFrame(step); };
  camRaf=requestAnimationFrame(step); }
function headPos(id){ const s=slots[id]; if(!s) return null; return {x:s.x, y:640-205*s.z*CHARS[id].s}; }
function shotFor(l){
  const [id,text,fx='']=l, sc=EP[S];
  if(id==='TITLE'||sc.bg==='title') return camTo(1,640,360,500);
  const caps=text.replace(/[^A-Za-z]/g,''); const shout=caps.length>3&&caps.replace(/[^A-Z]/g,'').length/caps.length>.65;
  const hp=id&&id!=='PA'?headPos(id):null;
  if(hp&&(shout||/shake/.test(fx))) return camTo(1.4,hp.x,hp.y+40,220);       // smash zoom on shouting
  if(id===''){ return camTo(/Everything stops|holds its breath|says nothing|One spotlight/.test(text)?1.12:1,640,380,900); } // wide for action
  if(id==='PA') return camTo(1.04,640,300,900);
  if(hp){ const n=Object.keys(slots).length; const s=n>=7?1.14:n>=4?1.1:1.06; return camTo(s,(hp.x*2+640)/3,hp.y+90,900); }
  camTo(1,640,360,800);
}
const sfx=(n,...a)=>AUDIO.sfx(n,...a);

let S=0, L=0, playing=false, gen=0, timers=[], lineStart=0;
const slots={}; let zoom=1; const GIRLS=[['#2a1a10','#ff8fc8'],['#e0b040','#7fd1ff'],['#8a2a1a','#b6f07a'],['#3a2a6a','#ffd27a']]; let girlIdx=0;
const MUSIC_FOR={hallway:'bounce',cafeteria:'walk',house:'tense',garage:'beat',street:'sneak',stage:'show',classroom:'study',techroom:'chip',office:'noir',courtyard:'sunny',library:'hush',quizhall:'quiz',gym:'hoops',detention:'drone',skatepark:'skate',rooftop:'sunset',primary:'tiny',assembly:'finale',assemblyempty:'hush'};

// ---------- episodes ----------
const EPS={1:{title:'Talent Night',data:EPISODE}};
if(typeof EPISODE2!=='undefined') EPS[2]={title:'The Duke Smiles',data:EPISODE2};
if(typeof EPISODE3!=='undefined') EPS[3]={title:'Lina',data:EPISODE3};
if(typeof EPISODE4!=='undefined') EPS[4]={title:'Correction',data:EPISODE4};
if(typeof EPISODE5!=='undefined') EPS[5]={title:'Full Court',data:EPISODE5};
if(typeof EPISODE6!=='undefined') EPS[6]={title:'Method',data:EPISODE6};
if(typeof EPISODE7!=='undefined') EPS[7]={title:'Bronia Has Gone Missing',data:EPISODE7};
if(typeof EPISODE8!=='undefined') EPS[8]={title:'Sichen Gets a Line',data:EPISODE8};
let EPN=1, EP=EPS[1].data;
const DEFAULT_SHIRT={W:'BYTE ME',N:'KU'};

// ---------- timing ----------
const words=t=>t.split(/\s+/).filter(Boolean).length;
const dur=l=> l[0]==='TITLE'?4.2 : Math.max(2.4, 1.3+words(l[1])*0.3) + (l[0]===''?0.6:0) + (/(laugh)/.test(l[2]||'')?1.6:0) + (/(rim)/.test(l[2]||'')?0.8:0);
let starts=[], total=0;
const fmt=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;
const bar=$('bar');
function computeTiming(){ starts=[]; total=0;
  EP.forEach((sc,si)=>{ starts[si]=[]; total+=0.8; sc.lines.forEach((l,li)=>{starts[si][li]=total; total+=dur(l);}); });
  bar.querySelectorAll('.tick').forEach(t=>t.remove());
  EP.forEach((sc,si)=>{ if(si){const t=document.createElement('span');t.className='tick';t.style.left=(starts[si][0]/total*100)+'%';bar.appendChild(t);} }); }
computeTiming();

// ---------- expressions ----------
// n neutral, h happy, a angry, o shocked, sad, s smug, c confused, l laughing
const BASE={D:'a',A:'a',L:'s',Z:'n',S:'h',T:'h',P:'n',M:'s',B:'h',W:'h',I:'n',Q:'s',U:'c',E:'h',O:'n'};
const base=id=>BASE[id]||'n';
const OVERRIDE=[ // [text fragment, {id:mood, ALL:mood}]
  ['Who is that?',{N:'c',F:'n',L:'c'}],['barely in this',{S:'s',N:'c',L:'c',F:'c'}],['Exactly.',{N:'c',L:'o',F:'s'}],
  ['it just moved',{C:'o',ALL:'c'}],['unionized',{R:'l',C:'l',N:'l'}],['food that moves',{D:'a',R:'l'}],
  ['Four front row tickets',{N:'o',ALL:'h'}],['WHAAAAAT',{N:'h',ALL:'o'}],['Including my birth',{N:'h',C:'c',F:'c'}],
  ['constitutional monarchy',{F:'c',N:'o'}],["It's BASEBALL",{N:'a',F:'c'}],['round ball.',{F:'h',N:'sad'}],['They ALL have',{N:'a'}],
  ['Rugby',{C:'s',N:'o'}],['the... other one',{N:'c',C:'s'}],["can't even name",{C:'s',N:'sad'}],
  ['scared of commitment',{L:'s',N:'o',R:'o'}],['TAKE THAT BACK',{N:'a',L:'s'}],['other direction',{R:'a',N:'a',L:'s'}],['Two for one',{L:'l',N:'a',R:'a'}],
  ['Is this seat taken',{T:'h',ALL:'n',D:'a'}],['Cool, cool',{T:'h',D:'a',C:'c'}],['That\'s called eating',{C:'s',T:'sad',R:'l'}],
  ['four hundred beats',{M:'h'}],['this is Sophie',{M:'s',G:'h',L:'c'}],['Emma',{L:'s',M:'s'}],
  ['kickflip finale',{J:'h',ALL:'c'}],['while it was parked',{C:'s',J:'sad',ALL:'l'}],['demo version',{R:'l',J:'sad'}],['ART FORM',{J:'a'}],['Picasso',{D:'l',J:'sad',ALL:'l'}],
  ['...No.',{Z:'n',ALL:'o'}],['Duke of Ice has spoken',{R:'s',ALL:'n'}],['gateway events',{J:'sad',ALL:'sad'}],['Happiness, I think',{J:'sad',ALL:'o'}],['For AMERICA',{N:'h',ALL:'c'}],['aren\'t American',{C:'s',N:'o'}],['American on the inside',{N:'h',C:'c'}],
  ['Absolutely not.',{A:'a',J:'sad',B:'sad'}],["haven't even asked",{J:'sad',A:'s'}],['how efficient',{A:'s',J:'sad'}],["Josh's thing",{B:'h',A:'a'}],['six forty-five',{A:'a',B:'o'}],["It's FIVE thirty",{B:'a'}],['late for being early',{A:'s',B:'sad',J:'sad'}],
  ['study. Hard.',{N:'h',A:'c'}],['basketball shirt',{A:'a',N:'o'}],['Rock chalk',{N:'h',A:'a'}],['I am observing you',{A:'a',N:'o'}],['RBI!',{B:'h',N:'h'}],['My guy',{N:'h',B:'h'}],
  ['Royal Bureau',{F:'c',N:'o'}],['best stat',{N:'a',F:'c'}],['Into my heart',{N:'h',F:'c',B:'h'}],['quantum tunneling',{F:'s',A:'c'}],['You may stay',{A:'n',F:'h'}],
  ['looks at her',{Z:'n',A:'c'}],['Hm.',{Z:'n',A:'o'}],['is it cold in here',{A:'o',J:'s'}],["That's just Deniz",{J:'s',A:'c'}],['found our distraction',{F:'s',N:'h'}],
  ['Front Row Feelings',{M:'h',ALL:'n'}],['actually goes hard',{ALL:'o',M:'s'}],['grandma',{R:'l',M:'n'}],['sampled ME',{M:'s',R:'o'}],["where's Sophie",{L:'c'}],['This is Mia',{M:'s',G:'h',C:'o'}],
  ['How?!',{C:'o',M:'s'}],['owns a microphone',{M:'s',G:'h'}],['It has a cat on it',{C:'s',M:'sad',ALL:'l'}],["I'm angry and I'm Daniel",{D:'a',ALL:'o'}],['palindrome of feelings',{F:'s',D:'a'}],
  ['kind of mid',{L:'s',D:'o'}],['I WILL SHOW YOU MID',{D:'a',L:'s',ALL:'o'}],['Put THAT on the track',{L:'l',D:'a'}],["what's your talent",{C:'c',N:'h'}],['every Royals shortstop',{N:'h',C:'c'}],
  ['cry for help',{C:'s',N:'sad',ALL:'l'}],['Biancalana',{N:'h',C:'a'}],['STOP.',{C:'a',N:'sad'}],['rattles open',{ALL:'o'}],['greatest talent',{P:'s',ALL:'c'}],['Maciej?!',{N:'o',P:'s'}],
  ['I bring Bronia',{P:'h',ALL:'o'}],['It has a cannon',{ALL:'o',F:'h'}],['7TP',{F:'h',P:'o'}],['with culture',{P:'h',F:'s'}],['this one roars',{P:'h',ALL:'o'}],["I'm obsessed",{R:'h',ALL:'h'}],
  ['what does this button do',{T:'h',P:'o'}],['NIE DOTYKAJ',{P:'a',T:'o',ALL:'o'}],['Translation: "Don\'t',{P:'a',T:'sad'}],['"maybe."',{T:'h',P:'a'}],['assembled the variables',{F:'s'}],['missing a finale',{F:'c',ALL:'c'}],
  ['Josh is grounded',{ALL:'sad'}],['go get our finale',{N:'h',ALL:'h'}],
  ['plan is simple',{F:'s',N:'c',Z:'n'}],['buffering',{F:'s',N:'c'}],['give him the signal',{N:'h'}],['his elbow',{N:'h',F:'c'}],['What was that?',{F:'c',N:'h'}],['Squeeze play',{N:'h',F:'c'}],['four languages',{F:'sad',N:'h'}],
  ['Yes?',{A:'a'}],['continues to say nothing',{A:'c',N:'o'}],['What do you want',{A:'c'}],['Nothing.',{Z:'n',A:'o'}],['frozen solid',{A:'o',N:'o',F:'h'}],['HOLY COW',{N:'h',F:'s'}],
  ['someone small',{N:'o',F:'o'}],['Go back inside',{J:'a',B:'h'}],['good scissors',{B:'s',J:'o'}],["RBI's in the lineup",{J:'sad',B:'h',N:'h'}],["LET'S GOOOO",{N:'h',B:'h',J:'h',F:'h'}],['How long will the freeze',{F:'c'}],['Long enough.',{Z:'n',ALL:'s'}],
  ['Welcome, Wombats',{K:'h'}],['pull a rabbit',{T:'h',K:'n'}],["It's a sock",{T:'sad',K:'c'}],['single cricket',{T:'sad',K:'sad'}],['The Boys Plus Maciej',{K:'n'}],
  ['ANGRY! I\'M ANGRY',{D:'a',M:'h',P:'h',N:'h'}],['crowd goes wild',{ALL:'h',D:'a'}],['OGNIA',{P:'h',ALL:'o'}],['Bronia! FIRE',{P:'h',ALL:'l'}],['TAKE IT AWAY',{N:'h',ALL:'h'}],['holds its breath',{ALL:'o',J:'n'}],
  ['lands the kickflip',{ALL:'h',J:'h'}],['THAT\'S FOOTAGE',{R:'h',ALL:'h'}],['Picasso thing',{C:'h'}],['slams open',{ALL:'o'}],['JOSHUA',{A:'a',ALL:'o'}],['Even the confetti stops',{ALL:'o',A:'a'}],
  ['thermodynamics demonstration',{J:'o',A:'a'}],['saw it with my own face',{B:'h',A:'c',J:'o'}],['It was... adequate',{A:'h',J:'o',ALL:'o'}],['compliment me',{J:'o',A:'h'}],['acceptable margins',{F:'s',J:'h'}],['thirty-one',{A:'a',J:'sad',B:'sad'}],
  ['final act of the night',{K:'h'}],['One spotlight',{S:'n'}],['mystery casserole',{S:'s'}],["It'd be a crime",{S:'h',K:'l',ALL:'l'}],['gym erupts',{ALL:'l',S:'h'}],['SICHEN LI!',{K:'h',S:'h'}],['ONE JOKE',{N:'a',S:'s'}],['literally in the title',{S:'s',N:'o'}],
  ["don't actually like baseball",{S:'n',N:'o',ALL:'o'}],['four Royals tickets',{ALL:'o',N:'o'}],['greatest human being',{N:'h',S:'h',L:'c'}],["didn't know who he was",{L:'s',N:'h'}],['I was a child',{N:'h',L:'c'}],['what a Royal is',{F:'h',N:'sad'}],
  ['Nine of us',{C:'s',ALL:'c'}],["It's Chloe now",{M:'s',ALL:'o'}],['until I\'m thirty-one',{J:'sad',ALL:'sad'}],['Worth it',{J:'h',ALL:'h'}],['Final words',{N:'h'}],['...Cool.',{Z:'n',ALL:'h'}],["that's the show",{S:'h',ALL:'h'}],
];
function infer(id,text){
  if(!id||id==='PA') return null;
  const up=text.replace(/[^A-Za-z]/g,''); const caps=up&&up.replace(/[^A-Z]/g,'').length/up.length>.6;
  if(/\?!|WHAT|NO WAY|HOLY/.test(text)) return 'o';
  if(caps&&/!/.test(text)) return /GO+|LET'S|YES/.test(text)?'h':'a';
  if(/\?$/.test(text)) return 'c';
  if(/sorry|grounded|can't|disappoint/i.test(text)) return 'sad';
  if(/!/.test(text)) return 'h';
  return null;
}
function setMood(id,m){ const s=slots[id]; if(!s) return; const ch=s.el.querySelector('.char'); if(!ch) return;
  const changed=s.mood!==m;
  ch.classList.remove('ex-n','ex-h','ex-a','ex-o','ex-sad','ex-s','ex-c','ex-l'); ch.classList.add('ex-'+m); s.mood=m;
  // a pose only plays as a short reaction when the mood actually changes, then arms relax
  if(changed&&m!=='n'&&m!=='sad'){ clearTimeout(s.reactT); s.el.classList.add('react'); s.reactT=setTimeout(()=>s.el.classList.remove('react'),1500); } }
function moodsFor(l){
  const [id,text,fx='']=l; const m={}; Object.keys(slots).forEach(k=>m[k]=base(k));
  if(/laugh/.test(fx)||/laughs|erupts/.test(text)) Object.keys(m).forEach(k=>{ if(k!=='Z'&&k!=='A'&&k!==id) m[k]='l'; });
  if(/shake/.test(fx)) Object.keys(m).forEach(k=>{ if(k!=='Z'&&k!==id&&m[k]!=='l') m[k]='o'; });
  if(/rim/.test(fx)) Object.keys(m).forEach(k=>{ if(k!==id&&k!=='Z'&&m[k]==='n') m[k]='c'; });
  const inf=infer(id,text); if(inf&&m[id]!==undefined) m[id]=inf;
  OVERRIDE.forEach(([frag,o])=>{ if(text.includes(frag)){ if(o.ALL) Object.keys(m).forEach(k=>{ if(k!=='Z') m[k]=o.ALL; }); Object.entries(o).forEach(([k,v])=>{ if(k!=='ALL'&&m[k]!==undefined) m[k]=v; }); } });
  // explicit per-line moods (4th element), e.g. 'ALL:o,Z:h' : these win over everything
  if(l[3]) l[3].split(',').forEach(p=>{ const [k,v]=p.split(':'); if(k==='ALL') Object.keys(m).forEach(x=>m[x]=v); else if(m[k]!==undefined) m[k]=v; });
  return m;
}
function applyMoods(l){
  const m=moodsFor(l); Object.entries(m).forEach(([k,v])=>setMood(k,v));
  // eyes look at whoever is talking
  const sp=slots[l[0]];
  Object.entries(slots).forEach(([k,s])=>{ const p=s.el.querySelector('.pupils'); if(!p) return;
    let dx=0,dy=0; if(sp&&sp!==s){ dx=Math.sign(sp.x-s.x)*5; } else if(sp===s){ dx=0; dy=1; } else if(l[0]===''||l[0]==='PA'){ dy=l[0]==='PA'?-4:0; }
    if(s.mood==='o') dx*=.4; p.setAttribute('transform',`translate(${dx*s.flip},${dy})`); });
  return m;
}

// ---------- stage building ----------
function setPos(s,x){ s.cx=x; s.el.setAttribute('transform',`translate(${x.toFixed(1)},640) scale(${s.z})`); }
function tween(s,to,ms,done){ cancelAnimationFrame(s.raf); clearTimeout(s.tm); const from=s.cx, t0=performance.now();
  const step=now=>{ const p=Math.min(1,(now-t0)/ms), e=1-Math.pow(1-p,3); setPos(s,from+(to-from)*e); if(p<1) s.raf=requestAnimationFrame(step); else if(done) done(); };
  s.raf=requestAnimationFrame(step); s.tm=setTimeout(()=>{ cancelAnimationFrame(s.raf); setPos(s,to); if(done) done(); }, ms+400); }
function addChar(id,x,flip,animate){
  if(slots[id]){ moveChar(id,x); return; }
  const g=document.createElementNS(NS,'g'); g.setAttribute('class','slot'); g.dataset.id=id;
  g.style.setProperty('--bd',(-Math.random()*4.6).toFixed(2)+'s');
  g.innerHTML=`<g class="jumper">${charSVG(id,{x:0,y:0,flip:!!flip,ex:base(id)})}</g>`;
  charL.appendChild(g); const s={el:g,x,z:zoom,flip:flip?-1:1,mood:base(id)}; slots[id]=s;
  setPos(s, animate?(x>640?1460:-180):x);
  if(animate){ tween(s,x,900); sfx('whoosh'); setTimeout(()=>sfx('steps',3),250); }
}
function moveChar(id,x){ const s=slots[id]; if(!s) return; s.x=x; tween(s,x,900); sfx('steps',4); }
function removeChar(id,animate){ const s=slots[id]; if(!s) return; delete slots[id];
  if(animate){ let gone=false; tween(s, s.cx>640?1480:-200, 900, ()=>{ if(!gone){gone=true; s.el.remove();} }); }
  else { cancelAnimationFrame(s.raf); clearTimeout(s.tm); s.el.remove(); } }
function addProp(name,x,animate){ const layer=(typeof FRONT_PROPS!=='undefined'&&FRONT_PROPS.includes(name))?frontL:propL; if(layer.querySelector(`[data-p="${name}"]`)) return; const g=document.createElementNS(NS,'g'); g.dataset.p=name; g.setAttribute('transform',`translate(${x},${name==='trophy'?560:640})`); g.innerHTML=PROPS[name]; g.classList.add('fadein'); layer.appendChild(g);
  if(animate){ if(name==='tank'){sfx('rumble');} if(name==='dino') sfx('roar'); if(name==='trophy') sfx('sparkle'); if(name==='mic') sfx('pop'); } }
function swapGirl(){ girlIdx=(girlIdx+1)%GIRLS.length; [CHARS.G.hc,CHARS.G.shirt]=GIRLS[girlIdx]; const s=slots.G; if(s){const x=s.x; removeChar('G'); addChar('G',x,false,false);} sfx('pop'); setTimeout(()=>sfx('sparkle'),120); }

function renderScene(si,intro){
  const sc=EP[si]; zoom=sc.zoom||1;
  Object.keys(slots).forEach(k=>removeChar(k)); propL.innerHTML=''; frontL.innerHTML=''; fxL.innerHTML=''; viewfinder(false); camTo(1,640,360,0);
  bgL.innerHTML=BG[sc.bg]; bgL.classList.remove('fadein'); void bgL.getBoundingClientRect(); bgL.classList.add('fadein');
  if(si===0){girlIdx=0;[CHARS.G.hc,CHARS.G.shirt]=GIRLS[0]; Object.entries(DEFAULT_SHIRT).forEach(([k,v])=>CHARS[k].text=v); CHARS.G.name='Girl'; CHARS.S.name='Sichen'; Object.values(CHARS).forEach(c=>delete c.hold);}
  sc.cast.forEach(([id,x,f])=>addChar(id,x,f,false));
  (sc.props||[]).forEach(([n,x])=>addProp(n,x));
  if(sc.bg==='title'){ fxL.innerHTML=`<g class="peek"><g transform="translate(1170,800) scale(.9)">${charSVG('S',{x:0,y:0,ex:'s'})}</g></g>`; }
  const isT=sc.title==='TITLE'||sc.title==='END'; tag.style.opacity=isT?0:1; tag.textContent=sc.title;
  tag.classList.toggle('intro',!!intro&&!isT); if(intro&&!isT) setTimeout(()=>tag.classList.remove('intro'),1500);
  document.querySelectorAll('#scenes button').forEach((b,i)=>b.classList.toggle('cur',i===si));
  sub.innerHTML='';
}
function sceneAudio(si,animate){ const sc=EP[si]; AUDIO.duck(false); if(sc.bg==='title') AUDIO.stopMusic(); else AUDIO.music(sc.music||MUSIC_FOR[sc.bg]); if(animate&&sc.bg!=='title'&&si>0) sfx('sting'); }

// ---------- fx ----------
function rebuildChar(id){ const s=slots[id]; if(!s) return; const {x,flip}=s, frozen=s.el.classList.contains('frozen'), faint=s.el.classList.contains('faint'); removeChar(id); addChar(id,x,flip<0,false); if(frozen){slots[id].el.classList.add('frozen');slots[id].el.setAttribute('filter','url(#ice)');} if(faint) slots[id].el.classList.add('faint'); }
function setMonitor(state){ const m=bgL.querySelector('#mon'); if(!m) return; const v=MONITOR[state]; m.innerHTML=typeof v==='function'?v():(v||''); }
function applyFx(fx,animate){
  if(!fx) return;
  fx.split('|').forEach(f=>{ const [k,a,...rest]=f.split(':'); const b=rest.join(':');
    switch(k){
      case 'shirt': if(CHARS[a]){ CHARS[a].text=b; rebuildChar(a); if(animate){ sfx('pop'); setTimeout(()=>sfx('sparkle'),100); } } break;
      case 'faint': if(slots[a]) slots[a].el.classList.add('faint'); if(animate) sfx('faint'); break;
      case 'unfaint': if(slots[a]) slots[a].el.classList.remove('faint'); if(animate) sfx('boing'); break;
      case 'monitor': setMonitor(a); if(animate) sfx(a==='static'?'static':a==='off'?'pop':'enhance'); break;
      case 'sfx': if(animate) sfx(a); break;
      case 'rename': if(CHARS[a]) CHARS[a].name=b; break;
      case 'rec': viewfinder(a==='on'); if(animate) sfx(a==='on'?'beep':'pop'); break;
      case 'unprop': [propL,frontL].forEach(L=>{ const p=L.querySelector(`[data-p="${a}"]`); if(p) p.remove(); }); if(animate) sfx('pop'); break;
      case 'clock': { const h=bgL.querySelector('#acH'), m=bgL.querySelector('#acM'), H=+a||0, M=+b||0; if(h) h.style.transform='rotate('+((H%12)*30+M*.5)+'deg)'; if(m) m.style.transform='rotate('+(M*6)+'deg)'; if(animate) sfx('tick'); } break;
      case 'ball': if(animate) ballArc(a.split(';').map(p=>p.split(',').map(Number))); break;
      case 'swish': { const n=bgL.querySelector('.net'); if(n){ n.classList.remove('swishing'); void n.getBoundingClientRect(); n.classList.add('swishing'); } if(animate) sfx('swish'); } break;
      case 'hold': if(CHARS[a]){ CHARS[a].hold=b||null; rebuildChar(a); if(animate) sfx('pop'); } break;
      case 'score': { const f=bgL.querySelector('#scoreF'), q=bgL.querySelector('#scoreQ'); if(f) f.textContent=a; if(q) q.textContent=b; if(animate) sfx('beep'); } break;
      case 'buzz': { const z=frontL.querySelector('#buzz'+a); if(z){ z.classList.remove('lit'); void z.getBoundingClientRect(); z.classList.add('lit'); } if(animate) sfx('buzzer'); } break;
      case 'phone': popPhone(a,b); if(animate) sfx('phone'); break;
      case 'note': popNote(a+(b?':'+b:'')); if(animate) sfx('sparkle'); break;
      case 'hearts': if(animate){ hearts(a); sfx('doki'); } break;
      case 'enter': addChar(a,+b,false,animate); break;
      case 'exit': removeChar(a,animate); if(animate) sfx('whoosh'); break;
      case 'move': moveChar(a,+b); break;
      case 'prop': addProp(a,+b,animate); break;
      case 'freeze': if(slots[a]){ slots[a].el.setAttribute('filter','url(#ice)'); slots[a].el.classList.add('frozen'); } if(animate) sfx('freeze'); break;
      case 'thaw': if(slots[a]){ slots[a].el.removeAttribute('filter'); slots[a].el.classList.remove('frozen'); } if(animate) sfx('drip'); break;
      case 'swap': if(animate) swapGirl(); else { girlIdx=(girlIdx+1)%GIRLS.length; [CHARS.G.hc,CHARS.G.shirt]=GIRLS[girlIdx]; const s=slots.G; if(s){const x=s.x; removeChar('G'); addChar('G',x,false,false);} } break;
      default: if(!animate) break;
        if(k==='jump'||k==='spin'){ const s=slots[a]; if(s){ s.el.classList.remove(k); void s.el.getBoundingClientRect(); s.el.classList.add(k); setTimeout(()=>s.el.classList.remove(k),900);} sfx(k==='jump'?'boing':'spin'); }
        if(k==='shake'){ world.classList.remove('shake'); void world.getBoundingClientRect(); world.classList.add('shake'); sfx('crash'); }
        if(k==='laugh') setTimeout(()=>sfx('laugh'),400);
        if(k==='rim') setTimeout(()=>sfx('rim'),300);
        if(k==='confetti'){ confetti(); sfx('horn'); setTimeout(()=>sfx('cheer'),200); }
        if(k==='roll'){ const t=propL.querySelector('.tank'); if(t){t.classList.remove('tank-roll'); void t.getBoundingClientRect(); t.classList.add('tank-roll');} sfx('rumble'); setTimeout(()=>sfx('pew'),900); setTimeout(()=>sfx('boom'),1000); }
    }
  });
}
// sound cues hidden in the text itself
const TEXT_SFX=[[/Ding dong|rings it/,'ding'],[/cricket/,'cricket'],[/slams open/,'slam'],[/cold breeze|looks at her/,'wind'],[/rattles open/,'rattle'],[/beat drops|lights drop/,'beatdrop'],
  [/rolls out/,'skate'],[/pops the board/,'clack'],[/lands the kickflip/,'clack'],[/drops out of the window/,'thud'],[/touches his nose/,'tick'],[/remote control tank rolls/,'rumble'],
  [/Everything stops|Absolute silence|says nothing|walks right past/,'scratch'],[/funniest|video/,'phone'],[/frozen solid/,'freeze'],[/Teachers are crying/,'applause'],[/Sichen walks out/,'applause'],[/holds out four/,'sparkle'],[/WHAAAAAT|JOSHUA\.|HOLY COW/,'gasp']];
// ---------- popups: phone videos, notes, hearts ----------
const escT=t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;');
function wrapText(t,max){ const out=[]; let line=''; t.split(' ').forEach(w=>{ if((line+' '+w).trim().length>max){ out.push(line.trim()); line=w; } else line+=' '+w; }); if(line.trim()) out.push(line.trim()); return out; }
function popPhone(who,title){
  const hp=headPos(who)||{x:640,y:300}; const right=hp.x>900; const x=Math.max(130,Math.min(1150,hp.x+(right?-210:210))), y=Math.max(70,Math.min(290,hp.y-200));
  const lines=wrapText(title||'',17).slice(0,3);
  const g=document.createElementNS(NS,'g'); g.setAttribute('class','popup');
  g.innerHTML=`<g transform="translate(${x},${y})"><g class="pop-in">
    <rect x="-95" y="-20" width="190" height="300" rx="26" fill="#1b1b1b" stroke="#1b1b1b" stroke-width="4"/><rect x="-82" y="10" width="164" height="236" rx="6" fill="#fffaf0"/><rect x="-24" y="-8" width="48" height="8" rx="4" fill="#444"/>
    <rect x="-82" y="10" width="164" height="30" fill="#ff4fa0"/><text x="0" y="31" text-anchor="middle" font-family="Arial Black,sans-serif" font-size="13" fill="#fff">▶ TRENDING</text>
    <rect x="-70" y="52" width="140" height="100" rx="4" fill="#bfe8ff" stroke="#1b1b1b" stroke-width="2"/><rect x="34" y="58" width="10" height="90" fill="#8fd3f5" stroke="#1b1b1b" stroke-width="2"/><path d="M-70,148 H70" stroke="#1b1b1b" stroke-width="2"/>
    <g class="walker"><circle cx="-40" cy="88" r="8" fill="#fff" stroke="#1b1b1b" stroke-width="2.5"/><path d="M-40,96 V120 M-40,104 l-10,8 M-40,104 l10,8 M-40,120 l-8,16 M-40,120 l8,16" stroke="#1b1b1b" stroke-width="3" stroke-linecap="round"/></g>
    ${lines.map((t,i)=>`<text x="-72" y="${178+i*20}" font-family="Arial,sans-serif" font-weight="bold" font-size="14" fill="#1b1b1b">${escT(t)}</text>`).join('')}
    <text x="-72" y="238" font-family="Arial,sans-serif" font-size="12" fill="#888">♥ 2.4M · 81K comments</text></g></g>`;
  fxL.appendChild(g); }
function popNote(text){
  const lines=text.split('/').map(s=>s.trim());
  const g=document.createElementNS(NS,'g'); g.setAttribute('class','popup');
  g.innerHTML=`<g transform="translate(640,300) rotate(-3)"><g class="pop-in"><rect x="-270" y="-150" width="540" height="300" fill="#fffef2" stroke="#1b1b1b" stroke-width="5"/>
    ${Array.from({length:7},(_,i)=>`<path d="M-250,${-90+i*36} H250" stroke="#b8dcff" stroke-width="2"/>`).join('')}<path d="M-210,-150 V150" stroke="#ff9aa8" stroke-width="2.5"/>
    <rect x="-40" y="-166" width="80" height="30" fill="#ffd21f" opacity=".8" transform="rotate(4)"/>
    ${lines.map((t,i)=>{const last=i===lines.length-1&&lines.length>1;return `<text x="${last?180:-190}" y="${-40+i*58}" ${last?'text-anchor="end"':''} font-family="Marker Felt,Chalkboard SE,cursive" font-size="${last?30:40}" fill="#1f3f7a">${escT(t)}</text>`;}).join('')}
    ${[[200,-100],[228,-60],[200,112]].map(([x,y],i)=>`<path transform="translate(${x},${y}) scale(${1-i*.2})" d="M0,10 C-30,-14 -14,-34 0,-18 C14,-34 30,-14 0,10 Z" fill="#ff4fa0" stroke="#1b1b1b" stroke-width="2"/>`).join('')}</g></g>`;
  fxL.appendChild(g); }
function hearts(who){ const hp=headPos(who); if(!hp) return; for(let i=0;i<7;i++){ const h=document.createElementNS(NS,'path'); const x=hp.x+(Math.random()-.5)*130, y=hp.y-50;
  h.setAttribute('d',`M${x.toFixed(0)},${y+10} C${(x-26).toFixed(0)},${y-12} ${(x-12).toFixed(0)},${y-30} ${x.toFixed(0)},${y-16} C${(x+12).toFixed(0)},${y-30} ${(x+26).toFixed(0)},${y-12} ${x.toFixed(0)},${y+10} Z`);
  h.setAttribute('fill',['#ff4fa0','#e8202a','#ff8fc8'][i%3]); h.setAttribute('stroke','#1b1b1b'); h.setAttribute('stroke-width','2'); h.setAttribute('class','heart'); h.style.animationDelay=(i*.12)+'s'; fxL.appendChild(h); setTimeout(()=>h.remove(),2800); } }
// basketball that flies through a list of points [[x,y],...], arcing between each pair and bouncing at each stop
function ballArc(pts){ if(!pts||pts.length<2) return; const g=document.createElementNS(NS,"g"); g.innerHTML=`<circle r="17" fill="#f29e1b" stroke="#1b1b1b" stroke-width="3"/><path d="M-17,0 H17 M0,-17 V17 M-12,-12 Q0,0 -12,12 M12,-12 Q0,0 12,12" stroke="#1b1b1b" stroke-width="2" fill="none"/>`; fxL.appendChild(g);
  let seg=0, t0=performance.now(); const segMs=p=>Math.max(420,Math.hypot(p[1][0]-p[0][0],p[1][1]-p[0][1])*1.1);
  const step=now=>{ const a=pts[seg], b=pts[seg+1]; const ms=segMs([a,b]); let p=Math.min(1,(now-t0)/ms); const h=Math.max(60,Math.abs(b[0]-a[0])*.35);
    const x=a[0]+(b[0]-a[0])*p, y=a[1]+(b[1]-a[1])*p-Math.sin(p*Math.PI)*h; g.setAttribute("transform",`translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${(p*540+seg*180).toFixed(0)})`);
    if(p>=1){ seg++; t0=now; if(seg<pts.length-1){ sfx("dribble"); } else { setTimeout(()=>g.remove(),500); return; } } requestAnimationFrame(step); };
  requestAnimationFrame(step); }
function confetti(){ const cols=['#ff5a1f','#ffd21f','#1aa39a','#ff4fa0','#4fb3e8','#fff']; for(let i=0;i<70;i++){ const r=document.createElementNS(NS,'rect'); r.setAttribute('x',Math.random()*1280); r.setAttribute('y',-30-Math.random()*200); r.setAttribute('width',10+Math.random()*10); r.setAttribute('height',6+Math.random()*6); r.setAttribute('fill',cols[i%cols.length]); r.setAttribute('class','conf'); r.style.animationDuration=(2+Math.random()*2)+'s'; r.style.transformBox='fill-box'; fxL.appendChild(r); setTimeout(()=>r.remove(),4500);} }

// ---------- lines ----------
let lastPA=-1;
function showLine(l,animate){
  const [id,text]=l;
  if(id==='TITLE'){ sub.innerHTML=''; const idx=EP[S].lines.indexOf(l), first=idx===0, end=EP[S].title==='END';
    if(first) fxL.querySelectorAll('.tc').forEach(n=>n.remove());
    const esc=t=>t.replace(/&/g,'&amp;').replace(/</g,'&lt;');
    const g=document.createElementNS(NS,'g'); g.setAttribute('class','tc');
    if(first&&!end){ // bouncing logo letters
      const word=text, fs=96, cw=c=>c===' '?fs*.32:/[IJL]/.test(c)?fs*.42:/[MW]/.test(c)?fs*.82:fs*.62;
      const tot=[...word].reduce((a,c)=>a+cw(c),0); let x=640-tot/2; const cols=['#ff5a1f','#ff4fa0','#1aa39a','#7b2fa8','#1f56b0'];
      let letters=''; [...word].forEach((c,i)=>{ const w=cw(c); if(c!==' ') letters+=`<text class="lt" x="${(x+w/2).toFixed(1)}" y="350" text-anchor="middle" font-family="Marker Felt,Chalkboard SE,cursive" font-size="${fs}" fill="${cols[i%cols.length]}" stroke="#1b1b1b" stroke-width="3" paint-order="stroke" style="animation-delay:${(i*.05).toFixed(2)}s,${(.6+i*.08).toFixed(2)}s" transform="rotate(${((i*37)%9)-4} ${(x+w/2).toFixed(1)} 330)">${esc(c)}</text>`; x+=w; });
      g.innerHTML=`<g class="titlecard" style="transform-origin:640px 320px"><rect x="${640-tot/2-50}" y="236" width="${tot+100}" height="150" rx="24" fill="#fffaf0" stroke="#1b1b1b" stroke-width="6" transform="rotate(-2 640 310)"/><rect x="${640-tot/2-30}" y="250" width="${tot+60}" height="122" rx="16" fill="none" stroke="#ffd21f" stroke-width="4" stroke-dasharray="14 9" transform="rotate(-2 640 310)"/></g>${letters}`;
    } else {
      const y=first?300:460, fs=first?56:44, w=Math.min(1100,text.length*fs*.52+80);
      g.innerHTML=`<g class="titlecard" style="transform-origin:640px ${y}px"><rect x="${640-w/2}" y="${y-fs*1.05}" width="${w}" height="${fs*1.7}" rx="18" fill="${first?'#fffaf0':'#1b1b1b'}" stroke="#1b1b1b" stroke-width="6" transform="rotate(${first?-2:1.5} 640 ${y})"/>
        <text x="640" y="${y+fs*.12}" text-anchor="middle" font-family="Marker Felt,Chalkboard SE,cursive" font-size="${fs}" fill="${first?'#1b1b1b':'#ffd21f'}" transform="rotate(${first?-2:1.5} 640 ${y})">${esc(text)}</text></g>`;
    }
    fxL.appendChild(g); shotFor(l);
    if(animate){ if(first) sfx(end?'sting':'jingle'); else sfx(end?'wahwah':'sparkle'); }
    return; }
  fxL.querySelectorAll('.tc').forEach(n=>n.remove());
  document.querySelectorAll('.slot.talking').forEach(n=>n.classList.remove('talking'));
  const moods=applyMoods(l);
  let cls='box', who='';
  if(id==='') cls+=' caption'; else if(id==='PA'){cls+=' pa'; who='📢 Principal Hare';} else { who=CHARS[id].name; slots[id]&&slots[id].el.classList.add('talking'); }
  const col=id&&CHARS[id]?(CHARS[id].dress||CHARS[id].shirt):'#333';
  const pill=id==='PA'?'#ff5a1f':col; const lum=(h=>{const n=parseInt(h.slice(1),16);return ((n>>16)*.3+((n>>8)&255)*.59+(n&255)*.11);})(pill);
  const letters=text.replace(/[^A-Za-z]/g,''); if(letters.length>3&&letters.replace(/[^A-Z]/g,'').length/letters.length>.65) cls+=' shout';
  if(who) cls+=' has-who';
  sub.innerHTML=`<div class="${cls}">${who?`<span class="who" style="background:${pill};color:${lum>170?'#1b1b1b':'#fff'}">${who}</span>`:''}${text}</div>`;
  shotFor(l);
  if(!animate) return 0;
  TEXT_SFX.forEach(([re,n])=>{ if(re.test(text)) sfx(n); });
  if(/Everything stops|Absolute silence|says nothing\.|continues to say nothing/.test(text)) AUDIO.duck(true); else AUDIO.duck(false);
  let talk=0;
  if(id==='PA'){ const first=lastPA!==S; if(first){ sfx('chime'); lastPA=S; } setTimeout(()=>AUDIO.babble('PA',text,'n'),first?900:0); }
  else if(id&&!/^\.+$/.test(text.trim())) talk=AUDIO.babble(id,text,moods[id])||0;
  return talk;
}
let SPEED=1;
function later(fn,ms){ const g=gen; timers.push(setTimeout(()=>{ if(g===gen&&playing) fn(); },ms/SPEED)); }
function stopAll(){ gen++; timers.forEach(clearTimeout); timers=[]; AUDIO.hush(); document.querySelectorAll('.slot.talking').forEach(n=>n.classList.remove('talking')); }

function playLine(){
  const sc=EP[S]; if(L>=sc.lines.length) return nextScene();
  const l=sc.lines[L], d=dur(l)*1000; lineStart=performance.now(); window.SLS_onLine&&SLS_onLine(EPN,S,L);
  fxL.querySelectorAll('.popup').forEach(n=>n.remove()); applyFx(l[2],true); const talk=showLine(l,true);
  // mouth stops moving when the babble finishes; next line after the line's duration
  if(talk&&l[0]&&l[0]!=='PA') later(()=>{ const s=slots[l[0]]; s&&s.el.classList.remove('talking'); }, Math.max(600,talk*1000));
  later(()=>{ document.querySelectorAll('.slot.talking').forEach(n=>n.classList.remove('talking')); L++; playLine(); }, d+(/(laugh)/.test(l[2]||'')?400:0));
}
function nextScene(){
  if(S+1<EP.length){ wipe.className='wipe close'; sfx('whoosh');
    later(()=>{ S++; L=0; renderScene(S,true); sceneAudio(S,true); wipe.className='wipe open'; later(playLine,EP[S].bg==='title'?500:1500); },470); }
  else { playing=false; updateBtn(); AUDIO.stopMusic(); sfx('applause'); confetti(); sub.innerHTML=`<div class="box caption">That's the episode. Press ▶ to watch again.</div>`; S=0; L=0; window.SLS_onEnd&&SLS_onEnd(EPN); } }

function goto(si,li){ stopAll(); wipe.className='wipe'; S=si; L=li; lastPA=-1; renderScene(si,false); for(let i=0;i<li;i++) applyFx(EP[si].lines[i][2],false); fxL.querySelectorAll('.popup,.heart').forEach(n=>n.remove()); sceneAudio(si,false); if(!playing) AUDIO.pauseMusic(); if(playing) later(playLine,300); else if(li<EP[si].lines.length) showLine(EP[si].lines[li],false); }
function updateBtn(){ $('play').textContent=playing?'⏸':'▶'; }
function play(){ AUDIO.ac(); $('start').style.display='none'; if(playing) return; playing=true; updateBtn();
  if(S===0&&L===0){ renderScene(0,true); sceneAudio(0,false); later(playLine,1500); } else { AUDIO.resumeMusic(); later(playLine,400); } }
function pause(){ playing=false; stopAll(); AUDIO.pauseMusic(); updateBtn(); }


$('start').onclick=play;
$('play').onclick=()=>playing?pause():play();
$('next').onclick=()=>{ $('start').style.display='none'; goto(Math.min(S+1,EP.length-1),0); };
$('prev').onclick=()=>{ $('start').style.display='none'; goto(L>2?S:Math.max(0,S-1),0); };
const toggle=(btn,key,after)=>$(btn).onclick=e=>{ AUDIO.state[key]=!AUDIO.state[key]; e.currentTarget.classList.toggle('on',AUDIO.state[key]); e.currentTarget.classList.toggle('off',!AUDIO.state[key]); after&&after(AUDIO.state[key]); };
toggle('sfx','sfx'); toggle('babble','babble',on=>{ if(!on) AUDIO.hush(); });
toggle('music','music',on=>{ if(!on) AUDIO.stopMusic(); else if(playing){ const sc=EP[S]; if(sc.bg!=='title'){ AUDIO.stopMusic(); AUDIO.music(sc.music||MUSIC_FOR[sc.bg]); } } });
bar.onclick=e=>{ const r=bar.getBoundingClientRect(), t=(e.clientX-r.left)/r.width*total; let bs=0,bl=0;
  EP.forEach((sc,si)=>sc.lines.forEach((l,li)=>{ if(starts[si][li]<=t){bs=si;bl=li;} })); $('start').style.display='none'; goto(bs,bl); };
document.addEventListener('keydown',e=>{ if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault(); playing?pause():play();} if(e.code==='ArrowRight')$('next').click(); if(e.code==='ArrowLeft')$('prev').click(); });
setInterval(()=>{ const base=(starts[S]&&starts[S][Math.min(L,EP[S].lines.length-1)])||0; const l=EP[S].lines[L]; const into=playing&&l?Math.min(dur(l),(performance.now()-lineStart)/1000*SPEED):0; const t=Math.min(total,base+into);
  $('fill').style.width=(t/total*100)+'%'; $('time').textContent=`${fmt(t)} / ${fmt(total)}`; },250);

// scenes nav
function buildScenes(){ $('scenes').innerHTML=''; EP.forEach((sc,i)=>{ const b=document.createElement('button'); b.innerHTML=`<small>${String(i+1).padStart(2,'0')}</small>`+(sc.title==='TITLE'?'Title':sc.title==='END'?'Next time…':sc.title); b.onclick=()=>{ $('start').style.display='none'; AUDIO.ac(); if(!playing){playing=true;updateBtn();} goto(i,0); }; $('scenes').appendChild(b); }); }
buildScenes();


// screenplay
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');

renderScene(0); showLine(EP[0].lines[0],false);

// switch to another episode
function load(n){
  if(!EPS[n]) return;
  if(playing) pause(); else stopAll();
  AUDIO.stopMusic(); EPN=n; EP=EPS[n].data; S=0; L=0; lastPA=-1;
  computeTiming(); buildScenes(); wipe.className='wipe';
  $('start').style.display=''; $('start').querySelector('b').textContent=`▶ Play Episode ${n}`;
  renderScene(0); showLine(EP[0].lines[0],false);
}
window.SLS={ pause, load, play, goto:(s,l)=>{ $('start').style.display='none'; goto(s,l); }, isPlaying:()=>playing, current:()=>EPN, has:n=>!!EPS[n], pos:()=>({ep:EPN,s:S,l:L}), setSpeed:v=>{SPEED=v;}, getSpeed:()=>SPEED };
})();
