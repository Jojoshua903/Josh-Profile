(() => {
const $=id=>document.getElementById(id);
const views=['episodes','watch'];
function show(v){
  views.forEach(n=>{ $('view-'+n).hidden = n!==v; });
  document.querySelectorAll('#menu button').forEach(b=>b.classList.toggle('cur',b.dataset.view===v));
  if(v!=='watch' && window.SLS && SLS.isPlaying()) SLS.pause();
  window.scrollTo({top:0,behavior:'smooth'});
  history.replaceState(null,'','#'+(v==='watch'&&window.SLS?'watch/'+SLS.current():v));
}
document.querySelectorAll('#menu button').forEach(b=>b.onclick=()=>show(b.dataset.view));
$('back').onclick=()=>show('episodes');

// episode cards with mini scene thumbnails
const grid=$('epgrid');
SERIES.forEach(ep=>{
  const card=document.createElement('button'); card.className='ep-card'+(ep.ready?'':' locked');
  const chars=ep.thumb.map(([id,x,ex])=>`<g transform="translate(${x},640) scale(1.25)">${charSVG(id,{x:0,y:0,ex,noBoard:false})}</g>`).join('');
  const props=(ep.props||[]).map(([n,x])=>`<g transform="translate(${x},640)">${PROPS[n]}</g>`).join('');
  const pre='t'+ep.n+'-';
  const bg=BG[ep.bg].replace(/id="([^"]+)"/g,`id="${pre}$1"`).replace(/url\(#([^)]+)\)/g,`url(#${pre}$1)`);
  card.innerHTML=`<div class="thumb"><svg viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice"><defs><filter id="${pre}cut" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="4" dy="5" stdDeviation="0" flood-color="#1b1b1b" flood-opacity=".22"/></filter></defs><g>${bg}</g>${props}<g filter="url(#${pre}cut)">${chars}</g></svg>
      <span class="num">EP ${ep.n}</span>
      ${ep.ready?'<div class="play"><b>▶ Watch</b></div>':'<div class="lock"><b>🔒 Coming soon</b></div>'}</div>
    <div class="info"><h3>${ep.title}</h3><p>${ep.blurb}</p></div>`;
  card.onclick=()=>{
    if(!ep.ready){ card.classList.remove('wiggle'); void card.offsetWidth; card.classList.add('wiggle'); try{AUDIO.sfx('wahwah');}catch(e){} return; }
    $("nowep").innerHTML=`Episode ${ep.n} · <b>"${ep.title}"</b>`;
    if(window.SLS&&SLS.current()!==ep.n) SLS.load(ep.n);
    show('watch');
  };
  grid.appendChild(card);
});

window.SLS_START_HASH=location.hash;
const start=(location.hash||'').slice(1).split('/')[0];
show(views.includes(start)?start:'episodes');
})();
