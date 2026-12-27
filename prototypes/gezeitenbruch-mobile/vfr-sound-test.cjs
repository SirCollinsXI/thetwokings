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
    const sources=[];
    let now=0;
    // Schedule a complete sequence of inputs before rendering offline.
    const clock=new Proxy(ac,{get(target,key){
     if(key==='currentTime')return now;
     if(key==='state')return 'running';
     if(key==='createBufferSource')return ()=>{
      const v=ac.createBufferSource(),start=v.start.bind(v);
      v.start=(at,offset)=>start(at||now,offset||0);sources.push(v);return v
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
    const stats={loops,shots:sources.length-loops,idle:rms(.15,.43),power:rms(1.84,2.13),
     coast:rms(2.84,3.18),muted:rms(3.77,3.99),peak:audio.reduce((s,v)=>Math.max(s,Math.abs(v)),0)};
    if(rich){
     const cool=await ac.decodeAudioData(await (await fetch('./brenner-cool.mp3')).arrayBuffer());
     stats.ticks=cool.duration
    }
    motor.dispose();return stats
   },rich);
   assert.equal(result.loops,rich?12:5);
   assert.equal(result.shots,rich?2:1,'one downshift, one pass only with the extra bank');
   assert.ok(result.idle>.001&&result.power>.005&&result.coast>.001,JSON.stringify(result));
   assert.ok(result.muted<.0001&&result.peak<1,JSON.stringify(result));
   if(rich)assert.ok(result.ticks>3&&result.ticks<4);
  }
  assert.equal(requests,2);
  console.log(engine,'PASS V4 · MP3 decode, idle, throttle, downshift, pass, mute, cooling and offline fallback')
 }finally{await browser.close()}
}
module.exports=suite;
if(require.main===module)suite().catch(e=>{console.error(e);process.exitCode=1});
