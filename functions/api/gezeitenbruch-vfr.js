import {replayPass} from '../../prototypes/gezeitenbruch-mobile/vfr-core.js';
// Independent VFR board. A profile holds one best finish. Display names
// are public presets, never credentials. A different game key and table
// keep the replay separate from both campaign saves and harbour times.
const age = 90 * 86400;
const maxBytes = 65 * 1024;
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const colors = 'Amber Aqua Azure Coral Copper Crimson Flint Gold Indigo Jade Lilac Mint Pearl Ruby Silver Teal'.split(' ');
const animals = 'Alpaca Badger Bison Cobra Comet Dino Falcon Gecko Heron Koala Lynx Manta Otter Panda Raven Tiger'.split(' ');
const aliases = new Set(['SirCollins', ...colors.flatMap(c => animals.map(a => c + ' ' + a))]);

const schema = [
  `CREATE TABLE IF NOT EXISTS gb_vfr_v1 (
    site TEXT NOT NULL, owner TEXT NOT NULL, id TEXT NOT NULL UNIQUE,
    alias TEXT NOT NULL, steps INTEGER NOT NULL, clean INTEGER NOT NULL,
    tape TEXT NOT NULL, submitted INTEGER NOT NULL,
    PRIMARY KEY (site, owner)
  )`,
  'CREATE INDEX IF NOT EXISTS gb_vfr_order_v1 ON gb_vfr_v1(site, steps, submitted, id)',
  'CREATE INDEX IF NOT EXISTS gb_vfr_time_v1 ON gb_vfr_v1(submitted)'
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
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('gb-vfr-v1:' + key));
  return [...new Uint8Array(digest)].map(n => n.toString(16).padStart(2, '0')).join('');
}

// VFR v1. Keep the 120 Hz integration order identical on the road and server.
// sample is optional. Only the rider's browser needs the projected trajectory.
function replayVFR(tape,sample){
 if(typeof tape!=='string'||tape.length>65536||! /^[345]/.test(tape))return null;
 const dt=1/120,leg=3600,track=[1170,2100,3010],cornerSpeed=[118,105,114,106,100,92],at=[];
 let last=-1,steps=0,scene=1,meters=0,speed=0,curve=0,clean=0,leanTime=0,entry=0,skidding=0,exit=0,lateral=0,tilt=0,entered=false,blocked=false;
 const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
 if(sample)sample(0,0,0,0);
 for(const part of tape.split('.')){
  if(!/^[0-8][1-9a-z][0-9a-z]{0,2}$/.test(part))return null;
  const code=Number(part[0]),dir=code%3-1,gas=code>=3&&code<=5,brake=code>=6,count=parseInt(part.slice(1),36);
  if(code===last||steps+count>21600)return null;
  last=code;
  for(let n=0;n<count;n++){
   if(scene===2&&meters>=leg)return null;
   steps++;
   const limit=cornerSpeed[curve+(scene-1)*3],turn=curve===3?0:(curve%2?1:-1)*(scene===1?1:-1);
   const distance=track[curve]-meters;
   skidding=Math.max(0,skidding-dt);exit=Math.max(0,exit-dt);
   const steer=scene===2||meters>530?dir:0;
   tilt+=((speed>3?steer:0)-tilt)*dt*7.7;
   lateral+=((steer*82)-lateral)*dt*(steer?3.4:2.9);
   const line=lateral*turn;
   if(blocked&&line>34&&gas)blocked=false;
   const finish=scene===2?clamp((meters-leg+114)/114,0,1):0;
   const boost=exit>0&&Math.abs(lateral)<60;
   const accel=brake?-131:skidding>0?-7:gas?(boost?74:55)-speed*.095:-36;
   speed=blocked?0:clamp(speed+dt*accel,0,158-95*finish);
   const travel=speed*dt;
   if(turn&&distance<350){
    if(speed>limit*.81)entered=true;
    if(line>36&&dir===turn)leanTime+=dt;
    if(!gas&&speed>5)entry+=dt;
    if(distance<=travel+.000001&&!blocked){
     if(line<24){
      blocked=true;entered=false;entry=leanTime=speed=0;meters=track[curve];
     }else{
      const good=entered&&leanTime>=.23&&entry>=.10&&line>45&&speed<=limit+4&&speed>limit*.53;
      if(good){clean++;exit=1.35}
      else if(speed>limit+4){skidding=.68;speed=Math.max(24,62-(speed-limit)*.86)}
      else speed*=.78;
      entered=false;leanTime=entry=0;curve++;at.push(steps)
     }
    }
   }
   if(!blocked)meters+=travel;
   if(meters>=leg&&scene===1){
    scene=2;meters-=leg;curve=0;entered=false;entry=leanTime=0
   }
   if(sample)sample(steps,(scene-1)*leg+meters,lateral,tilt)
  }
 }
 return scene===2&&meters>=leg&&at.length===6?{steps,clean,at}:null
}
export { replayVFR };

