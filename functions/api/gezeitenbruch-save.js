// Private campaign card, independent of leaderboard aliases, keys and replays.
// The browser creates a dedicated 32-byte random key after opt-in. The server
// stores only its domain-separated digest. No public list or lookup by player.
const ttl = 90 * 86400000;
const maxBytes = 2048;
const schema = [
  `CREATE TABLE IF NOT EXISTS gb_saves_v1 (
     site TEXT NOT NULL, owner TEXT NOT NULL, revision INTEGER NOT NULL,
     payload TEXT NOT NULL, created INTEGER NOT NULL, updated INTEGER NOT NULL,
     PRIMARY KEY (site, owner)
   )`,
  'CREATE INDEX IF NOT EXISTS gb_save_age_v1 ON gb_saves_v1(updated)',
  'CREATE INDEX IF NOT EXISTS gb_save_creation_v1 ON gb_saves_v1(site, created)'
];

const uint = (x, max = 2147483647) => Number.isInteger(x) && x >= 0 && x <= max;
const array = (x, max) => Array.isArray(x) && x.length <= max && x.every(n => uint(n));
const object = x => !!x && typeof x === 'object' && !Array.isArray(x);
const exact = (x, keys) => object(x) && Object.keys(x).length === keys.length &&
  keys.every(k => Object.hasOwn(x,k));

function bookmark(b) {
  if (b === null) return true;
  if (!object(b)) return false;
  const fields = ['revision','i','j','ow','dm','coffee','stamps','ticks','drops','time','cp'];
  if (Object.hasOwn(b,'mail')) {
    if (!uint(b.mail,255)) return false;
    fields.push('mail');
  }
  return exact(b,fields) &&
    b.revision === 2 && uint(b.i,4) && b.i > 0 && uint(b.j,[7,8,9,8][b.i-1]) &&
    typeof b.ow === 'boolean' && uint(b.dm,31) && uint(b.coffee,1) && uint(b.stamps,7) &&
    uint(b.ticks) && uint(b.drops) && array(b.time,3) && b.time.length === b.i-1 && uint(b.cp,31);
}

function road(record) {
  return record === null || (
    exact(record,['finish','at']) && uint(record.finish) && array(record.at,6) &&
    record.at.length === 6 && record.at.every((n,i) => n > (record.at[i-1] || 0) && n < record.finish)
  );
}

function valid(save) {
  if (!object(save) || save.v !== 1) return false;
  return Object.entries(save).every(([key,v]) => {
    switch (key) {
      case 'v': return v === 1;
      case 'films': return exact(v,['unlocked','seen']) && uint(v.unlocked,127) &&
        uint(v.seen,127) && (v.seen & v.unlocked) === v.seen;
      case 'quay': return v === null || (exact(v,['dock','letters','dips']) &&
        [1,3,4].includes(v.dock) && uint(v.letters,7) && uint(v.dips));
      case 'awards': return uint(v,255);
      case 'journey': case 'routes': case 'cards': return uint(v,7);
      case 'harbor': case 'done': case 'key': case 'dry': case 'mailAward': return uint(v,1);
      case 'letters': return uint(v,3);
      case 'clean': return uint(v,6);
      case 'deliveries': case 'tours': case 'rides': case 'pbGate': return uint(v);
      case 'book': return bookmark(v);
      case 'recordGate': return v === null || array(v,4);
      case 'vfr01': return road(v);
      default: return false;
    }
  });
}

function reply(status, body, headers = {}) {
  return Response.json(body,{status,headers:{
    'Cache-Control':'private, no-store', 'Cross-Origin-Resource-Policy':'same-origin',
    'X-Content-Type-Options':'nosniff', ...headers
  }});
}
const fail = (status,error) => reply(status,{error});

