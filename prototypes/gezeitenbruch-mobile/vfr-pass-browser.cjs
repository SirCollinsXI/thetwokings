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
   if(!/^(?:VFR\.html|reise\.js|vfr-[a-z-]+\.js)$/.test(name))return r.abort();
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
  assert.equal(await el('ideal').isChecked(),false);
  assert.equal(await label('timer'),'0:00,00');
  // Both thumbs start in the picture itself. Replay the same gestures with
  // the handedness chosen in the harbour and the Franconian override.
  for(const [width,height,mirror] of [[393,852,false],[1024,768,true],[844,390,false]]){
   await p.setViewportSize({width,height});
   await p.evaluate(mirror=>{
    localStorage.setItem('gb.controls.v1',JSON.stringify({leftHand:true}));
    if(mirror)localStorage.removeItem('WernerMuehlen02.side');
    else localStorage.setItem('WernerMuehlen02.side','0');
   },mirror);
   await p.goto(url+'de&enter=scenic');await a(3);
   assert.equal(await el('fixedPads').isChecked(),false);
   const run=await p.evaluate(mirror=>{
    const $=id=>document.getElementById(id);
    const values=()=>['steer','power'].map(id=>Number($(id).getAttribute('aria-valuenow')));
    const paused=()=>!!$('gbPause')?.open;
    const y=innerHeight*.47,sx=innerWidth*(mirror?.72:.28),px=innerWidth-sx;
    function point(type,id,x,cy=y){
     $('view').dispatchEvent(new PointerEvent('pointer'+type,{pointerType:'touch',pointerId:id,clientX:x,clientY:cy,bubbles:true,cancelable:true}));
    }
    point('down',41,sx);point('move',41,sx-30);advance(6);
    const left=values();
    point('move',41,sx+30);advance(6);
    const right=values();
    // At rest an incidental blur after steering must not create a pause.
    window.dispatchEvent(new Event('blur'));advance(3);
    const idle=!paused()&&$('timer').innerText==='0:00,00'&&$('freeSteer').hidden;
    point('down',42,sx);point('down',43,px);advance(3);
    const centre=values();
    point('move',43,px,y-100);point('move',42,px);advance(80);
    const both=values(),visible=!$('freeSteer').hidden&&!$('freePower').hidden;
    point('move',43,px,y+100);advance(3);
    const braking=values();
    point('cancel',43,px);point('move',42,sx-105);advance(6);
    const roll=values(),rolling=+($('speed').innerText)>0&&!paused();
    point('up',42,sx);advance(3);
    return {left,right,idle,centre,both,visible,braking,roll,rolling,stop:values(),hidden:$('freeSteer').hidden&&$('freePower').hidden}
   },mirror);
   assert.ok(run.left[0]<0&&run.left[0]>-100&&run.right[0]===-run.left[0]);
   assert.ok(run.idle&&run.visible&&run.rolling&&run.hidden);
   assert.deepEqual(run.centre,[0,0]);assert.deepEqual(run.stop,[0,0]);
   assert.deepEqual(run.both,[mirror?-100:100,100]);
   assert.deepEqual(run.braking,[mirror?-100:100,-100]);assert.deepEqual(run.roll,[-100,0]);
  }
  await p.evaluate(()=>{
   localStorage.removeItem('gb.controls.v1');localStorage.removeItem('WernerMuehlen02.side')
  });
  await p.setViewportSize({width:393,height:852});
  await click('help');await click('fixedPads');await click('close');
  await p.goto(url+'de');await a(5);
  assert.equal(await el('fixedPads').isChecked(),true);
  // Simultaneous absolute touch zones, pointer loss, no stuck throttle.
  await p.evaluate(()=>{
   for(const [id,n,x,y] of [['steer',31,.3,.5],['power',32,.5,.1]]){
    const target=document.getElementById(id),b=target.getBoundingClientRect();
    target.setPointerCapture=()=>{};
    target.dispatchEvent(new PointerEvent('pointerdown',{pointerId:n,pointerType:'touch',bubbles:true,clientX:b.x+b.width*x,clientY:b.y+b.height*y}))
   }
   advance(125);
  });
  assert.ok(+await label('speed')>35);
  assert.ok(+await el('steer').getAttribute('aria-valuenow')<0);
  assert.equal(await el('power').getAttribute('aria-valuenow'),'100');
  await p.evaluate(()=>{for(const [id,n] of [['steer',31],['power',32]])document.getElementById(id).dispatchEvent(new PointerEvent('pointercancel',{pointerId:n,bubbles:true}));advance(2)});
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
  assert.match(await label('badges'),/Kaffeefahrt.*Zahnradmeister/);
  const tape=await p.evaluate(()=>localStorage.getItem('gb.vfr.run.v3'));
  assert.equal(replayPass(tape).steps,11856);
  assert.deepEqual(calls,[]);
  assert.equal(await label('withGhost'),'Mit Geist fahren');
  for(const [width,height] of [[320,568],[568,320],[844,390],[390,844]]){
   await p.setViewportSize({width,height});
   assert.ok(await el('withGhost').evaluate(b=>{
    const a=b.getBoundingClientRect(),host=b.closest('dialog').getBoundingClientRect();
    return a.top>=host.top&&a.bottom<=host.bottom&&a.height>=44
   }),'direct ghost rematch clipped at '+width);
  }
  await click('finish-levels');await click('gb-back');
  assert.ok(await el('summary').isVisible());
  assert.match(await label('result'),/Theoretische Bestzeit1:38,80/);
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('gb.vfr.sectors.v3')).reduce((a,b)=>a+b)),11856);
  await click('withGhost');await a(1);
  await p.keyboard.down('w');await a(153,100);
  assert.match(await label('split'),/K1.*0,00/);
  await a(1260,100);await p.keyboard.up('w');
  assert.match(await label('retry'),/Revanche/);
  await click('logTitle');await p.waitForSelector('#probe dd');
  assert.match(await label('legend'),/Mein Geist/);
  assert.deepEqual(await p.locator('#probe dt').allTextContents(),['Tempo','Gas','Bremse','Gang','Schräglage']);
  for(const n of [0,370,750,1110,1440]){
   await p.evaluate(n=>{const el=document.getElementById('seek');el.value=n;el.dispatchEvent(new Event('input'))},n);
   for(const line of await p.locator('#probe dd').allTextContents()){
    const [mine,other]=line.split(' / ');assert.equal(mine,other)
   }
  }
  assert.match(await label('distanceLabel'),/100,0 %.*1:38,80.*0,00 s/);
  assert.deepEqual(calls,[]);
  await click('vfrBoardResult');await p.waitForSelector('#vfrReload:enabled');
  assert.deepEqual(calls,['GET ?v=3']);
  await click('vfrArchive');await p.waitForSelector('#vfrReload:enabled');
  assert.equal(await el('vfrLocal').isVisible(),false);assert.equal(calls.pop(),'GET ?v=2');
  await click('vfrArchive');await p.waitForSelector('#vfrReload:enabled');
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
  assert.ok(await p.evaluate(()=>Number(localStorage.getItem('gb.vfr.trophies.v2'))&2));
  assert.equal(await p.evaluate(()=>localStorage.getItem('gb.vfr.run.v3')),tape);
  for(const [width,height,l] of [[320,568,'de'],[568,320,'en'],[844,390,'zh'],[1024,768,'en']]){
   await p.setViewportSize({width,height});await p.goto(url+l+'&enter=practice');await a(1);
   assert.equal(await label('zone'),'Wipptal');
   assert.equal(await el('ideal').isChecked(),true);
   assert.equal(await label('speed'),'88');
   assert.ok(await p.evaluate(()=>['steer','power','pause','help','gear'].every(id=>{
    const b=document.getElementById(id).getBoundingClientRect();
    return b.width>=20&&b.height>=20&&b.top>=0&&b.left>=0&&b.right<=innerWidth+.1&&b.bottom<=innerHeight+.1
   })),width+'×'+height);
   await click('help');assert.ok(await p.evaluate(()=>document.getElementById('menu').scrollWidth<=document.getElementById('menu').clientWidth));
   await click('vfrBoardLink');await p.waitForSelector('#vfrReload:enabled');
   assert.ok(await p.evaluate(()=>document.getElementById('vfrBoard').scrollWidth<=document.getElementById('vfrBoard').clientWidth))
  }
  await p.goto(url+'de&enter=practice');await a(1);
  await p.evaluate(()=>{
   const c=document.querySelector('#view').getContext('2d'),f=c.fillText;
   window.brakeCues=[];
   c.fillText=function(msg,...args){if(msg==='BREMSEN')window.brakeCues.push(msg);return f.call(this,msg,...args)}
  });
  await p.keyboard.down('w');await a(60,100);await p.keyboard.up('w');
  assert.ok(await p.evaluate(()=>brakeCues.length>0),'training brake signal');
  await p.goto(url+'de&enter=scenic');await a(1);
  assert.match(await label('route'),/Reisefahrt/);
  await click('help');assert.match(await label('tour'),/~2 min/);
  assert.match(await label('practice'),/45–90 s/);
  await click('tour');await a(1);
  assert.equal(await label('zone'),'Thann');
  await p.evaluate(()=>{localStorage.removeItem('gb.vfr.run.v3');localStorage.removeItem('gb.vfr.sectors.v3')});
  await p.goto(url+'de&enter=scenic');await a(1);
  await p.keyboard.down('w');
  const feedback=await p.evaluate(()=>{
   const status=document.getElementById('status');
   let grip=false;
   for(let i=0;i<3010;i++){
    advance(1,100);
    if(!status.hidden&&status.textContent==='Haftgrenze · Gas 100%')grip=true
   }
   return grip
  });
  await p.keyboard.up('w');
  assert.ok(feedback,'show why full throttle cannot accelerate through an overspeed bend');
  assert.ok(await el('summary').isVisible());
  assert.equal(await el('vfrBoardResult').isVisible(),false);
  assert.equal(await p.evaluate(()=>localStorage.getItem('gb.vfr.run.v3')),null);
  assert.equal(await p.evaluate(()=>localStorage.getItem('gb.vfr.sectors.v3')),null);
  assert.equal(await p.evaluate(()=>localStorage.getItem('gb.journey.1')),'1');
  await click('withGhost');await a(1);
  assert.match(await label('rival'),/Trainingsgeist/);
  assert.equal(await label('zone'),'Thann');
  assert.ok(calls.every(s=>s==='GET ?v=3'));assert.deepEqual(errors,[]);
  console.log(engine,'PASS VFR pass v3, floating and fixed touch, mirrored thumbs, coasting, gamepad, keyboard, pause, 11,856 ticks, PB ghost, splits, theoretical best, 5-channel comparison, scenic, training, 6 gears, 225, neutral, DE/EN/ZH')
 }finally{await browser.close()}
}
if(require.main===module)check().catch(e=>{console.error(e);process.exitCode=1});
module.exports=check;
