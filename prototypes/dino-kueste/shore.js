/* Only the shared Godot 4.7.2 runtime. No data or savegames from Das Wehr. */
window.fetchDinoAsset = async (file, options) => {
  if(file!=='/das-wehr/index.wasm')return fetch(file,options);
  const r=await fetch('/das-wehr/engine-0-fb5b94f7619eb49f.bin',options);
  if(!r.ok)throw Error('WASM '+r.status);
  return new Response(r.body.pipeThrough(new DecompressionStream('gzip')),{
    headers:{'Content-Type':'application/wasm','Content-Length':'39514754'}
  });
};

/* The page owns keyboard, sensor and pointer input. Godot samples these axes
   at its fixed physics rate. A new sensor session always needs a tap. */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const show=(id,v)=>$(id).hidden=!v;
const set=(id,v)=>{if($(id).textContent!==v)$(id).textContent=v};
const clamp=(x,a=-1,b=1)=>Math.max(a,Math.min(x,b));
const lang=new URL(location.href).searchParams.get('lang');
const l=lang==='en'?1:lang==='zh'?2:0;
const t=(...s)=>s[l];
const touch=matchMedia('(any-pointer:coarse),(max-width:700px)');
const track=t('Smaragdküste','Emerald Coast','翡翠海岸');
const name=t('WILDE BLUTLINIEN','WILD BLOODLINES','荒野血脉')+'   /   3D';
const intro=t('Reite mit Mira 200 Meter bis zum Leuchtturm. Sie findet den Weg auch allein.','Ride Mira 200 metres to the lighthouse. She can find her own way.','和米拉骑行 200 米前往灯塔。她自己也能找到路。');
const help=t('W/S Tempo · A/D lenken · Leertaste halten und loslassen · E absteigen','W/S speed · A/D steer · Hold and release Space · E dismount','W/S 速度 · A/D 转向 · 按住并松开空格键 · E 下坐骑');
const phone=t('Links lenken und Tempo wählen. Rechts aufstehen und vor dem Aufsetzen loslassen.','Steer and set the speed on the left. Hold the right button to rise, then release at touchdown.','左侧控制方向和速度。按住右侧按钮起身，落地时松开。');
const desktop=t('Maus ziehen zum Balancieren. Rechts ziehen zum Umschauen. Umschalt sprintet, C wechselt die Kamera.','Drag to balance. Right-drag to look around. Shift sprints, C switches the camera.','拖动鼠标保持平衡，右键拖动环视。Shift 冲刺，C 切换视角。');
const notice=t('Neigung nicht verfügbar. Du kannst direkt mit dem Finger steuern.','Tilt unavailable. You can play with touch instead.','无法使用倾斜控制，请使用触控。');
const tiltLabel=t('Handy neigen','Tilt phone','倾斜手机');
const labels={
 music:t('Klang','Sound','声音'),cam:t('Kamera','Camera','视角'),pause:t('Pause','Pause','暂停'),
 stick:t('Lenken und Tempo','Steer and change speed','方向与速度'),
 distance:t('Weg zum Leuchtturm','Distance to lighthouse','灯塔路程')
};
document.documentElement.lang=['de','en','zh'][l];document.title=track+' · '+name;
for(const [id,v] of Object.entries(labels)){
 $(id).setAttribute('aria-label',v);$(id).title=v;
}
$('link').href='../dino-ritt/?balance=1&lang='+document.documentElement.lang;
set('title',track);set('kicker',name);
set('subtitle',t('Die Küste entsteht …','Loading the coast …','海岸加载中…'));
set('burst',t('Sprint','Sprint','冲刺'));set('reset',t('Neustart','Restart','重来'));
set('reload',t('Neu laden','Reload','重新加载'));set('tilt',tiltLabel);
set('rise',t('Aufstehen','Rise','起身'));
const pad=$('stick'),finger=pad.firstElementChild,canvas=$('canvas');
let ready=false, tilt=false, music=false, paused=false, finished=false;
let padId=null, manual=null, x=0,y=0,aimX=0,aimY=0;
let message='',until=0;
const held=new Set(), pointers=new Map();
const sensor=new RideSensor(signal=>{
 if(signal==='ready'){tilt=true;play();return}
 if(signal==='asking'||signal==='calibrate'){
   set('subtitle',signal==='asking'?t('Bitte den Sensor freigeben.','Allow motion access.','请允许方向传感器。'):t('Handy bequem und kurz ruhig halten.','Hold your phone steady for a moment.','请保持手机静止片刻。'));
   set('go',t('Ohne Neigung','Skip tilt','不用倾斜'));show('tilt',false);
   return;
 }
 if(['missing','denied','lost'].includes(signal)){
  tilt=false;
  if(api.mode===1)note(notice,3700);
  else {menu();set('subtitle',notice)}
 }
});
const key=k=>held.has(k);
const button=id=>[...pointers.values()].includes(id);
function note(v,ms=1600){message=v;until=performance.now()+ms}
function pressed(id,v){$(id).setAttribute('aria-pressed',String(v))}
function release(){
 held.clear();pointers.clear();padId=manual=null;
 x=y=aimX=aimY=api.yaw=api.pitch=0;finger.style.transform='';
 pressed('rise',false);pressed('burst',false);
}
function getWeight(axis){
 if(!api.mounted||manual?.look)return 0;
 return manual?(axis==='x'?aimX:aimY):tilt?(axis==='x'?sensor.value:sensor.pitch):0;
}
const api=window.Saddle3D={
 mode:0,roundId:0,side:false,mounted:true,yaw:0,pitch:0,
 reduced:matchMedia('(prefers-reduced-motion:reduce)').matches,
 get compact(){return innerWidth>innerHeight&&innerHeight<=520},
 get weight(){return getWeight('x')},get lean(){return getWeight('y')},
 get turn(){return clamp(x+Number(key('KeyD')||key('ArrowRight'))-Number(key('KeyA')||key('ArrowLeft')))},
 get throttle(){return clamp(y+Number(key('KeyW')||key('ArrowUp'))-Number(key('KeyS')||key('ArrowDown')))},
 get sprint(){return button('burst')||key('ShiftLeft')||key('ShiftRight')||y>.94},
 get rise(){return button('rise')||key('Space')},
 booted(){ready=true;menu()},
 showRide(s,speed,warning,saves,landing,saved,balance,mud,done,seconds,offset,stand,mount){
  if(api.mode!==1)return;
  if(music)ShoreSound.update(s,api.mounted?speed:0,mud,saves,done);
  $('distance').value=s;
  set('metres',Math.floor(s)+' / 200 m');
  const area=s<44?t('Strand','Beach','沙滩'):s<85?t('Wald','Forest','丛林'):s<104?t('Schlamm','Mud','泥潭'):s<122?t('Bucht','Bay','海湾'):s<148?t('Brücke','Bridge','木桥'):t('Kap','Cape','海角');
  set('region',area);
  Object.assign(document.body.dataset,{travel:s.toFixed(2),offset:offset.toFixed(2),balance:balance.toFixed(2),stand:stand.toFixed(2),mount:mount.toFixed(2),saves:String(saves)});
  if(done){
    finished=true;api.mode=3;tilt=false;sensor.stop();release();menu();
    set('subtitle',t('Mit Mira am Ziel','You and Mira made it','和米拉抵达终点')+'   ·   '+seconds.toFixed(1)+' s   ·   '+saves+'/5 '+t('abgefedert','cushioned','次缓冲'));
    return;
  }
  let text='',tone='';
  if(!api.mounted)text=touch.matches?t('Mira wartet auf dich.','Mira is waiting for you.','米拉在等你。'):t('Pause am Weg · E zum Aufsitzen','At rest · Press E to mount','休息中 · 按 E 上坐骑');
  else if(saved>0){text='✓ '+t('Sanft gelandet','Soft landing','平稳落地')+'   '+saves+'/5';tone='good'}
  else if(landing>0||(warning<Math.max(.7,.27*speed)&&api.rise)){text=t('Jetzt loslassen!','Release now!','现在松开！');tone='good'}
  else if(warning<=Math.max(3,2*speed)){
    text=api.rise?t('Halten …','Hold …','按住…'):touch.matches?t('Aufstehen gedrückt halten','Hold Rise','按住起身'):t('Leertaste halten','Hold Space','按住空格');
    tone='gold';
  }else if(performance.now()<until)text=message;
  else if(s<18)text=touch.matches?t('Links lenken · Mira hält die Balance mit dir','Steer on the left · Mira helps you balance','左侧转向 · 米拉帮你保持平衡'):t('Maus ziehen zum Balancieren · Rechts ziehen zum Umschauen','Drag to balance · Right-drag to look around','拖动保持平衡 · 右键环视');
  else if(s>72&&s<85)text=t('Rechts bleibt der Boden trocken.','Dry ground on the right.','右侧是干地。');
  else if(s>153&&s<165)text=t('Der Leuchtturm ist in Sicht!','Lighthouse ahead!','看到灯塔了！');
  set('hint',text);$('hint').dataset.tone=tone;
  set('rise',api.rise?t('Loslassen','Release','松开'):t('Aufstehen','Rise','起身'));
  pressed('rise',api.rise);pressed('burst',api.sprint);
  set('desktop',api.mounted?help:t('E  ·  Aufsitzen','E  ·  Mount','E  ·  上坐骑'));
 }
};
function menu(){
 const isRun=api.mode===1;
 document.body.dataset.scene=isRun?'run':finished?'finish':paused?'pause':'start';
 show('hud',isRun);show('card',!isRun);show('trail',isRun);show('link',!isRun);
 show('pause',isRun);show('cam',isRun);show('music',ready);show('choices',ready&&!isRun);
 show('tilt',!finished&&touch.matches);show('reset',paused);
 if(isRun)return;
 set('kicker',name);
 set('title',finished?t('Am Leuchtturm','At the lighthouse','抵达灯塔'):paused?t('Verschnaufpause','Take a breath','休息片刻'):track);
 set('subtitle',paused?(touch.matches?phone:desktop):intro);
 set('go',finished?t('Noch einmal','Ride again','再来一次'):paused?t('Weiter','Resume','继续'):t('Losreiten','Ride','出发'));
}
function sound(v){
 music=v&&ShoreSound.enable();
 if(!music)ShoreSound.stop();
 pressed('music',music);
}
function play(){
 if(api.mode===1||!ready)return;
 if(finished)restart();
 if(!tilt)sensor.stop();
 if(music&&!tilt)sound(true);
 release();paused=false;api.mode=1;menu();
 canvas.focus({preventScroll:true});
}
function pause(){
 if(api.mode!==1)return;
 paused=true;api.mode=2;release();sensor.stop();tilt=false;ShoreSound.stop();menu();
}
function restart(){
 release();sensor.stop();tilt=paused=finished=false;until=0;
 api.mode=0;api.roundId++;api.mounted=true;api.side=false;
 pressed('cam',false);mountLabel();ShoreSound.stop();menu();
}
function swap(){
 if(api.mode!==1)return;
 api.side=!api.side;pressed('cam',api.side);
}
function mountLabel(){
 set('mount',api.mounted?t('Absteigen','Dismount','下坐骑'):t('Aufsitzen','Mount','上坐骑'));
 show('stick',api.mounted);show('actions',api.mounted);
}
function toggleMount(){
 if(api.mode!==1)return;
 api.mounted=!api.mounted;release();mountLabel();
}
mountLabel();
$('go').onclick=play;$('pause').onclick=pause;$('reset').onclick=restart;$('cam').onclick=swap;
$('music').onclick=()=>sound(!music);$('mount').onclick=toggleMount;
$('tilt').onclick=()=>{sensor.start();if(music)sound(true)};
$('reload').onclick=()=>location.reload();
touch.addEventListener('change',()=>{if(api.mode!==1&&ready)menu()});
function drive(e){
 const r=pad.getBoundingClientRect();
 const a=(e.clientX-r.left-r.width/2)/(.32*r.width),b=(r.top+r.height/2-e.clientY)/(.32*r.height);
 const k=Math.max(1,Math.hypot(a,b));
 x=Math.abs(a)<.1?0:a/k;y=Math.abs(b)<.1?0:b/k;
 finger.style.transform='translate('+x*r.width*.29+'px,'+(-y*r.height*.29)+'px)';
}
pad.onpointerdown=e=>{
 if(padId!==null)return;
 padId=e.pointerId;pad.setPointerCapture(padId);drive(e);
};
pad.onpointermove=e=>{if(e.pointerId===padId)drive(e)};
equalEnd(pad,e=>{
 if(e.pointerId!==padId)return;
 x=y=0;padId=null;finger.style.transform='';
});
function equalEnd(el,fn){el.onpointerup=el.onlostpointercapture=el.onpointercancel=fn}
for(const id of ['rise','burst']){
 const el=$(id);
 el.onpointerdown=e=>{pointers.set(e.pointerId,id);el.setPointerCapture(e.pointerId)};
 equalEnd(el,e=>pointers.delete(e.pointerId));
}
canvas.onpointerdown=e=>{
 if(api.mode!==1||manual)return;
 manual={id:e.pointerId,x:e.clientX,y:e.clientY,look:e.button===2};
 canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove=e=>{
 if(manual?.id!==e.pointerId)return;
 const dx=e.clientX-manual.x,dy=e.clientY-manual.y;
 if(manual.look){api.yaw=clamp(dx*.009,-Math.PI,Math.PI);api.pitch=clamp(dy*.004,-.18,.5)}
 else {aimX=clamp(dx/96);aimY=clamp(-dy/96)}
};
equalEnd(canvas,e=>{
 if(manual?.id!==e.pointerId)return;
 manual=null;aimX=aimY=api.pitch=api.yaw=0;
});
document.oncontextmenu=e=>e.preventDefault();
addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey||!ready)return;
 if(api.mode!==1){
  if(!e.repeat&&e.code==='Enter'&&!e.target.closest('button,a'))play();
  return;
 }
 if(e.code==='Escape'){pause();return}
 if(!e.repeat&&e.code==='KeyC')swap();
 if(!e.repeat&&e.code==='KeyE')toggleMount();
 if(['KeyW','KeyS','KeyA','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','ShiftLeft','ShiftRight'].includes(e.code)){
  e.preventDefault();held.add(e.code);
 }
},true);
addEventListener('keyup',e=>held.delete(e.code),true);
function inactive(){
 if(api.mode===1)pause();
 else if(sensor.active){sensor.stop();tilt=false;menu()}
 ShoreSound.stop();
}
addEventListener('blur',()=>{if(api.mode===1)pause()});
addEventListener('pagehide',inactive);
document.addEventListener('visibilitychange',()=>{if(document.hidden)inactive()});
})();
