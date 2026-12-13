'use strict';

const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');

const origin = new URL(process.env.WILSON_ORIGIN || 'http://127.0.0.1:8765');
const href = (page, lang) => new URL(page + (origin.protocol === 'https:' ? '' : '.html') + '?lang=' + lang, origin).href;
const titles = { de: 'Mein Lernstand', en: 'My progress', zh: '我的学习进度' };
const profileKey = 'ttk-wilson-profile-v1';

async function checkActivity(page, trainer) {
  // Midnight in Berlin on 1 April; the seven-day window crosses the March DST change.
  await page.clock.setFixedTime(new Date('2026-03-31T22:30:00Z'));
  await trainer.evaluate(() => localStorage.removeItem('ttk-wilson-v1'));
  await page.locator('#activity-empty').waitFor({ state: 'visible' });
  assert(await page.locator('#activity-chart').isHidden());
  assert(await page.locator('#activity-breakdown-empty').isVisible());

  const days = {
    '2025-12-31': 70, '2026-02-20': 1, '2026-03-25': 3, '2026-03-26': 2,
    '2026-03-29': 4, '2026-03-31': 7, '2026-04-01': 5, '2026-04-02': 60
  };
  const events = [
    { at: 1, day: '2026-03-31', word: 'cup', category: 'food', source: 'en', target: 'de', mode: 'translate', result: 'correct', ms: 1200 },
    { at: 2, day: '2026-03-31', word: 'bread', category: 'food', source: 'en', target: 'de', mode: 'typing', result: 'wrong', ms: 2200 },
    { at: 3, day: '2026-04-01', word: 'bus', category: 'travel', source: 'zh', target: 'de', mode: 'hearing', result: 'correct', ms: 1800 },
    { at: 4, day: '2026-02-20', word: 'house', category: 'home', source: 'de', target: 'en', mode: 'recall', result: 'correct', ms: 900 }
  ];
  const course = JSON.stringify({ version: 1, records: {}, days, events });
  await trainer.evaluate(value => localStorage.setItem('ttk-wilson-v1', value), course);
  await page.locator('#activity-chart').waitFor({ state: 'visible' });
  for (const [range, values, activeDays, breakdown] of [
    ['week', [2, 0, 0, 4, 0, 7, 5], 4, [2, 1]],
    ['month', [5], 1, [1]],
    ['year', [0, 1, 16, 5], 6, [2, 1, 1]]
  ]) {
    const button = page.locator('[data-activity-range="' + range + '"]');
    await button.focus();
    await button.press('Enter');
    assert.equal(await button.getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('[data-activity-range][aria-pressed="true"]').count(), 1);
    const cells = page.locator('#activity-table-body tr td');
    assert.deepEqual((await cells.allTextContents()).map(Number), values);
    const totals = (await page.locator('#activity-summary').innerText()).match(/\d+/g).map(Number);
    assert.deepEqual(totals, [values.reduce((sum, value) => sum + value, 0), activeDays]);
    assert.deepEqual(await page.locator('#category-breakdown progress').evaluateAll(nodes => nodes.map(node => node.value)), breakdown);
    assert.deepEqual(await page.locator('#direction-breakdown progress').evaluateAll(nodes => nodes.map(node => node.value)), breakdown);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  }
  assert.equal(await page.evaluate(() => localStorage.getItem('ttk-wilson-v1')), course);
  assert.equal(await page.evaluate(key => localStorage.getItem(key), profileKey), null);
}

