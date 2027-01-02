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

test('Coastal stunts and missed landings stay on screen and settle before the gag',()=>{
  const actions=new Set();
  for(const kind of ['triceratops','raptor','trex'])for(const side of [-1,1]){
    for(const style of ['coconut','fish','gull'])for(const miss of [true,false]){
      const seed={kind,style,miss,side,offset:110*side,mud:style==='coconut',
        lean:side,wind:side,phase:3.71,lift:miss?42:-11,energy:kind==='triceratops' ? .23 : .87};
      const r=Acrobat.make(seed);
      if(miss){
        assert(Math.abs(r.p[0].x-(289+seed.offset))<4);
        assert(Math.abs(r.p[0].y-(220-seed.lift))<4);
      }
      actions.add(r.action);
      for(let i=0;i<456;i++){
        Acrobat.step(r,1/120);
        for(const p of r.p){
          assert(p.x>0&&p.x<720&&p.y>0&&p.y<=350-p.r+.001);
        }
        const [a,b]=r.p;
        assert(Math.abs(Math.hypot(a.x-b.x,a.y-b.y)-43)<4);
        if(r.hit)assert(r.landed&&r.time>=r.contact);
      }
      assert(r.hit&&r.contact>=2.36&&r.contact<=2.45);
      assert(r.landed&&r.impact<r.contact);
      const replay=Acrobat.make(seed);
      for(let i=0;i<76;i++)Acrobat.step(replay,.05);
      assert.deepEqual(replay.p,r.p);
    }
  }
  assert.deepEqual(actions,new Set(['miss','flip','tail','roll','bog']));
});

test('Stage draws every punchline with balanced transforms and finite coordinates',()=>{
  let depth=0;
  const finite=(...numbers)=>{assert(numbers.every(Number.isFinite));};
  const c={save(){depth++;},restore(){assert(--depth>=0);},
    translate:finite,scale:finite,rotate:finite,ellipse:finite,moveTo:finite,
    lineTo:finite,beginPath(){},closePath(){},fill(){},stroke(){}};
  for(const style of ['coconut','fish','gull']){
    const r=Acrobat.make({kind:'raptor',side:-1,style,mud:style==='coconut'});
    for(let i=0;i<76;i++){
      Acrobat.step(r,.05);
      for(const reduce of [false,true]){
        Acrobat.back(c,r);Acrobat.draw(c,r,reduce);
        assert.equal(depth,0);
      }
    }
  }
});
