'use strict';
// Synthetic samples and a manual clock, no hardware or permission needed.
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const source = fs.readFileSync(__dirname + '/sensor.js', 'utf8');

function fixture(angle = 0, permission = 'granted') {
  const timers = new Map(), states = [];
  let time = 0, prompts = 0;
  const orientation = Object.assign(new EventTarget(), {angle});
  const window = Object.assign(new EventTarget(), {
    screen:{orientation}, isSecureContext:true,
    DeviceOrientationEvent: {
      requestPermission() {
        prompts++;
        return typeof permission === 'function' ? permission() : Promise.resolve(permission);
      }
    }
  });
  const document = {hidden:false};
  vm.runInNewContext(source, {
    window, document, performance:{now:() => time},
    setTimeout(fn, ms) { timers.set(fn, time + ms); return fn; },
    clearTimeout(id) { timers.delete(id); }
  });
  const sensor = new window.RideSensor(state => states.push(state));
  function wait(ms) {
    const until = time + ms;
    while (timers.size) {
      const [fn,deadline] = [...timers].sort((a,b) => a[1]-b[1])[0];
      if (deadline > until) break;
      timers.delete(fn);
      time = deadline;
      fn();
    }
    time = until;
  }
  function sample(beta = 0, gamma = 0) {
    window.dispatchEvent(Object.assign(new Event('deviceorientation'), {beta,gamma}));
  }
  assert.equal(sensor.value,0);
  assert.equal(prompts,0);
  return {sensor,states,sample,wait,window,document,timers,orientation,prompts:()=>prompts};
}

test('permission in direct gesture, sparse neutral sample, relative tilt and re-centering',async () => {
  const t = fixture();
  const p = t.sensor.start();
  assert.equal(t.prompts(),1);
  await p;
  t.sample(0,20);
  t.wait(500);
  assert.deepEqual(t.states,['asking','calibrate','ready']);
  t.sample(0,21.5);
  t.wait(200);
  assert.equal(t.sensor.value,0);
  t.sample(0,29.5);
  t.wait(400);
  assert.ok(t.sensor.value > .49 && t.sensor.value <= .5);
  t.sensor.zero();
  assert.equal(t.sensor.value,0);
  t.sample(0,29.5);
  t.wait(500);
  assert.equal(t.sensor.value,0);
  assert.equal(t.prompts(),1);
  t.sample(0,0);
  t.wait(400);
  assert.ok(t.sensor.value < -.99);
  t.sensor.stop();
  t.sample(0,60);
  assert.equal(t.sensor.value,0);
  assert.equal(t.timers.size,0);
});

test('screen-relative left/right in both phone orientations, upright wrap and Android path',async () => {
  for (const [angle, beta, gamma, baseline] of [
    [0,0,23,0],[90,23,0,0],[180,0,-23,0],[270,-23,0,0],[-90,-23,0,0],
    [0,68,89.9,90],[0,112,-89.9,90]
  ]) {
    const t = fixture(angle);
    t.window.DeviceOrientationEvent = {};
    await t.sensor.start();
    t.sample(baseline,0);
    t.wait(600);
    t.sample(beta,gamma);
    t.wait(500);
    assert.ok(t.sensor.value > .99 && t.sensor.value <= 1);
    t.sample(baseline ? beta : -beta,-gamma);
    t.wait(500);
    assert.ok(t.sensor.value < -.99 && t.sensor.value >= -1);
    assert.equal(t.prompts(),0);
    t.sensor.stop();
  }
});

test('rotation resets neutral, unstable readings defer start, late events never rearm',async () => {
  const t = fixture();
  await t.sensor.start();
  t.sample();
  t.wait(350);
  t.sample(0,15);
  t.wait(200);
  assert.equal(t.states.at(-1),'calibrate');
  t.wait(300);
  t.orientation.angle = 90;
  t.orientation.dispatchEvent(new Event('change'));
  assert.equal(t.states.at(-1),'calibrate');
  t.sample(25,0);
  t.wait(500);
  t.sample(45,0);
  t.wait(400);
  assert.ok(t.sensor.value > .99);
  t.orientation.angle = 0;
  t.sample();
  assert.equal(t.sensor.value,0);
  t.sensor.stop();
  t.wait(6000);
  assert.equal(t.states.at(-1),'calibrate');
  assert.equal(t.timers.size,0);
});

test('legacy iOS angle fallback and listener cleanup',async () => {
  const t = fixture();
  delete t.window.screen.orientation;
  t.window.orientation = -90;
  await t.sensor.start();
  t.sample();
  t.wait(600);
  t.sample(-24,0);
  t.wait(450);
  assert.ok(t.sensor.value > .99);
  t.window.orientation = 0;
  t.window.dispatchEvent(new Event('orientationchange'));
  assert.equal(t.sensor.value,0);
  t.sensor.stop();
  t.window.dispatchEvent(new Event('orientationchange'));
  assert.equal(t.timers.size,0);
});

