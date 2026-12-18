'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const Acrobat=require('./acrobat.js');

test('Throw, landing, helmet contact and bounce for all three mounts in both directions',()=>{
  for(const kind of ['triceratops','raptor','trex'])for(const side of [-1,1])for(const energy of [0,.5,1]){
    const rig=Acrobat.make({kind,side,lean:side,wind:side,phase:energy*5,energy,lift:42*energy});
    let hits=0,landings=0;
    for(let i=0;i<456;i++){
      const before=rig.hit,landed=rig.landed;
      Acrobat.step(rig,1/120);
      if(!landed&&rig.landed)landings++;
      if(!before&&rig.hit){
        hits++;
        assert.ok(rig.landed);
        const head=rig.p[2];
        assert.ok(Math.abs(head.x-rig.nut.x)<9);
        assert.equal(head.y-rig.nut.y,41);
        assert.ok(rig.nut.vy<0);
      }
      for(const b of rig.p)assert.ok(b.x>0&&b.x<720&&b.y>0&&b.y<=350-b.r+.001);
      const [hip,chest]=rig.p;
      assert.ok(Math.abs(Math.hypot(hip.x-chest.x,hip.y-chest.y)-43)<6);
    }
    assert.equal(hits,1);
    assert.equal(landings,1);
    assert.equal(rig.time,3.8);
    assert.ok(rig.p[0].x>460&&rig.p[0].x<590);
    assert.ok(rig.p[2].x>390&&rig.p[2].x<650);
    assert.ok(rig.nut.y>330);
  }
});

test('Slow motion, dropped frames and replay URLs reproduce the same stunt',()=>{
  const seed={kind:'raptor',lean:-.7,side:-1,wind:.42,phase:8.13,energy:.72,lift:34};
  const replay=(s,n)=>{
    const rig=Acrobat.make(s);
    for(let j=0;j<n;j++)Acrobat.step(rig,3.8/n);
    return [rig.ticks,rig.p,rig.focus,rig.impact,rig.contact,rig.nut];
  };
  const expected=replay(seed,228);
  for(const n of [76,114,456,912])assert.deepEqual(replay(JSON.parse(JSON.stringify(seed)),n),expected);
  assert.notDeepEqual(replay({...seed,energy:.1},228),expected);
  assert.notDeepEqual(replay({...seed,side:1},228),expected);
});
