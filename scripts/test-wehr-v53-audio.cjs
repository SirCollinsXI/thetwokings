'use strict';

// Exercise the actual exported SampleNode implementation with a small Web Audio
// mock. This counts playback copies and source lifecycles, not browser RAM.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const directory = path.join(__dirname, '../das-wehr');
const originalName = 'engine-ebd65656d2b42250.js';
const html = fs.readFileSync(path.join(directory, 'index.html'), 'utf8');
const activeName = html.match(/src="(engine-[0-9a-f]{16}\.js)"/)?.[1];
assert.ok(activeName, 'The active engine must be referenced by index.html');

async function runtime(filename, loopMode = 'forward') {
  const source = fs.readFileSync(path.join(directory, filename), 'utf8');
  const start = source.indexOf('var GodotAudio={');
  const end = source.indexOf('function _godot_audio_get_sample_playback_position', start);
  assert.ok(start >= 0 && end > start, 'Exported audio implementation must be present');
  assert.equal(source.indexOf('var GodotAudio={', start + 1), -1);
  const counters = {buffers: 0, bufferBytes: 0, channelCopies: 0, sources: 0, starts: 0, stops: 0};
  const sources = [];
  const graph = () => ({gain: {value: 1}, connect() { return this; }, disconnect() {}});
  function buffer(channels, length, sampleRate) {
    const data = Array.from({length: channels}, () => new Float32Array(length));
    return {numberOfChannels: channels, length, sampleRate,
      getChannelData(index) { counters.channelCopies++; return data[index]; },
      copyToChannel(values, index) { data[index].set(values); }};
  }
  const context = {currentTime: 1, destination: graph(),
    createGain: graph, createChannelSplitter: graph, createChannelMerger: graph,
    createBuffer(channels, length, rate) {
      counters.buffers++;
      counters.bufferBytes += channels * length * Float32Array.BYTES_PER_ELEMENT;
      return buffer(channels, length, rate);
    },
    createBufferSource() {
      const node = {...graph(), playbackRate: {value: 1}, listeners: new Set(),
        started: false, stopped: false, ended: false, offset: null,
        addEventListener(type, callback) { assert.equal(type, 'ended'); this.listeners.add(callback); },
        removeEventListener(type, callback) { assert.equal(type, 'ended'); this.listeners.delete(callback); },
        start(when, offset) {
          assert.equal(this.started, false, 'A Web Audio source may only start once');
          this.started = true; this.offset = offset; counters.starts++;
        },
        stop() {
          assert.equal(this.started, true, 'Only a started source may stop');
          this.stopped = true; counters.stops++;
        },
        // stop() delivers ended asynchronously in browsers. Tests choose when
        // to dispatch it so a delayed event after resume cannot escape review.
        emitEnded() {
          this.ended = true;
          for (const callback of [...this.listeners]) callback();
        }};
      counters.sources++;
      sources.push(node);
      return node;
    }};
  class PositionWorklet {
    constructor() {
      this.port = {onmessage: null, postMessage() {}};
      this.parameters = new Map([['reset', {setValueAtTime() {}}]]);
    }
    connect() { return this; }
    disconnect() {}
  }
  const sandbox = {Float32Array, AudioWorkletNode: PositionWorklet,
    GodotRuntime: {error(error) { throw error; }}};
  vm.createContext(sandbox);
  vm.runInContext(source.slice(start, end), sandbox, {filename: filename + ':GodotAudio'});
  const audio = sandbox.GodotAudio;
  Object.assign(audio, {ctx: context, samples: new Map(), sampleNodes: new Map(), buses: [],
    audioPositionWorkletNodes: [], audioPositionWorkletPromise: Promise.resolve()});
  audio.Bus.create();
  // Registration is outside the counted playback copies. The installed start
  // bridge uses playbackRate:1, pitchScale, offset and start:true as below.
  audio.Sample.create({id: 'clip', audioBuffer: buffer(2, 44100, 44100)},
    {numberOfChannels: 2, sampleRate: 44100, loopMode});
  const player = audio.SampleNode.create({id: 'player', streamObjectId: 'clip', busIndex: 0},
    {volume: [1, 1, 0, 0, 0, 0, 0, 0], playbackRate: 1, pitchScale: 1, offset: .125, start: true});
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(counters.starts, 1, 'Initial playback starts once');
  return {audio, player, context, counters, sources};
}

