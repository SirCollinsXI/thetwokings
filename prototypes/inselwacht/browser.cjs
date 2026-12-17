'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const fs = require('node:fs');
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
    await wait('INSEL READY');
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
    assert.deepEqual(errors,[]);
    console.log('PASS Touch · Wandern und Stego · Hoch- und Querformat');
  } finally {
    fs.writeFileSync('insel-log.txt',messages.join('\n').slice(-4000));
    await browser.close();
  }
}
run().catch(e=>{console.error(e);process.exitCode=1});
