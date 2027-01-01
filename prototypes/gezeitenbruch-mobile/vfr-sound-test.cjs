'use strict';
// Local Web Audio render. Real MP3 decoders, no sound device or remote assets.
const assert=require('node:assert/strict');
const path=require('node:path');
const engine=process.argv[2]||'chromium';
async function suite(){
 const browser=await require('playwright-core')[engine].launch();
 try{
  const p=await browser.newPage();
  let requests=0;
  await p.route('**/*',r=>{
   const name=new URL(r.request().url()).pathname.slice(1);
   if(!name)return r.fulfill({contentType:'text/html',body:'<!doctype html>'});
   if(name==='vfr-last.mp3'&&++requests===2)return r.abort();
   if(!['vfr-audio.js','vfr-last.mp3','brenner-cool.mp3'].includes(name))return r.abort();
   return r.fulfill({path:path.join(__dirname,name)})
  });
  await p.goto('https://v4.test/');
  for(const rich of [true,false]){
   const result=await p.evaluate(async rich=>{
    const {createMotor}=await import('./vfr-audio.js');
    const rate=44100,ac=new OfflineAudioContext(1,rate*4,rate);
    const sources=[],epochs=[];
    let now=0;
    // Schedule a complete sequence of inputs before rendering offline.
    const clock=new Proxy(ac,{get(target,key){
     if(key==='currentTime')return now;
     if(key==='state')return 'running';
     if(key==='createBufferSource')return ()=>{
      const v=ac.createBufferSource(),start=v.start.bind(v);
      v.start=(at,offset)=>{if(v.loop)epochs.push(at);start(at||now,offset||0)};sources.push(v);return v
     };
     const x=target[key];return typeof x==='function'?x.bind(target):x
    }});
    const motor=createMotor(.75,clock);
    motor.mute(true);await motor.unlock();
    if(sources.length)throw Error('Muted engine started');
    motor.mute(false);await motor.unlock();await motor.unlock();
    const loops=sources.filter(s=>s.loop).length;
    const state={lateral:50,grade:.05,cobbles:0,spark:false};
    const fleet=[{lane:-50,gap:Infinity,velocity:-50}];
    for(let i=1;i<200;i++){
     now=i*.02;
     if(i===170)motor.mute(true);
     const u=Math.min(1,Math.max(0,(now-.5)/1.6));
     const rpm=1350+u*9700-Math.max(0,now-2.2)*4100;
     state.spark=i>=125&&i<135;
     if(i>=70)fleet[0].gap=46-(i-70)*2.8;
     motor.update(rpm,i>25&&i<110?1:0,i>=115?.4:0,i<124?3:2,180*u,
      i>=80&&i<=125?1:0,i>=124&&i<=131?-1:0,.12,state,fleet,1)
    }
    const audio=(await ac.startRendering()).getChannelData(0);
    const rms=(a,b)=>{
     const x=audio.subarray(Math.round(a*rate),Math.round(b*rate));
     return Math.sqrt(x.reduce((s,v)=>s+v*v,0)/x.length)
    };
    const stats={loops,epochs,shots:sources.length-loops,idle:rms(.15,.43),power:rms(1.84,2.13),
     coast:rms(2.84,3.18),muted:rms(3.77,3.99),peak:audio.reduce((s,v)=>Math.max(s,Math.abs(v)),0)};
    if(rich){
     const cool=await ac.decodeAudioData(await (await fetch('./brenner-cool.mp3')).arrayBuffer());
     stats.ticks=cool.duration
    }
    motor.dispose();return stats
   },rich);
   assert.equal(result.loops,rich?12:5);
   assert.equal(new Set(result.epochs.slice(0,5)).size,1);
   if(rich)assert.equal(new Set(result.epochs.slice(5)).size,1);
   assert.equal(result.shots,rich?2:1,'one downshift, one pass only with the extra bank');
   assert.ok(result.idle>.001&&result.power>.005&&result.coast>.001,JSON.stringify(result));
   assert.ok(result.muted<.0001&&result.peak<1,JSON.stringify(result));
   if(rich)assert.ok(result.ticks>3&&result.ticks<4);
  }
  assert.equal(requests,2);
  // Distinguish the two nylon contacts from the metal peg. A faster
  // car can pass from behind, then re-enter after changing lanes.
  const scene=await p.evaluate(async()=>{
   const {createMotor}=await import('./vfr-audio.js');
   const ac=new OfflineAudioContext(2,88200,44100),sources=[],decodes=[];
   let now=0;
   const clock=new Proxy(ac,{get(target,key){
    if(key==='currentTime')return now;
    if(key==='state')return 'running';
    if(key==='decodeAudioData')return bytes=>{
     const done=ac.decodeAudioData(bytes);decodes.push(done);return done
    };
    if(key==='createBufferSource')return ()=>{
     const v=ac.createBufferSource(),start=v.start.bind(v);
     v.start=(at,offset)=>start(at||now,offset||0);sources.push(v);return v
    };
    const x=target[key];return typeof x==='function'?x.bind(target):x
   }});
   const engine=createMotor(.75,clock);
   await engine.unlock();await Promise.all(decodes);
   const state={scenic:true,lateral:80,wind:-10,wetness:.85,slipstream:.6};
   const car={lane:0,gap:-8,velocity:280/1.44};
   const update=()=>engine.update(6800,.63,0,4,130,1,0,.7,state,[car],.41);
   for(let j=1;j<100;j++){
    now=.02*j;
    state.knee=j>12&&j<55;
    state.elbow=j>28&&j<48;
    state.peg=j>35&&j<43;
    state.espresso=j>52?8:0;
    state.fasterBehind=j<9;
    if(j===15)car.gap=12;
    if(j===31)car.gap=115;
    if(j===50){car.velocity=80/1.44;car.gap=5}
    if(j===78)engine.mute(true);
    update();
   }
   const output=await ac.startRendering(),left=output.getChannelData(0),right=output.getChannelData(1);
   const stats={pads:sources.filter(x=>x.loop&&x.loopStart>0).map(x=>x.loopStart),
    shots:sources.filter(x=>!x.loop).length,
    side:left.some((x,i)=>Math.abs(x-right[i])>.001),
    clean:left.every(x=>Number.isFinite(x)&&Math.abs(x)<1),
    muted:right.slice(-500).every(x=>Math.abs(x)<.0001)};
   engine.dispose();return stats
  });
  assert.equal(scene.shots,3,'two reciprocal passes and one espresso cue');
  assert.equal(scene.pads.length,2);
  assert.ok(scene.pads[0]<scene.pads[1]&&scene.side&&scene.clean&&scene.muted,JSON.stringify(scene));

  // One common start clock when ready, independent fallback after
  // a failed request, then exactly seven extra loops after reset.
  await p.unrouteAll();
  let attempts=0;
  await p.route('**/*',r=>{
   const name=new URL(r.request().url()).pathname.slice(1);
   if(name!=='vfr-last.mp3')return r.abort();
   return ++attempts===1?r.abort():r.fulfill({path:path.join(__dirname,name)})
  });
  const starts=await p.evaluate(async()=>{
   const {createMotor}=await import('./vfr-audio.js');
   const ac=new OfflineAudioContext(1,44100,44100),times=[];
   const create=ac.createBufferSource.bind(ac);
   ac.createBufferSource=()=>{
    const s=create(),start=s.start.bind(s);
    s.start=(at,offset)=>{if(s.loop)times.push(at);start(at,offset)};
    return s
   };
   const engine=createMotor(.7,ac);
   await engine.prepare();await engine.unlock();await engine.unlock();
   const fallback=times.length;
   engine.reset();await Promise.all([engine.unlock(),engine.unlock()]);
   const recovered=times.slice();
   engine.reset();await engine.unlock();
   const final=times.length;
   engine.dispose();
   return {fallback,recovered,final}
  });
  assert.equal(attempts,2);
  assert.equal(starts.fallback,5);
  assert.equal(starts.recovered.length,12);
  assert.equal(new Set(starts.recovered.slice(5)).size,1);
  assert.equal(starts.final,12);
  console.log(engine,'PASS V4 · MP3 decode, idle, throttle, downshift, pass, mute, cooling and offline fallback')
 }finally{await browser.close()}
}
module.exports=suite;
if(require.main===module)suite().catch(e=>{console.error(e);process.exitCode=1});
