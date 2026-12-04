const assert = require('node:assert/strict');

module.exports = async function testDiscoveries(browser, origin) {
  const {seedFeed} = await import('../fundstuecke-katalog.mjs');
  const context = await browser.newContext({viewport:{width:390,height:844},hasTouch:true});
  const writes = [];
  let unavailable = false;
  await context.route('**/api/fundstuecke*', async route => {
    const req = route.request();
    if (req.method() === 'GET') {
      const feed = seedFeed(new URL(req.url()).searchParams.get('lang'));
      return route.fulfill({json:{...feed,available:!unavailable}});
    }
    const post = req.postDataJSON();
    writes.push(post);
    return route.fulfill(writes.length === 1 ? {status:503, json:{error:'unavailable'}} :
      {status:202,json:{status:'pending',receipt:post.requestId}});
  });
  try {
    const page = await context.newPage();
    await page.goto(new URL('/?lang=en&ort=erstes-riff#fuer-den-naechsten',origin).href);
    const cards = page.locator('#discovery-list article');
    const note = page.locator('#discovery-note');
    const kind = page.locator('#discovery-kind');
    const consent = page.locator('#discovery-consent');
    assert.equal(await page.locator('#discovery-title').innerText(),'For the next explorer');
    await cards.first().waitFor();
    assert.equal(await cards.count(),1);
    assert.equal(await cards.first().locator('.discovery-actions a').last().getAttribute('href'),'/fundstuecke/ein-zug-bis-zur-ebbe?lang=en');
    await cards.first().getByRole('button').click();
    assert.equal(await page.locator('#discovery-place').inputValue(),'erstes-riff');
    await note.fill('水位变化以后，礁石可以通行。');
    await page.locator('#discovery-language').selectOption('zh');
    await kind.selectOption('assisted');
    await page.locator('#discovery-show').click();
    assert.equal(await page.locator('#discovery-preview-card [dir=auto]').getAttribute('lang'),'zh-Hans');
    assert.equal(await consent.isChecked(),false);
    await consent.check();
    await kind.selectOption('human');
    assert.equal(await page.locator('#discovery-preview').isVisible(),false);
    assert.equal(await consent.isChecked(),false);
    assert.equal(writes.length,0);
    await page.locator('#discovery-show').click();
    await consent.check();
    await page.locator('#discovery-send').click();
    await page.waitForFunction(() => document.getElementById('discovery-status').textContent.includes('not been confirmed'));
    await page.locator('#discovery-send').click();
    await page.waitForFunction(() => document.getElementById('discovery-status').textContent.includes('reference'));
    assert.equal(writes.length,2);
    assert.deepEqual(writes[0],writes[1]);
    assert.deepEqual([writes[1].place,writes[1].language,writes[1].kind,writes[1].consent],['erstes-riff','zh','human',true]);
    assert.equal(await note.inputValue(),'');
    assert.equal(await cards.filter({hasText:writes[1].text}).count(),0);
    unavailable = true;
    await page.locator('button[data-lang=zh]').click();
    await page.waitForFunction(() => document.getElementById('discovery-feed-status').textContent.includes('暂时'));
    assert.equal(await page.locator('#discovery-title').innerText(),'留给下一位探索者');
    await page.locator('#discovery-filter').selectOption('');
    assert.equal(await cards.count(),3);
    await page.locator('.discovery-links a[href="#teamfeedback"]').click();
    await page.locator('#feedback-note').waitFor();
    assert.equal(await page.locator('#feedback-permission').isVisible(),false);
    await page.goto(new URL('/?lang=de#spuren',origin).href);
    await page.locator('#trace-note').waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),true);
  } finally { await context.close(); }
};
