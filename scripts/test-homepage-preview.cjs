const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { mkdir } = require('node:fs/promises');
const { join } = require('node:path');

const { readFileSync } = require('node:fs');
const { setTimeout: delay } = require('node:timers/promises');
const mode = process.argv[2] || 'preview';
assert.ok(['preview', 'before', 'published', 'local-games'].includes(mode), 'Unknown test mode');
const preview = new URL(['preview','local-games'].includes(mode) ? process.env.PREVIEW_URL : 'https://thetwokings.de/');
if (mode === 'local-games') assert.equal(preview.hostname, '127.0.0.1');
if (mode === 'preview') assert.match(preview.origin, /^https:\/\/[0-9a-f]+\.wuesten-bogen-app\.pages\.dev$/);
const rootHTML = readFileSync(join(__dirname, '../index.html'), 'utf8');
const release = rootHTML.match(/<meta name="ttk-release" content="([^"]+)"/)?.[1];
assert.ok(release, 'Missing release marker in index.html');
const games = [
  ['de', 'Wüstenbogen spielen', 'Piratenjagd spielen'],
  ['en', 'Play Desert Archery', 'Play Pirate Hunt'],
  ['zh', '玩沙漠射箭', '玩海盗冒险'],
];

// Content/layout checks use the real visitor state after closing music for this
// tab. Default-on playback and framed navigation run in test-music-overlay.cjs.
async function newContentPage(browser, options) {
  const page = await browser.newPage(options);
  // Report the failing selector before the job's overall time budget expires.
  page.setDefaultTimeout(30000);
  await page.addInitScript(() => {
    try { sessionStorage.setItem('ttk.music.autostart', 'off'); } catch (_) {}
  });
  return page;
}

async function openStudy(page, query) {
  const url = new URL('/erstklick', preview);
  url.search = new URLSearchParams(query);
  const response = await page.goto(url.href, { waitUntil: 'domcontentloaded' });
  assert.equal(response.status(), 200, url.href);
  assert.equal(new URL(page.url()).origin, preview.origin);
}

async function startStudy(page) {
  await page.locator('#start').click();
  await page.frameLocator('#site').locator('#projekte').waitFor();
  await page.locator('#loading').waitFor({ state: 'hidden' });
}

async function reportLines(page) {
  const report = page.locator('#report');
  await report.waitFor();
  return (await report.inputValue()).split('\n');
}

async function testStudy(browser) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const chart = ['footer [data-copy="archiveLabel"]', '#cards a[href*="seekarte"]'];
  const launch = id => '[data-free-game="' + id + '"]';
  const paths = [
    ['A', 'en', [...chart, '#dino-probe summary', '[data-trial-net="3"]'], 'Goal reached · Yes'],
    ['A', 'en', ['#dino-insel .island-play'], 'Goal reached · Yes'],
    ['A', 'de', ['#navigation a[href="#spiele"]', ...chart, launch('wuestenbogen')], 'Ziel erreicht · Ja'],
    ['A', 'zh', [...chart, launch('inselpfad')], '是否达成目标 · 是'],
    ['A', 'zh', [...chart, launch('piratenjagd')], '是否达成目标 · 是'],
    ['A', 'de', [...chart, launch('trex')], 'Ziel erreicht · Ja'],
    ['A', 'en', [...chart, launch('klassischer-game-hub'), '#card-bogen'], 'Goal reached · Yes'],
    ['A', 'de', [...chart, launch('dosenkai')], 'Ziel erreicht · Ja'],
    ['A', 'en', [...chart, launch('aussenriff')], 'Goal reached · Yes'],
    ['B', 'en', ['#comics [data-copy="comicArchive"]', 'a[href*="monster-saga"].button'], 'Goal reached · Yes'],
    ['B', 'zh', ['#comics .project-link'], '是否达成目标 · 是'],
    ['C', 'en', ['#projekte a[data-link-language="home-only"]'], 'Goal reached · Yes'],
    ['D', 'de', ['#werkstatt [data-copy="pcOpen"]'], 'Ziel erreicht · Ja'],
    ['D', 'en', [...chart, launch('piratenjagd')], 'Goal reached · No'],
  ];
  for (const [task, lang, selectors, outcome] of paths) {
    await openStudy(page, { runde: '2', aufgabe: task, lang });
    await startStudy(page);
    for (const selector of selectors) await page.frameLocator('#site').locator(selector).click();
    const lines = await reportLines(page);
    assert.equal(lines[0], 'TheTwoKings · T2 · ' + task + ' · ' + lang.toUpperCase());
    assert.ok(lines.includes(outcome), lines.join('\n'));
  }

  await openStudy(page, { runde: '2', aufgabe: 'A', lang: 'en' });
  await startStudy(page);
  for (const selector of chart) await page.frameLocator('#site').locator(selector).click();
  await page.frameLocator('#site').locator('#freispiel').waitFor();
  const chartFrame = page.frames().find(frame => /^\/seekarte(?:\.html)?$/.test(new URL(frame.url()).pathname));
  await chartFrame.waitForLoadState('load');
  await page.locator('#stop').click();
  const onlyChart = await reportLines(page);
  assert(onlyChart.includes('Goal reached · Undetermined'), onlyChart.join('\n'));
  assert(onlyChart.some(line => line.includes('Sea chart')), onlyChart.join('\n'));

  // A randomly assigned task must survive an intro language change. Stopping does not mark a wrong goal.
  await openStudy(page, { runde: '2', lang: 'de' });
  const languageLink = page.locator('#intro nav a[lang="en"]');
  const assigned = new URL(await languageLink.getAttribute('href'), page.url()).searchParams.get('aufgabe');
  assert.match(assigned || '', /^[A-D]$/);
  await languageLink.click();
  await startStudy(page);
  await page.locator('#stop').click();
  const stopped = await reportLines(page);
  assert.equal(stopped[0], 'TheTwoKings · T2 · ' + assigned + ' · EN');
  assert.ok(stopped.includes('Goal reached · Undetermined'), stopped.join('\n'));
  await page.locator('#retry').click();
  await page.locator('#start').waitFor();

  await openStudy(page, { lang: 'de' });
  await startStudy(page);
  await page.frameLocator('#site').locator('#projekte a[data-link-language="home-only"]').click();
  const legacy = await reportLines(page);
  assert.equal(legacy[0], 'TheTwoKings · T1 · DE');
  assert.ok(legacy.some(line => /^Geöffnet · Wilson/.test(line)), legacy.join('\n'));
  await page.close();
  console.log('Verified the first-click paths through the sea chart, classic hub, playable trials, direct games, chart-only stop and legacy learning study.');
}

const wilsonLabels = {
  de: /Wilsons Lernecke/,
  en: /Wilson’s Learning Corner/,
  zh: /Wilson 的学习角/,
};

