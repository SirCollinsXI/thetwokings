'use strict';
// Run from the repository root with a local static server on 127.0.0.1:8080.
// Browser dimensions and Playwright touch events are simulations.
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {setTimeout: delay} = require('node:timers/promises');
const mode = process.argv[2];
const origin = 'http://127.0.0.1:8080';
const root = origin + '/entwicklung/';
const featuredGame = '/prototypes/gezeitenbruch-mobile/Gezeitenbruch';
const screenSizes = [[1280,920],[390,844],[320,568],[844,390]];
const project = id => '.project[data-id="' + id + '"]';
const filter = id => 'button[data-filter="' + id + '"]';
const shot = (page, name) => mode === 'chromium'
  ? page.screenshot({path:'dev-' + name + '.png', animations:'disabled'}) : undefined;

async function layout(page, label) {
  const measurements = await page.evaluate(async () => {
    await document.fonts.ready;
    const doc = document.documentElement;
    const detail = document.querySelector('#detail');
    return {
      width: innerWidth, page: doc.scrollWidth,
      fonts: [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family),
      dialogOverflow: detail?.clientWidth ? detail.scrollWidth - detail.clientWidth : 0
    };
  });
  assert(measurements.fonts.some(font => /DM/i.test(font)), 'DM Sans unavailable: ' + label);
  assert(measurements.width === page.viewportSize().width &&
    measurements.page <= measurements.width + 1 && measurements.dialogOverflow <= 1,
    label + ' ' + JSON.stringify(measurements));
}

