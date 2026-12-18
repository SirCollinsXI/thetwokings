import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {onRequest} from '../functions/api/forum.js';
import {forumApi} from '../functions/_lib/forum.mjs';
import {autoReplyOptions} from '../functions/_lib/forum-policy.mjs';

// Only an isolated, in-memory database. Never write test content to production.
const sql = new DatabaseSync(':memory:');
const db = {
  prepare(query) {
    function withBindings(...values) {
      return {bind:withBindings,
        first:() => sql.prepare(query).get(...values),
        all:() => ({results:sql.prepare(query).all(...values)}),
        run:() => sql.prepare(query).run(...values)};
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
// The deployment previews must not accept real submissions even with a D1 binding.
for (const method of ['GET','POST']) {
  const request = new Request('https://1234.preview.pages.dev/api/forum?category=all',{method});
  const response = await onRequest({request,env:{PUBLIC_TRACES_DB:db}});
  assert.equal(response.status,method === 'GET' ? 200 : 403);
  assert.deepEqual(await response.json(),{available:false,preview:true});
}
const origin = 'https://test.invalid';
const url = origin + '/api/forum';
const time = Date.UTC(2031, 0, 1);
const now = time / 1000;
const day = 86400;
const headers = {Origin:origin, 'Content-Type':'application/json'};
const post = (body, options = {}, clock = time) => forumApi(new Request(url, {
  method:'POST', headers:{...headers, ...options}, body:typeof body === 'string' ? body : JSON.stringify(body)
}), db, clock);
const read = (params = 'category=music', clock = time) => forumApi(new Request(url + '?' + params), db, clock);
const json = async (response, status = 200) => {
  assert.equal(response.status, status);
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.equal(response.headers.get('X-Content-Type-Options'), 'nosniff');
  return response.json();
};
const count = () => sql.prepare('SELECT COUNT(*) AS n FROM forum_posts').get().n;
const stored = key => sql.prepare('SELECT * FROM forum_posts WHERE request_key = ?').get(key);
const approve = (key, when = now) => sql.prepare('UPDATE forum_posts SET published_at = ? WHERE request_key = ?').run(when, key);
const input = {requestId:randomUUID(), category:'music', thread:'', title:'  Restlicht auf Vinyl? ',
  text:'Frage und Antwort.\r\nWas meint ihr?', nick:'', language:'de', consent:true};
const ask = (overrides = {}) => ({...input, requestId:randomUUID(), ...overrides});
const reply = (thread, overrides = {}) => ask({thread, title:'', text:'Eine Maxi!', nick:'Abbey', ...overrides});
const routes = JSON.parse(readFileSync(new URL('../_routes.json', import.meta.url), 'utf8'));
assert.ok(routes.include.includes('/api/forum'));
const sample = new Request(url + '?category=music');
await json(await onRequest({request:sample, env:{}}), 503);
assert.deepEqual(await json(await forumApi(sample, {prepare() { throw new Error('D1 details'); }}), 503), {error:'unavailable'});
await json(await forumApi(new Request(url, {method:'DELETE'}), db), 405);
await json(await post(input, {Origin:'https://other.invalid'}), 403);
await json(await post(input, {'Sec-Fetch-Site':'cross-site'}), 403);
await json(await post(input, {'Content-Type':'text/plain'}), 415);
for (const query of ['category=other', '', 'category=music&page=0', 'category=dev&page=1.5',
  'category=all&page=-1', 'category=all&thread=ttk-music', 'category=all&thread=' + randomUUID(),
  'category=music&page=1000000', 'category=music&thread=ttk-pc', 'category=music&thread=content']) {
  await json(await read(query), 400);
}
for (const invalid of [{consent:false}, {requestId:'bad'}, {category:'all'}, {title:''}, {text:' '}, {text:123}, {nick:null},
  {category:'unknown'}, {thread:'ttk-music'}, {thread:'ttk-ai',title:''}, {thread:[]}, {language:'ru'},
  {title:'a'.repeat(101)}, {text:'a'.repeat(1201)}, {nick:'a'.repeat(25)}, {title:'x\ny'}, {nick:'x\ny'},
  {nick:'a@b.c'}, {text:'https://example.test'}, {text:'example.com'}, {text:'0049 123 4568'},
  {text:'abc\u0000'}, {text:'<b>HTML</b>'}, {text:'＜全角＞'}, {text:'abc\u202e'}, {published_at:now}]) {
  await json(await post(ask(invalid)), 400);
}
await json(await post('{'), 400);
await json(await post('x'.repeat(16385)), 400);
await json(await forumApi(new Request(url + '?category=all', {
  method:'POST', headers, body:JSON.stringify(input)
}), db, time), 400);

// First write on a new binding creates the schema. Retrying does not duplicate.
// The initial topic precedes the 10/minute window for one reply and nine prompts.
assert.deepEqual(await json(await post(input, {}, time - 61000), 202), {status:'pending',receipt:input.requestId});
await json(await post(input), 202);
await json(await post({...input, nick:'not the same'}), 409);
const id = stored(input.requestId).public_id;
assert.notEqual(id, input.requestId);
assert.equal(stored(input.requestId).published_at, null);
assert.equal(count(), 1);
assert.deepEqual(await json(await read()), {available:true,category:'music',page:1,total:0,hasMore:false,
  starter:{id:'ttk-music',replies:0,latest:null},threads:[]});
const categories = ['languages','pc','molding','music','games','dev','ai','lounge','kitchen'];
const starters = categories.map(category => ({category,id:'ttk-' + category,replies:0,latest:null}));
let batches = 0;
const overview = await json(await forumApi(new Request(url + '?category=all&page=1'), {
  prepare:db.prepare, batch(statements) { batches++; return db.batch(statements); }
}, time));
assert.equal(batches, 1);
assert.deepEqual(overview, {available:true,category:'all',page:1,total:0,hasMore:false,starters,threads:[]});
const detail = 'category=music&thread=' + id;
await json(await read(detail), 404);
await json(await post(reply(id)), 404);
assert.equal(count(), 1);
approve(input.requestId);
await json(await read('category=ai&thread=' + id), 404);
await json(await post(reply(id, {category:'games'})), 404);
await json(await post(reply(input.requestId)), 404);
assert.equal(count(), 1);
const answer = reply(id, {text:'好主意！', language:'zh'});
await json(await post(answer), 202);
const answerId = stored(answer.requestId).public_id;
const date = seconds => new Date(seconds * 1000).toISOString();
const thread = {id, title:'Restlicht auf Vinyl?', text:'Frage und Antwort.\nWas meint ihr?', nick:'', language:'de',
  published:date(now), replies:0, latest:date(now)};
assert.deepEqual((await json(await read())).threads, [thread]);
assert.deepEqual(await json(await read(detail)), {available:true,category:'music',page:1,total:0,hasMore:false,thread,replies:[]});
approve(answer.requestId, now + 5);
thread.replies = 1;
thread.latest = date(now+5);
const publicAnswer = {id:answerId,text:'好主意！',nick:'Abbey',language:'zh',published:date(now+5)};
assert.deepEqual(await json(await read(detail)), {available:true,category:'music',page:1,total:1,hasMore:false,thread,replies:[publicAnswer]});
assert.deepEqual((await json(await read())).threads, [thread]);
await json(await post(reply(answerId)), 404);
await json(await read('category=music&thread=' + answerId), 404);
assert.equal(count(), 2);

// Every editorial prompt works even without a single visitor-created topic.
for (const category of categories) {
  const thread = 'ttk-' + category;
  const question = 'category=' + category + '&thread=' + thread;
  const message = reply(thread, {category, language:'en', text:'💡'.repeat(1200), nick:'A'.repeat(24)});
  await json(await post(message), 202);
  assert.deepEqual((await json(await read(question))).replies, []);
  assert.equal((await json(await read('category=all'))).starters.find(x => x.category === category).replies, 0);
  approve(message.requestId);
  assert.deepEqual((await json(await read('category=' + category))).starter, {id:thread,replies:1,latest:date(now)});
  const discussion = await json(await read(question));
  assert.equal(discussion.thread.title, '');
  assert.equal(discussion.thread.id, thread);
  assert.equal(discussion.replies.length, 1);
  assert.equal(discussion.replies[0].text, message.text);
}
assert.deepEqual(await json(await read('category=all')), {
  available:true, category:'all',page:1,total:1,hasMore:false,
  starters:starters.map(item => ({...item,replies:1,latest:date(now)})), threads:[{...thread, category:'music'}]
});
await json(await post(ask()), 429);
const pending = ask();
await json(await post(pending, {}, time + 61000), 202);
assert.equal(count(), 3 + categories.length);
await json(await read('category=pc', time + (30 * day + 61) * 1000));
assert.equal(stored(pending.requestId), undefined);
assert.equal(count(), 2 + categories.length);
sql.prepare('UPDATE forum_posts SET published_at = NULL WHERE public_id = ?').run(id);
await json(await read(detail), 404);
assert.deepEqual((await json(await read())).threads, []);
sql.prepare('DELETE FROM forum_posts WHERE public_id = ? OR thread_id = ?').run(id, id);
assert.equal(stored(input.requestId), undefined);
assert.equal(stored(answer.requestId), undefined);

// Paging of topics and replies, including a late reply that moves a topic up.
sql.exec('DROP TABLE forum_posts');
await json(await onRequest({request:sample, env:{PUBLIC_TRACES_DB:db}}));
let firstId;
for (let i=0; i<21; ++i) {
  const topic = ask({title:'No. ' + i});
  await json(await post(topic, {}, time + i * 61000), 202);
  approve(topic.requestId, now + i * 61);
  if (!i) firstId = stored(topic.requestId).public_id;
  const answer = reply(firstId, {text:'Post ' + i});
  await json(await post(answer, {}, time + i * 61000), 202);
  approve(answer.requestId, now + i * 61 + 5);
}
for (const target of ['category=music','category=music&thread=' + firstId,'category=all']) {
  const one = await json(await read(target));
  const two = await json(await read(target + '&page=2'));
  assert.equal(one.total, 21);
  assert.equal(one.hasMore, true);
  assert.equal(two.hasMore, false);
  assert.equal((one.threads ?? one.replies).length, 20);
  assert.equal((two.threads ?? two.replies).length, 1);
  assert.equal(new Set([...(one.threads ?? one.replies), ...(two.threads ?? two.replies)].map(x => x.id)).size, 21);
  if (one.threads) assert.equal(one.threads[0].id, firstId);
  else assert.equal(two.replies[0].text, 'Post 20');
}
const added = ask({category:'games', title:'Neues Level'});
await json(await post(added, {}, time + 22 * 61000), 202);
approve(added.requestId, now + 22 * 61);
const mixed = await json(await read('category=all'));
assert.equal(mixed.total, 22);
assert.equal(mixed.threads[0].category, 'games');
assert.equal(mixed.threads[1].category, 'music');
assert.equal(mixed.threads[1].id, firstId);
assert.equal((await json(await read('category=all&page=2'))).threads.length, 2);
assert.equal((await json(await read('category=music'))).total, 21);
// Upgrade a populated text-only forum, including an old browser listing.
sql.exec('DROP TABLE forum_photos');
assert.deepEqual(await json(await read('category=all')),mixed);
await json(await read('photo=ttk-kitchen'),400);
await json(await read('photo='+firstId+'&category=music'),400);
await json(await read('photo='+firstId),404);
// Exercise the exact review and removal statements from the operator guide.
sql.exec('DELETE FROM forum_posts');
const commands = [...readFileSync(new URL('../docs/forum-moderation.md', import.meta.url), 'utf8')
  .matchAll(/```sql\n(.*?)```/gs)].map(match => match[1]);
const [pendingSql, releaseSql, rejectSql, lookupSql, previewSql, removeSql] = commands;
const checked = (stmt, id) => sql.prepare(stmt.replace('GEPRUEFTE-UUID', id).replace('ID-DES-BEITRAGS', id));
const editorial = reply('ttk-music');
await json(await post(editorial, {}, Date.now()), 202);
const editorialId = stored(editorial.requestId).public_id;
assert.equal(sql.prepare(pendingSql).all().length, 1);
assert.equal(checked(releaseSql, editorialId).run().changes, 1);
assert.equal(checked(releaseSql, editorialId).run().changes, 0);
assert.equal(checked(removeSql, '').run().changes, 0);
assert.equal(checked(removeSql, 'ttk-music').run().changes, 0);
const question = ask();
await json(await post(question, {}, Date.now()), 202);
const questionId = sql.prepare(lookupSql.replace('EMPFANGSNUMMER', question.requestId)).get().public_id;
assert.equal(checked(releaseSql, questionId).run().changes, 1);
const notes = [];
for (let i=0; i<4; i++) {
  const comment = reply(questionId);
  await json(await post(comment, {}, Date.now()), 202);
  notes.push(stored(comment.requestId).public_id);
}
assert.equal(checked(releaseSql, notes[0]).run().changes, 1);
assert.equal(checked(releaseSql, notes[1]).run().changes, 1);
assert.equal(checked(rejectSql, notes[0]).run().changes, 0);
assert.equal(checked(rejectSql, notes[2]).run().changes, 1);
assert.equal(checked(removeSql, notes[1]).run().changes, 1);
assert.equal(checked(previewSql, questionId).all().length, 3);
assert.equal(checked(removeSql, questionId).run().changes, 3);
assert.equal(checked(previewSql, questionId).all().length, 0);
assert.ok(stored(editorial.requestId));
const dish = ask({category:'kitchen', title:'Kartoffelpuffer'});
await json(await post(dish,{},Date.now()),202);
const dishId = stored(dish.requestId).public_id;
sql.prepare("INSERT INTO forum_photos VALUES (?, 'fixture', 1)").run(dishId);
assert.equal(checked(releaseSql,dishId).run().changes,0,'Text-only operator command must skip photos');
assert.equal(checked(rejectSql,dishId).run().changes,1);
assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM forum_photos').get().n,0);

// Only a deliberately migrated, enabled deployment offers optional review.
sql.exec('DELETE FROM forum_posts');
const shadow = 'shadow-v1', auto = 'auto-v1';
const route = (mode, body, suffix = '?category=all') => onRequest({
  request:new Request(url+(body?'':suffix),body?{method:'POST',headers,body:JSON.stringify(body)}:{}),
  env:{PUBLIC_TRACES_DB:db,FORUM_REVIEW_OFFER:mode}
});
const submit = async (mode, body) => json(await route(mode,body),202);
const install = () => sql.exec(readFileSync(new URL('../workers/forum-moderation/schema.sql',import.meta.url),'utf8'));
const decisions = () => sql.prepare('SELECT COUNT(*) AS n FROM forum_review_choices').get().n;
const decision = data => sql.prepare('SELECT * FROM forum_review_choices WHERE post_id=?').get(stored(data.requestId).public_id);
for (const mode of [shadow, auto]) {
  for (const method of ['GET','POST']) {
    const request = new Request('https://review.forum.pages.dev./api/forum?category=all',{method});
    const res = await onRequest({request,env:{PUBLIC_TRACES_DB:db,FORUM_REVIEW_OFFER:mode}});
    assert.equal(res.status,method==='GET'?200:403);
    assert.deepEqual(await res.json(),{available:false,preview:true});
  }
}
assert.equal((await json(await route(shadow))).reviewOffer,undefined);
const missingTable=ask({reviewChoice:shadow});
assert.equal((await submit(shadow,missingTable)).reviewChoice,undefined);
assert.equal(count(),1);
install();
assert.equal((await submit(shadow,missingTable)).reviewChoice,undefined);
assert.equal(count(),1);
assert.equal(decisions(),0);
for (const mode of [null, '', 'off', 'shadow', 'AUTO-V1',true,1]) {
  assert.equal((await json(await route(mode))).reviewOffer,undefined);
}
for (const mode of [shadow,auto]) assert.equal((await json(await route(mode))).reviewOffer,mode);
for (const reviewChoice of [true,false,'shadow','AUTO-V1',1,{},['shadow-v1'],null]) {
  await json(await route(shadow,ask({reviewChoice})),400);
}
const refused = async (mode, data) => {
  const res=await submit(mode,data);
  assert.deepEqual(res,{status:'pending',receipt:data.requestId});
  assert.equal(stored(data.requestId).consent_version,1);
  assert.equal(stored(data.requestId).published_at,null);
  assert.equal(decision(data),undefined);
  sql.prepare('DELETE FROM forum_posts WHERE request_key=?').run(data.requestId);
};
await refused(shadow,ask());
await refused(null,ask({reviewChoice:shadow}));
await refused(shadow,ask({reviewChoice:auto}));
await refused(auto,ask({reviewChoice:shadow}));
await refused(shadow,ask({reviewChoice:shadow,nick:'Guest'}));
await refused(shadow,ask({reviewChoice:shadow,nick:' '}));
await refused(auto,ask({category:'games',title:'Dino-Insel',text:'Wie baue ich eine Brücke?',reviewChoice:auto}));
const opted = ask({reviewChoice:shadow});
assert.equal((await submit(shadow,opted)).reviewChoice,shadow);
const originalChoice=decision(opted);
assert.equal(originalChoice.version,shadow);
assert.ok(Number.isInteger(originalChoice.chosen_at));
assert.equal(stored(opted.requestId).consent_version,1);
assert.equal((await submit(shadow,opted)).reviewChoice,shadow);
assert.equal((await submit(auto,{...opted,reviewChoice:auto})).reviewChoice,undefined);
assert.deepEqual(decision(opted),originalChoice);
assert.equal(decisions(),1);
await json(await route(shadow,{...opted,text:'Geändert'}),409);
approve(opted.requestId);
const publiclyVisible = await json(await route(shadow));
assert.equal(publiclyVisible.threads.length,1);
assert.doesNotMatch(JSON.stringify(publiclyVisible),/reviewChoice|chosen_at|request_key|consent_version/);
const response = (category,text,language='de')=>reply('ttk-'+category,{category,text,language,nick:'',reviewChoice:auto});
await refused(auto,{...response('music','Danke!'),thread:stored(opted.requestId).public_id});
for (const category of categories) {
  const data = await json(await route(auto,null,'?category='+category+'&thread=ttk-'+category));
  for (const language of ['de','en','zh']) {
    const allowed = autoReplyOptions(category,language);
    assert.deepEqual(data.autoReplies[language],allowed);
    for (const text of allowed) {
      const item=response(category,text,language);
      assert.equal((await submit(auto,item)).reviewChoice,auto);
      assert.equal(decision(item).version,auto);
      assert.equal(stored(item.requestId).published_at,null);
      sql.prepare('DELETE FROM forum_posts WHERE request_key=?').run(item.requestId);
      assert.equal(decisions(),1);
    }
  }
}
await refused(auto,response('music','Danke!'));
for (const text of ['Danke! ','Danke!!','thanks!', 'Danke! Noch etwas.', 'Thanks!']) {
  await refused(auto,response('games',text));
}
const ordinary=response('games','Danke!');
await submit(auto,{...ordinary,reviewChoice:undefined});
await refused(auto,ordinary);
sql.exec("CREATE TRIGGER broken_review BEFORE INSERT ON forum_review_choices BEGIN SELECT RAISE(ABORT,'error'); END");
const broken = ask({reviewChoice:shadow});
await json(await route(shadow,broken),503);
assert.equal(stored(broken.requestId),undefined);
sql.exec('DROP TRIGGER broken_review');
await submit(shadow,broken);
assert.equal(decisions(),2);
sql.exec('DELETE FROM forum_posts');
assert.equal(decisions(),0);
console.log('Forum review passed. Opt-in, migration fallback, D1 rollback, stale versions, preview, exact replies, privacy and cascade.');
sql.close();
console.log('Forum API passed. All nine categories, moderation, input, quota, privacy, expiry, pagination and withdrawals.');
