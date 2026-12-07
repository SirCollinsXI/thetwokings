'use strict';

// Independent loopback-only browser regression for PR #64.
// No changes to the game, live origin or existing production smoke test.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const { chromium, webkit } = require('playwright-core');

const root = path.resolve(__dirname, '..');
const languages = { de: 'de-DE', en: 'en-US', zh: 'zh-CN' };
const symbols = { star: '★', moon: '☾', cloud: '☁' };
const scoreKey = 'ttk-harbour-v1-ballonfaehre';
const dockKey = 'ttk-seekarte-v1.dock';
const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2',
};

async function serve() {
  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://127.0.0.1');
      const route = decodeURIComponent(url.pathname);
      let file = path.resolve(root, '.' + (route.endsWith('/') ? route + 'index.html' : route));
      if (!file.startsWith(root + path.sep) || req.method !== 'GET') throw Error('Forbidden');
      if (!path.extname(file)) file += '.html';
      const body = await fs.readFile(file);
      res.writeHead(200, { 'content-type': mime[path.extname(file)] || 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end();
    }
  });
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  return { origin: 'http://127.0.0.1:' + server.address().port,
    close: () => new Promise((resolve, reject) => server.close(err => err ? reject(err) : resolve())) };
}

function selector(key) { return '[data-symbol="' + key + '"]'; }

async function target(page, hit) {
  const text = await page.locator('#target').innerText();
  assert.ok(text.startsWith(hit + '/3'), 'Target ordinal: ' + text);
  const keys = Object.keys(symbols).filter(key => text.includes(symbols[key]));
  assert.equal(keys.length, 1, 'Expected one language-independent target glyph');
  assert.equal(await page.locator(selector(keys[0])).isEnabled(), true);
  return keys[0];
}

async function throws(page, expected) {
  const text = await page.locator('#result').innerText();
  assert.deepEqual(text.match(/\d+/g), [String(expected)], 'Exactly one throw counted: ' + text);
}

async function saved(page, expected) {
  assert.deepEqual(await page.evaluate(key => JSON.parse(localStorage.getItem(key)), scoreKey), expected);
  assert.equal(await page.evaluate(key => localStorage.getItem(key), dockKey), '1', 'Old dock save must survive');
}

async function language(page, lang) {
  assert.equal(new URL(page.url()).searchParams.get('lang'), lang);
  assert.equal((await page.locator('html').getAttribute('lang')).split('-')[0], lang);
  assert.equal(await page.locator('[data-lang="' + lang + '"]').getAttribute('aria-pressed'), 'true');
}

async function noOverflow(page) {
  const dimensions = await page.evaluate(() => ({
    width: document.documentElement.scrollWidth, viewport: innerWidth,
  }));
  assert.ok(dimensions.width <= dimensions.viewport + 1, 'Horizontal overflow: ' + JSON.stringify(dimensions));
}

async function checkMotion(page, motion) {
  const initial = await page.locator('.ferry').evaluate(node => {
    const css = getComputedStyle(node);
    const rect = node.getBoundingClientRect();
    return { reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
      name: css.animationName, duration: parseFloat(css.animationDuration),
      transform: css.transform, x: rect.x, y: rect.y };
  });
  assert.equal(initial.reduced, motion === 'reduce');
  if (motion === 'reduce') {
    assert.equal(initial.name, 'none');
    const later = await page.locator('.ferry').evaluate(node => new Promise(resolve => {
      let frames = 0;
      function frame() {
        if (++frames < 12) return requestAnimationFrame(frame);
        const r = node.getBoundingClientRect();
        resolve({ x: r.x, y: r.y, transform: getComputedStyle(node).transform });
      }
      requestAnimationFrame(frame);
    }));
    assert.equal(later.transform, initial.transform);
    assert.ok(Math.hypot(later.x - initial.x, later.y - initial.y) < 0.5, 'Reduced ferry moved');
  } else {
    assert.equal(initial.name, 'swell');
    assert.ok(initial.duration > 0, 'Animation duration must be positive');
    // Prove real rendered movement, not merely a CSS declaration.
    await page.waitForFunction(start => {
      const node = document.querySelector('.ferry');
      const r = node.getBoundingClientRect();
      return getComputedStyle(node).transform !== start.transform
        && Math.hypot(r.x - start.x, r.y - start.y) > 1;
    }, initial, { timeout: 5000 });
  }
}