const fields = 'id, alias, steps, clean';
const board = 'site=?1 AND submitted>?2';
const byTime = 'ORDER BY steps, submitted, id';
// The ghost and leaderboard use exactly the same ordering for equal times.
const nextQuery = `SELECT ${fields} FROM gb_vfr_v1 WHERE ${board}
  AND steps < (SELECT steps FROM gb_vfr_v1 WHERE ${board} AND owner=?3)
  ORDER BY steps DESC, submitted, id LIMIT 1`;

async function read(db, purge, params, owner, ghost) {
  const query = sql => db.prepare(sql).bind(...params);
  if (ghost) {
    // A replay ID by itself confers no permission. Re-evaluate the current
    // top five and this profile's closest strictly faster rival on every read.
    const allowed = db.prepare(`WITH leaders AS (
      SELECT id FROM gb_vfr_v1 WHERE ${board} ${byTime} LIMIT 5
    ), rival AS (${nextQuery})
    SELECT ${fields}, tape FROM gb_vfr_v1
    WHERE id=?4 AND id IN (SELECT id FROM leaders UNION ALL SELECT id FROM rival)`)
      .bind(...params, owner, ghost);
    const [, result] = await db.batch([purge, allowed]);
    const row = result.results[0];
    return row ? json(200, row) : failure(404, 'ghost');
  }

  const statements = [
    purge,
    query(`SELECT ${fields} FROM gb_vfr_v1 WHERE ${board} ${byTime} LIMIT 20`),
    query(`SELECT COUNT(*) AS n FROM gb_vfr_v1 WHERE ${board}`)
  ];
  if (owner) {
    for (const pick of [
      `SELECT ${fields} FROM gb_vfr_v1 WHERE ${board} AND owner=?3`, nextQuery
    ]) {
      statements.push(db.prepare(`WITH person AS (${pick})
        SELECT person.*, 1+(SELECT COUNT(*) FROM gb_vfr_v1
          WHERE ${board} AND steps < person.steps) AS rank FROM person`)
        .bind(...params, owner));
    }
  }
  const [, head, size, own, rival] = await db.batch(statements);
  const rows = head.results;
  for (let i=0; i<rows.length; i++) {
    rows[i].rank = i && rows[i].steps === rows[i-1].steps ? rows[i-1].rank : i+1;
  }

  return json(200, {rows, total:size.results[0].n, me:own?.results[0] ?? null, next:rival?.results[0] ?? null});
}

async function publish(db, purge, site, owner, data, result, now) {
  // Check recent profiles and save in one transaction. Ties cannot rotate
  // a public replay ID or extend the storage lifetime of the existing run.
  const limit = `SELECT
    (SELECT COUNT(*) FROM gb_vfr_v1 WHERE site=?1 AND submitted>?2) >= 20 OR
    (SELECT COUNT(*) FROM gb_vfr_v1 WHERE site=?1 AND submitted>?3) >= 200 AS busy`;
  const args = [site, now-60, now-86400];
  const check = db.prepare(limit).bind(...args);
  const save = db.prepare(`WITH quota AS (${limit})
    INSERT INTO gb_vfr_v1 (site, owner, id, alias, steps, clean, tape, submitted)
    SELECT ?1,?4,?5,?6,?7,?8,?9,?10 WHERE NOT (SELECT busy FROM quota)
    ON CONFLICT(site,owner) DO UPDATE SET
      id=excluded.id, alias=excluded.alias, steps=excluded.steps, clean=excluded.clean,
      tape=excluded.tape, submitted=excluded.submitted
    WHERE excluded.steps < gb_vfr_v1.steps`).bind(...args, owner, crypto.randomUUID(),
      data.alias, result.steps, result.clean, data.tape, now);
  const [, quota, saved] = await db.batch([purge, check, save]);
  if (quota.results[0].busy) return json(429, {error:'quota'}, {'Retry-After':'60'});
  return json(200, {status:saved.meta.changes ? 'saved' : 'unchanged'});
}

