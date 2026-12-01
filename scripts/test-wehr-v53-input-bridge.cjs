'use strict';
// Exercise functions extracted from the actual shipped engine, not a rewritten
// input implementation. The test uses only Node's built-in assert/fs/vm modules.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const directory = path.join(__dirname, '../das-wehr');
const original = fs.readFileSync(path.join(directory, 'engine-ebd65656d2b42250.js'), 'utf8');
const html = fs.readFileSync(path.join(directory, 'index.html'), 'utf8');
const engine = html.match(/src="(engine-[0-9a-f]{16}\.js)"/);
assert.ok(engine, 'Active engine reference must be present');
const patched = fs.readFileSync(path.join(directory, engine[1]), 'utf8');
const guard = 'if(evt.pointerType==="touch")return;';

function section(source, start, end) {
  const at = source.indexOf(start);
  assert.ok(at >= 0 && source.indexOf(start, at + start.length) < 0, 'Unique function start: ' + start);
  const finish = source.indexOf(end, at + start.length);
  assert.ok(finish > at, 'Function end: ' + end);
  return source.slice(at, finish);
}

// The separate integrity check accounts for the reviewed audio corrections.
// This assertion keeps the complete mouse-move callback pinned to its original
// implementation plus the touch guard.
const moveStart = 'function _godot_js_input_mouse_move_cb(callback){';
const moveEnd = 'function _godot_js_input_mouse_wheel_cb';
assert.equal(section(patched, moveStart, moveEnd).replace(guard, ''),
  section(original, moveStart, moveEnd), 'Touch guard is the only mouse callback change');

function bind(source) {
  const callbacks = [], listeners = new Map(), heap = new Map();
  const canvas = {width: 800, height: 400,
    getBoundingClientRect: () => ({x: 10, y: 20, width: 400, height: 200}), focus() {}};
  const window = {document: {pointerLockElement: null}};
  const sandbox = {
    window, GodotConfig: {canvas},
    GodotRuntime: {
      get_func: id => (...args) => callbacks.push({id, args}),
      setHeapValue: (address, value, type) => heap.set(address, {value, type})
    },
    GodotEventListeners: {add: (target, type, callback, options) => listeners.set(type, {target, callback, options})}
  };
  vm.createContext(sandbox);
  const inputSource = source.slice(source.indexOf('var GodotInput={'));
  const computePosition = section(inputSource, 'computePosition:function(evt,rect){', '},onKeyEvent:').split(':').slice(1).join(':') + '}';
  const getModifiers = section(inputSource, 'getModifiers:function(evt){', '},computePosition:').split(':').slice(1).join(':') + '}';
  const move = section(source, 'function _godot_js_input_mouse_move_cb(callback){', 'function _godot_js_input_mouse_wheel_cb');
  const touch = section(source, 'function _godot_js_input_touch_cb(callback,ids,coords){', 'function _godot_js_input_vibrate_handheld');
  vm.runInContext('var GodotInput = {computePosition:' + computePosition + ',getModifiers:' + getModifiers + '};' + move + touch +
    ';_godot_js_input_mouse_move_cb(1);_godot_js_input_touch_cb(2,128,1024);', sandbox);
  assert.equal(listeners.get('pointermove').target, window);
  assert.equal(listeners.get('pointermove').options, false);
  return {callbacks, listeners, heap, canvas, window};
}

function event(values) {
  return {pointerType: 'mouse', clientX: 210, clientY: 120, movementX: 0, movementY: 0,
    shiftKey: false, altKey: false, ctrlKey: false, metaKey: false, pressure: 0, ...values};
}

const report = {mouseCallbackOnlyTouchGuard: true, cases: []};
for (const [label, source, expectedMouseCalls] of [['original', original, 1], ['patched', patched, 0]]) {
  const runtime = bind(source);
  const touchPointer = event({pointerType: 'touch', clientX: 70, clientY: 50, movementX: 22, movementY: 2, pressure: .8});
  runtime.listeners.get('pointermove').callback(touchPointer);
  assert.equal(runtime.callbacks.filter(c => c.id === 1).length, expectedMouseCalls, label + ' touch-to-mouse path');
  if (label === 'original') assert.deepEqual(runtime.callbacks[0].args, [120, 60, 44, 4, 0, .8]);
  let prevented = false;
  runtime.listeners.get('touchmove').callback({changedTouches: [{identifier: 9, clientX: 70, clientY: 50}],
    cancelable: true, preventDefault() { prevented = true; }});
  assert.deepEqual(runtime.callbacks.filter(c => c.id === 2).map(c => c.args), [[2, 1]], label + ' native touch path stays active');
  assert.deepEqual(runtime.heap.get(128), {value: 9, type: 'i32'});
  assert.deepEqual(runtime.heap.get(1024), {value: 120, type: 'double'});
  assert.deepEqual(runtime.heap.get(1032), {value: 60, type: 'double'});
  assert.equal(prevented, true);
  report.cases.push({engine: label, touchPointerMouseCalls: expectedMouseCalls, touchCallbackCalls: 1});
}

const samples = [
  ['mouse, density and modifier scaling', event({movementX: 11, movementY: -3, shiftKey: true, ctrlKey: true}), [400, 200, 22, -6, 5, 0]],
  ['pen and pressure preserved', event({pointerType: 'pen', clientX: 110, clientY: 70, movementX: -4, movementY: 6, pressure: .65, altKey: true, metaKey: true}), [200, 100, -8, 12, 10, .65]],
  ['pointer-lock style stationary coordinates', event({movementX: -23, movementY: 9}), [400, 200, -46, 18, 0, 0]],
  ['unspecified pointer type preserved', event({pointerType: undefined, movementX: 3, movementY: 1}), [400, 200, 6, 2, 0, 0]]
];
for (const [name, sample, expected] of samples) {
  for (const source of [original, patched]) {
    const runtime = bind(source);
    if (name.startsWith('pointer-lock')) runtime.window.document.pointerLockElement = runtime.canvas;
    runtime.listeners.get('pointermove').callback(sample);
    assert.equal(runtime.callbacks.length, 1, name);
    assert.deepEqual(runtime.callbacks[0].args, expected, name);
  }
  report.cases.push({name, preserved: true});
}
const runtime = bind(patched);
runtime.listeners.get('pointermove').callback(event({pointerType: 'touch', movementX: 0, movementY: 0}));
assert.equal(runtime.callbacks.length, 0, 'Zero-motion touch pointers are also excluded from the mouse path');
report.cases.push({name: 'zero-motion touch pointer filtered', passed: true});
console.log('PASS shipped engine pointer guard', JSON.stringify(report, null, 2));
