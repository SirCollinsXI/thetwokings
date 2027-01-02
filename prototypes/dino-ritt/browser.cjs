'use strict';
// Touch emulation and synthetic orientation samples — no physical phone involved.
const assert = require('node:assert/strict');
const playwright = require('playwright-core');
const engine = process.argv[2] || 'chromium';
const base = new URL(process.env.BASE_URL || 'http://127.0.0.1:8080/prototypes/dino-ritt/');
assert(['chromium','webkit'].includes(engine));
const options = engine === 'chromium' && process.env.CHROME ? {executablePath:process.env.CHROME} : {};
const saveKey = 'ttk.coast-ride.v1';

async function runCase(browser, width, height, permission, test, mobile=true) {
  const page = await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,
    deviceScaleFactor:1,serviceWorkers:'block'});
  page.setDefaultTimeout(10500);
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  page.on('response', r => {if (r.status()>=400) errors.push(r.status()+' '+r.url());});
  const by = id => page.locator('#'+id);
  const tap = id => mobile ? by(id).tap() : by(id).click();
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
    console.error('Last screen',await by('balance').evaluate(el=>({...el.dataset}),null,{timeout:1000}).catch(()=>null),errors);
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
  assert.equal(await by('easyRide').getAttribute('aria-pressed'),'true');
  assert.equal(await by('coast3d').getAttribute('href'),'../dino-kueste/?lang=de');
  const trust = async () => Number((await by('trustRide').innerText()).match(/(\d+)\s*%/)?.[1]);
  const earned = await trust();
  assert(earned>55 && earned<=100,'grooming earns trust for the balance ride');
  await layout();
  await snapshot('start');
  assert.equal(await calls(),0);
  await tap('byTilt');
  await status('calibrate');
  const sample = (degrees,count,forward=0) => page.evaluate(async ({degrees,count,forward})=>{
    const a=(screen.orientation?.angle ?? window.orientation ?? 0)*Math.PI/180;
    const readings=[];
    for (let i=0;i<count;i++) {
      const e = new Event('deviceorientation');
      Object.assign(e,{
        beta:Math.sin(a)*degrees-Math.cos(a)*forward,
        gamma:Math.cos(a)*degrees+Math.sin(a)*forward
      });
      window.dispatchEvent(e);
      await new Promise(resolve=>setTimeout(resolve,40));
      const {lean,pitch}=document.querySelector('#balance').dataset;
      readings.push([Number(lean),Number(pitch)]);
    }
    return readings;
  },{degrees,count,forward});
  await sample(0,23);
  await status('run');
  assert.equal(await calls(),1);
  const right=await sample(9,12,7);
  assert(right.some(([lean,pitch])=>lean>.05 && pitch>.05),
    'simultaneous roll and pitch response '+JSON.stringify(right));
  await layout();
  await snapshot('neigung');
  assert.equal(await by('balance').getAttribute('data-throttle'),'0.000','tilt cannot trigger a sprint');
  const centered=await sample(0,8);
  assert(centered.at(-1)[1]<right.at(-1)[1],'releasing the forward tilt reduces pitch');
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
  await tap('upRide');
  await tap('downRide');
  await tap('slowRide');
  await tap('fastRide');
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
    assert.equal(await by('coast3d').getAttribute('href'),'../dino-kueste/?lang='+lang);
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
  await tap('adventureRide');
  assert.equal(await by('balance').getAttribute('data-difficulty'),'adventure');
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
  // Cross the first root at walking speed, so this run exercises the
  // one-handed slip rather than the separate airborne landing test.
  await page.keyboard.down('s');
  await page.keyboard.down('d');
  await snapshot('rettung');
  await grip('slip');
  await snapshot('slip');
  await status('fall');
  await page.keyboard.up('d');
  await page.keyboard.up('s');
  await page.waitForFunction(()=>document.querySelector('#balance[data-state=fall][data-plonk="1"]'));
  await snapshot('kokosnuss');
  await status('fail');
  await layout();
  await snapshot('result');
  await by('fixRide').waitFor();
  await tap('replayRide');
  await status('replay');
  await tap('skipRide');
  await status('fail');
  await tap('shareRide');
  await page.waitForFunction(()=>window.sharedClip);
  const clip = new URL(await page.evaluate(()=>window.sharedClip),base);
  assert.equal(clip.pathname,base.pathname);
  assert.equal(clip.searchParams.get('balance'),'1');
  assert.match(clip.searchParams.get('clip'),/^3_/,'the replay uses the new take-off snapshot');
  assert.equal(await calls(),0);
  // Also exercise the deployed link on the local test server before release.
  await page.goto(new URL(clip.search,base).href);
  await status('replay');
  await layout();
  await page.waitForFunction(()=>document.querySelector('#balance[data-state=replay][data-plonk="1"]'));
  assert.equal(await calls(),0,'no motion permission on a shared replay');
  assert.equal(await page.evaluate(()=>window.audioStarts),0,'no autoplay on a shared replay');
  await page.goto(new URL('?balance=1&lang=de',base).href);
  await status('setup');
  await by('fixRide').waitFor();
  await tap('fixRide');
  await by('fixRide').waitFor({state:'hidden'});
  await page.reload();
  await status('setup');
  assert.equal(await by('fixRide').isVisible(),false,'the repaired strap remains fixed after reload');
  await by('recordsRide').locator('summary').tap();
  await tap('showBestRide');
  await status('replay');
  await tap('skipRide');
  await status('fail');
  assert.equal(await by('fixRide').isVisible(),false,'watching a record cannot damage gear');
  // An existing link from the coconut release must still play.
  await page.goto(new URL('?balance=1&lang=de&clip=1_0_10659_1_89_78_6009_23',base).href);
  await status('replay');
  await tap('skipRide');
  await status('fail');
  assert.equal(await calls(),0,'archived clips never request motion permission');
}