async function checkWilson(page, lang, redesigned, source, label = wilsonLabels[lang]) {
  const selectors = redesigned
    ? ['#navigation', '#projekte', '#lernen', 'footer'].map(area => area + ' a[data-link-language="home-only"]')
    : ['header nav a[data-wilson-entry]', '#lernen[data-wilson-entry]', 'footer a[data-wilson-entry]'];
  for (const selector of selectors) {
    const entry = page.locator(selector);
    const compact = selector.startsWith('#navigation ') && await page.locator('#navigation details.nav-more a[data-link-language="home-only"]').count();
    if (compact) await page.locator('#navigation .nav-more summary').click();
    await entry.waitFor();
    const target = new URL(await entry.getAttribute('href'), page.url());
    assert.equal(target.origin, preview.origin);
    assert.match(target.pathname, /^\/wilson(?:\.html)?$/, selector);
    assert.equal(target.searchParams.get('lang'), lang, selector);
    if (source && redesigned) assert.equal(target.searchParams.get('from'), source, selector);
    if (redesigned) assert.equal(target.searchParams.get('homeLang'), lang, selector);
    if (selector.startsWith('#lernen ')) {
      assert.match(await page.locator('#lernen h2').innerText(), label);
    } else {
      assert.match(await entry.innerText(), label, selector);
      if (compact) {
        await page.keyboard.press('Escape');
        await entry.waitFor({state:'hidden'});
      }
    }
  }
  if (redesigned) {
    if (mode !== 'before') {
      const direct = page.locator('#navigation > a');
      assert.equal(await direct.nth(0).getAttribute('data-copy'), 'labNav');
      assert.equal(await direct.nth(1).getAttribute('data-copy'), 'pictureNav');
      for (const selector of ['#navigation > a[data-copy="pictureNav"]', '#lernen .project-link']) {
        const trainer = page.locator(selector);
        assert.ok(await trainer.isVisible(), selector);
        const url = new URL(await trainer.getAttribute('href'), page.url());
        assert.equal(url.origin, preview.origin);
        assert.match(url.pathname, /^\/wilson-input(?:\.html)?$/);
        assert.equal(url.searchParams.get('lang'), lang);
      }
    }
    assert(await page.locator('#lernen').evaluate(el =>
      Boolean(el.compareDocumentPosition(document.getElementById('spiele')) & Node.DOCUMENT_POSITION_FOLLOWING)));
  }
}

async function testPublicWall(page) {
  const response = await page.request.get(new URL('/api/spuren', preview).href);
  assert.match(response.headers()['content-type'], /application\/json/);
  const state = await response.json();
  assert([200, 503].includes(response.status()));
  await page.locator('.wall-invite').click();
  await page.locator('#fuer-den-naechsten').waitFor();
  await page.locator('#community-archiv > summary').click();
  const wall = page.locator('#grusswand');
  await wall.locator('[data-wall-refresh]').waitFor();
  const active = response.status() === 200;
  assert.equal(await wall.locator('.wall-board').isVisible(), active);
  if (active) {
    assert.match(state.day, /^\d{4}-\d{2}-\d{2}$/);
    for (const key of ['wave', 'star', 'crown']) assert(Number.isSafeInteger(state.counts[key]));
  } else {
    assert.equal(state.error, 'unavailable');
    assert.equal(await wall.locator('[data-mark]:visible').count(), 0);
  }
  console.log('Cloudflare public wall HTTP', response.status(), active ? 'connected' : 'unavailable');
}

async function testWorkshop(page, lang) {
  const url = new URL('/werkstatt', preview);
  url.searchParams.set('lang', lang);
  const response = await page.goto(url.href, { waitUntil: 'domcontentloaded' });
  assert.equal(response.status(), 200);
  await page.locator('#symptom').selectOption('fps');
  await page.locator('#use').selectOption('gaming');
  await page.locator('#upgrade-form [type="submit"]').click();
  const title = page.locator('#upgrade-title');
  await title.waitFor();
  assert((await title.innerText()).trim().length > 0);
  assert.equal(await page.locator('#system-file').inputValue(), '');
  await page.locator('#advisor-goal').selectOption('gaming');
  await page.locator('#advisor-cpu').fill('Intel Core i9-12900KF');
  await page.locator('#advisor-gpu').fill('NVIDIA GeForce RTX 2060');
  await page.locator('#advisor-submit').click();
  assert(await page.locator('#advisor-result').isVisible());
  const advisory=JSON.parse(await page.locator('#advisor-export').inputValue());
  assert.equal(advisory.cpu,'Intel Core i9-12900KF');
  assert.equal(advisory.goal,'gaming');
  const scanDownload = page.locator('a[href="pc-scan.ps1"][download]');
  assert(await scanDownload.isVisible(), 'Hardware scan download must be visible');
  const scanFile = await page.request.get(new URL('pc-scan.ps1', url).href);
  assert.equal(scanFile.status(), 200);
  assert.match(await scanFile.text(), /Win32_Processor/);
  await page.locator('#jarvis-compare summary').first().click();
  const comparison = page.locator('#compare-form');
  await comparison.locator('[name="candidate"]').fill('Example card');
  await comparison.locator('[name="price"]').fill('450');
  await comparison.locator('[name="sale"]').fill('80');
  await comparison.locator('button[type="submit"]').click();
  assert.match(await page.locator('#compare-net').innerText(), /370/);
  await page.locator('#advisor-gpu').fill('Edited GPU');
  assert(await page.locator('#advisor-result').isHidden());
  await page.locator('#advisor-form [type="reset"]').click();
  assert.equal(await page.locator('#advisor-cpu').inputValue(),'');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Workshop horizontal overflow');
  await page.locator('#symptom').selectOption('none');
  await page.locator('#upgrade-form [type="submit"]').click();
  assert.equal(await title.evaluate(el => el === document.activeElement), true);
  const radarUrl = new URL('/preisradar',preview);radarUrl.searchParams.set('lang',lang);
  const radarResponse=await page.goto(radarUrl.href,{waitUntil:'domcontentloaded'});
  assert.equal(radarResponse.status(),200);
  await page.locator('[data-view="history"]').click();
  const fixed=page.locator('[data-chart="fixed-memory"]');
  await fixed.waitFor();
  assert.equal(await fixed.locator('.legend button').count(),4);
  assert(await page.locator('[data-chart="history"]').isVisible());
  await fixed.locator('select').selectOption('usd-total');
  const svg=fixed.locator('svg.plot');await svg.focus();await svg.press('End');
  assert.match(await page.locator('#price-tooltip').innerText(),/554,99/);
  assert.match(await page.locator('#price-tooltip').innerText(),/USD/);
  assert.equal(await page.locator('#price-tooltip a[href="https://memradar.com/build-cost/"]').count(),4);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Radar horizontal overflow');

}

