'use strict';
// Optical speed bench: drive the real renderer along a surveyed straight.
// The physics loop and integration precision are covered by post-test.cjs.
// Count the amber pixels of successive posts, never renderer station IDs.
const assert=require('node:assert/strict'),path=require('node:path');
const engine=process.argv[2]||'chromium';
async function test(){
 const options=engine==='chromium'?{args:['--disable-accelerated-2d-canvas']}:{};
 const browser=await require('playwright-core')[engine].launch({headless:true,...options});
 try{
  const page=await browser.newPage({viewport:{width:852,height:393},isMobile:true,hasTouch:true});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.route('**/*',route=>{
   const url=new URL(route.request().url()),leaf=url.pathname.slice(1);
   if(url.origin!=='https://optics.test')return route.abort();
   if(!leaf)return route.fulfill({contentType:'text/html',body:'<!doctype html><div style="width:384px;height:216px;position:relative"><canvas id="view" width="384" height="216"></canvas></div><input type="checkbox" id="terrain"><span id="terrainLabel"></span>'});
   if(!/^(?:vfr-(core|road|scenery)\.js|motor3d\/[a-z0-9.\-]+)$/.test(leaf))return route.abort();
   return route.fulfill({path:path.resolve(__dirname,leaf)})
  });
  for(const godot of [0,1]){
   await page.goto('https://optics.test/?godot='+godot);
   await page.evaluate(async()=>{
    window.Reise={lang:()=>'de'};
    const {createRide}=await import('./vfr-core.js'),{createRoad}=await import('./vfr-road.js');
    const ride=createRide(),m=ride.m;
    ride.reset('scenic');ride.fleet.length=0;
    Object.assign(m,{stage:3,curve:3,cobbles:0,lateral:0,started:true});
    const c=document.getElementById('view'),g=c.getContext('2d',{willReadFrequently:true});
    const scene=createRoad(c,ride);
    scene.begin();
    window.bench={m,scene,c,g}
   });
   if(godot)await page.waitForFunction(()=>document.querySelector('iframe')?.contentWindow.terrainReady&&
      document.getElementById('terrainLabel').textContent.includes('bereit'),null,{polling:100,timeout:46000});
   for(const lens of ['chase','near','cockpit','helmet','rear']){
    const results=await page.evaluate(async({godot,lens})=>{
     const {m,scene,c,g}=window.bench;
     const w=document.querySelector('iframe')?.contentWindow;
     const active=lens==='rear'?'mirror':godot?'godot':'pixel';
     const x=lens==='rear'?290:lens==='helmet'||lens==='cockpit'?312:346;
     const sample=()=>{
      const pixels=g.getImageData(x,95,13,108).data;
      for(let i=0;i<pixels.length;i+=4)
       if(pixels[i]===255&&pixels[i+1]===179&&pixels[i+2]===65)return true;
      return false
     };
     const render=()=>scene.render('tour',null,true,2,lens,false);
     const present=async()=>{
      const id=w.trackFrame.id,start=performance.now();
      while(w.terrainFrame!==id){
       if(!w.terrainReady||w.terrainError||performance.now()-start>7000)throw Error('Godot lost frame '+id);
       await new Promise(resolve=>requestAnimationFrame(resolve))
      }
     };
     const out=[];
     for(const v of [50,100,130,150,180,200,225]){
      const transitions=[];
      Object.assign(m,{v,distance:2910,elapsed:0});
      if(active==='godot'){render();await present()}
      // Sample the 30 Hz clock. Only the leading edge of each amber
      // flash matters. Stride over the dark region after a flash, keeping
      // consecutive frames within Godot's 14-unit freshness window.
      let on=true,skipUntil=0;
      for(let frame=0;frame<800;){
       const seconds=frame/30;
       m.elapsed=4*frame;m.distance=2910+seconds*v/3.6*1.025;
       render();
       if(active==='godot')await present();
       if(c.dataset.engine!==active)throw Error(active+' unexpectedly became '+c.dataset.engine);
       const bright=sample();
       if(!on&&bright){
        transitions.push(seconds);
        skipUntil=frame+Math.floor(38*3.6*30/v)
       }
       if(frame<skipUntil){
        frame+=Math.min(skipUntil-frame,Math.floor(12*3.6*30/v))
       }else frame++;
       on=bright;
       if(transitions.length===5||m.distance>3420)break
      }
      out.push({v,observed:720/(transitions[4]-transitions[0]),transitions})
     }
     return out
    },{godot,lens});
    console.log(engine,godot?'3D':'2D',lens,results.map(({v,observed})=>v+'→'+observed.toFixed(2)).join(' '));
    for(const {v,observed,transitions} of results){
     assert.equal(transitions.length,5);
     assert.ok(Math.abs(observed/v-1)<.02,JSON.stringify({godot,lens,v,observed,transitions}))
    }
   }
  }
  assert.deepEqual(errors,[]);
 }catch(error){console.error(error);throw error}finally{await browser.close()}
}
test().catch(error=>{console.error(error);process.exitCode=1});
