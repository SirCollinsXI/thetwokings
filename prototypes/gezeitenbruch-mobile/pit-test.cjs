'use strict';
// Run separately via node pit-test.cjs chromium|webkit. No network or scores.
const assert=require('node:assert/strict'),path=require('node:path');
const engine=process.argv[2]||'chromium';
async function test(){
 const b=await require('playwright-core')[engine].launch({headless:true,
   args:engine==='chromium'?['--disable-accelerated-2d-canvas']:[]});
 try{
  const p=await b.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true});
  const errors=[];
  p.setDefaultTimeout(7500);
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>{
   const name=new URL(r.request().url()).pathname.slice(1);
   if(!/^(VFR\.html|reise\.js|vfr-[a-z-]+\.js)$/.test(name))return r.abort();
   return r.fulfill({path:path.resolve(__dirname,name)})
  });
  await p.addInitScript(()=>{
   let frames=[],time=100;
   window.requestAnimationFrame=f=>frames.push(f);
   window.next=(n,dt=1000/60)=>{
    for(let i=0;i<n;i++){
     time+=dt;const q=frames;frames=[];for(const f of q)f(time)
    }
   };
   localStorage.setItem('gb.mix.v1',JSON.stringify({muted:true}))
  });
  await p.goto('https://vfr.test/VFR.html?lang=de&enter=scenic&pit=1');
  const tap=id=>p.locator('#'+id).tap();
  const next=(n,ms)=>p.evaluate(([n,d])=>next(n,d),[n,ms]);
  await next(4);
  assert.ok(await p.isVisible('#pitB'));
  for(const [width,height] of [[320,568],[393,852],[820,1180],[1180,820],[852,393]]){
   await p.setViewportSize({width,height});await next(3);
   const fit=await p.evaluate(()=>{const m=document.querySelector('#menu');return [m.scrollWidth-m.clientWidth,visualViewport.scale]});
   assert.ok(fit[0]<3&&fit[1]===1,JSON.stringify({width,height,fit}))
  }
  await tap('pitB');await tap('testRide');await next(4);
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('gb.vfr.rig.v2')).slot),'B');
  for(let i=0;i<8;i++){await tap('camera');await next(2)}
  assert.equal(await p.evaluate(()=>visualViewport.scale),1);
  assert.equal(await p.innerText('#timer'),'0:00,00');
  const multi=await p.evaluate(()=>{
   const c=document.getElementById('view');
   const fire=(type,id,x,y)=>c.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerType:'touch',pointerId:id,clientX:x,clientY:y,button:0}));
   const val=id=>Number(document.getElementById(id).getAttribute('aria-valuenow'));
   fire('pointerdown',2,170,210);fire('pointermove',2,128,210);next(6);
   const idle=document.getElementById('timer').textContent;
   fire('pointerdown',3,720,275);fire('pointermove',3,720,180);next(15);
   const axes=[val('steer'),val('power')];
   fire('pointerup',3,720,180);next(8);const coast=val('power');
   fire('pointerup',2,128,210);next(4);
   return {axes,idle,coast,steer:val('steer'),paused:!!document.querySelector('dialog[open]')}
  });
  assert.equal(multi.idle,'0:00,00');
  assert.ok(multi.axes[0]<0&&multi.axes[1]>0&&!multi.coast&&!multi.steer&&!multi.paused,JSON.stringify(multi));
  await tap('again');await next(5);
  await p.keyboard.down('w');
  for(let i=0;i<12;i++){
   await next(210,100);
   if(await p.isVisible('#summary'))break
  }
  await p.keyboard.up('w');assert.ok(await p.isVisible('#summary'));
  assert.ok(await p.isVisible('#reviewTitle'));
  await tap('reviewTitle');await next(10);
  assert.ok(await p.isVisible('#recap'));
  await p.waitForTimeout(100);
  await next(10);
  const a=await p.locator('#cornerMovie').evaluate(c=>c.toDataURL());
  await next(30);
  const other=await p.locator('#cornerMovie').evaluate(c=>c.toDataURL());
  assert.ok(a.length>2000&&a!==other,'review should play the actual corner');
  assert.match(await p.innerText('#result'),/Wertung/);
  await tap('retry');await next(5);
  assert.equal(await p.innerText('#timer'),'0:00,00');
  const memory=await p.evaluate(()=>({
   load:Math.round(performance.getEntriesByType('navigation')[0].loadEventEnd),
   heapMiB:performance.memory?+(performance.memory.usedJSHeapSize/1048576).toFixed(2):null,
   localBytes:new Blob([JSON.stringify(localStorage)]).size
  }));
  assert.deepEqual(errors,[]);
  console.log(engine,'PASS setup, 5 layouts, touch, throttle release, 8 taps, penalty, trace, restart',memory)
 }finally{await b.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1});
