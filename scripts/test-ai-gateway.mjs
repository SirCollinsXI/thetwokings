import assert from 'node:assert/strict';
import {test} from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {handleGateway,validate,reserve,providerAdapter,providerRegistry} from '../functions/_lib/ai-gateway.mjs';

const schema=readFileSync(new URL('../ai-gateway/migrations/0001_mock_usage.sql',import.meta.url),'utf8');
// SQLite-backed D1 API shim. Exercises the actual reservation SQL, not merely a counter mock.
function setup(){
  const sql=new DatabaseSync(':memory:');sql.exec(schema);
  const db={prepare(query){return {bind(...args){return {async run(){
    const bound=Object.fromEntries(args.map((value,i)=>[String(i+1),value]));
    const statement=sql.prepare(query);
    const result=statement.run(bound);
    return {success:true,meta:{changes:Number(result.changes)}};
  }}}}}};
  const env={TTK_AI_MODE:'mock',TTK_AI_TEST_HOST:'localhost',TTK_AI_TEST_TOKEN:'a'.repeat(43),
    TTK_AI_DAY_LIMIT:'3',TTK_AI_MONTH_LIMIT:'5',TTK_AI_PC_DAY_LIMIT:'2',TTK_AI_PC_MONTH_LIMIT:'4',AI_GATEWAY_DB:db};
  return {sql,env,db};
}
const base=()=>({schemaVersion:1,application:'pc-workshop',operation:'hardware-advice',language:'de',
 consent:{version:1,mode:'mock',accepted:true},profile:{schemaVersion:1,goal:'gaming',usage:'gaming',symptom:'fps',
 resolution:'1440p',cpu:'Intel Core i9-12900KF',gpu:'NVIDIA GeForce RTX 2060',budget:1500,gpuLoad:98}});
