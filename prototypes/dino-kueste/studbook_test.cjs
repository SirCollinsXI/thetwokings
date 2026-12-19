'use strict';
const assert=require('node:assert/strict');
const Herd=require('./herd.js');
const Book=require('./studbook.js');
const seeded=(seed=20261219,hatches=5)=>new Herd({hatches,herd:{v:1,seed}});
const reload=h=>new Herd(JSON.parse(JSON.stringify({herd:h.snapshot(),hatches:h.list.length-1})));
function hatch(h,pair=[],reward=0){
  if(pair.length)assert(h.compatible(...pair));
  h.pair=pair;
  return h.rescue(reward);
}

// Exactly the same four rides from Seya to Kivi as in the 200 m field test.
// The book can stay open across births or be rebuilt from the v1 log.
{
  const h=seeded(),b=new Book(h);
  assert.deepEqual(b.entry(1),{stamina:17.5,balance:0,children:[]});
  assert.deepEqual(b.entry(0),{stamina:0,balance:0,children:[]});
  assert.deepEqual(b.origin(0),{accent:null,mark:null,genes:null});
  const seya=hatch(h,[1,2]);
  assert.equal(seya.name,'Seya');
  assert.equal(seya.sex,'f');
  assert.equal(h.list[5].sex,'m');
  assert.equal(b.forecast(0,2).valid,false);
  assert.deepEqual(b.origin(6),{accent:1,mark:null,genes:2});
  assert.deepEqual(b.entry(1).children,[6]);
  assert.deepEqual(b.entry(2).children,[6]);
  for(const name of ['Luma','Supo','Jona']){
    assert.equal(b.forecast(6,5).valid,false);
    assert.equal(hatch(h).name,name);
  }
  assert.equal(seya.growth,1);
  const prediction={
    valid:true,shared:[],generation:3,rarity:[.805,.127,.068],
    stamina:{min:73,max:97,mean:83.1},balance:{min:55,max:79,mean:64.6}
  };
  assert.deepEqual(b.forecast(6,5),prediction);
  assert.deepEqual(b.forecast(5,6),prediction);
  assert.equal(b.forecast(6,1).valid,false);
  const kivi=hatch(h,[6,5],2);
  assert.deepEqual(kivi,{id:10,name:'Kivi',sex:'f',genes:2,color:'#534a6d',accent:'#ffd170',
    stamina:83,balance:58,parents:[6,5],growth:.25,mark:1,rarity:0,generation:3});
  h.mount=10;h.pin=0;h.pair=[0,5];
  const saved=JSON.stringify(h),egg=h.egg();
  for(const book of [b,new Book(reload(h))]){
    assert.deepEqual(book.origin(10),{accent:5,mark:5,genes:6});
    assert.deepEqual(book.entry(10),{children:[],stamina:16.5,balance:4});
    assert.deepEqual(book.entry(6).children,[10]);
    assert.deepEqual(book.entry(5).children,[10]);
    assert.deepEqual(book.forecast(6,5).rarity,[0,0,1]);
    assert.deepEqual(book.forecast(6,5).stamina,{min:79,max:97,mean:88.3});
  }
  assert.equal(JSON.stringify(h),saved);
  assert.deepEqual(h.egg(),egg);
  h.reward=1;
  assert.deepEqual(b.forecast(6,5).rarity,[0,.932,.068]);
  assert.deepEqual(b.forecast(6,5).balance,{min:58,max:79,mean:67});
}

// ID zero is a valid founder and accent source. The fallback gene when
// Mira contributes zero, and fallback spots, are not attributed to her.
{
  const h=seeded(0,4),b=new Book(h);
  hatch(h,[0,1]);
  assert.deepEqual(b.origin(5),{accent:0,mark:null,genes:null});
  assert.deepEqual(b.entry(0).children,[5]);
  for(const bad of [null,undefined,'0',-1,6,NaN,1.1]){
    assert.equal(b.entry(bad),null);
    assert.equal(b.origin(bad),null);
    assert.equal(b.forecast(0,bad).valid,false);
  }
  const old=new Book(new Herd({hatches:99,genes:1}));
  assert.deepEqual(old.entry(0).children,[]);
  assert.deepEqual(old.origin(99),{accent:null,mark:null,genes:null});
}

// Distant shared ancestry is shown even where the v1 rules permit a match.
{
  const h=seeded(59),b=new Book(h);
  hatch(h,[0,1]);hatch(h,[0,3]);
  for(let n=0;n<3;n++)hatch(h);
  assert.deepEqual(b.forecast(6,7),{valid:false,shared:[0]});
  hatch(h,[6,4]);hatch(h,[7,5]);
  for(let n=0;n<3;n++)hatch(h);
  assert.equal(b.forecast(11,12).valid,true);
  assert.deepEqual(b.forecast(11,12).shared,[0]);
  assert.equal(b.forecast(0,12).valid,false);
  assert.equal(b.forecast(11,11).valid,false);
  hatch(h,[11,12]);
  assert.deepEqual(new Book(reload(h)).entry(0).children,[6,7]);
  assert.equal(h.list[16].generation,4);
}

// Old same-sex pairs still have a traceable child but no new forecast.
{
  const h=new Herd({herd:{v:1,seed:1234,log:[0,0,0,0,0,[0,2,0]],pair:[0,2]}});
  for(const book of [new Book(h),new Book(reload(h))]){
    assert.deepEqual(book.entry(0).children,[6]);
    assert.deepEqual(book.entry(2).children,[6]);
    assert.deepEqual(book.forecast(0,2),{valid:false,shared:[]});
    assert.deepEqual(book.forecast(2,0),{valid:false,shared:[]});
    assert(book.origin(6));
  }
}

// Predictions are independent of the next egg's seed. Check the spread
// against the real generator for ordinary and guaranteed reward tiers.
{
  const observed=new Set();
  for(let seed=0;seed<600;seed++){
    const h=seeded(Math.imul(seed,2654435761)>>>0),b=new Book(h);
    h.reward=seed%3;
    const f=b.forecast(1,2);
    const d=hatch(h,[1,2]);
    assert.ok(f.rarity[d.rarity]>0);
    for(const key of ['stamina','balance']){
      assert.ok(d[key]>=f[key].min&&d[key]<=f[key].max);
    }
    observed.add(d.balance);
    assert.deepEqual(new Book(reload(h)).origin(d.id),b.origin(d.id));
  }
  assert.ok(observed.size>=20);
}

// Independently integrate capped scores at .1-point intervals (each bin
// edge aligns with a rounding boundary) for both extreme breeding values.
{
  const h=seeded(),b=new Book(h);
  for(const id of [1,2])Object.assign(h.list[id],{stamina:100,balance:35});
  const f=b.forecast(1,2);
  for(const key of ['stamina','balance']){
    const scores=[];
    let mean=0;
    for(let r=0;r<3;r++)for(let i=0;i<180;i++){
      const raw=h.list[1][key]+((i+.5)/180-.4)*18+r*3;
      const score=Math.max(35,Math.min(100,Math.round(raw)));
      mean+=score*f.rarity[r]/180;
      scores.push(score);
    }
    assert.deepEqual(f[key],{min:Math.min(...scores),max:Math.max(...scores),mean:Math.round(mean*10)/10});
  }
  assert.equal(b.entry(1).balance,-7.5);
}
console.log('PASS COAST studbook: Kivi, v1, ID 0, kinship, forecast, caps, reward, spread and replay');
