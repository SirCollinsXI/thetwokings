import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {C,limits,caseBounds,overlap,validateLayout} from '../jarvis-academy/layout.mjs';
import {LANGS,words,cases,checkWord,shuffled,tr,name} from '../jarvis-academy/data.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('reference geometry: ATX board, separate monitor, GPU slot and PSU bounds',()=>{
 assert.deepEqual(validateLayout(),[]);
 assert.equal(C.board.w,24.4);assert.equal(C.board.h,30.5);
 assert.equal(overlap(caseBounds,limits(C.monitor)),false);
 assert.equal(limits(C.monitor).x[0]-caseBounds.x[1],9.5);
 assert.ok(Math.abs(C.clearance-C.gpu.w-2.2)<1e-8);
 assert.equal(overlap(limits(C.gpu),limits(C.psu)),false);
 assert.ok(Math.abs(limits(C.gpu).y[1]-C.slot.y)<.2);
});
test('three diagnostics have valid component IDs and one correct choice in all languages',()=>{
 assert.equal(cases.length,3);assert.equal(new Set(cases.map(c=>c.id)).size,3);
 for(const c of cases){assert.ok(words[c.target]);assert.equal(c.actions.length,3);assert.equal(c.actions.filter(a=>a[0]===c.correct).length,1);for(const field of [c.title,c.symptom,c.explain,...c.actions.map(a=>a[1])]){assert.equal(field.split('|').length,3);for(const l of LANGS)assert.ok(tr(field,l).trim())}}
 assert.notDeepEqual(shuffled(cases[0].actions,()=>0),shuffled(cases[0].actions,()=>.9999));
});
test('German article/singular/plural and all 13 trilingual terms',()=>{
 assert.equal(Object.keys(words).length,13);
 for(const [id,w] of Object.entries(words)){assert.equal(w.length,6);assert.ok(checkWord(id,w[0],w[1]));assert.ok(!checkWord(id,w[0],''));assert.equal(w[5].split('|').length,3);for(const l of LANGS)assert.ok(name(id,l))}
 assert.ok(checkWord('gpu',' DIE  Grafikkarte ','die Grafikkarten'));assert.ok(!checkWord('gpu','das Grafikkarte','die Grafikkarten'));assert.ok(!checkWord('gpu','die Grafikkarte','die Grafikkarte'));
});
test('homepage, Wilson hub and workshop link to new academy without replacing old mission',()=>{
 const home=read('index.html'),wilson=read('wilson.html'),workshop=read('werkstatt.html'),homeCopy=read('homepage-preview.js'),wilsonCopy=read('wilson-atelier.js');
 assert.match(home,/id="jarvis-academy-spotlight"/);assert.match(home,/href="jarvis-academy\/\?mode=vocabulary"/);
 assert.match(wilson,/id="jarvis-vocab" href="jarvis-academy\/\?mode=vocabulary&amp;lang=zh"/);assert.match(wilson,/id="jarvis-training"/);
 assert.match(workshop,/data-jarvis-academy href="jarvis-academy\//);assert.match(workshop,/href="jarvis-labor.html"/);
 for(const key of ['jarvisTitle','jarvisIntro','jarvisLaunch','jarvisWords']){assert.ok(homeCopy.includes(key+':'));assert.ok(wilsonCopy.includes(key+':'))}
 assert.match(read('jarvis-academy/index.html'),/"three":"\.\/vendor\/three\.module\.min\.js"/);
 assert.match(read('jarvis-academy/vendor/LICENSE'),/MIT License/);
});
