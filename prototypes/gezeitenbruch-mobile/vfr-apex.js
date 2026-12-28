// Story only. Positions are longitudinal stations, lateral values are renderer
// units. Never inject steering, time or engine changes into the replay stream.
import {scenicBends,scenicRadii,scenicScale,bridgeAt} from './vfr-core.js';
const U=2.5*scenicScale, clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const ease=t=>(t=clamp(t,0,1),t*t*(3-2*t));
const blend=(a,b,t)=>a+(b-a)*ease(t);
const colours={gas:'#5aff95',lift:'#ffe069',prepare:'#ff9c36',brake:'#ff424d',apex:'#5dcfff',exit:'#c58bff'};
// Stations of the geometric peak and of the racing apex are distinct.
// The entry to the next turn constrains the exit lane and speed of this one.
export function plan(bends=scenicBends){
 const profiles=[['opening',-.14],['switch',0],['closing',.19],['double',-.22,.25],['hairpin',.22],['late',.17]];
 const turns=bends.map((centre,i)=>{
  const length=scenicRadii[i],dir=i%2?1:-1;
  const [type,...points]=profiles[i];
  return {i,dir,type,centre,entry:centre-length,exit:centre+length,
   apex:points.map(p=>centre+length*p),outer:72-dir*40,inside:72+dir*44}
 });
 for(let i=turns.length-1;i>=0;i--){
  const t=turns[i],next=turns[i+1];
  t.link=next?clamp(1-(next.entry-t.exit)/225,0,1):0;
  t.out=next?blend(t.outer,next.outer,t.link):t.outer;
  t.turn=t.entry+(t.apex[0]-t.entry)*(.22+.12*t.link);
  t.drive=t.apex.at(-1)+(t.exit-t.apex.at(-1))*(.2+.22*t.link);
 }
 return turns
}
export const turns=plan();
export function target(d,layout=turns){
 const t=layout.find(a=>a.exit>=d);
 if(!t)return 74;
 const prev=layout[t.i-1],a=t.apex[0],b=t.apex.at(-1);
 if(d<t.entry){
  const end=prev?.exit??0;
  if(d<end+100&&end>0)return blend(prev.out,t.entry-end<195?t.outer:74,(d-end)/Math.min(t.entry-end,100));
  if(d>=3820&&d<=4720)return 94*ease((d-3820)/95)*ease((4720-d)/95)+74*(1-ease((d-3820)/95)*ease((4720-d)/95));
  return blend(74-14*bridgeAt(d),t.outer,(d-t.entry+95)/95)
 }
 if(d<a)return blend(t.outer,t.inside,(d-t.turn)/(a-t.turn));
 if(d<b)return t.inside-t.dir*24*Math.sin(Math.PI*(d-a)/(b-a))**2;
 return blend(t.inside,t.out,(d-b)/(t.exit-b))
}
// Predict each vehicle at the time we would reach the station. Prefer the
// nearest open interval on our carriageway; stop the ribbon if none remains.
export function corridor(m,fleet,gap,desired){
 const d=m.distance+gap;
 const motorway=d>3850&&d<4690,bridge=bridgeAt(d);
 let lo=motorway?-112:19,hi=motorway?112:123-36*bridge;
 const sec=gap/(Math.max(14,m.v)/3.6*U);
 let intervals;
 for(const a of fleet){
  if(!Number.isFinite(a.gap)||a.departed===null)continue;
  const z=a.gap+a.velocity*scenicScale*sec;
  if(Math.abs(z-gap)>(a.bike?9:17)+Math.min(sec*2,12))continue;
  const pad=(a.bike?29:a.tractor||a.type==='truck'||a.type==='bus'?57:49)+(a.indicator?12:0);
  const x=a.lane;
  if(x+pad<lo||x-pad>hi)continue;
  const free=[];
  for(const [l,h] of intervals||[[lo,hi]]){
   if(x-pad>l)free.push([l,Math.min(x-pad,h)]);
   if(x+pad<h)free.push([Math.max(l,x+pad),h])
  }
  if(!free.length)return null;
  intervals=free
 }
 if(!intervals)return clamp(desired,lo,hi);
 let best=Infinity,choice=null;
 for(const [l,h] of intervals){
  const v=clamp(desired,l,h),cost=Math.abs(v-desired)+.3*Math.abs(v-m.lateral);
  if(cost<best){best=cost;choice=v}
 }
 return choice
}
export function approach(m,t=turns[m.curve]){
 if(!t)return {brake:Infinity,limit:0,focus:7200};
 const grip=clamp((m.grip??1)*(1-.16*(m.wetness||0)),.4,1);
 const grade=m.grade||0;
 const decel=clamp(8.7*grip*Math.sqrt(1-.55*m.tilt*m.tilt)+9.81*grade,2.4,10);
 const limit=Math.round(m.limit*Math.sqrt(grip)*(1-.055*t.link));
 const v=m.v/3.6,required=Math.max(0,v*v-(limit/3.6)**2)/(2*decel);
 const brake=t.turn-(required+v*.42)*U;
 const focus=t.apex.find(d=>d>m.distance+8)??t.exit;
 return {brake,limit,focus}
}
export function phaseAt(d,t,p,v){
 if(!t)return 'gas';
 if(t.apex.some(a=>Math.abs(a-d)<10))return 'apex';
 if(d>=t.drive)return 'exit';
 if(d>t.apex.at(-1))return 'gas';
 if(v>p.limit+2&&d>=p.brake)return 'brake';
 if(d>=p.brake-42)return 'prepare';
 if(d>=p.brake-105||d>=t.entry)return 'lift';
 return 'gas'
}
export function coach(m,fleet){
 const track=[],results=[],data={streak:0,perfect:0,ready:false,track,results};
 let lastClean=m.clean,lastHits=m.hits,prior=m.dir,lastError=0;
 const begin=()=>({n:0,line:0,lean:0,jerk:0,apex:[],brake:null,exit:0,contact:false});
 let score=begin(),forecast=approach(m);
 m.espresso=0;
 data.sip=()=>{if(data.ready&&!m.espresso){data.ready=false;m.espresso=8;return true}return false};
 data.draw=(g,project)=>{
  const t=turns[m.curve],p=forecast,boost=m.espresso>0;
  g.save();
  let prev=null,blocked=false;
  const step=boost?5:9;
  for(let z=step-m.distance%step;z<=Math.min(7200-m.distance,boost?460:335);z+=step){
   const d=m.distance+z,curve=d>(t?.exit??Infinity)?turns[m.curve+1]:t;
   const lane=corridor(m,fleet,z,blend(m.lateral,target(d),z/50));
   const point=project(z,lane??target(d));
   if(!point)continue;
   const {x,y,q}=point,w=Math.max(1,Math.round((boost?7:5)*q));
   if(lane===null||prev&&Math.abs(prev.lane-lane)>45){blocked=true;g.fillStyle=colours.brake;g.fillRect(x-2*w,y,w*4,3);break}
   const phase=phaseAt(d,curve,curve===t?p:approach(m,curve),m.v);
   if(prev){
    g.beginPath();g.moveTo(prev.x,prev.y);g.lineTo(x,y);
    g.strokeStyle='#071921bc';g.lineWidth=w+2;g.stroke();
    g.strokeStyle=colours[phase];g.lineWidth=w;g.stroke()
   }
   if(phase==='apex'&&curve.apex.some(a=>d>=a&&d-step<a)){
    const size=boost?7:4;
    g.save();g.translate(x,y);g.rotate(Math.PI/4);g.fillStyle='#061d38';g.fillRect(-size,-size,2*size,2*size);
    g.fillStyle=colours.apex;g.fillRect(1-size,1-size,2*size-2,2*size-2);g.restore()
   }
   prev={x,y,lane}
  }
  data.blocked=blocked;
  g.restore()
 };
 data.tick=()=>{
  if(!m.started)return;
  m.espresso=Math.max(0,m.espresso-1/120);
  if(m.espresso<1e-8)m.espresso=0;
  const t=turns[results.length],d=m.distance;
  if(m.elapsed%6===1||results.length!==m.curve){
   forecast=approach(m,t);data.forecast=forecast;
   m.focusGap=clamp(forecast.focus-d,25,170);
   m.focusLane=corridor(m,fleet,m.focusGap,target(d+m.focusGap))??m.lateral;
   const lane=corridor(m,fleet,0,target(d))??m.lateral;
   lastError=Math.abs(lane-m.lateral);
   if(m.elapsed<=72000)track.push([Math.round(d*10),Math.round(m.lateral),Math.round(m.tilt*60),Math.round(m.v),Math.round(lane)])
  }
  if(!t)return;
  if(m.hits!==lastHits){data.streak=data.perfect=0;lastHits=m.hits;score.contact=true}
  if(d>t.entry-240&&m.braking>1.6&&score.brake===null)score.brake=Math.abs(forecast.brake-d);
  if(d>=t.entry){
   score.n++;score.line+=lastError;score.jerk+=Math.abs(m.dir-prior);
   score.lean+=Math.abs(60*m.tilt-(m.leanNeed??0));
   score.exit=m.v;
   for(let j=0;j<t.apex.length;j++)if(d>=t.apex[j]&&score.apex[j]==null)score.apex[j]=lastError;
   if(d>=t.turn&&score.turn==null&&t.dir*m.tilt>.12)score.turn=Math.abs(d-t.turn)
  }
  prior=m.dir;
  if(m.curve<=results.length)return;
  const clean=m.clean>lastClean&&!score.contact;lastClean=m.clean;
  const n=Math.max(1,score.n),apex=Math.max(0,...score.apex),line=score.line/n;
  const value=clamp(Math.round(100-Math.min(15,(score.brake??0)/10)-Math.min(12,(score.turn??100)*.15)
    -Math.min(22,apex*.31)-Math.min(20,line*.33)-Math.min(12,score.lean/n*.48)
    -Math.min(10,Math.abs(score.exit-forecast.limit*1.12)*.17)-Math.min(9,score.jerk*1.4)),0,100);
  const grade=!clean?'C':value>=90?'S+':value>=80?'S':value>=66?'A':value>=47?'B':'C';
  data.streak=clean?data.streak+1:0;data.perfect=grade==='S+'?data.perfect+1:0;
  if(data.streak&&data.streak%3===0)data.ready=true;
  results.push({i:t.i,grade,clean,value:clean?value:0,apex,line,exit:score.exit,perfect:data.perfect,penalty:m.penalty||0});
  score=begin()
 };
 return data
}
