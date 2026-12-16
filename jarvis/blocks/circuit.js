// One configurable full adder, repeated eight times in the TTK-8 data path.
const Circuit = (cpu => {
  'use strict';
  const correct = Object.freeze(['XOR', 'XOR', 'AND', 'AND', 'OR']);

  function invalid(code) {
    throw Object.assign(new RangeError('TTK-8 ' + code), {code, line: 1});
  }

  function gate(type, x, y) {
    switch (type) {
      case 'XOR': return x ^ y;
      case 'AND': return x & y;
      case 'OR': return x | y;
      default: invalid('GATE');
    }
  }

  function bit(gates, a, b, cin) {
    if (!Array.isArray(gates) || gates.length !== 5) invalid('GATE');
    if ((a !== 0 && a !== 1) || (b !== 0 && b !== 1) || (cin !== 0 && cin !== 1)) invalid('BIT');
    const first = gate(gates[0], a, b);
    const sum = gate(gates[1], first, cin);
    const generated = gate(gates[2], a, b);
    const propagated = gate(gates[3], first, cin);
    const cout = gate(gates[4], generated, propagated);
    return {a, b, cin, nodes: [first, sum, generated, propagated, cout], sum, cout};
  }

  function check(gates) {
    // Compare outputs, not labels. Even XOR works for the last gate when
    // generated and propagated cannot both be high.
    return Array.from({length: 8}, (_, i) => {
      const row = bit(gates, i >> 2, (i >> 1) & 1, i & 1);
      const total = row.a + row.b + row.cin;
      const expectedSum = total & 1, expectedCarry = total >> 1;
      const ok = row.sum === expectedSum && row.cout === expectedCarry;
      return {...row, ok, expectedSum, expectedCarry};
    });
  }

  function add(gates, a, b, subtract = false) {
    if (!Number.isInteger(a) || a < 0 || a > 255 ||
        !Number.isInteger(b) || b < 0 || b > 255) invalid('BYTE');
    const invert = subtract ? 1 : 0;
    const bits = [];
    let value = 0, carry = invert;
    for (let i = 0; i < 8; i++) {
      const stage = bit(gates, (a >> i) & 1, ((b >> i) & 1) ^ invert, carry);
      bits.push(stage);
      value |= stage.sum << i;
      carry = stage.cout;
    }
    return {value, carry, bits};
  }

  function tick(state, gates, input = 0) {
    // Replace only the ADD/SUB execution phase. The original CPU still handles
    // instruction fetch, decode, branches, I/O, halt and all other commands.
    if (state.halted || state.phase !== 2 || (state.opcode !== 2 && state.opcode !== 3)) {
      return cpu.tick(state, input);
    }
    const result = add(gates, state.acc, state.operand, state.opcode === 3);
    state.acc = result.value;
    state.carry = result.carry;
    state.zero = Number(state.acc === 0);
    state.phase = 0;
    state.cycles++;
    return state;
  }

  return Object.freeze({correct, bit, check, add, tick});
})(typeof module !== 'undefined' && module.exports ? require('../core.js') : TTK8);
if (typeof module !== 'undefined' && module.exports) module.exports = Circuit;
