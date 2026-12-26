'use strict';
// Node 22.14+, real SQLite statements, isolated in memory. No remote writes.
const assert = require('node:assert/strict');
const {DatabaseSync} = require('node:sqlite');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const routes = JSON.parse(readFileSync(path.join(__dirname,'../../_routes.json'),'utf8'));
assert.ok(routes.include.includes('/api/gezeitenbruch-save'));

const sql = new DatabaseSync(':memory:');
const db = {
  prepare(statement) {
    return {
      bind(...values) { this.args = values; return this },
      run() {
        const results = sql.prepare(statement).all(...(this.args ?? []));
        const changes = sql.prepare('SELECT changes() n').get().n;
        return {results,meta:{changes}};
      }
    };
  },
  batch(queries) {
    sql.exec('BEGIN');
    try {
      const results = queries.map(q => q.run());
      sql.exec('COMMIT');
      return results;
    } catch (error) {
      sql.exec('ROLLBACK');
      throw error;
    }
  }
};
const key = () => Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('hex');
const a = key(), b = key();
const save = {
  v:1, journey:7, awards:255, routes:4, harbor:1, done:1, key:1, cards:7, letters:3, dry:1, clean:6,
  deliveries:4, tours:2, rides:1, pbGate:15141, recordGate:[3440,7217,11399,15141],
  book:{revision:2,i:3,j:9,ow:true,dm:8,coffee:0,stamps:3,ticks:9000,drops:1,time:[3440,7217],cp:1},
  vfr01:{finish:5893,at:[830,1700,2200,3200,4100,5400]}
};
async function run() {
  const {serveSave} = await import('../../functions/api/gezeitenbruch-save.js');
  const live = 'https://thetwokings.de';
  const preview = 'https://preview.example';
  let time = Date.UTC(2026,11,26);
  async function send(method,status,value,opts = {}) {
    const {token = a,site = live,binding = db,query = '',override = {}} = opts;
    const url = site + '/api/gezeitenbruch-save' + query;
    const headers = {'Content-Type':'application/json',Authorization:'Bearer '+token,
      ...(method === 'GET' ? {} : {Origin:site}),...override};
    const request = new Request(url,{method,headers,body:JSON.stringify(value)});
    const result = await serveSave(request,binding,time);
    const data = await result.json();
    assert.equal(result.status,status,method+' '+url+' '+data.error);
    assert.ok(result.headers.get('Cache-Control').includes('no-store'));
    assert.ok(!JSON.stringify(data).includes(a));
    return data;
  }
  const get = (status,opts) => send('GET',status,undefined,opts);
  const put = (status,revision,v = save,opts) => send('PUT',status,{revision,save:v},opts);
  const remove = (status,revision,opts) => send('DELETE',status,{revision},opts);
  await get(401,{token:''});
  await get(401,{token:'0'.repeat(63)});
  await get(400,{query:'?key=123'});
  await get(403,{override:{Origin:preview}});
  await get(503,{binding:null});
  await get(503,{binding:{prepare(){ throw Error('unavailable') }}});
  await send('POST',405,{});
  await put(403,0,save,{override:{Origin:preview}});
  await put(415,0,save,{override:{'Content-Type':'text/plain'}});
  await put(413,0,save,{override:{'Content-Length':'9999999'}});
  await put(400,0,{v:1,junk:'x'.repeat(2049)});
  await put(400,-1);
  await put(400,0.5);
  for (const v of [
    [],{},null,{v:2},{v:1,alias:'Pilot'},{v:1,routes:8},{v:1,tape:'A'},{v:1,done:true},
    {v:1,films:null},{v:1,films:7},{v:1,films:{unlocked:7}},
    ...[{unlocked:128,seen:1},{unlocked:127,seen:128},{unlocked:1,seen:2},
        {unlocked:0,seen:-1},{unlocked:3,seen:0.5},{unlocked:'1',seen:0},
        {unlocked:1,seen:0,url:'unexpected'}].map(films=>({v:1,films})),
    {v:1,awards:256},{v:1,awards:-1},{v:1,journey:8},{v:1,journey:2.5},
    {v:1,clean:7},{v:1,deliveries:2147483648},{v:1,recordGate:[1,2,3,4,5]},
    ...[-1,2,0.5,'1',true,null,{}].map(mailAward=>({v:1,mailAward})),
    ...[-1,256,1.5,'7',false,null,[]].map(mail=>({v:1,book:{...save.book,mail}})),
    {v:1,mail:255},{v:1,book:{...save.book,mail:255,unknown:1}},
    {v:1,book:{...save.book,j:10}},{v:1,book:{...save.book,time:[1]}},
    {v:1,book:{...save.book,owner:a}},{v:1,vfr01:{finish:99,at:[1,2,3,4,5,5]}},
    JSON.parse('{"v":1,"__proto__":{}}')
  ]) await put(400,0,v);
  await get(404);
  await put(404,1);
  const first = {revision:1,updated:time,save};
  assert.deepEqual(await put(200,0),first);
  assert.deepEqual(await get(200),first);
  assert.ok(!JSON.stringify(sql.prepare('SELECT * FROM gb_saves_v1').all()).includes(a));
  await put(409,0,{v:1});
  await get(404,{token:b});
  await get(404,{site:preview});
  await put(200,0,{v:1},{token:b});
  await put(200,0,{v:1},{site:preview});
  time += 1500;
  // A pre-gallery save upgrades in place without touching its private key.
  const next = {...save,book:null,tours:3,films:{unlocked:127,seen:65}};
  const second = {revision:2,updated:time,save:next};
  assert.deepEqual(await put(200,1,next),second);
  await put(409,1);
  await remove(409,1);
  assert.deepEqual(await get(200),second);
  await remove(403,2,{override:{Origin:preview}});
  await remove(400,0);
  assert.deepEqual(await remove(200,2),{deleted:true});
  await get(404);
  await put(404,2);
  assert.equal((await get(200,{site:preview})).revision,1);
  assert.equal((await get(200,{token:b})).revision,1);
  // Clients opened before the gallery update can still save a checkpoint.
  // Their v1 writes must preserve film progress on the same card.
  const films={unlocked:7,seen:2};
  await put(200,1,{v:1,films},{token:b});
  assert.deepEqual((await put(200,2,save,{token:b})).save,{...save,films});
  const partial={v:1,films:{unlocked:9,seen:8}};
  const joined={v:1,films:{unlocked:15,seen:10}};
  assert.deepEqual((await put(200,3,partial,{token:b})).save,joined);
  assert.deepEqual((await get(200,{token:b})).save,joined);
  // The eight delivery bits belong to this checkpoint. The trophy is permanent
  // even when an older client overwrites the bookmark or a fresh run starts.
  const mailCard = mask => ({v:1,mailAward:mask===255?1:0,book:{...save.book,mail:mask}});
  const earned = {...mailCard(255),films};
  assert.deepEqual((await put(200,4,earned,{token:b})).save,{...earned,films:joined.films});
  await put(409,4,mailCard(0),{token:b});
  assert.deepEqual((await get(200,{token:b})).save,{...earned,films:joined.films});
  assert.deepEqual((await put(200,5,save,{token:b})).save,{...save,...joined,mailAward:1});
  assert.deepEqual((await put(200,6,mailCard(0),{token:b})).save,{...mailCard(0),...joined,mailAward:1});
  const card = {token:key()};
  assert.deepEqual((await put(200,0,mailCard(85),card)).save,mailCard(85));
  assert.deepEqual((await put(200,1,mailCard(255),card)).save,mailCard(255));
  assert.deepEqual((await put(200,2,{v:1,book:null},card)).save,{v:1,book:null,mailAward:1});
  assert.deepEqual((await get(200,card)).save,{v:1,book:null,mailAward:1});
  await remove(200,3,card);
  await get(404,card);
  assert.deepEqual((await get(200,{site:preview})).save,{v:1});
  time += 90 * 86400000;
  await get(404,{token:b});
  assert.equal(sql.prepare('SELECT count(*) n FROM gb_saves_v1').get().n,0);
  await put(200,0);
  for(let i=1;i<60;i++) await put(200,0,{v:1},{token:key()});
  await put(429,0,{v:1},{token:key()});
  await put(200,1);
  sql.close();
  console.log('PASS Gezeitenbruch private saves, film merging, mail checkpoints and trophy, isolated keys, revision conflicts, limits, deletion and expiry');
}
run().catch(error=>{console.error(error);process.exitCode=1});
