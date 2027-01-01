const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require('playwright-core');
const { Miniflare } = require('miniflare');

const root = path.resolve(__dirname, '..');
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript',
  '.css':'text/css','.json':'application/json','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png'};
const note = 'Der helle Rand am Riff ist bei Ebbe gut zu sehen.';
const privateNote = 'Nur auf meinem Gerät: meine frühere Notiz.';

async function main() {
  const sources = ['functions/api/fundstuecke.js','functions/fundstuecke/[id].js','functions/_lib/fundstuecke.mjs','fundstuecke-katalog.mjs'];
  const modules = [{type:'ESModule',path:path.join(root,'entry.mjs'),contents:`
    import {onRequest as feed} from './functions/api/fundstuecke.js';
    import {onRequest as detail} from './functions/fundstuecke/[id].js';
    export default {fetch(request, env) { const pathname = new URL(request.url).pathname;
      return pathname === '/api/fundstuecke' ? feed({request,env}) : detail({request,env,params:{id:pathname.split('/').pop()}});
    }};`}];
  for (const name of sources) modules.push({type:'ESModule',path:path.join(root,name),contents:await fs.readFile(path.join(root,name),'utf8')});
  const mf = new Miniflare({modulesRoot:root, modules, compatibilityDate:'2025-02-01',d1Databases:['PUBLIC_TRACES_DB'],host:'127.0.0.1',port:0});
  let browser,server;
  try {
    await mf.ready;
    const db = await mf.getD1Database('PUBLIC_TRACES_DB');
    let origin;
    server = http.createServer(async(req,res) => {
      try {
        const url = new URL(req.url,origin);
        if (url.pathname === '/api/fundstuecke' || url.pathname.startsWith('/fundstuecke/')) {
          const chunks = [];
          for await (const chunk of req) chunks.push(chunk);
          const opts = {method:req.method,headers:req.headers};
          if (chunks.length) opts.body = Buffer.concat(chunks);
          const answer = await mf.dispatchFetch(url.href,opts);
          res.writeHead(answer.status,Object.fromEntries(answer.headers));
          res.end(Buffer.from(await answer.arrayBuffer()));
          return;
        }
        let filename = path.resolve(root,'.'+decodeURIComponent(url.pathname));
        if (filename !== root && !filename.startsWith(root+path.sep)) {res.writeHead(404).end();return;}
        if (url.pathname.endsWith('/')) filename = path.join(filename,'index.html');
        else if (!path.extname(filename)) filename += '.html';
        const bytes = await fs.readFile(filename);
        res.writeHead(200,{'Content-Type':types[path.extname(filename)] || 'application/octet-stream'}).end(bytes);
      } catch {
        res.writeHead(404).end();
      }
    });
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    origin = 'http://127.0.0.1:'+server.address().port;
    browser = await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/chromium',headless:true,args:['--no-sandbox']});
    const wanted = ['Wo bleibt der Ring?','Where does the ring go?','开模后，环件在哪里？'];
    for (const [index,lang] of ['de','en','zh'].entries()) {
      const context = await browser.newContext({viewport:{width:index===1?1150:390,height:815}});
      // D1/content checks use a visitor who stopped music for the tab;
      // test-music-overlay.cjs covers the default-on shell separately.
      await context.addInitScript(() => {
        try { sessionStorage.setItem('ttk.music.autostart', 'off'); } catch (_) {}
      });
      await context.route('**/*',route=>new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
      const page = await context.newPage();
      await page.goto(origin+'/?lang='+lang+'#fuer-den-naechsten');
      await page.locator('#discovery-list h3',{hasText:wanted[index]}).waitFor();
      assert.equal(await page.locator('#discovery-list article').count(),3);
      await page.locator('#discovery-filter').selectOption('lernen');
      const detailHref=await page.locator('#discovery-list a').nth(1).getAttribute('href');
      await page.locator('#discovery-list a').nth(1).click();
      assert.equal(new URL(page.url()).pathname,'/fundstuecke/der-ring-bleibt');
      assert.equal(await page.locator('h1').innerText(),wanted[index]);
      assert.equal(new URL(page.url()).search,'?lang='+lang);
      const raw=await context.request.get(origin+detailHref);
      assert.ok((await raw.text()).includes(wanted[index]));
      await page.goBack();
      await page.locator('#discovery-filter').selectOption('spiele');
      const cards=page.locator('#discovery-list article');
      assert.equal(await cards.count(),1);
      if (lang==='de') {
        await cards.locator('button').click();
        assert.equal(await page.locator('#discovery-place').inputValue(),'erstes-riff');
        await page.locator('#discovery-note').fill(note);
        await page.locator('#discovery-kind').selectOption('assisted');
        await page.locator('#discovery-show').click();
        assert.ok((await page.locator('#discovery-preview-card').innerText()).includes(note));
        assert.equal(await page.locator('#discovery-consent').isChecked(),false);
        await page.locator('#discovery-consent').check();
        await page.locator('#discovery-send').click();
        await page.waitForFunction(()=>/[a-f0-9]{8}-[a-f0-9]{4}/.test(document.querySelector('#discovery-status').textContent));
        assert.equal((await db.prepare('select count(*) as n from discoveries where published_at is null and consent_version=1').first()).n,1);
        assert.equal(await cards.filter({hasText:note}).count(),0);
      }
      if(lang==='zh') {
        const row=await db.prepare('SELECT public_id, request_key FROM discoveries WHERE published_at IS NULL').first();
        assert.equal((await context.request.get(origin+'/fundstuecke/'+row.public_id+'?lang=zh')).status(),404);
        await db.prepare('UPDATE discoveries SET published_at=unixepoch() WHERE request_key=? AND published_at IS NULL AND consent_version=1').bind(row.request_key).run();
        await page.reload();
        await page.locator('#discovery-filter').selectOption('spiele');
        const guest=page.locator('#discovery-list article',{hasText:note});
        await guest.waitFor();
        assert.equal(await guest.locator('p[lang]').getAttribute('lang'),'de');
        await guest.locator('a').nth(1).click();
        assert.equal(await page.locator('html').getAttribute('lang'),'zh-Hans');
        assert.equal(await page.locator('p[lang=de]').innerText(),note);
        const feed=await (await context.request.get(origin+'/api/fundstuecke?lang=zh')).json();
        assert.ok(feed.items.some(i=>i.text===note));
        await db.prepare('DELETE FROM discoveries WHERE public_id=?').bind(row.public_id).run();
        assert.equal((await context.request.get(page.url())).status(),404);
      }
      await context.close();
    }
    const returning=await browser.newContext({viewport:{width:390,height:815}});
    await returning.addInitScript(() => {
      try { sessionStorage.setItem('ttk.music.autostart', 'off'); } catch (_) {}
    });
    const page=await returning.newPage();
    await returning.addInitScript(saved=>localStorage.setItem('ttk-spuren-preview-v1',JSON.stringify([
      {id:'old-note',category:'spiele',kind:'idea',note:saved,parentId:null}
    ])),privateNote);
    await page.goto(origin+'/?lang=de#spuren');
    await page.locator('#trace-list').getByText(privateNote,{exact:false}).first().waitFor();
    assert.equal(await page.locator('#discovery-list').getByText(privateNote).count(),0);
    const publicFeed=await (await returning.request.get(origin+'/api/fundstuecke')).text();
    assert.ok(!publicFeed.includes(privateNote));
    assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM discoveries').first()).n,0);
    await returning.close();
    console.log('Discovery E2E passed in DE/EN/ZH with local Pages code and isolated D1: reading, filtering, preview, consent, moderation, guest language, removal and old private notes.');
  } finally {
    if (browser) await browser.close();
    if (server) {server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
    await mf.dispose();
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
