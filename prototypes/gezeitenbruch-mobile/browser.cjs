'use strict';
// node browser.cjs chromium | webkit
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {readFileSync}=require('node:fs');
const engine=process.argv[2];
assert.ok(['chromium','webkit'].includes(engine));
const url=pathToFileURL(path.join(__dirname,'Gezeitenbruch.html')).href;

// Keep the real simulation, painting and input handlers. Supply only the frame clock.
function clock(){
  let time=100,queue=[];
  window.requestAnimationFrame=fn=>queue.push(fn);
  window.advance=()=>{
    const callbacks=queue;queue=[];time+=1000/60;
    for(const f of callbacks)f(time);
  };
}
async function cross(){
  const right=document.querySelector('[data-key="right"]');
  const jump=document.querySelector('[data-key="jump"]');
  function touch(button,type,pointerId){
    button.dispatchEvent(new PointerEvent(type,{
      pointerId,pointerType:'touch',bubbles:true,cancelable:true,button:0,
      buttons:type==='pointerdown'?1:0
    }));
  }
  const visited=new Set(),path=world.platforms.slice().sort((a,b)=>a.x-b.x);
  let moving=false,paired=false;
  for(let i=0;i<60*75 && world.phase!=='won';i++){
    const p=world.p,b=p.on;
    let go=true,leap=false;
    if(b){
      visited.add(b);
      if(b.kind==='ferry' && b.travel<5.45)go=p.x<b.x+b.w/2-6;
      else if(p.x>b.x+b.w-7 && p.x<GOAL)leap=true;
    }else{
      const target=path.find(a=>!visited.has(a));
      if(target && p.x>=target.x+target.w/2-1 && target.w<68)go=false;
    }
    if(moving!==go){touch(right,go?'pointerdown':'pointerup',21);moving=go}
    if(leap)touch(jump,'pointerdown',22);
    advance();
    if(leap){
      paired ||= right.classList.contains('down') && jump.classList.contains('down') &&
        world.p.vx>0 && world.p.vy<0;
      touch(jump,'pointerup',22);
    }
    if(world.dips)throw Error('Missed landing at x='+p.x);
    if(i%75===0)await new Promise(resolve=>setTimeout(resolve,0));
  }
  touch(right,'pointercancel',21);
  const end=world.clock;
  const panel=document.getElementById('panel');
  let frames=0;
  while(panel.hidden&&frames<70){advance();frames++}
  if(frames===0||frames===70||end!==world.clock)throw Error('Finish animation or clock');
  if(document.querySelectorAll('#track .collected').length!==world.marks.filter(m=>m.got).length)
    throw Error('Stamp track');
  const anchor=document.getElementById('anchor');
  if(anchor.hidden||anchor.style.left!==((world.land[4].x+23-START)/(GOAL-START)*100).toFixed(1)+'%')
    throw Error('Checkpoint track');
  return {
    paired,won:world.phase==='won',all:visited.size===path.length,delivered:world.p.parcel,
    result:!document.getElementById('panel').hidden&&document.getElementById('result').textContent
  };
}
// Only this draft has this Cloudflare branch alias. Do not follow redirects
// or execute a stale page while the new build is being published.
async function preview(browser){
  const address='https://prototype-gezeitenbruch-mobi.wuesten-bogen-app.pages.dev/prototypes/gezeitenbruch-mobile/Gezeitenbruch';
  const expected=readFileSync(path.join(__dirname,'Gezeitenbruch.html'));
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.addInitScript(clock);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.route('**/*',async route=>{
    const request=route.request();
    if(request.url()!==address||request.resourceType()!=='document')return route.abort();
    for(let i=0;i<5;i++){
      if(i)await new Promise(resolve=>setTimeout(resolve,10000));
      try{
        const response=await route.fetch({maxRedirects:0,timeout:8000});
        if(response.ok()&&expected.equals(await response.body()))return route.fulfill({response});
        console.log('Waiting for matching Pages HTML, HTTP',response.status());
      }catch{console.log('Pages preview unavailable, attempt',i+1)}
    }
    return route.abort();
  });
  await page.goto(address,{timeout:95000});
  await page.locator('#high').tap();
  assert.ok(await page.evaluate(()=>world.high));
  assert.deepEqual(await page.evaluate(cross),{
    paired:true,won:true,all:true,delivered:true,result:'Paket zugestellt!'
  });
  await page.locator('#race').tap();
  assert.ok(await page.evaluate(()=>world.opponent===deliveries[1]&&!!world.opponent));
  assert.deepEqual(errors,[]);
  console.log('Pages preview PASS',address,'identical HTML, Flut, shadow start');
  await page.close();
}
// Watch the actual Web Audio sources without replacing decoding or playback.
function listen(){
  window.sounds=[];
  const play=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...args){
    window.soundContext=this.context;
    sounds.push({duration:this.buffer.duration,loop:this.loop,start:args[1]||0,
      from:this.loopStart,to:this.loopEnd});
    return play.apply(this,args);
  };
}
async function checkMix(browser){
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.route(/^https?:/,r=>{errors.push('Unexpected request');return r.abort()});
  await page.addInitScript(clock);await page.addInitScript(listen);
  await page.goto(url+'?route=cycle&perf=1');
  const tap=async selector=>{
    const rect=await page.locator(selector).boundingBox();
    assert.ok(rect);
    await page.touchscreen.tap(rect.x+rect.width/2,rect.y+rect.height/2);
  };
  const state=async expected=>page.waitForFunction(value=>window.soundContext?.state===value,expected,
    {polling:30,timeout:6000});
  assert.ok(await page.evaluate(()=>world.cycle&&!sounds.length&&!window.soundContext));
  await tap('#sound');
  await state('running');
  await page.waitForFunction(()=>sounds.length===2,null,{polling:30,timeout:6000});
  assert.ok(await page.evaluate(()=>{
    const loops=sounds.filter(s=>s.loop).sort((a,b)=>a.duration-b.duration);
    return loops.length===2&&loops.every((s,i)=>s.start===s.from&&
      Math.abs(s.to-s.from-[2.88,6.86][i])<.001);
  }));
  await tap('#mute');await state('suspended');
  await page.locator('#volume').fill('32');
  assert.equal(await page.locator('#percent').textContent(),'32 %');
  await state('running');
  await tap('#done');await state('suspended');
  await tap('[data-key="jump"]');
  await page.evaluate(()=>{advance();advance()});
  await state('running');
  await page.evaluate(()=>{for(let i=0;i<60;i++)advance()});
  assert.ok(await page.evaluate(()=>sounds.some(s=>!s.loop&&s.duration>.38&&s.duration<.5)),'wood landing');
  // Lose focus, then return via the overlay without needing a movement key.
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
  await state('suspended');
  assert.ok(await page.evaluate(()=>world.phase==='paused'));
  await tap('#resume');await state('running');
  await tap('#sound');
  assert.ok(await page.evaluate(()=>{
    const t=world.clock,w=world.water;
    for(let i=0;i<60;i++)advance();
    return world.phase==='paused'&&world.clock===t&&world.water===w;
  }));
  await tap('#closeMix');
  assert.ok(await page.evaluate(()=>world.phase==='run'));
  await page.keyboard.down('d');
  await page.evaluate(()=>{for(let i=0;i<110;i++)advance()});
  await page.keyboard.up('d');
  assert.ok(await page.evaluate(()=>world.dips===1&&sounds.some(s=>!s.loop&&s.duration<.32)&&
    sounds.some(s=>!s.loop&&s.duration>.55)),'step and splash');
  await tap('#restart');await state('suspended');
  assert.ok(await page.evaluate(()=>world.cycle&&world.clock===0&&sounds.filter(s=>s.loop).length===2));
  assert.deepEqual(errors,[]);
  console.log(engine,'Hafenton PASS · both loops, steps, landing, splash, mute, volume, pause, blur, restart');
  await page.close();
}
async function run(){
  const browser=await require('playwright-core')[engine].launch({headless:true});
  try{
    for(const [width,height,high] of [[390,844,false],[844,390,true]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true});
      const errors=[];
      page.on('pageerror',err=>errors.push(err.message));
      await page.route(/^https?:/,r=>{errors.push('Unexpected request');return r.abort()});
      await page.emulateMedia({reducedMotion:'no-preference'});
      await page.addInitScript(clock);
      await page.goto(url);
      assert.equal(await page.locator('#perf').isVisible(),false);
      const tap=async selector=>{
        const box=await page.locator(selector).boundingBox();
        assert.ok(box);
        await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
      };
      await tap(high?'#high':'#low');
      assert.equal(await page.evaluate(()=>world.high),high);
      const layout=await page.evaluate(()=>{
        const el=document.querySelector('canvas'), scene=el.getBoundingClientRect();
        const pixels=el.getContext('2d').getImageData(0,0,el.width,el.height);
        const palette=new Set(new Uint32Array(pixels.data.buffer));
        return {
          painted:palette.size>=12,
          space:scene.width>300 && scene.height>170,
          fits:[...document.querySelectorAll('footer button')].every(b=>{
            const r=b.getBoundingClientRect();
            return r.width>=55 && r.height>=55 && r.left>=0 && r.right<=innerWidth+1 &&
              r.top>=scene.bottom && r.bottom<=innerHeight+1;
          })
        };
      });
      assert.deepEqual(layout,{painted:true,space:true,fits:true});
      // Playwright's touchscreen sends a genuine single tap. Two concurrent
      // fingers below are simulated DOM events and do not test physical hardware.
      await tap('[data-key="jump"]');
      assert.ok(await page.evaluate(()=>{advance();advance();return world.p.vy<0}));
      await tap('#restart');
      // Slide the captured direction pointer across to the other key mid-jump.
      assert.ok(await page.evaluate(()=>{
        const [left,right,jump]=document.querySelectorAll('[data-key]');
        const box=left.getBoundingClientRect();
        const fire=(button,type,id)=>button.dispatchEvent(new PointerEvent(type,{
          pointerId:id,pointerType:'touch',button:0,buttons:1,bubbles:true,cancelable:true,
          clientX:box.left+box.width/2,clientY:box.top+box.height/2
        }));
        fire(right,'pointerdown',41);fire(jump,'pointerdown',42);fire(right,'pointermove',41);
        advance();advance();
        const ok=left.classList.contains('down')&&!right.classList.contains('down')&&
          jump.classList.contains('down')&&world.p.vx<0&&world.p.vy<0;
        fire(right,'pointercancel',41);fire(jump,'pointercancel',42);
        return ok&&!left.classList.contains('down')&&!jump.classList.contains('down');
      }));
      await tap('#restart');
      // A shared jump action has one rising edge, even with multiple fingers.
      assert.ok(await page.evaluate(()=>{
        const jump=document.querySelector('[data-key="jump"]');
        const fire=(type,id)=>jump.dispatchEvent(new PointerEvent(type,{
          pointerId:id,pointerType:'touch',button:0,bubbles:true,cancelable:true
        }));
        fire('pointerdown',61);const first=queued;queued=false;
        fire('pointerdown',62);const second=!queued;
        fire('pointerup',61);const held=jump.classList.contains('down');
        fire('pointercancel',62);const released=!jump.classList.contains('down');
        fire('pointerdown',63);const rearmed=queued;
        fire('pointerup',63);queued=false;
        return first&&second&&held&&released&&rearmed;
      }));
      // Real browser keyboard events, including two aliases for one action.
      await page.keyboard.down('ArrowRight');
      await page.keyboard.down('d');
      await page.keyboard.up('ArrowRight');
      assert.ok(await page.locator('[data-key="right"]').evaluate(b=>b.classList.contains('down')));
      await page.keyboard.up('d');
      assert.ok(await page.locator('[data-key="right"]').evaluate(b=>!b.classList.contains('down')));
      await tap('#restart');
      assert.ok(await page.locator('#anchor').evaluate(el=>el.hidden));
      const result=await page.evaluate(cross);
      assert.deepEqual(result,{paired:true,won:true,all:true,delivered:true,result:'Paket zugestellt!'});
      assert.match(await page.locator('#logbook').textContent(),high?/Ebbe.*Goldschal/:/Flut.*Goldschal/);
      // Check the optional race UI even on short screens before a rematch.
      await page.setViewportSize(high?{width:568,height:320}:{width:320,height:568});
      assert.ok(await page.evaluate(()=>{
        const panel=document.getElementById('panel').getBoundingClientRect();
        return [...document.querySelectorAll('article button')].every(b=>{
          const r=b.getBoundingClientRect();
          return r.width>=44&&r.height>=40&&r.left>=panel.left&&r.right<=panel.right&&
            r.top>=panel.top&&r.bottom<=panel.bottom;
        });
      }),'Clipped finish actions');
      await page.setViewportSize({width,height});
      await tap('#race');
      assert.ok(await page.evaluate(()=>{
        const start=world.t;
        for(let i=0;i<45;i++)advance();
        return world.opponent===deliveries[Number(world.high)]&&world.line.steps===0&&
          world.t===start&&!document.getElementById('pace').hidden;
      }));
      await tap('[data-key="jump"]');
      assert.ok(await page.evaluate(()=>{
        for(let i=0;i<35;i++)advance();
        return shadow(world).x>world.p.x+30&&world.p.y<116;
      }));
      await tap('#pause');
      assert.equal(await page.locator('#race').textContent(),'Solo weiter');
      await tap('#restart');
      assert.equal(await page.evaluate(()=>!!world.opponent&&world.phase==='ready'),true);
      const race=await page.evaluate(cross);
      assert.match(race.result,/^Ziel · /);
      assert.deepEqual({...race,result:result.result},result);
      assert.equal(await page.evaluate(()=>[1,3,4].every(n=>world.line.splits[n]>0)),true);
      await tap('#other');
      assert.equal(await page.evaluate(()=>world.high),!high);
      assert.equal(await page.evaluate(()=>world.opponent===null),true);
      assert.deepEqual(await page.evaluate(cross),result);
      assert.match(await page.locator('#logbook').textContent(),/Beide Routen.*Goldschal/);
      await tap('#resume');
      assert.equal(await page.evaluate(()=>world.phase==='ready'&&world.clock===0&&
        !world.p.parcel&&world.dips===0&&document.getElementById('panel').hidden),true);
      assert.deepEqual(errors,[]);
      await page.reload();
      assert.equal(await page.evaluate(()=>deliveries.every(d=>d===null)),true);
      await tap('#cycle');
      assert.ok(await page.evaluate(()=>world.cycle&&!world.high&&!document.getElementById('level').hidden));
      assert.ok(await page.evaluate(()=>{
        for(let i=0;i<540;i++)advance();
        return world.tide>.9&&document.getElementById('levelText').textContent==='Wasser ↓';
      }));
      assert.deepEqual(await page.evaluate(cross),result);
      assert.match(await page.locator('#logbook').textContent(),/Wechsel-Bestzeit/);
      assert.ok(await page.evaluate(()=>deliveries[2]&&!bothTides()&&!deliveries[0]&&!deliveries[1]));
      await tap('#race');
      assert.ok(await page.evaluate(()=>world.cycle&&world.opponent===deliveries[2]));
      await tap('#restart');
      const repeat=await page.evaluate(cross);
      assert.match(repeat.result,/^Ziel · /);
      assert.ok(await page.evaluate(()=>world.line.start.t===world.opponent.line.start.t));
      assert.deepEqual({...repeat,result:result.result},result);
      await tap('#other');
      assert.ok(await page.evaluate(()=>!world.cycle&&world.high&&!world.opponent&&document.getElementById('level').hidden));
      assert.deepEqual(errors,[]);
      console.log(engine,width+'x'+height,'Wechsel + shadow PASS');
      console.log(engine,width+'x'+height,high?'Flut → Ebbe':'Ebbe → Flut','PASS');
      await page.close();
    }
    await checkMix(browser);
    const perf=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    await perf.addInitScript(clock);
    await perf.goto(url+'?perf=1');
    assert.equal(await perf.locator('#perf').isVisible(),true);
    assert.ok(await perf.evaluate(()=>{
      perfReset(true);
      for(let i=0;i<=60;i++)perfSample(i*17,true);
      const value=document.getElementById('perf').textContent;
      perfSample(2000,false);perfSample(9000,true);perfSample(9050,true);
      return value==='59 FPS · max 17.0 ms · >33 ms 0'&&perfElapsed===50&&perfSlow===1;
    }));
    assert.equal(await perf.locator('#perf').evaluate(el=>getComputedStyle(el).pointerEvents),'none');
    await perf.close();
    if(engine==='chromium'&&process.env.GITHUB_HEAD_REF==='prototype/gezeitenbruch-mobile'&&
       process.env.GITHUB_REPOSITORY?.toLowerCase()==='sircollinsxi/thetwokings')await preview(browser);
  }finally{await browser.close()}
}
run().catch(err=>{console.error(err);process.exitCode=1});
