// VFR pass v3 (v2 replay remains available with routed=false). Both the rider and the ranking worker use this exact integrator.
// The 16-bit input word contains 2 signed 7-bit axes and one of four shift
// actions. Even continuously changing analog input fits in the 65 KiB envelope.
export const leg=3600,track=[1170,2100,3010],step=1/120,maxSteps=21600;
const PI=Math.PI,cos=Math.cos,clamp=(n,x,y)=>Math.min(y,Math.max(x,n));
const axis=x=>Math.round(clamp(x,-1,1)*63)+63;
export function pack(steer,power,action){
 return axis(steer)|(axis(power)<<7)|(action<<14)
}
export function encode(inputs,n){
 let raw='';
 for(let i=0;i<n;i++)raw+=String.fromCharCode(inputs[i]>>8,inputs[i]&255);
 return btoa(raw)
}

export const corners=[965,1570,1990,4595,5790,6610],widths=[182,175,166,224,220,222];
export function district(d){
 return d<460?0:d<1220?1:d<2250?2:d<3400?3:d<4300?4:d<5000?5:d<5450?6:7
}
function trafficState(routed){
 // [initial longitudinal position, signed km/h, road offset, shape, colour]
 // All are on the road from the outset. No teleports, pace matching or RNG.
 const route=[
  [1240,-72,-76,0,0],[875,64,82,0,1],
  [3250,-72,-68,1,2],[1650,64,76,1,0],
  [4950,-72,-75,0,3],[6570,-72,-84,1,1],
  [2660,64,85,0,2],[8030,-72,-67,0,1],
  [3650,64,78,1,3],[9750,-72,-74,1,0],
  [11280,-72,-82,0,0],[12900,-72,-72,0,2]
 ];
 if(routed){
  route[0]=[655,-44,-73,0,0];
  route[1]=[553,25,105,0,1];
  route[2]=[680,44,74,0,2];
  route[3]=[1300,81,84,0,0];
  route[4]=[2420,-64,-72,0,3];
  route[5]=[8650,-82,-76,0,1];
  route[6]=[2280,78,79,0,2];
  route[7]=[9000,-66,-72,0,1];
  route.push([2530,-70,-81,1,1],[2590,-70,-48,1,3],[2650,-70,-87,1,2],
   [1020,91,-70,0,2],[4150,38,78,0,3])
 }
 const fleet=route.map(([start,kph,lane,bike,paint],id)=>({
  id,baseLane:lane,tractor:routed&&id===1,group:routed&&id>=12&&id<15,
  start,velocity:kph/1.44,lane,bike,paint,front:kph<0,
  x:start,gap:start,done:false,touched:false,image:null
 }));
 const events=[0,1,2,3].map(mask=>({hit:!!(mask&1),pass:!!(mask&2)}));
 let clock=0;
 function reset(){
  clock=0;
  for(const a of fleet){a.lane=a.baseLane;a.x=a.gap=a.start;a.done=a.touched=false}
 }
 function step(dt,distance,lateral,speed){
  let event=0;
  if(!clock&&speed<=0)return events[0];
  clock+=dt;
  for(const a of fleet){
   if(a.done){
    // Let a passed vehicle leave the bottom of the view once. A later
    // speed change cannot make it reappear in front of the player.
    if(a.gap> -65)a.gap-=dt*Math.max(44,speed/1.44-a.velocity);
    continue
   }
   a.x=a.start+a.velocity*clock;
   // Visible moves between the outer and inner parts of the passing lanes.
   if(routed&&(a.id===3||a.id===15)){
    const laneChange=clamp((a.x-3380)/370,0,1)*clamp((4350-a.x)/340,0,1);
    a.lane=a.baseLane+(a.id===3?-34:-39)*laneChange
   }
   const before=a.gap;
   a.gap=a.x-distance;
   // Narrow wheel contacts, not mirrors or shadows. There is a safe corridor
   // along the centre marking even when a car is coming the other way.
   const length=a.bike?4.6:7.5;
   if(!a.touched&&a.gap<before&&before>=-length&&a.gap<=length&&
      Math.abs(lateral-a.lane)<(a.bike?23:42)){
    event|=1;a.touched=true
   }
   if(a.gap < -length){
    if(!a.front&&!a.touched)event|=2;
    a.done=true
   }
  }
  return events[event]
 }

 return {fleet,reset,step}
}

