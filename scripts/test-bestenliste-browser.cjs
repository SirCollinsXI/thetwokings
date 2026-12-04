const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright-core');

async function run() {
  const root = path.resolve(__dirname, '..');
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.wav': 'audio/wav' };
  const server = http.createServer(async (req, res) => {
    try {
      const file = path.resolve(root, '.' + new URL(req.url, 'http://localhost').pathname);
      assert.ok(file.startsWith(root + path.sep));
      const data = await fs.readFile(file);
      res.setHeader('content-type', types[path.extname(file)] || 'application/octet-stream');
      res.end(data);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  let browser;
  try {
    browser = await chromium.launch({ executablePath: process.env.CHROME,
      args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
    const errors = [];
    const entries = [];
    const writes = [];
    page.on('pageerror', err => errors.push(err.message));
    // Composite browser tests capture requests locally. API and SQL behaviour is tested independently.
    await page.route(origin + '/api/bestenliste?*', async route => {
      const req = route.request();
      const board = new URL(req.url()).searchParams.get('board');
      if (req.method() === 'GET') {
        return route.fulfill({ json: { rows: entries.filter(r => r.board === board).map(({ alias, score }) => ({ alias, score })) } });
      }
      writes.push(req.method());
      const data = req.postDataJSON();
      if (req.method() === 'POST') {
        entries.push({ board, ...data });
        return route.fulfill({ status: 201, json: { status: 'saved' } });
      }
      const i = entries.findIndex(entry => entry.key === data.key);
      if (i !== -1) entries.splice(i, 1);
      return route.fulfill({ json: { status: 'removed' } });
    });
    for (const board of ['wuestenbogen', 'piratenjagd', 'inselpfad']) {
      await page.goto(origin + '/' + board + '.html?lang=en');
      await page.waitForFunction(() => !!window.TTKLeaderboard);
      const button = page.locator('[data-ranking]:visible').first();
      assert.equal(await button.innerText(), 'Leaderboard');
      await button.tap();
      await page.getByText('Be the first to make the board.').waitFor();
      assert.equal(await page.locator('#ttk-ranking form').isVisible(), false);
      assert.equal(await page.locator('.ranking-private').getAttribute('href'), '/datenschutz#bestenlisten-en');
      await page.keyboard.press('Escape');
      assert.equal(await page.locator('#ttk-ranking').isVisible(), false);
    }
    for (const step of ['wait', 'up', 'up', 'down', 'right', 'right', 'right', 'right']) {
      await page.locator(step === 'wait' ? '#wait' : '[data-dir="' + step + '"]').tap();
    }
    await page.locator('[data-ranking]').tap();
    await page.getByText('Your result · 8 turns').waitFor();
    assert.deepEqual(writes, [], 'playing, reading and finishing do not publish anything');
    await page.locator('.ranking-submit').tap();
    await page.getByText('Your result has been published.').waitFor();
    assert.equal(entries.length, 1);
    assert.equal(entries[0].score, 8);
    assert.equal(entries[0].consent, true);
    await page.reload();
    await page.locator('[data-lang=zh]').tap();
    await page.locator('[data-ranking]').tap();
    await page.getByText('最近 90 天前 20 名').waitFor();
    await page.locator('.ranking-mine button').tap();
    await page.getByText('记录已删除。').waitFor();
    assert.equal(entries.length, 0);
    assert.deepEqual(writes, ['POST', 'DELETE']);
    assert.deepEqual(errors, []);
    console.log('Three game entry points, mobile EN/ZH rankings, keyboard dismissal, real island finish, opt-in and self-removal passed.');
  } finally {
    await browser?.close();
    await new Promise(resolve => server.close(resolve));
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
