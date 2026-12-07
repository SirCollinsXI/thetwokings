const assert = require('node:assert/strict');

module.exports = async function testDiscoveries(browser, origin) {
  const {seedFeed} = await import('../fundstuecke-katalog.mjs');
  const context = await browser.newContext({viewport:{width:390,height:844},hasTouch:true});
  // Content checks use the visitor's music-off state; see test-music-overlay.cjs
  // for default-on playback and navigation through the content frame.
  await context.addInitScript(() => {
    try { sessionStorage.setItem('ttk.music.autostart', 'off'); } catch (_) {}
  });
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
    if (writes.length === 1) return route.abort('connectionreset');
    return route.fulfill({status:202,json:{status:'pending',receipt:post.requestId}});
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
  await verifyAvailability(browser,origin,seedFeed);
};

async function verifyAvailability(browser,origin,seedFeed) {
  const page = await browser.newPage();
  const posts = [];
  let available = false;
  let reply = 503;
  let releaseInitialRead;
  const initialRead = new Promise(resolve => { releaseInitialRead = resolve; });
  await page.route('**/api/fundstuecke*', async route => {
    const req = route.request();
    if (req.method() === 'GET') {
      await initialRead;
      return route.fulfill({json:{...seedFeed('en'),available}});
    }
    const data = req.postDataJSON();
    posts.push(data);
    const json = reply === 'wrong' ? {status:'pending',receipt:'unrelated'} :
      reply === 202 ? {status:'pending',receipt:data.requestId} : {error:'test'};
    return route.fulfill({status:reply === 'wrong' ? 202 : reply,json});
  });
  const send = page.locator('#discovery-send');
  const consent = page.locator('#discovery-consent');
  const note = page.locator('#discovery-note');
  const recheck = page.locator('#discovery-recheck');
  const state = page.locator('.discovery-availability');
  try {
    await page.goto(new URL('/homepage-preview.html?lang=en#discovery-editor',origin).href,{waitUntil:'domcontentloaded'});
    await page.locator('#discovery-list article button').first().click();
    await note.fill('Wait until the mould is open.');
    await page.locator('#discovery-show').click();
    await consent.check();
    assert.equal(await state.getAttribute('data-state'),'checking');
    assert.equal(await send.isDisabled(),true);
    releaseInitialRead();
    await recheck.waitFor();
    assert.match(await state.innerText(),/test site/i);
    assert.equal(await send.isDisabled(),true);
    const live = page.locator('#discovery-live');
    assert.equal(await live.getAttribute('target'),'_blank');
    assert.equal(await live.getAttribute('href'),'https://thetwokings.de/?lang=en#fuer-den-naechsten');
    assert.equal(posts.length,0);
    available = true;
    await recheck.click();
    await page.waitForFunction(()=>!document.getElementById('discovery-send').disabled);
    assert.equal(await consent.isChecked(),true);
    await send.click();
    await page.waitForFunction(()=>document.getElementById('discovery-status').textContent.includes('outage'));
    assert.equal(await send.isDisabled(),true);
    assert.equal(await note.inputValue(),'Wait until the mould is open.');
    assert.equal(await consent.isChecked(),true);
    await recheck.click();
    await page.waitForFunction(()=>!document.getElementById('discovery-send').disabled);
    assert.equal(posts.length,1,'Availability checks must never post the draft');
    reply = 409; await send.click();
    await page.waitForFunction(()=>document.getElementById('discovery-status').textContent.includes('new reference'));
    assert.equal(posts[1].requestId,posts[0].requestId);
    reply = 400; await send.click();
    await page.waitForFunction(()=>document.getElementById('discovery-status').textContent.includes('300'));
    assert.notEqual(posts[2].requestId,posts[1].requestId);
    assert.equal(await send.isDisabled(),true);
    await note.fill('Follow the ring as the mould opens.');
    await page.locator('#discovery-show').click();
    await consent.check();
    reply = 429; await send.click();
    await page.waitForFunction(()=>document.getElementById('discovery-status').textContent.includes('later'));
    reply = 'wrong'; await send.click();
    await page.waitForFunction(()=>document.getElementById('discovery-status').textContent.includes('valid receipt'));
    assert.equal(await note.inputValue(),'Follow the ring as the mould opens.');
    reply = 202; await send.click();
    await page.waitForFunction(()=>document.getElementById('discovery-status').textContent.includes('Your reference'));
    assert.equal(await note.inputValue(),'');
    assert.equal(posts[3].requestId,posts[4].requestId);
    assert.equal(posts[4].requestId,posts[5].requestId);
  } finally { releaseInitialRead(); await page.close(); }
}
