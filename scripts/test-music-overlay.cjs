/* Persistent music is a document-lifetime guarantee: do not replace these
 * checks with saved currentTime, synthetic media events, or playback mocks. */
'use strict';

const assert = require('node:assert/strict');
const { mkdir } = require('node:fs/promises');
const { join } = require('node:path');
const { chromium } = require('playwright-core');

const base = new URL(process.env.BASE_URL || process.env.PREVIEW_URL || 'http://127.0.0.1:8765/');
assert.ok(['http:', 'https:'].includes(base.protocol), 'BASE_URL must be an HTTP(S) site');
const shotDir = process.env.HOMEPAGE_SCREENSHOTS;

function diagnostics(page, label) {
  page.on('pageerror', error => console.error('[' + label + '] pageerror:', error.message));
  page.on('requestfailed', request => {
    const failure = request.failure()?.errorText || 'unknown failure';
    // Navigating away routinely aborts unfinished images; retain real failures.
    if (!failure.includes('ERR_ABORTED')) {
      console.error('[' + label + '] requestfailed:', request.resourceType(), request.url(), failure);
    }
  });
}

async function startProbe(page, selector) {
  await page.evaluate(selector => {
    const audio = document.querySelector(selector);
    const probe = window.__musicContinuityProbe = {
      audio,
      source: audio.currentSrc,
      initialTime: audio.currentTime,
      lastTime: audio.currentTime,
      events: [],
    };
    for (const type of ['pause', 'loadstart', 'emptied', 'abort', 'ended', 'error']) {
      audio.addEventListener(type, () => probe.events.push({ type, time: audio.currentTime }));
    }
  }, selector);
}

async function contentFrame(page) {
  const element = await page.locator('#ttk-page-frame').elementHandle();
  const frame = await element.contentFrame();
  assert.ok(frame, 'The page content has its own persistent frame');
  return frame;
}

async function waitForRoute(page, path, hash) {
  await page.waitForFunction(({ source, hash }) => {
    const frame = document.querySelector('#ttk-page-frame');
    const url = frame?.contentWindow?.location;
    return url && new RegExp(source).test(url.pathname) &&
      (hash === undefined || url.hash === hash);
  }, { source: path.source, hash });
  const frame = await contentFrame(page);
  await frame.waitForLoadState('domcontentloaded');
  await page.waitForFunction(() => {
    const child = document.querySelector('#ttk-page-frame')?.contentWindow?.location;
    const outer = new URL(location.href);
    if (!child || !outer.searchParams.get('view')) return false;
    const represented = new URL(outer.searchParams.get('view'), location.origin);
    return represented.href === child.href;
  });
  assert.equal(new URL(frame.url()).origin, base.origin, 'Navigation must remain on the test deployment');
  assert.equal(new URL(page.url()).origin, base.origin, 'The host must remain on the test deployment');
  return frame;
}

async function begin(page, language = 'de') {
  await page.goto(new URL('/?lang=' + language, base).href, { waitUntil: 'domcontentloaded' });
  await page.locator('#musik .music-launch').click();
  await page.locator('#ttk-music-player').waitFor();
  const frame = await waitForRoute(page, /^\/(?:index(?:\.html)?)?$/);
  assert.equal(await page.locator('#ttk-music-tracks button').count(), 6);
  const audio = page.locator('[data-ttk-audio]');
  assert.equal(await audio.count(), 1, 'There must be exactly one persistent audio element');
  assert.equal(await audio.evaluate(a => a.paused), true, 'Opening the player must not autoplay');
  assert.ok(await audio.evaluate(a => a.currentTime < 0.1), 'Opening starts at the beginning, paused');
  await page.locator('#ttk-music-play').click();
  await page.waitForFunction(() => {
    const a = document.querySelector('[data-ttk-audio]');
    return a && !a.paused && a.currentTime > 0.2 && Number.isFinite(a.duration) && !a.error;
  }, null, { timeout: 25000 });
  await startProbe(page, '[data-ttk-audio]');
  if (await page.locator('#ttk-music-details').isVisible()) {
    await page.locator('#ttk-music-toggle').click();
  }
  assert.equal(await page.locator('#ttk-music-details').isVisible(), false);
  return frame;
}

async function continuous(page, label) {
  // A new document/audio node, source reload or brief pause is a failure even
  // if the replacement eventually reaches the former playback position.
  await page.waitForFunction(() => {
    const probe = window.__musicContinuityProbe;
    return probe && probe.audio.currentTime > probe.lastTime + 0.08;
  }, null, { timeout: 8000 });
  const result = await page.evaluate(() => {
    const probe = window.__musicContinuityProbe;
    const a = document.querySelector('[data-ttk-audio]');
    const result = {
      sameElement: a === probe.audio && a.isConnected,
      sameSource: a.currentSrc === probe.source,
      time: a.currentTime,
      previous: probe.lastTime,
      paused: a.paused,
      error: a.error?.code || null,
      events: probe.events,
    };
    probe.lastTime = a.currentTime;
    return result;
  });
  assert.equal(result.sameElement, true, label + ': the original audio element must survive');
  assert.equal(result.sameSource, true, label + ': the source must not be reloaded');
  assert.equal(result.paused, false, label + ': playback must continue');
  assert.equal(result.error, null, label + ': no media error');
  assert.ok(result.time > result.previous, label + ': playback time must advance');
  assert.deepEqual(result.events, [], label + ': no pause, reload or end events');
  console.log('Continuous audio:', label, result.time.toFixed(2) + 's');
}

