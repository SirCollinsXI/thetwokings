import {detailUrl, seedFeed, siteLanguage} from '../../fundstuecke-katalog.mjs';

const lifetime = 30 * 86400;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const places = new Set(seedFeed('de').places.map(place => place.id));
const fields = ['requestId', 'place', 'language', 'text', 'kind', 'consent'];
const publicationFields = 'public_id, place, language, observation, kind, published_at';
const approved = 'published_at IS NOT NULL AND consent_version = 1';
const stale = 'published_at IS NULL AND submitted_at <= ?';
const schema = [
  `CREATE TABLE IF NOT EXISTS discoveries (
    request_key TEXT PRIMARY KEY NOT NULL, public_id TEXT UNIQUE NOT NULL,
    submitted_at INTEGER NOT NULL, place TEXT NOT NULL, language TEXT NOT NULL,
    observation TEXT NOT NULL, kind TEXT NOT NULL,
    consent_version INTEGER NOT NULL CHECK(consent_version = 1),
    published_at INTEGER CHECK(published_at IS NULL OR published_at >= submitted_at)
  )`,
  'CREATE INDEX IF NOT EXISTS discoveries_review_time ON discoveries(published_at, submitted_at)',
  'CREATE INDEX IF NOT EXISTS discoveries_submission_time ON discoveries(submitted_at)'
];

export function json(status, data, headers = {}) {
  return Response.json(data, {status, headers: {
    'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers
  }});
}

async function parse(request) {
  const maxBytes = 4096;
  if (!request.body || Number(request.headers.get('Content-Length')) > maxBytes) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder('utf-8', {fatal:true});
  let bytes = 0, body = '';
  try {
    for (;;) {
      const {done, value} = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBytes) { await reader.cancel(); return null; }
      body += decoder.decode(value, {stream:true});
    }
    const data = JSON.parse(body + decoder.decode());
    if (!data || Object.keys(data).length !== fields.length || !fields.every(k => Object.hasOwn(data,k))
      || data.consent !== true || typeof data.requestId !== 'string' || !uuid.test(data.requestId)
      || !places.has(data.place) || !['de','en','zh'].includes(data.language)
      || !['','human','assisted','ai'].includes(data.kind) || typeof data.text !== 'string') return null;
    const text = data.text.trim().normalize('NFC');
    const check = text.normalize('NFKC');
    if (!text || [...text].length > 300 || /[\p{Cc}\p{Cf}<>@]/u.test(check)
      || /(?:https?:|www\.|mailto:|\b[\p{L}\p{N}-]+\.[a-z]{2,}(?:\b|\/))/iu.test(check)
      || /(?:\+?\d[() .-]*){7,}/u.test(check)) return null;
    return {...data, text, requestId: data.requestId.toLowerCase()};
  } catch {
    return null;
  } finally { reader.releaseLock(); }
}

function missingTable(error) {
  for (let cause = error; cause; cause = cause.cause) {
    if (/no such table:\s*(?:main\.)?discoveries\b/i.test(cause.message || '')) return true;
    if (cause === cause.cause) break;
  }
  return false;
}

async function withStore(db, perform) {
  if (!db) throw new Error('D1 unavailable');
  try { return await perform(); } catch (error) {
    if (!missingTable(error)) throw error;
    await db.batch(schema.map(sql => db.prepare(sql)));
    return perform();
  }
}

async function purge(db, cutoff) {
  if (await db.prepare('SELECT 1 FROM discoveries WHERE ' + stale + ' LIMIT 1').bind(cutoff).first()) {
    await db.prepare('DELETE FROM discoveries WHERE ' + stale).bind(cutoff).run();
  }
}

function guestItem(row, feed) {
  const place = feed.places.find(p => p.id === row.place);
  return {id: row.public_id, place: row.place, project: place.project, location: place.title,
    title: place.title, text: row.observation, language: row.language, kind: row.kind,
    action: place.action, source: place.source, url: detailUrl(row.public_id, feed.language),
    published: new Date(row.published_at * 1000).toISOString()};
}

export async function itemLookup(db, id, language) {
  const feed = seedFeed(language);
  const seed = feed.items.find(x => x.id === id);
  if (seed) return {status:200,item:seed};
  if (!uuid.test(id)) return {status:404};
  try {
    const row = await withStore(db, () => db.prepare('SELECT ' + publicationFields + ' FROM discoveries WHERE public_id = ? AND ' + approved)
      .bind(id.toLowerCase()).first());
    return row ? {status:200,item:guestItem(row,feed)} : {status:404};
  } catch { return {status:503}; }
}

async function list(db, language, cutoff) {
  const feed = seedFeed(language);
  try {
    const result = await withStore(db, async () => {
      await purge(db, cutoff);
      return db.prepare('SELECT ' + publicationFields + ' FROM discoveries WHERE ' + approved
        + ' ORDER BY published_at DESC, public_id DESC LIMIT 100').all();
    });
    feed.items.push(...result.results.map(row => guestItem(row, feed)));
    return json(200, {...feed, available:true});
  } catch { return json(200, {...feed, available:false}); }
}

async function enqueue(db, data, time) {
  const insert = db.prepare(`INSERT INTO discoveries
    (request_key, public_id, submitted_at, place, language, observation, kind, consent_version)
    SELECT ?, ?, ?, ?, ?, ?, ?, 1
    WHERE (SELECT COUNT(*) FROM discoveries WHERE published_at IS NULL) < 150
      AND (SELECT COUNT(*) FROM discoveries WHERE submitted_at > ?) < 10
      AND (SELECT COUNT(*) FROM discoveries WHERE submitted_at > ?) < 100
    ON CONFLICT(request_key) DO NOTHING`);
  const result = await db.batch([
    db.prepare('DELETE FROM discoveries WHERE ' + stale).bind(time - lifetime),
    insert.bind(data.requestId, crypto.randomUUID(), time, data.place, data.language, data.text, data.kind, time - 60, time - 86400),
    db.prepare('SELECT place, language, observation, kind FROM discoveries WHERE request_key = ?').bind(data.requestId)
  ]);
  const row = result[2].results[0];
  if (!row) return json(429,{error:'quota'},{'Retry-After':'60'});
  if (row.observation !== data.text || row.place !== data.place || row.language !== data.language || row.kind !== data.kind)
    return json(409,{error:'conflict'});
  return json(202,{status:'pending',receipt:data.requestId});
}

export async function discoveriesApi(request, db, now = Date.now()) {
  const url = new URL(request.url);
  const language = siteLanguage(url.searchParams.get('lang'));
  const time = Math.floor(now / 1000);
  if (request.method === 'GET') {
    if (!url.searchParams.has('id')) return list(db,language,time-lifetime);
    const result = await itemLookup(db,url.searchParams.get('id'),language);
    return result.item ? json(200,result.item) : json(result.status,{error:result.status === 404 ? 'not-found' : 'unavailable'});
  }
  if (request.method !== 'POST') return json(405,{error:'method'},{Allow:'GET, POST'});
  if (request.headers.get('Origin') !== url.origin || request.headers.get('Sec-Fetch-Site') === 'cross-site')
    return json(403,{error:'origin'});
  if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json') return json(415,{error:'type'});
  const data = await parse(request);
  if (!data) return json(400,{error:'validation'});
  try { return await withStore(db,() => enqueue(db,data,time)); }
  catch { return json(503,{error:'unavailable'}); }
}
