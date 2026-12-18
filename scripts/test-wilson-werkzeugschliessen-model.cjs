'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const filename = path.resolve(__dirname, '../wilson-lernlabor/ttk-schliessen/model.js');
const { run, at, reference, protection } = require(filename);
const last = r => r.samples.at(-1);
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, a + ' != ' + b);

// The same standalone source must run without a DOM, server or Node globals.
const context = {};
vm.runInNewContext(fs.readFileSync(filename, 'utf8'), context);
assert.deepEqual(JSON.parse(JSON.stringify(context.TTKModel.run())), run());
assert.deepEqual(JSON.parse(JSON.stringify(context.TTKModel.reference())), reference());

const tools = [
  { tool: 'guide', start: 67, entry: 72, peak: 40, budget: 90, times: [0.85, 0.875, 0.90] },
  { tool: 'slide', start: 53, entry: 58, peak: 46, budget: 125, times: [1.20, 1.225, 1.25] }
];

function checkSamples(r, s) {
  const first = r.samples[0];
  assert.equal(first.t, 0);
  assert.equal(first.x, 0);
  assert.deepEqual(at(r, -1), first);
  assert.deepEqual(at(r, Infinity), last(r));
  assert.deepEqual(at(r, NaN), first);
  assert.notStrictEqual(at(r, 0), first);
  let contacted = false;
  let peak = 0;
  for (const [i, p] of r.samples.entries()) {
    assert.deepEqual(at(r, p.t), p);
    for (const n of [p.t, p.x, p.v, p.target, p.drive, p.clamp]) {
      assert(Number.isFinite(n) && n >= 0);
    }
    assert(p.x <= 100 && p.v <= p.target && p.drive <= 100 && p.clamp <= 100);
    if (p.phase === 'approach') assert(p.x < s.start && p.x < r.entry);
    if (p.phase === 'protected') {
      assert(p.x >= s.start && p.x < 100);
      assert(p.drive <= s.force);
      if (p.demand == null) {
        assert.equal(s.scenario,'obstacle');
        assert.equal(p.x,92);
        assert.equal(p.v,0);
      } else {
        assert.equal(p.drive,Math.min(p.demand,s.force));
        assert.equal(p.v < p.target,p.demand > s.force);
      }
      peak = Math.max(peak, p.drive);
    }
    if (p.phase === 'contact') {
      assert.equal(r.outcome, 'closed');
      assert.equal(p.x, 100);
      assert.equal(p.clamp, 0);
      assert.equal(p.drive, 0);
      near(p.t, s.start / 80 + r.protectionTime);
      contacted = true;
    }
    if (p.phase === 'clamp') {
      assert(contacted);
      assert.equal(p.x, 100);
      assert.equal(p.drive, 0);
      assert.equal(p.v, 0);
    } else assert.equal(p.clamp, 0);
    if (s.scenario === 'obstacle') assert(p.x <= 92);
    if (!i) continue;
    const prev = r.samples[i - 1];
    assert(p.t > prev.t && p.x >= prev.x && p.clamp >= prev.clamp);
    near(p.x - prev.x, prev.v * (p.t - prev.t));
    const mid = at(r, (p.t + prev.t) / 2);
    near(mid.x, (prev.x + p.x) / 2);
    near(mid.clamp, (prev.clamp + p.clamp) / 2);
    assert.equal(mid.phase, prev.phase);
    assert.equal(mid.v, prev.v);
    assert.equal(mid.drive, prev.drive);
    assert.equal(mid.demand,prev.demand);
    assert(mid.clamp === 0 || mid.x === 100);
  }
  assert.equal(peak, r.peak);
  if (r.outcome === 'closed') {
    assert(contacted);
    assert.equal(last(r).clamp, 100);
    assert(r.protectionTime <= s.timeout / 100);
  } else {
    assert(!contacted);
    assert.equal(last(r).phase, 'fault');
    assert.equal(last(r).v, 0);
    assert.equal(last(r).drive, 0);
    if (r.outcome === 'blocked' && (s.scenario === 'paper' || s.scenario === 'film')) {
      assert(r.protectionTime <= s.timeout / 100);
      assert.equal(last(r).x, s.scenario === 'paper' ? 99.6 : 99.9);
      assert.equal(protection(r).block, last(r));
    } else assert.equal(r.protectionTime, r.outcome === 'late' ? 0 : s.timeout / 100);
  }
}