async function testTraces(page) {
  if (!(await page.locator('#spuren > summary').isVisible())) await page.locator('#community-archiv > summary').click();
  await page.locator('#spuren > summary').click();
  await page.locator('#trace-context').selectOption('lernen');
  assert.equal(await page.locator('#trace-context').inputValue(), 'lernen');
  const localNote = 'Homepage preview browser test';
  await page.locator('#trace-note').fill(localNote);
  await page.locator('#trace-form [type="submit"]').click();
  await page.locator('#trace-list').getByText(localNote, { exact: true }).waitFor();
  await page.locator('#trace-context').selectOption('spiele');
  assert.equal(await page.locator('#trace-context').inputValue(), 'spiele');
  assert.equal(await page.locator('#trace-list').getByText(localNote, { exact: true }).count(), 0);
  await page.reload({ waitUntil: 'domcontentloaded' });
  if (!(await page.locator('#spuren > summary').isVisible())) await page.locator('#community-archiv > summary').click();
  if (!(await page.locator('#trace-note').isVisible())) await page.locator('#spuren > summary').click();
  await page.locator('#trace-context').selectOption('lernen');
  await page.locator('#trace-list').getByText(localNote, { exact: true }).waitFor();
}

async function testCounter(page) {
  const panel = page.locator('#stats-panel');
  const delivered = await panel.evaluate(el => ({ ...el.dataset }));
  if (delivered.views === undefined || !delivered.start || !delivered.day) {
    assert(await panel.isHidden(), 'Missing measurements must keep the whole counter hidden');
  }
  // Exercise client rendering without writing any analytics data on the server.
  await panel.evaluate(el => {
    delete el.dataset.views; delete el.dataset.start; delete el.dataset.day;
  });
  await page.locator('button[data-lang="en"]').click();
  assert(await panel.isHidden());
  await panel.evaluate(el => Object.assign(el.dataset, { views: '0', start: '2026-11-25', day: '2026-11-27' }));
  await page.locator('button[data-lang="zh"]').click();
  assert(await panel.isVisible(), 'A measured zero is a real reading');
  assert.equal(await page.locator('#stats-views').innerText(), '0');
  assert.equal(await page.locator('#stats-start').getAttribute('datetime'), '2026-11-25');
  assert.equal(await page.locator('#stats-day').getAttribute('datetime'), '2026-11-27');
  await panel.evaluate(el => { el.dataset.views = 'unavailable'; });
  await page.locator('button[data-lang="de"]').click();
  assert(await panel.isHidden(), 'A stale number must disappear when measurements are invalid');
}

async function testCollection(page, lang) {
  const homepage = page.url();
  await page.locator('footer [data-copy="archiveLabel"]').click();
  await page.waitForURL(url => url.pathname === '/archiv/' && url.searchParams.get('lang') === lang);
  const chart = page.locator('#cards a[href*="seekarte"]');
  await chart.waitFor();
  assert.equal(await chart.count(), 1);
  assert.equal(await chart.getAttribute('data-topic'), 'classic');
  assert.equal(await chart.locator('h2').innerText(), { de:'Die wandernde Fahrrinne', en:'The Shifting Channel', zh:'流动的航道' }[lang]);
  await page.locator('[data-filter=classic]').click();
  await page.locator('#search').fill({ de: 'Die wandernde Fahrrinne', en: 'sea chart', zh: '航海图' }[lang]);
  assert.equal(await page.locator('#cards .card:visible').count(), 1);
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await chart.click();
  // The catalogue is static HTML. Its pins are inserted after all links and labels have been localized.
  await page.locator('#pin-post').waitFor({ state: 'attached' });
  assert.equal((await page.locator('html').getAttribute('lang')).split('-')[0], lang);
  assert.equal(await page.locator('button[data-lang="' + lang + '"]').getAttribute('aria-pressed'), 'true');
  const expected = {
    inselpfad: 'inselpfad', piratenjagd: 'piratenjagd', wuestenbogen: 'wuestenbogen',
    dosenkai: 'dosenkai', aussenriff: 'aussenriff', 'aussenriff-bruecke': 'aussenriff',
    trex: 'trex', bogen: 'bogen', 'klassischer-game-hub': 'klassischer-game-hub', bojen: 'das-wehr/'
  };
  for (const [id, file] of Object.entries(expected)) {
    const link = page.locator('#freispiel a[data-free-game="' + id + '"]');
    assert.equal(await link.count(), 1, id);
    assert(await link.isVisible(), 'Available before any expedition win: ' + id);
    const url = new URL(await link.getAttribute('href'), page.url());
    assert.equal(url.origin, preview.origin);
    assert.equal(url.pathname.replace(/\.html$/, ''), '/' + file);
    assert.equal(url.searchParams.get('lang'), lang, 'Freispiel link ' + id + ' on ' + page.url());
    assert.equal(url.searchParams.has('expedition'), false);
  }
  assert.equal(new URL(await page.locator('[data-free-game="aussenriff-bruecke"]').getAttribute('href'), page.url()).searchParams.get('route'), 'bridge');
  for (const [pin, port] of [['bow','hafen-bogen'], ['dock','hafen-dosenkai'], ['pirate','hafen-piraten'], ['post','hafen-post'], ['reef','freispiel-riff'], ['island','hafen-insel']]) {
    const link = page.locator('#pin-' + pin);
    assert.equal(await link.getAttribute('href'), '#' + port);
    await link.click();
    assert.equal(new URL(page.url()).hash, '#' + port);
    assert(await page.locator('#' + port).isVisible());
  }
  await page.locator('#bogen-probe summary').click();
  const aim = page.locator('#trial-aim');
  await aim.focus();
  await aim.press('ArrowLeft');
  await page.locator('#trial-shoot').click();
  const bow = { de: 'Volltreffer', en: 'Bullseye', zh: '正中靶心' };
  assert((await page.locator('#bow-result').innerText()).includes(bow[lang]));
  await page.locator('#dino-probe summary').click();
  await page.locator('[data-trial-net="3"]').click();
  const dino = { de: 'Gefangen auf Feld 3', en: 'Caught in lane 3', zh: '第 3 格' };
  assert((await page.locator('#dino-result').innerText()).includes(dino[lang]));
  if (lang === 'de' && new URL(homepage).pathname === '/') {
    // Open the original URL with progress from both supported stores in this isolated test browser.
    await page.evaluate(() => {
      localStorage.setItem('ttk-seekarte-v1.post', '1');
      sessionStorage.setItem('ttk-seekarte-v1.dock', '1');
    });
    const direct = await page.goto(new URL('/seekarte.html?lang=de#station-reef', preview).href);
    assert.equal(direct.status(), 200);
    assert.equal(new URL(page.url()).hash, '#station-reef');
    await page.locator('#station-reef[data-state="ready"]').waitFor();
    assert.deepEqual(await page.evaluate(() => window.TTKSeaMap.getProgress()), ['post','dock']);
    await page.goto(new URL('/?lang=en#home-chart-name', preview).href, { waitUntil: 'commit' });
    await page.waitForURL(url => /^\/seekarte(?:\.html)?$/.test(url.pathname)
      && url.hash === '#freispiel' && url.searchParams.get('lang') === 'en');
    await page.locator('#pin-post').waitFor({ state:'attached' });
    assert.deepEqual(await page.evaluate(() => window.TTKSeaMap.getProgress()), ['post','dock']);
    console.log('Sea chart in Classics, old .html link, former homepage bookmark and saved route verified on', preview.origin);
    // These bookmarks predate the chart. The redirect alias must still lead to a playable page.
    for (const [path, marker] of [['/bogen', '#gameCanvas'], ['/trex', '#netType'], ['/wuestenbogen', '#gameCanvas'],
      ['/piratenjagd', '#game'], ['/inselpfad', '#board'], ['/dino', '#game'],
      ['/klassischer-game-hub', '#card-bogen'], ['/das-wehr/', '#buoy-board']]) {
      const response = await page.goto(new URL(path, preview).href, { waitUntil: 'domcontentloaded' });
      assert.equal(response.status(), 200, path);
      await page.locator(marker).waitFor({ state: 'attached' });
    }
  }
  await page.goto(homepage, {waitUntil:'domcontentloaded'});
}

