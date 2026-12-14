'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const listeners = new Map();
const eventTarget = {
  addEventListener(name, fn) { listeners.set(name, fn); },
  removeEventListener(name) { listeners.delete(name); }
};
const canvas = {
  ...eventTarget,
  width: 800,
  height: 500,
  style: {},
  getBoundingClientRect() { return { left: 0, top: 0, width: 800, height: 500 }; },
  getContext(kind) { return kind === '2d' ? {} : null; }
};
const context = {
  console,
  Float32Array,
  Math,
  Map,
  Set,
  performance: { now: () => 0 },
  requestAnimationFrame: () => 1,
  cancelAnimationFrame: () => {},
  ResizeObserver: class { observe() {} disconnect() {} },
  document: { ...eventTarget, hidden: false },
  window: {
    ...eventTarget,
    devicePixelRatio: 1,
    matchMedia: () => ({ matches: false })
  }
};
context.globalThis = context;
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../wilson-lernlabor/scene.js'), 'utf8'), context, { filename: 'scene.js' });

const scene = new context.window.WilsonScene(canvas);
assert.equal(scene.healthy, true);

function inspect(view) {
  scene.setCutaway(view === 'closed');
  scene.inspectMold(view, true);
  const objects = scene._scene();
  return {
    stage: scene.stage,
    parts: objects.filter(object => object.id === 'part'),
    cavity: objects.filter(object => ['cavity', 'cavitySection'].includes(object.mesh)),
    bores: objects.filter(object => object.mesh === 'ejectorBore'),
    ejectorPins: objects.filter(object => object.id === 'ejector' && object.mesh === 'pin')
  };
}

const nozzle = inspect('nozzle');
const ejector = inspect('ejector');
const pins = inspect('pins');
const closed = inspect('closed');
for (const [view, model] of Object.entries({ nozzle, ejector })) {
  assert.equal(model.stage, 'inspect-open');
  assert.equal(model.parts.length, 1, view + ': exactly one moulded part');
  assert(model.parts[0].p[0] < -1.5, view + ': part remains on moving/ejector half');
  assert.equal(model.cavity.length, 1, view + ': fixed-side cavity exists once');
  assert.equal(model.bores.length, 4, view + ': four ejector bores');
}
assert.equal(pins.stage, 'inspect-pins');
assert.equal(pins.parts.length, 1);
assert(pins.parts[0].p[0] > ejector.parts[0].p[0], 'ejector pins move the part away from the core');
assert.equal(pins.bores.length, 4);
assert.equal(pins.ejectorPins.length, 8, 'two visible pin segments at each of four positions');
assert.equal(closed.stage, 'close');
assert.equal(closed.parts.length, 0, 'cavity is empty before injection');
scene.destroy();

console.log('Open mould contains one part on the moving half, one cavity, four bores and four extending pins.');
