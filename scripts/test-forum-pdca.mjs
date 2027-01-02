import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {onRequest} from '../functions/api/forum-admin.js';
import {forumApi} from '../functions/_lib/forum.mjs';
import {POLICY,digest,fingerprint} from '../functions/_lib/forum-hints.mjs';
import {dashboard,advance} from '../functions/_lib/forum-pdca.mjs';

const migration=name=>readFileSync(new URL('../workers/forum-moderation/'+name+'.sql',import.meta.url),'utf8');
const origin='https://thetwokings.de';
const now=()=>Math.floor(Date.now()/1000);
const day=86400;

// SQLite emulates D1's sequential execution, rollback and per-statement metadata.
async function install(ready=true) {
  const sql=new DatabaseSync(':memory:');
  const db={
    prepare(query) {
      function bind(...args) {
        const stmt=()=>sql.prepare(query);
        return {bind,first:()=>stmt().get(...args),
          all:()=>({success:true,results:stmt().all(...args)}),
          run:()=>{
            db.before?.(query);
            return {success:true,meta:stmt().run(...args)};
          },
          execute:()=>stmt().columns().length ? bind(...args).all() : bind(...args).run()};
      }
      return bind();
    },
    batch(stmts) {
      sql.exec('BEGIN');
      try {
        const result=stmts.map(stmt=>stmt.execute());
        sql.exec('COMMIT');
        return result;
      } catch(error) {
        sql.exec('ROLLBACK');
        throw error;
      }
    }
  };
  assert.equal((await forumApi(new Request(origin+'/api/forum?category=games'),db)).status,200);
  sql.exec('CREATE TABLE forum_devices(fingerprint TEXT PRIMARY KEY, expires_at INTEGER)');
  const key='1'.repeat(64),fp=await digest(key);
  sql.prepare('INSERT INTO forum_devices VALUES(?,unixepoch()+5000)').run(fp);
  if(ready) {
    sql.exec(migration('schema'));
    sql.exec(migration('runtime'));
    sql.exec("UPDATE forum_review_runtime SET state='shadow',de='safe',en='safe',zh='safe',tested_at=unixepoch()-50,started_at=unixepoch()-40");
    sql.exec(migration('pdca'));
    sql.exec(migration('pdca'));
    sql.prepare("UPDATE forum_pdca_cycles SET updated=? WHERE category='*'").run(now()-50*day);
  }
  const headers={Origin:origin,'Content-Type':'application/json','X-TTK-Review':'1',Cookie:'__Host-ttk-review='+key};
  const env={PUBLIC_TRACES_DB:db,FORUM_AI:{run(){throw Error('No AI for admin queries');}}};
  async function call(body,status=200,extra={},site=origin) {
    const response=await onRequest({request:new Request(site+'/api/forum-admin',{
      method:'POST',headers:{...headers,...extra},body:JSON.stringify(body)}),env});
    assert.equal(response.status,status,body.action+' returned '+response.status);
    assert.match(response.headers.get('Cache-Control'),/no-store/);
    const data=await response.json();
    assert.doesNotMatch(JSON.stringify(data),/private-text|secret-nick|@example|fingerprint|public_id|request_key|ttk-games/);
    if(status!==200) assert.ok(!data.boards);
    return data;
  }
  const show=()=>call({action:'pdca'});
  const board=async(category='games')=>(await show()).boards.find(b=>b.category===category);
  const step=(revision,goal,status=200,category='games')=>call({action:'pdcaUpdate',category,revision,goal},status);
  async function post({category='games',date=now()-60,verdict,live=false,nick='',policy=POLICY,
      version='shadow-v1',automatic=0,stale=false,photo=false}={}) {
    const id=crypto.randomUUID(),thread='ttk-'+category;
    sql.prepare('INSERT INTO forum_posts VALUES(?,?,?,?,?,?,?,?,1,?,?)')
      .run(crypto.randomUUID(),id,category,thread,'','private-text',nick,'de',date,live?now():null);
    if(verdict) {
      sql.prepare('INSERT INTO forum_review_choices VALUES(?,?,?)').run(id,version,date);
      const mark=await fingerprint({...sql.prepare('SELECT * FROM forum_posts WHERE public_id=?').get(id),photo:false});
      sql.prepare('INSERT INTO forum_review_hints VALUES(?,?,?,?,?,?,?,0,?)')
        .run(id,version,policy,stale?'a'.repeat(64):mark,date,verdict,'ok',automatic);
    }
    if(photo) sql.prepare("INSERT INTO forum_photos VALUES(?,'synthetic',1)").run(id);
    return id;
  }
  return {db,sql,fp,call,show,board,step,post};
}

