// Final site upgrades: continue-watching hero, season progress, surprise me, shareable episode links, live page title.
(() => {
const $=id=>document.getElementById(id);
const get=(k,d)=>{ try{ const v=localStorage.getItem('sls_'+k); return v==null?d:JSON.parse(v); }catch(e){ return d; } };
const ready=SERIES.filter(e=>e.ready);
const card=n=>document.querySelectorAll('.ep-card')[SERIES.findIndex(e=>e.n===n)];
const onWatch=()=>!$('view-watch').hidden;

// ---------- page title + now-playing label + link follow the current episode ----------
function label(n){ const e=SERIES.find(s=>s.n===n); if(!e) return;
  $('nowep').innerHTML=`Episode ${e.n} · <b>"${e.title}"</b>`;
  document.title=onWatch()?`${e.title} · The Sichen Li Show`:'The Sichen Li Show';
  if(onWatch()) history.replaceState(null,'','#watch/'+e.n); }
const _load=SLS.load; SLS.load=n=>{ _load(n); label(n); };
new MutationObserver(()=>label(SLS.current())).observe($('view-watch'),{attributes:true,attributeFilter:['hidden']});

// ---------- hero: continue watching, progress, surprise me ----------
const hero=document.createElement('section'); hero.className='hero'; hero.id='hero';
$('epgrid').before(hero);
function open(n,{resume=false,autoplay=false}={}){ const c=card(n); if(!c) return; c.click();
  if(resume){ const r=document.querySelector('.resume'); if(r&&!r.hidden) return r.click(); autoplay=true; }
  if(autoplay){ const s=$('start'); if(s&&s.style.display!=='none') s.click(); else SLS.play(); } }
function drawHero(){
  const w=get('watched',[]).filter(n=>ready.some(e=>e.n===n)), pos=get('pos',null);
  const posEp=pos&&ready.find(e=>e.n===pos.ep);
  const nextEp=ready.find(e=>!w.includes(e.n));
  let main;
  if(posEp) main={n:posEp.n,resume:true,kicker:'Continue watching',title:posEp.title,sub:`Episode ${posEp.n} · pick up at scene ${pos.s+1}`,btn:'▶ Resume'};
  else if(nextEp) main={n:nextEp.n,kicker:w.length?'Up next':'Start here',title:nextEp.title,sub:`Episode ${nextEp.n}`,btn:'▶ Play'};
  else main={n:1,kicker:'You watched the whole season',title:'Talent Night',sub:'Watch it all again from Episode 1',btn:'↻ Rewatch'};
  const e=SERIES.find(s=>s.n===main.n), pct=Math.round(w.length/ready.length*100);
  const chars=(e.thumb||[]).slice(0,3).map(([id,x,ex],i)=>`<g transform="translate(${70+i*95},300) scale(.62)">${charSVG(id,{x:0,y:0,ex,noBoard:true})}</g>`).join('');
  hero.innerHTML=`<div class="hero-art"><svg viewBox="0 0 330 310" aria-hidden="true">${chars}</svg></div>
    <div class="hero-txt"><small>${main.kicker}</small><h2>${main.title}</h2><p>${main.sub}</p>
      <div class="hero-btns"><button class="hb-main">${main.btn}</button><button class="hb-rand" title="Play a random episode">🎲 Surprise me</button></div></div>
    <div class="hero-prog"><b>${w.length} / ${ready.length}</b><span>episodes watched</span><div class="bar"><i style="width:${pct}%"></i></div>${pct===100?'<em>🏆 Season complete!</em>':''}</div>`;
  hero.querySelector('.hb-main').onclick=()=>open(main.n,{resume:!!main.resume,autoplay:!main.resume});
  hero.querySelector('.hb-rand').onclick=()=>{ const pool=ready.filter(x=>x.n!==SLS.current()); const r=pool[Math.floor(Math.random()*pool.length)]; open(r.n,{autoplay:true}); };
}
drawHero();
new MutationObserver(()=>{ if(!$('view-episodes').hidden) drawHero(); }).observe($('view-episodes'),{attributes:true,attributeFilter:['hidden']});
const _end=window.SLS_onEnd; window.SLS_onEnd=ep=>{ _end&&_end(ep); drawHero(); };

// ---------- shareable link: #watch/5 opens Episode 5 ----------
const m=/^#watch\/(\d+)/.exec(window.SLS_START_HASH||'');
if(m&&ready.some(e=>e.n===+m[1])){ if(SLS.current()!==+m[1]) SLS.load(+m[1]); label(+m[1]); }
else label(SLS.current());
})();
