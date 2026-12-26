'use strict';
// Local origin intercepted by Playwright. No live leaderboard writes.
// node board.cjs chromium|webkit [Franken.html]
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const engine=process.argv[2]||'chromium';
const file=process.argv[3]||path.join(__dirname,'Franken.html');
const url='https://vfr.test/Franken.html?enter=legacy&lang=';
function drive(mode){
 muted=true;
 for(let i=0;i<80;i++)update(step);
 if(vfrMotion.elapsed!==0)throw Error('idle counted');
 for(let i=0;i<14000&&phase==='ride';i++){
  keys.clear();
  const cue=rideTarget(),bend=cue.distance<=cue.lift;
  if(mode==='fast'){
   if(cue.distance<135)keys.add(cue.dir<0?'left':'right');
   keys.add(cue.distance<=(158*158-(cue.limit-5)**2)/262?'brake':'gas');
  }else if(bend){keys.add(cue.dir<0?'left':'right')}
  else keys.add('gas');
  update(step);
  if(i%100===0){draw();live()}
 }
 if(phase!=='pass'||clean!==6)throw Error('bad ride');
 const tape=localStorage.getItem('gb.vfr.run.v1'),v=replayVFR(tape);
 return {tape,steps:vfrMotion.elapsed,clean,v,summary:$('caption').textContent}
}
async function check(){
 const browser=await require('playwright-core')[engine].launch({headless:true});
 try{
  const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:320,height:568}});
  const errors=[],calls=[];p.setDefaultTimeout(4500);
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  let run=null,me=null,key=null,winner=null,bad=false;
  await p.route('**/*',async r=>{
   const req=r.request(),u=new URL(req.url());
   if(u.pathname==='/reise.js')return r.fulfill({path:path.join(__dirname,'reise.js'),contentType:'application/javascript'});
   if(u.pathname==='/Franken.html')return r.fulfill({path:file,contentType:'text/html'});
   if(u.pathname!=='/api/gezeitenbruch-vfr')return r.abort();
   const verb=req.method();calls.push(verb);assert.equal(u.searchParams.get('v'),'1');
   const json=data=>r.fulfill({json:data});
   if(verb==='POST'){
    const b=req.postDataJSON();assert.equal(b.tape,run.tape);assert.equal(b.consent,true);assert.match(b.key,/^[a-f0-9-]{36}$/);
    key=b.key;me={id:'mine',alias:b.alias,steps:run.steps,clean:6,rank:7};return json({status:'saved'})
   }
   if(verb==='DELETE'){
    assert.equal(req.postDataJSON().key,key);key=me=null;return json({status:'removed'})
   }
   if(key)assert.equal(req.headers()['x-gb-key'],key);
   if(u.searchParams.has('ghost'))return json({id:u.searchParams.get('ghost'),alias:'Gold Tiger',steps:winner.steps,clean:6,tape:bad?'41':winner.tape});
   const rows=winner?Array.from({length:6},(_,i)=>({id:'r'+i,alias:'Gold Tiger',steps:winner.steps,rank:1,clean:6})):[];
   if(me)rows.push(me);
   return json({rows,total:rows.length,me,next:me?rows[5]:null})
  });
  await p.addInitScript(()=>{window.requestAnimationFrame=()=>1;sessionStorage.setItem('gb.pipe.v1','family')});
  await p.goto(url+'de');assert.equal(await p.isVisible('#vfrBoard'),false);assert.equal(calls.length,0);
  await p.evaluate(()=>{for(const k of ['done','key'])localStorage.setItem('WernerMuehlen02.'+k,'1')});
  await p.goto(url+'en');await p.waitForSelector('#vfrReload:enabled');
  assert.match(await p.textContent('#vfrHeading'),/World/);
  await p.click('#vfrSolo');winner=await p.evaluate(drive,'fast');
  assert.equal(winner.v.steps,winner.steps);
  await p.evaluate(()=>{localStorage.removeItem('gb.vfr.run.v1');location.reload()});
  await p.waitForSelector('#vfrBoardLink');await p.evaluate(()=>vfrLeague.open());await p.waitForSelector('#vfrReload:enabled');await p.click('#vfrSolo');
  run=await p.evaluate(drive,'normal');assert.equal(run.steps,run.v.steps);assert.ok(run.steps>winner.steps);
  assert.equal(await p.evaluate(()=>roadRecord.finish),winner.steps);
  await p.click('#vfrBoardResult');await p.waitForSelector('#vfrList .vfrRow');
  assert.equal(await p.locator('#vfrList [data-ghost]').count(),5);
  await p.click('#vfrShareTitle');await p.click('#vfrSubmit');assert.ok(!calls.includes('POST'));
  await p.locator('#vfrAccept').check();await p.click('#vfrSubmit');await p.waitForSelector('#vfrMe [data-ghost]');
  assert.equal(await p.locator('#vfrMe [data-ghost]').getAttribute('data-ghost'),'r5');
  for(const [w,h,l] of [[320,568,'de'],[568,320,'en'],[844,390,'zh']]){
   await p.setViewportSize({width:w,height:h});await p.goto(url+l);await p.waitForSelector('#vfrMe [data-ghost]');
   assert.ok(await p.evaluate(()=>$('vfrBoard').scrollWidth<=$('vfrBoard').clientWidth));
   if(process.env.VFR_SHOTS)await p.screenshot({path:path.join(process.env.VFR_SHOTS,engine+'-'+w+'.png')})
  }
  bad=true;await p.click('#vfrMe [data-ghost]');await p.waitForSelector('#vfrReload:enabled');
  assert.ok(await p.isVisible('#vfrBoard'));bad=false;
  await p.click('#vfrMe [data-ghost]');await p.waitForSelector('#drive');
  const data=await p.evaluate(()=>{
   muted=true;keys.add('gas');
   for(let i=0;i<995;i++){if(i===780){keys.clear();keys.add('right')}update(step)}
   draw();live();
   const h={n:vfrLeague.rider.alias,gap:vfrLeague.delta(),hud:$('roadDiff').textContent};
   const pixels=()=>new Uint32Array(g.getImageData(0,0,384,216).data.buffer);
   const before=pixels(),source=vfrLeague.rider;
   vfrLeague.begin(null);draw();const after=pixels();
   h.changed=before.reduce((n,x,i)=>n+(x!==after[i]),0);
   vfrLeague.begin(source);draw();return h
  });
  assert.equal(data.n,'Gold Tiger');assert.ok(data.hud.length>1&&data.gap>0);assert.ok(data.changed>30,'Missing ghost rider');
  if(process.env.VFR_SHOTS)await p.screenshot({path:path.join(process.env.VFR_SHOTS,engine+'-ghost.png')});
  await p.evaluate(()=>{pauseIt(true);pauseIt(false);restart();if(!vfrLeague.rider)throw Error('ghost lost')});
  const challenge=await p.evaluate(drive,'normal');assert.ok(challenge.summary.includes('Gold Tiger'));
  await p.click('#vfrBoardResult');await p.click('#vfrRemove');await p.click('#vfrCancel');assert.ok(!calls.includes('DELETE'));
  await p.click('#vfrRemove');await p.click('#vfrDelete');await p.waitForSelector('#vfrAccount',{state:'hidden'});
  assert.equal(await p.evaluate(()=>localStorage.getItem('gb.vfr.profile.v1')),null);
  await p.click('#vfrLocal');await p.waitForSelector('#drive');
  assert.equal(await p.evaluate(()=>vfrLeague.rider.finish),run.steps);
  await p.evaluate(()=>{pauseIt(true);skipRide()});
  assert.equal(await p.evaluate(()=>localStorage.getItem('gb.vfr.run.v1')),run.tape);
  assert.equal(calls.filter(v=>v==='POST').length,1);assert.equal(calls.filter(v=>v==='DELETE').length,1);assert.deepEqual(errors,[]);
  console.log(engine,'PASS VFR gated board, saved local ghost, opt-in, top 5, nearest, invalid tape, race, restart, delta, delete, skip, PB unchanged, DE/EN/ZH',run.steps,winner.steps)
 }finally{await browser.close()}
}
if(require.main===module)check().catch(e=>{console.error(e);process.exitCode=1});
module.exports=check;
