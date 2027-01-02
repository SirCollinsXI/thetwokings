import {createRide,step,leg,district,corners,pack,earned,gold,encode,maxSteps,scenicStages,scenicBends} from './vfr-core.js';
import {pit} from './vfr-pit.js';
import {createLeague} from './vfr-league.js';
import {createMotor} from './vfr-audio.js';
import {createRoad} from './vfr-road.js';

const lang=Reise.lang(),speedrun=Reise.speed();
const tr=(de,en,zh)=>lang==='en'?en:lang==='zh'?zh:de;
const $=id=>document.getElementById(id);
const text=(name,str)=>{const a=$(name),v=String(str);if(a.textContent!==v)a.textContent=v};
const label=(id,title)=>{$(id).title=title;$(id).setAttribute('aria-label',title)};
const r=Math.round,clamp=(n,x,y)=>Math.min(y,Math.max(x,n));
const decimal=n=>lang==='de'?String(n).replace('.',','):String(n);
const chron=n=>Math.floor(n/7200)+':'+String(Math.floor(n/120)%60).padStart(2,'0')+
 (lang==='de'?',':'.')+String(Math.floor(n%120*100/120)).padStart(2,'0');
const gap=n=>(n>0?'+':'')+decimal((n*step).toFixed(2))+' s';
function get(key,def){try{return JSON.parse(localStorage.getItem(key))??def}catch{return def}}
function set(key,v){try{localStorage.setItem(key,JSON.stringify(v))}catch{}}
const mix=get('gb.mix.v1',{}),mixVolume=Number((mix.volume??.55)*(mix.sfx?.level??1));
const soundV4=createMotor(mixVolume>0?clamp(mixVolume,0,1):.55);
let silent=mix.muted||mix.sfx?.enabled===false||mixVolume===0;
// Transfer the second bank before the first throttle gesture. Decoding
// and AudioContext activation still happen inside unlock().
if(!silent)soundV4.prepare();
const ride=createRide(),m=ride.m,canvas=$('view'),road=createRoad(canvas,ride);
let ghostAhead=false,course='tour',mode='ready',auto=true,command=0,dirty=true,last=0,bank=0;
const queue=new URLSearchParams(location.search);
const scenic=queue.get('enter')==='scenic'&&!speedrun;
const stages=[
 tr('Thann','Thann','坦恩'),
 tr('Altmühltal','Altmühl Valley','阿尔特米尔河谷'),
 tr('Fränkische Schweiz','Franconian Switzerland','弗兰肯瑞士'),
 tr('Landstraße','Country road','乡间公路'),
 tr('Autobahn','Autobahn','高速公路'),
 tr('Alpenvorland','Alpine foothills','阿尔卑斯山麓'),
 tr('Tunnel','Tunnel','隧道'),
 tr('Brenner','Brenner Pass','布伦纳山口')
];
const stageHints=[
 tr('Kopfsteinpflaster','Cobbles','石板路'),
 tr('Enge Brücke','Narrow bridge','窄桥'),
 tr('Wechselkurven','S-bends','连续弯道'),
 tr('6. Gang','6th gear','六挡'),
 tr('Spurwechsel','Lane changes','变道'),
 tr('Steigung und Regen','Climb and rain','上坡与降雨'),
 tr('Gegenverkehr','Oncoming traffic','对向来车'),
 tr('Vor der Kehre bremsen','Brake before the turn','入弯前刹车')
];
const rig=pit(ride,tr,get,set,chron,()=>{paced=true;select('tour')});
let paced=scenic,idealPreference=get('gb.vfr.ideal.v2',null);
const league=createLeague({lang,m,chron,launchRace:rival=>{paced=false;select('tour',rival)}});
const names={
 tour:tr('Passfahrt','Pass ride','山路赛'),
 straight:tr('Testgerade','Test straight','直道测试'),
 practice:tr('Regentraining','Wet practice','雨中训练')
};
const tips={
 gear:tr('Gang','Gear','挡'),
 neutral:tr('N · − für Gang 1','N · − for first gear','N · − 挂一挡'),
 redline:tr('Drehzahl zu hoch','RPM too high','转速过高'),
 wide:tr('Früher einlenken','Lean in sooner','提早入弯'),
 clean:tr('Saubere Kurve','Clean bend','完美过弯'),
 glance:tr('Streifkontakt','Glancing contact','擦碰'),
 hit:tr('Kontakt · Tempoverlust','Contact · Speed loss','碰撞减速'),
 pass:tr('Überholt +1','Overtake +1','超车 +1'),
};
// Views never change the input tape, simulation or ghost. Only the
// forward cameras are preferences. Only a quick tap latches the rear view.
const cameras={
 chase:tr('Verfolgung','Chase','跟车视角'),
 near:tr('Verfolgung nah','Close chase','近距跟车'),
 cockpit:tr('Cockpit','Cockpit','仪表视角'),
 helmet:tr('Helm','Helmet','头盔')
};
const rearName=tr('Rückblick','Rear view','后视');
const side=get('WernerMuehlen02.side',null);
const swapped=side===1||(side!==0&&get('gb.controls.v1',{}).leftHand===true);
const throttleSide=swapped?tr('links','left','左'):tr('rechts','right','右');
const steerSide=swapped?tr('rechts','right','右'):tr('links','left','左');
const fixedKey='gb.vfr.fixed.v1';
let floating=!get(fixedKey,!(navigator.maxTouchPoints||matchMedia('(pointer:coarse)').matches));
let startTip='';
const viewNames=Object.keys(cameras),cameraChoice=$('cameraChoice'),backButton=$('lookBack');
const modeKey='gb.vfr.camera.v3';
const savedCamera=viewNames[get(modeKey,0)];
let camera=viewNames.includes(savedCamera)?savedCamera:'chase',rear=false,rearPointer=null,rearPad=false;
let passed=0,mirrorUntil=0,viewNotice='',noticeTimer,rearTap=false,downAt=0;
function selectView(next,remember=true){
 camera=next;
 cameraChoice.value=camera;
 text('cameraText',tr('Sicht','View','视角')+' '+(viewNames.indexOf(camera)+1)+'/4');
 text('cameraName',cameras[camera]);
 label('camera',tr('Kamera wechseln','Switch camera','切换视角')+' (C) · '+cameras[camera]);
 if(remember){
  set(modeKey,viewNames.indexOf(camera));rearTap=false;lookBack();
  viewNotice=cameras[camera];clearTimeout(noticeTimer);
  noticeTimer=setTimeout(()=>{viewNotice='';dirty=true},1150)
 }
 dirty=true
}
function cycleCamera(){selectView(viewNames[(viewNames.indexOf(camera)+1)%viewNames.length])}
function lookBack(){
 const active=rearTap||rearPointer!==null||held.has('KeyB')||held.has('backSpace')||held.has('backEnter')||rearPad;
 if(active===rear)return;
 rear=active;text('cameraName',rear?rearName:cameras[camera]);backButton.setAttribute('aria-pressed',String(rear));dirty=true
}
cameraChoice.onchange=()=>selectView(cameraChoice.value);
$('camera').onclick=cycleCamera;
backButton.onpointerdown=e=>{
 if(e.button!==0||rearPointer!==null)return;
 e.preventDefault();downAt=e.timeStamp;backButton.setPointerCapture(e.pointerId);rearPointer=e.pointerId;lookBack()
};
backButton.onpointerup=backButton.onpointercancel=backButton.onlostpointercapture=e=>{
 if(rearPointer!==e.pointerId)return;
 rearTap=e.type==='pointerup'&&e.timeStamp-downAt<230&&!rearTap;
 rearPointer=null;lookBack()
};
// A touch tap can synthesize a click with detail 0. Only non-pointer
// activations (e.g. assistive technology) need the separate click path.
backButton.onclick=e=>{if(!e.pointerType&&e.detail===0){rearTap=!rearTap;lookBack()}};
backButton.oncontextmenu=e=>e.preventDefault();
const lines=[
 tr('Auge oder C · Ansicht wechseln. Tippe für den Rückblick auf den Spiegel. Halte den Spiegel oder B für einen kurzen Blick zurück. Nach dem Überholen erscheint kurz ein Spiegel.','Tap the eye or press C to switch views. Tap the mirror to toggle the rear view or hold it or B to glance back. A mirror appears briefly after passing.','点眼睛图标或按 C 切换视角。轻点后视镜切换，按住后视镜或 B 向后看。超车后会短暂显示后视镜。'),
 tr('Gamepad · X / □ wechselt die Kamera. Halte B / ○ für den Rückblick.','Controller · X / □ switches camera. Hold B / ○ to look back.','手柄 · X / □ 切换视角，按住 B / ○ 向后看。'),
 tr('Setze die Daumen frei ins Bild. Ziehe '+steerSide+' seitwärts zum Lenken. Ziehe '+throttleSide+' nach oben für Gas oder nach unten zum Bremsen. Lass los zum Rollen. Mit festen Reglern tippst du stattdessen direkt auf die gewünschte Position.','Place your thumbs anywhere on the road. Slide sideways on the '+steerSide+' to steer. Slide up on the '+throttleSide+' for throttle or down to brake. Release to coast. With fixed sliders, tap a position directly.','双指可在画面上自由落点。'+steerSide+'侧横移转向，'+throttleSide+'侧上推加速，下拉刹车，松开滑行。选择固定滑杆后可直接点击位置。'),
 tr('Peile das Tempo neben dem Pfeil an. Bremse vor der Kurve und lenke sanft ein. Bei Regen bleibt weniger Grip. Bleib innerhalb der Linien und überhole vier Fahrzeuge ohne Kontakt.','Aim for the speed by the arrow. Brake before a bend and ease into the turn. Rain reduces grip. Stay inside the lines and pass four vehicles without contact.','按箭头旁的建议速度行驶。入弯前减速，平稳转向。雨天抓地力减弱。保持在路内，安全超越四辆车。'),
 tr('Tippe auf Automatik zum Schalten von Hand. Im Stand bringt − dich von 1 auf N. Aus N geht es mit − in den ersten oder mit + in den zweiten Gang.','Tap Auto for manual shifting. At rest, press − to go from 1 to N. From N, press − to select first gear or + for second.','点击自动切换为手动。停车后按 − 从一挡进入空挡。空挡时按 − 进一挡，按 + 进二挡。'),
 tr('Tasten · A/D lenken, W/S Gas und Bremse, Q/E schalten, M Schaltmodus, P Pause, R Neustart, T Ton. Auch mit Pfeiltasten.','Keys · A/D steer, W/S accelerate and brake, Q/E shift, M gearbox, P pause, R restart, T sound. Arrow keys also work.','键盘 · A/D 转向，W/S 油门和刹车，Q/E 换挡，M 切换挡位模式，P 暂停，R 重新开始，T 声音。也可用方向键。'),
 tr('Maus · Im Bild lenken, Linksklick Gas, Rechtsklick Bremse.','Mouse · Steer in the picture, left button for throttle and right button to brake.','鼠标 · 在画面中转向，左键加速，右键刹车。'),
 tr('Gamepad · Linker Stick lenkt, R2/RT Gas, L2/LT Bremse, L1/R1 schalten, Y/△ Schaltmodus, Start Pause.','Gamepad · Left stick to steer, R2/RT throttle, L2/LT brake, L1/R1 shift, Y/△ gearbox, Start pauses.','手柄 · 左摇杆转向，R2/RT 加速，L2/LT 刹车，L1/R1 换挡，Y/△ 切换挡位模式，Start 暂停。')
];
const awardInfo=[
 tr('Brenner erreicht','Reach Brenner Pass','抵达布伦纳山口'),
 tr('Alle sechs Gänge genutzt','Use all six gears','使用所有六个挡位'),
 tr('Maximale Schräglage erreicht','Reach maximum lean','达到最大倾角'),
 tr('Alle Kurven sauber gefahren','Ride six clean bends','完美通过全部弯道'),
 tr('Ohne Fahrzeugkontakt angekommen','Finish without contact','全程无碰撞'),
 tr('Nasse Strecke fehlerfrei absolviert','Clear the wet section without mistakes','雨中路段零失误'),
 tr('Einen schnelleren Gegner geschlagen','Beat a faster ghost','击败更快的幽灵'),
 tr('Goldzeit erreicht','Finish in gold time','达到金牌时间')+' ≤ '+chron(gold)
].map((how,i)=>[Reise.trophies()[i],how]);
let medals=Number(get('gb.vfr.trophies.v2',0))|0;
function awards(){
 $('awards').replaceChildren();
 for(const [i,[name,how]] of awardInfo.entries()){
  const line=document.createElement('p');
  line.textContent=(medals>>i&1?'★ ':'☆ ')+name+' · '+how;
  $('awards').append(line)
 }
}
function localize(){
 document.documentElement.lang=lang==='zh'?'zh-Hans':lang;
 document.querySelector('.brand small').textContent=tr('Werners Passfahrt','Werner’s pass ride','维尔纳的山路赛');
 document.querySelector('.unitrpm').textContent=tr('U/min','RPM','转/分');
 document.querySelector('#steer .upper').textContent=tr('LENKEN','STEER','转向');
 document.querySelector('#power .upper').textContent=tr('GAS','THROTTLE','油门');
 document.querySelector('#power .lower').textContent=tr('BREMSE','BRAKE','刹车');
 for(const [id,value] of Object.entries({
  ...names,tour:names.tour+' · ~2 min',practice:'Wipptal · 45–90 s',
  menuTitle:tr('Strecken','Routes','赛道'),
  menuTip:tr('Streckenwechsel startet neu. Nur die komplette Passfahrt zählt für die Rangliste.','Switching routes restarts the ride. Only the complete pass counts for rankings.','切换赛道将重新开始。只有完整山路赛计入排行。'),
  idealLabel:tr('Ideallinie · Bremspunkte im Training','Racing line · Brake markers in practice','理想路线 · 训练时显示刹车点'),
  scenic:tr('Reisefahrt · 3–5 min','Scenic ride · 3–5 min','观光骑行 · 3–5 分钟'),
  withGhost:tr('Mit Geist fahren','Race a ghost','挑战幽灵'),
  cameraLabel:tr('Kamera','Camera','视角'),
  fixedLabel:tr('Feste Regler statt freier Daumensteuerung','Fixed sliders instead of floating sticks','使用固定滑杆代替自由摇杆'),
  awardsTitle:tr('Trophäen','Trophies','奖杯'),controlsTitle:tr('Fahrhilfen & Steuerung','Riding tips & controls','驾驶技巧与操作'),
  continue:tr('Weiterfahren','Resume','继续'),how:tr('Steuerung ≡','Controls ≡','操作 ≡'),
  start:tr('Strecke','Route','赛道'),retry:tr('Neustart','Restart','重新开始'),
  next:tr('III · Die letzte Gondel →','III · The last gondola →','第三章 · 末班缆车 →'),
  home:tr('Hauptmenü','Main menu','主菜单'),logTitle:tr('Telemetrie & Zwischenzeiten','Telemetry & splits','遥测与分段时间'),
  legend:tr('Mint · Tempo    Gold · Bremse    Blau · Schräglage','Mint · speed    Gold · brake    Blue · lean','薄荷绿 · 速度    金色 · 刹车    蓝色 · 侧倾'),
  legacy:tr('Archiv · Alte VFR-Wertung und Löschung','Archive · Previous VFR ranking and removal','存档 · 旧版 VFR 排行与删除'),
  device:tr('Zwei Daumen · Tastatur · Pad','Two thumbs · Keyboard · Pad','双指 · 键盘 · 手柄')
 }))text(id,value);
 for(const [id,title] of Object.entries({
  again:$('retry').textContent,sound:tr('Motor an oder aus','Toggle sound','开关声音'),view:tr('VFR auf der Straße','VFR on the road','公路上的 VFR'),
  pause:tr('Pause','Pause','暂停'),help:$('menuTitle').textContent,close:tr('Schließen','Close','关闭'),
  minus:tr('Herunterschalten','Shift down','降挡'),plus:tr('Hochschalten','Shift up','升挡'),steer:tr('Lenken','Steering','转向'),
  power:tr('Gas und Bremse','Throttle and brake','油门和刹车'),
  lookBack:rearName+' · '+tr('Tippen oder halten','Tap or hold','轻点或按住')+' (B)'
 }))label(id,title);
 $('legacy').href='./Franken.html?enter=legacy&lang='+lang;
 const archive=!!get('gb.vfr.profile.v1',null)||!!get('WernerMuehlen02.key',0);
 $('legacy').hidden=!archive;
 $('scenic').onclick=()=>location.href='./VFR.html?lang='+lang+'&enter=scenic';
 $('fixedPads').checked=!floating;
 $('fixedPads').onchange=()=>{
  floating=!$('fixedPads').checked;set(fixedKey,!floating);
  configurePads();layout()
 };
 configurePads();
 $('ideal').onchange=()=>{idealPreference=$('ideal').checked;set('gb.vfr.ideal.v2',idealPreference);dirty=true};
 for(const key of viewNames)cameraChoice.add(new Option(cameras[key],key));
 selectView(camera,false);
 for(const value of lines){const p=document.createElement('p');p.textContent=value;$('instructions').append(p)}
 awards()
}

