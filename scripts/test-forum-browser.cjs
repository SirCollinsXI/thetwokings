const assert = require('node:assert/strict');
const {once} = require('node:events');
const {readFileSync} = require('node:fs');
const {createServer} = require('node:http');
const {extname, join} = require('node:path');
const {DatabaseSync} = require('node:sqlite');
const {chromium, webkit} = require('playwright-core');
const useWebKit = process.argv.includes('--webkit');

// No deployed site or production binding. Exercise the Pages handler with real
// browser requests, two separate visitors and a disposable SQLite database.
const sql = new DatabaseSync(':memory:');
const db = {
  prepare(query) {
    function bind(...params) {
      return {bind, first: () => sql.prepare(query).get(...params),
        all: () => ({results: sql.prepare(query).all(...params)}),
        run: () => sql.prepare(query).run(...params)};
    }
    return bind();
  },
  batch(statements) {
    sql.exec('BEGIN');
    try {
      const results = statements.map(s => s.all());
      sql.exec('COMMIT');
      return results;
    } catch (error) { sql.exec('ROLLBACK'); throw error; }
  }
};
const assets = new Set([
  '/forum/index.html', '/forum/forum.mjs', '/forum/words.mjs', '/forum/style.css',
  '/forum/recipe-photo.mjs', '/emmas-kueche/index.html', '/emmas-kueche/kitchen.css',
  '/emmas-kueche/kitchen.js', '/emmas-kueche/recipes.js', '/emmas-kueche/moments.js',
  '/emmas-kueche/baggers.svg', '/emmas-kueche/spaghetti.svg',
  '/emmas-kueche/baggers.webp', '/emmas-kueche/spaghetti.webp',
  '/emmas-kueche/tuch.webp', '/emmas-kueche/probe.webp', '/emmas-kueche/teller.webp',
  '/emmas-kueche/zwiebel.webp', '/emmas-kueche/tomaten.webp', '/emmas-kueche/wasser.webp',
  '/emmas-kueche/rinderbraten.js', '/emmas-kueche/rinderbraten.jpg', '/emmas-kueche/rinderbraten.webp',
  '/emmas-kueche/roast-gallery.js',
  '/emmas-kueche/schmoren.webp', '/emmas-kueche/kloesse.webp', '/emmas-kueche/braten-sosse.webp',
  '/homepage-preview.css', '/homepage-dark.css', '/homepage-theme.js', '/kings.css',
  '/two-kings.svg', '/crown.svg', '/assets/kings/icons.svg',
  '/music/catalog.js', '/music/overlay.js', '/music/playback.js', '/music/overlay.css'
]);
const mime = {'.jpg':'image/jpeg', '.css':'text/css', '.svg':'image/svg+xml', '.webp':'image/webp', '.js':'text/javascript',
  '.mjs':'text/javascript', '.html':'text/html', '.woff':'font/woff', '.woff2':'font/woff2'};
const reads = [], writes = [], errors = [];
let offline = false, origin;

async function serve(req, res, onRequest) {
  const url = new URL(req.url, origin);
  assert.equal(url.origin, origin);
  if (url.pathname === '/api/forum') {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const request = new Request(url, {method:req.method, headers:req.headers,
      body:req.method === 'POST' ? Buffer.concat(chunks) : undefined});
    const result = await onRequest({request, env:offline ? {} : {PUBLIC_TRACES_DB:db}});
    const image = result.headers.get('content-type')?.startsWith('image/');
    const content = image ? Buffer.from(await result.arrayBuffer()) : await result.text();
    if (req.method === 'POST') writes.push(result.status);
    else reads.push(url.href + ' ' + (image ? '[image]' : content));
    res.writeHead(result.status, Object.fromEntries(result.headers)).end(content);
    return;
  }
  const path = url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname;
  if (req.method !== 'GET' || !(assets.has(path) || /^\/assets\/kings\/[\w-]+\.woff2?$/.test(path))) {
    res.writeHead(404).end();
    return;
  }
  const bytes = readFileSync(join(__dirname, '..', path));
  res.writeHead(200, {'Content-Type':mime[extname(path)]}).end(bytes);
}

