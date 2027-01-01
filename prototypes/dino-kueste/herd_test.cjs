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
  assert(['m','f'].includes(d.sex));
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
  assert.equal(h.list.slice(0,3).map(d=>d.sex).join(''),'fmf'.slice(0,count+1));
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
    id:5,name:'Komo',sex:'m',genes:1,color:'#41869c',accent:'#82caa9',stamina:74,balance:43,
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
  h.pair=[0,3];
  const half=h.rescue();
  assert.deepEqual(half.parents,[0,3]);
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
  assert(h.compatible(grandchild.id,4));
  replay(h);
}

// Mutating the input array, assigning a same-sex pair directly, or loading
// an invalid selection from a new-format save must never bypass the rules.
{
  const h=seeded(20261219,10);
  for(const [a,b] of [[0,2],[1,3],[2,0],[3,1],[0,9],[0,0],[1,500]]){
    assert(!h.compatible(a,b));
    h.pair=[a,b];
    assert.deepEqual(h.pair,[]);
    assert.deepEqual(h.egg().parents,[]);
    const newSave=new Herd({herd:{...h.snapshot(),pair:[a,b]}});
    assert.equal(newSave.legacyPair,null);
    assert.deepEqual(newSave.rescue().parents,[]);
  }
  const choice=[1,2];
  h.pair=choice;
  choice[0]=0;
  assert.throws(()=>{h.pair[0]=0},TypeError);
  assert.deepEqual(h.rescue().parents,[1,2]);
  assert(h.compatible(2,1));
}

// Old v1 allowed Mira × Saphir, Saphir × Bernstein and Mira × Bernstein
// in the same herd. Never discard historical parents or a promised egg.
{
  const log=[0,0,0,0,[0,1,0],[1,2,0],[0,2,2],[0,3,1],[1,4,0],[3,4,0]];
  const old={herd:{v:1,seed:1234,log,pair:[0,2],reward:2}};
  const h=new Herd(old);
  assert.deepEqual(h.log,log);
  assert.deepEqual(h.list[7],{id:7,name:'Yubo',sex:'f',genes:2,color:'#4f545c',accent:'#ebd978',
    stamina:58,balance:73,parents:[0,2],growth:1,mark:1,rarity:2,generation:2});
  assert.equal(h.compatible(0,2),false);
  assert.deepEqual(h.pair,[]);
  assert.deepEqual(h.legacyPair,[0,2]);
  h.mount=5;h.normalize();
  const saved=replay(h),egg=saved.egg();
  assert.deepEqual(egg,{id:11,name:'Seri',sex:'m',genes:2,color:'#90b8ac',accent:'#9363ce',
    stamina:52,balance:69,parents:[0,2],growth:.25,mark:1,rarity:2,generation:2});
  const originalSexes=h.snapshot().sexes;
  const savedOld=h.snapshot();
  assert.equal(new Herd({herd:{...savedOld,log:[...log,0]}}).legacyPair,null);
  assert.equal(new Herd({herd:{...savedOld,pair:[2,0]}}).legacyPair,null);
  assert.deepEqual(saved.rescue(),egg);
  assert.equal(saved.legacyPair,null);
  assert.equal(saved.snapshot().legacyEgg,undefined);
  assert.equal(replay(saved).snapshot().sexes,originalSexes+egg.sex);
  saved.pair=[0,2];
  assert.deepEqual(saved.egg().parents,[]);
  assert.deepEqual(saved.log.slice(0,10),log);
  for(const selection of [[],[1,2]]){
    const changed=reload(h);
    changed.pair=selection;
    assert.equal(changed.legacyPair,null);
    assert.deepEqual(replay(changed).egg().parents,selection);
    assert.equal(changed.reward,2);
  }
  for(const pair of [[0,7],[0,0],[5,6],[1,10],[0,99]]){
    const invalid=new Herd({herd:{...old.herd,pair}});
    assert.equal(invalid.legacyPair,null);
    assert.deepEqual(invalid.egg().parents,[]);
  }
}

// In a conflict-free historical cohort, preserve every pair as reusable.
{
  const h=new Herd({herd:{v:1,seed:20261219,log:[0,0,0,0,0,0,0,0,[3,4,0],[4,5,0],[5,6,0]]}});
  for(const [a,b] of [[3,4],[4,5],[5,6]])assert(h.compatible(a,b));
  assert.equal(h.list[4].sex,'f');
  replay(h);
}

// The birth draw has no quotas, conditioning on rarity, or coupling to sex
// of the chosen mount. Check a reproducible population of unforced births.
{
  let males=0,total=0;
  for(let seed=0;seed<256;seed++){
    const h=seeded(seed,5);
    for(let i=0;i<64;i++){
      h.pair=[1,2];
      const sex=h.egg().sex;
      h.mount=i%3;
      assert.equal(h.rescue(i%3).sex,sex);
      males+=Number(sex==='m');total++;
    }
    replay(h);
  }
  assert(Math.abs(males/total-.5)<.02);
  console.log('PASS COAST birth sex',males,'male',total-males,'female, v1 pending egg and odd cycle');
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
      const mate=h.list.slice(0,id-4).reverse().find(d=>!d.parents.length&&h.compatible(id-4,d.id));
      assert(mate);
      h.pair=[id-4,mate.id];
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
  assert(h.compatible(421,h.list[425].parents[1]));
  // Replay the original 0.12 deep tree, including now-ineligible pairs.
  const log=Array.from({length:425},(_,i)=>i>=4&&i%4===0?[i-3,i-4,i%11===10?2:0]:i%11===10?[null,null,2]:0);
  const legacy=new Herd({herd:{v:1,seed:402,log}});
  assert.deepEqual(legacy.log,log);
  assert.equal(replay(legacy).list[425].generation,107);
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
