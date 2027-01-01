// Shared with the inline simulation in Gezeitenbruch.html. Keep byte equality.

'use strict';
// World coordinates are integer-scale artwork pixels. y is the character's feet.
const STEP = 1/120, START = 31, GOAL = 1618;
const clamp = (x,lo,hi) => Math.max(lo,Math.min(x,hi));
const segment = (x,w,y,kind='dock') => ({x,w,y,kind,dx:0,dy:0});
function harbour(route,opponent=null){
  const high=route===true, cycle=route==='cycle';
  const land = [
    [-120,246,116],[478,100,106],[606,68,90],[708,86,115],
    [1176,89,103],[1290,70,87],[1392,48,104],[1472,54,82],[1556,274,66]
  ].map(a=>segment(...a));
  const path = high ? [
    [186,34,16,'crate'], [277,78,19,'ferry',402],
    [846,34,15,'crate'], [914,34,23,'crate'], [1000,78,19,'ferry',1096]
  ].map(([center,w,lift,kind,end])=>({
    ...segment(center-w/2,w,123-lift,kind),home:center-w/2,lift,
    end:kind==='ferry'?end-w/2:null,travel:0,vx:0,vy:0
  })) : [
    [153,33,132],[218,34,122],[287,32,132],[348,40,138],[416,34,125],
    [819,30,136],[881,31,123],[948,25,131],[997,33,139],[1060,31,123],[1122,28,132]
  ].map(([x,w,y])=>segment(x,w,y,'post'));
  const s={
    high,cycle,land,path,platforms:[...land,...path],t:0,water:high?123:166,clock:0,
    phase:'ready', checkpoint:0,dips:0,fall:0,buffer:0,grace:0,
    splash:null,
    opponent,line:{xy:new Int16Array(7200),stride:4,steps:0,splits:[],gates:[]},
    p:{x:START,y:116,vx:0,vy:0,on:land[0],face:1,parcel:false},
    marks:[[304,high?75:104],[1014,high?73:107],[1498,55]].map(([x,y])=>({x,y,got:false}))
  };
  s.line.xy[0]=START;s.line.xy[1]=s.p.y;
  if(cycle){
    for(const b of path){
      b.rest=b.y;
      b.flood=107+(b.y-132)/2;
    }
    if(opponent)s.t=opponent.line.start.t;
    updateTide(s);
  }
  // Replay the exact first wave and crate velocities. Preserve platform references.
  if(opponent&&high){
    const start=opponent.line.start;
    s.t=start.t;s.water=start.water;
    start.path.forEach((b,i)=>Object.assign(path[i],b));
  }
  return s;
}
// A 16 s cycle. The same eleven decks slide along their piles, so a change
// of tide never removes a landing, moves a gap sideways or unseats a rider.
function updateTide(s){
  const phase=s.t%16;
  s.tide=(1-Math.cos(phase*Math.PI/8))/2;
  s.rising=phase<8;
  s.water=166-43*s.tide;
  for(const b of s.path){
    // At high water the tethers keep the decks between 102 and 111.
    const y=b.rest+(b.flood-b.rest)*s.tide;
    b.dy=y-b.y;b.y=y;
    if(s.p.on===b)s.p.y=y;
  }
  if(!s.marks[0].got)s.marks[0].y=s.path[2].y-28;
  if(!s.marks[1].got)s.marks[1].y=s.path[8].y-32;
}
function floatBody(b,s,dt){
  const x=b.x, y=b.y, loaded=s.p.on===b;
  if(b.kind==='ferry'){
    // Board to depart. A missed disembarkation never forces a blind return.
    if(loaded || b.travel>0) b.travel=Math.min(b.travel+dt,5.5);
    const u=clamp((b.travel-.45)/5,0,1);
    b.x=b.home+(b.end-b.home)*u*u*(3-2*u);
    b.y=s.water-b.lift+Math.sin(s.t*3+b.home)*1.1;
  } else {
    // A mooring limits drift. Drag, a restoring force and the load govern the crate.
    const flow=61*Math.sin(s.t*1.6+b.home*.025);
    const push=loaded?s.p.vx*.6:0;
    b.vx+=dt*(flow+push+8*(b.home-b.x)-6*b.vx);
    b.x+=b.vx*dt;
    const equilibrium=s.water-b.lift+(loaded?4:0)+Math.sin(s.t*3+b.home);
    b.vy+=dt*(95*(equilibrium-b.y)-11*b.vy);
    b.y+=b.vy*dt;
  }
  b.dx=b.x-x; b.dy=b.y-y;
  if(loaded){s.p.x+=b.dx;s.p.y=b.y}
}
function respawn(s){
  const dock=s.land[s.checkpoint];
  for(const b of s.path)if(b.kind==='ferry' && b.home>=dock.x){
    b.travel=0;b.x=b.home;b.dx=0;
  }
  Object.assign(s.p,{x:s.checkpoint?dock.x+23:START,y:dock.y,vx:0,vy:0,face:1,on:dock});
  s.buffer=0;s.grace=0;s.fall=0;
}
function tick(s,direction,jump){
  if(s.phase==='paused'||s.phase==='won')return;
  const p=s.p, dt=STEP;
  if(s.phase==='ready'){
    if(s.opponent&&!direction&&!jump)return;
    if(s.high&&(direction||jump))s.line.start={t:s.t,water:s.water,path:s.path.map(b=>({...b}))};
    if(s.cycle&&(direction||jump))s.line.start={t:s.t};
  }
  if(direction || jump)s.phase='run';
  s.t+=dt;
  if(s.phase==='run')s.clock+=dt;
  if(s.cycle)updateTide(s);
  else s.water=(s.high?123:166)+Math.sin(s.t*1.2)*2.5;
  if(s.high)for(const b of s.path)floatBody(b,s,dt);
  if(s.fall){
    if((s.fall-=dt)<=0)respawn(s);
    return;
  }
  if(direction)p.face=direction;
  s.buffer=jump ? .135 : Math.max(0,s.buffer-dt);
  s.grace=p.on ? .1 : Math.max(0,s.grace-dt);
  const change=(direction?850:1280)*dt;
  p.vx+=clamp(direction*84-p.vx,-change,change);
  if(s.buffer>0 && s.grace>0){
    p.vy=-197;p.on=null;s.grace=0;s.buffer=0;
  }
  p.x=clamp(p.x+p.vx*dt,8,GOAL+10);
  if(p.on && (p.x<p.on.x-4 || p.x>p.on.x+p.on.w+4))p.on=null;
  if(!p.on){
    const prev=p.y;
    p.vy+=490*dt;p.y+=p.vy*dt;
    for(const b of s.platforms){
      if(p.x<b.x-4 || p.x>b.x+b.w+4)continue;
      if(prev<=b.y-b.dy+.01 && p.y>=b.y && p.vy>=0){
        // Cosmetic only: one bounded impact record, relative to the moving surface.
        if(b.kind==='crate'||b.kind==='ferry'){
          const impact=Math.max(0,p.vy-b.dy/dt);
          if(impact>=60)s.splash={x:p.x,y:s.water,t:s.t,power:clamp(impact/200,.3,1)};
        }
        if(b.kind==='crate')b.vy+=Math.min(p.vy*.24,48);
        p.y=b.y;p.vy=0;p.on=b;break;
      }
    }
  }
  if(p.x>=61)p.parcel=true;
  if(p.on===s.land[1])s.checkpoint=Math.max(1,s.checkpoint);
  if(p.on===s.land[3])s.checkpoint=Math.max(3,s.checkpoint);
  if(p.on===s.land[4])s.checkpoint=4;
  if(!p.on && p.y>s.water+6){
    s.dips++;s.fall=.61;s.buffer=0;return;
  }
  for(const m of s.marks)if(!m.got && Math.abs(p.x-m.x)<11 && Math.abs(p.y-11-m.y)<18){
    m.got=true;m.at=s.t;
  }
  if(p.parcel && p.x>=GOAL && p.on===s.land[8])s.phase='won';
}
// Record positions for drawing. At 30 Hz this covers two minutes. Halve
// the sample rate on long runs to bound memory without losing the beginning.
function step(s,direction,jump){
  if(s.phase==='paused'||s.phase==='won')return;
  const fromX=s.p.x, recovering=s.fall;
  tick(s,direction,jump);
  if(s.phase==='ready')return;
  const line=s.line;
  if(s.checkpoint&&!line.splits[s.checkpoint])line.splits[s.checkpoint]=s.clock;
  line.steps++;
  // Three visible timing flags. Each is one pixel beyond its rescue spawn.
  // Count each first forward pass only, never a teleport after a fall.
  if(!recovering&&s.p.x>fromX){
    for(let i=0;i<s.marks.length;i++){
      const x=s.land[[1,3,4][i]].x+24;
      if(fromX<x&&s.p.x>=x&&line.gates[i]==null)line.gates[i]=line.steps;
    }
  }
  if(s.phase==='won')line.gates[s.marks.length]=line.steps;
  if(line.steps%line.stride)return;
  const xy=line.xy;
  let i=2*line.steps/line.stride;
  if(i>=xy.length){
    for(let j=0;j<xy.length/2;j+=2){xy[j]=xy[j*2];xy[j+1]=xy[j*2+1]}
    line.stride*=2;i/=2;
  }
  xy[i]=Math.round(s.p.x)*s.p.face;
  xy[i+1]=s.fall?0:Math.round(s.p.y);
}
// Convert cumulative ticks first, so the four displayed sectors sum to
// the displayed finish time. Missing gates never stand in for the start.
function gateTime(line,index){
  const ticks=line?.gates?.[index];
  return Number.isInteger(ticks)?Math.floor(ticks*100/120):null;
}
function gateStats(line,reference,index){
  const diff=(a,b)=>a===null||b===null?null:a-b;
  const total=gateTime(line,index), best=gateTime(reference,index);
  const sector=diff(total,index===0?0:gateTime(line,index-1));
  const previous=diff(best,index===0?0:gateTime(reference,index-1));
  return {total,sector,delta:diff(sector,previous),net:diff(total,best)};
}
function shadow(s){
  const {xy,stride,steps}=s.opponent.line;
  if(s.line.steps>=steps)return {x:GOAL,y:0};
  const i=2*Math.floor(s.line.steps/stride);
  return {x:Math.abs(xy[i]),y:xy[i+1],face:Math.sign(xy[i])};
}

