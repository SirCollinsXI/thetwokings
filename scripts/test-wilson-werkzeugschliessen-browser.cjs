'use strict';
const assert = require('node:assert/strict');
const { join } = require('node:path');
const { pathToFileURL } = require('node:url');
const engine = process.argv[2];
assert.ok(['chromium', 'webkit'].includes(engine));
const url = pathToFileURL(join(__dirname, '../wilson-lernlabor/werkzeugschliessen.html'));

// These viewport and touch checks do not replace testing on physical phones.
async function exercise(browser, width, height, lang) {
  const mobile = width < 600;
  const page = await browser.newPage({
    viewport: { width, height }, hasTouch: mobile, isMobile: mobile,
    colorScheme: width === 390 ? 'dark' : 'light', reducedMotion: 'reduce'
  });
  const errors = [];
  const context = engine + ' ' + lang + ' ' + width;
  const el = selector => page.locator(selector);
  const press = selector => mobile ? el(selector).tap() : el(selector).click();
  const range = (id, value) => el('#' + id).evaluate((input, n) => {
    input.value = String(n);
    if (input.valueAsNumber !== n) throw Error(input.id + ' cannot be set to ' + n);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }, value);
  const language = async code => {
    const back = await el('#back').getAttribute('href');
    assert.ok(back.endsWith('?lang=' + code + '#lab/cycle/close'), back);
    assert.equal(await el('html').getAttribute('lang').then(s => s.split('-')[0]), code);
  };
  async function check(expected) {
    const view = await page.evaluate(() => {
      const byId = id => document.getElementById(id);
      const metric = id => parseFloat(byId(id).textContent.trim().replace(',', '.'));
      return {
        step: byId('panel').dataset.step, passed: byId('panel').dataset.passed,
        outcome: byId('station').dataset.outcome, phase: byId('state').dataset.phase,
        travel: metric('travel'), clamp: metric('clamp'),
        width: document.documentElement.scrollWidth, viewport: innerWidth,
        question: byId('question').textContent.trim(),
        buttons: [...byId('panel').querySelectorAll('button')].filter(b =>
          b.getClientRects().length && (!b.textContent.trim() || b.getBoundingClientRect().height < 42)
        ).map(b => b.outerHTML.slice(0, 100))
      };
    });
    const report = context + ' ' + JSON.stringify(view);
    assert.deepEqual(errors, [], report);
    assert.ok(view.question && view.width <= view.viewport + 1, report);
    assert.deepEqual(view.buttons, [], report);
    for (const [key, value] of Object.entries(expected)) assert.equal(view[key], value, report);
  }
  page.setDefaultTimeout(5000);
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https?:/, route => { errors.push('Unexpected request'); return route.abort(); });
  try {
    await page.goto(url.href + '?lang=' + lang);
    await el('#start').waitFor();
    assert.equal(await el('#loading').isVisible(),false);
    await language(lang);
    await check({ step: '1' });
    await range('start', 78);
    const chart = el('#plot svg[role=slider]');
    assert.equal(await chart.getAttribute('aria-valuenow'),'78');
    assert.equal(await chart.getAttribute('aria-valuemax'),'78');
    await press('#run');
    await check({ outcome: 'late', passed: 'false', clamp: 0 });
    await range('start', mobile ? 67 : 68);
    if (!mobile) await el('#start').press('ArrowLeft');
    if (mobile) await press('#run');
    else await el('#run').press('Enter');
    await check({ phase: 'contact', travel: 100, clamp: 0 });
    await press('[data-answer=inject]');
    await check({ passed: 'false', clamp: 0 });
    await press('[data-answer=build]');
    await check({ passed: 'true', phase: 'clamp', clamp: 100 });
    await press('#next');

    assert.equal(await el('[data-curve=speed]').getAttribute('aria-pressed'),'true');
    await range('force', 39);
    await press('#run');
    await check({ step: '2', passed: 'false' });
    await range('force', 40);
    await press('#run');
    await check({ passed: 'true' });
    const other = lang === 'zh' ? 'de' : 'zh';
    await press('[data-lang=' + other + ']');
    await language(other);
    await check({ step: '2', passed: 'true' });
    await press('[data-lang=' + lang + ']');
    await language(lang);
    await press('#next');
    await range('timeout', 89);
    await press('#run');
    await check({ step: '3', passed: 'false' });
    await range('timeout', 90);
    await press('#run');
    await check({ passed: 'true' });
    await press('#next');

    await press('#run');
    await check({ step: '4', outcome: 'blocked', travel: 92, clamp: 0 });
    await press('[data-answer=inspect]');
    await check({ passed: 'true', clamp: 0 });
    await press('#next');
    await press('#run');
    await check({ step: '5', outcome: 'timeout', clamp: 0 });
    await press('[data-answer=friction]');
    await check({ passed: 'true' });
    await press('#next');
    await range('start', 67);
    await press('#run');
    await check({ step: '6', outcome: 'late', clamp: 0 });
    await range('start', 53);
    await press('#run');
    await press('[data-answer=pin]');
    await check({ passed: 'true' });
    await press('#next');

    await check({ step: 'free' });
    await el('#tool').selectOption('guide');
    await el('#scenario').selectOption('clean');
    for (const [id, value] of [['speed',40], ['start',67], ['timeout',90], ['force',40]]) {
      await range(id, value);
    }
    await press('#trendRun');
    assert.equal(await el('#trendChart .trend-row').count(),6);
    assert.equal(await el('#trendChart [data-group=current][data-state=good]').count(),3);
    await press('#run');
    await check({ outcome: 'closed', travel: 100, clamp: 100 });
    await press('#saveRef');
    await range('force', 35);
    await press('#loadRef');
    assert.equal(await el('#force').inputValue(), '40');
    await el('#scenario').selectOption('obstacle');
    await press('#trendRun');
    assert.equal(await el('#trendChart [data-group=current][data-state=stop][data-clamp="0"]').count(),3);
    await press('#run');
    await check({ outcome: 'blocked', travel: 92, clamp: 0 });
    for (const curve of ['drive', 'clamp', 'speed']) {
      await press('[data-curve=' + curve + ']');
      assert(await el('#plot svg[role=slider]').isVisible());
    }
    await press('#erase');
    await press('#whole');
    const webgl = await el('#machineView canvas').isVisible();
    if (webgl) {
      assert(await el('#machineView canvas').evaluate(c => c.width > 0 && c.height > 0));
      if (await el('#homeCamera').isVisible()) await press('#homeCamera');
    } else {
      assert(await el('#sectionView svg').isVisible(), 'Missing sectional fallback');
    }
    await press('#slice');
    assert(await el('#sectionView svg').isVisible());
    await press('#learn');
    await press('#restart');
    await check({ step: '1', passed: 'false' });
    console.log(context, 'PASS: six lessons, free mode, reference, languages, layout and reset,',
      webgl ? '3D canvas' : 'section fallback');
  } catch (error) {
    console.error(context, errors, await el('#panel').innerText({ timeout: 500 }).catch(() => 'No panel'));
    throw error;
  } finally { await page.close(); }
}

