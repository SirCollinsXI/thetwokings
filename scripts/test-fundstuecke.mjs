import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {discoveriesApi} from '../functions/_lib/fundstuecke.mjs';
import {discoveryPage} from '../functions/fundstuecke/[id].js';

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
const origin = 'https://local.test';
const time = Date.UTC(2031,0,1);
const url = origin + '/api/fundstuecke';
const input = {place:'erstes-riff', language:'de', text:'Am Ufer kannst du eine Runde warten.', kind:'human', consent:true, requestId:randomUUID()};
const send = (data, originHeader = origin) => discoveriesApi(new Request(url,{method:'POST',
  headers:{Origin:originHeader,'Content-Type':'application/json'},body:JSON.stringify(data)}),db,time);
const read = (suffix = '', clock = time) => discoveriesApi(new Request(url + suffix),db,clock);
const detail = (id,lang) => discoveryPage(new Request(origin + '/fundstuecke/' + id + '?lang=' + lang),db,id);

assert.equal((await send({...input,consent:false})).status,400);
assert.equal((await send({...input,text:'Call +49 123 456 7890.'})).status,400);
assert.equal((await send({...input,text:'Contact a＠b.org'})).status,400);
assert.equal((await send({...input,published:true})).status,400);
assert.equal((await send(input,'https://other.invalid')).status,403);
for (const lang of ['de','en','zh']) {
  const feed = await (await read('?lang='+lang)).json();
  assert.equal(feed.available,true);
  assert.equal(feed.items.length,3);
  assert.equal(feed.places.length,3);
  for (const seed of feed.items) {
    const response = await detail(seed.id,lang);
    const html = await response.text();
    assert.equal(response.status,200);
    assert.ok(html.includes('lang="'+(lang==='zh'?'zh-Hans':lang)+'"'));
    assert.ok(html.includes(seed.text));
    assert.ok(html.includes('application/json'));
  }
}
assert.equal((await send(input)).status,202);
assert.equal((await send(input)).status,202);
assert.equal((await send({...input,text:'Anderer Text'})).status,409);
assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM discoveries').get().n,1);
const {public_id:pub} = sql.prepare('SELECT public_id FROM discoveries').get();
assert.notEqual(pub,input.requestId);
assert.equal((await read('?id='+pub)).status,404);
assert.equal((await detail(pub,'en')).status,404);
assert.equal((await (await read()).json()).items.length,3);
sql.prepare('UPDATE discoveries SET published_at=? WHERE request_key=? AND consent_version=1 AND published_at IS NULL').run(time/1000,input.requestId);
const guest = await (await read('?id='+pub+'&lang=en')).json();
assert.equal(guest.language,'de');
assert.equal(guest.source,'/inselpfad?lang=en#board');
assert.ok(!(JSON.stringify(guest).includes(input.requestId)));
assert.ok((await (await detail(pub,'en')).text()).includes('lang="de">'+input.text));
for (let i=0;i<9;i++) assert.equal((await send({...input,requestId:randomUUID()})).status,202);
assert.equal((await send({...input,requestId:randomUUID()})).status,429);
await read('',time+31*86400*1000);
assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM discoveries').get().n,1);
sql.prepare('DELETE FROM discoveries WHERE public_id=?').run(pub);
assert.equal((await detail(pub,'zh')).status,404);
const fallback = await (await discoveriesApi(new Request(url+'?lang=zh'),undefined,time)).json();
assert.equal(fallback.available,false);
assert.equal(fallback.items.length,3);
assert.equal((await discoveriesApi(new Request(url+'?id='+pub),undefined,time)).status,503);
sql.close();
console.log('Discovery checks passed: consent, protected queue, replay, quota, expiry, localized server HTML, JSON, removal and offline editorial cards.');
