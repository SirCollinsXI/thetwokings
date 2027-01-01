'use strict';
// Node 22.14+, no server, credentials or public leaderboard writes.
const assert = require('node:assert/strict');
const {DatabaseSync} = require('node:sqlite');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const read = name => readFileSync(path.join(__dirname, name), 'utf8');

// Exercise the real statements, including the conditional upsert, in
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

// Run the actual game physics with rendering and audio stubbed out. Exercises
// both legs, the initial wait, brake / coast / gas, a skid and a missed turn.
// Only controls enter the server. Expected times come from the game clock.
const {runInNewContext} = require('node:vm');
const game = read('Franken.html');
const extract = pattern => {
  const match = pattern.exec(game);
  assert.ok(match, 'Missing game code ' + pattern);
  return match[0];
};
const fixture = runInNewContext(`
  const r=Math.round,clamp=(n,x,y)=>Math.min(y,Math.max(x,n));
  ${extract(/^const step=1\/120;/m)}
  ${extract(/^const track=.*;$/m)}
  ${extract(/^const cornerSpeed=.*;$/m)}
  ${extract(/^function rideTarget\(\)\{[\s\S]*?^\}/m)}
  ${extract(/^function rideStep\(dt\)\{[\s\S]*?^\}/m)}
  const keys=new Set(), held=k=>keys.has(k), vfrLeague={record(){}};
  const noop=()=>{},put=noop,rideTip=noop,motorMix=noop,sound=noop,syncUI=noop;
  let tourScene, curve, clean, meters, roll, flash, local, rideV, vfrMotion, good, lastMissFast, finished;
  function parkRide(skipped){finished=skipped===false}
  function race(mode){
    tourScene=1;curve=clean=meters=roll=flash=local=rideV=0;finished=false;
    vfrMotion={lateral:0,tilt:0,throttle:0,entry:0,leanTime:0,entered:false,gears:1,gearPulse:0,
      elapsed:0,blocked:false,skidding:0,started:false,braking:false,skipped:false,exit:0,splitTicks:[]};
    const runs=[], path=[[0,0,0]];
    keys.clear();
    for(let i=0;i<60;i++)rideStep(step);
    if(vfrMotion.elapsed!==0)throw Error('idle time counted');
    for(let n=0;n<15000&&!finished;n++){
      keys.clear();
      const cue=rideTarget();
      let dir=0,pedal='gas';
      if(mode==='gas'||mode==='brake'){
        if(cue.distance<135)dir=cue.dir;
        if(mode==='brake'&&cue.distance<=(158*158-(cue.limit-5)**2)/262)pedal='brake';
      }else if(mode!=='recover'||n>=1900){
        if(cue.distance<=cue.lift){dir=cue.dir;pedal=vfrMotion.blocked?'gas':'coast'}
      }
      keys.add(pedal);
      if(dir)keys.add(dir===1?'right':'left');
      const code=dir+1+(pedal==='gas'?3:pedal==='brake'?6:0);
      if(runs.at(-1)?.[0]===code)runs.at(-1)[1]++;
      else runs.push([code,1]);
      rideStep(step);
      path.push([(tourScene-1)*leg+meters, vfrMotion.lateral, vfrMotion.tilt]);
    }
    if(!finished)throw Error('unfinished '+mode);
    return {tape:runs.map(([c,n])=>c+n.toString(36)).join('.'),
            steps:vfrMotion.elapsed,clean,at:vfrMotion.splitTicks,path};
  }
  race
`);
const cleanRide = structuredClone(fixture('coast'));
const slowRide = structuredClone(fixture('recover'));
const skid = structuredClone(fixture('gas'));
const lateBrake = structuredClone(fixture('brake'));
function delayed(n) {
  // Extend the verified stop at the first missed turn by exactly n ticks.
  const [first, ...rest] = slowRide.tape.split('.');
  assert.equal(first, '4'+(1900).toString(36));
  return ['4'+(1900+n).toString(36), ...rest].join('.');
}

