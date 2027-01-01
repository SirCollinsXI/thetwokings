/* Persistent music is a document-lifetime guarantee: do not replace these
 * checks with saved currentTime, synthetic media events, or playback mocks. */
'use strict';

const assert = require('node:assert/strict');
const { mkdir } = require('node:fs/promises');
const { join } = require('node:path');
const { chromium } = require('playwright-core');
const lockedVolume = require('./test-music-volume.cjs');

const base = new URL(process.env.BASE_URL || process.env.PREVIEW_URL || 'http://127.0.0.1:8765/');
assert.ok(['http:', 'https:'].includes(base.protocol), 'BASE_URL must be an HTTP(S) site');
const shotDir = process.env.HOMEPAGE_SCREENSHOTS;
const clubSource = '/music/audio/restlicht-club-mix.mp3';
const singleTitles = ['Radio Edit', 'Club Mix', 'Instrumental'];
const archiveTitles = ['Nachglut', 'Última Luz', '余晖 – Yúhuī', 'Dernière Lueur', 'Последний свет', 'One Light – Extended Mix'];
const autostartPreference = 'ttk.music.autostart';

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

async function assertCollection(page, archive, standalone = false) {
  const expected = archive ? archiveTitles : singleTitles;
  const entries = page.locator(standalone ? '#tracks .track:not([hidden])' : '#ttk-music-tracks button:not([hidden])');
  assert.deepEqual(await entries.locator(standalone ? '.face b' : 'strong').allTextContents(),
    standalone ? expected : expected.map(name => 'Restlicht (' + name + ')'));
  assert.deepEqual(await entries.locator(standalone ? '.num' : '.ttk-track-number').allTextContents(),
    expected.map((_, i) => String(i + 1).padStart(2, '0')), 'Each collection has its own numbering');
  for (const id of ['single', 'archive']) {
    const active = archive === (id === 'archive');
    if (standalone) {
      assert.equal(await page.locator('#' + id).getAttribute('aria-current'), active ? 'page' : null);
    } else {
      assert.equal(await page.locator('#ttk-music-' + id).getAttribute('aria-pressed'), String(active));
    }
  }
}

async function playingFile(page, path, timeout = 25000) {
  await page.waitForFunction(path => {
    const audio = document.querySelector('[data-ttk-audio], #audio');
    return audio && audio.currentSrc && new URL(audio.currentSrc).pathname === path &&
      !audio.paused && audio.currentTime > 0.1 && Number.isFinite(audio.duration) && !audio.error;
  }, path, { timeout });
}

async function assertVolume(page, percent) {
  const slider = page.locator('#ttk-music-volume');
  assert.ok(await slider.isVisible());
  assert.equal(await slider.inputValue(), String(percent));
  assert.equal((await page.locator('#ttk-music-percent').innerText()).replace(/\s/g, ''), percent + '%');
  const level = await page.locator('[data-ttk-audio]').evaluate(a => a.muted ? 0 : a.volume);
  assert.ok(Math.abs(level - percent / 100) < 1e-6, 'Expected native ' + percent + '%, got ' + level);
}

async function assertDefault(page, language) {
  await page.locator('#ttk-music-player').waitFor();
  const frame = await waitForRoute(page, /^\/(?:index(?:\.html)?)?$/);
  assert.equal(await page.locator('#ttk-music-tracks button').count(), 9);
  await assertCollection(page, false);
  const audio = page.locator('[data-ttk-audio]');
  assert.equal(await audio.count(), 1, 'There must be exactly one persistent audio element');
  assert.equal(await audio.evaluate(a => new URL(a.currentSrc || a.src).pathname), clubSource,
    'Homepage uses the original Club Mix');
  const slider = page.locator('#ttk-music-volume');
  assert.deepEqual(await slider.evaluate(el => [el.type, el.min, el.max]), ['range', '0', '100']);
  assert.equal(await slider.getAttribute('aria-label'), {de: 'Lautstärke', en: 'Volume', zh: '音量'}[language]);
  await assertVolume(page, 33);
  assert.equal(await page.locator('#ttk-music-tracks button[aria-current="true"] strong').textContent(), 'Restlicht (Club Mix)');
  assert.match(await page.locator('#ttk-music-language').innerText(), /TheTwoKings/);
  assert.equal(await page.locator('#ttk-music-details').isVisible(), false, 'Homepage starts collapsed');
  assert.equal(await page.locator('#ttk-music-toggle').getAttribute('aria-expanded'), 'false');
  assert.equal(await page.locator('#ttk-music-shell').getAttribute('lang'), language === 'zh' ? 'zh-Hans' : language);
  return frame;
}

