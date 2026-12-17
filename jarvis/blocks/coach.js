// Choose a message from observed circuit and execution state, in that order.
const BridgeCoach = (() => {
  'use strict';
  function advice(game, hint=false) {
    const {index, cpu, wire} = game;
    if (index!==3 && game.won) return ['win'+index];
    if (!game.valid) {
      if (hint) return [wire===4?'hint0':'feedHint'];
      if (index<2 && game.delivered) return ['lucky'];
      if (wire!==4) return ['feedFault'];
      if (index===0 && game.gates.join()==='OR,XOR,AND,AND,OR') {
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
  return Object.freeze({advice});
})();
if (typeof module!=='undefined' && module.exports) module.exports = BridgeCoach;