test('Both actions require a same-origin authorized admin and no-store',async()=>{
  const {call,sql,show}=await install();
  for(const action of ['pdca','pdcaUpdate']) {
    const data={action,category:'games',revision:0,goal:'safety'};
    await call(data,401,{Cookie:''});
    await call(data,403,{Origin:'https://other.invalid'});
    await call(data,403,{'X-TTK-Review':''});
    await call(data,403,{},'https://preview.pages.dev');
  }
  const data=await show();
  assert.equal(data.available,true);
  assert.equal(data.boards.length,9);
  assert.equal(data.offer,'shadow-v1');assert.equal(data.hints,true);
  assert.equal(data.since,(Math.floor(data.now/day)-29)*day);
  assert.ok(data.boards.every(b=>b.cycle.revision===0&&b.arrivals===0));
  sql.exec('DELETE FROM forum_devices');
  await call({action:'pdca'},401);
});

test('Pending counts still work before migration and manual decisions are never disabled',async()=>{
  const {call,post,board,step,show}=await install(false);
  const id=await post({nick:'secret-nick'});
  assert.equal((await show()).available,false);
  assert.equal((await board()).pending,1);
  assert.equal((await board()).arrivals,null);
  await step(0,'safety',503);
  await call({action:'approve',id});
  assert.equal((await board()).pending,0);
});

test('One aggregate per successful manual decision including later withdrawals and mixed dates',async()=>{
  const {post,call,board,show,sql}=await install();
  const id=await post({date:now()-day*3,verdict:'safe'});
  await call({action:'approve',id});
  await call({action:'approve',id},409);
  await call({action:'remove',id});
  await call({action:'remove',id},409);
  await call({action:'reject',id:await post({verdict:'safe'})});
  await call({action:'approve',id:await post({verdict:'review'})});
  await call({action:'reject',id:await post({verdict:'hold'})});
  await call({action:'approve',id:await post({verdict:'failed'})});
  await post({category:'music'});
  const row=await board();
  assert.equal(row.pending,0);assert.equal(row.arrivals,5);
  assert.equal(row.approved,3);assert.equal(row.rejected,2);
  assert.equal(row.safeApproved,1);assert.equal(row.safeRejected,1);
  assert.equal(row.cautiousApproved,1);assert.equal(row.cautiousRejected,1);
  assert.equal(row.failed,1);
  assert.equal((await board('music')).pending,1);
  assert.equal((await board('music')).arrivals,1);
  assert.equal((await show()).boards.length,9);
  const snapshot=JSON.stringify(sql.prepare('SELECT * FROM forum_pdca_daily').all());
  assert.ok(!snapshot.includes(id));
  assert.doesNotMatch(snapshot,/private-text|secret-nick/);
  assert.equal(sql.prepare("SELECT count(*) AS n FROM forum_pdca_daily WHERE metric='removed'").get().n,2);
});

test('Mismatched or unavailable model evidence never counts as a comparison',async()=>{
  const {post,call,board,sql}=await install();
  for(const patch of [{verdict:'manual'},{verdict:'started'},{stale:true},{nick:'secret-nick'},
    {policy:'old'},{version:'auto-v1'},{automatic:1},{photo:true}])
    await call({action:'reject',id:await post({verdict:'safe',...patch})});
  const withdrawn=await post({verdict:'safe'});
  sql.prepare('DELETE FROM forum_review_choices WHERE post_id=?').run(withdrawn);
  await call({action:'reject',id:withdrawn});
  const row=await board();
  assert.equal(row.rejected,9);
  assert.equal(row.safeRejected+row.cautiousRejected+row.failed,0);
});

