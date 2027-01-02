'use strict';
// Actual homepage-shell interruption path. "local" overlays only the two
// changed Nachtschicht assets onto the current public shell.
// node scripts/test-wilson-nachtschicht-checkpoint.cjs chromium <origin|local>
const assert = require('node:assert/strict');
const {join} = require('node:path');
const engine = process.argv[2] || 'chromium';
const target = process.argv[3] || 'https://thetwokings.de';
const local = target === 'local';
const origin = new URL(local ? 'https://thetwokings.de' : target).origin;
const old = {
  'ttk-wilson-im-mission-v1': JSON.stringify({version:1,phase:'explore',language:'de',selected:'hopper',explored:['hopper'],elapsedMs:4567}),
  'ttk.m01.reference.v1': JSON.stringify({version:1,settings:{tool:'guide',scenario:'clean',start:0,force:40,speed:40,timeout:500,variant:2}})
};
async function journey(browser,lang,width,theme) {
  const touch = width < 700;
  const ctx=await browser.newContext({
    viewport:{width,height:touch?844:800},hasTouch:touch,isMobile:touch,
    reducedMotion:'reduce',colorScheme:theme==='dark'?'light':'dark',
    storageState:{cookies:[],origins:[{origin,localStorage:Object.entries({...old,'ttk-home-theme':theme}).map(([name,value])=>({name,value}))}]}
  });
  const page=await ctx.newPage();
  page.setDefaultTimeout(30000);
  const errors=[];
  page.on('pageerror', e=>errors.push(e.message));
  if(local)await page.route(/\/wilson-lernlabor\/nachtschicht(?:\.html|\.js)?(?:\?|$)/,route=>{
    const f=new URL(route.request().url()).pathname.split('/').pop();
    return route.fulfill({path:join(__dirname,'../wilson-lernlabor',f==='nachtschicht'?'nachtschicht.html':f)});
  });
  const frame=page.frameLocator('#ttk-page-frame'), el=s=>frame.locator(s);
  const click=async selector=>{
    await page.waitForTimeout(425);
    if(touch)await el(selector).tap();else await el(selector).press('Enter');
  };
  const loaded=()=>page.locator('#ttk-page-loading').waitFor({state:'hidden'});
  const step=async value=>{await el('body[data-step='+value+']').waitFor();await loaded();};
  const checkOuter=async hash=>{
    await page.waitForFunction(h=>{
      const view=new URL(location.href).searchParams.get('view');
      return view && new URL(view,location.origin).pathname==='/wilson-lernlabor/nachtschicht'
        && new URL(view,location.origin).hash===h;
    },hash);
    assert.equal(await el('html').getAttribute('data-theme'),theme);
    assert.equal((await el('html').getAttribute('lang')).split('-')[0],lang);
  };
  const preserved=async()=>{
    assert.deepEqual(await page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),Object.keys(old)),old);
    assert.equal(await page.evaluate(()=>localStorage.getItem('ttk-home-theme')),theme);
  };
  try{
    await page.goto(origin+'/?lang='+lang,{waitUntil:'domcontentloaded'});
    await el('.ring-start').waitFor(); await loaded();
    await click('.ring-start'); await step('intro');
    for(const id of ['follow','cycle','skip','case','lost','radio'])await click('#'+id);
    await step('case'); await checkOuter('');
    const depth=await page.evaluate(()=>history.length);
    await click('#stop'); await step('solved'); await checkOuter('#fall-2');
    assert.equal(await page.evaluate(()=>history.length),depth,'checkpoint must not add Back step to shell');
    await preserved();
    // Reload the outer shell, not just the child frame.
    await page.reload({waitUntil:'domcontentloaded'});
    await step('solved'); await checkOuter('#fall-2'); await preserved();
    await click('#probe'); await el('#paperProbe').waitFor(); await loaded();
    await click('#paperProbe');
    assert.equal(await el('#paperProbe').getAttribute('aria-pressed'),'true');
    await click('#back'); await step('solved'); await checkOuter('#fall-2');
    await click('#challenge'); await step('read');
    await click('#traceA'); await step('reveal');
    await click('#finish'); await step('solved'); await checkOuter('#fall-2');
    await click('#again'); await step('intro'); await checkOuter('');
    await page.reload({waitUntil:'domcontentloaded'});
    await step('intro'); await checkOuter(''); await preserved();
    await click('#back'); await el('.ring-start').waitFor(); await loaded();
    assert.deepEqual(errors,[]);
    console.log('PASS shell checkpoint, reload, M01, challenge, intentional restart, home',lang,width,theme);
  }finally{await ctx.close();}
}
(async()=>{
  const browser=await require('playwright-core')[engine].launch({headless:true});
  try{
    const cases=process.argv[4] ? [[process.argv[4],Number(process.argv[5]),process.argv[6]]] : [['de',390,'dark'],['en',1280,'light'],['zh',390,'light']];
    for(const c of cases)await journey(browser,...c);
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