// Five distance-aligned channels and a time cursor. The same 1,441 buckets
// cover a clean sprint and a slow ride with stops, with no rolling cutoff.
const end=1440;
let chartCache=null;
const channels=[
 [tr('Tempo','Speed','速度'),' km/h',0,225],
 [tr('Gas','Throttle','油门'),' %',0,100],
 [tr('Bremse','Brake','刹车'),' %',0,100],
 [tr('Gang','Gear','挡位'),'',0,6],
 [tr('Schräglage','Lean','侧倾'),'°',-60,60]
];
function trace(start=0,finish=7200){
 return {start,scale:end/(finish-start),cursor:0,values:new Int16Array((end+1)*5),ticks:new Uint32Array(end+1)}
}
let current,reference,baseline,referenceName;
function sample(out,state){
 const last=Math.min(end,Math.floor((state.distance-out.start)*out.scale+1e-6));
 while(out.cursor<=last){
  const n=out.cursor++,i=n*5,d=out.values;
  out.ticks[n]=state.elapsed;
  d[i]=r(state.v);d[i+1]=r(100*Math.max(0,state.pedal));d[i+2]=r(100*Math.max(0,-state.pedal));
  d[i+3]=state.neutral?0:state.gear;d[i+4]=r(60*state.tilt)
 }
}
// Decode the already validated input stream only if the chart is opened.
function referenceTrace(tape){
 const raw=atob(tape),sim=createRide(),out=trace();
 sample(out,sim.m);
 for(let i=0;i<raw.length;i+=2){
  sim.tick((raw.charCodeAt(i)<<8)|raw.charCodeAt(i+1));
  sample(out,sim.m)
 }
 return out
}
function graph(){
 if(!reference&&baseline?.tape)reference=referenceTrace(baseline.tape);
 const n=+$('seek').value;
 if(!chartCache){
  chartCache=document.createElement('canvas');chartCache.width=640;chartCache.height=500;
  const g=chartCache.getContext('2d');
  g.fillStyle='#061522';g.fillRect(0,0,640,500);
  g.font='bold 20px monospace';
  for(let j=0;j<channels.length;j++){
   const [name,unit,min,max]=channels[j],base=100*j+94;
   g.fillStyle='#284253';
   for(let k=0;k<=4;k++)g.fillRect(k*159,base-60,1,60);
   g.fillRect(0,j===4?base-30:base,640,1);
   g.fillStyle='#c2dfe8';g.fillText(name+'  ·  '+min+'–'+max+unit,10,base-70);
   for(const src of [current,reference]){
    if(!src)continue;
    g.beginPath();g.strokeStyle=src===current?'#73e8cc':'#ffbf61';
    g.lineWidth=src===current?3:2;g.setLineDash(src===current?[]:[8,5]);
    for(let i=0;i<=end;i++){
     const v=src.values[5*i+j];
     g.lineTo(639*i/end,base-60*(v-min)/(max-min))
    }
    g.stroke()
   }
  }
 }
 const g=$('chart').getContext('2d'),rows=[];
 g.drawImage(chartCache,0,0);
 for(const [j,[name,unit]] of channels.entries()){
  const value=src=>src.values[5*n+j]+unit;
  rows.push([name,value(current)+(reference?' / '+value(reference):'')])
 }
 g.fillStyle='#fffbec';g.fillRect(r(n*637/end),0,3,500);
 text('legend',tr('Mint · Deine Fahrt','Mint · Your ride','薄荷绿 · 本次骑行')+(reference?'   /   '+tr('Gold · ','Gold · ','金色 · ')+referenceName:''));
 text('distanceLabel',tr('Strecke','Route','赛道')+' '+decimal((100*n/end).toFixed(1))+' %  ·  '+chron(current.ticks[n])+(reference?'  '+gap(current.ticks[n]-reference.ticks[n]):''));
 stats($('probe'),rows)
}
$('logger').ontoggle=()=>{if($('logger').open)graph()};
$('seek').oninput=graph;
$('chart').onclick=e=>{
 const b=$('chart').getBoundingClientRect();
 $('seek').value=r((e.clientX-b.left)/b.width*end);graph()
};
function sectorBest(run){
 const key='gb.vfr.sectors.v3',saved=get(key,[]);
 const sectors=Array.from({length:7},(_,i)=>Array.isArray(saved)&&Number.isSafeInteger(saved[i])&&saved[i]>0?saved[i]:Infinity);
 for(const lap of [run,{at:m.splitTicks,steps:m.elapsed}]){
  if(!lap)continue;
  [...lap.at,lap.steps].forEach((tick,i)=>{sectors[i]=Math.min(sectors[i],tick-(lap.at[i-1]||0))})
 }
 set(key,sectors);
 return sectors.reduce((total,t)=>total+t,0)
}
// A local pace rider for the first unranked finish. No score or server call.
function guide(){
 const sim=createRide(),inputs=new Uint16Array(maxSteps),gas=pack(0,1,0);
 inputs.fill(gas);
 while(!sim.m.finished&&sim.m.elapsed<maxSteps)sim.tick(gas);
 return {steps:sim.m.elapsed,clean:sim.m.clean,tape:encode(inputs,sim.m.elapsed),alias:tr('Trainingsgeist','Pace rider','训练幽灵')}
}
$('withGhost').onclick=()=>{
 const best=league.localBest();
 if(!best&&league.rider)return restart();
 league.launch(best||guide())
};
function stats(host,rows){
 host.replaceChildren();
 for(const [name,value] of rows){
  const dt=document.createElement('dt'),dd=document.createElement('dd');
  dt.textContent=name;dd.textContent=value;host.append(dt,dd)
 }
}
function finish(){
 mode='finish';clearInputs();mute();
 const tour=course==='tour',straight=course==='straight';
 const ranked=tour&&!m.scenic;
 const previous=ranked?league.finish():null;
 text('finishTitle',tour?tr('Am Brenner','Brenner Pass','布伦纳山口'):names[course]);
 const fresh=earned(m,course,league.rider,previous,ghostAhead)&~medals;
 const badges=awardInfo.filter((_,i)=>fresh>>i&1).map(a=>a[0]);
 medals|=fresh;
 text('badges',badges.join('  '));set('gb.vfr.trophies.v2',medals);awards();
 if(tour)Reise.complete('vfr',rig.ticks()*step,m.clean);
 else if(fresh)window.postCard?.mark();
 const target=league.rider||previous;
 baseline=target;reference=chartCache=null;
 referenceName=league.rider?league.name():tr('Bisherige Bestzeit','Previous best','之前的最佳成绩');
 text('retry',league.rider?tr('Revanche','Rematch','再战'):tr('Neustart','Restart','重新开始'));
 text('withGhost',tr('Mit Geist fahren','Race a ghost','挑战幽灵')+(league.rider&&league.localBest()?' · '+tr('Bestzeit','PB','最佳') :''));
 $('vfrBoardResult').hidden=!!m.scenic;
 const lines=[[tr('Fahrzeit','Time','用时'),chron(m.elapsed)],[tr('Spitze','Top speed','最高速度'),r(m.peak)+' km/h']];
 if(ranked)lines.push([tr('Theoretische Bestzeit','Theoretical best','理论最快时间'),chron(sectorBest(previous))]);
 if(ranked)lines.push([tr('Goldzeit','Gold time','金牌时间'),chron(gold)]);
 if(target)lines.push([league.rider?league.name():tr('Zur Bestzeit','To best','与最佳差值'),gap(m.elapsed-(target.finish||target.steps))]);
 if(straight)lines.push(['0 – 100 km/h',m.time100?decimal(m.time100.toFixed(2))+' s':'—'],['0 – 200 km/h',m.time200?decimal(m.time200.toFixed(2))+' s':'—']);
 else lines.push([tr('Saubere Kurven','Clean bends','完美过弯'),m.clean+(tour?' / 6':' / 3')],[tr('Überholt','Overtakes','超车'),m.passed],[tr('Kontakte','Contacts','碰撞'),m.hits]);
 $('withGhost').hidden=m.scenic;
 const telemetry=[[tr('Max. Schräglage','Peak lean','最大倾角'),r(m.maxTilt)+'°'],[tr('Max. Drehzahl','Peak RPM','最高转速'),r(m.peakRpm)+' rpm'],[tr('Max. Bremse','Peak braking','最大减速度'),decimal(m.maxBrake.toFixed(1))+' m/s²']];
 m.splitTicks.forEach((tick,i)=>telemetry.push([tr('Kurve','Bend','弯道')+' '+(i+(course==='practice'?4:1)),chron(tick)+(target?'  '+gap(tick-target.at[i]):'')]));
 if(ranked)telemetry.push([tr('Ziel','Finish','终点'),chron(m.elapsed)+(target?'  '+gap(m.elapsed-(target.steps||target.finish)):'')]);
 rig.finish(lines,telemetry);
 const list=document.createElement('dl');stats(list,lines);$('result').replaceChildren(list);
 stats($('splits'),telemetry);$('logger').open=false;$('seek').value=end/2;
 $('next').hidden=!tour;
 text('swapTrack',tour?names.practice:names.tour);
 $('summary').showModal();$('summary').scrollTop=0
}

