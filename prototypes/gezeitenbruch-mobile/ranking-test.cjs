'use strict';
// Node 22.14+, no server, credentials or public leaderboard writes.
const assert = require('node:assert/strict');
const {DatabaseSync} = require('node:sqlite');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const read = name => readFileSync(path.join(__dirname, name), 'utf8');
const inline = read('Gezeitenbruch.html').split('<script id="simulation">')[1].split('</script>')[0];
assert.ok(inline.length > 5000 && read('verify.mjs').includes(inline), 'Client and verifier use identical simulation code');
assert.ok(JSON.parse(read('../../_routes.json')).include.includes('/api/gezeitenbruch'));

// Exercise the real statements, including the atomic dual-board upsert, in
// SQLite. Only D1's binding, transaction and result shapes are adapted.
const sqlite = new DatabaseSync(':memory:');
const db = {
  prepare(sql) {
    return {
      bind(...values) { this.args = values; return this },
      run() {
        const statement = sqlite.prepare(sql);
        const results = statement.all(...(this.args ?? []));
        const changes = sqlite.prepare('SELECT changes() n').get().n;
        return {results, meta:{changes}};
      }
    };
  },
  batch(queries) {
    sqlite.exec('BEGIN');
    try {
      const results = queries.map(q => q.run());
      sqlite.exec('COMMIT');
      return results;
    } catch (error) {
      sqlite.exec('ROLLBACK');
      throw error;
    }
  }
};

// Fixed input fixtures recorded on the original course. 2 = run right,
// 1 = wait, 6 = jump right, 5 = vertical jump. The server derives all scores.
function commands(steps, jumps, stops) {
  const b = Buffer.alloc(steps, 2);
  for (const [from,to] of stops) b.fill(1, from, to);
  for (const at of jumps) b[at] = 6;
  return b;
}
const cycle = commands(2556,
  [132,252,358,473,591,696,879,1016,1188,1299,1407,1521,1640,1743,1858,2023,2158,2292,2415],
  [[202,235],[331,340],[439,457],[552,569],[664,679],[1254,1285],[1376,1392],[1485,1509],
   [1587,1623],[1714,1728],[1816,1845],[2247,2264]]);
const ferry = commands(3284,
  [132,241,1042,1238,1375,1547,1654,1762,2565,2751,2886,3020,3142],
  [[346,986],[1626,1638],[1860,2514],[2975,2992]]);
const ferryAll = commands(3289,
  [132,241,1042,1238,1375,1547,1654,1762,2570,2756,2891,3025,3147],
  [[346,986],[1626,1638],[1860,2099],[2119,2514],[2980,2997]]);
ferryAll[2002] = 5;
function delayed(n) {
  return Buffer.concat([cycle.subarray(0,2530),Buffer.alloc(n,1),Buffer.alloc(28,2)]);
}
const mainKey = crypto.randomUUID();
const alias = 'Amber Manta';
const data = (key = mainKey, tape = cycle) => ({key, alias, consent:true, tape:tape.toString('base64')});

