'use strict';
// Local WebGL test. The browser has no access to the leaderboard or a real account.
// Leave Godot's own clock untouched and advance only the page's input loop.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const engine=process.argv[2]||'chromium';
async function run(){
 const browser=await require('playwright-core')[engine].launch({headless:true});
 try{
  const p=await browser.newPage({viewport:{width:852,height:393},hasTouch:true,isMobile:true});
  const base='https://vfr.test/',errors=[],assets=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',route=>{
   const u=new URL(route.request().url()),leaf=u.pathname.slice(1);
   if(u.origin+'/'!==base||!(/^(?:VFR\.html|reise\.js|vfr-[a-z-]+\.js|motor3d\/[a-z0-9.\-]+)$/.test(leaf))||
      !fs.existsSync(path.join(__dirname,leaf)))return route.abort();
   if(leaf.startsWith('motor3d/'))assets.push(leaf);
   return route.fulfill({path:path.join(__dirname,leaf)})
  });
  await p.addInitScript(()=>{
   if(window!==window.top)return;
   localStorage.setItem('gb.mix.v1',JSON.stringify({muted:true}));
   let q=[],t=10;
   window.requestAnimationFrame=f=>q.push(f);
   window.drive=n=>{for(let i=0;i<n;i++){const c=q;q=[];t+=100;for(const f of c)f(t)}};
  });
  const scene=p.locator('#view');
  const advance=n=>p.evaluate(n=>drive(n),n);
  const phase=()=>scene.getAttribute('data-engine');
  await p.goto(base+'VFR.html?lang=de&enter=scenic');
  await advance(3);assert.equal(await phase(),'side');assert.equal(assets.length,0);
  await p.goto(base+'VFR.html?lang=de&enter=scenic&godot=1');
  await advance(3);
  await p.waitForFunction(()=>document.querySelector('iframe')?.contentWindow.terrainReady||
    !document.getElementById('terrain').checked,null,{polling:100,timeout:46000});
  assert.equal(await p.isChecked('#terrain'),true,'Godot WebGL 2 must be available for this test');
  assert.equal(assets.filter(u=>u.endsWith('.bin')).length,1);
  const rendered=async()=>{
   await p.waitForFunction(()=>{
    const w=document.querySelector('iframe').contentWindow;
    return w.terrainFrame>0&&w.terrainFrame===w.trackFrame.id&&Number.isFinite(w.sag)
   },null,{polling:30,timeout:8000});
   await advance(1);assert.equal(await phase(),'godot');
  };
  await p.keyboard.down('w');await advance(66);assert.equal(await phase(),'turn');
  await advance(40);await rendered();
  // A missing component invalidates the entire 'way' vector in Godot,
  // leaving the material on the opening cobblestones even after Thann.
  const way=()=>p.evaluate(()=>{
   const {d,rain,bridge,scenic}=document.querySelector('iframe').contentWindow.trackFrame;
   return [d,rain,bridge,scenic]
  });
  assert.ok((await way()).every(Number.isFinite));
  for(const name of ['near','cockpit','helmet']){
   await p.keyboard.press('c');await advance(1);await rendered();
   assert.equal(await scene.getAttribute('data-camera'),name);
  }
  await p.keyboard.up('w');await p.keyboard.down('s');await advance(3);await rendered();
  assert.ok(await p.evaluate(()=>document.querySelector('iframe').contentWindow.sag>.3));
  await p.keyboard.up('s');await p.keyboard.down('b');await advance(2);assert.equal(await phase(),'mirror');
  await p.keyboard.up('b');await advance(2);await rendered();
  await p.keyboard.down('a');await advance(2);await rendered();
  const lean=()=>p.evaluate(()=>document.querySelector('iframe').style.transform);
  assert.match(await lean(),/rotate\(/);
  await p.emulateMedia({reducedMotion:'reduce'});await advance(1);await rendered();
  assert.equal(await lean(),'');
  await p.keyboard.up('a');await p.emulateMedia({reducedMotion:'no-preference'});
  // Loss of the WebGL context must release the optional frame without
  // resetting the timer, camera or controls.
  const before=await p.innerText('#timer');
  await p.evaluate(()=>{const w=document.querySelector('iframe').contentWindow;
    w.document.getElementById('road').dispatchEvent(new w.Event('webglcontextlost'))});
  await p.waitForFunction(()=>!document.querySelector('iframe'),null,{polling:40});
  await advance(3);
  assert.equal(await phase(),'pixel');assert.notEqual(before,await p.innerText('#timer'));
  assert.equal(await scene.getAttribute('data-camera'),'helmet');
  assert.deepEqual(errors,[]);
  console.log(engine,'PASS Godot 3D · optional download, left exit, live mesh, cockpit, helmet, braking and WebGL loss')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