const held=new Set(),pads=[0,0],touch=[null,null],knobs=[...document.querySelectorAll('.knob')],padElements=[$('steer'),$('power')];
const axes=[$('freeSteer'),$('freePower')],origins=[null,null];
function configurePads(){
 document.body.classList.toggle('free',floating);
 document.body.classList.toggle('swapped',swapped);
 startTip=floating?tr('Gas · '+throttleSide+' hochziehen ↑','Throttle · swipe up on the '+throttleSide,throttleSide+'侧上推加速 ↑'):tr('Gas ↑  ·  W / RT','Throttle ↑  ·  W / RT','油门 ↑  ·  W / RT');
}
function releaseAxis(i){
 touch[i]=origins[i]=null;pads[i]=0;axes[i].hidden=true;
 padElements[i].classList.remove('active');dirty=true
}
let gamepad=false,blockPad=false,oldBtns=[],gpX=0,gpP=0,mouseX=0,mouseP=0,mouseID=null,device='',previousMode='ready';
function clearInputs(){
 command=0;dirty=true;held.clear();mouseX=mouseP=gpX=gpP=0;mouseID=null;blockPad=true;
 rearPointer=null;rearPad=rearTap=false;lookBack();viewNotice='';clearTimeout(noticeTimer);
 releaseAxis(0);releaseAxis(1)
}
function mute(){soundV4.mute(mode!=='run'||silent)}
function activate(){
 if(mode==='paused'||mode==='finish')return;
 if(mode!=='run'){mode='run';mute()}if(!silent)soundV4.unlock()
}
function steerMode(s){
 if(s===device)return;device=s;text('device',s==='Maus'?tr('Maus','Mouse','鼠标'):s==='Tastatur'?tr('Tastatur','Keyboard','键盘'):s);
 if(s!=='Maus'&&mouseID===null)mouseX=0
}

