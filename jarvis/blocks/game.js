// The bridge reads the same OUT register as the processor workshop.
const BridgeGame = (() => {
  'use strict';
  const commonJS = typeof module !== 'undefined' && module.exports;
  const cpu = commonJS ? require('../core.js') : TTK8;
  const circuit = commonJS ? require('./circuit.js') : Circuit;

  function preset(source, gates = circuit.correct) {
    return Object.freeze({source, gates: Object.freeze(gates.slice())});
  }

  const targets = [4, 9, 13];
  // Each five-byte loop samples the input once, displays input + 1 and
  // repeats until subtracting its own target sets the zero flag.
  const hunt = targets.map((goal, i) =>
    'IN\nADD 1\nOUT\nSUB ' + goal + '\nJNZ ' + i * 5).join('\n') + '\nHLT';
  const huntBytes = cpu.assemble(hunt);
  const presets = Object.freeze([
    preset('LDI 5\nADD 3\nOUT\nHLT', ['OR', 'XOR', 'AND', 'AND', 'OR']),
    preset('LDI 5\nADD 3\nHLT'),
    preset(hunt),
    preset('LDI 8\nOUT\nSUB 1\nJNZ 1\nOUT\nHLT')
  ]);

  function create(index, source, gates, wire = 4) {
    if (!Number.isInteger(index) || !presets[index]) throw new RangeError('Mission');
    if (source === undefined) source = presets[index].source;
    if (gates === undefined) gates = presets[index].gates;
    const bytes = cpu.assemble(source);
    if (index === 2 && (bytes.length !== huntBytes.length || huntBytes.some((b, i) => bytes[i] !== b))) {
      throw Object.assign(new Error('TTK-8 PROGRAM'), {code: 'PROGRAM', line: 1});
    }
    const valid = circuit.check(gates, wire).every(row => row.ok);
    return {
      cpu: cpu.create(bytes), gates: Object.freeze(gates.slice()), wire, index, valid,
      goal: index === 2 ? targets[0] : 8, won: false, crowns: 0, trace: null,
      sumReady: false, delivered: false
    };
  }

  function tick(game, input = 0) {
    const s = game.cpu;
    if (s.halted) return game;
    const execute = s.phase === 2, a = s.acc;
    circuit.tick(s, game.gates, input, game.wire);
    if (!execute) return game;

    const op = s.opcode;
    if (op === 2 || op === 3) game.trace = {a, b: s.operand, subtract: op === 3};

    if (game.index < 2) {
      // Track where the value came from. A literal 8 or a stale OUT cannot win.
      if (op === 1 || op === 2 || op === 3 || op === 7) {
        game.sumReady = op === 2 && a === 5 && s.operand === 3 && s.acc === 8;
      }
      if (op === 4) game.delivered = game.sumReady && s.out === 8;
      game.won = s.halted && game.valid && game.delivered && s.out === 8;
    } else if (game.index === 2) {
      // Count a crown only when the corresponding JNZ actually falls through.
      if (op === 6 && s.addr === 5 * game.crowns + 4 && s.pc === s.addr + 1 && s.out === game.goal) {
        game.crowns++;
        if (game.crowns < targets.length) game.goal = targets[game.crowns];
      }
      game.won = s.halted && game.valid && game.crowns === targets.length;
    } else {
      game.won = (s.out & 15) === game.goal;
    }
    return game;
  }

  // Pick a hint from measured signals and executed instructions.
  function advice(game, hint=false) {
    const {index, cpu, wire} = game;
    if (index!==3 && game.won) return ['win'+index];
    if (!game.valid) {
      if (hint) return [wire===4?'hint0':'feedHint'];
      if (index<2 && game.delivered) return ['lucky'];
      if (wire!==4) return ['feedFault'];
      if (index===0 && game.gates.join()===presets[0].gates.join()) {
        return cpu.halted ? ['wrong',cpu.out&15] : ['intro0'];
      }
      return ['invalid'];
    }

    if (index===2) {
      if (game.crowns===3) return ['allCrowns'];
      return hint ? ['hint2',game.goal-1] : ['intro2',game.crowns,game.goal];
    }
    if (index===3) return [hint?'hint3':'intro3'];

    // The exercise starts with LDI 5, ADD 3. Once it has run, the executed
    // data path is stronger evidence than any instructions after HLT.
    const program = cpu.program;
    const standardSum = program[0]===0x15 && program[1]===0x23;
    const outNext = standardSum && program[2]===0x40;
    if (game.delivered) return ['delivered'];
    if (game.sumReady && cpu.halted) return [hint?'outHint':'noOut'];
    if (cpu.halted && !game.sumReady) return [hint?'calcHint':'need'];
    if (hint) {
      if (outNext) return ['outputStep'];
      if (standardSum) return [program[2]===0xf0 ? 'outHint' : 'codeHint'];
      if (game.sumReady) return ['outHint'];
      return [program.includes(0x23)?'codeHint':'calcHint'];
    }
    if (game.sumReady) return [program.includes(0x40)?'waiting':'noOut'];
    if (index===0 && outNext) return ['fix'];
    if (standardSum && program[2]===0xf0) return ['intro1'];
    return [outNext?'runAgain':'need'];
  }

  return Object.freeze({presets, create, tick, advice});
})();
if (typeof module !== 'undefined' && module.exports) module.exports = BridgeGame;