async function catchSaddle({page,by,tap,status,layout,calls,snapshot}){
  await page.goto(new URL('?balance=1&lang=de',base).href);
  await status('setup');
  await tap('adventureRide');
  await tap('practiceRide');
  await status('run');
  // Follow the same steering hints as the player. Sending key events from
  // inside the page avoids network round trips throughout a short flight.
  const flight = page.evaluate(()=>new Promise(resolve=>{
    const b=document.querySelector('#balance').dataset;
    const start=performance.now(), path=[];
    let held='';
    function steer(key){
      if(key===held)return;
      const send=(type,k)=>document.body.dispatchEvent(new KeyboardEvent(type,
        {key:k,code:'Key'+k.toUpperCase(),bubbles:true,cancelable:true}));
      if(held)send('keyup',held);
      if(key)send('keydown',key);
      held=key;
    }
    function pilot(){
      if(b.flight==='air'){
        if(path.at(-1)!==b.target)path.push(b.target);
        steer(({left:'a',right:'d',center:'ArrowDown'})[b.target] || '');
      }else steer('');
      if(b.state!=='run' || b.flight==='landed' || performance.now()-start>8500){
        steer('');
        resolve({path,landing:b.flight,state:b.state});
      }else requestAnimationFrame(pilot);
    }
    pilot();
  }));
  await page.waitForFunction(()=>{
    const b=document.querySelector('#balance').dataset;
    return (b.flight==='air' && b.target==='center')||b.state!=='run';
  });
  await snapshot('flug');
  const result=await flight;
  assert(result.path.some(t=>t==='left'||t==='right') && result.path.includes('center') &&
    result.landing==='landed','steer, recenter and absorb landing '+JSON.stringify(result));
  await status('won');
  await snapshot('landung');
  await layout();
  assert.equal(await calls(),0,'practice does not start the sensor');
}

async function flyByTilt({page,by,tap,status,layout,calls,snapshot}){
  await page.goto(new URL('?balance=1&route=practice&lang=de&difficulty=adventure',base).href);
  await status('setup');
  assert.equal(await by('routeRide').inputValue(),'practice');
  assert.equal(await by('balance').getAttribute('data-difficulty'),'adventure');
  await tap('byTilt');
  await status('calibrate');
  // Simulate a phone held at 30°, steering with the same two axes used
  // on the coastal path. No access to the game internals or keyboard.
  const path=await page.evaluate(()=>new Promise(resolve=>{
    const b=document.querySelector('#balance').dataset, seen=[];
    const start=performance.now();
    function move(){
      const target=b.flight==='air'?b.target:'';
      if(target && seen.at(-1)!==target)seen.push(target);
      const e=new Event('deviceorientation');
      const a=(screen.orientation?.angle ?? window.orientation ?? 0)*Math.PI/180;
      const side=target==='right'?13:target==='left'?-13:0;
      const back=30+(target==='center'?14:0);
      Object.assign(e,{beta:Math.cos(a)*back+Math.sin(a)*side,
        gamma:Math.cos(a)*side-Math.sin(a)*back});
      window.dispatchEvent(e);
      if(['won','fall','fail'].includes(b.state)||performance.now()-start>13500)
        resolve({seen,state:b.state});
      else requestAnimationFrame(move);
    }
    move();
  }));
  assert(path.seen.includes('right')&&path.seen.includes('center')&&path.state==='won',
    'tilt-only flight and landing '+JSON.stringify(path));
  assert.equal(await calls(),1);
  await layout();
  await snapshot('kippflug');
}