function pause(){
 if(mode==='paused'||mode==='finish')return false;
 previousMode=mode;mode='paused';clearInputs();last=bank=0;mute()
}
function resume(){
 if(mode!=='paused')return;
 mode=previousMode;last=bank=0;dirty=true;mute();if(mode==='run')activate()
}
function select(which,rival=null){
 for(const id of ['vfrBoard','summary','menu'])if($(id).open)$(id).close();
 course=which;ghostAhead=false;clearInputs();last=bank=0;
 passed=mirrorUntil=0;
 soundV4.reset();ride.reset(paced&&which==='tour'?'scenic':course);
 rig.reset();
 // Move all six bend markers when switching between the two layouts.
 const marks=$('zones');
 marks.querySelectorAll('b').forEach((el,i)=>{
  const pos=m.scenic?scenicBends[i]:corners[i];
  el.style.left=100*pos/(2*leg)+'%'
 });
 marks.style.background=m.scenic?'linear-gradient(to right,#b69265 0 34.58%,#e5ad6d 34.58% 53.06%,#4489ba 53.06% 65.56%,#adc7e6 65.56% 75.72%,#76808a 75.72% 81.11%,#7dc68c 81.11% 100%)':'';
 $('ideal').checked=idealPreference??(m.scenic||which==='practice');
 league.begin(rival);
 baseline=rival||(!m.scenic&&which==='tour'?league.localBest():null);reference=null;
 current=trace(m.distance,course==='straight'?6200:7200);sample(current,m);
 mode='ready';mute();draw()
}
const restart=()=>select(course,league.rider);
function closeMenu(){if($('menu').open)$('menu').close();resume()}
function show(){if(mode==='finish')return;pause();$('menu').showModal();$('menu').scrollTop=0}
$('help').onclick=$('start').onclick=show;
$('how').onclick=()=>{show();$('instructions').parentElement.open=true;$('controlsTitle').scrollIntoView()};
$('continue').onclick=$('close').onclick=closeMenu;
$('menu').oncancel=e=>{e.preventDefault();closeMenu()};
$('pause').onclick=()=>Reise.open();$('again').onclick=$('retry').onclick=restart;
$('summary').oncancel=e=>{e.preventDefault();restart()};
$('swapTrack').onclick=()=>{paced=false;select(course==='tour'?'practice':'tour')};
$('next').onclick=()=>Reise.go('alpen');
$('home').onclick=()=>Reise.go('home');
for(const id of Object.keys(names))$(id).onclick=()=>{paced=false;select(id)};
function shiftMode(value){
 auto=value;
 if(auto)command=0;
 text('switchGear',auto?tr('Automatik','Auto','自动'):tr('Manuell','Manual','手动'));
 $('manual').hidden=auto
}
$('switchGear').onclick=()=>shiftMode(!auto);
function shiftKey(s){
 if(mode==='run'||mode==='ready'){activate();shiftMode(false);command=s<0?2:3}
}
$('minus').onclick=()=>shiftKey(-1);$('plus').onclick=()=>shiftKey(1);
function soundIcon(){
 $('waves').setAttribute('d',silent?'M16 9l6 6M22 9l-6 6':'M16 8q4 4 0 8M19 5q7 7 0 14');
 $('sound').setAttribute('aria-pressed',String(!silent));mute()
}
$('sound').onclick=()=>{
 silent=!silent;soundIcon();if(!silent)soundV4.unlock();
 const state=get('gb.mix.v1',{});
 state.sfx={...state.sfx,enabled:!silent};
 if(!silent){
  if(!state.volume)state.volume=.55;
  state.muted=false;if(!state.sfx.level)state.sfx.level=1
 }
 set('gb.mix.v1',state)
};
const shape=(x,t)=>Math.sign(x)*Math.pow(clamp((Math.abs(x)-t)/(1-t),0,1),1.25);
const wide=matchMedia('(orientation:landscape) and (max-height:620px), (orientation:landscape) and (pointer:coarse)');
// Lock a pointer to the half where it started, even if it crosses the
// centre, a button, or the other thumb. No polling of layout while moving.
function moveAxis(e){
 const i=touch.indexOf(e.pointerId);
 if(i<0)return;
 const {x,y,radius,free}=origins[i];
 const delta=(i?y-e.clientY:e.clientX-x)/radius;
 pads[i]=shape(delta*rig.cfg.sensitivity/100,free?rig.cfg.dead/100:.046);
 if(free){
  const axis=axes[i],travel=r(clamp(delta,-1,1)*radius);
  axis.firstChild.style.transform='translate(-50%,-50%) '+(i?'translateY('+(-travel):'translateX('+travel)+'px)';
  if(i)axis.classList.toggle('brake',pads[i]<-.05)
 }
 // Merely touching or steering must not arm the automatic pause before
 // the first throttle input. The bike can still coast and steer on release.
 if(i&&mode==='ready'&&pads[i]>.02)activate();
 if(mode==='ready')dirty=true
}
document.addEventListener('pointerdown',e=>{
 if(mode==='paused'||mode==='finish'||e.button!==0||e.target.closest('button,dialog,input,select,label,a,summary'))return;
 const pad=e.target.closest('.pad');
 const free=floating&&e.pointerType!=='mouse';
 if(!free&&(!pad||floating))return;
 e.preventDefault();
 const i=free?Number((e.clientX>=innerWidth/2)!==swapped):padElements.indexOf(pad);
 if(i<0||touch[i]!==null||touch.includes(e.pointerId))return;
 const capture=free?e.target:pad;
 try{capture.setPointerCapture(e.pointerId)}catch{}
 touch[i]=e.pointerId;mouseX=0;steerMode(e.pointerType==='mouse'?'Maus':'Touch');
 // Prime Web Audio inside the gesture, before a floating thumb moves.
 if(i&&!silent&&mode==='ready'){
  soundV4.mute(false);soundV4.unlock();mute()
 }
 if(free){
  const x=e.clientX,y=e.clientY,radius=clamp(.15*Math.min(innerWidth,innerHeight),44,78);
  origins[i]={x,y,radius,free};
  const axis=axes[i];
  axis.style.left=x+'px';axis.style.top=y+'px';axis.style.setProperty('--travel',radius+'px');axis.hidden=false
 }else{
  const b=pad.getBoundingClientRect();
  origins[i]={x:b.left+b.width/2,y:b.top+b.height/2,radius:i?b.height*(wide.matches?.30:.34):b.width*.34,free};
  pad.classList.add('active')
 }
 moveAxis(e)
});
document.addEventListener('pointermove',moveAxis);
for(const name of ['pointerup','pointercancel','lostpointercapture']){
 document.addEventListener(name,e=>{
  const i=touch.indexOf(e.pointerId);
  if(i>=0)releaseAxis(i)
 })
}
document.querySelector('main').oncontextmenu=e=>e.preventDefault();
const mainKeys=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyS','KeyW','Space'];
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||$('menu').open||$('summary').open||$('vfrBoard').open||Reise.active())return;
 if(e.code==='Escape'||e.code==='KeyP'){if(!e.repeat)Reise.open();e.preventDefault();return}
 if(e.code==='KeyR'){if(!e.repeat)restart();return}
 if(mode==='paused')return;
 if(e.code==='KeyC'){e.preventDefault();if(!e.repeat)cycleCamera();return}
 if(e.code==='KeyB'||(e.target===backButton&&(e.code==='Space'||e.code==='Enter'))){
  e.preventDefault();if(!e.repeat){held.add(e.code==='KeyB'?e.code:'back'+e.code);lookBack()}return
 }
 if(mainKeys.includes(e.code)){
  e.preventDefault();if(e.repeat)return;
  if(['KeyW','ArrowUp','Space'].includes(e.code))activate();
  held.add(e.code);dirty=true;steerMode('Tastatur')
 }else if(!e.repeat){
  if(e.code==='KeyQ'||e.code==='KeyE')shiftKey(e.code==='KeyQ'?-1:1);
  if(e.code==='KeyM')shiftMode(!auto);if(e.code==='KeyT')$('sound').click()
 }
});
window.addEventListener('keyup',e=>{
 if(held.delete(e.code))dirty=true;
 if(e.code==='KeyB'||held.delete('back'+e.code))lookBack()
});
function mouse(e){
 if(e.pointerType!=='mouse'||mode!=='run')return;
 const b=canvas.getBoundingClientRect();
 steerMode('Maus');mouseX=shape(((e.clientX-b.left)/b.width-.5)*2.65,.085)
}
canvas.onpointerdown=e=>{
 if(e.pointerType!=='mouse'||mode==='finish'||mode==='paused')return;
 e.preventDefault();activate();mouseID=e.pointerId;canvas.setPointerCapture(e.pointerId);mouse(e);mouseP=e.button===2?-1:1
};
canvas.onpointermove=mouse;
canvas.onpointerleave=()=>{if(mouseID===null)mouseX=0};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(mouseID===e.pointerId){mouseP=0;mouseID=null}};
canvas.oncontextmenu=e=>e.preventDefault();
function interrupt(e){
 if(e?.type==='blur'&&e.target!==window)return;
 if(mode==='run'&&m.started)Reise.open();else {clearInputs();soundV4.mute(true)}
}
window.onblur=interrupt;
window.addEventListener('orientationchange',interrupt);
document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt()});
let pollDisabled=false;
function gamePad(){
 if(!navigator.getGamepads||pollDisabled)return;
 let pad;
 try{for(const p of navigator.getGamepads())if(p&&p.connected!==false&&p.mapping==='standard'){pad=p;break}}catch{pollDisabled=true;return}
 if(!pad){if(gamepad){interrupt();gamepad=false;oldBtns=[]}return}
 const btn=i=>pad.buttons[i]?.value||0,btns=[btn(9),btn(3),btn(4),btn(5),btn(0),btn(2)];
 const X=shape(pad.axes[0]||0,.11)||btn(15)-btn(14),P=btn(7)-btn(6);
 const tap=i=>btns[i]>.4&&!(oldBtns[i]>.4);
 if(!$('menu').open&&!$('vfrBoard').open&&!Reise.active()){
  if(tap(0)&&mode!=='finish'){gamepad=true;Reise.open()}
  if(tap(4)&&mode==='finish')restart();

  if(tap(1))shiftMode(!auto);if(tap(2))shiftKey(-1);if(tap(3))shiftKey(1)
 }
 const tapCamera=tap(5);
 oldBtns=btns;
 if(Math.abs(P)<.03&&Math.abs(X)<.04)blockPad=false;
 if(mode==='paused'||mode==='finish'||blockPad||$('vfrBoard').open||Reise.active())return;
 if(tapCamera)cycleCamera();
 if(rearPad!==(btn(1)>.4)){rearPad=btn(1)>.4;gamepad=true;lookBack()}
 gpP=Math.abs(P)>.03?P:0;gpX=X;
 if(gpP||gpX){gamepad=true;steerMode('Gamepad');if(mode==='ready'&&gpP>0)activate()}
}
window.addEventListener('pagehide',interrupt);
const down=(a,b,c)=>held.has(a)||held.has(b)||c&&held.has(c)?1:0;
const read=()=>[touch[0]!==null?pads[0]:down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')||gpX||mouseX,
 touch[1]!==null?pads[1]:down('KeyS','ArrowDown')?-1:down('KeyW','ArrowUp','Space')||gpP||mouseP];

