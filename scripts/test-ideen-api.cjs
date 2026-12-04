const assert = require('node:assert/strict');
const {randomUUID} = require('node:crypto');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const {Miniflare} = require('miniflare');

const source = readFileSync(path.join(__dirname, '../functions/api/ideen.js'), 'utf8') + `
  export default { fetch(request, env) {
    return serveIdeas(request, new URL(request.url).pathname === '/unbound' ? null : env.PUBLIC_TRACES_DB,
      Number(request.headers.get('x-test-clock')));
  }};
`;
async function test() {
  const worker = new Miniflare({modules: true, script: source, host: '127.0.0.1', port: 0,
    compatibilityDate: '2025-04-01', d1Databases: {PUBLIC_TRACES_DB: randomUUID()}});
  try {
    const url = await worker.ready;
    const db = await worker.getD1Database('PUBLIC_TRACES_DB');
    let now = Date.UTC(2031, 0, 1, 12);
    const call = (path, method, data, headers = {}) => worker.dispatchFetch(new URL(path, url).href, {
      method, headers: {Origin: url.origin, 'Content-Type': 'application/json', 'x-test-clock': String(now), ...headers},
      body: typeof data === 'string' ? data : JSON.stringify(data)
    });
    const post = (idea, headers) => call('/api/ideen', 'POST', idea, headers);
    const get = () => call('/api/ideen', 'GET');
    const example = (extra = {}) => ({requestId: randomUUID(), section: 'lernen', language: 'de',
      suggestion: 'Das Werkzeug im Querschnitt zeigen.', allowPublication: false, ...extra});
    const count = () => db.prepare('SELECT COUNT(*) AS n FROM team_ideas').first('n');
    assert.equal((await call('/unbound', 'GET')).status, 503);
    assert.equal((await call('/api/ideen', 'DELETE')).status, 405);
    assert.equal((await post(example(), {Origin:'https://example.org'})).status, 403);
    assert.equal((await post(example(), {'Sec-Fetch-Site':'cross-site'})).status, 403);
    assert.equal((await post(example(), {'Content-Type':'text/plain'})).status, 415);
    for (const data of [example({language:'es'}), example({section:'unknown'}), example({requestId:'1234'}),
      example({suggestion:'  '}), example({suggestion:'x'.repeat(601)}), example({suggestion:'a\0b'}),
      example({email:'extra'}), example({allowPublication:'yes'}), 'x'.repeat(8193)]) {
      assert.equal((await post(data)).status, 400);
    }
    const idea = example({suggestion:'  Neue Idee – 中文  '});
    for (const result of await Promise.all([post(idea), post(idea)])) {
      assert.equal(result.status, 202);
      assert.deepEqual(await result.json(), {status:'received', receipt:idea.requestId});
    }
    assert.equal(await count(), 1);
    const stored = await db.prepare('SELECT * FROM team_ideas WHERE request_key = ?').bind(idea.requestId).first();
    assert.equal(stored.suggestion, idea.suggestion.trim());
    assert.equal(stored.allow_publication, 0);
    assert.deepEqual(Object.keys(stored).sort(), ['allow_publication','language','request_key','section','submitted_at','suggestion']);
    assert.equal((await post({...idea, allowPublication:true})).status, 409);
    assert.equal((await post(example({language:'zh', allowPublication:true}))).status, 202);
    const check = await get();
    assert.equal(check.headers.get('Cache-Control'), 'no-store');
    assert.deepEqual(await check.json(), {available:true});
    const newIdeas = await Promise.all(Array.from({length:10}, () => post(example())));
    assert.equal(newIdeas.filter(r => r.status === 202).length, 8);
    assert.equal(newIdeas.filter(r => r.status === 429).length, 2);
    assert.equal((await post(idea)).status, 202);
    now += 60_000;
    assert.equal((await post(example())).status, 202);
    // Fill the earlier part of the 24-hour window to check the daily limit.
    const add = db.prepare(`INSERT INTO team_ideas VALUES (?, ?, 'spiele', 'de', 'Test', 0)`);
    await db.batch(Array.from({length:89}, () => add.bind(randomUUID(), now / 1000 - 7200)));
    assert.equal((await post(example())).status, 429);
    now += 90 * 86400_000;
    assert.deepEqual(await (await get()).json(), {available:true});
    assert.equal(await count(), 0);
    for (const section of ['piratenjagd', 'wuestenbogen', 'inselpfad', 'das-wehr']) {
      const idea = example({section});
      assert.equal((await post(idea)).status, 202);
      assert.equal(await db.prepare('SELECT section FROM team_ideas WHERE request_key = ?')
        .bind(idea.requestId).first('section'), section);
    }
    assert.deepEqual(await (await get()).json(), {available:true});
    console.log('Private idea inbox passed: isolated writes, receipts, publication choice, quotas, expiry and status-only reads.');
  } finally { await worker.dispose(); }
}
test().catch(error => {console.error(error); process.exitCode = 1;});
