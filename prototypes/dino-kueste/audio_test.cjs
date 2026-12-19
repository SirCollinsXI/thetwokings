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
      constructor(){super();window.testContext=this}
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
    document.querySelector('#start').onclick=()=>ShoreSound.enable();
  });
  assert.equal(await page.evaluate(()=>window.testContext),undefined);
  assert.deepEqual(requested,[]);
  await page.tap('#start');
  await page.waitForFunction(()=>window.testContext?.state==='running');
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
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('PASS COAST audio',offline?'procedural fallback':'13 local MP3s',report.events.length,'scheduled voices');
}
(async()=>{
  const launch=process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{};
  const browser=await chromium.launch(launch);
  try{for(const offline of [false,true])await exercise(browser,offline)}
  finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
