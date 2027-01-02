// VFR pass v3 (v2 replay remains available with routed=false). Both the rider and the ranking worker use this exact integrator.
// The 16-bit input word contains 2 signed 7-bit axes and one of four shift
// actions. Even continuously changing analog input fits in the 65 KiB envelope.
export const leg=3600,track=[1170,2100,3010],step=1/120,maxSteps=21600;
const PI=Math.PI,cos=Math.cos,clamp=(n,x,y)=>Math.min(y,Math.max(x,n));
// The story route has its own bends, surface and traffic. Ranked v3 and
// archived v2 keep their original road, vehicle positions and clocks.
export const scenicStages=[0,640,1450,2490,3820,4720,5452,5840];
export const scenicBends=[1630,1970,2300,6090,6500,6920];
export const scenicRadii=[154,158,145,176,185,173];
export const scenicSpeeds=[122,108,116,104,89,82];
export const scenicScale=.41;
// A world station is measured along the route, not in screen pixels.
// One simulated metre advances 2.5 layout units before route scaling.
export const postInterval=50;
export function stationAt(metres,scenic,straight){
 const d=metres*2.5;
 if(scenic)return d*scenicScale;
 if(straight||d<=2250)return d;
 const compressed=Math.min(d-2250,1150/.55);
 return d-compressed*.45
}
export function metresAt(d,scenic,straight){
 if(scenic)return d/(2.5*scenicScale);
 const compressed=straight?0:Math.min(1150,Math.max(0,d-2250));
 return (d+compressed*(1/.55-1))/2.5
}
const fade=(d,start,end,k)=>clamp(Math.min((d-start)/k,(end-d)/k),0,1);
export const bridgeAt=d=>fade(d,950,1360,84);
// The exit is a guided left bend, not an extra scored corner. Share
// the same eased curvature between the handlebars and the camera.
export const exitLean=d=>Math.abs(d-168)<112?.5+.5*cos(PI*(d-168)/112):0;
// RC36 geometry and transmissions: https://global.honda/jp/news/1990/2900220v.html
// The 74 kW export model is approximated with a piecewise torque curve:
// https://www.2ri.de/Bikes/Honda/1990/VFR750F?part=Doc . Rider, tyres,
// damping, contact coordinates and drag are game calibrations, not limits.
const gears=[0,2.846,1.882,1.450,1.227,1.111,1.035],mass=246+76,gravity=9.81;
const moment=[36,40,44,49,53,56,60,64,69,72,70.6,61,44];
export const scenicRadius=i=>(scenicSpeeds[i]/3.6)**2/(gravity*1.06);
const tune=(m,key)=>clamp(m.setup?.[key]||1,.8,1.2);
function propulsion(m,speed,gas,brake,cut){
 const n=m.rpm/1000,base=Math.floor(n);
 const nm=moment[base]+(n-base)*(moment[base+1]-moment[base]);
 const ratio=gears[m.gear]*1.939*2.687*tune(m,'ratio');
 const force=nm*ratio*.92/(1.997/(2*PI));
 m.clutch=cut*clamp(.91+m.v/72,0,1);
 m.limiting=m.rpm>11450;
 const traction=gas*m.clutch*force/mass;
 const rolling=.014*gravity,air=.5*1.225*.36*speed*speed*(1-.28*m.slipstream)/mass;
 const engine=(1-gas)*(.18+.82*(n/11)**2)*ratio/6*clamp(m.v/32,0,1)*m.clutch;
 // Friction ellipse. Lateral load consumes the reserve for both brakes
 // and drive. The slip term penalises overspeed even at maximum steering.
 const available=gravity*m.friction;
 const required=speed*speed/m.radius;
 // The input can request a full 60° pose even on a straight. Ease
 // the steering contribution toward available grip instead of treating
 // that animation as proof of tyre slip. Keep the actual curve demand
 // uncapped: too much speed for the radius can still exhaust traction.
 const steering=gravity*Math.tan(Math.abs(m.tilt)*PI/3);
 const knee=.68*available,extra=Math.max(0,steering-knee);
 const supported=Math.min(steering,knee)+extra/(1+extra/(available-knee));
 const side=Math.max(required,supported);
 // At full lateral demand let braking trade a little cornering grip
 // for stopping power. The lost lateral reserve appears as slip.
 const priority=Math.min(.22*available,brake*11.8);
 const lateralCap=Math.sqrt(available*available-priority*priority);
 const reserve=Math.sqrt(Math.max(priority*priority,available*available-side*side));
 // Each wheel carries its own fraction of the combined force budget.
 // Normal forces in N, longitudinal demand and reserve in m/s².
 const front=m.frontLoad/(mass*gravity),rear=1-front;
 const frontCap=reserve*front,rearCap=reserve*rear;
 const demand=brake*11.8;
 // Linked brakes: prefer the front, then use the other wheel's margin.
 const brakeF=Math.min(frontCap,Math.max(demand*.72,demand-rearCap));
 const brakeR=Math.min(rearCap,demand-brakeF);
 m.braking=brakeF+brakeR;
 m.frontForce=-mass*brakeF;
 m.frontSlip=clamp((demand-m.braking)/Math.max(1,demand),0,1);
 m.skid=clamp((side-lateralCap)/gravity,0,1);
 if(required>available+1.5)m.dirty=true;
 const drive=Math.min(9,rearCap,traction);
 const coast=Math.min(engine,Math.max(0,rearCap-brakeR));
 m.rearForce=mass*(drive-brakeR-coast);
 // Slip signals are unmet force fractions, not measured wheel RPM.
 m.rearSlip=clamp((Math.min(9,traction)-drive)/Math.max(1,traction),0,1);
 m.driveLimited=gas>.2&&drive+0.1<Math.min(9,traction);
 return drive-rolling-air-coast-m.braking-m.skid*4
}
function surface(m,d){
 const boundary=139-36*m.bridge;
 const paint=m.stage===4?Math.abs(Math.abs(m.lateral)-47)<4:Math.abs(m.lateral)<4;
 m.surface=Math.abs(m.lateral)>boundary-9?'gravel':m.cobbles>.5?'cobbles':paint?'paint':'asphalt';
 m.friction=(m.surface==='gravel'?.62:m.surface==='cobbles'?1.04:m.surface==='paint'?1.22:1.43)-
  m.wetness*(paint?.52:.39);
 // Signed lateral wind, including the wake of a passing truck.
 const crossing=m.west?fade(d,3950,4570,70):0;
 m.wind=m.wake+(m.bridge*4.5+crossing*10.8+m.rain*3.6)*(.62+.38*Math.sin(d*.041));
}
function contact(m){
 // Rotate pads and hard parts around the tyre's ground contact point.
 // Positive clearance is air. Front and rear wheel compression combine
 // at each contact point, while moving hips/arm change the lateral reach.
 const lean=Math.abs(m.tilt*PI/3-m.bank);
 const a=cos(lean),b=Math.sin(lean);
 const load=m.travel+.08*m.nod;
 const inside=clamp((Math.abs(m.tilt)*60-21)/34,0,1);
 m.kneeGap=(.475-load-.055*inside)*a-(.215+.185*inside)*b;
 m.elbowGap=(.895-load-.18*inside)*a-(.20+.254*inside)*b;
 m.pegGap=(.326-m.travel)*a-.21*b;
 const moving=m.v>5&&!m.edge;
 m.knee=moving&&m.kneeGap<=0;
 m.elbow=moving&&m.elbowGap<=0;
 m.peg=moving&&m.pegGap<=0;
 m.spark=m.peg&&m.v>30
}
// Unsprung road input arrives at the rear tyre one wheelbase later.
// The two damped suspension legs respond to the same acceleration with
// opposite signs. Units are metres and seconds, positive = compression.
function suspension(m,acc){
 const distance=m.distance/(2.5*scenicScale);
 // A 0.53 m effective centre height on the 1.47 m wheelbase.
 // Filter load transfer so the grip solver never feeds itself instantly.
 const fraction=clamp(.48-acc*.53/(gravity*1.47),.10,.92);
 m.frontLoad+=(mass*gravity*fraction-m.frontLoad)*(1-Math.exp(-step*14));
 m.rearLoad=mass*gravity-m.frontLoad;
 const load=clamp(acc*.0036,-.035,.035);
 function bump(x){
  return m.cobbles*(.0075*Math.sin(5.4*x)+.0045*Math.sin(9.7*x))+
   .009*Math.max(0,1-Math.abs(x-65)*.6)+.012*m.bump+
   // Long undulations and shallow transverse joints on the open road.
   fade(x,650,6970,60)*(.004*Math.sin(x*.48)+.003*Math.sin(x*.87)+
    .006*Math.max(0,1-Math.abs(x%83-41)*.55))
 }
 const sag=(1-tune(m,'preload'))*.043+Math.abs(m.tilt)*.006;
 const fork=bump(distance)-load+sag,shock=bump(distance-1.47)+.76*load+sag;
 const forkDamping=tune(m,m.forkRate>0?'compression':'rebound');
 const rearDamping=tune(m,m.shockRate>0?'compression':'rebound');
 m.forkRate+=((fork-m.fork)*530-32*forkDamping*m.forkRate)*step;
 m.shockRate+=((shock-m.shock)*390-26*rearDamping*m.shockRate)*step;
 m.fork=clamp(m.fork+step*m.forkRate,-.055,.055);
 m.shock=clamp(m.shock+step*m.shockRate,-.05,.05);
 m.travel=(m.fork+m.shock)*.5;
 m.nod=Math.atan2(m.fork-m.shock,1.47);
}
function storyRoad(m,d){
 while(m.stage<7&&d>=scenicStages[m.stage+1])m.stage++;
 m.cobbles=fade(d,-50,605,45);
 m.bridge=bridgeAt(d);
 m.grade=-.035*fade(d,2530,2890,105)-.03*fade(d,5452,5840,96)+.075*fade(d,4720,5440,135)+.052*fade(d,5840,7160,120);
 m.rain=fade(d,4720,5452,168);
 const dryTrack=clamp(1-Math.abs(m.lateral-74)/35,0,1);
 m.wetness=m.rain*(1-.38*dryTrack);
 m.tunnel=fade(d,5392,5900,96)
}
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
export const districts=[0,460,1220,2250,3400,4300,5000,5450];
export function district(d){
 let i=0;
 while(i+1<districts.length&&d>=districts[i+1])i++;
 return i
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
 // Scenery stations, signed cruise km/h, lane, class, paint and feeder station.
 // Traffic is deterministic, including a fast rear entry and westbound works.
 const story=[
  [440,32,74,'car',3],[740,-37,-78,'estate',0],
  [786,25,72,'tractor',1,305],[1010,44,74,'van',2,390],[1420,-52,-74,'car',1,690],
  [1535,59,68,'bike',3,1180],[1595,59,87,'bike',0,1180],[1655,59,66,'bike',1,1180],
  [2210,-71,-64,'bike',2,1580],[2285,-71,-90,'bike',1,1580],[2360,-71,-65,'bike',3,1580],
  [3430,-83,-78,'car',0,2500],[3610,-115,-75,'sport',1,2670],
  [4050,82,94,'truck',3,3460],[4260,90,94,'camper',1,3520],
  [3900,130,0,'estate',2,3760],[3824,280,-94,'express',1,4020],
  [4620,-158,-342,'sport',0,3770],[4690,-85,-436,'truck',3,3920],
  [4650,-213,-248,'sport',2,4140],[3830,158,0,'van',0,4150],
  [5320,-77,-80,'car',0,4720],[5250,54,84,'bus',2,4850],
  [5900,-76,-70,'estate',3,5220],[6100,-69,-79,'van',2,5420],
  [6590,-56,-81,'bike',1,5890],[6980,-53,-70,'bike',2,6460],
  [5500,44,84,'car',3,4920],[7035,-85,-72,'car',2,6620]
 ];
 function vehicles(list,storyMode){
  return list.map(([start,kph,lane,shape,paint,trigger=0],id)=>({
   id,start,velocity:kph/1.44,lane,baseLane:lane,bike:storyMode?shape==='bike':shape===1,paint,front:kph<0,
   tractor:storyMode?shape==='tractor':routed&&id===1,
   group:storyMode?shape==='bike'&&id>=5&&id<=10:routed&&id>=12&&id<15,
   type:storyMode?shape:null,cruise:kph,motorway:start>=3820&&start<4720,
   large:shape==='truck'||shape==='bus'||shape==='camper',trigger,image:null
  }))
 }
 // Reuse the fleet array so that controls, mirrors and the audio mixer
 // never reference the old course after a restart.
 const classic=vehicles(route,false),fleet=[];
 let journey=null,scenic=false;
 const events=[0,1,2,3].map(mask=>({hit:!!(mask&1),pass:!!(mask&2)}));
 let clock=0;
 function reset(storyMode){
  clock=0;scenic=storyMode;
  if(scenic&&!journey)journey=vehicles(story,true);
  fleet.splice(0,fleet.length,...(scenic?journey:classic));
  for(const a of fleet){
   a.x=a.start;a.gap=a.trigger?Infinity:a.start;a.lane=a.baseLane;
   a.done=a.touched=a.indicator=false;a.departed=a.trigger?null:0;
   a.velocity=a.cruise/1.44;a.progress=a.cooldown=0;a.ahead=a.braking=a.counted=false
  }
 }
 // Advance in real time. A passed car retains its own world position and
 // can close from behind again. Lane changes reserve both lanes until done.
 function driveFleet(distance,m,dt){
  let event=0,wake=0,draft=0;
  m.impact=m.impactSide=0;
  m.fasterBehind=false;
  for(const a of fleet){
   if(a.departed===null){
    if(distance<a.trigger)continue;
    a.departed=clock
   }
   if(a.done)continue;
   const sign=a.front?-1:1;
   let target=Math.abs(a.cruise);
   // One-sided lanes end at junctions. Keep cross-traffic off the exit ramp.
   if(a.motorway&&(a.x>=4720||a.x<3820)||!a.motorway&&
      (a.start<3820&&a.x>=3820||a.start>=4720&&a.x<4720)){
    a.gap=Infinity;a.done=true;continue
   }
   if(a.motorway&&m.west&&a.x>4240&&a.x<4520)target=Math.min(110,target);
   if(!a.motorway){
    const cap=a.x<640?55:a.x<1450?100:a.x<2490?120:a.x<3820?140:a.x<5452?110:a.x<5840?100:95;
    target=Math.min(cap,target);
    a.lane=a.baseLane*(1-.18*bridgeAt(a.x))
   }
   // Look for a leader in front. Larger speed differences require more space.
   let leader=Infinity,pace=0;
   for(const b of fleet){
    if(b.departed===null||b.done||b.front!==a.front||Math.abs(b.lane-a.lane)>55)continue;
    const dx=(b.x-a.x)*sign;
    if(dx>0&&dx<leader){leader=dx;pace=Math.abs(b.velocity)*1.44}
   }
   if(!a.front&&a.x<distance&&Math.abs(a.lane-m.lateral)<43&&distance-a.x<leader){
    leader=distance-a.x;pace=m.v
   }
   const speed=Math.abs(a.velocity)*1.44;
   const headway=9+speed*.33+Math.max(0,speed-pace)*.55;
   if(a.motorway&&!a.front){
    if(a.indicator){
     a.progress+=dt;
     const t=clamp((a.progress-.58)/1.8,0,1);
     a.lane=a.from+(a.dest-a.from)*t*t*(3-2*t);
     if(t===1){a.indicator=0;a.lane=a.dest;a.cooldown=3}
    }else if(a.cooldown>0)a.cooldown-=dt;
    else{
     const passing=(leader<headway+55&&pace+10<target)||(a.type==='estate'&&a.lane===0&&a.x<4110);
     const dir=passing?-1:a.lane<94&&a.type!=='express'&&a.x>4160?1:0;
     const dest=a.lane+dir*94;
     if(dir&&Math.abs(dest)<=94&&a.x<4590){
      const free=(dx,v)=>Math.abs(dx)>23+.75*Math.max(0,Math.sign(dx)*(speed-v));
      let clear=Math.abs(m.lateral-dest)>49||free(distance-a.x,m.v);
      for(const b of fleet){
       if(!clear||b.departed===null||b.done||b.front||b===a)continue;
       if((Math.abs(dest-b.lane)<55||b.indicator&&dest===b.dest)&&!free(b.x-a.x,b.velocity*1.44))clear=false
      }
      if(clear){a.from=a.lane;a.dest=dest;a.indicator=dir;a.progress=0}
     }
    }
   }
   if(leader<headway)target=Math.min(target,Math.max(0,pace+(leader-headway)*.7));
   const next=speed+clamp(target-speed,-25*dt,(a.large?4:11)*dt);
   a.braking=next<speed;
   a.velocity=sign*next/1.44;
   a.x+=a.velocity*dt*scenicScale;
   a.gap=a.x-distance;
   const side=Math.abs(m.lateral-a.lane);
   if(!a.front&&a.gap<0&&a.gap> -260&&next>m.v+30)m.fasterBehind=true;
   if(!a.front&&a.gap>5&&a.gap<64&&next>30)
    draft=Math.max(draft,(1-a.gap/64)*clamp(1-side/57,0,1)*(a.large?1:a.bike?.22:.68));
   if(Math.abs(a.gap)<16&&side<108)
    wake+=(m.lateral>a.lane?1:-1)*clamp(1-Math.abs(a.gap)/16,0,1)*clamp(Math.abs(m.v-sign*next)/120,0,2)*(a.large?4:1.6);
   const length=a.bike?2.6:a.large?7:4, width=a.bike?23:a.large||a.tractor?47:42;
   if(!a.touched&&Math.abs(a.gap)<=length&&side<width){
    event|=1;a.touched=true;
    // Deeper overlap and longitudinal closing speed mean a harder
    // impact. Only the strongest simultaneous contact kicks the bike.
    const overlap=1-side/width;
    const relative=clamp(Math.abs(m.v-sign*next)/145,0,1);
    const severity=(.16+.84*overlap)*(.36+.64*relative);
    if(severity>m.impact){
     m.impact=severity;
     m.impactSide=clamp((m.lateral-a.lane)/width,-1,1)
    }
   }
   if(Math.abs(a.gap)>25)a.touched=false;
   if(a.gap>length)a.ahead=true;
   if(!a.front&&a.ahead&&a.gap< -length){
    if(!a.touched&&!a.counted){
     event|=2;a.counted=true;
     if(side>=width+8&&side<120&&!m.edge&&!m.bump)m.passClean++
    }
    a.ahead=false
   }
  }
  m.slipstream+=(draft-m.slipstream)*(1-Math.exp(-3.5*dt));
  m.wake=wake;
  return events[event]
 }
 function step(dt,distance,lateral,speed,m){
  let event=0;
  if(!clock&&speed<=0)return events[0];
  clock+=dt;
  if(scenic)return driveFleet(distance,m,dt/scenicScale);
  for(const a of fleet){
   if(a.done){
    // Let a passed vehicle leave the bottom of the view once. A later
    // speed change cannot make it reappear in front of the player.
    if(a.gap> -850)a.gap-=dt*Math.max(44,speed/1.44-a.velocity);
    continue
   }
   a.x=a.start+a.velocity*clock;
   if(routed&&(a.id===3||a.id===15)){
    const laneChange=clamp((a.x-3380)/370,0,1)*clamp((4350-a.x)/340,0,1);
    a.lane=a.baseLane+(a.id===3?-34:-39)*laneChange
   }
   const before=a.gap;
   a.gap=a.x-distance;
   // Narrow wheel contacts, not mirrors or shadows. There is a safe corridor
   // along the centre marking even when a car is coming the other way.
   // Ranked replays keep the original car-sized contact box for the tractor.
   const wide=scenic&&a.tractor;
   const length=a.bike?4.6:wide?9:7.5;
   if(!a.touched&&a.gap<before&&before>=-length&&a.gap<=length&&
      Math.abs(lateral-a.lane)<(a.bike?23:wide?49:42)){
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
const ratios=[0,2.846,2.062,1.631,1.333,1.153,1.035], rpmFor=(kph,n)=>kph*1.939*2.687*(m.scenic?gears[n]*tune(m,'ratio'):ratios[n])*1000/(60*1.997);
let tourScene,meters,local,straightTest,auto;
const vfrMotion={},m=vfrMotion;
function reset(course='tour'){
 straightTest=course==='straight';
 Object.assign(m,{penalty:0,passClean:0,setup:null,west:false,knee:false,elbow:false,peg:false,
  kneeGap:.475,elbowGap:.895,pegGap:.326,wind:0,wake:0,slipstream:0,fasterBehind:false,
  radius:Infinity,driveLimited:false,gripLoss:false,bank:0,leanNeed:0,wetness:0,surface:'asphalt',friction:1.43,
  countersteer:0,clutch:1,limiting:false});
 Object.assign(m,{frontLoad:mass*gravity*.48,rearLoad:mass*gravity*.52,
  frontForce:0,rearForce:0,frontSlip:0,rearSlip:0,impact:0,impactSide:0});
 Object.assign(m,{fork:0,shock:0,forkRate:0,shockRate:0,travel:0,nod:0});
 tourScene=1;meters=local=0;traffic.reset(course==='scenic');
 Object.assign(m,{stage:course==='scenic'?0:-1,tunnel:0,cobbles:course==='scenic'?1:0,grade:0,bridge:0,
  shoulder:0,trafficClock:0,compression:course==='scenic'?scenicScale:1});
 Object.assign(m,{turnLoad:0,turnIntegral:0,scenic:course==='scenic',elapsed:0,splitTicks:[],gears:0,wetError:false,finished:false,rain:0,grip:1,braking:0,maxTilt:0,maxBrake:0,peakRpm:0,v:0,peak:0,time100:null,time200:null,dir:0,pedal:0,tilt:0,lateral:54,dx:0,pitch:0,rpm:1350,neutral:false,gear:1,shift:0,wait:0,old:1350,blip:0,bump:0,hits:0,passed:0,clean:0,edge:false,spark:false,curve:0,dirty:false,started:false,feedback:'',noteTime:0,curveDir:0,limit:0,distance:0,skid:0})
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
 // Only the ranked v3 route uses the long straight and foothill profile.
 // Scenic terrain is advanced below, together with the story milestones.
 const v3=routed&&!m.scenic&&!straightTest;
 if(!m.scenic){
  m.rain=straightTest?0:v3?clamp(Math.min((d-4300)/315,(5020-d)/120),0,1):clamp(Math.min((d-3920)/360,(6220-d)/520),0,1);
  m.tunnel=straightTest?0:v3?clamp((240-Math.abs(d-5225))/56,0,1):clamp((320-Math.abs(d-leg))/152,0,1)
 }
 const compression=m.compression=m.scenic?scenicScale:v3&&d>=2250&&d<3400?.55:1;
 const mps=m.v/3.6;
 // Keep full steering travel. At pace damp the initial flick, but
 // release and direction reversals always respond promptly.
 const pace=m.scenic?clamp((m.v-65)/135,0,1):0;
 const response=m.scenic?(u*m.dir<0||Math.abs(u)<Math.abs(m.dir)?17:16-5*pace):13;
 m.dir+=(u-m.dir)*(1-Math.exp(-dt*response));
 m.pedal+=(p-m.pedal)*(1-Math.exp(-dt*(p<0?22:14)));
 const gas=Math.max(0,m.pedal),brake=Math.max(0,-m.pedal);
 const k=m.curve%3;
 const offset=m.scenic?(scenicBends[m.curve]??Infinity)-d:routed?corners[m.curve]-d:track[k]-meters;
 const limit=((m.scenic?scenicSpeeds:vmaxCurve)[m.curve]||120)-Math.round(m.rain*8);
 const radius=m.scenic?scenicRadii[m.curve]:routed?widths[m.curve]:reach[k];
 const turn=(tourScene===1?1:-1)*(k===1?1:-1);
 const enabled=!straightTest&&m.curve<tourScene*3;
 const f=enabled&&Math.abs(offset)<radius?.5*(1+cos(PI*offset/radius)):0;
 let banking=turn*f*(m.v/limit)**2*.67;
 if(m.scenic){
  surface(m,d);
  m.radius=f>0?scenicRadius(m.curve)/f:Infinity;
  m.bank=turn*f*.025;
  m.leanNeed=turn*Math.atan(mps*mps/(gravity*m.radius))*180/PI;
  banking=m.leanNeed/60-m.bank*3/PI;
  // Countersteer is transient and changes sign when the rider straightens.
  m.countersteer+=((.045+.06*pace)*(m.dir-u)-m.countersteer)*(1-Math.exp(-dt*20))
 }
 m.curveDir=enabled&&offset<Math.max(410,m.v*2.9)?turn:0;m.limit=limit;
 const maxLean=clamp(m.v/63,0,1);
 const exit=m.scenic?exitLean(d):0;
 const demand=clamp(m.dir+m.countersteer-.34*exit*(1-Math.abs(m.dir)),-1,1)*maxLean;
 m.tilt+=(demand-m.tilt)*(1-Math.exp(-dt*(7+3*brake)));
 const rebound=m.scenic?clamp(-m.forkRate*.09,0,.045):0;
 const baseGrip=1-.14*m.rain-.23*brake*brake-.07*gas-.15*Math.abs(m.pitch)-.11*m.cobbles-rebound;
 const grip=m.grip=m.scenic?baseGrip*clamp(m.friction/1.2,.65,1):baseGrip;
 m.maxTilt=Math.max(m.maxTilt,Math.abs(m.tilt)*60);
 // On the unranked journey, gently guide a stalled shoulder ride back to
 // the white line once the bend ends. Steering always cancels this nudge.
 const recover=m.scenic&&!f&&Math.abs(u)<.02&&m.v>8&&Math.abs(m.lateral)>117;
 m.shoulder=recover?m.shoulder+dt:0;
 const correction=m.shoulder>1.8?Math.sign(m.lateral)*.20:0;
 const turnRate=(m.tilt*grip-banking-correction+m.wind*.008+.34*exit*maxLean*grip)*clamp(m.v*2,0,168);
 m.dx+=(turnRate-m.dx)*(1-Math.exp(-dt*7));
 const boundary=139-36*m.bridge;
 if(d>120)m.lateral=clamp(m.lateral+dt*m.dx*compression*clamp((d-120)/200,0,1),-boundary,boundary);
 if(Math.abs(m.lateral)>=boundary&&m.dx*m.lateral>0)m.dx=0;
 // The sloped shoulder returns an unsteered bike to the asphalt.
 // A long exit straight affords a quicker recovery than a switchback.
 if(v3&&!f&&Math.abs(m.dir)<.04&&Math.abs(m.lateral)>112)
  m.lateral+=(Math.sign(m.lateral)*112-m.lateral)*(1-Math.exp(-dt*(d>2156&&d<4300?1.35:.061)));
 const wasEdge=m.edge;
 m.edge=Math.abs(m.lateral)>boundary-9&&m.v>3;
 m.spark=Math.abs(m.tilt)>.945&&m.v>76&&!m.edge&&d>490;
 if(m.scenic&&m.edge&&!wasEdge)m.penalty+=2;
 if(m.edge&&f>0)m.dirty=true;
 // Scenic only. Measure the support provided by the rider throughout
 // the bend. Steering briefly on the straight cannot buy a clean bend.
 if(m.scenic&&f>.15&&m.v>1){
  const ds=m.v/3.6*dt;
  const need=Math.max(.035,Math.abs(banking));
  m.turnLoad+=need*ds;
  m.turnIntegral+=clamp(turn*m.tilt*grip,0,need)*ds
 }
 if(enabled&&offset< -radius){
  const supported=!m.scenic||m.turnLoad>0&&m.turnIntegral>=m.turnLoad*.50;
  if(!m.dirty&&supported){m.clean++;message('clean',1.25)}
  else if(!m.dirty&&!supported)message('wide',1.25);
  if(m.scenic&&(m.dirty||!supported))m.penalty+=5;
  m.turnLoad=m.turnIntegral=0;
  m.splitTicks.push(m.elapsed);m.curve++;m.dirty=false
 }
 m.wait=Math.max(0,m.wait-dt);
 if(m.wait===0){
  m.shift=0;
  if(auto){
   const rev=rpmFor(m.v,m.gear);
   if(m.gear<6&&rev>=((v3||m.scenic)&&m.gear===5?9740:10200+gas*350))change(1);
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
 const penalty=(m.edge?clamp((m.v-39)*.40,0,21):0)+(m.bump>0?(m.scenic?18*m.bump/.52:18):0);
 const capacity=(1-.2*m.rain)*Math.sqrt(1-.48*m.tilt*m.tilt);
 m.braking=brake*11.8*capacity;

 m.peakRpm=Math.max(m.peakRpm,m.rpm);
 const rough=m.cobbles*(.32*clamp(m.v/35,0,1)+.048*Math.max(0,m.v-72));
 const grade=m.scenic?9.81*m.grade:v3&&d>4300&&d<5000?.54*Math.sin(PI*(d-4300)/700):0;
 if(!m.scenic)m.grade=grade/9.81;
 const driveAcc=m.scenic?propulsion(m,mps,gas,brake,cut):Math.min(9*capacity,traction)-drag-m.braking;
 const acc=driveAcc-penalty-grade-rough;
 m.maxBrake=Math.max(m.maxBrake,m.braking);
 if(m.scenic){
  m.gripLoss=m.skid>.015||m.driveLimited&&acc<-.15;
  suspension(m,acc);contact(m)
 }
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
  const ev=traffic.step(dt*compression,meters+(tourScene-1)*leg,m.lateral,m.v,m);
  if(ev.hit){
   if(m.scenic){
    m.penalty+=6;
    m.v*=1-.36*m.impact;
    m.dx+=m.impactSide*(20+65*m.impact)*clamp(m.v/50,0,1);
    m.bump=Math.max(m.bump,.52*m.impact)
   }else m.bump=.52;
   m.hits++;m.dirty=true;message(m.scenic&&m.impact<.3?'glance':'hit',.92)
  }
  if(m.rain>0&&(m.edge||ev.hit))m.wetError=true;
  if(ev.pass){m.passed++;message('pass',1)}
 }
 m.distance=Math.min(straightTest?6200:2*leg,meters+(tourScene-1)*leg);
 if(m.scenic)storyRoad(m,m.distance);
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
