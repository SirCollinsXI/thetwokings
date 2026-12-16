const assert=require('node:assert/strict');
const {chromium,webkit,devices}=require('playwright');
const {mkdirSync}=require('node:fs');
const {join}=require('node:path');
const origin=process.env.JARVIS_URL||'http://127.0.0.1:8765';
const out=process.env.JARVIS_SCREENSHOTS||'jarvis-screenshots';
mkdirSync(out,{recursive:true});
async function pageFor(browser,options){const page=await browser.newPage(options);await page.addInitScript(()=>{try{sessionStorage.setItem('ttk.music.autostart','off')}catch(_){}});return page}
async function run(browser,engine,options){
 const page=await pageFor(browser,options);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const url=new URL('/jarvis-academy/?lang=de',origin);
 assert.equal((await page.goto(url.href)).status(),200);
 await page.waitForFunction(()=>['webgl','failed'].includes(document.documentElement.dataset.renderer));
 const renderer=await page.locator('html').getAttribute('data-renderer');
 console.log(engine+' renderer='+renderer+' (browser simulation, not physical hardware)');
 if(engine==='chromium')assert.equal(renderer,'webgl','Chromium must render the actual scene');
 await page.waitForTimeout(500);
 await page.screenshot({path:join(out,engine+'-opening.png'),fullPage:true});
 assert.equal(await page.locator('#parts button').count(),13);
 assert.equal(await page.locator('#taskTitle').innerText(),'Schwarzer Bildschirm');
 // Use stable component/action IDs; never rely on translated labels or randomized positions.
 await page.locator('[data-part="display"]').click();
 await page.locator('[data-action="board"]').click();assert.equal(await page.locator('#nextCase').count(),0);
 await page.locator('[data-action="gpu"]').click();assert.ok(await page.locator('#nextCase').isVisible());
 await page.locator('#nextCase').click();
 await page.locator('[data-part="ram"]').click();await page.locator('#prepare').click();
 await page.locator('[data-action="a2"]').click();await page.locator('#nextCase').click();
 await page.locator('[data-part="fans"]').click();await page.locator('#prepare').click();
 await page.locator('[data-action="front"]').click();assert.match(await page.locator('#score').innerText(),/3 \/ 3/);
 await page.locator('#inspect').click();await page.locator('[data-part="gpu"]').click();
 if(renderer==='webgl'){await page.locator('#explode').click();assert.equal(await page.locator('#explode').getAttribute('aria-pressed'),'true');await page.locator('#panel').click();assert.equal(await page.locator('#explode').getAttribute('aria-pressed'),'false');await page.locator('#panel').click();await page.locator('#focus').click();await page.locator('#resetView').click();await page.screenshot({path:join(out,engine+'-inspection.png'),fullPage:true});}
 for(const l of ['en','zh','de']){await page.locator('#lang').selectOption(l);assert.equal(await page.locator('html').getAttribute('lang'),l==='zh'?'zh-Hans':l);assert.equal(new URL(page.url()).searchParams.get('lang'),l);assert.ok((await page.locator('#taskTitle').innerText()).length>4)}
 await page.locator('#vocabulary').click();
 const id=await page.locator('#parts button[aria-pressed="true"]').getAttribute('data-part');
 const w=await page.evaluate(async id=>(await import('/jarvis-academy/data.mjs')).words[id],id);
 await page.locator('#singular').fill('das Falsch');await page.locator('#plural').fill('die Falschen');await page.locator('#wordForm button[type=submit]').click();assert.equal(await page.locator('#nextWord').count(),0);
 await page.locator('#singular').fill(w[0]);await page.locator('#plural').fill(w[1]);await page.locator('#wordForm button[type=submit]').click();assert.ok(await page.locator('#nextWord').isVisible());
 assert.match(await page.locator('#score').innerText(),/0 \/ 13/);
 await page.locator('#nextWord').click();await page.locator('#reveal').click();assert.ok(await page.locator('#nextWord').isVisible());
 await page.screenshot({path:join(out,engine+'-vocabulary.png'),fullPage:true});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+2),false,'No horizontal overflow');
 assert.deepEqual(errors,[],'Academy page errors');
 await page.close();
}
async function links(browser){
 const page=await pageFor(browser,{viewport:{width:1366,height:900}});
 await page.goto(new URL('/?lang=en',origin).href);
 const launch=page.locator('#jarvis-academy-spotlight [data-copy="jarvisLaunch"]');
 await launch.waitFor();assert.equal(await launch.innerText(),'Start 3D training');
 assert.equal(new URL(await launch.getAttribute('href'),page.url()).searchParams.get('lang'),'en');
 assert.equal(await page.locator('.jarvis-preview iframe').count(),0,'No automatic 3D loading');
 await page.locator('.jarvis-preview summary').click();await page.locator('.jarvis-preview iframe').waitFor();
 await page.frameLocator('.jarvis-preview iframe').locator('html[data-renderer="webgl"]').waitFor({timeout:30000});
 await page.screenshot({path:join(out,'homepage-jarvis.png'),fullPage:false});
 await page.locator('.jarvis-preview summary').click();await page.locator('.jarvis-preview iframe').waitFor({state:'detached'});
 await page.goto(new URL('/wilson.html',origin).href);
 await page.locator('#ui').selectOption('zh');const vocab=page.locator('#jarvis-vocab');
 await vocab.waitFor();const link=new URL(await vocab.getAttribute('href'),page.url());
 assert.equal(link.searchParams.get('lang'),'zh');assert.equal(link.searchParams.get('mode'),'vocabulary');
 await page.goto(link.href);assert.equal(await page.locator('#vocabulary').getAttribute('aria-pressed'),'true');
 await page.close();
}
(async()=>{
 const chrome=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{await run(chrome,'chromium',{viewport:{width:1366,height:900}});await links(chrome)}finally{await chrome.close()}
 const safari=await webkit.launch({headless:true});
 try{await run(safari,'webkit',{...devices['iPhone 13']})}finally{await safari.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
