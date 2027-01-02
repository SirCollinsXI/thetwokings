'use strict';
// Run with node --test jarvis/blocks/wire.test.cjs
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = name => fs.readFileSync(path.join(__dirname, name), 'utf8');
const {cpu, board, game} = vm.runInThisContext('(function(module){\n' +
  ['../core.js','circuit.js','game.js'].map(source).join('\n') +
  '\nreturn {cpu:TTK8,board:Circuit,game:BridgeGame};})()');
const good = board.correct;
function advance(g, ticks, input) {
  for (let i=0; i<ticks; i++) game.tick(g, input);
  return g;
}

test('All 1,215 designs route the selected signal to 05 and grade all eight inputs', () => {
  const valid = [];
  const types = ['XOR','AND','OR'];
  const op = {XOR:(x,y)=>x^y, AND:(x,y)=>x&y, OR:(x,y)=>x|y};
  for (let wire=0; wire<=4; wire++) {
    for (let i=0; i<3**5; i++) {
      const gates = good.map((_, n) => types[Math.floor(i/3**n)%3]);
      const rows = board.check(gates, wire);
      assert.equal(rows.length, 8);
      for (const {a,b,cin,nodes,sum,cout,ok} of rows) {
        const first = op[gates[0]](a,b);
        const inputs = [0, first, op[gates[1]](first,cin), op[gates[2]](a,b), op[gates[3]](first,cin)];
        assert.equal(cout, op[gates[4]](inputs[3],inputs[wire]));
        assert.deepEqual(nodes, [...inputs.slice(1), cout]);
        assert.equal(sum, inputs[2]);
        assert.equal(ok, sum + 2*cout === a+b+cin);
      }
      if (rows.every(r => r.ok)) valid.push([wire, gates]);
    }
  }
  assert.deepEqual(valid, [[4,['XOR','XOR','AND','AND','XOR']], [4,good]]);
});

test('Disconnecting or rerouting carry changes the real CPU, including overflow and SUB', () => {
  // 01 happens to pass both sample sums despite failing two truth-table rows.
  for (const [wire, mask, sum, overflow, carry, difference] of [
    [0, '11101011', 4,   252, 0, 231],
    [1, '11010111', 8,     0, 1,  11],
    [2, '10000011', 252,  84, 0, 173],
    [3, '11101011', 4,   252, 0, 231],
    [4, '11111111', 8,     0, 1,   7]
  ]) {
    assert.equal(board.check(good,wire).map(r=>Number(r.ok)).join(''), mask);
    const g = game.create(0, undefined, good, wire);
    advance(g,6);
    assert.deepEqual([g.wire,g.cpu.acc,g.cpu.out], [wire,sum,0]);
    advance(g,6);
    assert.deepEqual([g.cpu.out,g.valid,g.won], [sum,wire===4,wire===4]);
    const overflowRun = game.create(3, 'IN\nADD 1\nOUT\nHLT', good, wire);
    advance(overflowRun,12,255);
    assert.deepEqual([overflowRun.cpu.out,overflowRun.cpu.carry,overflowRun.cpu.zero],
      [overflow,carry,Number(overflow===0)]);
    const sub = game.create(3, 'LDI 8\nSUB 1\nOUT\nHLT', good, wire);
    assert.equal(advance(sub,12).cpu.out, difference);
  }
  const chain = board.add(good,255,1,false,4);
  assert.deepEqual(chain.bits.map(r=>r.cout), [1,1,1,1,1,1,1,1]);
});

test('Wire fault changes the Crown Hunt branch, repair restores all three loops', () => {
  const broken = game.create(2, undefined, good, 3);
  advance(broken,9,3);
  // With 03 on both carry pins the first carry is lost at bit 1.
  // This circuit computes 3 + 1 as 0, then 0 − 4 as 250.
  assert.equal(broken.cpu.out,0);
  advance(broken,6,3);
  assert.deepEqual([broken.cpu.acc,broken.cpu.zero,broken.cpu.pc,broken.crowns,broken.won],
    [250,0,0,0,false]);
  const repaired = game.create(2, undefined, good, 4);
  for (const value of [3,8,12]) advance(repaired,15,value);
  advance(repaired,3);
  assert.deepEqual([repaired.cpu.out,repaired.crowns,repaired.cpu.cycles,repaired.won],
    [13,3,48,true]);
});

test('Legacy connections default to 04 and invalid routes fail before changing CPU state', () => {
  assert.deepEqual(board.bit(good,1,0,1),board.bit(good,1,0,1,4));
  assert.deepEqual(board.check(good),board.check(good,4));
  assert.deepEqual(board.add(good,255,1),board.add(good,255,1,false,4));
  assert.deepEqual(game.create(2),game.create(2,undefined,good,4));
  const s = cpu.create(cpu.assemble('ADD 1'));
  const original = {...s};
  for (const wire of [-1,5,0.5,'4',NaN,null,false,[]]) {
    assert.throws(()=>board.bit(good,0,0,0,wire),{code:'WIRE'});
    assert.throws(()=>board.check(good,wire),{code:'WIRE'});
    assert.throws(()=>board.add(good,1,2,false,wire),{code:'WIRE'});
    assert.throws(()=>board.tick(s,good,0,wire),{code:'WIRE'});
    assert.throws(()=>game.create(0,undefined,good,wire),{code:'WIRE'});
    assert.deepEqual(s,original);
  }
});