async function waitForPlayback(page) {
  await page.waitForFunction(() => {
    const a = document.querySelector('[data-ttk-audio]');
    return a && !a.paused && a.currentTime > 0.2 && Number.isFinite(a.duration) && !a.error;
  }, null, { timeout: 25000 });
}

async function begin(page, language = 'de') {
  await page.goto(new URL('/?lang=' + language, base).href, { waitUntil: 'domcontentloaded' });
  const frame = await assertDefault(page, language);
  // No click or play() injection before this assertion: this is actual autoplay
  // under the browser policy that permits audible media.
  await waitForPlayback(page);
  await assertVolume(page, 33);
  await startProbe(page, '[data-ttk-audio]');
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
  for (const id of ['#ttk-music-toggle', '#ttk-music-play', '#ttk-music-next', '#ttk-music-stop', '#ttk-music-volume', '#ttk-music-percent']) {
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
    await continuous(page, 'original Club Mix at 33%, initially collapsed');
    await compactLayout(page, 1440);
    const volume = page.locator('#ttk-music-volume');
    await volume.press('Home');
    await assertVolume(page, 0);
    await continuous(page, 'silent playback at 0%');
    await volume.press('End');
    await assertVolume(page, 100);
    await continuous(page, 'full volume on the first track without reloading');
    await volume.press('ArrowLeft');
    await assertVolume(page, 99);

    await frame.locator('.lab-launch').click();
    frame = await waitForRoute(page, /^\/wilson-lernlabor\/(?:index\.html)?$/);
    await frame.locator('#section-next').waitFor();
    await continuous(page, 'homepage → learning lab');
    await assertVolume(page, 99);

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
    assert.equal(await volume.getAttribute('aria-label'), 'Volume');
    await assertVolume(page, 99);
    await frame.locator('footer [data-copy="archiveLabel"]').click();
    frame = await waitForRoute(page, /^\/archiv\/$/);
    await continuous(page, 'homepage → project archive');
    await frame.locator('#cards a[href*="seekarte"]').click();
    frame = await waitForRoute(page, /^\/seekarte(?:\.html)?$/);
    assert.equal(new URL(frame.url()).searchParams.get('lang'), 'en');
    await continuous(page, 'project archive → sea chart');

    await page.evaluate(() => history.back());
    frame = await waitForRoute(page, /^\/archiv\/$/);
    await continuous(page, 'cross-page browser Back');
    await page.evaluate(() => history.forward());
    frame = await waitForRoute(page, /^\/seekarte(?:\.html)?$/);
    await continuous(page, 'cross-page browser Forward');

    await frame.locator('#home').click();
    frame = await waitForRoute(page, /^\/(?:index(?:\.html)?)?$/);
    await frame.locator('#musik .music-launch').click();
    await page.locator('#ttk-music-details').waitFor();
    assert.equal(await page.locator('[data-ttk-audio]').count(), 1);
    await assertCollection(page, false);
    await continuous(page, 'reopen player from a child homepage');
    await assertVolume(page, 99);
    await page.locator('#ttk-music-tracks button[aria-current="true"]').click();
    await continuous(page, 'reselect the currently playing track');
    await page.locator('#ttk-music-toggle').click();
    await continuous(page, 'collapse again');
    await frame.locator('#musik .music-archive').click();
    await page.locator('#ttk-music-details').waitFor();
    await assertCollection(page, true);
    await continuous(page, 'open archive from homepage without interrupting the Club Mix');
    await page.locator('#ttk-music-single').click();
    await assertCollection(page, false);
    await continuous(page, 'return to the single without reloading the audio');
    await page.locator('#ttk-music-toggle').click();

    if (shotDir) await page.screenshot({ path: join(shotDir, 'music-overlay-desktop.png') });

    // User-requested track changes may reload the media; the continuity probe
    // above has finished before these intentional changes. Next/Previous are
    // bounded by the playing collection even when browsing the other one.
    assert.equal(await page.locator('#ttk-music-next').isEnabled(), true);
    await page.locator('#ttk-music-next').click();
    await playingFile(page, '/music/audio/restlicht-instrumental.mp3');
    await assertVolume(page, 99);
    assert.equal(await page.locator('#ttk-music-next').isDisabled(), true, 'Instrumental ends the single');
    await page.locator('#ttk-music-toggle').click();
    await page.locator('#ttk-music-tracks button:visible').first().click();
    await playingFile(page, '/music/audio/restlicht-radio-edit.mp3');
    assert.equal(await page.locator('#ttk-music-previous').isDisabled(), true);
    await page.locator('#ttk-music-next').click();
    await playingFile(page, clubSource);
    await assertVolume(page, 99);
    // Play through the actual end. A seek past the buffered range isn't
    // reliable on a CDN that responds with 200 instead of 206.
    await page.locator('#ttk-music-auto').check();
    await page.locator('[data-ttk-audio]').evaluate(a => { a.playbackRate = 16; });
    await playingFile(page, '/music/audio/restlicht-instrumental.mp3', 60000);
    await page.locator('[data-ttk-audio]').evaluate(a => { a.playbackRate = 1; });
    await assertVolume(page, 99);
    await page.locator('#ttk-music-auto').uncheck();
    await page.locator('#ttk-music-archive').click();
    await assertCollection(page, true);
    await page.locator('#ttk-music-tracks button:visible').first().click();
    await playingFile(page, '/music/audio/restlicht-nachglut.mp3');
    assert.equal(await page.locator('#ttk-music-previous').isDisabled(), true, 'Archive starts at Nachglut');
    await page.locator('#ttk-music-single').click();
    assert.equal(await page.locator('#ttk-music-previous').isDisabled(), true);
    await page.locator('#ttk-music-toggle').click();
    const oldSource = await page.locator('[data-ttk-audio]').evaluate(a => a.currentSrc);
    await page.locator('#ttk-music-next').click();
    await page.waitForFunction(previous => {
      const a = document.querySelector('[data-ttk-audio]');
      return a.currentSrc !== previous && !a.paused && a.currentTime > 0.1;
    }, oldSource, { timeout: 25000 });
    assert.match(await page.locator('[data-ttk-audio]').evaluate(a => a.currentSrc), /restlicht-ultima-luz\.mp3$/);
    await page.locator('#ttk-music-toggle').click();
    await page.locator('#ttk-music-archive').click();
    await page.locator('#ttk-music-tracks button:visible').last().click();
    await playingFile(page, '/music/audio/restlicht-one-light-extended-mix.mp3');
    await assertVolume(page, 99);
    assert.equal(await page.locator('#ttk-music-next').isDisabled(), true, 'Original Extended Mix ends the archive');
    await page.locator('#ttk-music-toggle').click();
    console.log('Verified 0/33/100% and retained 99% across navigation, language, selection and auto-next.');

    const restoredRoute = new URL(page.url()).searchParams.get('view');
    await page.reload({ waitUntil: 'domcontentloaded' });
    frame = await assertDefault(page, 'en');
    await waitForPlayback(page);
    assert.equal(new URL(page.url()).searchParams.get('view'), restoredRoute, 'Reload preserves the selected content page');
    console.log('Verified allowed reload starts the original mix at 33% with a collapsed player.');

    await page.locator('#ttk-music-play').click();
    await page.waitForFunction(key => {
      return document.querySelector('[data-ttk-audio]').paused && sessionStorage.getItem(key) === 'off';
    }, autostartPreference);
    await volume.press('End');
    await assertVolume(page, 100);
    assert.equal(await page.locator('[data-ttk-audio]').evaluate(a => a.paused), true,
      'Adjusting volume must not resume a paused track');
    await frame.locator('.comic-reading').click();
    frame = await waitForRoute(page, /^\/comic(?:\.html)?$/);
    await assertVolume(page, 100);
    assert.equal(await page.locator('[data-ttk-audio]').evaluate(a => a.paused), true,
      'An explicit pause survives ordinary navigation');
    await frame.locator('header .brand').click();
    await waitForRoute(page, /^\/(?:index(?:\.html)?)?$/);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await assertDefault(page, 'en');
    assert.equal(await page.locator('[data-ttk-audio]').evaluate(a => a.paused), true,
      "Reload must honor the listener's explicit pause even when browser autoplay is allowed");
    console.log('Verified explicit pause survives navigation and reload.');

    await page.locator('#ttk-music-stop').click();
    await page.waitForURL(url => !url.searchParams.has('music'));
    await page.waitForLoadState('domcontentloaded');
    await page.locator('#musik .music-launch').waitFor();
    assert.equal(await page.locator('#ttk-music-shell').count(), 0, 'Stop must not immediately recreate the shell');
    assert.equal(await page.evaluate(key => sessionStorage.getItem(key), autostartPreference), 'off');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('#musik .music-launch').waitFor();
    assert.equal(await page.locator('#ttk-music-shell').count(), 0, 'A stopped player stays closed on reload');

    await page.locator('#musik .music-launch').click();
    await page.locator('#ttk-music-details').waitFor();
    assert.equal(await page.locator('[data-ttk-audio]').evaluate(a => a.paused), true,
      'Manually reopening the playlist does not undo an explicit stop');
    await page.locator('#ttk-music-play').click();
    await waitForPlayback(page);
    assert.notEqual(await page.evaluate(key => sessionStorage.getItem(key), autostartPreference), 'off',
      'An explicit play starts a new listening session');
    await page.locator('#ttk-music-stop').click();
    await page.waitForURL(url => !url.searchParams.has('music'));
    await page.waitForLoadState('domcontentloaded');
    await page.locator('#musik .music-launch').waitFor();
    assert.equal(await page.locator('#ttk-music-shell').count(), 0, 'Closing a playing mix leaves the normal homepage');
    console.log('Verified stop preference, no automatic reopening, and manual restart.');

  } finally {
    await page.close();
  }
}