async function parse(request) {
  if (!request.body) return null;
  const reader = request.body.getReader();
  const buf = new Uint8Array(maxBytes);
  let length = 0;
  try {
    for (;;) {
      const {done,value} = await reader.read();
      if (done) break;
      if (length + value.length > maxBytes) {
        await reader.cancel();
        return null;
      }
      buf.set(value,length);
      length += value.length;
    }
    return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(buf.subarray(0,length)));
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

async function digest(key) {
  const bytes = new TextEncoder().encode('gb-save-v1:' + key);
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
  return Array.from(hash,n => n.toString(16).padStart(2,'0')).join('');
}

export async function serveSave(request,db,now = Date.now()) {
  const {headers,method} = request;
  const url = new URL(request.url);
  if (!['GET','PUT','DELETE'].includes(method))
    return reply(405,{error:'method'},{Allow:'GET, PUT, DELETE'});
  if (url.search) return fail(400,'query');
  if (((method !== 'GET' || headers.has('Origin')) && headers.get('Origin') !== url.origin) ||
      (headers.has('Sec-Fetch-Site') && headers.get('Sec-Fetch-Site') !== 'same-origin'))
    return fail(403,'origin');
  const match = /^Bearer ([a-f0-9]{64})$/.exec(headers.get('Authorization') || '');
  if (!match) return fail(401,'key');
  let body;
  if (method !== 'GET') {
    if (headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json')
      return fail(415,'type');
    if (Number(headers.get('Content-Length')) > maxBytes) return fail(413,'size');
    body = await parse(request);
    if (!exact(body,method === 'PUT' ? ['revision','save'] : ['revision']) ||
        !uint(body.revision) || (method === 'PUT' ? !valid(body.save) : !body.revision))
      return fail(400,'fields');
  }
  if (!db) return fail(503,'unavailable');
  const site = ['thetwokings.de','www.thetwokings.de'].includes(url.hostname) ? 'live' : url.hostname;
  const owner = await digest(match[1]);

  async function perform() {
    const purge = db.prepare('DELETE FROM gb_saves_v1 WHERE updated<=?').bind(now-ttl);
    const current = db.prepare('SELECT revision, updated, payload FROM gb_saves_v1 WHERE site=? AND owner=?')
      .bind(site,owner);
    if (method === 'GET') {
      const [,read] = await db.batch([purge,current]);
      const row = read.results[0];
      if (!row) return fail(404,'missing');
      return reply(200,{revision:row.revision,updated:row.updated,save:JSON.parse(row.payload)});
    }
    // A revision is mandatory even for deletion. One atomic D1 batch per
    // request prevents a stale page from replacing a newer checkpoint.
    if (method === 'DELETE') {
      const remove = db.prepare('DELETE FROM gb_saves_v1 WHERE site=? AND owner=? AND revision=?')
        .bind(site,owner,body.revision);
      const [,,read] = await db.batch([purge,remove,current]);
      return read.results.length ? fail(409,'conflict') : reply(200,{deleted:true});
    }
    const {revision,save} = body;
    const payload = JSON.stringify(save);
    // Limit new cards independently of existing players' autosaves.
    const write = revision === 0 ?
      db.prepare(`INSERT INTO gb_saves_v1(site,owner,revision,payload,created,updated)
        SELECT ?1,?2,1,?3,?4,?4
        WHERE (SELECT COUNT(*) FROM gb_saves_v1 WHERE site=?1 AND created>?5)<60
          AND (SELECT COUNT(*) FROM gb_saves_v1 WHERE site=?1 AND created>?6)<1000
        ON CONFLICT(site,owner) DO NOTHING`)
        .bind(site,owner,payload,now,now-60000,now-86400000) :
      // Old clients may omit films and the permanent mail trophy. Merge
      // both in this atomic write, but let each run reset its book.mail.
      db.prepare(`UPDATE gb_saves_v1 SET revision=revision+1, updated=?2,
        payload=json_patch(CASE WHEN json_type(payload,'$.films')='object' THEN
          json_set(?1,'$.films',json_object(
            'unlocked',json_extract(payload,'$.films.unlocked') | coalesce(json_extract(?1,'$.films.unlocked'),0),
            'seen',json_extract(payload,'$.films.seen') | coalesce(json_extract(?1,'$.films.seen'),0)))
          ELSE ?1 END,
          CASE WHEN json_extract(payload,'$.mailAward')=1 THEN '{"mailAward":1}' ELSE '{}' END)
        WHERE site=?3 AND owner=?4 AND revision=?5`).bind(payload,now,site,owner,revision);
    const [,written,read] = await db.batch([purge,write,current]);
    if (written.meta.changes)
      return reply(200,{revision:revision+1,updated:now,save:JSON.parse(read.results[0].payload)});
    if (read.results.length) return fail(409,'conflict');
    if (revision) return fail(404,'missing');
    return reply(429,{error:'quota'},{'Retry-After':'60'});
  }
  try {
    try {
      return await perform();
    } catch (error) {
      const missing = /no such table:\s*(?:main\.)?gb_saves_v1\b/i;
      if (!missing.test(error.message) && !missing.test(error.cause?.message)) throw error;
      await db.batch(schema.map(sql => db.prepare(sql)));
      return await perform();
    }
  } catch {
    return fail(503,'unavailable');
  }
}

export function onRequest({request,env}) {
  return serveSave(request,env.PUBLIC_TRACES_DB);
}
