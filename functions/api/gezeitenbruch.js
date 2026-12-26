import { verify, dlhTape } from '../../prototypes/gezeitenbruch-mobile/verify.mjs';

// Publish one versioned, read-only AI entry in both Wechsel standings.
// Keep player ranks, visibility limits, consent and expiry independent of it.
const aiId = 'dlh-cycle-1';
let reference;
function aiEntry() {
  if (reference === undefined) {
    const result = verify('cycle', dlhTape());
    reference = result?.marks === 3 && result.steps === 2273 ?
      {id:aiId, alias:'DLH', kind:'ai', steps:result.steps, marks:result.marks} : null;
  }
  return reference;
}

// Each version has a fixed tide and simulation. The generic game rankings
// have no replay verifier, so keep their schema and routes completely separate.
const age = 90 * 86400;
const maxBytes = 20 * 1024;
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const colors = 'Amber Aqua Azure Coral Copper Crimson Flint Gold Indigo Jade Lilac Mint Pearl Ruby Silver Teal'.split(' ');
const animals = 'Alpaca Badger Bison Cobra Comet Dino Falcon Gecko Heron Koala Lynx Manta Otter Panda Raven Tiger'.split(' ');
const aliases = new Set(['SirCollins', ...colors.flatMap(c => animals.map(a => c + ' ' + a))]);
const schema = [
  `CREATE TABLE IF NOT EXISTS gb_times_v1 (
     site TEXT NOT NULL, route TEXT NOT NULL, category TEXT NOT NULL,
     owner TEXT NOT NULL, id TEXT NOT NULL UNIQUE,
     alias TEXT NOT NULL, steps INTEGER NOT NULL, marks INTEGER NOT NULL,
     tape TEXT NOT NULL, submitted INTEGER NOT NULL,
     PRIMARY KEY (site, owner, route, category)
   )`,
  'CREATE INDEX IF NOT EXISTS gb_order_v1 ON gb_times_v1(site, route, category, steps, submitted, id)',
  'CREATE INDEX IF NOT EXISTS gb_time_v1 ON gb_times_v1(site, submitted)'
];

function json(status, data, headers = {}) {
  return Response.json(data, { status, headers: {
    'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff',
    'Cross-Origin-Resource-Policy': 'same-origin', ...headers
  }});
}
const failure = (status, error) => json(status, {error});

async function parse(request) {
  if (!request.body) return null;
  const reader = request.body.getReader();
  const buf = new Uint8Array(maxBytes);
  let length = 0;
  try {
    for (;;) {
      const {done, value} = await reader.read();
      if (done) break;
      if (length + value.length > maxBytes) {
        await reader.cancel();
        return null;
      }
      buf.set(value, length);
      length += value.length;
    }
    const data = JSON.parse(new TextDecoder('utf-8', {fatal:true}).decode(buf.subarray(0, length)));
    return data && typeof data === 'object' && !Array.isArray(data) ? data : null;
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

async function hash(key) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('gb-v1:' + key));
  return [...new Uint8Array(digest)].map(n => n.toString(16).padStart(2, '0')).join('');
}

// Only verified input goes into storage. Three control bits and five repeat
// bits per byte keep sustained movements compact. No full paths in list reads.
function pack(tape) {
  const input = atob(tape);
  let bytes = '';
  for (let i=0; i<input.length;) {
    let count = 1;
    while (count < 32 && input[i+count] === input[i]) count++;
    bytes += String.fromCharCode((count-1) << 3 | input.charCodeAt(i));
    i += count;
  }
  return btoa(bytes);
}

function unpack(tape) {
  let bytes = '';
  for (const char of atob(tape)) {
    const n = char.charCodeAt(0);
    bytes += String.fromCharCode(n & 7).repeat((n >>> 3) + 1);
  }
  return btoa(bytes);
}

const fields = 'id, alias, steps, marks';
const board = 'site=?1 AND route=?2 AND category=?3 AND submitted>?4';
const byTime = 'ORDER BY steps, submitted, id';
// The ghost and leaderboard use exactly the same ordering for equal times.
const nextQuery = `SELECT ${fields} FROM gb_times_v1 WHERE ${board}
  AND steps < (SELECT steps FROM gb_times_v1 WHERE ${board} AND owner=?5)
  ORDER BY steps DESC, submitted, id LIMIT 1`;

async function read(db, purge, params, owner, ghost) {
  const query = sql => db.prepare(sql).bind(...params);
  if (ghost) {
    // A replay ID by itself confers no permission. Re-evaluate the current
    // top five and this profile's closest strictly faster rival on every read.
    const allowed = db.prepare(`WITH leaders AS (
      SELECT id FROM gb_times_v1 WHERE ${board} ${byTime} LIMIT 5
    ), rival AS (${nextQuery})
    SELECT ${fields}, tape FROM gb_times_v1
    WHERE id=?6 AND id IN (SELECT id FROM leaders UNION ALL SELECT id FROM rival)`)
      .bind(...params, owner, ghost);
    const [, result] = await db.batch([purge, allowed]);
    const row = result.results[0];
    return row ? json(200, {...row, tape:unpack(row.tape)}) : failure(404, 'ghost');
  }

  const statements = [
    purge,
    query(`SELECT ${fields} FROM gb_times_v1 WHERE ${board} ${byTime} LIMIT 20`),
    query(`SELECT COUNT(*) AS n FROM gb_times_v1 WHERE ${board}`)
  ];
  if (owner) {
    for (const pick of [
      `SELECT ${fields} FROM gb_times_v1 WHERE ${board} AND owner=?5`, nextQuery
    ]) {
      statements.push(db.prepare(`WITH person AS (${pick})
        SELECT person.*, 1+(SELECT COUNT(*) FROM gb_times_v1
          WHERE ${board} AND steps < person.steps) AS rank FROM person`)
        .bind(...params, owner));
    }
  }
  const [, head, size, own, rival] = await db.batch(statements);
  const rows = head.results;
  for (let i=0; i<rows.length; i++) {
    rows[i].rank = i && rows[i].steps === rows[i-1].steps ? rows[i-1].rank : i+1;
  }
  const ai = params[1] === 'cycle' ? aiEntry() : undefined;
  return json(200, {rows, total:size.results[0].n, me:own?.results[0] ?? null, next:rival?.results[0] ?? null, ai});
}

