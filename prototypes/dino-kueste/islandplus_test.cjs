'use strict';
// Exercise the real nursery, studbook, herd and storage in fresh mobile contexts.
// Only the WebGL loader is stubbed here. browser.cjs runs the rendered scene.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const root=(process.env.BASE_URL||'http://127.0.0.1:8080').replace(/\/+$/,'');
const url=(root.endsWith('/dino-kueste')?root:root+'/prototypes/dino-kueste')+'/?lang=';
const key='ttk.coast.lastEgg.v1';
const portrait={width:353,height:585},landscape={width:844,height:390};
const fixture={hatches:10,herd:{v:1,seed:20261219,log:[0,0,0,0,0,[1,2,0],0,0,0,[6,5,0]],mount:10}};

async function layout(page,step){
 const errors=await page.locator('#nursery[open]').evaluate(dialog=>{
   const problems=[];
   const pane=dialog.querySelector('.n-content');
   for(const node of dialog.querySelectorAll('.n-panel,.n-heading,.n-identity,.n-tabs,.n-tabs button,.n-content,.n-roster,.n-parents,.n-plan,#nurseryResults,#bookForecast')){
     if(node.clientWidth&&node.scrollWidth>node.clientWidth+1)problems.push([node.id||node.className,node.scrollWidth,node.clientWidth]);
   }
   if(pane.clientHeight<44)problems.push(['panel too short',pane.clientHeight]);
   if(pane.scrollHeight>pane.clientHeight+1){
     const y=pane.scrollTop;
     pane.scrollTop=pane.scrollHeight;
     if(!['auto','scroll'].includes(getComputedStyle(pane).overflowY)||pane.scrollTop<1)problems.push('unreachable panel content');
     pane.scrollTop=y;
   }
   return problems;
 });
 assert.deepEqual(errors,[],step+' '+JSON.stringify(page.viewportSize())+' '+JSON.stringify(errors));
}

