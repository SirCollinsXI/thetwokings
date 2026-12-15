import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {onRequest} from '../functions/api/forum-admin.js';
import {forumApi} from '../functions/_lib/forum.mjs';

// Only an isolated, in-memory database. Never write test content to production.
const sql = new DatabaseSync(':memory:');
const db = {
  prepare(query) {
    function withBindings(...values) {
      return {bind:withBindings,
        first:() => sql.prepare(query).get(...values),
        all:() => ({results:sql.prepare(query).all(...values)}),
        run:() => ({meta:sql.prepare(query).run(...values)})};
    }
    return withBindings();
  },
  batch(statements) {
    sql.exec('BEGIN');
    try {
      const results = statements.map(s => s.all());
      sql.exec('COMMIT');
      return results;
    } catch (error) { sql.exec('ROLLBACK'); throw error; }
  }
};

const origin='https://thetwokings.de';
assert.ok(JSON.parse(readFileSync(new URL('../_routes.json', import.meta.url))).include.includes('/api/forum-admin'));
const headers={Origin:origin,'Content-Type':'application/json','X-TTK-Review':'1'};
const call=async(action,extra={},status=200,h={},base=origin)=>{
  const response=await onRequest({request:new Request(base+'/api/forum-admin',{
    method:'POST',headers:{...headers,...h},body:JSON.stringify({action,...extra})}),env:{PUBLIC_TRACES_DB:db}});
  assert.equal(response.status,status,action+' expected '+status+' got '+response.status);
  assert.match(response.headers.get('Cache-Control'),/no-store/);
  return response;
};
sql.exec('CREATE TABLE IF NOT EXISTS forum_devices (fingerprint TEXT PRIMARY KEY NOT NULL CHECK(length(fingerprint)=64), expires_at INTEGER NOT NULL);');
await call('list',{},401);
await call('pair',{},403,{Origin:'https://other.invalid'});
await call('pair',{},403,{},'https://abc.pages.dev');
await call('pair',{},403,{'X-TTK-Review':''});
const pair=await call('pair');
const set=pair.headers.get('Set-Cookie');
assert.match(set,/Secure; HttpOnly; SameSite=Strict; Path=\//);
headers.Cookie=set.split(';')[0];
const {fingerprint}=await pair.json();
assert.ok(!headers.Cookie.includes(fingerprint));
await call('list',{},401);
sql.prepare('INSERT INTO forum_devices VALUES (?,unixepoch()+2000)').run(fingerprint);
const submit=async(thread='')=>{
  const requestId=randomUUID();
  const response=await forumApi(new Request(origin+'/api/forum',{headers,method:'POST',
    body:JSON.stringify({requestId,thread,category:'molding',language:'en',title:thread?'':'Test topic',nick:'Guest',text:'Question about flow',consent:true})}),db);
  assert.equal(response.status,202);
  return sql.prepare('SELECT public_id AS id FROM forum_posts WHERE request_key=?').get(requestId);
};
const item=await submit();
const list=async(live=false)=>(await call('list',{live})).json();
assert.equal((await list()).pending,1);
assert.ok(!JSON.stringify(await list()).includes('request_key'));
await call('approve',item,403,{'Sec-Fetch-Site':'cross-site'});
await call('approve',item,401,{Cookie:'__Host-ttk-review='+fingerprint});
await call('approve',{id:'ttk-molding'},400);
await call('remove',item,409);
await call('approve',item);
await call('approve',item,409);
await call('reject',item,409);
assert.equal((await list(true)).items[0].id,item.id);
const answer=await submit(item.id);
assert.equal((await list()).items[0].parent,'Test topic');
await call('remove',item,409);
await call('approve',answer);
await call('remove',answer);
await call('remove',item);
const reject=await submit('ttk-molding');
await call('reject',reject);
assert.equal((await list()).pending,0);
const editorial=await submit('ttk-molding');
await call('approve',editorial);
const old=await submit();
sql.prepare('UPDATE forum_posts SET submitted_at=1 WHERE public_id=?').run(old.id);
await call('approve',old,409);
assert.equal((await list()).pending,0);
sql.exec('UPDATE forum_devices SET expires_at=1');
await call('list',{},401);
await call('remove',editorial,401);
sql.exec('UPDATE forum_devices SET expires_at=unixepoch()+2000');
await call('logout');
await call('list',{},401);
assert.equal(sql.prepare('SELECT count(*) n FROM forum_devices').get().n,0);
console.log('Admin: access, session expiry, logout, CSRF, review, replies, expiry, state conflicts and deletion checks passed.');