async function compactLayout(page, width) {
  const layout = await page.evaluate(() => {
    const player = document.querySelector('#ttk-music-player').getBoundingClientRect();
    const frame = document.querySelector('#ttk-page-frame').getBoundingClientRect();
    return {
      width: innerWidth,
      height: innerHeight,
      documentWidth: document.documentElement.scrollWidth,
      player: { left: player.left, right: player.right, top: player.top, bottom: player.bottom },
      frame: { left: frame.left, right: frame.right, top: frame.top, bottom: frame.bottom },
    };
  });
  assert.ok(layout.documentWidth <= width + 1, width + 'px: no horizontal page overflow');
  assert.ok(layout.player.left >= -1 && layout.player.right <= width + 1, width + 'px: player fits');
  assert.ok(layout.player.bottom <= layout.height + 1, width + 'px: player remains within viewport');
  assert.ok(layout.frame.bottom <= layout.player.top + 1, width + 'px: the player does not cover page controls');
  for (const id of ['#ttk-music-toggle', '#ttk-music-play', '#ttk-music-next', '#ttk-music-stop']) {
    const control = await page.locator(id).boundingBox();
    assert.ok(control && control.x >= -1 && control.x + control.width <= width + 1 &&
      control.y >= -1 && control.y + control.height <= layout.height + 1, id + ' is reachable');
  }
}

async function desktop(browser) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  page.setDefaultTimeout(15000);
  diagnostics(page, 'desktop');
  try {
    let frame = await begin(page);
    await continuous(page, 'open and collapse');
    await compactLayout(page, 1440);

    await frame.locator('.lab-launch').click();
    frame = await waitForRoute(page, /^\/wilson-lernlabor\/(?:index\.html)?$/);
    await frame.locator('#section-next').waitFor();
    await continuous(page, 'homepage → learning lab');

    const initialLabHash = new URL(frame.url()).hash;
    await frame.locator('#section-next').click();
    await frame.waitForFunction(previous => location.hash !== previous && location.hash.startsWith('#lab/'), initialLabHash);
    const nextLabHash = new URL(frame.url()).hash;
    await waitForRoute(page, /^\/wilson-lernlabor\/(?:index\.html)?$/, nextLabHash);
    await continuous(page, 'learning lab internal route');
    await page.evaluate(() => history.back());
    frame = await waitForRoute(page, /^\/wilson-lernlabor\/(?:index\.html)?$/, initialLabHash);
    await continuous(page, 'learning lab browser Back');
    await page.evaluate(() => history.forward());
    frame = await waitForRoute(page, /^\/wilson-lernlabor\/(?:index\.html)?$/, nextLabHash);
    await continuous(page, 'learning lab browser Forward');

    await frame.locator('[data-discovery-place="werkzeug-oeffnen"]').click();
    frame = await waitForRoute(page, /^\/(?:index(?:\.html)?)?$/);
    await continuous(page, 'learning lab → homepage');
    await frame.locator('.comic-reading').click();
    frame = await waitForRoute(page, /^\/comic(?:\.html)?$/);
    await frame.locator('#next').click();
    await waitForRoute(page, /^\/comic(?:\.html)?$/, '#1');
    assert.equal(await frame.locator('#page-select').inputValue(), '1');
    await continuous(page, 'comic and its page selection');

    await frame.locator('header .brand').click();
    frame = await waitForRoute(page, /^\/(?:index(?:\.html)?)?$/);
    await frame.locator('[data-lang="en"]').click();
    await page.waitForFunction(() => document.querySelector('#ttk-page-frame').contentDocument.documentElement.lang === 'en');
    await continuous(page, 'homepage language switch');
    await frame.locator('#projekte a[href*="seekarte"]').click();
    frame = await waitForRoute(page, /^\/seekarte(?:\.html)?$/);
    assert.equal(new URL(frame.url()).searchParams.get('lang'), 'en');
    await continuous(page, 'homepage → sea chart');

    await page.evaluate(() => history.back());
    frame = await waitForRoute(page, /^\/(?:index(?:\.html)?)?$/);
    await continuous(page, 'cross-page browser Back');
    await page.evaluate(() => history.forward());
    frame = await waitForRoute(page, /^\/seekarte(?:\.html)?$/);
    await continuous(page, 'cross-page browser Forward');

    await frame.locator('#home').click();
    frame = await waitForRoute(page, /^\/(?:index(?:\.html)?)?$/);
    await frame.locator('#musik .music-launch').click();
    await page.locator('#ttk-music-details').waitFor();
    assert.equal(await page.locator('[data-ttk-audio]').count(), 1);
    await continuous(page, 'reopen player from a child homepage');
    await page.locator('#ttk-music-tracks button').first().click();
    await continuous(page, 'reselect the currently playing track');
    await page.locator('#ttk-music-toggle').click();
    await continuous(page, 'collapse again');

    if (shotDir) await page.screenshot({ path: join(shotDir, 'music-overlay-desktop.png') });

    // User-requested track changes may reload the media; the continuity probe
    // above has finished before this intentional change.
    const oldSource = await page.locator('[data-ttk-audio]').evaluate(a => a.currentSrc);
    await page.locator('#ttk-music-next').click();
    await page.waitForFunction(previous => {
      const a = document.querySelector('[data-ttk-audio]');
      return a.currentSrc !== previous && !a.paused && a.currentTime > 0.1;
    }, oldSource, { timeout: 25000 });
    assert.match(await page.locator('[data-ttk-audio]').evaluate(a => a.currentSrc), /restlicht-ultima-luz\.mp3$/);
    await page.locator('#ttk-music-play').click();
    await page.waitForFunction(() => document.querySelector('[data-ttk-audio]').paused);
    console.log('Verified explicit next-track and pause controls.');

    const restoredRoute = new URL(page.url()).searchParams.get('view');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('#ttk-music-player').waitFor();
    await waitForRoute(page, /^\/(?:index(?:\.html)?)?$/);
    assert.equal(new URL(page.url()).searchParams.get('view'), restoredRoute, 'Reload preserves the selected content page');
    assert.equal(await page.locator('[data-ttk-audio]').evaluate(a => a.paused), true, 'Reload must not autoplay');
    console.log('Verified shared/reloaded browsing URL without autoplay.');

    await page.locator('#ttk-music-stop').click();
    await page.waitForFunction(() => !document.querySelector('#ttk-music-shell'));
    assert.equal(new URL(page.url()).searchParams.has('music'), false, 'Stopping exits persistent browsing');
    console.log('Verified player stop and return to normal site navigation.');
  } finally {
    await page.close();
  }
}