async function screenshotHomepage(page, lang) {
  const dir = process.env.HOMEPAGE_SCREENSHOTS;
  if (!dir) return;
  await mkdir(dir, { recursive: true });
  const suffix = lang + '-' + page.viewportSize().width + '.png';
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.screenshot({ path: join(dir, 'homepage-' + suffix), animations: 'disabled' });
  for (const [name, selector] of [['intro', '.intro'], ['comics', '#comics']]) {
    await page.locator(selector).screenshot({ path: join(dir, name + '-' + suffix), animations: 'disabled' });
  }
}

async function checkHomepageArt(page, lang, source) {
  const original = page.viewportSize();
  const widths = new Set([original.width, 390, 1440]);
  if (source === 'homepage' && lang === 'de') widths.add(320);
  const hero = page.locator('.intro img.intro-art');
  const island = page.locator('#dino-insel .island-photo img');
  const comic = page.locator('#comics .comic-scene img[alt]');
  const scene = page.locator('#comics .comic-scene');
  const description = await comic.getAttribute('alt');
  const language = {
    de: /Planke|Pirat|Schiff|Meer|Seeungeheuer|Welle|Seil|Junge|Deck|Mütze|Kapitän|springt/i,
    en: /plank|pirate|ship|sea|wave|rope|boy|deck|captain|jump/i,
    zh: /\p{Script=Han}/u,
  };
  assert.ok(description && description.trim().length >= 6, 'Sam’s artwork needs a descriptive alternative');
  assert.match(description, language[lang], 'Comic description in ' + lang);
  for (const width of widths) {
    await page.setViewportSize({ width, height: original.height });
    const name = await page.locator('.mast .brand-name').boundingBox();
    const motto = await page.locator('.mast .brand-motto').boundingBox();
    const preferences = await page.locator('.mast .header-preferences').boundingBox();
    assert.ok(name && motto && preferences && motto.y >= name.y + name.height - 1 &&
      motto.x >= 0 && motto.x + motto.width <= preferences.x + 1,
      'Brand motto must fit below the name and beside the controls at ' + width + 'px');
    for (const [image, expected] of [
      [hero, /^\/wilson-lernlabor\/assets\/machine-studio\.webp$/],
      [island, /^\/assets\/dino-insel-v53-spielwelt\.webp$/],
      [comic, /^\/assets\/sam-piet-planke-(540|900)\.webp$/],
    ]) {
      await image.scrollIntoViewIfNeeded();
      assert.ok(await image.isVisible(), 'Artwork must be visible at ' + width + 'px');
      const path = await image.evaluate(async element => {
        await element.decode();
        if (!element.naturalWidth || !element.naturalHeight) throw new Error('Artwork did not decode');
        return new URL(element.currentSrc).pathname;
      });
      assert.match(path, expected);
    }
    const [picture, frame] = await Promise.all([comic.boundingBox(), scene.boundingBox()]);
    assert.ok(frame.width > 0 && frame.height > 0);
    assert.equal(await comic.evaluate(el => getComputedStyle(el).objectFit), 'cover');
    assert.ok(picture.x <= frame.x + 3 && picture.y <= frame.y + 3
      && picture.x + picture.width >= frame.x + frame.width - 3
      && picture.y + picture.height >= frame.y + frame.height - 3, 'Comic image should fill its frame at ' + width + 'px');
    const [labArea, islandArea] = await Promise.all(['.intro','#dino-insel'].map(selector=>page.locator(selector).boundingBox()));
    assert.ok(islandArea.y >= labArea.y + labArea.height - 1, 'The playable island follows the lab at ' + width + 'px');
    for (const selector of ['.intro .lab-launch', '#dino-insel .island-play']) {
      const button = await page.locator(selector).boundingBox();
      assert.ok(button && button.width > 0 && button.height >= 44 &&
        button.x >= -1 && button.x + button.width <= width + 1, 'Primary action usable at ' + width + 'px: ' + selector);
    }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Horizontal overflow at ' + width);
  }
  await page.setViewportSize(original);
  console.log('Verified lab machine, playable island and full-frame comic with localized description at ' + [...widths].join('/') + 'px (' + lang + ')');
}

async function checkAppearance(page, lang) {
  const name = { de: 'Farbschema', en: 'Colour scheme', zh: '外观模式' }[lang];
  const picker = page.getByRole('combobox', { name, exact: true });
  const expectScheme = scheme => page.waitForFunction(
    expected => getComputedStyle(document.documentElement).colorScheme === expected, scheme);
  assert.equal(await picker.inputValue(), 'system');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expectScheme('dark');
  await picker.selectOption('light');
  await expectScheme('light');
  await page.reload({ waitUntil: 'domcontentloaded' });
  assert.equal(await picker.inputValue(), 'light');
  await expectScheme('light');
  await picker.selectOption('dark');
  await page.emulateMedia({ colorScheme: 'light' });
  await expectScheme('dark');
  await picker.selectOption('system');
  await expectScheme('light');
  assert.equal(await page.evaluate(() => localStorage.getItem('ttk-home-theme')), null);
  await page.emulateMedia({ colorScheme: null });
}

