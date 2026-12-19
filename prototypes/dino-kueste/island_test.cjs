'use strict';
// Exercise the browser save boundary with the real profile, HUD and dialogs.
// Only substitute the engine, delivering the same gate/end events as Godot.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const root=(process.env.BASE_URL||'http://127.0.0.1:8080').replace(/\/+$/,'');
const url=root+'/prototypes/dino-kueste/';
async function test(browser){
 const page=await browser.newPage({viewport:{width:353,height:585},isMobile:true,hasTouch:true});
 page.setDefaultTimeout(7500);
 const errors=[];
 page.on('pageerror',err=>errors.push(err.message));
 await page.route(/\/das-wehr\/engine-[^/]+\.js/,r=>r.fulfill({contentType:'application/javascript',body:''}));
 await page.route(/\/boot\.js/,r=>r.fulfill({contentType:'application/javascript',body:'Saddle3D.booted()'}));
 const tap=id=>page.locator('#'+id).tap();
 const key='ttk.coast.lastEgg.v1';
 const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
 const egg=()=>page.evaluate(()=>JSON.parse(Saddle3D.eggData));
 const finish=(hits,lost=false)=>page.evaluate(([hits,lost])=>{
   const game=Saddle3D;
   game.gates(hits,5,-1,0,0);
   game.logRide(lost?'':'QUJD','',true,41.5,!lost&&!game.retry);
   for(let n=0;n<2;n++)game.showRide(200,0,99,1,0,0,0,0,true,41.5,0,0,1,lost?0:100,true,
     lost?'lost':'hatched','happy',100,96,0,'',0,'',0,0,false);
 },[hits,lost]);
 await page.goto(url+'?lang=de');
 assert.equal(await page.textContent('#population'),'1');
 await tap('music');
 await tap('island');
 assert.equal(await page.evaluate(()=>Saddle3D.onIsland),true);
 await tap('nurseryBreed');
 assert.equal(await page.locator('#nurseryPair').count(),0);
 await page.keyboard.press('Escape');
 await page.waitForFunction(()=>!Saddle3D.onIsland);
 await tap('go');
 await finish(0);
 assert.equal((await save()).hatches,1);
 await tap('baby');
 assert.equal(await page.evaluate(()=>JSON.parse(Saddle3D.mountData).name),'Saphir');
 assert.deepEqual(await page.evaluate(()=>JSON.parse(Saddle3D.caravanData).map(d=>d.name)),['Mira']);
 await finish(0);
 assert.equal(await page.textContent('#population'),'3');
 await page.evaluate(k=>localStorage.setItem(k,JSON.stringify({hatches:7,genes:2,
   trust:92,memory:2,sapphire:87,amber:78,quality:1,runs:{'1a':{time:44,path:'QUJD'}}})),key);
 await page.reload();
 const first=await egg();
 assert.equal(await page.textContent('#population'),'8');
 await page.reload();
 assert.deepEqual(await egg(),first);
 await tap('island');
 await page.selectOption('#nurserySelect','0');
 await tap('nurseryHerd');await tap('nurseryPin');await tap('nurseryAll');
 assert.deepEqual(await page.evaluate(()=>JSON.parse(Saddle3D.caravanData).map(d=>d.id)),[0]);
 await tap('nurseryAll');await tap('nurseryBreed');
 await page.selectOption('#nurseryParentsA','1');await page.selectOption('#nurseryParentsB','2');
 await tap('nurseryPair');await tap('nurseryClose');
 const child=await egg();
 assert.deepEqual(child.parents,[1,2]);assert.equal(child.generation,2);
 const state=await save();
 assert.deepEqual([state.hatches,state.genes,state.trust,state.memory,state.sapphire,state.amber,state.runs['1a'].time],[7,2,92,2,87,78,44]);
 await tap('volcano');await tap('challenge');await tap('go');
 // The real game reports a reason, independent of the next station.
 const gate=(cue,flash=0,lane=0,target=.62,route=2)=>page.evaluate(([cue,flash,lane,target,route])=>{
   const g=Saddle3D; g.route=route;
   g.gates(flash>0?1:0,flash?1:0,flash?27:4,lane,flash,cue,target);
   g.showRide(18,5,20,1,0,0,0,0,false,32,0,0,1,100,true,'ride','curious',100,70,0,'',0,'',0,0,false);
   const get=id=>document.getElementById(id);
   return [get('hint').textContent,get('gateScore').dataset.flash,get('gateTarget').hidden,
     !!get('jump').dataset.prompt,!!get('burst').dataset.prompt];
 },[cue,flash,lane,target,route]);
 assert.deepEqual(await gate('speed'),['Sprint halten!','',false,false,true]);
 const stick=await page.locator('#stick').boundingBox(),mark=await page.locator('#gateTarget').boundingBox();
 assert(Math.abs(mark.x+mark.width/2-stick.x-stick.width*(.5+.32*(.11+.89*.62)))<1,'diamond marks input position');
 await page.touchscreen.tap(mark.x+mark.width/2,mark.y+mark.height/2);
 assert(Math.abs(await page.evaluate(()=>Saddle3D.turn)-.62)<.05,'tap passes through the suggested lane');
 await page.screenshot({path:'coast-pro-sprint.jpg'});
 assert.deepEqual(await gate('speed',-1),['Spur ✓ · Zu langsam','action',true,false,false]);
 assert.deepEqual(await gate('jump',0,0,.2,1),['Jetzt springen!','',false,true,false]);
 assert.deepEqual(await gate('jump',-1,0,.2,1),['Spur ✓ · Sprung zu niedrig','action',true,false,false]);
 assert.deepEqual(await gate('aim',0,-1,-.8,0),['← Spur wechseln · 4 m','',false,false,false]);
 assert.deepEqual(await gate('right',-1),['Rechts vorbei','miss',true,false,false]);
 assert.deepEqual(await gate('left',-1),['Links vorbei','miss',true,false,false]);
 assert.deepEqual(await gate('hit',1),['✓ Treffer · 1/5','hit',true,false,false]);
 await page.evaluate(()=>{Saddle3D.assisted=false});
 assert.equal((await gate('speed'))[2],true,'no target in free mode');
 await page.evaluate(()=>{Saddle3D.assisted=true});
 await finish(1,true);
 assert.equal((await save()).hatches,7);
 await tap('retry');
 assert.deepEqual(await egg(),child);
 await finish(5);
 const won=await save();
 assert.equal(won.hatches,8);assert.equal(won.herd.reward,2);assert.deepEqual(won.herd.pair,[]);
 // The checkpoint still grants the egg and the reward, never a full-course time.
 assert.equal(won.runs['2ac'],undefined);
 assert.equal(won.runs['1a'].time,44);
 assert.deepEqual(await page.evaluate(()=>CoastRecords.forDino(0)),[]);
 await tap('baby');
 assert.deepEqual(await page.evaluate(()=>JSON.parse(Saddle3D.mountData)),child);
 assert.equal((await egg()).rarity,2);
 assert.equal(await page.evaluate(()=>JSON.parse(Saddle3D.caravanData).length),6);
 await page.reload();
 assert.equal((await egg()).rarity,2);
 await tap('island');
 await page.selectOption('#nurserySelect','8');
 assert.match(await page.textContent('#nursery'),/Eltern/);
 await tap('nurseryRide');
 assert.deepEqual(await page.evaluate(()=>[Saddle3D.mode,Saddle3D.onIsland,JSON.parse(Saddle3D.mountData).id]),[1,false,8]);
 await finish(0);
 assert.equal((await save()).herd.reward,0);
 assert.equal((await save()).hatches,9);
 assert.equal((await save()).runs['2ac'],undefined,'not enough gates');
 await tap('go');
 await finish(5);
 const full=await save();
 assert.equal(full.runs['2ac'].time,41.5,'fresh start, all five gates');
 assert.equal(full.runs['2ac'].path,'QUJD');
 assert.deepEqual(await page.evaluate(()=>CoastRecords.forDino(8)),[
   {id:8,track:'volcano',mode:'assisted-pro',seconds:41.5}
 ]);
 await page.reload();
 assert.equal((await save()).runs['2ac'].time,41.5);
 assert.equal(await page.evaluate(()=>CoastRecords.forDino(8)[0].seconds),41.5);
 assert.deepEqual(errors,[]);
 console.log('PASS COAST island, legacy profile, parents, companions, challenge, retry, single hatch, next egg and reload');
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
 try{await test(browser)}finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
