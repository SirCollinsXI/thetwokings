'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');
const {installAudioMonitor, snapshotAudio, verifyAudioWindow} = require('./wehr-v53-audio-monitor.cjs');

async function bounded(promise, milliseconds, label) {
  let timer;
  try {
    return await Promise.race([promise, new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(label + ' exceeded ' + milliseconds + ' ms')), milliseconds);
    })]);
  } finally { clearTimeout(timer); }
}

// The native menu is drawn into WebGL. Read the checkpoint written by the
// normal campaign start/pause actions for evidence that touch reached the game.
async function readSlot() {
  const request = req => new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  for (const entry of await indexedDB.databases()) {
    if (entry.name !== '/userfs') continue;
    const db = await request(indexedDB.open(entry.name));
    try {
      for (const name of db.objectStoreNames) {
        const store = () => db.transaction(name).objectStore(name);
        const key = (await request(store().getAllKeys())).find(k => String(k).endsWith('/dino-expedition.save'));
        if (key) return Array.from(new Uint8Array((await request(store().get(key))).contents));
      }
    } finally { db.close(); }
  }
  return null;
}

function checkpoint(data) {
  if (!data) return null;
  const bytes = Buffer.from(data);
  // Godot Variant dictionaries store UTF-8 keys before four-byte-aligned values.
  function valueOffset(name, type) {
    const key = bytes.indexOf(name, 32);
    assert.ok(key >= 0, 'checkpoint field ' + name);
    const tag = (key + name.length + 3) & ~3;
    assert.equal(bytes[tag], type, 'checkpoint field type ' + name);
    return tag + 4;
  }
  const pos = valueOffset('resume', 9);
  const yaw = valueOffset('yaw', 3);
  return { x: bytes.readFloatLE(pos), z: bytes.readFloatLE(pos + 8), yaw: (bytes.readUInt32LE(yaw - 4) & 65536) ? bytes.readDoubleLE(yaw) : bytes.readFloatLE(yaw) };
}

async function waitForSlot(page, passes) {
  // Save creation and IDBFS synchronization are separate engine iterations.
  // Software-rendered frames can take tens of seconds; a single slow read
  // must not consume an outer window shorter than its own allowed duration.
  const started = Date.now();
  const deadline = started + 120000;
  let attempts = 0;
  let value = null;
  do {
    const remaining = deadline - Date.now();
    if (remaining <= 0) break;
    const readStarted = Date.now();
    attempts++;
    value = checkpoint(await bounded(page.evaluate(readSlot), Math.min(90000, remaining), 'Reading the persisted checkpoint'));
    console.log('Dino-Insel: checkpoint observation', {attempts, readMs:Date.now()-readStarted, elapsedMs:Date.now()-started, value});
    if (value && passes(value)) return value;
    await delay(Math.min(400, Math.max(0, deadline-Date.now())));
  } while (Date.now() < deadline);
  throw new Error('Touch action did not persist the expected campaign checkpoint after ' + attempts + ' reads in ' + (Date.now()-started) + ' ms: ' + JSON.stringify(value));
}