for (const { tool, start, entry, peak, budget, times } of tools) {
  const base = Object.freeze({ tool, start, force: 65, timeout: 160, speed: 40 });
  const ref = reference(base);
  assert.deepEqual(ref.runs.map(r => r.protectionTime), times);
  assert.equal(ref.minTimeout, budget);
  assert.equal(ref.minForce, peak);
  assert.deepEqual(reference({ ...base, scenario: 'wear', variant: 2, timeout: 1, force: 1 }), ref);
  function exercise(overrides, expected) {
    const s = { ...base, ...overrides };
    const r = run(s);
    assert.equal(r.outcome, expected);
    assert.equal(r.entry, entry);
    checkSamples(r, s);
    return r;
  }
  const clean = exercise({}, 'closed');
  assert.equal(clean.slowed, false);
  const limit = { force: peak, timeout: budget, variant: 2 };
  exercise(limit, 'closed');
  exercise({ ...limit, timeout: budget - 1 }, 'timeout');
  exercise({ ...limit, force: 1 }, 'stall');
  exercise({ ...limit, force: 1, start: 0 }, 'stall');
  const weak = exercise({ ...limit, force: peak - 1, timeout: 500 }, 'closed');
  assert(weak.slowed && weak.protectionTime > times[2]);
  const worn = exercise({ ...limit, scenario: 'wear' }, 'timeout');
  const firstLoss = worn.samples.find(p => p.v < p.target);
  assert(firstLoss.x >= entry && firstLoss.x < entry + 8);
  assert(worn.slowed);
  const hidden = exercise({ ...limit, force: 100, scenario: 'wear' }, 'closed');
  assert(!hidden.slowed && hidden.peak > peak);
  assert.equal(hidden.protectionTime, times[2]);
  // Thin inserts trip the position check, with no dwell or fictional force peak.
  for (const [scenario, stop] of [['paper', 99.6], ['film', 99.9]]) {
    assert.deepEqual(reference({ ...base, scenario }), ref);
    for (const variant of [0, 1, 2]) {
      const r = exercise({ scenario, variant }, 'blocked');
      near(r.protectionTime, times[variant] - (100 - stop) / 20);
      assert.equal(r.peak, ref.runs[variant].peak);
      const before = at(r, last(r).t - 0.001);
      assert(before.x < stop && before.phase === 'protected');
      assert(!r.slowed && !r.samples.some(p => p.x > stop));
    }
    const short = exercise({ ...limit, scenario, timeout: budget - 3 }, 'timeout');
    near(last(short).x, 99.4);
    assert.equal(protection(short).block, undefined);
    const stalled = exercise({ ...limit, scenario, force: 1 }, 'stall');
    assert.equal(protection(stalled).block, undefined);
    assert.equal(protection(exercise({ scenario, start: entry }, 'late')), null);
  }
  // Exactly at the virtual paper stop, the tape has not yet been reached.
  const boundary = { ...limit, timeout: budget - 2 };
  exercise({ ...boundary, scenario: 'paper' }, 'blocked');
  const beforeTape = exercise({ ...boundary, scenario: 'film' }, 'timeout');
  near(last(beforeTape).x, 99.6);
  assert.equal(protection(beforeTape).block, undefined);
  const jam = exercise({ ...limit, scenario: 'obstacle' }, 'blocked');
  assert.equal(last(jam).x, 92);
  assert(jam.samples.some(p => p.x === 92 && p.v === 0 && p.phase === 'protected'));
  const exact = exercise({ start: 52, timeout: 100, scenario: 'obstacle' }, 'blocked');
  assert.equal(last(exact).x, 92);
  const early = exercise({ timeout: 1, scenario: 'obstacle' }, 'timeout');
  near(last(early).x, start + 0.4);
  for (const late of [entry, entry + 1, 100]) {
    const stopped = exercise({ start: late, force: 100, timeout: 500 }, 'late');
    assert.equal(last(stopped).x, entry);
    assert.deepEqual(reference({ ...base, start: late }), reference({ ...base, start: entry - 1 }));
  }
  exercise({ start: entry - 1 }, 'closed');
  const fast = reference({ ...base, speed: 60 });
  assert(fast.minTimeout < budget && fast.minForce > peak);
}

