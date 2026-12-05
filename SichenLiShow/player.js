// Player upgrades: full screen, speed, subtitle size, shortcuts, resume, watched badges, auto-play next.
(() => {
const $=id=>document.getElementById(id);
const player=$('player'), screen=$('screen');
const store={ get(k,d){ try{ const v=localStorage.getItem('sls_'+k); return v==null?d:JSON.parse(v); }catch(e){ return d; } },
              set(k,v){ try{ localStorage.setItem('sls_'+k,JSON.stringify(v)); }catch(e){} } };

// ---------- full screen (falls back to filling the window if the browser blocks real full screen) ----------
const isFS=()=>document.fullscreenElement===player||document.webkitFullscreenElement===player||player.classList.contains('theater');
function enterFS(){
  const req=player.requestFullscreen||player.webkitRequestFullscreen;
  if(req){ try{ const p=req.call(player); if(p&&p.catch) p.catch(()=>player.classList.add('theater')); }catch(e){ player.classList.add('theater'); } }
  else player.classList.add('theater');
  syncFS(); }
function exitFS(){
  if(player.classList.contains('theater')){ player.classList.remove('theater'); syncFS(); return; }
  const ex=document.exitFullscreen||document.webkitExitFullscreen; if(ex) try{ ex.call(document); }catch(e){} }
function toggleFS(){ isFS()?exitFS():enterFS(); }
function syncFS(){ const on=isFS(); player.classList.toggle('is-fs',on); $('fs').textContent=on?'🗗':'⛶'; $('fs').title=on?'Exit full screen (F / Esc)':'Full screen (F)'; poke(); }
document.addEventListener('fullscreenchange',syncFS); document.addEventListener('webkitfullscreenchange',syncFS);
$('fs').onclick=toggleFS;
screen.addEventListener('dblclick',e=>{ if(!e.target.closest('.start')) toggleFS(); });

// controls fade out in full screen when the mouse is still
let idleT=0;
function poke(){ player.classList.remove('idle'); clearTimeout(idleT); if(isFS()) idleT=setTimeout(()=>{ if(SLS.isPlaying()) player.classList.add('idle'); },2600); }
['mousemove','mousedown','touchstart','keydown'].forEach(ev=>player.addEventListener(ev,poke,{passive:true}));

// ---------- speed ----------
const SPEEDS=[0.75,1,1.25,1.5,2];
function setSpeed(v){ SLS.setSpeed(v); $('speed').textContent=(v===1?'1':v)+'×'; $('speed').classList.toggle('on',v!==1); store.set('speed',v); flash(`Speed ${v}×`); }
function stepSpeed(d){ const i=SPEEDS.indexOf(SLS.getSpeed()); setSpeed(SPEEDS[Math.max(0,Math.min(SPEEDS.length-1,(i<0?1:i)+d))]); }
$('speed').onclick=()=>{ const i=SPEEDS.indexOf(SLS.getSpeed()); setSpeed(SPEEDS[(i+1)%SPEEDS.length]); };

// ---------- subtitle size ----------
const SIZES=['sub-s','sub-m','sub-l'], LABELS={'sub-s':'Small','sub-m':'Medium','sub-l':'Large'};
let sz=store.get('subsize','sub-m'); if(!SIZES.includes(sz)) sz='sub-m';
function setSize(s,announce){ SIZES.forEach(c=>screen.classList.remove(c)); screen.classList.add(s); sz=s; store.set('subsize',s); if(announce) flash('Subtitles: '+LABELS[s]); }
$('subsize').onclick=()=>setSize(SIZES[(SIZES.indexOf(sz)+1)%3],true);
setSize(sz,false);

// ---------- on-screen toast ----------
const toast=document.createElement('div'); toast.className='toast'; screen.appendChild(toast); let toastT=0;
function flash(t){ toast.textContent=t; toast.classList.add('show'); clearTimeout(toastT); toastT=setTimeout(()=>toast.classList.remove('show'),1200); }

// ---------- shortcuts panel ----------
const help=document.createElement('div'); help.className='helpbox'; help.hidden=true;
help.innerHTML=`<div class="hb-card"><h3>Keyboard shortcuts</h3><dl>
  <dt>Space</dt><dd>Play / pause</dd><dt>F</dt><dd>Full screen (or double-click the picture)</dd><dt>Esc</dt><dd>Leave full screen</dd>
  <dt>← / →</dt><dd>Previous / next scene</dd><dt>+ / −</dt><dd>Faster / slower</dd><dt>C</dt><dd>Subtitle size</dd>
  <dt>M</dt><dd>Music on / off</dd><dt>B</dt><dd>Babble on / off</dd><dt>S</dt><dd>Sound effects on / off</dd><dt>?</dt><dd>Show this panel</dd></dl>
  <button class="hb-close">Got it</button></div>`;
screen.appendChild(help);
const toggleHelp=on=>{ help.hidden=on===undefined?!help.hidden:!on; };
$('help').onclick=()=>toggleHelp(); help.querySelector('.hb-close').onclick=()=>toggleHelp(false);
help.addEventListener('click',e=>{ if(e.target===help) toggleHelp(false); });

// ---------- keyboard ----------
document.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||/INPUT|TEXTAREA/.test(e.target.tagName)) return;
  if($('view-watch').hidden) return;
  const k=e.key;
  if(k==='f'||k==='F'){ e.preventDefault(); toggleFS(); }
  else if(k==='Escape'){ if(!help.hidden) toggleHelp(false); else if(player.classList.contains('theater')) exitFS(); }
  else if(k==='+'||k==='='){ stepSpeed(1); }
  else if(k==='-'||k==='_'){ stepSpeed(-1); }
  else if(k==='c'||k==='C'){ $('subsize').click(); }
  else if(k==='m'||k==='M'){ $('music').click(); flash($('music').classList.contains('on')?'Music on':'Music off'); }
  else if(k==='b'||k==='B'){ $('babble').click(); flash($('babble').classList.contains('on')?'Babble on':'Babble off'); }
  else if(k==='s'||k==='S'){ $('sfx').click(); flash($('sfx').classList.contains('on')?'Sound effects on':'Sound effects off'); }
  else if(k==='?'){ toggleHelp(); }
});

