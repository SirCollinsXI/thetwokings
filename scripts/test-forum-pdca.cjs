const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {chromium} = require('playwright-core');

// All responses are synthetic and all requests intercepted, including the module import.
const origin='https://dashboard.test';
const file=name=>readFileSync(join(__dirname,'..',name),'utf8');
const policy=file('_headers').split('/admin/*')[1].match(/^\s*Content-Security-Policy:\s*(.+)$/mi)[1];
const assets=new Set(['/admin/review.mjs','/admin/review.css','/admin/pdca.mjs','/forum/words.mjs']);
const now=Math.floor(Date.UTC(2026,11,18,14)/1000);
const measures=['arrivals','approved','rejected','safeApproved','safeRejected','cautiousApproved','cautiousRejected','failed'];

async function test(browser){
  const page=await browser.newPage({viewport:{width:360,height:740},serviceWorkers:'block'});
  page.setDefaultTimeout(6000);
  const errors=[],commands=[],requests=[];
  const boards=Object.keys((await import('../forum/words.mjs')).boards);
  const steps=['plan','do','check','act'];
  let scenario='normal',revision=0,goal=null,expire=false;
  page.on('pageerror',e=>errors.push(e.message));
  const stats=()=>({
    available:scenario!=='setup',days:30,now,since:now-29*86400,offer:'shadow-v1',hints:true,
    boards:boards.map(category=>{
      const row={category,pending:category==='games'?3:0,
        cycle:category==='molding'?{step:steps[revision%4],goal,revision,updated:revision?now:null}:
          {step:'plan',goal:null,revision:0,updated:null}};
      for(const field of measures)row[field]=scenario==='setup'?null:0;
      if(scenario==='setup')row.cycle=null;
      if(category==='molding'&&scenario==='normal'){
        Object.assign(row,{arrivals:131,approved:93,rejected:38,safeApproved:33,safeRejected:2,
          cautiousApproved:6,cautiousRejected:5,failed:1});
      }
      return row;
    })
  });
  await page.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url());
    try{
      assert.equal(url.origin,origin);
      requests.push(url.pathname);
      if(req.method()==='GET'){
        if(url.pathname==='/admin/')return route.fulfill({contentType:'text/html; charset=utf-8',
          headers:{'Content-Security-Policy':policy},body:file('admin/index.html')});
        if(url.pathname==='/favicon.ico')return route.fulfill({status:204});
        assert.ok(assets.has(url.pathname));
        return route.fulfill({contentType:url.pathname.endsWith('.mjs')?'text/javascript':'text/css',
          body:file(url.pathname.slice(1))});
      }
      assert.equal(req.method(),'POST');
      assert.equal(req.url(),origin+'/api/forum-admin');
      assert.equal(req.headers()['x-ttk-review'],'1');
      const input=req.postDataJSON();
      commands.push(input);
      if(expire)return route.fulfill({status:401,json:{auth:'device'}});
      if(input.action==='list')return route.fulfill({json:{pending:3,live:0,
        items:input.live?[]:[{id:'sample-doc',category:'games',language:'de',title:'Private Frage',
          body:'Kein Dashboard-Inhalt',submitted:now,eligible:1,children:0}]}});
      if(input.action==='pdca'){
        assert.deepEqual(input,{action:'pdca'});
        return route.fulfill({json:stats()});
      }
      if(input.action==='logout')return route.fulfill({json:{ok:true}});
      assert.equal(input.action,'pdcaUpdate');
      assert.deepEqual(input,{action:'pdcaUpdate',category:'molding',revision,...(revision%4===0?{goal:'safety'}:{})});
      if(scenario==='conflict')return route.fulfill({status:409,json:{error:'stale'}});
      if(revision%4===0)goal=input.goal;
      revision++;
      if(revision%4===0)goal=null;
      return route.fulfill({json:{ok:true}});
    }catch(error){errors.push(error.message);return route.abort()}
  });
  const click=async selector=>{
    const answer=page.waitForResponse(r=>r.url()===origin+'/api/forum-admin');
    await page.click(selector);
    await answer;
    await page.waitForSelector('main:not([inert])');
  };
  await page.goto(origin+'/admin/');
  await page.locator('#cards article').waitFor();
  assert.ok(!requests.includes('/admin/pdca.mjs'));
  assert.equal(commands.length,1);
  await click('#dashboard');
  const board='#pdca details[data-board=molding]';
  assert.equal(await page.locator('#pdca details').count(),9);
  assert.equal(await page.locator('#cards article').count(),0);
  assert.ok(!await page.locator('body').textContent().then(s=>s.includes('Kein Dashboard-Inhalt')));
  assert.equal(await page.locator('#dashboard').getAttribute('aria-pressed'),'true');
  assert.deepEqual(await page.locator('#pdca dd').allTextContents(),['3','131','131','46']);
  assert.match(await page.textContent('.pd-note'),/2 Abweichungen/);
  assert.deepEqual(await page.locator('#pdca meter').evaluateAll(ns=>ns.map(m=>[m.value,m.max])),[[33,35],[6,11]]);
  await page.click(board+' summary');
  assert.deepEqual(await page.locator(board+' td').allTextContents(),['33','2','6','5']);
  for(const [width,height,colorScheme] of [[320,568,'light'],[390,844,'dark'],[730,900,'dark'],[1100,1000,'light']]){
    await page.setViewportSize({width,height});
    await page.emulateMedia({colorScheme});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Page overflow at '+width);
    assert.ok(await page.locator(board).evaluate(node=>node.scrollWidth<=node.clientWidth+1),'Board overflow at '+width);
  }
  await page.setViewportSize({width:390,height:844});
  const update=board+' .pd-cycle button';
  assert.ok(await page.locator(update).isDisabled());
  await page.selectOption(board+' select','safety');
  for(const next of ['Do','Check','Act','Plan']){
    await click(update);
    assert.equal(await page.locator(board+' [aria-current=step]').textContent(),next);
    assert.ok(await page.locator(board+' table').isVisible());
  }
  assert.equal(revision,4);
  scenario='conflict';
  await page.selectOption(board+' select','safety');
  await click(update);
  assert.match(await page.textContent('#status'),/Arbeitsstand hat sich geändert/);
  assert.equal(revision,4);
  scenario='empty';
  await click('#refresh');
  assert.match(await page.textContent('.pd-note'),/Noch keine Vergleichsfälle/);
  assert.equal(await page.locator('#pdca meter').count(),0);
  assert.doesNotMatch(await page.textContent('#pdca'),/%|NaN|undefined/);
  scenario='setup';
  await click('#refresh');
  assert.deepEqual(await page.locator('#pdca dd').allTextContents(),['3','–','–','–']);
  assert.equal(await page.locator('#pdca button').count(),0);
  assert.match(await page.textContent('.pd-note'),/noch nicht eingerichtet/);
  await click('#pending');
  assert.equal(await page.textContent('#pdca'),'');
  assert.ok(await page.locator('#cards article').isVisible());
  scenario='normal';
  await click('#dashboard');
  expire=true;
  await click('#refresh');
  assert.ok(await page.locator('#panel').isHidden());
  assert.equal(await page.textContent('#pdca'),'');
  assert.equal(await page.textContent('#cards'),'');
  expire=false;
  await click('#retry');
  await click('#dashboard');
  await click('#logout');
  assert.equal(await page.textContent('#pdca'),'');
  assert.ok(await page.locator('#panel').isHidden());
  assert.deepEqual(errors,[]);
  console.log('PDCA dashboard passed. Isolated mobile and desktop, both themes, pending-only fallback, no comparisons, all steps, stale revision, session expiry and logout.');
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME});
  try {await test(browser)} finally {await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
