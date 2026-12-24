'use strict';
// node scripts/test-wilson-nachtschicht.cjs chromium|webkit [https://preview-or-production]
// Local files are served in memory to give the isolated storageState a real origin.
// Touch and viewport simulation do not constitute a physical device test.
const assert = require('node:assert/strict');
const { existsSync } = require('node:fs');
const { join } = require('node:path');
const { setTimeout: wait } = require('node:timers/promises');
const engine = process.argv[2] || 'chromium';
assert.ok(['chromium', 'webkit'].includes(engine));
const remote = process.argv[3];
const origin = new URL(remote || 'https://nacht.invalid').origin;
const entry = '/wilson-lernlabor/nachtschicht';
const files = join(__dirname, '../wilson-lernlabor');
const languages = ['de', 'en', 'zh'];
const old = {
  'ttk-wilson-im-mission-v1': JSON.stringify({
    version: 1, phase: 'explore', language: 'de', selected: 'hopper',
    explored: ['hopper'], elapsedMs: 4567, view: {chapter: 0, step: 1}
  }, null, 2),
  'ttk.m01.reference.v1': JSON.stringify({
    version: 1, settings: {
      tool: 'guide', scenario: 'clean', start: 0, force: 40, speed: 40, timeout: 500, variant: 2
    }
  })
};
const storageState = preference => ({cookies: [], origins: [{origin, localStorage:
  Object.entries(preference ? {...old, 'ttk-home-theme': preference} : old)
    .map(([name,value]) => ({name,value}))}]});

async function fromDisk(route) {
  const url = new URL(route.request().url());
  const pathName = url.pathname.replace(/\/(nachtschicht|werkzeugschliessen)$/, '/$1.html');
  const file = pathName.match(/^\/wilson-lernlabor\/((?:ttk-schliessen\/)?[\w.-]+\.(?:html|css|js|svg|webp))$/);
  if (url.origin !== origin || !file) return route.abort();
  const path = join(files, file[1]);
  if (!existsSync(path)) return route.fulfill({status: 404, body: ''});
  return route.fulfill({path});
}

