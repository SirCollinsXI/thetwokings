/* Die letzte Gondel · simulation at 120 Hz. All distances on the piste are in metres. */
(function(root){
  'use strict';
  const dt=1/120, clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi));
  // Left edge, height, length, optional vertical travel. Flags mark safe ledges.
  const path=[
    [0,178,176],[209,158,103],[351,134,91],[477,151,108],
    [624,132,81,12],[739,107,96],[873,127,112],[1029,149,82,15],
    [1141,131,84],[1269,106,82],[1384,129,230]
  ];
  const flowers=[1,4,7,9], checkpoints=[0,3,6,10], station=1500;
  const height=(i,t)=>path[i][1]+(path[i][3]||0)*Math.sin(t*.019+i);
  const gates=[0,3,-3,-5,2,6,0,-6,2,-3,5,0,-4,4,-3,0]
    .map((x,i)=>({x,z:48+i*39,w:i<4?3.15:2.55}));
  const finish=gates[gates.length-1].z+39;
  function reset(practice=false){
    return {scene:practice?'ski':'pass',x:42,y:178,face:1,floor:0,vx:0,vy:0,grace:12,buffer:0,
      steps:0,started:false,checkpoint:0,flowers:0,falls:0,delay:0,flight:0,walk:0,notice:'',ttl:0,
      z:0,skier:0,lateral:0,speed:0,gate:0,hits:0,marks:0,streak:0,longest:0,splits:0,brake:false,tuck:false};
  }
  function feedback(s,name,t=54){s.notice=name;s.ttl=t*2}
  function hike(s,u){
    if(s.delay){
      if(!--s.delay){
        const i=s.checkpoint;
        s.x=path[i][0]+24;s.y=height(i,s.steps);s.floor=i;s.vx=s.vy=s.buffer=0;s.grace=12;
      }
      return;
    }
    s.buffer=u.jump?18:Math.max(0,s.buffer-1);
    if(s.floor>=0){s.y=height(s.floor,s.steps);s.grace=12}
    else if(s.grace)s.grace--;
    if(s.buffer&&s.grace){
      s.buffer=s.grace=0;s.vy=-241;s.floor=-1;
    }
    const before=s.y;
    s.vx+=(u.dir*140-s.vx)*(s.floor>=0?.169:.078);
    s.x=clamp(s.x+s.vx*dt,6,station);
    if(Math.abs(s.vx)>1){s.face=Math.sign(s.vx);s.walk+=Math.abs(s.vx)*dt}
    s.vy+=554*dt;s.y+=s.vy*dt;
    s.floor=-1;
    for(let i=0;i<path.length;i++){
      const [x,,w]=path[i],y=height(i,s.steps);
      if(s.x<x-3||s.x>x+w+3)continue;
      if(s.vy>=0&&before<=y+1&&s.y>=y){
        s.floor=i;s.y=y;s.vy=0;
        if(i>s.checkpoint&&checkpoints.includes(i)){s.checkpoint=i;feedback(s,'flag')}
      }
      const k=flowers.indexOf(i);
      if(k>=0&&!(s.flowers&(1<<k))&&Math.abs(s.x-x-w*.51)<15&&Math.abs(s.y-y+36)<23){
        s.flowers|=1<<k;feedback(s,'flower',38)
      }
    }
    if(s.y>242){s.delay=42;s.falls++;feedback(s,'fall',64)}
    if(s.floor===10&&s.x>=station-14){s.scene='repair';s.x=station;s.ttl=0}
  }
  function race(s,u){
    s.brake=!!u.brake;s.tuck=!s.brake&&!!u.tuck;
    const edge=Math.abs(s.skier)>9;
    const target=edge?7:s.brake?10:s.tuck?30:22;
    s.speed+=(target-s.speed)*(s.speed>target?.0335:.0146);
    s.lateral+=(u.dir*Math.min(11,s.speed*.74)-s.lateral)*(s.brake?.134:.0726);
    s.skier=clamp(s.skier+s.lateral*dt,-10.65,10.65);
    const prev=s.z;s.z=Math.min(finish,s.z+s.speed*dt);
    const g=gates[s.gate];
    if(g&&s.z>=g.z){
      // Interpolate at the exact gate plane instead of using the next frame.
      const x=s.skier-(s.z-g.z)*s.lateral*dt/(s.z-prev);
      if(Math.abs(x-g.x)<=g.w){
        s.hits++;s.marks|=1<<s.gate;s.streak++;
        s.longest=Math.max(s.longest,s.streak);feedback(s,'clean',34)
      }else{
        s.streak=0;feedback(s,'miss',46)
      }
      s.gate++;
    }
    if(s.z===finish){s.scene='finish';s.ttl=0}
  }
  function step(s,u){
    if(s.scene==='finish')return;
    if(!s.started){
      if(!u.dir&&!u.jump&&!u.tuck&&!u.brake)return;
      s.started=true;
    }
    s.steps++;
    if(s.ttl)s.ttl--;
    if(s.scene==='pass')hike(s,u);
    else if(s.scene==='repair'){
      if(u.jump){s.scene='lift';feedback(s,'fixed',102)}
    }else if(s.scene==='lift'){
      if(++s.flight>=420){s.scene='ski';s.splits=s.steps;feedback(s,'start',85)}
    }else race(s,u);
  }
  const penalty=s=>2*(s.gate-s.hits);
  const time=s=>s.steps*dt+penalty(s);
  const api={path,height,flowers,checkpoints,gates,finish,station,reset,step,time,penalty};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.AlpenCourse=api;
})(globalThis);
