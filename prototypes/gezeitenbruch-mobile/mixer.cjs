'use strict';
// Exercise tab-local choice and shared mix, including the native audio graph if the codec is available.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const platform=process.argv[2]||'chromium';
async function test(){
 const b=await require('playwright-core')[platform].launch({headless:true});
 try{
  const page=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.setDefaultTimeout(7500);
  await page.addInitScript(()=>{window.requestAnimationFrame=()=>1});
  await page.route('**/*',r=>{
   const name=new URL(r.request().url()).pathname.slice(1);
   if(name==='reise.js')return r.fulfill({path:path.join(__dirname,'reise.js'),contentType:'application/javascript'});
   if(!['Franken','Gezeitenbruch'].includes(name))return r.abort();
   return r.fulfill({contentType:'text/html; charset=utf-8',body:fs.readFileSync(path.join(__dirname,name+'.html'))})
  });
  const base='https://post.test/',tap=id=>page.locator('#'+id).tap();
  await page.goto(base+'Gezeitenbruch?menu=1&lang=en');
  assert.match(await page.locator('#ageTitle').innerText(),/18/);
  await tap('adult');
  assert.ok(await page.evaluate(()=>cherryPipe()&&!$('ageGate').open));
  await page.evaluate(()=>{
   localStorage.setItem('gb.mix.v1',JSON.stringify({volume:.62,muted:false,sfx:{level:.91,enabled:true},music:{level:.25,enabled:false},click:false}));
   localStorage.setItem('WernerMuehlen02.key','1');
  });
  await page.goto(base+'Franken?lang=zh');await page.evaluate(()=>ride());
  assert.ok(await page.evaluate(()=>cherryPipe()&&!$('ageGate').open&&phase==='ride'&&scoreLevel()===0&&fxLevel()===.62*.91));
  await tap('audio');
  assert.ok(await page.evaluate(()=>mix.open&&!engine&&$('mixTitle').innerText==='声音'));
  await tap('musicToggle');await tap('sfxToggle');
  await page.evaluate(()=>{
   $('musicVolume').value=41;$('musicVolume').dispatchEvent(new Event('input'));
   const t=vfrMotion.elapsed;keys.add('gas');update(step);if(vfrMotion.elapsed!==t)throw Error('mix time')
  });
  await tap('done');
  assert.ok(await page.evaluate(()=>!engine&&!mix.open&&scoreLevel()===.62*.41&&!fxLevel()&&filmVolume()===0));
  await page.setViewportSize({width:568,height:320});
  await tap('audio');await tap('sfxToggle');await tap('mute');
  assert.ok(await page.evaluate(()=>!scoreLevel()&&!fxLevel()&&!filmVolume()));
  await tap('mute');await tap('done');
  await page.waitForFunction(()=>!AC||engine!==null,null,{polling:100});
  const result=await page.evaluate(async()=>{
   if(!AC)return 'Web Audio unavailable';
   await prepareMotor();
   const n=engine?.loops.length;
   if(motorBank&&n!==6)throw Error('Incomplete motor mix');
   if(!fxBus||!musicBus||fxBus===musicBus||filmVolume()!==.62*.91)throw Error('channel routing');
   pauseIt(true);if(engine)throw Error('motor during pause');
   pauseIt(false);if(!engine)throw Error('motor failed to resume');
   return [AC.state,n,!!loopSource,trackFailed]
  });
  await page.goto(base+'Gezeitenbruch?menu=1&lang=de');
  assert.ok(await page.evaluate(()=>!$('ageGate').open&&cherryPipe()&&$('musicVolume').value==='41'&&$('sfxVolume').value==='91'&&$('volume').value==='62'&&!$('timeClick').checked&&
   !/cherry|adult|pipe|gb\.pipe/i.test(JSON.stringify(postCard.snapshot()))));
  await page.evaluate(()=>sessionStorage.clear());
  await page.reload();await tap('family');
  assert.ok(await page.evaluate(()=>!cherryPipe()&&!$('ageGate').open));
  assert.deepEqual(errors,[]);
  console.log(platform,'PASS mixer, gate, ride, pause, separate levels and tab-only choice',result)
 }finally{await b.close()}
}
module.exports=test;
if(require.main===module)test().catch(err=>{console.error(err);process.exitCode=1});
