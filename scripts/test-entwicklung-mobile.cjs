'use strict';
// Exercise the actual phone navigation while the homepage music player owns
// the outer window. No credentials. No form submissions or permission prompts.
const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const live=process.argv[2]==='live';
const origin=live?'https://thetwokings.de':'https://feature-entwicklung.wuesten-bogen-app.pages.dev';
const gamePath='/prototypes/wehrgang/';
async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
  const context=await browser.newContext({viewport:{width:402,height:755},hasTouch:true,isMobile:true,
    reducedMotion:'reduce',colorScheme:'dark',serviceWorkers:'block'});
  try {
    context.setDefaultTimeout(20000);
    await context.route('**/*',route=>{
      const req=route.request(),u=new URL(req.url());
      if(u.origin===origin && ['GET','HEAD'].includes(req.method()))return route.continue();
      return route.abort();
    });
    const page=await context.newPage();
    await page.goto(origin+'/?lang=de',{waitUntil:'domcontentloaded'});
    const frame=page.frameLocator('#ttk-page-frame');
    await frame.locator('#navigation summary').tap();
    const first=frame.locator('.nav-more a').first();
    assert.equal(await first.innerText(),'Entwicklung');
    await page.screenshot({path:'dev-handy-menue.png'});
    await first.tap();
    const quick=frame.locator('#quick-wehrgang');
    await quick.waitFor();
    assert.equal(await quick.getAttribute('target'),'_blank');
    const href=new URL(await quick.getAttribute('href'));
    assert.equal(href.origin,origin);
    assert.equal(href.pathname,gamePath);
    await page.screenshot({path:'dev-handy-entwicklung.png'});
    const [game]=await Promise.all([context.waitForEvent('page'),quick.tap()]);
    await game.waitForURL(u=>u.origin===origin && u.pathname===gamePath,{waitUntil:'domcontentloaded'});
    await game.bringToFront();
    assert.equal(await game.evaluate(()=>window.top===window.self),true);
    await game.locator('canvas#canvas').waitFor();
    await game.locator('main[hidden]').waitFor({state:'attached',timeout:50000});
    await game.waitForTimeout(1400);
    await game.screenshot({path:'dev-handy-wehrgang.png'});
    console.log('PASS',origin,'402 × 755 · Mehr → Entwicklung → Wehrgang · WebGL mit eigenem Fenster');
  } finally {await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