(async () => {
  const original = await runtime(originalName);
  for (let i = 0; i < 100; i++) original.player.pause(false);
  assert.equal(original.counters.buffers, 101, 'The preserved engine reproduces repeated PCM copies');
  assert.equal(original.counters.starts, 101, 'The preserved engine reproduces repeated starts');
  assert.equal(original.counters.stops, 0, 'The old sources were not stopped');
  assert.equal(original.sources[0].listeners.size, 1, 'The old source retained its ended listener');
  const originalRepeated = {...original.counters};
  original.sources[0].emitEnded();
  assert.equal(original.counters.starts, 102, 'A stale source can restart the preserved engine');
  for (let i = 0; i < 100; i++) original.player.pause(true);
  assert.equal(original.counters.stops, 100, 'The preserved engine also repeats pause stops');

  const active = await runtime(activeName);
  const initially = {...active.counters};
  for (let i = 0; i < 100; i++) active.player.pause(i % 2 ? false : 0);
  assert.deepEqual(active.counters, initially, 'Repeated false/0 must not copy PCM or restart playback');
  assert.equal(active.player.isPaused, false);
  active.context.currentTime = 1.25;
  active.player.pause(1);
  assert.equal(active.player.isPaused, true, 'Numeric 1 normalizes to paused');
  assert.equal(active.counters.stops, 1);
  const paused = {...active.counters};
  for (let i = 0; i < 100; i++) {
    active.context.currentTime += .01;
    active.player.pause(i % 2 ? true : 1);
  }
  assert.deepEqual(active.counters, paused, 'Repeated true/1 must not stop or copy again');
  assert.equal(active.player.pauseTime, .25, 'Repeated pause must preserve the original pause position');
  const firstSource = active.sources[0];
  active.player.pause(0);
  assert.equal(active.player.isPaused, false, 'Numeric 0 normalizes to playing');
  assert.equal(active.counters.starts, 2, 'A real resume starts exactly one replacement');
  assert.equal(active.counters.buffers, 2);
  assert.equal(active.counters.stops, 1);
  assert.equal(active.sources[1].offset, .375, 'Resume preserves the initial offset plus elapsed playback');
  assert.equal(firstSource.stopped, true, 'The replaced source was stopped by the genuine pause');
  assert.equal(firstSource.listeners.size, 0, 'The replaced source must lose its ended callback');
  const resumed = {...active.counters};
  firstSource.emitEnded();
  for (let i = 0; i < 100; i++) active.player.pause(i % 2 ? false : 0);
  assert.deepEqual(active.counters, resumed, 'Late ended and repeated resume must not start orphan playback');
  active.sources[1].emitEnded();
  assert.equal(active.counters.starts, 3, 'The current loop still restarts normally on its own end');
  assert.equal(active.sources[1].listeners.size, 0);
  assert.equal(active.audio.sampleNodes.size, 1, 'Only the intended logical playback remains registered');
  assert.equal(active.sources.filter(node => node.started && !node.stopped && !node.ended).length, 1);

  const single = await runtime(activeName, 'disabled');
  single.sources[0].emitEnded();
  assert.equal(single.counters.starts, 1, 'A non-looping clip must finish without restarting');
  assert.equal(single.audio.sampleNodes.size, 0, 'Finished dialogue releases its playback');
  console.log('PASS V53 sample pause lifecycle', JSON.stringify({
    originalEngine: originalName, activeEngine: activeName, originalRepeated,
    activeRepeated: initially, activeAfterOnePauseAndResume: resumed,
    tested: ['boolean and numeric pause states', '100 repeated calls', 'PCM copy counts',
      'single pause/resume offset', 'late ended cleanup', 'loop continuation', 'dialogue completion'],
    limitation: 'Mock counts are not browser memory or iPhone crash measurements.'
  }, null, 2));
})().catch(error => { console.error(error.stack); process.exitCode = 1; });
