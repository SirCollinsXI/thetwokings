'use strict';

const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { text } = require('node:stream/consumers');

const origin = new URL(process.env.WILSON_ORIGIN || 'http://127.0.0.1:8765');
const href = (page, lang) => new URL(page + (origin.protocol === 'https:' ? '' : '.html') + '?lang=' + lang, origin).href;
const keys = {
  course: 'ttk-wilson-v1',
  learning: 'ttk-wilson-learning-v2',
  pictures: 'ttk-wilson-picture-input-v1',
  pictureLanguage: 'ttk-wilson-picture-input-v1-lang',
  kids: 'ttk-wilson-child-v1',
  path: 'ttk-wilson-path-v1',
  lab: 'ttk-wilson-im-mission-v1',
  profile: 'ttk-wilson-profile-v1'
};
const fixture = {
  course: { version: 1, ui: 'de', target: 'de',
    records: { 'cup:de': { attempts: 3, correct: 2, streak: 1, due: 2_000_000_000_000 } },
    days: { '2026-11-27': 3 },
    events: [{ at: 1_800_000_000_000, day: '2026-11-27', word: 'cup', category: 'food',
      source: 'zh', target: 'de', mode: 'translate', result: 'correct', ms: 4200 }] },
  learning: { version: 2, goal: 4, notes: { cup: 'Üben: die Tasse 茶杯' },
    evidence: { 'cup:de': { seen: 1, recalled: 2, delayed: 1, last: 1_800_000_000_000 } },
    sessions: [{ day: '2026-11-27', answers: 3 }], missions: { 'breakfast:de': 1_800_000_000_000 } },
  pictures: { version: 1, tested: 6, firstCorrect: 4, items: { cup: { seen: 6, streak: 1, due: 2_000_000_000_000, last: 1_800_000_000_000 } } },
  pictureLanguage: 'zh', kids: { version: 1, rounds: 7 }, path: 'kids',
  lab: { version: 1, phase: 'explore', language: 'de', selected: 'hopper', explored: ['hopper'],
    routeIndex: 0, routeSolved: false, routeAttempts: [0, 0, 0, 0], sequence: [], sequenceErrors: 0,
    safetyReady: false, cycleDone: false, wordIndex: 0, wordDraft: '', wordAttempts: [0, 0, 0],
    wordResults: [], wordDetails: [], checkIndex: 0, wrongChoice: null, checkAttempts: [0, 0],
    checkResults: [], elapsedMs: 12000, review: [], view: null, completedAt: null },
  profile: { version: 1, id: '11111111-1111-4111-8111-111111111111', nickname: 'Wilson', avatar: 'octopus' }
};
const legacyCourse = { ...fixture.course };
delete legacyCourse.events;
const legacyFixture = { ...Object.fromEntries(Object.entries(fixture).filter(([key]) => !['lab', 'profile', 'course'].includes(key))), course: legacyCourse };
const labels = { de: 'Lernstand sichern', en: 'Back up learning progress', zh: '学习进度备份' };

