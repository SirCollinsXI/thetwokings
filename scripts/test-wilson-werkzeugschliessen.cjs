'use strict';
require('./test-wilson-werkzeugschliessen-model.cjs');
require('./test-wilson-werkzeugschliessen-trend.cjs');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const vm=require('node:vm');
const dir=path.join(__dirname,'../wilson-lernlabor/ttk-schliessen');
const M=require(path.join(dir,'model.js')), L=require(path.join(dir,'lab.js'));
const read=name=>fs.readFileSync(path.join(dir,name),'utf8');
const sandbox={window:{}};
vm.runInNewContext(read('words.js'),sandbox);
const words=sandbox.window.TTKWords;
for(const [key,translations] of Object.entries(words)){
  assert.equal(translations.length,3,key);
  assert(translations.every(v=>v.trim().length),key);
  const fields=v=>JSON.stringify((v.match(/\{\d+\}/g)||[]).sort());
  assert(translations.every(v=>fields(v)===fields(translations[0])),key);
}
for(const [kind,expected] of [
  ['clean', [['contact',100,0],['clamp',100,100]]],
  ['film', [['fault',99.9,0]]], ['paper', [['fault',99.6,0]]]
]){
  const example=L.demonstration(kind);
  assert.deepEqual(example.stops.map(p=>[p.phase,p.x,p.clamp]),expected,kind);
  assert.equal(example.run.samples[0].x,0);
}
assert.throws(()=>L.demonstration('unknown'),RangeError);
const page=read('../werkzeugschliessen.html');
for(const m of page.matchAll(/data-i="([^"]+)"/g))assert(words[m[1]],m[1]);
for(const id of ['model','lab','section','machine','scope','trend','words','panel']){
  assert(page.includes('ttk-schliessen/'+id+'.js'));
  new vm.Script(read(id+'.js'));
}
assert(!/\b(?:fetch|XMLHttpRequest|sendBeacon)\b/.test(read('panel.js')));
for(let start=0;start<72;start++){
  const a={...L.lesson(1),start};
  const trial=L.trial(1,a);
  assert.equal(L.view(1,trial).samples.at(-1).phase,'contact');
  assert.equal(L.answer(1,trial,'inject').pass,false);
  const answer=L.answer(1,trial,'build');
  assert.equal(answer.pass,start===67);
  assert.equal(L.view(1,answer).samples.at(-1).clamp,start===67?100:0);
  const b={...L.lesson(2,a),force:40};
  assert(L.trial(2,b).pass);
  for(const force of [10,39,41,60])assert(!L.trial(2,{...b,force}).pass);
  const c={...L.lesson(3,b),timeout:M.reference(b).minTimeout};
  assert(L.trial(3,c).pass);
  for(const dt of [-1,1])assert(!L.trial(3,{...c,timeout:c.timeout+dt}).pass);
  const d=L.trial(4,L.lesson(4,c)),e=L.trial(5,L.lesson(5,c));
  assert.equal(d.run.outcome,'blocked');
  assert.equal(e.run.outcome,'timeout');
  const inspected=L.answer(4,d,'inspect');
  assert(inspected.nextFilm && !inspected.pass && !L.answer(4,d,'extend').nextFilm);
  const film=L.trial(4,{...c,scenario:'film'});
  assert.equal(film.run.outcome,'blocked');
  assert(!L.answer(4,film,'allowClamp').pass);
  assert(L.answer(4,film,'keepLocked').pass);
  assert(L.answer(5,e,'friction').pass && !L.answer(5,e,'pressure').pass);
  const f=L.trial(6,L.lesson(6,c));
  assert.equal(f.run.outcome,'late');
  assert(!L.answer(6,f,'pin').pass);
  assert(L.answer(6,L.trial(6,{...L.lesson(6,c),start:53}),'pin').pass);
  assert.deepEqual(L.validate({version:1, settings:c}),c);
}
for (const input of [null,{}, {version:1,settings:{}},{version:1,settings:{...L.lesson('free'),scenario:'obstacle'}},{version:1,settings:{...L.lesson('free'),force:1}},{version:2,settings:L.lesson('free')}]){
  assert.equal(L.validate(input),null);
}
for(let start=0;start<58;start++){
  const result=L.answer(6,L.trial(6,{...L.lesson(6),start}),'pin');
  assert.equal(result.pass,start===53);
  if (!result.pass) assert(L.view(6,result).samples.every(p=>!p.clamp));
}
for(const tool of ['guide','slide']) for(const start of [0,53]) for(const variant of [0,1,2]){
  const settings={...L.lesson('free'),tool,start,variant,scenario:'film',force:100,timeout:500};
  const r=M.run(settings);
  assert.equal(r.outcome,'blocked');
  const stop=r.samples.at(-1);
  assert.equal(stop.x,99.9);
  assert.equal(stop.phase,'fault');
  assert.equal(M.protection(r).block,stop);
  assert(r.samples.every(p=>p.phase!=='contact' && p.phase!=='clamp' && p.clamp===0));
  assert.equal(L.canSave(settings,r),false);
  const early=M.run({...settings,timeout:1});
  assert.equal(early.outcome,'timeout');
  assert(!M.protection(early).block);
  assert.equal(M.run({...settings,scenario:'clean'}).outcome,'closed');
  const rows=require(path.join(dir,'trend.js')).series(settings).rows;
  assert.equal(rows.filter(row=>row.outcome==='blocked' && row.clamp===0).length,3);
}
console.log('PASS: all six lessons with film check and 72 initial positions, reference validation, localisation and syntax');

