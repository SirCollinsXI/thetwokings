'use strict';
// Real dialog, storage and birth logic in an isolated touch context. Substitute
// the engine only here. browser.cjs exercises the actual WebGL build separately.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const root=(process.env.BASE_URL||'http://127.0.0.1:8080').replace(/\/+$/,'');
const url=(root.endsWith('/dino-kueste')?root:root+'/prototypes/dino-kueste')+'/?lang=';
const key='ttk.coast.lastEgg.v1';
const portrait={width:353,height:585},landscape={width:844,height:390};
const fixture={v:1,seed:20261219,log:[0,0,0,0,0,[1,2,0],0,0,0,[6,5,0]],mount:10};

async function checkLayout(page){
 const overflow=await page.locator('#nursery[open]').evaluate(dialog=>{
   const bad=[];
   for(const node of dialog.querySelectorAll('.n-panel,.n-tabs,.n-tabs button,.n-content,.b-tree,#bookValues,#bookForecast')){
     if(node.clientWidth&&node.scrollWidth>node.clientWidth+1)bad.push([node.id||node.className,node.scrollWidth,node.clientWidth]);
   }
   const pane=dialog.querySelector('.n-content');
   if(pane.clientHeight<44)bad.push(['content too short',pane.clientHeight]);
   if(pane.scrollHeight>pane.clientHeight+1){
     const initial=pane.scrollTop;
     pane.scrollTop=pane.scrollHeight;
     if(!['auto','scroll'].includes(getComputedStyle(pane).overflowY)||pane.scrollTop<1)bad.push(['cannot scroll']);
     pane.scrollTop=initial;
   }
   return bad;
 });
 assert.deepEqual(overflow,[],JSON.stringify(page.viewportSize())+' panel overflow or unreachable content '+JSON.stringify(overflow));
}