export function createRide(routed=true){
const traffic=trafficState(routed);
const reach=[247,271,222];
const vmaxCurve=[126,118,116,112,106,98];
const ratios=[0,2.846,2.062,1.631,1.333,1.153,1.035], rpmFor=(kph,n)=>kph*1.939*2.687*ratios[n]*1000/(60*1.997);
let tourScene,meters,local,straightTest,auto;
const vfrMotion={},m=vfrMotion;
function reset(course='tour'){
 straightTest=course==='straight';
 tourScene=1;meters=local=0;traffic.reset();
 Object.assign(m,{trafficClock:0,scenic:course==='scenic',elapsed:0,splitTicks:[],gears:0,wetError:false,finished:false,rain:0,grip:1,braking:0,maxTilt:0,maxBrake:0,peakRpm:0,v:0,peak:0,time100:null,time200:null,dir:0,pedal:0,tilt:0,lateral:54,dx:0,pitch:0,rpm:1350,neutral:false,gear:1,shift:0,wait:0,old:1350,blip:0,bump:0,hits:0,passed:0,clean:0,edge:false,spark:false,curve:0,dirty:false,started:false,feedback:'',noteTime:0,curveDir:0,limit:0,distance:0,skid:0})
 if(course==='practice'){
  tourScene=2;meters=510;
  Object.assign(m,{curve:3,gear:2,v:88,rpm:rpmFor(88,2),distance:meters+leg})
 }
}
function message(text,duration=1){m.feedback=text;m.noteTime=duration}
function change(sign){
 if(!auto&&m.v<1.5&&m.gear===1){
  if(m.neutral){m.neutral=false;m.gear=sign>0?2:1;message('gear',.5);return}
  if(sign<0){m.neutral=true;message('neutral',1.2);return}
 }
 const next=m.gear+sign;
 if(m.wait>0||next<1||next>6)return;
 const target=rpmFor(m.v,next);
 if(sign<0&&target>11280){message('redline',.65);return}
 m.shift=sign;m.old=m.rpm;m.gear=next;m.wait=sign<0?.165:.134
}
function tick(word){
 const dt=step, u=((word&127)-63)/63, p=(((word>>7)&127)-63)/63, command=word>>14;
 if(m.finished||(!m.started&&p<=.02&&command<2))return;
 m.started=true;m.elapsed++;local=m.elapsed*step;
 auto=command===0;
 if(auto)m.neutral=false;
 if(command>1)change(command===2?-1:1);
 if(m.neutral){
  m.pedal=clamp(p,0,1);m.v=0;m.tilt=0;m.dx=0;m.shift=m.wait=0;
  m.rpm+=(1350+10150*m.pedal-m.rpm)*(1-Math.exp(-dt*(p>.1?4.7:3.3)));
  m.noteTime-=dt;return
 }
 m.noteTime-=dt;m.bump=Math.max(0,m.bump-dt);
 const d=meters+(tourScene-1)*leg;
 // A brief, position-dependent shower over the foothills. All riders meet
 // the same conditions. Load transfer and wet asphalt reduce lateral grip.
 m.rain=straightTest?0:routed?clamp(Math.min((d-4300)/315,(5020-d)/120),0,1):clamp(Math.min((d-3920)/360,(6220-d)/520),0,1);
 // Story covers a longer distance for each landmark. Vehicles, steering
 // displacement and the route all use the same scale. The simulation rate,
 // engine, gear ratios and ranked course are unchanged.
 const stretch=routed&&!straightTest&&d>=2250&&d<3400;
 const compression=(m.scenic?.49:1)*(stretch?.55:1);
 const mps=m.v/3.6;
 m.dir+=(u-m.dir)*(1-Math.exp(-dt*13));
 m.pedal+=(p-m.pedal)*(1-Math.exp(-dt*(p<0?22:14)));
 const gas=Math.max(0,m.pedal),brake=Math.max(0,-m.pedal);
 const k=m.curve%3,radius=routed?widths[m.curve]:reach[k],offset=routed?corners[m.curve]-d:track[k]-meters,limit=(vmaxCurve[m.curve]||120)-Math.round(m.rain*8);
 const turn=(tourScene===1?1:-1)*(k===1?1:-1);
 const enabled=!straightTest&&m.curve<tourScene*3;
 const f=enabled&&Math.abs(offset)<radius?.5*(1+cos(PI*offset/radius)):0;
 const banking=turn*f*(m.v/limit)**2*.67;
 m.curveDir=enabled&&offset<Math.max(410,m.v*2.9)?turn:0;m.limit=limit;
 const maxLean=clamp(m.v/63,0,1);
 const demand=m.dir*maxLean;
 m.tilt+=(demand-m.tilt)*(1-Math.exp(-dt*(7+3*brake)));
 const grip=m.grip=1-.14*m.rain-.23*brake*brake-.07*gas-.15*Math.abs(m.pitch);
 m.maxTilt=Math.max(m.maxTilt,Math.abs(m.tilt)*60);
 const turnRate=(m.tilt*grip-banking)*clamp(m.v*2,0,168);
 m.dx+=(turnRate-m.dx)*(1-Math.exp(-dt*7));
 if(d>120)m.lateral=clamp(m.lateral+dt*m.dx*compression*clamp((d-120)/200,0,1),-139,139);
 if(Math.abs(m.lateral)>=139&&m.dx*m.lateral>0)m.dx=0;
 // The sloped shoulder returns an unsteered bike to the asphalt.
 // A long exit straight affords a quicker recovery than a switchback.
 if(routed&&!straightTest&&!f&&Math.abs(m.dir)<.04&&Math.abs(m.lateral)>112)
  m.lateral+=(Math.sign(m.lateral)*112-m.lateral)*(1-Math.exp(-dt*(d>2156&&d<4300?1.35:.061)));
 m.edge=Math.abs(m.lateral)>130&&m.v>3;
 m.spark=Math.abs(m.tilt)>.945&&m.v>76&&!m.edge&&d>490;
 if(m.edge&&f>0)m.dirty=true;
 if(enabled&&offset< -radius){
  if(!m.dirty){m.clean++;message('clean',1.25)}
  m.splitTicks.push(m.elapsed);m.curve++;m.dirty=false
 }
 m.wait=Math.max(0,m.wait-dt);
 if(m.wait===0){
  m.shift=0;
  if(auto){
   const rev=rpmFor(m.v,m.gear);
   if(m.gear<6&&rev>=(routed&&!straightTest&&m.gear===5?9740:10200+gas*350))change(1);
   else if(m.gear>1&&rpmFor(m.v,m.gear-1)<(brake>.25?9700:gas>.7?9000:7600))change(-1)
  }else if(m.gear>1&&rpmFor(m.v,m.gear)<1620)change(-1)
 }
 const drive=rpmFor(m.v,m.gear),clutch=1350+gas*3250*clamp(1-m.v/50,0,1);
 const target=Math.max(clutch,drive);
 m.blip=m.shift<0?Math.sin(PI*m.wait/.165):0;
 const movingTarget=m.shift>0?target+(m.old-target)*Math.pow(m.wait/.134,2):target+m.blip*290;
 m.rpm=clamp(m.rpm+(movingTarget-m.rpm)*(1-Math.exp(-dt*(m.shift?47:23))),1350,11500);
 const cut=(drive>11480||m.wait>.06)?0:1;
 if(cut&&m.v>0)m.gears|=1<<(m.gear-1);
 const torque=.74+.26*Math.exp(-((m.rpm-8100)**2)/15000000);
 const traction=gas*cut*ratios[m.gear]*4.11*torque*(1-.18*clamp((m.v-98)/36,0,1));
 const drag=.12+(.00083-.00007*clamp((m.v-190)/32,0,1))*mps*mps+(1-gas)*(.2+.75*m.rpm/11000)*clamp(m.v/32,0,1);
 const penalty=(m.edge?clamp((m.v-39)*.40,0,21):0)+(m.bump>0?18:0);
 const capacity=(1-.2*m.rain)*Math.sqrt(1-.48*m.tilt*m.tilt);
 m.braking=brake*11.8*capacity;
 m.maxBrake=Math.max(m.maxBrake,m.braking);
 m.peakRpm=Math.max(m.peakRpm,m.rpm);
 const grade=routed&&!straightTest&&d>4300&&d<5000?.54*Math.sin(PI*(d-4300)/700):0;
 const acc=Math.min(9*capacity,traction)-drag-m.braking-penalty-grade;
 const wheel=gas>.9&&m.gear===1&&m.v>9&&m.v<73&&!m.edge?clamp((acc-6.2)*.44,0,1):0;
 const stop=brake>.86&&m.v>14?clamp((brake-.86)*7.15,0,1)*clamp((144-m.v)/47,0,1):0;
 m.pitch+=((wheel-stop)*clamp(1-Math.abs(m.tilt)*2.8,0,1)-m.pitch)*(1-Math.exp(-dt*8));
 m.v=clamp(m.v+acc*3.6*dt,0,225);
 m.peak=Math.max(m.peak,m.v);
 if(m.v>=100&&m.time100===null)m.time100=local;
 if(m.v>=200&&m.time200===null)m.time200=local;
 meters+=m.v/1.44*dt*compression;
 if(!straightTest){
  m.trafficClock+=dt*compression;
  const ev=traffic.step(dt*compression,meters+(tourScene-1)*leg,m.lateral,m.v);
  if(ev.hit){m.bump=.52;m.hits++;m.dirty=true;message('hit',.92)}
  if(m.rain>0&&(m.edge||ev.hit))m.wetError=true;
  if(ev.pass){m.passed++;message('pass',1)}
 }
 m.distance=Math.min(straightTest?6200:2*leg,meters+(tourScene-1)*leg);
 if(meters>=(straightTest?6200:leg)){
  if(tourScene===1&&!straightTest){tourScene=2;meters-=leg}
  else {meters=straightTest?6200:leg;m.finished=true}
 }
}

 reset();
 return {m,fleet:traffic.fleet,tick,reset}
}

