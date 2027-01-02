'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const S=require('./balance.js');
const kinds=Object.keys(S.animals);

function ride(kind,difficulty,play,{route='coast',practice=false,hz=60,seconds=55}={}){
  const m=S.make(kind,0,[],55,{difficulty,route,practice});
  for(let i=0;i<hz*seconds&&m.status==='run';i++){
    const [x,y,drive]=play(m);
    S.step(m,x,1/hz,y,drive);
  }
  return m;
}

test('First ride absorbs bumps, protects gear and starts with seven calm seconds',()=>{
  for(const kind of kinds)for(const route of ['coast','ridge'])for(const held of [-1,0,1]){
    const m=ride(kind,'easy',r=>{
      if(r.elapsed<7){
        assert.equal(Math.abs(r.wind),0);
        assert.equal(r.challenge,null);
      }
      assert(!r.hanging&&!r.flight);
      return [held,held,Math.abs(held)];
    },{route});
    assert.equal(m.status,'won');
    assert.equal(m.hearts,3);
    assert.deepEqual(m.kit,{loose:false,dirty:false,lost:false});
    assert.equal(m.autoCushions,route==='coast'?7:10);
    if(!held)assert(m.elapsed>=30);
  }
});

test('Easy rewards balancing even with half a second of input delay',()=>{
  for(const kind of kinds){
    const idle=ride(kind,'easy',()=>[0,0,0]);
    const delay=Array(30).fill(0);
    const active=ride(kind,'easy',m=>{
      delay.push(Math.abs(m.wind)>.38?-Math.sign(m.wind):0);
      return [delay.shift(),0,0];
    });
    assert(active.marks.every(mark=>mark>=.6));
    assert(idle.marks.some(mark=>mark<.6));
    assert(idle.marks[0]>=.6);
  }
});

test('Throttle and suspension remain independent, including a late release on a safe root',()=>{
  const run=(pitch,throttle,seconds=.8)=>ride('triceratops','adventure',
    m=>[-m.wind,pitch,throttle],{seconds});
  const upright=run(1,0),seated=run(0,0),fast=run(0,1),walk=run(0,-1);
  assert.equal(upright.time,seated.time);
  assert(upright.stand>.9&&seated.stand===0);
  assert(walk.time<seated.time&&seated.time<fast.time);
  assert(fast.stand===0&&walk.pitch===0);
  const late=run(1,0,3);
  assert.equal(late.status,'run');
  assert.equal(late.flight,null);
  assert(late.bump>0);
  assert.equal(late.cushions,0);
  assert.equal(S.make('trex',0,[],55,{difficulty:'unknown'}).difficulty,'adventure');
});

test('Wild requires correct jumps, but all trails and mounts accept a 300 ms reaction time',()=>{
  for(const kind of kinds){
    const m=ride(kind,'wild',r=>[-r.wind,0,0]);
    assert.equal(m.status,'fail');
    assert(m.miss);
    for(const route of ['coast','ridge'])for(const difficulty of ['easy','adventure','wild']){
      const hz=30,delay=Array(9).fill([0,0,0]);
      const result=ride(kind,difficulty,r=>{
        const g=r.ground,rise=g.next<133&&(!g.eventId||g.eventId!==r.obstacle);
        delay.push([-r.wind,r.challenge?-1:rise?1:0,0]);
        return delay.shift();
      },{route,hz});
      assert.equal(result.status,'won');
      assert(result.cushions>0);
      assert.equal(result.cushions+result.autoCushions,route==='coast'?7:10);
      assert.equal(result.lands,0);
    }
  }
});

test('Easy flight school still requires steering, but the saddle catches a delayed return',()=>{
  for(const kind of kinds)for(const hz of [15,60,120]){
    const options={practice:true,hz,seconds:9};
    const failed=ride(kind,'easy',()=>[0,-1,0],options);
    assert.equal(failed.status,'fail');
    assert.deepEqual(failed.kit,{loose:false,dirty:false,lost:false});
    let frames=0;
    const landed=ride(kind,'easy',m=>{
      if(m.flight)frames++;
      return [frames>hz ? .7 : 0,0,0];
    },options);
    assert.equal(landed.status,'won');
    assert.equal(landed.lands,1);
    assert(frames/hz>2.6);
  }
});