async function run(browser, lang, width) {
  const context = await browser.newContext({ viewport: { width, height: 860 } });
  try {
    const original = await context.newPage();
    await original.goto(href('/wilson-backup', lang));
    await original.evaluate(({ keys, fixture }) => {
      for (const [part, value] of Object.entries(fixture)) {
        localStorage.setItem(keys[part], part === 'pictureLanguage' ? value : JSON.stringify(value));
      }
    }, { keys, fixture });
    await original.reload();
    assert.equal(await original.locator('h1').innerText(), labels[lang]);
    assert.equal(await original.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    const download = original.waitForEvent('download');
    await original.locator('#download').click();
    const backup = await text(await (await download).createReadStream());
    assert.deepEqual(JSON.parse(backup), { format: 'thetwokings-wilson', version: 1, parts: fixture });

    const fresh = await browser.newContext({ viewport: { width, height: 860 } });
    try {
      const target = await fresh.newPage();
      await target.goto(href('/wilson', lang));
      const link = target.locator('[data-wilson-backup]');
      assert.equal(new URL(await link.getAttribute('href'), target.url()).searchParams.get('lang'), lang);
      await Promise.all([target.waitForURL(href('/wilson-backup', lang), { waitUntil: 'load' }), link.click()]);
      await target.locator('#backup-file').waitFor();
      await target.waitForFunction(() => typeof WilsonStorage === 'object');
      assert.equal(await target.locator('h1').innerText(), labels[lang]);
      const choose = blob => target.locator('#backup-file').setInputFiles({ name: 'test.json', mimeType: 'application/json', buffer: Buffer.from(blob) });
      const read = () => target.evaluate(() => WilsonStorage.snapshot());
      const initial = await read();
      assert.deepEqual(initial, { path: '' }, 'Only the default mode setting exists on a fresh trainer');
      await choose('{ damaged');
      await target.waitForFunction(() => document.querySelector('#backup-status').textContent.length);
      assert.equal(await target.locator('#preview').isVisible(), false);
      await choose(JSON.stringify({ format: 'thetwokings-wilson', version: 1, parts: { kids: { version: 1, rounds: -1 } } }));
      await target.waitForFunction(() => document.querySelector('#backup-status').textContent.length);
      assert.equal(await target.locator('#preview').isVisible(), false);
      assert.deepEqual(await read(), initial);
      await choose(backup);
      await target.locator('#preview').waitFor();
      assert.equal(await target.locator('#preview-title').evaluate(el => el === document.activeElement), true);
      assert.deepEqual(await read(), initial);
      await target.locator('#cancel').click();
      assert.deepEqual(await read(), initial);
      await choose(backup);
      await target.locator('#apply').waitFor();
      await target.locator('#apply').focus();
      await target.locator('#apply').press('Enter');
      await target.waitForFunction(() => document.querySelector('#backup-status').textContent.length > 0);
      assert.deepEqual(await read(), fixture, await target.locator('#backup-status').innerText());
      assert.equal(await target.locator('#swap').isVisible(), true);
      const trainer = await fresh.newPage();
      await trainer.goto(href('/wilson-input', lang));
      await trainer.waitForFunction(() => document.querySelector('#attempts').textContent === '6');
      assert.equal(await trainer.locator('#accuracy').innerText(), '67%');
      const corner = await fresh.newPage();
      await corner.goto(href('/wilson', lang));
      assert.equal(await corner.evaluate(() => WilsonStorage.getItem('ttk-wilson-path-v1')), '"kids"');
      await corner.locator('.parent-notes summary').click();
      assert.match(await corner.locator('.parent-notes').innerText(), /7/);
      const progress = await fresh.newPage();
      await progress.goto(href('/wilson-progress', lang));
      await progress.waitForFunction(() => document.querySelector('#learner-name').textContent === 'Wilson');
      assert.equal(await progress.locator('#lab-parts').innerText(), '1 / 6');
      assert.equal(await progress.locator('#lab-terms').innerText(), '0 / 3');
      const lab = await fresh.newPage();
      await lab.goto(new URL('/wilson-lernlabor/?lang=de', origin).href);
      assert.equal(await lab.evaluate(() => JSON.parse(WilsonStorage.getItem(MissionModel.STORAGE_KEY)).selected), 'hopper');

      const newer = { ...fixture.pictures, tested: 8, firstCorrect: 5 };
      await choose(JSON.stringify(newer));
      await target.locator('#apply').click();
      await target.waitForFunction(() => WilsonStorage.snapshot().pictures.tested === 8);
      assert.deepEqual(await read(), { ...fixture, pictures: newer });
      await trainer.locator('#wilson-backup-changed').waitFor();
      assert.equal(await trainer.evaluate(() => {
        try { WilsonStorage.setItem('ttk-wilson-picture-input-v1', '{}'); return false; } catch { return true; }
      }), true, 'An already-open trainer cannot overwrite the newly restored progress');

      const course = { ...fixture.course, days: { '2026-11-26': 4 } };
      await choose(JSON.stringify({ ...course, learning: fixture.learning }));
      await target.locator('#apply').click();
      await target.waitForFunction(() => Object.hasOwn(WilsonStorage.snapshot().course.days, '2026-11-26'));
      assert.deepEqual(await read(), { ...fixture, pictures: newer, course });
      await target.locator('#swap').click();
      await target.waitForFunction(() => Object.hasOwn(WilsonStorage.snapshot().course.days, '2026-11-27'));
      assert.deepEqual(await read(), { ...fixture, pictures: newer });
    } finally { await fresh.close(); }

    const oldBrowser = await browser.newContext({ viewport: { width, height: 860 } });
    try {
      const target = await oldBrowser.newPage();
      await target.goto(href('/wilson-backup', lang));
      const choose = blob => target.locator('#backup-file').setInputFiles({ name: 'old.json', mimeType: 'application/json', buffer: Buffer.from(blob) });
      await choose(JSON.stringify({ format: 'thetwokings-wilson', version: 1, parts: legacyFixture }));
      await target.locator('#apply').click();
      await target.waitForFunction(() => WilsonStorage.snapshot().pictures?.tested === 6);
      assert.deepEqual(await target.evaluate(() => WilsonStorage.snapshot()), legacyFixture);
      const progress = await oldBrowser.newPage();
      await progress.goto(href('/wilson-progress', lang));
      assert.equal(await progress.locator('#learner').isHidden(), true);
      assert.equal(await progress.locator('#lab-parts').innerText(), '0 / 6');
      assert.equal(await progress.locator('#lab-terms').innerText(), '0 / 3');
    } finally { await oldBrowser.close(); }
    console.log('Wilson backup: current and old backup, profile, lab, cancel, malformed file, partial restore and rollback', lang, width, origin.origin);
  } finally { await context.close(); }
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME });
  try {
    for (const [lang, width] of [['de', 390], ['en', 1440], ['zh', 390]]) await run(browser, lang, width);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