test('missing API, insecure page, withheld permissions, null events and signal loss',async () => {
  for (const condition of ['unsupported','http','denied','throws','null','lost','hidden']) {
    const t = fixture(0,condition==='denied'?'denied':condition==='throws'?()=>{throw Error();}:'granted');
    if(condition==='unsupported') delete t.window.DeviceOrientationEvent;
    if(condition==='http') t.window.isSecureContext = false;
    if(condition==='hidden') t.document.hidden = true;
    await t.sensor.start();
    if(condition==='null') t.sample(null,0);
    if(condition==='lost') {
      t.sample();
      t.wait(700);
      t.sample(0,-25);
      t.wait(700);
      assert.ok(t.sensor.value < -.99);
    }
    t.wait(14000);
    assert.equal(t.states.at(-1),['denied','throws'].includes(condition)?'denied':
      ['lost','hidden'].includes(condition)?'lost':'missing');
    assert.equal(t.sensor.value,0);
    assert.equal(t.timers.size,0);
  }
});

test('late permission cannot restart a cancelled sensor or supersede another tap',async () => {
  const replies=[];
  const t = fixture(0,()=>new Promise(resolve=>replies.push(resolve)));
  const a = t.sensor.start();
  t.sensor.stop();
  replies[0]('granted');
  await a;
  assert.deepEqual(t.states,['asking']);
  const b=t.sensor.start(), c=t.sensor.start();
  replies[2]('granted');
  await c;
  t.sample();
  t.wait(500);
  replies[1]('denied');
  await b;
  assert.equal(t.states.at(-1),'ready');
  t.sensor.stop();
  assert.equal(t.timers.size,0);
});

test('forward speeds up, back cushions, in upright and both landscape orientations',async () => {
  for (const [angle,neutral,forward,back] of [
    [0,[0,0],[-18,0],[18,0]], [0,[50,0],[32,0],[68,0]],
    [180,[-50,0],[-32,0],[-68,0]],
    [90,[0,-50],[0,-32],[0,-68]],
    [-90,[0,50],[0,32],[0,68]], [270,[0,50],[0,32],[0,68]],
    // Crossing vertical in landscape can flip beta by 180° and reverse gamma.
    [90,[0,-85],[0,-67],[180,77]], [270,[0,85],[0,67],[180,-77]],
    [0,[90,0],[72,0],[108,0]]
  ]) {
    const t=fixture(angle);
    assert.equal(t.sensor.pitch,0);
    await t.sensor.start();
    t.sample(...neutral);t.wait(500);
    assert.equal(t.sensor.pitch,0);
    t.sample(...forward);
    assert.equal(t.sensor.pitch,0);
    t.wait(40);
    assert.ok(t.sensor.pitch>.3 && t.sensor.pitch<.75);
    t.wait(500);
    assert.ok(t.sensor.pitch>.99 && t.sensor.pitch<=1);
    assert.equal(t.sensor.value,0);
    t.sample(...back);t.wait(500);
    assert.ok(t.sensor.pitch<-.99 && t.sensor.pitch>=-1);
    assert.equal(t.sensor.value,0);
    t.sensor.stop();assert.equal(t.sensor.pitch,0);
  }
});

test('both controls are independent across Euler wrap, neutral jitter and an edge-on device',async () => {
  const t=fixture();
  await t.sensor.start();
  t.sample(179,0);t.wait(500);t.sample(-179.5,0);t.wait(200);
  assert.equal(t.sensor.pitch,0);
  t.sample(170,-25);t.wait(500);
  assert.ok(t.sensor.value>.99 && t.sensor.pitch>.4 && t.sensor.pitch<.6);
  t.sample(0,90);t.wait(500);
  assert.ok(t.sensor.value>.99 && Math.abs(t.sensor.pitch)<.001);
  t.sensor.zero();
  t.sample(0,90);t.wait(600);
  assert.equal(t.states.at(-1),'calibrate');
  t.sample(0,0);t.wait(600);t.sample(-20,25);t.wait(500);
  assert.ok(t.sensor.value>.99 && t.sensor.pitch>.99);
  t.wait(12000);
  assert.equal(t.states.at(-1),'lost');
  assert.equal(t.sensor.pitch,0);
});

test('pitch must be still on calibration and resets on reorientation or manual zero',async () => {
  const t=fixture();
  await t.sensor.start();
  t.sample(15);t.wait(350);t.sample(45);t.wait(200);
  assert.equal(t.states.at(-1),'calibrate');
  t.wait(300);assert.equal(t.states.at(-1),'ready');
  t.sample(43.2);t.wait(200);assert.equal(t.sensor.pitch,0);
  t.sample(27);t.wait(450);assert.ok(t.sensor.pitch>.99);
  t.orientation.angle=90;
  t.orientation.dispatchEvent(new Event('change'));
  assert.equal(t.sensor.pitch,0);
  t.sample(0,-46);t.wait(550);
  t.sample(0,-36.5);t.wait(430);
  assert.ok(t.sensor.pitch>.49 && t.sensor.pitch<=.5);
  t.sensor.zero();assert.equal(t.sensor.pitch,0);
  t.sample(0,-36.5);t.wait(500);
  assert.equal(t.prompts(),1);
  assert.equal(t.sensor.pitch,0);
  t.sensor.stop();
});
