const categories = new Set(['languages', 'pc', 'molding', 'music', 'games', 'dev', 'ai', 'lounge', 'kitchen']);
const fields = ['requestId', 'category', 'thread', 'title', 'text', 'nick', 'language', 'consent'];
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const perPage = 20;
const day = 86400;
const expired = 'published_at IS NULL AND submitted_at <= ?';
const publicOnly = 'published_at IS NOT NULL AND consent_version = 1';

// An empty thread_id denotes a topic. Replies belong to a published topic or
// the editorial question ttk-<category>. Moderation happens only inside D1.
const schema = [
  `CREATE TABLE IF NOT EXISTS forum_posts (
    request_key TEXT PRIMARY KEY NOT NULL,
    public_id TEXT NOT NULL UNIQUE,
    category TEXT NOT NULL,
    thread_id TEXT NOT NULL,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    nick TEXT NOT NULL,
    language TEXT NOT NULL CHECK(language IN ('de','en','zh')),
    consent_version INTEGER NOT NULL CHECK(consent_version = 1),
    submitted_at INTEGER NOT NULL,
    published_at INTEGER CHECK(published_at IS NULL OR published_at >= submitted_at),
    CHECK((thread_id = '') = (title <> ''))
  )`,
  'CREATE INDEX IF NOT EXISTS forum_review ON forum_posts(published_at, submitted_at)',
  'CREATE INDEX IF NOT EXISTS forum_time ON forum_posts(submitted_at)',
  'CREATE INDEX IF NOT EXISTS forum_replies ON forum_posts(category, thread_id, published_at, public_id)'
];

function json(status, data, headers = {}) {
  return Response.json(data, {status, headers: {
    'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers
  }});
}

function validThread(id, category) {
  return typeof id === 'string' && (id === 'ttk-' + category || uuid.test(id));
}

function plain(value, limit, multiline = false) {
  if (typeof value !== 'string') return null;
  const text = value.replace(/\r\n?/g, '\n').trim().normalize('NFC');
  if ([...text].length > limit || (!multiline && text.includes('\n'))) return null;
  const check = text.normalize('NFKC').replaceAll('\n', ' ');
  if (/[\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}<>@]/u.test(check)
      || /(?:https?:|www\.|mailto:|\b[\p{L}\p{N}-]+\.[a-z]{2,}(?:\b|\/))/iu.test(check)
      || /(?:\+?\d[() .-]*){7,}/u.test(check)) return null;
  return text;
}

async function parse(request) {
  const maxBytes = 16384;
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
    if (!data || Object.keys(data).length !== fields.length || !fields.every(k => Object.hasOwn(data, k))
        || data.consent !== true || typeof data.requestId !== 'string' || !uuid.test(data.requestId)
        || !categories.has(data.category) || !['de','en','zh'].includes(data.language)
        || (data.thread !== '' && !validThread(data.thread, data.category))) return null;
    const title = plain(data.title, 100);
    const text = plain(data.text, 1200, true);
    const nick = plain(data.nick, 24);
    if (!text || nick === null || (data.thread ? title !== '' : !title)) return null;
    return {...data, requestId:data.requestId.toLowerCase(), thread:data.thread.toLowerCase(), title, text, nick};
  } catch {
    return null;
  } finally { reader.releaseLock(); }
}

function pagination(category, page, total) {
  return {available:true, category, page, total, hasMore: page * perPage < total};
}

const iso = seconds => seconds == null ? null : new Date(seconds * 1000).toISOString();
function post(row) {
  return {id:row.public_id, text:row.body, nick:row.nick, language:row.language, published:iso(row.published_at)};
}
function topic(row) {
  return {...post(row), title:row.title, replies:row.replies, latest:iso(row.latest)};
}

