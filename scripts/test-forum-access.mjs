// Node 24, only synthetic fixtures. Prevent every real network request.
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign,randomUUID,createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {onRequest} from '../functions/api/forum-admin.js';

const sql=new DatabaseSync(':memory:');
const setup='CREATE TABLE IF NOT EXISTS forum_access_logout (id INTEGER PRIMARY KEY CHECK(id=1), blocked_through INTEGER NOT NULL);';
sql.exec(setup+`
  CREATE TABLE forum_devices(fingerprint TEXT PRIMARY KEY, expires_at INTEGER);
  CREATE TABLE forum_posts(public_id TEXT PRIMARY KEY,category TEXT,thread_id TEXT,title TEXT,
    body TEXT,nick TEXT,language TEXT,consent_version INTEGER,submitted_at INTEGER,published_at INTEGER);
  CREATE TABLE forum_photos(post_id TEXT PRIMARY KEY,jpeg TEXT,consent_version INTEGER);
`);
const id=randomUUID();
sql.prepare("INSERT INTO forum_posts VALUES (?,'kitchen','','Test','private text','User','de',1,unixepoch(),NULL)").run(id);
sql.prepare("INSERT INTO forum_photos VALUES (?,'synthetic',1)").run(id);
const old='1'.repeat(64);
sql.prepare('INSERT INTO forum_devices VALUES (?,unixepoch()+1000)').run(createHash('sha256').update(old).digest('hex'));
let beforeWrite;
const db={
  prepare(query){
    function bind(...args) {
      return {bind,first:()=>sql.prepare(query).get(...args),
        all:()=>({results:sql.prepare(query).all(...args)}),
        run:()=>{
          if (/^UPDATE forum_posts/.test(query)) beforeWrite?.();
          return {meta:sql.prepare(query).run(...args)};
        }};
    }
    return bind();
  },
  batch(stmts){return stmts.map(stmt=>stmt.all())}
};
const config={FORUM_ADMIN_AUTH:'access',FORUM_ACCESS_TEAM:'example-tests',FORUM_ACCESS_AUD:'a'.repeat(64),
  FORUM_ACCESS_EMAIL:'review@example.invalid',PUBLIC_TRACES_DB:db};
