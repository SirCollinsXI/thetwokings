'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const game = require('./game.js');
const {advice} = game;
const gates = require('./circuit.js').correct;
const labels = vm.runInNewContext(fs.readFileSync(path.join(__dirname,'labels.js'),'utf8')+'\nblockLabels;');
function advance(g,n,input=0) {
  while(n--) game.tick(g,input);
  return g;
}
function message(g, hint=false) {
  const [id,...args] = advice(g,hint);
  assert.equal(labels[id].length,3,id);
  for (const s of labels[id]) {
    assert.ok(s.trim().length);
    for (const m of s.matchAll(/\{(\d+)\}/g)) assert.notEqual(args[m[1]],undefined,id);
  }
  return id;
}
test('Hints follow actual faults across both editable lessons, including dead OUT after HLT',()=>{
  for (const index of [0,1]) {
    for(const code of ['LDI 5\nADD 3\nHLT','LDI 5\nADD 3\nHLT\nOUT']){
      const g = advance(game.create(index,code,gates),9);
      assert.equal(message(g),'noOut');
      assert.equal(message(g,true),'outHint');
    }
    const wrong = advance(game.create(index,'LDI 5\nADD 2\nOUT\nHLT',gates),12);
    assert.equal(message(wrong,true),'calcHint');
    const correct = advance(game.create(index,game.presets[0].source,gates),6);
    assert.equal(message(correct),'waiting');
    assert.equal(message(correct,true),'outputStep');
    assert.equal(message(advance(correct,3)),'delivered');
    assert.equal(message(advance(correct,3)),'win'+index);
  }
});
test('Distinguish wiring, gate, and lucky OUT before suggesting edits to the code',()=>{
  const g=game.create(0,undefined,gates,1);
  assert.equal(message(g),'feedFault');
  assert.equal(message(g,true),'feedHint');
  assert.equal(message(advance(g,12)),'lucky');
  assert.equal(g.won,false);
  assert.equal(message(game.create(0),true),'hint0');
  assert.equal(message(game.create(3,undefined,gates,0),true),'feedHint');
});
test('No new input requested between the third successful branch and HLT',()=>{
  const g=game.create(2);
  for (const n of [3,8,12]) {
    assert.equal(message(g),'intro2');
    assert.deepEqual(advice(g,true),['hint2',n]);
    advance(g,15,n);
  }
  for(const n of [45,46,47]){
    assert.equal(g.cpu.cycles,n);
    assert.equal(message(g),'allCrowns');
    assert.equal(message(g,true),'allCrowns');
    assert.equal(g.won,false);
    advance(g,1);
  }
  assert.equal(message(g),'win2');
});
test('The mission guide labels both actions in all three languages',()=>{
  const html = fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
  for (const id of ['hint','next']) {
    const tag = html.match(new RegExp('<button\\b[^>]*\\bid="'+id+'"[^>]*>'))?.[0];
    assert.ok(tag?.includes('data-t="'+id+'"'),id+' needs its visible label');
    assert.equal(labels[id].length,3);
    for(const caption of labels[id]) assert.ok(caption.trim(),id);
  }
});