async function checkReleasePage(page, lang, source) {
  await checkAppearance(page, lang);
  assert.equal(await page.locator('meta[name="ttk-release"]').getAttribute('content'), release);
  const robots = await page.locator('meta[name="robots"]').getAttribute('content');
  assert.equal(robots.split(/[,\s]+/).includes('noindex'), source === 'homepage-preview');
  assert.equal(await page.locator('html').getAttribute('lang'), lang === 'zh' ? 'zh-CN' : lang);
  const headline = {
    de: ['Zwei Könige.', 'Viele Welten.'],
    en: ['Two kings.', 'Many worlds.'],
    zh: ['两位国王，', '万千世界。'],
  };
  assert.equal(await page.locator('h1').count(), 1);
  const lines = page.locator('main h1 > [data-copy]');
  assert.equal(await lines.count(), 2);
  for (const [index, expected] of headline[lang].entries()) {
    assert.ok(await lines.nth(index).isVisible());
    assert.equal((await lines.nth(index).textContent()).trim(), expected);
  }
  const brandMotto = page.locator('.mast .brand .brand-motto');
  assert.equal(await brandMotto.innerText(), 'Nobody builds a kingdom alone.');
  assert.equal(await brandMotto.getAttribute('lang'), 'en');
  const brand = page.locator('.brand img');
  assert.ok(await brand.isVisible());
  const logo = new URL(await brand.evaluate(async img => { await img.decode(); return img.currentSrc; }));
  assert.equal(logo.origin, preview.origin);
  assert.equal(logo.pathname, '/two-kings.svg');

  const categories = new Set(['languages', 'pc', 'molding', 'music', 'games', 'dev', 'ai', 'lounge', 'kitchen']);
  const cookbook = page.locator('.kitchen-launch');
  assert.ok(await cookbook.isVisible());
  const kitchenUrl = new URL(await cookbook.getAttribute('href'), page.url());
  assert.equal(kitchenUrl.origin, preview.origin);
  assert.equal(kitchenUrl.pathname, '/emmas-kueche/');
  assert.equal(kitchenUrl.searchParams.get('lang'), lang);
  const entry = page.locator('#navigation .forum-entry');
  const topics = page.locator('#forum-topics a');
  assert.equal(await entry.count(), 1);
  assert.equal(await topics.count(), categories.size);
  for (const link of [entry, ...await topics.all()]) {
    assert.ok(await link.isVisible());
    const url = new URL(await link.getAttribute('href'), page.url());
    assert.equal(url.origin, preview.origin);
    assert.equal(url.pathname, '/forum/');
    assert.deepEqual(url.searchParams.getAll('lang'), [lang]);
    const keys = url.searchParams.getAll('category');
    if (link === entry) assert.equal(keys.length, 0);
    else {
      assert.equal(keys.length, 1);
      assert.ok(categories.delete(keys[0]), 'Unknown or duplicate forum category: ' + keys[0]);
    }
  }
  assert.equal(categories.size, 0, 'Every forum category has a link');
  console.log('Double crown, headline and all nine forum links verified:', source, lang);
  const names = {
    de: ['Sams Comic-Werkstatt', 'JARVIS PC-Werkstatt', 'Prototyp'],
    en: ['Sam’s Comic Workshop', 'JARVIS PC Workshop', 'Prototype'],
    zh: ['Sam 的漫画工坊', 'JARVIS 电脑工坊', '原型'],
  };
  for (const [selector, label] of [['#comics-title', 0], ['#pc-title', 1], ['#werkstatt [data-copy="prototype"]', 2]]) {
    assert.equal((await page.locator(selector).first().innerText()).trim(), names[lang][label]);
  }
  for (const [selector, path] of [['#comics [data-copy="comicArchive"]', '/comics'], ['#comics [data-copy="artGallery"]', '/comic-artworks'], ['#comics .project-link', '/comic'], ['#werkstatt [data-copy="pcOpen"]', '/werkstatt']]) {
    const link = new URL(await page.locator(selector).getAttribute('href'), page.url());
    assert.equal(link.origin, preview.origin);
    assert.equal(link.pathname.replace(/\.html$/, ''), path);
    assert.equal(link.searchParams.get('from'), source);
    assert.equal(link.searchParams.get('lang'), lang);
  }
  for (const [selector, hash] of [['[data-wall-word="privacy"]', lang === 'de' ? '#spuren' : '#spuren-' + lang],
    ['footer [data-copy="privacy"]', ''], ['footer [data-copy="imprint"]', '']]) {
    const link = new URL(await page.locator(selector).getAttribute('href'), page.url());
    const path = selector.includes('imprint') ? 'impressum' : 'datenschutz';
    assert.equal(link.origin, preview.origin);
    assert.equal(link.pathname.replace(/\.html$/, ''), '/' + path);
    assert.equal(link.hash, hash);
    if (hash) {
      const info = await page.request.get(link.href);
      assert.equal(info.status(), 200);
      assert((await info.text()).includes('id="' + hash.slice(1) + '"'), link.href);
    }
  }
  const namesOfFeatures = {
    de:['Wilsons Lernlabor','Lernlabor starten','Samis Dino-Insel','Insel spielen',/Spritzgießmaschine/i],
    en:['Wilson’s Learning Lab','Launch the lab','Sami’s Dino Island','Play Dino Island',/injection moulding machine/i],
    zh:['Wilson 的学习实验室','进入学习实验室','Sami 的恐龙岛','开始游戏',/注塑机/u],
  };
  const [labTitle, labAction, islandTitle, islandAction, machineDescription] = namesOfFeatures[lang];
  assert.equal(await page.locator('main > .intro + #dino-insel + .section-layout').count(),1,
    'The lab leads into the playable Dino Island, followed by the project directory');
  assert.equal((await page.locator('.intro .mission-kicker').textContent()).trim(), labTitle);
  assert.equal(await page.locator('#dino-insel h2').innerText(), islandTitle);
  assert.match(await page.locator('.intro img.intro-art').getAttribute('alt'), machineDescription);
  const primaryLinks = [
    ['.intro .lab-launch', labAction, '/wilson-lernlabor/'],
    ['#dino-insel .island-play', islandAction, '/das-wehr/'],
  ];
  for (const [selector,label,path] of primaryLinks) {
    const link=page.locator(selector);
    assert.equal(await link.count(),1,selector);
    assert.equal(await link.innerText(),label);
    const target=new URL(await link.getAttribute('href'), page.url());
    assert.equal(target.origin,preview.origin);
    assert.equal(target.pathname,path);
    assert.equal(target.searchParams.get('lang'),lang);
  }
  assert.equal(await page.locator('.intro .island-jump').getAttribute('href'),'#dino-insel');
  assert.equal(await page.locator('#dino-insel .film-jump').getAttribute('href'),'#wehr');
  if (source === 'homepage') {
    const music = page.locator('#musik');
    const launch = music.locator('.music-launch');
    assert.equal(await launch.innerText(), {de:'Single anhören',en:'Listen to the single',zh:'收听单曲'}[lang]);
    const archiveLink = new URL(await music.locator('.music-archive').getAttribute('href'), page.url());
    assert.equal(archiveLink.pathname, '/music/');
    assert.equal(archiveLink.searchParams.get('lang'), lang);
    assert.equal(archiveLink.searchParams.get('collection'), 'archive');
    for (const selector of ['#navigation [data-copy="musicNav"]','#musik .music-launch','#musik .music-cover-link','footer [data-copy="musicNav"]']) {
      const url = new URL(await page.locator(selector).getAttribute('href'), page.url());
      assert.equal(url.origin, preview.origin);
      assert.equal(url.pathname, '/music/');
      assert.equal(url.searchParams.get('lang'), lang);
    }
    // The new masthead and board directory push the lazy-loaded artwork below
    // the initial loading distance on mobile. Reach it the same way a visitor does.
    const cover = music.locator('img');
    await cover.scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.querySelector('#musik img')?.complete, null, {timeout: 15000});
    assert.ok(await cover.evaluate(async img => { await img.decode(); return img.naturalWidth > 0; }));
    console.log('Restlicht artwork decoded:', lang);
    const player = await page.context().browser().newPage({viewport:page.viewportSize()});
    player.setDefaultTimeout(30000);
    try {
      const url = new URL(await launch.getAttribute('href'),page.url());
      const response = await player.goto(url.href,{waitUntil:'domcontentloaded'});
      assert.equal(response.status(),200);
      assert.equal(await player.locator('html').getAttribute('lang'),lang==='zh'?'zh-Hans':lang);
      await player.locator('.track').nth(2).waitFor({ state: 'visible', timeout: 15000 });
      assert.equal(await player.locator('.track').count(),9);
      assert.equal(await player.locator('.track:visible').count(),3);
      await player.locator('#archive').click();
      assert.equal(await player.locator('.track:visible').count(),6);
      await player.locator('#single').click();
      assert.equal(await player.locator('#activeTitle').innerText(),'Radio Edit');
      assert.equal(new URL(await player.locator('#homeLink').getAttribute('href'),player.url()).searchParams.get('lang'),lang);
      if(lang==='de') {
        const manifest=JSON.parse(readFileSync(join(__dirname,'../music/audio-manifest.json'),'utf8'));
        assert.equal(manifest.length,9);
        for(let i=0;i<manifest.length;i++){
          if(i===3) await player.locator('#archive').click();
          const track=player.locator('.track').nth(i);
          await track.click();
          const expected='/'+manifest[i].file;
          await player.waitForFunction(path=>{const a=document.querySelector('audio');return new URL(a.currentSrc||location.href).pathname===path && !a.paused && a.currentTime>0.15 && Number.isFinite(a.duration)},expected,{timeout:20000});
          const media=await player.locator('audio').evaluate(a=>({duration:a.duration,error:a.error?.code||null}));
          assert.equal(media.error,null);
          assert.ok(Math.abs(media.duration - [195,420,195,164.45,164.45,164.45,164.45,164.45,420][i]) < 0.25);
          const ranged=await player.request.get(new URL(expected,player.url()).href,{headers:{Range:'bytes=0-1023'},timeout:30000});
          const headers=ranged.headers();
          console.log('Restlicht media',i+1,media.duration,ranged.status(),headers['content-range']||'no content-range',headers['content-type']);
          assert.match(headers['content-type']||'',/audio\/(mpeg|mp3)|application\/octet-stream/i);
          if(ranged.status()===206) {
            assert.equal(headers['content-range'],'bytes 0-1023/'+manifest[i].bytes);
            assert.equal((await ranged.body()).length,1024);
          } else {
            assert.equal(ranged.status(),200);
            assert.equal((await ranged.body()).length,manifest[i].bytes);
          }
          await ranged.dispose();
          await player.waitForFunction(()=>{const a=document.querySelector('audio');return a.buffered.length>0&&a.buffered.end(a.buffered.length-1)>2},null,{timeout:30000});
          const target=await player.locator('audio').evaluate(a=>{
            const target=Math.min(10,a.buffered.end(a.buffered.length-1)-0.25);
            a.currentTime=target;return target;
          });
          try {
            await player.waitForFunction(t=>{const a=document.querySelector('audio');return !a.seeking&&!a.paused&&a.currentTime>=t-0.2},target,{timeout:30000});
          } catch(e) {
            console.log('Restlicht seek diagnostics',i+1,target,await player.locator('audio').evaluate(a=>({time:a.currentTime,paused:a.paused,seeking:a.seeking,ready:a.readyState,network:a.networkState,error:a.error?.code,buffered:Array.from({length:a.buffered.length},(_,n)=>[a.buffered.start(n),a.buffered.end(n)]),seekable:Array.from({length:a.seekable.length},(_,n)=>[a.seekable.start(n),a.seekable.end(n)])})));
            throw e;
          }
          await player.locator('audio').evaluate(a=>a.pause());
          assert.equal(await player.locator('audio').evaluate(a=>a.paused),true);
          console.log('Restlicht playback/seek/pause OK',i+1,target);
        }
        console.log('Restlicht: nine actual Chromium play/pause/seek checks passed.');
      }
      console.log('Restlicht homepage entry, cover, playlist and language:',lang);
    } finally {await player.close();}
  }
  const community = page.locator('#ai-community');
  const motto = {de:'Fairplay & Pioniergeist',en:'Fair Play & Pioneering Spirit',zh:'公平精神与开拓精神'};
  assert.equal((await community.locator('.values-motto').textContent()).trim(),motto[lang]);
  assert.equal(await community.locator('.community-values li').count(),5);
  assert.equal(await page.locator('.community-room, #community-spaces').count(),0);
  assert.equal(await page.locator('#navigation .community-invite').getAttribute('href'),'#leitbild');
  assert.equal(await page.locator('#leitbild').count(),1);
  assert.equal(await page.locator('#grusswand').count(),1);
  assert.equal(await page.locator('#mitgestalten').count(),1);
  await checkHomepageArt(page, lang, source);
  assert.ok(await page.locator('#lernen img').first().evaluate(async img => {
    await img.decode();
    return img.naturalWidth > 0;
  }));
  const [catalogue, sidebar] = await Promise.all([page.locator('.section-layout .catalogue').boundingBox(), page.locator('aside.rail').boundingBox()]);
  assert(page.viewportSize().width >= 1088 ? sidebar.x >= catalogue.x + catalogue.width - 1 : sidebar.y >= catalogue.y + catalogue.height - 1,
    'Guestbook must sit beside desktop content and below mobile content');
  const focus = page.locator('#lernen .project-link');
  await page.keyboard.press('Tab');
  await focus.focus();
  assert(await focus.evaluate(el => el === document.activeElement && getComputedStyle(el).outlineStyle !== 'none'),
    'Wilson card needs a visible keyboard focus');
  const panel = page.locator('#stats-panel');
  if (!await panel.getAttribute('data-start') || !await panel.getAttribute('data-day') || await panel.getAttribute('data-views') === null) {
    assert(await panel.isHidden(), 'Hide the counter when measurements are missing');
  }
}

