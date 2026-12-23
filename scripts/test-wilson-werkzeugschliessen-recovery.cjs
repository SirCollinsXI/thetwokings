'use strict';
// Local fixtures or a deployed origin. Simulated touch is not a real phone test.
const assert = require('node:assert/strict');
const { readFileSync, existsSync } = require('node:fs');
const { join } = require('node:path');
const engine = process.argv[2] || 'chromium';
const remote = process.argv[3];
const origin = new URL(remote || 'https://recovery.invalid').origin;
const root = join(__dirname, '../wilson-lernlabor');
const lab = '/wilson-lernlabor/';
const m01 = lab + 'werkzeugschliessen';
const night = lab + 'nachtschicht';
const version = readFileSync(join(root, 'werkzeugschliessen.html'),'utf8').match(/panel\.css\?v=([\w.-]+)/)[1];
const languages = ['de','en','zh'];
const old = {
  'ttk-wilson-im-mission-v1': JSON.stringify({version:1,phase:'explore',language:'de',selected:'hopper',explored:['hopper'],elapsedMs:4567}),
  'ttk.m01.reference.v1': JSON.stringify({version:1,settings:{tool:'guide',scenario:'clean',start:0,force:40,speed:40,timeout:500,variant:2}})
};
const labels = {
  night:['Zur Nachtschicht','Back to night shift','返回夜班'],
  lab:['Zum Lernlabor','Back to lab','返回学习实验室'],
  retry:['Neu laden','Retry','重试']
};

