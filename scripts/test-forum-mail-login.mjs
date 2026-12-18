import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {digest} from '../functions/_lib/forum-hints.mjs';
import {mailLogin} from '../functions/_lib/forum-mail-login.mjs';
import {sendLogin} from '../workers/forum-moderation/send-login.mjs';

// No remote calls. The scheduled sender receives a local mock and a reserved address.
const migration=readFileSync(new URL('../workers/forum-moderation/login.sql',import.meta.url),'utf8');
const challenge='__Host-ttk-challenge',mail='__Host-ttk-mail',device='__Host-ttk-review';
const email='review@example.invalid';
const clock=()=>Math.floor(Date.now()/1000);
function header(res,name,age) {
  const value=res.headers.getSetCookie().find(s=>s.startsWith(name+'='));
  assert.ok(value);assert.match(value,/; Secure; HttpOnly; SameSite=Strict; Path=\/$/);
  assert.ok(value.includes('; Max-Age='+age+';'));
  const cookie=value.split(';')[0];
  if(age) assert.match(cookie,/=[0-9a-f]{64}$/);
  return cookie;
}
async function fixture(mode='pilot') {
  const sql=new DatabaseSync(':memory:');
  const db={
    prepare(query) {
      function bind(...args) {
        const stmt=()=>sql.prepare(query);
        return {bind,first:()=>stmt().get(...args),
          all:()=>({success:true,results:stmt().all(...args)}),
          run:()=>({success:true,meta:stmt().run(...args)}),
          execute:()=>stmt().columns().length ? bind(...args).all() : bind(...args).run()};
      }
      return bind();
    },
    batch(statements) {
      sql.exec('BEGIN');
      try {
        const result=statements.map(stmt=>stmt.execute());
        sql.exec('COMMIT');
        return result;
      } catch(error) {
        sql.exec('ROLLBACK');
        throw error;
      }
    }
  };
  sql.exec('CREATE TABLE forum_devices(fingerprint TEXT PRIMARY KEY,expires_at INTEGER)');
  const old='d'.repeat(64),legacy=device+'='+old;
  sql.prepare('INSERT INTO forum_devices VALUES(?,unixepoch()+5000)').run(await digest(old));
  if(mode) {
    sql.exec(migration);sql.exec(migration);
    sql.prepare('UPDATE forum_login SET mode=?').run(mode);
  }
  const sent=[];
  const env={FORUM:db,FORUM_FROM:'sender@example.invalid',FORUM_TO:email,
    RECIPIENT_DIGEST:await digest('ttk-notice-v1/'+email),NOTICE:{send:msg=>{
      sent.push(msg);
      assert.equal(msg.to,email);
      assert.equal(msg.from,'sender@example.invalid');
      return {messageId:'synthetic'};
    }}};
  const tick=()=>sendLogin(env);
  const code=()=>sent.at(-1).text.match(/\b[0-9]{8}\b/)[0];
  const reply=(status,data,token)=>{
    const res=Response.json(data,{status});
    if(token) res.headers.append('Set-Cookie',device+'='+token);
    return res;
  };
  const call=(action,body={},cookies='',required)=>mailLogin(db,new Headers({Cookie:cookies}),
    {action,...body},reply,required);
  const request=async(address=email,cookies='')=>{
    const response=await call('mailRequest',{email:address},cookies);
    assert.equal(response.status,202);
    assert.deepEqual(await response.json(),{ok:true,auth:mode});
    return header(response,challenge,600);
  };
  const verify=(cookie,value=code())=>call('mailVerify',{code:value},cookie);
  const active=actor=>!!sql.prepare('SELECT 1 WHERE '+actor.permitted).get(...actor.bindings);
  return {sql,db,legacy,env,tick,code,call,request,verify,active,sent};
}