(async () => {
  const browser = await require('playwright-core')[engine].launch({ headless: true });
  try {
    for (const [width, height] of [[320, 640], [390, 844], [1280, 800]]) {
      for (const lang of ['de', 'en', 'zh']) await exercise(browser, width, height, lang);
    }
    for (const missing of ['panel.css','model.js','trend.js']) {
      const page = await browser.newPage();
      const base = 'https://simulation.invalid/';
      const assets = ['panel.css','model.js','lab.js','section.js','machine.js','scope.js','trend.js','words.js','panel.js'];
      let omit = true;
      await page.route('**/*', route=>{
        const u = new URL(route.request().url());
        if (u.origin+'/'!==base) return route.abort();
        if (u.pathname==='/') return route.fulfill({path:require('node:url').fileURLToPath(url)});
        const file = u.pathname.split('/').pop();
        if (!assets.includes(file) || (omit && file===missing)) return route.abort();
        return route.fulfill({path:join(__dirname,'../wilson-lernlabor/ttk-schliessen',file)});
      });
      await page.goto(base+'?lang=de');
      assert.ok(await page.locator('#retry').isVisible(),missing);
      assert.ok(!await page.locator('main').isVisible(),missing);
      omit = false;
      await page.locator('#retry').click();
      await page.locator('#start').waitFor({timeout:6000});
      console.log(engine,'PASS: retry after missing',missing);
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

