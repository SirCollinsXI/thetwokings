/* The timed challenge is independent of the original coastal save. */
(() => {
  'use strict';
  const page=$('balance'), canvas=$('rideCanvas'), ctx=canvas.getContext('2d',{alpha:false});
  const bar=page.querySelector('.needle'),strain=page.querySelector('.danger i');
  const course=Array.from(page.querySelectorAll('.course i'));
  const less=matchMedia('(prefers-reduced-motion: reduce)');
  const choice=$('riderChoice'), lang=$('rideLang');
  const params=new URLSearchParams(location.search);
  let film=null, motion=null, shared=false, mutedFilm=false;
  let simple=Trail.read('simple')==='1',sound=Trail.read('sound')==='1';
  const audio=RideSounds;
  function enableAudio(){
    if(sound&&!audio.unlock()){
      sound=false;set('rideHint',words.unavailable);
    }
  }
  function cue(name){
    if(sound&&!mutedFilm)audio.cue(name,ride.kind);
  }
  function settings(){
    page.dataset.simple=String(simple);
    for(const [id,value,list] of [['soundRide',sound,words.sound],['simpleRide',simple,words.simple]]){
      $(id).setAttribute('aria-pressed',String(value));set(id,list[Number(value)]);
    }
  }
  const sensor=new RideSensor(transitionSensor);
  let state='setup', words, ride, tilt=false, countdown=0, frameId=0, last=0;
  let clock=0, lastDraw=0, press=0, heldKey=0, heldPointer=null;
  const set=(id,txt)=>{if($(id).textContent!==txt)$(id).textContent=txt;};
  const show=(id,b)=>{$(id).hidden=!b;};
  const changeLang=v=>{
    lang.value=Object.hasOwn(saddleWords,v)?v:'de';
    $('lang').value=lang.value;
    words=saddleWords[lang.value];
    render();
  };
  function address(open) {
    const url=new URL(location.href);
    if(open) url.searchParams.set('balance','1');else url.searchParams.delete('balance');
    url.searchParams.set('lang',lang.value);
    if(!open||!shared)url.searchParams.delete('clip');
    try{history.replaceState(null,'',url);}catch{}
  }
  function newRide(zone=0) {
    if(shared){shared=false;address(true);}
    film=null;motion=RiderMotion.make();mutedFilm=false;page.dataset.plonk='0';
    ride=Saddle.make(choice.value,zone,zone?ride.marks:[],Trail.trust(choice.value));
    stateTo('setup');
  }
  function stateTo(next) {
    state=next;
    page.dataset.state=next;
    if(next!=='run') release();
    if(['pause','setup','denied','missing','lost'].includes(next))audio.stop();
    if(['pause','fail','won','setup','denied','missing','lost','fall','replay'].includes(next)){
      sensor.stop();tilt=false;
    }
    const setup=next==='setup',pause=next==='pause',run=next==='run', result=next==='won'||next==='fail';
    const blocked=['lost','denied','missing'].includes(next);
    const scene=next==='replay'||next==='fall';
    show('choiceRow',setup);
    show('rideSettings',setup||pause||next==='fail');
    show('replayRide',next==='fail');show('shareRide',next==='fail');
    show('clipUrl',false);show('skipRide',scene);
    show('pauseRide',run||next==='countdown');
    show('rideLang',!run&&next!=='countdown');
    show('ridePads',run);
    show('balanceBar',!simple&&(run||pause||next==='countdown'));
    show('countRide',next==='countdown');
    show('startActions',!run&&next!=='countdown');
    show('byTouch',!pause&&!result&&!scene);
    show('byTilt',setup||pause||blocked);
    show('resumeTouch',pause);
    show('againRide',pause||result);
    show('retryZone',next==='fail'&&!shared&&ride.zone>0);
    show('zeroRide',run&&tilt);
    show('ridePrivacy',setup||blocked);
    if(next==='countdown')countdown=2.2;
    labels();
    paint();
    last=0;
  }
  function labels(){
    const t=words;
    document.title=t.title+' · Dino-Ritt';
    page.querySelectorAll('[data-r]').forEach(n=>n.textContent=t[n.dataset.r]);
    for(const o of choice.options)o.textContent=t[o.value];
    $('pauseRide').setAttribute('aria-label',t.pause);
    $('rideDev').href='/entwicklung/?lang='+lang.value+'#dino-ritt';
    settings();
    set('rideTrait',t.traits[choice.selectedIndex]+' · ≈ '+ride.p.seconds+' '+t.seconds);
    set('trustRide',t.trust+'  '+ride.trust+' %');$('bondMeter').value=ride.trust;
    set('bondHint',ride.trust===100?t.full:t.care);
    set('againRide',state==='pause'?t.restart:t.again);
    if(state!=='run'){
      set('rideHeading',t[state][0]);
      set('rideHint',state==='won'&&ride.marks.every(x=>x>=.6)?t.perfect:t[state][1]);
    }
    canvas.setAttribute('aria-label',t[ride.kind]+' · '+t.zones[ride.zone]);
    hud();
  }
  function transitionSensor(signal){
    if(page.hidden)return;
    if(signal==='ready')stateTo('countdown');
    else stateTo(signal);
  }
  function startTouch(){
    enableAudio();sensor.stop();tilt=false;stateTo('countdown');
  }
  function pause(){
    if(!page.hidden&&['countdown','run','calibrate','asking'].includes(state))stateTo('pause');
  }
  function launch(key){
    const clip=Trail.unpack(key);shared=!!clip;
    stop(); // release any held direction from the classic ride
    choice.value=clip?clip.kind:$('animal').value;
    changeLang($('lang').value);
    $('rideClassic').hidden=true;page.hidden=false;
    address(true);
    clock=0;
    if(clip){
      ride=Saddle.make(clip.kind,Math.min(2,Math.floor(clip.progress*3)));motion=RiderMotion.make();
      playFilm(key,true,true);
    }else newRide();
    window.scrollTo(0,0);
    cancelAnimationFrame(frameId);
    frameId=requestAnimationFrame(loop);
  }
  function close(){
    cancelAnimationFrame(frameId);sensor.stop();release();audio.stop();
    page.hidden=true;$('rideClassic').hidden=false;
    address(false);document.title=copy[lang.value].title+' · Dino-Ritt';
    render();window.scrollTo(0,0);
  }
  function hud(){
    const x=ride,t=words;
    const mark=x.marks.reduce((n,a)=>n+(a>=.6),0);
    const progress=x.time/x.p.seconds;
    set('rideHearts','♥'.repeat(x.hearts)+'♡'.repeat(3-x.hearts));
    set('rideZone','0'+(x.zone+1)+'  /  '+t.zones[x.zone]);
    set('rideProgress',state==='won'?Math.round(100*x.marks.reduce((a,b)=>a+b)/3)+' % '+t.steady:
      t.course+' '+(x.zone+1)+' / 3  ·  '+Math.ceil(Math.max(0,x.p.seconds-x.time))+' '+t.seconds);
    set('rideScore','♛  '+mark+' / 3');
    course.forEach((v,i)=>v.style.setProperty('--p',Math.min(100,Math.max(0,(progress*3-i)*100)).toFixed(2)+'%'));
    if(state==='countdown')set('countRide',String(Math.ceil(countdown)));
    page.dataset.lean=x.balance.toFixed(3);
    page.dataset.grip=x.hanging?'slip':x.recover>0?'recover':'steady';
    bar.style.left=(50+Math.max(-1,Math.min(1,x.balance))*50)+'%';
    strain.style.transform='scaleX('+x.strain.toFixed(3)+')';
    set('rideWind',Math.abs(x.wind)<.1?t.calm:t.wind+(x.wind>0?'  →→':'  ←←'));
    if(state==='run'){
      const input=press||heldKey||(tilt?sensor.value:0);
      const dir=x.wind*.88+x.balance*.3;
      const push=Math.abs(x.wind)>.22&&Math.abs(x.wind+input)>.38;
      set('rideHeading',x.hanging?(x.side>0?t.pushLeft:t.pushRight):x.recover>0?(x.caught&&x.assist>.32?t.dinoSave:t.save):push?(dir>0?t.pushLeft:t.pushRight):
        Math.abs(x.wind)<.22&&Math.abs(input)>.33?t.relax:x.strain>.38?t.slip:t.middle);
      set('rideHint',x.hanging?t.hold+' '+t.hand:tilt?t.phone:t.finger);
    }
  }
  function paint(){Stage.frame(ctx,ride,clock,motion,film,less.matches);}
  function playFilm(key,slow,silent=false){
    film=Stage.capture(key);
    mutedFilm=silent;
    page.dataset.plonk='0';
    stateTo(slow?'replay':'fall');
    cue('fall');
  }
  function finishFilm(){
    Acrobat.step(film.rig,3.8);page.dataset.plonk='1';
    stateTo('fail');
  }
  function advanceFilm(dt){
    if(document.hidden)return;
    const r=film.rig, landed=r.landed, hit=r.hit;
    Acrobat.step(r,dt*(state==='replay' ? .5 : 1));
    if(!landed&&r.landed)cue('land');
    if(!hit&&r.hit){cue('coconut');page.dataset.plonk='1';}
    if(r.time>=3.8)finishFilm();
    else paint();
  }
  async function shareReplay(){
    const url=new URL(location.pathname,location.origin);
    url.searchParams.set('balance','1');url.searchParams.set('lang',lang.value);
    url.searchParams.set('clip',film.key);
    const item={title:words.title+' · Dino-Ritt',url:url.href};
    try{
      if(navigator.share&&(!navigator.canShare||navigator.canShare(item))){
        await navigator.share(item);return;
      }
    }catch(error){if(error.name==='AbortError')return;}
    try{
      await navigator.clipboard.writeText(url.href);
      if(state==='fail')set('rideHint',words.copied);
    }catch{
      if(state!=='fail')return;
      $('clipUrl').value=url.href;show('clipUrl',true);$('clipUrl').select();
    }
  }
  function advanceRide(dt){
    const m=ride,zone=m.zone,saves=m.rescues;
    Saddle.step(m,press||heldKey||(tilt?sensor.value:0),dt);
    const {air,event}=m.ground;
    RiderMotion.step(motion,dt,m.phase,m.balance,m.wind,{slip:m.slip,side:m.side,recover:m.recover,assist:m.assist,air});
    if(m.status==='fail'){playFilm(Trail.pack(m),false);return;}
    if(sound)audio.update({kind:m.kind,phase:m.phase,wind:m.wind,slip:m.slip,zone:m.zone,air,event,assist:m.assist});
    if(saves!==m.rescues)cue('rescue');
    if(zone!==m.zone||m.status==='won'){
      Trail.reward(m.kind,m.status==='won'?5:2);
      m.trust=Trail.trust(m.kind);
      if(m.status==='won'){cue('win');stateTo('won');}
      else labels();
    }
  }
  function loop(now){
    if(page.hidden)return;
    frameId=requestAnimationFrame(loop);
    const dt=last?Math.min(.1,(now-last)/1000):0;
    last=now;
    if(state==='countdown'){
      countdown-=dt;
      if(countdown<=0) stateTo('run');
    }else if(state==='run')advanceRide(dt);
    else if(state==='fall'||state==='replay')advanceFilm(dt);
    if(state==='run'||state==='countdown'||state==='setup'){
      clock+=dt;
      if(now-lastDraw>=(state==='run'?15:66)){
        if(state!=='setup')hud();
        if(state==='run'||!less.matches)paint();
        lastDraw=now;
      }
    }
  }
  function release(){
    press=0;heldKey=0;heldPointer=null;
    for(const b of [$('leftRide'),$('rightRide')])b.setAttribute('aria-pressed','false');
  }
  for(const [id,n] of [['leftRide',-1],['rightRide',1]]){
    const pad=$(id);
    pad.onpointerdown=e=>{
      if(state!=='run'||heldPointer!==null||e.button!==0)return;
      e.preventDefault();heldPointer=e.pointerId;press=n;
      pad.setPointerCapture(e.pointerId);pad.setAttribute('aria-pressed','true');
    };
    pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{
      if(e.pointerId===heldPointer)release();
    };
    pad.oncontextmenu=e=>e.preventDefault();
    pad.onkeydown=e=>{if([' ','Enter'].includes(e.key))heldKey=n;};
    pad.onkeyup=pad.onblur=()=>{heldKey=0;};
  }
  addEventListener('keydown',e=>{
    if(page.hidden||e.target.tagName==='SELECT'||e.metaKey||e.altKey||e.ctrlKey)return;
    if(e.key==='Escape'){pause();return;}
    if(state!=='run')return;
    const n=({a:-1,d:1,arrowleft:-1,arrowright:1})[e.key.toLowerCase()];
    if(n){e.preventDefault();heldKey=n;}
  });
  addEventListener('keyup',e=>{if(['a','d','arrowleft','arrowright'].includes(e.key.toLowerCase()))heldKey=0;});
  addEventListener('blur',()=>{if(state!=='asking')pause();});
  addEventListener('pagehide',pause);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
  $('pauseRide').onclick=pause;
  $('byTilt').onclick=()=>{tilt=true;sensor.start();enableAudio();};
  $('soundRide').onclick=()=>{
    sound=!sound;
    if(sound)enableAudio();else audio.stop();
    Trail.save('sound',Number(sound));settings();
  };
  $('simpleRide').onclick=()=>{
    simple=!simple;Trail.save('simple',Number(simple));
    show('balanceBar',!simple&&state==='pause');settings();
  };
  $('shareRide').onclick=shareReplay;
  $('replayRide').onclick=()=>{enableAudio();playFilm(film.key,true);};
  $('skipRide').onclick=()=>{audio.stop();finishFilm();};
  $('zeroRide').onclick=()=>sensor.zero();
  $('byTouch').onclick=$('resumeTouch').onclick=startTouch;
  $('exitRide').onclick=close;
  $('openBalance').onclick=()=>launch();
  $('againRide').onclick=()=>newRide();
  $('retryZone').onclick=()=>{newRide(ride.zone);stateTo('pause');};
  choice.onchange=()=>newRide();
  lang.onchange=()=>{changeLang(lang.value);address(true);labels();};
  changeLang(params.get('lang')||'de');
  if(params.get('balance')==='1')launch(params.get('clip'));
})();