test('Missing tables preserve the previous method unless the mail gate is mandatory',async()=>{
  const {call,sql}=await fixture(null);
  assert.equal(await call('list'),null);
  for(const flag of ['required','',true,'mistake']) assert.equal((await call('list',{},'',flag)).status,503);
  sql.exec(migration);
  sql.exec('DELETE FROM forum_login');
  assert.equal((await call('list')).status,503);
});

test('Device and pilot, no enrollment in pilot, no silent fallback in exclusive mode',async()=>{
  const {tick,call,legacy,active,sql,sent}=await fixture('device');
  assert.equal(await tick(),'disabled');assert.equal(sent.length,0);
  assert.equal((await call('pair')).status,200);
  const actor=await call('list',{},legacy);
  assert.equal(actor.auth,'device');assert.equal(actor.mailPilot,false);assert.ok(active(actor));
  sql.exec("UPDATE forum_login SET mode='pilot'");
  assert.equal(active(actor),false);
  assert.equal((await call('pair')).status,401);
  assert.equal((await call('list',{},legacy,'required')).status,503);
  const pilot=await call('list',{},legacy);
  assert.ok(active(pilot));assert.equal(pilot.mailPilot,true);
  assert.equal(await tick(),'quiet');assert.equal(sent.length,0);
  sql.exec("UPDATE forum_login SET mode='mail'");
  assert.equal(active(pilot),false);
  for(const action of ['list','pair','approve','pdca','pdcaUpdate'])
    assert.equal((await call(action,{},legacy)).status,401);
  sql.exec("UPDATE forum_login SET recipient=NULL");
  assert.equal((await call('list',{},legacy)).status,503);
});

test('Only the fixed recipient is eligible. Wrong addresses and throttled requests appear identical',async()=>{
  const {tick,request,call,env,sql,sent,verify}=await fixture();
  await tick();
  assert.equal((await call('mailRequest',{email:'broken'})).status,400);
  const wrong=await request('not-authorized@example.invalid');
  await tick();assert.equal(sent.length,0);
  const nonce=await request('  '+email.toUpperCase()+' ');
  const second=await request();
  assert.notEqual(nonce,second);
  assert.equal(await sendLogin({...env,FORUM_TO:'other@example.invalid'}),'disabled');
  const ticks=await Promise.all([tick(),tick()]);
  assert.equal(ticks.filter(r=>r==='accepted').length,1);
  assert.equal(sent.length,1);assert.equal(sent[0].to,email);
  for(const cookie of [wrong,second,'',nonce+'; '+nonce]) assert.equal((await verify(cookie)).status,401);
  assert.equal(sql.prepare('SELECT attempts FROM forum_login_requests').get().attempts,0);
  const stored=JSON.stringify(sql.prepare('SELECT * FROM forum_login_requests').all());
  assert.ok(!stored.includes(email));assert.ok(!stored.includes(nonce.split('=')[1]));
  assert.doesNotMatch(stored,/"[0-9]{8}"/);
});

test('Two concurrent exchanges consume one proof. A successful session takes priority over an old device',async()=>{
  const {tick,request,sql,verify,call,active,legacy}=await fixture();
  await tick();
  const nonce=await request();
  await tick();
  const responses=await Promise.all([verify(nonce),verify(nonce)]);
  assert.deepEqual(responses.map(r=>r.status).sort(),[200,401]);
  const success=responses.find(r=>r.status===200),token=header(success,mail,3600);
  header(success,challenge,0);
  assert.notEqual(token.split('=')[1],nonce.split('=')[1]);
  const data=await success.json();
  assert.equal(data.auth,'mail');
  assert.ok(Math.abs(data.expires-clock()-3600)<=2);
  const stored=sql.prepare('SELECT * FROM forum_login_sessions').all();
  assert.equal(stored.length,1);assert.notEqual(stored[0].fingerprint,token.split('=')[1]);
  assert.equal(sql.prepare('SELECT verifier FROM forum_login_requests').get().verifier,null);
  const actor=await call('list',{},legacy+'; '+token);
  assert.equal(actor.auth,'mail');assert.ok(active(actor));assert.ok(actor.mailPilot);
  sql.exec("UPDATE forum_login SET mode='mail'");
  assert.ok(active(actor));
  const privateActor=await call('list',{},token,'required');
  assert.equal(privateActor.mailPilot,false);
  assert.ok(active(privateActor));
  const exit=await call('logout',{},token);
  assert.equal((await exit.json()).auth,'mail');
  for(const name of [mail,challenge,device]) header(exit,name,0);
  assert.equal(active(actor),false);assert.equal((await call('list',{},token)).status,401);
});