async function exercise(browser, lang, width, colorScheme, blocked = false) {
  const touch = width === 390;
  // Explicit site preference must beat a contradictory OS appearance.
  const preference = blocked ? null : colorScheme;
  const system = blocked ? colorScheme : colorScheme === 'light' ? 'dark' : 'light';
  const label = [engine, lang, width, colorScheme, blocked ? 'blocked scene.js' : 'regular'].join(' ');
  const ctx = await browser.newContext({
    storageState: storageState(preference), viewport: {width, height: touch ? 844 : 800},
    hasTouch: touch, isMobile: touch, colorScheme: system, serviceWorkers: 'block', reducedMotion: 'reduce'
  });
  const page = await ctx.newPage();
  const errors = [];
  let interrupted = false;
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(15000);
  if (!remote) await page.route('**/*', fromDisk);
  if (blocked) await page.route(/\/scene\.js(?:\?|$)/, route => {
    interrupted = true;
    return route.abort();
  });
  const el = id => page.locator('#' + id);
  const checkStorage = async () => {
    const raw = await page.evaluate(keys =>
      Object.fromEntries(keys.map(k => [k,localStorage.getItem(k)])), Object.keys(old));
    assert.deepEqual(raw, old, label + ' altered prior progress');
    assert.equal(await page.evaluate(() => localStorage.getItem('ttk-home-theme')), preference);
  };
  const checkTheme = async m01 => {
    const root = page.locator('html');
    // Nachtschicht has a media-query palette without a color-scheme token in system mode.
    // Assert the actual palette in every mode, and the token when explicitly set.
    if (m01 || preference) assert.equal(await root.evaluate(node => getComputedStyle(node).colorScheme),
      colorScheme, label + ' ignored site appearance');
    assert.equal(await root.evaluate(node => getComputedStyle(node).getPropertyValue('--bg').trim()),
      m01 ? colorScheme === 'dark' ? '#081a21' : '#edf1ee' :
        colorScheme === 'dark' ? '#08191d' : '#f4f4eb');
  };
  const state = async name => {
    await page.locator('body[data-step="' + name + '"]').waitFor({state: 'attached'});
    assert.deepEqual(errors, [], label);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      label + ' horizontal overflow at ' + name);
  };
  const action = async (id, next) => {
    // A deliberate action follows the accidental double-tap window.
    await wait(360);
    if (touch) await el(id).tap();
    else await el(id).press('Enter');
    await state(next);
  };
  try {
    const url = new URL(entry + (remote ? '' : '.html'), origin);
    url.searchParams.set('lang', lang);
    url.searchParams.set('from', blocked ? 'homepage-preview' : 'homepage');
    const response = await page.goto(url.href, {timeout: 35000});
    assert.equal(response.status(), 200);
    await state('intro');
    await page.locator('body[data-view="webgl"], body[data-view="fallback"]').waitFor({state:'attached'});
    const view = await page.locator('body').getAttribute('data-view');
    if (blocked) {
      assert.ok(interrupted, 'scene.js was not intercepted');
      assert.equal(view, 'fallback');
    }
    assert.equal((await page.locator('html').getAttribute('lang')).split('-')[0], lang);
    const back = new URL(await el('back').getAttribute('href'), page.url());
    assert.equal(back.origin, origin);
    assert.equal(back.pathname, blocked ? '/homepage-preview.html' : '/');
    assert.equal(back.hash, '#welten');
    assert.equal(back.searchParams.get('lang'), lang);
    await checkStorage();
    await checkTheme(false);
    assert.ok(await el('follow').evaluate(b => {
      const r = b.getBoundingClientRect();
      return r.top >= 0 && r.bottom <= innerHeight + 1 && r.height >= 42 &&
        b.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
    }), label + ' primary action is not fully available');
    const caption = (await el('follow').innerText()).trim();
    assert.ok(caption, label);
    if (touch) {
      // Trigger both actions synchronously: rendering/CPU speed must not hide a missing guard.
      await page.evaluate(() => {
        document.querySelector('#follow').click();
        document.querySelector('#cycle').click();
      });
      await wait(370);
      await state('path');
    } else await action('follow', 'path');
    await action('cycle', 'cycle');
    await action('skip', 'ring');
    await checkStorage();
    await action('case', 'case');
    await action('lost', 'case');
    await el('feedback').waitFor();
    assert.ok((await el('feedback').innerText()).trim());
    assert.ok(!await el('probe').isVisible(), label + ' solution revealed too early');
    await action('radio', 'case');
    assert.equal(new URL(page.url()).hash, '', label + ' wrong answer must not set the checkpoint');
    const historyLength = await page.evaluate(() => history.length);
    await action('stop', 'solved');
    await el('probe').waitFor();
    assert.equal(new URL(page.url()).hash, '#fall-2', label + ' solved checkpoint missing');
    assert.equal(await page.evaluate(() => history.length), historyLength, label + ' checkpoint must not add an extra Back step');
    // Simulate an interrupted mobile session, before opening M01.
    await page.reload({timeout:35000});
    await state('solved');
    await el('probe').waitFor();
    assert.equal((await page.locator('html').getAttribute('lang')).split('-')[0], lang);
    await checkTheme(false);
    await checkStorage();
    const probe = new URL(await el('probe').getAttribute('href'), page.url());
    assert.equal(probe.origin, origin);
    assert.match(probe.pathname, /^\/wilson-lernlabor\/werkzeugschliessen(?:\.html)?$/);
    assert.equal(probe.searchParams.get('lang'), lang);
    assert.equal(probe.searchParams.get('mode'), 'probe');
    assert.equal(probe.searchParams.get('from'), blocked ? 'nachtschicht-preview' : 'nachtschicht');
    await wait(360);
    if (touch) await el('probe').tap();
    else await el('probe').press('Enter');
    await page.locator('#filmProbe[aria-pressed="true"]').waitFor();
    await checkTheme(true);
    if (touch && lang === 'de') {
      // Changing the system or another same-origin tab must update appearance
      // without changing the open exercise or the selected obstacle.
      const other = colorScheme === 'light' ? 'dark' : 'light';
      await page.emulateMedia({colorScheme: blocked ? other : colorScheme});
      await page.waitForFunction(mode => document.documentElement.dataset.theme === mode,
        blocked ? other : colorScheme);
      await page.emulateMedia({colorScheme: system});
      await page.waitForFunction(mode => document.documentElement.dataset.theme === mode, colorScheme);
      if (!blocked) {
        const peer = await ctx.newPage();
        try {
          if (!remote) await peer.route('**/*', fromDisk);
          await peer.goto(url.href);
          await peer.evaluate(value => localStorage.setItem('ttk-home-theme',value), other);
          await page.waitForFunction(mode => document.documentElement.dataset.theme === mode, other);
          await peer.evaluate(value => localStorage.setItem('ttk-home-theme',value), preference);
          await page.waitForFunction(mode => document.documentElement.dataset.theme === mode, colorScheme);
        } finally { await peer.close(); }
      }
      await checkTheme(true);
      assert.equal(await el('filmProbe').getAttribute('aria-pressed'), 'true');
    }
    await el('paperProbe').click();
    await page.locator('#paperProbe[aria-pressed="true"]').waitFor();
    const altLang = lang === 'de' ? 'zh' : 'de';
    await page.locator('[data-lang="' + altLang + '"]').click();
    const returnUrl = new URL(await el('back').getAttribute('href'), page.url());
    assert.equal(returnUrl.origin, origin);
    assert.equal(returnUrl.pathname, entry);
    assert.equal(returnUrl.searchParams.get('lang'), altLang);
    assert.equal(returnUrl.hash, '#fall-2');
    if (touch) await el('back').tap();
    else await el('back').press('Enter');
    await state('solved');
    await checkTheme(false);
    assert.equal((await page.locator('html').getAttribute('lang')).split('-')[0], altLang);
    await page.locator('[data-lang="' + lang + '"]').click();
    assert.equal(new URL(await el('back').getAttribute('href'), page.url()).href, back.href);
    await checkStorage();
    // Read the rendered plot independently of the game's scoring model.
    const traces = async () => page.locator('#traces polyline').evaluateAll(lines =>
      lines.map(line => Array.from(line.points, point => [point.x, point.y])));
    await action('challenge', 'read');
    const first = await traces();
    const seen = new Set();
    for (let n = 1; n <= 3; n++) {
      const pair = await traces();
      const arrivals = pair.map(points => points.find(([x,y]) => y === 52)?.[0] ?? Infinity);
      seen.add(arrivals.filter(Number.isFinite).length);
      const [a,b] = arrivals;
      const correct = a === b ? 'neither' : a < b ? 'traceA' : 'traceB';
      assert.equal(await el('number').innerText(), n + ' / 3');
      assert.ok(await el('traces').isVisible());
      if (n === 1) {
        const other = lang === 'de' ? 'en' : 'de';
        await page.locator('[data-lang="' + other + '"]').click();
        assert.deepEqual(await traces(), pair);
        await page.locator('[data-lang="' + lang + '"]').click();
        await action(correct === 'traceA' ? 'traceB' : 'traceA', 'reveal');
      } else {
        await action(correct, 'reveal');
      }
      const answerLabel = await el(correct).textContent();
      assert.ok((await el('title').innerText()).endsWith(answerLabel));
      assert.ok((await el('label').textContent()).includes((n - 1) + '/3'));
      assert.deepEqual(await traces(), pair);
      if (n < 3) await action('advance', 'read');
    }
    assert.deepEqual([...seen].sort(), [0,1,2]);
    await action('advance', 'read');
    assert.notDeepEqual(await traces(), first);
    assert.ok((await el('label').textContent()).includes('0/3'));
    await wait(360);
    await page.evaluate(() => {
      document.getElementById('traceA').click();
      document.getElementById('advance').click();
    });
    await state('reveal');
    assert.equal(await el('number').innerText(), '1 / 3');
    await action('finish', 'solved');
    await el('probe').waitFor();
    assert.equal(new URL(page.url()).hash, '#fall-2');
    await action('again', 'intro');
    assert.equal(new URL(page.url()).hash, '');
    // Deliberately restarting removes the solved checkpoint, including on reload.
    await page.reload({timeout:35000});
    await state('intro');
    await action('follow', 'path');
    await checkStorage();
    if (blocked) {
      await action('cycle', 'cycle');
      await page.reload({timeout:35000});
      await state('intro');
      await checkStorage();
    }
    console.log('PASS', label, view);
    return caption;
  } catch (e) {
    console.error(label, 'at', page.url(), errors);
    throw e;
  } finally { await ctx.close(); }
}

(async () => {
  const browser = await require('playwright-core')[engine].launch({headless:true});
  try {
    for (const width of [390,1280]) for (const scheme of ['light','dark']) {
      const labels = new Set();
      for (const lang of languages) labels.add(await exercise(browser,lang,width,scheme));
      assert.equal(labels.size, languages.length, 'Start action must be localized');
    }
    await exercise(browser,'de',390,'dark',true);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
