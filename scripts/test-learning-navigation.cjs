/* First-click test through the actual TTK shell. No answers or public submissions. */
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright-core');

const input = process.argv[2] || 'https://thetwokings.de';
const local = input === 'local';
const base = local ? 'https://thetwokings.de' : input.replace(/\/$/, '');
const root = path.resolve(__dirname, '..');
const cases = ['de','en','zh'].flatMap(lang => [390,1280].flatMap(width => ['light','dark'].map(theme => ({lang,width,theme}))));
cases.push({lang:'en',width:320,theme:'dark'}, {lang:'de',width:390,theme:'light',blocked:true});

async function visit(browser, {lang,width,theme,blocked}) {
  const touch = width < 700;
  const page = await browser.newPage({viewport:{width,height:width===320?640:touch?844:800},isMobile:touch,hasTouch:touch,colorScheme:theme});
  page.setDefaultTimeout(45000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  try {
    if (local) {
      const files = {'/':'index.html','/homepage-preview':'homepage-preview.html','/kings.css':'kings.css','/kings.js':'kings.js','/homepage-preview.js':'homepage-preview.js'};
      await page.route(url => !!files[url.pathname], r => r.fulfill({path:path.join(root,files[new URL(r.request().url()).pathname])}));
    }
    if (blocked) await page.route('**/kings.js?*',r=>r.abort());
    await page.goto(base+'/?lang='+lang,{waitUntil:'domcontentloaded'});
    let frame = page.frameLocator('#ttk-page-frame');
    const el = s => frame.locator(s);
    const ready = blocked?'#navigation':'#navigation.nav-ready';
    await el(ready).waitFor();
    await page.locator('#ttk-page-loading').waitFor({state:'hidden'});
    await el('html').evaluate(async n=>{await n.ownerDocument.fonts.ready});
    const nav = el('#navigation');
    const fit = await nav.evaluate(n=>{
      const d=n.ownerDocument;
      const rect=n.getBoundingClientRect();
      const links=Array.from(n.querySelectorAll(':scope > a, :scope > details > summary'));
      return {order:links.slice(0,2).map(x=>x.dataset.copy),
        fit:links.slice(0,2).every(a=>{let b=a.getBoundingClientRect();return b.height>=44&&b.left>=rect.left-1&&b.right<=rect.right+1&&a.contains(d.elementFromPoint(b.left+b.width/2,b.top+b.height/2))}),
        allFit:links.every(a=>a.getBoundingClientRect().right<=rect.right+1),
        overflow:d.documentElement.scrollWidth>d.defaultView.innerWidth+1};
    });
    assert.deepEqual(fit.order,['labNav','pictureNav']);
    assert.equal(fit.fit,true,JSON.stringify(fit));
    if(!blocked){assert.equal(fit.allFit,true,JSON.stringify(fit));assert.equal(fit.overflow,false)}
    const lab = el('#navigation > [data-copy="labNav"]');
    assert.equal(new URL(await lab.getAttribute('href')).pathname,'/wilson-lernlabor/');
    const picture = el('#navigation > [data-copy="pictureNav"]');
    const card = el('#lernen .project-link');
    for(const node of [picture,card]){
      const url = new URL(await node.getAttribute('href'));
      assert.match(url.pathname,/^\/wilson-input(?:\.html)?$/);
      assert.equal(url.searchParams.get('lang'),lang);
    }
    if(!blocked){
      const summary=el('.nav-more summary');
      if(touch)await summary.tap();else await summary.press('Enter');
      await el('#navigation details[open] [data-link-language="home-only"]').waitFor();
      if(touch)await summary.tap();else {await summary.press('Escape');assert(await summary.evaluate(n=>n.ownerDocument.activeElement===n))}
      await el('.nav-more:not([open])').waitFor();
    }
    if(touch)await picture.tap();else await picture.press('Enter');
    await el('#typed:not([disabled])').waitFor();
    assert.equal(await el('#lang').inputValue(),lang);
    await page.locator('#ttk-page-loading').waitFor({state:'hidden'});
    if(touch)await el('#back').tap();else await el('#back').press('Enter');
    await el('#moulding-lab').waitFor();
    await el('.wilson-challenge-link').waitFor();
    if(width===390 && theme==='dark' && !blocked){
      await page.goto(base+'/?lang='+lang,{waitUntil:'domcontentloaded'});
      await el('#navigation.nav-ready').waitFor();
      await page.locator('#ttk-page-loading').waitFor({state:'hidden'});
      await lab.tap();
      await el('#mission-panel').waitFor();
      await el('[data-lang="'+lang+'"][aria-pressed="true"]').waitFor();
      assert.equal(await el('#machine-canvas').count(),1);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS',lang,width,theme,blocked?'menu script unavailable':'direct picture exercise and full learning hub');
  } finally {await page.close();}
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME});
  try { for(let i=0;i<cases.length;i+=3) await Promise.all(cases.slice(i,i+3).map(c=>visit(browser,c))); }
  finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