async function publish(db, purge, site, route, owner, data, result, now) {
  // Bound recent entries without tracking addresses or devices. The quota
  // check and both class updates share one D1 transaction. Ties never
  // overwrite the original replay or extend its lifetime.
  const limit = `SELECT
    (SELECT COUNT(*) FROM gb_times_v1 WHERE site=?1 AND route=?2 AND submitted>?3) >= 20 OR
    (SELECT COUNT(*) FROM gb_times_v1 WHERE site=?1 AND route=?2 AND submitted>?4) >= 200 AS busy`;
  const args = [site, route, now-60, now-86400];
  const check = db.prepare(limit).bind(...args);
  const save = db.prepare(`WITH quota AS (${limit}), destinations(category, id) AS (
    SELECT 'open', ?5 UNION ALL SELECT 'all', ?6 WHERE ?7=3
  )
  INSERT INTO gb_times_v1 (site,route,category,owner,id,alias,steps,marks,tape,submitted)
  SELECT ?1,?2,category,?8,id,?9,?10,?7,?11,?12 FROM destinations WHERE NOT (SELECT busy FROM quota)
  ON CONFLICT(site,owner,route,category) DO UPDATE SET
    id=excluded.id, alias=excluded.alias, steps=excluded.steps, marks=excluded.marks,
    tape=excluded.tape, submitted=excluded.submitted
  WHERE excluded.steps < gb_times_v1.steps`).bind(...args, crypto.randomUUID(), crypto.randomUUID(),
    result.marks, owner, data.alias, result.steps, pack(data.tape), now);
  const [, quota, saved] = await db.batch([purge, check, save]);
  if (quota.results[0].busy) return json(429, {error:'quota'}, {'Retry-After':'60'});
  return json(200, {status:saved.meta.changes ? 'saved' : 'unchanged'});
}

export async function serveRanking(request, db, now = Date.now()) {
  const {method, headers} = request;
  const url = new URL(request.url);
  const p = url.searchParams;
  const route = p.get('route'), category = p.get('class'), ghost = p.get('ghost');
  if (!['GET','POST','DELETE'].includes(method)) {
    return json(405, {error:'method'}, {Allow:'GET, POST, DELETE'});
  }
  if (p.get('v') !== '1' || !['cycle','low','high'].includes(route) ||
      !['open','all'].includes(category) ||
      (ghost !== null && (method !== 'GET' || (ghost !== aiId && !uuid.test(ghost)))) ||
      [...p].length !== (ghost === null ? 3 : 4)) return failure(400, 'board');
  const site = ['thetwokings.de','www.thetwokings.de'].includes(url.hostname) ? 'live' : 'preview';
  let data, result, key = headers.get('X-GB-Key');
  if (method !== 'GET') {
    if (headers.get('Origin') !== url.origin || headers.get('Sec-Fetch-Site') === 'cross-site')
      return failure(403, 'origin');
    if (headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json')
      return failure(415, 'type');
    if (Number(headers.get('Content-Length')) > maxBytes) return failure(413, 'size');
    data = await parse(request);
    if (!data || typeof data.key !== 'string' || Object.keys(data).length !== (method === 'POST' ? 4 : 1))
      return failure(400, 'fields');
    key = data.key;
  }
  if (key !== null && !uuid.test(key)) return failure(400, 'key');
  if (ghost === aiId) {
    const ai = route === 'cycle' && aiEntry();
    return ai ? json(200, {...ai, tape:dlhTape()}) : failure(404, 'ghost');
  }
  if (!db) return failure(503, 'unavailable');
  if (method === 'POST') {
    if (data.consent !== true || !aliases.has(data.alias)) return failure(400, 'fields');
    result = verify(route, data.tape);
    if (!result || (category === 'all' && result.marks !== 3)) return failure(422, 'run');
  }

  const owner = key ? await hash(key) : null;
  const seconds = Math.floor(now/1000);
  const cutoff = seconds-age;
  async function perform() {
    if (method === 'DELETE') {
      await db.prepare('DELETE FROM gb_times_v1 WHERE site=? AND owner=?').bind(site, owner).run();
      return json(200, {status:'removed'});
    }
    const purge = db.prepare('DELETE FROM gb_times_v1 WHERE site=? AND submitted<=?').bind(site, cutoff);
    if (method === 'GET') return read(db, purge, [site,route,category,cutoff], owner, ghost);
    return publish(db, purge, site, route, owner, data, result, seconds);
  }
  try {
    try {
      return await perform();
    } catch (error) {
      // As in the existing games, initialise once on a fresh binding.
      const missing = /no such table:\s*(?:main\.)?gb_times_v1\b/i;
      if (!missing.test(error.message) && !missing.test(error.cause?.message)) throw error;
      await db.batch(schema.map(sql => db.prepare(sql)));
      return await perform();
    }
  } catch {
    return failure(503, 'unavailable');
  }
}

export function onRequest({request, env}) {
  return serveRanking(request, env.PUBLIC_TRACES_DB);
}
