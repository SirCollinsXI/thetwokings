'use strict';
// Touch emulation and synthetic orientation samples — no physical phone involved.
const assert = require('node:assert/strict');
const playwright = require('playwright-core');
const engine = process.argv[2] || 'chromium';
const base = new URL(process.env.BASE_URL || 'http://127.0.0.1:8080/prototypes/dino-ritt/');
assert(['chromium','webkit'].includes(engine));
const options = engine === 'chromium' && process.env.CHROME ? {executablePath:process.env.CHROME} : {};
const saveKey = 'ttk.coast-ride.v1';

async function runCase(browser, width, height, permission, test) {
  const page = await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,
    deviceScaleFactor:1,serviceWorkers:'block'});
  page.setDefaultTimeout(10500);
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  page.on('response', r => {if (r.status()>=400) errors.push(r.status()+' '+r.url());});
  const by = id => page.locator('#'+id);
  const tap = id => by(id).tap();
  const status = state => page.locator('#balance[data-state="'+state+'"]').waitFor({state:'visible'});
  const calls = () => page.evaluate(()=>window.orientationRequests);
  const snapshot = label => page.screenshot({path:'dino-ritt-'+engine+'-'+width+'-'+label+'.png'});
  const layout = async () => {
    const data = await page.evaluate(async () => {
      await document.fonts.ready;
      const rect = document.querySelector('#rideCanvas').getBoundingClientRect();
      return {viewport:innerWidth, width:document.documentElement.scrollWidth,
        left:rect.x, right:rect.right, height:rect.height};
    });
    assert(data.width<=data.viewport+1 && data.left>=-1 && data.right<=data.viewport+1 &&
      data.height>80, 'Mobile layout '+JSON.stringify(data));
  };
  await page.addInitScript(grant=>{
    window.orientationRequests=0;
    Object.defineProperty(window,'DeviceOrientationEvent',{configurable:true,value:class extends Event {
      static requestPermission() {
        window.orientationRequests++;
        return Promise.resolve(grant);
      }
    }});
  },permission);
  try {
    await test({page,by,tap,status,layout,calls,snapshot});
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,width+'×'+height,permission,test.name);
  } catch (e) {
    console.error('Last screen',await by('balance').getAttribute('data-state',{timeout:1000}).catch(()=>null),errors);
    await snapshot('failure').catch(()=>{});
    throw e;
  } finally { await page.close(); }
}

async function coastAndTilt({page,by,tap,status,layout,calls,snapshot}){
  await page.goto(new URL('?lang=de',base).href);
  await by('rideClassic').waitFor();
  for (const id of ['groom','equip','mount','forward','save']) await tap(id);
  const saved = await page.evaluate(k=>localStorage.getItem(k),saveKey);
  assert(saved && JSON.parse(saved).mounted && JSON.parse(saved).x>0,'classic ride saved');
  await tap('openBalance');
  await status('setup');
  await by('trustRide').waitFor();
  const trust = async () => Number((await by('trustRide').innerText()).match(/(\d+)\s*%/)?.[1]);
  const earned = await trust();
  assert(earned>55 && earned<=100,'grooming earns trust for the balance ride');
  await layout();
  await snapshot('start');
  assert.equal(await calls(),0);
  await tap('byTilt');
  await status('calibrate');
  const sample = (degrees,count) => page.evaluate(async ({degrees,count})=>{
    const a=(screen.orientation?.angle ?? window.orientation ?? 0)*Math.PI/180;
    const readings=[];
    for (let i=0;i<count;i++) {
      const e = new Event('deviceorientation');
      Object.assign(e,{beta:Math.sin(a)*degrees,gamma:Math.cos(a)*degrees});
      window.dispatchEvent(e);
      await new Promise(resolve=>setTimeout(resolve,40));
      readings.push(Number(document.querySelector('#balance').dataset.lean));
    }
    return readings;
  },{degrees,count});
  await sample(0,23);
  await status('run');
  assert.equal(await calls(),1);
  const right=await sample(18,14);
  assert(Math.max(...right)>0.05,'rightward balance response '+right.join(','));
  await layout();
  await snapshot('neigung');
  await tap('pauseRide');
  await status('pause');
  await tap('resumeTouch');
  await status('run');
  await tap('leftRide');
  await tap('rightRide');
  await tap('pauseRide');
  await status('pause');
  await tap('exitRide');
  await by('rideClassic').waitFor();
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),saveKey),saved);
  await tap('reset');
  await tap('load');
  assert.match(await by('mode').textContent(),/Sattel/);
  assert.equal(await calls(),1);
  await page.goto(new URL('?balance=1&lang=de',base).href);
  await status('setup');
  assert((await trust())>=earned,'earned trust survives a fresh page load');
  assert.equal(await calls(),0);
}