// Only complete, canonical full-course tapes can enter the board. No
// positions, split times, weather or scores are accepted from the client.
export function replayPass(tape,sample,routed=true){
 if(typeof tape!=='string'||tape.length>57600||tape.length<12000||tape.length%4)return null;
 let raw;
 try{raw=atob(tape)}catch{return null}
 if(raw.length%2||btoa(raw)!==tape)return null;
 const {m,tick}=createRide(routed);
 if(sample)sample(0,m.distance,m.lateral,m.tilt);
 for(let i=0;i<raw.length;i+=2){
  const word=(raw.charCodeAt(i)<<8)|raw.charCodeAt(i+1);
  if(m.finished||(word&127)===127||((word>>7)&127)===127)return null;
  tick(word);
  if(!m.started)return null;
  if(sample)sample(m.elapsed,m.distance,m.lateral,m.tilt)
 }
 return m.finished&&m.splitTicks.length===6?{steps:m.elapsed,clean:m.clean,at:m.splitTicks}:null
}

// Trophy bits are shared with the journey menu. A personal ghost needs a
// genuine overtake. Public challengers must have a faster time than the PB.
export const gold=95*120;
export function earned(m,course,opponent,previous,wasAhead){
 if(!m.finished)return 0;
 const tour=course==='tour';
 const beat=opponent&&m.elapsed<opponent.finish&&
   (opponent.alias?opponent.finish<(previous?.steps??Infinity):wasAhead);
 return (tour?1:0) | (m.gears===63?2:0) | (Math.round(m.maxTilt)===60?4:0) |
  (tour&&m.clean===6?8:0) | (tour&&!m.hits?16:0) |
  (course!=='straight'&&!m.wetError?32:0) | (tour&&beat?64:0) |
  (tour&&m.elapsed<=gold?128:0)
}