async function breedingAndCinema({page,by,tap,status,layout,calls,snapshot}){
  await page.goto(new URL('?balance=1&lang=de',base).href);
  await status('setup');
  const openStud=async()=>{
    if(!(await by('studMount').isVisible()))await tap('studOpen');
    await by('studMount').waitFor();
  };
  await openStud();
  const founder=await by('studMount').inputValue();
  await tap('studBreed');
  await openStud();
  const child=await by('studMount').inputValue();
  assert(child && child!==founder,'the hatchling becomes the active mount');
  await layout();
  await by('studMount').scrollIntoViewIfNeeded();
  await snapshot('nachwuchs');
  await page.reload();
  await status('setup');
  await openStud();
  assert.equal(await by('studMount').inputValue(),child,'active animal survives a page reload');
  await tap('studOpen');
  assert.equal(await by('routeRide').inputValue(),'coast');
  await by('routeRide').selectOption('ridge');
  assert.equal(await by('routeRide').inputValue(),'ridge');
  await tap('cinemaRide');
  await tap('byTouch');
  await status('run');
  await layout();
  assert.equal(await by('balance').getAttribute('data-cinema'),'true');
  assert.equal(await by('balanceBar').isVisible(),false,'cinema hides the gauge');
  await snapshot('kino');
  await tap('rideCanvas');
  await status('pause');
  assert.equal(await calls(),0);
}

async function desktopRide({page,by,tap,status,layout,calls,snapshot}){
  await page.goto(new URL('?balance=1&lang=de',base).href);
  await status('setup');
  await tap('wildRide');
  assert.equal(await by('wildRide').getAttribute('aria-pressed'),'true');
  await page.reload();
  await status('setup');
  assert.equal(await by('balance').getAttribute('data-difficulty'),'wild','difficulty survives reload');
  await tap('easyRide');
  await snapshot('menu');
  await tap('byTouch');
  await status('run');
  await layout();
  const axis=(key,lo,hi)=>page.waitForFunction(([k,a,b])=>{
    const v=Number(document.querySelector('#balance').dataset[k]);
    return v>=a && v<=b;
  },[key,lo,hi]);
  const box=await by('rideCanvas').boundingBox();
  const x=box.x+box.width*.5,y=box.y+box.height*.5;
  await page.mouse.move(x,y);
  await page.mouse.down();
  await page.mouse.move(x+52,y,{steps:4});
  await axis('lean',.2,1);
  await snapshot('maus');
  await page.mouse.up();
  await axis('lean',-.18,.18);
  await page.keyboard.down('w');
  await axis('throttle',.6,1);
  assert.equal(await by('balance').getAttribute('data-pitch'),'0.000','speed does not raise the rider');
  await page.keyboard.up('w');
  await axis('throttle',0,.08);
  await page.keyboard.down('Space');
  await axis('pitch',.6,1);
  await snapshot('aufstehen');
  await page.keyboard.up('Space');
  await axis('pitch',-1,-.28);
  assert(Number(await by('balance').getAttribute('data-throttle'))<.08,'spring does not speed up');
  await page.keyboard.down('s');
  await axis('throttle',-1,-.55);
  await page.keyboard.up('s');
  await page.keyboard.press('Escape');
  await status('pause');
  await tap('resumeTouch');
  await status('run');
  await axis('throttle',-.02,.02);
  await axis('pitch',-.02,.02);
  assert.equal(await calls(),0);
}

async function main(){
  const browser = await playwright[engine].launch(options);
  try {
    await runCase(browser,390,844,'granted',coastAndTilt);
    await runCase(browser,844,390,'denied',denial);
    await runCase(browser,320,568,'granted',languages);
    await runCase(browser,393,852,'granted',throwAndReplay);
    await runCase(browser,412,915,'granted',catchSaddle);
    await runCase(browser,402,874,'granted',flyByTilt);
    await runCase(browser,852,393,'denied',breedingAndCinema);
    await runCase(browser,1280,800,'denied',desktopRide,false);
  } finally { await browser.close(); }
}
main().catch(e=>{ console.error(e); process.exitCode=1; });