test('Only five attempts on a sent code, without penalizing a pending request',async()=>{
  const {tick,request,verify,code,sql}=await fixture();
  await tick();const nonce=await request();
  assert.equal((await verify(nonce,'00000000')).status,401);
  assert.equal(sql.prepare('SELECT attempts FROM forum_login_requests').get().attempts,0);
  await tick();
  for(const value of [12345678,'1234567','000000000',' 12345678','１２３４５６７８']) assert.equal((await verify(nonce,value)).status,400);
  const wrong=code()==='00000000'?'11111111':'00000000';
  await Promise.all(Array.from({length:7},async()=>assert.equal((await verify(nonce,wrong)).status,401)));
  assert.equal((await verify(nonce)).status,401);
  const row=sql.prepare('SELECT * FROM forum_login_requests').get();
  assert.equal(row.attempts,5);assert.equal(row.state,'closed');assert.equal(row.verifier,null);
  assert.equal(sql.prepare('SELECT count(*) AS n FROM forum_login_sessions').get().n,0);
});

test('Global quotas include successful, stale and failed sends. Expiry is enforced by SQL',async()=>{
  const {tick,request,verify,sql,sent}=await fixture();
  await tick();
  for(let i=0;i<3;i++) {
    await request();await tick();
    sql.exec('UPDATE forum_login_requests SET created=created-100');
  }
  await request();await tick();assert.equal(sent.length,3);
  for(let i=0;i<5;i++) {
    sql.exec('UPDATE forum_login_requests SET created=created-1000');
    await request();await tick();
  }
  sql.exec('UPDATE forum_login_requests SET created=created-1000');
  await request();await tick();assert.equal(sent.length,8);
  sql.exec('UPDATE forum_login_requests SET created=created-86500');
  const nonce=await request();await tick();assert.equal(sent.length,9);
  assert.equal(sql.prepare('SELECT count(*) AS n FROM forum_login_requests').get().n,1);
  sql.exec('UPDATE forum_login_requests SET created=unixepoch()-600');
  assert.equal((await verify(nonce)).status,401);
});

test('Uncertain mail acceptance is never repeated and never authenticates',async()=>{
  const {env,request,tick,sql,verify}=await fixture();
  await tick();const nonce=await request();
  let n=0,value='';
  env.NOTICE.send=async msg=>{n++;value=msg.text.match(/\b[0-9]{8}\b/)[0];throw Error('private');};
  assert.equal(await tick(),'uncertain');assert.equal(await tick(),'quiet');assert.equal(n,1);
  assert.equal((await verify(nonce,value)).status,401);
  assert.equal(sql.prepare('SELECT verifier FROM forum_login_requests').get().verifier,null);
});

test('Actor permissions track expiry, switch-off and recipient changes inside each operation',async()=>{
  const {request,tick,verify,sql,call,active}=await fixture('mail');
  await tick();const nonce=await request();await tick();
  const token=header(await verify(nonce),mail,3600);
  const actor=await call('list',{},token);
  assert.ok(active(actor));
  sql.exec("UPDATE forum_login SET mode='device'");assert.equal(active(actor),false);
  sql.exec("UPDATE forum_login SET mode='mail',recipient=lower(hex(randomblob(32)))");assert.equal(active(actor),false);
  sql.exec('UPDATE forum_login SET recipient=(SELECT recipient FROM forum_login_sessions)');
  sql.exec('UPDATE forum_login_sessions SET expires=unixepoch()');
  assert.equal(active(actor),false);assert.equal((await call('list',{},token)).status,401);
  await tick();assert.equal(sql.prepare('SELECT count(*) AS n FROM forum_login_sessions').get().n,0);
});

