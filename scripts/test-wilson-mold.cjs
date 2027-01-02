'use strict';

const assert = require('node:assert/strict');
const { setTimeout: wait } = require('node:timers/promises');
const { chromium } = require('playwright-core');

const root = new URL(process.env.WILSON_ORIGIN || 'http://127.0.0.1:8765');
const remote = root.protocol === 'https:';
const lab = lang => new URL('/wilson-lernlabor/' + (remote ? '' : 'index.html') + '?lang=' + lang, root).href;

async function waitForRelease() {
  if (!remote) return;
  for (let attempt = 0; attempt < 30; attempt++) {
    try {
      const response = await fetch(new URL('/wilson-lernlabor/', root), { signal: AbortSignal.timeout(6000) });
      const html = await response.text();
      assert.equal(response.status, 200);
      assert(html.includes('V0.1.14'));
      assert(html.includes('app.js?v=0.1.14'));
      assert(html.includes('appearance.css?v=2'));
      return;
    } catch (error) {
      if (attempt === 29) throw error;
      await wait(4000);
    }
  }
}

const savedMission = {
  version: 1,
  phase: 'explore',
  language: 'de',
  selected: 'mold',
  explored: ['hopper'],
  routeIndex: 0,
  routeSolved: false,
  routeAttempts: [0, 0, 0, 0],
  sequence: [],
  sequenceErrors: 0,
  safetyReady: false,
  cycleDone: false,
  wordIndex: 0,
  wordDraft: '',
  wordAttempts: [0, 0, 0],
  wordResults: [],
  wordDetails: [],
  checkIndex: 0,
  wrongChoice: null,
  checkAttempts: [0, 0],
  checkResults: [],
  elapsedMs: 4567,
  review: [],
  view: null,
  completedAt: null
};

const expected = {
  de: {
    help: 'Original zeigt die Lern- und Materialfarben. Outline und Glow ergänzen nur die Hervorhebung.',
    nozzle: 'Vertiefung und Angusszugang – kein zweites Formteil',
    ejector: 'Genau ein grünes Formteil auf der Auswerferseite',
    pins: 'Das Formteil wird vom Kern abgehoben',
    closed: 'Der ringförmige Zwischenraum ist die Kavität'
  },
  en: {
    help: 'Original shows the learning and material colours. Outline and Glow only add emphasis.',
    nozzle: 'Recess and sprue inlet – not a second part',
    ejector: 'Exactly one green part on the ejector side',
    pins: 'The part is lifted off the core',
    closed: 'The annular space between them is the cavity'
  },
  zh: {
    help: '原样模式显示教学色和材质色；描边与发光仅增加强调效果。',
    nozzle: '凹腔和主流道入口——不是第二个制件',
    ejector: '顶出侧只有一个绿色制件',
    pins: '制件被从型芯上顶离',
    closed: '两者之间的环形空间是型腔'
  }
};

async function inspectGeometry(page) {
  return page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 500;
    canvas.style.width = '800px';
    canvas.style.height = '500px';
    document.body.append(canvas);
    const scene = new window.WilsonScene(canvas);
    const read = view => {
      scene.setCutaway(view === 'closed');
      scene.inspectMold(view, true);
      const objects = scene._scene();
      return {
        stage: scene.stage,
        parts: objects.filter(object => object.id === 'part').map(object => ({mesh: object.mesh, p: object.p.slice()})),
        cavity: objects.filter(object => object.mesh === 'cavity' || object.mesh === 'cavitySection').length,
        bores: objects.filter(object => object.mesh === 'ejectorBore').length,
        ejectorPins: objects.filter(object => object.id === 'ejector' && object.mesh === 'pin').length
      };
    };
    const result = Object.fromEntries(['nozzle', 'ejector', 'pins', 'closed'].map(view => [view, read(view)]));
    scene.destroy();
    canvas.remove();
    return result;
  });
}

