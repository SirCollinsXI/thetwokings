// One full adder and one storage cell, each repeated eight times in the TTK-8.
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

  function validateWire(wire) {
    if (!Number.isInteger(wire) || wire < 0 || wire > 4) invalid('WIRE');
  }

  function isBit(value) {
    return value === 0 || value === 1;
  }

  // One rising edge. WE selects D or feeds the previous Q back into the cell.
  function clockBit(q, d, we) {
    if (!isBit(q) || !isBit(d) || !isBit(we)) invalid('BIT');
    return (we & d) | ((we ^ 1) & q);
  }

  function clockOut(q, d, we) {
    let value = 0;
    for (let i = 0; i < 8; i++) {
      value |= clockBit((q >>> i) & 1, (d >>> i) & 1, we) << i;
    }
    return value;
  }

  function bit(gates, a, b, cin, wire = 4) {
    validateWire(wire);
    if (!Array.isArray(gates) || gates.length !== 5) invalid('GATE');
    if (!isBit(a) || !isBit(b) || !isBit(cin)) invalid('BIT');
    const first = gate(gates[0], a, b);
    const sum = gate(gates[1], first, cin);
    const generated = gate(gates[2], a, b);
    const propagated = gate(gates[3], first, cin);
    // Gate 05 always reads 03 on one pin. The other accepts outputs 01–04.
    // An open socket reads low in this model, and old builds default to 04.
    const nodes = [first, sum, generated, propagated];
    const cout = gate(gates[4], generated, wire === 0 ? 0 : nodes[wire - 1]);
    nodes.push(cout);
    return {a, b, cin, nodes, sum, cout};
  }

  function check(gates, wire = 4) {
    // Compare outputs, not labels. Even XOR works for the last gate when
    // generated and propagated cannot both be high.
    return Array.from({length: 8}, (_, i) => {
      const row = bit(gates, i >> 2, (i >> 1) & 1, i & 1, wire);
      const total = row.a + row.b + row.cin;
      const expectedSum = total & 1, expectedCarry = total >> 1;
      const ok = row.sum === expectedSum && row.cout === expectedCarry;
      return {...row, ok, expectedSum, expectedCarry};
    });
  }

  function add(gates, a, b, subtract = false, wire = 4) {
    if (!Number.isInteger(a) || a < 0 || a > 255 ||
        !Number.isInteger(b) || b < 0 || b > 255) invalid('BYTE');
    const invert = subtract ? 1 : 0;
    const bits = [];
    let value = 0, carry = invert;
    for (let i = 0; i < 8; i++) {
      const stage = bit(gates, (a >> i) & 1, ((b >> i) & 1) ^ invert, carry, wire);
      bits.push(stage);
      value |= stage.sum << i;
      carry = stage.cout;
    }
    return {value, carry, bits};
  }

  function outEnable(state) {
    return Number(!state.halted && state.phase === 2 && state.opcode === 4);
  }

  function tick(state, gates, input = 0, wire = 4) {
    validateWire(wire);
    if (state.halted) return state;
    // Sample all eight cells together, before this edge can change A.
    const execute = state.phase === 2;
    const write = outEnable(state);
    const arithmetic = execute && (state.opcode === 2 || state.opcode === 3);
    const out = clockOut(state.out, state.acc, write);
    if (arithmetic || write) {
      if (arithmetic) {
        const result = add(gates, state.acc, state.operand, state.opcode === 3, wire);
        state.acc = result.value;
        state.carry = result.carry;
        state.zero = Number(state.acc === 0);
      }
      state.phase = 0;
      state.cycles++;
    } else {
      // Fetch, decode and the remaining instructions use the reference CPU.
      cpu.tick(state, input);
    }
    state.out = out;
    return state;
  }

  return Object.freeze({correct, clockBit, outEnable, bit, check, add, tick});
})(typeof module !== 'undefined' && module.exports ? require('../core.js') : TTK8);
if (typeof module !== 'undefined' && module.exports) module.exports = Circuit;
