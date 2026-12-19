'use strict';
// No renderer or browser required. Save exactly the data a browser reloads.
const assert=require('node:assert/strict');
const Herd=require('./herd.js');
const seeded=(seed=1234,hatches=0)=>new Herd({hatches,herd:{v:1,seed}});
const reload=h=>new Herd(JSON.parse(JSON.stringify({
  hatches:Math.min(99,h.list.length-1),herd:h.snapshot()
})));
function replay(h){
  const copy=reload(h);
  assert.deepEqual(copy.list,h.list,'every coat, family, growth and trait must survive');
  assert.deepEqual(copy.snapshot(),h.snapshot(),'replay must be idempotent');
  assert.deepEqual(copy.egg(),h.egg(),'same next egg after reload');
  return copy;
}
function member(d){
  assert(Number.isInteger(d.id)&&d.id>=0);
  assert(d.name.length);
  assert.match(d.color,/^#[0-9a-f]{6}$/i);
  assert.match(d.accent,/^#[0-9a-f]{6}$/i);
  assert.notEqual(d.color,d.accent);
  assert([0,1,2].includes(d.rarity));
  assert([0,1,2,3].includes(d.mark));
  assert([.25,.5,.75,1].includes(d.growth));
  assert((d.id===0?[0]:[1,2]).includes(d.genes));
  for(const n of [d.stamina,d.balance])assert(Number.isInteger(n)&&n>=0&&n<=100);
}

// Cover every rescue count from the previous release, including a capped save.
for(let count=0;count<=99;count++){
  const genes=Math.min(2,count);
  const old={hatches:count,genes,trust:72,memory:2,amber:79,sapphire:92};
  const before=JSON.stringify(old);
  const h=new Herd(old);
  assert.equal(JSON.stringify(old),before);
  assert.equal(h.list.length,count+1);
  assert.equal(h.mount,genes);
  assert.deepEqual(h.list.slice(0,3).map(d=>d.name),['Mira','Saphir','Bernstein'].slice(0,count+1));
  assert.equal(h.list[0].growth,1);
  for(let id=1;id<=count;id++){
    const d=h.list[id];
    member(d);
    assert.equal(d.id,id);
    assert.equal(d.growth,Math.min(1,(count-id+1)/4));
    assert.deepEqual(d.parents,[]);
  }
  replay(h);
}

// Generation v1 reconstructs all existing animals from their compact history.
// Check a fixed save against known output, not merely two copies of the same code.
{
  const h=seeded();
  assert.equal(h.list.length,1);
  const first=h.rescue();
  assert.equal(first.name,'Saphir');
  assert(first.stamina>h.list[0].stamina);
  assert.equal(h.compatible(0,1),false);
  for(const age of [.5,.75,1]){
    h.rescue();
    assert.equal(first.growth,age);
    assert.equal(h.compatible(0,1),age===1);
  }
  assert(h.list[2].balance>h.list[0].balance);
  h.pair=[0,1];
  const egg=replay(h).egg();
  assert.deepEqual(egg,{
    id:5,name:'Komo',genes:1,color:'#41869c',accent:'#82caa9',stamina:74,balance:43,
    parents:[0,1],growth:.25,mark:1,rarity:0,generation:2
  });
  assert.deepEqual(h.egg(),egg,'previewing the egg must not reroll it');
  assert.deepEqual(h.rescue(2),egg,'completion cannot change the baby already carried');
  assert.deepEqual(h.pair,[]);
  assert.equal(h.egg().rarity,2,'perfect challenge benefits the next egg');
  h.pair=[0,1];
  const second=replay(h).egg();
  assert.equal(second.rarity,2);
  assert.deepEqual(h.rescue(1),second);
  assert(h.egg().rarity>=1);
  h.pair=[0,2];
  const half=h.rescue();
  assert(half.rarity>=1);
  assert.equal(h.reward,0);
  assert.deepEqual(h.egg().parents,[]);
  for(let i=0;i<3;i++)h.rescue();
  for(const [a,b] of [[5,5],[5,0],[1,5],[5,6],[5,7],[6,7]]){
    assert.equal(h.compatible(a,b),false,'self, parent or sibling');
    assert.equal(h.compatible(b,a),false);
  }
  assert.equal(h.compatible(5,2),true);
  h.pair=[5,2];
  const grandchild=h.rescue();
  assert.equal(grandchild.generation,3);
  for(let i=0;i<3;i++)h.rescue();
  assert.equal(h.compatible(0,grandchild.id),false);
  assert.equal(h.compatible(grandchild.id,1),false);
  assert(h.compatible(grandchild.id,3));
  replay(h);
}

// Distinct seeded coat variations and naturally occurring rare animals.
{
  const a=seeded(0,99),b=seeded(0xffffffff,99),c=seeded(1234,99);
  assert.deepEqual(new Set(c.list.map(d=>d.rarity)),new Set([0,1,2]));
  assert.notDeepEqual(a.list.slice(3),b.list.slice(3));
  for(const h of [a,b,c]){
    replay(h);
    assert(new Set(h.list.map(d=>d.color)).size>20);
    assert(new Set(h.list.map(d=>d.stamina)).size>10);
    assert(new Set(h.list.map(d=>d.balance)).size>10);
    assert.deepEqual(new Set(h.list.map(d=>d.mark)),new Set([0,1,2,3]));
  }
}

// Small groups, exact limit and larger herds. Across successive rides every
// companion gets a turn, with the favorite and Mira staying in view.
for(const n of [0,1,5,6,7,18]){
  const h=seeded(88,n);
  assert.equal(h.limit,6);
  for(const mount of [0,n]){
    h.mount=mount;
    for(const pin of [null,0,1,n]){
      h.pin=pin;h.normalize();
      assert.equal(h.pin,pin===mount||pin>n?null:pin);
      h.all=false;
      assert.deepEqual(h.companions().map(d=>d.id),h.pin===null?[]:[h.pin]);
      replay(h);
      h.all=true;
      const seen=new Set();
      for(let round=0;round<=n;round++){
        const ids=h.companions(round).map(d=>d.id);
        assert.equal(ids.length,Math.min(n,h.limit));
        assert.equal(new Set(ids).size,ids.length);
        assert(!ids.includes(mount));
        if(mount!==0)assert(ids.includes(0));
        if(h.pin!==null)assert.equal(ids[0],h.pin);
        ids.forEach(id=>seen.add(id));
      }
      assert.equal(seen.size,n);
    }
  }
}

// More than 99 births, more than 400 names, and a deep family tree. Each
// selected adult mates with an unrelated wild founder after three rescues.
{
  let h=seeded(402);
  for(let id=1;id<=425;id++){
    if(id>=5&&id%4===1){
      assert(h.compatible(id-4,id-5));
      h.pair=[id-4,id-5];
    }
    const baby=h.rescue(id%11===0?2:0);
    member(baby);
    assert.equal(baby.id,id);
    if([99,100,403,425].includes(id)){
      h.mount=id;h.pin=id-1;
      h=replay(h);
    }
  }
  assert.equal(h.list.length,426);
  assert.equal(new Set(h.list.map(d=>d.name)).size,426);
  assert.equal(h.list[425].generation,107);
  assert.equal(h.compatible(0,421),false);
  assert(h.compatible(421,2));
}

// Invalid references cannot create cycles, combine immature animals or point
// outside the herd. Legacy progress survives unsupported and partial records.
for(const bad of [-1,1.3,1e15,Infinity,NaN,'2',{},null,undefined]){
  const h=new Herd({hatches:bad,genes:bad,herd:{v:1,log:bad,seed:bad,mount:bad,pin:bad,pair:[bad,0],reward:bad}});
  assert.equal(h.list.length,1);
  assert.equal(h.mount,0);
  assert.equal(h.pin,null);
  assert.deepEqual(h.pair,[]);
  assert.equal(h.reward,0);
  assert(!h.compatible(0,bad));
  replay(h);
}
{
  const h=new Herd({hatches:11,genes:1,herd:{v:1,seed:6,mount:99,pin:1,pair:[0,5],
    log:[null,[],[1,0,4],['x',0,0],[0,1,0],[0,1,0],[7,2,0],[0,0,0],[5,0,0],[5,6,0]]}});
  assert.equal(h.mount,1);
  assert.equal(h.pin,null);
  assert.deepEqual(h.pair,[]);
  assert.deepEqual(h.list.filter(d=>d.parents.length).map(d=>d.id),[5,6]);
  replay(h);
  assert.equal(new Herd({hatches:3,herd:{v:99,log:Array(10).fill(0)}}).list.length,4);
}
console.log('PASS COAST herd migration 0–99, traits, growth, reward, family rules, parties, 425 births, malformed saves');
