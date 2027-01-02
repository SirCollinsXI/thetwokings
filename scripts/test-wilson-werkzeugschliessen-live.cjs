'use strict';
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const { setTimeout: sleep } = require('node:timers/promises');
const origin = 'https://thetwokings.de';
const route = origin + '/wilson-lernlabor/werkzeugschliessen?lang=de';
const published = process.env.GITHUB_EVENT_NAME === 'push';
const expectedVersion = require('node:fs').readFileSync(
  require('node:path').join(__dirname,'../wilson-lernlabor/werkzeugschliessen.html'),'utf8'
).match(/panel\.css\?v=([\w.-]+)/)[1];

async function exercise(browser) {
  const page = await browser.newPage({viewport:{width:390,height:844},hasTouch:true,
    isMobile:true,reducedMotion:'reduce',serviceWorkers:'block'});
  page.setDefaultTimeout(7500);
  const seen = new Map();
  page.on('response',r=>{
    const u = new URL(r.url());
    if (!u.pathname.includes('/ttk-schliessen/')) return;
    const type = r.headers()['content-type'] || '';
    seen.set(u.pathname.split('/').pop(),{type,version:u.searchParams.get('v'),ok:r.ok()});
  });
  page.on('pageerror', error=>console.log('Runtime',error.name));
  try {
    const html=await page.goto(route,{waitUntil:'load',timeout:18000});
    assert.equal(html.status(),200);
    const files=['panel.css','model.js','lab.js','section.js','machine.js','scope.js',
      ...(published?['trend.js']:[]),'words.js','panel.js'];
    for(const file of files){
      const r=seen.get(file);
      assert.ok(r?.ok && (file.endsWith('.css')?/text\/css/:/javascript/).test(r.type),file);
      if(published)assert.equal(r.version,expectedVersion,file);
    }
    // During PR checks, production may still be on the previous release.
    if(published || await page.locator('#watch').count()){
      await page.locator('#play').tap();
      assert.equal(await page.locator('#state').getAttribute('data-phase'),'contact');
      assert.equal(parseFloat(await page.locator('#clamp').innerText()),0);
      await page.locator('#play').tap();
      assert.equal(parseFloat(await page.locator('#clamp').innerText()),100);
      await page.locator('#paperProbe').tap();
      await page.locator('#play').tap();
      assert.equal(parseFloat((await page.locator('#travel').innerText()).replace(',','.')),99.6);
      assert.equal(parseFloat(await page.locator('#clamp').innerText()),0);
      assert.equal(await page.locator('#station').getAttribute('data-outcome'),'idle');
      await page.locator('#practice').tap();
      console.log('PASS production: demonstration, contact, clamp, folded paper and practice.');
    }
    await page.locator('#start').waitFor();
    await page.locator('#run').tap();
    assert.equal(await page.locator('#station').getAttribute('data-outcome'),'late');
    if(published){
      await page.locator('#start').press('Home');
      await page.locator('#run').tap();
      assert.equal(await page.locator('[data-answer=build]').count(),0);
      assert.equal(parseFloat(await page.locator('#clamp').innerText()),0);
    }
    await page.locator('#start').evaluate(input=>{
      input.value='67';
      input.dispatchEvent(new Event('input',{bubbles:true}));
      input.dispatchEvent(new Event('change',{bubbles:true}));
    });
    await page.locator('#run').tap();
    await page.locator('[data-answer=build]').tap();
    assert.equal(await page.locator('#state').getAttribute('data-phase'),'clamp');
    await page.locator('#next').tap();
    assert.equal(await page.locator('#panel').getAttribute('data-step'),'2');
    if(published){
      await page.locator('#manual').tap();
      await page.locator('#trendRun').tap();
      assert.equal(await page.locator('#trendChart .trend-row').count(),6);
      assert.equal(await page.locator('#trendChart [data-group=current][data-state=good]').count(),3);
      await page.goto(route+'&mode=control',{waitUntil:'load'});
      await page.locator('#control').waitFor();
      assert.equal(await page.locator('#finding').getAttribute('data-event'),'under');
      assert.equal(await page.locator('#guardTrace').getAttribute('aria-valuenow'),'250');
      await page.locator('#adjust-force button:last-child').tap();
      assert.equal(await page.locator('#finding').getAttribute('data-event'),'matched');
      console.log('PASS production: M01 protection controls and first loss.');
    }
    console.log('PASS production: correct asset types, late start, contact, clamp, next task.');
    await page.goto(route+'&view=3d',{waitUntil:'load'});
    if(published || await page.locator('#watch').count())await page.locator('#practice').tap();
    await page.locator('#start').waitFor();
    const gl=await page.locator('#machineView canvas').isVisible();
    if(!gl) assert.ok(await page.locator('#sectionView svg').isVisible());
    console.log('PASS production deep link:',gl?'WebGL':'section fallback');
    await page.locator('#back').click();
    const enter=page.locator('#closure-study-link');
    await enter.waitFor({timeout:18000});
    await enter.click();
    const frame=page.frameLocator('#closure-frame');
    await frame.locator('#practice:visible,#start:visible').first().waitFor();
    if(published || await frame.locator('#watch').count())await frame.locator('#practice').tap();
    await frame.locator('#start').waitFor();
    await frame.locator('#back').click();
    await enter.waitFor();
    assert.match(page.url(),/#lab\/cycle\/close$/);
    console.log('PASS production: open embedded lesson and return to closing phase.');
  } finally {
    console.log('Assets',Object.fromEntries(seen));
    await page.close();
  }
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    const stop=Date.now()+(published?210000:30000);
    for(;;){
      try{await exercise(browser);break;}
      catch(e){if(Date.now()>=stop)throw e; console.log('Rechecking delivery:',e.message.slice(0,160));await sleep(12000);}
    }
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});

