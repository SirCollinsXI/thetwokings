'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const cpu = require('../core.js');
const circuit = require('./circuit.js');
const {clockBit, correct} = circuit;

test('All eight combinations of Q, D and WE at a rising edge', () => {
  for (const q of [0, 1]) for (const d of [0, 1]) {
    assert.equal(clockBit(q, d, 0), q);
    assert.equal(clockBit(q, d, 1), d);
  }
  // Store a one, hold it despite a zero on D, then write the zero.
  let q = clockBit(0, 1, 1);
  for (let i = 0; i < 32; i++) q = clockBit(q, 0, 0);
  assert.equal(q, 1);
  assert.equal(clockBit(q, 0, 1), 0);
});

test('A disconnected or non-binary signal is rejected even on a disabled input', () => {
  for (const bad of [2, -1, 0.1, '1', '0', true, false, undefined, null, NaN, Infinity, []]) {
    assert.throws(() => clockBit(bad, 1, 1), {code: 'BIT'});
    assert.throws(() => clockBit(1, bad, 0), {code: 'BIT'});
    assert.throws(() => clockBit(1, 1, bad), {code: 'BIT'});
  }
});

test('OUT and NOP write or retain all 65,536 pairs of stored and incoming bytes', () => {
  for (const op of ['NOP', 'OUT']) {
    const decoded = cpu.create(cpu.assemble(op));
    cpu.tick(decoded);
    cpu.tick(decoded);
    for (let out = 0; out < 256; out++) for (let acc = 0; acc < 256; acc++) {
      const state = {...decoded, out, acc, carry: out & 1, zero: Number(acc === 0)};
      const reference = {...state};
      cpu.tick(reference);
      assert.equal(circuit.tick(state, correct), state);
      assert.equal(state.out, op === 'OUT' ? acc : out);
      assert.deepEqual(state, reference);
    }
  }
});

test('Repeated IN, arithmetic, OUT and halt match the full CPU state at every edge', () => {
  const program = cpu.assemble('IN\nOUT\nIN\nADD 1\nOUT\nSUB 1\nHLT');
  for (let first = 0; first < 256; first++) {
    const state = cpu.create(program), reference = cpu.create(program);
    for (let tick = 1; tick <= 24; tick++) {
      const input = tick <= 3 ? first : 255 - first;
      cpu.tick(reference, input);
      circuit.tick(state, correct, input);
      assert.deepEqual(state, reference);
      assert.equal(state.out, tick < 6 ? 0 : tick < 15 ? first : (256 - first) & 255);
      assert.equal(state.halted, tick >= 21);
      assert.equal(state.cycles, Math.min(tick, 21));
    }
  }
});

test('The bit 3 probe and OUT share the same write edge, even when A changes again', () => {
  const state = cpu.create(cpu.assemble('LDI 5\nADD 3\nOUT\nLDI 0\nOUT\nHLT'));
  let q = 0;
  for (let edge=1; edge<=18; edge++) {
    const we = circuit.outEnable(state);
    assert.equal(we, Number(edge===9 || edge===15));
    q = clockBit(q, (state.acc >>> 3) & 1, we);
    circuit.tick(state, correct);
    assert.equal(q, (state.out >>> 3) & 1);
    assert.equal(q, Number(edge>=9 && edge<15));
    if (edge===6) assert.deepEqual([state.acc,state.out],[8,0]);
    if (edge===12) assert.deepEqual([state.acc,state.out],[0,8]);
  }
  assert.equal(circuit.outEnable(state),0);
});
