'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { createMission } = require('../faehrpost/faehr-kern.js');
const model = createMission('zwei-briefe');

function shortestDelivery(allowed) {
  const queue = [model.start()];
  const seen = new Set([model.key(queue[0])]);
  for (const state of queue) {
    if (state.won) return state;
    for (const action of model.actions(state)) {
      const next = model.step(state, action).state;
      const key = model.key(next);
      if (seen.has(key) || !allowed(next, model.terrain(next.x, next.y))) continue;
      seen.add(key);
      queue.push(next);
    }
  }
  assert.fail('Both letters must be deliverable on this route');
}

test('two recipients can be reached by dry land and faster via the northern reef', () => {
  const land = shortestDelivery((state, tile) => !state.aboard && tile !== 'reef');
  const reef = shortestDelivery(state => !state.aboard && state.y < 4);
  for (const result of [land, reef]) {
    assert.deepEqual([...result.delivered].sort(), ['lighthouse', 'workshop']);
  }
  assert.ok(reef.turn < land.turn);
});

test('missing low tide keeps the bag and turn intact, waiting reopens the reef', () => {
  let state = model.start();
  for (const action of ['up', 'up', 'pickup:lighthouse', 'right']) {
    state = model.step(state, action).state;
  }
  if (model.tide(state) === 'low') state = model.step(state, 'wait').state;
  const blocked = model.step(state, 'right');
  assert.equal(blocked.event, 'tide');
  assert.equal(blocked.state, state);
  const resumed = model.step(model.step(state, 'wait').state, 'right').state;
  assert.equal(model.terrain(resumed.x, resumed.y), 'reef');
  assert.equal(resumed.carrying, 'lighthouse');
  assert.ok(model.solve(resumed).length);
});
