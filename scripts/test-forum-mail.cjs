const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {chromium}=require('playwright-core');

// Synthetic API responses. No email account, live origin or actual code.
const origin='https://mail-login.test';
const file=name=>readFileSync(join(__dirname,'..',name),'utf8');
const policy=file('_headers').split('/admin/*')[1].match(/^\s*Content-Security-Policy:\s*(.+)$/mi)[1];
const assets=new Set(['/admin/review.mjs','/admin/review.css','/forum/words.mjs']);
const email='test@example.invalid',valid='01234567';

async function test(browser){
  const page=await browser.newPage({viewport:{width:320,height:680},serviceWorkers:'block'});
  page.setDefaultTimeout(6000);
  const errors=[],actions=[];
  const now=()=>Math.floor(Date.now()/1000);
  const signIn={live:0,pending:1,items:[{id:'sample-doc',category:'games',language:'de',
    title:'Nur nach Anmeldung',body:'Privater Test',submitted:now(),eligible:1,children:0}]};
  let mode='unknown',loggedIn=false,device=false;
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url());
    try{
      assert.equal(url.origin,origin);
      assert.ok(!req.url().includes(valid)&&!req.url().includes('example.invalid'));
      if(req.method()==='GET'){
        if(url.pathname==='/admin/')return route.fulfill({contentType:'text/html; charset=utf-8',
          headers:{'Content-Security-Policy':policy},body:file('admin/index.html')});
        if(url.pathname==='/favicon.ico')return route.fulfill({status:204});
        assert.ok(assets.has(url.pathname));
        return route.fulfill({contentType:url.pathname.endsWith('.mjs')?'text/javascript':'text/css',
          body:file(url.pathname.slice(1))});
      }
      assert.equal(req.method(),'POST');assert.equal(req.url(),origin+'/api/forum-admin');
      assert.equal(req.headers()['x-ttk-review'],'1');
      const body=req.postDataJSON();
      actions.push(body.action);
      if(body.action==='list'){
        if(mode==='bogus')return route.fulfill({json:{auth:'unknown',...signIn}});
        if(mode==='expired')return route.fulfill({json:{auth:'mail',expires:now()-1,...signIn}});
        if(mode==='timeout')return route.fulfill({json:{auth:'mail',expires:now()+2,...signIn}});
        if(loggedIn)return route.fulfill({json:{auth:'mail',mailPilot:mode==='pilot',expires:now()+3600,...signIn}});
        if(mode==='pilot'&&device)return route.fulfill({json:{auth:'device',mailPilot:true,...signIn}});
        return route.fulfill({status:401,json:{auth:mode}});
      }
      if(body.action==='mailRequest'){
        assert.deepEqual(body,{action:'mailRequest',email});
        return route.fulfill({status:202,json:{ok:true,auth:mode}});
      }
      if(body.action==='mailVerify'){
        assert.deepEqual(Object.keys(body),['action','code']);
        assert.match(body.code,/^[0-9]{8}$/);
        if(body.code!==valid)return route.fulfill({status:401,json:{auth:mode,error:'invalid-code'}});
        loggedIn=true;
        return route.fulfill({json:{ok:true,auth:'mail'}});
      }
      assert.equal(body.action,'logout');
      loggedIn=device=false;
      return route.fulfill({json:{ok:true,auth:'mail'}});
    }catch(error){errors.push(error.message);return route.abort()}
  });
  const click=async selector=>{
    const answer=page.waitForResponse(r=>r.url()===origin+'/api/forum-admin');
    await page.click(selector);await answer;
    await page.waitForSelector('main:not([inert])');
  };
  const clean=async()=>{
    assert.equal(await page.inputValue('#mail-address'),'');
    assert.equal(await page.inputValue('#mail-code'),'');
    assert.equal(await page.textContent('#cards'),'');
    assert.equal(await page.textContent('#pdca'),'');
    assert.ok(await page.locator('#panel').isHidden());
    assert.ok(await page.locator('#pair').isHidden());
  };
  const dimensions=async()=>{
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.ok(await page.locator('#gate').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  };
  for(mode of ['unknown','bogus','expired']){
    await page.goto(origin+'/admin/');await page.locator('#gate').waitFor();
    await clean();assert.ok(await page.locator('#mail-login').isHidden());
  }
  mode='pilot';
  await click('#retry');
  await clean();await dimensions();
  assert.ok(await page.locator('#mail-request').isVisible());
  assert.equal(await page.locator('#pilot-device').evaluate(el=>el.open),false);
  assert.ok(await page.locator('#pilot-retry').isHidden());
  device=true;
  await page.click('#pilot-device summary');
  await click('#pilot-retry');
  assert.ok(await page.locator('#mail-test').isVisible());
  await page.click('#mail-test');await clean();
  assert.ok(actions.every(action=>action==='list'));
  await page.fill('#mail-address','not-an-address');
  await page.click('#mail-send');
  assert.ok(actions.every(action=>action==='list'));
  await page.fill('#mail-address',email);
  await click('#mail-send');await dimensions();
  assert.equal(actions.filter(action=>action==='mailRequest').length,1);
  assert.equal(await page.inputValue('#mail-address'),'');
  assert.equal(await page.locator('#mail-code').getAttribute('autocomplete'),'one-time-code');
  assert.equal(await page.locator('#mail-code').getAttribute('inputmode'),'numeric');
  for(const code of ['0000000','abc45678']){
    await page.fill('#mail-code',code);await page.click('#mail-check');
    assert.ok(!actions.includes('mailVerify'));
  }
  await page.fill('#mail-code','99999999');await click('#mail-check');
  await clean();assert.match(await page.textContent('#status'),/nicht bestätigt/);
  await page.click('#mail-back');await page.fill('#mail-address',email);await page.click('#mail-send');
  assert.equal(actions.filter(action=>action==='mailRequest').length,1);
  await page.click('#mail-existing');
  await page.fill('#mail-code',valid);
  await click('#mail-check');
  assert.ok(await page.locator('#panel').isVisible());
  assert.match(await page.textContent('#session-label'),/Per E-Mail angemeldet/);
  assert.equal(await page.inputValue('#mail-code'),'');
  assert.equal(await page.inputValue('#mail-address'),'');
  assert.ok(await page.locator('#mail-login').isHidden());
  assert.ok(await page.locator('#mail-test').isHidden());
  await page.click('#logout');
  assert.match(await page.textContent('#mail-logout'),/Gerätefreigabe/);
  await page.click('#mail-cancel');
  assert.ok(!actions.includes('logout'));
  await page.click('#logout');await click('#mail-confirm');await clean();
  assert.ok(device===false&&loggedIn===false);
  await page.setViewportSize({width:390,height:844});await page.emulateMedia({colorScheme:'dark'});
  mode='mail';await page.reload();await page.locator('#mail-request').waitFor();
  await dimensions();await clean();
  assert.ok(await page.locator('#pilot-device').isHidden());
  assert.ok(await page.locator('#access-help').isHidden());
  await page.click('#mail-existing');await dimensions();
  await page.fill('#mail-code',valid);await click('#mail-check');
  assert.ok(await page.locator('#panel').isVisible());
  mode='timeout';await click('#refresh');
  await page.locator('#mail-request').waitFor();
  assert.match(await page.textContent('#status'),/abgelaufen/);
  await clean();
  assert.equal(actions.filter(action=>action==='mailRequest').length,1);
  assert.equal(actions.filter(action=>action==='mailVerify').length,3);
  assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
  assert.deepEqual(errors,[]);
  console.log('Email login UI passed. Mobile layouts, pilot fallback, no automatic sends, valid format, invalid code, cooldown, leading zero, session, expiry, logout and unknown auth modes.');
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME});
  try{await test(browser)}finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
