const assert = require('node:assert/strict');
const path = require('node:path');
const {setTimeout: delay} = require('node:timers/promises');
const {chromium, webkit} = require('playwright-core');

const live = process.argv.includes('--live');
const engine = process.argv.includes('--webkit') ? webkit : chromium;
const site = live ? 'https://thetwokings.de' : 'https://kitchen.test';
const root = site + '/emmas-kueche/?lang=de';
const id = '1ca5806a-145f-49d5-86aa-8ee8ea945e29';
const sample = {id, title:'<img src=x> Apfelsalat', text:'Zutaten\n<em>Ein Apfel</em>', language:'de'};
const dishes = {
  baggers: {steps:6, scenes:[4,6,6], ingredients:10, grams:1500, firstUsed:6},
  spaghetti: {steps:6, scenes:[2,3,5], ingredients:9, grams:400, firstUsed:2},
  rinderbraten: {steps:10, scenes:[4,7,9], ingredients:13, grams:3920, firstUsed:1}
};
const bfr = 'https://www.bfr.bund.de/fragen-und-antworten/thema/lebensmittelinfektionen-im-privathaushalt-quellen-erkennen-risiken-vermeiden/';
const galleryAsset = /^\/emmas-kueche\/weihnachten\/[a-z-]+\.webp$/;
const galleryRequests = new WeakMap();
const panAsset = /^\/emmas-kueche\/feiertag\/[a-z-]+\.webp$/;

// Keep safety information in the recipe itself, including the print and cooking views.
// Verify the source locally without following the external link.
async function checkSafety(scope, step) {
  const source = scope.locator('a.bfr-source');
  assert.equal(await source.count(), 1, 'Expected one BfR source in step ' + step);
  assert.ok(await source.isVisible());
  assert.equal(await source.getAttribute('href'), bfr);
  assert.ok((await source.innerText()).trim());
  const instruction = scope.locator(':scope > p, #step-text');
  assert.ok(await instruction.isVisible());
  assert.match(await instruction.innerText(),step === 5 ? /(?:^|\D)7\s*°C/ : /(?:^|\D)70\s*°C/);
}

async function checkRoast(page) {
  for (const step of [5,6]) await checkSafety(page.locator('.method li').nth(step-1),step);
}

async function prepare(page) {
  const requests = [];
  galleryRequests.set(page,requests);
  page.on('request',req => {
    const file = new URL(req.url()).pathname;
    if (galleryAsset.test(file) || file === '/emmas-kueche/roast-gallery.js') requests.push(file);
  });
  await page.addInitScript(() => { sessionStorage.setItem('ttk.music.autostart','off'); });
  await page.emulateMedia({reducedMotion:'reduce'});
  page.setDefaultTimeout(7500);
  await page.route('**/*', async route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin !== site || req.method() !== 'GET') return route.abort();
    if (live) return route.continue();
    if (url.pathname === '/api/forum') {
      assert.equal(url.searchParams.get('category'), 'kitchen');
      return route.fulfill({json:{available:true,category:'kitchen',threads:[sample]}});
    }
    const asset = url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname;
    if (!galleryAsset.test(asset) && !panAsset.test(asset) && !/^\/(emmas-kueche\/[a-z.-]+|assets\/kings\/[\w.-]+|two-kings.svg|crown.svg)$/.test(asset))
      return route.fulfill({status:404,body:''});
    return route.fulfill({path:path.join(__dirname,'..',asset)});
  });
}

async function fits(page) {
  const size = await page.evaluate(() => [document.documentElement.scrollWidth,innerWidth]);
  assert.ok(size[0] <= size[1]+1,'Overflow at ' + size);
}

async function checkPhoto(img, dish) {
  await img.scrollIntoViewIfNeeded();
  await img.waitFor();
  const {src, width, alt} = await img.evaluate(async el => {
    await el.decode();
    return {src:el.currentSrc, width:el.naturalWidth, alt:el.alt.trim()};
  });
  const url = new URL(src);
  assert.equal(url.origin, site);
  assert.ok(alt, 'Describe the dish or technique');
  if (dish) {
    assert.equal(url.pathname, '/emmas-kueche/' + dish + '.webp');
    assert.equal(width, 1080);
  } else {
    assert.match(url.pathname, /^\/emmas-kueche\/[a-z-]+\.webp$/);
  }
  return {path:url.pathname, alt};
}

