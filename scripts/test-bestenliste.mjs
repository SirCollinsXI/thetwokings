import assert from 'node:assert/strict';
import test from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';
import { serveRanking } from '../functions/api/bestenliste.js';

// Exercise the production SQL against real in-memory SQLite using D1's small query interface.
function setup() {
  const sql = new DatabaseSync(':memory:');
  const db = {
    prepare(text, params = []) {
      return {
        bind: (...args) => db.prepare(text, args),
        first: () => sql.prepare(text).get(...params),
        all: () => ({ results: sql.prepare(text).all(...params) }),
        run: () => ({ meta: sql.prepare(text).run(...params) }),
        query: () => text.startsWith('SELECT') ? db.prepare(text, params).all() : db.prepare(text, params).run()
      };
    },
    batch(statements) {
      sql.exec('BEGIN');
      try {
        const out = statements.map(s => s.query());
        sql.exec('COMMIT');
        return out;
      } catch (e) {
        sql.exec('ROLLBACK');
        throw e;
      }
    }
  };
  const origin = 'https://test.invalid';
  let now = Date.UTC(2026, 11, 4);
  const call = (board, method = 'GET', data, headers = {}) => serveRanking(new Request(origin + '/api/bestenliste?board=' + board, {
    method, headers: { Origin: origin, 'Content-Type': 'application/json', ...headers },
    body: data === undefined ? undefined : JSON.stringify(data)
  }), db, now);
  const post = (value = {}) => ({ alias: 14, score: 9, consent: true, key: randomUUID(), ...value });
  const result = async board => (await (await call(board)).json()).rows;
  return { call, post, result, advance: ms => { now += ms; }, sql };
}

test('score order, board isolation, private deletion, idempotency, expiry', async () => {
  const { call, post, result, advance, sql } = setup();
  assert.deepEqual(await result('inselpfad'), []);
  const first = post(), other = post({ alias: 250 }), fastest = post({ alias: 19, score: 8 });
  for (const data of [first, other, fastest]) assert.equal((await call('inselpfad', 'POST', data)).status, 201);
  assert.equal((await call('inselpfad', 'POST', first)).status, 200);
  assert.equal((await call('inselpfad', 'POST', { ...first, score: 12 })).status, 409);
  assert.equal((await call('bojen', 'POST', post({ score: 10123 }))).status, 201);
  assert.equal((await call('inselpfad', 'DELETE', { key: randomUUID() })).status, 200);
  assert.equal((await call('bojen', 'DELETE', { key: first.key })).status, 200);
  assert.deepEqual(await result('inselpfad'), [
    { alias: 19, score: 8 }, { alias: 14, score: 9 }, { alias: 250, score: 9 }
  ]);
  assert.equal(sql.prepare('SELECT length(removal_hash) n FROM game_rankings').get().n, 64);
  assert.equal(sql.prepare('SELECT COUNT(*) n FROM game_rankings WHERE removal_hash=?').get(first.key).n, 0);
  assert.equal((await call('inselpfad', 'DELETE', { key: first.key })).status, 200);
  assert.equal((await call('inselpfad', 'DELETE', { key: first.key })).status, 200);
  assert.equal((await result('inselpfad')).length, 2);
  assert.equal((await result('bojen')).length, 1);
  advance(90 * 86400000);
  assert.deepEqual(await result('inselpfad'), []);
  assert.equal(sql.prepare('SELECT COUNT(*) n FROM game_rankings').get().n, 0);
});

test('rejects unauthorised types, invalid metrics, extra text and cross-origin writes', async () => {
  const { call, post, result } = setup();
  assert.equal((await call('unknown')).status, 400);
  assert.equal((await call('bojen','PUT')).status, 405);
  for (const invalid of [{ consent: false }, { score: 7 }, { score: 8.5 }, { alias: -1 }, { alias: 256 },
    { alias: 'Some name' }, { comment: 'Hey' }, { key: 'short' }, { note: 'x'.repeat(700) }])
    assert.equal((await call('inselpfad', 'POST', post(invalid))).status, 400);
  for (const board of ['wuestenbogen', 'piratenjagd', 'bojen']) {
    assert.equal((await call(board, 'POST', post({ score: 0 }))).status, 400);
    assert.equal((await call(board, 'POST', post({ score: 6100 }))).status, 201);
  }
  assert.equal((await call('inselpfad', 'POST', post(), { Origin: 'https://else.invalid' })).status, 403);
  assert.equal((await call('inselpfad', 'DELETE', { key: randomUUID() }, { 'Sec-Fetch-Site': 'cross-site' })).status, 403);
  assert.equal((await call('inselpfad', 'POST', post(), { 'Content-Type': 'text/plain' })).status, 415);
  assert.deepEqual(await result('inselpfad'), []);
});

test('expedition leaderboards compare only the same game and route', async () => {
  const { call, post, result } = setup();
  for (const [board, minimum] of [['deck-frei', 1], ['dosenkai', 1], ['ballonfaehre', 3], ['hinter-mauer', 1], ['tor-balliste', 3], ['aussenriff-land', 6], ['aussenriff-bridge', 8]]) {
    assert.equal((await call(board, 'POST', post({ score: minimum - 1 }))).status, 400);
    assert.deepEqual(await result(board), []);
    assert.equal((await call(board, 'POST', post({ score: minimum }))).status, 201);
    assert.equal((await result(board))[0].score, minimum);
  }
  assert.deepEqual(await result('inselpfad'), []);
});

test('per-game limit, retry after quota, and top twenty', async () => {
  const { call, post, result, advance } = setup();
  const first = post();
  assert.equal((await call('inselpfad', 'POST', first)).status, 201);
  for (let i = 1; i < 20; i++) assert.equal((await call('inselpfad', 'POST', post({ score: i + 10 }))).status, 201);
  assert.equal((await call('inselpfad', 'POST', post())).status, 429);
  assert.equal((await call('inselpfad', 'POST', first)).status, 200);
  advance(61000);
  assert.equal((await call('inselpfad', 'POST', post({ score: 8 }))).status, 201);
  const rows = await result('inselpfad');
  assert.equal(rows[0].score, 8);
  assert.equal(rows.length, 20);
});
