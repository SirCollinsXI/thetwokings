'use strict';
// Run with node --test jarvis/blocks/circuit.test.cjs
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Use the same classic scripts as the browser even under a module-type parent.
const source = name => fs.readFileSync(path.join(__dirname, name), 'utf8');
const {cpu, board} = vm.runInThisContext('(function(module){\n' +
  source('../core.js') + '\n' + source('circuit.js') + '\nreturn {cpu:TTK8,board:Circuit};})()');
const load = src => cpu.create(cpu.assemble(src));
const good = board.correct;
const broken = Object.freeze(['OR', 'XOR', 'AND', 'AND', 'OR']);

test('Five visible signals and all eight truth table rows, in binary order', () => {
  assert.ok(Object.isFrozen(good));
  const rows = board.check(good);
  assert.equal(rows.length, 8);
  assert.deepEqual(rows.map(row => row.nodes.join('')),
    ['00000', '01000', '11000', '10011', '11000', '10011', '00101', '01101']);
  rows.forEach((row, i) => {
    const {a, b, cin, sum, cout, nodes, expectedSum, expectedCarry, ok} = row;
    assert.equal(a * 4 + b * 2 + cin, i);
    assert.deepEqual([sum, cout], [nodes[1], nodes[4]]);
    assert.equal(sum + 2 * cout, a + b + cin);
    assert.deepEqual([expectedSum, expectedCarry, ok], [sum, cout, true]);
  });
  assert.deepEqual(board.check(broken).map(row => row.ok),
    [true, true, true, true, true, true, false, false]);
});

test('All 243 builds checked by behaviour, including equivalent carry gates', () => {
  const valid = [];
  for (let i = 0; i < 3 ** 5; i++) {
    const gates = good.map((_, n) => ['XOR','AND','OR'][Math.floor(i / 3 ** n) % 3]);
    const rows = board.check(gates);
    for (const row of rows) {
      assert.equal(row.ok, row.sum + 2 * row.cout === row.a + row.b + row.cin);
    }
    if (rows.every(row => row.ok)) valid.push(gates);
  }
  assert.deepEqual(valid, [['XOR','XOR','AND','AND','XOR'], good]);
  const lucky = ['XOR','XOR','OR','AND','OR'];
  assert.equal(board.add(lucky, 5, 3).value, 8);
  assert.ok(board.check(lucky).some(row => !row.ok));
});

test('All 131072 ADD / SUB byte pairs agree with the reference, including each carry', () => {
  for (const sub of [false, true]) {
    for (let a = 0; a <= 255; a++) for (let b = 0; b <= 255; b++) {
      const expected = cpu.add(a, b, sub);
      const actual = board.add(good, a, b, sub);
      assert.equal(actual.value, expected.value);
      assert.equal(actual.carry, expected.carry);
      assert.equal(actual.bits.length, 8);
      for (let i = 0; i < 8; i++) {
        const bit = actual.bits[i], ref = expected.bits[i];
        assert.equal(bit.a, ref.a);
        assert.equal(bit.b, ref.b);
        assert.equal(bit.cin, ref.cin);
        assert.equal(bit.sum, ref.sum);
        assert.equal(bit.cout, ref.cout);
      }
    }
  }
});

test('Identical states on every tick, including flags, jumps, input, halt and wrap', () => {
  for (const [source, input] of [
    ['IN\nADD 1\nOUT\nSUB 1\nOUT\nHLT', 255],
    ['LDI 3\nOUT\nSUB 1\nJNZ 1\nHLT', 0],
    ['NOP\nJMP 15', 0]
  ]) {
    const ref = load(source), actual = load(source);
    for (let i = 0; i < 50; i++) {
      cpu.tick(ref, input);
      assert.equal(board.tick(actual, good, input), actual);
      assert.deepEqual(actual, ref);
    }
  }
});

test('OR in socket 1 changes the game from 8 to 9, only OUT updates the screen', () => {
  for (const [gates, result] of [[broken, 9], [good, 8]]) {
    const s = load('LDI 5\nADD 3\nOUT\nHLT');
    for (let tick = 1; tick <= 12; tick++) {
      board.tick(s, gates);
      assert.equal(s.cycles, tick);
      assert.equal(s.acc, tick < 3 ? 0 : tick < 6 ? 5 : result);
      assert.equal(s.out, tick < 9 ? 0 : result);
      assert.equal(s.halted, tick === 12);
    }
  }
});

test('A broken chain changes SUB, flags and branch decisions even at bit 7', () => {
  // 0 - 1 = 255. Using AND for the sum suppresses every bit, so JNZ falls through.
  const stuck = ['XOR','AND','AND','AND','OR'];
  for (const [gates, result] of [[stuck, 0], [good, 255]]) {
    const s = load('LDI 0\nSUB 1\nJNZ 4\nHLT\nOUT\nHLT');
    for (let i = 0; i < 15; i++) board.tick(s, gates);
    assert.deepEqual([s.acc, s.out, s.zero, s.carry, s.addr], result ?
      [255, 255, 0, 0, 5] : [0, 0, 1, 0, 3]);
  }
  const noCarry = ['XOR','XOR','AND','AND','AND'];
  const s = load('IN\nADD 1\nOUT');
  for (let i = 0; i < 9; i++) board.tick(s, noCarry, 255);
  assert.deepEqual([s.acc, s.out, s.zero, s.carry], [254, 254, 0, 0]);
});

test('Invalid data throws before an arithmetic tick mutates the state', () => {
  for (const bad of [2, -1, 0.1, '1', null, NaN]) {
    assert.throws(() => board.bit(good, bad, 0, 0), {code:'BIT'});
    assert.throws(() => board.bit(good, 0, bad, 0), {code:'BIT'});
    assert.throws(() => board.bit(good, 0, 0, bad), {code:'BIT'});
  }
  for (const bad of [256, -1, 0.1, '1', null, NaN]) {
    assert.throws(() => board.add(good, bad, 0), {code:'BYTE'});
    assert.throws(() => board.add(good, 0, bad), {code:'BYTE'});
  }
  const s = load('ADD 1');
  board.tick(s, good);
  board.tick(s, good);
  const old = {...s};
  for (const gates of [null, [], [...good, 'AND'], ['XOR','XOR','AND','AND','BAD']]) {
    assert.throws(() => board.tick(s, gates), {code:'GATE'});
    assert.deepEqual(s, old);
  }
});
