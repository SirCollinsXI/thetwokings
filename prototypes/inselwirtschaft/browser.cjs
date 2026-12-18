'use strict';
// Landscape touch simulation. Loading the live page is opt-in. The village
// state and all interaction stay inside the local browser session.
const assert = require('node:assert/strict');
const {chromium} = require('playwright-core');

async function run() {
  const browser = await chromium.launch({
    args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader']
  });
  const errors = [];
  try {
    const page = await browser.newPage({
      viewport: {width: 844, height: 390}, hasTouch: true, isMobile: true
    });
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      console.log(message.type(), message.text().slice(0, 500));
      if (/SCRIPT ERROR|^ERROR:|RuntimeError|SyntaxError|Parse Error/.test(message.text())) {
        errors.push(message.text());
      }
    });
    page.on('response', r => {
      if (!r.ok() && !r.url().endsWith('favicon.ico')) errors.push(r.url() + ' ' + r.status());
    });
    await page.goto(process.env.VILLAGE_URL || 'http://127.0.0.1:8080/prototypes/inselwirtschaft/');
    assert.equal(await page.locator('#back').getAttribute('href'), '/das-wehr/?lang=de');
    const status = page.locator('output');
    async function expectStatus(pattern) {
      try {
        await status.filter({hasText: pattern}).waitFor({state: 'attached', timeout: 18000});
      } catch (error) {
        console.error('Loader', await page.locator('main').isVisible(), await page.locator('p').textContent());
        console.error('Status', await status.textContent());
        throw error;
      }
      return status.textContent();
    }
    await expectStatus(/Inselwirtschaft · Läuft/);
    await page.locator('main').waitFor({state: 'hidden'});
    // Godot keeps the 1056 × 624 viewport centered inside the canvas.
    const box = await page.locator('canvas').boundingBox();
    const scale = Math.min(box.width / 1056, box.height / 624);
    const point = (x, y) => page.touchscreen.tap(
      box.x + box.width / 2 + (x - 528) * scale,
      box.y + box.height / 2 + (y - 312) * scale
    );
    const tap = i => point(100 + i * 171, 573);
    const plant = () => point(476, 169);
    await tap(0);
    const before = await expectStatus(/Pause .*Schiff aktiv/);
    const tick = Number(before.match(/Takt (\d+)/)[1]);
    await tap(2);
    await expectStatus(/Pause .*Schiff gestoppt/);
    await tap(1);
    await expectStatus(new RegExp('Pause · Takt ' + (tick + 1) + ' · Schiff gestoppt'));
    await tap(5);
    await expectStatus(/Läuft · Takt 0 · Schiff aktiv · Häuser 0 · Wall 0/);
    await tap(0);
    const fresh = await expectStatus(/Pause .*Aufforsten an/);
    let at = Number(fresh.match(/Takt (\d+)/)[1]);
    assert(at < 5, 'Expected a fresh village after restart');
    await plant();
    await expectStatus(/Pause .*Aufforsten aus/);
    async function until(tick) {
      while (at < tick) {
        await tap(1);
        await expectStatus(new RegExp('Pause · Takt ' + (++at) + ' ·'));
      }
      return status.textContent();
    }
    assert.match(await until(8), /Aufforsten aus .*Stümpfe [1-4] · Wald 16/);
    await plant();
    await expectStatus(/Pause .*Aufforsten an/);
    assert.match(await until(14), /Jungbäume 6 · Stümpfe 0 · Wald 12/);
    await page.screenshot({path: 'dorf-jungwald.png'});
    assert.match(await until(34), /Häuser 3 .*Jungbäume 0 · Stümpfe 0 · Wald 24/);
    await page.screenshot({path: 'dorf-wald.png'});
    assert.deepEqual(errors, []);
    console.log('Godot web · Pause, Schiff, Einzelschritt, Neustart und Aufforstung OK');
  } finally {
    if (errors.length) console.error(errors);
    await browser.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