async function test(page,lang,wide){
 const errors=[];
 page.setDefaultTimeout(7500);
 page.on('pageerror',err=>errors.push(err.message));
 await page.route(/\/das-wehr\/engine-[^/]+\.js/,route=>route.fulfill({contentType:'application/javascript',body:''}));
 await page.route(/\/boot\.js/,route=>route.fulfill({contentType:'application/javascript',body:'Saddle3D.booted()'}));
 const el=id=>page.locator('#nursery'+id);
 const tap=id=>el(id).tap();
 const choose=(id,value)=>el(id).selectOption(value);
 const group=()=>page.evaluate(()=>JSON.parse(Saddle3D.islandData));
 const state=()=>page.evaluate(k=>{
   const {herd,hatches}=JSON.parse(localStorage.getItem(k));
   return {log:herd.log,seed:herd.seed,mount:herd.mount,pair:herd.pair||[],hatches,egg:JSON.parse(Saddle3D.eggData)};
 },key);
 const members=()=>page.locator('[id^="nurseryMember"]:visible').evaluateAll(nodes=>
   nodes.map(node=>node.id.match(/^nurseryMember(\d+)$/)).filter(Boolean).map(m=>Number(m[1])));
 const open=async()=>{await page.locator('#island').tap();await tap('Profile')};
 await page.goto(url+lang);
 await page.evaluate(([k,save])=>{
   localStorage.setItem(k,JSON.stringify(save));
   localStorage.setItem('ttk.coast.records.v1.'+save.herd.seed,JSON.stringify([
     {id:10,track:'beach',mode:'assisted',seconds:41.57},
     {id:6,track:'jungle',mode:'free-pro',seconds:38.62}
   ]));
   localStorage.setItem('ttk.coast.sound.v1',JSON.stringify({enabled:false}));
 },[key,fixture]);
 await page.reload();
 const before=await state();
 await open();
 assert.equal(await el('Name').textContent(),'Kivi');
 assert.match(await page.textContent('.n-sex'),/^♀ /);
 assert.match(await el('Select').locator('option[value="5"]').textContent(),/^♂ Liko/);
 await el('Results').waitFor();
 const results=await el('Results').innerText();
 assert.match(results,/41[.,]57/);
 assert.doesNotMatch(results,/38[.,]62/,'Seya’s time belongs to Seya');
 assert.equal((await group())[0].award,true);
 await layout(page,lang+' profile');
 const initial=(await group()).map(d=>d.id);
 await tap('Family');
 const changed=(await group()).map(d=>d.id);
 assert.deepEqual([initial,changed].sort((a,b)=>a.length-b.length),[[10],[10,6,5]]);
 await tap('Family');
 assert.deepEqual((await group()).map(d=>d.id),initial);
 if(await page.evaluate(()=>!!window.CoastSound?.previewVoice)){
   await tap('Voice');
   await page.locator('#nursery .i-toast:not(:empty)').waitFor();
 }
 assert.equal(await el('Favorite').getAttribute('aria-pressed'),'false');
 await tap('Favorite');
 assert.equal(await el('Favorite').getAttribute('aria-pressed'),'true');
 // Use the keyboard-accessible separator; touches on the divider must not
 // navigate to another animal as they would on the old swipe surface.
 const split=el('Split');
 assert.equal(await split.getAttribute('role'),'separator');
 const oriented=wide=>page.locator('#nurserySplit[aria-orientation="'+(wide?'vertical':'horizontal')+'"]').waitFor();
 await oriented(wide);
 const view=page.locator('#nursery .n-view');
 const dimension=wide?'width':'height';
 const original=(await view.boundingBox())[dimension];
 await split.press(wide?'ArrowLeft':'ArrowUp');
 await page.waitForFunction(([axis,old])=>Math.abs(document.querySelector('#nursery .n-view').getBoundingClientRect()[axis]-old)>1,[dimension,original]);
 assert.equal(await el('Name').textContent(),'Kivi');
 await layout(page,lang+' split');
 await page.setViewportSize(wide?portrait:landscape);
 await oriented(!wide);
 await layout(page,lang+' rotated');
 await page.setViewportSize(wide?landscape:portrait);
 await oriented(wide);
 await tap('Herd');
 await layout(page,lang+' herd');
 await tap('ListNext');
 assert.deepEqual(await members(),[0],'last page should contain Mira');
 await tap('ListPrev');
 await choose('Filter','m');
 assert.deepEqual(await members(),[5,4,3,1]);
 assert.match(await el('Member5').textContent(),/^♂ Liko/);
 await choose('Filter','f');
 assert.deepEqual(await members(),[10,9,8,7,6,2,0]);
 await choose('Filter','all');
 await choose('Sort','stamina');
 assert.equal((await members())[0],5,'Liko has the strongest stamina');
 await el('Search').fill('seyA');
 await el('Member6').waitFor();
 assert.deepEqual(await members(),[6]);
 await tap('Member6');
 assert.equal(await el('Name').textContent(),'Seya');
 if(!await el('Search').isVisible())await tap('Herd');
 await el('Search').fill('');
 await choose('Filter','stars');
 assert.deepEqual(await members(),[10]);
 await tap('Member10');
 await tap('Breed');
 const candidates=()=>el('ParentsB').locator('option').evaluateAll(options=>options.map(o=>[o.value,o.textContent[0]]));
 assert.match(await el('ParentsA').locator('option[value="6"]').textContent(),/^♀ Seya/);
 await choose('ParentsA','1');
 assert.deepEqual(await candidates(),[['0','♀'],['2','♀'],['7','♀']]);
 await choose('ParentsB','2');
 await layout(page,lang+' founders');
 await choose('ParentsA','6');
 assert.deepEqual(await candidates(),[['3','♂'],['4','♂'],['5','♂']]);
 assert.match(await el('ParentsB').inputValue(),/^[345]$/);
 await choose('ParentsB','3');
 await choose('Aim','stamina');
 if(await el('Recommendation').isEnabled())await tap('Recommendation');
 assert.equal(await el('ParentsB').inputValue(),'5','Seya × Liko maximizes expected stamina');
 assert.equal(await el('Name').textContent(),'♀ Seya × ♂ Liko');
 assert.match(await el('Recommendation').textContent(),/^♂ Liko/);
 const pair=await group();
 assert.deepEqual(pair.map(d=>d.id),[6,5]);
 assert.equal(pair[0].duo,true);
 await page.locator('#bookForecast').waitFor();
 await layout(page,lang+' prediction');
 if(lang==='de')await page.screenshot({path:'coast-pair-'+(wide?'landscape':'portrait')+'.jpg'});
 assert.deepEqual(await state(),before,'recommendation must not commit a mating or replace the egg');
 await tap('Close');await page.reload();await open();
 assert.equal(await el('Favorite').getAttribute('aria-pressed'),'true','favorite survives reload');
 assert.deepEqual(await state(),before);
 // A pre-update reservation survives browsing. Newly selectable pairs follow
 // the current rules. Only explicit confirmation may change the next egg.
 if(!wide&&lang==='de'){
   await tap('Close');
   await page.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[key,{...fixture,herd:{...fixture.herd,pair:[0,2]}}]);
   await page.reload();await open();await tap('Breed');
   assert.deepEqual((await state()).egg.parents,[0,2]);
   await page.locator('.n-plan .n-legacy').waitFor();
   await choose('ParentsA','0');
   assert.deepEqual(await candidates(),[['1','♂'],['3','♂'],['4','♂'],['5','♂']]);
   await tap('Close');await page.reload();
   assert.deepEqual((await state()).egg.parents,[0,2]);
   await open();await tap('Breed');await tap('Wild');
   assert.deepEqual((await state()).egg.parents,[]);
   assert.equal(await page.locator('.n-plan .n-legacy').count(),0);
   // Seya's only mature male is her own father. No suggestion or stale
   // forecast should remain when the second dropdown has no eligible mate.
   await tap('Close');
   await page.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[key,
     {hatches:9,herd:{v:1,seed:20261219,log:fixture.herd.log.slice(0,9),sexes:'fmffffffff'}}]);
   await page.reload();await open();await tap('Breed');await choose('ParentsA','6');
   assert(await el('ParentsB').isDisabled());
   assert(await el('Pair').isDisabled());
   assert(await el('Recommendation').isHidden());
   assert(await page.locator('#bookForecast').isHidden());
   assert.match(await page.textContent('.n-empty'),/verwandt/);
   await choose('ParentsA','1');
   assert(await el('ParentsB').isEnabled());
   assert(await el('Pair').isEnabled());
   assert(await page.locator('#bookForecast').isVisible());
 }
 assert.deepEqual(errors,[]);
 console.log('PASS COAST island controls, family, favorite, roster, recommendation',lang,page.viewportSize());
}

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
 try{
   for(const lang of ['de','en','zh'])for(const wide of [false,true]){
     const page=await browser.newPage({viewport:wide?landscape:portrait,isMobile:true,hasTouch:true});
     try{await test(page,lang,wide)}finally{await page.close()}
   }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