const req=(env,payload=base(),opts={})=>new Request(opts.url||'https://localhost/api/ai-gateway',{
 method:opts.method||'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+env.TTK_AI_TEST_TOKEN,...opts.headers},
 ...((opts.method||'POST')==='POST'?{body:opts.raw??JSON.stringify(payload)}:{})
});
const call=(env,payload,opts)=>handleGateway(req(env,payload,opts),env);
test('default, production and real provider modes fail closed',async()=>{
 const {env,sql}=setup();
 try{
  assert.equal((await call({},base())).status,404);
  assert.equal((await call({...env,TTK_AI_TEST_HOST:'thetwokings.de'},base(),{url:'https://thetwokings.de/api/ai-gateway'})).status,404);
  assert.equal((await call({...env,TTK_AI_MODE:'openai'},base())).status,404);
  assert.equal((await call({...env,TTK_AI_MODE:'kimi'},base())).status,404);
  assert.throws(()=>providerAdapter('openai'),/provider_disabled/);
  assert.equal(providerRegistry.kimi,'not-implemented');
 }finally{sql.close();}
});
test('authorization, origin, methods and headers before budget',async()=>{
 const {env,sql}=setup();
 try{
  assert.equal((await call(env,base(),{headers:{Authorization:'Bearer '+'b'.repeat(43)}})).status,401);
  assert.equal((await call(env,base(),{headers:{Origin:'https://untrusted.example'}})).status,403);
  assert.equal((await call(env,base(),{method:'GET'})).status,405);
  assert.equal((await call(env,base(),{headers:{'Content-Type':'text/plain'}})).status,415);
  assert.equal((await call(env,base(),{raw:'{'})).status,400);
  assert.equal((await call(env,base(),{raw:'x'.repeat(9000)})).status,413);
  assert.equal(sql.prepare('SELECT count(*) AS n FROM ai_mock_usage').get().n,0);
 }finally{sql.close();}
});
test('strict validation, consent, app allowlist, no client provider override',()=>{
 assert.ok(validate(base()));
 for(const mutate of [
  b=>b.provider='openai', b=>b.application='ai-lounge', b=>b.language='xx',
  b=>b.consent.accepted=false,b=>b.consent.mode='external',
  b=>b.profile.serial='private',b=>b.profile.cpu='me@example.com',
  b=>b.profile.cpu='https://example.com',b=>b.profile.cpu='bad\nvalue',
  b=>b.profile.gpuLoad=101,b=>b.profile.budget='1000',b=>b.profile.ram=1.5,
  b=>b.profile.goal='unknown',b=>delete b.profile.usage
 ]){
  const v=base();mutate(v);assert.equal(validate(v),null);
 }
});
test('mock response has no personal fields, no actual provider calls and no cache',async()=>{
 const {env,sql}=setup();
 const oldFetch=globalThis.fetch;globalThis.fetch=()=>{throw new Error('OUTBOUND FETCH FORBIDDEN');};
 try{
  const a=await call(env);assert.equal(a.status,200);assert.match(a.headers.get('Cache-Control'),/no-store/);
  const data=await a.json();
  assert.equal(data.simulated,true);assert.equal(data.billable,false);assert.equal(data.provider,'local-mock');
  assert.match(data.report.summary,/Simulierter/);
  assert.equal(data.report.sources.length,0);assert.equal(data.report.options.length,0);
  assert.ok(!JSON.stringify(data).includes('Intel Core'));
  assert.ok(!JSON.stringify(data).includes(env.TTK_AI_TEST_TOKEN));
  const rows=sql.prepare('SELECT * FROM ai_mock_usage').all();
  assert.equal(rows.length,1);assert.equal(rows[0].units,1);assert.equal(rows[0].application,'pc-workshop');
  assert.deepEqual(Object.keys(rows[0]).sort(),['application','created_at','request_id','units','utc_day','utc_month'].sort());
 }finally{globalThis.fetch=oldFetch;sql.close();}
});
test('parallel requests cannot exceed application daily quota',async()=>{
 const {env,sql}=setup();
 try{
  const results=await Promise.all(Array.from({length:12},()=>call(env)));
  assert.equal(results.filter(r=>r.status===200).length,2);
  assert.equal(results.filter(r=>r.status===429).length,10);
  assert.equal(sql.prepare('SELECT count(*) AS n FROM ai_mock_usage').get().n,2);
 }finally{sql.close();}
});
test('global daily and monthly limits and per-app monthly limits use UTC boundaries',async()=>{
 const {db,sql}=setup();
 try{
  const a={day:2,month:3,appDay:2,appMonth:3};
  const reserveAt=(id,time,limits=a)=>reserve(db,limits,'pc-workshop',id,new Date(time));
  assert.equal(await reserveAt('a','2026-12-01T23:59:58Z'),true);
  assert.equal(await reserveAt('b','2026-12-01T23:59:59Z'),true);
  assert.equal(await reserveAt('c','2026-12-01T23:59:59Z'),false);
  assert.equal(await reserveAt('d','2026-12-02T00:00:00Z'),true);
  assert.equal(await reserveAt('e','2026-12-02T00:00:01Z'),false);
  assert.equal(await reserveAt('f','2027-01-01T00:00:00Z'),true);
  const app={day:3,month:5,appDay:2,appMonth:2};
  assert.equal(await reserveAt('g','2027-01-02T00:00:00Z',app),true);
  assert.equal(await reserveAt('h','2027-01-03T00:00:00Z',app),false);
 }finally{sql.close();}
});
test('missing configuration, ledger failure and malformed ledger result fail closed',async()=>{
 const {env,sql}=setup();
 try{
  assert.equal((await call({...env,TTK_AI_DAY_LIMIT:'0'})).status,404);
  assert.equal((await call({...env,AI_GATEWAY_DB:null})).status,404);
  assert.equal((await call({...env,AI_GATEWAY_DB:{prepare(){throw new Error('unavailable')}}})).status,503);
  assert.equal((await call({...env,AI_GATEWAY_DB:{prepare(){return{bind(){return{async run(){return{success:true,meta:{}}}}}}}}})).status,503);
 }finally{sql.close();}
});
test('all supported locales return translated mock reports',async()=>{
 const {env,sql}=setup();
 try{
  for(const [language,word] of [['de','Simulierter'],['en','Simulated'],['zh','模拟']]){
    const v=base();v.language=language;
    const res=await call({...env,TTK_AI_PC_DAY_LIMIT:'3'},v);
    assert.equal(res.status,200);assert.ok((await res.json()).report.summary.includes(word));
  }
 }finally{sql.close();}
});
