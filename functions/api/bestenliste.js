// Each discipline has a single comparable measure. A smaller result ranks first.
const limits = new Map([
  ['bojen', [10, 86400000]],
  ['wuestenbogen', [1000, 86400000]],
  ['piratenjagd', [4000, 86400000]],
  ['inselpfad', [8, 99999]],
  ['deck-frei', [1, 99999]],
  ['ballonfaehre', [3, 99999]],
  ['hinter-mauer', [1, 99999]],
  ['tor-balliste', [3, 99999]],
  ['dosenkai', [1, 99999]],
  ['aussenriff-land', [6, 99999]],
  ['aussenriff-bridge', [8, 99999]]
]);
const life = 90 * 86400;
const schema = [
  `CREATE TABLE IF NOT EXISTS game_rankings (
    id INTEGER PRIMARY KEY,
    removal_hash TEXT NOT NULL UNIQUE,
    board TEXT NOT NULL,
    alias INTEGER NOT NULL,
    score INTEGER NOT NULL,
    submitted INTEGER NOT NULL
  )`,
  'CREATE INDEX IF NOT EXISTS game_rank_order ON game_rankings(board,score,submitted,id)',
  'CREATE INDEX IF NOT EXISTS game_rank_time ON game_rankings(submitted)'
];

function json(status, data, extra = {}) {
  return Response.json(data, { status, headers: {
    'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...extra
  }});
}

async function body(request) {
  const maxBytes = 512;
  if (!request.body || Number(request.headers.get('Content-Length')) > maxBytes) return null;
  const reader = request.body.getReader();
  const bytes = new Uint8Array(maxBytes);
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (length + value.length > maxBytes) {
        await reader.cancel();
        return null;
      }
      bytes.set(value, length);
      length += value.length;
    }
    const data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, length)));
    return data && typeof data === 'object' && !Array.isArray(data) ? data : null;
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

async function keyHash(key) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key));
  return [...new Uint8Array(digest)].map(n => n.toString(16).padStart(2, '0')).join('');
}

function missingTable(error) {
  for (let cause = error; cause; cause = cause.cause) {
    if (/no such table:\s*(?:main\.)?game_rankings\b/i.test(cause.message || '')) return true;
    if (cause === cause.cause) break;
  }
  return false;
}

export async function serveRanking(request, db, now = Date.now()) {
  const { method } = request;
  const url = new URL(request.url);
  const board = url.searchParams.get('board');
  if (!['GET', 'POST', 'DELETE'].includes(method)) return json(405, { error: 'method' }, { Allow: 'GET, POST, DELETE' });
  if (!limits.has(board)) return json(400, { error: 'board' });
  let data;
  let hash;
  if (method !== 'GET') {
    if (request.headers.get('Origin') !== url.origin || request.headers.get('Sec-Fetch-Site') === 'cross-site')
      return json(403, { error: 'origin' });
    if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json')
      return json(415, { error: 'type' });
    data = await body(request);
    if (!data || typeof data.key !== 'string' || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(data.key))
      return json(400, { error: 'key' });
    if (method === 'POST') {
      const [min, max] = limits.get(board);
      if (Object.keys(data).length !== 4 || data.consent !== true ||
          !Number.isInteger(data.alias) || data.alias < 0 || data.alias >= 256 ||
          !Number.isSafeInteger(data.score) || data.score < min || data.score > max)
        return json(400, { error: 'score' });
    } else if (Object.keys(data).length !== 1) return json(400, { error: 'fields' });
    hash = await keyHash(data.key);
  }
  if (!db) return json(503, { error: 'unavailable' });
  const seconds = Math.floor(now / 1000);
  const cutoff = seconds - life;
  async function perform() {
    if (method === 'DELETE') {
      await db.prepare('DELETE FROM game_rankings WHERE removal_hash = ? AND board = ?').bind(hash, board).run();
      return json(200, { status: 'removed' });
    }
    const purge = db.prepare('DELETE FROM game_rankings WHERE submitted <= ?').bind(cutoff);
    if (method === 'GET') {
      const stale = await db.prepare('SELECT 1 FROM game_rankings WHERE submitted <= ? LIMIT 1').bind(cutoff).first();
      if (stale) await purge.run();
      const { results } = await db.prepare(`SELECT alias, score FROM game_rankings
        WHERE board = ? AND submitted > ? ORDER BY score, submitted, id LIMIT 20`).bind(board, cutoff).all();
      return json(200, { rows: results });
    }
    const [, inserted, found] = await db.batch([purge, db.prepare(`INSERT INTO game_rankings
      (removal_hash, board, alias, score, submitted)
      SELECT ?,?,?,?,? WHERE
        (SELECT COUNT(*) FROM game_rankings WHERE board = ? AND submitted > ?) < 20 AND
        (SELECT COUNT(*) FROM game_rankings WHERE board = ? AND submitted > ?) < 300
      ON CONFLICT(removal_hash) DO NOTHING`).bind(hash, board, data.alias, data.score, seconds,
        board, seconds - 60, board, seconds - 86400),
      db.prepare('SELECT board, alias, score FROM game_rankings WHERE removal_hash = ?').bind(hash)
    ]);
    const row = found.results[0];
    if (!row) return json(429, { error: 'quota' }, { 'Retry-After': '60' });
    if (row.board !== board || row.alias !== data.alias || row.score !== data.score)
      return json(409, { error: 'conflict' });
    return json(inserted.meta.changes ? 201 : 200, { status: 'saved' });
  }
  try {
    try {
      return await perform();
    } catch (error) {
      if (!missingTable(error)) throw error;
      await db.batch(schema.map(sql => db.prepare(sql)));
      return await perform();
    }
  } catch {
    return json(503, { error: 'unavailable' });
  }
}

export function onRequest({ request, env }) {
  return serveRanking(request, env.PUBLIC_TRACES_DB);
}
