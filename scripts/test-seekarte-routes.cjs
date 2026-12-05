const assert = require('node:assert/strict');

async function deliver(page, moves) {
  await page.locator('#board .tile.current').waitFor();
  for (const move of moves) {
    await page.locator(move === 'wait' ? '#wait' : '[data-dir="' + move + '"]').click();
  }
  assert.equal(await page.locator('#board').getAttribute('data-status'), 'won');
}

async function clearDock(page) {
  await page.locator('#station-dock .station-actions a').click();
  const aim = page.locator('#aim');
  const throwButton = page.locator('#throw');
  await page.locator('#signal[data-event="start"]').waitFor();
  // The range control aims along the shelf at the height of its lowest row.
  // Sweep from the centre out, then back across any tins displaced into the gaps.
  const positions = [50, 40, 60, 30, 70, 20, 80, 10, 90, 0, 100, 95, 85, 75, 65, 55, 45, 35, 25, 15, 5];
  for (const total of [6, 9]) {
    if (total === 9) await page.locator('#change-order').click();
    for (const [index, percent] of positions.entries()) {
      if (await page.locator('#round-return').isVisible()) break;
      await aim.evaluate((slider, value) => {
        slider.valueAsNumber = value;
        slider.dispatchEvent(new Event('input', { bubbles: true }));
      }, percent);
      await throwButton.click();
      await page.waitForFunction(shots => Number(document.querySelector('#throws').textContent) === shots
        && (!document.querySelector('#throw').disabled || !document.querySelector('#round-return').hidden), index + 1);
    }
    assert.equal(await page.locator('#cans').innerText(), total + ' / ' + total);
  }
  await page.locator('#round-return').click();
}

async function secureDeck(page) {
  await page.locator('#station-pirate .station-actions a').click();
  await page.locator('#start').click();
  for (const mode of ['classic', 'sailmaker']) {
    if (mode === 'sailmaker') {
      await page.locator('#switch-mode').click();
      assert.equal(await page.locator('[data-net] .wind-arrow').count(), 2);
    }
    // Drop only reloaded nets. All three catches still pass through the running game's physics.
    await page.waitForFunction(() => {
      if (!document.querySelector('#finish-panel').classList.contains('hidden')) return true;
      for (const net of document.querySelectorAll('[data-net]:enabled')) net.click();
      return false;
    }, undefined, { polling: 190, timeout: 60000 });
    assert.equal(await page.locator('#catches').innerText(), '3 / 3');
  }
  await page.locator('#finish-panel [data-sea-return]').click();
}

async function reefRoutes(page) {
  await page.locator('#station-reef').waitFor();
  return page.locator('#station-reef .station-actions a').evaluateAll(links =>
    links.map(link => new URL(link.href).searchParams.get('route')).sort());
}

module.exports = async function testSeaRoutes(browser, origin) {
  const crossings = {
    bridge: ['right', 'wait', 'up', 'up', 'right', 'right', 'right', 'up'],
    land: ['right', 'right', 'down', 'down', 'right', 'right'],
  };
  for (const first of ['bridge', 'land']) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    try {
      const page = await ctx.newPage();
      const entry = origin + '/seekarte?lang=' + (first === 'bridge' ? 'de' : 'zh');
      await page.goto(entry);
      assert.deepEqual(await reefRoutes(page), []);
      for (const id of ['dock', 'pirate']) {
        assert.equal(await page.locator('#station-' + id).getAttribute('data-state'), 'locked');
      }
      await page.locator('#station-post .station-actions a').click();
      await deliver(page, ['up', 'up', 'down', 'wait', 'right', 'right', 'right', 'right']);
      await page.locator('#chart-return').click();
      assert.deepEqual(await reefRoutes(page), []);
      if (first === 'bridge') await secureDeck(page);
      else await clearDock(page);
      assert.deepEqual(await reefRoutes(page), [first]);
      await page.locator('#station-reef .station-actions a').click();
      await page.locator('#board[data-route="' + first + '"]').waitFor();
      await deliver(page, crossings[first]);
      await page.locator('#round-return').click();
      assert.equal(await page.locator('#station-reef').getAttribute('data-state'), 'done');
      if (first === 'bridge') {
        await clearDock(page);
        assert.deepEqual(await reefRoutes(page), ['bridge', 'land']);
      }
      await page.close();
      const reopened = await ctx.newPage();
      await reopened.goto(entry);
      assert.deepEqual(await reefRoutes(reopened), first === 'bridge' ? ['bridge', 'land'] : ['land']);
      assert.equal(await reopened.locator('#station-reef').getAttribute('data-state'), 'done');
    } finally {
      await ctx.close();
    }
  }
  console.log('Seekarte: both first branches, both reef deliveries and stored routes passed.');
};
