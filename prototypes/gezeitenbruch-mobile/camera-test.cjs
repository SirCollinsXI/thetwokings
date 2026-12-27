'use strict';
// Offline, against the production game. No score uploads, no fake ride state.
// node camera-test.cjs chromium|webkit
const assert=require('node:assert/strict'),path=require('node:path');
const engine=process.argv[2]||'chromium';
async function run(){
 const browser=await require('playwright-core')[engine].launch();
 try{
  const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:393,height:852}});
  const failures=[];
  p.setDefaultTimeout(5000);
  p.on('pageerror',err=>{failures.push(err.message);console.error(err.message)});
  await p.route('**/*',route=>{
   const name=new URL(route.request().url()).pathname.slice(1);
   if(!/^(?:VFR\.html|reise\.js|vfr-[a-z-]+\.js)$/.test(name))return route.abort();
   return route.fulfill({path:path.join(__dirname,name)})
  });
  await p.addInitScript(()=>{
   let frames=[],time=0;
   window.requestAnimationFrame=f=>frames.push(f);
   window.advance=(n=1,dt=1000/60)=>{
    for(let i=0;i<n;i++){
     time+=dt;const batch=frames;frames=[];for(const f of batch)f(time)
    }
   };
   localStorage.setItem('gb.mix.v1',JSON.stringify({muted:true}));
   window.gamepad={mapping:'standard',connected:true,axes:[0,0],buttons:Array.from({length:17},()=>({value:0}))};
   Object.defineProperty(navigator,'getGamepads',{value:()=>[window.gamepad]});
  });
  const scene=p.locator('#view');
  const advance=(n=1,dt)=>p.evaluate(([n,dt])=>advance(n,dt),[n,dt]);
  const check=async camera=>{await advance();assert.equal(await scene.getAttribute('data-camera'),camera)};
  const snap=async name=>{if(process.env.VFR_SHOTS)await p.screenshot({path:path.join(process.env.VFR_SHOTS,name+'.png')})};
  const pixels=()=>scene.evaluate(el=>el.toDataURL());
  const timer=()=>p.locator('#timer').innerText();
  const go=lang=>p.goto('https://vfr.test/VFR.html?lang='+lang);
  const position=()=>scene.evaluate(el=>{
   const g=el.getContext('2d'),d=g.getImageData(0,0,384,216).data;
   // Count needle highlights and average their direction on each dial.
   return [147,237].map(x=>{
    let n=0,a=0,b=0;
    for(let y=-29;y<=29;y++)for(let u=-29;u<=29;u++){
     const i=((172+y)*384+x+u)*4;
     if(d[i]===255&&d[i+1]===190&&d[i+2]===114){n++;a+=u;b+=y}
    }
    return [n,Math.sign(a),Math.sign(b)]
   })
  });
  // Default story camera starts beside Pete, follows the left turn, then
  // settles behind the rider before the first vehicle reaches the bike.
  await go('de&enter=scenic&godot=0');await advance(5);
  const checkProjection=async mode=>assert.equal(await scene.getAttribute('data-engine'),mode);
  await check('chase');await checkProjection('side');await snap('side');
  await p.keyboard.down('w');await advance(20,100);await checkProjection('side');
  await advance(50,100);await checkProjection('turn');await snap('turn');
  await p.keyboard.down('b');await check('rear');await p.keyboard.up('b');
  await check('chase');await checkProjection('turn');
  await advance(35,100);await checkProjection('pixel');await snap('exit');
  await p.keyboard.up('w');
  assert.match(await p.locator('#zone').innerText(),/THANN/i);
  assert.match(await p.locator('#passes').innerText(),/^0/);
  await p.tap('#again');await check('chase');await checkProjection('side');
  await p.tap('#camera');await p.tap('#camera');await check('cockpit');await checkProjection('pixel');
  assert.equal(await timer(),'0:00,00');
  // Track the amber gear display in both first-person views. It should
  // move left on leaving Pete's, centre, then move right for the S-bend.
  const [rest,left,straight,right,reset]=await p.evaluate(async()=>{
   const {createRide,pack}=await import('./vfr-core.js');
   const {createRoad}=await import('./vfr-road.js');
   const ride=createRide(),gas=pack(0,1,0);
   const c=document.createElement('canvas');c.width=384;c.height=216;
   const road=createRoad(c,ride);
   function gearX(lens){
    road.render('tour',null,true,2,lens);
    const bytes=c.getContext('2d').getImageData(150,152,84,54).data;
    let points=0,sum=0;
    for(let i=0;i<bytes.length;i+=4){
     if(bytes[i]===255&&bytes[i+1]===197&&bytes[i+2]===102){sum+=150+(i>>2)%84;points++}
    }
    if(!points)throw Error('Missing gear display in '+lens);
    return Math.round(sum/points)
   }
   ride.reset('scenic');
   const out=[];
   for(const goal of [0,110,450,1900]){
    while(ride.m.distance<goal&&ride.m.elapsed<9000)ride.tick(gas);
    out.push([gearX('cockpit'),gearX('helmet')]);
   }
   ride.reset('scenic');
   out.push([gearX('cockpit'),gearX('helmet')]);
   return out
  });
  assert.deepEqual(rest,reset);
  for(let i=0;i<2;i++){
   assert.ok(Math.abs(rest[i]-straight[i])<=2);
   assert.ok(left[i]<rest[i]-4&&right[i]>rest[i]+4)
  }
  assert.ok(left[1]<left[0]&&right[1]>right[0]);
  // Restore the default view for the independent pass and persistence tests.
  await p.evaluate(()=>localStorage.removeItem('gb.vfr.camera.v3'));
  await go('de');await advance(5);
  await checkProjection('pixel');
  await check('chase');
  assert.equal(await p.locator('#cameraText').innerText(),'Kamera');
  await p.tap('#pause');await p.tap('#gb-camera');
  assert.match(await p.locator('#cameraLabel').innerText(),/Kamera/);
  assert.equal(await p.locator('#cameraChoice').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight),true);
  await p.selectOption('#cameraChoice','helmet');await p.tap('#close');await check('helmet');
  for(const lens of ['pan','chase','near','cockpit','helmet','pan','chase']){
   await p.tap('#camera');await check(lens)
  }
  assert.equal(await p.evaluate(()=>visualViewport.scale),1);
  assert.equal(await timer(),'0:00,00');
  const views=new Set([await pixels()]);await snap('chase');
  await p.tap('#camera');await check('near');views.add(await pixels());await snap('near');
  await p.keyboard.press('c');await check('cockpit');views.add(await pixels());await snap('cockpit');
  const needles=await position();
  assert.ok(needles.every(([n,x])=>n>15&&x<0),JSON.stringify(needles));
  await p.keyboard.press('c');await check('helmet');views.add(await pixels());await snap('helmet');
  await p.keyboard.down('b');await check('rear');views.add(await pixels());await snap('rear');
  assert.equal(views.size,5);
  await p.keyboard.up('b');await check('helmet');assert.equal(await timer(),'0:00,00');
  await p.reload();await check('helmet');
  await p.evaluate(()=>{gamepad.buttons[2].value=1;advance();gamepad.buttons[2].value=0});
  await check('pan');views.add(await pixels());assert.equal(views.size,6);
  await p.tap('#camera');await check('chase');
  await p.evaluate(()=>{gamepad.buttons[1].value=1;advance()});await check('rear');
  await p.evaluate(()=>{gamepad.buttons[1].value=0;advance()});await check('chase');
  await p.click('#help');await p.selectOption('#cameraChoice','cockpit');
  await p.click('#straight');await check('cockpit');
  await p.keyboard.press('q');await advance(2);await p.keyboard.down('w');await advance(14,100);
  const neutral=await position();
  assert.equal(await p.locator('#gear').innerText(),'N');assert.equal(await p.locator('#speed').innerText(),'0');
  assert.deepEqual(neutral[0],needles[0]);assert.equal(neutral[1][1],1);
  await p.keyboard.up('w');await p.click('#again');await p.click('#switchGear');
  await p.keyboard.down('w');await advance(231,100);
  const speed=await position();
  assert.ok(+await p.locator('#speed').innerText()>180);
  assert.equal(speed[0][1],1);assert.equal(speed[1][1],1);await snap('cockpitFast');
  await p.keyboard.down('b');await check('rear');await p.keyboard.press('p');await check('cockpit');
  const stop=await timer();await advance(40);assert.equal(stop,await timer());
  await p.keyboard.up('w');await p.keyboard.up('b');await p.click('#gb-resume');await check('cockpit');
  // Follow a real overtake and verify the automatic mirror's appearance
  // and expiry without releasing the throttle or changing the saved lens.
  await p.setViewportSize({width:844,height:390});await go('de&enter=scenic');await advance(4);
  await p.keyboard.down('w');
  const passes=await p.evaluate(()=>{
   const count=()=>parseInt(document.getElementById('passes').textContent,10);
   for(let i=0;i<300&&!count();i++)advance(5,100);
   return count()
  });
  assert.ok(passes>0,'Expected a clean pass');
  const mirror=()=>scene.evaluate(el=>Array.from(el.getContext('2d').getImageData(134,42,1,1).data).slice(0,3));
  assert.deepEqual(await mirror(),[11,23,37]);await snap('passed');
  await p.keyboard.down('b');await check('rear');await snap('overtake');await p.keyboard.up('b');
  await advance(80,100);await p.keyboard.up('w');await check('cockpit');
  assert.notDeepEqual(await mirror(),[11,23,37]);
  for(const [width,height,lang] of [[320,568,'de'],[360,640,'en'],[390,844,'zh'],[568,320,'en'],[844,390,'de'],[1024,768,'zh']]){
   await p.setViewportSize({width,height});await go(lang);await check('cockpit');await snap('camera'+width);
   assert.ok(await p.evaluate(()=>['camera','lookBack','pause','help','steer','power'].every(id=>{
    const el=document.getElementById(id),b=el.getBoundingClientRect();
    return b.width>=32&&b.height>=34&&b.left>=0&&b.top>=0&&b.bottom<=innerHeight+.1&&b.right<=innerWidth+.1&&el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))
   })),width+'×'+height);
   assert.ok(await p.locator('#cameraText').isVisible());
   await p.evaluate(()=>{
    const el=document.getElementById('lookBack');el.setPointerCapture=()=>{};
    try{el.dispatchEvent(new PointerEvent('pointerdown',{pointerType:'touch',pointerId:6}))}
    finally{delete el.setPointerCapture}
   });
   await check('rear');
   await p.evaluate(()=>document.getElementById('lookBack').dispatchEvent(new PointerEvent('pointercancel',{pointerType:'touch',pointerId:6})));
   await check('cockpit');
   await p.tap('#help');
   assert.equal(await p.locator('#cameraChoice option').count(),5);
   assert.ok(await p.locator('#menu').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
  }
  await p.click('#close');
  await p.tap('#lookBack');await check('rear');
  await p.tap('#lookBack');await check('cockpit');
  // A zero-detail touch click already went through pointerup. A click
  // with no pointer still needs to work for assistive input.
  await p.locator('#lookBack').evaluate(b=>b.dispatchEvent(new PointerEvent('click',{pointerType:'touch',detail:0})));
  await check('cockpit');
  await p.locator('#lookBack').evaluate(b=>b.click());await check('rear');
  await p.locator('#lookBack').evaluate(b=>b.click());await check('cockpit');
  // A passed vehicle remains visible in the rear view on both courses.
  for(const name of ['tour','scenic'])assert.ok(await p.evaluate(async route=>{
   const {createRide}=await import('./vfr-core.js');
   const {createRoad}=await import('./vfr-road.js');
   const ride=createRide();ride.reset(route);
   const c=document.createElement('canvas');c.width=384;c.height=216;
   const road=createRoad(c,ride),a=ride.fleet.find(x=>!x.front);
   a.done=true;a.gap=-55;ride.m.distance=a.start+55;
   road.render('tour',null,true,2,'rear',false);
   const first=c.toDataURL();
   a.start+=500;a.gap+=500;road.render('tour',null,true,2,'rear',false);
   return first!==c.toDataURL()
  },name),name);
  assert.deepEqual(failures,[]);
  console.log(engine,'PASS VFR chase, near, cockpit, helmet, rear, automatic pass mirror, idle/neutral/speed needles, touch, keyboard, controller, pause, persistence, DE/EN/ZH')
 }finally{await browser.close()}
}
module.exports=run;
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1});
