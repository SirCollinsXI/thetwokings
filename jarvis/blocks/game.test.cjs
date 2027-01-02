'use strict';
// Run with node --test jarvis/blocks/game.test.cjs
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = name => fs.readFileSync(path.join(__dirname, name), 'utf8');
const game = vm.runInThisContext('(function(module){\n' +
  ['../core.js', 'circuit.js', 'game.js'].map(source).join('\n') + '\nreturn BridgeGame;})()');
const good = game.presets[1].gates;
const repaired = game.presets[0].source;
function advance(g, count, input) {
  for (let i = 0; i < count; i++) assert.equal(game.tick(g, input), g);
  return g;
}

test('Four independent presets, gate snapshots, initial goals and assembly errors', () => {
  assert.equal(game.presets.length, 4);
  for (const [index, goal] of [8, 8, 4, 8].entries()) {
    const {source, gates} = game.presets[index];
    const draft = gates.slice();
    const g = game.create(index, source, draft);
    draft[0] = 'AND';
    assert.deepEqual(g.gates, gates);
    assert.deepEqual([g.goal, g.crowns, g.won, g.trace, g.cpu.cycles], [goal, 0, false, null, 0]);
  }
  assert.throws(() => game.create(4), RangeError);
  assert.throws(() => game.create(0, 'LDI 5\nADD 16'), {code:'RANGE', line:2});
  assert.throws(() => game.create(1, repaired, []), {code:'GATE'});
});

test('Broken gate gives 9, missing OUT leaves 8 in ACC, neither wins', () => {
  const a = advance(game.create(0), 12);
  assert.deepEqual([a.valid, a.cpu.out, a.won], [false, 9, false]);
  const b = advance(game.create(1), 9);
  assert.deepEqual([b.valid, b.cpu.acc, b.sumReady, b.cpu.out, b.delivered, b.won],
    [true, 8, true, 0, false, false]);
});

test('Repairs require ADD on tick 6, OUT on 9, HLT on 12 and a valid full adder', () => {
  for (const index of [0, 1]) {
    const g = game.create(index, repaired, good);
    for (let t = 1; t <= 12; t++) {
      game.tick(g);
      assert.deepEqual(g.trace, t < 6 ? null : {a:5, b:3, subtract:false});
      assert.equal(g.sumReady, t >= 6);
      assert.equal(g.delivered, t >= 9);
      assert.equal(g.won, t === 12);
    }
    const lucky = advance(game.create(index, repaired, ['XOR','XOR','OR','AND','OR']), 12);
    assert.deepEqual([lucky.cpu.out, lucky.valid, lucky.won], [8, false, false]);
    const equiv = advance(game.create(index, repaired, ['XOR','XOR','AND','AND','XOR']), 12);
    assert.equal(equiv.won, true);
  }
});

test('No literal, stale, reversed or overwritten result can bypass the tasks', () => {
  for (const src of [
    'LDI 8\nOUT\nHLT', 'LDI 8\nOUT\nLDI 5\nADD 3\nHLT',
    'LDI 3\nADD 5\nOUT\nHLT', 'LDI 5\nADD 3\nLDI 8\nOUT\nHLT',
    'LDI 5\nADD 3\nOUT\nLDI 4\nOUT\nHLT', 'LDI 5\nADD 3\nOUT\nJMP 3'
  ]) {
    const g = advance(game.create(1, src), 60);
    assert.equal(g.won, false, src);
  }
});

test('Crown Hunt locks program bytes and accepts equivalent assembly', () => {
  const src = game.presets[2].source;
  for (const changed of ['HLT', src.replace('SUB 9', 'SUB 0'), src.replace('JNZ 5', 'NOP')]) {
    assert.throws(() => game.create(2, changed), {code:'PROGRAM', line:1});
  }
  assert.deepEqual(game.create(2, '# hunt\n' + src.toLowerCase()).cpu, game.create(2).cpu);
});

test('Crown Hunt loops on misses, samples only on IN and awards on executed JNZ', () => {
  const g = game.create(2);
  for (const [i, goal] of [4, 9, 13].entries()) {
    advance(g, 15, 0);
    assert.deepEqual([g.goal, g.crowns, g.cpu.pc, g.cpu.out], [goal, i, 5 * i, 1]);
    advance(g, 2, 0);
    advance(g, 1, goal - 1);
    advance(g, 6, 0);
    assert.deepEqual(g.trace, {a:goal - 1, b:1, subtract:false});
    assert.deepEqual([g.cpu.out, g.goal, g.crowns], [goal, goal, i]);
    advance(g, 5, 0);
    assert.deepEqual(g.trace, {a:goal, b:goal, subtract:true});
    assert.equal(g.crowns, i);
    game.tick(g);
    assert.deepEqual([g.crowns, g.goal, g.cpu.pc, g.won], [i + 1, [9, 13, 13][i], 5 * (i + 1), false]);
  }
  advance(g, 3);
  assert.deepEqual([g.cpu.halted, g.won, g.cpu.cycles], [true, true, 93]);
  advance(g, 50);
  assert.deepEqual([g.crowns, g.cpu.cycles, g.won], [3, 93, true]);
});

test('A direct hunt takes 48 ticks, only valid hardware can win', () => {
  const g = game.create(2);
  for (const input of [3, 8, 12]) advance(g, 15, input);
  assert.equal(g.won, false);
  advance(g, 3);
  assert.deepEqual([g.cpu.cycles, g.cpu.out, g.crowns, g.won], [48, 13, 3, true]);
  const broken = game.create(2, undefined, game.presets[0].gates);
  for (let i = 0; i < 150; i++) game.tick(broken, broken.goal - 1);
  assert.equal(broken.won, false);
});

test('Free play reports current low nibble, including countdown leaving the goal', () => {
  const g = game.create(3);
  const seen = [];
  for (let i = 0; i < 81; i++) {
    game.tick(g);
    if (g.cpu.phase === 0 && g.cpu.opcode === 4) seen.push(g.cpu.out);
    assert.equal(g.won, i >= 5 && i < 14);
  }
  assert.deepEqual(seen, [8, 7, 6, 5, 4, 3, 2, 1, 0]);
  assert.equal(g.cpu.halted, true);
  const custom = advance(game.create(3, 'IN\nOUT\nHLT'), 9, 24);
  assert.deepEqual([custom.won, custom.trace], [true, null]);
});
