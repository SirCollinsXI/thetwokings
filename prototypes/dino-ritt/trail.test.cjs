const assert=require('node:assert/strict');
const test=require('node:test');
const Trail=require('./trail.js'),Saddle=require('./balance.js');
const run=(m,input,until)=>{
  for(let i=0;i<60*45&&m.status==='run'&&!until(m);i++)Saddle.step(m,input,1/60);
};
test('care and checkpoints build trust for each dino independently',()=>{
  assert.equal(Trail.trust('raptor'),55);
  Trail.reward('raptor',5);
  assert.equal(Trail.trust('raptor'),60);assert.equal(Trail.trust('trex'),55);
  for(let i=0;i<10;i++)Trail.reward('raptor',5);
  assert.equal(Trail.trust('raptor'),100);
});
test('a firm countersteer restores the grip, full trust can save a hesitant rider once',()=>{
  for(const kind of Object.keys(Saddle.animals)){
    const m=Saddle.make(kind);
    run(m,1,x=>x.hanging);assert.equal(m.hearts,2);
    run(m,-1,x=>x.rescues>0);assert.equal(m.hearts,3);assert.equal(m.hanging,false);
    const n=Saddle.make(kind,0,[],100);
    run(n,0,x=>x.caught);assert.equal(n.caught,true);assert.equal(n.rescues,1);
    run(n,0,()=>false);assert.equal(n.status,'fail');
    const k=Trail.unpack(Trail.pack(n));assert.equal(k.kind,kind);
    assert.equal(k.side,n.side);assert(Math.abs(k.progress-n.time/n.p.seconds)<=.00001);
  }
});
test('replays are bounded and cannot carry save data or controls',()=>{
  for(const bad of [null,'','1_0_100001_1_100_33_10_10','1_3_0_1_0_0_0_0','1_1_0_1_0_0_0_127','1_1_0_1_0_-800_0_1','x'.repeat(300)])
    assert.equal(Trail.unpack(bad),null);
  const x=Saddle.make('trex',2,[],100);x.sampleRaw='ignored';
  const seed=Trail.pack(x);assert(!seed.includes('ignored'));
  assert.deepEqual(Object.keys(Trail.unpack(seed)),['kind','progress','side','lean','wind','phase','energy']);
});
