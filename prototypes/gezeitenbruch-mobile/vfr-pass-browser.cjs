'use strict';
// Run with node vfr-pass-browser.cjs chromium|webkit.
// Drive the real page (including the shared pause and modules) entirely offline.
const assert=require('node:assert/strict');
const path=require('node:path');
const engine=process.argv[2]||'chromium';
async function check(){
 const {replayPass}=await import('./vfr-core.js');
 const browser=await require('playwright-core')[engine].launch();
 try{
  const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:393,height:852}});
  const errors=[],calls=[];
  p.setDefaultTimeout(5000);
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  await p.route('**/*',r=>{
   const req=r.request(),url=new URL(req.url()),name=url.pathname.slice(1);
   if(name==='api/gezeitenbruch-vfr'){
    calls.push(req.method()+' '+url.search);
    return r.fulfill({json:{rows:[],total:0,me:null,next:null}})
   }
   if(!/^(?:VFR\.html|reise\.js|vfr-(?:game|audio|core|road|league)\.js)$/.test(name))return r.abort();
   return r.fulfill({path:path.join(__dirname,name)})
  });
  await p.addInitScript(()=>{
   let n=0,t=0;
   const frames=new Map();
   window.requestAnimationFrame=f=>{frames.set(++n,f);return n};
   window.cancelAnimationFrame=i=>frames.delete(i);
   window.advance=(count,dt=1000/60)=>{
    for(let i=0;i<count;i++){
     t+=dt;
     const batch=Array.from(frames.values());frames.clear();
     for(const f of batch)f(t)
    }
   };
   localStorage.setItem('gb.mix.v1',JSON.stringify({muted:true}));
   window.gamepad={mapping:'standard',connected:true,axes:[0,0],buttons:Array.from({length:17},()=>({value:0,pressed:false}))};
   Object.defineProperty(navigator,'getGamepads',{value:()=>[window.gamepad]});
  });
  const a=(count,dt)=>p.evaluate(([n,d])=>advance(n,d),[count,dt]);
  const click=id=>p.evaluate(id=>document.getElementById(id).click(),id);
  const el=id=>p.locator('#'+id);
  const label=id=>el(id).textContent();
  const url='https://vfr.test/VFR.html?lang=';
  await p.goto(url+'de');await a(5);
  assert.equal(await label('timer'),'0:00,00');
  // Simultaneous absolute touch zones, pointer loss, no stuck throttle.
  await p.evaluate(()=>{
   for(const [id,n,x,y] of [['steer',31,.3,.5],['power',32,.5,.1]]){
    const target=document.getElementById(id),b=target.getBoundingClientRect();
    target.setPointerCapture=()=>{};
    target.dispatchEvent(new PointerEvent('pointerdown',{pointerId:n,pointerType:'touch',clientX:b.x+b.width*x,clientY:b.y+b.height*y}))
   }
   advance(125);
  });
  assert.ok(+await label('speed')>35);
  assert.ok(+await el('steer').getAttribute('aria-valuenow')<0);
  assert.equal(await el('power').getAttribute('aria-valuenow'),'100');
  await p.evaluate(()=>{for(const [id,n] of [['steer',31],['power',32]])document.getElementById(id).dispatchEvent(new PointerEvent('pointercancel',{pointerId:n}));advance(2)});
  assert.equal(await el('power').getAttribute('aria-valuenow'),'0');
  await p.keyboard.press('p');await a(1);
  assert.deepEqual(await p.locator('#gbPause .gbItems button').allTextContents().then(x=>x.slice(0,5)),['Weiter','Neustart','Speedrun','Levelwahl','Hauptmenü']);
  const before=await label('timer');await a(60);
  assert.equal(await label('timer'),before);
  await click('gb-restart');await a(1);assert.equal(await label('speed'),'0');
  await p.evaluate(()=>{gamepad.buttons[7].value=.8;gamepad.axes[0]=-.5;advance(65)});
  assert.ok(+await label('speed')>10);assert.ok(+await el('steer').getAttribute('aria-valuenow')<0);
  await p.evaluate(()=>{gamepad.buttons[7].value=0;gamepad.axes[0]=0;advance(3)});
  await click('again');await a(1);
  await p.keyboard.down('w');await a(1460,100);await p.keyboard.up('w');
  assert.ok(await el('summary').isVisible());
  assert.match(await label('badges'),/Kaffeefahrt/);
  const tape=await p.evaluate(()=>localStorage.getItem('gb.vfr.run.v2'));
  assert.equal(replayPass(tape).steps,17061);
  assert.deepEqual(calls,[]);
  await click('vfrBoardResult');await p.waitForSelector('#vfrReload:enabled');
  assert.deepEqual(calls,['GET ?v=2']);
  await click('vfrLocal');await a(1);await p.keyboard.down('w');await a(95,100);await p.keyboard.up('w');
  assert.match(await label('rival'),/Mein Geist.*0,00/);
  await p.evaluate(()=>window.dispatchEvent(new Event('blur')));
  assert.ok(await el('gbPause').isVisible());
  await click('gb-resume');await a(1);assert.equal(await el('power').getAttribute('aria-valuenow'),'0');
  await click('help');await click('straight');await a(1);
  await p.keyboard.press('q');await a(2);assert.equal(await label('gear'),'N');
  await p.keyboard.press('q');await a(2);assert.equal(await label('gear'),'1');
  await click('switchGear');await p.keyboard.down('w');await a(487,100);await p.keyboard.up('w');
  assert.equal(await label('speed'),'225');assert.equal(await label('gear'),'6');
  assert.match(await label('badges'),/Zahnradmeister/);
  assert.equal(await p.evaluate(()=>localStorage.getItem('gb.vfr.run.v2')),tape);
  for(const [width,height,l] of [[320,568,'de'],[568,320,'en'],[844,390,'zh'],[1024,768,'en']]){
   await p.setViewportSize({width,height});await p.goto(url+l+'&enter=practice');await a(1);
   assert.equal(await label('zone'),'Wipptal');
   assert.equal(await label('speed'),'88');
   assert.ok(await p.evaluate(()=>['steer','power','pause','help','gear'].every(id=>{
    const b=document.getElementById(id).getBoundingClientRect();
    return b.width>=20&&b.height>=20&&b.top>=0&&b.left>=0&&b.right<=innerWidth+.1&&b.bottom<=innerHeight+.1
   })),width+'×'+height);
   await click('help');assert.ok(await p.evaluate(()=>document.getElementById('menu').scrollWidth<=document.getElementById('menu').clientWidth));
   await click('vfrBoardLink');await p.waitForSelector('#vfrReload:enabled');
   assert.ok(await p.evaluate(()=>document.getElementById('vfrBoard').scrollWidth<=document.getElementById('vfrBoard').clientWidth))
  }
  assert.ok(calls.every(s=>s==='GET ?v=2'));assert.deepEqual(errors,[]);
  console.log(engine,'PASS VFR pass v2, analog touch, gamepad, keyboard, pause, 17,061 ticks, PB ghost, training, 6 gears, 225, neutral, DE/EN/ZH')
 }finally{await browser.close()}
}
if(require.main===module)check().catch(e=>{console.error(e);process.exitCode=1});
module.exports=check;