async function standalone(browser) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  page.setDefaultTimeout(15000);
  diagnostics(page, 'standalone');
  try {
    await page.goto(new URL('/music/?collection=archive&lang=de', base).href, { waitUntil: 'domcontentloaded' });
    await page.locator('#tracks .track:visible').first().waitFor();
    await assertCollection(page, true, true);
    assert.equal(await page.locator('#audio').evaluate(a => a.paused && new URL(a.src).pathname),
      '/music/audio/restlicht-nachglut.mp3', 'Direct archive link starts paused at Nachglut');
    await page.locator('[data-lang="zh"]').click();
    assert.equal(new URL(page.url()).searchParams.get('collection'), 'archive');
    assert.equal(await page.locator('html').getAttribute('lang'), 'zh-Hans');
    await assertCollection(page, true, true);
    await page.locator('#single').click();
    await assertCollection(page, false, true);
    await page.locator('#tracks .track:visible').nth(1).click();
    await playingFile(page, clubSource);
    await startProbe(page, '#audio');
    await page.goBack();
    await page.locator('#archive[aria-current="page"]').waitFor();
    await assertCollection(page, true, true);
    await page.goForward();
    await page.locator('#single[aria-current="page"]').waitFor();
    await assertCollection(page, false, true);
    assert.equal(await page.locator('#ttk-music-shell').count(), 0, 'Collection links stay in the standalone player');
    await page.waitForFunction(() => window.__musicContinuityProbe.audio.currentTime > window.__musicContinuityProbe.initialTime + 0.1);
    assert.deepEqual(await page.evaluate(() => window.__musicContinuityProbe.events), [],
      'History navigation must leave the original Club Mix playing');

    await page.goto(new URL('/music/?lang=de', base).href, { waitUntil: 'domcontentloaded' });
    await page.locator('.track').first().waitFor();
    await assertCollection(page, false, true);
    assert.equal(await page.locator('#audio').evaluate(a => a.paused), true, 'Standalone lounge remains manual');
    assert.equal(await page.locator('#audio').evaluate(a => new URL(a.src).pathname), '/music/audio/restlicht-radio-edit.mp3');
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

    // Restoring this URL starts a new listening document, still hosted under
    // /music/. It must choose the same original mix as a homepage start.
    const restoredRoute = new URL(page.url()).searchParams.get('view');
    assert.equal(new URL(page.url()).pathname, '/music/');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('#ttk-music-player').waitFor();
    await waitForRoute(page, /^\/comic(?:\.html)?$/);
    assert.equal(new URL(page.url()).searchParams.get('view'), restoredRoute,
      'Reloading a standalone-hosted shell preserves its content route');
    assert.equal(await page.locator('[data-ttk-audio]').count(), 1);
    assert.equal(await page.locator('[data-ttk-audio]').evaluate(a => new URL(a.currentSrc || a.src).pathname), clubSource);
    await assertVolume(page, 33);
    assert.equal(await page.locator('#ttk-music-details').isVisible(), false);
    assert.equal(await page.locator('#ttk-music-toggle').getAttribute('aria-expanded'), 'false');
    await waitForPlayback(page);
    console.log('Verified standalone-hosted URL restoration starts collapsed at 33%.');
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
    await frame.locator('footer [data-copy="archiveLabel"]').click();
    frame = await waitForRoute(page, /^\/archiv\/$/);
    await continuous(page, 'homepage → project archive');
    await frame.locator('#cards a[href*="seekarte"]').click();
    frame = await waitForRoute(page, /^\/seekarte(?:\.html)?$/);
    await continuous(page, width + 'px mobile page change');
    await compactLayout(page, width);
    await page.locator('#ttk-music-toggle').click();
    await page.locator('#ttk-music-details').waitFor();
    const panel = await page.locator('#ttk-music-player').boundingBox();
    assert.ok(panel && panel.x >= -1 && panel.x + panel.width <= width + 1 && panel.y >= -1,
      width + 'px: expanded player fits within the viewport');
    await assertCollection(page, false);
    await page.locator('#ttk-music-archive').click();
    await assertCollection(page, true);
    assert.ok(await page.locator('#ttk-music-details').evaluate(node => node.scrollWidth <= node.clientWidth + 1),
      width + 'px: long multilingual archive names fit');
    await page.locator('#ttk-music-tracks button:visible').last().scrollIntoViewIfNeeded();
    await continuous(page, width + 'px mobile archive browsing');
    await page.locator('#ttk-music-single').click();
    await assertCollection(page, false);
    if (shotDir) await page.screenshot({ path: join(shotDir, 'music-overlay-' + width + '.png') });
    await page.locator('#ttk-music-toggle').click();
    await continuous(page, width + 'px mobile collapse');
    await compactLayout(page, width);
    console.log('Verified mobile controls:', width + 'px');
  } finally {
    await page.close();
  }
}

