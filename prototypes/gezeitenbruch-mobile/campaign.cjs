'use strict';
// Exercise the campaign on one origin, using only the two checked-out HTML files.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const engine=process.argv[2]||'chromium';
const get=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const steps=get('browser.cjs');
const {clock,cross}=new Function(steps.slice(steps.indexOf('function clock()'),steps.indexOf('// Installed only'))+
 steps.slice(steps.indexOf('async function cross()'),steps.indexOf('// Only this draft'))+';return {clock,cross}')();
const origin='https://post.test/';
async function suite(){
 const browser=await require('playwright-core')[engine].launch({headless:true});
 try {
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const errors=[];
  page.setDefaultTimeout(9000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(clock);
  // No network access is needed for campaign tests. cinema.cjs checks the first viewing.
  await page.addInitScript(()=>localStorage.setItem('gb.films.v1','{"unlocked":7,"seen":7}'));
  await page.route('**/*',r=>{
   const u=new URL(r.request().url()),leaf=u.pathname.split('/').pop().replace(/\.html$/,'');
   if(u.origin+'/'===origin&&leaf==='reise.js')return r.fulfill({path:path.join(__dirname,'reise.js'),contentType:'application/javascript'});
   if(u.origin+'/'===origin&&leaf==='pete.webp'&&r.request().method()==='GET')
    return r.fulfill({path:path.join(__dirname,leaf),contentType:'image/webp'});
   if(u.protocol==='blob:')return r.continue();
   if(!['Gezeitenbruch','Franken'].includes(leaf)||u.origin+'/'!==origin||r.request().method()!=='GET'){
    errors.push(u.pathname);return r.abort()
   }
   return r.fulfill({contentType:'text/html; charset=utf-8',body:get(leaf+'.html')})
  });
  const tap=id=>page.locator('#'+id).tap();
  const enter=async(id,re)=>{await Promise.all([page.waitForURL(re),tap(id)])};
  await page.goto(origin+'Gezeitenbruch?lang=de');
  await page.evaluate(()=>document.getElementById('family').click());
  for(const [width,height] of [[320,568],[568,320],[844,390],[390,844]]){
   await page.setViewportSize({width,height});
   for(const l of ['zh','en','de']){
    await page.selectOption('#postLang',l);
    assert.ok(await page.evaluate(()=>gameLang===$('postLang').value&&$('postMenu').open&&
      $('postMenu').scrollWidth<=$('postMenu').clientWidth+1&&$('go-exit').getBoundingClientRect().bottom<=innerHeight+1))
   }
  }
  await tap('go-levels');assert.ok(await page.locator('#go-frank').isDisabled());await tap('go-home');
  for(const id of ['speed','boards','stats','awards','save']){
   await tap('go-'+id);assert.deepEqual(errors,[]);await tap('go-home')
  }
  await tap('go-start');assert.ok(await page.evaluate(()=>!$('postMenu').open&&world.story&&world.cycle));
  const delivered=await page.evaluate(cross);assert.ok(delivered.won);
  assert.ok(await page.evaluate(()=>!postCard.snapshot().quay&&postCard.snapshot().harbor&&postCard.snapshot().deliveries===1));
  await enter('other',/Franken/);
  assert.ok(await page.evaluate(()=>phase==='play'&&!race&&stage===1));
  await tap('pause');await enter('gb-home',/Gezeitenbruch/);
  assert.ok(await page.evaluate(()=>postCard.snapshot().book.i===1&&$('postMenu').open));
  await tap('go-speed');await tap('go-route0');
  assert.ok(await page.evaluate(()=>!world.story&&!world.cycle&&!world.high));
  assert.ok((await page.evaluate(cross)).won);
  const cta=page.locator('#nextFranken');
  for(const [width,height] of [[390,844],[844,390],[568,320],[320,568],[390,844]]){
   await page.setViewportSize({width,height});
   assert.ok(await cta.evaluate(el=>{
    const r=el.getBoundingClientRect();
    return r.height>=44&&r.top>=0&&r.bottom<=innerHeight&&el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
   }))
  }
  await enter('nextFranken',/Franken/);
  assert.ok(await page.evaluate(()=>phase==='play'&&!race&&stage===1&&lang==='de'));
  await tap('pause');await enter('gb-home',/Gezeitenbruch/);
  await tap('go-boards');await tap('go-mine0');
  assert.ok(await page.evaluate(()=>$('insights').open&&!!$('privateList').querySelector('.myRuns')));
  await tap('closeStats');await tap('fiete');await tap('jobTab');await tap('postHome');
  await enter('go-start',/Franken/);
  assert.ok(await page.evaluate(()=>phase==='play'&&!race&&stage===1));
  assert.deepEqual(errors,[]);
  console.log(engine,'PASS campaign · languages, unlocks, story + Ebbe → Werner, private history, resume, no network')
 }finally{await browser.close()}
}
module.exports=suite;
if(require.main===module)suite().catch(err=>{console.error(err);process.exit(1)});
