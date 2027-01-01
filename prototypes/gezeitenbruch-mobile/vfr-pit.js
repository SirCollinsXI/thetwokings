import {createRide} from './vfr-core.js';
import {createRoad} from './vfr-road.js';
import {coach,turns} from './vfr-apex.js';
const $=id=>document.getElementById(id);
const settingsKey='gb.vfr.rig.v2';
const knobs=['preload','compression','rebound','ratio'];
const presets=[[88,82,88,98],[100,100,100,100],[113,118,114,106]];
const number=(v,min,max,d)=>Number.isFinite(v)?Math.max(min,Math.min(max,v)):d;
const clean=a=>knobs.map((k,i)=>number(a?.[i],80,120,100));
const write=(id,value)=>{const a=$(id);if(a.textContent!==value)a.textContent=value};
export function pit(ride,tr,get,set,chron,start){
 const m=ride.m,prefs=get(settingsKey,{});
 const cfg={A:clean(prefs.A),B:clean(prefs.B??presets[2]),slot:prefs.slot==='B'?'B':'A',
  west:prefs.west===true,clock:prefs.clock!==false,blur:prefs.blur===true,ghost:prefs.ghost!==false,
  roll:number(prefs.roll,0,35,29),dead:number(prefs.dead,0,22,7),sensitivity:number(prefs.sensitivity,70,145,100)};
 let run,slot,key,ghost,limit,loop;
 // Ten minutes of local input. Playback rebuilds the scene from the same
 // packed words, independently of the finish screen and the leaderboard.
 const words=new Uint16Array(72000);
 let length=0;
 function record(word){
  if(m.started&&length<words.length)words[length++]=word;
  run.tick()
 }
 const save=()=>set(settingsKey,cfg);
 const panel=$('pit');
 const element=(parent,type,label='')=>{
  const el=document.createElement(type);el.textContent=label;parent.append(el);return el
 };
 element(panel,'summary',tr('Pete · Fahrwerk & Strecke','Pete · Setup & route','皮特 · 调校与路线'));
 const row=(item,title)=>{
  const label=element(panel,'label',title);label.append(item);return item
 };
 function toggle(k,title){
  const c=row(document.createElement('input'),title);c.type='checkbox';c.checked=cfg[k];
  c.onchange=()=>{cfg[k]=c.checked;save();preview();applyView()}
 }
 const applyView=()=>{m.rollLimit=cfg.roll;m.blur=cfg.blur};
 const controls=[];
 function slider(title,k,min,max,unit='%'){
  const wrap=element(panel,'label',title),out=element(wrap,'output'),input=element(wrap,'input');
  input.type='range';input.min=min;input.max=max;
  const sync=()=>{input.value=typeof k==='number'?cfg[cfg.slot][k]:cfg[k];out.textContent=input.value+unit};
  input.oninput=()=>{
   if(typeof k==='number')cfg[cfg.slot][k]=+input.value;
   else cfg[k]=+input.value;
   sync();save();applyView();preview()
  };
  controls.push(sync)
 }
 const slotRow=element(panel,'div');slotRow.className='stack';
 for(const id of ['A','B']){
  const b=element(slotRow,'button','Setup '+id);b.id='pit'+id;
  b.onclick=()=>{cfg.slot=id;save();preview()}
 }
 const names=[tr('Komfort','Comfort','舒适'),tr('Straße','Road','公路'),tr('Sport','Sport','运动')];
 const buttons=element(panel,'div');buttons.className='presets';
 names.forEach((name,i)=>element(buttons,'button',name).onclick=()=>{cfg[cfg.slot]=[...presets[i]];save();preview()});
 slider(tr('Vorspannung','Preload','预载'),0,80,120);
 slider(tr('Druckstufe','Compression','压缩阻尼'),1,80,120);
 slider(tr('Zugstufe','Rebound','回弹阻尼'),2,80,120);
 slider(tr('Endübersetzung','Final drive','终传动比'),3,80,120);
 element(panel,'p',tr('Mehr Vorspannung hebt das Heck. Mehr Dämpfung bremst das Einfedern (Druck) oder Ausfedern (Zug). Eine höhere Übersetzung erhöht die Drehzahl bei gleichem Tempo.',
 'Preload raises the rear. Compression and rebound slow suspension travel in each direction. Higher gearing values raise rpm at the same speed.',
 '预载提高车尾，压缩和回弹阻尼分别减慢压缩和伸展。终传动比越大，同速转速越高。'));
 toggle('west',tr('Weststrecke · A6 Kochertalbrücke','West · A6 Kocher viaduct','西线 · A6 科赫河谷大桥'));
 toggle('clock',tr('Letzte Gondel · Zeitwertung','Last lift · time trial','末班缆车 · 限时'));
 toggle('ghost',tr('Eigener Geist · lokal','Personal ghost · local','本机个人幽灵'));
 const comparison=element(panel,'p');comparison.id='compareRig';
 function preview(){
  for(const f of controls)f();
  for(const id of ['A','B'])$('pit'+id).setAttribute('aria-pressed',String(cfg.slot===id));
  comparison.textContent=['A','B'].map(id=>{
   const prev=get(route()+'.'+id,null);
   return id+' · '+(prev?.parts?.join()===cfg[id].join()&&prev.time>0?chron(prev.time):'—')
  }).join('   /   ')
 }
 function route(){return 'gb.vfr.scenic2.'+(cfg.west?'west':'east')}
 const launch=element(panel,'button',tr('Probefahrt starten · Neustart','Test setup · restart','开始试车 · 重新开始'));
 launch.id='testRide';launch.className='mainbtn';launch.onclick=start;
 const options=$('handling');element(options,'summary',tr('Lenkung & Helm','Steering & helmet','转向与头盔'));
 const settingsStart=panel.children.length;
 slider(tr('Empfindlichkeit','Sensitivity','灵敏度'),'sensitivity',70,145);
 slider(tr('Totzone','Dead zone','死区'),'dead',0,22);
 slider(tr('Helmneigung · 0° für Komfort','Helmet roll · 0° for comfort','头盔倾角 · 0° 舒适'),'roll',0,35,'°');
 toggle('blur',tr('Randunschärfe','Edge blur','边缘模糊'));
 while(panel.children.length>settingsStart)options.append(panel.children[settingsStart]);
 const side=element(options,'label',tr('Lenkung rechts · nach Neustart','Steer right · reload','右手转向 · 重新载入'));
 const swap=element(side,'input');swap.type='checkbox';
 swap.checked=get('WernerMuehlen02.side',null)===1||get('WernerMuehlen02.side',null)!==0&&get('gb.controls.v1',{}).leftHand===true;
 swap.onchange=()=>{set('WernerMuehlen02.side',+swap.checked);set('gb.controls.v1',{...get('gb.controls.v1',{}),leftHand:swap.checked});location.reload()};
 preview();
 $('sip').onclick=()=>run?.sip();
 $('sip').title=tr('Werners Espresso · 8 Sekunden','Werner’s espresso · 8 seconds','维尔纳的浓缩咖啡 · 8 秒');
 $('pitHint').textContent=tr('Grün Gas · Gelb lupfen · Orange vorbereiten · Rot bremsen · Blau Apex · Violett Ausgang. Drei saubere Kurven in Folge laden den Espresso. Tippe auf die Tasse für 8 s Fokus.',
 'Green accelerate · Yellow lift · Orange prepare · Red brake · Blue apex · Violet exit. Three clean bends in a row unlock espresso. Tap the cup for 8 s of focus.',
 '绿加速 · 黄收油 · 橙准备 · 红刹车 · 蓝弯心 · 紫出弯。连续三个好弯后点咖啡杯获得 8 秒专注。');
 function reset(){
  cancelAnimationFrame(loop);length=0;$('review').ontoggle=null;ghost=run=null;m.drawLine=null;m.espresso=0;m.focusGap=m.focusLane=undefined;
  $('sip').hidden=$('review').hidden=true;
  if(!m.scenic)return;
  slot=cfg.slot;key=route();m.setup=Object.fromEntries(knobs.map((k,i)=>[k,cfg[slot][i]/100]));
  m.west=cfg.west;limit=cfg.clock?240*120:0;applyView();
  run=coach(m,ride.fleet);m.drawLine=run.draw;
  const best=cfg.ghost&&get(key,null);
  if(Array.isArray(best?.tape)&&best.tape.length>3&&best.tape.length<=12001&&best.tape.every(v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite))){
   const finish=(best.tape.length-1)*6;
   ghost={finish,path:new Float32Array(finish+1),line:new Float32Array(finish+1),tilt:new Float32Array(finish+1)};
   for(let i=0;i<=finish;i++){
    const a=best.tape[Math.floor(i/6)],b=best.tape[Math.ceil(i/6)],k=i%6/6;
    ghost.path[i]=(a[0]+(b[0]-a[0])*k)/10;ghost.line[i]=a[1]+(b[1]-a[1])*k;ghost.tilt[i]=(a[2]+(b[2]-a[2])*k)/60
   }
  }
 }
 const ticks=()=>m.elapsed+Math.round((m.penalty||0)*120);
 function hud(){
  if(!run)return;
  const sip=$('sip');sip.hidden=!run.ready&&!m.espresso;
  if(!sip.hidden){sip.disabled=!!m.espresso;write('sip','☕ '+(m.espresso?Math.ceil(m.espresso)+' s':'8 s'))}
  const grade=run.results.at(-1),p=run.forecast;
  if(grade&&!$('split').hidden)write('split','K'+(grade.i+1)+' · '+grade.grade+' · '+chron(m.splitTicks[grade.i])+(grade.perfect>1?' ×'+grade.perfect:''));
  if(m.stage===4){
   const road=m.west?'A6 · Kochertalbrücke':'A9 · A99 · A8 · A93';
   write('zone',road);write('landscapeZone',road)
  }
  if(m.started&&limit)write('route','🚡 '+(ticks()>limit?'+':'')+chron(Math.abs(limit-ticks())).slice(0,-3));
  if(m.curveDir&&p&&$('ideal').checked&&m.v>p.limit+2){
   const dist=Math.round(p.brake/1.025);
   if(dist<95+(m.espresso?80:0)&&dist> -60)write('bend',(m.curveDir<0?'← ':'→ ')+p.limit+' · '+(dist<=0?tr('Bremsen','Brake','刹车'):dist+' m'))
  }
 }
 function danger(){
  if(!run)return '';
  if(m.fasterBehind&&ride.fleet.some(a=>a.gap<0&&a.gap>-(m.espresso?260:125)&&a.velocity*1.44>m.v+30))
   return tr('↑ Schnell von hinten','↑ Fast car behind','↑ 后方快车');
  return $('ideal').checked&&run.blocked?tr('Abstand halten','Keep distance','保持车距'):''
 }
 function finish(rows,telemetry){
  if(!run)return;
  const total=ticks(),best=get(key,null),parts=knobs.map(k=>Math.round(m.setup[k]*100));
  const split=[...m.splitTicks.map((v,i)=>v+Math.round(run.results[i].penalty*120)),total];
  const sectors=split.map((v,i)=>v-(split[i-1]||0));
  const records=sectors.map((v,i)=>Math.min(v,best?.sectors?.[i]>0?best.sectors[i]:v));
  const record=!(best?.time>0)||total<best.time;
  const tape=record&&m.elapsed<=72000?run.track.map(a=>a.slice(0,3)):null;
  set(key,record?{time:total,sectors:records,tape}:{...best,sectors:records});
  const old=get(key+'.'+slot,null);
  if(old?.parts?.join()!==parts.join()||total<old.time)set(key+'.'+slot,{parts,time:total});
  preview();
  rows.push([tr('Strafe','Penalty','罚时'),'+'+m.penalty+' s'],[tr('Wertung','Total','总成绩'),chron(total)],
   [tr('Rekord','Best','最佳'),chron(record?total:best.time)],[tr('Sauber überholt','Clean passes','干净超车'),m.passClean]);
  if(limit)rows.push([tr('Gondel','Lift','缆车'),total<=limit?tr('Erreicht','Caught','赶上'):tr('Verpasst','Missed','错过')]);
  telemetry.push([tr('Beste Sektoren','Best sectors','最佳分段'),chron(records.reduce((a,b)=>a+b,0))]);
  run.results.forEach((a,i)=>telemetry.push(['K'+(i+1)+' · '+a.grade+' · '+Math.round(a.exit)+' km/h',chron(sectors[i])+' / '+chron(records[i])]));
  const top=run.results.reduce((x,y)=>x.value>=y.value?x:y);
  const t=turns[top.i],frames=run.track.filter(a=>a[0]>=t.entry*10&&a[0]<=t.exit*10);
  if(frames.length>1&&m.splitTicks[top.i]<=length)review(frames,top)
 }
 // Distance-aligned trace. Replay actual samples at the recorded 20 Hz.
 function review(frames,top){
  const box=$('review'),c=$('recap'),g=c.getContext('2d');
  box.hidden=false;box.open=false;
  write('reviewTitle',tr('Beste Kurve','Best bend','最佳弯道')+' · K'+(top.i+1)+' · '+top.grade);
  write('traceLabel',tr('Mint · Ideallinie   Gold · Deine Spur','Mint · target   Gold · actual','薄荷绿 · 理想路线   金 · 实际路线'));
  const view=$('cornerMovie');
  let startTime,sim,renderer,first,cursor,previous=-1;
  function rewind(){
   if(!sim){
    sim=createRide();renderer=createRoad(view,sim)
   }
   sim.reset('scenic');sim.m.setup=m.setup;sim.m.west=m.west;
   sim.m.drawLine=()=>{};
   let pos=0;
   while(pos<length&&sim.m.distance<turns[top.i].entry)sim.tick(words[pos++]);
   first=cursor=pos;previous=-1
  }
  const plot=(v,j)=>g.lineTo(12+352*(v[0]-frames[0][0])/(frames.at(-1)[0]-frames[0][0]),77-v[j]*.30);
  function paint(now){
   if(!box.open||!$('summary').open)return;
   startTime??=now;
   const i=Math.floor((now-startTime)/50)%frames.length,v=frames[i];
   if(!sim||i<previous)rewind();
   if(previous!==i){
    const until=Math.min(first+i*6,length);
    while(cursor<until&&!sim.m.finished)sim.tick(words[cursor++]);
    renderer.render('tour',null,true,2,'near',false);previous=i
   }
   g.fillStyle='#0a1a29';g.fillRect(0,0,380,155);
   g.fillStyle='#263a49';g.fillRect(12,33,352,88);
   g.fillStyle='#8493a3';g.fillRect(12,77,352,1);
   for(const j of [4,1]){
    g.strokeStyle=j===4?'#73e8cc':'#ffbf61';g.lineWidth=2;g.beginPath();
    for(let k=0;k<=(j===4?frames.length-1:i);k++)plot(frames[k],j);
    g.stroke()
   }
   g.fillStyle='#fff4d6';g.font='bold 14px monospace';g.fillText('K'+(top.i+1)+'   '+v[3]+' km/h   '+Math.abs(v[2])+'°   '+top.value+'/100',12,145);
   loop=requestAnimationFrame(paint)
  }
  box.ontoggle=()=>{cancelAnimationFrame(loop);startTime=null;if(box.open)loop=requestAnimationFrame(paint);else sim=renderer=null}
 }
 return {cfg,reset,tick:record,ghost:()=>ghost&&m.elapsed<ghost.finish?ghost:null,finish,ticks,danger,hud}
}
