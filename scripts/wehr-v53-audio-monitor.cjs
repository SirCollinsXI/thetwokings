'use strict';

const assert = require('node:assert/strict');

const BINDING = '__wehrV53AudioSnapshot';
const MONITOR = '__wehrV53AudioMonitor';
const MAX_SNAPSHOTS = 180;
const SNAPSHOT_TIMEOUT_MS = 5000;
const MAX_SOURCE_STARTS_PER_SECOND = 10;
const installed = new WeakSet();

// AudioContext state codes: 0 unknown, 1 suspended, 2 running, 3 closed,
// 4 interrupted. PCM bytes below are cumulative allocation requests, NOT live
// memory, process memory, or a measured iPhone memory peak.
async function installAudioMonitor(context, report) {
  assert.ok(report && typeof report === 'object', 'Audio monitor needs a report object');
  assert.ok(!installed.has(context), 'Install the audio monitor once per browser context');
  const telemetry = report.audioMonitor = {
    maxSnapshots: MAX_SNAPSHOTS, received: 0, dropped: 0, invalid: 0,
    snapshots: []
  };
  await context.exposeBinding(BINDING, (source, snapshot) => {
    if (!source.page || source.frame !== source.page.mainFrame()) return;
    if (!snapshot || typeof snapshot !== 'object' || !Number.isFinite(snapshot.documentId) ||
        Object.keys(snapshot).length > 40 ||
        !Object.values(snapshot).every(value => typeof value === 'number' && Number.isFinite(value))) {
      telemetry.invalid++;
      return;
    }
    const previous = telemetry.snapshots.at(-1);
    const receivedAtMs = Date.now();
    telemetry.received++;
    if (telemetry.snapshots.length === MAX_SNAPSHOTS) {
      telemetry.snapshots.shift();
      telemetry.dropped++;
    }
    telemetry.snapshots.push({
      ...snapshot, receivedAtMs,
      deliveryGapMs: previous && previous.documentId === snapshot.documentId
        ? receivedAtMs - previous.receivedAtMs : 0
    });
  });
  await context.addInitScript(({binding, monitor}) => {
    if (window.top !== window || window[monitor]) return;
    // Read the epoch anchor once: WebKit's getter can drift by milliseconds
    // without a navigation. A separate fixed ID still detects a new document.
    const documentId = Math.random();
    const timeOriginMs = performance.timeOrigin;
    const metrics = {
      contextsCreated: 0, bufferCreates: 0, pcmBytesRequested: 0,
      largestBufferBytes: 0, sourceCreates: 0, sourceStarts: 0,
      sourceStops: 0, sourceEnds: 0, startedNotEnded: 0,
      maxStartedNotEnded: 0, rafFrames: 0, timerTicks: 0,
      maxRafGapMs: 0, maxTimerGapMs: 0, instrumentationErrors: 0
    };
    const knownContexts = new WeakSet();
    const knownSources = new WeakMap();
    const patchedPrototypes = new WeakSet();
    const constructors = new Map();
    let latestContext = null;
    let lastRafMs = performance.now();
    let lastTimerMs = lastRafMs;
    let sending = false;

    function registerContext(context) {
      if (!knownContexts.has(context)) {
        knownContexts.add(context);
        metrics.contextsCreated++;
      }
      latestContext = context;
    }
    function wrapMethod(prototype, name, wrap) {
      const original = prototype[name];
      if (typeof original !== 'function') throw new Error('Missing audio method ' + name);
      Object.defineProperty(prototype, name, {
        configurable: true, writable: true, value: wrap(original)
      });
    }
    function patchContextPrototype(prototype) {
      if (patchedPrototypes.has(prototype)) return;
      patchedPrototypes.add(prototype);
      wrapMethod(prototype, 'createBuffer', original => function (...args) {
        const buffer = original.apply(this, args);
        registerContext(this);
        const bytes = buffer.numberOfChannels * buffer.length * Float32Array.BYTES_PER_ELEMENT;
        metrics.bufferCreates++;
        metrics.pcmBytesRequested += bytes;
        metrics.largestBufferBytes = Math.max(metrics.largestBufferBytes, bytes);
        return buffer;
      });
      wrapMethod(prototype, 'createBufferSource', original => function (...args) {
        const node = original.apply(this, args);
        registerContext(this);
        metrics.sourceCreates++;
        const state = {started: false, ended: false};
        knownSources.set(node, state);
        // This closure retains only counters/state, not the source or its buffer.
        node.addEventListener('ended', () => {
          if (state.ended) return;
          state.ended = true;
          metrics.sourceEnds++;
          if (state.started) metrics.startedNotEnded--;
        }, {once: true});
        return node;
      });
    }
    try {
      const prototype = window.AudioBufferSourceNode?.prototype;
      if (!prototype) throw new Error('AudioBufferSourceNode is unavailable');
      wrapMethod(prototype, 'start', original => function (...args) {
        const result = original.apply(this, args);
        const state = knownSources.get(this);
        if (state) {
          metrics.sourceStarts++;
          if (!state.started && !state.ended) metrics.startedNotEnded++;
          state.started = true;
          metrics.maxStartedNotEnded = Math.max(metrics.maxStartedNotEnded, metrics.startedNotEnded);
        }
        return result;
      });
      wrapMethod(prototype, 'stop', original => function (...args) {
        const result = original.apply(this, args);
        if (knownSources.has(this)) metrics.sourceStops++;
        return result;
      });
      for (const name of ['AudioContext', 'webkitAudioContext']) {
        const Native = window[name];
        if (typeof Native !== 'function') continue;
        patchContextPrototype(Native.prototype);
        if (!constructors.has(Native)) {
          constructors.set(Native, new Proxy(Native, {
            construct(target, args, newTarget) {
              const context = Reflect.construct(target, args, newTarget);
              registerContext(context);
              return context;
            }
          }));
        }
        window[name] = constructors.get(Native);
      }
    } catch (_) {
      metrics.instrumentationErrors++;
    }

    function snapshot() {
      const states = {suspended: 1, running: 2, closed: 3, interrupted: 4};
      return {
        ...metrics, documentId, timeOriginMs, timeMs: performance.now(),
        audioState: states[latestContext?.state] || 0,
        audioTimeSeconds: latestContext?.currentTime || 0,
        lastRafMs, lastTimerMs
      };
    }
    Object.defineProperty(window, monitor, {value: {snapshot}, configurable: true});
    function frame(now) {
      metrics.rafFrames++;
      metrics.maxRafGapMs = Math.max(metrics.maxRafGapMs, now - lastRafMs);
      lastRafMs = now;
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    setInterval(() => {
      const now = performance.now();
      metrics.timerTicks++;
      metrics.maxTimerGapMs = Math.max(metrics.maxTimerGapMs, now - lastTimerMs);
      lastTimerMs = now;
    }, 250);
    // Only one numeric packet per second and at most one unacknowledged packet.
    setInterval(() => {
      if (sending || typeof window[binding] !== 'function') return;
      sending = true;
      Promise.resolve().then(() => window[binding](snapshot()))
        .catch(() => {}).finally(() => { sending = false; });
    }, 1000);
  }, {binding: BINDING, monitor: MONITOR});
  installed.add(context);
}

async function snapshotAudio(page, label) {
  let timer;
  try {
    const snapshot = await Promise.race([
      page.evaluate(name => window[name]?.snapshot(), MONITOR),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('Audio snapshot ' + label + ' exceeded ' + SNAPSHOT_TIMEOUT_MS + ' ms')), SNAPSHOT_TIMEOUT_MS);
      })
    ]);
    assert.ok(snapshot, 'Audio monitor was installed before this page started');
    assert.ok(Object.values(snapshot).every(value => typeof value === 'number' && Number.isFinite(value)), 'Audio snapshot contains numeric telemetry');
    return {label: String(label).slice(0, 80), ...snapshot};
  } finally { clearTimeout(timer); }
}

