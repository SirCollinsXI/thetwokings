'use strict';
const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');
const engine = process.env.ENGINE || 'chromium';
const origin = (process.env.WILSON_ORIGIN || 'http://127.0.0.1:8765').replace(/\/$/, '');
const base = origin + '/wilson-lernlabor/';
const langs = ['de', 'en', 'zh'];
const missionKey = 'ttk-wilson-im-mission-v1';
async function layout(page, theme, link) {
  const size = await page.locator(link).evaluate(a => {
    const rect = a.getBoundingClientRect(), root = document.documentElement;
    return {theme:getComputedStyle(root).colorScheme, height:rect.height,
      fits:rect.left >= 0 && rect.right <= root.clientWidth + .5 &&
        root.scrollWidth <= root.clientWidth && document.body.scrollWidth <= root.clientWidth};
  });
  assert.equal(size.theme, theme);
  assert(size.fits && size.height >= 44, link+' '+JSON.stringify(size));
}
async function route(browser, lang, theme, mobile) {
  const width = mobile ? (lang === 'de' ? 320 : 390) : 1366;
  const mission = {version:1, phase:'explore', selected:'screw', explored:['hopper'], language:lang};
  const context = await browser.newContext({
    viewport:{width, height:844}, hasTouch:mobile, isMobile:mobile,
    colorScheme:theme === 'light' ? 'dark' : 'light', reducedMotion:mobile ? 'reduce' : 'no-preference',
    storageState:{cookies:[], origins:[{origin,localStorage:[
      {name:'ttk-home-theme',value:theme}, {name:missionKey,value:JSON.stringify(mission)}
    ]}]}
  });
  const errors = [];
  context.on('page', p => p.on('pageerror', e => errors.push(e.message)));
  const use = loc => mobile ? loc.tap() : loc.press('Enter');
  try {
    const station = await context.newPage();
    await station.goto(base+'?lang='+lang+'#lab/explore/screw');
    const start = station.url(), link = station.locator('#screw-rsp');
    await link.waitFor({state:'visible'});
    await layout(station,theme,'#screw-rsp');
    assert.equal(await link.getAttribute('rel'),'noopener noreferrer');
    assert.equal(await link.getAttribute('target'),'_blank');
    assert(await station.locator('#nozzle-en37').isHidden());
    const [page] = await Promise.all([station.waitForEvent('popup'), use(link)]);
    const find = sel => page.locator(sel);
    await find('#ballState[data-state="open"]').waitFor();
    assert.equal(await find('#lang').inputValue(),lang);
    await layout(page,theme,'#diagnoseNext');
    assert.equal(await find('#diagnoseNext').evaluate(a=>a.href), await find('#diagnoseAfter').evaluate(a=>a.href));
    assert((await find('#ballDrawing').boundingBox()).y < 740, 'first cutaway should start on screen');
    await use(find('#diagnoseNext'));
    await find('#replaceRing').waitFor();
    await layout(page,theme,'#backToLab');
    await layout(page,theme,'#backToFunction');
    assert.equal(await find('#lang').inputValue(),lang);
    assert((await find('#partsDrawing').boundingBox()).y < 740, 'parts should start on screen');
    const values = () => find('input[id^=bore]').evaluateAll(inputs=>inputs.map(el=>el.value));
    const gap = async () => (await find('#replacementFeedback strong').textContent()).replace(/,/g,'.');
    await use(find('[data-scenario="bothWear"]'));
    const before = await values();
    await use(find('#replaceRing'));
    assert.equal(await gap(),'0.300 mm → 0.180 mm');
    assert.deepEqual(await values(),before);
    await use(find('#replaceRing'));
    assert.equal(await gap(),'0.300 mm → 0.180 mm');
    const next = langs[(langs.indexOf(lang)+1)%3];
    await find('#lang').selectOption(next);
    assert.equal(await gap(),'0.300 mm → 0.180 mm');
    await find('#measurementPosition').selectOption('5');
    assert.equal(await gap(),'0.160 mm → 0.040 mm');
    assert.deepEqual(await values(),before);
    await find('#bore5').fill('');
    assert(await find('#inputError').isVisible());
    assert.equal(await find('#replacementFeedback').textContent(),'');
    assert.equal(await find('[data-model-series]').count(),0);
    await use(find('#reset'));
    assert(await find('#inputError').isHidden());
    assert.equal(await find('#replacementFeedback').textContent(),'');
    await use(find('[data-scenario="ringWear"]'));
    await use(find('#replaceRing'));
    assert.equal(await gap(),'0.150 mm → 0.030 mm');
    if(!mobile) {
      await use(find('#backToFunction'));
      await find('#ballDrawing').waitFor();
      assert.equal(await find('#lang').inputValue(),next);
    }
    await use(find('#backToLab'));
    await find('#screw-rsp').waitFor({state:'visible'});
    assert.equal(await find('#section-select').inputValue(),'1');
    assert.equal(await find('[data-lang="'+next+'"]').getAttribute('aria-pressed'),'true');
    await layout(page,theme,'#screw-rsp');
    await use(find('#section-resume'));
    await find('[data-action="explore-next"]').waitFor();
    assert.equal(await find('[data-select="screw"]').getAttribute('aria-pressed'),'true');
    assert.equal(await find('.check-chip.done').count(),1);
    const saved = await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),missionKey);
    assert.equal(saved.phase,'explore');
    assert.deepEqual(saved.explored,['hopper']);
    await page.close();
    assert.equal(station.url(),start);
    await use(station.locator('[data-select="nozzle"]'));
    await station.locator('#nozzle-en37').waitFor({state:'visible'});
    assert(await link.isHidden());
    assert.deepEqual(errors,[]);
    console.log('PASS route',engine,lang,theme,width);
  } finally { await context.close(); }
}

(async()=>{
  const browser = await ({chromium,webkit}[engine]).launch();
  try {
    for(const theme of ['light','dark']) for(const mobile of [true,false]) for(const lang of langs) {
      await route(browser,lang,theme,mobile);
    }
    const page = await browser.newPage({colorScheme:'dark'});
    await page.addInitScript(()=>{
      Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Denied','SecurityError')}});
    });
    await page.goto(base+'rsp-diagnose.html?lang=zh&from=lab');
    await layout(page,'dark','#backToLab');
    await page.emulateMedia({colorScheme:'light'});
    await page.locator('html[data-theme=light]').waitFor({state:'attached'});
    await page.locator('#backToFunction').click();
    await layout(page,'light','#backToLab');
    await page.locator('#backToLab').click();
    await page.locator('#screw-rsp').waitFor({state:'visible'});
    assert.equal(await page.locator('#section-select').inputValue(),'1');
    console.log('PASS route',engine,'storage denied + system theme');
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