// Ranked version 1. One direction and jump bit per 120 Hz tick.
// The first tick has to start the clock. Idle time, pauses and menu navigation
// never enter the recording. Only the server's simulated finish is accepted.
const MAX_TICKS=120*120;
function replay(route,tape){
  if(typeof tape!=='string'||tape.length<2400||tape.length>19200||
     tape.length%4||!['low','high','cycle'].includes(route))return null;
  let bytes;
  try{bytes=atob(tape)}catch{return null}
  if(bytes.length>MAX_TICKS||bytes.charCodeAt(0)===1||btoa(bytes)!==tape)return null;
  const s=harbour(route==='cycle'?'cycle':route==='high');
  for(let i=0;i<bytes.length;i++){
    const c=bytes.charCodeAt(i);
    if(c>6||c===3||s.phase==='won')return null;
    step(s,(c&3)-1,!!(c&4));
  }
  if(s.phase!=='won'||s.line.steps!==bytes.length)return null;
  let last=0;
  for(let i=0;i<4;i++){
    const t=s.line.gates[i];
    if(!Number.isInteger(t)||t<=last)return null;
    last=t;
  }
  return s;
}
function verify(route,tape){
  const s=replay(route,tape);
  return s?{steps:s.line.steps,marks:s.marks.filter(m=>m.got).length,gates:s.line.gates}:null;
}

// Public Wechsel reference. Only inputs, no coordinates or clock overrides.
function dlhTape(){
  const keys=new Uint8Array(2273).fill(2);
  for(const i of [235,323,425,521,621,804,1082,1176,1281,1417,1507,1621,1786,1920,2036,2158])keys[i]=6;
  return btoa(String.fromCharCode(...keys));
}

export {verify,dlhTape};