test('UTC retention, activation boundary, expiry and legacy queue',async()=>{
  const {post,call,sql,board,show}=await install();
  const first=(Math.floor(now()/day)-29)*day;
  await post({date:first-1});
  await post({date:first});
  await post({date:now()-day*31});
  const expired=await post({date:now()-day*32});
  await call({action:'reject',id:expired},409);
  sql.prepare("INSERT INTO forum_pdca_daily VALUES(?,'games','approved',5)").run(first/day-1);
  assert.equal((await board()).pending,2);
  assert.equal((await board()).arrivals,1);
  assert.equal((await board()).approved,0);
  assert.equal(sql.prepare('SELECT count(*) AS n FROM forum_pdca_daily').get().n,0);
  const start=now()-20;
  sql.prepare("UPDATE forum_pdca_cycles SET updated=? WHERE category='*'").run(start);
  assert.equal((await show()).since,start);
  assert.equal((await board()).arrivals,0);
  const legacy=await post({date:now()-200});
  await call({action:'reject',id:legacy});
  assert.equal((await board()).arrivals,0);assert.equal((await board()).rejected,1);
});

test('Fixed goals, isolated cycles, optimistic concurrency and revision carry-over',async()=>{
  const {call,step,board,post}=await install();
  await post();
  await step(0,'other',400);await step(0,null,400);await step(0,'safety',400,'__proto__');
  await step(-1,'safety',400);await step(0.5,'safety',400);await step('0','safety',400);
  await step(2,'safety',409);
  await call({action:'pdcaUpdate',category:'games',revision:0,goal:'safety',text:'free'},400);
  await step(0,'safety');await step(0,'coverage',409);
  assert.equal((await board()).cycle.step,'do');
  await step(1,'caution',409);await step(1);
  assert.equal((await board()).cycle.step,'check');
  assert.equal((await board('music')).cycle.revision,0);
  await step(2);assert.equal((await board()).cycle.step,'act');
  await step(3);assert.equal((await board()).cycle.step,'plan');
  assert.equal((await board()).cycle.goal,null);
  await step(4,'reliability');assert.equal((await board()).cycle.revision,5);
  assert.equal((await board()).cycle.goal,'reliability');
  assert.equal((await board()).pending,1);
});

test('Session expiry inside the update or dashboard batch cannot write or reveal counts',async()=>{
  const {db,sql,step,fp}=await install();
  db.before=query=>{if(query.startsWith('INSERT INTO forum_pdca_cycles'))sql.exec('DELETE FROM forum_devices');};
  await step(0,'safety',409);
  assert.equal(sql.prepare("SELECT count(*) AS n FROM forum_pdca_cycles WHERE category='games'").get().n,0);
  sql.exec('CREATE TABLE forum_access_logout(id INTEGER PRIMARY KEY,blocked_through INTEGER)');
  const actor={access:true,permitted:'(unixepoch()<? AND NOT EXISTS (SELECT 1 FROM forum_access_logout WHERE id=1 AND blocked_through>=?))',
    bindings:[now()+1000,now()-2]};
  assert.equal((await advance(db,actor,{category:'games',revision:0,goal:'coverage'}))[0],200);
  db.before=query=>{if(query.startsWith('DELETE FROM forum_pdca_daily'))
    sql.exec('INSERT OR REPLACE INTO forum_access_logout VALUES(1,unixepoch()+30)');};
  assert.equal((await dashboard(db,actor,{}))[0],401);
  assert.equal((await dashboard(db,{permitted:'EXISTS(SELECT 1 FROM forum_devices WHERE fingerprint=?)',bindings:[fp]},{}))[0],401);
});

test('A counter outage after commit never resubmits the moderation decision',async()=>{
  const {db,post,call,sql}=await install();
  const id=await post({verdict:'safe'});
  db.before=query=>{if(query.startsWith('INSERT INTO forum_pdca_daily')) throw Error('unavailable');};
  await call({action:'approve',id});
  await call({action:'approve',id},409);
  assert.ok(sql.prepare('SELECT published_at FROM forum_posts WHERE public_id=?').get(id).published_at);
  assert.equal(sql.prepare('SELECT count(*) AS n FROM forum_pdca_daily').get().n,0);
});