async function run() {
  const {serveRanking} = await import('../../functions/api/gezeitenbruch.js');
  const {verify,dlhTape} = await import('./verify.mjs');
  const live = 'https://thetwokings.de';
  const preview = 'https://preview.example';
  let time = Date.UTC(2026,11,26);
  async function send({method='GET', value, key, site=live, route='cycle', category='open', ghost,
    extra='', origin=site, status=200, binding=db, override={}} = {}) {
    const url = site + '/api/gezeitenbruch?v=1&route=' + route + '&class=' + category +
      (ghost ? '&ghost='+ghost : '') + extra;
    const headers = {origin,'content-type':'application/json',...override};
    if (key) headers['X-GB-Key'] = key;
    const request = new Request(url, {method,headers,body:JSON.stringify(value)});
    const response = await serveRanking(request, binding, time);
    const result = await response.json();
    assert.equal(response.status,status,method+' '+url+' '+result.error);
    assert.ok(response.headers.get('cache-control').includes('no-store'));
    assert.ok(!JSON.stringify(result).includes(mainKey));
    return result;
  }
  const post = (value,opts) => send({method:'POST',value,...opts});
  const remove = (key,opts) => send({method:'DELETE',value:{key},...opts});
  const empty = {rows:[],me:null,next:null,total:0};
  const ai = {id:'dlh-cycle-1',alias:'DLH',kind:'ai',steps:2273,marks:3};
  const noRows = {...empty,ai};
  assert.deepEqual(await send(),noRows);
  for (const category of ['open','all']) {
    const board = await send({category});
    assert.deepEqual(board.ai,ai);
    const race = await send({category,ghost:ai.id});
    assert.deepEqual(race,{...ai,tape:dlhTape()});
    assert.deepEqual(verify('cycle',race.tape),{steps:2273,marks:3,gates:[679,1007,1676,2273]});
  }
  for (const route of ['low','high']) {
    await send({route,ghost:ai.id,status:404});
    assert.deepEqual(await send({route}),empty);
  }
  await post({...data(),alias:'DLH',tape:dlhTape()},{status:400});
  await post({...data(),kind:'ai'},{status:400});
  await post(data(),{ghost:ai.id,status:400});
  await send({method:'DELETE',value:{key:mainKey},ghost:ai.id,status:400});
  await send({binding:null,status:503});
  await send({method:'PUT',status:405});
  await send({route:'other',status:400});
  await send({extra:'&v=1',status:400});
  await send({extra:'&key=private',status:400});
  await send({key:'invalid',status:400});
  await post(data(),{origin:preview,status:403});
  await remove(mainKey,{origin:preview,status:403});
  await post(data(),{override:{'content-type':'text/plain'},status:415});
  await post({...data(),score:1},{status:400});
  await post({...data(),consent:false},{status:400});
  await post({...data(),alias:'not a preset'},{status:400});
  await post({...data(),tape:'a'.repeat(24000)},{status:400});
  await post({...data(),tape:'a'.repeat(24000)},{override:{'content-length':'24500'},status:413});
  await post(data(mainKey,cycle.subarray(0,2500)),{status:422});
  await post(data(mainKey,Buffer.concat([cycle,Buffer.from([1])])),{status:422});
  await post(data(mainKey,Buffer.alloc(2700,3)),{status:422});
  await post(data(mainKey,delayed(11843)),{status:422});
  await post(data(mainKey,ferry),{route:'high',category:'all',status:422});
  assert.deepEqual(await send(),noRows);

  // The faster ferry run without all three marks only replaces the open record.
  assert.equal((await post(data(mainKey,ferryAll),{route:'high'})).status,'saved');
  assert.equal((await post(data(mainKey,ferry),{route:'high'})).status,'saved');
  const high = await send({route:'high',key:mainKey});
  const highAll = await send({route:'high',category:'all',key:mainKey});
  assert.equal(high.me.steps,3284);
  assert.equal(high.me.marks,2);
  assert.equal(highAll.me.steps,3289);
  assert.equal(highAll.me.marks,3);
  assert.notEqual(high.me.id,highAll.me.id);
  await send({route:'high',category:'all',ghost:high.me.id,status:404});
  assert.equal((await send({route:'high',ghost:high.me.id})).tape,data(mainKey,ferry).tape);

  // Improvement replaces the public ID, alias and tape, slower runs never do.
  await post(data(mainKey,delayed(30)));
  const old = (await send({key:mainKey})).me;
  assert.equal((await post({...data(),alias:'SirCollins'})).status,'saved');
  assert.equal((await post(data(mainKey,delayed(120)))).status,'unchanged');
  await send({ghost:old.id,status:404});
  const updated = (await send({key:mainKey})).me;
  assert.equal(updated.alias,'SirCollins');
  assert.equal(updated.steps,2556);
  assert.deepEqual(Object.keys(updated).sort(),['alias','id','marks','rank','steps']);
  assert.equal((await send({category:'all'})).total,1);
  assert.deepEqual(await send({site:preview}),noRows);
  // A full 120 s tape stays within the body budget and survives packing.
  const longest = data(mainKey,delayed(11842));
  await post(longest,{site:preview});
  const previewEntry = (await send({site:preview,key:mainKey})).me;
  assert.equal(previewEntry.steps,14400);
  assert.equal((await send({site:preview,ghost:previewEntry.id})).tape,longest.tape);
  await send({ghost:previewEntry.id,status:404});
  assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM gb_times_v1 WHERE owner=?').get(mainKey).n,0);
  await remove(mainKey,{site:preview});
  assert.deepEqual(await send({site:preview}),noRows);
  assert.equal((await send()).total,1);

  // Simulate 24 profiles with a tie for first. The last player's nearest
  // faster competitor is outside the public top 20, and can still be raced.
  const keys = [mainKey];
  for (let i=1;i<24;i++) {
    time += 15000;
    keys.push(crypto.randomUUID());
    await post(data(keys[i],i===1 ? cycle : delayed(25+i)));
  }
  const pub = await send();
  assert.equal(pub.total,24);
  assert.equal(pub.rows.length,20);
  assert.deepEqual(pub.rows.slice(0,4).map(r=>r.rank),[1,1,3,4]);
  assert.equal(pub.me,null);
  assert.equal(pub.next,null);
  assert.equal((await send({key:mainKey})).next,null);
  assert.ok(pub.rows.every(r=>!('tape' in r)&&!('owner' in r)));
  for (const row of pub.rows.slice(0,5)) {
    const ghost = await send({ghost:row.id});
    assert.equal(verify('cycle',ghost.tape).steps,row.steps);
  }
  await send({ghost:pub.rows[5].id,status:404});
  const last = await send({key:keys[23]});
  assert.equal(last.me.rank,24);
  assert.equal(last.next.rank,23);
  assert.equal(last.next.steps,last.me.steps-1);
  const target = last.next.id;
  await send({ghost:target,status:404});
  await send({ghost:target,key:keys[21],status:404});
  assert.equal((await send({ghost:target,key:keys[23]})).tape,data(keys[22],delayed(47)).tape);
  await remove(keys[22]);
  await send({ghost:target,key:keys[23],status:404});
  await remove(mainKey);
  assert.deepEqual(await send({route:'high'}),empty);
  assert.deepEqual(await send({route:'high',category:'all'}),empty);
  assert.equal((await send({key:mainKey})).me,null);
  assert.equal((await send()).total,22);

  time += 90*86400000;
  assert.deepEqual(await send(),noRows);
  assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM gb_times_v1').get().n,0);
  for (let i=0;i<10;i++) await post(data(crypto.randomUUID()));
  await post(data(),{status:429});
  assert.equal((await send()).total,10);
  time += 61000;
  assert.equal((await post(data())).status,'saved');
  sqlite.close();
  console.log('PASS Gezeitenbruch rankings: verified replay, 3/3, ties, 24 profiles, closest rival, quota, isolation, removal and expiry');
}
run().catch(error => {console.error(error);process.exitCode=1});