async function standalone(browser) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  page.setDefaultTimeout(15000);
  diagnostics(page, 'standalone');
  try {
    await page.goto(new URL('/music/?lang=de', base).href, { waitUntil: 'domcontentloaded' });
    await page.locator('.track').first().click();
    await page.waitForFunction(() => {
      const a = document.querySelector('#audio');
      return a && !a.paused && a.currentTime > 0.2 && !a.error;
    }, null, { timeout: 25000 });
    // Begin observing BEFORE the home click and before the overlay has added
    // data-ttk-audio: the original, already playing node must be adopted intact.
    await startProbe(page, '#audio');
    await page.locator('#homeLink').click();
    await page.locator('#ttk-music-player').waitFor();
    const frame = await waitForRoute(page, /^\/(?:index(?:\.html)?)?$/);
    assert.equal(await page.locator('[data-ttk-audio]').count(), 1);
    await continuous(page, 'standalone player → persistent homepage');
    if (await page.locator('#ttk-music-details').isVisible()) {
      await page.locator('#ttk-music-toggle').click();
    }
    await frame.locator('.comic-reading').click();
    await waitForRoute(page, /^\/comic(?:\.html)?$/);
    await continuous(page, 'adopted standalone audio → comic');
    console.log('Verified standalone adoption without pausing, replacing or reloading its audio.');
  } finally {
    await page.close();
  }
}

async function mobile(browser, width) {
  const page = await browser.newPage({
    viewport: { width, height: width === 320 ? 740 : 844 },
    isMobile: true,
    hasTouch: true,
  });
  page.setDefaultTimeout(15000);
  diagnostics(page, 'mobile-' + width);
  try {
    let frame = await begin(page, width === 320 ? 'zh' : 'de');
    await compactLayout(page, width);
    await frame.locator('#projekte a[href*="seekarte"]').click();
    frame = await waitForRoute(page, /^\/seekarte(?:\.html)?$/);
    await continuous(page, width + 'px mobile page change');
    await compactLayout(page, width);
    await page.locator('#ttk-music-toggle').click();
    await page.locator('#ttk-music-details').waitFor();
    const panel = await page.locator('#ttk-music-player').boundingBox();
    assert.ok(panel && panel.x >= -1 && panel.x + panel.width <= width + 1 && panel.y >= -1,
      width + 'px: expanded player fits within the viewport');
    if (shotDir) await page.screenshot({ path: join(shotDir, 'music-overlay-' + width + '.png') });
    await page.locator('#ttk-music-toggle').click();
    await continuous(page, width + 'px mobile collapse');
    await compactLayout(page, width);
    console.log('Verified mobile controls:', width + 'px');
  } finally {
    await page.close();
  }
}

(async () => {
  if (shotDir) await mkdir(shotDir, { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  try {
    await desktop(browser);
    await standalone(browser);
    await mobile(browser, 390);
    await mobile(browser, 320);
    console.log('Persistent music overlay regression passed. Touch emulation is not an iPhone Safari test.');
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