async function checkUprightTuch(button, scale=1) {
  const image = button.locator('img.scene-photo');
  const view = await image.evaluate(async el => {
    await el.decode();
    const matrix = new DOMMatrixReadOnly(getComputedStyle(el).transform);
    const frame = el.parentElement.getBoundingClientRect();
    const photo = el.getBoundingClientRect();
    return {
      natural:[el.naturalWidth,el.naturalHeight],
      matrix:[matrix.a,matrix.b,matrix.c,matrix.d],
      frame:[frame.x,frame.y,frame.width,frame.height],
      photo:[photo.x,photo.y,photo.width,photo.height]
    };
  });
  assert.deepEqual(view.natural,[540,720],'Keep the original documentary photo');
  assert.ok(Math.abs(view.frame[2]/view.frame[3]-4/3) < .01,'Upright photo uses its complete 4:3 frame');
  for (const [i,value] of [0,-scale,scale,0].entries())
    assert.ok(Math.abs(view.matrix[i]-value) < .001,'Keep the quarter-turn when zoom changes');
  for (const dimension of [2,3])
    assert.ok(Math.abs(view.photo[dimension]-view.frame[dimension]*scale) < 1,'Photo fills the frame without stretching');
  for (const axis of [0,1])
    assert.ok(Math.abs(view.photo[axis]+view.photo[axis+2]/2-view.frame[axis]-view.frame[axis+2]/2) < 1,'Photo stays centred');
}

async function checkPhotoZoom(button, language, press) {
  const labels = {
    de:['Detail ansehen','Ganzes Bild ansehen'],
    en:['Zoom in','Show whole photo'],
    zh:['查看细节','查看完整照片']
  }[language];
  const original = await button.getAttribute('aria-label');
  assert.ok(original.endsWith(' · ' + labels[0]));
  const name = original.slice(0,-(' · ' + labels[0]).length);
  assert.ok(name.trim(),'Name the photo as well as the zoom action');
  const upright = (await button.locator('img').getAttribute('src')).endsWith('/tuch.webp');
  if (upright) await checkUprightTuch(button);
  await press(button);
  assert.equal(await button.getAttribute('aria-pressed'),'true');
  assert.equal(await button.getAttribute('aria-label'),name + ' · ' + labels[1]);
  if (upright) await checkUprightTuch(button,1.8);
  await press(button);
  assert.equal(await button.getAttribute('aria-pressed'),'false');
  assert.equal(await button.getAttribute('aria-label'),original);
  if (upright) await checkUprightTuch(button);
}

async function checkMoments(page, dish, lang, touch) {
  const steps = dishes[dish].scenes;
  const press = button => touch ? button.tap() : button.press('Enter');
  const panel = page.locator('#recipe #moments');
  const selected = panel.locator('button[data-scene][aria-pressed=true]');
  const photo = panel.locator('img.scene-photo');
  const answer = panel.locator('[role=status]');
  const scenes = new Set();
  const cover = await checkPhoto(page.locator('#recipe .lead img.plate'),dish);
  assert.equal(await panel.locator('button[data-scene]').count(),3);
  for (const [i, step] of steps.entries()) {
    if (i) await press(panel.locator('button[data-scene="' + i + '"]'));
    assert.equal(await selected.getAttribute('data-scene'),String(i));
    const scene = await checkPhoto(photo);
    if (dish === 'spaghetti' && i === 1) {
      assert.match(scene.path,/tomaten-garten(-small)?\.webp$/);
      assert.equal(await photo.evaluate(el=>getComputedStyle(el).objectFit),'contain');
    }
    scenes.add(scene.path);
    await checkPhotoZoom(panel.locator('.detail'),lang,press);
    const choices = panel.locator('button[data-choice]');
    assert.equal(await choices.count(),3);
    await fits(page);

    // Visit the actual step before making a choice in the photo panel.
    await press(page.locator('#to-step'));
    await page.locator('dialog[open] #step-help').waitFor();
    assert.ok((await page.textContent('#counter')).endsWith(step + ' / ' + dishes[dish].steps));
    assert.equal(await page.textContent('#step-title'),await page.locator('.method h3').nth(step-1).textContent());
    const help = page.locator('#step-help');
    if (!await help.evaluate(el=>el.open)) await press(help.locator('summary'));
    const magnifiers = help.locator('.detail');
    const photoLabels = await magnifiers.evaluateAll(elements=>elements.map(el=>el.getAttribute('aria-label')));
    assert.equal(new Set(photoLabels).size,photoLabels.length,'Cooking photos have distinct accessible names');
    for (const magnifier of await magnifiers.all()) await checkPhotoZoom(magnifier,lang,press);
    if (!i) {
      const advice = help.locator('[role=status]').first();
      const before = await advice.isVisible() ? await advice.innerText() : '';
      await press(help.locator('button[data-choice]').first());
      await advice.waitFor();
      assert.ok((await advice.innerText()).trim());
      assert.notEqual(await advice.innerText(),before);
      assert.ok(await page.locator('dialog[open]').evaluate(el => el.scrollWidth <= el.clientWidth+1));
    }
    await press(page.locator('#close'));
    const results = new Set();
    for (const choice of [0,1,2]) {
      await press(panel.locator('button[data-choice="' + choice + '"]'));
      await answer.waitFor();
      const tip = (await answer.innerText()).trim();
      assert.ok(tip);
      results.add(tip);
    }
    assert.equal(results.size,3,'Every observation needs its own advice');
    if (i === 1) {
      const original = await answer.innerText();
      const scale = await page.locator('[data-scale][aria-pressed=true]').getAttribute('data-scale');
      await press(page.locator('[data-scale=".5"]'));
      assert.equal(await selected.getAttribute('data-scene'),'1');
      assert.ok((await answer.innerText()).trim());
      await press(page.locator('[data-lang="' + (lang === 'zh' ? 'de' : 'zh') + '"]'));
      assert.equal(await selected.getAttribute('data-scene'),'1');
      assert.notEqual(await photo.getAttribute('alt'),scene.alt);
      assert.notEqual(await page.locator('#recipe .lead img.plate').getAttribute('alt'),cover.alt);
      assert.notEqual(await answer.innerText(),original);
      await press(page.locator('[data-lang="' + lang + '"]'));
      await press(page.locator('[data-scale="' + scale + '"]'));
      assert.equal(await answer.innerText(),original);
    }
    await fits(page);
  }
  assert.equal(scenes.size,3);
  await checkSecondPass(page,dish,lang,touch);
  console.log(live ? 'PUBLIC' : 'Simulated', dish, lang, touch ? 'touch' : 'keyboard',
    'WebP cover, three scenes, advice, cooking shortcuts and state OK');
}