// ---------- resume where you left off ----------
let saveT=0;
window.SLS_onLine=(ep,s,l)=>{ clearTimeout(saveT); saveT=setTimeout(()=>store.set('pos',{ep,s,l}),300); };
const startBtn=$('start');
const resumeBtn=document.createElement('button'); resumeBtn.className='resume'; resumeBtn.hidden=true; startBtn.after(resumeBtn);
function offerResume(){
  const p=store.get('pos',null);
  if(p&&p.ep===SLS.current()&&(p.s>0||p.l>3)&&startBtn.style.display!=='none'){
    resumeBtn.innerHTML=`↻ Resume from where you stopped <small>(scene ${p.s+1})</small>`; resumeBtn.hidden=false;
    resumeBtn.onclick=e=>{ e.stopPropagation(); resumeBtn.hidden=true; SLS.play(); setTimeout(()=>SLS.goto(p.s,p.l),60); };
  } else resumeBtn.hidden=true; }
startBtn.addEventListener('click',()=>{ resumeBtn.hidden=true; });
const _load=SLS.load; SLS.load=n=>{ cancelNext(); _load(n); offerResume(); };

// ---------- watched badges + auto-play next ----------
function markCards(){ const w=store.get('watched',[]); document.querySelectorAll('.ep-card').forEach((c,i)=>{ const n=SERIES[i]&&SERIES[i].n; let b=c.querySelector('.watched'); if(w.includes(n)){ if(!b){ b=document.createElement('span'); b.className='watched'; b.textContent='✓ Watched'; c.querySelector('.thumb').appendChild(b); } } else if(b) b.remove(); }); }
const nextBox=document.createElement('div'); nextBox.className='upnext'; nextBox.hidden=true; screen.appendChild(nextBox); let nextT=0;
function cancelNext(){ clearInterval(nextT); nextBox.hidden=true; }
window.SLS_onEnd=ep=>{
  const w=store.get('watched',[]); if(!w.includes(ep)){ w.push(ep); store.set('watched',w); } markCards(); store.set('pos',null);
  const nx=SERIES.find(s=>s.n===ep+1);
  if(!nx||!nx.ready||!SLS.has(nx.n)) return;
  let left=8;
  const draw=()=>{ nextBox.innerHTML=`<div class="un-card"><small>UP NEXT · in ${left}s</small><b>Episode ${nx.n}: "${nx.title}"</b><div class="un-row"><button class="un-go">▶ Play now</button><button class="un-x">Cancel</button></div></div>`;
    nextBox.querySelector('.un-go').onclick=go; nextBox.querySelector('.un-x').onclick=cancelNext; };
  const go=()=>{ cancelNext(); $("nowep").innerHTML=`Episode ${nx.n} · <b>"${nx.title}"</b>`; SLS.load(nx.n); resumeBtn.hidden=true; SLS.play(); };
  draw(); nextBox.hidden=false; clearInterval(nextT);
  nextT=setInterval(()=>{ left--; if(left<=0) go(); else draw(); },1000);
};

// ---------- init ----------
setSpeed(store.get('speed',1)); toast.classList.remove('show');
markCards(); offerResume();
})();
