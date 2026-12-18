'use strict';
const assert = require('node:assert/strict');
const Trend = require('../wilson-lernlabor/ttk-schliessen/trend.js');
const base = { tool:'guide', start:67, speed:40, force:40, timeout:90, scenario:'clean', variant:2 };

const clean = Trend.series(base);
assert.equal(clean.rows.length,6);
assert.deepEqual(clean.rows.map(row=>row.group),[
  'reference','reference','reference','current','current','current'
]);
assert(clean.rows.every(row=>row.outcome==='closed' && !row.slowed && row.clamp===100));
assert.deepEqual(clean.rows.slice(0,3).map(row=>row.time),clean.rows.slice(3).map(row=>row.time));

const wear = Trend.series({...base,scenario:'wear'});
assert(wear.rows.slice(0,3).every(row=>row.scenario==='clean' && row.outcome==='closed'));
assert(wear.rows.slice(3).every(row=>row.scenario==='wear'));
assert(wear.rows.slice(3).some(row=>row.slowed || row.outcome!=='closed'));
assert(wear.maxTime>=Math.max(...wear.rows.map(row=>row.time)));
assert(wear.maxPeak>=Math.max(...wear.rows.map(row=>row.peak)));

const paper = Trend.series({...base,scenario:'paper'});
const film = Trend.series({...base,scenario:'film'});
for (const result of [paper,film]) {
  assert.deepEqual(result.rows.slice(0,3), clean.rows.slice(0,3));
  assert(result.rows.slice(3).every(row=>row.scenario===result.settings.scenario &&
    row.outcome==='blocked' && row.clamp===0 && !row.slowed));
  const early = Trend.series({...result.settings,timeout:1});
  assert(early.rows.every(row=>row.outcome==='timeout' && row.clamp===0 && row.time===0.01));
}
for (const i of [3,4,5]) {
  assert(paper.rows[i].time < film.rows[i].time && film.rows[i].time < clean.rows[i].time);
}
const blocked = Trend.series({...base,scenario:'obstacle'});
assert(blocked.rows.slice(3).every(row=>row.outcome==='blocked' && row.clamp===0));
assert.throws(()=>Trend.series({...base,scenario:'other'}),RangeError);
assert.throws(()=>Trend.series(null),RangeError);
console.log('PASS: six comparable cycles, clean baseline, wear, tape, folded paper, early timeout and obstacle lockout.');