async function entryPoints(browser) {
  // Check the fallback links independently of home scripts, APIs, audio and trackers.
  const page = await browser.newPage({javaScriptEnabled:false,serviceWorkers:'block'});
  try {
    await page.route('**/*', route => route.request().resourceType() === 'document' &&
      new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    for (const path of ['/', '/homepage-preview.html', '/archiv/']) {
      await page.goto(origin+path);
      if (path !== '/archiv/') {
        const card = page.locator('#spiele .dev-start');
        assert.equal(await card.locator('[data-copy="devTitle"]').textContent(), 'Gezeitenbruch');
        assert.equal(await card.locator('img').getAttribute('src'), '/entwicklung/art/hafen.svg');
        assert.equal(await card.locator('[data-copy="devPlay"]').getAttribute('href'), featuredGame);
        assert.equal(await card.locator('[data-copy="devExplore"]').getAttribute('href'), '/entwicklung/');
      }
      for (const container of path === '/archiv/' ? ['body'] : ['.nav-more','footer']) {
        const links = await page.locator(container+' a[href*="/entwicklung/"]').all();
        assert(links.length, 'Missing development entry in '+path+' '+container);
        for (const a of links) assert.equal(new URL(await a.getAttribute('href'),page.url()).pathname,'/entwicklung/');
      }
    }
  } finally { await page.close(); }
  // Exercise the real responsive menu independently of the music shell.
  const mobile = await browser.newPage({viewport:{width:402,height:760},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  try {
    await mobile.route('**/*', route => {
      const u=new URL(route.request().url());
      return u.origin===origin && ['/', '/kings.js', '/kings.css', '/entwicklung/start.css'].includes(u.pathname)
        ? route.continue() : route.abort();
    });
    await mobile.goto(origin+'/');
    await mobile.locator('.nav-more summary').tap();
    const first=mobile.locator('.nav-more a').first();
    assert.equal(await first.getAttribute('href'),'/entwicklung/');
    assert(await first.isVisible());
    assert.equal(await mobile.locator(`#spiele a[href="${featuredGame}"][target="_blank"][rel~="noopener"]`).count(),1);
    assert.equal(await mobile.locator('#spiele a[href*="/prototypes/wehrgang/"]').count(),0);
    if(mode==='chromium') await shot(mobile,'menu');
  } finally { await mobile.close(); }
}

async function devices(browser, width, height) {
  const touch = width !== 1280;
  const page = await browser.newPage({viewport:{width,height}, isMobile:touch, hasTouch:touch,
    reducedMotion:'reduce', colorScheme:'light', serviceWorkers:'block'});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', r => {if(r.status() >= 400) errors.push(r.status()+' '+r.url());});
  await page.route('**/*', route => {
    const req = route.request();
    if (new URL(req.url()).origin === origin && req.method() === 'GET') return route.continue();
    errors.push('Unexpected request '+req.method()+' '+new URL(req.url()).origin);
    return route.abort();
  });
  page.setDefaultTimeout(12000);
  page.setDefaultNavigationTimeout(24000);
  async function deep(path) {
    // Start a new document so changing language with replaceState does not
    // cause a same-document navigation in WebKit.
    await page.goto('about:blank');
    await page.goto(root+path,{waitUntil:'domcontentloaded'});
  }
  const el = selector => page.locator(selector);
  const hit = selector => touch ? el(selector).tap() : el(selector).click();
  const visible = el('.project[data-id]:visible');
  const dialog = el('#detail');
  const closed = () => dialog.waitFor({state:'hidden'});
  try {
    await deep('?lang=de');
    await el(project('m01')).waitFor();
    await layout(page, 'DE '+width);
    if(width===1280 || width===390) await shot(page,width===1280?'desktop':'mobile');
    const ids = await visible.evaluateAll(nodes => nodes.map(n=>n.dataset.id));
    assert.equal(new Set(ids).size, ids.length, 'Duplicate projects');
    for (const id of ['m01','inselwacht-3d','inselwacht','gezeitenbruch','dorf','hof','holstein','dino-ritt','dino-kueste','klimakleber'])
      assert(ids.includes(id), 'Missing '+id);
    assert.equal(await el(project('klimakleber')+' .launch').count(),0);
    const localGames={
      wehrgang:'/prototypes/wehrgang/', 'inselwacht-3d':'/prototypes/inselwacht-3d/',
      inselwacht:'/prototypes/inselwacht/', gezeitenbruch:'/prototypes/gezeitenbruch-mobile/Gezeitenbruch',
      hof:'/wilde-blutlinien/hof/', dorf:'/prototypes/inselwirtschaft/',
      holstein:'/wilde-blutlinien/', 'dino-ritt':'/prototypes/dino-ritt/', 'dino-kueste':'/prototypes/dino-kueste/'
    };
    for(const [id,path] of Object.entries(localGames)){
      const dest=new URL(await el(project(id)+' a.launch').first().getAttribute('href'));
      assert.equal(dest.origin,origin,id);
      assert.equal(dest.pathname,path,id);
    }
    assert.equal(new URL(await el('#quick-wehrgang').getAttribute('href')).pathname,localGames.wehrgang);
    assert.equal(ids.length,23);
    assert.deepEqual(ids.slice(0,2),['wehrgang','dino-kueste']);
    assert.equal(await el(project('wehrgang')+' .launch').count(),1);
    await hit('#quick-tierwelt');
    await dialog.waitFor();
    assert.equal(new URL(page.url()).hash,'#blutlinien');
    await hit('#close');
    await closed();
    const fav=project('wehrgang')+' .favorite';
    await hit(fav);
    assert.equal(await el(fav).getAttribute('aria-pressed'),'true');
    await hit('#favourites');
    assert.equal(await visible.count(),1);
    await hit('#playable');
    await hit(filter('prototypen'));
    await el('#search').fill('Neigung');
    await page.waitForURL(u => u.searchParams.get('q')==='Neigung');
    const chosen=new URL(page.url());
    assert.equal(chosen.hash,'#prototypen');
    for (const [k,v] of [['q','Neigung'],['play','1'],['fav','1']]) assert.equal(chosen.searchParams.get(k),v);
    await page.reload({waitUntil:'domcontentloaded'});
    await el(project('wehrgang')).waitFor();
    assert.equal(await visible.count(),1);
    assert.equal(await el(fav).getAttribute('aria-pressed'),'true');
    await hit(project('wehrgang')+' .open');
    await dialog.waitFor();
    assert.equal(await el('#detail .sublinks a[href*="#plan="]').count(),3);
    await hit('#close');
    await closed();
    await hit(fav);
    assert.equal(await visible.count(),0);
    await hit('#clear');
    assert.equal(await visible.count(),ids.length);
    await hit('#playable');
    assert.equal(await visible.count(),17);
    assert(!await el(project('blutlinien')).isVisible());
    await hit('#clear');
    await el(project('wehrgang')+' img').evaluate(img=>img.decode());
    assert.equal(await el(project('blutlinien')+' .launch').count(),0);
    for(const id of ['reitlabor','zuchtlabor']){
      const lab = new URL(await el(project(id)+' a.launch').getAttribute('href'));
      assert.equal(lab.pathname,'/entwicklung/'+id+'/');
      assert.equal(lab.origin,origin);
    }
    assert.equal(await el(project('inselwacht')+' .launch').count(),2);
    await el(project('inselwacht-3d')+' img').evaluate(img=>img.decode());
    await hit('#mode');
    assert.equal(await el('#mode').getAttribute('aria-pressed'),'true');
    await layout(page,'list '+width);
    await el('#search').fill('Inselwacht 2D Postauto');
    assert.equal(await visible.count(),1);
    await hit(project('inselwacht')+' .open');
    await dialog.waitFor();
    assert.equal(await el('#inside .steps li').count(),4);
    await hit('#close');
    await closed();
    await el('#search').fill('3D Rette das Ei');
    assert.equal(await visible.count(),1);
    await hit(project('inselwacht-3d')+' .open');
    await dialog.waitFor();
    assert.match(await dialog.innerText(),/26 Talern/);
    await hit('#close');
    await closed();
    await el('#search').fill('');
    await hit('#mode');
    await hit(filter('prototypen'));
    assert(await el(project('m01')).isVisible());
    assert(await el(project('dino-kueste')).isVisible());
    assert(!await el(project('dino-ritt')).isVisible());
    await el(project('dino-kueste')+' img').evaluate(img=>img.decode());
    await hit(project('dino-kueste')+' .open');
    await dialog.waitFor();
    assert.match(await dialog.innerText(),/Das letzte Ei/);
    const original=new URL(await el('#detail .sublinks a[href*="/dino-ritt/"]').getAttribute('href'));
    assert.equal(original.pathname,localGames['dino-ritt']);
    assert.equal(original.searchParams.get('balance'),'1');
    await layout(page,'Smaragdküste '+width);
    await hit('#close');
    await closed();
    assert(!await el(project('klimakleber')).isVisible());
    await hit(filter('brainstorming'));
    assert(await el(project('holstein')).isVisible());
    assert(await el(project('dino-ritt')).isVisible());
    assert(!await el(project('dino-kueste')).isVisible());
    assert.match(await el(project('dino-ritt')).innerText(),/2D-Version v0\.4/);
    await hit(project('dino-ritt')+' .open');
    await dialog.waitFor();
    const coast=new URL(await el('#detail .sublinks a[href*="/dino-kueste/"]').getAttribute('href'));
    assert.equal(coast.pathname,localGames['dino-kueste']);
    await hit('#close');
    await closed();
    await hit(filter('konzepte'));
    assert(await el(project('klimakleber')).isVisible());
    assert(!await el(project('m01')).isVisible());

    const open = el(project('klimakleber')+' .open');
    await open.focus();
    await open.press('Enter');
    await dialog.waitFor();
    await hit('#detail [data-path=street]');
    assert.equal(await el('#detail [data-ending]').count(),5);
    await layout(page,'Klimakleber '+width);
    if(width===1280) await shot(page,'klima');
    await hit('#detail [data-path=workshop]');
    assert.match(await dialog.innerText(),/Halle 1|Hühnerstall/i, 'Industry path missing');
    await page.keyboard.press('Escape');
    await closed();
    assert(await el(project('klimakleber')).isVisible());
    await hit(filter('all'));

    await el('#search').fill('Dosenkai');
    assert(await visible.count()>0 && await visible.count()<ids.length, 'Archive game search');
    await hit(project('seekarte')+' .open');
    await dialog.waitFor();
    assert.equal(await el('#detail .sublinks a').count(),13);
    assert(await el('#detail a[href*="/dosenkai"]').count(), 'Missing direct game link');
    await hit('#close');
    await closed();
    assert.equal(await el('#search').inputValue(),'Dosenkai');
    await el('#search').fill('keinTreffer99999');
    assert.equal(await visible.count(),0);
    await hit('#reset');
    assert.equal(await visible.count(),ids.length);
    await hit('#surprise');
    await dialog.waitFor();
    const playable = await el('.project a.launch.primary').evaluateAll(nodes=>nodes.map(a=>a.href));
    const surpriseTarget = await el('#detail a.launch.primary').getAttribute('href');
    assert(playable.includes(surpriseTarget),'Surprise must lead to a playable project');
    await hit('#close');
    await closed();
    await hit('#theme');
    assert(await el('html.dark').count());
    for (const lang of ['en','zh']) {
      await el('#lang').selectOption(lang);
      assert((await el('html').getAttribute('lang')).startsWith(lang));
      assert.equal(new URL(page.url()).searchParams.get('lang'),lang);
      await layout(page,lang+' '+width);
    }

    await deep('?lang=de#blutlinien');
    await dialog.waitFor();
    assert.equal(await el('#inside .steps li').count(),8);
    assert.equal(await el('#inside > .sublinks a').count(),5);
    assert.equal(await el('.references a').count(),12);
    await hit('.references summary');
    assert(await el('.references a').first().isVisible());
    await layout(page, 'Articles '+width);
    await hit('.references summary');
    await dialog.evaluate(d=>{d.scrollTop=0;});
    assert.match(await dialog.innerText(),/Kampfarena/);
    await layout(page, 'Tierwelt '+width);
    if(width===390) await shot(page,'tierwelt');
    await hit('#inside .sublinks a[href*="/reitlabor/"]');
    await el('#animal').waitFor();
    assert.equal(await el('#animal option').count(),9);
    await el('#animal').selectOption('pegasus');
    for (const action of ['groom','mount','takeoff','forward','forward','forward','land'])
      await hit('[data-action="'+action+'"]');
    assert.match(await el('#msg').innerText(),/Wasser/);
    for (const action of ['forward','forward','forward','land','dismount'])
      await hit('[data-action="'+action+'"]');
    assert.equal(await el('#mode').innerText(),'Zu Fuß');
    assert.equal(await el('#marker').getAttribute('transform'),'translate(448,141)');
    assert(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1));
    await hit('#return-dev');
    await dialog.waitFor();
    await hit('#inside .sublinks a[href*="/zuchtlabor/"]');
    await el('#mother').waitFor();
    assert.equal(await el('#herd tbody tr').count(),5);
    await hit('#breed');
    assert.equal(await el('#herd tbody tr').count(),6);
    assert.match(await el('#offspring').innerText(),/SIM-K001/);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1));
    await deep('?lang=en#brainstorming');
    await el(project('holstein')).waitFor();
    assert(!await el(project('m01')).isVisible());
    await hit(project('holstein')+' .open');
    await dialog.waitFor();
    await page.goBack();
    await closed();
    assert(await el(project('holstein')).isVisible());
    await deep('?lang=de#prototypen');
    await el(project('inselwacht')).waitFor();
    assert(!await el(project('holstein')).isVisible());
    await hit(project('inselwacht')+' .open');
    await dialog.waitFor();
    assert(await el('#detail a[href*="pfad=bruecke"]').count(), 'Missing bridge route');
    await deep('?lang=en#konzepte');
    await el(project('klimakleber')).waitFor();
    assert(!await el(project('inselwacht')).isVisible());
    await deep('?lang=zh#wehrgang');
    await dialog.waitFor();
    assert.equal(await el('#inside .steps li').count(),3);
    await layout(page,'Wehrgang '+width);
    await deep('?lang=zh#klimakleber');
    await dialog.waitFor();
    await hit('#detail [data-path=street]');
    assert.equal(await el('#detail [data-ending]').count(),5);
    await layout(page,'ZH deep link '+width);
    await hit('#close');
    await closed();
    await hit('nav a[data-route="/archiv/"]');
    await page.waitForURL(u => u.pathname==='/archiv/' && u.searchParams.get('lang')==='zh');
    await el('#theme[title]').waitFor();
    await el('#lang').selectOption('en');
    await layout(page, 'EN archive '+width);
    await hit('nav a[data-route="/entwicklung/"]');
    await page.waitForURL(u => u.pathname==='/entwicklung/' && u.searchParams.get('lang')==='en');
    await el(project('m01')).waitFor();
    assert.deepEqual(errors,[]);
    console.log('PASS',mode,width,height,'DE EN ZH ·',ids.length,'projects');
  } catch(error) {
    await shot(page,'error-'+width);
    console.error(mode, width, page.url(), errors);
    throw error;
  } finally { await page.close(); }
}