async function checkIdeaArchive(browser) {
  const page = await newContentPage(browser, { viewport: { width: 360, height: 800 } });
  try {
    await page.goto(new URL('/archiv/?lang=de', preview).href);
    const results = page.locator('#cards .card:visible');
    assert(await results.count() >= 11);
    const icon = path => page.locator('#cards a[href*="' + path + '"] svg.thumb').innerHTML();
    assert.notEqual(await icon('seekarte'), await icon('preisradar'), 'Map and price history have distinct icons');
    await page.locator('#search').fill('Think Tank');
    assert.equal(await results.count(), 1);
    await results.click();
    // The German fallback markup can appear before the deferred script
    // localises the links and attaches the language switcher.
    await page.waitForURL(url => url.pathname === '/archiv/ideen/', { waitUntil: 'domcontentloaded' });
    await page.locator('#theme[title]').waitFor();
    assert.equal(new URL(page.url()).pathname, '/archiv/ideen/');
    assert.equal(await page.locator('#community-spaces article').count(), 5);
    assert.equal(await page.locator('form').count(), 0);
    for (const [lang, title] of [['de','AI Lounge'], ['en','AI Lounge'], ['zh','AI 交流厅']]) {
      await page.locator('#lang').selectOption(lang);
      assert.equal(await page.locator('#ai-lounge h2').innerText(),title);
      assert.equal(new URL(page.url()).searchParams.get('lang'),lang);
      const wall = new URL(await page.locator('#ai-lounge a').getAttribute('href'), page.url());
      assert.equal(wall.pathname, '/');
      assert.equal(wall.hash, '#grusswand');
      assert.equal(wall.searchParams.get('lang'),lang);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    await page.locator('#chillout-zone summary').click();
    assert(await page.locator('#chillout-zone details p').isVisible());
    await page.locator('footer a').first().click();
    await page.waitForURL(url => url.pathname === '/archiv/' && url.hash === '#ideas');
    await page.locator('#cards a[data-topic="ideas"]').waitFor();
    assert.equal(new URL(page.url()).hash, '#ideas');
    assert.equal(await results.count(), 1);
    await page.locator('[data-filter=pc]').click();
    assert(await results.count() >= 5);
    assert(await page.locator('#cards a[href*="preisradar"]').isVisible());
    const rooms = ['community-spaces','ai-lounge','ai-think-tank','chillout-zone','ai-social-network','library-of-intelligence'];
    for (const [i,id] of rooms.entries()) {
      const source = mode === 'preview' && i % 2 ? '/homepage-preview' : '/';
      const lang = games[i % 3][0];
      await page.goto(new URL(source+'?lang='+lang+'#'+id, preview).href, { waitUntil: 'commit' });
      await page.waitForURL(url => url.pathname === '/archiv/ideen/' && url.hash === '#'+id && url.searchParams.get('lang') === lang);
      assert(await page.locator('#'+id).isVisible());
    }
    console.log('Ideas archive, search, archive filters and former bookmarks verified');
  } finally { await page.close(); }
}

async function checkFormerBookmarks(browser) {
  const page = await newContentPage(browser);
  try {
    for (const [hash, section] of [['arbeiten', '#projekte'], ['pc', '#werkstatt'], ['wilson-card-name', '#lernen']]) {
      await page.goto(new URL('/?lang=zh#' + hash, preview).href);
      assert(await page.locator(section + ' #' + hash).isVisible(), 'Legacy bookmark #' + hash);
    }
    for (const hash of ['budget', 'compare', 'parts']) {
      await page.goto(new URL('/?lang=zh#' + hash, preview).href, { waitUntil: 'commit' });
      await page.waitForURL(url => /^\/klassische-startseite(?:\.html)?$/.test(url.pathname)
        && url.hash === '#' + hash && url.searchParams.get('lang') === 'zh');
      await page.locator('#' + hash).waitFor();
    }
  } finally {
    await page.close();
  }
}

function decodeProtectedEmail(hex) {
  assert.match(hex, /^(?:[0-9a-f]{2}){2,}$/i, 'Invalid Cloudflare email payload');
  const bytes = Buffer.from(hex, 'hex');
  const key = bytes[0];
  const address = bytes.subarray(1).map(byte => byte ^ key).toString('utf8');
  assert.match(address, /^[^@\s<>"\uFFFD]+@[^@\s<>"\uFFFD]+$/, 'Invalid protected email address');
  return address;
}

function mainMarkup(html) {
  const main = html.match(/<main\b[^>]*>[\s\S]*?<\/main>/i)?.[0];
  assert.ok(main, 'Missing main element');
  // Cloudflare wraps plain address text and rewrites mailto targets in production.
  // Decode only those transformations so the comparison still checks the recipient.
  return main.replaceAll('\r\n', '\n')
    .replace(/<a href="\/cdn-cgi\/l\/email-protection" class="__cf_email__" data-cfemail="([0-9a-f]+)">\[email&#160;protected\]<\/a>/gi,
      (_, hex) => decodeProtectedEmail(hex))
    .replace(/(<a\b[^>]*?\shref=")\/cdn-cgi\/l\/email-protection#([0-9a-f]+)"/gi,
      (_, prefix, hex) => prefix + 'mailto:' + decodeProtectedEmail(hex) + '"');
}

function scriptSources(html) {
  return [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/gi)].map(match => match[1])
    .filter(src => ['homepage-preview.js', 'homepage-theme.js', 'spiele-texte.js', 'guest-freigaben.js', 'guest-wall.js', 'public-wall.js'].includes(new URL(src, preview).pathname.slice(1)));
}

// Pages can briefly serve different homepage versions for each cached language URL.
async function awaitRelease(browser) {
  const main = mainMarkup(rootHTML);
  const sources = scriptSources(rootHTML);
  for (const required of ['/guest-freigaben.js', '/guest-wall.js', '/homepage-preview.js', '/homepage-theme.js', '/public-wall.js']) {
    assert(sources.some(src => new URL(src, preview).pathname === required), required);
  }
  const scripts = sources.map(src => {
    const url = new URL(src, preview);
    return { url, content: readFileSync(join(__dirname, '..', url.pathname.slice(1)), 'utf8').replaceAll('\r\n', '\n') };
  });
  const page = await browser.newPage();
  async function delivered(url) {
    const response = await page.request.get(url.href, { timeout: 10000 });
    assert.equal(response.status(), 200, url.href);
    assert.equal(response.url(), url.href);
    return (await response.text()).replaceAll('\r\n', '\n');
  }
  try {
    for (let attempt = 1; attempt <= 18; attempt++) {
      try {
        const languageQueries = games.map(([lang]) => '?lang=' + lang);
        for (const query of ['', ...languageQueries, ...languageQueries.map(value => value + '&section=werkstatt')]) {
          const url = new URL('/' + query, preview);
          const html = await delivered(url);
          assert.ok(html.includes('id="feedback-note"') && html.includes('src="feedback-ideen.js"'),
            'Waiting for the feedback form on ' + url.href);
          assert.ok(html.includes('id="guest-form"') && html.includes('id="gastgruesse"'),
            'Waiting for the moderated guest form and public list on ' + url.href);
          assert.ok(mainMarkup(html) === main, 'Waiting for current homepage markup on ' + url.href);
          assert.deepEqual(scriptSources(html), sources, 'Waiting for current translation script URLs on ' + url.href);
        }
        for (const { url, content } of scripts) {
          assert.ok(await delivered(url) === content, 'Waiting for the committed script contents on ' + url.href);
        }
        return;
      } catch (error) {
        if (attempt === 18) throw error;
        console.log('Release attempt ' + attempt + '/18:', error.message);
        await delay(10000);
      }
    }
  } finally {
    await page.close();
  }
}

async function testMissingGameTranslation(browser) {
  const page = await newContentPage(browser);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  let intercepted = false;
  try {
    await page.route(url => url.pathname === '/homepage-preview.js', async route => {
      const response = await route.fetch();
      const original = await response.text();
      const body = original.replace(/\bislandLaunch\s*:/, 'missingTranslationForTest:');
      intercepted = body !== original;
      await route.fulfill({ response, body });
    });
    await page.goto(new URL('/?lang=zh', preview).href, { waitUntil: 'domcontentloaded' });
    assert.ok(intercepted, 'Exercise a missing island-link translation');
    for (const [lang] of [games[2], games[1], games[0]]) {
      await page.locator('button[data-lang="' + lang + '"]').click();
      await checkWilson(page, lang, true, 'homepage');
      assert.equal(new URL(page.url()).searchParams.get('lang'), lang);
      const island = page.locator('#dino-insel [data-copy="islandLaunch"]');
      const target = new URL(await island.getAttribute('href'), page.url());
      assert.equal(target.searchParams.get('lang'), lang);
      assert((await island.innerText()).trim(), 'Fallback island link must be readable');
    }
    assert.deepEqual(errors, [], 'A missing game translation must leave the rest of the homepage interactive');
  } finally {
    await page.close();
  }
}

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME });
  try {
    if (mode === 'local-games') {
      await testStudy(browser);
      await testMissingGameTranslation(browser);
      const page = await newContentPage(browser, { viewport: {width:390, height:844} });
      for (const [lang] of games) {
        await page.goto(new URL('/?lang=' + lang, preview).href);
        await testCollection(page, lang);
      }
      await page.close();
      console.log('Game collection, both trials and old bookmarks verified on loopback.');
      return;
    }
    if (mode === 'before') {
      const page = await newContentPage(browser);
      const response = await page.goto(new URL('/?lang=de', preview).href, { waitUntil: 'domcontentloaded' });
      assert.equal(response.status(), 200);
      assert.equal(new URL(page.url()).origin, preview.origin);
      const redesigned = await page.locator('meta[name="ttk-release"]').count() > 0;
      // A pre-merge baseline may still have the former published German project name.
      const label = redesigned ? wilsonLabels.de : /Wilsons (?:Deutsch-Lernecke|Lernecke)/;
      await checkWilson(page, 'de', redesigned, undefined, label);
      console.log('Public homepage before merge:', page.url(), redesigned ? 'redesigned homepage' : 'classic homepage', await page.title());
      return;
    }
    if (mode === 'published') await awaitRelease(browser);
    const routes = [['/', 'homepage']];
    if (mode === 'preview') routes.push(['/homepage-preview', 'homepage-preview'], ['/klassische-startseite', 'klassische-startseite']);
    for (const [path, source] of routes) {
      for (const [lang, bow, pirate] of games) {
        const page = await newContentPage(browser, { viewport: { width: lang === 'en' ? 1440 : 390, height: 844 } });
        const url = new URL(path, preview);
        url.searchParams.set('lang', lang);
        const response = await page.goto(url.href, { waitUntil: 'domcontentloaded' });
        assert.equal(response.status(), 200, url.href);
        assert.equal(new URL(page.url()).origin, preview.origin);
        const redesigned = source !== 'klassische-startseite';
        await checkWilson(page, lang, redesigned, source);
        if (redesigned) await checkReleasePage(page, lang, source);
        if (source === 'homepage') await screenshotHomepage(page, lang);
        const section = page.locator('#spiele');
        if (redesigned) {
          assert.equal(await page.locator('a[href*="seekarte"], .home-chart, [data-copy^="seaMap"], img[src*="fahrrinne"]').count(), 0);
          assert.equal(await page.locator('#arbeiten > li').count(), 3);
          assert(await section.locator('#wehr .wehr-play').isVisible());
          assert.equal(await section.locator('a[href*="wuestenbogen"], a[href*="piratenjagd"], a[href*="inselpfad"], #bogen-probe, #dino-probe').count(), 0);
        } else {
          for (const [label, file] of [[bow, 'wuestenbogen'], [pirate, 'piratenjagd']]) {
            const link = section.locator('.playable-games').getByRole('link', { name: label, exact: true });
            await link.waitFor();
            const target = new URL(await link.getAttribute('href'), page.url());
            assert.equal(target.origin, preview.origin);
            assert.match(target.pathname, new RegExp('/' + file + '(?:\\.html)?$'));
            assert.equal(target.searchParams.get('from'), source);
            assert.equal(target.searchParams.get('lang'), lang);
            const img = link.locator('img');
            await img.scrollIntoViewIfNeeded();
            assert.equal(new URL(await img.getAttribute('src'), page.url()).pathname, '/game-assets/thumbs/' + file + '.webp');
            assert.ok(await img.evaluate(async element => {
              await element.decode();
              return element.naturalWidth > 0 && element.naturalHeight > 0;
            }));
          }
        }
        const island = page.locator('#wehr');
        const playIsland = island.getByRole('link', { name: { de: 'Jetzt spielen', en: 'Play now', zh: '开始游戏' }[lang], exact: true });
        const islandURL = new URL(await playIsland.getAttribute('href'), page.url());
        assert.equal(islandURL.origin, preview.origin);
        assert.equal(islandURL.pathname, '/das-wehr/');
        assert.equal(islandURL.searchParams.get('lang'), lang);
        assert.match(await island.innerText(), /V53/);
        assert.equal(await island.locator('video').getAttribute('preload'), 'none');
        if (source === 'homepage') {
          if (lang === 'de') {
            const dimensions = await island.locator('video').evaluate(async video => {
              video.muted = true;
              let timeout;
              try {
                const playing = async () => {
                  await video.play();
                  await new Promise(resolve => video.requestVideoFrameCallback(resolve));
                  return [video.videoWidth, video.videoHeight];
                };
                return await Promise.race([
                  playing(),
                  new Promise((_, reject) => { timeout = setTimeout(() => reject(Error('The homepage trailer did not play')), 20000); })
                ]);
              } finally {
                clearTimeout(timeout);
                video.pause();
              }
            });
            assert.deepEqual(dimensions, [1280, 720], 'the trailer plays its 720p film on the homepage');
          }
          if (lang === 'de') {
            await testPublicWall(page);
            if (mode === 'preview') {
              await testTraces(page);
              await testCounter(page);
            }
          }
        }
        if (redesigned) await testCollection(page, lang);
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), url.href);
        console.log('HTTP 200; localized Wilson and games entries, prototype and layout verified:', url.href);
        if (mode === 'preview' && source === 'homepage') await testWorkshop(page, lang);
        await page.close();
      }
    }
    await require('./test-fundstuecke-browser.cjs')(browser, preview);
    await require('./test-entwicklungsideen.cjs')(browser, preview);
    await require('./test-gastgruesse.cjs')(browser, preview);
    await checkFormerBookmarks(browser);
    await checkIdeaArchive(browser);
    await require('./test-share-card.cjs')(browser, preview, '/');
    if (mode === 'preview') {
      await testMissingGameTranslation(browser);
      await testStudy(browser);
      await require('./test-share-card.cjs')(browser, preview, '/homepage-preview');
    }
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });

