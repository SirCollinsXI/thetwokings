const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {DatabaseSync} = require('node:sqlite');
const {randomUUID} = require('node:crypto');
const {chromium} = require('playwright-core');

// No network, stored credentials or production data. Every request is intercepted.
// Use the actual Pages handler and a disposable SQLite database for form submissions.
const file = name => readFileSync(join(__dirname,'..',name),'utf8');
const origin = 'https://forum.test';
const sql = new DatabaseSync(':memory:');
const db = {
  prepare(query) {
    const bind = (...values) => ({
      bind, first:()=>sql.prepare(query).get(...values),
      all:()=>({results:sql.prepare(query).all(...values)}),
      run:()=>sql.prepare(query).run(...values)
    });
    return bind();
  },
  batch(statements) {
    sql.exec('BEGIN');
    try {
      const results=statements.map(s=>s.all());
      sql.exec('COMMIT');
      return results;
    } catch (e) { sql.exec('ROLLBACK'); throw e; }
  }
};

async function test(browser) {
  const {onRequest} = await import('../functions/api/forum.js');
  const {words} = await import('../forum/words.mjs');
  const page = await browser.newPage({viewport:{width:360,height:740},serviceWorkers:'block'});
  page.setDefaultTimeout(4000);
  const errors = [], sent = [];
  let mode, loseResponse=false;
  page.on('pageerror',err=>errors.push(err.message));
  await page.route('**/*',async route=>{
    const req=route.request(), url=new URL(req.url());
    try {
      assert.ok([origin,'https://preview.pages.dev'].includes(url.origin));
      if (url.pathname==='/api/forum') {
        const method=req.method(), post=method==='POST';
        if (post) sent.push(req.postDataJSON());
        const response=await onRequest({
          request:new Request(req.url(),{method,headers:req.headers(),body:post?req.postData():undefined}),
          env:{PUBLIC_TRACES_DB:db,FORUM_REVIEW_OFFER:mode}
        });
        if (post && loseResponse) {loseResponse=false;return route.abort();}
        return route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:await response.text()});
      }
      assert.equal(req.method(),'GET');
      if (url.pathname==='/forum/') return route.fulfill({contentType:'text/html; charset=utf-8',body:file('forum/index.html')});
      if (['/forum/forum.mjs','/forum/words.mjs','/forum/recipe-photo.mjs'].includes(url.pathname))
        return route.fulfill({contentType:'text/javascript; charset=utf-8',body:file(url.pathname.slice(1))});
      if (url.pathname.endsWith('.css')) return route.fulfill({contentType:'text/css',
        body:url.pathname==='/forum/style.css'?file('forum/style.css'):'[hidden]{display:none!important}'});
      return route.fulfill({status:204});
    } catch (e) {errors.push(e.message);return route.abort();}
  });
  const $ = sel=>page.locator(sel);
  const opt=$('#review-choice');
  const open = async (version,lang='de',category='games',reply=false) => {
    mode=version;
    await page.goto(origin+'/forum/?lang='+lang+'&category='+category+(reply?'&thread=ttk-'+category:''));
    await $(reply?'.reply-header button':'#new').click();
    if (!reply) await $('#title').fill('Eine Spielidee');
  };
  const submit=async()=>{
    await $('#consent').check();
    await $('#send').click();
    await $('#sent').waitFor();
    assert.equal(await opt.isChecked(),false);
    assert.ok(await opt.isDisabled());
    await $('#done').click();
    return sent.at(-1);
  };
  const hidden=async()=>{
    assert.ok(await opt.isHidden());
    assert.ok(await opt.isDisabled());
    assert.equal(await opt.isChecked(),false);
  };
  const fresh=async()=>{
    await opt.waitFor();
    assert.equal(await opt.isChecked(),false);
    assert.ok(await opt.isEnabled());
  };
  const choices=()=>sql.prepare('SELECT count(*) n FROM forum_review_choices').get().n;
  await open(undefined);
  await $('#text').fill('Danke!');
  await hidden();
  assert.equal((await submit()).reviewChoice,undefined);
  sql.exec(file('workers/forum-moderation/schema.sql'));
  await open('shadow-v1');
  await $('#text').fill('Mein erstes Level');
  await fresh();
  await opt.check();
  await $('#title').fill('Andere Idee');
  await fresh();
  await opt.check();
  await $('#nick').fill('Gast');
  await hidden();
  await $('#nick').fill('');
  await fresh();
  await opt.check();
  await $('#original').selectOption('zh');
  await fresh();
  await opt.check();
  await $('#text').fill('Wie baue ich eine Brücke?');
  await fresh();
  await opt.check();
  await $('#cancel').click();
  await $('#new').click();
  await hidden();
  await $('#title').fill('Brücke');
  await $('#text').fill('Wie baue ich eine Brücke?');
  await fresh();
  await opt.check();
  assert.equal((await submit()).reviewChoice,'shadow-v1');
  assert.equal(choices(),1);
  await open('shadow-v1','en','kitchen');
  await $('#text').fill('Potatoes and peas');
  await fresh();
  await opt.check();
  const jpeg=await page.evaluate(()=>{
    const canvas=document.createElement('canvas');
    canvas.width=960;canvas.height=720;
    return canvas.toDataURL('image/jpeg').split(',')[1];
  });
  await $('#recipe-file').setInputFiles({name:'dish.jpg',mimeType:'image/jpeg',buffer:Buffer.from(jpeg,'base64')});
  await hidden();
  await $('#photo-editor').waitFor();
  await hidden();
  await $('#photo-remove').click();
  await fresh();
  await opt.check();
  await $('#recipe-file').setInputFiles({name:'dish.jpg',mimeType:'image/jpeg',buffer:Buffer.from(jpeg,'base64')});
  await $('#photo-editor').waitFor();
  await $('#photo-consent').check();
  await hidden();
  const dish=await submit();
  assert.equal(dish.reviewChoice,undefined);
  assert.ok(dish.photo);
  const forged=await onRequest({
    request:new Request(origin+'/api/forum',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},
      body:JSON.stringify({...dish,requestId:randomUUID(),reviewChoice:'shadow-v1'})}),
    env:{PUBLIC_TRACES_DB:db,FORUM_REVIEW_OFFER:'shadow-v1'}
  });
  assert.equal(forged.status,202);
  assert.equal((await forged.json()).reviewChoice,undefined);
  assert.equal(choices(),1);
  await open('auto-v1');
  await $('#text').fill('Danke!');
  await hidden();
  await open('auto-v1','de','pc',true);
  await $('#text').fill('Danke!');
  await hidden();
  for (const [i,lang] of ['de','en','zh'].entries()) {
    await open('auto-v1',lang,['games','languages','lounge'][i],true);
    const text=['Danke!','Thank you!','谢谢！'][i];
    await $('#text').fill(text);
    await fresh();
    assert.equal(await $('#review-label').innerText(),words.reviewAuto[i]);
    await opt.check();
    await $('#text').fill(text+' ');
    await hidden();
    await $('#text').fill(text);
    await fresh();
    await opt.check();
    assert.equal((await submit()).reviewChoice,'auto-v1');
    assert.equal(await $('#sent [data-i=received]').textContent(),words.receivedAuto[i]);
    assert.equal(choices(),i+2);
  }
  await open('shadow-v1','zh');
  await $('#text').fill('新想法');
  await opt.check();
  mode='auto-v1';
  await submit();
  assert.equal(await $('#sent [data-i=received]').textContent(),words.reviewUnconfirmed[2]);
  assert.equal(choices(),4);
  await open('shadow-v1');
  await $('#text').fill('Nur ein Test');
  await $('#consent').check();
  loseResponse=true;
  await $('#send').click();
  await $('#error').waitFor();
  const id=sent.at(-1).requestId;
  await opt.check();
  assert.equal((await submit()).requestId,id);
  assert.equal(sql.prepare('SELECT count(*) n FROM forum_posts WHERE request_key=?').get(id).n,1);
  assert.equal(choices(),4);
  await page.goto('https://preview.pages.dev/forum/?lang=de&category=games&new=1');
  await $('#notice').filter({hasText:words.preview[0]}).waitFor();
  assert.ok(await $('#new').isHidden());
  await hidden();
  assert.deepEqual(errors,[]);
  console.log('Forum choice UI passed. Three languages, anonymous requests, edits, photos, retries, matching replies, stale offer and preview.');
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME});
  try { await test(browser); } finally { await browser.close(); sql.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