async function runCase(browser, lang, width) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
  await context.addInitScript(mission => localStorage.setItem('ttk-wilson-im-mission-v1', JSON.stringify(mission)), savedMission);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(lab(lang), { waitUntil: 'networkidle' });

  assert.equal(await page.locator('.mission-version').innerText(), 'V0.1.14');
  assert.equal(await page.locator('#highlight-help').innerText(), expected[lang].help);
  assert.equal(await page.locator('#mold-inspector').isVisible(), true);
  assert.equal(await page.locator('[data-mold-view="nozzle"]').getAttribute('aria-pressed'), 'true');
  assert((await page.locator('#mold-view-facts').innerText()).includes(expected[lang].nozzle));

  for (const [view, text] of [['ejector', expected[lang].ejector], ['pins', expected[lang].pins], ['closed', expected[lang].closed]]) {
    await page.locator('[data-mold-view="' + view + '"]').click();
    assert.equal(await page.locator('[data-mold-view="' + view + '"]').getAttribute('aria-pressed'), 'true');
    assert((await page.locator('#mold-view-facts').innerText()).includes(text));
  }
  for (const mode of ['outline', 'glow', 'original']) {
    await page.locator('[data-highlight="' + mode + '"]').click();
    assert.equal(await page.locator('[data-highlight="' + mode + '"]').getAttribute('aria-pressed'), 'true');
  }

  const restored = await page.evaluate(() => JSON.parse(localStorage.getItem('ttk-wilson-im-mission-v1')));
  assert.equal(restored.phase, 'explore');
  assert.deepEqual(restored.explored, ['hopper']);
  assert.equal(restored.elapsedMs >= 4567, true);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true);

  if (lang === 'de' && width > 700) {
    const geometry = await inspectGeometry(page);
    for (const view of ['nozzle', 'ejector']) {
      assert.equal(geometry[view].stage, 'inspect-open');
      assert.equal(geometry[view].parts.length, 1, view + ': exactly one part');
      assert(geometry[view].parts[0].p[0] < -1.5, view + ': part stays on moving side');
      assert.equal(geometry[view].cavity, 1);
      assert.equal(geometry[view].bores, 4);
    }
    assert.equal(geometry.pins.stage, 'inspect-pins');
    assert.equal(geometry.pins.parts.length, 1);
    assert(geometry.pins.parts[0].p[0] > geometry.ejector.parts[0].p[0], 'pins move the part away from the core');
    assert.equal(geometry.pins.bores, 4);
    assert.equal(geometry.pins.ejectorPins, 8);
    assert.equal(geometry.closed.stage, 'close');
    assert.equal(geometry.closed.parts.length, 0, 'empty cavity before injection');
  }
  assert.deepEqual(errors, []);
  await context.close();
}


