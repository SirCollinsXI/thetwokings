'use strict';
// Run with node --test core.test.cjs. Load core.js as the same classic script
// consumed by the lab. Works with or without a parent "type": "module".
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, 'core.js'), 'utf8');
const cpu = vm.runInThisContext('(function(module){\n' + source + '\nreturn TTK8;})()');
const load = program => cpu.create(cpu.assemble(program));
function step(s, input) {
  for (let i = 0; i < 3; i++) cpu.tick(s, input);
}

test('LDI 5 → ADD 3 → OUT → HLT. All twelve cycles and stable halt', () => {
  const src = '# Example\r\n ldi 5 ; value\nADD\t3\rout\n hLt';
  const bytes = cpu.assemble(src);
  assert.deepEqual(bytes, [0x15, 0x23, 0x40, 0xf0]);
  const s = cpu.create(bytes);
  bytes[0] = 0;
  assert.equal(s.program[0], 0x15);
  assert.equal(s.program.length, 16);
  assert.ok(s.program.slice(4).every(b => b === 0));
  assert.deepEqual([s.pc,s.addr,s.ir,s.opcode,s.operand,s.phase,s.cycles,s.acc,s.out,s.carry,s.zero,s.halted],
                   [0,0,0,null,null,0,0,0,0,0,1,false]);
  for (let t = 1; t <= 12; t++) {
    assert.equal(cpu.tick(s), s);
    const addr = Math.floor((t - 1) / 3), ir = s.program[addr];
    assert.deepEqual([s.phase,s.pc,s.addr,s.ir,s.cycles], [t % 3,addr+1,addr,ir,t]);
    assert.deepEqual([s.opcode,s.operand], t % 3 === 1 ? [null,null] : [ir >>> 4,ir & 15]);
    assert.deepEqual([s.acc,s.out,s.carry,s.zero,s.halted],
                     [t < 3 ? 0 : t < 6 ? 5 : 8, t < 9 ? 0 : 8, 0, t < 3 ? 1 : 0, t === 12]);
  }
  const done = {...s};
  cpu.tick(s, 99);
  assert.deepEqual(s, done);
});

test('All 256 encodings. 84 accepted and round-tripped, 172 rejected', () => {
  let ok = 0;
  for (let b = 0; b < 256; b++) {
    const valid = [0x00,0x40,0x70,0xf0].includes(b) ||
      (b >= 0x10 && b < 0x40) || (b >= 0x50 && b < 0x70);
    if (valid) {
      ok++;
      assert.deepEqual(cpu.assemble(cpu.disassemble(b)), [b]);
      assert.equal(cpu.create(Uint8Array.of(b)).program[0], b);
    } else {
      const code = b >= 0x80 && b < 0xf0 ? 'OPCODE' : 'EXTRA';
      assert.throws(() => cpu.disassemble(b), {code, line:1});
      assert.throws(() => cpu.create([0, b]), {code, line:2});
    }
  }
  assert.equal(ok, 84);
});

test('Reject malformed input with line numbers, no byte truncation', () => {
  for (const [src, code, line] of [
    ['; empty\n# blanks', 'EMPTY', 1], ['LDI 1\n\nMOV 2', 'OPCODE', 3],
    [42, 'OPCODE', 1], ['SUB -0', 'RANGE', 1],
    ['LDI', 'OPERAND', 1], ['SUB 2.5', 'OPERAND', 1], ['ADD 0xF', 'OPERAND', 1],
    ['LDI 4 2', 'EXTRA', 1], ['NOP\nOUT 0', 'EXTRA', 2], ['IN 1', 'EXTRA', 1],
    ['HLT 15', 'EXTRA', 1], ['JMP -1', 'RANGE', 1], ['JNZ 16', 'RANGE', 1],
    ['NOP\n'.repeat(16) + '# 17\nHLT', 'FULL', 18]
  ]) assert.throws(() => cpu.assemble(src), {code, line});
  assert.equal(cpu.assemble('NOP\n'.repeat(16)).length, 16);
  assert.throws(() => cpu.create([]), {code:'EMPTY'});
  assert.throws(() => cpu.create(Array(17).fill(0)), {code:'FULL', line:17});
  for (const b of [NaN, Infinity, -1, 256, 2.5, '1', null, undefined]) {
    assert.throws(() => cpu.create([b]), {code:'BYTE'});
    assert.throws(() => cpu.add(b, 5), {code:'BYTE'});
    assert.throws(() => cpu.add(5, b), {code:'BYTE'});
    assert.throws(() => cpu.disassemble(b), {code:'BYTE'});
  }
});

