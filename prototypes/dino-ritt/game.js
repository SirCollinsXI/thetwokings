/* Sattelfest. All game state, records and controls stay in this browser. */
(() => {
  'use strict';
  const page=$('balance'),canvas=$('rideCanvas'),ctx=canvas.getContext('2d',{alpha:false});
  const bar=page.querySelector('.needle'),strain=page.querySelector('.danger i');
  const course=Array.from(page.querySelectorAll('.course i'));
  const less=matchMedia('(prefers-reduced-motion: reduce)');
  const choice=$('riderChoice'),lang=$('rideLang'),route=$('routeRide');
  const params=new URLSearchParams(location.search);
  const sensor=new RideSensor(transitionSensor),audio=RideSounds;
  const set=(id,txt)=>{if($(id).textContent!==txt)$(id).textContent=txt;};
  const show=(id,b)=>{$(id).hidden=!b;};
  const controls=['leftRide','rightRide','upRide','downRide'];
  const keys=new Set(),pointers=new Map();
  let drag=null,state='setup',words,ride,motion,film=null,shared=false,mutedFilm=false;
  let clock=0,frameId=0,countdown=0,last=0,lastDraw=0,tilt=false,newBest=false;
  let simple=Trail.read('simple')==='1',sound=Trail.read('sound')==='1',cinema=false;
  const number=n=>n.toFixed(2).replace('.',lang.value==='de'?',':'.');
  const clamp=x=>Math.max(-1,Math.min(1,x));

  function enableAudio(){
    if(sound&&!audio.unlock()){sound=false;set('rideHint',words.unavailable);}
  }
  function cue(name){if(sound&&!mutedFilm)audio.cue(name,ride.kind);}
  function settings(){
    page.dataset.simple=String(simple);
    page.dataset.cinema=String(cinema);
    for(const [id,value,list] of [['soundRide',sound,words.sound],['simpleRide',simple,words.simple],['cinemaRide',cinema,words.cinema]]){
      $(id).setAttribute('aria-pressed',String(value));set(id,list[Number(value)]);
    }
    $('simpleRide').disabled=cinema;
    show('cinemaHint',cinema&&['setup','pause'].includes(state));
    show('balanceBar',!simple&&!cinema&&['run','pause','countdown'].includes(state));
  }
  function changeLang(v){
    lang.value=Object.hasOwn(saddleWords,v)?v:'de';
    $('lang').value=lang.value;words=saddleWords[lang.value];render();
  }
  function address(open) {
    const url=new URL(location.href);
    if(open)url.searchParams.set('balance','1');else url.searchParams.delete('balance');
    url.searchParams.set('lang',lang.value);
    if(!open||!shared)url.searchParams.delete('clip');
    if(open&&!shared&&route.value!=='coast')url.searchParams.set('route',route.value);
    else url.searchParams.delete('route');
    try{history.replaceState(null,'',url);}catch{}
  }
  function newRide(zone=0){
    shared=false;film=null;motion=RiderMotion.make();mutedFilm=false;
    page.dataset.plonk='0';newBest=false;
    const genes=Lineage.active(choice.value);
    ride=Saddle.make(choice.value,zone,zone?ride.marks:[],Trail.trust(genes.id),
      {route:route.value,practice:route.value==='practice',kit:Trail.gear(),genes});
    address(true);stateTo('setup');
  }
  function equipment(){
    const t=words,k=Trail.gear(),items=[k.loose&&t.loose,k.dirty&&t.dirty,k.lost&&t.lost].filter(Boolean);
    show('kitRide',!ride.practice&&!shared&&items.length>0&&['setup','fail','won','pause'].includes(state));
    set('kitLabel',items.join(' · '));
  }
  function records(){
    const t=words,container=$('recordLines');container.replaceChildren();
    for(const [key,title,unit] of [['coast',t.fast+' · '+t.coast,t.seconds],['ridge',t.fast+' · '+t.ridge,t.seconds],
      ['hang',t.long,t.seconds],['throw',t.far,t.meters]]){
      const row=document.createElement('div'),label=document.createElement('span'),value=document.createElement('strong');
      const n=Trail.best(key);label.textContent=title;value.textContent=n?number(n)+' '+unit:'—';
      row.append(label,value);container.append(row);
    }
    show('showBestRide',!!Trail.unpack(Trail.read('bestClip')));
  }
  function stateTo(next){
    state=next;page.dataset.state=next;
    if(next!=='run')release();
    if(['pause','setup','denied','missing','lost'].includes(next))audio.stop();
    if(['pause','fail','won','setup','denied','missing','lost','fall','replay'].includes(next)){
      sensor.stop();tilt=false;
    }
    const setup=next==='setup',pause=next==='pause',run=next==='run',result=next==='won'||next==='fail';
    const blocked=['lost','denied','missing'].includes(next),scene=next==='replay'||next==='fall';
    show('choiceRow',setup);show('extrasRide',setup||result);
    show('studRide',setup);show('rideSettings',setup||pause||next==='fail');
    show('replayRide',next==='fail');show('shareRide',next==='fail');
    show('clipUrl',false);show('skipRide',scene);
    show('pauseRide',run||next==='countdown');
    show('rideLang',!run&&next!=='countdown');
    show('ridePads',run);show('springPads',run);
    show('countRide',next==='countdown');
    show('startActions',!run&&next!=='countdown');
    show('byTouch',!pause&&!result&&!scene);
    show('byTilt',setup||pause||blocked);
    show('practiceRide',setup&&!ride.practice);
    show('resumeTouch',pause);show('againRide',pause||result);
    show('retryZone',next==='fail'&&!shared&&!ride.practice&&ride.zone>0);
    show('zeroRide',run&&tilt);show('ridePrivacy',setup||blocked);
    if(next==='countdown'){
      // Clear input from the previous control scheme. The saddle keeps its momentum.
      countdown=2.2;ride.input=ride.pitch=0;
    }
    if(pause||result||next==='countdown'||next==='calibrate'||scene)window.scrollTo(0,0);
    if(cinema&&(pause||result||blocked))exitFull();
    labels();paint();last=0;
  }
  function labels(){
    const t=words,m=ride;
    document.title=t.title+' · Dino-Ritt';
    page.querySelectorAll('[data-r]').forEach(n=>n.textContent=t[n.dataset.r]);
    for(const o of choice.options)o.textContent=t[o.value];
    $('pauseRide').setAttribute('aria-label',t.pauseButton);
    $('rideDev').href='/entwicklung/?lang='+lang.value+'#dino-ritt';
    settings();equipment();
    if(state==='setup')Lineage.render($('studRide'),choice.value,lang.value,()=>newRide());
    if(['setup','won','fail'].includes(state))records();
    set('rideTrait',(m.genes.name||t[m.kind])+' · '+t.traits[choice.selectedIndex].split(' · ')[0]);
    set('trustRide',t.trust+'  '+m.trust+' %');$('bondMeter').value=m.trust;
    set('bondHint',m.trust===100?t.full:'');
    set('againRide',state==='pause'?t.restart:m.practice?t.againTrain:t.again);
    if(state!=='run'){
      let [title,hint]=t[state];
      if(state==='setup')[title,hint]=m.practice?t.school:m.route==='ridge'?t.track:t.setup;
      if(state==='countdown'&&m.practice)[title,hint]=t.school;
      if(state==='replay')hint=film.seed.style==='fish'?t.clipFish:t.clipHint;
      if(state==='won'){
        if(m.practice){title=t.trainingWin;hint=t.safe;}
        else{
          if(m.marks.every(x=>x>=.6))title=t.perfect;
          const time=m.start?t.retryInfo:t.elapsed+' '+number(m.elapsed)+' '+t.seconds;
          hint=(newBest?t.newBest+'  ':'')+time+'\n'+t.padInfo+' '+m.cushions+' · '+t.landInfo+' '+m.lands+' · '+t.saveInfo+' '+m.rescues;
        }
      }
      if(state==='fail'){
        const s=film.seed;
        title=s.style==='gull'?t.gull:s.style==='fish'?t.fish:t.fail[0];
        if(s.miss)hint=t.missed;
        if(!shared&&!m.practice&&newBest)hint=t.newBest+' '+t.far+' '+number(Trail.best('throw'))+' '+t.meters+'\n'+hint;
      }
      set('rideHeading',title);set('rideHint',hint);
    }
    canvas.setAttribute('aria-label',t[m.kind]+' · '+t.zones[m.zone]);
    hud();
  }
  function transitionSensor(signal){
    if(page.hidden)return;
    stateTo(signal==='ready'?'countdown':signal);
  }
  function enterFull(){
    // iOS may not expose element fullscreen. A fixed viewport always works.
    if(cinema&&!document.fullscreenElement&&page.requestFullscreen){
      try{page.requestFullscreen({navigationUI:'hide'}).catch(()=>{});}catch{}
    }
  }
  function exitFull(){
    if(document.fullscreenElement===page)document.exitFullscreen().catch(()=>{});
  }
  function startTouch(){
    enableAudio();sensor.stop();tilt=false;stateTo('countdown');enterFull();
  }
  function pause(){
    if(!page.hidden&&['countdown','run','calibrate','asking'].includes(state))stateTo('pause');
  }
  function launch(key){
    const clip=Trail.unpack(key);shared=!!clip;
    stop();
    choice.value=clip?clip.kind:$('animal').value;
    changeLang($('lang').value);
    $('rideClassic').hidden=true;page.hidden=false;
    address(true);clock=0;
    if(clip){
      ride=Saddle.make(clip.kind,Math.min(2,Math.floor(clip.progress*3)));
      motion=RiderMotion.make();playFilm(key,true,true);
    }else newRide();
    window.scrollTo(0,0);cancelAnimationFrame(frameId);frameId=requestAnimationFrame(loop);
  }
  function close(){
    cancelAnimationFrame(frameId);sensor.stop();release();audio.stop();exitFull();
    page.hidden=true;$('rideClassic').hidden=false;
    address(false);document.title=copy[lang.value].title+' · Dino-Ritt';
    render();window.scrollTo(0,0);
  }
  function hint(m,t){
    const g=m.ground;
    const arrow=side=>side>0?t.pushLeft:t.pushRight;
    if(m.flight){
      const f=m.flight;
      return [f.target==='center'?(f.braked?t.holdDown:t.land):arrow(f.target==='right'?-1:1),t.aim];
    }
    if(m.landed>0)return [t.hit,t.safe];
    if(m.practice)return [t.ready,t.fly];
    if(m.hanging)return [arrow(m.side),t.hold+' '+t.hand];
    if(m.challenge)return [t.land,t.hill];
    if(m.recover>0)return [m.caught&&m.assist>.32?t.dinoSave:t.save,t.middle];
    const correction=Math.abs(m.wind)>.22&&Math.abs(m.wind+m.input)>.38;
    const push=correction?arrow(m.wind*.88+m.balance*.3):Math.abs(m.input)>.33?t.relax:t.middle;
    if(m.notice>0)return [t.spring,push];
    if(g.next<Math.max(105,m.pace*133)&&(!g.eventId||m.obstacle!==g.eventId)){
      return [t.takeoff,push];
    }
    const inst=t.instinct[choice.selectedIndex];
    return [push,g.instinct>.24?inst:g.rain>.44?t.pour:g.fog>.58?t.mist:tilt?t.phone:t.finger];
  }
  function hud(){
    const x=ride,t=words;
    const mark=x.marks.reduce((n,a)=>n+(a>=.6),0),progress=x.time/x.p.seconds;
    set('rideHearts','♥'.repeat(x.hearts)+'♡'.repeat(3-x.hearts));
    set('rideZone',x.practice?t.practice:'0'+(x.zone+1)+'  /  '+t.zones[x.zone]);
    set('rideProgress',x.practice?t.practice:state==='won'?Math.round(100*x.marks.reduce((a,b)=>a+b)/3)+' % '+t.steady:
      t.course+' '+(x.zone+1)+' / 3  ·  '+Math.floor(x.elapsed)+' '+t.seconds);
    set('rideScore',x.practice?'': '♛  '+mark+' / 3');
    set('rideSpeed',state==='run'&&!x.practice?t.speeds[x.pace<.8?0:x.pace>1.17?2:1]:'');
    course.forEach((v,i)=>v.style.setProperty('--p',Math.min(100,Math.max(0,(progress*3-i)*100)).toFixed(2)+'%'));
    if(state==='countdown')set('countRide',String(Math.ceil(countdown)));
    page.dataset.lean=x.balance.toFixed(3);
    page.dataset.pitch=x.pitch.toFixed(3);
    page.dataset.grip=x.hanging?'slip':x.recover>0?'recover':'steady';
    page.dataset.flight=x.flight?'air':x.miss?'miss':x.landed>0?'landed':'none';
    page.dataset.target=x.flight?.target||'';
    page.dataset.practice=String(x.practice);
    bar.style.left=(50+clamp(x.flight?x.flight.x/80:x.balance)*50)+'%';
    strain.style.transform='scaleX('+x.strain.toFixed(3)+')';
    set('rideWind',x.flight?t.fly:Math.abs(x.wind)<.1?t.calm:t.wind+(x.wind>0?'  →→':'  ←←'));
    if(state==='run'){
      const [title,detail]=hint(x,t);
      set('rideHeading',title);set('rideHint',detail);
    }
  }
  function paint(){Stage.frame(ctx,ride,clock,motion,film,less.matches);}
  function playFilm(key,slow,silent=false){
    film=Stage.capture(key);mutedFilm=silent;
    if(!film)return;
    page.dataset.plonk='0';
    if(!slow&&!ride.practice){
      // Maximal distance of the hip before first contact, in world units.
      // Measure at a fixed cadence so skipping the film never shortens a record.
      const probe=Acrobat.make(film.seed),origin=probe.p[0].x;
      let distance=0;
      while(!probe.landed&&probe.time<3.8){
        Acrobat.step(probe,1/120);
        distance=Math.max(distance,Math.abs(probe.p[0].x-origin));
      }
      newBest=Trail.record('throw',distance/84);
      if(newBest)Trail.save('bestClip',key);
    }
    stateTo(slow?'replay':'fall');
    cue('fall');
  }
  function finishFilm(){
    Acrobat.step(film.rig,3.8);page.dataset.plonk=film.rig.hit?'1':'0';
    stateTo('fail');
  }
  function advanceFilm(dt){
    if(document.hidden)return;
    const r=film.rig,landed=r.landed,hit=r.hit;
    Acrobat.step(r,dt*(state==='replay'?.5:1));
    if(!landed&&r.landed)cue('land');
    if(!hit&&r.hit){cue(film.seed.style||'coconut');page.dataset.plonk='1';}
    if(r.time>=3.8)finishFilm();else paint();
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
  function input(){
    const down=id=>keys.has(id)||Array.from(pointers.values()).includes(id);
    return {roll:Number(down('rightRide'))-Number(down('leftRide'))||drag?.x||(tilt?sensor.value:0),
      pitch:Number(down('upRide'))-Number(down('downRide'))||drag?.y||(tilt?sensor.pitch:0)};
  }
  function advanceRide(dt){
    const m=ride,zone=m.zone,saves=m.rescues,up=!!m.flight,lands=m.lands,soft=m.cushions;
    const {roll,pitch}=input();
    const kit=Number(m.kit.loose)+Number(m.kit.dirty)+Number(m.kit.lost);
    Saddle.step(m,roll,dt,pitch);
    if(!m.practice&&kit!==Number(m.kit.loose)+Number(m.kit.dirty)+Number(m.kit.lost))Trail.wear(m.kit);
    const {air,event}=m.ground;
    RiderMotion.step(motion,dt,m.phase,m.balance,m.wind,{slip:m.slip,side:m.side,recover:m.recover,assist:m.assist,air});
    if(m.status==='fail'){playFilm(Trail.stunt(m),false);return;}
    if(sound)audio.update({kind:m.kind,phase:m.phase,wind:m.wind,slip:m.slip,zone:m.zone,air:m.flight?1:air,event,assist:m.assist});
    if(!up&&m.flight)cue('launch');
    if(soft!==m.cushions||lands!==m.lands)cue('spring');
    if(saves!==m.rescues){
      cue('rescue');
      if(!m.practice)Trail.record('hang',m.longest);
    }
    if(zone!==m.zone||m.status==='won'){
      if(!m.practice){
        Trail.reward(m.genes.id,m.status==='won'?5:2);
        m.trust=Trail.trust(m.genes.id);
      }
      if(m.status==='won'){
        if(!m.practice&&!m.start)newBest=Trail.record(m.route,m.elapsed,true);
        cue('win');stateTo('won');
      }else labels();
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
    keys.clear();pointers.clear();drag=null;
    for(const id of controls)$(id).setAttribute('aria-pressed','false');
  }
  for(const id of controls){
    const pad=$(id);
    pad.onpointerdown=e=>{
      if(state!=='run'||e.button!==0)return;
      e.preventDefault();pointers.set(e.pointerId,id);
      pad.setPointerCapture(e.pointerId);pad.setAttribute('aria-pressed','true');
    };
    pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{
      pointers.delete(e.pointerId);
      if(!Array.from(pointers.values()).includes(id))pad.setAttribute('aria-pressed','false');
    };
    pad.oncontextmenu=e=>e.preventDefault();
    pad.onkeydown=e=>{if([' ','Enter'].includes(e.key))keys.add(id);};
    pad.onkeyup=pad.onblur=()=>keys.delete(id);
  }
  const bindings={a:'leftRide',d:'rightRide',arrowleft:'leftRide',arrowright:'rightRide',
    w:'upRide',s:'downRide',arrowup:'upRide',arrowdown:'downRide'};
  addEventListener('keydown',e=>{
    if(page.hidden||e.metaKey||e.altKey||e.ctrlKey)return;
    if(e.key==='Escape'){pause();return;}
    if(state!=='run'||e.target.tagName==='SELECT')return;
    const id=bindings[e.key.toLowerCase()];
    if(id){e.preventDefault();keys.add(id);}
  });
  addEventListener('keyup',e=>keys.delete(bindings[e.key.toLowerCase()]));
  canvas.onpointerdown=e=>{
    if(!cinema||drag||e.button!==0)return;
    if(['fall','replay'].includes(state)){audio.stop();finishFilm();return;}
    if(state!=='run'&&state!=='countdown')return;
    drag={id:e.pointerId,x:0,y:0,sx:e.clientX,sy:e.clientY,moved:false};
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const x=e.clientX-drag.sx,y=drag.sy-e.clientY;
    if(Math.hypot(x,y)>9)drag.moved=true;
    const value=v=>clamp(Math.sign(v)*Math.max(0,Math.abs(v)-6)/45);
    drag.x=value(x);drag.y=value(y);
  };
  canvas.onpointerup=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const tap=!drag.moved;drag=null;if(tap)pause();
  };
  canvas.onpointercancel=canvas.onlostpointercapture=()=>{drag=null;};
  addEventListener('blur',()=>{if(state!=='asking')pause();});
  addEventListener('pagehide',pause);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
  document.addEventListener('fullscreenchange',()=>{if(cinema&&!document.fullscreenElement)pause();});
  $('pauseRide').onclick=pause;
  $('byTilt').onclick=()=>{tilt=true;sensor.start();enableAudio();};
  $('soundRide').onclick=()=>{
    sound=!sound;
    if(sound)enableAudio();else audio.stop();
    Trail.save('sound',Number(sound));settings();
  };
  $('simpleRide').onclick=()=>{simple=!simple;Trail.save('simple',Number(simple));settings();};
  $('cinemaRide').onclick=()=>{
    cinema=!cinema;
    if(cinema)enterFull();else exitFull();
    settings();
  };
  $('fixRide').onclick=()=>{Trail.wear({});ride.kit=Trail.gear();equipment();paint();};
  $('shareRide').onclick=shareReplay;
  $('replayRide').onclick=()=>{enableAudio();playFilm(film.key,true);};
  $('showBestRide').onclick=()=>{
    const key=Trail.read('bestClip');
    if(!Trail.unpack(key))return;
    enableAudio();shared=true;newBest=false;playFilm(key,true);
  };
  $('skipRide').onclick=()=>{audio.stop();finishFilm();};
  $('zeroRide').onclick=()=>sensor.zero();
  $('byTouch').onclick=$('resumeTouch').onclick=startTouch;
  $('practiceRide').onclick=()=>{route.value='practice';newRide();startTouch();};
  $('exitRide').onclick=close;
  $('openBalance').onclick=()=>launch();
  $('againRide').onclick=()=>{newRide();window.scrollTo(0,0);};
  $('retryZone').onclick=()=>{newRide(ride.zone);stateTo('pause');};
  choice.onchange=route.onchange=()=>newRide();
  lang.onchange=()=>{changeLang(lang.value);address(true);labels();};
  changeLang(params.get('lang')||'de');
  if(['ridge','practice'].includes(params.get('route')))route.value=params.get('route');
  if(params.get('balance')==='1')launch(params.get('clip'));
})();