async function runCycleCase(browser, lang, width) {
  const mission = {
    ...savedMission,
    phase: 'sequence',
    language: lang,
    selected: 'mold',
    explored: ['hopper','screw','nozzle','mold','ejector','guard'],
    routeIndex: 4,
    routeSolved: true,
    sequence: ['close','inject','hold','cool','open','eject'],
    safetyReady: true
  };
  const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
  await context.addInitScript(saved => localStorage.setItem('ttk-wilson-im-mission-v1', JSON.stringify(saved)), mission);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(lab(lang), { waitUntil: 'networkidle' });

  assert.equal(await page.locator('.mission-version').innerText(), 'V0.1.14');
  assert.equal(await page.locator('#cycle-learning').isVisible(), false);
  await page.locator('#safety-checkbox').check();
  await page.locator('[data-action="start-cycle"]').click();
  assert.equal(await page.locator('#cycle-learning').isVisible(), true);
  assert.equal(await page.locator('.cl-motion').getAttribute('data-phase'), 'close');

  const frames = await page.evaluate(() => {
    const read = (stage, progress) => window.WilsonCycleLearning.screwFrame(stage, progress);
    return {
      metered: read('inject', 0),
      filled: read('inject', 1),
      packed: read('hold', 1),
      recovery: read('cool', 0.5),
      dosed: read('cool', 1)
    };
  });
  assert.equal(frames.metered.position, 1);
  assert(frames.filled.position > frames.packed.position);
  assert(frames.filled.position < frames.metered.position);
  assert.equal(frames.packed.position, 0);
  assert.equal(frames.recovery.turns, 3);
  assert.equal(frames.dosed.position, 1);
  assert.equal(frames.dosed.turns, 6);
  assert(frames.packed.charge > 0, 'a visible melt cushion remains after holding pressure');

  await page.locator('[data-action="cycle-step"]').click();
  assert.equal(await page.locator('.cl-motion').getAttribute('data-phase'), 'inject');
  await page.locator('[data-action="cycle-step"]').click();
  assert.equal(await page.locator('.cl-motion').getAttribute('data-phase'), 'hold');
  await page.locator('[data-action="cycle-step"]').click();
  assert.equal(await page.locator('.cl-motion').getAttribute('data-phase'), 'cool');

  await page.locator('[data-action="toggle-cycle"]').click();
  await page.waitForTimeout(300);
  const active = {de:'aktiv', en:'active', zh:'工作中'}[lang];
  assert.equal(await page.locator('.cl-rotation').innerText(), active);
  await page.locator('[data-action="toggle-cycle"]').click();

  await page.locator('.cl-practice summary').click();
  const directions = page.locator('.cl-practice select[name="direction"] option');
  assert.equal(await directions.count(), 6);
  for (const option of await directions.allTextContents()) assert(option.includes('→'));
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true);

  const restored = await page.evaluate(() => JSON.parse(localStorage.getItem('ttk-wilson-im-mission-v1')));
  assert.equal(restored.phase, 'cycle');
  assert.deepEqual(restored.explored, mission.explored);
  assert.deepEqual(errors, []);
  await context.close();
}