export async function serveVfrRanking(request, db, now = Date.now()) {
  const {method, headers} = request;
  const url = new URL(request.url);
  const p = url.searchParams;
  const ghost = p.get('ghost');
  if (!['GET','POST','DELETE'].includes(method))
    return json(405, {error:'method'}, {Allow:'GET, POST, DELETE'});
  const version = p.get('v');
  const pass = version === '2' || version === '3';
  if ((!pass && p.get('v') !== '1') || (ghost !== null && (method !== 'GET' || !uuid.test(ghost))) ||
      [...p].length !== (ghost === null ? 1 : 2)) return failure(400, 'board');
  if (((method !== 'GET' || headers.has('Origin')) && headers.get('Origin') !== url.origin) ||
      (headers.has('Sec-Fetch-Site') && headers.get('Sec-Fetch-Site') !== 'same-origin'))
    return failure(403, 'origin');

  const host = ['thetwokings.de','www.thetwokings.de'].includes(url.hostname) ? 'live' : url.hostname;
  // The host cannot contain a slash. Legacy rides stay accessible and
  // deletable, but can never rank or play against this new course.
  const site = pass ? host + '/pass-v' + version : host;
  let data, result, key = headers.get('X-GB-Key');
  if (method !== 'GET') {
    if (headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json')
      return failure(415, 'type');
    if (Number(headers.get('Content-Length')) > maxBytes) return failure(413, 'size');
    data = await parse(request);
    const fields = method === 'POST' ? ['key','alias','consent','tape'] : ['key'];
    if (!data || typeof data.key !== 'string' || Object.keys(data).length !== fields.length ||
        !fields.every(k => Object.hasOwn(data, k))) return failure(400, 'fields');
    key = data.key;
  }
  if (key !== null && !uuid.test(key)) return failure(400, 'key');
  if (!db) return failure(503, 'unavailable');
  if (method === 'POST') {
    if (data.consent !== true || !aliases.has(data.alias)) return failure(400, 'fields');
    result = pass ? replayPass(data.tape, null, version === '3') : replayVFR(data.tape);
    if (!result) return failure(422, 'run');
  }

  const owner = key ? await hash(key) : null;
  const seconds = Math.floor(now/1000);
  const cutoff = seconds-age;
  async function perform() {
    if (method === 'DELETE') {
      await db.prepare('DELETE FROM gb_vfr_v1 WHERE site=? AND owner=?').bind(site, owner).run();
      return json(200, {status:'removed'});
    }
    const purge = db.prepare('DELETE FROM gb_vfr_v1 WHERE submitted<=?').bind(cutoff);
    if (method === 'GET') return read(db, purge, [site,cutoff], owner, ghost);
    return publish(db, purge, site, owner, data, result, seconds);
  }
  try {
    try {
      return await perform();
    } catch (error) {
      // As in the existing games, initialise once on a fresh binding.
      const missing = /no such table:\s*(?:main\.)?gb_vfr_v1\b/i;
      if (!missing.test(error.message) && !missing.test(error.cause?.message)) throw error;
      await db.batch(schema.map(sql => db.prepare(sql)));
      return await perform();
    }
  } catch {
    return failure(503, 'unavailable');
  }
}

export function onRequest({request, env}) {
  return serveVfrRanking(request, env.PUBLIC_TRACES_DB);
}