function verifyAudioWindow(before, after) {
  assert.ok(Number.isFinite(before.documentId) && Number.isFinite(after.documentId),
    'Audio snapshots identify their documents');
  assert.equal(after.documentId, before.documentId, 'Audio window stays in the same document');
  assert.equal(after.contextsCreated, before.contextsCreated, 'Audio window does not replace its AudioContext');
  assert.equal(after.instrumentationErrors, 0, 'Audio instrumentation is available');
  assert.ok(after.contextsCreated > 0 && after.sourceStarts > 0, 'Game phase started an audio buffer source');
  assert.equal(after.audioState, 2, 'AudioContext is running');
  const elapsedSeconds = (after.timeMs - before.timeMs) / 1000;
  const result = {
    elapsedSeconds,
    audioTimeDeltaSeconds: after.audioTimeSeconds - before.audioTimeSeconds,
    sourceStarts: after.sourceStarts - before.sourceStarts,
    sourceCreates: after.sourceCreates - before.sourceCreates,
    bufferCreates: after.bufferCreates - before.bufferCreates,
    pcmBytesRequested: after.pcmBytesRequested - before.pcmBytesRequested,
    rafFrames: after.rafFrames - before.rafFrames,
    timerTicks: after.timerTicks - before.timerTicks
  };
  assert.ok(elapsedSeconds > 0, 'Audio observation has a positive duration');
  assert.ok(result.audioTimeDeltaSeconds >= Math.min(1, elapsedSeconds / 10), 'Audio clock advances during gameplay');
  assert.ok(before.startedNotEnded > 0 || after.startedNotEnded > 0 || result.sourceStarts > 0,
    'Gameplay has an active or newly started audio source');
  assert.ok(result.rafFrames > 0 && result.timerTicks > 0, 'Main-thread animation and timer heartbeats advance');
  assert.ok(result.sourceStarts >= 0 && result.bufferCreates >= 0, 'Audio counters are monotonic');
  result.sourceStartsPerSecond = result.sourceStarts / elapsedSeconds;
  if (elapsedSeconds > 8) {
    assert.ok(result.sourceStartsPerSecond < MAX_SOURCE_STARTS_PER_SECOND,
      'Audio sources restart too often: ' + result.sourceStartsPerSecond.toFixed(2) + '/s (limit <' + MAX_SOURCE_STARTS_PER_SECOND + '/s)');
  }
  return result;
}

module.exports = {installAudioMonitor, snapshotAudio, verifyAudioWindow};