// The controller inspects only the protected interval and compares actual
// speed with the *current* target, including programmed deceleration.
const demo = { variant:2, force:39 };
const guard = protection(run(demo));
assert.equal(guard.loss.x,77);
near(guard.loss.t - guard.start,0.250);
near(guard.end - guard.start,run(demo).protectionTime);
assert.equal(guard.loss.demand,40);
assert.equal(guard.loss.drive,39);
near(guard.loss.v,36.736111111111114);
assert.equal(guard.loss.target,40);
assert.equal(protection(run({start:72})),null);
const stopped = protection(run({...demo,force:1}));
assert.equal(stopped.points.length,1);
assert.equal(stopped.loss.v,0);
near(stopped.end-stopped.start,1.6);
const jammed = protection(run({...demo,scenario:'obstacle',force:40}));
assert.equal(jammed.loss,undefined);
assert.equal(jammed.block.demand,null);
assert.equal(jammed.block.x,92);
assert.equal(protection(run({...demo,timeout:1})).loss,undefined);
const worn = protection(run({...demo,scenario:'wear',force:100}));
assert.equal(worn.loss,undefined);
assert.equal(worn.peak.demand,70);
// Truncation before the peak must not mask extra drag at equal travel.
const referenceThree = reference(demo).runs[2];
const shortWear = protection(run({...demo,scenario:'wear',force:100,timeout:13}),referenceThree);
assert.equal(shortWear.drag.point.x,72);
assert.equal(shortWear.drag.normal,27);
assert.equal(shortWear.drag.point.demand,32);
assert.equal(shortWear.drag.extra,5);
assert.equal(protection(run(demo),referenceThree).drag,undefined);
assert.equal(protection(run({...demo,scenario:'obstacle'}),referenceThree).drag,undefined);
// The obstruction may coincide exactly with the timeout. The marker must
// identify the stop even when no protected interval begins there.
for (const timeout of [59,60,61]) {
  const edge = run({...demo,start:68,force:40,scenario:'obstacle',timeout});
  const window = protection(edge);
  assert.equal(edge.outcome,timeout===59?'timeout':'blocked');
  assert.equal(last(edge).clamp,0);
  if (timeout===59) {
    assert.equal(window.block,undefined);
    assert(last(edge).x<92);
  } else {
    assert.equal(window.block.x,92);
    assert.equal(window.block.demand,null);
    near(window.block.t-window.start,0.60);
    assert.equal(window.block.phase,timeout===60?'fault':'protected');
  }
}
const dual = protection(run({...demo,scenario:'obstacle'}));
assert.equal(dual.loss.x,77);
assert.equal(dual.block.x,92);

// Sweep every valid integer start/speed pair. The reference must be just
// sufficient for all three good cycles, including the 5.00 s boundary.
let pairs = 0;
for (const { tool, entry } of tools) {
  for (let start = 0; start < entry; start++) {
    for (let speed = 20; speed <= 60; speed++) {
      const { minForce, minTimeout, runs } = reference({ tool, start, speed });
      assert(minForce > 1 && minForce <= 100);
      assert(minTimeout > 1 && minTimeout <= 500);
      const s = { tool, speed, start, force: minForce, timeout: minTimeout };
      for (let variant = 0; variant < 3; variant++) {
        const r = run({ ...s, variant });
        assert.equal(r.outcome, 'closed');
        assert(!r.slowed);
        const guard = protection(r);
        assert.equal(guard.loss,undefined);
        assert.equal(guard.peak.demand,r.peak);
        assert.equal(guard.points[0].x,start);
        near(guard.end-guard.start,r.protectionTime);
        assert.equal(r.protectionTime, runs[variant].protectionTime);
      }
      const tooShort = run({ ...s, variant: 2, timeout: minTimeout - 1 });
      assert.equal(tooShort.outcome, 'timeout');
      assert(last(tooShort).x < 100);
      const tooWeak = run({ ...s, variant: 2, force: minForce - 1 });
      assert(tooWeak.slowed);
      const dip = protection(tooWeak).loss;
      assert.equal(dip.demand,minForce);
      assert.equal(dip.drive,minForce-1);
      assert(dip.v < dip.target);
      const jam = run({ ...s, force: 100, scenario: 'obstacle' });
      assert.equal(jam.outcome, 'blocked');
      assert.equal(last(jam).x, 92);
      assert(jam.samples.every(p => p.clamp === 0));
      pairs++;
    }
  }
}

for (const [key, values] of Object.entries({
  tool: ['__proto__', 'unknown'], scenario: ['other'], variant: [-1, 3],
  start: [-1, 101, 71.9], speed: [19, 61], force: [0, 101], timeout: [0, 501]
})) {
  for (const bad of [...values, NaN, Infinity, null]) {
    assert.throws(() => run({ [key]: bad }), RangeError);
    assert.throws(() => reference({ [key]: bad }), RangeError);
  }
}
console.log('PASS: ' + pairs + ' start/speed pairs, three variants, timing and force boundaries, wear, lockouts, interpolation and browser export.');
