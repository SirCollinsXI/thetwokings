'use strict';
// Exercise the unranked journey with real packed inputs, not recorded poses.
// The controller integrations run at the game's fixed 120 Hz tick rate.
const assert=require('node:assert/strict');

async function test(){
 const {createRide,step,scenicBends,pack}=await import('./vfr-core.js');
 const {target,corridor,coach}=await import('./vfr-apex.js');
 const {m,fleet,reset,tick}=createRide();
 const seen=new Set(),surfaces=new Set();

 function run(style,hz=120,west=false){
  reset('scenic');m.west=west;
  const guide=coach(m,fleet);
  const follows=style==='ideal'||style==='expert';
  const express=fleet.find(a=>a.type==='express');
  const estate=fleet.find(a=>a.motorway&&a.type==='estate');
  const speed=style==='expert'?225:199;
  const steerGain=style==='expert'?.022:.028;
  const approach=style==='expert'?215:280;
  let approaching=false,crosswind=0;

  // Accumulate exactly one frame's time in steps. Resample the deterministic
  // pilot per physics tick so that drawing cannot influence a replay.
  while(!m.finished&&m.elapsed<360/step){
   for(let j=0;j<120/hz&&!m.finished;j++){
    const bend=(scenicBends[m.curve]??Infinity)-m.distance;
    let lane=0,aim=225,steer=0;
    if(follows){
     const preview=Math.max(16,m.v/3.6);
     lane=target(m.distance+preview);
     for(const z of [0,preview,2*preview]){
      const open=corridor(m,fleet,z,lane);
      if(open===null||Math.abs(open-lane)>10){lane=0;break}
     }
     // Leave space for the clustered bikes on the valley approach.
     if(fleet.some(a=>!a.front&&a.gap>-20&&a.gap<105))lane=0;
     aim=bend<approach?m.limit*(style==='expert'?1.04:.99):speed;
     steer=m.leanNeed/(60*m.grip)
    }
    if(style==='beginner'){
     lane=15*Math.sin(m.distance*.012);
     aim=m.stage===0?65:bend<410?72:130
    }
    if(style==='controlled')aim=m.stage===0?75:bend<410?78:165;
    steer+=(lane-m.lateral)*(follows?steerGain:.018)-m.dx*.004;
    tick(style==='straight'?pack(0,1,0):pack(steer,(aim-m.v)*.25,0));
    guide.tick();
    surfaces.add(m.surface);
    if(m.radius<Infinity){
     const expected=Math.atan((m.v/3.6)**2/(9.81*m.radius))*180/Math.PI;
     if(!m.bump&&Math.abs(m.leanNeed)>20){
      // m.v is post-integration, lean is pre-integration.
      assert.ok(Math.abs(expected-Math.abs(m.leanNeed))<1);
      seen.add('equilibrium')
     }
    }
    if(m.spark)assert.ok(m.peg&&m.pegGap<=0);
    for(const key of ['knee','elbow','peg']){
     if(m[key]){assert.ok(m[key+'Gap']<=0);seen.add(key)}
    }
    if(m.skid>.15)seen.add('skid');
    if(m.slipstream>.1)seen.add('draft');
    if(m.fasterBehind)seen.add('warning');
    if(m.stage===4){
     crosswind=Math.max(crosswind,Math.abs(m.wind));
     if(estate.indicator===-1&&estate.lane<0)seen.add('merge');
     if(Number.isFinite(express.gap)){
      if(express.gap<0&&express.velocity*1.44>279&&Math.abs(estate.velocity*1.44-130)<1){
       approaching=true;seen.add('280/130')
      }
      if(approaching&&express.gap>0)seen.add('passedByCar')
     }
    }
   }
  }
  assert.ok(m.finished);
  assert.equal(guide.results.length,6);
  return {style,raw:+(m.elapsed*step).toFixed(2),penalty:m.penalty,
   time:+(m.elapsed*step+m.penalty).toFixed(2),clean:m.clean,contacts:m.hits,passes:m.passed,
   grades:guide.results.map(g=>g.grade).join('/'),wind:+crosswind.toFixed(2)}
 }
 // Axle load transfer, speed response and directional contact.
 function setupProbe(v){
  reset('scenic');fleet.length=0;
  Object.assign(m,{v,gear:3,rpm:6900,started:true,lateral:45})
 }
 function response(v){
  setupProbe(v);
  for(let i=0;i<12;i++)tick(pack(1,.6,1));
  assert.ok(m.countersteer<0);
  const steer=m.dir;
  for(let i=0;i<12;i++)tick(pack(-1,.6,1));
  assert.ok(m.dir<0&&m.countersteer>0);
  return steer
 }
 const low=response(65),high=response(200);
 assert.ok(low>high&&high>.5);
 setupProbe(105);
 for(let i=0;i<40;i++)tick(pack(0,1,1));
 const underPower=m.frontLoad;
 assert.ok(m.rearForce>0&&m.frontLoad<m.rearLoad);
 for(let i=0;i<55;i++)tick(pack(0,-1,1));
 const braking=m.frontLoad;
 assert.ok(braking>underPower&&m.frontForce<0&&m.rearForce<0);
 assert.ok(Math.abs(m.frontLoad+m.rearLoad-322*9.81)<1e-6);
 function contactProbe(offset,kph){
  reset('scenic');fleet.length=1;fleet[0]={...fleet[0]};
  Object.assign(m,{v:120,gear:3,rpm:7100,pedal:1,lateral:54+offset});
  Object.assign(fleet[0],{x:1,lane:54,baseLane:54,cruise:kph,velocity:kph/1.44,front:kph<0});
  tick(pack(0,1,1));
  const result={v:m.v,kick:m.dx,impact:m.impact};
  for(let i=0;i<20;i++)tick(pack(0,1,1));
  assert.equal(m.hits,1);
  return result
 }
 const centre=contactProbe(0,-44),left=contactProbe(-40,-44),right=contactProbe(40,-44);
 const following=contactProbe(0,55);
 assert.ok(centre.v<following.v&&following.v<left.v&&left.v===right.v);
 assert.ok(centre.kick===0&&left.kick<0&&right.kick===-left.kick);
 reset('scenic');
 assert.equal(m.rearSlip+m.frontSlip+m.impact+m.impactSide,0);
 console.log('VFR 2.4',JSON.stringify({low,high,underPower,braking,centre,left,right,following}));
 // Compare one second in third, with no traffic or gear change. Reach
 // each station through the integrator before setting the entry pose.
 function throttleProbe(station,speed,steer){
  reset('scenic');fleet.length=0;
  while(m.distance<station&&m.elapsed<30000)
   tick(pack(-m.lateral*.018-m.dx*.004,(85-m.v)*.25,0));
  assert.ok(Math.abs(m.distance-station)<1);
  Object.assign(m,{v:speed,gear:3,rpm:speed*1.939*2.687*1.45*1000/(60*1.997),
   wait:0,pedal:1,dir:0,dx:0,tilt:0,lateral:45,shift:0});
  let slip=0,limited=0,decel=0;
  for(let i=0;i<120;i++){
   const before=m.v;
   tick(pack(steer,1,1));
   assert.ok(m.gear===3&&m.pedal===1&&!m.braking&&!m.edge&&!m.bump);
   if(m.skid>0)slip++;
   if(m.driveLimited)limited++;
   if(m.v<before)decel++
  }
  return {station,speed,steer,end:m.v,slip,limited,decel}
 }
 const straightProbe=throttleProbe(3080,110,-1);
 const bend=throttleProbe(1612,110,-1),partial=throttleProbe(1612,110,-.7);
 const fast=throttleProbe(1612,150,-1);
 console.log('VFR throttle probes',JSON.stringify([straightProbe,bend,partial,fast]));
 for(const probe of [straightProbe,bend,partial])
  assert.ok(!probe.slip&&!probe.decel&&probe.end>120,JSON.stringify(probe));
 assert.ok(bend.end<=partial.end&&partial.end-bend.end<2);
 assert.ok(fast.end<150&&fast.slip>0&&fast.limited>0);
 // Espresso is a visual aid. It expires on simulation time and never
 // alters the recorded trajectory, contact state, or timing.
 const {plan,turns,approach}=await import('./vfr-apex.js');
 const moved=[...scenicBends];moved[1]+=180;
 assert.notEqual(plan(moved)[0].out,turns[0].out);
 assert.equal(turns[3].apex.length,2);
 const sim={curve:0,limit:120,grip:1,tilt:0,distance:1080,v:175};
 assert.ok(approach({...sim,grip:.6}).brake<approach(sim).brake);
 const wall=[{gap:0,velocity:0,lane:55,tractor:true},{gap:0,velocity:0,lane:110}];
 assert.equal(corridor(sim,wall,0,60),null);
 reset('scenic');
 const bonus=coach(m,fleet);
 assert.equal(bonus.sip(),false);
 for(let i=0;i<35000&&m.curve<3;i++){
  const bend=(scenicBends[m.curve]??Infinity)-m.distance;
  const aim=m.stage===0?75:bend<410?78:165;
  tick(pack(-m.lateral*.018-m.dx*.004,(aim-m.v)*.25,0));bonus.tick()
 }
 assert.equal(m.clean,3);assert.ok(bonus.sip());assert.equal(m.espresso,8);
 assert.equal(bonus.sip(),false);
 const before=m.elapsed;
 for(let i=0;i<960;i++){tick(pack(0,.35,0));bonus.tick()}
 assert.equal(m.espresso,0);assert.equal(m.elapsed-before,960);
 const results=['straight','beginner','controlled','ideal','aggressive','expert'].map(s=>run(s));
 const [straight,beginner,controlled,ideal,aggressive,expert]=results;
 console.table(results);
 assert.ok(straight.contacts>0&&straight.clean===0&&straight.penalty>=5*6+6*straight.contacts);
 assert.ok(straight.time>beginner.time&&beginner.time>controlled.time&&controlled.time>ideal.time);
 assert.ok(aggressive.time>ideal.time&&ideal.time>expert.time);
 assert.ok(expert.clean===6&&expert.contacts===0&&expert.penalty===0&&expert.passes>=6);
 for(const hz of [30,60])assert.deepEqual(run('expert',hz),expert);
 assert.ok(run('controlled',60,true).wind>8);
 for(const surface of ['gravel','cobbles','paint','asphalt'])assert.ok(surfaces.has(surface),surface);
 for(const flag of ['equilibrium','knee','elbow','peg','skid','draft','warning','merge','280/130','passedByCar'])
  assert.ok(seen.has(flag),flag);

 // A passed car on the same road should catch up again after we brake.
 reset('scenic');
 const car=fleet[0];
 let passed=false;
 while(m.elapsed<60/step){
  tick(pack(-m.lateral*.018-m.dx*.004,passed?-1:1,0));
  if(car.gap< -28)passed=true;
  if(passed&&car.gap>15)break
 }
 assert.ok(passed&&car.gap>15);
 function sample(setup){
  reset('scenic');m.setup=setup;
  for(let i=0;i<420;i++)tick(pack(0,1,0));
  return [m.rpm,m.travel,m.nod,m.v]
 }
 const stock=sample({});
 for(const key of ['preload','compression','rebound','ratio']){
  assert.notDeepEqual(sample({[key]:1.15}),stock,key);
  assert.deepEqual(sample({}),stock)
 }
 console.log('PASS RC36 story, 6 pilots, apex coach, tyre contact, setup, traffic, west wind and frame batching')
}
test().catch(error=>{console.error(error);process.exitCode=1});
