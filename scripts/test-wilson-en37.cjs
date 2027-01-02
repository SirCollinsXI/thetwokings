// Run from the repository root with a local static server on port 8765.
// Browser engines are simulations; this is not physical iPhone acceptance.
const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');
const origin = process.env.WILSON_ORIGIN || 'http://127.0.0.1:8765';
const engine = process.env.ENGINE || 'chromium';
const base = origin.replace(/\/$/, '') + '/wilson-lernlabor/';
const langs = ['de','en','zh'];
const labels = {de:'EN 37 · Interaktives Düsenlabor',en:'EN 37 · Interactive nozzle lab',zh:'EN 37 · 交互式喷嘴实验室'};
async function checkWidth(page, stage, station = false) {
  const layout = await page.evaluate(station => {
    const doc = document.documentElement;
    const width = Math.min(doc.clientWidth, innerWidth);
    const issues = [];
    if (doc.scrollWidth > width || document.body.scrollWidth > width) {
      issues.push({width, document:doc.scrollWidth, body:document.body.scrollWidth});
      for (const el of document.querySelectorAll('body *')) {
        const box = el.getBoundingClientRect();
        if (box.right > width + 0.5 && !el.closest('#parts-list')) {
          issues.push([el.id || el.className || el.tagName, box.left, box.right]);
          if (issues.length >= 12) break;
        }
      }
    }
    if (station) {
      for (const id of ['nozzle-inspector','nozzle-en37','material-study-link']) {
        const el = document.getElementById(id);
        const box = el.getBoundingClientRect();
        // The mobile scene column uses display: contents and has no box.
        let container = el.parentElement;
        while (getComputedStyle(container).display === 'contents') container = container.parentElement;
        const parent = container.getBoundingClientRect();
        if (box.width === 0 || box.left < 0 || box.right > width + 0.5 ||
            box.left < parent.left - 0.5 || box.right > parent.right + 0.5 || el.scrollWidth > el.clientWidth) {
          issues.push([id, box.left, box.right, parent.right, el.scrollWidth, el.clientWidth]);
        }
      }
    }
    return issues;
  }, station);
  assert.deepEqual(layout, [], stage + ' – overflow: ' + JSON.stringify(layout));
}
(async()=>{
  const browser = await ({chromium,webkit}[engine]).launch({headless:true});
  try {
    for(const theme of ['dark','light'])for(const mobile of [true,false])for(const lang of langs){
      const width=mobile?(lang==='de'?320:390):1366;
      const missionKey='ttk-wilson-im-mission-v1';
      const mission={version:1,phase:'explore',selected:'screw',explored:['hopper'],language:lang};
      const storageState={cookies:[],origins:[{origin:new URL(base).origin,localStorage:[
        {name:'ttk-home-theme',value:theme},
        {name:missionKey,value:JSON.stringify(mission)}
      ]}]};
      const ctx = await browser.newContext({storageState,colorScheme:theme==='dark'?'light':'dark',viewport:{width,height:mobile?844:900},hasTouch:mobile,isMobile:mobile,reducedMotion:mobile?'reduce':'no-preference'});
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
        const appearance=async p=>p.locator('html').evaluate(el=>getComputedStyle(el).colorScheme);
        assert.equal(await appearance(page),theme);
        await checkWidth(page, 'station', true);
        assert((await launch.boundingBox()).height>=44,'touch target at the station');
        const startUrl=page.url();
        const popupPromise=page.waitForEvent('popup');
        if(mobile)await launch.tap();else {await launch.focus();await page.keyboard.press('Enter');}
        const lab=await popupPromise;lab.on('pageerror',e=>errors.push(String(e)));
        await lab.waitForLoadState('domcontentloaded');
        assert.equal(await lab.locator('#lang').inputValue(),lang);
        assert.equal(await appearance(lab),theme,'the nozzle lab follows the site choice');
        await checkWidth(lab, 'nozzle lab');
        assert((await lab.locator('#backToLab').boundingBox()).height>=44,'return touch target');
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
        await checkWidth(lab, 'nozzle lab after language change');
        assert.equal(page.url(),startUrl);
        const backLink=lab.locator('#backToLab');
        if(mobile)await backLink.tap();else await backLink.press('Enter');
        await lab.locator('#nozzle-en37').waitFor({state:'visible'});
        assert.equal(await lab.locator('#nozzle-en37').textContent(),labels[next]);
        assert.equal(page.url(),startUrl);
        assert.equal(await appearance(lab),theme);
        await checkWidth(lab, 'return page', true);
        assert.equal(await lab.locator('#section-select').inputValue(),'2');
        await lab.locator('#section-resume').click();
        await lab.locator('[data-action="explore-next"]').waitFor();
        assert.equal(await lab.locator('[data-select="screw"]').getAttribute('aria-pressed'),'true');
        assert.equal(await lab.locator('.check-chip.done').count(),1);
        const saved=await lab.evaluate(key=>JSON.parse(localStorage.getItem(key)),missionKey);
        assert.equal(saved.phase,'explore');
        assert.deepEqual(saved.explored,['hopper']);
        await lab.close();
        await page.locator('#nozzle-detail').click();
        const dialogLink=page.locator('#dialog-content a[href*="en37-labor.html"]');
        await dialogLink.waitFor({state:'visible'});
        assert.equal(await dialogLink.textContent(),labels[lang]);
        assert.equal(new URL(await dialogLink.getAttribute('href'),base).searchParams.get('lang'),lang);
        assert.equal(await dialogLink.getAttribute('target'),'_blank');
        assert.equal(await dialogLink.getAttribute('rel'),'noopener noreferrer');
        assert.equal(await dialogLink.evaluate(el=>el.closest('dialog').scrollWidth<=el.closest('dialog').clientWidth),true);
        const fromDetail=page.waitForEvent('popup');
        if(mobile)await dialogLink.tap();else await dialogLink.press('Enter');
        const detailLab=await fromDetail;
        await detailLab.waitForLoadState('domcontentloaded');
        assert.equal(await detailLab.locator('#lang').inputValue(),lang);
        assert.equal(await appearance(detailLab),theme);
        await detailLab.close();
        assert(await page.locator('#app-dialog').isVisible(),'original detail stays open');
        assert.deepEqual(errors,[]);
        console.log('PASS',engine,theme,width,mobile?'touch/reduced motion':'desktop/normal motion',lang);
      }finally{await ctx.close();}
    }
    const ctx=await browser.newContext({colorScheme:'dark'});
    await ctx.addInitScript(()=>{
      const read=Storage.prototype.getItem,write=Storage.prototype.setItem;
      const blocked=key=>['ttk-home-theme','ttk-wilson-im-mission-v1'].includes(key);
      Storage.prototype.getItem=function(key){
        if(blocked(key))throw new DOMException('Denied','SecurityError');
        return read.call(this,key);
      };
      Storage.prototype.setItem=function(key,value){
        if(blocked(key))throw new DOMException('Denied','SecurityError');
        return write.call(this,key,value);
      };
    });
    const page=await ctx.newPage();
    await page.goto(base+'en37-labor.html?lang=invalid');
    assert.equal(await page.locator('#lang').inputValue(),'de');
    assert.equal(await page.locator('#returnNav').isVisible(),false);
    assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
    await page.emulateMedia({colorScheme:'light'});
    await page.locator('html[data-theme="light"]').waitFor({state:'attached'});
    const count=await page.evaluate(()=>{let n=0;for(let p=0;p<=250;p++)for(let f=40;f<=240;f+=10)for(let k=50;k<=200;k+=10){const m=solve(p,f,k);if(m.x<0||m.x>1.6||Math.abs(m.fp+m.seat-m.fs-m.stop)>1e-8||m.seat<0||m.stop<0||((p<=m.threshold)!==(m.x===0)))throw new Error(JSON.stringify(m));n++;}return n;});
    assert.equal(count,84336);console.log('PASS',engine,count,'force states');
    await page.goto(base+'en37-labor.html?from=lab&lang=zh');
    await page.locator('#backToLab').click();
    await page.locator('#nozzle-en37').waitFor();
    assert.equal(await page.locator('#section-select').inputValue(),'2');
    assert.equal(await page.locator('#nozzle-en37').textContent(),labels.zh);
    console.log('PASS',engine,'storage denied, system appearance, fallback and return');
    await ctx.close();
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
