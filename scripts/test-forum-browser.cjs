const assert = require('node:assert/strict');
const {once} = require('node:events');
const {readFileSync} = require('node:fs');
const {createServer} = require('node:http');
const {extname, join} = require('node:path');
const {DatabaseSync} = require('node:sqlite');
const {chromium} = require('playwright-core');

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
  '/homepage-preview.css', '/homepage-dark.css', '/homepage-theme.js', '/kings.css',
  '/two-kings.svg', '/crown.svg', '/assets/kings/icons.svg',
  '/music/catalog.js', '/music/overlay.js', '/music/playback.js', '/music/overlay.css'
]);
const mime = {'.css':'text/css', '.svg':'image/svg+xml', '.js':'text/javascript',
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
    const content = await result.text();
    if (req.method === 'POST') writes.push(result.status);
    else reads.push(url.href + ' ' + content);
    res.writeHead(result.status, Object.fromEntries(result.headers)).end(content);
    return;
  }
  const path = url.pathname === '/forum/' ? '/forum/index.html' : url.pathname;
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

async function submit(page, text, lang, parent = '', category = 'music') {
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
    browser = await chromium.launch({executablePath:process.env.CHROME});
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
    assert.deepEqual(errors, []);
    console.log('Offline forum UI passed. Three languages, 320–1440px, consent, moderation, reply, receipt privacy, outage and retry.');
  } finally {
    await browser?.close();
    server.close();
    sql.close();
  }
}
run().catch(error => { console.error(error, errors); process.exitCode = 1; });
