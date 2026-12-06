'use strict';

/**
 * Real-browser UI regression suite. Run with:
 *   node --test prototypes/jarvis-diagnose/tests/browser.test.cjs
 *
 * Requires Playwright plus its Chromium and WebKit browsers. The suite starts a
 * loopback-only static server by default. BASE_URL may point at the prototype
 * on a separately started server. CHROMIUM_EXECUTABLE_PATH and
 * WEBKIT_EXECUTABLE_PATH accept explicit, compatible browser executables.
 * SCREENSHOT_DIR optionally saves desktop/mobile evidence outside the repo.
 * Browser absence is an explicit failing runtime gate, never a passing UI test.
 * All app interactions use visible DOM controls. evaluate() only reads layout,
 * accessibility or canvas output; it never sets application state.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
let playwright;
try { playwright = require('playwright'); }
catch (error) {
  if (!process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES) throw error;
  playwright = require(path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright'));
}
const Data = require('../diagnose-data.js');
const prototypeRoot = path.resolve(__dirname, '..');
const questions = new Map([
  ...Data.safetyQuestions, Data.externalSafetyQuestion,
  ...Data.cases.flatMap(item => [item.diagnosis, item.repair, item.verification])
].map(item => [item.id, item]));
const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8', '.svg':'image/svg+xml', '.png':'image/png' };
let server, baseURL;
const browsers = {};
const launchErrors = {};

function executableFor(name) {
  const override = process.env[name.toUpperCase() + '_EXECUTABLE_PATH'];
  if (override) return override;
  const bundled = playwright[name].executablePath();
  if (fs.existsSync(bundled)) return bundled;
  // Only accept the actual Chromium binary, not a possibly dangling wrapper.
  if (name === 'chromium' && fs.existsSync('/usr/lib/chromium/chromium')) return '/usr/lib/chromium/chromium';
  return bundled;
}

test.before(async () => {
  if (process.env.BASE_URL) {
    baseURL = new URL(process.env.BASE_URL).href;
  } else {
    server = http.createServer((req, res) => {
      try {
        const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
        const file = path.resolve(prototypeRoot, '.' + (pathname.endsWith('/') ? pathname + 'index.html' : pathname));
        if (!file.startsWith(prototypeRoot + path.sep)) { res.writeHead(403); res.end(); return; }
        const content = fs.readFileSync(file);
        res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'Cache-Control':'no-store' });
        res.end(content);
      } catch (_) { res.writeHead(404); res.end('Not found'); }
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    baseURL = 'http://127.0.0.1:' + server.address().port + '/';
  }
  for (const name of ['chromium', 'webkit']) {
    const executablePath = executableFor(name);
    try {
      if (!fs.existsSync(executablePath)) throw new Error('Missing executable: ' + executablePath);
      browsers[name] = await playwright[name].launch({ headless:true, executablePath,
        ...(name === 'chromium' ? { args:['--no-sandbox'] } : {}) });
    } catch (error) { launchErrors[name] = error.message; }
  }
});

test.after(async () => {
  for (const browser of Object.values(browsers)) await browser.close();
  if (server) await new Promise(resolve => server.close(resolve));
});

function auditPage(page) {
  const failures = [];
  const expectedOrigin = new URL(baseURL).origin;
  page.on('pageerror', error => failures.push('pageerror: ' + error.message));
  page.on('console', message => { if (message.type() === 'error') failures.push('console: ' + message.text()); });
  page.on('request', request => {
    if (/^https?:/.test(request.url()) && new URL(request.url()).origin !== expectedOrigin)
      failures.push('external request: ' + request.url());
  });
  page.on('requestfailed', request => failures.push('request failed: ' + request.url()));
  page.on('response', response => { if (response.status() >= 400) failures.push('HTTP ' + response.status() + ': ' + response.url()); });
  return () => assert.deepEqual(failures, [], 'No app errors, failed assets or external network requests');
}

async function pageFor(browser, options, action) {
  const context = await browser.newContext({ viewport:{width:1440,height:1100}, reducedMotion:'reduce', ...options });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  const checkAudit = auditPage(page);
  try { await action(page); checkAudit(); }
  finally { await context.close(); }
}

async function openCase(page, scenario, lang) {
  const url = new URL(baseURL);
  url.searchParams.set('lang', lang);
  await page.goto(url.href, { waitUntil:'load' });
  await page.locator('#case-select').selectOption(scenario.id);
  await page.locator('#open-case').click();
  await page.locator('#lang').selectOption(lang);
  assert.equal(await page.locator('#case-title').textContent(), scenario.title[lang]);
  assert.equal(await page.locator('#actions').getAttribute('data-phase'), 'safety');
  assert.ok((await page.locator('html').getAttribute('lang')).startsWith(lang));
}

const optionButton = (page, id) => page.locator('#actions [data-option-id="' + id + '"]');
async function answerCorrectly(page) {
  const qid = await page.locator('#actions').getAttribute('data-question-id');
  const question = questions.get(qid);
  assert.ok(question, 'Visible question has a known content fixture: ' + qid);
  const correct = question.options.find(option => option.correct);
  assert.ok(correct, 'Question has a correct option');
  await optionButton(page, correct.id).click();
  return qid;
}

async function solve(page, scenario, lang) {
  const seen = [];
  for (let step=0; step<30; step++) {
    const phase = await page.locator('#actions').getAttribute('data-phase');
    if (phase === 'complete') {
      assert.equal(await page.locator('#assessment').isVisible(), true);
      assert.equal(await page.locator('#evidence-list li').count(), scenario.checks.length);
      assert.equal(await page.locator('#hint').isVisible(), false);
      assert.doesNotMatch(await page.locator('body').innerText(), /undefined|\[object Object\]|\bNaN\b/);
      return seen;
    }
    if (phase === 'inspect') {
      const before = await page.locator('#evidence-list li').count();
      const check = page.locator('#actions [data-check-id]:not(:disabled)').first();
      const id = await check.getAttribute('data-check-id');
      assert.ok(scenario.checks.some(item => item.id === id));
      await check.click();
      assert.equal(await page.locator('#evidence-list li').count(), before+1);
      continue;
    }
    const qid = await page.locator('#actions').getAttribute('data-question-id');
    const question = questions.get(qid);
    assert.ok(question, 'Known question in phase ' + phase);
    assert.equal(await page.locator('#task').textContent(), question.title[lang]);
    assert.equal(await page.locator('#desc').textContent(), question.prompt[lang]);
    for (const option of question.options) assert.ok((await optionButton(page, option.id).innerText()).includes(option.label[lang]));
    seen.push(await answerCorrectly(page));
  }
  assert.fail('Case did not finish in 30 UI interactions: ' + scenario.id);
}

async function assertLayout(page, width) {
  const layout = await page.evaluate(() => ({
    viewport: innerWidth, document: document.documentElement.scrollWidth,
    controls:[...document.querySelectorAll('button:not([hidden]),select')]
      .filter(el => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden')
      .map(el => { const r=el.getBoundingClientRect();return {id:el.id||el.dataset.part||el.dataset.optionId||el.textContent.trim(),x:r.x,right:r.right,width:r.width,height:r.height}; })
  }));
  assert.equal(layout.viewport, width);
  assert.ok(layout.document <= width+1, 'No horizontal page overflow: ' + JSON.stringify(layout));
  for (const control of layout.controls) {
    assert.ok(control.x >= -1 && control.right <= width+1, 'Control clipped horizontally: ' + JSON.stringify(control));
    if (width <= 720) assert.ok(control.width >= 43.5 && control.height >= 43.5, 'Touch control must be at least 44×44 CSS px: ' + JSON.stringify(control));
  }
}

async function canvasFingerprint(page) {
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  return page.locator('#model').evaluate(canvas => {
    const ctx=canvas.getContext('2d');
    if (!ctx || !canvas.width || !canvas.height) return {width:canvas.width,height:canvas.height,pixels:0,hash:0};
    const data=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    let pixels=0,hash=2166136261;
    for(let i=0;i<data.length;i+=4){if(data[i+3])pixels++;hash=Math.imul(hash^data[i],16777619);hash=Math.imul(hash^data[i+1],16777619);hash=Math.imul(hash^data[i+2],16777619);}
    return {width:canvas.width,height:canvas.height,pixels,hash:hash>>>0};
  });
}

async function screenshot(page, name) {
  if (!process.env.SCREENSHOT_DIR) return;
  fs.mkdirSync(process.env.SCREENSHOT_DIR,{recursive:true});
  await page.screenshot({path:path.join(process.env.SCREENSHOT_DIR,name+'.png'),fullPage:true});
}

for (const name of ['chromium','webkit']) {
  test(name + ': required browser runtime is available', () => {
    assert.ok(browsers[name], launchErrors[name] || 'Browser failed to launch');
  });
}

test('Chromium: all six cases complete in DE/EN/ZH with 100/100', {timeout:240000}, async t => {
  if (!browsers.chromium) return t.skip('Chromium runtime unavailable; see failing runtime gate');
  for (const lang of Data.languages) for (const scenario of Data.cases) {
    await t.test(lang + ' / ' + scenario.id, async () => {
      await pageFor(browsers.chromium, {}, async page => {
        await openCase(page,scenario,lang);
        const seen=await solve(page,scenario,lang);
        assert.deepEqual(seen,[...(scenario.internal?Data.safetyQuestions:[Data.externalSafetyQuestion]).map(q=>q.id),scenario.diagnosis.id,scenario.repair.id,scenario.verification.id]);
        assert.equal(await page.locator('#score-total').textContent(),'100');
        assert.equal(await page.locator('#safety-review').count(),0);
        assert.equal(await page.locator('#solved-count').textContent(),'1');
      });
    });
  }
});

test('Chromium: language switching preserves question, option order and evidence', async t => {
  if (!browsers.chromium) return t.skip('Chromium runtime unavailable');
  const scenario=Data.cases.find(item=>item.id==='gpu-power');
  await pageFor(browsers.chromium,{},async page=>{
    await openCase(page,scenario,'de');
    for(let i=0;i<3;i++)await answerCorrectly(page);
    await page.locator('#actions [data-check-id]').first().click();
    await page.locator('#lang').selectOption('zh');
    assert.equal(await page.locator('#evidence-list li').count(),1);
    assert.ok((await page.locator('#evidence-list').innerText()).includes(scenario.checks[0].observation.zh));
    await page.locator('#actions [data-check-id]:not(:disabled)').click();
    const readIds=()=>page.locator('#actions [data-option-id]').evaluateAll(nodes=>nodes.map(el=>el.dataset.optionId));
    const before=await readIds();
    for(const lang of ['en','de','zh']){
      await page.locator('#lang').selectOption(lang);
      assert.equal(await page.locator('#actions').getAttribute('data-question-id'),scenario.diagnosis.id);
      assert.deepEqual(await readIds(),before);
      assert.equal(await page.locator('#evidence-list li').count(),2);
    }
    await solve(page,scenario,'zh');
    assert.equal(await page.locator('#score-total').textContent(),'100');
  });
});

test('Chromium: unsafe attempts stay blocked, repeated clicks do not multiply penalties, hint and restart work', async t=>{
  if(!browsers.chromium)return t.skip('Chromium runtime unavailable');
  const scenario=Data.cases.find(item=>item.id==='gpu-power');
  await pageFor(browsers.chromium,{},async page=>{
    await openCase(page,scenario,'en');
    await page.locator('#parts [data-part="power"]').click();
    assert.equal(await page.locator('#evidence-list li').count(),0);
    assert.equal(await page.locator('#actions [data-check-id]').count(),0);
    const q=Data.safetyQuestions[0],wrong=q.options.find(item=>item.unsafe);
    for(let i=0;i<2;i++){
      await optionButton(page,wrong.id).click();
      assert.equal(await page.locator('#actions').getAttribute('data-question-id'),q.id);
      assert.equal(await page.locator('#feedback').isVisible(),true);
      assert.equal(await page.locator('#feedback').textContent(),wrong.feedback.en);
      assert.equal(await page.locator('#actions [data-check-id]').count(),0);
    }
    await page.locator('#hint').click();
    assert.equal(await page.locator('#hint-box').textContent(),q.hint.en);
    assert.equal(await page.locator('#hint').isDisabled(),true);
    await answerCorrectly(page);
    assert.equal(await page.locator('#actions').getAttribute('data-question-id'),'safety-residual');
    assert.equal(await page.locator('#actions [data-check-id]').count(),0);
    await answerCorrectly(page);
    assert.equal(await page.locator('#actions').getAttribute('data-question-id'),'safety-esd');
    assert.equal(await page.locator('#actions [data-check-id]').count(),0);
    await solve(page,scenario,'en');
    assert.equal(await page.locator('#score-total').textContent(),'92.5');
    assert.equal(await page.locator('[data-domain="safety"] b').textContent(),'22.5 / 30');
    assert.equal(await page.locator('#safety-review').isVisible(),true);
    await page.locator('#restart').click();
    assert.equal(await page.locator('#actions').getAttribute('data-question-id'),q.id);
    assert.equal(await page.locator('#evidence-list li').count(),0);
    assert.equal(await page.locator('#assessment').isVisible(),false);
    assert.equal(await page.locator('#hint-box').isVisible(),false);
    assert.equal(await page.locator('#hint').isEnabled(),true);
    await solve(page,scenario,'en');
    assert.equal(await page.locator('#score-total').textContent(),'100');
    assert.equal(await page.locator('#safety-review').count(),0);
  });
});

test('Chromium: desktop canvas is drawn, keyboard rotation and visible keyboard focus work',async t=>{
  if(!browsers.chromium)return t.skip('Chromium runtime unavailable');
  await pageFor(browsers.chromium,{},async page=>{
    await openCase(page,Data.cases[0],'de');
    await assertLayout(page,1440);
    const before=await canvasFingerprint(page);
    assert.ok(before.pixels>100,'Model paints a nonblank canvas');
    await page.locator('#model').focus();await page.keyboard.press('ArrowRight');
    const after=await canvasFingerprint(page);
    assert.notEqual(after.hash,before.hash,'Keyboard rotates the rendered model');
    await page.locator('#task').focus();await page.keyboard.press('Tab');
    const focused=await page.evaluate(()=>{const el=document.activeElement,style=getComputedStyle(el);return {option:el.dataset.optionId,visible:el.matches(':focus-visible'),outline:style.outlineStyle,width:parseFloat(style.outlineWidth)};});
    assert.ok(focused.option,'Tab reaches an answer button');
    assert.equal(focused.visible,true);assert.notEqual(focused.outline,'none');assert.ok(focused.width>=2);
    const qid=await page.locator('#actions').getAttribute('data-question-id');
    const correct=questions.get(qid).options.find(option=>option.correct).id;
    for(let i=0;i<4;i++){
      if(await page.evaluate(()=>document.activeElement.dataset.optionId)===correct)break;
      await page.keyboard.press('Tab');
    }
    assert.equal(await page.evaluate(()=>document.activeElement.dataset.optionId),correct);
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('#actions').getAttribute('data-phase'),'inspect');
    await screenshot(page,'chromium-desktop-de');
  });
});

test('Chromium: mobile layouts at 390×844 and 360×800, translated controls and touch-size targets', {timeout:120000},async t=>{
  if(!browsers.chromium)return t.skip('Chromium runtime unavailable');
  for(const viewport of [{width:390,height:844},{width:360,height:800}])for(const lang of Data.languages){
    await t.test(viewport.width+' / '+lang,async()=>pageFor(browsers.chromium,{viewport,isMobile:true,hasTouch:true,deviceScaleFactor:2},async page=>{
      const scenario=Data.cases.find(item=>item.id==='gpu-seat');
      await openCase(page,scenario,lang);await assertLayout(page,viewport.width);
      await solve(page,scenario,lang);await assertLayout(page,viewport.width);
      assert.equal(await page.locator('#score-total').textContent(),'100');
      await screenshot(page,'chromium-mobile-'+viewport.width+'-'+lang);
    }));
  }
});

test('Chromium: unsupported language falls back to DE without breaking a case',async t=>{
  if(!browsers.chromium)return t.skip('Chromium runtime unavailable');
  await pageFor(browsers.chromium,{},async page=>{
    const url=new URL(baseURL);url.searchParams.set('lang','unsupported');url.searchParams.set('case','unknown');
    await page.goto(url.href,{waitUntil:'load'});
    assert.equal(await page.locator('#lang').inputValue(),'de');
    assert.ok(Data.cases.some(item=>item.id===new URL(page.url()).searchParams.get('case')));
    assert.equal(await page.locator('#actions').getAttribute('data-phase'),'safety');
  });
});

test('WebKit: mobile internal and external case in each language', {timeout:180000},async t=>{
  if(!browsers.webkit)return t.skip('WebKit runtime unavailable; see failing runtime gate');
  for(const lang of Data.languages)for(const id of ['ram-seat','monitor-input']){
    await t.test(lang+' / '+id,async()=>pageFor(browsers.webkit,{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2},async page=>{
      const scenario=Data.cases.find(item=>item.id===id);
      await openCase(page,scenario,lang);await assertLayout(page,390);
      assert.ok((await canvasFingerprint(page)).pixels>100);
      await solve(page,scenario,lang);await assertLayout(page,390);
      assert.equal(await page.locator('#score-total').textContent(),'100');
      await screenshot(page,'webkit-mobile-'+lang+'-'+id);
    }));
  }
});