async function checkSecondPass(page,dish,lang,touch) {
  const press = button => touch ? button.tap() : button.press('Enter');
  await press(page.locator('#to-list'));
  assert.ok(await page.locator('#list-title').evaluate(el=>el === document.activeElement));
  assert.equal(await page.locator('.method [data-show]').count(),3);
  await press(page.locator('.method [data-show="0"]'));
  assert.ok(await page.locator('#moment-title').evaluate(el=>el === document.activeElement));
  await checkPhotoZoom(page.locator('#moments .detail'),lang,press);
  if (dish === 'spaghetti') {
    const heading = {de:'Lange Nudeln, langes Leben!',en:'Long noodles, long life!',zh:'面条长，寿命长！'}[lang];
    assert.equal(await page.locator('.method .long-life strong').innerText(),heading);
    const step = page.locator('.method li p').nth(2);
    const initial = await step.innerText();
    await press(page.locator('#moments [data-choice="1"]'));
    assert.notEqual(await step.innerText(),initial);
    await press(page.locator('#to-step'));
    await press(page.locator('#next'));
    assert.equal(await page.locator('#step-text').innerText(),await step.innerText());
    await press(page.locator('#next'));
    assert.equal(await page.locator('dialog .long-life strong').innerText(),heading);
    await press(page.locator('dialog .long-life summary'));
    assert.ok(await page.locator('dialog .long-life svg').isVisible());
    await press(page.locator('#close'));
    await press(page.locator('#moments [data-choice="0"]'));
    assert.equal(await step.innerText(),initial);
    await press(page.locator('.method [data-show="2"]'));
    await press(page.locator('#moments [data-choice="0"]'));
    for (const [scale,amount] of [['.5',2],['1',4],['2',8]]) {
      await press(page.locator('[data-scale="' + scale + '"]'));
      assert.ok((await page.locator('#moments [role=status]').innerText()).includes(String(amount)));
    }
  } else if (dish === 'baggers') {
    assert.equal(await page.locator('.method .long-life').count(),0);
    await press(page.locator('.method [data-show="1"]'));
    await press(page.locator('#to-step'));
    await press(page.locator('#pan-toggle'));
    assert.match(await page.locator('#pan-time').innerText(),/^(3:00|2:5\d)$/);
    if (!live && page.viewportSize().width === 320) {
      await page.clock.fastForward(181000);
      assert.equal(await page.locator('#pan-time').innerText(),'0:00');
      assert.match(await page.locator('#pan-message').innerText(),/Unterseite/);
      await press(page.locator('#pan-toggle'));
    }
    await press(page.locator('#pan-toggle'));
    assert.equal(await page.locator('#pan-time').innerText(),'3:00');
    await press(page.locator('#close'));
  } else {
    await checkRoast(page);
    await press(page.locator('#to-step'));
    for (const step of [5,6]) {
      await press(page.locator('#next'));
      assert.ok((await page.textContent('#counter')).endsWith(step + ' / 10'));
      await checkSafety(page.locator('dialog[open]'),step);
    }
    await press(page.locator('#close'));
  }
  await fits(page);
  console.log(live ? 'PUBLIC' : 'Simulated',dish,lang,'shortcuts, photo zoom and',
    {baggers:'pan timer OK', spaghetti:'onion guidance, long noodles and scaled water OK', rinderbraten:'cooling, reheating and BfR sources OK'}[dish]);
}