async function visitor(browser, width) {
  const page = await browser.newPage({viewport:{width, height:844}, serviceWorkers:'block'});
  page.setDefaultTimeout(7500);
  page.on('pageerror', e => errors.push(e.message));
  await page.context().route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin === origin) return route.continue();
    errors.push('Off-site request: ' + url.origin);
    return route.abort();
  });
  return page;
}

async function fits(page) {
  assert.ok(await page.evaluate(async () => {
    await document.fonts.ready;
    const dialog = document.querySelector('dialog[open]');
    return document.documentElement.scrollWidth <= innerWidth &&
      (!dialog || (dialog.scrollWidth <= dialog.clientWidth + 1 && dialog.getBoundingClientRect().width <= innerWidth));
  }), 'Horizontal overflow at ' + page.viewportSize().width + 'px on ' + page.url());
}

async function ready(page) {
  await page.locator('#stream[aria-busy="false"]').waitFor();
  assert.equal(await page.locator('#notice').isVisible(), false);
  assert.ok(await page.locator('#new').isEnabled());
  await fits(page);
}

async function submit(page, text, lang, parent = '', category = 'music', withPhoto = false) {
  assert.equal(await page.inputValue('#original'), lang);
  assert.equal(await page.locator('#title').isVisible(), !parent);
  await page.fill('#text', text);
  const consent = page.locator('#consent');
  assert.ok(await consent.evaluate(el => !el.checked && el.validity.valueMissing));
  const before = writes.length;
  await page.click('#send');
  assert.equal(writes.length, before, 'Consent must precede submission');
  assert.ok(await page.locator('#form').isVisible());
  await consent.check();
  if (withPhoto) {
    const rights = page.locator('#photo-consent');
    assert.ok(await rights.evaluate(el => !el.checked && el.validity.valueMissing));
    await page.click('#send');
    assert.equal(writes.length, before, 'General consent cannot authorize the photo');
    assert.ok(await page.locator('#form').isVisible());
    await rights.check();
  }
  await page.click('#send');
  await page.locator('#receipt').waitFor();
  await fits(page);
  assert.deepEqual(writes.slice(before), [202]);
  const withdrawal = new URL(await page.getAttribute('#sent [data-legal]', 'href'), page.url());
  assert.equal(withdrawal.pathname, '/datenschutz.html');
  assert.equal(withdrawal.hash, lang === 'de' ? '#forum' : '#forum-' + lang);
  const receipt = await page.textContent('#receipt');
  const record = sql.prepare('SELECT * FROM forum_posts WHERE request_key = ?').get(receipt);
  assert.equal(record.published_at, null);
  assert.equal(record.thread_id, parent);
  assert.equal(record.body, text);
  assert.equal(record.language, lang);
  assert.equal(record.category, category);
  assert.notEqual(record.public_id, receipt);
  await page.click('#done');
  assert.ok(!page.url().includes(receipt));
  const preview = page.locator('#previews article');
  await preview.waitFor({state:'visible'});
  await page.waitForFunction(()=>document.activeElement===document.querySelector('#previews article'));
  assert.equal(await preview.count(), 1);
  assert.equal(await preview.locator('.body-text').textContent(), text);
  assert.equal(await preview.locator('.body-text').getAttribute('lang'), lang);
  assert.equal(await preview.locator('h3').count(), parent ? 0 : 1);
  if (!parent) assert.equal(await preview.locator('h3').textContent(), record.title);
  assert.ok(!(await preview.textContent()).includes(receipt));
  assert.equal(await preview.locator('a').count(), 0);
  assert.ok(!(await page.textContent('#stream')).includes(text));
  const storage = await page.evaluate(() => JSON.stringify([localStorage,sessionStorage]));
  assert.ok(!storage.includes(receipt) && !storage.includes(text));
  await fits(page);
  return record;
}

function approve(row) {
  assert.equal(sql.prepare('UPDATE forum_posts SET published_at = unixepoch() WHERE public_id = ? AND published_at IS NULL')
    .run(row.public_id).changes, 1);
}

