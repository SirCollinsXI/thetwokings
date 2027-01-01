'use strict';
const assert = require('node:assert/strict');
const {join} = require('node:path');
const {pathToFileURL} = require('node:url');
const engine = process.argv[2];
assert.ok(['chromium','webkit'].includes(engine));
const url = pathToFileURL(join(__dirname, '../wilde-blutlinien/index.html')).href;
async function run(){
  const browser = await require('playwright-core')[engine].launch({headless:true});
  try {
    for(const [width,height] of [[320,640],[390,844],[1280,800]]){
      const mobile = width < 600;
      const page = await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.route(/^https?:/, route => {errors.push('Unexpected request');return route.abort()});
      await page.goto(url);
      const press = async selector => {
        const button = page.locator(selector);
        await button.waitFor({timeout:5000});
        const fits = await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1);
        assert.ok(fits, 'Horizontal overflow at '+width+' '+selector);
        if(mobile)await button.tap({timeout:5000});
        else await button.click({timeout:5000});
      };
      for(let round=0;round<2;round++){
        for(const [gen,sire] of (round?[0,0,0]:[2,1,3]).entries()){
          await press('[data-index="'+sire+'"]');
          await press('#pair');
          await press('[data-judge="'+[1,3,0][gen]+'"]');
          if(gen<2)await press('#next');
        }
        const text = await page.locator('#task').innerText();
        assert.match(text,round?/Zuchtziel verfehlt/:/Zuchtziel erreicht!/);
        if(!round)assert.match(text,/3 von 3 Tipps richtig/i);
        assert.deepEqual((await page.locator('#profile .stat b').allTextContents()).map(Number),
          round?[81,84,78,78]:[84,90,84,90]);
        await press('#book');
        assert.equal(await page.locator('dialog[open] section').count(),4);
        await press('#close');
        await press('#retry');
        await press('#book');
        assert.equal(await page.locator('dialog[open] section').count(),1);
        await press('#close');
      }
      assert.deepEqual(errors,[]);
      console.log(engine,width,'PASS: win, loss, 4 generations, scoring, herd book, replay');
      assert.equal(await page.locator('a[href="hof/"]').count(),1);
      await page.emulateMedia({reducedMotion:'reduce'});
      await page.goto(pathToFileURL(join(__dirname,'../wilde-blutlinien/hof/index.html')).href);
      page.setDefaultTimeout(7000);
      assert.equal(await page.locator('#animal').innerText(),'Alma');
      const accelerated=await page.locator('#world').isVisible();
      if(accelerated){
        assert.ok(await page.locator('#world').evaluate(c=>c.width>1&&c.height>1));
        const snapshot = async()=>{
          await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
          return page.locator('#world').screenshot({timeout:15000});
        };
        const initialView = await snapshot();
        await press('[data-dir=forward]');
        const nearer = await snapshot();
        assert.ok(!initialView.equals(nearer),'Tapping forward must move the camera');
        await press('#home');
        const returned = await snapshot();
        assert.ok(!nearer.equals(returned),'Reset must move the camera back');
      }else assert.ok(await page.locator('#offline').isVisible());
      for(const [gen,sire] of [2,1,3].entries()){
        await press('#act');
        await press('[data-bull="'+sire+'"]');
        assert.match(await page.locator('#forecast').innerText(),/Sicherheit/);
        await press('#pair');
        await press('#book');
        assert.equal(await page.locator('[data-cow]').count(),gen+2);
        assert.equal(await page.locator('td').filter({hasText:'offen'}).count(),4);
        await press('[data-mother]');
        await press('#child');
        await press('#resume');
        await press('#act');
        await press('[data-grade="'+[1,3,2][gen]+'"]');
        if(gen<2)await press('#continue');
      }
      assert.match(await page.locator('#heading').innerText(),/Zuchtziel erreicht/);
      assert.match(await page.locator('#inside').innerText(),/3 von 3 Tipps/);
      await press('#replay');
      for(const sire of [2,2]){
        await press('#act');
        await press('[data-bull="'+sire+'"]');
        await press('#pair');
        await press('#act');
        await press('[data-grade="0"]');
        await press('#continue');
      }
      await press('#act');
      assert.equal(await page.locator('[data-bull]:disabled').count(),3);
      await press('#pair');
      await press('#act');
      await press('[data-grade="1"]');
      assert.match(await page.locator('#heading').innerText(),/Saison beendet/);
      await press('#seasonNext');
      assert.match(await page.locator('#season').textContent(),/Saison 2/);
      await press('#options');
      await press('#restart');
      await press('#confirm');
      assert.equal(await page.locator('#animal').innerText(),'Alma');
      assert.deepEqual(errors,[]);
      console.log(engine,width,'PASS: pasture, pedigree, assessment, win, budget, loss, replay, restart',accelerated?'3D':'without WebGL');
      await page.close();
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