async function checkBaggers(page, scale, language) {
  const labels = {
    de:['gewogen','Originalmenge','kein Zielgewicht','feucht und krümelig','vor dem Mehl'],
    en:['measured','original batch','not a target weight','moist and crumbly','before adding flour'],
    zh:['实测','原始份量','并非目标重量','微湿松散','加面粉前']
  }[language];
  const steps = await page.locator('.method li p').allTextContents();
  for (const [i, grams] of [[3,550],[4,680]]) {
    assert.ok(steps[i].includes(labels[i]));
    assert.ok(steps[i].includes(grams + (language === 'zh' ? ' 克' : ' g')));
    for (const label of labels.slice(0,3))
      assert.ok(steps[i].includes(label),'Historical measurement is clear at recipe multiplier ' + scale);
    assert.doesNotMatch(steps[i],/\b(?:275|340|1100|1360)\s*(?:g|克)/,'Do not scale an observed weight into a target');
  }
}

async function checkGarden(page, language) {
  const story = page.locator('.garden-story');
  const harvest = story.locator('.garden-harvest img');
  const origin = story.locator('details');
  assert.equal(await story.count(),1);
  assert.equal(await origin.getAttribute('open'),null);
  assert.equal(await origin.locator('img').getAttribute('src'),null,'The optional photo must not load before opening');
  await harvest.scrollIntoViewIfNeeded();
  const result = await checkPhoto(harvest);
  assert.match(result.path,/gartenernte(-small)?\.webp$/);
  assert.equal(await harvest.getAttribute('loading'),'lazy');
  assert.equal(await harvest.getAttribute('width'),'960');
  const caption = await story.locator('figcaption').first().innerText();
  if (process.env.KITCHEN_SCREENSHOTS) {
    require('node:fs').mkdirSync(process.env.KITCHEN_SCREENSHOTS,{recursive:true});
    await story.screenshot({path:path.join(process.env.KITCHEN_SCREENSHOTS,'garden-' + language + '-' + page.viewportSize().width + '.png')});
  }
  await origin.locator('summary').click();
  await checkPhoto(origin.locator('img'));
  await page.click('[data-lang="' + (language === 'zh' ? 'de' : 'zh') + '"]');
  assert.ok(await page.locator('.garden-origin').evaluate(el=>el.open));
  assert.notEqual(await page.locator('.garden-harvest figcaption').innerText(),caption);
  await page.click('[data-lang="' + language + '"]');
  await page.click('[data-scale="2"]');
  assert.equal(await harvest.getAttribute('alt'),result.alt,'Archive photo must not imply a doubled harvest');
  await page.click('[data-scale="1"]');
  await fits(page);
  await page.emulateMedia({media:'print'});
  assert.ok(!await story.isVisible());
  await page.emulateMedia({media:'screen'});
  await origin.locator('summary').click();
  console.log('Garden originals, deferred loading, translated captions, state and print OK',language);
}

