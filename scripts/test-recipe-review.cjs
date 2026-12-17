const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {chromium} = require('playwright-core');

// All requests are intercepted. No real device credentials, photos, or writes.
const origin = 'https://kitchen.test';
const file = name => readFileSync(join(__dirname,'..',name),'utf8');
const policy = file('_headers').split('/admin/*')[1].match(/^\s*Content-Security-Policy:\s*(.+)$/mi)[1];
const assets = new Set(['/admin/review.mjs','/admin/review.css','/forum/words.mjs']);
const id = 'a94d8b27-3472-48db-9d65-fb7121b6ca40';

async function test(browser) {
  const page = await browser.newPage({viewport:{width:360,height:740},serviceWorkers:'block'});
  page.setDefaultTimeout(7500);
  const errors = [], changes = [];
  page.on('pageerror',error => errors.push(error.message));
  const pictures = await page.evaluate(() => {
    function jpeg(width) {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = 720;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#d9ac52';
      ctx.fillRect(0,0,width,720);
      return canvas.toDataURL('image/jpeg').split(',')[1];
    }
    return [btoa('broken'),jpeg(320),jpeg(960)];
  });
  let photo = pictures[0];
  const recipe = {id,category:'kitchen',thread:'',title:'Apfelmus',body:'Äpfel würfeln und dünsten.',
    language:'de',submitted:1700000000,published:null,children:0,eligible:1,photo:true};
  await page.route('**/*',async route=>{
    const request = route.request();
    const url = new URL(request.url());
    try {
      assert.equal(url.origin,origin);
      if (request.method()==='GET') {
        if (url.pathname==='/admin/') return route.fulfill({contentType:'text/html; charset=utf-8',
          headers:{'Content-Security-Policy':policy},body:file('admin/index.html')});
        if (url.pathname==='/favicon.ico') return route.fulfill({status:204});
        assert.ok(assets.has(url.pathname),'Unexpected asset or preview URL: '+url.pathname);
        return route.fulfill({contentType:url.pathname.endsWith('.mjs')?'text/javascript':'text/css',
          body:file(url.pathname.slice(1))});
      }
      assert.equal(request.url(),origin+'/api/forum-admin');
      assert.equal(request.method(),'POST');
      assert.equal(request.headers()['x-ttk-review'],'1');
      const input=request.postDataJSON();
      if (input.action==='list') {
        const live=Number(!!recipe.published);
        return route.fulfill({json:{pending:1-live,live,items:input.live===!!live?[recipe]:[]}});
      }
      assert.equal(input.id,id);
      if (input.action==='photo') {
        assert.ok(recipe.photo);
        return route.fulfill({json:{jpeg:photo}});
      }
      changes.push(input);
      if (input.action==='approve') {
        assert.equal(input.photoReviewed,true);
        recipe.published=1700000100;
        recipe.children=1;
      } else {
        assert.equal(input.action,'removePhoto');
        recipe.photo=false;
      }
      return route.fulfill({json:{ok:true}});
    } catch (error) {
      errors.push(error.message);
      return route.abort();
    }
  });
  await page.goto(origin+'/admin/');
  const check=page.locator('#photo-reviewed');
  const image=page.locator('#photo-preview img');
  const open=page.getByRole('button',{name:'Rezept und Foto prüfen'});
  const confirm=page.locator('#confirm');
  await open.waitFor();
  assert.equal(await page.locator('#cards img').count(),0);
  for (const invalid of pictures.slice(0,2)) {
    photo=invalid;
    await open.click();
    await page.locator('#photo-status').filter({hasText:'Foto nicht verfügbar'}).waitFor();
    assert.ok(await confirm.isDisabled());
    assert.ok(await check.isHidden());
    assert.equal(await image.count(),0);
    await page.click('#cancel');
  }
  photo=pictures[2];
  for (const cancel of [true,false]) {
    await open.click();
    await image.waitFor();
    assert.deepEqual(await image.evaluate(img=>[img.naturalWidth,img.naturalHeight]),[960,720]);
    assert.ok(await page.locator('#decision').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    assert.ok((await page.textContent('#preview')).includes(recipe.body));
    assert.ok(await confirm.isDisabled());
    assert.ok(!(await check.isChecked()));
    await check.check();
    assert.ok(await confirm.isEnabled());
    assert.deepEqual(changes,[]);
    if (cancel) {
      await page.click('#cancel');
      await image.waitFor({state:'detached'});
    } else await confirm.click();
  }
  await page.locator('#cards article').waitFor({state:'detached'});
  assert.deepEqual(changes,[{action:'approve',id,photoReviewed:true}]);
  await page.click('#live');
  const remove=page.getByRole('button',{name:'Nur Foto entfernen',exact:true});
  await remove.waitFor();
  assert.equal(await page.getByRole('button',{name:'Entfernen',exact:true}).count(),0);
  await remove.click();
  await image.waitFor();
  assert.ok(await check.isHidden());
  assert.match(await page.textContent('#warning'),/Antworten und Freigabestatus bleiben erhalten/);
  await page.click('#cancel');
  await image.waitFor({state:'detached'});
  assert.equal(changes.length,1);
  await remove.click();
  await image.waitFor();
  await confirm.click();
  await page.locator('#status').filter({hasText:'Foto entfernt'}).waitFor();
  assert.equal(await remove.count(),0);
  assert.equal(await page.textContent('#cards h2'),recipe.title);
  assert.deepEqual(changes,[{action:'approve',id,photoReviewed:true},{action:'removePhoto',id}]);
  assert.deepEqual(errors,[]);
  console.log('Recipe moderation passed: admin CSP, private JPEG, corrupt and wrong-size photos, consent check, cancel, approval and photo-only removal with a reply.');
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME});
  try { await test(browser); } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
