// Sound system: SFX bank, per-scene music loops, character babble. All synthesized (no files).
const AUDIO = (() => {
  let ctx=null, master, sfxBus, musicBus, babBus;
  const state={sfx:true, music:true, babble:true};
  function ac(){
    if(!ctx){ ctx=new (window.AudioContext||window.webkitAudioContext)();
      master=ctx.createDynamicsCompressor(); master.connect(ctx.destination);
      sfxBus=ctx.createGain(); sfxBus.connect(master);
      musicBus=ctx.createGain(); musicBus.gain.value=.55; musicBus.connect(master);
      newBabBus(); }
    if(ctx.state==='suspended') ctx.resume(); return ctx; }
  function newBabBus(){ if(babBus){ try{babBus.gain.setTargetAtTime(0,ctx.currentTime,.02); const old=babBus; setTimeout(()=>old.disconnect(),300);}catch(e){} } babBus=ctx.createGain(); babBus.connect(master); }
  const now=()=>ac().currentTime+.03;
  function tone(f,t0,d,type='sine',vol=.25,fEnd,bus=sfxBus,attack=.005){const c=ac(),o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t0);if(fEnd)o.frequency.exponentialRampToValueAtTime(fEnd,t0+d);g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol,t0+attack);g.gain.exponentialRampToValueAtTime(.001,t0+d);o.connect(g).connect(bus);o.start(t0);o.stop(t0+d+.05);return o;}
  let nbuf=null; function nb(){ if(!nbuf){const c=ac();nbuf=c.createBuffer(1,c.sampleRate*3,c.sampleRate);const a=nbuf.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;} return nbuf; }
  function noise(t0,d,freq,vol=.2,type='highpass',bus=sfxBus,fEnd,q=1,attack=.004){const c=ac(),s=c.createBufferSource();s.buffer=nb();const f=c.createBiquadFilter();f.type=type;f.frequency.setValueAtTime(freq,t0);if(fEnd)f.frequency.exponentialRampToValueAtTime(fEnd,t0+d);f.Q.value=q;const g=c.createGain();g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol,t0+attack);g.gain.exponentialRampToValueAtTime(.001,t0+d);s.connect(f).connect(g).connect(bus);s.start(t0,Math.random());s.stop(t0+d+.05);}
  const mf=m=>440*Math.pow(2,(m-69)/12);

  const SFX={
    rim(){const t=now();tone(220,t,.15,'sine',.45,90);tone(170,t+.18,.18,'sine',.45,70);noise(t+.38,.8,6000,.28);},
    laugh(big){const c=ac(),t=now();const n=big?22:14;for(let v=0;v<n;v++){const base=130+Math.random()*240,st=t+Math.random()*.45;const k0=6+Math.floor(Math.random()*7);for(let k=0;k<k0;k++){const tt=st+k*(.12+Math.random()*.05);const o=c.createOscillator(),f=c.createBiquadFilter(),g=c.createGain();o.type='sawtooth';o.frequency.setValueAtTime(base*(1.18-k*.025),tt);o.frequency.linearRampToValueAtTime(base*.88,tt+.1);f.type='bandpass';f.frequency.value=650+Math.random()*600;f.Q.value=2.2;g.gain.setValueAtTime(0,tt);g.gain.linearRampToValueAtTime(.045,tt+.02);g.gain.exponentialRampToValueAtTime(.001,tt+.11);o.connect(f).connect(g).connect(sfxBus);o.start(tt);o.stop(tt+.13);}}noise(t,2.2,900,.05,'bandpass');},
    cheer(){const t=now();noise(t,2.6,1400,.16,'bandpass',sfxBus,900,.8,.25);for(let i=0;i<8;i++)tone(900+Math.random()*900,t+.2+Math.random()*1.2,.35,'sine',.035,1400+Math.random()*600);SFX.laugh(true);},
    applause(){const t=now();for(let i=0;i<90;i++)noise(t+Math.random()*2.4,.04,2500,.09,'bandpass',sfxBus,null,1.5);},
    jingle(){const t=now();[60,64,67,72,71,72,76].forEach((m,i)=>{tone(mf(m+12),t+i*.13,.2,'square',.07);tone(mf(m-12),t+i*.13,.2,'triangle',.12);});tone(mf(91),t+1,.7,'triangle',.12);noise(t+1,.6,7000,.12);},
    sting(){const t=now();noise(t,.45,400,.14,'bandpass',sfxBus,4000,1.5,.2);tone(mf(43),t+.38,.5,'triangle',.3);tone(mf(67),t+.38,.35,'square',.05);tone(mf(72),t+.46,.35,'square',.05);},
    whoosh(){const t=now();noise(t,.45,300,.16,'bandpass',sfxBus,2500,2,.15);},
    steps(n=3){const t=now();for(let i=0;i<n;i++){tone(110,t+i*.17,.08,'sine',.22,60);noise(t+i*.17,.05,1200,.06,'lowpass');}},
    boing(){const t=now();const o=tone(180,t,.5,'triangle',.22,520);const c=ac(),l=c.createOscillator(),lg=c.createGain();l.frequency.value=18;lg.gain.value=40;l.connect(lg).connect(o.frequency);l.start(t);l.stop(t+.5);},
    spin(){const t=now();noise(t,.8,500,.14,'bandpass',sfxBus,5000,3,.3);tone(300,t,.8,'sine',.06,1200);},
    crash(){const t=now();noise(t,.9,3000,.25,'highpass');noise(t,.35,200,.35,'lowpass');tone(70,t,.4,'sine',.35,35);},
    ding(){const t=now();tone(988,t,.9,'sine',.28);tone(784,t+.45,1.1,'sine',.28);},
    chime(){const t=now();[76,72,67].forEach((m,i)=>tone(mf(m),t+i*.32,.9,'sine',.16));},
    cricket(){const t=now();for(let r=0;r<4;r++)for(let i=0;i<4;i++)tone(4300,t+r*.65+i*.05,.035,'sine',.07);},
    boom(){const t=now();tone(120,t,.7,'sine',.5,38);noise(t,.6,500,.3,'lowpass');},
    slam(){const t=now();noise(t,.35,300,.55,'lowpass');tone(80,t,.3,'sine',.45,40);noise(t+.02,.5,2500,.08,'highpass');},
    freeze(){const t=now();for(let i=0;i<12;i++)tone(2000+Math.random()*3000,t+i*.06,.4,'triangle',.05);noise(t+.7,.15,3000,.2,'highpass');tone(1200,t,.9,'sine',.04,3600);},
    drip(){const t=now();tone(900,t,.12,'sine',.18,1800);tone(1100,t+.3,.1,'sine',.12,2000);},
    wind(){const t=now();noise(t,2.6,400,.12,'bandpass',sfxBus,900,4,.9);noise(t+.3,2.2,700,.08,'bandpass',sfxBus,300,6,.8);},
    horn(){const t=now();tone(320,t,.6,'sawtooth',.08,640);tone(330,t+.02,.6,'sawtooth',.06,660);},
    roar(){const t=now();const c=ac(),o=c.createOscillator(),f=c.createBiquadFilter(),g=c.createGain(),l=c.createOscillator(),lg=c.createGain();o.type='sawtooth';o.frequency.setValueAtTime(140,t);o.frequency.linearRampToValueAtTime(70,t+1.2);l.frequency.value=28;lg.gain.value=25;l.connect(lg).connect(o.frequency);f.type='lowpass';f.frequency.value=700;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.25,t+.15);g.gain.exponentialRampToValueAtTime(.001,t+1.3);o.connect(f).connect(g).connect(sfxBus);o.start(t);l.start(t);o.stop(t+1.4);l.stop(t+1.4);noise(t,1.2,600,.12,'bandpass',sfxBus,250,2,.1);},
    rumble(){const t=now();noise(t,3,180,.3,'lowpass',sfxBus,null,1,.3);for(let i=0;i<14;i++)tone(60,t+i*.2,.15,'square',.05,45);},
    pew(){const t=now();for(let i=0;i<3;i++){tone(1400,t+i*.12,.15,'square',.06,200);}noise(t,.5,2500,.18,'highpass');},
    sparkle(){const t=now();[84,88,91,96].forEach((m,i)=>tone(mf(m),t+i*.07,.4,'sine',.1));},
    pop(){const t=now();tone(500,t,.08,'sine',.25,1400);noise(t,.05,3000,.1);},
    scratch(){const t=now();noise(t,.18,1500,.35,'bandpass',sfxBus,400,3);noise(t+.2,.25,600,.35,'bandpass',sfxBus,2200,3);},
    gasp(){const t=now();noise(t,.5,1800,.2,'bandpass',sfxBus,2600,3,.08);},
    skate(){const t=now();noise(t,2.2,250,.22,'lowpass',sfxBus,null,1,.2);for(let i=0;i<6;i++)tone(90,t+i*.36,.04,'square',.08);},
    clack(){const t=now();noise(t,.06,2500,.4,'bandpass',sfxBus,null,4);tone(350,t,.06,'square',.12,180);noise(t+.25,.08,2000,.35,'bandpass',sfxBus,null,4);},
    rattle(){const t=now();for(let i=0;i<16;i++)noise(t+i*.07,.05,900+Math.random()*800,.18,'bandpass',sfxBus,null,3);},
    thud(){const t=now();tone(90,t,.25,'sine',.45,40);noise(t,.15,400,.25,'lowpass');},
    tick(){const t=now();for(let i=0;i<5;i++)tone(1600+i*120,t+i*.18,.04,'square',.05);},
    beatdrop(){const t=now();tone(50,t,1.1,'sine',.6,30);noise(t,.8,200,.4,'lowpass');noise(t,.4,6000,.15,'highpass');},
    wahwah(){const t=now();[[62,.5],[61,.5],[60,.5],[59,1.3]].reduce((tt,[m,d])=>{const o=tone(mf(m-12),tt,d,'sawtooth',.11,null,sfxBus,.06);return tt+d*.85;},t);},
    phone(){const t=now();[0,.1].forEach(d=>tone(1800,t+d,.06,'square',.05));},
    typing(){const t=now();for(let i=0;i<14;i++){const tt=t+i*.07+Math.random()*.03;noise(tt,.03,3500,.16,'bandpass',sfxBus,null,3);tone(900+Math.random()*300,tt,.02,'square',.03);}},
    beep(){const t=now();tone(1320,t,.1,'square',.08);tone(1760,t+.12,.16,'square',.08);},
    enhance(){const t=now();[0,.09,.18].forEach((d,i)=>tone(880+i*220,t+d,.08,'square',.07));tone(2640,t+.3,.4,'sine',.08,3520);noise(t+.3,.3,5000,.06,'highpass');},
    crunch(){const t=now();for(let i=0;i<5;i++)noise(t+i*.035,.06,1800+Math.random()*1200,.3,'bandpass',sfxBus,null,1.5);},
    noir(){const t=now();[[52,0],[55,.25],[58,.5],[57,1.05]].forEach(([m,d])=>{tone(mf(m),t+d,d>1?1.4:.3,'triangle',.18);tone(mf(m-12),t+d,d>1?1.4:.3,'sine',.12);});noise(t+1.05,1.2,6000,.06,'highpass');},
    faint(){const t=now();tone(700,t,.5,'triangle',.15,120);setTimeout(()=>{try{SFX.thud();}catch(e){}},420);},
    shimmer(){const t=now();[76,79,83,88,91].forEach((m,i)=>tone(mf(m),t+i*.06,.7,'sine',.08));noise(t,.9,8000,.05,'highpass');},
    static(){const t=now();noise(t,.7,2500,.18,'bandpass',sfxBus,null,.5,.02);},
    doki(){const t=now();[0,.22,.7,.92].forEach(d=>tone(70,t+d,.16,'sine',.5,45));tone(mf(84),t+.1,.6,'sine',.06);},
    gong(){const t=now();[1,2.76,5.4].forEach((h,i)=>tone(180*h,t,3.2-i*.8,'sine',.16/(i+1),180*h*.99,sfxBus,.01));},
    clunk(){const t=now();noise(t,.25,250,.5,'lowpass');tone(95,t,.3,'square',.15,55);noise(t+.32,.4,600,.2,'bandpass',sfxBus,null,2);},
    stamp(){const t=now();noise(t,.12,600,.5,'lowpass');tone(140,t,.12,'sine',.35,70);},
    shh(){const t=now();noise(t,1,3800,.22,'bandpass',sfxBus,null,1.4,.12);},
    bell(){const t=now();for(let i=0;i<14;i++){tone(1250,t+i*.08,.08,'triangle',.12);tone(1870,t+i*.08,.06,'sine',.05);}},
    rustle(){const t=now();for(let i=0;i<10;i++)noise(t+i*.06+Math.random()*.03,.1,2000+Math.random()*2500,.18,'bandpass',sfxBus,null,1.5);},
    gulp(){const t=now();tone(300,t,.12,'sine',.3,140);tone(240,t+.16,.14,'sine',.25,110);},
    dribble(){const t=now();tone(120,t,.12,'sine',.45,60);noise(t,.06,900,.2,'lowpass');},
    swish(){const t=now();noise(t,.45,3000,.22,'bandpass',sfxBus,1200,1.2,.05);},
    clank(){const t=now();tone(620,t,.5,'triangle',.18,600);tone(930,t,.35,'sine',.1);noise(t,.08,2000,.25,'bandpass',sfxBus,null,3);},
    squeak(){const t=now();tone(1900,t,.12,'sine',.12,2600);tone(2100,t+.15,.1,'sine',.1,2800);},
    snore(){const t=now();noise(t,.9,300,.25,'lowpass',sfxBus,null,1,.4);noise(t+1.1,.6,900,.08,'bandpass',sfxBus,null,2,.2);},
    radio(){const t=now();noise(t,.18,2200,.22,'bandpass',sfxBus,null,.7,.01);tone(1400,t+.18,.08,'square',.05);},
    clap(){const t=now();noise(t,.06,3500,.55,'highpass');tone(800,t,.05,'square',.15,300);},
    grind(){const t=now();noise(t,1.1,2600,.18,'bandpass',sfxBus,1800,4,.05);tone(420,t,1.1,'sawtooth',.03,380);},
    sniff(){const t=now();noise(t,.18,2400,.16,'bandpass',sfxBus,null,2,.04);noise(t+.28,.22,2000,.14,'bandpass',sfxBus,null,2,.04);},
    yogurt(){const t=now();[[72,.2],[76,.2],[79,.2],[84,.4],[83,.2],[79,.2],[81,.6]].reduce((tt,[m,d])=>{tone(mf(m),tt,d*.95,'triangle',.14);tone(mf(m-24),tt,d*.95,'sine',.1);return tt+d;},t);},
    buzzer(){const t=now();tone(220,t,.45,'sawtooth',.14);tone(223,t,.45,'square',.07);},
    wrong(){const t=now();tone(160,t,.7,'sawtooth',.16,90);tone(150,t,.7,'square',.06,85);},
    correct(){const t=now();[72,76,79,84].forEach((m,i)=>tone(mf(m),t+i*.08,.35,'square',.07));},
    cash(){const t=now();noise(t,.08,3000,.3,'bandpass',sfxBus,null,3);tone(mf(91),t+.1,.5,'triangle',.12);tone(mf(96),t+.18,.6,'triangle',.12);},
    whistle(){const t=now();const o=tone(2400,t,.7,'sine',.14);const c=ac(),l=c.createOscillator(),g=c.createGain();l.frequency.value=40;g.gain.value=120;l.connect(g).connect(o.frequency);l.start(t);l.stop(t+.7);},
    drumroll(){const t=now();for(let i=0;i<36;i++)noise(t+i*.045,.05,900,.12+i*.004,'bandpass',sfxBus,null,1.2);noise(t+1.7,.6,6000,.3,'highpass');tone(90,t+1.7,.4,'sine',.4,50);},
    snap(){const t=now();noise(t,.05,4000,.5,'highpass');tone(1600,t,.04,'square',.1,400);},
    sneeze(){const t=now();noise(t,.35,2200,.12,"bandpass",sfxBus,3200,2,.25);noise(t+.38,.18,5000,.35,"highpass");tone(300,t+.38,.12,"triangle",.15,140);},
    siren(){const t=now();for(let i=0;i<4;i++){tone(880,t+i*.36,.18,"square",.07,660);tone(660,t+i*.36+.18,.18,"square",.07,880);}},
    xylo(){const t=now();[72,76,79,84,88].forEach((n,i)=>tone(440*Math.pow(2,(n-69)/12),t+i*.07,.4,"sine",.18));},
    kids(){const t=now();noise(t,1.4,2400,.12,"bandpass",sfxBus,3000,1.2,.15);for(let i=0;i<10;i++)tone(700+Math.random()*700,t+Math.random()*.6,.5,"triangle",.03,1300+Math.random()*500);},
    unplug(){const t=now();tone(120,t,.08,"square",.12,60);noise(t+.02,.05,3000,.2,"highpass");},
    plug(){const t=now();noise(t,.04,3000,.2,"highpass");tone(60,t+.04,.25,"sawtooth",.08,58);},
    bigbell(){const t=now();for(let i=0;i<60;i++){tone(1180,t+i*.045,.05,"square",.06);tone(1760,t+i*.045,.04,"triangle",.05);}noise(t,2.7,3000,.05,"bandpass",sfxBus,null,4);},
    clue(){const t=now();[67,71,74,79].forEach((n,i)=>tone(440*Math.pow(2,(n-69)/12),t+i*.06,.5,"triangle",.1));noise(t,.5,7000,.05,"highpass");},
  };

  // ---- MUSIC: 16-step loops, original patterns ----
  const P = {
    bounce:{bpm:124, bass:[48,0,55,0,52,0,55,0,53,0,57,0,55,0,59,0], lead:[72,0,76,0,79,0,76,0,77,0,0,74,72,0,0,0], lw:'square', drums:'k.h.s.h.k.k.s.h.'},
    walk:{bpm:108, bass:[45,0,48,0,50,0,52,0,53,0,52,0,50,0,47,0], lead:[0,0,69,0,0,72,0,0,74,0,72,0,69,0,0,0], lw:'triangle', drums:'k...s..hk...s.h.'},
    tense:{bpm:96, bass:[40,0,40,0,40,0,41,0,40,0,40,0,43,0,41,0], lead:[64,0,0,65,0,0,64,0,0,0,63,0,64,0,0,0], lw:'sawtooth', drums:'k.......k...s...'},
    beat:{bpm:88, bass:[41,0,0,41,0,0,44,0,46,0,0,44,0,41,0,0], lead:[0,0,72,0,0,0,75,0,0,77,0,0,75,0,72,0], lw:'square', drums:'k.hhs.h.kkh.s.hh'},
    sneak:{bpm:100, bass:[45,0,0,0,48,0,0,0,47,0,0,0,44,0,0,0], lead:[57,0,60,0,0,0,59,0,57,0,0,56,0,0,0,0], lw:'triangle', drums:'..h...h...h...h.'},
    show:{bpm:132, bass:[43,0,43,50,0,50,48,0,45,0,45,52,0,52,47,0], lead:[79,0,79,0,81,0,79,0,76,0,0,0,74,76,79,0], lw:'square', drums:'k.hsk.hskkhsk.hs'},
    study:{bpm:92, bass:[48,0,0,0,53,0,0,0,50,0,0,0,55,0,0,0], lead:[0,0,72,74,0,0,76,0,0,0,74,72,0,0,71,0], lw:'triangle', drums:'k...h...k...h..h'},
    noir:{bpm:76, bass:[40,0,0,43,0,0,46,0,45,0,0,43,0,0,40,0], lead:[64,0,0,0,67,0,70,0,0,0,69,0,67,0,0,0], lw:'triangle', drums:'..h..h.h..h..h.h'},
    chip:{bpm:140, bass:[45,0,45,0,52,0,45,0,48,0,48,0,55,0,47,0], lead:[81,84,88,0,84,0,81,0,79,83,86,0,83,0,79,0], lw:'square', drums:'k.h.s.hhk.h.s.h.'},
    sunny:{bpm:116, bass:[48,0,52,0,55,0,52,0,53,0,57,0,60,0,57,0], lead:[76,0,79,0,84,0,0,83,81,0,79,0,76,0,74,0], lw:'triangle', drums:'k..hs..hk.hhs..h'},
    quiz:{bpm:128, bass:[43,0,43,0,46,0,48,0,43,0,43,0,50,0,48,0], lead:[67,0,70,0,74,0,72,70,67,0,0,0,65,67,0,0], lw:'square', drums:'k.hhs.hhk.hhs.hk'},
    hoops:{bpm:104, bass:[40,0,40,43,0,45,0,40,0,47,0,45,43,0,40,0], lead:[0,0,64,0,67,0,0,69,0,0,67,64,0,0,62,0], lw:'square', drums:'k.hsk.hsk.hsk.hs'},
    drone:{bpm:60, bass:[38,0,0,0,0,0,0,0,37,0,0,0,0,0,0,0], lead:[0,0,0,0,62,0,0,0,0,0,0,0,61,0,0,0], lw:'triangle', drums:'h...h...h...h...'},
    skate:{bpm:150, bass:[40,40,0,40,43,0,45,0,40,40,0,40,47,0,45,43], lead:[0,0,76,0,0,74,0,72,0,0,76,0,79,0,0,0], lw:'sawtooth', drums:'k.s.k.s.kks.k.ss'},
    sunset:{bpm:84, bass:[45,0,0,0,52,0,0,0,50,0,0,0,48,0,0,0], lead:[69,0,72,0,76,0,0,0,74,0,72,0,71,0,0,0], lw:'sine', drums:'k...h.h.k...h..h'},
    case:{bpm:96, bass:[40,0,43,0,45,0,46,0,47,0,46,0,45,0,43,0], lead:[0,0,0,0,71,0,0,70,0,0,67,0,0,0,0,0], lw:"triangle", drums:"..h.s.h...h.s.hh"},
    pod:{bpm:82, bass:[41,0,0,0,45,0,0,0,38,0,0,0,43,0,0,0], lead:[72,0,0,77,0,0,76,0,74,0,0,72,0,0,69,0], lw:"sine", drums:"k..hs.h.k.k.s..h"},
    tiny:{bpm:120, bass:[48,0,55,0,48,0,55,0,53,0,57,0,55,0,59,0], lead:[84,0,88,0,91,0,88,0,89,0,86,0,84,0,0,0], lw:"sine", drums:"k...h...k...h.h."},
    finale:{bpm:118, bass:[43,0,50,0,48,0,50,0,45,0,52,0,50,0,47,0], lead:[67,0,71,74,0,74,72,71,69,0,72,0,71,69,67,0], lw:"square", drums:"k.h.s.h.k.k.s.hs"},
    summer:{bpm:126, bass:[48,0,48,55,0,55,53,0,50,0,50,57,0,57,55,0], lead:[76,0,79,0,84,0,83,81,79,0,76,0,77,79,0,0], lw:"triangle", drums:"k.hsk.hsk.hsk.hs"},
    hush:{bpm:70, bass:[45,0,0,0,0,0,0,0,41,0,0,0,0,0,0,0], lead:[0,0,69,0,0,72,0,0,0,0,71,0,0,67,0,0], lw:'sine', drums:'................'},
  };
  let seq=null, cur=null, step=0, nextT=0, muted=false;
  function drum(ch,t){ if(ch==='k'){tone(150,t,.18,'sine',.5,45,musicBus);} else if(ch==='s'){noise(t,.14,1800,.22,'bandpass',musicBus,null,.8);tone(200,t,.08,'triangle',.12,120,musicBus);} else if(ch==='h'){noise(t,.035,8000,.08,'highpass',musicBus);} }
  function tick(){ const c=ac(); const p=P[cur]; if(!p) return; const sd=60/p.bpm/4;
    while(nextT<c.currentTime+.12){ const i=step%16;
      if(!muted){ if(p.bass[i]) tone(mf(p.bass[i]),nextT,sd*1.8,'triangle',.2,null,musicBus);
        if(p.lead[i]) tone(mf(p.lead[i]),nextT,sd*1.6,p.lw,p.lw==='sawtooth'?.035:.05,null,musicBus);
        if(p.drums[i]&&p.drums[i]!=='.') drum(p.drums[i],nextT);
        if(i===0&&step%32===0&&p.lead) tone(mf(p.bass[0]+24),nextT,sd*8,'sine',.03,null,musicBus,.2); }
      nextT+=sd; step++; } }
  function music(name){ ac(); if(name===cur&&seq) return; stopMusic(); cur=name; if(!state.music||!P[name]) return; step=0; nextT=ctx.currentTime+.1; seq=setInterval(tick,30); }
  function stopMusic(){ if(seq) clearInterval(seq); seq=null; }
  function pauseMusic(){ stopMusic(); }
  function resumeMusic(){ if(cur&&state.music&&!seq){ nextT=ac().currentTime+.1; seq=setInterval(tick,30);} }
  function duck(on){ if(!ctx) return; muted=on; musicBus.gain.setTargetAtTime(on?0:.55,ctx.currentTime,.05); }

  // ---- BABBLE: gibberish syllables per character ----
  const VOX={N:[200,'square',1],L:[330,'square',1.25],C:[210,'sawtooth',1.35],J:[260,'triangle',1.1],F:[240,'triangle',.95],D:[170,'sawtooth',1.4],R:[230,'square',1.15],M:[160,'triangle',.9],Z:[95,'sine',.55],S:[290,'square',1.15],A:[175,'sawtooth',.85],B:[420,'square',1.3],P:[120,'sawtooth',1],T:[360,'square',1.45],G:[380,'triangle',1],K:[130,'triangle',.85],W:[250,'square',1.05],I:[400,'triangle',1],Q:[370,'square',1.4],U:[350,'triangle',1.15],E:[150,'triangle',.9],O:[230,'sine',1.05],PA:[130,'square',.85]};
  function babble(id,text,mood){
    if(!state.babble) return; const v=VOX[id]; if(!v) return; const c=ac(); let t=c.currentTime+.05;
    const syl=Math.min(40,Math.max(2,Math.round(text.replace(/[^a-zA-ZÀ-ž]/g,'').length/2.6)));
    let [base,wave,speed]=v; let vol=.07;
    if(mood==='a'){vol=.1;speed*=1.2;} if(mood==='o'){base*=1.25;} if(mood==='sad'){base*=.85;speed*=.8;} if(mood==='h'||mood==='l'){base*=1.1;}
    if(/[A-Z]{4,}/.test(text)&&text===text.toUpperCase()){vol=.11;base*=1.1;}
    const sd=.085/speed;
    for(let i=0;i<syl;i++){ if(/[,.]/.test(text[Math.floor(i/syl*text.length)])) t+=sd*.8;
      const f=base*(1+(Math.random()-.5)*.35)*(i===syl-1&&/\?$/.test(text)?1.35:1);
      const o=c.createOscillator(),flt=c.createBiquadFilter(),g=c.createGain();o.type=wave;o.frequency.setValueAtTime(f,t);o.frequency.linearRampToValueAtTime(f*(.9+Math.random()*.2),t+sd);
      flt.type='bandpass';flt.frequency.value=800+Math.random()*1400;flt.Q.value=1.2;
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.01);g.gain.exponentialRampToValueAtTime(.001,t+sd*.95);
      o.connect(flt).connect(g).connect(babBus);o.start(t);o.stop(t+sd);t+=sd*(1+Math.random()*.25); }
    return t-c.currentTime;
  }
  function hush(){ if(ctx) newBabBus(); }
  function sfx(n,...a){ if(!state.sfx||!SFX[n]) return; try{SFX[n](...a);}catch(e){} }
  return {ac,sfx,music,stopMusic,pauseMusic,resumeMusic,duck,babble,hush,state};
})();
