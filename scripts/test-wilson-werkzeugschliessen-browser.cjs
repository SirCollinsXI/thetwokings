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
    await el('#play').waitFor();
    assert.ok(await el('#play').evaluate(b=>{
      const r=b.getBoundingClientRect();
      return r.top>=0 && r.bottom<=innerHeight+1 && r.height>=44;
    }),context);
    const idle={clamp:0,passed:'false',outcome:'idle'};
    await check({...idle,travel:0});
    assert.ok(!await el('#advice').isVisible());
    await press('#play');
    await check({...idle,travel:100,phase:'contact'});
    await press('#play');
    await check({...idle,travel:100,clamp:100,phase:'clamp'});
    for (const [probe,travel] of [['film',99.9],['paper',99.6]]) {
      await press('#'+probe+'Probe');
      await check({...idle,travel:0});
      assert.ok(!await el('#diagnosis').isVisible());
      await press('#play');
      await check({...idle,travel,phase:'fault'});
      assert.ok(!await el('#advice').isVisible());
    }
    await press('#practice');
    await el('#start').waitFor();
    if (width===390) assert.ok(await el('#run').evaluate(b=>{
      const r=b.getBoundingClientRect();
      return r.top>=0 && r.bottom<=innerHeight+1;
    }),context);
    assert.equal(await el('#loading').isVisible(),false);
    await language(lang);
    await check({ step: '1' });
    await range('start', 78);
    const chart = el('#plot svg[role=slider]');
    assert.equal(await chart.getAttribute('aria-valuenow'),'78');
    assert.equal(await chart.getAttribute('aria-valuemax'),'78');
    await press('#run');
    await check({ outcome: 'late', passed: 'false', clamp: 0 });
    await range('start',0);
    await press('#run');
    await check({ passed:'false',clamp:0 });
    assert.equal(await el('[data-answer=build]').count(),0);
    await range('start', mobile ? 67 : 68);
    if (!mobile) await el('#start').press('ArrowLeft');
    await press('#watch');
    await press('#play');
    await press('[data-lang='+(lang==='en'?'zh':'en')+']');
    await press('#learn');
    assert.equal(await el('#start').inputValue(),'67');
    await press('[data-lang='+lang+']');
    await language(lang);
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
    await check({ step:'4',passed:'false',clamp:0 });
    assert.ok(await el('#filmDetail').isVisible());
    assert.ok(!await el('#graph').isVisible());
    assert.ok(await el('#position').isDisabled());
    await press('#run');
    assert.ok(await el('#position').isEnabled());
    await check({ step:'4',outcome:'blocked',travel:99.9,phase:'fault',clamp:0 });
    await press('[data-answer=allowClamp]');
    await check({ passed:'false',clamp:0 });
    await press('[data-answer=keepLocked]');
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
    // A borderline cycle opens directly on the first *actual* loss. The
    // synchronized panes follow the same sample as the machine and section.
    await page.goto(url.href + '?lang=' + lang + '&mode=control');
    await el('#control').waitFor();
    await check({step:'free',phase:'protected',travel:77,clamp:0});
    const metric = async id => Number((await el('#'+id).textContent()).replace(',','.'));
    const finding = () => el('#finding').getAttribute('data-event');
    assert.equal(await finding(),'under');
    assert.match(await el('#cover').textContent(),/2\/3/);
    await press('#openStation');
    await press('#stationBack');
    assert.equal(await el('#guardTrace').getAttribute('aria-valuenow'),'250');
    assert.equal(await metric('need'),40);
    assert.equal(await metric('used'),39);
    assert.equal(await metric('capValue'),39);
    assert.equal(await metric('targetV'),40);
    assert.equal(await metric('usedV'),36.7);
    for (const id of ['#loadPlot','#speedPlot']) {
      assert(await el(id+' rect').count()>0);
      assert(await el(id).evaluate(s=>s.getBoundingClientRect().width>220));
    }
    await press('#adjust-force button:last-child');
    assert.equal(await finding(),'matched');
    assert.match(await el('#cover').textContent(),/3\/3/);
    assert.equal(await metric('usedV'),40);
    assert.equal(await el('#guardTrace rect').count(),0);
    await press('#adjust-force button:first-child');
    assert.equal(await finding(),'under');
    if (mobile) await press('#speedPlot');
    else await el('#guardTrace').press('ArrowRight');
    assert.notEqual(await el('#guardTrace').getAttribute('aria-valuenow'),'250');
    await press('#locate');
    await check({travel:77,phase:'protected'});
    await el('#guardTrace').press('Home');
    await check({travel:67});
    await el('#guardTrace').press('End');
    assert.equal(await metric('usedV'),20);
    assert.equal(await metric('targetV'),20);
    await press('#cycle');
    await check({travel:100,clamp:100,passed:'false'});
    await press('[data-parameter=timeout]');
    await range('timeout',1);
    assert.equal(await finding(),'timeLimit');
    await press('#cycle');
    await check({outcome:'timeout',clamp:0});
    await press('[data-parameter=start]');
    await range('start',72);
    assert.equal(await finding(),'late');
    assert.ok(!await el('#guardTrace').isVisible());
    await press('#borderline');
    await range('force',100);
    await press('#openSetup');
    await el('#scenario').selectOption('wear');
    await press('#toControl');
    assert.equal(await finding(),'masked');
    assert.equal(await metric('need'),70);
    await el('#scenario').selectOption('obstacle');
    assert.equal(await finding(),'jam');
    assert.equal(await el('#need').textContent(),'—');
    await press('#cycle');
    await check({travel:92,outcome:'blocked',clamp:0});
    // At 40 travel units/s, the 24 units from 68 to 92 take exactly 600 ms.
    await range('start',68);
    await range('timeout',59);
    assert.equal(await finding(),'timeLimit');
    await range('timeout',60);
    assert.equal(await finding(),'jam');
    await el('#guardTrace').press('Home');
    await press('#locate');
    await check({travel:92,phase:'fault',clamp:0});
    assert.equal(await el('#guardTrace').getAttribute('aria-valuenow'),'600');
    assert.equal(await el('#need').textContent(),'—');
    await el('#guardTrace').press('ArrowLeft');
    assert.equal(await metric('need'),35);
    await el('#guardTrace').press('End');
    assert.equal(await el('#need').textContent(),'—');
    await range('timeout',160);
    await el('#tool').selectOption('slide');
    assert.ok(await el('#start').isVisible());
    assert.equal(await finding(),'late');
    await range('start',53);
    assert.equal(await finding(),'jam');
    await range('force',45);
    assert.match(await el('#reason').textContent(),/46/);
    assert.match(await el('#reason').textContent(),/92/);
    await press('#learn');
    await check({step:'1'});
    console.log(context, 'PASS: dual scope, synchronised controller, first loss, edge cases.');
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
    // Real-time playback: pause on the marked sample, then resume there.
    const real = await browser.newPage({ reducedMotion:'no-preference' });
    await real.goto(url.href+'?lang=en&mode=control');
    await real.locator('#cycle').click();
    await real.locator('#locate').click();
    assert.equal(await real.locator('#cycle').textContent(),'Resume');
    const clock = await real.evaluate(async()=>{
      const cycle=document.getElementById('cycle');
      const read=()=>parseFloat(document.getElementById('clock').textContent);
      const before=read();
      cycle.click();
      await new Promise(resolve=>requestAnimationFrame(resolve));
      return [before,read()];
    });
    assert.ok(clock[0]>1 && clock[1]>=clock[0],JSON.stringify(clock));
    await real.close();
    for (const missing of ['panel.css','model.js','trend.js','mixed']) {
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
        const src=join(__dirname,'../wilson-lernlabor/ttk-schliessen',file);
        if (omit && missing==='mixed' && file==='model.js') {
          const stale=require('node:fs').readFileSync(src,'utf8').replace(/release:'[^']+'/, "release:'older'");
          return route.fulfill({contentType:'application/javascript',body:stale});
        }
        return route.fulfill({path:src});
      });
      await page.goto(base+'?lang=de');
      assert.ok(await page.locator('#retry').isVisible(),missing);
      assert.ok(!await page.locator('main').isVisible(),missing);
      if (missing==='mixed') assert.ok(await page.locator('#updateNote').isVisible());
      omit = false;
      await page.locator('#retry').click();
      await page.locator('#practice').click({timeout:6000});
      await page.locator('#start').waitFor({timeout:6000});
      console.log(engine,'PASS: retry after missing',missing);
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

