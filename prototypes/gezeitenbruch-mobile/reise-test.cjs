'use strict';
// Run every transition in the same private origin, from the key in Pete's
// workshop through delivery. The browser never reaches production services.
const assert=require('node:assert/strict');
const path=require('node:path');
const engine=process.argv[2]||'chromium';
async function suite(){
 const browser=await require('playwright-core')[engine].launch({headless:true});
 const errors=[];
 try{
  const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844}});
  p.setDefaultTimeout(5800);
  p.on('pageerror',err=>errors.push(err.message));
  const site='https://post.test/';
  await p.route('**/*',r=>{
   const url=new URL(r.request().url()),leaf=url.pathname.slice(1);
   if(url.origin+'/'!==site||!/^(?:[a-z0-9-]+\.(?:js|html|mp3)|(?:pete|ankunft|bergpost)\.webp|(?:kino\/)?Brennerpost(?:-Abend)?\.mp4)$/i.test(leaf)||r.request().method()!=='GET'){
    errors.push(leaf);return r.abort()
   }
   return r.fulfill({path:path.join(__dirname,leaf)})
  });
  await p.addInitScript(()=>{
   let t=1000,k=0;const frames=new Map();
   window.requestAnimationFrame=fn=>{frames.set(++k,fn);return k};
   window.cancelAnimationFrame=i=>frames.delete(i);
   window.advance=(n,d=1000/60)=>{
    for(let i=0;i<n;i++){
     t+=d;const batch=[...frames.values()];frames.clear();
     for(const fn of batch)fn(t)
    }
   };
   window.input=(code,down)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}));
   sessionStorage.setItem('gb.pipe.v1','family');
   localStorage.setItem('gb.mix.v1',JSON.stringify({muted:true}));
   localStorage.setItem('gb.films.v1','{"unlocked":127,"seen":127}');
   localStorage.setItem('gb.harbor.1.speedrun',1);
   localStorage.setItem('WernerMuehlen02.done',1)
  });
  const click=id=>p.locator('#'+id).tap();
  async function checkPause(){
   await click('pause');
   assert.deepEqual((await p.locator('#gbPause .gbItems button').allTextContents()).slice(0,5),
    ['Weiter','Neustart','Speedrun','Levelwahl','Hauptmenü']);
   await click('gb-levels');await click('gb-back');await click('gb-resume')
  }
  await p.goto(site+'Gezeitenbruch.html?lang=de&play=1');
  const metrics=await p.evaluate(()=>{
   const arr=[];
   for(const hz of [30,60,90,120,144]){
    let count=0;
    for(let i=0;i<hz*10;i++)if(Reise.frame(i*1000/hz))count++;
    arr.push([count,Reise.quality()])
   }
   return arr
  });
  assert.deepEqual(metrics,[[300,0],[600,1],[600,2],[600,2],[600,2]]);
  await checkPause();
  await click('pause');await click('gb-levels');await click('gb-workshop');
  await p.waitForURL(/Franken/);
  await p.evaluate(()=>advance(35,100));await checkPause();
  await click('stripGear');await click('stripGear');
  for(let i=0;i<3;i++)await click('turnGear');
  await click('fitGear');await click('keyStart');await p.evaluate(()=>advance(70,100));
  const rpm=async frames=>p.evaluate(n=>{advance(n);return garage.crank.rpm},frames);
  assert.equal(await p.locator('#benchNeutral').textContent(),'N');
  assert.equal(await p.locator('#benchUnits').textContent(),'U/min');
  assert.ok(await rpm(6)<1600);
  for(const [lang,units,width,height] of [['zh','转/分',320,568],['en','RPM',568,320],['de','U/min',390,844]]){
   await p.setViewportSize({width,height});await p.selectOption('#lang',lang);
   assert.equal(await p.locator('#benchUnits').textContent(),units);
   for(const id of ['benchTach','benchGas','benchDepart']){
    const b=await p.locator('#'+id).boundingBox();
    assert.ok(b&&b.x>=0&&b.y>=0&&b.x+b.width<=width&&b.y+b.height<=height)
   }
  }
  await click('benchGas');assert.ok(await rpm(8)>2500);
  assert.ok(await rpm(125)<1600);
  for(const key of ['w','ArrowUp','Space']){
   await p.keyboard.down(key);
   const peak=await rpm(100);
   assert.ok(peak>=11000&&peak<=11500);
   assert.ok(Number(await p.locator('#benchRPM').textContent())>=11000);
   await p.keyboard.up(key);assert.ok(await rpm(115)<1600)
  }
  const gas=await p.locator('#benchGas').boundingBox();
  await p.mouse.move(gas.x+gas.width/2,gas.y+gas.height/2);await p.mouse.down();
  assert.ok(await rpm(24)>5000);
  await p.mouse.move(1,1);await p.mouse.up();assert.ok(await rpm(115)<1600);
  const finger=type=>p.locator('#benchGas').dispatchEvent(type,{pointerType:'touch',pointerId:13,button:0});
  await finger('pointerdown');assert.ok(await rpm(22)>4500);
  await finger('pointercancel');assert.ok(await rpm(115)<1600);
  await p.keyboard.down('w');await rpm(20);await checkPause();
  assert.ok(await rpm(120)<1600);await p.keyboard.up('w');
  await click('benchDepart');
  await p.waitForURL(/VFR.html.*enter=scenic/);await checkPause();
  await p.keyboard.down('w');await p.evaluate(()=>advance(3100,100));await p.keyboard.up('w');
  assert.ok(await p.locator('#summary').isVisible());
  assert.equal(await p.evaluate(()=>postCard.snapshot().journey),1);
  await click('next');await p.waitForURL(/Alpen/);
  await click('go');await p.evaluate(()=>advance(600,1000/30));
  await checkPause();await p.evaluate(()=>{
   advance(3);input('ArrowRight',true);let steps=0;
   for(const n of [105,221,333,455,558,670,798,907,1008,1112]){
    while(steps<n){advance(1);steps+=2}input('Space',true);input('Space',false)
   }
   advance(90);input('ArrowRight',false);input('Space',true);advance(3);input('Space',false);
   advance(220);input('Space',true);advance(750,1000/30);input('Space',false)
  });
  assert.equal(await p.evaluate(()=>postCard.snapshot().journey),3);
  await click('go');await p.waitForURL(/Italia/);await click('action');await checkPause();
  await p.keyboard.down('ArrowRight');await p.evaluate(()=>advance(1100,100));await p.keyboard.up('ArrowRight');
  const status=await p.evaluate(()=>postCard.snapshot());assert.equal(status.journey,7);
  assert.ok(status.awards&1);assert.equal(status.rides,1);
  await click('home');await p.waitForURL(/Gezeitenbruch/);await click('go-awards');
  assert.match(await p.locator('#postMenu').textContent(),/Kaffeefahrt/);
  await click('go-home');await click('go-levels');
  for(const name of ['ride','alpen','ski','italia'])assert.ok(await p.locator('#go-'+name).isEnabled());
  // Both level selectors launch the journey. Speedrun goes to the same
  // classic course as the leaderboard and its saved ghosts.
  await click('go-ride');await p.waitForURL(/VFR.html.*enter=scenic/);
  await click('pause');await click('gb-speed');await p.waitForURL(/VFR.html.*mode=speed/);
  assert.equal(new URL(p.url()).searchParams.has('enter'),false);
  await click('pause');await click('gb-levels');await click('gb-vfr');
  await p.waitForURL(/VFR.html.*enter=scenic/);
  assert.equal(new URL(p.url()).searchParams.has('mode'),false);
  assert.deepEqual(errors,[]);
  console.log(engine,'PASS • all 5 pause menus, fixed paint budgets, neutral revs + release → scenic VFR → film → pass → ski → camper → Fermo → trophies + levels')
 }catch(e){if(errors.length)console.error(errors);throw e}
 finally{await browser.close()}
}
module.exports=suite;
if(require.main===module)suite().catch(e=>{console.error(e);process.exitCode=1});
