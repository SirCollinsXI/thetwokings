'use strict';
// WebGL + touch under emulation. Read the game's projected tap targets from
// its QA log. All game commands below are real touchscreen taps.
const {chromium} = require('playwright-core');
const {setTimeout: delay} = require('node:timers/promises');
const portrait = {width:390, height:844};
const landscape = {width:844, height:390};

async function run() {
  const browser = await chromium.launch({
    args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']
  });
  const page = await browser.newPage({
    viewport:portrait, isMobile:true, hasTouch:true, deviceScaleFactor:1,
    serviceWorkers:'block'
  });
  let map, revision=0;
  const events=[], errors=[];
  page.on('console', event => {
    const line=event.text();
    if(line.startsWith('MAP3D ')) {
      map=JSON.parse(line.slice(6));
      revision++;
      return;
    }
    if(/SCRIPT ERROR|^ERROR:|RuntimeError|Parse Error|WebGL context lost/i.test(line)) errors.push(line);
    if(line.startsWith('WEHRGANG ')) events.push(line.slice('WEHRGANG '.length).trim());
    console.log(line.slice(0,240));
  });
  page.on('pageerror',err=>errors.push(err.message));
  page.on('response',r=>{if(r.status()>=400) errors.push(r.status()+' '+r.url());});

  async function until(ready, description) {
    const deadline=Date.now()+45000;
    while(Date.now()<deadline) {
      if(errors.length) throw Error(errors.join('\n'));
      if(ready()) return;
      await delay(100);
    }
    throw Error('Zeitlimit bei '+description+' · letzte Signale '+events.slice(-8).join(', ')+
      ' · Ziele '+Object.keys(map||{}).join(', '));
  }
  async function image(name) {
    await page.screenshot({path:'wehrgang-'+name+'.jpg',type:'jpeg',quality:88});
  }
  async function tap(id, expected=id, next=id) {
    await until(()=>map && map[id], 'Schaltfläche '+id);
    const {width,height}=page.viewportSize();
    const [u,v]=map[id];
    if(!(u>0&&u<1&&v>0&&v<1)) throw Error('Ziel außerhalb der Ansicht '+id+' '+[u,v]);
    const start=events.length, previous=revision;
    await page.touchscreen.tap(u*width,v*height);
    await until(()=>events.slice(start).some(e=>e===expected || e.startsWith(expected+' ')),expected);
    if(next) await until(()=>revision>previous && map[next], 'neue Ansicht '+next);
    return start;
  }
  async function finish(id) {
    const start=await tap(id,'DONE '+id,'retry');
    await until(()=>events.slice(start).some(e=>/^WON [123]$/.test(e)),'Sieg nach '+id);
  }

  try {
    await page.addInitScript(()=>{
      Object.defineProperty(window,'DeviceOrientationEvent',{value:class extends Event {
        static requestPermission(){ return Promise.resolve('granted'); }
      }});
    });
    await page.goto('http://127.0.0.1:8080/prototypes/wehrgang/?qa=1');
    await until(()=>events.includes('READY') && map?.aspect<.55,'Hochformat');
    await page.locator('main').waitFor({state:'hidden',timeout:12000});
    await image('01-insel');
    await tap('missions','missions','m1');
    await image('10-ziele');
    await tap('m1','m1','help');
    await tap('help','help','close');
    await image('02-hilfe');
    await tap('close','close','zoom');
    await tap('zoom','zoom','p1,0');
    await tap('0');
    await tap('p1,0','PLACED 1 0','view');
    await tap('undo');
    await tap('redo');
    await tap('share','share',null);
    const link=page.locator('#wehrgang-link');
    await link.waitFor({timeout:8000});
    const plan=new URL(await link.inputValue());
    if(plan.hash!=='#plan=AABYBojX'||plan.search) throw Error('Bauplan-Link '+plan.href);
    await image('11-plan');
    await page.getByRole('button',{name:'Fertig',exact:true}).tap();
    await image('03-raster');
    await tap('view');
    await tap('park','DONE park','walk');
    await image('04-autodach');
    await tap('walk','DONE walk','drive');
    await finish('drive');
    await image('05-sieg-dach');
    console.log('PASS Hochformat · Autodach, Wanderer, Durchfahrt');

    await tap('retry','retry','zoom');
    await tap('missions','missions','m2');
    await tap('m2','m2','zoom');
    await page.setViewportSize(landscape);
    await until(()=>map.aspect>2 && map.zoom,'Querformat');
    await tap('zoom','zoom','p-1,0');
    await tap('1');
    for(let i=0;i<4;i++) await tap('p-1,0','PLACED -1 0','p-1,0');
    await image('06-turm');
    await tap('5');
    await tap('p-1,0','DONE tip','view');
    await tap('view');
    await image('07-bruecke');
    await tap('drive','DONE drive','walk');
    await finish('walk');
    await image('08-sieg-bruecke');
    await tap('retry','retry','zoom');
    await tap('zoom','zoom','p-1,0');
    await tap('missions','missions','m3');
    await tap('m3','m3','zoom');
    await tap('zoom','zoom','p-1,0');
    await tap('2');
    await tap('p-1,0','PLACED -1 0','0');
    await tap('0');
    await tap('p1,0','PLACED 1 0','view');
    await tap('view');
    await tap('fire','DONE fire','park');
    await tap('park','DONE park','walk');
    await tap('walk','DONE walk','drive');
    await finish('drive');
    await image('09-eisen');
    const awards=events.filter(e=>e.startsWith('WON ')).join(',');
    if(awards!=='WON 2,WON 2,WON 3') throw Error('Unerwartete Kronen '+awards);
    const testURL=new URL(page.url());
    testURL.hash='plan=AABYEiHqKyN6mV';
    const seq=events.length;
    await page.setViewportSize(portrait);
    await page.goto('about:blank');
    map=null;
    await page.goto(testURL.href);
    await until(()=>events.slice(seq).includes('READY') && map?.['5'],'Geteilter Turm');
    await page.locator('main').waitFor({state:'hidden',timeout:12000});
    await tap('5');
    const btn=page.locator('#wehrgang-tilt');
    await page.locator('#wehrgang-tilt[data-state="ready"]:enabled').waitFor({timeout:5000});
    await image('12-neigen');
    await btn.tap();
    await page.locator('#wehrgang-tilt[data-state="calibrate"]').waitFor({timeout:5000});
    const states=await page.evaluate(async ()=>{
      const button=document.querySelector('#wehrgang-tilt');
      const trace=[];
      const a=(screen.orientation?.angle||0)*Math.PI/180;
      let armed=false;
      for(let j=0;j<90;j++){
        const state=button.dataset.state;
        if(trace.at(-1)!==state) trace.push(state);
        if(state==='armed') armed=true;
        if(state==='sent'||state==='fallback'||button.hidden) break;
        const deg=armed?26:0;
        const e=new Event('deviceorientation');
        Object.assign(e,{beta:Math.sin(a)*deg,gamma:Math.cos(a)*deg});
        window.dispatchEvent(e);
        await new Promise(resolve=>setTimeout(resolve,45));
      }
      return trace;
    });
    console.log('Sensor states',states.join(','));
    if(!states.includes('armed') || !states.includes('hold')) throw Error('Neigung '+states);
    await until(()=>events.slice(seq).includes('DONE tip'),'Kippen per simuliertem Sensor');
    console.log('PASS Bauplan und simulierte Neigung');
    console.log('PASS Beschuss · Eisenschutz und drei Kronen');
    if(errors.length) throw Error(errors.join('\n'));
    console.log('PASS Querformat · Kippbrücke, Durchfahrt, Wanderer');
  } catch(error) {
    console.error('Letzte Ziele',JSON.stringify(map),'Signale',events.slice(-12));
    await image('fehler').catch(()=>{});
    throw error;
  } finally {
    await browser.close();
  }
}

run().catch(error=>{console.error(error); process.exitCode=1;});
