'use strict';
// Use the shipped HUD and pointer handlers. Replace only the renderer so
// touch sequences never depend on WebGL frame rate or simulation progress.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const base=(process.env.BASE_URL||'http://127.0.0.1:8080').replace(/\/+$/,'');
const url=base.endsWith('/dino-kueste')?base+'/':base+'/prototypes/dino-kueste/';

async function exercise(browser){
  const page=await browser.newPage({viewport:{width:393,height:651},isMobile:true,hasTouch:true});
  page.setDefaultTimeout(5000);
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  // Exercise the optional media switch without affecting any host media.
  await page.addInitScript(()=>Object.defineProperty(navigator,'audioSession',{value:{type:'auto'}}));
  await page.route(/\/das-wehr\/engine-[^/]+\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'application/javascript',body:''}));
  await page.route(/\/boot\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'application/javascript',body:'Saddle3D.booted()'}));
  await page.goto(url+'?lang=de');
  const cdp=await page.context().newCDPSession(page);
  const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  const tap=id=>page.locator('#'+id).tap();
  const centre=async(id,number)=>{
    const b=await page.locator('#'+id).boundingBox();
    assert(b,'Missing '+id);
    return {id:number,x:Math.round(b.x+b.width/2),y:Math.round(b.y+b.height/2)};
  };
  const check=async(scene,turn=0,rise=false)=>{
    // Chromium can coalesce pointer moves until the next display frame.
    // Odd-sized sticks put the exact centre between two touch coordinates.
    await page.waitForFunction(([scene,turn,rise])=>document.body.dataset.scene===scene&&
      Math.abs(Saddle3D.turn-turn)<.01&&Saddle3D.rise===rise,[scene,turn,rise]);
  };
  const paused=async reason=>{
    await check('pause');
    assert.equal(await page.getAttribute('body','data-pause-reason'),reason);
  };
  await tap('music');
  await tap('go');
  // Populate the HUD with three-digit values, so empty labels cannot hide overflow.
  await page.evaluate(()=>Saddle3D.showRide(103,5,20,1,0,0,0,0,false,32,0,0,1,100,true,
    'ride','curious',100,70,0,'',0,'',0,0,false));
  for(const [width,height] of [[393,651],[353,585],[320,568],[568,320],[844,390]]){
    await page.setViewportSize({width,height});
    await check('run');
    const trail=await page.locator('#trail').boundingBox();
    const nav=await page.locator('header nav').boundingBox();
    assert(trail&&nav&&trail.x+trail.width<=nav.x&&nav.x+nav.width<=width,'Header overflow at '+width);
    for(const id of ['music','cam','pause','jump','rise','burst','mount']){
      const {x,y}=await centre(id,0);
      assert.equal(await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.closest('button')?.id,[x,y]),id);
    }

    const stick=await centre('stick',1), left={...stick,x:1}, rise=await centre('rise',2);
    await touch('touchStart',stick);
    await touch('touchMove',left);
    await check('run',-1);
    assert(await page.evaluate(()=>Saddle3D.laneInput&&Saddle3D.weight<-.7));
    // A visible web view may briefly lose focus during an edge gesture.
    await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
    await check('run',-1);
    await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
    await touch('touchStart',left,rise);
    await check('run',-1,true);
    await touch('touchMove',{...stick,x:stick.x+45},rise);
    await check('run',1,true);
    await touch('touchCancel');
    await check('run');
    assert.equal(await page.evaluate(()=>Saddle3D.laneInput),false);
    await touch('touchStart',stick);
    await touch('touchMove',left);
    await check('run',-1);
    await touch('touchEnd');
    await check('run');
    const view={id:4,x:Math.round(width*.5),y:Math.round(height*.56)};
    await touch('touchStart',view);
    await touch('touchMove',{...view,x:view.x+53,y:view.y+29});
    await page.waitForFunction(()=>Saddle3D.yaw>.35&&Saddle3D.pitch>.08);
    await touch('touchEnd');
    assert(await page.evaluate(()=>Saddle3D.yaw>.35&&Saddle3D.pitch>.08&&Saddle3D.patId===0));
    await tap('centerView');
    assert.deepEqual(await page.evaluate(()=>[Saddle3D.yaw,Saddle3D.pitch]),[0,0]);
  }

  // Standard pad input must clear immediately when unplugged.
  await page.evaluate(()=>{
    const pad={connected:true,mapping:'standard',axes:[.94,-.65,0,0],
      buttons:Array.from({length:16},(_,i)=>({pressed:i===1||i===2}))};
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]});
    dispatchEvent(new Event('gamepadconnected'));
  });
  await page.waitForFunction(()=>Saddle3D.laneInput&&Saddle3D.turn>.8&&Saddle3D.throttle>.5&&Saddle3D.rise&&Saddle3D.sprint);
  await page.evaluate(()=>{delete navigator.getGamepads});
  await check('run');
  assert.equal(await page.evaluate(()=>Saddle3D.sprint),false);
  await tap('pause');
  await paused('manual');
  await tap('go');
  await page.keyboard.press('Escape');
  await paused('keyboard');
  await tap('go');
  const stick=await centre('stick',1);
  await touch('touchStart',stick);
  await touch('touchMove',{...stick,x:1});
  await check('run',-1);
  await page.evaluate(()=>{
    Object.defineProperty(document,'hidden',{value:true,configurable:true});
    Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});
    document.dispatchEvent(new Event('visibilitychange'));
    delete document.hidden;
    delete document.visibilityState;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await paused('visibilitychange');
  await touch('touchCancel');
  await tap('go');
  await check('run');
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide')));
  await paused('pagehide');
  await page.setViewportSize({width:353,height:585});
  await page.reload();
  assert.equal(await page.getAttribute('#music','aria-pressed'),'false');
  // Real sensor math, including screen rotation, drift filtering and loss.
  // Only the permission prompt and the final failure deadline are stubbed.
  await page.evaluate(()=>{
    Object.defineProperty(window,'DeviceOrientationEvent',{configurable:true,value:class extends Event{
      static requestPermission(){return Promise.resolve(window.denyTilt?'denied':'granted')}
    }});
    window.turnScreen=angle=>{
      Object.defineProperty(screen.orientation,'angle',{value:angle,configurable:true});
      screen.orientation.dispatchEvent(new Event('change'));
    };
    window.turnScreen(0);
    const watch=RideSensor.prototype.watch;
    RideSensor.prototype.watch=function(ms){watch.call(this,window.stopSensor?60:ms)};
  });
  const orient=(beta,gamma)=>page.evaluate(([beta,gamma])=>{
    dispatchEvent(Object.assign(new Event('deviceorientation'),{beta,gamma}));
  },[beta,gamma]);
  const noTilt=async()=>{
    assert.equal(await page.isVisible('#tiltRing'),false);
    assert.equal(await page.getAttribute('#tiltRing','data-roll'),null);
  };
  const bounds=async()=>{
    const arc=await page.locator('#tiltRing').boundingBox(),button=await page.locator('#mount').boundingBox();
    const {width,height}=page.viewportSize();
    assert(arc.x>=0&&arc.x+arc.width<=width&&arc.y+arc.height<=height);
    assert(arc.y>=button.y+button.height,'Tilt and mount control overlap');
    assert.equal(await page.locator('#tiltRing').evaluate(e=>getComputedStyle(e).pointerEvents),'none');
  };
  await noTilt();
  await tap('tilt');
  await page.waitForFunction(()=>document.querySelector('#subtitle').textContent.includes('ruhig'));
  await noTilt();
  await orient(0,0);
  await check('run');
  await bounds();
  await orient(1,-1);
  assert.equal(await page.getAttribute('#tiltRing','data-roll'),'0');
  assert.equal(await page.evaluate(()=>Saddle3D.autoLean),false);
  await orient(-12,10);
  await page.waitForFunction(()=>{
    const {roll,pitch}=document.querySelector('#tiltRing').dataset;
    return +roll>49&&+roll<55&&+pitch>60&&Saddle3D.weight>.49&&Saddle3D.lean>.6;
  });
  const thumb=await centre('stick',1),press=await centre('rise',2);
  await touch('touchStart',thumb);
  await touch('touchMove',{...thumb,x:1});
  await touch('touchStart',{...thumb,x:1},press);
  await check('run',-1,true);
  assert(await page.evaluate(()=>Saddle3D.weight>.49&&Saddle3D.lean>.6));
  await page.screenshot({path:'coast-tilt-portrait.jpg',type:'jpeg',quality:90});
  await touch('touchCancel');
  await check('run');
  await tap('mount');
  await noTilt();
  await tap('mount');
  await bounds();
  await page.setViewportSize({width:568,height:320});
  await page.evaluate(()=>turnScreen(90));
  await noTilt();
  await orient(0,0);
  await page.waitForSelector('#tiltRing');
  await orient(-18,-10);
  await page.waitForFunction(()=>{
    const {roll,pitch}=document.querySelector('#tiltRing').dataset;
    return +roll<=-98&&+pitch< -45&&Saddle3D.weight<-.97&&Saddle3D.lean<-.45;
  });
  await bounds();
  await page.screenshot({path:'coast-tilt-landscape.jpg',type:'jpeg',quality:90});
  await page.evaluate(()=>window.stopSensor=true);
  await orient(-18,-10);
  await page.waitForFunction(()=>Saddle3D.autoLean);
  await noTilt();
  assert.equal(await page.evaluate(()=>Saddle3D.weight),0);
  await tap('pause');
  await page.evaluate(()=>window.denyTilt=true);
  await tap('tilt');
  await page.waitForFunction(()=>document.querySelector('#subtitle').textContent.includes('nicht verfügbar'));
  await noTilt();
  await page.setViewportSize({width:353,height:585});
  await page.reload();
  console.log('PASS COAST tilt arcs, neutral, gesture independence, rotation, signal loss and denial');
  await tap('go');
  assert.equal(await page.evaluate(()=>ShoreSound.state),'idle','saved mute does not load audio');
  await tap('music');
  await page.waitForFunction(()=>ShoreSound.state==='running');
  await check('run');
  await tap('pause');
  await tap('settings');
  const volume=await centre('level-music',3);
  await touch('touchStart',volume);
  await touch('touchMove',{...volume,x:volume.x-30});
  await touch('touchEnd');
  const level=await page.inputValue('#level-music');
  assert(+level>0&&+level<50,'touch volume');
  await tap('mediaSound');
  await tap('testSound');
  await paused('manual');
  assert.equal(await page.evaluate(()=>navigator.audioSession.type),'playback');
  await tap('close');
  await page.waitForFunction(()=>navigator.audioSession.type==='auto');
  await page.reload();
  assert.equal(await page.evaluate(()=>ShoreSound.state),'idle');
  await tap('settings');
  assert.equal(await page.inputValue('#level-music'),level);
  assert.equal(await page.isChecked('#mediaSound'),true);
  await page.fill('#level-master','0');
  assert.equal(await page.getAttribute('#music','aria-pressed'),'false');
  await tap('testSound');
  await page.waitForFunction(()=>ShoreSound.state==='running');
  assert.equal(await page.inputValue('#level-master'),'100');
  assert.equal(await page.inputValue('#level-music'),level);
  await page.selectOption('#musicTrack','heart');
  await tap('close');
  await tap('music');
  await tap('go');
  const finish=seconds=>page.evaluate(seconds=>{
    Saddle3D.logRide('', '', false, seconds, true);
    Saddle3D.showRide(200,0,20,3,0,0,0,0,true,seconds,0,0,1,94,true,'hatched','happy',90,75,0,'',0,'',0,0,false);
  },seconds);
  await finish(40);
  assert.equal(await page.locator('#subtitle strong').first().textContent(),'40.00 s');
  await tap('baby');
  await finish(48);
  await tap('go');
  await finish(53);
  await page.reload();
  await page.waitForSelector('body[data-scene="start"]');
  assert.equal(await page.inputValue('#musicTrack'),'heart');
  assert.deepEqual(await page.evaluate(()=>[0,1].map(id=>CoastRecords.forDino(id))),[
    [{id:0,track:'beach',mode:'assisted',seconds:40}],
    [{id:1,track:'beach',mode:'assisted',seconds:48}]
  ]);
  assert.deepEqual(errors,[]);
  console.log('PASS COAST touch steering, blur, multitouch, cancellation, pause, background, resize, volume and saved mute');
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
  try{await exercise(browser)}finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
