// TTK-8 · 8-bit data path, 4-bit program counter, one byte per instruction.
// No DOM, timers or I/O. The caller supplies one tick and the current input.
const TTK8 = (() => {
  'use strict';
  const NAMES = [
    'NOP', 'LDI', 'ADD', 'SUB', 'OUT', 'JMP', 'JNZ', 'IN',
    null, null, null, null, null, null, null, 'HLT'
  ];
  const usesOperand = op => op === 1 || op === 2 || op === 3 || op === 5 || op === 6;

  function fail(code, line = 1) {
    throw Object.assign(new Error('TTK-8 ' + code + ' @ ' + line), {code, line});
  }

  function byte(value, line = 1) {
    if (!Number.isInteger(value) || value < 0 || value > 255) fail('BYTE', line);
    return value;
  }

  function instruction(value, line = 1) {
    const op = byte(value, line) >>> 4;
    if (NAMES[op] === null) fail('OPCODE', line);
    if (!usesOperand(op) && (value & 15)) fail('EXTRA', line);
    return value;
  }

  function assemble(source) {
    if (typeof source !== 'string') fail('OPCODE');
    const bytes = [];
    const lines = source.split(/\r\n?|\n/);
    for (let i = 0; i < lines.length; i++) {
      const text = lines[i].split(/[;#]/, 1)[0].trim();
      if (!text) continue;
      if (bytes.length === 16) fail('FULL', i + 1);
      const parts = text.toUpperCase().split(/\s+/);
      const op = NAMES.indexOf(parts[0]);
      if (op < 0) fail('OPCODE', i + 1);
      const needsArg = usesOperand(op);
      if (parts.length > (needsArg ? 2 : 1)) fail('EXTRA', i + 1);
      if (needsArg && !/^-?\d+$/.test(parts[1] || '')) fail('OPERAND', i + 1);
      const arg = needsArg ? Number(parts[1]) : 0;
      if (needsArg && (parts[1].startsWith('-') || arg > 15)) fail('RANGE', i + 1);
      bytes.push((op << 4) | arg);
    }
    if (!bytes.length) fail('EMPTY');
    return bytes;
  }

  function disassemble(value) {
    const op = instruction(value) >>> 4;
    return NAMES[op] + (usesOperand(op) ? ' ' + (value & 15) : '');
  }

  // Eight full adders, least significant bit first. For subtraction,
  // invert every input bit of B and supply 1 to the first carry input.
  function add(a, b, subtract = false) {
    byte(a);
    byte(b);
    const invert = subtract ? 1 : 0;
    const bits = [];
    let value = 0, carry = invert;
    for (let i = 0; i < 8; i++) {
      const x = (a >>> i) & 1;
      const y = ((b >>> i) & 1) ^ invert;
      const xy = x ^ y;
      const sum = xy ^ carry;
      const cout = (x & y) | (xy & carry);
      bits.push({a: x, b: y, cin: carry, sum, cout});
      value |= sum << i;
      carry = cout;
    }
    return {value, carry, bits};
  }

  function create(bytes) {
    if (!Array.isArray(bytes) && !(bytes instanceof Uint8Array)) fail('BYTE');
    if (!bytes.length) fail('EMPTY');
    if (bytes.length > 16) fail('FULL', 17);
    const program = Array.from(bytes, (v, i) => instruction(v, i + 1));
    while (program.length < 16) program.push(0);
    return {
      program: Object.freeze(program), phase: 0, cycles: 0, halted: false,
      pc: 0, addr: 0, ir: 0, opcode: null, operand: null,
      acc: 0, out: 0, carry: 0, zero: 1
    };
  }

  function writeAcc(s, value, carry) {
    s.acc = value;
    s.carry = carry;
    s.zero = value === 0 ? 1 : 0;
  }

  function execute(s, input) {
    const n = s.operand;
    switch (s.opcode) {
      case 0: break;                                      // NOP
      case 1: writeAcc(s, n, 0); break;                    // LDI
      case 2:
      case 3: {                                           // ADD / SUB
        const result = add(s.acc, n, s.opcode === 3);
        writeAcc(s, result.value, result.carry);
        break;
      }
      case 4: s.out = s.acc; break;                       // OUT
      case 5: s.pc = n; break;                            // JMP
      case 6: if (s.zero === 0) s.pc = n; break;          // JNZ
      case 7: writeAcc(s, byte(input), 0); break;         // IN
      case 15: s.halted = true; break;                    // HLT
      default: fail('OPCODE', s.addr + 1);
    }
  }

  function tick(s, inputByte = 0) {
    if (s.halted) return s;
    if (s.phase === 0) {
      s.addr = s.pc;
      s.ir = s.program[s.addr];
      s.pc = (s.pc + 1) & 15;
      s.opcode = s.operand = null;
      s.phase = 1;
    } else if (s.phase === 1) {
      s.opcode = instruction(s.ir, s.addr + 1) >>> 4;
      s.operand = s.ir & 15;
      s.phase = 2;
    } else if (s.phase === 2) {
      execute(s, inputByte);
      s.phase = 0;
    } else {
      fail('PHASE', s.addr + 1);
    }
    s.cycles++;
    return s;
  }

  return Object.freeze({create, tick, assemble, disassemble, add});
})();
if (typeof module !== 'undefined' && module.exports) module.exports = TTK8;