async function fromDisk(route) {
  const u = new URL(route.request().url());
  if (u.origin !== origin || !u.pathname.startsWith(lab)) return route.abort();
  const file = u.pathname.slice(lab.length).replace(/^(nachtschicht|werkzeugschliessen)$/, '$1.html');
  if (!/^(?:ttk-schliessen\/)?[\w.-]+\.(?:html|css|js|svg|webp)$/.test(file)) return route.abort();
  const path = join(root, file);
  return existsSync(path) ? route.fulfill({path}) : route.abort();
}
async function context(browser, lang, width, theme) {
  const preference = theme === 'dark' ? 'light' : 'dark';
  const ctx=await browser.newContext({
    viewport:{width,height:width===320?640:width===390?844:800},
    hasTouch:width<700,isMobile:width<700,colorScheme:preference,
    serviceWorkers:'block',reducedMotion:'reduce',
    storageState:{cookies:[],origins:[{origin,localStorage:Object.entries({...old,'ttk-home-theme':theme}).map(([name,value])=>({name,value}))}]}
  });
  const page=await ctx.newPage();
  page.setDefaultTimeout(20000);
  if (!remote) await page.route('**/*',fromDisk);
  return {ctx,page};
}
async function intercept(page, missing) {
  const file=missing==='mixed'?'model.js':missing==='mixed-panel'?'panel.js':missing;
  let active=true, hits=0;
  await page.route('**/ttk-schliessen/'+file+'?*',async route=>{
    if(!active)return route.fallback();
    hits++;
    if(!missing.startsWith('mixed')) return route.abort();
    // Deliberately use the checked-in fixture for a mismatched release.
    // The remaining assets are loaded from the actual deployment in remote mode.
    const source=readFileSync(join(root,'ttk-schliessen',file),'utf8');
    const body=missing==='mixed-panel'
      ? source.replace(/const release = '[^']+';/, "document.getElementById('returnLab').href='./?lang='+lang+'#lab/cycle/close'; const release = 'older';")
      : source.replace(/release:'[^']+'/, "release:'older'");
    assert.notEqual(body, source,'simulate a mismatched release');
    return route.fulfill({contentType:'application/javascript',body});
  });
  return {unblock(){active=false},hits:()=>hits};
}
const click = (page, selector, width) => width<700?page.locator(selector).tap():page.locator(selector).press('Enter');
async function fallback(page,lang,theme,expected,nightCase) {
  const i=languages.indexOf(lang);
  await page.waitForLoadState('load');
  assert.equal(await page.locator('body').getAttribute('data-release'),version);
  assert.ok(await page.locator('#loading').isVisible());
  assert.ok(!(await page.locator('main').isVisible()),'do not show incomplete controls');
  assert.equal(await page.locator('#returnLab').evaluate(a=>a.href),origin+expected);
  assert.equal(await page.locator('#returnLab').innerText(),labels[nightCase?'night':'lab'][i]);
  assert.equal(await page.locator('#retry').innerText(),labels.retry[i]);
  assert.equal(await page.locator('#loading p[lang]:visible').count(),1+(await page.locator('#updateNote').isVisible()?1:0));
  assert.equal(await page.locator('html').getAttribute('lang'),lang==='zh'?'zh-Hans':lang);
  assert.equal(await page.locator('html').getAttribute('data-theme'),theme);
  assert.equal(await page.locator('#loading').evaluate(e=>getComputedStyle(e).backgroundColor),theme==='light'?'rgb(237, 241, 238)':'rgb(16, 43, 50)');
  assert.ok(await page.locator('#returnLab').evaluate(a=>{let b=a.getBoundingClientRect();return b.height>=44&&a.contains(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2))}));
}
async function preserved(page) {
  assert.deepEqual(await page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),Object.keys(old)),old);
}
async function guest(browser,lang,width,theme,missing,preview, retry) {
  const {ctx,page}=await context(browser,lang,width,theme);
  try {
    const fault=await intercept(page,missing);
    const destination=night+'?lang='+lang+(preview?'&from=homepage-preview':'')+'#fall-2';
    await page.goto(origin+destination,{waitUntil:'domcontentloaded'});
    await page.locator('body[data-step=solved]').waitFor();
    await click(page,'#probe',width);
    await page.locator('#loading').waitFor();
    await fallback(page,lang,theme,destination,true);
    assert.ok(fault.hits()>0,missing);
    if(missing.startsWith('mixed'))assert.ok(await page.locator('#updateNote').isVisible());
    await preserved(page);
    if(retry){
      fault.unblock();
      await click(page,'#retry',width);
      await page.locator('body[data-ready=true]').waitFor();
      await click(page,'#back',width);
    }else await click(page,'#returnLab',width);
    await page.locator('body[data-step=solved]').waitFor();
    assert.equal(page.url(),origin+destination);
    assert.equal(await page.locator('#challenge').isVisible(),true);
    await preserved(page);
    console.log(engine,'PASS',lang,width,theme,missing,preview?'preview entry':'home entry',retry?'retry':'return');
  } finally {await ctx.close();}
}
async function other(browser) {
  for(const query of ['lang=en&mode=probe','lang=zh&mode=probe&from=https://example.invalid','lang=en&mode=paper&from=nachtschicht','lang=zh&mode=probe&embed=1&from=nachtschicht']){
    const lang=new URLSearchParams(query).get('lang');
    const {ctx,page}=await context(browser,lang,390,'light');
    try{
      await intercept(page,'panel.js');
      await page.goto(origin+m01+'?'+query,{waitUntil:'load'});
      await fallback(page,lang,'light',lab+'?lang='+lang+'#lab/cycle/close',false);
      await preserved(page);
      console.log(engine,'PASS ordinary return',query);
    }finally{await ctx.close();}
  }
  // An actual nested closure dialog must close even if the module itself is absent.
  const {ctx,page}=await context(browser,'zh',390,'dark');
  try{
    await intercept(page,'panel.js');
    if(remote){
      // Exercise the real lab dialog on a deployed site.
      await page.goto(origin+lab+'?lang=zh#lab/cycle/close',{waitUntil:'domcontentloaded'});
      await page.locator('#closure-study-link').tap();
    }else{
      // Match the actual responsive lab dialog's viewport and iframe geometry.
      await page.route(origin+'/recovery-test-parent',r=>r.fulfill({contentType:'text/html',
        body:'<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><dialog open style="box-sizing:border-box;width:98vw;height:96dvh;padding:0;display:flex;flex-direction:column;overflow:hidden"><button id="dialog-close" onclick="document.body.dataset.closed=\'yes\';document.getElementById(\'closure-frame\').remove()">Close</button><div style="flex:1;min-height:0;overflow:hidden"><iframe id="closure-frame" style="display:block;width:100%;height:100%;border:0" src="'+m01+'?lang=zh&amp;embed=1&amp;mode=probe&amp;from=nachtschicht"></iframe></div></dialog>'}));
      await page.goto(origin+'/recovery-test-parent',{waitUntil:'load'});
    }
    const frame=page.frameLocator('#closure-frame');
    await frame.locator('#returnLab').filter({hasText:labels.lab[2]}).waitFor();
    assert.equal(await frame.locator('#returnLab').innerText(),labels.lab[2]);
    assert.ok(await frame.locator('#returnLab').evaluate(a=>{let b=a.getBoundingClientRect();return b.height>=44&&a.contains(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2))}),'iframe return is hit-testable');
    await frame.locator('#returnLab').tap();
    if(remote){
      await page.locator('#app-dialog').waitFor({state:'hidden'});
      await page.locator('#closure-study-link').waitFor();
      assert.equal(page.url(),origin+lab+'?lang=zh#lab/cycle/close');
      assert.equal(await page.evaluate(()=>localStorage.getItem('ttk.m01.reference.v1')),old['ttk.m01.reference.v1']);
    }else{
      await page.locator('body[data-closed=yes]').waitFor({state:'attached'});
      await preserved(page);
    }
    assert.equal(await page.locator('#closure-frame').count(),0);
    console.log(engine,'PASS embedded recovery close');
  }finally{await ctx.close();}
}
(async()=>{
  const browser=await require('playwright-core')[engine].launch({headless:true});
  try{
    const cases=languages.flatMap(lang=>[390,1280].flatMap(width=>['light','dark'].map(theme=>({lang,width,theme}))));
    const faults=['model.js','panel.js','words.js','panel.css','mixed'];
    for(let i=0;i<cases.length;i++){
      const c=cases[i];
      await guest(browser,c.lang,c.width,c.theme,faults[i%faults.length],i%2===1,i===4);
    }
    await guest(browser,'en',320,'dark','panel.js',false,false);
    await guest(browser,'zh',390,'light','mixed-panel',true,false);
    await other(browser);
    console.log(engine,'PASS 19 recovery cases');
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
