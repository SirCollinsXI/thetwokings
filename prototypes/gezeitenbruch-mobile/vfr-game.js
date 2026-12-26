import {createRide,step,leg,pack,earned,gold} from './vfr-core.js';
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
const ride=createRide(),m=ride.m,canvas=$('view'),road=createRoad(canvas,ride);
let ghostAhead=false,course='tour',mode='ready',auto=true,command=0,dirty=true,last=0,bank=0;
const queue=new URLSearchParams(location.search);
const league=createLeague({lang,m,chron,launchRace:rival=>select('tour',rival)});
const names={
 tour:tr('Passfahrt','Pass ride','山路赛'),
 straight:tr('Testgerade','Test straight','直道测试'),
 practice:tr('Regentraining','Wet practice','雨中训练')
};
const tips={
 gear:tr('Gang','Gear','挡'),
 neutral:tr('N · − für Gang 1','N · − for first gear','N · − 挂一挡'),
 redline:tr('Drehzahl zu hoch','RPM too high','转速过高'),
 clean:tr('Saubere Kurve','Clean bend','完美过弯'),
 hit:tr('Kontakt · Tempoverlust','Contact · Speed loss','碰撞减速'),
 pass:tr('Überholt +1','Overtake +1','超车 +1'),
};
const lines=[
 tr('Lenke links. Rechts ziehst du nach oben für Gas und nach unten zum Bremsen. Loslassen lässt die VFR rollen.','Steer on the left. On the right, slide up for throttle and down to brake. Release to coast.','左侧转向。右侧上推加速，下拉刹车，松开滑行。'),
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
  ...names,menuTitle:tr('Strecken','Routes','赛道'),
  menuTip:tr('Streckenwechsel startet neu. Nur die komplette Passfahrt zählt für die Rangliste.','Switching routes restarts the ride. Only the complete pass counts for rankings.','切换赛道将重新开始。只有完整山路赛计入排行。'),
  chaseLabel:tr('Direkt mit Verfolgerkamera starten','Start in chase view','直接使用追尾视角'),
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
  power:tr('Gas und Bremse','Throttle and brake','油门和刹车')
 }))label(id,title);
 $('legacy').href='./Franken.html?enter=legacy&lang='+lang;
 let archive=!!get('gb.vfr.profile.v1',null)||!!get('WernerMuehlen02.key',0);
 $('legacy').hidden=!archive;
 $('chase').checked=get('gb.vfr.chase.v2',false)===true;
 $('chase').onchange=()=>{set('gb.vfr.chase.v2',$('chase').checked);dirty=true};
 for(const value of lines){const p=document.createElement('p');p.textContent=value;$('instructions').append(p)}
 awards()
}

// Three byte channels at 4 Hz. Long rides roll over instead of accumulating
// an unbounded array of samples.
const samples=new Uint8Array(3*720);
let points=0;
function sample(){
 const i=(points++%720)*3;
 samples[i]=r(m.v);samples[i+1]=r(m.braking*19);samples[i+2]=r(Math.abs(m.tilt)*225)
}
function graph(){
 const g=$('chart').getContext('2d'),n=Math.min(points,720);
 g.fillStyle='#061522';g.fillRect(0,0,384,100);
 for(let j=0;j<=4;j++){g.fillStyle='#284253';g.fillRect(0,4+23*j,384,1)}
 for(let j=2;j>=0;j--){
  g.beginPath();g.strokeStyle=['#73e8cc','#ffbf61','#79afff'][j];g.lineWidth=1.5;
  for(let i=0;i<n;i++)g.lineTo(383*i/(n-1),96-92*samples[((points-n+i)%720)*3+j]/225);
  g.stroke()
 }
}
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
 const previous=tour?league.finish():null;
 text('finishTitle',tour?tr('Am Brenner','Brenner Pass','布伦纳山口'):names[course]);
 const fresh=earned(m,course,league.rider,previous,ghostAhead)&~medals;
 const badges=awardInfo.filter((_,i)=>fresh>>i&1).map(a=>a[0]);
 medals|=fresh;
 text('badges',badges.join('  '));set('gb.vfr.trophies.v2',medals);awards();
 if(tour)Reise.complete('vfr',m.elapsed*step,m.clean);
 else if(fresh)window.postCard?.mark();
 const target=league.rider||previous;
 const lines=[[tr('Fahrzeit','Time','用时'),chron(m.elapsed)],[tr('Spitze','Top speed','最高速度'),r(m.peak)+' km/h']];
 if(tour)lines.push([tr('Goldzeit','Gold time','金牌时间'),chron(gold)]);
 if(target)lines.push([league.rider?league.name():tr('Zur Bestzeit','To best','与最佳差值'),gap(m.elapsed-(target.finish||target.steps))]);
 if(straight)lines.push(['0 – 100 km/h',m.time100?decimal(m.time100.toFixed(2))+' s':'—'],['0 – 200 km/h',m.time200?decimal(m.time200.toFixed(2))+' s':'—']);
 else lines.push([tr('Saubere Kurven','Clean bends','完美过弯'),m.clean+(tour?' / 6':' / 3')],[tr('Überholt','Overtakes','超车'),m.passed],[tr('Kontakte','Contacts','碰撞'),m.hits]);
 const list=document.createElement('dl');stats(list,lines);$('result').replaceChildren(list);
 const telemetry=[[tr('Max. Schräglage','Peak lean','最大倾角'),r(m.maxTilt)+'°'],[tr('Max. Drehzahl','Peak RPM','最高转速'),r(m.peakRpm)+' rpm'],[tr('Max. Bremse','Peak braking','最大减速度'),decimal(m.maxBrake.toFixed(1))+' m/s²']];
 m.splitTicks.forEach((tick,i)=>telemetry.push([tr('Kurve','Bend','弯道')+' '+(i+1),chron(tick)+(target?'  '+gap(tick-target.at[i]):'')]));
 stats($('splits'),telemetry);graph();$('logger').open=false;
 $('next').hidden=!tour;
 text('swapTrack',tour?names.practice:names.tour);
 $('summary').showModal();$('summary').scrollTop=0
}

