'use strict';
// Exercise the real players and both game simulations. Simulate only the media
// clock so these tests also run on CI browsers built without H.264 playback.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const engine=process.argv[2]||'chromium';
const read=n=>fs.readFileSync(path.join(__dirname,n));
const origin='https://post.test/';
const files=['Die-letzte-Post','Zwei-Raeder','Am-Wehr','Die-Werkstatt','Zuendschluessel','Brennerpost','Brennerpost-Abend'];
async function suite(){
 for(const n of files)for(const d of ['','kino/']){
  const b=read(d+n+'.mp4');
  assert.equal(b.toString('ascii',4,8),'ftyp');
  assert.ok(b.indexOf('moov')>0&&b.indexOf('moov')<b.indexOf('mdat'));
  assert.ok(b.includes('avc1')&&b.includes('mp4a'));
  if(!d)assert.ok(b.length<2650000)
 }
 const browser=await require('playwright-core')[engine].launch({headless:true});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const errors=[];
  p.setDefaultTimeout(7500);p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>{
   const u=new URL(r.request().url()),leaf=u.pathname.split('/').pop().replace(/\.html$/,'');
   if(u.origin+'/'===origin&&['reise.js','vfr-audio.js','vfr-last.mp3'].includes(leaf))
    return r.fulfill({path:path.join(__dirname,leaf),contentType:leaf.endsWith('.js')?'application/javascript':'audio/mpeg'});
   if(u.protocol==='blob:')return r.continue();
   if(u.origin+'/'===origin&&['Gezeitenbruch','Franken'].includes(leaf))
    return r.fulfill({contentType:'text/html; charset=utf-8',body:read(leaf+'.html')});
   errors.push(u.pathname);return r.abort()
  });
  await p.addInitScript(()=>{
   window.shots=[];window.requestAnimationFrame=()=>1;
   let pos=0;
   const api=HTMLMediaElement.prototype;
   Object.defineProperty(api,'src',{configurable:true,set(s){this.path=s;shots.push(s)},get(){return this.path}});
   Object.defineProperty(api,'currentTime',{configurable:true,set(v){pos=v},get(){return pos}});
   api.load=function(){this.path='';pos=0};api.pause=function(){};
   api.play=async function(){if(window.refuse)throw new DOMException('Gesture','NotAllowedError');this.onplaying?.()};
  });
  const tap=id=>p.locator('#'+id).tap();
  const active=()=>p.evaluate(()=>[reels.busy,$('introDialog').open,$('introVideo').src]);
  const check=async(i,hd=false)=>{
   const [playing,dialog,src]=await active();assert.ok(playing&&dialog);
   assert.equal(src.split('#')[0],'./'+(hd?'kino/':'')+files[i<3?i-1:i-2]+'.mp4');
   assert.ok(await p.evaluate(()=>{const s=$('skipIntro').getBoundingClientRect();
    return s.height>=43&&s.bottom<=innerHeight+1&&s.top>=0&&s.left>=0&&s.right<=innerWidth+1}))
  };
  await p.goto(origin+'Gezeitenbruch?lang=de');
  await p.evaluate(()=>document.getElementById('family').click());
  assert.deepEqual(await p.evaluate(()=>shots),[]);
  await tap('postSeal');
  assert.equal(await p.locator('.filmRow:disabled').count(),6);
  await tap('go-home');await tap('go-start');await check(1);
  await p.keyboard.press('ArrowRight');
  assert.ok(await p.evaluate(()=>!pressed('right')&&!world.line.steps));
  for(const [width,height] of [[568,320],[320,568],[844,390],[390,844]]){
   await p.setViewportSize({width,height});await check(1)
  }
  await p.keyboard.press('Escape');
  assert.deepEqual(await active(),[false,false,'']);
  await p.reload();await tap('go-start');assert.deepEqual(await p.evaluate(()=>shots),[]);
  await p.evaluate(()=>{world.phase='won';unlocked=true;speedControls();nextChapter()});await check(2);
  assert.ok(await p.evaluate(()=>{const v=$('introVideo');v.currentTime=16;v.ontimeupdate();
   return $('introCaption').textContent.includes('Petersaurach')&&shots.length===1}));
  await Promise.all([p.waitForURL(/Franken/),tap('skipIntro')]);
  assert.ok(await p.evaluate(()=>!reels.busy&&phase==='play'&&!race&&postCard.films().seen===7));
  await p.evaluate(()=>{level(2,series[1].length-1);crossSection(1)});
  await check(4);
  assert.ok(await p.evaluate(()=>{const n=ticks;update(step);return n===ticks}));
  await tap('skipIntro');
  await p.evaluate(()=>{level(4,8);finish()});await check(5);
  await p.evaluate(()=>$('introVideo').onended());
  assert.equal(await p.evaluate(()=>garage.mode),'result');
  assert.ok(await p.locator('#finish-levels').isVisible());
  await tap('finish-levels');await tap('gb-back');
  await tap('tour');
  assert.equal(await p.evaluate(()=>garage.mode),'release');
  await tap('stripGear');assert.equal(await p.evaluate(()=>garage.mode),'remove');
  await tap('stripGear');assert.equal(await p.evaluate(()=>garage.mode),'align');
  assert.equal(await p.evaluate(async()=>{await brassProp.decode();return brassProp.naturalWidth}),480);
  // Keep the classic film reel test in this document. The new route is exercised in reise-test.cjs.
  await p.evaluate(()=>{depart=()=>ride();turnBy(3);seatGear();turnKey()});await check(6);
  await tap('skipIntro');
  assert.ok(await p.evaluate(()=>{
   for(let i=0;i<720;i++)update(step);
   return phase==='yard'&&garage.mode==='rev'&&garage.crank.rpm>1000&&!$('benchDepart').disabled
  }));
  await tap('benchDepart');assert.equal(await p.evaluate(()=>phase),'ride');
  await p.evaluate(()=>{vfrMotion.started=true;vfrMotion.elapsed=7700;vfrMotion.splitTicks=[1,2,3,4,5,6];parkRide(false)});
  await check(7);await tap('skipIntro');
  assert.deepEqual(await p.evaluate(()=>postCard.films()),{seen:127,unlocked:127});
  await p.goto(origin+'Gezeitenbruch?menu=films&lang=zh');
  assert.equal(await p.locator('.filmRow.known').count(),7);
  await tap('go-wheels');await check(2);await tap('skipIntro');
  await tap('cineHD');await tap('go-film3');await check(3,true);
  assert.ok(await p.evaluate(()=>{const v=$('introVideo');v.onloadedmetadata();return v.currentTime===12}));
  await tap('skipIntro');await tap('go-film2');await check(2,true);
  await p.evaluate(()=>{const v=$('introVideo');v.currentTime=12;v.ontimeupdate()});
  assert.deepEqual(await active(),[false,false,'']);
  await p.evaluate(()=>localStorage.removeItem('gb.films.v1'));
  await p.goto(origin+'Gezeitenbruch?menu=films&lang=en');
  await p.evaluate(()=>window.refuse=true);await tap('go-film1');await check(1);
  assert.ok(await p.locator('#cineResume').isVisible());
  await p.evaluate(()=>{window.refuse=false});await tap('cineResume');
  await p.evaluate(()=>$('introVideo').onerror());
  assert.ok(await p.evaluate(()=>!$('cineStill').hidden&&$('introCaption').textContent.includes('beacon')));
  await tap('skipIntro');assert.equal(await p.evaluate(()=>postCard.films().seen),0);
  // Both a complete ignition film and recovery from a missing video must
  // leave the running engine in Pete's workshop until a deliberate departure.
  for(const fail of [false,true]){
   await p.evaluate(()=>localStorage.removeItem('gb.films.v1'));
   await p.goto(origin+'Franken?lang=en');
   await p.evaluate(()=>{level(4,8);finish()});await check(5);await tap('skipIntro');
   await tap('tour');await tap('stripGear');await tap('stripGear');
   await p.evaluate(()=>{turnBy(3);seatGear();turnKey()});await check(6);
   if(fail){await p.evaluate(()=>$('introVideo').onerror());await tap('skipIntro')}
   else await p.evaluate(()=>$('introVideo').onended());
   assert.ok(await p.evaluate(()=>{
    for(let i=0;i<720;i++)update(step);
    return phase==='yard'&&!reels.busy&&garage.crank.rpm>1000&&!$('benchDepart').disabled
   }));
   await tap('toMenu');
   assert.ok(await p.evaluate(()=>phase==='cover'&&!engine&&!garage.player&&!garage.crank))
  }
  // A direct rev postpones the ignition film until departure. A missing
  // reel must then continue to the road just as a successful reel does.
  for(const fail of [false,true]){
   await p.evaluate(()=>localStorage.removeItem('gb.films.v1'));
   await p.goto(origin+'Franken?lang=en');
   await p.evaluate(()=>{level(4,8);finish()});await check(5);await tap('skipIntro');
   await tap('tour');await tap('stripGear');await tap('stripGear');
   await p.evaluate(()=>{depart=()=>ride();turnBy(3);seatGear()});
   await tap('benchGas');
   assert.ok(await p.evaluate(()=>{
    for(let i=0;i<130;i++)update(step);
    return garage.mode==='key'&&!reels.busy&&garage.crank.rpm>1000&&!$('benchDepart').disabled
   }));
   await tap('benchDepart');await check(6);
   if(fail){await p.evaluate(()=>$('introVideo').onerror());await tap('skipIntro')}
   else await p.evaluate(()=>$('introVideo').onended());
   assert.equal(await p.evaluate(()=>phase),'ride')
  }
  await p.goto(origin+'Franken?enter=speed');
  assert.ok(await p.evaluate(()=>{level(2,series[1].length-1);crossSection(1);finish();return race&&!reels.busy&&!shots.length}));
  assert.deepEqual(errors,[]);
  console.log(engine,'PASS 7 film triggers, shared cut, locked gallery, HD, skip, rotation, input, failure, speedrun')
 }finally{await browser.close()}
}
module.exports=suite;
if(require.main===module)suite().catch(e=>{console.error(e);process.exit(1)});
