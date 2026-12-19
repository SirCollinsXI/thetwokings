'use strict';
// Exercise the real Web Audio decoder and scheduler without requesting
// external services, including a second run with all sample requests blocked.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path');
const origin='http://127.0.0.1:39761/';
async function exercise(browser,offline){
  const page=await browser.newPage({isMobile:true,hasTouch:true});
  page.setDefaultTimeout(7500);
  const errors=[],requested=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.route('**/*',route=>{
    const url=new URL(route.request().url()), name=path.posix.basename(url.pathname);
    if(url.href===origin)return route.fulfill({contentType:'text/html',body:'<button id="start">Ride</button>'});
    if(!/^((mira|kid|wood)[1-4]|ride)\.mp3$/.test(name))return route.abort();
    requested.push(name);
    if(offline)return route.abort();
    return route.fulfill({contentType:'audio/mpeg',path:path.join(__dirname,'audio',name)});
  });
  await page.goto(origin);
  await page.evaluate(()=>{
    const labels=new WeakMap(), original=window.fetch;
    window.records=[];
    window.active=0;
    window.contexts=window.resumes=0;
    window.fetch=async(...args)=>{
      const result=await original(...args), read=result.arrayBuffer.bind(result);
      result.arrayBuffer=async()=>{
        const bytes=await read();
        labels.set(bytes,args[0].split('/').pop().split('.')[0]);
        return bytes;
      };
      return result;
    };
    window.AudioContext=class extends window.AudioContext{
      constructor(){
        super();
        window.contexts++;
        window.testContext=this;
        // Inspect actual samples at the speakers, after every game fader.
        this.meter=this.createAnalyser();
        this.meter.fftSize=4096;
        this.meter.connect(this.destination);
      }
      get state(){return window.interrupted?'interrupted':super.state}
      resume(){window.resumes++;window.interrupted=false;return super.resume()}
      createGain(){
        const node=super.createGain(), connect=node.connect.bind(node);
        node.connect=(dest,...args)=>connect(dest===this.destination?this.meter:dest,...args);
        return node;
      }
      async decodeAudioData(bytes){
        const decoded=await super.decodeAudioData(bytes);
        labels.set(decoded,labels.get(bytes));
        return decoded;
      }
      createBufferSource(){
        const src=super.createBufferSource(), start=src.start.bind(src);
        src.start=(...args)=>{
          window.active++;
          src.addEventListener('ended',()=>window.active--,{once:true});
          records.push({id:labels.get(src.buffer)||Math.round(src.buffer.duration*1000),rate:src.playbackRate.value,loop:src.loop});
          start(...args);
        };
        return src;
      }
    };
  });
  await page.addScriptTag({path:path.join(__dirname,'sound.js')});
  await page.evaluate(()=>{
    window.frame=(s,opts={},act='',home=0)=>{
      const prev=records.length;
      ShoreSound.update(s,5,0,1,false,0,true,home?'arrival':'ride','',0,'',100,-1,.61,-1,1,1,'',0,false,act,1,0,home,0,opts);
      return records.slice(prev).map(r=>r.id);
    };
    frame(0);ShoreSound.knock();
    window.states=[];
    window.addEventListener('shoresoundstate',()=>states.push(ShoreSound.state));
    document.querySelector('#start').onclick=()=>ShoreSound.prime();
    window.peak=async(seconds=.24)=>{
      const {meter}=testContext, samples=new Float32Array(meter.fftSize);
      const end=testContext.currentTime+seconds, timeout=performance.now()+3000;
      let peak=0;
      while(testContext.currentTime<end){
        if(performance.now()>timeout)throw Error('audio clock stopped');
        await new Promise(resolve=>setTimeout(resolve,16));
        meter.getFloatTimeDomainData(samples);
        for(const v of samples)peak=Math.max(peak,Math.abs(v));
      }
      return peak;
    };
  });
  assert.equal(await page.evaluate(()=>{
    ShoreSound.setLevels({master:.84,music:.78,voices:.95,effects:.8,ambient:.69});
    ShoreSound.unlock();
    return ShoreSound.state;
  }),'idle');
  assert.equal(await page.evaluate(()=>window.testContext),undefined);
  assert.deepEqual(requested,[]);
  await page.tap('#start');
  await page.waitForFunction(()=>window.testContext?.state==='running');
  assert.equal(await page.evaluate(()=>records.length),0,'prime plays nothing');
  // Simulate resuming from the asynchronous device orientation prompt.
  await page.evaluate(()=>ShoreSound.enable());
  if(!offline)await page.waitForFunction(()=>ShoreSound.loaded.ride&&ShoreSound.loaded.wood===4&&
      ShoreSound.loaded.mira===4&&ShoreSound.loaded.kid===4);
  const report=await page.evaluate(()=>{
    frame(14,{route:2,streak:3});
    const warning=frame(126,{stress:.91,slip:.7,energy:12,near:1});
    frame(132,{egg:2},'check');
    frame(138,{egg:2},'sleep');
    frame(145,{egg:2},'wake');
    frame(158,{high:true},'wave');
    const hold=frame(158,{high:true},'wave');
    const count=records.length;
    ShoreSound.knock();ShoreSound.knock(true);
    const rhythm=records.slice(count);
    const ending=[];
    for(const t of [1,5.94,8,9,10.1,10.5,12.5,13.35,14.12,14.65,15.45,15.85])
      ending.push(...frame(200,{},'',t));
    const done=records.length;
    ShoreSound.stop();ShoreSound.stop();ShoreSound.knock();frame(74);
    return {warning,ending,hold,rhythm,done,events:records.slice(),loaded:ShoreSound.loaded};
  });
  assert.equal(report.done,report.events.length);
  assert.equal(report.ending.filter(x=>x===640).length,2,'two sneezes');
  assert(report.warning.includes(460),'strap');
  assert(report.warning.includes(880),'exhaustion');
  assert.equal(report.warning.filter(x=>x===230).length,2,'heart');
  assert(!report.hold.includes(140),'one high five');
  assert.equal(report.rhythm.length,2);
  assert(report.rhythm[1].rate>report.rhythm[0].rate);
  assert(report.events.every(r=>Number.isFinite(r.rate)&&r.rate>0));
  assert(report.events.some(r=>r.id===2280),'harmonic layer');
  if(!offline){
    assert.equal(requested.length,13);
    assert.equal(new Set(requested).size,13);
    assert(report.events.some(r=>r.id==='ride'&&r.loop));
    for(const family of ['kid','mira','wood']){
      const voices=report.events.filter(r=>String(r.id).startsWith(family));
      assert(voices.length>0,family);
      for(let i=1;i<voices.length;i++)assert.notEqual(voices[i].id,voices[i-1].id,'repeat '+family);
    }
  }else{
    assert(report.warning.includes(730),'procedural bridge');
    assert(report.ending.includes(340),'procedural hatchling');
    assert.equal(report.loaded.ride,false);
  }
  await page.waitForFunction(()=>active===0);
  // Preview while paused. A game frame or knock must not reactivate the ride.
  await page.evaluate(()=>{
    document.querySelector('#start').onclick=()=>ShoreSound.preview();
    records.length=0;
  });
  await page.tap('#start');
  await page.waitForFunction(()=>ShoreSound.state==='running');
  const test=await page.evaluate(async()=>{
    const n=records.length;
    frame(0);ShoreSound.knock();
    return {n,events:records.slice(),peak:await peak(.47)};
  });
  assert(test.peak>.001,'audible sound test');
  assert.equal(test.n,test.events.length,'test does not enable gameplay');
  assert(test.events.every(r=>!r.loop),'no preview loops');
  assert(test.events.some(r=>offline?r.id===340:String(r.id).startsWith('kid')));
  await page.waitForFunction(()=>active===0);

  // Isolate each fader on the same four-part sample. Let the previous
  // signal leave the analyser before starting the next measurement.
  const quiet={music:0,voices:0,effects:0,ambient:0};
  for(const name of ['master','all',...Object.keys(quiet)]){
    const levels=name==='master'?{master:0}:{master:1,...quiet};
    if(name in quiet)levels[name]=1;
    const peak=await page.evaluate(async({name,levels})=>{
      ShoreSound.stop();
      await window.peak(.16);
      ShoreSound.setLevels(levels);
      ShoreSound.preview();
      return window.peak(name==='voices'? .91:.22);
    },{name,levels});
    if(['master','all'].includes(name))assert.equal(peak,0,'mute '+name);
    else assert(peak>.001,'isolated '+name+' sample');
  }
  await page.evaluate(async()=>{
    ShoreSound.stop();
    await testContext.suspend();
    document.querySelector('#start').onclick=()=>ShoreSound.unlock();
  });
  await page.tap('#start');
  assert.equal(await page.evaluate(()=>ShoreSound.state),'suspended','muted gesture stays silent');
  await page.waitForFunction(()=>states.includes('suspended'));
  await page.evaluate(()=>{
    ShoreSound.setLevels({master:1,music:1,voices:1,effects:1,ambient:1});
    document.querySelector('#start').onclick=()=>ShoreSound.enable();
  });
  await page.tap('#start');
  await page.waitForFunction(()=>ShoreSound.state==='running');
  await page.waitForFunction(()=>states.at(-1)==='running');
  await page.evaluate(async()=>{
    frame(7);
    await testContext.suspend();
    document.querySelector('#start').onclick=()=>ShoreSound.unlock();
  });
  await page.tap('#start');
  await page.waitForFunction(()=>ShoreSound.state==='running');
  const resumes=await page.evaluate(()=>{window.interrupted=true;return window.resumes});
  assert.equal(await page.evaluate(()=>ShoreSound.state),'interrupted');
  await page.tap('#start');
  await page.tap('#start');
  assert.equal(await page.evaluate(()=>window.resumes),resumes+1,'resume once after interruption');
  assert.equal(await page.evaluate(()=>window.contexts),1,'reuse existing AudioContext');
  assert(await page.evaluate(()=>peak())>.001,'audible after resume');
  assert.equal(await page.evaluate(async()=>{
    ShoreSound.setLevels({master:0});
    frame(109);
    await peak(.17);
    return peak();
  }),0,'mute running score and effects');
  assert.equal(await page.evaluate(async()=>{
    ShoreSound.stop();ShoreSound.enable();frame(0);ShoreSound.knock();
    return peak();
  }),0,'muted across stop and enable');
  await page.evaluate(()=>ShoreSound.stop());
  await page.waitForFunction(()=>active===0);
  assert.equal(requested.length,13,'reuse audio bank');
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('PASS COAST audio',offline?'procedural fallback':'13 local MP3s',report.events.length,'scheduled voices, PCM, mixer, preview, resume');
}
(async()=>{
  const launch=process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{};
  const browser=await chromium.launch(launch);
  try{for(const offline of [false,true])await exercise(browser,offline)}
  finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
