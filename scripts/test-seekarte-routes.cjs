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

async function balloonFerry(browser, origin) {
  const cases = [
    { lang: 'de', width: 320, touch: true },
    { lang: 'en', width: 1100, touch: false },
    { lang: 'zh', width: 390, touch: true },
  ];
  const symbols = { '★': 'star', '☾': 'moon', '☁': 'cloud' };
  for (const test of cases) {
    const ctx = await browser.newContext({
      viewport: { width: test.width, height: 844 },
      isMobile: test.touch,
      hasTouch: test.touch,
      reducedMotion: 'reduce',
    });
    try {
      await ctx.addInitScript(() => localStorage.setItem('ttk-seekarte-v1.dock', '1'));
      const page = await ctx.newPage();
      await page.goto(origin + '/dosenkai?lang=' + test.lang);
      assert.equal(await page.evaluate(() => localStorage.getItem('ttk-seekarte-v1.dock')), '1');
      await page.locator('[data-word="ferry"]').click();
      await page.locator('[data-symbol]').first().waitFor();
      assert.equal(new URL(page.url()).searchParams.get('lang'), test.lang);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.equal(await page.locator('.ferry').evaluate(node => getComputedStyle(node).animationName), 'none');

      for (let hit = 0; hit < 3; hit++) {
        const prompt = await page.locator('#target').innerText();
        const target = Object.entries(symbols).find(([symbol]) => prompt.includes(symbol))[1];
        if (hit === 0) {
          const wrong = Object.values(symbols).find(key => key !== target);
          await page.locator('[data-symbol="' + wrong + '"]').click();
          assert.match(await page.locator('#result').innerText(), /1/);
        }
        const button = page.locator('[data-symbol="' + target + '"]');
        if (test.touch) await button.tap();
        else {
          await button.focus();
          await page.keyboard.press('Enter');
        }
        assert.ok(await button.isDisabled());
      }

      assert.match(await page.locator('#personal-best').innerText(), /4/);
      assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('ttk-harbour-v1-ballonfaehre'))), [4]);
      await page.locator('[data-ranking="ballonfaehre"]').click();
      assert.match(await page.locator('.ranking-score').innerText(), /4/);
      await page.locator('.ranking-close').click();
      await page.reload();
      assert.match(await page.locator('#personal-best').innerText(), /4/);
      await page.locator('.home-link').click();
      assert.equal(new URL(page.url()).hash, '#hafen-dosenkai');
      assert.equal(await page.evaluate(() => localStorage.getItem('ttk-seekarte-v1.dock')), '1');
      await page.locator('[data-free-game="ballonfaehre"]').click();
      assert.equal(new URL(page.url()).searchParams.get('lang'), test.lang);
    } finally {
      await ctx.close();
    }
  }
  console.log('Ballonfähre: old dock save, touch/keyboard, DE/EN/zh, failed shot, score, reload and chart return passed.');
}

async function wallArc(browser, origin) {
  const cases = [
    { lang: 'de', width: 320, touch: true },
    { lang: 'en', width: 1100, touch: false },
    { lang: 'zh', width: 390, touch: true },
  ];
  for (const test of cases) {
    const ctx = await browser.newContext({
      viewport: { width: test.width, height: 844 }, isMobile: test.touch, hasTouch: test.touch,
      reducedMotion: 'reduce',
    });
    try {
      await ctx.addInitScript(() => {
        localStorage.setItem('ttk-seekarte-v1.dock', '1');
        localStorage.setItem('ttk-harbour-v1-ballonfaehre', '[4]');
      });
      const page = await ctx.newPage();
      await page.goto(origin + '/ballonfaehre?lang=' + test.lang);
      await page.locator('[data-word="wallStation"]').click();
      const board = page.locator('#wall-game');
      await board.waitFor();
      await page.waitForFunction(() => document.querySelector('#wall-game')?.dataset.wall === '0,0,0');
      assert.equal(new URL(page.url()).searchParams.get('lang'), test.lang);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.equal(await board.getAttribute('data-wall'), '0,0,0');

      async function slider(id, value) {
        await page.locator('#' + id).evaluate((element, next) => {
          element.valueAsNumber = next;
          element.dispatchEvent(new Event('input', { bubbles: true }));
        }, value);
      }
      await slider('angle', 25); await slider('power', 70);
      await page.locator('#fire').click();
      assert.equal(await board.getAttribute('data-wall'), '0,0,1');
      await page.locator('#fire').click();
      assert.equal(await board.getAttribute('data-wall'), '0,0,2');
      assert.equal(await page.locator('#signal').getAttribute('data-event'), 'breach');
      await page.locator('#reset').click();
      assert.equal(await board.getAttribute('data-wall'), '0,0,0');
      assert.equal(await board.getAttribute('data-shots'), '0');

      if (test.touch) await page.locator('#fire').tap();
      else { await board.focus(); await page.keyboard.press('Space'); }
      assert.equal(await board.getAttribute('data-status'), 'won');
      assert.equal(await board.getAttribute('data-bell'), 'ringing');
      assert.match(await page.locator('#personal-best').innerText(), /1/);
      assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('ttk-harbour-v1-hinter-mauer'))), [1]);
      assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('ttk-harbour-v1-ballonfaehre'))), [4]);
      assert.equal(await page.evaluate(() => localStorage.getItem('ttk-seekarte-v1.dock')), '1');
      await page.locator('[data-ranking="hinter-mauer"]').click();
      assert.match(await page.locator('.ranking-score').innerText(), /1/);
      await page.locator('.ranking-close').click();
      await page.reload();
      assert.match(await page.locator('#personal-best').innerText(), /1/);
      await page.locator('.home-link').click();
      await page.locator('[data-free-game="hinter-der-mauer"]').click();
      assert.equal(new URL(page.url()).searchParams.get('lang'), test.lang);
    } finally {
      await ctx.close();
    }
  }
  console.log('Hinter der Mauer: damage/breach/reset, high arc, old saves, touch/keyboard, DE/EN/zh, score and chart return passed.');
}