// Exercise the same public UI with GET only. Synthetic touch events test the
// gesture logic in both engines, without depending on device-specific Touch APIs.
async function checkDayAfter(page, dish, language) {
  const panel = page.locator('details#rinderbraten-day-after');
  if (dish !== 'rinderbraten') {
    assert.equal(await panel.count(), 0);
    return;
  }
  const header = panel.locator('summary');
  const body = panel.locator('.pan-recipe');
  const press = async () => page.viewportSize().width < 1000 ? header.tap() : header.press('Enter');
  assert.equal(await panel.getAttribute('open'), null);
  assert.match(await header.textContent(), /Day After Surviving/);
  assert.match(await header.textContent(), /15/);
  const photos = panel.locator('.pan-photos button');
  assert.equal(await photos.count(),0);
  await press();
  await body.waitFor();
  await page.waitForURL(/#rinderbraten-day-after$/);
  assert.equal(await body.locator('li').count(), 3);
  assert.equal(await body.locator('.pan-safety + ol').count(),1,'Cooling advice precedes instructions');
  assert.equal(await body.locator('.bfr-source').getAttribute('href'), bfr);
  await photos.nth(5).waitFor();
  assert.equal(await photos.count(),6);
  const small = await photos.locator('img').evaluateAll(imgs => Promise.all(imgs.map(async img => {
    await img.decode();
    return {path:new URL(img.src).pathname,alt:img.alt};
  })));
  assert.equal(new Set(small.map(o=>o.path)).size,6);
  assert.ok(small.every(o=>panAsset.test(o.path) && o.path.endsWith('-klein.webp') && o.alt.trim()));
  const viewer = page.locator('#pan-viewer[open]');
  const frame = viewer.locator('.viewer-stage img');
  await photos.first().focus();
  await photos.first().press('Enter');
  await viewer.waitFor();
  const verify = async i => {
    const file = await frame.evaluate(async img => {
      await img.decode();
      return new URL(img.src).pathname;
    });
    assert.equal(file, small[i].path.replace('-klein.webp','.webp'));
    assert.equal(await frame.getAttribute('alt'),small[i].alt);
    assert.ok(await viewer.evaluate(el=>el.scrollWidth <= el.clientWidth + 1));
  };
  await verify(0);
  await frame.evaluate(img => {
    for (const [type,x] of [['touchstart',152],['touchend',48]]) {
      const touch = {identifier:7,clientX:x,clientY:120};
      const e = new Event(type,{bubbles:true});
      Object.assign(e,{touches:type==='touchend'?[]:[touch],changedTouches:[touch]});
      img.dispatchEvent(e);
    }
  });
  await verify(1);
  for (let i=2;i<=6;i++) {
    await page.keyboard.press('ArrowRight');
    await verify(i%6);
  }
  await page.keyboard.press('Escape');
  await viewer.waitFor({state:'hidden'});
  assert.ok(await photos.first().evaluate(el=>document.activeElement===el));
  const copy = await body.innerText();
  assert.match(copy, {de:/Butterschmalz/,en:/clarified butter/,zh:/澄清黄油/}[language]);
  assert.match(copy, {de:/Soßenwürfel/,en:/gravy cube/,zh:/浓缩块/}[language]);
  for (const match of [/250 (?:ml|毫升)/, /½|半块/, /7 °C/, /70 °C/, /2 (?:Minuten|minutes|分钟)/]) assert.match(copy, match);
  await fits(page);
  await page.click('[data-scale="2"]');
  assert.equal(await body.innerText(),copy);
  await page.click('[data-scale="1"]');
  if (!live) {
    await page.click('[data-lang="' + (language === 'zh' ? 'de' : 'zh') + '"]');
    assert.ok(await body.isVisible());
    assert.notEqual(await body.innerText(),copy);
    await page.click('[data-lang="' + language + '"]');
    await photos.nth(5).waitFor();
    assert.equal(await body.innerText(),copy);
    await page.emulateMedia({media:'print'});
    assert.ok(await body.isVisible());
    assert.ok(!(await photos.first().isVisible()));
    await page.emulateMedia({media:'screen'});
  }
  await press();
  await page.waitForURL(/#rinderbraten$/);
  assert.ok(!(await body.isVisible()));
  assert.ok(!(await page.locator('#roast-gallery').evaluate(el=>el.open)));
  console.log(live ? 'PUBLIC' : 'Simulated', language, 'Day After tip, 6 photos, swipe, amounts, safety and link OK');
}

async function checkGallery(page, dish, language) {
  await checkDayAfter(page,dish,language);
  const gallery = page.locator('details#roast-gallery');
  if (dish !== 'rinderbraten') {
    assert.equal(await gallery.count(),0);
    return;
  }
  const memory = page.locator('#family-table');
  const family = await memory.innerText();
  assert.match(family, {de:/sieben Erwachsene und ein Kind/,en:/Seven adults and one child/,zh:/七位大人和一个孩子/}[language]);
  assert.match(family, /3[,.]92/);
  assert.match(family, /30/);
  if (language === 'de') {
    assert.match(family, /Drei Männer/);
    assert.match(family, /alle Gäste.*nächsten Tag/);
    assert.match(family, /Auch für uns/);
  }
  await page.click('[data-scale=".5"]');
  assert.equal(await memory.innerText(), family, 'Family experience stays tied to the original batch');
  await page.click('[data-scale="1"]');
  const summary = gallery.locator('summary');
  const photos = gallery.locator('figure button[data-photo]');
  const viewer = page.locator('dialog#roast-viewer[open]');
  const image = viewer.locator('img');
  const press = button => page.viewportSize().width < 1000 ? button.tap() : button.press('Enter');
  assert.equal(await gallery.getAttribute('open'),null);
  assert.equal(await gallery.locator('img').count(),0);
  assert.deepEqual(galleryRequests.get(page),[],'No album downloads before expanding');
  await press(summary);
  await photos.nth(15).waitFor();
  const entries = await gallery.locator('figure').evaluateAll(figures => figures.map(figure => {
    const img = figure.querySelector('button[data-photo] img');
    return {
      time:figure.querySelector('time').dateTime.slice(-5),
      caption:figure.querySelector('figcaption h3').innerText.trim(),
      alt:img.alt.trim(), src:img.src
    };
  }));
  assert.deepEqual(entries.map(row => row.time),
    ['12:04','12:16','12:25','12:30','13:03','13:05','17:12','10:46',
      '10:55','10:55','11:20','11:29','11:33','11:55','12:12','12:24']);
  const paths = entries.map(({src,alt,caption}) => {
    const url = new URL(src);
    assert.equal(url.origin,site);
    assert.ok(alt && caption,'All photos need descriptions and captions');
    return url.pathname.replace(/-klein\.webp$/,'.webp');
  });
  assert.equal(new Set(paths).size,16);
  assert.deepEqual(paths.filter(file => !galleryAsset.test(file)),
    ['schmoren','kloesse','braten-sosse','rinderbraten'].map(name => '/emmas-kueche/' + name + '.webp'));
  await fits(page);
  const firstTitle = gallery.locator('figcaption h3').first();
  await page.click('[data-lang="' + (language === 'zh' ? 'de' : 'zh') + '"]');
  await photos.nth(15).waitFor();
  assert.notEqual(await firstTitle.innerText(),entries[0].caption);
  await page.click('[data-lang="' + language + '"]');
  await photos.nth(15).waitFor();
  assert.equal(await firstTitle.innerText(),entries[0].caption);
  await page.emulateMedia({media:'print'});
  assert.ok(!await gallery.isVisible());
  assert.ok(await memory.isVisible());
  await page.emulateMedia({media:'screen'});

  let arrowTop;
  const checkFrame = async index => {
    await viewer.waitFor();
    assert.equal((await viewer.locator('[data-position]').innerText()).replace(/\s/g,''),(index+1) + '/16');
    const src = await image.evaluate(async el => {
      await el.decode();
      return el.currentSrc;
    });
    assert.equal(new URL(src).origin,site);
    assert.equal(new URL(src).pathname,paths[index]);
    assert.ok(await viewer.evaluate(el => el.contains(document.activeElement) && el.scrollWidth <= el.clientWidth+1));
    const top = await viewer.locator('[data-next]').evaluate(el => el.getBoundingClientRect().top);
    if (arrowTop === undefined) arrowTop = top;
    assert.ok(Math.abs(arrowTop - top) <= 1, 'Photo ' + (index + 1) + ' shifted controls from ' + arrowTop + ' to ' + top);
  };
  const swipe = (dx,dy) => image.evaluate((img,[dx,dy]) => {
    for (const [type,x,y] of [['touchstart',0,0],['touchmove',dx,dy],['touchend',dx,dy]]) {
      const event = new Event(type,{bubbles:true,cancelable:true});
      const point = {identifier:1,clientX:145+x,clientY:120+y};
      Object.assign(event,{touches:type === 'touchend' ? [] : [point],changedTouches:[point]});
      img.dispatchEvent(event);
    }
  },[dx,dy]);
  const first = photos.first();
  await first.focus();
  await first.press('Enter');
  await checkFrame(0);
  await page.keyboard.press('ArrowLeft');
  await checkFrame(15);
  await page.keyboard.press('ArrowRight');
  await checkFrame(0);
  await swipe(-100,8);
  await checkFrame(1);
  await swipe(65,105); // Mostly vertical scrolling must not advance the album.
  await checkFrame(1);
  await swipe(100,-5);
  await checkFrame(0);
  for (let i=1;i<=16;i++) {
    await page.keyboard.press('ArrowRight');
    await checkFrame(i % 16);
  }
  await page.keyboard.press('Escape');
  await viewer.waitFor({state:'hidden'});
  assert.ok(await first.evaluate(el => document.activeElement === el));
  await press(photos.nth(7));
  await checkFrame(7);
  await press(viewer.locator('[data-prev]'));
  await checkFrame(6);
  await press(viewer.locator('[data-next]'));
  await checkFrame(7);
  await press(viewer.locator('[data-close]'));
  await viewer.waitFor({state:'hidden'});
  await press(summary);
  assert.ok(!await gallery.evaluate(el => el.open));
  console.log(live ? 'PUBLIC' : 'Simulated',language,'16 photos, lazy rendering, swipe, keyboard, focus, buttons and print OK');
}

async function cook(page, dish, language) {
  await checkPhoto(page.locator('.dish.' + dish + ' img.plate'),dish);
  await page.locator('.dish.' + dish).click();
  await page.locator('#recipe #cook').waitFor();
  assert.equal(new URL(page.url()).hash, '#' + dish);
  const {steps,ingredients,grams} = dishes[dish];
  assert.equal(await page.locator('.method li').count(), steps);
  assert.equal(await page.locator('#list input').count(), ingredients);
  await fits(page);
  await checkGallery(page,dish,language);
  if (dish === 'spaghetti') await checkGarden(page,language);
  else assert.equal(await page.locator('.garden-story').count(),0);
  const primary = page.locator('#list b').first();
  for (const n of ['.5','2','1']) {
    await page.click('[data-scale="' + n + '"]');
    assert.equal((await primary.textContent()).trim(), String(Number(n)*grams));
    if (dish === 'baggers') await checkBaggers(page,n,language);
    if (dish === 'rinderbraten') {
      assert.equal((await page.locator('#list b').nth(7).textContent()).trim(),String(30*Number(n)));
      await checkRoast(page);
    }
    if (dish === 'spaghetti' && n === '.5')
      assert.equal((await page.locator('#list b').nth(4).textContent()).trim(),'½–¾');
  }
  await page.locator('#list input').first().check();
  await page.click('[data-lang="' + (language === 'zh' ? 'de' : 'zh') + '"]');
  assert.equal(await page.locator('#list input:checked').count(), 1);
  await page.click('[data-lang="' + language + '"]');
  await page.click('#reset');
  assert.equal(await page.locator('#list input:checked').count(), 0);
  await page.click('[data-scale="2"]');
  await page.click('#cook');
  assert.ok(await page.isDisabled('#prev'));
  await page.click('#step-list summary');
  const firstItem = await page.locator('#step-list li').first().textContent();
  assert.equal(firstItem, await page.locator('#list label').nth(dishes[dish].firstUsed).textContent());
  await page.click('#step-list summary');
  await page.click('#next');
  await page.click('#close');
  await page.click('#cook');
  assert.ok((await page.textContent('#counter')).endsWith('2 / ' + steps));
  await page.click('#prev');
  for (let i=0;i<steps;i++) {
    assert.equal(await page.textContent('#step-title'), await page.locator('.method h3').nth(i).textContent());
    assert.equal(await page.textContent('#step-text'), await page.locator('.method li p').nth(i).textContent());
    await fits(page);
    await page.click('#next');
  }
  assert.equal(await page.locator('dialog[open]').count(),0);
  await page.emulateMedia({media:'print'});
  assert.ok(await page.isVisible('#print-amount'));
  if (dish === 'baggers') await checkBaggers(page,'2',language);
  if (dish === 'rinderbraten') await checkRoast(page);
  assert.ok(!(await page.isVisible('#community')));
  await page.emulateMedia({media:'screen'});
  await checkMoments(page,dish,language,page.viewportSize().width < 1000);
  await page.click('.back');
  await page.locator('#dishes .dish').first().waitFor();
}

async function simulated(browser) {
  for (const [width,lang] of [[320,'de'],[390,'en'],[768,'zh'],[1280,'de']]) {
    const page = await browser.newPage({viewport:{width,height:800},hasTouch:width < 1000});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await prepare(page);
    if (width === 320) await page.clock.install();
    await page.goto(site + '/emmas-kueche/?lang=' + lang);
    await page.locator('#contributions summary').waitFor();
    await page.evaluate(() => Promise.all(Array.from(document.images,img=>img.decode())));
    await fits(page);
    assert.equal(await page.locator('#dishes .dish').count(),Object.keys(dishes).length);
    assert.equal(await page.locator('#contributions summary').textContent(),sample.title);
    await page.click('#contributions summary');
    assert.equal(await page.locator('#contributions p').textContent(),sample.text);
    assert.equal(await page.locator('#contributions img,#contributions em').count(),0);
    assert.ok((await page.getAttribute('#contributions a','href')).endsWith('&thread=' + id));
    assert.equal(await page.getAttribute('#submit','href'), '/forum/?category=kitchen&lang=' + lang + '&new=recipe');
    for (const dish of Object.keys(dishes)) await cook(page, dish, lang);
    await page.goto(site + '/emmas-kueche/?lang=' + lang + '#rinderbraten-day-after');
    await page.locator('#rinderbraten-day-after[open] .pan-recipe').waitFor();
    assert.equal(await page.locator('.method li').count(),10);
    await fits(page);
    await page.route('**/api/forum?*',route=>route.fulfill({json:{available:false,preview:true}}));
    await page.goto(root + '&preview=1#spaghetti');
    await page.locator('#notice').waitFor();
    assert.ok(!(await page.isVisible('#submit')));
    assert.equal(await page.locator('.method li').count(),6);
    await page.route('**/api/forum?*',route=>route.fulfill({status:503,body:'Unavailable'}));
    await page.reload();
    await page.locator('#notice').waitFor();
    assert.ok(await page.isVisible('#cook'));
    assert.equal(await page.locator('#contributions li').count(),0);
    if (width === 320) {
      await page.route(/\/emmas-kueche\/(baggers|spaghetti|rinderbraten)\.webp(\?|$)/,route=>route.fulfill({status:404,body:''}));
      await page.goto(root);
      for (const dish of Object.keys(dishes)) {
        const cover = page.locator('.dish.' + dish + ' img.plate');
        await page.locator("#book").waitFor();
        await cover.waitFor();
        const ext = dish === 'rinderbraten' ? '.jpg' : '.svg';
        await page.waitForFunction(([id,ext]) => document.querySelector('.dish.' + id + ' img.plate')?.src.endsWith(id + ext),[dish,ext]);
        await cover.evaluate(img=>img.decode());
        await page.locator('.dish.' + dish).click();
        await page.locator(`#recipe .lead img.plate[src$="${ext}"]`).waitFor();
        await page.locator('#cook').waitFor();
        await page.click('.back');
      }
    }
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('All three recipes, steps, print, quantities, safe text, preview and outage passed',width,lang);
  }
}

// Check the public paths with GET only. Never submit to the live forum.
async function production(browser) {
  const deadline = Date.now()+240000;
  for (;;) {
    const page = await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
    try {
      await prepare(page);
      await page.goto(site+'/?lang=de',{waitUntil:'domcontentloaded',timeout:12000});
      const entry = page.locator('.kitchen-launch');
      await entry.waitFor();
      assert.equal(await entry.evaluate(a=>a.href),root);
      const [response] = await Promise.all([
        page.waitForResponse(r=>r.url().startsWith(site+'/api/forum?category=kitchen')),
        entry.click()
      ]);
      assert.equal(response.status(),200);
      const json = await response.json();
      assert.equal(json.category,'kitchen');
      assert.ok(json.available && Array.isArray(json.threads));
      assert.equal(page.url(),root);
      await page.locator('.dish.spaghetti').waitFor();
      await page.evaluate(() => Promise.all(Array.from(document.images,img=>img.decode())));
      for (const [dish,heading] of [['baggers','Fränkische Baggers'],['spaghetti','Spaghetti mit Tomaten aus dem Garten'],['rinderbraten','Fränkischer Rinderbraten mit Klößen und Soße']]) {
        await checkPhoto(page.locator('.dish.' + dish + ' img.plate'),dish);
        await page.locator('.dish.'+dish).click();
        await page.locator('#recipe #cook').waitFor();
        assert.equal(await page.textContent('#recipe h1'),heading);
        assert.equal(await page.locator('.method li').count(),dishes[dish].steps);
        await checkGallery(page,dish,'de');
        await page.click('#cook');
        await page.click('#next');
        assert.ok((await page.textContent('#counter')).endsWith('2 / ' + dishes[dish].steps));
        if (dish === 'baggers') {
          await checkBaggers(page,'1','de');
          await page.click('#next');
          await page.click('#next');
          assert.match(await page.textContent('#step-text'),/550 g \(gewogen\)/);
          await page.click('#next');
          assert.match(await page.textContent('#step-text'),/680 g \(gewogen\)/);
          console.log('PUBLIC Baggers 550 g after squeezing, 680 g after egg before flour, checked in steps 4 and 5');
        }
        await page.click('#close');
        await fits(page);
        await checkMoments(page,dish,'de',true);
        console.log('PUBLIC',page.url(),heading,dishes[dish].steps,'steps, cooking mode and photos OK');
        await page.click('.back');
        await page.locator('.dish.baggers').waitFor();
      }
      await page.click('#submit');
      await page.locator('#compose[open] #recipe-hint').waitFor();
      assert.equal(await page.inputValue('#category'),'kitchen');
      await page.locator('#photo-controls').waitFor();
      const sample = await page.evaluate(() => {
        const c = document.createElement('canvas');
        c.width = 1000;
        c.height = 750;
        c.getContext('2d').fillRect(50,50,900,650);
        return c.toDataURL('image/png').split(',')[1];
      });
      await page.setInputFiles('#recipe-file',{name:'sample.png',mimeType:'image/png',buffer:Buffer.from(sample,'base64')});
      await page.locator('#photo-preview').waitFor();
      assert.equal(await page.isChecked('#photo-consent'),false);
      assert.deepEqual(await page.locator('#photo-preview').evaluate(c=>[c.width,c.height]),[960,720]);
      await page.click('#photo-remove');
      assert.ok(!(await page.isVisible('#photo-preview')));
      console.log('PUBLIC',site,'home link, forum API 200, image crop 960x720, separate unchecked consent and removal OK. GET only.');
      return;
    } catch (e) {
      if (Date.now() >= deadline) throw e;
      console.log('Waiting for production deployment', e.message.split('\n')[0]);
    } finally { await page.close(); }
    await delay(12000);
  }
}
(async () => {
  const browser = await engine.launch(engine === chromium ? {executablePath:process.env.CHROME} : {});
  try { await (live ? production : simulated)(browser); }
  finally { await browser.close(); }
})().catch(err=>{console.error(err); process.exitCode = 1;});
