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
// A submitted recipe is private until approval. A withdrawal removes both public views.
const requestId=randomUUID();
const recipe={requestId,thread:'',category:'kitchen',language:'de',title:'Apfelmus',nick:'',
  text:'2 Portionen\n2 Äpfel, 50 ml Wasser\nÄpfel schälen, würfeln und mit Wasser weich kochen.',consent:true};
const receipt=await forumApi(new Request(origin+'/api/forum',{headers,method:'POST',body:JSON.stringify(recipe)}),db);
assert.equal(receipt.status,202);
assert.deepEqual(await receipt.json(),{status:'pending',receipt:requestId});
const [queued]=(await list()).items;
assert.equal(queued.category,'kitchen');
assert.notEqual(queued.id,requestId);
const kitchen=(thread='')=>forumApi(new Request(origin+'/api/forum?category=kitchen&thread='+thread),db);
assert.deepEqual((await (await kitchen()).json()).threads,[]);
assert.equal((await kitchen(queued.id)).status,404);
await call('approve',{id:queued.id});
const cookbook=await (await kitchen()).json();
assert.equal(cookbook.total,1);
assert.equal(cookbook.threads[0].text,recipe.text);
assert.ok(!JSON.stringify(cookbook).includes(requestId));
assert.equal((await kitchen(queued.id)).status,200);
await call('remove',{id:queued.id});
assert.deepEqual((await (await kitchen()).json()).threads,[]);
assert.equal((await kitchen(queued.id)).status,404);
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
