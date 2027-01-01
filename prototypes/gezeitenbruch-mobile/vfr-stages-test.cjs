'use strict';
// node vfr-stages-test.cjs — drive the story and both ranked courses with real 120 Hz inputs.
const assert=require('node:assert/strict');
async function check(){
 const {createRide,pack,step,leg,scenicStages,scenicBends,scenicScale,exitLean}=await import('./vfr-core.js');
 const {m,fleet,tick,reset}=createRide(),gas=pack(0,1,0);
 const observed=new Set(),crossings=[],bends=[];
 // Load transfers to the rear under power, then to the fork under braking.
 const suspension=()=>[m.fork,m.shock,m.forkRate,m.shockRate,m.travel,m.nod];
 const unloaded=[0,0,0,0,0,0];
 reset('scenic');
 assert.deepEqual(suspension(),unloaded);
 for(let i=0;i<120;i++)tick(gas);
 assert.ok(m.fork<0&&m.shock>0&&m.nod<-.01&&m.travel<0);
 const brake=pack(0,-1,0);
 for(let i=0;i<36;i++)tick(brake);
 assert.ok(m.fork>0&&m.shock<0&&m.nod>.01&&m.travel>0);
 assert.equal(m.travel,(m.fork+m.shock)/2);
 assert.equal(m.nod,Math.atan2(m.fork-m.shock,1.47));
 assert.deepEqual([0,56,168,280,640].map(exitLean),[0,0,1,0,0]);
 reset('scenic');
 assert.deepEqual(suspension(),unloaded);
 assert.equal(m.compression,scenicScale);
 for(let i=0;i<300/step&&!m.finished;i++){
  const curve=m.curve,stage=m.stage;
  tick(gas);
  if(m.distance>=168&&m.distance<169){
   assert.ok(m.tilt<-.25&&m.lateral>0&&m.curve===0&&!m.splitTicks.length);
   observed.add('left exit')
  }
  if(m.distance>=280&&m.distance<281){
   assert.ok(Math.abs(m.tilt)<.02&&fleet.every(a=>a.gap>200));
   observed.add('exit clear')
  }
  if(i===0||m.stage!==stage)crossings.push(Math.floor(m.distance));
  if(curve!==m.curve)bends.push(m.stage);
  if(m.cobbles===1&&m.grip<.9&&m.stage===0)observed.add('paving');
  if(m.bridge===1&&m.stage===1)observed.add('bridge');
  if(m.stage===3&&m.gear===6&&m.v>215)observed.add('sixth');
  if(m.stage===5&&m.rain===1&&m.grade>.07)observed.add('wet climb');
  if(m.stage===6&&m.tunnel===1&&m.rain===0)observed.add('tunnel');
  if(m.stage===7&&m.curve===5&&m.limit<90)observed.add('hairpin');
  if(i%12===0){
   const ahead=fleet.filter(a=>a.gap>=0&&a.gap<375);
   if(m.stage===0&&ahead.some(a=>a.front))observed.add('local traffic');
   if(m.stage===1&&ahead.some(a=>a.tractor))observed.add('tractor');
   if(m.stage===2&&ahead.filter(a=>a.bike).length>=3)observed.add('group');
   if(m.stage===4&&ahead.some(a=>a.indicator===-1&&a.lane<0))observed.add('merge');
   if(m.stage===6&&ahead.some(a=>a.front))observed.add('oncoming');
  }
 }
 assert.equal(m.distance,2*leg);
 assert.ok(m.elapsed*step>=180&&m.elapsed*step<300);
 assert.deepEqual(crossings,scenicStages);
 assert.deepEqual(bends,[2,2,2,7,7,7]);
 assert.deepEqual(observed,new Set(['left exit','exit clear','paving','local traffic','bridge','tractor','group',
  'sixth','merge','wet climb','tunnel','oncoming','hairpin']));
 assert.ok(m.hits>0&&m.passed>0);

 // Restart, follow the centre marking, lift before each bend. Even the
 // bridge and overtaking car must leave room for a collision-free ride.
 reset('scenic');
 for(let i=0;i<300/step&&!m.finished;i++){
  const bend=(scenicBends[m.curve]??Infinity)-m.distance;
  const aim=m.stage===0?75:bend<410?78:165;
  tick(pack(-m.lateral*.018-m.dx*.004,(aim-m.v)*.25,0))
 }
 assert.ok(m.finished&&m.passed>=6);
 assert.equal(m.clean,6);
 assert.equal(m.hits,0);

 // Reuse the same observable state/fleet, as the camera and audio do.
 reset('tour');
 assert.deepEqual(suspension(),unloaded);
 assert.equal(m.stage,-1);
 assert.equal(m.grade+m.cobbles+m.bridge+m.tunnel,0);
 assert.equal(fleet.length,17);
 assert.equal(m.trafficClock,0);
 const scales=new Set();
 let tunnel=false;
 for(let i=0;i<180/step&&!m.finished;i++){
  tick(gas);
  scales.add(m.compression);
  if(m.tunnel===1&&m.distance>5000&&m.distance<5450)tunnel=true
 }
 assert.deepEqual(scales,new Set([1,.55]));
 assert.ok(tunnel);
 assert.deepEqual(suspension(),unloaded);
 assert.equal(m.elapsed,11856);
 assert.deepEqual(m.splitTicks,[1701,3016,3498,6928,9115,10875]);
 assert.deepEqual([m.hits,m.passed],[1,5]);

 const archive=createRide(false);
 assert.equal(archive.fleet.length,12);
 for(let i=0;i<180/step&&!archive.m.finished;i++)archive.tick(gas);
 assert.equal(archive.m.elapsed,17061);
 assert.deepEqual([archive.m.nod,archive.m.travel],[0,0]);
 assert.deepEqual(archive.m.splitTicks,[2129,4425,6449,11279,13845,16014]);
 console.log('PASS VFR story, eight stages, traffic, sixth gear, six clean bends and timed v2/v3 replays');
}
check().catch(error=>{console.error(error);process.exitCode=1});
