/* Only the shared Godot 4.7.2 runtime. No data or savegames from Das Wehr. */
window.fetchDinoAsset = async (file, options) => {
  if(typeof file==="string"&&/(^|\/)coast\.zip$/.test(file))file+="?v=12.1";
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
const mission=t('Das letzte Ei','The Last Egg','最后一枚蛋');
const help=t('A/D lenken · W/S Tempo · J springen · Leertaste federn · ⇧ Sprint · E absteigen','A/D steer · W/S speed · J jump · Space cushion · ⇧ sprint · E dismount','A/D 转向 · W/S 速度 · J 跳跃 · 空格缓冲 · ⇧ 冲刺 · E 下坐骑');
const phone=t('Links lenken und Tempo ändern. Dein Körper lehnt sich mit. Wische im Bild für freie Sicht. Das Fadenkreuz zentriert die Kamera.','Steer and set the pace on the left. Lean follows steering. Swipe the view to look around. Tap the crosshair to recenter.','左侧控制方向与速度，身体自动侧倾。滑动画面环视，点准星回正视角。');
const desktop=t('Ziehen zum Lehnen, mit rechts ziehen zum Umschauen. C wechselt die Kamera, R zentriert.','Drag to lean, right-drag to look around. C switches the camera and R recenters.','拖动鼠标压弯，右键拖动环视。C 切换视角，R 回正。');
const gamepadHelp=t('Controller · Links lenken, rechts umsehen. A springen, X aufstehen, B sprinten. Rechten Stick drücken zum Zentrieren.','Controller · Left stick to steer, right to look. A jump, X rise, B sprint. Click the right stick to recenter.','手柄 · 左摇杆转向，右摇杆环视。A 跳跃，X 起身，B 冲刺。按下右摇杆回正。');
const notice=t('Neigung nicht verfügbar. Du kannst direkt mit dem Finger steuern.','Tilt unavailable. Touch controls are ready.','无法使用倾斜控制，请使用触控。');
const jump=t('Springen','Jump','跳跃'),rise=t('Aufstehen','Rise','起身'),grab=t('Fangen','Catch','抓住');
const moods={
 calm:t('Ruhig','Calm','平静'),tired:t('Müde','Tired','疲惫'),afraid:t('Ängstlich','Scared','害怕'),
 happy:t('Froh','Happy','开心'),curious:t('Neugierig','Curious','好奇'),defiant:t('Stur','Stubborn','倔强'),rescue:t('Wachsam','Alert','警觉')
};
const tips={
 knock:t('Tock, tock …','Tap, tap …','咚，咚……'),
 bonk:t('Klong!','Bonk!','咣！'),
 nut:t('Kokosnuss an Bord!','Coconut on board!','捡到一颗椰子！'),
 peek:t('Da schaut eine Nase raus!','A little nose!','小鼻子探出来了！'),
 sneeze:t('Hatschi!','Achoo!','阿嚏！'),
 climb:touch.matches?t('Zum Beruhigen ins Bild tippen','Tap the scene to soothe','轻点画面安抚宝宝'):t('B drücken oder klicken zum Beruhigen','Press B or click to soothe','按 B 或点击安抚宝宝'),
 purr:t('Ganz ruhig, Kleines.','Easy, little one.','别怕，小家伙。'),
 steady:t('Das Ei sitzt sicher.','The egg is secure.','蛋已放稳。'),
 shake:t('Deckung!','Duck!','快躲开！'),
 timber:t('Der Zaun gibt nach!','The fence gives way!','围栏断了！'),
 grip:t('Halt wiedergefunden','Sure footing again','重新站稳了'),
 nest:t('Ei an Bord! Bring es zum Leuchtturm.','Egg on board! Reach the lighthouse.','已拾取蛋！前往灯塔。'),
 dry:t('Rechts bleibt der Boden trocken →','Dry ground to the right →','右侧是干地 →'),
 hurt:t('Riss in der Schale · Tempo raus','Shell cracked · Ease off','蛋壳破裂 · 减速'),
 slip:t('Lehn dich in die Kurve.','Lean into the turn.','向弯道内侧倾斜。'),
 rescue:t('Wieder im Sattel!','Back in the saddle!','重新骑稳了！'),
 catch:t('Das Ei ist gerettet!','You saved the egg!','蛋得救了！'),
 thrown:t('Abgeworfen!','Thrown off!','摔下来了！'),
 refuse:t('Angst vor der Brücke · Langsam nähern','Bridge nerves · Approach slowly','害怕过桥 · 慢慢靠近'),
 bridge:t('Langsam über die Brücke','Cross the bridge slowly','缓慢过桥'),
 bridgebreak:t('Die Crew repariert die Brücke · Bremsen','Crew at work on the bridge · Slow down','正在修桥 · 请减速'),
 bold:t('Mut gefasst · Vertrauen wächst','Feeling brave · Trust is growing','勇气倍增 · 信任提高'),
 tired:t('Erschöpft · Tempo raus','Winded · Ease off','体力不足 · 减速'),
 turn:t('Umkehren · Zurück zum Weg','Turn around · Return to the trail','转身返回小径'),
 crash:t('Harter Aufprall · Langsamer','Hard impact · Slow down','猛烈撞击 · 减速'),
 shore:t('Zurück an Land!','Head back to shore!','回到岸上！'),
 seek:t('Ei vergessen? Zum Nest bei 12 m','Missing the egg? Return to the 12 m nest','忘了蛋？请回到 12 米处的巢')
};
const labels={
 music:t('Klang','Sound','声音'),cam:t('Kamera','Camera','视角'),pause:t('Pause','Pause','暂停'),
 settings:t('Ton und Spieleinstellungen','Sound and game settings','声音和游戏设置'),close:t('Schließen','Close','关闭'),
 stick:t('Lenken und Tempo','Steer and change speed','方向与速度'),
 distance:t('Weg zum Leuchtturm','Distance to lighthouse','灯塔路程'),
 energy:t('Ausdauer','Stamina','体力'),mood:t('Stimmung','Mood','心情')
};
const copy={
 islandText:t('Meine Insel','My island','我的岛'),challengeLabel:t('Profi','Pro','挑战'),
 storageNote:t('Speicher voll oder gesperrt. Neue Rettungen gelten nur in diesem Tab.','Storage full or blocked. New rescues last only in this tab.','存储空间不足或已受限。新救援仅在当前标签页有效。'),
 beachName:t('Strand','Beach','沙滩'),jungleName:t('Dschungel','Jungle','丛林'),volcanoName:t('Vulkan','Volcano','火山'),
 periodLabel:t('Tageszeit','Time of day','时间'),sunset:t('Abendrot','Sunset','黄昏'),dawn:t('Morgendunst','Dawn','清晨'),day:t('Mittag','Noon','正午'),night:t('Mondlicht','Moonlight','月夜'),
 ghostLabel:t('Besten Ritt einblenden','Show best ride','显示最佳骑行影像'),
 photosLabel:t('Erinnerungsfotos auf diesem Gerät','Photos on this device','在本设备保存照片'),
 fast:t('Vorspulen ››','Fast forward ››','快进 ››'),
 adaptiveLabel:t('Leistung automatisch anpassen','Adapt to frame rate','自动调节性能'),
 paddingLabel:t('Korbpolster','Basket lining','篮子内衬'),
 reed:t('Schilf','Reeds','芦苇'),wool:t('Wolle','Wool','羊毛'),down:t('Daunen','Down','羽绒'),
 padInfo:t('Schilf ist leicht. Daunen sind dicker und verteilen Stöße auf mehr Fläche.','Reeds travel light. Thick down spreads impacts over a wider area.','芦苇轻便，厚实的羽绒则能分散冲击。'),
 moves:t('Zum Rückwärtsgehen die Bremse halten. Lehn dich dabei zur Seite für einen Seitenschritt. Tippe ins Bild oder drücke B, um das Baby zu beruhigen oder nach dem Absteigen dein Reittier zu streicheln. Wenn das Baby schaut, tippe auf die Kamera und warte kurz.','Hold the brake to back up. Lean while braking to sidestep. Tap the scene or press B to soothe the baby or pet your mount after dismounting. When the baby peeks out, tap the camera and wait a moment.','按住刹车后退，刹车时侧倾可横移。轻点画面或按 B 安抚宝宝，下鞍后可以抚摸坐骑。宝宝探头时，轻触相机，等一会儿。'),
 title:mission,kicker:track.toUpperCase()+'   /   3D  ·  12.1',subtitle:t('Die Küste entsteht …','Loading the coast …','海岸加载中…'),
 burst:t('Sprint','Sprint','冲刺'),reset:t('Neustart','Restart','重来'),jump,rise,
 reload:t('Neu laden','Reload','重新加载'),tilt:t('Handy neigen','Tilt phone','倾斜手机'),
 retry:t('Ab Kontrollpunkt','From checkpoint','从存档点继续'),optsTitle:t('Dein Ritt','Your ride','骑行设置'),
 difficultyLabel:t('Modus','Mode','模式'),easy:t('Mit Hilfe','Assisted','辅助骑行'),free:t('Freier Ritt','Free ride','自由骑行'),
 qualityLabel:t('Grafik','Graphics','画质'),mobile:t('Mobil','Mobile','移动'),standard:t('Standard','Standard','标准'),ultra:t('Ultra','Ultra','超高'),
 mountChoiceLabel:t('Reittier','Mount','坐骑'),helpTitle:t('So schützt du das Ei','Protect the egg','保护恐龙蛋'),
 objective:t('Halte vor einer Bodenwelle die Taste zum Aufstehen gedrückt. Lass beim Landen los, um den Stoß abzufedern. Wenn du abrutschst, lenke in Pfeilrichtung und halte Fangen.','Hold Rise before a bump. Release on landing to cushion the egg. If you slip, steer with the arrow and hold Catch.','遇到颠簸前按住起身，落地时松开以保护蛋。如果失去平衡，按箭头转向并按住抓住。'),
 toneTitle:t('Ton','Sound','声音'),rideTitle:t('Spiel','Game','游戏'),
 mediaLabel:t('Als Medien abspielen','Play as media','作为媒体播放'),
 mediaInfo:t('Bei lautlosem Handy ausprobieren. Kann andere Musik pausieren.','Try this in silent mode. It may pause other music.','静音模式下可尝试此选项，可能会暂停其他音乐。'),
 apply:t('Fertig','Done','完成')
};
document.documentElement.lang=['de','en','zh'][l];document.title=mission+' · '+track;
for(const [id,v] of Object.entries(labels)){
 $(id).setAttribute('aria-label',v);$(id).title=v;
}
for(const [id,v] of Object.entries(copy))set(id,v);
$('link').href='../dino-ritt/?balance=1&lang='+document.documentElement.lang;
$('link').lastChild.textContent=t(' Dino-Ritt 2D',' Dino Ride 2D',' 恐龙骑行 2D');
const profileKey='ttk.coast.lastEgg.v1';
let profile={},lastSaved=null;
try{lastSaved=localStorage.getItem(profileKey);profile=JSON.parse(lastSaved)||{}}catch{}
const newer=$('newerHerd');
set('newerTitle',t('Deine Herde hat sich geändert','Your herd has changed','你的群体已更新'));
set('newerText',t('Ein anderer Tab hat den Spielstand geändert. Lade die aktuelle Herde, damit du keine Rettung überschreibst. Die letzte Änderung in diesem Tab wurde nicht gespeichert.',
  'Another tab changed your save. Load the latest herd to keep your rescues. The last change in this tab was not saved.',
  '另一个标签页更新了存档。请加载最新群体，避免覆盖已救出的恐龙。本页最后一次改动未保存。'));
set('loadHerd',t('Aktuelle Herde laden','Load latest herd','加载最新群体'));
$('loadHerd').onclick=()=>location.reload();
newer.oncancel=e=>e.preventDefault();
function currentProfile(){
 try{
   if(localStorage.getItem(profileKey)===lastSaved)return true;
 }catch{return true} // Storage can be unavailable. Still allow a temporary game.
 if(!newer.open)newer.showModal();
 return false;
}
function persist(data){
 if(!currentProfile())return;
 try{
   const next=JSON.stringify(data);
   localStorage.setItem(profileKey,next);
   lastSaved=next;
   show('storageNote',false);
 }catch{show('storageNote',true)}
}
const int=(n,max=100,fallback=0)=>Number.isFinite(n)?clamp(Math.round(n),0,max):fallback;
const herd=new CoastHerd(profile);
let activeEgg=herd.egg(),lastBorn=null;
const hatches=herd.list.length-1;
// Fix the seed of migrated wild founders before the first book view, even
// when a device cannot start WebGL. Preserve unrelated legacy fields.
if(hatches&&profile.herd==null)persist({...profile,herd:herd.snapshot()});
let score=0,passed=0,gateDistance=-1,gateLane=0,gateFlash=0,gateCue='',gateTarget=null;
const challengeNames=[t('Küstenslalom','Coast slalom','海岸回旋'),t('Wurzelsprung','Root jump','飞跃树根'),t('Glutpass','Ember pass','烈焰隘口')];
const challengeGoals=[t('Durch die goldenen Tore lenken','Steer through the gold gates','穿过金色拱门'),t('Im Tor über die Wurzel springen','Jump over the root inside each gate','在门内跳过树根'),t('Mit mindestens 6,1 m/s durchs Tor','Pass the gate at 6.1 m/s or faster','以至少 6.1 米/秒穿门')];
const rareText=t('Selten','Rare','稀有'), legendaryText=t('Legendär','Legendary','传说');
const nextEgg=t('Nächstes Ei','Next egg','下一枚蛋');
const trialIntro=()=>challengeNames[api.route]+' · '+challengeGoals[api.route]+'\n'+nextEgg+' · 4/5 '+rareText+' · 5/5 '+legendaryText;

const runs={},marks=['','',''];
for(let i=0;i<3;i++){
 const soil=profile.marks?.[i];
 if(typeof soil==='string'&&soil.length<8192)marks[i]=soil;
 for(const type of ['a','f','ac','fc']){
   const id=i+type, run=profile.runs?.[id];
   if(run&&typeof run.path==='string'&&run.path.length<25000&&/^[a-zA-Z0-9+/]+=*$/.test(run.path)
       &&run.time>0&&Number.isFinite(run.time))runs[id]={time:run.time,path:run.path};
 }
}
const names=['beach','jungle','volcano'];
const traces=()=>api.route+(api.assisted?'a':'f')+(api.challenge?'c':'');
// Personal times are independent of the existing course ghost. A faster
// ride by another mount must never hide this mount's first qualifying time.
const recordsKey='ttk.coast.records.v1.'+herd.seed;
const recordModes=['assisted','free','assisted-pro','free-pro'];
const currentMode=()=>recordModes[Number(!api.assisted)+2*Number(api.challenge)];
const records=new Map();
const recordKey=({id,track,mode})=>id+'/'+track+'/'+mode;
function readRecords(){
 try{
   const rows=JSON.parse(localStorage.getItem(recordsKey));
   if(!Array.isArray(rows))return;
   for(const row of rows){
     if(!row||!Number.isInteger(row.id)||!herd.list[row.id]||!names.includes(row.track)||
         !recordModes.includes(row.mode)||!Number.isFinite(row.seconds)||row.seconds<=0)continue;
     const {id,track,mode,seconds}=row;
     if((records.get(recordKey(row))?.seconds??Infinity)>seconds)records.set(recordKey(row),{id,track,mode,seconds});
   }
 }catch{}
}
readRecords();
window.CoastRecords=Object.freeze({
 forDino(id){return [...records.values()].filter(r=>r.id===id).map(r=>({...r}))}
});
function finishTime(seconds){
 const ride={id:herd.mount,track:names[api.route],mode:currentMode(),seconds};
 readRecords();
 const key=recordKey(ride),best=records.get(key)?.seconds;
 const eligible=!api.retry&&validRide&&(!api.challenge||score>=4)&&Number.isFinite(seconds)&&seconds>0;
 const improved=eligible&&(!best||seconds<best);
 if(improved&&currentProfile()){
   records.set(key,ride);
   try{localStorage.setItem(recordsKey,JSON.stringify([...records.values()]))}catch{show('storageNote',true)}
 }
 return {...ride,eligible,improved,bestSeconds:records.get(key)?.seconds??null};
}
function emit(type,data={}){
 if(typeof CustomEvent==='function')window.dispatchEvent(new CustomEvent('coast:game',{detail:{type,...data}}));
}
const sides=[
 t('Kiste rechts im Schlamm bergen','Recover the crate on the right','在泥地右侧找回木箱'),
 t('Links das Jungtier mitnehmen','Lead the youngster on the left home','带左边的小恐龙回家'),
 t('Vor dem Sturm zum Kap · 37 s','Beat the storm to the cape · 37 s','在风暴前抵达海角 · 37 秒')
];
const winLines=[t('Fracht gerettet','Delivery saved','货物已送达'),t('Familie vereint','Family reunited','一家团聚'),t('Sturm abgehängt','Outran the storm','躲过风暴')];
let trip={},record=false,validRide=true,lastHit=-1,replyAt=0,replyLeft=0;
function save(){
 const {trust,memory,hatches,genes,assisted,quality,adaptive,padding,sapphire,amber,route,period,ghost,photos,paws,beat,courage,weather,seen}=api;
 persist({trust,memory,hatches,genes,assisted,quality,adaptive,padding,sapphire,amber,route,period,ghost,photos,paws,beat,courage,weather,seen,runs,marks,challenge:api.challenge,herd:herd.snapshot()});
}
function remember(trust,memory){
 const n=int(trust,100,api.trust),m=int(memory,3,api.memory);
 if(api.trust!==n||api.memory!==m){api.trust=n;api.memory=m;save()}
}
let arriving=false,canWatch=false;
let phase='',inFlight=false,pulse=0,jumpTap=false,result='';
const pad=$('stick'),finger=pad.firstElementChild,canvas=$('canvas');
let ready=false, tilt=false, music=false;
let padId=null, manual=null, x=0,y=0,aimX=0,aimY=0;
let laneTap=null,lastSprint=false,laneTimer;
const controller={x:0,y:0,jump:false,sprint:false,rise:false};
const center=document.createElement('button');
center.id='centerView';center.type='button';center.hidden=true;
center.title=t('Kamera zentrieren','Recenter camera','视角回正');
center.setAttribute('aria-label',center.title);
center.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/><path d="M12 1v5m0 12v5M1 12h5m12 0h5"/></svg>';
$('hud').append(center);
function centerView(){
 manual=null;aimX=aimY=api.yaw=api.pitch=0;api.side=false;api.leaveCloseup();center.hidden=true;
}
// A drag on the canvas can suppress the following synthetic touch click.
      // Reset on direct contact, including when a second thumb holds the stick.
center.onpointerdown=e=>{
 if(e.button!==0)return;
 e.preventDefault();
 centerView();
};
center.onclick=centerView;
function look(yaw,pitch){
 api.yaw=Math.atan2(Math.sin(yaw),Math.cos(yaw));
 api.pitch=clamp(pitch,-.18,.5);
 center.hidden=Math.abs(api.yaw)+Math.abs(api.pitch)<.01;
}
let message='',until=0;
const held=new Set(), pointers=new Map();
const tiltRing=$('tiltRing'), steady=t('Handy kurz ruhig halten.','Hold your phone steady.','请保持手机静止片刻。');
let tiltFrame=null;
// Use the very same dead zone and smoothed values as the rider. The upper
// arc measures roll. The shorter right-hand arc measures fore/aft lean.
function tiltArc(id,marker,angle,vertical){
 const rad=angle*Math.PI/180, x=52*Math.cos(rad),y=52*Math.sin(rad);
 const end=vertical?[x,y]:[y,-x];
 $(id).setAttribute('d',angle?(vertical?'M52 0':'M0 -52')+'A52 52 0 0 '+(angle>0?1:0)+' '+end.map(n=>n.toFixed(2)).join(' '):'');
 $(marker).setAttribute('transform','rotate('+angle+')');
}
function drawTilt(){
 const roll=Math.round(100*sensor.value),pitch=Math.round(100*sensor.pitch);
 if(tiltRing.dataset.roll!==String(roll)||tiltRing.dataset.pitch!==String(pitch)){
   tiltRing.dataset.roll=roll;tiltRing.dataset.pitch=pitch;
   tiltArc('tiltRoll','tiltPhone',roll*.54,false);
   tiltArc('tiltPitch','tiltPoint',-pitch*.23,true);
   const side=roll<0?t('links','left','左'):t('rechts','right','右');
   const along=pitch<0?t('zurück','back','后'):t('vor','forward','前');
   const directions=[roll&&side+' '+Math.abs(roll)+' %',pitch&&along+' '+Math.abs(pitch)+' %'].filter(Boolean);
   tiltRing.setAttribute('aria-label',t('Neigung','Tilt','倾斜')+' · '+(directions.join(', ')||t('mittig','centered','居中')));
 }
 tiltFrame=requestAnimationFrame(drawTilt);
}
function syncTilt(){
 const on=tilt&&sensor.active&&sensor.ready&&api.mode===1&&api.mounted&&!arriving;
 tiltRing.hidden=!on;
 if(on){
   if(tiltFrame===null)drawTilt();
 }else if(tiltFrame!==null){
   cancelAnimationFrame(tiltFrame);tiltFrame=null;
   delete tiltRing.dataset.roll;delete tiltRing.dataset.pitch;
   tiltRing.removeAttribute('aria-label');
 }
}
const sensor=new RideSensor(signal=>{
 if(signal==='ready'){tilt=true;play();syncTilt();return}
 tilt=false;syncTilt();
 if(signal==='asking'||signal==='calibrate'){
   // Screen rotation recalibrates during the ride. Leave the stick usable.
   if(api.mode===1)return;
   set('subtitle',signal==='asking'?t('Bitte den Sensor freigeben.','Allow motion access.','请允许方向传感器。'):steady);
   set('go',t('Ohne Neigung','Skip tilt','不用倾斜'));show('tilt',false);
   return;
 }
 if(['missing','denied','lost'].includes(signal)){
  if(api.mode===1)note(notice,3700);
  else {menu();set('subtitle',notice)}
 }
});
const key=k=>held.has(k);
const button=id=>[...pointers.values()].includes(id);
const jumpHeld=()=>api.mounted&&(jumpTap||performance.now()<pulse||controller.jump||button('jump')||key('KeyJ')||key('KeyF'));
function tapJump(){jumpTap=true;pulse=performance.now()+130;if(!phase)emit('jump')}
function note(v,ms=1600){message=v;until=performance.now()+ms}
function pressed(id,v){$(id).setAttribute('aria-pressed',String(v))}
function release(keepLook=false){
 jumpTap=false;pulse=0;held.clear();pointers.clear();padId=manual=null;
 x=y=aimX=aimY=0;laneTap=null;lastSprint=false;finger.style.transform='';
 clearController();
 if(!keepLook){api.yaw=api.pitch=0;center.hidden=true}
 pressed('jump',false);pressed('rise',false);pressed('burst',false);
}
function getWeight(axis){
 if(!api.mounted)return 0;
 if(manual&&!manual.look)return axis==='x'?aimX:aimY;
 if(tilt)return axis==='x'?sensor.value:sensor.pitch;
 if(sidestep())return axis==='x'?stickTurn():0;
 return axis==='x'?api.turn*(phase?1:.82):clamp(y+controller.y)*.45;
}
const stickTurn=()=>clamp((laneTap??x)+controller.x);
const sidestep=()=>Math.min(y,controller.y)<-.93&&Math.abs(stickTurn())>.35&&!phase;
function album(){
 const showAlbum=ready&&!!window.Souvenir?.available&&api.mode!==1;
 show('album',showAlbum);
 document.body.classList.toggle('has-album',showAlbum);
}
window.addEventListener('albumchange',album);
function tap(px=-1,py=-1){
 api.tapX=px;api.tapY=py;api.patId++;
 emit('pat',{dino:herd.list[herd.mount]});
 const m=+document.body.dataset.travel;
 if(m<16||m>33||api.mode!==1||!api.mounted||document.body.dataset.cargo!=='true')return;
 const now=performance.now(), gap=(now-lastHit)/1000;
 if(music)ShoreSound.knock();
 if(lastHit>=0&&gap>=.07&&gap<=4.2){
   api.beat=clamp(gap,.16,.85);lastHit=-1;replyAt=now+340;replyLeft=2;save();
 }else lastHit=now;
}
const api=window.Saddle3D={
 challenge:profile.challenge===true,onIsland:false,islandData:'[]',islandView:'[]',islandRevision:0,
 get mountData(){return JSON.stringify(herd.list[herd.mount])},
 get eggData(){return JSON.stringify(activeEgg)},
 get caravanData(){return JSON.stringify(herd.companions(this.weather))},
 gates(hits,count,distance,lane,flash,cue='',target=null){
   if(!this.challenge||this.mode!==1)return;
   score=hits;passed=count;gateDistance=distance;gateLane=lane;gateFlash=flash;
   gateCue=cue;gateTarget=Number.isFinite(target)?clamp(target):null;
   const hud=$('gateScore');
   hud.dataset.hits=hits;
   hud.dataset.passed=count;
   hud.dataset.cue=cue;
   hud.dataset.flash=flash>0?'hit':flash<0?(missedAction()?'action':'miss'):'';
   set('gateScore',challengeNames[this.route]+' · '+score+'/5');
 },
 route:int(profile.route,2),period:int(profile.period,3),weather:int(profile.weather,8099),
 photos:profile.photos!==false,ghost:profile.ghost===true,courage:int(profile.courage,3),
 paws:int(profile.paws,3),seen:int(profile.seen,3),beat:Number.isFinite(profile.beat)?clamp(profile.beat,0,.85):0,
 get ghostData(){return runs[traces()]?.path||''},get tracks(){return marks[this.route]},
 get highFiveKnown(){return !!(this.paws&(1<<(this.eggGenes-1)))},
 get hasSeen(){return !!(this.seen&(1<<(this.eggGenes-1)))},
 tapX:-1,tapY:-1,echo:0,
 rememberPaw(px,py){
   this.paws|=1<<(this.eggGenes-1);
   $('paw').style.left=(100*px)+'%';$('paw').style.top=(100*py)+'%';
   save();
 },
 foot(){if(music)ShoreSound.knock()},
 souvenir(b64){if(this.photos)window.Souvenir?.store(b64)},
 logRide(path,tracks,brave,seconds,valid=true){
   validRide=valid;
   if(valid&&!api.retry&&path&&path.length<25000&&(!api.challenge||score>=4)&&seconds>0&&seconds<(runs[traces()]?.time??Infinity)){
     record=true;runs[traces()]={time:seconds,path}
   }
   marks[this.route]=tracks;
   this.courage=clamp(this.courage+(brave?1:0),0,3);
   save()
 },
 events(job,shortcut,used,streak,spring,rebound,near,high,quiet,stress,strap,sneezeAt,windup,perfect,care){
   trip={job,shortcut,used,streak,spring,rebound,near,high,quiet,stress,strap,sneezeAt,windup,perfect,care};
 },
 sapphire:int(profile.sapphire,100,50),amber:int(profile.amber,100,50),
 inspectBaby:false,fast:false,leaveCloseup(){api.inspectBaby=false;pressed('cam',api.side)},
 mode:0,roundId:0,patId:0,side:false,mounted:true,yaw:0,pitch:0,
 reduced:matchMedia('(prefers-reduced-motion:reduce)').matches,
 get compact(){return innerWidth>innerHeight&&innerHeight<=520},
 get weight(){return getWeight('x')},get lean(){return getWeight('y')},
 get autoLean(){return !tilt&&(!manual||manual.look)&&!sidestep()},
 get laneInput(){return this.assisted&&!phase&&!sidestep()&&(padId!==null||laneTap!==null||!!controller.x||!!controller.y)},
 get turn(){return clamp((sidestep()?0:stickTurn())+Number(key('KeyD')||key('ArrowRight'))-Number(key('KeyA')||key('ArrowLeft')))},
 get throttle(){return clamp(y+controller.y+Number(key('KeyW')||key('ArrowUp'))-Number(key('KeyS')||key('ArrowDown')))},
 get sprint(){return controller.sprint||button('burst')||key('ShiftLeft')||key('ShiftRight')},
 get rise(){return controller.rise||button('rise')||key('Space')},
 // Keep a short tap until the physics loop samples it. A missed display
 // frame must not swallow a tap or turn a catch into a second jump.
 get jump(){
  if(jumpTap){pulse=Math.max(pulse,performance.now()+16);jumpTap=false}
  return jumpHeld();
 },
 get catching(){return jumpHeld()},
 adaptive:profile.adaptive!==false,padding:int(profile.padding,2,1),
 get renderTier(){return this.adaptive?Math.min(this.quality,this.limit??2):this.quality},
 assisted:profile.assisted!==false,quality:int(profile.quality,2,touch.matches?0:1),
 trust:int(profile.trust,100,55),memory:int(profile.memory,3),
 hatches,genes:herd.list[herd.mount].genes,eggGenes:activeEgg.genes,retry:false,
 bookOnly(){
   if(ready)return;
   set('islandText',t('Zuchtbuch','Studbook','血统簿'));
   set('population',String(herd.list.length));
   show('island',true);
   document.body.dataset.bookOnly='true';
 },
 booted(){
   ready=true;delete document.body.dataset.bookOnly;
   set('islandText',copy.islandText);menu()
 },
 showRide(s,speed,warning,saves,landing,saved,balance,mud,done,seconds,offset,stand,mount,health,cargo,stage,emotion,energy,trust,memory,phase,dir,notice,slip,playHeading,airborne,
   coconut=-1,peek=0,tickle=-1,soothed=false,tapped=0,steps=0,soil='sand',gait='idle',storm=0,dirt=0,affection=0,recovery='',act='normal',intensity=0,stamp=0,sapphire=50,amber=50,home=0,thunder=0,watch=0){
  if(api.mode!==1)return;
  laneTap=null;
  if(this.sprint&&!lastSprint)emit('sprint');
  if(notice==='catch'&&document.body.dataset.notice!=='catch')emit('catch');
  lastSprint=this.sprint;
  document.body.dataset.lastTime=String(seconds);
  if(replyLeft&&performance.now()>=replyAt){
    replyAt=performance.now()+api.beat*1000;replyLeft--;
    api.echo++;
    if(music)ShoreSound.knock(true);
  }
  show('paw',trip.high>0&&!arriving);
  if(trip.high>0)$('paw').style.opacity=String(Math.min(1,trip.high*1.65));
  if(music)ShoreSound.update(s,api.mounted?speed:0,mud,saves,stage==='hatched',landing,cargo,stage,phase,offset,notice,health,coconut,peek,tickle,tapped,steps,soil,storm,soothed,act,intensity,stamp,home,thunder,{...trip,egg:api.eggGenes,energy,slip,route:api.route,sprint:api.sprint,record});
  const egg=int(health),stamina=int(energy);
  inFlight=!!airborne||trip.windup>0;
  document.body.dataset.airborne=String(inFlight);
  remember(trust,memory);
  Object.assign(document.body.dataset,{...trip,route:api.route,period:api.period,travel:s.toFixed(2),offset:offset.toFixed(2),balance:balance.toFixed(2),stand:stand.toFixed(2),mount:mount.toFixed(2),saves:String(saves),stage,cargo,health:egg,energy:stamina,trust:api.trust,memory:api.memory,phase,slip,heading:playHeading,emotion,notice,warning,coconut,peek,tickle,soothed,tapped,steps,soil,gait,storm,dirt,recovery,act,intensity,stamp,home,watch});
  if(stage==='arrival'){
   if(!arriving){arriving=true;release();sensor.stop();tilt=false;api.side=false;api.leaveCloseup();menu()}
   return;
  }
  canWatch=stage==='ride'&&peek>.3&&s<198&&!phase&&!airborne&&api.mounted;
  $('cam').dataset.baby=canWatch;
  const camTitle=canWatch?t('Das Baby anschauen','Look at the baby','看看宝宝'):labels.cam;
  if($('cam').title!==camTitle){$('cam').title=camTitle;$('cam').setAttribute('aria-label',camTitle)}
  show('print',stamp>0&&!arriving);
  if(stamp>0)$('print').style.opacity=String(Math.min(1,stamp*.96));

  $('trail').dataset.living=peek>.35;
  $('trail').dataset.pulse=notice==='knock'||notice==='sneeze'||replyLeft>0;
  if(stage==='hatched'||stage==='lost'){
   const won=stage==='hatched';
   api.mode=won?3:4;arriving=false;
   if(won){
    api.seen|=1<<(api.eggGenes-1);api.sapphire=int(sapphire);api.amber=int(amber);
    lastBorn=herd.rescue(api.challenge&&score>=4?score-3:0);api.hatches=lastBorn.id;save();
    const time=finishTime(seconds);
    renderResult(time,egg,saves);
    emit('finish',time);emit('hatch',{dino:lastBorn});
   }else{
    emit('fail');
    result=t('Eine sanfte Landung schützt das Ei.','Soft landings protect the egg.','轻柔落地可以保护蛋。')+
      ' · '+seconds.toFixed(1)+' s · '+saves+' '+t('abgefedert','soft landings','次缓冲');
   }
   tilt=false;sensor.stop();release();menu();return;
  }
  $('distance').value=s;set('metres',clamp(Math.floor(s),0,200)+' / 200 m');
  $('trail').dataset.egg=stage==='nest'?'nest':egg<100?'cracked':'full';
  set('shellLabel',stage==='nest'?t('Nest','Nest','巢'):egg+' %');
  set('region',s<44?t('Strand','Beach','沙滩'):s<85?t('Wald','Forest','丛林'):s<104?t('Schlamm','Mud','泥潭'):s<122?t('Bucht','Bay','海湾'):s<148?t('Brücke','Bridge','木桥'):t('Kap','Cape','海角'));
  set('mood',moods[emotion]||moods.calm);set('energy','ϟ '+stamina+' %');$('energy').dataset.low=stamina<25;
  guide(s,speed,warning,landing,saved,saves,phase,dir,notice,affection);
 }
};
const geneNames=['Mira',t('Saphir','Sapphire','蓝宝石'),t('Bernstein','Amber','琥珀')];
const traits=[t('Jade','Jade','翡翠'),t('Mehr Ausdauer','Extra stamina','耐力提升'),t('Bessere Balance','Better balance','平衡提升')];
const displayName=d=>d.id<3?geneNames[d.id]:d.name;
const trait=d=>d.id<3&&!d.rarity?traits[d.id]:
 (d.rarity===2?legendaryText+' · ':d.rarity===1?rareText+' · ':'')+
 (d.stamina>=d.balance?traits[1]:traits[2]);
function renderResult(time,egg,saves){
 const panel=$('subtitle');
 const cell=(title,value)=>{
   const span=document.createElement('span'),label=document.createElement('small'),n=document.createElement('strong');
   label.textContent=title;n.textContent=value;span.append(label,n);
   return span;
 };
 const badge=(text,kind)=>{
   const b=document.createElement('span');b.className=kind;b.textContent=text;return b;
 };
 const rider=displayName(herd.list[time.id]);
 const mode=(api.assisted?copy.easy:copy.free)+(api.challenge?' · '+copy.challengeLabel:'');
 const best=time.bestSeconds?time.bestSeconds.toFixed(2)+' s':'—';
 const special=[
   record?t('Streckenrekord','Course record','赛道纪录'):time.improved?t('Neue Bestzeit','New best','个人纪录'):'',
   !time.eligible?(api.challenge&&score<4?t('Für die Wertung 4/5','Need 4/5 to rank','需命中 4/5'):t('Ohne Wertung','Unranked','不计成绩')):'',
   trip.job===2?winLines[api.route]:'',trip.quiet?t('Schlafbrücke','Quiet bridge','安静过桥'):'',
   trip.used?t('Abkürzung','Shortcut','捷径'):'',
   api.challenge?score+'/5':'',api.challenge&&herd.reward?nextEgg+' · '+(herd.reward===2?legendaryText:rareText):''
 ].filter(Boolean);
 panel.dataset.track=time.track;panel.dataset.mode=time.mode;panel.dataset.mount=time.id;
 panel.replaceChildren(
   badge([rider,copy[time.track+'Name'],mode].join(' · '),'resultTrack'),
   cell(t('Zeit','Time','用时'),time.seconds.toFixed(2)+' s'),
   cell(t('Bestzeit','Best','最佳'),best),
   cell(t('Schale','Shell','蛋壳'),egg+' %'),
   cell(t('Sanft','Soft','缓冲'),String(saves)),
   badge((lastBorn.sex==='f'?'♀ ':'♂ ')+displayName(lastBorn)+' · '+trait(lastBorn)+' · '+t('Vertrauen','Trust','信任')+' '+api.trust+' %','resultBaby'),
   ...(special.length?[badge(special.join(' · '),'resultMedals')]:[])
 );
}
function mountChoices(){
 const select=$('mountChoice');
 if(select.options.length!==herd.list.length||!select.dataset.ready){
   select.replaceChildren(...herd.list.map(d=>new Option((d.sex==='f'?'♀ ':'♂ ')+displayName(d)+' · '+trait(d),String(d.id))));
   select.dataset.ready='true';
 }
 select.value=String(herd.mount);
}
// The trial owns the crossing and the result. The HUD only explains the
// decision and mirrors the suggested touch position, never steering for us.
const gateErrors={
 left:t('Links vorbei','Missed on the left','偏左错过'),
 right:t('Rechts vorbei','Missed on the right','偏右错过'),
 speed:t('Spur ✓ · Zu langsam','Line ✓ · Too slow','路线 ✓ · 速度不足'),
 jump:t('Spur ✓ · Sprung zu niedrig','Line ✓ · Jump too low','路线 ✓ · 跳得太低'),
 fall:t('Nicht im Sattel','Out of the saddle','未在鞍上')
};
function missedAction(){return gateCue==='jump'||gateCue==='speed'}
function trialCue(){
 if(!api.challenge||document.body.dataset.cargo!=='true')return '';
 if(gateFlash>0)return '✓ '+t('Treffer','Hit','命中')+' · '+score+'/5';
 if(gateFlash<0)return gateErrors[gateCue]||t('Verpasst','Missed','错过');
 if(gateDistance<0||gateDistance>16||passed>=5)return '';
 const way=gateLane<0?'← ':gateLane>0?'→ ':'';
 const metres=' · '+gateDistance+' m';
 if(gateCue==='jump')return way+t('Jetzt springen!','Jump now!','现在起跳！');
 if(gateCue==='speed')return way+t('Sprint halten!','Hold sprint!','按住冲刺！');
 if(gateCue==='ready'){
   return [t('Auf Kurs','On target','已对准'),t('Im Sprung','Jumping','跳跃中'),t('Tempo halten','Hold speed','保持速度')][api.route]+metres;
 }
 if(gateCue==='aim'){
   if(api.assisted&&gateTarget!==null&&Math.abs(gateTarget)<.18)return t('Zur Mitte','Center lane','回到中间')+metres;
   return way+t('Spur wechseln','Change lane','变道')+metres;
 }
 // Cached older scenes can still send the original five-argument signal.
 if(!gateCue&&api.route===1&&gateDistance<=3)return t('Jetzt springen!','Jump now!','现在起跳！');
 const action=api.route===1?jump:api.route===2&&gateDistance<=10?copy.burst:t('Tor','Gate','拱门');
 return way+action+metres;
}
function drawTrial(on){
 const active=on&&gateFlash===0&&gateDistance>=0&&gateDistance<=16&&passed<5;
 const marker=$('gateTarget');
 marker.hidden=!(active&&api.assisted&&gateTarget!==null);
 if(!marker.hidden){
   // Invert drive() including its deadzone, using the outer stick width.
   const fraction=.32*Math.sign(gateTarget)*(.11+.89*Math.abs(gateTarget));
   marker.style.left='calc('+((.5+fraction)*100)+'% + '+(4*fraction)+'px)';
   marker.dataset.aligned=gateLane===0?'yes':'no';
 }
 for(const [id,cue] of [['jump','jump'],['burst','speed']]){
   const b=$(id);
   if(active&&gateCue===cue)b.dataset.prompt='true';
   else delete b.dataset.prompt;
 }
}
function guide(s,speed,warning,landing,saved,saves,stunt,dir,code,affection){
 phase=stunt;
 const catchable=phase==='grip'||phase==='air';
 const gateText=trialCue();
 drawTrial(!!gateText&&!phase&&api.mounted&&!api.inspectBaby);
 const releaseNow=(trip.rebound>0&&api.rise)||landing>0||(warning<Math.max(.7,.27*speed)&&api.rise);
 const arrow=dir<0?'← ':dir>0?'→ ':'';
 let text='',tone='';
 if(api.inspectBaby&&!catchable){
   text=trip.high>0?'High five!':+document.body.dataset.watch<2.54?t('Tippe auf die Pfote!','Tap the paw!','轻点小爪子！'):'';
   tone='good';
 }else if(catchable){
   text=arrow+(touch.matches?t('Fangen halten!','Hold Catch!','按住抓住！'):t('J halten!','Hold J!','按住 J！'));
   tone='good';
 }else if(phase==='ground'){text=tips.thrown;tone='alert'}
 else if(phase==='return'){text=tips.rescue;tone='good'}
 else if(!api.mounted)text=affection>0?t('Ein vertrautes Stupsen','A friendly nudge','亲昵地蹭蹭'):touch.matches?t('Zum Streicheln ins Bild tippen','Tap to pet your mount','轻点画面抚摸坐骑'):t('B streicheln · E aufsitzen','B pet · E mount','B 抚摸 · E 上坐骑');
 else if(gateText){
   text=gateText;
   tone=gateFlash<0?(missedAction()?'gold':'alert'):gateFlash>0?'good':gateCue==='ready'?'':'gold';
 }
 else if(s>=17.6&&s<26&&api.mounted&&document.body.dataset.cargo==='true'){
   text=replyLeft?t('Es antwortet!','It answered!','它回应了！'):t('Klopf zweimal zurück!','Tap back twice!','轻点两次回应！');tone='good'
 }
 else if(trip.care>.1){text=t('Alles gut, Kleines?','All good, little one?','宝宝没事吧？')}
 else if(trip.spring>0){text=t('Schwung mitgenommen!','Spring boost!','借力成功！');tone='good'}
 else if(trip.shortcut&&s>=43&&s<55){text=t('← Abkürzung geöffnet','← Shortcut open','← 捷径开启');tone='good'}
 else if(trip.perfect>0){text=t('Perfekt!','Perfect!','完美！')+' × '+trip.streak;tone='good'}
 else if(trip.rebound>0&&api.rise){text=t('Jetzt loslassen!','Release now!','现在松开！');tone='good'}
 else if(trip.job===0&&((api.route===0&&s>82&&s<98)||(api.route===1&&s>55&&s<69))){
   text=(api.route===0?'→ ':'← ')+sides[api.route];tone='gold'
 }
 else if(trip.job===1&&((s>97&&s<104)||(s>68&&s<75))){text=api.route===0?t('Kiste an Bord!','Crate secured!','木箱已取！'):t('Es folgt dir!','It follows you!','它跟着你！');tone='good'}
 else if(trip.job===2&&((s>112&&s<118)||(s>154&&s<160))){text=winLines[api.route];tone='good'}
 else if(api.route===2&&s>138&&s<154&&trip.job===0){text=t('Zum Kap','To the cape','目标海角')+' · '+Math.max(0,37.0-(+document.body.dataset.lastTime)).toFixed(1)+' s';tone='gold'}
 else if(document.body.dataset.act==='sleep'&&s<148){text=t('Psst … sanft weiter','Shh … stay gentle','嘘……慢慢走')}
 else if(['bonk','sneeze','climb','peek','purr'].includes(code)){text=tips[code];tone=code==='bonk'?'gold':'good'}
 else if(saved>0){text='✓ '+t('Sanft gelandet','Soft landing','平稳落地')+' · '+saves;tone='good'}
 else if(releaseNow){text=t('Jetzt loslassen!','Release now!','现在松开！');tone='good'}
 else if(warning<=Math.max(3,2*speed)){
   text=api.rise?t('Halten …','Hold …','按住…'):touch.matches?t('Aufstehen gedrückt halten','Hold Rise','按住起身'):t('Leertaste halten','Hold Space','按住空格');
   tone='gold';
 }else if(code==='log'){
   text=touch.matches?t('Baumstamm · Springen oder umreiten','Log · Jump or go around','倒木 · 跳过或绕行'):t('Baumstamm · J oder umreiten','Log · J or go around','倒木 · 按 J 或绕行');
   tone='gold';
 }else if(code==='refuse'&&s<110){
   text=t('Zum Springen brauchst du Anlauf.','Get a running start to jump.','跳跃前需要助跑。');
 }else if(tips[code]){
   text=(code==='dry'?'':arrow)+tips[code];
   if(['hurt','slip','crash','bridgebreak','refuse','tired','shore'].includes(code))tone='alert';
   if(['nest','catch','rescue','bold'].includes(code))tone='good';
 }else if(dir){text=arrow+t('Zurück zum Weg','Back to the trail','回到小径');tone='gold'}
 else if(performance.now()<until)text=message;
 else if(s<11)text=touch.matches?t('Links lenken · Zum Nest bei 12 m','Steer on the left · Nest at 12 m','左侧转向 · 巢在 12 米处'):t('A/D lenken · Zum Nest bei 12 m','A/D to steer · Nest at 12 m','A/D 转向 · 巢在 12 米处');
 else if(s>153&&s<165)text=t('Der Leuchtturm ist in Sicht!','Lighthouse ahead!','看到灯塔了！');
 if(sensor.active&&!sensor.ready&&!catchable){text=steady;tone='gold'}
 set('hint',text);$('hint').dataset.tone=tone;
 set('rise',api.rise?(releaseNow?t('Loslassen','Release','松开'):t('Halten','Hold','按住')):rise);
 set('jump',catchable?grab:jump);$('jump').dataset.catch=catchable;
 $('mount').disabled=!!phase||inFlight;
 $('rise').disabled=$('burst').disabled=!!phase;
 pressed('rise',api.rise);pressed('burst',api.sprint);pressed('jump',jumpHeld());
 set('desktop',api.mounted?help:t('E  ·  Aufsitzen','E  ·  Mount','E  ·  上坐骑'));
}
function settings(){
 $('period').value=String(api.period);$('period').disabled=api.mode===2;
 $('ghost').checked=api.ghost;$('photos').checked=api.photos;
 const best=runs[traces()]?.time;
 set('best',best?t('Deine Bestzeit','Your best','最佳时间')+' · '+best.toFixed(2)+' s':api.challenge?t('Für die Profi-Bestzeit brauchst du vier Treffer ohne Neustart.','Score four hits in one full ride for a Pro time.','全程命中四次即可记录挑战成绩。'):t('Dein erster voller Ritt legt die Zeit vor.','Complete a full ride to set your time.','完整骑行一次，记录最佳成绩。'));
 for(const [i,name] of names.entries())pressed(name,api.route===i);
 $('adaptive').checked=api.adaptive;
 $('padding').value=String(api.padding);
 $('padding').disabled=api.mode===2;
 $('difficulty').value=api.assisted?'easy':'free';
 mountChoices();$('quality').value=String(api.quality);
 pressed('challenge',api.challenge);
 $('challenge').title=challengeNames[api.route];
 $('challenge').setAttribute('aria-label',copy.challengeLabel+' · '+challengeNames[api.route]);
 set('population',String(herd.list.length));
 $('mountChoice').disabled=api.mode===2||!api.hatches;
 $('difficulty').disabled=api.mode===2;
 set('difficultyInfo',api.assisted?t('Der Dino folgt dem Weg. Wähle am Stick direkt deine Spur. Tippe in die Mitte, um zurückzukehren. Bei Profi markiert die Raute am Stick die empfohlene Spur.','Your dino follows the trail. Pick a lane with the stick. Tap its center to return. In Pro the diamond marks the suggested lane.','恐龙跟随小径，用摇杆选择路线，点中心回正。挑战模式中菱形标出建议的路线。'):t('Du lenkst selbst. Nimm das Ei am Nest bei 12 m mit.','Steer yourself. Collect the egg at the 12 m nest.','自主转向，在 12 米处拾取蛋。'));
 const progress=api.hatches?t('Geschlüpft','Hatched','已孵化')+' '+api.hatches:t('Rette das Ei, um mit Saphir zu reiten.','Save the egg to ride with Sapphire.','保护蛋，解锁蓝宝石。');
 set('profile',t('Vertrauen','Trust','信任')+' '+api.trust+' % · '+t('Brückenangst','Bridge fear','桥梁恐惧')+' '+api.memory+'/3\n'+progress+(api.hatches?'\n'+t('Bindung','Bond','亲密度')+' · '+geneNames[1]+' '+api.sapphire+' %'+(api.hatches>1?' · '+geneNames[2]+' '+api.amber+' %':''):'') );
 set('controls',(touch.matches?phone+' '+t('Mit „Handy neigen“ balancierst du selbst. Am Stick zeigt das Handysymbol die seitliche Neigung, der weiße Punkt das Lehnen nach vorn oder hinten.','Choose “Tilt phone” to balance manually. On the stick, the phone shows sideways tilt and the white dot shows forward or backward lean.','选择“倾斜手机”手动保持平衡。摇杆上方的手机图标显示左右倾斜，右侧白点显示前后倾斜。'):help+' · '+desktop+' '+t('J oder F zum Springen und Fangen.','J or F to jump and catch.','按 J 或 F 跳跃或抓住。'))+'\n'+gamepadHelp);
 set('modeLabel',api.assisted?copy.easy:copy.free);
}
function menu(){
 syncTilt();
 const isRun=api.mode===1,paused=api.mode===2,won=api.mode===3,lost=api.mode===4;
 document.body.dataset.scene=isRun?(arriving?'arrival':'run'):won?'finish':lost?'lost':paused?'pause':'start';
 show('print',false);show('fast',isRun&&arriving);show('hud',isRun&&!arriving);show('card',!isRun);show('trail',isRun&&!arriving);show('island',ready&&!isRun&&!paused);
 show('gateScore',isRun&&!arriving&&api.challenge);
 document.body.dataset.challenge=String(api.challenge);
 if(api.challenge&&isRun)set('gateScore',challengeNames[api.route]+' · '+score+'/5');
 show('pause',isRun);show('cam',isRun&&!arriving);show('music',ready);show('settings',ready&&!isRun);
 show('choices',ready&&!isRun);show('tilt',!arriving&&!won&&!lost&&touch.matches);show('reset',paused);
 show('retry',lost);show('baby',won);
 show('paw',false);album();
 show('paths',ready&&!paused&&!isRun);
 if(isRun)return;
 settings();
 $('go').classList.toggle('sun',!lost&&!won);
 set('baby',t('Mit ','Ride with ','骑上')+displayName(lastBorn||activeEgg)+t(' reiten','',''));
 set('title',won?t('Geschlüpft!','Hatched!','孵化啦！'):lost?t('Das Ei zerbrach','The egg broke','蛋碎了'):paused?t('Verschnaufpause','Take a breath','休息片刻'):mission);
 const intro=api.challenge?trialIntro():t('Bring das Ei zum Leuchtturm.','Bring the egg to the lighthouse.','把蛋送到灯塔。')+'\n'+t('Extra','Bonus','额外任务')+' · '+sides[api.route];
 if(!won)set('subtitle',lost?result:paused?(touch.matches?phone:desktop):intro);
 $('island').title=copy.islandText+' · '+displayName(herd.list[herd.mount]);
 if(won&&lastBorn)$('island').dataset.newborn='true';else delete $('island').dataset.newborn;
 set('go',won||lost?t('Neuer Ritt','New ride','重新骑行'):paused?t('Weiter','Resume','继续'):t('Losreiten','Ride','出发'));
}
// The preference is separate from the active audio graph. Loading a profile
// never creates a context. First playback stays inside a real user gesture.
const soundKey='ttk.coast.sound.v1';
const sliders=[
 ['master',t('Gesamt','Master','总音量'),100],
 ['voices',t('Dino-Laute','Dino voices','恐龙叫声'),100],
 ['music',t('Musik','Music','音乐'),75],
 ['effects',t('Effekte','Effects','音效'),90],
 ['ambient',t('Umgebung','Ambience','环境音'),85]
];
let stored;
try{stored=JSON.parse(localStorage.getItem(soundKey))}catch{}
const mix={enabled:stored?.enabled!==false,media:stored?.media===true,track:['route','restlicht','heart','auto'].includes(stored?.track)?stored.track:'auto'};
const audioSession=navigator.audioSession;
const mediaSupported=!!audioSession&&'type' in audioSession;
let audioError=false,testing=false,mediaActive=false;
const soundOn=()=>mix.enabled&&mix.master>0&&sliders.slice(1).some(([k])=>mix[k]>0);
function mediaMode(active){
 if(!mediaSupported||mediaActive===active)return;
 try{
   audioSession.type=active?'playback':'auto';
   mediaActive=active;
 }catch{mix.media=false;$('mediaSound').checked=false;show('mediaChoice',false)}
}
function drawSound(){
 const on=soundOn(),blocked=on&&(audioError||((api.mode===1||testing)&&ShoreSound.state!=='running'));
 pressed('music',on&&!blocked);
 $('music').dataset.blocked=blocked;
 $('music').title=blocked?t('Ton erneut starten','Retry audio','重试声音'):on?t('Stummschalten','Mute','静音'):t('Ton einschalten','Unmute','开启声音');
 $('music').setAttribute('aria-label',blocked?$('music').title:labels.music);
 pressed('soundPower',on);
 set('soundPower',on?t('Ton an','On','声音开'):t('Ton aus','Off','声音关'));
 set('testLabel',on?t('Ton testen','Test sound','测试声音'):t('Einschalten und testen','Enable and test','开启并测试'));
 set('soundStatus',blocked?t('Ton unterbrochen. Zum Starten erneut tippen.','Audio paused. Tap to retry.','声音已中断，轻点重试。'):
   testing?t('Nichts zu hören? Prüfe Medienlautstärke und Lautlosmodus.','No sound? Check media volume and silent mode.','没有声音？请检查媒体音量和静音模式。'):'');
}
function applyMix(saveMix=true){
 const values={};
 for(const [k] of sliders){
   values[k]=mix[k]/100;
   const field=$('level-'+k);
   field.value=String(mix[k]);
   field.setAttribute('aria-valuetext',mix[k]+' %');
   set('percent-'+k,mix[k]+' %');
 }
 ShoreSound.setLevels({...values,enabled:mix.enabled,track:mix.track});
 if(!soundOn())silence();
 if(saveMix)try{localStorage.setItem(soundKey,JSON.stringify(mix))}catch{}
 drawSound();
}
function silence(){
 music=testing=audioError=false;
 ShoreSound.stop();
 mediaMode(false);
}
function startSound(action){
 if(action==='enable')ShoreSound.family?.(herd,herd.list[herd.mount],activeEgg);
 if(!soundOn())return;
 mediaMode(mix.media);
 testing=action==='preview';
 music=action==='enable';
 audioError=!ShoreSound[action]();
 drawSound();
}
function enableMix(){
 mix.enabled=true;
 if(!mix.master)mix.master=100;
 if(!soundOn())for(const [k,,value] of sliders)mix[k]=value;
 applyMix();
}
function toggleSound(){
 if(soundOn()&&$('music').dataset.blocked!=='true'){
   mix.enabled=false;applyMix();
 }else{
   enableMix();
   startSound(api.mode===1?'enable':'preview');
 }
}
for(const [k,title,fallback] of sliders){
 mix[k]=int(stored?.[k],100,fallback);
 const label=document.createElement('label'),name=document.createElement('span');
 const input=document.createElement('input'),percent=document.createElement('span');
 name.textContent=title;
 input.type='range';input.min='0';input.max='100';input.id='level-'+k;
 label.htmlFor=input.id;percent.id='percent-'+k;percent.setAttribute('aria-hidden','true');
 input.oninput=()=>{
   mix[k]=Number(input.value);
   if(k==='master'&&mix.master)mix.enabled=true;
   applyMix();
 };
 label.append(name,input,percent);$('levels').append(label);
}
const trackRow=document.createElement('label'),trackSelector=document.createElement('select');
trackRow.textContent=t('Musikauswahl','Soundtrack','背景音乐');
trackSelector.id='musicTrack';trackRow.htmlFor=trackSelector.id;
trackSelector.append(
 new Option(t('Auto · Restlicht im Profi-Modus','Auto · Restlicht in Pro','自动 · 挑战模式播放余晖'),'auto'),
 new Option(t('Strecke','Course music','赛道音乐'),'route'),
 new Option(t('Herz der Herde','Heart of the Herd','群心'),'heart'),
 new Option(t('Restlicht','Restlicht','余晖'),'restlicht'));
trackSelector.value=mix.track;
trackSelector.onchange=()=>{mix.track=trackSelector.value;applyMix()};
trackRow.append(trackSelector);$('mixer').append(trackRow);
show('mediaChoice',mediaSupported);
$('mediaSound').checked=mix.media;
$('mediaSound').onchange=()=>{
 mix.media=$('mediaSound').checked;
 if(testing)mediaMode(mix.media);
 applyMix();
};
$('testSound').onclick=()=>{enableMix();startSound('preview')};
$('soundPower').onclick=toggleSound;
$('options').addEventListener('close',()=>{if(api.mode!==1){silence();drawSound()}});
addEventListener('shoresoundstate',drawSound);
function retryAudio(e){
 if(api.mode!==1||!music||ShoreSound.state==='running'||document.hidden||$('music').contains(e.target))return;
 audioError=!ShoreSound.unlock();
 drawSound();
}
for(const event of ['pointerdown','pointerup','keydown'])document.addEventListener(event,retryAudio,true);
applyMix(false);
function play(retry=false){
 if(api.mode===1||!ready||$('options').open||api.onIsland||$('keepsakes')?.open)return;
 if(!currentProfile())return;
 if(api.mode===3||api.mode===4)restart(retry);
 if(!tilt)sensor.stop();
 const resume=api.mode===2;
 release(resume);api.mode=1;startSound('enable');menu();
 emit(resume?'resume':'start',{dino:herd.list[herd.mount],route:api.route});
 canvas.focus({preventScroll:true});
}
function pause(reason='manual'){
 if(api.mode!==1)return;
 document.body.dataset.pauseReason=reason;
 api.mode=2;release(true);sensor.stop();tilt=false;silence();drawSound();menu();emit('pause');
}
function restart(retry=false){
 release();sensor.stop();tilt=false;until=0;phase='';inFlight=false;
 arriving=canWatch=false;api.fast=api.inspectBaby=false;pressed('fast',false);set('fast',copy.fast);
 api.mode=0;api.retry=retry;api.mounted=true;api.side=false;
 if(!retry){
   if(document.body.dataset.stage==='hatched'||document.body.dataset.stage==='lost'||document.body.dataset.scene==='pause')api.weather=(api.weather+1)%8100;
   activeEgg=herd.egg();api.eggGenes=activeEgg.genes;
 }
 score=passed=gateLane=gateFlash=0;gateDistance=-1;
 gateCue='';gateTarget=null;drawTrial(false);
 Object.assign($('gateScore').dataset,{flash:'',cue:'',hits:'0',passed:'0'});
 replyLeft=0;lastHit=-1;trip={};record=false;validRide=!retry;save();emit('menu');
 api.roundId++;
 pressed('cam',false);mountLabel();silence();drawSound();menu();
 $('mount').disabled=false;set('hint','');
}
function swap(){
 if(api.mode!==1||arriving)return;
 if(api.inspectBaby){api.leaveCloseup();return}
 if(canWatch){centerView();api.inspectBaby=true;pressed('cam',true);return}
 api.side=!api.side;pressed('cam',api.side);
}
function mountLabel(){
 syncTilt();
 set('mount',api.mounted?t('Absteigen','Dismount','下坐骑'):t('Aufsitzen','Mount','上坐骑'));
 show('stick',api.mounted);show('actions',api.mounted);
}
function toggleMount(){
 if(api.mode!==1||arriving||phase||inFlight||jumpHeld())return;
 api.leaveCloseup();
 api.mounted=!api.mounted;release(true);mountLabel();
}
mountLabel();
$('fast').onclick=()=>{api.fast=!api.fast;pressed('fast',api.fast);set('fast',api.fast?t('Normaltempo','Normal speed','正常速度'):copy.fast)};
$('go').onclick=()=>play();$('pause').onclick=()=>pause();$('reset').onclick=()=>restart();$('cam').onclick=swap;
$('retry').onclick=()=>{if(api.mode===4)play(true)};
function chooseMount(id){
 herd.mount=id;herd.normalize();api.genes=herd.list[herd.mount].genes;
}
function updateHerd(){
 chooseMount(herd.mount);
 if(api.mode===0){activeEgg=herd.egg();api.eggGenes=activeEgg.genes;api.roundId++}
 save();settings();
}
function selectVisitor(id,source=herd,displayData=null){
 const selected=source.list[id]||source.list[0];
 const family=displayData||[selected,...selected.parents.map(p=>source.list[p]),source.list[0],...source.list.slice(-7).reverse()];
 api.islandData=JSON.stringify([...new Set(family)].slice(0,7));
 api.islandRevision++;
}
let islandChanged=false;
function leaveIsland(){
 api.onIsland=false;api.islandSection='';api.islandView='[]';delete document.body.dataset.island;ShoreSound.island?.(false);
 if(!ready)return;
 if(api.mode===4&&islandChanged)restart();else menu();
}
function openIsland(start='',fromGesture=false){
 if(api.onIsland||api.mode===1||api.mode===2)return;
 sensor.stop();tilt=false;release();silence();
 selectVisitor(herd.list.length-1);
 islandChanged=false;api.onIsland=true;document.body.dataset.island='true';
 if(fromGesture)ShoreSound.island?.(true);
 Nursery.open(herd,{select:selectVisitor,change(){islandChanged=true;updateHerd()},close:leaveIsland,
  ride(id){chooseMount(id);leaveIsland();play()}},start);
}
$('island').onclick=()=>openIsland(ready?'':'herde',true);
// The family book is useful even while the 3D engine is still starting.
const firstBook=new URL(location.href).searchParams.get('buch');
if(firstBook==='kivi'||firstBook==='herde')openIsland(firstBook);
$('baby').onclick=()=>{if(api.mode===3&&lastBorn){chooseMount(lastBorn.id);play()}};
$('challenge').onclick=()=>{
 if(api.mode===1||api.mode===2)return;
 api.challenge=!api.challenge;
 if(api.mode===4)restart();else if(api.mode===0)api.roundId++;
 save();menu();
};
$('settings').onclick=()=>{sensor.stop();tilt=false;menu();$('options').showModal();$('options').scrollTop=0};
$('difficulty').onchange=()=>{api.assisted=$('difficulty').value==='easy';if(api.mode===0)api.roundId++;save();settings()};
for(const [i,name] of names.entries())$(name).onclick=()=>{
 if(api.mode===1||api.mode===2||i===api.route)return;
 api.route=i;save();
 if(api.mode===4)restart();else if(api.mode===0)api.roundId++;
 menu();
};
$('period').onchange=()=>{api.period=Number($('period').value);if(api.mode===0)api.roundId++;save()};
$('ghost').onchange=()=>{api.ghost=$('ghost').checked;save()};
$('photos').onchange=()=>{api.photos=$('photos').checked;save()};
$('adaptive').onchange=()=>{api.adaptive=$('adaptive').checked;save()};
$('padding').onchange=()=>{api.padding=Number($('padding').value);save()};
$('quality').onchange=()=>{api.quality=Number($('quality').value);save()};
$('mountChoice').onchange=()=>{chooseMount(Number($('mountChoice').value));if(api.mode===4)restart();else updateHerd()};
$('music').onclick=toggleSound;$('mount').onclick=toggleMount;
$('tilt').onclick=()=>{startSound('prime');sensor.start()};
$('reload').onclick=()=>location.reload();
touch.addEventListener('change',()=>{if(api.mode!==1&&ready)menu()});
function drive(e){
 const r=pad.getBoundingClientRect();
 const a=(e.clientX-r.left-r.width/2)/(.32*r.width),b=(r.top+r.height/2-e.clientY)/(.32*r.height);
 // A diagonal can reach the outer lane without sacrificing speed or braking.
 const axis=v=>Math.sign(v)*clamp((Math.abs(v)-.11)/.89,0,1);
 x=axis(a);y=axis(b);
 const k=Math.max(1,Math.hypot(x,y));
 finger.style.transform='translate('+x*r.width*.29/k+'px,'+(-y*r.height*.29/k)+'px)';
}
// Suppress the browser's touch callout and compatibility mouse events only on
// the stick. Keep the rest of the page, including range inputs, native.
pad.addEventListener('touchstart',e=>{if(e.cancelable)e.preventDefault()},{passive:false});
pad.onpointerdown=e=>{
 if(api.mode!==1||!api.mounted||arriving||padId!==null)return;
 e.preventDefault();
 laneTap=null;
 padId=e.pointerId;pad.setPointerCapture(padId);drive(e);
};
pad.onpointermove=e=>{if(e.pointerId===padId)drive(e)};
equalEnd(pad,e=>{
 if(e.pointerId!==padId)return;
 // A tap may begin and end between two physics frames. Keep the chosen
 // lane for one HUD tick, never continuing throttle or a cancelled drag.
 if(e.type==='pointerup'&&api.laneInput){
   laneTap=x;
   clearTimeout(laneTimer);
   laneTimer=setTimeout(()=>{laneTap=null},160);
 }
 x=y=0;padId=null;finger.style.transform='';
});
function equalEnd(el,fn){el.onpointerup=el.onlostpointercapture=el.onpointercancel=fn}
for(const id of ['rise','burst','jump']){
 const el=$(id);
 el.onpointerdown=e=>{
   if(api.mode!==1||!api.mounted||arriving||el.disabled)return;
   if(id==='jump')tapJump();
   pointers.set(e.pointerId,id);el.setPointerCapture(e.pointerId);
   pressed(id,true);
 };
 equalEnd(el,e=>{
   pointers.delete(e.pointerId);
   pressed(id,id==='rise'?api.rise:id==='burst'?api.sprint:jumpHeld());
 });
}
canvas.onpointerdown=e=>{
 if(api.mode!==1||arriving||manual)return;
 manual={id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp,drag:false,
   yaw:api.yaw,pitch:api.pitch,look:e.pointerType!=='mouse'||e.button===2,canTap:e.button!==2};
 canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove=e=>{
 if(manual?.id!==e.pointerId)return;
 const dx=e.clientX-manual.x,dy=e.clientY-manual.y;
 if(!manual.drag&&Math.hypot(dx,dy)<8)return;
 manual.drag=true;
 if(manual.look){
   if(api.inspectBaby)api.leaveCloseup();
   look(manual.yaw+dx*.009,manual.pitch+dy*.004);
 }
 else {aimX=clamp(dx/96);aimY=clamp(-dy/96)}
};
equalEnd(canvas,e=>{
 if(manual?.id!==e.pointerId)return;
 if(e.type==='pointerup'&&manual.canTap&&!manual.drag&&e.timeStamp-manual.time<780&&!phase&&api.mode===1){
   const b=canvas.getBoundingClientRect();tap((e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height);
 }
 manual=null;aimX=aimY=0;
});
document.oncontextmenu=e=>e.preventDefault();
addEventListener('keydown',e=>{
 if(newer.open||e.metaKey||e.ctrlKey||e.altKey||!ready||$('options').open||api.onIsland||$('keepsakes')?.open)return;
 if(api.mode!==1){
  if(!e.repeat&&e.code==='Enter'&&!e.target.closest('button,a'))play();
  return;
 }
 if(e.code==='Escape'){pause('keyboard');return}
 if(arriving){if(!e.repeat&&e.code==='Space'){e.preventDefault();$('fast').click()}return}
 if(!e.repeat&&e.code==='KeyC')swap();
 if(!e.repeat&&e.code==='KeyR')centerView();
 if(!e.repeat&&e.code==='KeyE')toggleMount();
 if(!e.repeat&&e.code==='KeyB'&&!phase)tap();
 if(['KeyJ','KeyF','KeyW','KeyS','KeyA','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','ShiftLeft','ShiftRight'].includes(e.code)){
  if(!e.repeat&&(e.code==='KeyJ'||e.code==='KeyF')&&api.mounted)tapJump();
  e.preventDefault();held.add(e.code);
 }
},true);
addEventListener('keyup',e=>held.delete(e.code),true);
// Poll a standard gamepad only while connected. Edge actions are independent
// of the render rate. Losing the pad releases its axes without dropping touch.
let polling=false,lastPadFrame=0,previousButtons=[];
function clearController(){
 controller.x=controller.y=0;controller.rise=controller.sprint=controller.jump=false;
}
function readController(now){
 let g;
 try{g=Array.from(navigator.getGamepads()).find(p=>p?.connected&&p.mapping==='standard')}catch{}
 if(!g){clearController();polling=false;previousButtons=[];return}
 requestAnimationFrame(readController);
 const dt=clamp((now-lastPadFrame)*.001,0,.05);
 lastPadFrame=now;
 const down=g.buttons.map(b=>b.pressed);
 const hit=i=>down[i]&&!previousButtons[i];
 if(!document.hidden&&!api.onIsland&&!$('options').open&&!newer.open&&!$('keepsakes')?.open){
   if(hit(9)){
     if(api.mode===1)pause('gamepad');else if(api.mode===2)play();
   }else if(api.mode===1&&!arriving){
     const axis=i=>{
       const value=g.axes[i]||0;
       return Math.sign(value)*clamp((Math.abs(value)-.15)/.85,0,1);
     };
     if(hit(3))toggleMount();
     if(hit(11))centerView();
     if(hit(5))swap();
     if(hit(4)&&!phase)tap();
     if(!manual&&(axis(2)||axis(3)))look(api.yaw+dt*axis(2)*2.8,api.pitch+dt*axis(3));
     if(api.mounted){
       controller.x=axis(0)||Number(!!down[15])-Number(!!down[14]);
       controller.y=-axis(1)||Number(!!down[12])-Number(!!down[13]);
       controller.sprint=!!down[1];controller.rise=!!down[2];controller.jump=!!down[0];
       if(hit(0))tapJump();
     }
   }
 }
 previousButtons=down;
}
function watchController(){
 if(!polling&&navigator.getGamepads&&window.requestAnimationFrame){
   polling=true;requestAnimationFrame(readController);
 }
}
addEventListener('gamepadconnected',watchController);
watchController();
function inactive(event){
 if(api.mode===1){pause(event.type);return}
 sensor.stop();tilt=false;silence();drawSound();
 if(ready)menu();
}
// A visible touch window can lose focus mid-drag. Keep pointer capture
// until pointerup / cancel. A real tab or app switch still pauses the ride.
addEventListener('blur',()=>{
 held.clear();
 if(api.mode===1&&!touch.matches&&padId===null)pause('blur');
});
addEventListener('pagehide',inactive);
document.addEventListener('visibilitychange',e=>{if(document.hidden)inactive(e)});
})();