const allTopics = `SELECT t.category, t.public_id, t.title, t.body, t.nick, t.language, t.published_at,
    COUNT(r.public_id) AS replies, COALESCE(MAX(r.published_at), t.published_at) AS latest
  FROM forum_posts t
  LEFT JOIN forum_posts r ON r.category = t.category AND r.thread_id = t.public_id
    AND r.published_at IS NOT NULL AND r.consent_version = 1
  WHERE t.thread_id = '' AND t.published_at IS NOT NULL AND t.consent_version = 1`;
const topics = allTopics + ' AND t.category = ?';
const activityOrder = ' GROUP BY t.public_id ORDER BY latest DESC, t.public_id DESC LIMIT ? OFFSET ?';
const countReplies = `SELECT COUNT(*) AS replies, MAX(published_at) AS latest
  FROM forum_posts WHERE category = ? AND thread_id = ? AND ` + publicOnly;

// Keep the full overview in a single D1 batch, including expiry of old drafts.
async function overview(db, page, cutoff) {
  const [, stats, count, rows] = await db.batch([
    db.prepare('DELETE FROM forum_posts WHERE ' + expired).bind(cutoff),
    db.prepare(`SELECT category, COUNT(*) AS replies, MAX(published_at) AS latest
      FROM forum_posts WHERE thread_id = ('ttk-' || category) AND ` + publicOnly + ' GROUP BY category'),
    db.prepare(`SELECT COUNT(*) AS total FROM forum_posts WHERE thread_id = '' AND ` + publicOnly),
    db.prepare(allTopics + activityOrder).bind(perPage, (page - 1) * perPage)
  ]);
  const counts = new Map(stats.results.map(item => [item.category, item]));
  const starters = Array.from(categories, category => {
    const row = counts.get(category);
    return {id:'ttk-' + category, category, replies:row?.replies ?? 0, latest:iso(row?.latest)};
  });
  return json(200, {...pagination('all', page, count.results[0].total), starters,
    threads:rows.results.map(row => ({...topic(row), category:row.category}))});
}

async function list(db, category, page) {
  const id = 'ttk-' + category;
  const [starter, count, rows] = await db.batch([
    db.prepare(countReplies).bind(category, id),
    db.prepare(`SELECT COUNT(*) AS total FROM forum_posts WHERE category = ? AND thread_id = '' AND ` + publicOnly).bind(category),
    db.prepare(topics + activityOrder)
      .bind(category, perPage, (page - 1) * perPage)
  ]);
  const {replies, latest} = starter.results[0];
  return json(200, {...pagination(category, page, count.results[0].total),
    starter:{id, replies, latest:iso(latest)}, threads:rows.results.map(topic)});
}

async function detail(db, category, id, page) {
  const editorial = id === 'ttk-' + category;
  const [parent, rows] = await db.batch([
    editorial ? db.prepare(countReplies).bind(category, id)
      : db.prepare(topics + ' AND t.public_id = ? GROUP BY t.public_id').bind(category, id),
    db.prepare(`SELECT public_id, body, nick, language, published_at FROM forum_posts
      WHERE category = ? AND thread_id = ? AND ` + publicOnly + ' ORDER BY published_at, public_id LIMIT ? OFFSET ?')
      .bind(category, id, perPage, (page - 1) * perPage)
  ]);
  const row = parent.results[0];
  if (!row) return json(404, {error:'not-found'});
  const thread = editorial ? {id, title:'', text:'', nick:'', language:'', published:null,
    replies:row.replies, latest:iso(row.latest)} : topic(row);
  return json(200, {...pagination(category, page, row.replies), thread, replies:rows.results.map(post)});
}