async function test(page){
 const errors=[];
 page.setDefaultTimeout(9000);
 page.on('pageerror',err=>errors.push(err.message));
 await page.route(/\/das-wehr\/engine-[^/]+\.js/,r=>r.fulfill({contentType:'application/javascript',body:''}));
 await page.route(/\/boot\.js/,r=>r.fulfill({contentType:'application/javascript',body:"location.hash==='#offline'?Saddle3D.bookOnly():Saddle3D.booted()"}));
 const tap=id=>page.locator('#'+id).tap();
 const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
 const egg=()=>page.evaluate(()=>JSON.parse(Saddle3D.eggData));
 const family=()=>page.evaluate(()=>JSON.parse(Saddle3D.islandData));
 const open=async()=>{await tap('island');await tap('nurseryBook')};
 const kivi=async(lang)=>{
   await page.locator('.b-tree #bookNode6').waitFor();
   const text=await page.locator('#nursery').innerText();
   const grandparents={de:['Saphir','Bernstein'],en:['Sapphire','Amber'],zh:['蓝宝石','琥珀']};
   for(const word of ['Kivi','Seya','Liko','83','58',...grandparents[lang]])assert(text.includes(word),lang+' missing '+word);
   assert.match(await page.textContent('.b-tree #bookNode6 b'),/^♀ Seya/);
   assert.match(await page.textContent('.b-tree #bookNode5 b'),/^♂ Liko/);
   await page.locator('#bookValues').waitFor();
   await checkLayout(page);
 };
 // The example can be explored on a completely new device.
 await page.goto(url+'de');
 const empty=await save(),wild=await egg();
 await open();await tap('bookDemo');await kivi('de');
 await tap('bookNode6');await tap('bookBack');await kivi('de');
 await tap('bookOwn');await tap('nurseryClose');
 assert.equal(await page.textContent('#population'),'1');
 assert.deepEqual(await save(),empty);
 assert.deepEqual(await egg(),wild);

 // Replaying the demo over an existing game must preserve even the pending egg.
 const original={hatches:10,trust:72,memory:2,herd:{...fixture,mount:3,pin:1,pair:[6,3]}};
 await page.evaluate(([k,p])=>{
   localStorage.setItem(k,JSON.stringify(p));
   localStorage.setItem('ttk.coast.sound.v1',JSON.stringify({enabled:false}));
 },[key,original]);
 for(const lang of ['de','en','zh']){
   await page.goto(url+lang+'&buch=kivi');
   await kivi(lang);
   if(lang==='de')await page.screenshot({path:'coast-book-portrait.jpg',quality:90});
   await page.setViewportSize(landscape);await kivi(lang);
   if(lang==='de')await page.screenshot({path:'coast-book-landscape.jpg',quality:90});
   await tap('bookOwn');await tap('nurseryClose');
   assert.deepEqual(await save(),original);
   assert.deepEqual((await egg()).parents,[6,3]);
   await page.setViewportSize(portrait);
 }
 // Start a real pairing from scratch. Kivi's parents are Seya and Liko.
 await page.evaluate(([k,herd])=>localStorage.setItem(k,JSON.stringify({hatches:10,herd})),[key,fixture]);
 await page.goto(url+'de');await open();await kivi('de');
 const [child,seya,liko]=await family();
 assert.deepEqual([child.name,child.generation,child.stamina,child.balance,child.parents],['Kivi',3,83,58,[6,5]]);
 assert.deepEqual([seya.name,liko.name],['Seya','Liko']);
 await tap('bookNode6');
 assert.deepEqual((await family()).slice(0,3).map(d=>d.name),['Seya','Saphir','Bernstein']);
 await tap('bookBack');assert.deepEqual((await family())[0],child);
 await tap('nurseryBreed');
 await page.selectOption('#nurseryParentsA','6');
 const eligible=await page.locator('#nurseryParentsB option').evaluateAll(options=>options.map(o=>o.value));
 assert(!eligible.includes('1')&&!eligible.includes('2')&&!eligible.includes('10'));
 await page.selectOption('#nurseryParentsB','3');
 await page.locator('#bookForecast').waitFor();
 assert.match(await page.innerText('#bookForecast'),/\d/);
 await checkLayout(page);
 await tap('nurseryPair');await tap('nurseryClose');
 const next=await egg();
 assert.deepEqual([next.parents,next.generation,next.name],[[6,3],3,'Mari']);
 await page.reload();assert.deepEqual(await egg(),next);
 await tap('go');
 await page.evaluate(()=>{
   Saddle3D.logRide('QUJD','',true,41.5);
   for(let i=0;i<2;i++)Saddle3D.showRide(200,0,99,1,0,0,0,0,true,41.5,0,0,1,100,true,
      'hatched','happy',100,96,0,'',0,'',0,0,false);
 });
 assert.deepEqual((await save()).herd.log,[...fixture.log,[6,3,0]]);
 await tap('baby');await page.reload();
 assert.deepEqual(await page.evaluate(()=>JSON.parse(Saddle3D.mountData)),next);
 await open();
 assert.deepEqual((await family())[0],next);
 const tree=await page.innerText('.b-tree');
 for(const name of ['Seya','Kami','Saphir','Bernstein'])assert(tree.includes(name),name);
 await checkLayout(page);
 // The browser may have another tab with a newer birth. Never overwrite it.
 const newer=await save();
 newer.hatches++;
 newer.herd.log.push(0);
 await page.evaluate(([k,record])=>localStorage.setItem(k,JSON.stringify(record)),[key,newer]);
 await tap('nurseryBreed');
 await page.selectOption('#nurseryParentsA','6');
 await page.selectOption('#nurseryParentsB','5');
 await tap('nurseryPair');
 await page.waitForSelector('#newerHerd[open]');
 assert.deepEqual(await save(),newer);
 await tap('loadHerd');
 await page.waitForFunction(()=>window.Saddle3D?.hatches===12);
 assert.deepEqual(await save(),newer);
 // A migrated founder must not change after a refresh without WebGL.
 await page.evaluate(k=>localStorage.setItem(k,JSON.stringify({hatches:5,genes:1,trust:72})),key);
 await page.goto(url+'de&buch=herde#offline');
 await page.waitForSelector('#nurseryBook',{state:'attached'});
 const founders=await family();
 const migrated=await save();
 assert.equal(migrated.trust,72);
 assert.equal(migrated.herd.log.length,5);
 await page.reload();
 await page.waitForSelector('#bookValues');
 assert.deepEqual(await family(),founders);
 assert.deepEqual(await save(),migrated);
 assert.deepEqual(errors,[]);
 console.log('PASS COAST book • DE EN ZH • example isolation, touch, rotation, ancestry, pairing, birth, mount, reload');
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
 try{
   const page=await browser.newPage({viewport:portrait,isMobile:true,hasTouch:true});
   try{await test(page)}catch(err){
     await page.screenshot({path:'coast-book-failure.jpg',quality:90}).catch(()=>{});
     throw err;
   }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