async function stopWithoutStorage(browser) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  page.setDefaultTimeout(15000);
  diagnostics(page, 'storage-unavailable');
  // Exercise the real unavailable-storage branch. Media playback and browser
  // policy remain native; no play(), volume, or audio events are simulated.
  await page.addInitScript(() => {
    if (window.parent !== window) return;
    Object.defineProperty(window, 'sessionStorage', {
      configurable: true,
      get() { throw new DOMException('Session storage unavailable', 'SecurityError'); },
    });
  });
  try {
    await begin(page);
    await page.locator('#ttk-music-stop').click();
    await page.waitForURL(url => url.searchParams.get('music') === 'off');
    await page.waitForLoadState('domcontentloaded');
    await page.locator('#musik .music-launch').waitFor();
    assert.equal(await page.locator('#ttk-music-shell').count(), 0,
      'Closing must not reopen autoplay when storage is unavailable');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('#musik .music-launch').waitFor();
    assert.equal(new URL(page.url()).searchParams.get('music'), 'off');
    assert.equal(await page.locator('#ttk-music-shell').count(), 0,
      'The URL fallback preserves the explicit stop on reload');
    console.log('Verified closing and reload with unavailable session storage.');
  } finally {
    await page.close();
  }
}

async function blockedAutoplay(browser, language, width) {
  const page = await browser.newPage({
    viewport: { width, height: width === 320 ? 740 : 844 },
    isMobile: width <= 390,
    hasTouch: width <= 390,
  });
  page.setDefaultTimeout(15000);
  diagnostics(page, 'blocked-' + language);
  try {
    await page.goto(new URL('/?lang=' + language, base).href, { waitUntil: 'domcontentloaded' });
    let frame = await assertDefault(page, language);
    const hint = page.locator('#ttk-music-mini-status');
    await hint.waitFor();
    assert.ok((await hint.innerText()).trim(), 'Autoplay denial needs a visible compact hint');
    const pausedAtStart = await page.locator('[data-ttk-audio]').evaluate(a => ({ paused: a.paused, time: a.currentTime }));
    assert.equal(pausedAtStart.paused, true, 'Strict native autoplay policy must reject the initial play');
    assert.ok(pausedAtStart.time < 0.1, 'Denied autoplay must not silently advance the track');
    const playButton = page.locator('#ttk-music-play');
    assert.equal(await playButton.getAttribute('data-playing'), 'false', 'Denied playback must show Play');
    assert.equal(await playButton.getAttribute('aria-label'), {de: 'Wiedergeben', en: 'Play', zh: '播放'}[language]);
    await compactLayout(page, width);

    // A normal content click must not act as an undisclosed play button. This
    // uses genuine gestures and real policy, without patching HTMLMediaElement.
    await page.evaluate(() => {
      window.__unexpectedMusicPlays = 0;
      document.querySelector('[data-ttk-audio]').addEventListener('play', () => ++window.__unexpectedMusicPlays);
    });
    await frame.locator('.comic-reading').click();
    frame = await waitForRoute(page, /^\/comic(?:\.html)?$/);
    await frame.locator('header .brand').click();
    await waitForRoute(page, /^\/(?:index(?:\.html)?)?$/);
    assert.equal(await page.evaluate(() => window.__unexpectedMusicPlays), 0,
      'Ordinary browsing must not secretly retry denied autoplay');
    assert.equal(await page.locator('[data-ttk-audio]').evaluate(a => a.paused), true);
    assert.equal(await page.locator('#ttk-music-details').isVisible(), false);
    assert.equal(await hint.isVisible(), true);
    if (shotDir) await page.screenshot({ path: join(shotDir, 'music-autoplay-blocked-' + language + '.png') });

    await page.locator('#ttk-music-play').click();
    await waitForPlayback(page);
    await assertVolume(page, 33);
    assert.equal(await playButton.getAttribute('data-playing'), 'true');
    assert.equal(await hint.isVisible(), false, 'The denial hint clears after successful manual play');
    assert.equal(await page.locator('#ttk-music-details').isVisible(), false,
      'The fallback start button keeps the player compact');
    await startProbe(page, '[data-ttk-audio]');
    frame = await contentFrame(page);
    await frame.locator('.comic-reading').click();
    await waitForRoute(page, /^\/comic(?:\.html)?$/);
    await continuous(page, 'native autoplay denial → manual play → page change (' + language + ')');
    console.log('Verified native autoplay denial and accessible 33% start:', language, width + 'px');
  } finally {
    await page.close();
  }
}

(async () => {
  if (shotDir) await mkdir(shotDir, { recursive: true });
  const launch = policy => chromium.launch({
    executablePath: process.env.CHROME || undefined,
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--autoplay-policy=' + policy],
  });
  const allowed = await launch('no-user-gesture-required');
  try {
    await desktop(allowed);
    await lockedVolume(allowed, base);
    await standalone(allowed);
    await stopWithoutStorage(allowed);
    await mobile(allowed, 390);
    await mobile(allowed, 320);
  } finally {
    await allowed.close();
  }
  const blocked = await launch('user-gesture-required');
  try {
    for (const [language, width] of [['de', 390], ['en', 1440], ['zh', 320]]) {
      await blockedAutoplay(blocked, language, width);
    }
    await lockedVolume(blocked, base, true);
    console.log('Persistent music overlay regression passed under permitted and blocked autoplay policies. Touch emulation is not an iPhone Safari test.');
  } finally {
    await blocked.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
