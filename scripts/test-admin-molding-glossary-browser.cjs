const assert=require('node:assert/strict');
const {once}=require('node:events');
const {createServer}=require('node:http');
const {readFileSync}=require('node:fs');
const {resolve,extname}=require('node:path');
const pw=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const root=resolve(__dirname,'..');
const engine=process.env.BROWSER||'chromium';
const fixtureSecret='SYNTHETIC_PRIVATE_SENTINEL_42';
const stamp=1700000000;
const row=(id,language,title,body,extra={})=>({id,language,title,body,
  category:'molding',nick:'Test',submitted:stamp,published:null,thread:'',eligible:1,children:0,...extra});
const initial=[
  row('en','en','NRV and check ring',fixtureSecret+' · melt cushion <img src=x onerror=alert(1)>'),
  row('zh','zh','','止逆阀及保压压力，残余料垫。',{thread:'ttk-molding',parent:'Test topic'}),
  row('de','de','Heißkanal','Schnecke und Nachdruck'),
  row('none','en','Question','No known technical words.'),
  row('pc','en','screw','screwdriver',{category:'pc'})
];
const published=[row('pub','en','Barrel relining','check ring',{published:stamp+10}),
  row('pubzh','zh','注塑机','止逆阀',{published:stamp+10})];
const assets=new Map([
  ['/admin/','admin/index.html'],['/admin/review.css','admin/review.css'],
  ['/admin/review.mjs','admin/review.mjs'],['/admin/molding-glossary.mjs','admin/molding-glossary.mjs'],
  ['/forum/words.mjs','forum/words.mjs']
]);
const requests=[],unexpected=[],errors=[];
let authorized=true,pending=initial.slice(),live=published.slice(),delayNext=false,origin;
const server=createServer(async(req,res)=>{
  const path=new URL(req.url,'http://127.0.0.1').pathname;
  if(path==='/api/forum-admin'&&req.method==='POST'){
    let body='';for await(const chunk of req)body+=chunk;
    const data=JSON.parse(body);requests.push(data);
    assert.equal(req.headers['x-ttk-review'],'1');
    assert.equal(req.headers['content-type'],'application/json');
    const reply=(status,value)=>res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'private, no-store'}).end(JSON.stringify(value));
    if(!authorized)return reply(401,{});
    if(data.action==='list'){
      if(delayNext){delayNext=false;await new Promise(r=>setTimeout(r,450))}
      return reply(200,{items:data.live?live:pending,pending:pending.length,live:live.length});
    }
    if(data.action==='approve'){
      const post=pending.find(p=>p.id===data.id);
      if(!post)return reply(409,{});
      pending=pending.filter(p=>p!==post);live=[{...post,published:stamp+20},...live];return reply(200,{ok:true});
    }
    if(data.action==='logout'){authorized=false;return reply(200,{ok:true})}
    unexpected.push('Unexpected mock action '+data.action);return reply(400,{});
  }
  if(req.method!=='GET'||!assets.has(path)){unexpected.push(path);return res.writeHead(404).end()}
  const file=assets.get(path),type={'.html':'text/html','.css':'text/css','.mjs':'text/javascript'}[extname(file)];
  res.writeHead(200,{'Content-Type':type+'; charset=utf-8','Cache-Control':'private, no-store',
    'Content-Security-Policy':"default-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
    'Referrer-Policy':'no-referrer'}).end(readFileSync(resolve(root,file)));
});
async function run(){
  server.listen(0,'127.0.0.1');await once(server,'listening');origin='http://127.0.0.1:'+server.address().port;
  const opts={headless:true};
  if(process.env.BROWSER_PATH)opts.executablePath=process.env.BROWSER_PATH;
  if(engine==='chromium')opts.args=['--no-sandbox'];
  const browser=await pw[engine].launch(opts);
  try{
    for(const viewport of [{width:375,height:812},{width:390,height:844},{width:1280,height:900}]){
      authorized=true;pending=initial.slice();live=published.slice();
      const context=await browser.newContext({viewport,serviceWorkers:'block',isMobile:viewport.width<600,hasTouch:viewport.width<600,colorScheme:viewport.width===390?'dark':'light'});
      await context.route('**/*',route=>{
        const req=route.request();
        if(new URL(req.url()).origin!==origin||req.url().includes(fixtureSecret)||(req.postData()||'').includes(fixtureSecret)){
          unexpected.push('Unexpected outbound request');return route.abort();
        }
        // Chromium may request its own empty favicon; do not make a network request.
        if(new URL(req.url()).pathname==='/favicon.ico')return route.fulfill({status:204,body:''});
        return route.continue();
      });
      const page=await context.newPage();page.setDefaultTimeout(6000);
      page.on('pageerror',err=>errors.push(err.message));
      await page.addInitScript(()=>{
        Object.defineProperty(globalThis,'Translator',{value:undefined,writable:true,configurable:true});
        Object.defineProperty(AbortSignal,'timeout',{value:undefined,configurable:true});
        globalThis.translatorCalls=[];
        globalThis.translationMode='success';
      });
      await page.goto(origin+'/admin/');
      await page.locator('#item-en .glossary[open]').waitFor();
      assert.equal(await page.locator('#cards article').count(),5);
      assert.equal(await page.locator('#item-en .body').textContent(),initial[0].body);
      assert.equal(await page.locator('#item-en img').count(),0);
      assert.equal(await page.locator('#item-en .glossary li').count(),3);
      assert.equal(await page.locator('#item-zh .glossary li').count(),3);
      assert.equal(await page.locator('#item-de .glossary li').count(),3);
      assert.equal(await page.locator('#item-none .glossary[open]').count(),0);
      await page.locator('#item-none summary').click();
      assert.match(await page.locator('#item-none .glossary').innerText(),/Keine bekannten/);
      assert.equal(await page.locator('#item-pc .glossary').count(),0);
      assert.equal(await page.getByRole('button',{name:/Auf Deutsch/}).count(),0);
      assert.equal(await page.locator('html').getAttribute('translate'),'no');
      // Opening/closing the glossary never calls the admin API or translator.
      const before=requests.length;
      await page.locator('#item-en summary').click();await page.locator('#item-en summary').click();
      assert.equal(requests.length,before);
      assert.deepEqual(await page.evaluate(()=>translatorCalls),[]);
      assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
      const fits=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth &&
        [...document.querySelectorAll('.glossary')].every(n=>n.scrollWidth<=n.clientWidth+1));
      assert.ok(await fits(),'layout overflow at '+viewport.width);
      // Even if a translator exists, pending posts never offer or invoke it.
      await page.evaluate(()=>{
        globalThis.Translator={create:async opts=>{
          translatorCalls.push(opts);
          if(translationMode==='create-error')throw Error('unavailable');
          return {translate:async source=>{
            translatorCalls.push(source);
            if(translationMode==='translate-error')throw Error('translation failed');
            return 'Testübersetzung';
          },destroy(){translatorCalls.push('destroy')}};
        }};
      });
      await page.locator('#refresh').click();await page.locator('#item-en .glossary[open]').waitFor();
      assert.equal(await page.getByRole('button',{name:/Auf Deutsch/}).count(),0);
      assert.deepEqual(await page.evaluate(()=>translatorCalls),[]);
      // Published posts retain the optional browser translation; results remain separate.
      await page.locator('#live').click();await page.locator('#item-pub').waitFor();
      const beforePublic=requests.length;
      await page.evaluate(()=>{globalThis.savedTranslator=Translator;globalThis.Translator=undefined});
      await page.locator('#item-pub').getByRole('button',{name:/Auf Deutsch/}).click();
      await page.locator('#item-pub blockquote').getByText(/nicht verfügbar/).waitFor();
      assert.equal(await page.locator('#item-pub .glossary li').count(),2);
      await page.evaluate(()=>{globalThis.Translator=savedTranslator;translationMode='create-error'});
      await page.locator('#item-pub').getByRole('button',{name:/Auf Deutsch/}).click();
      await page.locator('#item-pub blockquote').getByText(/nicht verfügbar/).waitFor();
      await page.evaluate(()=>{translationMode='translate-error'});
      await page.locator('#item-pub').getByRole('button',{name:/Auf Deutsch/}).click();
      await page.locator('#item-pub blockquote').getByText(/nicht verfügbar/).waitFor();
      await page.evaluate(()=>{translationMode='success'});
      await page.locator('#item-pub').getByRole('button',{name:/Auf Deutsch/}).click();
      await page.locator('#item-pub blockquote').getByText('Testübersetzung',{exact:true}).waitFor();
      await page.locator('#item-pub').getByRole('button',{name:'Übersetzung ausblenden'}).click();
      assert.ok(await page.locator('#item-pub blockquote').isHidden());
      assert.ok(await page.locator('#item-pub .glossary').isVisible());
      await page.locator('#item-pubzh').getByRole('button',{name:/Auf Deutsch/}).click();
      await page.locator('#item-pubzh blockquote').getByText('Testübersetzung',{exact:true}).waitFor();
      const calls=await page.evaluate(()=>translatorCalls);
      assert.ok(calls.some(c=>c.sourceLanguage==='zh-Hans'&&c.targetLanguage==='de'));
      assert.ok(!JSON.stringify(calls).includes(fixtureSecret));
      assert.equal(requests.length,beforePublic);
      // Confirmation and approval still send only action + ID, not body/glossary.
      await page.locator('#pending').click();await page.locator('#item-en').waitFor();
      await page.locator('#item-en').getByRole('button',{name:'Freigeben'}).click();
      assert.match(await page.locator('#preview').innerText(),new RegExp(fixtureSecret));
      await page.locator('#cancel').click();
      assert.equal(await page.locator('#preview').textContent(),'');
      await page.locator('#item-en').getByRole('button',{name:'Freigeben'}).click();
      await page.keyboard.press('Escape');
      await page.locator('#decision').waitFor({state:'hidden'});
      assert.equal(await page.locator('#preview').textContent(),'');
      await page.locator('#item-de').getByRole('button',{name:'Freigeben'}).click();
      await page.locator('#confirm').click();await page.locator('#item-de').waitFor({state:'detached'});
      assert.deepEqual(requests.findLast(x=>x.action==='approve'),{action:'approve',id:'de'});
      // Simulated BFCache navigation: abort outstanding fetch, remove private DOM,
      // and only restore it after a new successful authenticated request.
      delayNext=true;
      const requestStart=requests.length;
      const waiting=page.waitForRequest(r=>r.url().endsWith('/api/forum-admin'));
      await page.locator('#refresh').click();
      await waiting;
      for(let attempt=0;delayNext&&attempt<50;attempt++)await new Promise(r=>setTimeout(r,10));
      assert.equal(delayNext,false,'delayed request must have reached local server');
      await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
      assert.equal(await page.locator('#cards').textContent(),'');
      assert.ok(await page.locator('#panel').isHidden());
      await page.waitForTimeout(550);
      assert.equal(await page.locator('#cards').textContent(),'');
      assert.ok(requests.length>=requestStart+1);
      await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
      await page.locator('#item-en').waitFor();
      await page.locator('#logout').click();await page.locator('#gate').waitFor({state:'visible'});
      assert.equal(await page.locator('#cards').textContent(),'');
      assert.ok(!(await page.locator('body').innerText()).includes(fixtureSecret));
      await page.locator('#retry').click();await page.getByText(/Sitzung ist abgelaufen/).waitFor();
      assert.equal(await page.locator('#cards article').count(),0);
      await context.close();
      console.log(engine+' '+viewport.width+'px: glossary, no translator/timeout, mixed languages, privacy, XSS, moderation, lifecycle and auth passed');
    }
    assert.deepEqual(unexpected,[]);assert.deepEqual(errors,[]);
    assert.ok(!JSON.stringify(requests).includes(fixtureSecret));
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