async function activate(page, locator, touch) {
  if (touch) await locator.tap();
  else {
    await locator.focus();
    await page.keyboard.press('Enter');
  }
}

async function shoot(page, key, touch) {
  const button = page.locator(selector(key));
  assert.equal(await button.isEnabled(), true);
  await page.evaluate(() => { window.__ferryInput.length = 0; });
  if (touch) {
    // A locator.tap() on a continuously moving balloon waits for stability.
    // Instead scroll the stationary stage into view and hit the current
    // rendered centre via the browser touchscreen. No forced or DOM click.
    await page.locator('.water').evaluate(node => node.scrollIntoView({ block: 'center' }));
    const point = await page.waitForFunction(key => {
      const node = document.querySelector('[data-symbol="' + key + '"]');
      const r = node.getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) return false;
      return document.elementFromPoint(x, y)?.closest('[data-symbol]') === node ? { x, y } : false;
    }, key, { timeout: 5000 });
    let position;
    try { position = await point.jsonValue(); } finally { await point.dispose(); }
    await page.touchscreen.tap(position.x, position.y);
  } else {
    await activate(page, button, false);
  }
  const events = await page.evaluate(() => window.__ferryInput);
  const clicks = events.filter(e => e.type === 'click');
  assert.deepEqual(clicks, [{ type: 'click', key, trusted: true }], 'One trusted activation of the intended balloon');
  if (touch) {
    for (const type of ['touchstart', 'touchend']) {
      assert.ok(events.some(e => e.type === type && e.key === key && e.trusted), 'Missing trusted ' + type);
    }
  }
}

async function round(page, touch, lang) {
  await throws(page, 0);
  await saved(page, null);
  const first = await target(page, 1);
  const wrong = Object.keys(symbols).find(key => key !== first);
  await shoot(page, wrong, touch);
  await throws(page, 1);
  assert.equal(await target(page, 1), first, 'Miss must not advance the target');
  assert.equal(await page.locator('[data-symbol]:enabled').count(), 3);
  await saved(page, null);

  // Language switch while a round is active must preserve the target and score.
  const next = Object.keys(languages)[(Object.keys(languages).indexOf(lang) + 1) % 3];
  for (const code of [next, lang]) {
    await activate(page, page.locator('[data-lang="' + code + '"]'), touch);
    await language(page, code);
    assert.equal(await target(page, 1), first);
    await throws(page, 1);
    await noOverflow(page);
  }

  for (let hit = 1; hit <= 3; hit++) {
    const key = await target(page, hit);
    await shoot(page, key, touch);
    await throws(page, hit + 1);
    assert.equal(await page.locator(selector(key)).isDisabled(), true);
    assert.equal(await page.locator('[data-symbol]:enabled').count(), 3 - hit);
    if (hit < 3) await saved(page, null);
  }
  await saved(page, [4]);
  assert.match(await page.locator('#personal-best').innerText(), /\b4\b/);

  await activate(page, page.locator('[data-ranking="ballonfaehre"]'), touch);
  await page.locator('#ttk-ranking[open]').waitFor();
  assert.match(await page.locator('.ranking-score').innerText(), /\b4\b/);
  const fixture = page.locator('.ranking-rows li strong');
  await fixture.waitFor();
  assert.match(await fixture.innerText(), /\b7\b/);
  await activate(page, page.locator('.ranking-close'), touch);
  await page.locator('#ttk-ranking[open]').waitFor({ state: 'detached' });

  // Reset must not erase the existing result; perfect second round sorts scores.
  await activate(page, page.locator('#restart'), touch);
  await throws(page, 0);
  assert.equal(await page.locator('[data-symbol]:enabled').count(), 3);
  await saved(page, [4]);
  for (let hit = 1; hit <= 3; hit++) {
    await shoot(page, await target(page, hit), touch);
    await throws(page, hit);
  }
  await saved(page, [3, 4]);
  await page.reload();
  await page.locator('[data-symbol]').first().waitFor();
  await language(page, lang);
  await throws(page, 0);
  await saved(page, [3, 4]);
  assert.match(await page.locator('#personal-best').innerText(), /\b3\b/);

  await activate(page, page.locator('.home-link'), touch);
  await page.waitForURL(url => /^\/seekarte(?:\.html)?$/.test(url.pathname));
  assert.equal(new URL(page.url()).hash, '#hafen-dosenkai');
  assert.equal(new URL(page.url()).searchParams.get('lang'), lang);
  await saved(page, [3, 4]);
  await activate(page, page.locator('[data-free-game="ballonfaehre"]'), touch);
  await page.waitForURL(url => /^\/ballonfaehre(?:\.html)?$/.test(url.pathname));
  await page.locator('[data-symbol]').first().waitFor();
  await language(page, lang);
  await saved(page, [3, 4]);
}