const mainKey = crypto.randomUUID();
const alias = 'Amber Manta';
const data = (key = mainKey, tape = cleanRide.tape) => ({key, alias, consent:true, tape});
async function validatePass(send,post,remove,empty){
  const {createRide,pack,replayPass,encode,maxSteps,earned,gold}=await import('./vfr-core.js');
  const straight=createRide(),m=straight.m;
  straight.reset('straight');
  const gas=pack(0,1,0),brake=pack(0,-1,0),down=pack(0,0,2);
  straight.tick(down);
  assert.ok(m.neutral);
  for(let i=0;i<300;i++)straight.tick(pack(0,1,1));
  assert.ok(m.rpm>11490&&m.rpm<=11500);
  assert.equal(m.v,0);
  straight.tick(down);
  assert.ok(!m.neutral&&m.gear===1);
  straight.reset('straight');
  for(let i=0;i<60;i++)straight.tick(pack(.6,0,0));
  assert.equal(m.elapsed,0);
  const gears=new Set();let wheelie=false,stoppie=false,blip=false;
  for(let i=0;i<4400;i++){
    straight.tick(gas);gears.add(m.gear);
    wheelie||=m.pitch>.45;
    assert.ok(m.rpm<=11500);
  }
  assert.equal(m.gears,63);assert.equal(gears.size,6);assert.ok(wheelie);
  assert.equal(m.peak,225);
  assert.ok(m.time200>m.time100&&m.time100>0);
  straight.tick(down);assert.equal(m.gear,6,'unsafe downshift');
  for(let i=0;i<840;i++){
    straight.tick(brake);stoppie||=m.pitch<-.45;blip||=m.blip>0;
  }
  assert.ok(stoppie&&blip&&m.v<1);

  const simulate=(target,course='tour')=>{
    const {m,tick,reset}=createRide();reset(course);
    const input=[],path=[];let wet=false;
    while(!m.finished&&input.length<maxSteps){
      const n=m.curve,turn=n%2?1:-1;
      const q=m.distance-([965,1570,1990,4595,5790,6610][n]||9000),k=[182,175,166,224,220,222][n];
      const p=m.v<target-3?1:m.v>target+3?-1:.3;
      const lean=turn*(Math.abs(q)<k?.5*(1+Math.cos(Math.PI*q/k)):0)*(m.v/m.limit)**2*.67/m.grip;
      const word=target?pack(lean-(m.lateral-6)*.034-m.dx*.003,p,0):gas;
      input.push(word);tick(word);
      wet||=m.rain>.9&&m.grip<.9;
      assert.ok(m.v>0,'unintended hard stop');
      path.push([m.distance,m.lateral,m.tilt]);
    }
    assert.ok(m.finished&&wet);
    const tape=encode(input,input.length);
    return {m,path,tape}
  };
  const full=simulate(0),best=simulate(133),test=simulate(100,'practice');
  assert.equal(best.m.clean,6);assert.equal(best.m.hits,0);assert.ok(best.m.elapsed<full.m.elapsed);
  assert.equal(replayPass(test.tape),null);
  const replay=replayPass(best.tape,(i,z,x,lean)=>{
    if(i)assert.deepEqual([z,x,lean],best.path[i-1])
  });
  assert.deepEqual(replay,{steps:best.m.elapsed,clean:6,at:best.m.splitTicks});
  // Exact trophy mask, positive and negative boundaries including both
  // public and personal ghosts and finish-only anti-farming conditions.
  const results=earned(best.m,'tour',null,null,false);
  assert.equal(results&(1|4|8|16|32|128),1|4|8|16|32|128);
  assert.equal(earned(full.m,'tour')&(8|32|64|128),0);
  assert.ok(earned({...best.m,gears:63},'straight')&2);
  assert.equal(earned({...best.m,gears:0,maxTilt:20},'straight'),0);
  assert.equal(earned({...best.m,hits:1,wetError:true,clean:5,elapsed:gold+1},'tour')&(8|16|32|128),0);
  assert.equal(earned({...best.m,elapsed:gold},'tour')&128,128);
  assert.equal(earned({...best.m,finished:false},'tour'),0);
  const pb={steps:best.m.elapsed+100},ghost={finish:best.m.elapsed+3,alias:'Gold Tiger'};
  assert.ok(earned(best.m,'tour',ghost,pb,false)&64);
  assert.equal(earned(best.m,'tour',ghost,{steps:ghost.finish},true)&64,0);
  delete ghost.alias;
  assert.ok(earned(best.m,'tour',ghost,pb,true)&64);
  assert.equal(earned(best.m,'tour',ghost,pb,false)&64,0);
  const archive=data(mainKey,cleanRide.tape);
  const valid=data(mainKey,best.tape),v3={board:'3'};
  await post(archive);
  const classic=createRide(false),old=[];
  while(!classic.m.finished&&old.length<maxSteps){classic.tick(gas);old.push(gas)}
  assert.equal(old.length,17061);
  const earlier=data(mainKey,encode(old,old.length));
  assert.equal((await post(earlier,{board:'2'})).status,'saved');
  await post(earlier,{board:'3',status:422});
  assert.equal((await send({board:'2',key:mainKey})).me.steps,old.length);
  await remove(mainKey,{board:'2'});
  assert.deepEqual(await send(v3),empty);
  await post(archive,{...v3,status:422});
  await post(valid,{status:422});
  for(const tape of [null,{},'A'.repeat(57601),best.tape+'AAAA',best.tape.slice(4),'#'+best.tape.slice(1),
    best.tape.slice(0,-4),test.tape,'////'+best.tape.slice(4)])
    await post({...valid,tape},{...v3,status:422});
  assert.equal((await post(data(mainKey,full.tape),v3)).status,'saved');
  assert.equal((await post(valid,v3)).status,'saved');
  const row=(await send({...v3,key:mainKey})).me;
  assert.equal(row.clean,6);assert.equal(row.steps,best.m.elapsed);
  assert.equal((await send({...v3,ghost:row.id})).tape,best.tape);
  await send({ghost:row.id,status:404});
  await remove(mainKey,v3);
  assert.deepEqual(await send(v3),empty);
  assert.equal((await send({key:mainKey})).me.steps,cleanRide.steps);
  await remove(mainKey);
  console.log('PASS VFR pass v3, 6 gears, braking, traction, ghosts, 6 clean bends, v1/v2/v3 isolation, validation, deletion',full.m.elapsed,best.m.elapsed);
}