const held=new Set(),pads=[0,0],touch=[null,null],knobs=[...document.querySelectorAll('.knob')],padElements=[$('steer'),$('power')];
let gamepad=false,blockPad=false,oldBtns=[],gpX=0,gpP=0,mouseX=0,mouseP=0,mouseID=null,device='',previousMode='ready';
function clearInputs(){
 command=0;dirty=true;held.clear();pads.fill(0);touch.fill(null);mouseX=mouseP=gpX=gpP=0;mouseID=null;blockPad=true;
 for(const p of padElements)p.classList.remove('active')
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
 course=which;ghostAhead=false;clearInputs();points=0;last=bank=0;
 ride.reset(course);league.begin(rival);mode='ready';mute();draw()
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
$('swapTrack').onclick=()=>select(course==='tour'?'practice':'tour');
$('next').onclick=()=>Reise.go('alpen');
$('home').onclick=()=>Reise.go('home');
for(const id of Object.keys(names))$(id).onclick=()=>select(id);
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
padElements.forEach((pad,i)=>{
 let box;
 function move(e){if(e.pointerId!==touch[i])return;
  const fraction=i?.5-(e.clientY-box.top)/box.height:(e.clientX-box.left)/box.width-.5;
  pads[i]=shape(fraction/(i&&wide.matches?.30:.34),.046)
 }
 pad.onpointerdown=e=>{
  if(mode==='paused'||mode==='finish'||touch[i]!==null||e.button!==0)return;
  e.preventDefault();activate();steerMode(e.pointerType==='mouse'?'Maus':'Touch');mouseX=0;
  touch[i]=e.pointerId;box=pad.getBoundingClientRect();pad.setPointerCapture(e.pointerId);pad.classList.add('active');move(e)
 };
 pad.onpointermove=move;
 pad.onpointercancel=pad.onlostpointercapture=pad.onpointerup=e=>{
  if(e.pointerId===touch[i]){touch[i]=null;pads[i]=0;pad.classList.remove('active')}
 };
 pad.oncontextmenu=e=>e.preventDefault()
});
const mainKeys=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyS','KeyW','Space'];
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||$('menu').open||$('summary').open||$('vfrBoard').open||Reise.active())return;
 if(e.code==='Escape'||e.code==='KeyP'){if(!e.repeat)Reise.open();e.preventDefault();return}
 if(e.code==='KeyR'){if(!e.repeat)restart();return}
 if(mode==='paused')return;
 if(mainKeys.includes(e.code)){
  e.preventDefault();if(e.repeat)return;activate();held.add(e.code);steerMode('Tastatur')
 }else if(!e.repeat){
  if(e.code==='KeyQ'||e.code==='KeyE')shiftKey(e.code==='KeyQ'?-1:1);
  if(e.code==='KeyM')shiftMode(!auto);if(e.code==='KeyT')$('sound').click()
 }
});
window.addEventListener('keyup',e=>held.delete(e.code));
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
function interrupt(){
 if(mode==='run')Reise.open();else {clearInputs();soundV4.mute(true)}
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
 const btn=i=>pad.buttons[i]?.value||0,btns=[btn(9),btn(3),btn(4),btn(5),btn(0)];
 const X=shape(pad.axes[0]||0,.11)||btn(15)-btn(14),P=btn(7)-btn(6);
 const tap=i=>btns[i]>.4&&!(oldBtns[i]>.4);
 if(!$('menu').open&&!$('vfrBoard').open&&!Reise.active()){
  if(tap(0)&&mode!=='finish'){gamepad=true;Reise.open()}
  if(tap(4)&&mode==='finish')restart();

  if(tap(1))shiftMode(!auto);if(tap(2))shiftKey(-1);if(tap(3))shiftKey(1)
 }
 oldBtns=btns;
 if(Math.abs(P)<.03&&Math.abs(X)<.04)blockPad=false;
 if(mode==='paused'||mode==='finish'||blockPad||$('vfrBoard').open||Reise.active())return;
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
 road.render(course,rider,$('chase').checked,Reise.quality());
 knobs[0].style.transform='translate(-50%,-50%) translateX('+r(34*u[0]*padBoxes[0]/100)+'px)';
 knobs[1].style.transform='translate(-50%,-50%) translateY('+r(-(wide.matches?30:34)*u[1]*padBoxes[1]/100)+'px)';
 knobs[1].style.background=u[1]<-.05?'var(--red)':'var(--gold)';
 for(let i=0;i<2;i++){
  const v=String(r(u[i]*100));
  if(padElements[i].getAttribute('aria-valuenow')!==v)padElements[i].setAttribute('aria-valuenow',v)
 }
 text('gear',m.neutral?'N':m.gear);
 if(!refresh)return;
 hudTick=m.elapsed;
 text('leftRead',Math.abs(m.tilt)>.03?r(Math.abs(m.tilt)*60)+'°':tr('Links · Rechts','Left · Right','左 · 右'));
 text('speed',r(m.v));text('timer',chron(m.elapsed));
 text('revNum',String(r(m.rpm/10)*10).replace(/(\d)(?=\d{3}$)/,lang==='de'?'$1.':'$1,'));
 $('mask').style.transform='translateX('+(m.rpm/115)+'%)';
 $('progress').style.transform='scaleX('+m.distance/(straight?6200:7200)+')';
 text('angle',r(60*Math.abs(m.tilt))+'° '+tr('Schräglage','lean','侧倾'));
 text('zone',straight?names.straight:m.distance<leg?'Wiesenttal':'Wipptal');
 text('route',course==='tour'&&speedrun?'Speedrun':names[course]);
 text('score',straight?'0–100  '+(m.time100?decimal(m.time100.toFixed(2))+' s':'—'):m.clean+'/'+(course==='practice'?3:6)+' '+tr('Kurven','bends','弯道'));
 text('passes',straight?'0–200  '+(m.time200?decimal(m.time200.toFixed(2))+' s':'—'):m.passed+' '+tr('überholt','passed','超车'));
 $('weather').hidden=m.rain<.08;
 if(!wide.matches){
  $('zones').style.visibility=straight?'hidden':'visible';
  $('locator').style.transform='translateX('+r(m.distance*padBoxes[2]/7200)+'px)';
  $('axle').style.transform='translateX('+r((.5+m.lateral/292)*padBoxes[3])+'px)';
 }
 $('bend').hidden=!m.curveDir;
 if(m.curveDir){text('bend',(m.curveDir<0?'← ':'→ ')+m.limit);$('bend').classList.toggle('warn',m.v>m.limit+4)}
 $('rival').hidden=!rider;
 if(rider){const delta=league.delta();text('rival',league.name()+'  '+gap(delta));$('rival').classList.toggle('behind',delta>0)}
 const direction=m.lateral>0?'← ':'→ ';
 const hit=tips[m.feedback]+(m.feedback==='clean'?' '+m.clean+'/'+(course==='practice'?3:6):m.feedback==='gear'?' '+m.gear:'');
 const hint=m.neutral?tips.neutral:!m.started?tr('Gas ↑  ·  W / RT','Throttle ↑  ·  W / RT','油门 ↑  ·  W / RT'):
  m.edge?direction+tr('Zurück auf die Straße','Back to the road','返回公路'):m.noteTime>0?hit:
  m.pitch>.45?'Wheelie':m.pitch<-.45?'Stoppie':m.spark?tr('Funkenflug','Sparks','火花'):
  m.shift<0?tr('↓ Zwischengas','↓ Throttle blip','↓ 补油'):m.rain>.05&&m.rain<.66&&m.distance<4800?tr('Regen · weniger Grip','Rain · less grip','下雨 · 抓地力降低'):'';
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
   ride.tick(word);bank-=step;
   if(m.started){
    if(course==='tour')league.record(m.elapsed,word);
    if(league.rider&&league.rider.path[m.elapsed]>m.distance+.01)ghostAhead=true;
    if(m.elapsed%30===0)sample()
   }
   if(m.finished)finish()
  }
  soundV4.update(m.rpm,Math.max(0,m.pedal),Math.max(0,-m.pedal),m.gear,m.v,course==='straight'?0:clamp((320-Math.abs(m.distance-3600))/152,0,1),m.shift,m.rain)
 }
 last=t;
 if((paint&&mode==='run')||dirty)draw();
 requestAnimationFrame(loop)
}
Reise.init({id:'vfr',pause,resume,restart});
localize();shiftMode(true);layout();soundIcon();road.begin();
select(speedrun?'tour':['straight','practice'].includes(queue.get('enter'))?queue.get('enter'):'tour');
if(queue.get('enter')==='board'){show();league.open()}
requestAnimationFrame(loop);