async function denial({page,by,tap,status,layout,calls,snapshot}){
  await page.goto(new URL('?balance=1&lang=de',base).href);
  await status('setup');
  assert.equal(await calls(),0);
  await by('riderChoice').selectOption('trex');
  await layout();
  await snapshot('start');
  await tap('byTilt');
  await status('denied');
  assert.equal(await calls(),1);
  await tap('byTouch');
  await status('run');
  await layout();
  await tap('rightRide');
  await snapshot('touch');
  await tap('pauseRide');
  await status('pause');
  assert.equal(await calls(),1);
}

async function languages({page,by,tap,status,layout,calls,snapshot}){
  await page.goto(new URL('?balance=1&lang=de',base).href);
  await status('setup');
  await by('riderChoice').selectOption('raptor');
  const labels = new Set();
  for(const lang of ['de','en','zh']) {
    await by('rideLang').selectOption(lang);
    await layout();
    labels.add(await by('byTilt').innerText());
  }
  assert.equal(labels.size,3,'translated sensor control');
  await snapshot('zh');
  await tap('byTouch');
  await status('run');
  await layout();
  await tap('pauseRide');
  await status('pause');
  assert.equal(await calls(),0);
}

async function throwAndReplay({page,by,tap,status,layout,calls,snapshot}){
  // Capture the share sheet locally. No OS handoff and no external recipient.
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'share',{configurable:true,value:async data=>{
      window.sharedClip = data.url;
    }});
    Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>true});
    window.audioStarts=0;
    for (const key of ['AudioContext','webkitAudioContext']){
      if(!window[key] || !Object.getOwnPropertyDescriptor(window,key)?.configurable) continue;
      const audio = new Proxy(window[key],{construct(target,args){
        window.audioStarts++;
        return Reflect.construct(target,args);
      }});
      Object.defineProperty(window,key,{configurable:true,value:audio});
    }
  });
  await page.goto(new URL('?balance=1&lang=de',base).href);
  await status('setup');
  assert.equal(await by('soundRide').getAttribute('aria-pressed'),'false');
  assert.equal(await page.evaluate(()=>window.audioStarts),0,'sound is opt-in');
  await tap('soundRide');
  assert.equal(await by('soundRide').getAttribute('aria-pressed'),'true');
  await tap('simpleRide');
  await tap('byTouch');
  await status('run');
  assert.equal(await by('balanceBar').isVisible(),false,'the rider is the only balance indicator');
  await by('rightRide').waitFor();
  // Recover once by countersteering. On the next slip, hold until thrown.
  const grip = expected => page.waitForFunction(value=>{
    const b = document.querySelector('#balance').dataset;
    return b.state==='run' && b.grip===value;
  },expected);
  await page.keyboard.down('d');
  await grip('slip');
  await page.keyboard.up('d');
  await page.keyboard.down('a');
  await grip('recover');
  await page.keyboard.up('a');
  await page.keyboard.down('d');
  await snapshot('rettung');
  await grip('slip');
  await snapshot('slip');
  await status('fall');
  await page.keyboard.up('d');
  await page.waitForFunction(()=>document.querySelector('#balance[data-state=fall][data-plonk="1"]'));
  await snapshot('kokosnuss');
  await status('fail');
  await layout();
  await snapshot('result');
  await tap('replayRide');
  await status('replay');
  await tap('skipRide');
  await status('fail');
  await tap('shareRide');
  await page.waitForFunction(()=>window.sharedClip);
  const clip = new URL(await page.evaluate(()=>window.sharedClip),base);
  assert.equal(clip.pathname,base.pathname);
  assert.equal(clip.searchParams.get('balance'),'1');
  assert(clip.searchParams.get('clip'),'the replay URL contains a clip');
  assert.equal(await calls(),0);
  // Also exercise the deployed link on the local test server before release.
  await page.goto(new URL(clip.search,base).href);
  await status('replay');
  await layout();
  await page.waitForFunction(()=>document.querySelector('#balance[data-state=replay][data-plonk="1"]'));
  assert.equal(await calls(),0,'no motion permission on a shared replay');
  assert.equal(await page.evaluate(()=>window.audioStarts),0,'no autoplay on a shared replay');
}

async function main(){
  const browser = await playwright[engine].launch(options);
  try {
    await runCase(browser,390,844,'granted',coastAndTilt);
    await runCase(browser,844,390,'denied',denial);
    await runCase(browser,320,568,'granted',languages);
    await runCase(browser,393,852,'granted',throwAndReplay);
  } finally { await browser.close(); }
}
main().catch(e=>{ console.error(e); process.exitCode=1; });
