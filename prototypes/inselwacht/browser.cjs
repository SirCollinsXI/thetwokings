'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');

const { setTimeout: delay } = require('node:timers/promises');

async function run() {
  const browser = await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
  const errors = [];
  const page = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  const messages = [];
  page.on('console', e => {
    const s = e.text();
    console.log(s.slice(0,400));
    if(/SCRIPT ERROR|^ERROR:|RuntimeError|Parse Error/.test(s)) errors.push(s);
    messages.push(s);
  });
  page.on('pageerror', err => {console.error(err.message); errors.push(err.message)});
  const wait = async pattern => {
    for(let i=0;i<180;i++) {
      if(errors.length) throw Error(errors.join(' '));
      if(messages.some(m => m.includes(pattern))) return;
      await delay(150);
    }
    throw Error('Missing '+pattern);
  };
  const tap = async (x,y) => {await page.touchscreen.tap(x,y);await delay(200)};
  try {
    await page.goto('http://127.0.0.1:8080/prototypes/inselwacht/');
    await wait('INSEL READY 1');
    await page.locator('main').waitFor({state:'hidden',timeout:12000});
    await delay(600);
    await page.screenshot({path:'insel-1.png'});
    for(let i=0;i<3;i++) await tap(195,535);
    await tap(270,811);
    await wait('INSEL TEST 1 3');
    await wait('INSEL RESULT 1 2');
    await tap(270,811);
    await page.setViewportSize({width:844,height:390});
    await delay(800);
    await page.screenshot({path:'insel-2.png'});
    for(const x of [393,393,424,424]) await tap(x,228);
    await tap(707,357);
    await wait('INSEL TEST 2 4');
    await wait('INSEL RESULT 2 2');
    // Opt into progress storage in this fresh test context. Reload on a smaller screen.
    await tap(82,36);
    await tap(560,280);
    await delay(2400);
    messages.length=0;
    await page.setViewportSize({width:320,height:568});
    await page.reload();
    await wait('INSEL READY 3');
    await delay(600);
    await page.screenshot({path:'insel-3.png'});
    // Return to the wanderer, select unlocked stone, fail with two and improve.
    await tap(42,27);
    await tap(55,155);
    await tap(121,494);
    await tap(160,333);
    await tap(160,333);
    await tap(229,541);
    await wait('INSEL TEST 1 4');
    await wait('INSEL RESULT 1 3');
    await tap(229,541);
    await tap(160,333);
    await tap(229,541);
    await wait('INSEL TEST 1 6');
    await wait('INSEL RESULT 1 2');
    // Next is the stego, then the trike. Use the actual touch controls for all 12 rounds.
    await page.setViewportSize({width:390,height:844});
    await delay(500);
    const plans = [
      ['ee','ee'], ['ss','ss'], ['si','si'], ['sss','sss'], ['','','','si','si'],
      ['sii','sii','si'], ['ei','ei','','eees','eees'], ['ee','ee','','ss','ss'],
      ['ss','ss','','si','si'], ['si','si','','ssi','ssi'], ['ei','ei','','eessi','eessi']
    ];
    for (const [j,plan] of plans.entries()) {
      messages.length=0;
      await tap(277,811);
      for (const [col,blocks] of plan.entries()) {
        for (const kind of blocks) {
          await tap(54+92*'esi'.indexOf(kind),754);
          await tap(195+(col-2)*30,542);
        }
      }
      if([6,10].includes(j)) await page.screenshot({path:'insel-'+(j+2)+'.png'});
      await tap(278,811);
      await wait('INSEL RESULT '+(j+2)+' 2');
    }
    await page.screenshot({path:'insel-finale.png'});
    // Enter the other track from a direct link after all twelve defensive levels.
    const openPath = async () => {
      messages.length = 0;
      await page.goto('http://127.0.0.1:8080/prototypes/inselwacht/?pfad=bruecke');
      await wait('BRUECKE READY 1');
      await page.locator('main').waitFor({state:'hidden',timeout:12000});
      await delay(500);
    };
    const tryPath = async (n, cost, result) => {
      messages.length = 0;
      await tap(275,811);
      await wait('BRUECKE TEST '+n+' '+cost);
      await wait('BRUECKE RESULT '+n+' '+result);
      await delay(300);
    };
    await openPath();
    await page.screenshot({path:'insel-weg1.png'});
    // The five large buttons place one block per tap, even on a narrow phone.
    for(const c of [0,1,2,3,4,4]) await tap(47+c*74,687);
    await tryPath(1,6,2);
    await tap(275,811);
    await page.screenshot({path:'insel-weg2.png'});
    await tryPath(2,6,3); // Original stairs collapse under the cannon.
    await page.screenshot({path:'insel-weg2-schaden.png'});
    await tap(275,811); await tap(255,542);
    await tryPath(2,7,2);
    await tap(275,811);
    for(const c of [0,1,2,3,4]) {
      await tap(195+(c-2)*30,542); await tap(195+(c-2)*30,542);
    }
    await page.screenshot({path:'insel-weg3.png'});
    await tryPath(3,10,2);
    await tap(275,811);
    // Exchange just the top left block. Two hits on bare earth leave a step.
    await tryPath(4,10,3);
    await tap(275,811); await tap(332,750); await tap(135,542);
    await tap(235,750); await tap(135,542);
    await tryPath(4,13,2);
    await page.screenshot({path:'insel-weg4.png'});
    await delay(1800);
    messages.length=0;
    await page.reload();
    await wait('BRUECKE READY 4');
    await delay(500);
    await tap(45,28); await tap(108,210);
    await wait('INSEL OPEN 12');
    await tap(45,28); await tap(108,210);
    await wait('BRUECKE OPEN 4');
    console.log('PASS Touch · Freie Fahrt, Spalten, Wiederaufbau, Postauto, beide Fortschritte');
    assert.deepEqual(errors,[]);
    console.log('PASS Touch · alle zwölf Prüfungen, Wiederholung, Speichern und Drehung');
  } catch (error) {
    await page.screenshot({path:'insel-error.png'}).catch(()=>{});
    throw error;
  } finally {

    await browser.close();
  }
}
run().catch(e=>{console.error(e);process.exitCode=1});