// Keep the knobs and road responsive every frame. WebKit repaints flexible
// text containers on counter updates, so sample only those at 10–20 Hz.
let hudTick=-100;
function draw(){
 const refresh=dirty||m.elapsed<hudTick||m.elapsed-hudTick>=[12,8,6][Reise.quality()];
 dirty=false;
 const straight=course==='straight',rider=league.rider;
 const u=read();
 if(m.passed>passed)mirrorUntil=m.elapsed+192;
 passed=m.passed;
 const lens=rear?'rear':camera,mirror=!rear&&m.elapsed<mirrorUntil;
 if(canvas.dataset.camera!==lens)canvas.dataset.camera=lens;
 if(canvas.hasAttribute('data-mirror')!==mirror)canvas.toggleAttribute('data-mirror',mirror);
 road.render(course,rider||rig.ghost(),true,Reise.quality(),lens,mirror);
 knobs[0].style.transform='translate(-50%,-50%) translateX('+r(34*u[0]*padBoxes[0]/100)+'px)';
 knobs[1].style.transform='translate(-50%,-50%) translateY('+r(-(wide.matches?30:34)*u[1]*padBoxes[1]/100)+'px)';
 knobs[1].style.background=u[1]<-.05?'var(--red)':'var(--gold)';
 for(let i=0;i<2;i++){
  const v=String(r(u[i]*100));
  if(padElements[i].getAttribute('aria-valuenow')!==v)padElements[i].setAttribute('aria-valuenow',v)
 }
 text('gear',m.neutral?'N':m.gear);
 if(!refresh)return;
 document.body.classList.toggle('rolling',m.started);
 hudTick=m.elapsed;
 text('leftRead',Math.abs(m.tilt)>.03?r(Math.abs(m.tilt)*60)+'°':tr('Links · Rechts','Left · Right','左 · 右'));
 text('speed',r(m.v));text('timer',chron(rig.ticks()));
 text('revNum',String(r(m.rpm/10)*10).replace(/(\d)(?=\d{3}$)/,lang==='de'?'$1.':'$1,'));
 $('mask').style.transform='translateX('+(m.rpm/115)+'%)';
 $('progress').style.transform='scaleX('+m.distance/(straight?6200:7200)+')';
 text('angle',r(60*Math.abs(m.tilt))+'° '+tr('Schräglage','lean','侧倾'));
 text('zone',m.scenic?(m.started?(m.stage+1)+'/8 · '+stages[m.stage]:$('scenic').textContent):straight?names.straight:course==='practice'&&!m.started?'Wipptal':stages[district(m.distance)]);
 text('landscapeZone',$('zone').textContent);
 text('route',m.scenic?tr('Reisefahrt','Scenic','观光'):course==='tour'&&speedrun?'Speedrun':names[course]);
 text('score',straight?'0–100  '+(m.time100?decimal(m.time100.toFixed(2))+' s':'—'):m.clean+'/'+(course==='practice'?3:6)+' '+tr('Kurven','bends','弯道'));
 text('passes',straight?'0–200  '+(m.time200?decimal(m.time200.toFixed(2))+' s':'—'):m.passed+' '+tr('überholt','passed','超车'));
 $('weather').hidden=m.rain<.08;
 if(!wide.matches){
  $('zones').style.visibility=straight?'hidden':'visible';
  $('locator').style.transform='translateX('+r(m.distance*padBoxes[2]/7200)+'px)';
  $('axle').style.transform='translateX('+r((.5+m.lateral/(292-72*m.bridge))*padBoxes[3])+'px)';
 }
 $('bend').hidden=!m.curveDir;
 if(m.curveDir){text('bend',(m.curveDir<0?'← ':'→ ')+m.limit);$('bend').classList.toggle('warn',m.v>m.limit+4)}
 $('rival').hidden=!rider;
 if(rider){const delta=league.delta();text('rival',league.name()+'  '+gap(delta));$('rival').classList.toggle('behind',delta>0)}
 const idx=m.splitTicks.length-1,split=m.splitTicks[idx];
 $('split').hidden=idx<0||m.elapsed-split>288;
 if(!$('split').hidden){
  const diff=baseline?split-baseline.at[idx]:0;
  text('split',tr('K','B','弯')+(idx+(course==='practice'?4:1))+' · '+chron(split)+(baseline?'  '+gap(diff):''));
  $('split').classList.toggle('behind',diff>0)
 }
 const direction=m.lateral>0?'← ':'→ ';
 const hit=tips[m.feedback]+(m.feedback==='clean'?' '+m.clean+'/'+(course==='practice'?3:6):m.feedback==='gear'?' '+m.gear:'');
 rig.hud();
 // Explain a loss of drive at the grip limit, keeping traffic and
 // shoulder warnings above it. Show actual throttle after smoothing.
 const gripHint=m.scenic&&!m.bump&&m.pedal>.2&&m.gripLoss;
 const hint=rear?rearName:viewNotice?viewNotice:rig.danger()||(m.neutral?tips.neutral:!m.started?startTip:
  m.edge?direction+tr('Zurück auf die Straße','Back to the road','返回公路'):
  m.scenic&&m.frontSlip>.18&&m.pedal<-.25?tr('Bremsgrenze','Brake limit','制动极限'):
  gripHint?tr('Haftgrenze · Gas ','Grip limit · throttle ','抓地极限 · 油门 ')+r(m.pedal*100)+'%':m.noteTime>0?hit:
  m.scenic&&m.rearSlip>.20&&m.v>25?tr('Hinterrad · Schlupf','Rear slip','后轮打滑'):
  m.scenic&&m.distance-scenicStages[m.stage]<155?(wide.matches?stages[m.stage]+' · ':'')+stageHints[m.stage]:
  m.pitch>.45?'Wheelie':m.pitch<-.45?'Stoppie':m.spark?tr('Funkenflug','Sparks','火花'):
  m.shift<0?tr('↓ Zwischengas','↓ Throttle blip','↓ 补油'):m.rain>.05&&m.rain<.66&&m.distance<4800?tr('Regen · weniger Grip','Rain · less grip','下雨 · 抓地力降低'):'');
 $('status').hidden=!hint;text('status',hint)
}
const padBoxes=[0,0];
function layout(){
 padBoxes[2]=$('zones').clientWidth;padBoxes[3]=$('lineMeter').clientWidth;
 padBoxes[0]=$('steer').clientWidth;padBoxes[1]=$('power').clientHeight;dirty=true
}
new ResizeObserver(layout).observe($('steer'));
window.addEventListener('resize',layout);
function loop(t){
 gamePad();
 const paint=Reise.frame(t);
 if(mode==='run'){
  bank+=last?clamp((t-last)/1000,0,.115):0;
  const [u,p]=read();
  while(bank>=step&&mode==='run'){
   const word=pack(u,p,command||(auto?0:1));command=0;
   ride.tick(word);if(m.scenic)rig.tick(word);bank-=step;
   if(m.started){
    if(course==='tour'&&!m.scenic)league.record(m.elapsed,word);
    if(league.rider&&league.rider.path[m.elapsed]>m.distance+.01)ghostAhead=true;
    sample(current,m)
   }
   if(m.finished)finish()
  }
  soundV4.update(m.rpm,Math.max(0,m.pedal),Math.max(0,-m.pedal),m.gear,m.v,m.tunnel,m.shift,m.rain,
   m,course==='straight'?null:ride.fleet,m.compression)
 }
 last=t;
 if((paint&&mode==='run')||dirty)draw();
 requestAnimationFrame(loop)
}
Reise.init({id:'vfr',pause,resume,restart,extra:()=>[
 ['camera',tr('Kamera · Cockpit und Helm','Camera · Cockpit and helmet','视角 · 仪表和头盔'),()=>{show();cameraChoice.focus()}]
]});
localize();shiftMode(true);layout();soundIcon();road.begin();
select(speedrun?'tour':['straight','practice'].includes(queue.get('enter'))?queue.get('enter'):'tour');
if(queue.get('enter')==='board'){show();league.open()}
if(scenic&&queue.get('pit')==='1'){show();$('pit').open=true;$('pit').scrollIntoView()}
requestAnimationFrame(loop);