test('A later accepted request invalidates just this browser’s previous challenge',async()=>{
  const {tick,request,verify,sql}=await fixture();
  await tick();
  const first=await request();await tick();
  sql.exec('UPDATE forum_login_requests SET created=created-100');
  const second=await request(email,first);await tick();
  assert.equal(sql.prepare("SELECT count(*) AS n FROM forum_login_requests WHERE state='closed'").get().n,1);
  assert.equal((await verify(first)).status,401);
  assert.equal((await verify(second)).status,200);
});

test('Actual admin API, pilot fallback, challenge, separate cookies, mail-only switch, logout and no replay',async()=>{
  const {onRequest}=await import('../functions/api/forum-admin.js');
  const {forumApi}=await import('../functions/_lib/forum.mjs');
  const {sql,db,legacy,tick,code,sent}=await fixture();
  const origin='https://thetwokings.de';
  assert.equal((await forumApi(new Request(origin+'/api/forum?category=games'),db)).status,200);
  const api=async(body,status,cookies='',overrides={},site=origin)=>{
    const headers={Origin:origin,'Content-Type':'application/json','X-TTK-Review':'1',Cookie:cookies,...overrides};
    const request=new Request(site+'/api/forum-admin',{method:'POST',headers,body:JSON.stringify(body)});
    const response=await onRequest({request,env:{PUBLIC_TRACES_DB:db}});
    assert.equal(response.status,status,body.action+' returned '+response.status);
    assert.match(response.headers.get('Cache-Control'),/no-store/);
    const raw=await response.clone().text();
    assert.ok(!raw.includes(email)&&!raw.includes('recipient')&&!raw.includes('verifier'));
    if(status!==200) assert.ok(!raw.includes('items'));
    return response;
  };
  await tick();
  const ask={action:'mailRequest',email}, list={action:'list'};
  await api(ask,403,'',{Origin:'https://test.invalid'});
  await api(ask,403,'',{'X-TTK-Review':'0'});
  await api(ask,403,'',{'Sec-Fetch-Site':'cross-site'});
  await api(ask,403,'',{},'https://preview.pages.dev');
  await api(ask,403,'',{'Content-Type':'text/plain'});
  const guest=await api(list,401);
  assert.equal((await guest.json()).auth,'pilot');
  const paired=await (await api(list,200,legacy)).json();
  assert.equal(paired.auth,'device');assert.equal(paired.mailPilot,true);
  await api({action:'pair'},401,legacy);
  await tick();assert.equal(sent.length,0);
  const nonce=header(await api(ask,202,legacy),challenge,600);
  await tick();assert.equal(sent.length,1);
  const verify={action:'mailVerify',code:code()};
  await api(verify,401);
  const token=header(await api(verify,200,nonce+'; '+legacy),mail,3600);
  await api(verify,401,nonce);
  const pilot=await (await api(list,200,token+'; '+legacy)).json();
  assert.equal(pilot.auth,'mail');assert.equal(pilot.mailPilot,true);
  assert.ok(pilot.expires>clock());
  sql.exec("UPDATE forum_login SET mode='mail' WHERE id=1 AND mode='pilot' AND recipient IS NOT NULL");
  await api(list,401,legacy);
  const loggedIn=await (await api(list,200,token)).json();
  assert.equal(loggedIn.auth,'mail');assert.equal(loggedIn.mailPilot,undefined);
  await api({action:'pdca'},200,token);
  const end=await api({action:'logout'},200,token);
  assert.equal((await end.json()).auth,'mail');header(end,mail,0);
  await api(list,401,token);
});
