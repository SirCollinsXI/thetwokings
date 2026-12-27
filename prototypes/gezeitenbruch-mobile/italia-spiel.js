'use strict';
(() => {
  const $=id=>document.getElementById(id);
  const lang=Reise.lang(),speedrun=Reise.speed();
  const t=(de,en,zh)=>lang==='en'?en:lang==='zh'?zh:de;
  document.documentElement.lang=lang;
  const title=t('Post für Fermo','Mail for Fermo','送往费尔莫的包裹');
  $('title').textContent=title;
  document.title=title+' · Gezeitenbruch';
  $('home').textContent=t('Hauptmenü','Main menu','主菜单');
  $('gas').textContent=t('Gas','Gas','油门');
  $('brake').textContent=t('Bremse','Brake','刹车');
  $('hint').textContent=t('↑ ↓ Spur wechseln · → Gas · ← Bremse','↑ ↓ Change lane · → Gas · ← Brake','↑ ↓ 变道 · → 油门 · ← 刹车');
  for(const [id,label] of Object.entries({
    up:t('Eine Spur nach oben','One lane up','向上变道'),
    down:t('Eine Spur nach unten','One lane down','向下变道'),
    pause:t('Pause','Pause','暂停'),sound:t('Motor und Signale','Engine and signals','引擎和提示音'),
    view:t('Wohnmobil nach Fermo. Nach oben oder unten wischen, um die Spur zu wechseln.','Camper to Fermo. Swipe up or down to switch lanes.','开房车前往费尔莫，上下滑动切换车道。')
  }))$(id).setAttribute('aria-label',label);

  const places=[
    [0,'A22','Brennero'],[610,'A22','Bolzano'],[1480,'A22','Trento'],[2220,'A22','Verona'],
    [3150,'A22','Modena'],[3670,'A1','Bologna'],[4560,'A14','Cesena'],[5070,'SS16','Cesenatico'],
    [5910,'A14','Rimini'],[6790,'A14','Ancona'],[7370,'SS16','Lido di Fermo'],[8170,'FM','Fermo']
  ];
  const length=8760,dt=1/120;
  const stops=[
    {x:980,lane:0,name:'Camping Moosbauer'},
    {x:2670,lane:2,name:'Verona City Camping'},
    {x:4070,lane:1,name:'Bologna Easy Camping Village'},
    {x:5480,lane:0,name:'Cesenatico Camping Village'},
    {x:7790,lane:2,name:'Camping 4 Cerchi'}
  ];
  const works=[
    [370,1],[710,2],[1250,0],[1490,2],[1690,1],[2000,0],[2000,1],[2270,2],[2480,1],
    [2950,2],[3170,0],[3410,1],[3410,2],[3710,0],[3890,2],[4310,1],[4500,0],[4700,1],[4700,2],
    [4920,0],[5170,2],[5320,1],[5680,0],[5920,1],[6140,2],[6140,1],[6410,0],[6660,2],
    [6890,1],[7150,0],[7150,2],[7410,1],[7580,0],[8000,2],[8260,1],[8260,2],[8510,0]
  ].map(([x,lane])=>({x,lane}));
  const objects=stops.concat(works).sort((a,b)=>a.x-b.x);
  for(const stop of stops){
    const dot=document.createElement('span');
    dot.className='dot';dot.style.left=100*stop.x/length+'%';
    $('track').append(dot);stop.dot=dot;
  }
  const art=italiaArt($('view'),stops,length);
  const recordKey=speedrun?'gb.best.1.italia':'gb.italia.1.story';
  let pb=0;
  try {const n=Number(localStorage.getItem(recordKey));if(n>0&&Number.isFinite(n))pb=n}catch{}
  const clock=seconds=>{
    const f=Math.floor(seconds*100);
    return [Math.floor(f/6000),Math.floor(f/100)%60,f%100].map(v=>String(v).padStart(2,'0')).join(':').replace(/:(\d\d)$/,'.$1');
  };
  const count=n=>t(n+'/5 Marken',n+'/5 stamps',n+'/5 枚邮票');
  const held=new Set(),pointers=new Map();
  let s,paused=false,previous=null,lag=0,dirty=true,lastHUD=-1;
  let pad=null,oldUp=false,oldDown=false,oldStart=false,oldA=false;
  let audio,engine,gain,enabled=false;
  function setAudio(){
    if(!audio){
      const AC=window.AudioContext||window.webkitAudioContext;
      if(!AC)return;
      audio=new AC();engine=audio.createOscillator();gain=audio.createGain();
      engine.type='triangle';engine.frequency.value=44;gain.gain.value=0;
      engine.connect(gain);gain.connect(audio.destination);engine.start();
    }
    enabled=!enabled;
    if(enabled)audio.resume().catch(()=>{});
    $('sound').setAttribute('aria-pressed',String(enabled));
    $('waves').setAttribute('d',enabled?'M16 8q4 4 0 8m3-11q7 7 0 14':'M16 9l6 6m-6 0 6-6');
    updateAudio();
  }
  function updateAudio(){
    if(!audio)return;
    const running=enabled&&s.phase==='play'&&!paused&&s.v>0;
    engine.frequency.setTargetAtTime(36+s.v*.58,audio.currentTime,.075);
    gain.gain.setTargetAtTime(running ? .048 : 0,audio.currentTime,.035);
  }
  function signal(hz,end){
    if(!enabled)return;
    const o=audio.createOscillator(),amp=audio.createGain(),now=audio.currentTime;
    o.frequency.value=hz;o.frequency.exponentialRampToValueAtTime(end,now+.12);
    amp.gain.value=.08;amp.gain.exponentialRampToValueAtTime(.001,now+.25);
    o.connect(amp);amp.connect(audio.destination);o.start();o.stop(now+.26);
  }
  function clear(){
    held.clear();pointers.clear();pad=null;
    for(const id of ['up','down','gas','brake'])$(id).classList.remove('pressed');
  }
  function toast(msg,seconds){
    $('toast').textContent=msg;$('toast').hidden=!msg;s.toast=seconds;
  }
  function show(phase){
    clear();s.phase=phase;dirty=true;toast('',0);
    const ride=phase==='play',finish=phase==='finish';
    $('post').hidden=ride;$('controls').hidden=!ride;$('dial').hidden=!ride;
    $('home').hidden=!finish;$('finishNav').hidden=!finish;
    $('trip').classList.toggle('finished',finish);
    $('label').textContent=finish?('Fermo · '+count(s.stamps)):'Brennero → Fermo';
    $('headline').textContent=finish?
      t('Paket zugestellt!','Parcel delivered!','包裹已送达！'):
      t('„Horst, klapp die Karte auf!“','“Horst, unfold that map!”','“霍斯特，打开地图！”');
    $('story').textContent=finish?
      t('Elke und Horst übergeben das Paket auf der Piazza del Popolo in Fermo, Ansbachs Partnerstadt.',
        'Elke and Horst deliver the parcel on Piazza del Popolo in Fermo, Ansbach’s twin town.',
        '埃尔克和霍斯特在安斯巴赫的友好城市费尔莫的人民广场交付了包裹。'):
      t('Im Tal übernehmen Elke und Horst „Borsti“ aus Neuendettelsau das Paket. Halte Gas, wechsle mit ↑ ↓ die Spur und umfahre Baustellen. Fünf Campingplätze, fünf goldene Briefmarken für einen Temposchub.',
        'Elke and Horst “Borsti” from Neuendettelsau collect the parcel in the valley. Hold Gas and use ↑ ↓ to avoid roadworks. Pick up a golden stamp at each of five campsites for a speed boost.',
        '来自诺因德特尔绍的埃尔克和霍斯特（昵称“博尔斯蒂”）在山谷里接过包裹。按住油门，用 ↑ ↓ 变道避开施工路障。沿途五个露营地各有一枚金色邮票，可用来加速。');
    $('action').textContent=finish?t('Nochmal','Again','再来一次'):t('Losfahren →','Set off →','出发 →');
    $('record').textContent=pb?('★ '+clock(pb)):speedrun?t('Speedrun','Speedrun','竞速'):t('Reise','Story','故事');
    if(ride)toast(t('Gas halten · ↑ ↓ Spur','Hold Gas · ↑ ↓ lanes','按住油门 · ↑ ↓ 变道'),2.6);
    updateAudio();resize();
  }
  function reset(intro=false){
    s={phase:'play',x:0,v:0,lane:1,goal:1,boost:0,stamps:0,started:false,
       ticks:0,elapsed:0,braking:false,slow:0,place:0,toast:0};
    for(const ob of objects){ob.done=false;if(ob.dot)ob.dot.className='dot'}
    previous=null;lag=0;lastHUD=-1;
    show(intro?'intro':'play');
  }
  function finish(){
    s.x=length;s.v=0;
    if(!pb||s.elapsed<pb){
      pb=s.elapsed;
      if(!speedrun)try{localStorage.setItem(recordKey,String(pb))}catch{}
    }
    show('finish');signal(600,1500);Reise.complete('italia',s.elapsed);
  }
  function lane(dir){
    if(paused||s.phase!=='play')return;
    s.goal=Math.max(0,Math.min(2,s.goal+dir));
    dirty=true;
  }
  function step(gas,brake){
    if(!s.started){if(gas<.05)return;s.started=true}
    s.elapsed=++s.ticks*dt;
    s.braking=brake>0;s.boost=Math.max(0,s.boost-dt);s.slow=Math.max(0,s.slow-dt);
    if(s.toast>0&&(s.toast-=dt)<=0)$('toast').hidden=true;
    const limit=s.slow>0?32:s.boost>0?122:102;
    const accel=brake>0?-105*brake:gas>0?42*gas-8*s.v/100:-17;
    s.v=Math.max(0,Math.min(s.v>limit?s.v-50*dt:limit,s.v+accel*dt));
    s.lane+=Math.sign(s.goal-s.lane)*Math.min(Math.abs(s.goal-s.lane),dt*3.4);
    s.x+=s.v*dt;
    if(s.place+1<places.length&&s.x>=places[s.place+1][0])s.place++;
    for(const ob of objects){
      const d=ob.x-s.x;
      if(d>43)break;
      if(ob.done)continue;
      if(d< -20) {
        ob.done=true;if(ob.dot)ob.dot.className='dot missed';
      }else if(Math.abs(s.lane-ob.lane)<.47){
        ob.done=true;
        if(ob.name){
          s.stamps++;ob.dot.className='dot got';s.boost=4;
          toast(t('Briefmarke! · Turbo','Stamp! · Boost','获得邮票！加速'),1.8);
          signal(540,1250);
        }else{
          s.slow=1.3;s.boost=0;s.v=Math.min(22,s.v);
          toast(t('Baustelle · Gedrosselt','Roadworks · Slow','施工减速'),1.3);signal(155,50);
        }
      }
    }
    if(s.x>=length)finish();
  }
  function put(id,txt){if($(id).textContent!==txt)$(id).textContent=txt}
  function hud(){
    const [,road,town]=places[s.place];
    put('route',road);put('town',town);
    // Avoid relaying out the header 20 times a second during the drive.
    // Keep the underlying tick count and show hundredths at rest and at the finish.
    const moving=s.phase==='play'&&s.started&&!paused&&s.v>0;
    const compact=moving&&(!speedrun||Reise.quality()<2);
    put('timer',compact?clock(s.elapsed).slice(0,5):clock(s.elapsed));
    put('speed',String(Math.round(s.v)));
    put('count',count(s.stamps));
    $('distance').style.transform='scaleX('+s.x/length+')';
    put('destination','→ Fermo · '+Math.floor(100*s.x/length)+'%');
    updateAudio();
  }
  function resize(){art.resize();art.draw(s,objects);hud();dirty=false}
  function pause(){if(!Reise.active())Reise.open()}
  function loseFocus(){clear();if(s.phase==='play')pause()}
  $('pause').onclick=pause;
  $('sound').onclick=setAudio;
  $('home').onclick=()=>Reise.go('home');
  $('action').onclick=()=>reset();
  for(const id of ['up','down','gas','brake']){
    const el=$(id);
    el.addEventListener('pointerdown',e=>{
      if(paused||s.phase!=='play')return;
      e.preventDefault();el.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId,id);el.classList.add('pressed');
      if(id==='up'||id==='down')lane(id==='up'?-1:1);
    });
    function release(e){
      pointers.delete(e.pointerId);
      if(!hasTouch(id))el.classList.remove('pressed');
    }
    for(const name of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(name,release);
    el.oncontextmenu=e=>e.preventDefault();
  }
  function hasTouch(id){for(const key of pointers.values())if(key===id)return true;return false}
  let swipe;
  $('view').onpointerdown=e=>{if(s.phase!=='play')return;swipe={y:e.clientY,id:e.pointerId};$('view').setPointerCapture(e.pointerId)};
  $('view').onpointermove=e=>{
    if(swipe?.id!==e.pointerId||Math.abs(e.clientY-swipe.y)<36)return;
    lane(Math.sign(e.clientY-swipe.y));swipe.y=e.clientY;
  };
  $('view').onlostpointercapture=()=>{swipe=null};
  const keyMap={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowRight:'gas',KeyD:'gas',
    Space:'gas',ArrowLeft:'brake',KeyA:'brake'};
  window.addEventListener('keydown',e=>{
    if(e.defaultPrevented||Reise.active()||e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.code==='Escape'||e.code==='KeyP'){if(!e.repeat)pause();e.preventDefault();return}
    if(e.target instanceof HTMLButtonElement&&['Space','Enter'].includes(e.code))return;
    if(s.phase!=='play'){
      if(!e.repeat&&['Enter','Space'].includes(e.code)){reset();e.preventDefault()}
      return;
    }
    const key=keyMap[e.code];if(!key)return;
    e.preventDefault();if(e.repeat)return;
    held.add(e.code);if(key==='up'||key==='down')lane(key==='up'?-1:1);
  });
  window.addEventListener('keyup',e=>held.delete(e.code));
  window.addEventListener('blur',loseFocus);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)loseFocus()});
  window.addEventListener('pagehide',loseFocus);
  function gamepad(){
    const pads=navigator.getGamepads?.();
    pad=null;
    if(pads)for(const p of pads)if(p?.connected){pad=p;break}
    const up=!!(pad&&(pad.axes[1]<-.55||pad.buttons[12]?.pressed)),
      down=!!(pad&&(pad.axes[1]>.55||pad.buttons[13]?.pressed)),
      start=!!pad?.buttons[9]?.pressed,a=!!pad?.buttons[0]?.pressed;
    if(!paused&&!Reise.active()){
      if(start&&!oldStart)pause();
      else if(s.phase!=='play'){if(a&&!oldA)reset()}
      else if(up&&!oldUp)lane(-1);
      else if(down&&!oldDown)lane(1);
    }
    oldStart=start;oldUp=up;oldDown=down;oldA=a;
  }
  function frame(ts){
    const paint=Reise.frame(ts);
    gamepad();
    if(!paused&&s.phase==='play'){
      const elapsed=previous==null?0:Math.min(.25,Math.max(0,(ts-previous)/1000));
      previous=ts;lag+=elapsed;
      const gas=held.has('ArrowRight')||held.has('KeyD')||held.has('Space')||hasTouch('gas')||pad?.buttons[0]?.pressed?1:pad?.buttons[7]?.value||0;
      const brake=held.has('ArrowLeft')||held.has('KeyA')||hasTouch('brake')||pad?.buttons[1]?.pressed?1:pad?.buttons[6]?.value||0;
      while(lag>=dt&&s.phase==='play'){step(gas,brake);lag-=dt}
      dirty=dirty||s.started;
      if(paint&&dirty){
        art.draw(s,objects);dirty=false;
        if(ts-lastHUD>=(Reise.quality()===0?100:50)||lastHUD<0){hud();lastHUD=ts}
      }
    }
    requestAnimationFrame(frame);
  }
  Reise.init({
    id:'italia',
    pause(){paused=true;clear();hud()},
    resume(){paused=false;previous=null;dirty=true;updateAudio()},
    restart(){paused=false;reset()}
  });
  for(const id of ['journeyCast','couriers']){
    $(id)?.addEventListener('load',()=>{if(s.phase!=='play')resize()},{once:true})
  }
  reset(!speedrun);
  new ResizeObserver(resize).observe($('screen'));
  requestAnimationFrame(frame);
})();
