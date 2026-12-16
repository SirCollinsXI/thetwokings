'use strict';
const { strict: assert } = require('node:assert');
const { join } = require('node:path');
const { pathToFileURL } = require('node:url');
const engine = process.argv[2];
assert.ok(['chromium', 'webkit'].includes(engine));
const url = pathToFileURL(join(__dirname, '../wilson-lernlabor/werkzeugschliessen.html'));

async function run() {
  const browser = await require('playwright-core')[engine].launch({ headless: true });
  try {
    for (const [width, height] of [[320, 640], [390, 844], [1280, 800]]) {
      for (const lang of ['de', 'en', 'zh']) {
        const mobile = width < 600;
        const page = await browser.newPage({
          viewport: { width, height }, hasTouch: mobile, isMobile: mobile,
          colorScheme: width === 390 ? 'dark' : 'light', reducedMotion: 'reduce'
        });
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        await page.route(/^https?:/, route => { errors.push('Unexpected request'); return route.abort(); });
        await page.goto(url.href + '?lang=' + lang);
        await page.locator('[data-action=go]').waitFor({ timeout: 5000 });
        const press = async key => {
          const button = page.locator('[data-action=' + key + ']');
          if (mobile) await button.tap({ timeout: 5000 });
          else await button.click({ timeout: 5000 });
        };
        async function expect(status, travel, force) {
          const result = await page.evaluate(() => [
            document.querySelector('#gate').dataset.status,
            document.querySelector('#travel').value, document.querySelector('#force').value,
            document.documentElement.scrollWidth <= window.innerWidth + 1,
            [...document.querySelectorAll('#actions button')].every(b => b.textContent.trim() && b.getBoundingClientRect().height >= 42)
          ]);
          assert.deepEqual(result, [status, travel, force, true, true], engine + ' ' + lang + ' ' + width + ' ' + JSON.stringify(result));
        }
        await expect('locked', 0, 0);
        await press('go');
        await press('build');
        await expect('locked', 70, 0);
        await press('protect');
        await press('inject');
        await expect('locked', 100, 0);
        await press('build');
        await expect('ready', 100, 100);
        await press('other');
        await press('go');
        await press('protect');
        await press('build');
        await expect('fault', 90, 0);
        await press('stop');
        await expect('fault', 90, 0);
        assert.match(await page.locator('#completed').innerText(), /^2\/2/);
        assert.ok((await page.locator('#back').getAttribute('href')).endsWith('?lang=' + lang + '#lab/cycle/close'));
        await page.locator('#restart').click();
        await expect('locked', 0, 0);
        assert.deepEqual(errors, []);
        await page.close();
        console.log(engine, lang, width, 'PASS: both cycles, early inputs, restart and layout');
      }
    }
  } finally { await browser.close(); }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