const time=Math.floor(Date.now()/1000);
const iss='https://example-tests.cloudflareaccess.com';
const origin='https://thetwokings.de';
const kid='b'.repeat(64);
const other='d'.repeat(64);
const pair=()=>generateKeyPairSync('rsa',{modulusLength:2048});
const {privateKey,publicKey}=pair();
const next=pair();
const jwk=(k,kid)=>({...k.export({format:'jwk'}),kid,alg:'RS256',use:'sig'});
const keys=[jwk(publicKey,kid),jwk(next.publicKey,other)];
const enc=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
function token(values={},header={},key=privateKey) {
  const h=enc({alg:'RS256',typ:'JWT',kid,...header});
  const p=enc({iss,aud:[config.FORUM_ACCESS_AUD],type:'app',email:config.FORUM_ACCESS_EMAIL,
    iat:time-2,nbf:time-2,exp:time+600,sub:'synthetic-id',...values});
  return h+'.'+p+'.'+sign('RSA-SHA256',Buffer.from(h+'.'+p),key).toString('base64url');
}
const good=token();
let downloads=0,mode='offline',checks=0;
const original=globalThis.fetch;
globalThis.fetch=async (url,options)=>{
  ++downloads;
  assert.equal(url,iss+'/cdn-cgi/access/certs');
  assert.equal(options.redirect,'error');
  assert.equal(options.credentials,'omit');
  assert.equal(options.headers,undefined);
  if(mode==='offline')throw Error('offline');
  return Response.json({keys:mode==='duplicate'?[keys[0],keys[0]]:keys});
};
async function call(status,jwt=good,body={action:'list'},extra={},configOverride={},method='POST',site=origin) {
  const headers={'Origin':origin,'Content-Type':'application/json','X-TTK-Review':'1',
    'Cookie':'__Host-ttk-review='+old,'Cf-Access-Authenticated-User-Email':config.FORUM_ACCESS_EMAIL,...extra};
  if(jwt!==null) headers['Cf-Access-Jwt-Assertion']=jwt;
  const request=new Request(site+'/api/forum-admin',{method,headers,body:method==='GET'?undefined:JSON.stringify(body)});
  const res=await onRequest({request,env:{...config,...configOverride}});
  assert.equal(res.status,status,body.action+' #'+(checks+1)+' HTTP '+res.status);
  assert.match(res.headers.get('Cache-Control'),/no-store/);
  if(res.headers.has('Set-Cookie')) {
    assert.equal(body.action,'logout');
    assert.match(res.headers.get('Set-Cookie'),/Max-Age=0;/);
  }
  const data=await res.json();
  if(status!==200) assert.ok(!('items' in data || 'fingerprint' in data || 'jpeg' in data));
  ++checks;
  return data;
}
try {
  await call(403,good,undefined,{Origin:'https://example.invalid'});
  await call(403,good,undefined,{'Sec-Fetch-Site':'cross-site'});
  await call(403,good,undefined,{'X-TTK-Review':'0'});
  await call(403,good,undefined,{},{},'GET');
  await call(403,good,undefined,{},{},'POST','https://example.pages.dev');
  await call(401,null);
  await call(401,null,{action:'approve',id,photoReviewed:true});
  await call(401,null,{action:'pair'});
  for(const settings of [{FORUM_ACCESS_TEAM:'x.example.invalid'},{FORUM_ACCESS_TEAM:undefined},
      {FORUM_ADMIN_AUTH:undefined},{FORUM_ADMIN_AUTH:'invalid'},{FORUM_ACCESS_AUD:''},
      {FORUM_ACCESS_EMAIL:'*'},{FORUM_ACCESS_EMAIL:'a@example.invalid,b@example.invalid'}]) {
    await call(503,good,undefined,{},settings);
  }
  for(const bad of [{iss:'https://attacker.invalid'},{type:'org'},{aud:[]},{aud:[other]},
     {aud:[config.FORUM_ACCESS_AUD,other]},{aud:config.FORUM_ACCESS_AUD},{email:'someone@example.invalid'},
     {email:undefined},{sub:''},{common_name:'service'},{exp:time},{exp:time+4000},
     {exp:'forever'},{iat:time+150},{nbf:time+50},{nbf:undefined}]) await call(401,token(bad));
  for (const header of [{alg:'none'},{alg:'HS256'},{typ:'other'},{kid:undefined},
    {jku:'https://example.invalid'},{crit:['exp']}]) await call(401,token({},header));
  for (const bad of ['bad.token','x.x.x',good+'.extra',good+'=']) await call(401,bad);
  assert.equal(downloads,0);
  await call(503);
  mode='duplicate';await call(503);
  mode='ok';
  await call(401,good,{action:'pair'});
  await call(401,token({},{},next.privateKey));
  await call(401,token({},{kid:'c'.repeat(64)}));
  const result=await call(200);
  assert.equal(result.auth,'access');
  assert.equal(result.pending,1);
  assert.equal(result.items[0].photo,true);
  assert.ok(!JSON.stringify(result).includes('synthetic'));
  await call(200,token({},{kid:other},next.privateKey));
  assert.equal(downloads,3);
  assert.equal((await call(200,good,{action:'photo',id})).jpeg,'synthetic');
  await call(409,good,{action:'approve',id});
  beforeWrite=()=>sql.prepare('INSERT INTO forum_access_logout VALUES (1,unixepoch())').run();
  await call(409,good,{action:'approve',id,photoReviewed:true});
  assert.equal(sql.prepare('SELECT published_at FROM forum_posts').get().published_at,null);
  beforeWrite=null;
  sql.exec('DELETE FROM forum_access_logout');
  await call(200,good,{action:'approve',id,photoReviewed:true});
  await call(409,good,{action:'approve',id,photoReviewed:true});
  assert.equal((await call(200,good,{action:'logout'})).auth,'access');
  await call(401);
  await call(401,good,{action:'logout'});
  await call(401,good,{action:'remove',id});
  assert.equal(sql.prepare('SELECT count(*) AS n FROM forum_posts').get().n,1);
  assert.equal(sql.prepare('SELECT count(*) AS n FROM forum_devices').get().n,1);
  sql.exec('DROP TABLE forum_access_logout');
  await call(503);
  console.log('Access checks passed: '+checks+' requests, signed synthetic JWTs, no network, isolated SQLite.');
} finally {
  globalThis.fetch=original;
  sql.close();
}
