const sections = new Set(['startseite', 'spiele', 'comics', 'lernen', 'werkstatt', 'piratenjagd', 'wuestenbogen', 'inselpfad', 'das-wehr']);
const languages = new Set(['de', 'en', 'zh']);
const fields = ['requestId', 'section', 'language', 'suggestion', 'allowPublication'];
const requestIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const lifetime = 90 * 86400;
const schema = [
  `CREATE TABLE IF NOT EXISTS team_ideas (
    request_key TEXT PRIMARY KEY NOT NULL,
    submitted_at INTEGER NOT NULL,
    section TEXT NOT NULL,
    language TEXT NOT NULL,
    suggestion TEXT NOT NULL,
    allow_publication INTEGER NOT NULL CHECK (allow_publication IN (0, 1))
  )`,
  'CREATE INDEX IF NOT EXISTS team_ideas_time ON team_ideas(submitted_at)'
];

function json(status, body, headers = {}) {
  return Response.json(body, {status, headers: {
    'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers
  }});
}

async function parseIdea(request) {
  const maxBytes = 8192;
  if (!request.body || Number(request.headers.get('Content-Length')) > maxBytes) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder('utf-8', {fatal: true});
  let bytes = 0;
  let body = '';
  try {
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBytes) {
        await reader.cancel();
        return null;
      }
      body += decoder.decode(value, {stream: true});
    }
    const idea = JSON.parse(body + decoder.decode());
    if (!idea || Object.keys(idea).length !== fields.length || !fields.every(k => Object.hasOwn(idea, k)) ||
        typeof idea.requestId !== 'string' || !requestIdPattern.test(idea.requestId) ||
        !sections.has(idea.section) || !languages.has(idea.language) || typeof idea.allowPublication !== 'boolean' ||
        typeof idea.suggestion !== 'string' || idea.suggestion.length > 600 || !idea.suggestion.trim() ||
        /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(idea.suggestion)) return null;
    return {...idea, requestId: idea.requestId.toLowerCase(), suggestion: idea.suggestion.trim()};
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

function needsTable(error) {
  for (let cause = error; cause; cause = cause.cause) {
    if (/no such table:\s*(?:main\.)?team_ideas\b/i.test(cause.message || '')) return true;
    if (cause === cause.cause) break;
  }
  return false;
}

async function handle(db, idea, now) {
  const cutoff = now - lifetime;
  const expire = db.prepare('DELETE FROM team_ideas WHERE submitted_at <= ?').bind(cutoff);
  if (!idea) {
    const stale = await db.prepare('SELECT 1 FROM team_ideas WHERE submitted_at <= ? LIMIT 1').bind(cutoff).first();
    if (stale) await expire.run();
    return json(200, {available: true});
  }
  const insert = db.prepare(`INSERT INTO team_ideas
    (request_key, submitted_at, section, language, suggestion, allow_publication)
    SELECT ?, ?, ?, ?, ?, ?
    WHERE (SELECT COUNT(*) FROM team_ideas WHERE submitted_at > ?) < 10
      AND (SELECT COUNT(*) FROM team_ideas WHERE submitted_at > ?) < 100
    ON CONFLICT(request_key) DO NOTHING`);
  const flag = Number(idea.allowPublication);
  const [, , found] = await db.batch([
    expire,
    insert.bind(idea.requestId, now, idea.section, idea.language, idea.suggestion, flag, now - 60, now - 86400),
    db.prepare('SELECT section, language, suggestion, allow_publication FROM team_ideas WHERE request_key = ?').bind(idea.requestId)
  ]);
  const row = found.results[0];
  if (!row) return json(429, {error: 'quota'}, {'Retry-After': '60'});
  if (row.section !== idea.section || row.language !== idea.language || row.suggestion !== idea.suggestion ||
      row.allow_publication !== flag) return json(409, {error: 'conflict'});
  return json(202, {status: 'received', receipt: idea.requestId});
}

export async function serveIdeas(request, db, clock = Date.now()) {
  const isPost = request.method === 'POST';
  if (!isPost && request.method !== 'GET') return json(405, {error: 'method'}, {Allow: 'GET, POST'});
  let idea;
  if (isPost) {
    if (request.headers.get('Origin') !== new URL(request.url).origin || request.headers.get('Sec-Fetch-Site') === 'cross-site') {
      return json(403, {error: 'origin'});
    }
    if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
      return json(415, {error: 'type'});
    }
    idea = await parseIdea(request);
    if (!idea) return json(400, {error: 'validation'});
  }
  if (!db) return json(503, {error: 'unavailable'});
  const seconds = Math.floor(clock / 1000);
  try {
    try {
      return await handle(db, idea, seconds);
    } catch (error) {
      if (!needsTable(error)) throw error;
      await db.batch(schema.map(sql => db.prepare(sql)));
      return await handle(db, idea, seconds);
    }
  } catch {
    return json(503, {error: 'unavailable'});
  }
}

export function onRequest({request, env}) {
  return serveIdeas(request, env.PUBLIC_TRACES_DB);
}
