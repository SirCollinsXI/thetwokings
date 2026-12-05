/* TheTwoKings ferry prototype: deterministic extension of inselpfad-kern.js. */
'use strict';

const FaehrKern = (() => {
  const groundCore = typeof module === 'object' && module.exports
    ? require('../inselpfad-kern.js') : GezeitenKern;
  const VERSION = 'faehre-1.1.0';
  const ACTIONS = Object.freeze(['up', 'right', 'down', 'left', 'wait']);
  const directions = Object.freeze({ up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] });
  const names = Object.freeze({ l: 'island', p: 'post', s: 'sea', r: 'reef', b: 'beacon', d: 'dock', w: 'workshop' });
  const routeX = Object.freeze([3, 4, 5, 5, 4, 3]);
  function freezeTree(value) {
    if (value && typeof value === 'object') {
      Object.values(value).forEach(freezeTree);
      Object.freeze(value);
    }
    return value;
  }
  const missions = freezeTree([
    {
      id: 'faehrdienst', ruleVersion: VERSION, autoPickup: true,
      rows: ['sssssssss', 'lplsssllb', 'lldsssdll', 'lllssslll', 'sssssssss'],
      start: { x: 1, y: 3 }, post: { x: 1, y: 1 },
      docks: [{ id: 'west', x: 2, y: 2 }, { id: 'east', x: 6, y: 2 }],
      recipients: [{ id: 'lighthouse', x: 8, y: 1 }],
      letters: [{ id: 'lighthouse', recipientId: 'lighthouse' }]
    },
    {
      id: 'zwei-briefe', ruleVersion: VERSION, autoPickup: false,
      rows: ['sssssssss', 'lplrlrllb', 'lldsssdll', 'lllssslrw', 'lllllllll'],
      start: { x: 1, y: 3 }, post: { x: 1, y: 1 },
      docks: [{ id: 'west', x: 2, y: 2 }, { id: 'east', x: 6, y: 2 }],
      recipients: [{ id: 'lighthouse', x: 8, y: 1 }, { id: 'workshop', x: 8, y: 3 }],
      letters: [{ id: 'lighthouse', recipientId: 'lighthouse' }, { id: 'workshop', recipientId: 'workshop' }]
    }
  ]);

  function createMission(id) {
    const config = missions.find(mission => mission.id === id);
    if (!config) throw new RangeError('Unknown ferry mission: ' + id);
    // Keep the existing terrain, tide, legal-step and turn semantics. The
    // wrapper owns mail, so p/b/w become ordinary land in the ground map.
    const ground = groundCore.createMap(config.rows.map(row => row.replace(/[pbw]/g, 'l')));
    const { width, height } = ground;
    function start() {
      return { missionId: id, ...config.start, turn: 0, aboard: false, carrying: null, delivered: [], won: false };
    }
    function terrain(x, y) {
      return Number.isInteger(x) && Number.isInteger(y) ? names[config.rows[y]?.[x]] || null : null;
    }
    function tide(state) { return ground.tide(state); }
    function ferry(state, offset = 0) {
      const phase = ((state.turn + offset) % routeX.length + routeX.length) % routeX.length;
      const x = routeX[phase];
      return { x, y: 2, phase, dock: x === 3 ? 'west' : x === 5 ? 'east' : null, direction: phase < 3 ? 'east' : 'west' };
    }
    function forecast(state) { return [0, 1, 2].map(offset => ferry(state, offset)); }
    function availableLetters(state) {
      if (state.won || state.aboard || state.carrying || state.x !== config.post.x || state.y !== config.post.y) return [];
      return config.letters.filter(letter => !state.delivered.includes(letter.id));
    }
    function blocked(state, x, y) {
      if (state.won) return 'won';
      const tile = terrain(x, y);
      if (!tile) return 'edge';
      if (Math.abs(x - state.x) + Math.abs(y - state.y) !== 1) return 'far';
      if (tile === 'sea') {
        const boat = ferry(state);
        if (!state.aboard && x === boat.x && y === boat.y) return null;
        const atDock = config.docks.some(dock => dock.x === state.x && dock.y === state.y);
        if (!state.aboard && atDock && y === 2 && (x === 3 || x === 5)) return 'ferryAway';
        return state.aboard ? 'stayAboard' : 'sea';
      }
      return ground.blocked(state, x, y);
    }
    function groundState(state) {
      return { x: state.x, y: state.y, turn: state.turn, carrying: false, won: false };
    }
    function step(state, action) {
      if (state.won) return { state, event: 'won' };
      if (typeof action !== 'string') return { state, event: 'far' };
      if (action.startsWith('pickup:')) {
        const letterId = action.slice(7);
        if (state.aboard || state.x !== config.post.x || state.y !== config.post.y) return { state, event: 'notAtPost' };
        if (state.carrying) return { state, event: 'bagFull' };
        const letter = config.letters.find(item => item.id === letterId);
        if (!letter) return { state, event: 'unknownLetter' };
        if (state.delivered.includes(letter.id)) return { state, event: 'alreadyDelivered' };
        const advanced = ground.step(groundState(state), 'wait').state;
        return { state: { ...state, turn: advanced.turn, carrying: letter.id, delivered: [...state.delivered] }, event: 'parcel' };
      }
      let next;
      let event;
      if (action === 'wait') {
        const advanced = ground.step(groundState(state), 'wait').state;
        next = { ...state, turn: advanced.turn, delivered: [...state.delivered] };
        if (state.aboard) Object.assign(next, { x: ferry(next).x, y: ferry(next).y });
        event = state.aboard ? 'rode' : 'waited';
      } else {
        const delta = directions[action];
        if (!Array.isArray(delta)) return { state, event: 'far' };
        const x = state.x + delta[0];
        const y = state.y + delta[1];
        const obstruction = blocked(state, x, y);
        if (obstruction) return { state, event: obstruction };
        if (terrain(x, y) === 'sea') {
          const advanced = ground.step(groundState(state), 'wait').state;
          next = { ...state, turn: advanced.turn, aboard: true, delivered: [...state.delivered] };
          const boat = ferry(next);
          next.x = boat.x; next.y = boat.y;
          event = 'boarded';
        } else {
          const advanced = ground.step(groundState(state), action).state;
          next = { ...state, x: advanced.x, y: advanced.y, turn: advanced.turn, aboard: false, delivered: [...state.delivered] };
          event = state.aboard ? 'landed' : 'walked';
        }
      }
      if (!next.aboard) {
        const atPost = next.x === config.post.x && next.y === config.post.y;
        if (atPost && !next.carrying && availableLetters(next).length) {
          if (config.autoPickup) { next.carrying = availableLetters(next)[0].id; event = 'parcel'; }
          else event = 'chooseLetter';
        }
        const recipient = config.recipients.find(item => item.x === next.x && item.y === next.y);
        if (recipient && next.carrying) {
          const letter = config.letters.find(item => item.id === next.carrying);
          if (letter.recipientId === recipient.id) {
            next.delivered.push(letter.id);
            next.carrying = null;
            next.won = next.delivered.length === config.letters.length;
            event = next.won ? 'won' : 'delivered';
          } else event = 'wrongRecipient';
        } else if (recipient && !next.delivered.some(letterId => config.letters.find(letter => letter.id === letterId).recipientId === recipient.id)) {
          event = 'empty';
        }
      }
      return { state: next, event };
    }
    // The full relevant state repeats every six turns (including tide).
    // Absolute elapsed turns do not affect future legality or completion.
    function key(state) {
      return [state.x, state.y, state.turn % routeX.length, +state.aboard, state.carrying || '-', [...state.delivered].sort().join(','), +state.won].join('/');
    }
    function actions(state) {
      const pickups = availableLetters(state).map(letter => 'pickup:' + letter.id);
      const atDock = config.docks.some(dock => dock.x === state.x && dock.y === state.y);
      // Among equally short solutions, prefer a deliberate wait at a dock
      // over walking a loop, and collect a chosen letter promptly.
      const movement = atDock ? ['wait', 'up', 'right', 'down', 'left'] : ACTIONS;
      return [...pickups, ...movement];
    }
    function solve(initial = start()) {
      if (initial.won) return [];
      const pending = [{ state: initial, previous: -1, action: null }];
      const visited = new Set([key(initial)]);
      for (let cursor = 0; cursor < pending.length; cursor++) {
        const current = pending[cursor];
        if (current.state.won) {
          const result = [];
          let index = cursor;
          while (pending[index].previous !== -1) {
            result.push(pending[index].action);
            index = pending[index].previous;
          }
          return result.reverse();
        }
        for (const action of actions(current.state)) {
          const result = step(current.state, action);
          if (result.state === current.state) continue;
          const nextKey = key(result.state);
          if (visited.has(nextKey)) continue;
          visited.add(nextKey);
          pending.push({ state: result.state, previous: cursor, action });
        }
      }
      return null;
    }
    return Object.freeze({ config, width, height, start, terrain, tide, ferry, forecast, blocked, step, availableLetters, actions, key, solve });
  }
  return Object.freeze({ VERSION, ACTIONS, missions, createMission });
})();

if (typeof module === 'object' && module.exports) module.exports = FaehrKern;