async function enqueue(db, data, now) {
  // D1 executes the batch atomically. Never accept a reply to another reply,
  // an unpublished topic, or a topic from another category.
  const {requestId, category, thread, title, text, nick, language} = data;
  const needsParent = thread !== '' && thread !== 'ttk-' + category;
  const parent = `SELECT 1 FROM forum_posts WHERE public_id = ? AND category = ? AND thread_id = '' AND ` + publicOnly;
  const insert = `INSERT INTO forum_posts
    (request_key, public_id, category, thread_id, title, body, nick, language, consent_version, submitted_at)
    SELECT ?, ?, ?, ?, ?, ?, ?, ?, 1, ?
    WHERE (SELECT COUNT(*) FROM forum_posts WHERE published_at IS NULL) < 150
      AND (SELECT COUNT(*) FROM forum_posts WHERE submitted_at > ?) < 10
      AND (SELECT COUNT(*) FROM forum_posts WHERE submitted_at > ?) < 100`
    + (needsParent ? ' AND EXISTS (' + parent + ')' : '') + ' ON CONFLICT(request_key) DO NOTHING';
  const statements = [
    db.prepare('DELETE FROM forum_posts WHERE ' + expired).bind(now - 30 * day),
    db.prepare(insert).bind(requestId, crypto.randomUUID(), category, thread, title, text, nick, language,
      now, now - 60, now - day, ...(needsParent ? [thread, category] : [])),
    db.prepare('SELECT category, thread_id, title, body, nick, language FROM forum_posts WHERE request_key = ?').bind(requestId)
  ];
  if (needsParent) statements.push(db.prepare(parent).bind(thread, category));
  const result = await db.batch(statements);
  if (needsParent && !result[3].results.length) return json(404, {error:'not-found'});
  const saved = result[2].results[0];
  if (!saved) return json(429, {error:'quota'}, {'Retry-After':'60'});
  if (saved.category !== category || saved.thread_id !== thread || saved.title !== title
      || saved.body !== text || saved.nick !== nick || saved.language !== language) {
    return json(409, {error:'conflict'});
  }
  return json(202, {status:'pending', receipt:requestId});
}

async function read(db, {category, thread, page}, now) {
  const cutoff = now - 30 * day;
  if (category === 'all') return overview(db, page, cutoff);
  if (await db.prepare('SELECT 1 FROM forum_posts WHERE ' + expired + ' LIMIT 1').bind(cutoff).first()) {
    await db.prepare('DELETE FROM forum_posts WHERE ' + expired).bind(cutoff).run();
  }
  return thread ? detail(db, category, thread, page) : list(db, category, page);
}

export async function forumApi(request, db, clock = Date.now()) {
  const url = new URL(request.url);
  const now = Math.floor(clock / 1000);
  let execute;
  if (request.method === 'POST') {
    if (request.headers.get('Origin') !== url.origin || request.headers.get('Sec-Fetch-Site') === 'cross-site')
      return json(403, {error:'origin'});
    if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json')
      return json(415, {error:'type'});
    const data = await parse(request);
    if (!data || url.searchParams.get('category') === 'all') return json(400, {error:'validation'});
    execute = () => enqueue(db, data, now);
  } else if (request.method === 'GET') {
    const category = url.searchParams.get('category');
    const page = url.searchParams.get('page') ?? '1';
    const thread = url.searchParams.get('thread') ?? '';
    if (!/^[1-9]\d{0,5}$/.test(page) || (category !== 'all' && !categories.has(category))
        || (thread && (category === 'all' || !validThread(thread, category))))
      return json(400, {error:'validation'});
    execute = () => read(db, {category, page:Number(page), thread:thread.toLowerCase()}, now);
  } else {
    return json(405, {error:'method'}, {Allow:'GET, POST'});
  }

  if (!db) return json(503, {error:'unavailable'});
  try {
    try {
      return await execute();
    } catch (error) {
      const missing = [error?.message, error?.cause?.message].some(message =>
        /\bno such table:\s*(?:main\.)?forum_posts\b/i.test(message || ''));
      if (!missing) throw error;
      await db.batch(schema.map(sql => db.prepare(sql)));
      return await execute();
    }
  } catch {
    return json(503, {error:'unavailable'});
  }
}
