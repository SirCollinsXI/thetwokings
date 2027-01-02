'use strict';

const assert = require('node:assert/strict');

// Simulate the volume restriction, never play(), media events, decoding or DSP.
// These are desktop browser tests, not evidence from a physical iPhone.
async function lockedVolume(browser, base, selectorLock = false) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  page.setDefaultTimeout(15000);
  try {
    await page.addInitScript(selectorLock => {
      if (window !== window.top) return;
      const media = HTMLMediaElement.prototype;
      if (selectorLock) {
        // A locked WebKit element can still reflect writes synchronously.
        const supports = CSS.supports.bind(CSS), matches = media.matches;
        CSS.supports = (...args) => args[0] === 'selector(:volume-locked)' || supports(...args);
        media.matches = function (selector) {
          return selector === ':volume-locked' || matches.call(this, selector);
        };
      } else {
        Object.defineProperty(media, 'volume', { ...Object.getOwnPropertyDescriptor(media, 'volume'), set() {} });
      }
      const probe = window.volumeProbe = { sources: 0, gains: 0 };
      for (const [method, key] of [['createMediaElementSource', 'source'], ['createGain', 'gain']]) {
        const original = AudioContext.prototype[method];
        AudioContext.prototype[method] = function (...args) {
          probe[key + 's']++;
          return probe[key] = original.apply(this, args);
        };
      }
    }, selectorLock);
    await page.goto(new URL('/?lang=de', base).href, { waitUntil: 'domcontentloaded' });
    const slider = page.locator('#ttk-music-volume');
    const play = page.locator('#ttk-music-play');
    const audio = page.locator('[data-ttk-audio]');
    await slider.waitFor();
    assert.equal(await slider.inputValue(), '33');
    assert.equal(await audio.evaluate(a => new URL(a.src).pathname), '/music/audio/restlicht-club-mix.mp3');
    await page.waitForFunction(() => window.TTKMusicShell.player.statusKey || !document.querySelector('[data-ttk-audio]').paused);
    if (await audio.evaluate(a => a.paused)) {
      assert.equal(await audio.evaluate(a => a.currentTime), 0);
      assert.ok(await page.locator('#ttk-music-mini-status').isVisible());
      await play.click();
    }
    const running = () => page.waitForFunction(() => {
      const a = document.querySelector('[data-ttk-audio]');
      return !a.paused && a.currentTime > 0.2 && volumeProbe.gain?.context.state === 'running';
    });
    await running();
    async function check(percent) {
      assert.equal(await slider.inputValue(), String(percent));
      const info = await audio.evaluate(a => {
        const { source, gain, sources, gains } = window.volumeProbe;
        return [sources, gains, source.mediaElement === a, a.volume, a.muted, gain.gain.value];
      });
      assert.deepEqual(info, [1, 1, true, 1, false, Math.fround(percent / 100)]);
    }
    await check(33);
    await slider.press('Home');
    await check(0);
    await slider.press('End');
    await check(100);
    const before = await audio.evaluate(a => a.currentTime);
    await page.frameLocator('#ttk-page-frame').locator('[data-lang="en"]').click();
    await page.waitForFunction(t => document.querySelector('#ttk-music-shell').lang === 'en' &&
      document.querySelector('[data-ttk-audio]').currentTime > t, before);
    await check(100);
    // A real suspension must not let the title advance silently. One gesture recovers it.
    await page.evaluate(() => volumeProbe.gain.context.suspend());
    await page.waitForFunction(() => document.querySelector('[data-ttk-audio]').paused &&
      window.TTKMusicShell.player.statusKey === 'tap');
    await play.click();
    await running();
    await check(100);
    await page.locator('#ttk-music-next').click();
    await running();
    assert.match(await audio.evaluate(a => a.currentSrc), /restlicht-instrumental\.mp3$/);
    await check(100);
    await play.click();
    await slider.press('ArrowLeft');
    await check(99);
    assert.ok(await audio.evaluate(a => a.paused));
    await play.click();
    await running();
    await check(99);
    console.log('Simulated', selectorLock ? ':volume-locked' : 'read-only volume',
      'with real Web Audio at 33/0/100%, one source and gain across tracks.');
  } finally {
    await page.close();
  }
}

module.exports = lockedVolume;
