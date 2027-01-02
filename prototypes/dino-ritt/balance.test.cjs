'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const Saddle=require('./balance.js');
for(const kind of Object.keys(Saddle.animals)){
  function run(fps,play,m=Saddle.make(kind)) {
    for(let i=0;i<fps*35&&m.status==='run';i++)Saddle.step(m,play(m),1/fps);
    return m;
  }
  test(kind+' · reacting to each gust wins, inactivity loses, restart at waypoint works',()=>{
    for(const fps of [20,30,60,120]){
      const still=run(fps,()=>0);
      assert.equal(still.status,'fail');
      const m=run(fps,s=>-s.wind);
      assert.equal(m.status,'won');
      assert.equal(m.hearts,3);
      assert.equal(m.marks.length,3);
      assert(m.marks.every(x=>x>=.6));
      const saved=Saddle.make(kind,still.zone,still.marks);
      assert.equal(run(fps,s=>-s.wind,saved).status,'won');
      assert.equal(saved.marks.length,3);
      const touch=run(fps,s=>Math.abs(s.wind)>.48?-Math.sign(s.wind):0);
      assert.equal(touch.status,'won');
    }
  });
  test(kind+' · both directions move the rider, clamp long frame after app switch',()=>{
    for(const sign of [-1,1]){
      const m=Saddle.make(kind);
      Saddle.step(m,sign,100);
      assert(m.time<=.101);
      for(let i=0;i<35;i++)Saddle.step(m,sign,1/60);
      assert(m.balance*sign>.68);
    }
  });
}