// Exercise the actual browser encoders using only a synthetic two-colour PNG
// and the loopback Pages handler. The selected left crop should be red.
async function recipePhoto(browser) {
  const author = await visitor(browser, 320);
  const reader = await visitor(browser, 390);
  const kitchen = origin + '/emmas-kueche/?lang=de';
  const compose = origin + '/forum/?category=kitchen&lang=de&new=recipe';
  const start = writes.length;
  const posts = [];
  author.on('request', req => {
    if (req.method() === 'POST' && req.url() === origin + '/api/forum') posts.push(req.postDataJSON());
  });
  await author.goto(compose);
  await author.locator('#compose[open] #photo-controls').waitFor();
  const png = await author.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1280;
    canvas.height = 800;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#d84517';
    ctx.fillRect(0,0,640,800);
    ctx.fillStyle = '#1450bb';
    ctx.fillRect(640,0,640,800);
    return canvas.toDataURL('image/png').split(',')[1];
  });
  const file = {name:'synthetic-dish.png', mimeType:'image/png', buffer:Buffer.from(png,'base64')};
  async function pick() {
    await author.setInputFiles('#recipe-file', file);
    await author.locator('#photo-preview').waitFor();
    assert.ok(!(await author.isChecked('#photo-consent')));
    await fits(author);
  }
  await pick();
  await author.check('#photo-consent');
  await author.click('#photo-remove');
  await author.locator('#photo-preview').waitFor({state:'hidden'});
  assert.ok(!(await author.isChecked('#photo-consent')));
  assert.equal(writes.length,start,'Picking and removing a photo must stay local');
  await author.fill('#title','Rezept ohne Bild');
  const plain = await submit(author,'Eine Birne waschen und aufschneiden.','de','','kitchen');
  assert.ok(!Object.hasOwn(posts[0],'photo'));
  approve(plain);

  await author.goto(compose);
  await author.locator('#compose[open] #photo-controls').waitFor();
  await pick();
  await author.check('#photo-consent');
  await author.selectOption('#category','music');
  assert.ok(!(await author.isVisible('#photo-controls')));
  await author.selectOption('#category','kitchen');
  assert.ok(!(await author.isVisible('#photo-preview')));
  await pick();
  await author.check('#photo-consent');
  for (const [id,value] of [['photo-zoom',200],['photo-x',0]]) {
    await author.locator('#' + id).evaluate((input,value) => {
      input.value = String(value);
      input.dispatchEvent(new Event('input',{bubbles:true}));
    },value);
  }
  assert.ok(!(await author.isChecked('#photo-consent')),'A changed crop needs renewed consent');
  await author.waitForFunction(() => {
    const ctx = document.getElementById('photo-preview').getContext('2d');
    const [r,,b] = ctx.getImageData(720,360,1,1).data;
    return r > b + 100;
  });
  assert.equal(writes.length,start+1);
  await author.fill('#title','Tomatensalat mit Bild');
  const recipe = await submit(author,'Eine Portion. Zwei Tomaten würfeln und salzen.','de','','kitchen',true);
  assert.deepEqual(writes.slice(start),[202,202]);
  assert.deepEqual(Object.keys(posts[1].photo).sort(),['consent','jpeg']);
  const {jpeg,consent} = posts[1].photo;
  assert.equal(consent,true);
  assert.ok(!JSON.stringify(posts[1]).includes(file.name));
  const bytes = Buffer.from(jpeg,'base64');
  assert.ok(bytes.length > 0 && bytes.length <= 180000);
  assert.equal(bytes.readUInt16BE(0),0xffd8);
  assert.ok(!(await author.evaluate(() => JSON.stringify([localStorage,sessionStorage]))).includes(jpeg));
  const privateImage = author.locator('#previews article img');
  await privateImage.waitFor();
  assert.ok((await privateImage.getAttribute('src')).startsWith('data:image/jpeg;base64,'));
  const photoURL = origin + '/api/forum?photo=' + recipe.public_id;
  assert.equal((await reader.request.get(photoURL,{maxRedirects:0})).status(),404);
  await reader.goto(kitchen);
  const detail = reader.locator('#contributions details').filter({hasText:recipe.title});
  const plainDetail = reader.locator('#contributions details').filter({hasText:plain.title});
  await plainDetail.waitFor();
  await plainDetail.locator('summary').click();
  assert.equal(await plainDetail.locator('img').count(),0);
  assert.equal(await detail.count(),0,'Pending recipe cannot appear in the cookbook');
  assert.ok(!reads.some(s => s.includes(recipe.title) || s.includes(jpeg) || s.includes(recipe.request_key)));

  async function checkImage(img) {
    await img.scrollIntoViewIfNeeded();
    await img.waitFor();
    assert.equal(await img.evaluate(el=>el.src),photoURL);
    assert.deepEqual(await img.evaluate(async el => {
      await el.decode();
      const ctx = document.createElement('canvas').getContext('2d');
      ctx.drawImage(el,720,360,1,1,0,0,1,1);
      const [r,,b] = ctx.getImageData(0,0,1,1).data;
      return [el.naturalWidth,el.naturalHeight,r > b + 100];
    }),[960,720,true]);
    await fits(reader);
  }
  approve(recipe);
  await reader.reload();
  await detail.locator('summary').click();
  await checkImage(detail.locator('img'));
  await detail.locator('a').click();
  await ready(reader);
  await checkImage(reader.locator('#post-' + recipe.public_id + ' img'));
  await reader.click('.reply-header button');
  assert.ok(!(await reader.isVisible('#photo-controls')));
  assert.ok(!reads.some(s => s.includes(recipe.request_key) || s.includes(jpeg)));
  console.log('Recipe photo passed in ' + browser.browserType().name() +
    '. Local preview, removal, text only, separate consent, pending privacy and 960x720 JPEG in cookbook and thread.');
}

