'use strict';
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const test=require('node:test');
const Lineage=require('./lineage.js');
const src=['trail.js','lineage.js'].map(x=>fs.readFileSync(path.join(__dirname,x),'utf8')).join('\n');
function reload(storage){
  const window={};
  vm.runInNewContext(src,{window,localStorage:storage});
  return window.Lineage;
}

test('studbook • one allele per parent, sibling variation and trusted starter ID per species',()=>{
  for(const kind of ['triceratops','raptor','trex']){
    const starter=Lineage.active(kind);
    assert.deepEqual([starter.id,starter.mass,starter.grip,starter.spirit,starter.pattern],[kind,1,1,1,0]);
    const one=Lineage.breed(kind,kind,kind+'-1');
    const two=Lineage.breed(kind,kind,kind+'-1');
    for(const child of [one,two]){
      const matches=(value,dam,sire)=>dam.some(a=>sire.some(b=>(200+a+b)/200===value));
      assert(matches(child.mass,[-9,9],[8,14]));
      assert(matches(child.grip,[-6,6],[2,12]));
      assert(matches(child.spirit,[-7,7],[-14,-6]));
      assert.equal(child.pattern,1);
    }
    assert.notDeepEqual([one.mass,one.grip,one.spirit],[two.mass,two.grip,two.spirit]);
    assert.deepEqual(Lineage.active(kind),two);
    assert.deepEqual(Lineage.select(kind,one.id),one);
    assert.deepEqual(Lineage.select(kind,starter.id),starter);
  }
});

test('studbook • descendants can breed across lines but not with relatives or different species',()=>{
  const L=reload({}),k='trex';
  const first=L.breed(k,k,'trex-1');
  for(const pair of [[first.id,'trex-1'],[k,first.id],[k,k],[k,'raptor-1'],['trex-1',k],['__proto__',k]])
    assert.equal(L.breed(k,...pair),null);
  const next=L.breed(k,first.id,'trex-3')||L.breed(k,'trex-2',first.id);
  assert(next);assert.equal(L.active(k).id,next.id);
  assert.equal(L.breed(k,next.id,'trex-1'),null);
  assert.equal(L.breed(k,k,next.id),null);
  assert.equal(L.select(k,'trex-1000'),null);
  assert.throws(()=>L.active('constructor'));
});

test('studbook • bounded, deterministic across reloads, handles corrupt and unavailable storage',()=>{
  const map=new Map();
  const storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
  const kind='raptor',L=reload(storage);
  let child;
  for(let i=0;i<24;i++){
    child=L.breed(kind,'raptor-2','raptor-3');
    assert(child);
    for(const trait of ['mass','grip','spirit'])assert(child[trait]>=.85&&child[trait]<=1.15);
  }
  assert.equal(L.breed(kind,'raptor-2','raptor-3'),null);
  assert.equal(map.size,1);
  const [key,raw]=[...map][0];assert(raw.length<=512);
  assert.equal(JSON.stringify(reload(storage).active(kind)),JSON.stringify(child));
  for (const bad of ['{','X'.repeat(10000),'{"births":[[0,0]],"selected":8}','{"births":[[2,99]],"selected":8}']){
    map.set(key,bad);
    assert.equal(reload(storage).active(kind).id,kind);
  }
  const offline=reload({setItem(){throw Error('disabled')},getItem(){throw Error('disabled')}});
  assert.equal(offline.breed(kind,kind,'raptor-1').id,offline.active(kind).id);
});
