'use strict';
// Optional end-to-end check with the real Pages handler, transient D1 and a
// local-only URL. Seeded inputs never touch the shared ranking service.
const {Miniflare}=require('miniflare');
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const pw=require('playwright-core');
const root=path.resolve(__dirname,'../..')+path.sep,dir=__dirname+path.sep;
const read=f=>fs.readFileSync(f,'utf8');
const lib=read(dir+'ranking-test.cjs');
const {delayed,cycle}=new Function(lib.slice(lib.indexOf('function commands'),lib.indexOf('const mainKey'))+';return {delayed,cycle}')();
const tests=read(dir+'browser.cjs');
const {clock,cross}=new Function(tests.slice(tests.indexOf('function clock()'),tests.indexOf('// Only this draft'))+';return {clock,cross}')();
const engine=process.argv[2]||'chromium';
const entry="import {onRequest} from './functions/api/gezeitenbruch.js';export default {fetch(request,env){return onRequest({request,env})}}";
let mf,br;
(async()=>{
 mf=new Miniflare({modules:[
  {type:'ESModule',path:root+'index.mjs',contents:entry},
  {type:'ESModule',path:root+'functions/api/gezeitenbruch.js',contents:read(root+'functions/api/gezeitenbruch.js')},
  {type:'ESModule',path:dir+'verify.mjs',contents:read(dir+'verify.mjs')}],
  d1Databases:['PUBLIC_TRACES_DB'],compatibilityDate:'2025-11-18',host:'127.0.0.1'});
 const origin=(await mf.ready).origin;
 const api=origin+'/api/gezeitenbruch?v=1&route=cycle&class=open';
 let res=await fetch(api);console.log('First D1 GET',res.status,await res.text());assert.equal(res.status,200);
 for(let i=0;i<8;i++){
  const r=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json',Origin:origin},body:JSON.stringify({alias:'Mint Raven',key:crypto.randomUUID(),consent:true,tape:(i?delayed(20+i*2):cycle).toString('base64')})});
  if(r.status!==200)console.log(await r.text());assert.equal(r.status,200)
 }
 br=await pw[engine].launch({headless:true});
 const page=await br.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 const errors=[],req=[];page.setDefaultTimeout(6000);page.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,200))});
 page.on('request',r=>{if(r.url().includes('api/gezeitenbruch'))req.push(r.method())});
 const url=origin+'/play?route=cycle';
 await page.route(origin+'/reise.js',r=>r.fulfill({body:read(dir+'reise.js'),contentType:'application/javascript'}));
 await page.route(url,r=>r.fulfill({body:read(dir+'Gezeitenbruch.html'),contentType:'text/html; charset=utf-8'}));
 await page.addInitScript(()=>localStorage.setItem('gb.harbor.1.speedrun','1'));
  await page.addInitScript(clock);await page.goto(url);
 const click=async selector=>page.locator(selector).first().evaluate(b=>b.click());
 const wait=async s=>page.waitForFunction(s,null,{polling:25,timeout:6500});
 await page.evaluate(()=>{queued=true;for(let i=0;i<98;i++)advance()});assert.ok((await page.evaluate(cross)).won);
 assert.equal(req.length,0);
 await click('#worldBtn');
 await wait("!document.getElementById('gbPublish').hidden && !document.getElementById('gbReload').disabled");
 assert.equal(await page.locator('#gbTop .gbLine:not(.gbAI) button').count(),5);
 assert.equal(await page.locator('#gbTop .gbAI .gbBy').textContent(),'AI');
 assert.match(await page.locator('#gbTop .gbAI').textContent(),/DLH.*00:18,94/);
 await click('#gbPublish summary');
 await wait("$('gbAlias').options.length===257");
 await page.locator('#gbAlias').evaluate(e=>e.value='SirCollins');
 assert.ok(!req.includes('POST'));await click('#gbConsent');await click('#gbSubmit');
 await wait("$('gbRank').textContent.includes('Platz 9 von 9')&&!$('gbNear').disabled");
 assert.equal(await page.locator('.gbSelf .gbBy').textContent(),'Mensch');
 assert.equal(await page.locator('#gbAlias option[value="DLH"]').count(),0);

 await click('[data-class="all"]');await wait("$('gbRank').textContent.includes('Platz 9 von 9')&&!$('gbNear').disabled");
 await click('#gbNear');await wait("!stats.open && world.opponent?.label==='Mint Raven'");
 assert.equal(await page.evaluate(()=>world.opponent.line.steps),delayed(34).length);
 await click('#restart');assert.equal(await page.evaluate(()=>world.opponent.line.steps),delayed(34).length);
 const before=req.length;assert.equal((await page.evaluate(cross)).won,true);assert.equal(req.length,before);
 await click('#worldBtn');await wait("!$('gbReload').disabled&&!!document.querySelector('[data-ghost]')");
 await click('.gbLine:not(.gbAI) [data-ghost]');await wait("!stats.open&&world.opponent?.line.steps===2556");
 await click('#worldBtn');await wait("!$('gbReload').disabled&&!!document.querySelector('.gbAI [data-ghost]')");
 await click('.gbAI [data-ghost]');await wait("!stats.open&&world.opponent?.ai");
 assert.equal(await page.evaluate(()=>world.opponent.line.steps),2273);
 assert.equal(await page.locator('#target').textContent(),'DLH · AI 18,94 s');
 const beforeDuel=req.length;
 assert.ok((await page.evaluate(cross)).won);
 assert.equal(req.length,beforeDuel);
 assert.match(await page.locator('#suggest').textContent(),/DLH · AI · 00:18,94/);
 await click('#resume');assert.ok(await page.evaluate(()=>world.opponent.ai&&world.phase==='ready'));
 await click('#worldBtn');await wait("!$('gbReload').disabled&&!!document.querySelector('[data-ghost]')");
 await click('#gbRemove');await click('#gbConfirm');
 await wait("$('gbAccount').hidden&&$('gbStatus').textContent.includes('gelöscht')&&!$('gbReload').disabled");
 for(const u of [api,api.replace('open','all')])assert.equal((await(await fetch(u)).json()).total,8);
 // A first-place human still has a strictly faster opponent. Retain the
 // public player ranks and use the same gap as the two displayed times.
 const leader=crypto.randomUUID();
 const demo=Buffer.alloc(2335,2);
 Buffer.from((await import('./verify.mjs')).dlhTape(),'base64').copy(demo);
 demo.fill(1,2200,2260);
 const score=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json',Origin:origin},
   body:JSON.stringify({alias:'SirCollins',key:leader,consent:true,tape:demo.toString('base64')})});
 assert.equal(score.status,200);
 await page.evaluate(key=>localStorage.setItem('gb.profile.v1',JSON.stringify({key,alias:'SirCollins'})),leader);
 await click('#gbReload');
 await wait("!$('gbReload').disabled&&$('gbRank').textContent.includes('Platz 1 von 9')");
 assert.equal(await page.locator('#gbGap').textContent(),'DLH · 0,51 s schneller');
 await click('#gbNear');await wait("!stats.open&&world.opponent?.ai");
 assert.deepEqual(errors,[]);
 console.log('PASS',engine,'Integrated Cloudflare runtime + local D1 + production game, upload, open/3 marks, 9 vs 8 duel + rematch, top 1, deletion, no midgame fetches',req);
})().catch(err=>{console.log(String(err.stack||err).slice(0,1100));process.exitCode=1}).finally(async()=>{if(br)await br.close();if(mf)await mf.dispose()})