test('131072 ADD / SUB cases, 1048576 individual full-adder stages', () => {
  for (const sub of [false, true]) {
    for (let a = 0; a < 256; a++) for (let b = 0; b < 256; b++) {
      const {value, carry, bits} = cpu.add(a, b, sub);
      assert.equal(value, (sub ? a - b : a + b) & 255);
      assert.equal(carry, Number(sub ? a >= b : a + b >= 256));
      assert.equal(bits.length, 8);
      let c = Number(sub);
      for (let i = 0; i < bits.length; i++) {
        const bit = bits[i];
        assert.equal(bit.a, (a >>> i) & 1);
        assert.equal(bit.b, ((b >>> i) & 1) ^ Number(sub));
        assert.equal(bit.cin, c);
        const total = bit.a + bit.b + c;
        assert.equal(bit.sum, total % 2);
        assert.equal(bit.sum, (value >>> i) & 1);
        c = Math.floor(total / 2);
        assert.equal(bit.cout, c);
      }
      assert.equal(carry, c);
    }
  }
});

test('Every legal instruction at all 256 accumulator values, including wraparound', () => {
  for (const [op, name] of [[0,'NOP'], [1,'LDI'], [2,'ADD'], [3,'SUB'], [4,'OUT'],
                           [5,'JMP'], [6,'JNZ'], [7,'IN'], [15,'HLT']]) {
    const takesArg = [1,2,3,5,6].includes(op);
    for (let n = 0; n < (takesArg ? 16 : 1); n++) {
      const asm = name + (takesArg ? ' ' + n : '');
      assert.equal(cpu.disassemble(op * 16 + n), asm);
      const s = load(asm);
      for (let a = 0; a < 256; a++) {
        Object.assign(s, {pc:0, acc:a, out:42, zero:Number(a === 0), carry:1, halted:false});
        const input = 255 - a;
        step(s, input);
        const expected = ({1:n, 2:(a + n) & 255, 3:(a - n) & 255, 7:input})[op] ?? a;
        assert.equal(s.acc, expected);
        assert.equal(s.carry, ({1:0, 2:Number(a + n > 255), 3:Number(a >= n), 7:0})[op] ?? 1);
        assert.equal(s.zero, Number(expected === 0));
        assert.equal(s.pc, op === 5 || (op === 6 && a !== 0) ? n : 1);
        assert.equal(s.out, op === 4 ? a : 42);
        assert.equal(s.halted, op === 15);
      }
    }
  }
});

test('Counter loop, address rollover and independent instances', () => {
  const a = load('LDI 3\nOUT\nSUB 1\nJNZ 1\nHLT');
  const b = load('NOP');
  const seen = [];
  for (let i = 0; i < 16; i++) {
    step(a);
    step(b);
    if (a.addr === 1) seen.push(a.out);
  }
  assert.deepEqual(seen, [3,2,1]);
  assert.deepEqual([a.halted,a.acc,a.zero,a.cycles], [true,0,1,33]);
  assert.deepEqual([b.pc,b.addr,b.halted,b.cycles], [0,15,false,48]);
  cpu.tick(b);
  assert.equal(b.addr, 0);
});

test('IN samples at Execute. Invalid samples leave the state intact', () => {
  const s = load('IN\nOUT\nHLT');
  cpu.tick(s, 3);
  cpu.tick(s, 4);
  const old = {...s};
  assert.throws(() => cpu.tick(s, 256), {code:'BYTE'});
  assert.deepEqual(s, old);
  cpu.tick(s, 5);
  step(s);
  assert.equal(s.out, 5);
});
