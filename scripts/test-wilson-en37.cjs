// Run from the repository root with a local static server on port 8765.
// Browser engines are simulations; this is not physical iPhone acceptance.
const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');
const origin = process.env.WILSON_ORIGIN || 'http://127.0.0.1:8765';
const engine = process.env.ENGINE || 'chromium';
const base = origin.replace(/\/$/, '') + '/wilson-lernlabor/';
const langs = ['de','en','zh'];
const labels = {de:'EN 37 · Interaktives Düsenlabor',en:'EN 37 · Interactive nozzle lab',zh:'EN 37 · 交互式喷嘴实验室'};
(async()=>{
  const browser = await ({chromium,webkit}[engine]).launch({headless:true});
  try {
    for(const mobile of [false,true])for(const lang of langs){
      const ctx = await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1366,height:900},hasTouch:mobile,isMobile:mobile,reducedMotion:mobile?'reduce':'no-preference'});
      try {
        const page=await ctx.newPage();const errors=[];
        page.on('pageerror',e=>errors.push(String(e)));
        await page.goto(base+'?lang='+lang+'#lab/explore/nozzle');
        const launch=page.locator('#nozzle-en37');
        await launch.waitFor({state:'visible'});
        assert.equal(await launch.textContent(),labels[lang]);
        assert.equal(await launch.getAttribute('target'),'_blank');
        assert.equal(await launch.getAttribute('rel'),'noopener noreferrer');
        assert.equal(new URL(await launch.getAttribute('href'),base).searchParams.get('lang'),lang);
        const startUrl=page.url();
        const popupPromise=page.waitForEvent('popup');
        if(mobile)await launch.tap();else {await launch.focus();await page.keyboard.press('Enter');}
        const lab=await popupPromise;lab.on('pageerror',e=>errors.push(String(e)));
        await lab.waitForLoadState('domcontentloaded');
        assert.equal(await lab.locator('#lang').inputValue(),lang);
        assert.equal(await lab.locator('#threshold').textContent(),'50 bar');
        assert.equal(await lab.locator('#state').getAttribute('data-state'),'closed');
        assert.equal(await lab.locator('#returnNav').isVisible(),true);
        const inject=lab.locator('[data-p="180"]');
        if(mobile)await inject.tap();else await inject.click();
        assert.equal(await lab.locator('#state').getAttribute('data-state'),'max');
        assert.equal(await lab.locator('#springDrawing .flow').count(),3);
        assert.equal(await lab.locator('#openDrawing .flow').count(),1);
        assert.equal(await lab.locator('#springDrawing .flow').first().evaluate(el=>getComputedStyle(el).animationName),mobile?'none':'flow');
        await lab.locator('[data-p="25"]').click();
        assert.equal(await lab.locator('#state').getAttribute('data-state'),'closed');
        assert.equal(await lab.locator('#springDrawing .flow').count(),0);
        assert.equal(await lab.locator('#openDrawing .flow').count(),1);
        const next=langs[(langs.indexOf(lang)+1)%3];
        await lab.locator('#lang').selectOption(next);
        assert.equal(await lab.locator('#pressure').inputValue(),'25');
        const back=new URL(await lab.locator('#backToLab').getAttribute('href'),lab.url());
        assert.equal(back.searchParams.get('lang'),next);
        assert.equal(back.hash,'#lab/explore/nozzle');
        assert.equal(await lab.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
        assert.equal(page.url(),startUrl);
        await lab.locator('#backToLab').click();
        await lab.locator('#nozzle-en37').waitFor({state:'visible'});
        assert.equal(await lab.locator('#nozzle-en37').textContent(),labels[next]);
        assert.equal(page.url(),startUrl);
        await lab.close();
        await page.locator('#nozzle-detail').click();
        const dialogLink=page.locator('#dialog-content a[href*="en37-labor.html"]');
        await dialogLink.waitFor({state:'visible'});
        assert.equal(await dialogLink.textContent(),labels[lang]);
        assert.equal(new URL(await dialogLink.getAttribute('href'),base).searchParams.get('lang'),lang);
        assert.deepEqual(errors,[]);
        console.log('PASS',engine,mobile?'touch/reduced motion':'desktop/normal motion',lang);
      }finally{await ctx.close();}
    }
    const ctx=await browser.newContext();const page=await ctx.newPage();
    await page.goto(base+'en37-labor.html?lang=invalid');
    assert.equal(await page.locator('#lang').inputValue(),'de');
    assert.equal(await page.locator('#returnNav').isVisible(),false);
    const count=await page.evaluate(()=>{let n=0;for(let p=0;p<=250;p++)for(let f=40;f<=240;f+=10)for(let k=50;k<=200;k+=10){const m=solve(p,f,k);if(m.x<0||m.x>1.6||Math.abs(m.fp+m.seat-m.fs-m.stop)>1e-8||m.seat<0||m.stop<0||((p<=m.threshold)!==(m.x===0)))throw new Error(JSON.stringify(m));n++;}return n;});
    assert.equal(count,84336);console.log('PASS',engine,count,'force states');
    await ctx.close();
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