async function scenario(browser, origin, { lang, width, touch, motion }) {
  const context = await browser.newContext({
    viewport: { width, height: touch ? 844 : 900 },
    isMobile: touch, hasTouch: touch, deviceScaleFactor: touch ? 3 : 1,
    locale: languages[lang], reducedMotion: motion,
    serviceWorkers: 'block',
  });
  const errors = [], writes = [];
  try {
    await context.route('**/*', async route => {
      const req = route.request(), url = new URL(req.url());
      if (req.method() !== 'GET' && req.method() !== 'HEAD') {
        writes.push(req.method() + ' ' + url.pathname);
        return route.abort();
      }
      if (url.origin !== origin) return route.abort();
      if (url.pathname === '/api/bestenliste' && url.searchParams.get('board') === 'ballonfaehre') {
        return route.fulfill({ json: { rows: [{ alias: 0, score: 7 }] } });
      }
      return route.continue();
    });
    await context.addInitScript(({ origin, dockKey }) => {
      if (location.origin !== origin) return;
      // Seed only once. Re-seeding on every navigation could hide data loss.
      if (!sessionStorage.getItem('__ferryTestSeeded')) {
        localStorage.setItem(dockKey, '1');
        sessionStorage.setItem('__ferryTestSeeded', '1');
      }
      window.__ferryInput = [];
      for (const type of ['touchstart', 'touchend', 'click']) {
        document.addEventListener(type, event => {
          const key = event.target.closest?.('[data-symbol]')?.dataset.symbol;
          if (key) window.__ferryInput.push({ type, key, trusted: event.isTrusted });
        }, true);
      }
    }, { origin, dockKey });
    const page = await context.newPage();
    page.on('pageerror', err => errors.push(err.message));
    page.setDefaultTimeout(10000);
    page.setDefaultNavigationTimeout(15000);
    const response = await page.goto(origin + '/dosenkai?lang=' + lang);
    assert.equal(response.status(), 200);
    await saved(page, null);
    await activate(page, page.locator('[data-word="ferry"]'), touch);
    await page.waitForURL(url => /^\/ballonfaehre(?:\.html)?$/.test(url.pathname));
    await page.locator('[data-symbol]').first().waitFor();
    await language(page, lang);
    await noOverflow(page);
    await checkMotion(page, motion);
    await round(page, touch, lang);
    assert.deepEqual(errors, [], 'Uncaught JavaScript errors');
    assert.deepEqual(writes, [], 'No write requests allowed');
  } finally {
    await context.close();
  }
}

async function main() {
  const name = process.argv[2];
  const engines = { chromium, webkit };
  if (!Object.hasOwn(engines, name)) throw Error('Usage: node scripts/test-ballonfaehre-browser.cjs chromium|webkit');
  const site = await serve();
  let browser;
  try {
    browser = await engines[name].launch(name === 'chromium' && process.env.CHROME
      ? { executablePath: process.env.CHROME } : {});
    const cases = [];
    for (const lang of Object.keys(languages)) {
      for (const width of [320, 390]) {
        for (const motion of ['no-preference', 'reduce']) cases.push({ lang, width, motion, touch: true });
      }
      cases.push({ lang, width: 1100, motion: 'no-preference', touch: false });
    }
    const failed = [];
    for (const test of cases) {
      const label = [name, test.lang, test.width + 'px', test.touch ? 'touch' : 'keyboard', test.motion].join(' | ');
      try {
        await scenario(browser, site.origin, test);
        console.log('PASS | ' + label);
      } catch (error) {
        failed.push(label);
        console.error('FAIL | ' + label, error);
      }
    }
    console.log(name + ': ' + (cases.length - failed.length) + '/' + cases.length + ' passed (browser emulation, not real iPhone).');
    assert.deepEqual(failed, [], 'Failed browser scenarios');
  } finally {
    if (browser) await browser.close();
    await site.close();
  }
}

if (require.main === module) main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
