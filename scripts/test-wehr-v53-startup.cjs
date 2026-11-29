'use strict';

// An isolated V53 start/ordering check, not a measurement of iOS process memory.
// Run against an explicit immutable Cloudflare preview or a local test server.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const {createHash} = require('node:crypto');

function testOrigin(raw) {
  assert.ok(raw, 'PREVIEW_URL is required; production is never a fallback');
  const url = new URL(raw);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  const preview = /^[0-9a-f]+\.wuesten-bogen-app\.pages\.dev$/.test(url.hostname);
  assert.ok((local && ['http:', 'https:'].includes(url.protocol)) ||
    (preview && url.protocol === 'https:'), 'Only an immutable preview or local test origin is allowed');
  assert.ok(!url.username && !url.password && !url.search && !url.hash && url.pathname === '/', 'Expected a plain test origin');
  return url.origin;
}

async function main() {
  const browserName = process.env.DINO_BROWSER || 'chromium';
  const artifacts = process.env.HOMEPAGE_SCREENSHOTS || path.join(os.tmpdir(), 'wehr-v53-' + browserName);
  await fs.mkdir(artifacts, {recursive: true});
  const report = {
    test: 'V53 Apple startup and resource ordering', browser: browserName,
    commit: process.env.DINO_HEAD_SHA || null, startedAt: new Date().toISOString(),
    status: 'failed', errors: [], failedRequests: [], console: [],
    limitations: [
      'Desktop browser engine with an iPhone profile; not physical iPhone hardware.',
      'Memory values are samples of the WASM linear buffer and optional JS heap, not total or peak process/GPU memory.',
      'Touch ownership and save upgrade are checked separately by test-wehr-mobile.cjs.'
    ]
  };
  let browser, context, page;
  try {
    report.origin = testOrigin(process.env.PREVIEW_URL);
    assert.ok(['chromium', 'webkit'].includes(browserName), 'DINO_BROWSER must be chromium or webkit');
    const {chromium, webkit, devices} = require('playwright');
    const browserType = browserName === 'webkit' ? webkit : chromium;
    browser = await browserType.launch(browserName === 'chromium' ? {
      ...(process.env.CHROME ? {executablePath: process.env.CHROME} : {}),
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
    } : {});
    report.browserVersion = browser.version();
    report.playwrightVersion = require('playwright/package.json').version;
    context = await browser.newContext({...devices['iPhone 15'], locale: 'de-DE'});
    // The generated engine captures fetchDinoAsset when its script executes.
    // Observe its assignment before navigation; do not rewrite product files.
    await context.addInitScript(() => {
      window.__v53Startup = {events: [], memorySamples: []};
      let wrapped;
      Object.defineProperty(window, 'fetchDinoAsset', {
        configurable: true,
        get() { return wrapped; },
        set(fn) {
          wrapped = function (input, options) {
            window.__v53Startup.events.push({event: 'asset-request', asset: String(input), at: performance.now()});
            return Reflect.apply(fn, this, [input, options]);
          };
        }
      });
    });
    page = await context.newPage();
    page.setDefaultTimeout(30000);
    page.on('crash', () => report.errors.push('Browser page crashed'));
    page.on('pageerror', error => report.errors.push(error.message));
    page.on('requestfailed', request => report.failedRequests.push({url: request.url(), failure: request.failure()}));
    page.on('response', response => {
      if (response.status() >= 400 && new URL(response.url()).pathname.startsWith('/das-wehr/')) {
        report.errors.push('Game HTTP ' + response.status() + ': ' + response.url());
      }
    });
    page.on('console', msg => {
      if (report.console.length < 60 && (['error', 'warning'].includes(msg.type()) || /Godot Engine|WebGL|OpenGL/.test(msg.text()))) {
        report.console.push({type: msg.type(), text: msg.text().slice(0, 800)});
      }
    });
    const response = await page.goto(report.origin + '/das-wehr/?lang=de', {waitUntil: 'domcontentloaded'});
    assert.equal(response.status(), 200);
    assert.equal(new URL(page.url()).origin, report.origin, 'Game navigation must remain on the test origin');
    const localIndex = await fs.readFile(path.join(__dirname, '../das-wehr/index.html'), 'utf8');
    const manifestName = localIndex.match(/src="(assets-[0-9a-f]+\.js)"/)?.[1];
    const launcherRef = localIndex.match(/src="(launcher\.js\?[^\"]+)"/)?.[1];
    assert.ok(manifestName && launcherRef, 'Checkout must name the versioned V53 manifest and launcher');
    const localManifest = await fs.readFile(path.join(__dirname, '../das-wehr', manifestName));
    report.manifest = manifestName;
    report.manifestSha256 = createHash('sha256').update(localManifest).digest('hex');
    report.launcher = launcherRef;
    const remote = await page.evaluate(async ({manifestName}) => ({
      scripts: Array.from(document.scripts, script => script.getAttribute('src')),
      manifestText: await (await fetch(manifestName)).text(),
      assets: window.dinoAssets,
      userAgent: navigator.userAgent, platform: navigator.platform,
      maxTouchPoints: navigator.maxTouchPoints, dpr: devicePixelRatio,
      coarsePointer: matchMedia('(pointer: coarse)').matches,
      decompressionStream: typeof DecompressionStream,
      engineMissingFeatures: window.Engine.getMissingFeatures({threads: false})
    }), {manifestName});
    assert.ok(remote.scripts.includes(manifestName), 'Preview must reference the manifest from this checkout');
    assert.ok(remote.scripts.includes(launcherRef), 'Preview must reference the launcher version from this checkout');
    assert.equal(createHash('sha256').update(remote.manifestText).digest('hex'), report.manifestSha256, 'Preview manifest must match the checked-out head');
    assert.deepEqual(remote.engineMissingFeatures, []);
    assert.equal(remote.decompressionStream, 'function');
    assert.match(remote.userAgent, /iPhone|iPad|iPod/, 'This scenario must exercise the Apple launcher path');
    report.profile = {...remote};
    delete report.profile.manifestText;
    if (!remote.maxTouchPoints) report.limitations.push('This WebKit/profile reports maxTouchPoints=0; no native iPhone multitouch capability is established.');

    // SafeEngine returns a fresh prototype for each construction. Wrap the
    // returned instance rather than the ineffective public SafeEngine.prototype.
    await page.evaluate(() => {
      const trace = window.__v53Startup;
      const record = (event, details = {}) => trace.events.push({event, at: performance.now(), ...details});
      const sample = (stage, instance) => {
        const heap = instance?.rtenv?.HEAPU8 || instance?.rtenv?.HEAP8;
        const js = performance.memory;
        trace.memorySamples.push({
          stage, at: performance.now(), wasmLinearBufferBytes: heap?.buffer?.byteLength ?? null,
          jsHeapUsedBytes: js?.usedJSHeapSize ?? null, jsHeapTotalBytes: js?.totalJSHeapSize ?? null
        });
      };
      window.__v53SampleMemory = () => sample('after-start', window.__v53Engine);
      window.Engine = new Proxy(window.Engine, {
        construct(target, args) {
          const instance = Reflect.construct(target, args);
          window.__v53Engine = instance;
          for (const method of ['init', 'startGame']) {
            const original = instance[method];
            instance[method] = function (...values) {
              record(method + '-start');
              sample(method + '-start', this);
              return Promise.resolve(Reflect.apply(original, this, values)).then(value => {
                record(method + '-complete');
                sample(method + '-complete', this);
                return value;
              }, error => {
                record(method + '-error', {message: String(error)});
                throw error;
              });
            };
          }
          return instance;
        }
      });
    });

    async function checkCanvas(label) {
      await page.waitForFunction(() => {
        const canvas = document.getElementById('canvas');
        const rect = canvas.getBoundingClientRect();
        const scale = Math.min(devicePixelRatio || 1, 1, Math.sqrt(800000 / (rect.width * rect.height)));
        return canvas.width === Math.max(1, Math.round(rect.width * scale)) &&
          canvas.height === Math.max(1, Math.round(rect.height * scale));
      });
      const size = await page.evaluate(() => {
        const canvas = document.getElementById('canvas');
        const rect = canvas.getBoundingClientRect();
        return {width: canvas.width, height: canvas.height, cssWidth: rect.width, cssHeight: rect.height, dpr: devicePixelRatio};
      });
      assert.ok(size.width * size.height <= 800000, label + ': Apple canvas exceeds its pixel budget');
      assert.ok(size.width <= Math.ceil(size.cssWidth) && size.height <= Math.ceil(size.cssHeight), label + ': Apple density must not exceed 1');
      return {label, ...size, pixels: size.width * size.height};
    }
    report.canvas = [await checkCanvas('iPhone portrait before start')];
    // Exercise the cap as a resize probe, not as a claim of real iPad hardware.
    await page.setViewportSize({width: 1366, height: 1024});
    report.canvas.push(await checkCanvas('large viewport before start'));
    await page.setViewportSize(devices['iPhone 15'].viewport);
    report.canvas.push(await checkCanvas('restored iPhone viewport'));
    const started = Date.now();
    await page.locator('#play').tap();
    await page.waitForFunction(() => document.getElementById('launch').hidden ||
      document.getElementById('play').textContent === 'Erneut laden', null, {timeout: 150000});
    assert.equal(await page.locator('#launch').evaluate(node => node.hidden), true, await page.locator('#status').textContent());
    report.startDurationMs = Date.now() - started;
    await page.evaluate(() => window.__v53SampleMemory());
    report.trace = await page.evaluate(() => window.__v53Startup);
    const initComplete = report.trace.events.findIndex(event => event.event === 'init-complete');
    const firstPack = report.trace.events.findIndex(event => event.event === 'asset-request' && event.asset === 'index.pck');
    assert.ok(initComplete >= 0, 'Engine init must complete');
    assert.ok(firstPack > initComplete, 'Apple PCK loading must begin after the first Engine.init has completed');
    assert.ok(report.trace.events.some(event => event.event === 'startGame-complete'), 'Godot startGame must complete');
    assert.equal(report.trace.events.filter(event => event.event === 'asset-request' && event.asset === 'index.pck').length, 1, 'The PCK should be requested once');
    report.canvas.push(await checkCanvas('iPhone after start'));
    await page.screenshot({path: path.join(artifacts, 'startup-' + browserName + '.png'), timeout: 30000});
    assert.deepEqual(report.errors, [], 'Browser crash, page error or failed game response');
    assert.deepEqual(report.failedRequests, [], 'Game startup network requests must finish successfully');
    report.status = 'passed';
    console.log('V53 startup passed:', JSON.stringify({browser: browserName, origin: report.origin, manifest: manifestName, durationMs: report.startDurationMs, profile: {maxTouchPoints: remote.maxTouchPoints}, canvas: report.canvas, memorySamples: report.trace.memorySamples}));
  } catch (error) {
    report.failure = error.stack || String(error);
    throw error;
  } finally {
    if (page && !page.isClosed()) {
      report.trace = await page.evaluate(() => window.__v53Startup).catch(() => report.trace);
      if (report.status !== 'passed') await page.screenshot({path: path.join(artifacts, 'startup-' + browserName + '-failed.png'), timeout: 15000}).catch(() => {});
    }
    report.finishedAt = new Date().toISOString();
    await fs.writeFile(path.join(artifacts, 'startup-' + browserName + '.json'), JSON.stringify(report, null, 2) + '\n');
    if (context) await context.close().catch(() => {});
    if (browser) await browser.close().catch(() => {});
  }
}

if (require.main === module) main().catch(error => { console.error(error); process.exitCode = 1; });
module.exports = {main, testOrigin};