async function ballistaGate(browser, origin) {
  const cases = [
    { lang: 'de', width: 320, touch: true },
    { lang: 'en', width: 1100, touch: false },
    { lang: 'zh', width: 390, touch: true },
  ];
  for (const test of cases) {
    const ctx = await browser.newContext({
      viewport: { width: test.width, height: 844 }, isMobile: test.touch, hasTouch: test.touch,
      reducedMotion: 'reduce',
    });
    try {
      await ctx.addInitScript(() => {
        localStorage.setItem('ttk-seekarte-v1.dock', '1');
        localStorage.setItem('ttk-harbour-v1-ballonfaehre', '[4]');
        localStorage.setItem('ttk-harbour-v1-hinter-mauer', '[1]');
      });
      const page = await ctx.newPage();
      await page.goto(origin + '/hinter-der-mauer?lang=' + test.lang);
      await page.locator('[data-word="ballistaStation"]').click();
      const board = page.locator('#ballista-game');
      await board.waitFor();
      await page.waitForFunction(() => document.querySelector('#ballista-game')?.dataset.target === 'left');
      assert.equal(new URL(page.url()).searchParams.get('lang'), test.lang);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.equal(await board.getAttribute('data-stage'), '0');
      assert.match(await page.locator('.game-legal a').first().getAttribute('href'), /station=tor-der-balliste/);

      async function slider(id, value) {
        await page.locator('#' + id).evaluate((element, next) => {
          element.valueAsNumber = next;
          element.dispatchEvent(new Event('input', { bubbles: true }));
        }, value);
      }
      await slider('angle', 25); await slider('power', 45);
      await page.locator('#fire').click();
      assert.equal(await board.getAttribute('data-stage'), '0');
      assert.equal(await page.locator('#signal').getAttribute('data-event'), 'miss');

      await slider('angle', 40); await slider('power', 85);
      if (test.touch) await page.locator('#fire').tap();
      else { await board.focus(); await page.keyboard.press('Space'); }
      assert.equal(await board.getAttribute('data-stage'), '1');
      assert.equal(await board.getAttribute('data-target'), 'right');

      await slider('angle', 40); await slider('power', 95); await page.locator('#fire').click();
      assert.equal(await board.getAttribute('data-stage'), '2');
      assert.equal(await board.getAttribute('data-target'), 'middle');

      await slider('angle', 45); await slider('power', 85); await page.locator('#fire').click();
      assert.equal(await board.getAttribute('data-status'), 'won');
      assert.equal(await board.getAttribute('data-stage'), '3');
      assert.match(await page.locator('#personal-best').innerText(), /4/);
      assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('ttk-harbour-v1-tor-balliste'))), [4]);
      assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('ttk-harbour-v1-ballonfaehre'))), [4]);
      assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('ttk-harbour-v1-hinter-mauer'))), [1]);
      assert.equal(await page.evaluate(() => localStorage.getItem('ttk-seekarte-v1.dock')), '1');
      await page.locator('[data-ranking="tor-balliste"]').click();
      assert.match(await page.locator('.ranking-score').innerText(), /4/);
      await page.locator('.ranking-close').click();
      await page.reload();
      assert.match(await page.locator('#personal-best').innerText(), /4/);
      await page.locator('.home-link').click();
      assert.equal(new URL(page.url()).hash, '#hafen-dosenkai');
      await page.locator('[data-free-game="tor-der-balliste"]').click();
      assert.equal(new URL(page.url()).searchParams.get('lang'), test.lang);
    } finally {
      await ctx.close();
    }
  }
  console.log('Tor der Balliste: three alternating rings, old saves, touch/keyboard, DE/EN/zh, score, feedback and chart return passed.');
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

module.exports.balloonFerry = balloonFerry;
module.exports.wallArc = wallArc;
module.exports.ballistaGate = ballistaGate;
