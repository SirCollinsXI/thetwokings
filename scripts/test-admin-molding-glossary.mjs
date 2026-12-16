import assert from 'node:assert/strict';
import {glossary,findMoldingTerms} from '../admin/molding-glossary.mjs';
const ids=(title,body)=>findMoldingTerms(title,body).map(t=>t.id);
assert.equal(new Set(glossary.map(t=>t.id)).size,glossary.length);
for(const term of glossary){
  for(const lang of ['de','en','zh']){
    assert.ok(term[lang]);
    assert.deepEqual(ids(term[lang],''),[term.id],term.id+' '+lang);
  }
  for(const alias of term.aliases)assert.deepEqual(ids(alias,''),[term.id],term.id+' '+alias);
}
assert.deepEqual(ids('Check ring and NRV', 'The screw and barrel wear; relining; melt cushion; holding pressure; hot runner; manifold.'),
  ['check-ring','nrv','screw','barrel','relining','melt-cushion','holding-pressure','hot-runner','manifold']);
assert.deepEqual(ids('RESTMASSEPOLSTER und Rückstromsperren','Sperrring / HEISSKANAL · SPRITZGUSSMASCHINE'),
  ['melt-cushion','nrv','check-ring','hot-runner','machine']);
assert.deepEqual(ids('注塑机止逆阀和止逆环','保压压力波动，残余料垫变化；热流道分流板。'),
  ['machine','nrv','check-ring','holding-pressure','melt-cushion','manifold']);
assert.deepEqual(ids('ＮＲＶ异常, non‑return valve','Check   ring; check rings; check ring.'),
  ['nrv','check-ring']);
assert.deepEqual(ids('safety gate and melt cushion', 'ejector pin; screw back pressure; injection molding machine'),
  ['guard','melt-cushion','ejector-pin','back-pressure','machine']);
assert.deepEqual(ids('check','ring'),[]);
assert.deepEqual(ids('塑化料筒重新镶套',''),['relining']);
assert.deepEqual(ids('check-ring and melt-cushion',''),['check-ring','melt-cushion']);
assert.deepEqual(ids('barreled screwdriver manifolded aggregate','moldy mischeck ringworm melting pelletizer'),[]);
assert.deepEqual(ids(null,undefined),[]);
assert.deepEqual(ids('Keine Treffer','123 😁'),[]);
assert.deepEqual(ids('melt cushion','Schmelzepolster / 残余料垫'),['melt-cushion']);
const title='<img src=x onerror=alert(1)> NRV',body='混合 screw &amp; Schmelze';
const before=JSON.stringify([title,body]);
assert.deepEqual(ids(title,body),['nrv','screw','melt']);
assert.equal(JSON.stringify([title,body]),before);
// Matching uses only static terms and works in plain Node without browser APIs.
console.log('Glossary: '+glossary.length+' concepts; all canonical words/aliases; 3 languages, mixed scripts, boundaries, longest phrase, deduplication, empty inputs passed.');