async function run(browser, origin) {
  const webkit = browser.browserType().name() === 'webkit';
  const upgrade = process.env.DINO_UPGRADE_SAVE === '1';
  if (process.env.DINO_REQUIRE_PREVIEW === '1') {
    assert.ok(origin, 'PREVIEW_URL is required');
    assert.ok(!/(^|\.)thetwokings\.de$/i.test(new URL(origin).hostname), 'Use an isolated preview, never the live site');
  }
  const context = await browser.newContext({
    viewport: {width: 844, height: 390}, screen: {width: 844, height: 390},
    isMobile: true, hasTouch: true, deviceScaleFactor: 1,
    locale: 'de-DE', userAgent: webkit
      ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 Version/18.5 Mobile/15E148 Safari/605.1.15'
      : 'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Mobile Safari/537.36'
  });
  const artifacts = process.env.HOMEPAGE_SCREENSHOTS;
  const diagnosticDirectory = process.env.DINO_DIAGNOSTIC_DIR;
  if (diagnosticDirectory) assert.equal(process.env.DINO_REQUIRE_PREVIEW, '1', 'Diagnostics require isolated preview mode');
  if (artifacts) await fs.mkdir(artifacts, {recursive: true});
  let page;
  let session;
  let previousTouches = [];
  const errors = [];
  const result = {browser: webkit ? 'webkit' : 'chromium', browserVersion: browser.version(), input: webkit ? 'synthetic DOM TouchEvent through Godot' : 'native Chromium CDP touch', upgrade, swipes: [], diagnostics: [], status: 'running'};
  const gameUrl = new URL('/das-wehr/?lang=de', origin).href;
  console.log('Dino-Insel: browser runtime', {version:browser.version(), origin, upgrade});

  async function boot(legacy = false) {
    page = await context.newPage();
    await page.bringToFront();
    session = webkit ? null : await context.newCDPSession(page);
    previousTouches = [];
    if (legacy) {
      const body = await fs.readFile(path.join(__dirname, '../das-wehr/assets-fb5f9cf435f0f415.js'), 'utf8');
      await page.route('**/das-wehr/assets-*.js', route => route.fulfill({status: 200, contentType: 'application/javascript', body}));
    } else if (diagnosticDirectory) {
      const body = await fs.readFile(path.join(diagnosticDirectory, 'diagnostic-assets.js'), 'utf8');
      const diagnostic = JSON.parse(await fs.readFile(path.join(diagnosticDirectory, 'diagnostic-routes.json'), 'utf8'));
      const routes = diagnostic.parts;
      if (diagnostic.engine_name) {
        assert.equal(path.basename(diagnostic.engine_name), diagnostic.engine_name);
        assert.equal(path.basename(diagnostic.engine_file), diagnostic.engine_file);
        await page.route('**/das-wehr/' + diagnostic.engine_name, route => route.fulfill({
          status: 200, contentType: 'application/javascript', path: path.join(diagnosticDirectory, diagnostic.engine_file)
        }));
      }
      result.diagnosticSource = diagnostic.source_pck_sha256;
      await page.route('**/das-wehr/assets-*.js', route => route.fulfill({status: 200, contentType: 'application/javascript', body}));
      for (const replacement of routes) {
        assert.equal(path.basename(replacement.original), replacement.original);
        assert.equal(path.basename(replacement.local), replacement.local);
        await page.route('**/das-wehr/' + replacement.original, route => route.fulfill({
          status: 200, contentType: 'application/octet-stream', path: path.join(diagnosticDirectory, replacement.local)
        }));
      }
    }
    page.on('pageerror', error => { errors.push(error.message); console.error('Dino-Insel:', error.message); });
    page.on('crash', () => errors.push('browser page crashed'));
    const messages = new Set();
    page.on('console', message => {
      const line = message.text().slice(0, 1800);
      if (line.includes('Godot DINO_')) {
        if (result.diagnostics.length < 150) { result.diagnostics.push(line); console.log(line); }
        return;
      }
      if ((['warning','error'].includes(message.type()) || /Godot Engine|OpenGL|WebGL/.test(line)) && !messages.has(line) && messages.size < 30) {
        messages.add(line);
        console.log('Dino-Insel browser:', line);
      }
    });
    const response = await page.goto(gameUrl, {waitUntil: 'domcontentloaded'});
    assert.equal(response.status(), 200);
    assert.equal(await page.locator('html').getAttribute('lang'), 'de');
    await page.locator('#play').tap();
    await page.waitForSelector('#launch[hidden]', {state: 'attached', timeout: 120000});
    console.log('Dino-Insel: engine started', await page.evaluate(() => {
      const canvas = document.getElementById('canvas');
      const rect = canvas.getBoundingClientRect();
      window.dinoTestTouches = [];
      for (const type of ['touchstart','touchmove','touchend','touchcancel']) {
        document.addEventListener(type, event => {
          const changed = Array.from(event.changedTouches, point => [point.identifier,Math.round(point.clientX),Math.round(point.clientY)]);
          window.dinoTestTouches.push([type,event.target.id,changed]);
          if (window.dinoTestTouches.length > 24) window.dinoTestTouches.shift();
        }, {capture:true,passive:true});
      }
      window.dinoTestMouse = [];
      canvas.addEventListener('mousemove', event => {
        window.dinoTestMouse.push([event.movementX,event.movementY,event.sourceCapabilities?.firesTouchEvents]);
        if (window.dinoTestMouse.length > 12) window.dinoTestMouse.shift();
      }, {capture:true,passive:true});
      window.dinoTestPointers = [];
      window.addEventListener('pointermove', event => {
        window.dinoTestPointers.push([event.pointerType,event.pointerId,event.movementX,event.movementY,event.clientX,event.clientY]);
        if (window.dinoTestPointers.length > 24) window.dinoTestPointers.shift();
      }, {capture:true,passive:true});
      return {touchPoints: navigator.maxTouchPoints, view: [innerWidth, innerHeight], canvas: [canvas.width, canvas.height], css: [rect.x, rect.y, rect.width, rect.height], focused:document.hasFocus(), active:document.activeElement.id, visibility:document.visibilityState};
    }));
    return page;
  }
  async function screenshot(name) {
    const bytes = session
      ? Buffer.from((await session.send('Page.captureScreenshot', {format: 'png', fromSurface: true, captureBeyondViewport: false})).data, 'base64')
      : await page.screenshot({type: 'png', timeout: 90000});
    if (artifacts) await fs.writeFile(path.join(artifacts, name + '.png'), bytes);
    return bytes;
  }

  // The first save precedes both the physics tick that closes the menu and
  // the render tick that lays out the joystick. Read its coloured thumb from
  // a composited frame before touching it. SwiftShader can take seconds/frame.
  async function waitForThumb(y, name) {
    const until = Date.now() + 60000;
    let colors;
    do {
      const png = (await screenshot(name)).toString('base64');
      colors = await page.evaluate(async ({png,y}) => {
        const bytes = Uint8Array.from(atob(png), c => c.charCodeAt(0));
        const bitmap = await createImageBitmap(new Blob([bytes], {type:'image/png'}));
        const ctx = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d');
        ctx.drawImage(bitmap, 0, 0);
        bitmap.close();
        return [65,72,79].map(x => Array.from(ctx.getImageData(x, y, 1, 1).data).slice(0,3));
      }, {png,y});
      // The translucent #a7d5cc thumb sits over the dark pad.
      if (colors.every(([r,g,b]) => r >= 135 && r <= 184 && g >= 175 && g <= 220 && b >= 165 && b <= 218 && g-r >= 27 && g > b)) {
        console.log('Dino-Insel: visible stick thumb', {y, colors});
        return;
      }
      await delay(300);
    } while (Date.now() < until);
    throw Error('Touch stick missing at y=' + y + ': ' + JSON.stringify(colors));
  }
  async function frames(count) {
    // evaluate() has no Playwright timeout. Fail visibly if rendering stops so
    // the CI job can still write artifacts and run its separate diagnostic.
    await bounded(page.evaluate(n => new Promise(resolve => {
      function tick() { if (--n <= 0) resolve(); else requestAnimationFrame(tick); }
      requestAnimationFrame(tick);
    }), count), 90000, 'Waiting for ' + count + ' animation frames');
  }

  function verifySwipe(from, to, cssPixels) {
    // The 1440×900 design canvas expands to this landscape viewport. The
    // walker rotates 0.0022 radians per design unit. Yaw wraps at +/- pi.
    const viewport = page.viewportSize();
    const designUnits = Math.max(1440 / viewport.width, 900 / viewport.height);
    const expected = -cssPixels * designUnits * .0022;
    const actual = Math.atan2(Math.sin(to-from), Math.cos(to-from));
    result.swipes.push({cssPixels, expected, actual});
    console.log('Dino-Insel: swipe angle in radians', {cssPixels, expected, actual});
    assert.ok(Math.abs(expected-actual) < .015, 'camera turns only by right finger travel, with correct direction');
  }

  // Locate the solid panels of the native menu in the actual screenshot. Their
  // height varies with font metrics, while the fixed design colour is shared
  // by Start and Load. Headers, settings and background have different colours.
  async function menuRows() {
    const until = Date.now() + 60000;
    let sample;
    do {
      const pixels = (await screenshot('dino-handymenue')).toString('base64');
      sample = await page.evaluate(async png => {
        const bytes = Uint8Array.from(atob(png), character => character.charCodeAt(0));
        const img = await createImageBitmap(new Blob([bytes], {type: 'image/png'}));
        const ctx = new OffscreenCanvas(img.width, img.height).getContext('2d');
        ctx.drawImage(img, 0, 0);
        const {data} = ctx.getImageData(Math.round(img.width * .31), 0, 1, img.height);
        const centers = [];
        let first = -1;
        for (let y = 0; y < img.height; y++) {
          const i = y * 4;
          const matches = Math.abs(data[i] - 32) < 7 && Math.abs(data[i+1] - 66) < 7 && Math.abs(data[i+2] - 76) < 7;
          if (matches && first < 0) first = y;
          if (!matches && first >= 0) {
            if (y-first > 26 && y-first < 66) centers.push(Math.round((y+first)/2));
            first = -1;
          }
        }
        const colors = [.25,.35,.4,.5,.65,.8].map(f => Array.from(data.slice(Math.floor(img.height*f)*4,Math.floor(img.height*f)*4+3)).join(','));
        return {centers, width: img.width, height: img.height, colors};
      }, pixels);
      if (sample.centers.length >= 2) {
        console.log('Dino-Insel: native menu rows', sample.centers);
        return sample.centers;
      }
      await delay(500);
    } while (Date.now() < until);
    throw Error('Native menu panels not found: ' + JSON.stringify(sample));
  }

  const finger = (id,x,y) => ({id,x,y,radiusX:5,radiusY:5,force:.8});
  const dispatch = async (type, points) => {
    // Playwright WebKit has no native multi-touch injection API. Exercise the
    // engine's real DOM touch listener with correctly identified changedTouches.
    const old = previousTouches;
    const changed = type === 'touchStart'
      ? points.filter(p => !old.some(q => q.id === p.id))
      : type === 'touchEnd' || type === 'touchCancel'
        ? old.filter(p => !points.some(q => q.id === p.id))
        : points.filter(p => !old.some(q => q.id === p.id && q.x === p.x && q.y === p.y));
    previousTouches = points.map(p => ({...p}));
    if (session) {
      // This helper accepts the remaining fingers. CDP's touchEnd list names
      // the fingers to release; an empty list releases all current fingers.
      const touchPoints = type === 'touchEnd' && points.length ? changed : points;
      return session.send('Input.dispatchTouchEvent', {type, touchPoints});
    }
    await page.evaluate(({type, points, changed}) => {
      const canvas = document.getElementById('canvas');
      const touch = p => {
        const values = {identifier: p.id, target: canvas, clientX: p.x, clientY: p.y,
          pageX: p.x, pageY: p.y, screenX: p.x, screenY: p.y, radiusX: 5, radiusY: 5, force: .8};
        // Desktop WebKit exposes Touch as a function but rejects construction.
        // This explicitly synthetic path only needs the fields Godot reads.
        return values;
      };
      const touches = points.map(touch);
      const init = {bubbles: true, cancelable: true, touches, targetTouches: touches, changedTouches: changed.map(touch)};
      const event = new Event(type.toLowerCase(), {bubbles: true, cancelable: true});
      for (const key of ['touches', 'targetTouches', 'changedTouches']) Object.defineProperty(event, key, {value: init[key]});
      canvas.dispatchEvent(event);
    }, {type, points, changed});
  };

  try {
    await installAudioMonitor(context, result);
    await boot(upgrade);
    const rows = await menuRows();
    assert.equal(await page.evaluate(readSlot), null);
    await page.touchscreen.tap(422, rows[0]);
    let before = await waitForSlot(page, () => true);
    console.log('Dino-Insel: campaign start saved', before);
    await waitForThumb(318, 'dino-handy-spiel');
    if (upgrade) {
      // Create a real V53 checkpoint with the retained old PCK, then update the
      // game at the SAME origin. Never copy or overwrite any user's saves.
      // Use a non-default position so an ignored Load cannot pass as a fresh
      // game. The old package's known look-input defect is not a prerequisite
      // for creating the compatibility fixture.
      await dispatch('touchStart', [finger(3,72,318)]);
      await frames(2);
      await dispatch('touchMove', [finger(3,72,285)]);
      await frames(4);
      await dispatch('touchEnd', []);
      await frames(2);
      await page.touchscreen.tap(808, 35);
      await menuRows();
      await waitForSlot(page, slot => Math.hypot(slot.x-before.x, slot.z-before.z) > .12);
      const savedBytes = await page.evaluate(readSlot);
      const legacyCheckpoint = checkpoint(savedBytes);
      await page.close();
      await boot();
      const upgradeRows = await menuRows();
      assert.ok(upgradeRows.length >= 3, 'old V53 save offers Load after the patch');
      assert.deepEqual(await page.evaluate(readSlot), savedBytes, 'booting the patch does not rewrite existing save bytes');
      await page.touchscreen.tap(422, upgradeRows[1]);
      await waitForThumb(318, 'dino-v53-upgrade-loaded');
      before = await waitForSlot(page, () => true);
      assert.deepEqual(before, legacyCheckpoint, 'old V53 checkpoint loads unchanged');
      assert.deepEqual(await page.evaluate(readSlot), savedBytes, 'loading preserves the old V53 save bytes');
      result.legacySaveBytesPreserved = savedBytes.length;
      console.log('Dino-Insel: old V53 save loaded by patched PCK without changing its bytes', before);
    }
    const audioBefore = await snapshotAudio(page, 'campaign before live-audio window');
    // Keep the actual scene and sound running before the movement sequence.
    // Muting or testing only the launcher would miss repeated sample restarts.
    await delay(10000);
    await dispatch('touchStart', [finger(0,72,318)]);
    await frames(1);
    await dispatch('touchStart', [finger(0,72,318), finger(1,495,152)]);
    await frames(2);
    // Moving one finger while the other stays still changes the order and
    // length of DOM changedTouches; the game's camera must keep the same owner.
    for (let i=1; i<=4; i++) {
      await dispatch('touchMove', [finger(0,72,318-i*13), finger(1,495+(i-1)*22,152+(i-1)*2)]);
      await frames(1);
      await dispatch('touchMove', [finger(0,72,318-i*13), finger(1,495+i*22,152+i*2)]);
      await frames(1);
    }
    await waitForThumb(285, 'dino-handy-laufen');
    await dispatch('touchEnd', []);
    await frames(2);
    const audioAfter = await snapshotAudio(page, 'campaign after simultaneous walk and look');
    result.audioWindow = verifyAudioWindow(audioBefore, audioAfter);
    result.audioWindowEndpoints = {before: audioBefore, after: audioAfter};
    console.log('Dino-Insel: live audio window', JSON.stringify(result.audioWindow));
    await page.touchscreen.tap(808,35);
    await menuRows();
    const moved = await waitForSlot(page, slot => Math.hypot(slot.x-before.x, slot.z-before.z) > .12 && Math.abs(slot.yaw-before.yaw) > .02);
    console.log('Dino-Insel: multi-touch motion saved', moved);
    console.log('Dino-Insel: native touch changes', await page.evaluate(() => JSON.stringify(window.dinoTestTouches)));
    console.log('Dino-Insel: pointer movement changes', await page.evaluate(() => JSON.stringify(window.dinoTestPointers)));
    verifySwipe(before.yaw, moved.yaw, 88);
    await page.close();
    await boot();
    const loadRows = await menuRows();
    assert.ok(loadRows.length >= 3, 'saved campaign must offer Load');
    const reopened = await waitForSlot(page, () => true);
    assert.deepEqual(reopened, moved, 'saved position and look persist across tabs');
    await page.touchscreen.tap(422, loadRows[1]);
    await waitForThumb(318, 'dino-handy-geladen');
    // The look finger keeps ownership when the joystick finger lifts first.
    await dispatch('touchStart',[finger(7,72,318)]);
    await frames(1);
    await dispatch('touchStart',[finger(7,72,318),finger(9,520,150)]);
    await frames(1);
    await dispatch('touchEnd',[finger(9,520,150)]);
    await frames(2);
    await dispatch('touchMove',[finger(9,602,150)]);
    await frames(2);
    await dispatch('touchEnd',[]);
    await frames(2);
    // A canceled look gesture must release ownership. The +30/-20 gestures
    // add 10 pixels, so ignoring both cannot accidentally satisfy the assertion.
    await dispatch('touchStart',[finger(12,540,150)]);
    await frames(1);
    await dispatch('touchMove',[finger(12,570,150)]);
    await frames(2);
    await dispatch('touchCancel',[]);
    await frames(2);
    await dispatch('touchStart',[finger(19,600,150)]);
    await frames(1);
    await dispatch('touchMove',[finger(19,580,150)]);
    await frames(2);
    await dispatch('touchEnd',[]);
    await frames(2);
    await page.touchscreen.tap(808, 35);
    await menuRows();
    const after = await waitForSlot(page, slot => Math.abs(slot.yaw-moved.yaw) > .02);
    verifySwipe(moved.yaw, after.yaw, 92);
    assert.ok(Math.hypot(after.x-moved.x, after.z-moved.z) < .1, 'restored character looks around from the saved location');
    assert.deepEqual(errors, [], 'game runs without page errors or crashes');
    result.status = 'passed';
    result.savedCheckpoints = {before, moved, after};
    console.log('Dino-Insel: mobile Godot menu rendered, campaign started by touch, simultaneous walk/look and persisted checkpoint verified.');
  } catch (error) {
    result.status = 'failed';
    result.error = String(error);
    if (page && !page.isClosed()) console.error('Dino-Insel input diagnostics', await bounded(page.evaluate(() => JSON.stringify({focused:document.hasFocus(), active:document.activeElement?.id, visibility:document.visibilityState, touches:window.dinoTestTouches, mouse:window.dinoTestMouse, pointers:window.dinoTestPointers})), 5000, 'Failure diagnostics').catch(() => null));
    if (diagnosticDirectory && page && !page.isClosed()) {
      result.filesystems = await bounded(page.evaluate(async () => {
        const request = req => new Promise((resolve, reject) => {
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
        const persisted = [];
        for (const entry of await indexedDB.databases()) {
          if (entry.name !== '/userfs') continue;
          const db = await request(indexedDB.open(entry.name));
          try {
            for (const name of db.objectStoreNames) {
              const transaction = () => db.transaction(name).objectStore(name);
              for (const key of await request(transaction().getAllKeys())) {
                if (!String(key).includes('dino-expedition.save')) continue;
                const file = await request(transaction().get(key));
                persisted.push({key, timestamp: file.timestamp, bytes: Array.from(new Uint8Array(file.contents))});
              }
            }
          } finally { db.close(); }
        }
        return {ram: window.dinoFsSnapshot?.(), persisted};
      }), 90000, 'Comparing memory and persisted saves').catch(error => ({error:String(error)}));
      console.error('Dino-Insel filesystem diagnostics', JSON.stringify(result.filesystems));
    }
    if (artifacts && page && !page.isClosed()) await bounded(screenshot('dino-handy-fehler'), 30000, 'Failure screenshot').catch(() => {});
    throw error;
  } finally {
    if (artifacts) await fs.writeFile(path.join(artifacts, 'touch-results.json'), JSON.stringify(result, null, 2));
    await context.close();
  }
}

module.exports = run;
if (require.main === module) (async () => {
  const playwright = require('playwright-core');
  const kind = process.env.DINO_BROWSER || 'chromium';
  assert.ok(['chromium', 'webkit'].includes(kind), 'DINO_BROWSER must be chromium or webkit');
  if (process.env.DINO_REQUIRE_PREVIEW === '1') assert.ok(process.env.PREVIEW_URL, 'PREVIEW_URL is required');
  const browser = await playwright[kind].launch(kind === 'chromium'
    ? {executablePath: process.env.CHROME || undefined, args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']} : {});
  try { await run(browser, process.env.PREVIEW_URL || 'https://thetwokings.de'); }
  finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