async function run() {
  const {serveVfrRanking,replayVFR} = await import('../../functions/api/gezeitenbruch-vfr.js');
  assert.ok(game.includes(replayVFR.toString()),'Client and server must use identical replay code');
  assert.equal(cleanRide.clean,6);
  assert.equal(lateBrake.clean,6);
  assert.equal(skid.clean,0);
  assert.equal(slowRide.clean,5);
  assert.ok(lateBrake.steps<cleanRide.steps && cleanRide.steps<skid.steps);
  for (const {tape,path,...expected} of [cleanRide, slowRide, skid, lateBrake]) {
    assert.deepEqual(replayVFR(tape),expected);
    // Compare the entire ghost trajectory against the player's actual ride.
    let samples=0;
    replayVFR(tape,(i,z,x,tilt)=>{
      assert.equal(i,samples++);
      assert.deepEqual([z,x,tilt],path[i]);
    });
    assert.equal(samples,expected.steps+1);
  }

  const live = 'https://thetwokings.de';
  const preview = 'https://preview.example';
  let time = Date.UTC(2026,11,26);
  async function send({method='GET', value, key, site=live, ghost,
    board='1',extra='', origin=site, status=200, binding=db, override={}} = {}) {
    const url = site + '/api/gezeitenbruch-vfr?v='+board + (ghost ? '&ghost='+ghost : '') + extra;
    const headers = {origin,'content-type':'application/json',...override};
    if (key) headers['X-GB-Key'] = key;
    const request = new Request(url, {method,headers,body:JSON.stringify(value)});
    const response = await serveVfrRanking(request, binding, time);
    const result = await response.json();
    assert.equal(response.status,status,method+' '+url+' '+result.error);
    assert.ok(response.headers.get('cache-control').includes('no-store'));
    assert.equal(response.headers.get('cross-origin-resource-policy'),'same-origin');
    assert.ok(!JSON.stringify(result).includes(mainKey));
    return result;
  }
  const post = (value,opts) => send({method:'POST',value,...opts});
  const remove = (key,opts) => send({method:'DELETE',value:{key},...opts});
  const empty = {rows:[],me:null,next:null,total:0};
  assert.deepEqual(await send(),empty);
  await validatePass(send,post,remove,empty);
  await send({binding:null,status:503});
  await send({method:'PUT',status:405});
  await send({extra:'&v=1',status:400});
  await send({extra:'&key=private',status:400});
  await send({extra:'&ghost=',status:400});
  await send({ghost:'dlh-cycle-1',status:400});
  await send({key:'invalid',status:400});
  await send({origin:preview,status:403});
  await post(data(),{origin:preview,status:403});
  await remove(mainKey,{origin:preview,status:403});
  await post(data(),{override:{'sec-fetch-site':'cross-site'},status:403});
  await post(data(),{override:{'content-type':'text/plain'},status:415});
  await post(data(),{ghost:mainKey,status:400});
  await remove(mainKey,{ghost:mainKey,status:400});
  for(const bad of [{steps:1},{clean:6},{alias:'DLH'},{alias:'not a preset'},{kind:'ai'},
                    {key:'invalid'},{consent:false},{consent:1},{tape:undefined}])
    await post({...data(),...bad},{status:400});
  await post({...data(),tape:'a'.repeat(70000)},{status:400});
  await post(data(),{override:{'content-length':'70000'},status:413});
  const valid = cleanRide.tape;
  for (const tape of [null, 123, [valid], {}, '', '4', '4zzzz','4zzz','4-9','41.','4a..51','41.91',
      '4a.61.41','41.4a','41.1A','41.101','4zzz.11','41.1a\n','41.1z#','1z.'+valid,
      '41.'+valid, valid+'.11', valid.slice(0,valid.lastIndexOf('.')), delayed(21601-slowRide.steps),
      '41.11.'.repeat(11000)]) {
    await post({...data(),tape},{status:422});
  }
  assert.deepEqual(await send(),empty);

  // Only a faster ride can change the published ID, replay or alias.
  assert.equal((await post(data(mainKey,slowRide.tape))).status,'saved');
  const old = (await send({key:mainKey})).me;
  assert.equal(old.clean,5);
  assert.equal((await post({...data(),alias:'SirCollins'})).status,'saved');
  assert.equal((await post(data())).status,'unchanged');
  assert.equal((await post(data(mainKey,skid.tape))).status,'unchanged');
  await send({ghost:old.id,status:404});
  const updated = (await send({key:mainKey})).me;
  assert.equal(updated.alias,'SirCollins');
  assert.equal(updated.steps,cleanRide.steps);
  assert.equal(updated.clean,6);
  assert.deepEqual(Object.keys(updated).sort(),['alias','clean','id','rank','steps']);
  assert.equal((await send({site:'https://www.thetwokings.de'})).total,1);
  assert.deepEqual(await send({site:preview}),empty);
  const longest = data(mainKey,delayed(21600-slowRide.steps));
  await post(longest,{site:preview});
  const previewEntry = (await send({site:preview,key:mainKey})).me;
  assert.equal(previewEntry.steps,21600);
  assert.equal((await send({site:preview,ghost:previewEntry.id})).tape,longest.tape);
  await send({ghost:previewEntry.id,status:404});
  assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM gb_vfr_v1 WHERE owner=?').get(mainKey).n,0);
  await remove(mainKey,{site:preview});
  assert.deepEqual(await send({site:preview}),empty);
  assert.equal((await send()).total,1);

  // Equal times share a rank. The last player's nearest faster ghost lies
  // outside the visible twenty. The server rechecks access with every GET.
  const keys = [mainKey];
  for (let i=1;i<24;i++) {
    time += 15000;
    keys.push(crypto.randomUUID());
    await post(data(keys[i],i===1 ? valid : delayed(i)));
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
    assert.deepEqual(Object.keys(ghost).sort(),['alias','clean','id','steps','tape']);
    assert.equal(replayVFR(ghost.tape).steps,row.steps);
  }
  await send({ghost:pub.rows[5].id,status:404});
  const last = await send({key:keys[23]});
  assert.equal(last.me.rank,24);
  assert.equal(last.next.rank,23);
  assert.equal(last.next.steps,last.me.steps-1);
  const target = last.next.id;
  await send({ghost:target,status:404});
  await send({ghost:target,key:keys[21],status:404});
  assert.equal((await send({ghost:target,key:keys[23]})).tape,delayed(22));
  await remove(keys[22]);
  await send({ghost:target,key:keys[23],status:404});
  await remove(mainKey);
  assert.equal((await send({key:mainKey})).me,null);
  assert.equal((await send()).total,22);

  time += 90*86400000;
  assert.deepEqual(await send(),empty);
  assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM gb_vfr_v1').get().n,0);
  for (let i=0;i<20;i++) await post(data(crypto.randomUUID()));
  await post(data(),{status:429});
  assert.equal((await send()).total,20);
  time += 61000;
  assert.equal((await post(data())).status,'saved');
  sqlite.close();
  console.log('PASS VFR board, game replay parity (coast / brake / skid / stop), malformed tapes, 24 profiles, ties, ghosts, isolation, removal, quota, expiry');
}
run().catch(error => {console.error(error);process.exitCode=1});
