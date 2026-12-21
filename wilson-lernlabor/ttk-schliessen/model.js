// Fictional teaching model. No machine parameters, external I/O or wall clock.
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TTKModel = factory();
})(globalThis, function () {
  'use strict';

  const ENTRY = { guide: 72, slide: 58 };
  const OBSTACLE = 92;
  const EPS = 1e-10;

  function settings(input) {
    const s = {
      tool: 'guide', start: 67, speed: 40, force: 65, timeout: 160,
      scenario: 'clean', variant: 0, ...input
    };
    if (!['guide', 'slide'].includes(s.tool)) throw new RangeError('tool');
    if (!['clean', 'obstacle', 'film', 'paper', 'wear'].includes(s.scenario)) throw new RangeError('scenario');
    for (const [key, min, max] of [
      ['start', 0, 100], ['speed', 20, 60], ['force', 1, 100],
      ['timeout', 1, 500], ['variant', 0, 2]
    ]) {
      if (!Number.isInteger(s[key]) || s[key] < min || s[key] > max) {
        throw new RangeError(key);
      }
    }
    return s;
  }

  // The fictitious load rises at engagement. The slide moves first and
  // seats before the guide enters. Wear affects just the first mechanism.
  function load(s, x, target) {
    const guide = Math.max(0, Math.min(1, (x - 71) / 6, 1 - (x - 84) / 24));
    const slide = s.tool === 'slide'
      ? Math.max(0, Math.min(1, (x - 57) / 4, (72 - x) / 6)) : 0;
    const wear = s.scenario === 'wear' ? 30 : 0;
    const drag = guide * (14 + s.variant) + slide * (20 + s.variant)
      + wear * (s.tool === 'slide' ? slide : guide * Math.max(0, Math.min(1, (90 - x) / 6)));
    return 8 + Math.ceil(0.4 * target) + Math.round(drag);
  }

  // Below the breakaway threshold the tool stalls. Between breakaway and
  // full demand the simulation exaggerates small speed losses for visibility.
  function velocity(target, demand, limit) {
    if (limit >= demand) return target;
    const threshold = 0.4 * demand;
    return target * Math.max(0, (limit - threshold) / (demand - threshold)) ** 2;
  }

  function run(input) {
    const s = settings(input);
    const entry = ENTRY[s.tool];
    const samples = [];
    const switchTime = s.start / 80;
    const budget = s.timeout / 100;
    let elapsed = 0;
    let peak = 0;
    let slowed = false;
    function sample(t, x, phase, v = 0, target = 0, drive = 0, clamp = 0, demand = null) {
      samples.push({ t, x, v, target, drive, clamp, phase, demand });
    }
    function finish(outcome) {
      return { samples, outcome, protectionTime: elapsed, peak, slowed, entry };
    }

    for (let x = 0; x < Math.min(entry, s.start); x++) {
      sample(x / 80, x, 'approach', 80, 80, 40);
    }
    if (s.start >= entry) {
      // Stop the demonstration at the unprotected entry. No overlap or clamp.
      sample(entry / 80, entry, 'fault');
      return finish('late');
    }

    // Each sample describes the interval that starts at that position.
    // The timer is measured from the switch, independently of approach time.
    for (let x = s.start; x < 100; x++) {
      const blocked = s.scenario === 'obstacle' && x === OBSTACLE;
      if (elapsed >= budget - EPS) {
        elapsed = budget;
        sample(switchTime + elapsed, x, 'fault');
        return finish(blocked ? 'blocked' : 'timeout');
      }
      // Three reproducible good cycles vary in load and the length of the
      // final soft landing. A planned speed change is not a speed loss.
      const target = x >= 99 - s.variant ? Math.max(20, s.speed / 2) : s.speed;
      const demand = load(s, x, target);
      const drive = blocked ? s.force : Math.min(s.force, demand);
      const v = blocked ? 0 : velocity(target, demand, s.force);
      peak = Math.max(peak, drive);
      slowed = slowed || v < target;
      // A physical obstruction has no finite force demand for the target
      // speed. Never interpret it as a request for a larger drive limit.
      sample(switchTime + elapsed, x, 'protected', v, target, drive, 0, blocked ? null : demand);
      // Illustrative final-interval stops only (99.6 / 99.9). Neither
      // position represents a real thickness or a machine setting.
      const distance = x !== 99 ? 1 : s.scenario === 'paper' ? 0.6 : s.scenario === 'film' ? 0.9 : 1;
      if (v === 0 || elapsed + distance / v > budget + EPS) {
        // Stop exactly at the time limit, even between two sample positions.
        const stop = x + v * (budget - elapsed);
        elapsed = budget;
        sample(switchTime + elapsed, stop, 'fault');
        return finish(blocked ? 'blocked' : v === 0 ? 'stall' : 'timeout');
      }
      elapsed += distance / v;
      if (distance < 1) {
        elapsed = Math.min(elapsed, budget);
        sample(switchTime + elapsed, x + distance, 'fault');
        return finish('blocked');
      }
    }

    // Contact confirmation and clamp force are separate phases. The drive
    // limit never scales the final clamp, which is unavailable on every fault.
    // Drop accumulated floating-point drift at clean centisecond boundaries.
    elapsed = Math.min(Math.round(elapsed * 1e12) / 1e12, budget);
    const contact = switchTime + elapsed;
    sample(contact, 100, 'contact');
    for (let i = 0; i <= 20; i++) {
      sample(contact + 0.1 + i * 0.02, 100, 'clamp', 0, 0, 0, i * 5);
    }
    return finish('closed');
  }

  function reference(input) {
    const s = settings(input);
    // A late setting has no protected run to compare. For the reference
    // only, substitute the latest admissible point in this discrete model.
    const start = Math.min(s.start, ENTRY[s.tool] - 1);
    const runs = [0, 1, 2].map(variant => run({
      ...s, start, scenario: 'clean', force: 100, timeout: 500, variant
    }));
    return {
      minForce: Math.max(...runs.map(r => r.peak)),
      minTimeout: Math.ceil(Math.max(...runs.map(r => r.protectionTime)) * 100 - EPS),
      runs
    };
  }

  function at(result, seconds) {
    const samples = result.samples;
    let lo = 0;
    let hi = samples.length - 1;
    if (!(seconds > 0)) return { ...samples[lo] };
    if (seconds >= samples[hi].t) return { ...samples[hi] };
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (samples[mid].t <= seconds) lo = mid;
      else hi = mid;
    }
    const a = samples[lo];
    const b = samples[hi];
    const fraction = (seconds - a.t) / (b.t - a.t);
    // Speed and drive are piecewise constant, so x(t) is exactly linear
    // within each segment. Never interpolate a fault or a clamp before it starts.
    return {
      ...a, t: seconds, x: a.x + fraction * (b.x - a.x),
      clamp: a.clamp + fraction * (b.clamp - a.clamp)
    };
  }

  // Use only completed or partially observed protection intervals. The last
  // interval can end mid-step, or hold the same position until a timeout.
  function protection(result, baseline) {
    const points = result.samples.filter(p => p.phase === 'protected');
    if (!points.length) return null;
    const start = points[0].t;
    const terminal = result.samples.find(p => p.phase === 'contact' || p.phase === 'fault');
    const end = terminal.t;
    const loss = points.find(p => p.demand !== null && p.v < p.target);
    // At the exact deadline there is no further drive interval. Keep the
    // real stop as a bookmark without adding a fictitious load or dwell.
    const block = points.find(p => p.demand === null) ??
      (result.outcome === 'blocked' ? terminal : undefined);
    const peak = points.reduce((a,b) => b.demand > a.demand ? b : a);
    // Compare at equal travel and speed command, even when the current
    // cycle times out before a reference peak. A jam has no numeric demand.
    let drag;
    if (baseline) {
      const byTravel = new Map(baseline.samples.filter(p=>p.phase==='protected').map(p=>[p.x,p]));
      for (const p of points) {
        const clean = byTravel.get(p.x);
        if (!clean || clean.target!==p.target || p.demand==null || clean.demand==null) continue;
        const extra = p.demand-clean.demand;
        if (extra > (drag?.extra ?? 0)) drag = { point:p, normal:clean.demand, extra };
      }
    }
    return { points, start, end, loss, block, peak, drag };
  }

  return Object.freeze({ release:'m01-062', run, reference, at, protection });
});