async function run() {
  const {onRequest} = await import('../functions/api/forum.js');
  const server = createServer((req, res) => serve(req, res, onRequest).catch(error => {
    errors.push(error.message);
    res.writeHead(500).end();
  }));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  origin = 'http://127.0.0.1:' + server.address().port;
  let browser;
  try {
    browser = useWebKit ? await webkit.launch() : await chromium.launch({executablePath:process.env.CHROME});
    if (useWebKit) {
      await recipePhoto(browser);
      assert.deepEqual(errors, []);
      return;
    }
    const author = await visitor(browser, 320);
    const reader = await visitor(browser, 390);
    await author.goto(origin + '/forum/?lang=de');
    await ready(author);
    for (const [lang, width, heading] of [['de',320,'Alle Themen'], ['en',1440,'All topics'], ['zh',768,'全部话题']]) {
      await author.setViewportSize({width,height:844});
      await author.click('[data-lang="' + lang + '"]');
      assert.equal(await author.textContent('#heading'), heading);
      assert.equal(await author.locator('html').getAttribute('lang'), lang === 'zh' ? 'zh-CN' : lang);
      assert.equal(await author.locator('#categories a').count(), 10);
      assert.equal(await author.locator('#stream .thread-line').count(), 9);
      for (const href of await author.locator('#categories a, .thread-line').evaluateAll(links => links.map(a => a.href))) {
        assert.equal(new URL(href).searchParams.get('lang'), lang);
      }
      await fits(author);
    }
    await author.setViewportSize({width:320,height:740});
    await author.click('[data-lang="de"]');
    await author.click('#categories [data-topic="music"]');
    await ready(author);
    await author.click('#new');
    await fits(author);
    assert.equal(await author.inputValue('#category'), 'music');
    const title = 'Restlicht im Club?';
    await author.fill('#title', title);
    const post = await submit(author, 'Wie klingt die Maxi auf der Tanzfläche?', 'de');
    assert.equal(post.title, title);
    assert.match(await author.textContent('#previews'), /Nur in diesem Tab/);
    await author.click('[data-lang="en"]');
    assert.match(await author.textContent('#previews'), /Only in this tab/);
    assert.equal(await author.textContent('#previews .body-text'),post.body);
    await author.click('#previews button');
    assert.equal(await author.locator('#previews article').count(),0);

    await reader.goto(origin + '/forum/?lang=zh&category=music');
    await ready(reader);
    const thread = reader.locator('.thread-line').filter({hasText:title});
    assert.equal(await thread.count(), 0);
    assert.equal(await reader.locator('#previews article').count(),0);
    assert.ok(!reads.some(s => s.includes(post.title) || s.includes(post.body)));
    approve(post);
    await reader.reload();
    await ready(reader);
    await thread.click();
    await ready(reader);
    assert.equal(new URL(reader.url()).searchParams.get('thread'), post.public_id);
    assert.equal(await reader.textContent('#heading'), title);
    assert.equal(await reader.textContent('.body-text'), post.body);
    await reader.click('.reply-header button');
    const reply = await submit(reader, '我喜欢这首歌。', 'zh', post.public_id);
    assert.match(await reader.textContent('#previews'), /仅在此标签页可见/);
    await author.clock.install();
    await author.goto(origin + '/forum/?lang=en&category=music&thread=' + post.public_id);
    await ready(author);
    assert.equal(await author.locator('.message').count(), 1);
    assert.equal(await author.locator('#previews article').count(),0);
    assert.ok(!reads.some(s => s.includes(reply.body)));
    await author.clock.fastForward(121000);
    await author.waitForLoadState('networkidle');
    assert.equal(await author.locator('#updates a').count(),0);
    approve(reply);
    await author.click('.reply-header button');
    await author.fill('#text','My unsent draft');
    const beforeDraft = reads.length;
    await author.clock.fastForward(121000);
    assert.equal(await author.inputValue('#text'),'My unsent draft');
    assert.equal(reads.length,beforeDraft,'No polling while writing a reply');
    await author.click('#cancel');
    await author.clock.fastForward(121000);
    await author.locator('#updates a').waitFor();
    assert.equal(await author.textContent('#updates a'),'Show new replies');
    assert.equal(await author.locator('.message').count(),1);
    await author.click('[data-lang="de"]');
    assert.equal(await author.textContent('#updates a'),'Neue Antworten anzeigen');
    assert.equal(new URL(await author.getAttribute('#updates a','href')).searchParams.get('lang'),'de');
    await author.click('[data-lang="en"]');
    await author.click('#updates a');
    await author.locator('#post-' + reply.public_id).waitFor();
    assert.equal(await author.locator('#updates a').count(),0);
    await reader.reload();
    await ready(reader);
    assert.equal(await reader.locator('#previews article').count(),0);
    assert.equal(await reader.locator('.body-text').filter({hasText:reply.body}).count(),1);
    await author.reload();
    await ready(author);
    assert.equal(await author.locator('.message').count(), 2);
    assert.equal(await author.textContent('#post-' + reply.public_id + ' .body-text'), reply.body);
    for (const row of [post, reply]) {
      assert.ok(!reads.some(s => s.includes(row.request_key)), 'Private reference leaked into a public URL or response');
      assert.ok(!(await author.content()).includes(row.request_key));
    }

    await author.click('.reply-header button');
    await author.fill('#text','Keep this draft');
    await author.check('#consent');
    offline = true;
    await author.click('#send');
    await author.locator('#error').waitFor();
    assert.equal(await author.inputValue('#text'),'Keep this draft');
    assert.equal(await author.locator('#previews article').count(),0);
    await reader.goto(origin + '/forum/?lang=en&category=kitchen&new=recipe');
    await reader.locator('#notice button').waitFor();
    assert.ok(!(await reader.isVisible('#compose')));
    assert.ok(await reader.locator('#new').isDisabled());
    await reader.goto(origin + '/forum/?lang=en');
    await reader.locator('#notice button').waitFor();
    assert.ok(await reader.locator('#new').isDisabled());
    assert.equal(await reader.locator('.thread-line').count(), 9);
    await reader.click('.thread-line[data-topic="music"]');
    await reader.locator('#notice button').waitFor();
    assert.ok(await reader.locator('.body-text').isVisible());
    assert.equal(await reader.locator('.reply-header button').count(), 0);
    offline = false;
    await reader.click('#notice button');
    await reader.locator('.reply-header button').waitFor();
    await ready(reader);
    await reader.click('.reply-header button');
    await reader.fill('#text','x'.repeat(1200));
    await reader.click('#code-block');
    assert.ok(await reader.isVisible('#error'));
    assert.equal(await reader.inputValue('#text'),'x'.repeat(1200));
    await reader.fill('#text','');
    await reader.click('#code-block');
    assert.equal(await reader.inputValue('#text'),'```\n\n```');
    assert.equal(await reader.locator('#text').evaluate(el=>el.selectionStart),4);
    const snippet = 'x = 5\nprint(x & 1)\n# ' + 'a'.repeat(130);
    await reader.fill('#text','Intro\n' + snippet + '\nEnd');
    await reader.locator('#text').evaluate((el,n)=>el.setSelectionRange(6,6+n),snippet.length);
    await reader.click('#code-block');
    const marked = 'Intro\n```\n' + snippet + '\n```\nEnd';
    assert.equal(await reader.inputValue('#text'),marked);
    assert.equal(await reader.textContent('#length'),marked.length + ' / 1200');
    await reader.check('#consent');
    await reader.click('#send');
    await reader.locator('#receipt').waitFor();
    const codeRow = sql.prepare('SELECT * FROM forum_posts WHERE request_key=?').get(await reader.textContent('#receipt'));
    assert.equal(codeRow.body,marked);
    assert.equal(codeRow.published_at,null);
    await reader.click('#done');
    assert.equal(await reader.textContent('#previews pre code'),snippet);
    assert.deepEqual(await reader.locator('#previews .body-text p').allTextContents(),['Intro','End']);
    assert.equal(await reader.locator('#stream pre').count(),0);
    await fits(reader);
    approve(codeRow);
    await reader.reload();
    await ready(reader);
    assert.equal(await reader.textContent('#post-'+codeRow.public_id+' pre code'),snippet);
    assert.equal(await reader.locator('#previews article').count(),0);
    for (const [lang, heading, hint] of [['en','Submit a recipe','servings'],['zh','提交食谱','份数'],['de','Rezept einreichen','Portionen']]) {
      await author.goto(origin + '/forum/?category=kitchen&lang=' + lang + '&new=recipe');
      await author.locator('#compose[open]').waitFor();
      await fits(author);
      assert.equal(await author.textContent('#compose-title'), heading);
      assert.equal(await author.inputValue('#category'), 'kitchen');
      assert.ok((await author.textContent('#recipe-hint')).includes(hint));
      assert.ok(!new URL(author.url()).searchParams.has('new'));
      assert.equal(await author.getAttribute('#kitchen-link','href'), origin + '/emmas-kueche/?lang=' + lang);
      assert.ok(!(await author.isVisible('#code-block')));
      assert.ok(!(await author.isVisible('#sketch')));
    }
    await author.fill('#title','Apfelsalat');
    await author.selectOption('#category','music');
    assert.ok(!(await author.isVisible('#recipe-hint')));
    assert.ok(await author.isVisible('#code-block'));
    await author.selectOption('#category','kitchen');
    assert.ok(await author.isVisible('#recipe-hint'));
    const recipe = await submit(author, '1 Portion. 1 Apfel, 1 TL Zitronensaft. Apfel würfeln und mischen.', 'de', '', 'kitchen');
    assert.equal(recipe.title,'Apfelsalat');
    await reader.goto(origin + '/forum/?category=kitchen&lang=de');
    await ready(reader);
    assert.ok(!(await reader.textContent('#stream')).includes(recipe.title));
    approve(recipe);
    await reader.reload();
    await ready(reader);
    await reader.locator('.thread-line').filter({hasText:recipe.title}).click();
    await ready(reader);
    await reader.click('.reply-header button');
    assert.ok(!(await reader.isVisible('#recipe-hint')));
    assert.equal(await reader.inputValue('#category'), 'kitchen');
    assert.deepEqual(writes, [202,202,503,202,202]);
    await recipePhoto(browser);
    assert.deepEqual(errors, []);
    console.log('Offline forum UI passed. Three languages, 320–1440px, consent, moderation, reply, receipt privacy, outage and retry.');
  } finally {
    await browser?.close();
    server.close();
    sql.close();
  }
}
run().catch(error => { console.error(error, errors); process.exitCode = 1; });