async function runAppearanceCase(browser, lang, width, startsDark) {
  const scheme = startsDark ? 'dark' : 'light';
  const opposite = startsDark ? 'light' : 'dark';
  const mobile = width < 700;
  const context = await browser.newContext({
    viewport: { width, height: 900 }, isMobile: mobile, hasTouch: mobile,
    reducedMotion: 'reduce', colorScheme: opposite
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(saved => {
    localStorage.setItem('ttk-wilson-im-mission-v1', JSON.stringify(saved));
  }, savedMission);

  const get = selector => remote ? page.frameLocator('#ttk-page-frame').locator(selector) : page.locator(selector);
  const press = async selector => mobile ? get(selector).tap() : get(selector).press('Enter');
  const lookup = new URL('/?lang=' + lang, root);
  if (remote) {
    await page.goto(lookup.href, { waitUntil: 'domcontentloaded' });
    await get('#navigation.nav-ready').waitFor();
    await page.locator('#ttk-page-loading').waitFor({ state: 'hidden' });
    await get('#home-theme').selectOption(scheme);
    await press('#navigation > [data-copy="labNav"]');
    await page.locator('#ttk-page-loading').waitFor({ state: 'hidden' });
  } else {
    await page.addInitScript(value => localStorage.setItem('ttk-home-theme', value), scheme);
    await page.goto(lab(lang), { waitUntil: 'domcontentloaded' });
  }
  await get('#mold-inspector').waitFor();
  const panel = get('#mission-panel');
  const assertAppearance = async mode => {
    await get('html[data-theme="' + mode + '"]').waitFor({ state: 'attached' });
    assert.equal(await get('html').evaluate(node => getComputedStyle(node).colorScheme), mode);
    if (mode === 'dark') {
      const contrast = await get('.highlight-options button[aria-pressed="false"]').first().evaluate(button => {
        const luminance = value => {
          const [red, green, blue] = value.match(/\d+/g).map(channel => {
            const amount = Number(channel) / 255;
            return amount <= 0.04045 ? amount / 12.92 : ((amount + 0.055) / 1.055) ** 2.4;
          });
          return red * 0.2126 + green * 0.7152 + blue * 0.0722;
        };
        const fg = luminance(getComputedStyle(button).color);
        const bg = luminance(getComputedStyle(button.closest('.highlight-options')).backgroundColor);
        return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
      });
      assert(contrast >= 4.5, 'inactive highlight label contrast: ' + contrast);
    }
    const background = await panel.evaluate(node => getComputedStyle(node).backgroundColor);
    assert.equal(background, mode === 'dark' ? 'rgb(24, 43, 41)' : 'rgb(255, 255, 255)');
    assert(await get('html').evaluate(node => node.scrollWidth <= node.clientWidth + 1));
  };
  await assertAppearance(scheme);
  assert.equal(await get('[data-lang="' + lang + '"]').getAttribute('aria-pressed'), 'true');
  await press('[data-mold-view="ejector"]');
  assert((await get('#mold-view-facts').innerText()).includes(expected[lang].ejector));
  await press('[data-highlight="outline"]');
  const other = await context.newPage();
  await other.goto(lab(lang), { waitUntil: 'domcontentloaded' });
  await other.evaluate(value => localStorage.setItem('ttk-home-theme', value), opposite);
  await assertAppearance(opposite);
  assert.equal(await get('[data-highlight="outline"]').getAttribute('aria-pressed'), 'true');
  assert.equal(await get('[data-mold-view="ejector"]').getAttribute('aria-pressed'), 'true');

  await other.evaluate(() => localStorage.removeItem('ttk-home-theme'));
  await page.emulateMedia({ colorScheme: scheme });
  await assertAppearance(scheme);
  await page.emulateMedia({ colorScheme: opposite });
  await assertAppearance(opposite);

  for (const mode of ['glow', 'original']) {
    await press('[data-highlight="' + mode + '"]');
    assert.equal(await get('[data-highlight="' + mode + '"]').getAttribute('aria-pressed'), 'true');
    assert((await get('#mold-view-facts').innerText()).includes(expected[lang].ejector));
  }
  const restored = await panel.evaluate(node => {
    return JSON.parse(node.ownerDocument.defaultView.localStorage.getItem('ttk-wilson-im-mission-v1'));
  });
  assert.equal(restored.phase, 'explore');
  assert.deepEqual(restored.explored, ['hopper']);
  assert.deepEqual(errors, []);
  await context.close();
}

async function runAppearanceFallback(browser) {
  const context = await browser.newContext({ colorScheme: 'dark', viewport: { width: 320, height: 720 } });
  await context.addInitScript(() => {
    const read = Storage.prototype.getItem;
    Storage.prototype.getItem = function (key) {
      if (key === 'ttk-home-theme') throw new DOMException('Denied', 'SecurityError');
      return read.call(this, key);
    };
  });
  const page = await context.newPage();
  await page.goto(lab('de'), { waitUntil: 'domcontentloaded' });
  await page.locator('#parts-list button').first().waitFor();
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
  await page.emulateMedia({ colorScheme: 'light' });
  await page.locator('html[data-theme="light"]').waitFor({ state: 'attached' });
  await context.close();
}

async function main() {
  await waitForRelease();
  const browser = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  try {
    await runCase(browser, 'de', 1440);
    await runCase(browser, 'en', 390);
    await runCase(browser, 'zh', 390);
    await runCycleCase(browser, 'de', 1440);
    await runCycleCase(browser, 'en', 390);
    await runCycleCase(browser, 'zh', 320);
    for (const lang of ['de', 'en', 'zh']) {
      for (const width of [390, 1280]) {
        await runAppearanceCase(browser, lang, width, width < 700);
      }
    }
    await runAppearanceFallback(browser);
    console.log('Lab appearance: six language and device routes, same live mission after theme changes, and storage fallback passed.');
  } finally {
    await browser.close();
  }
  console.log('Open mould, visible screw stroke and rotation, live cycle diagram, six directions, legacy save and DE/EN/ZH passed.');
}

main().catch(error => { console.error(error); process.exitCode = 1; });