async function browserChecks() {
  assert(['chromium','webkit'].includes(mode));
  const browser = await require('playwright-core')[mode].launch();
  try {
    await entryPoints(browser);
    for(const [w,h] of screenSizes) await devices(browser,w,h);
  } finally { await browser.close(); }
}

// These are fixed public paths. Do not fetch anything supplied by the page,
// the PR title, a URL parameter or a redirect. Never execute remote scripts.
const previews = [
  ['79f5ac73','/wilson-lernlabor/werkzeugschliessen?lang=de&mode=control'],
  ['93866336','/inselpfad?lang=de'],
  ['d0d5bf00','/jarvis/blocks/?lang=de'],
  ['f0ce65fd','/wilson-lernlabor/en37-labor?lang=de'],
  ['27c5cd18','/wilson-lernlabor/rsp-diagnose?lang=de'],
  ['7b106b0d','/jarvis-academy/']
];
async function get(host, path) {
  const r = await fetch('https://'+host+'.wuesten-bogen-app.pages.dev'+path,
    {method:'GET', redirect:'manual', signal:AbortSignal.timeout(12000)});
  if(r.status !== 200) throw Error(host+path+' HTTP '+r.status);
  return Buffer.from(await r.arrayBuffer());
}

async function linkChecks() {
  assert(process.env.GITHUB_ACTIONS==='true' && process.env.GITHUB_HEAD_REF==='feature/entwicklung'
    && process.env.GITHUB_REPOSITORY==='SirCollinsXI/thetwokings');
  const results = await Promise.allSettled(previews.map(async ([host,path])=>{
    const html = (await get(host,path)).toString();
    if(!/<title[ >]/i.test(html) || /name="ttk-release" content="homepage-/i.test(html))
      throw Error('Expected project HTML');
    console.log('PASS preview HTML',host,path);
  }));
  const failures = results.flatMap((r,i) => r.status==='rejected'
    ? [previews[i].join('')+' '+r.reason.message] : []);
  for(const failure of failures) console.warn('::warning::Preview '+failure);

  // The branch alias can lag the CI run. A mismatch never counts as delivery.
  const files = ['start.css','index.html','katalog.js','app.js','style.css','art/rex.webp','art/wehrgang.svg','art/kueste.svg','reitlabor/index.html','zuchtlabor/index.html'];
  for (let attempt=0;attempt<10;attempt++) {
    if(attempt) await delay(8000);
    try {
      await Promise.all(files.map(async name=>{
        const body = await get('feature-entwicklung','/entwicklung/'+name.replace(/index[.]html$/,''));
        if(!body.equals(readFileSync('entwicklung/'+name))) throw Error(name+' differs');
      }));
      assert.deepEqual(failures,[],'Unavailable preview');
      console.log('PASS Pages · HTML + catalogue + app + CSS + images + 2 labs identical');
      return;
    } catch(e) { console.log('Waiting for Pages',attempt+1,e.message); }
  }
  throw Error('Could not verify Pages and all preview destinations.');
}

(mode==='links' ? linkChecks() : browserChecks()).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
