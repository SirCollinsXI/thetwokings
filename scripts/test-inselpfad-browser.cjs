const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const { setTimeout: pause } = require('node:timers/promises');
const { chromium } = require('playwright-core');
const testSeaRoutes = require('./test-seekarte-routes.cjs');

const siteRoot = process.cwd();
const titles = { de: 'Die Gezeitenpost', en: 'The Tide Post', zh: '潮汐邮局' };
const languages = Object.keys(titles);
const chartEntry = '#cards a[href*="seekarte"]';
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.avif': 'image/avif', '.json': 'application/json', '.woff2': 'font/woff2',
};

// Pages exposes static HTML under extensionless paths. Keep the PR test on loopback.
async function startLocalSite() {
  const server = http.createServer(async (req, res) => {
    try {
      const route = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      const relative = route.endsWith('/') ? route + 'index.html' : route;
      let file = path.resolve(siteRoot, '.' + relative);
      if (!file.startsWith(siteRoot + path.sep)) throw new Error('Outside site');
      if (!path.extname(file)) file += '.html';
      const body = await fs.readFile(file);
      res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end();
    }
  });
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  return { origin: 'http://127.0.0.1:' + server.address().port, close: () => server.close() };
}

async function waitForProduction(origin) {
  const files = [
    'inselpfad.css', 'inselpfad.js', 'inselpfad-kern.js', 'inselpfad-szene.js',
    'archiv/archive.js', 'seekarte.js', 'seekarte-progress.js',
    'ballonfaehre.html', 'ballonfaehre.css', 'ballonfaehre.js',
    'hinter-der-mauer.html', 'hinter-der-mauer.css', 'hinter-der-mauer.js',
    'tor-der-balliste.html', 'tor-der-balliste.css', 'tor-der-balliste.js',
  ];
  const normalize = source => source.replace(/\r\n/g, '\n');
  const expected = new Map(await Promise.all(files.map(async file => [
    file, normalize(await fs.readFile(path.join(siteRoot, file), 'utf8')),
  ])));
  const revision = process.env.GITHUB_SHA || 'verify';
  let lastError;
  for (let attempt = 1; attempt <= 36; attempt++) {
    try {
      await Promise.all(['', ...files].map(async file => {
        const url = new URL('/' + file, origin);
        url.searchParams.set('_release', revision + '-' + attempt);
        const response = await fetch(url, { signal: AbortSignal.timeout(6000) });
        assert.equal(response.status, 200, url.pathname);
        const text = await response.text();
        if (file) {
          assert.ok(normalize(text) === expected.get(file), 'Release pending at /' + file);
        } else {
          assert.doesNotMatch(text, /href=["'][^"']*seekarte(?:\.html)?(?:[?#][^"']*)?["']/, 'Waiting for sea chart to move to archive');
          assert.ok(!text.includes('id="bogen-probe"'), 'Waiting for the single homepage games entry');
        }
      }));
      console.log('Homepage and current Inselpfad assets have reached ' + origin);
      return;
    } catch (error) {
      lastError = error;
      if (attempt < 36) await pause(8000);
    }
  }
  throw new Error('Timed out waiting for the production deployment: ' + lastError.message);
}

async function tabTo(page, target) {
  await target.waitFor();
  // The native controls of a video all report the same activeElement.
  // Keep tabbing through them; the bound still detects unreachable targets.
  for (let count = 0; count <= 180; count++) {
    if (await target.evaluate(el => el === document.activeElement || el.contains(document.activeElement))) return;
    if (count < 180) await page.keyboard.press('Tab');
  }
  throw new Error('Keyboard focus cannot reach ' + target);
}

async function checkRound(page, touch) {
  const board = page.locator('#board');
  const signal = page.locator('#signal[role="status"]');
  const turn = page.locator('#turn');
  const attr = name => board.getAttribute('data-' + name);
  const event = () => signal.getAttribute('data-event');
  const assertTurn = async n => assert.equal((await turn.innerText()).trim(), String(n));
  const marks = () => page.locator('.postmarks [data-earned="true"]').evaluateAll(
    nodes => nodes.map(node => node.id)
  );
  const goal = () => board.locator('.delivery-goal').getAttribute('data-terrain');
  async function activate(button) {
    if (touch) return button.tap();
    await tabTo(page, button);
    await page.keyboard.press('Enter');
  }
  async function move(direction) {
    if (touch) return page.locator('#direction-pad button[data-dir="' + direction + '"]').tap();
    await tabTo(page, board);
    const key = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' }[direction];
    await page.keyboard.press(key);
  }
  async function assertStart() {
    assert.equal(await attr('status'), 'playing');
    assert.equal(await attr('x'), '0');
    assert.equal(await attr('y'), '3');
    assert.equal(await attr('carrying'), 'false');
    assert.equal(await goal(), 'post');
    await assertTurn(0);
  }
  await board.waitFor();
  await board.locator('canvas.map-art').waitFor();
  assert.equal(await attr('painted'), 'true');
  await assertStart();
  assert.deepEqual(await marks(), []);
  if (touch) await move('left');
  else await page.keyboard.press('ArrowLeft');
  assert.equal(await event(), 'edge');
  await assertTurn(0);
  if (touch) {
    await board.locator('button.tile[data-x="0"][data-y="2"]').tap();
  } else {
    await move('up');
  }
  await move('up');
  assert.equal(await attr('carrying'), 'true');
  assert.equal(await event(), 'parcel');
  assert.equal(await goal(), 'beacon');
  await move('down');
  assert.equal(await page.locator('#wait.tide-window').count(), 1);
  await move('right');
  assert.equal(await event(), 'tide');
  assert.equal(await attr('tide'), 'high');
  await assertTurn(3);
  await activate(page.locator('#wait'));
  assert.equal(await page.locator('#wait.tide-window').count(), 0);
  await assertTurn(4);
  for (let i = 0; i < 4; i++) {
    if (touch) await move('right');
    else await page.keyboard.press('ArrowRight');
  }
  assert.equal(await attr('status'), 'won');
  assert.equal(await event(), 'won');
  assert.ok((await signal.innerText()).trim());
  await assertTurn(8);
  assert.deepEqual(await marks(), ['reef-stamp']);
  assert.equal(await board.locator('.delivery-goal').count(), 0);
  const second = new URL(await page.locator('#second-mission').getAttribute('href'), page.url());
  assert.equal(second.pathname, '/faehrpost/');
  assert.equal(second.searchParams.get('mission'), 'zwei-briefe');
  assert.equal(second.searchParams.get('lang'), (await page.locator('html').getAttribute('lang')).split('-')[0]);
  // A slow delivery still completes the expedition, without awarding a speed stamp.
  for (const extraTurn of [true, false]) {
    await activate(page.locator('#reset'));
    await assertStart();
    assert.deepEqual(await marks(), ['reef-stamp']);
    if (extraTurn) await activate(page.locator('#wait'));
    for (const direction of ['up','up','up','right','right','right','right','down','down']) {
      await move(direction);
    }
    assert.equal(await attr('status'), 'won');
    await assertTurn(extraTurn ? 10 : 9);
    assert.deepEqual(await marks(), extraTurn ? ['reef-stamp'] : ['ridge-stamp','reef-stamp']);
  }
  // The new route has a separate time budget and never submits a new expedition score.
  const saved = await page.evaluate(() => localStorage.getItem('ttk-seekarte-v1.post'));
  await activate(page.locator('#express'));
  assert.equal(await attr('mission'), 'express');
  assert.equal(await attr('x'), '4');
  await assertTurn(0);
  const wait = () => activate(page.locator('#wait'));
  async function route(steps) {
    for (const step of steps) {
      if (step === 'w') await wait();
      else await move({u:'up',d:'down',l:'left',r:'right'}[step]);
    }
  }
  await route('lwll');
  assert.equal(await board.locator('.submerged').count(), 1);
  await move('right');
  await assertTurn(4);
  await route('wwwwwwwww');
  assert.equal(await attr('status'), 'missed');
  await assertTurn(13);
  await activate(page.locator('#reset'));
  assert.equal(await board.locator('.submerged').count(), 0);
  await route('lwlllwuurrrr');
  assert.equal(await attr('status'), 'won');
  await assertTurn(12);
  await activate(page.locator('#reset'));
  await route('ldllulrwrrruu');
  assert.equal(await attr('status'), 'won');
  await assertTurn(13);
  assert.equal(await page.evaluate(() => localStorage.getItem('ttk-seekarte-v1.post')), saved);
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await activate(page.locator('#standard'));
  await assertStart();
  assert.deepEqual(await marks(), ['ridge-stamp','reef-stamp']);
}

async function testGame(browser, origin, lang, touch) {
  const viewport = touch ? { width: 390, height: 844 } : { width: 1440, height: 900 };
  const ctx = await browser.newContext({
    viewport,
    isMobile: touch, hasTouch: touch, locale: lang === 'zh' ? 'zh-CN' : lang,
  });
  try {
    // Test the visitor's music-off navigation; continuous playback has its own
    // default-on coverage in test-music-overlay.cjs.
    await ctx.addInitScript(() => {
      try { sessionStorage.setItem('ttk.music.autostart', 'off'); } catch (_) {}
    });
    const page = await ctx.newPage();
    page.setDefaultTimeout(8000);
    const response = await page.goto(origin + '/?lang=' + lang + '#spiele', { waitUntil: 'domcontentloaded' });
    assert.equal(response.status(), 200);
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    async function follow(link) {
      await link.waitFor();
      if (touch) await link.tap();
      else {
        await tabTo(page, link);
        await page.keyboard.press('Enter');
      }
    }
    assert.equal(await page.locator('a[href*="seekarte"]').count(), 0);
    await follow(page.locator('footer [data-copy="archiveLabel"]'));
    await page.waitForURL(url => url.pathname === '/archiv/' && url.searchParams.get('lang') === lang);
    const chart = page.locator(chartEntry);
    await chart.waitFor();
    assert.equal(await chart.count(), 1);
    await follow(chart);
    await page.waitForURL(url => /^\/seekarte(?:\.html)?$/.test(url.pathname));
    await page.locator('#pin-post').waitFor({ state: 'attached' });
    const courier = page.locator('[data-free-game="inselpfad"]');
    const target = new URL(await courier.getAttribute('href'), page.url());
    assert.equal(target.origin, origin);
    assert.match(target.pathname, /^\/inselpfad(?:\.html)?$/);
    assert.equal(target.searchParams.get('lang'), lang);
    await follow(courier);
    await page.waitForURL(url => /^\/inselpfad(?:\.html)?$/.test(url.pathname));
    assert.equal(new URL(page.url()).origin, origin);
    assert.equal(new URL(page.url()).searchParams.get('lang'), lang);
    await page.locator('#board').waitFor();
    const documentLang = () => page.locator('html').getAttribute('lang');
    assert.equal((await documentLang()).split('-')[0], lang);
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(width <= viewport.width + 1, 'Horizontal overflow: ' + width + ' at ' + viewport.width);
    await checkRound(page, touch);
    const heading = (await page.locator('h1').innerText()).trim();
    assert.equal(heading, titles[lang]);
    const nextLang = languages[(languages.indexOf(lang) + 1) % languages.length];
    const switcher = page.locator('[data-lang="' + nextLang + '"]');
    if (touch) {
      await switcher.tap();
    } else {
      await tabTo(page, switcher);
      await page.keyboard.press('Enter');
    }
    await page.waitForFunction(code => document.documentElement.lang.split('-')[0] === code, nextLang);
    assert.equal((await page.locator('h1').innerText()).trim(), titles[nextLang]);
    const back = new URL(await page.locator('#home').getAttribute('href'), page.url());
    assert.equal(back.origin, origin);
    assert.equal(back.pathname, '/');
    assert.equal(back.hash, '#spiele');
    assert.equal(back.searchParams.get('lang'), nextLang);
    assert.deepEqual(errors, []);
    console.log([touch ? '390px touch' : '1440px keyboard', lang, heading, 'win/reset/language OK'].join(' | '));
  } finally {
    await ctx.close();
  }
}

async function main() {
  const live = process.env.INSELPFAD_PRODUCTION === '1';
  const localSite = await startLocalSite();
  const site = live ? { origin: 'https://thetwokings.de' } : localSite;
  let browser;
  try {
    if (live) await waitForProduction(site.origin);
    browser = await chromium.launch({ executablePath: process.env.CHROME });
    await testSeaRoutes(browser, localSite.origin);
    await testSeaRoutes.balloonFerry(browser, site.origin);
    await testSeaRoutes.wallArc(browser, site.origin);
    await testSeaRoutes.ballistaGate(browser, site.origin);
    const direct = await browser.newPage();
    const response = await direct.goto(site.origin + '/inselpfad', { waitUntil: 'domcontentloaded' });
    assert.equal(response.status(), 200);
    await direct.locator('#board').waitFor();
    await direct.close();
    for (const touch of [false, true]) {
      for (const lang of languages) await testGame(browser, site.origin, lang, touch);
    }
  } finally {
    if (browser) await browser.close();
    localSite.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
