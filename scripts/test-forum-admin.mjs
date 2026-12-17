import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {brotliDecompressSync} from 'node:zlib';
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
assert.ok(!queued.photo);
assert.notEqual(queued.id,requestId);
const kitchen=(thread='')=>forumApi(new Request(origin+'/api/forum?category=kitchen&thread='+thread),db);
assert.deepEqual((await (await kitchen()).json()).threads,[]);
assert.equal((await kitchen(queued.id)).status,404);
await call('approve',{id:queued.id});
const cookbook=await (await kitchen()).json();
assert.equal(cookbook.total,1);
assert.equal(cookbook.threads[0].text,recipe.text);
assert.ok(!cookbook.threads[0].photo);
assert.ok(!JSON.stringify(cookbook).includes(requestId));
assert.equal((await kitchen(queued.id)).status,200);
await call('remove',{id:queued.id});
assert.deepEqual((await (await kitchen()).json()).threads,[]);
assert.equal((await kitchen(queued.id)).status,404);

// Two solid 960×720 baseline JPEGs from Sharp (#ee9977 and #446622, quality 82).
// Pack the test fixtures together so the runner needs no image library or network.
const fixtures=brotliDecompressSync(Buffer.from(
  'G7whCC4OeHPoFIKp46zBfoJk2La7F0d0nVG65kqNGiKxfQOwaP7XbT6PqIUi1qSiruOvsLUzm3j76WnsFXpaFLYLHfiAJ/j81E4J+OcHxOvJ/LtnhWBKlWXfAaOUlhttMLX1pffO+bYoQjm0zEyIpKeJRmt6Xx5jFk9s523cROFMeSH78I2va2clhev/aZz45Sc5QTSU2MgZQAJq5mlfy7AiEGk+Eg8ASpIQjWyw4GUXyk3Y7OWAcZh89RQPAE5ujVZl',
  'base64'));
const jpeg=fixtures.subarray(0,4318).toString('base64');
const other=fixtures.subarray(4318).toString('base64');
// An APP1 and a comment carrying synthetic metadata must not survive storage.
const annotated=Buffer.concat([
  fixtures.subarray(0,2), Buffer.from('ffe1000c45786966000054455354fffe000654455354','hex'),
  fixtures.subarray(2,4318)
]).toString('base64');
const wrongWidth=Buffer.from(jpeg,'base64');
wrongWidth.writeUInt16BE(959,wrongWidth.indexOf(Buffer.from([0xff,0xc0]))+7);
const withPhoto=()=>({...recipe,requestId:randomUUID(),photo:{jpeg,consent:true}});
const sendRecipe=async(data,status=202)=>{
  const result=await forumApi(new Request(origin+'/api/forum',{
    method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(data)
  }),db);
  assert.equal(result.status,status,'Photo submission');
  if(status===202) assert.deepEqual(await result.json(),{status:'pending',receipt:data.requestId});
};
const checkPicture=async(id,status=404)=>{
  const response=await forumApi(new Request(origin+'/api/forum?photo='+id),db);
  assert.equal(response.status,status,'Photo visibility');
  assert.match(response.headers.get('Cache-Control'),/no-store/);
  if(status===200) {
    assert.match(response.headers.get('Content-Type'),/^image\/jpeg\b/);
    assert.equal(response.headers.get('X-Content-Type-Options'),'nosniff');
    assert.equal(Buffer.from(await response.arrayBuffer()).toString('base64'),jpeg);
  } else assert.ok(!(await response.text()).includes(jpeg));
};
const countPhotos=()=>sql.prepare('SELECT count(*) n FROM forum_photos').get().n;
for(const bad of [
  {category:'games'}, {thread:'ttk-kitchen',title:''},
  {photo:{jpeg}}, {photo:{jpeg,consent:false}}, {photo:{jpeg:'not a JPEG',consent:true}},
  {photo:{jpeg:wrongWidth.toString('base64'),consent:true}},
  {photo:{jpeg:Buffer.alloc(180001).toString('base64'),consent:true}}
]) await sendRecipe({...withPhoto(),...bad},400);
assert.equal((await list()).pending,0);

// A retry cannot replace the original image, strip it or publish it prematurely.
const upload=withPhoto();
await sendRecipe({...upload,photo:{jpeg:annotated,consent:true}});
await sendRecipe(upload);
await sendRecipe({...upload,photo:{jpeg:other,consent:true}},409);
await sendRecipe({...recipe,requestId:upload.requestId},409);
const pending=await list();
assert.equal(pending.pending,1);
const {id}=pending.items[0];
assert.equal(pending.items[0].photo,true);
assert.equal(countPhotos(),1);
assert.ok(!JSON.stringify(pending).includes(jpeg));
await checkPicture(id);
await checkPicture(upload.requestId);
await call('photo',{id},401,{Cookie:''});
await call('photo',{id},403,{Origin:'https://other.invalid'});
assert.equal((await (await call('photo',{id})).json()).jpeg,jpeg);
await call('approve',{id},409);
await checkPicture(id);
await call('approve',{id,photoReviewed:true});
const visible=await (await kitchen()).json();
assert.equal(visible.threads[0].photo,true);
assert.ok(!JSON.stringify(visible).includes(jpeg));
assert.equal((await (await kitchen(id)).json()).thread.photo,true);
await checkPicture(id,200);
await checkPicture(upload.requestId);

// Withdrawing the photo must work even when replies prevent deleting the topic.
const comment={...recipe,requestId:randomUUID(),title:'',text:'Danke!',thread:id};
await sendRecipe({...comment,photo:upload.photo},400);
await sendRecipe(comment);
const child=(await list()).items[0].id;
await call('approve',{id:child});
await call('remove',{id},409);
await call('removePhoto',{id},401,{Cookie:''});
await checkPicture(id,200);
await call('removePhoto',{id});
await call('removePhoto',{id},409);
await sendRecipe(upload,409);
await call('photo',{id},404);
await checkPicture(id);
assert.equal(countPhotos(),0);
const preserved=await (await kitchen(id)).json();
assert.ok(!preserved.thread.photo);
assert.equal(preserved.thread.text,recipe.text);
assert.equal(preserved.replies[0].text,comment.text);
await call('remove',{id:child});
await call('remove',{id});

// Removing a pending photo invalidates a second moderator's stale approval.
await sendRecipe(withPhoto());
const changed={id:(await list()).items[0].id};
await call('removePhoto',changed);
await call('approve',{...changed,photoReviewed:true},409);
await call('approve',changed);
assert.ok(!(await (await kitchen(changed.id)).json()).thread.photo);
await call('remove',changed);

// No orphaned file after rejection, full removal or expiry of a private draft.
for(const action of ['reject','remove','expire']) {
  await sendRecipe(withPhoto());
  const target={id:(await list()).items[0].id};
  assert.equal(countPhotos(),1);
  if(action==='expire') {
    sql.prepare('UPDATE forum_posts SET submitted_at=1 WHERE public_id=?').run(target.id);
    await call('photo',target,404);
    await kitchen();
  } else {
    if(action==='remove') await call('approve',{...target,photoReviewed:true});
    await call(action,target);
  }
  assert.equal(countPhotos(),0,action);
  await checkPicture(target.id);
}
console.log('Recipe photos passed: private review, duplicate submissions, consent, publication, withdrawal with replies and cleanup.');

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