async function run(browser, lang, width) {
  const context = await browser.newContext({ viewport: { width, height: 850 }, timezoneId: 'Europe/Berlin' });
  try {
    const page = await context.newPage();
    await page.goto(href('/wilson-input', lang));
    const entry = page.locator('[data-wilson-progress]');
    assert.equal(await entry.innerText(), titles[lang]);
    await page.evaluate(() => {
      const [card] = WILSON_VOCABULARY.inputWords;
      const progress = {
        pictures: { version: 1, tested: 6, firstCorrect: 4,
          items: { [card.id]: { seen: 6, streak: 1, due: 1, last: 1 } } },
        kids: { version: 1, rounds: 7 },
        course: { version: 1, ui: 'de', target: 'de', records: {}, days: { '2026-11-27': 3, '2026-11-26': 0 } }
      };
      for (const [key, value] of Object.entries({
        'ttk-wilson-picture-input-v1': progress.pictures,
        'ttk-wilson-child-v1': progress.kids,
        'ttk-wilson-path-v1': 'simple',
        'ttk-wilson-v1': progress.course
      })) localStorage.setItem(key, JSON.stringify(value));
    });
    await Promise.all([page.waitForURL(href('/wilson-progress', lang), { waitUntil: 'load' }), entry.click()]);
    assert.equal(await page.locator('h1').innerText(), titles[lang]);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    assert.equal(await page.locator('#lab-parts').innerText(), '0 / 6');
    const lab = await context.newPage();
    await lab.goto(await page.locator('#lab-open').evaluate(link => link.href));
    await lab.locator('[data-action="start"]').click();
    await lab.locator('[data-select="hopper"]').first().click();
    await lab.locator('[data-action="explore-next"]').click();
    await page.waitForFunction(() => document.getElementById('lab-parts').textContent === '1 / 6');
    assert.equal(await page.locator('#lab-terms').innerText(), '0 / 3');
    await lab.close();
    const stored = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), profileKey);
    const progress = () => page.evaluate(() => WilsonStorage.snapshot());
    assert.equal(await stored(), null, 'Viewing the overview does not create a profile');
    const original = await progress();
    for (const [stat, count] of Object.entries({ cards: '1', attempts: '6', first: new Intl.NumberFormat(lang, { style: 'percent' }).format(4 / 6), due: '1', days: '1', kids: '7' })) {
      assert.equal(await page.locator('#stat-' + stat).innerText(), count, 'Wrong summary for ' + stat);
    }
    const edit = page.locator('#profile-edit');
    await edit.click();
    assert.equal(await page.locator('#nickname').evaluate(el => el === document.activeElement), true);
    await page.locator('#nickname').fill('   ');
    await page.locator('#profile-save').click();
    assert.equal(await stored(), null);
    const customName = '章鱼哥 <Wilson>';
    await page.locator('#nickname').fill(customName);
    await page.locator('#avatar').selectOption('octopus');
    await page.locator('#profile-save').click();
    await page.locator('#learner').waitFor();
    assert.equal(await page.locator('#learner-name').textContent(), customName);
    assert.equal(await page.locator('#learner-name *').count(), 0);
    assert.equal(await page.locator('#learner-avatar').textContent(), '🐙');
    const saved = await stored();
    assert.match(saved.id, /^[0-9a-f-]{36}$/);
    assert.deepEqual(await progress(), { ...original, profile: saved }, 'Taking over progress must preserve statistics and add only the profile');
    await page.reload();
    assert.equal(await page.locator('#learner-name').textContent(), customName);

    const corner = await context.newPage();
    await corner.goto(href('/wilson', lang));
    const continueLink = corner.locator('[data-wilson-continue]');
    assert.match(await continueLink.innerText(), /章鱼哥 <Wilson>/);
    assert.equal(new URL(await continueLink.getAttribute('href'), corner.url()).searchParams.get('lang'), lang);

    await edit.click();
    await page.locator('#nickname').fill('Wilson');
    await page.locator('#avatar').selectOption('panda');
    await page.locator('#profile-save').click();
    assert.deepEqual(await stored(), { ...saved, nickname: 'Wilson', avatar: 'panda' });
    await corner.waitForFunction(() => document.querySelector('[data-wilson-continue]').textContent.includes('🐼'));
    await edit.click();
    await page.locator('#profile-remove').click();
    assert.equal(await stored(), null);
    assert.deepEqual(await progress(), original);
    await continueLink.waitFor({ state: 'hidden' });
    assert.ok(await page.locator('#continue-training').isVisible(), 'Guest must be able to continue practising');
    await corner.locator('#target').selectOption('de');
    await corner.locator('#source').selectOption('zh');
    await corner.locator('#category').selectOption('food');
    await corner.locator('#mode').selectOption('translate');
    await corner.locator('#start').click();
    await corner.locator('[data-choice]').first().click();
    const [learningEvent] = await corner.evaluate(() => JSON.parse(localStorage.getItem('ttk-wilson-v1')).events);
    assert.equal(learningEvent.source, 'zh');
    assert.equal(learningEvent.target, 'de');
    assert.equal(learningEvent.category, 'food');
    assert.equal(learningEvent.mode, 'translate');
    assert(['correct', 'wrong'].includes(learningEvent.result));
    assert(Number.isFinite(learningEvent.ms) && learningEvent.ms >= 0);
    await checkActivity(page, corner);
    console.log('Wilson profile and calendar activity: guest, adoption, stable nickname/avatar, existing statistics and removal', lang, width, origin.origin);
  } finally { await context.close(); }
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME });
  try {
    for (const [lang, width] of [['de', 320], ['en', 1440], ['zh', 390]]) await run(browser, lang, width);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
