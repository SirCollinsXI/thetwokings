'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const vm=require('node:vm');
const html=readFileSync(join(__dirname,'index.html'),'utf8');
const scripts=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const ride=vm.runInNewContext(scripts[0]+';Riding');
const {make,step,save,load,profiles}=ride;

for(const kind of Object.keys(profiles)){
  test(kind+' / trust, saddle, checkpoint, coast, return and dismount',()=>{
    let s=make(kind);
    function act(a){
      const result=step(s,a);
      s=result.state;
      assert.ok(ride.valid(s));
      return result.event;
    }
    assert.equal(act('forward'),'on');
    assert.equal(act('mount'),'moreTrust');
    for(let i=55;i<profiles[kind].trust;i+=5)act('groom');
    assert.equal(act('mount'),'noSaddle');
    act('equip');act('mount');
    assert.equal(act('groom'),'off');
    assert.equal(act('back'),'barn');
    assert.equal(s.done,false);
    act('forward');
    assert.equal(s.x,profiles[kind].speed);
    for(let i=0;i<10&&!s.visited;i++)act('forward');
    assert.equal(s.visited,true);
    assert.deepEqual(load(save(s)),s);
    for(let i=0;i<3;i++)act('forward');
    assert.equal(s.x,35);
    const energy=s.stamina;
    assert.equal(act('forward'),'water');
    assert.equal(s.stamina,energy);
    act('dismount');
    assert.equal(s.done,false);
    act('mount');
    for(let i=0;i<10&&s.x;i++)act('back');
    assert.equal(s.x,0);
    assert.equal(act('dismount'),'win');
    assert.equal(load(save(s)).done,true);
    assert.equal(act('forward'),'win');
  });
}
test('exhaustion and rest',()=>{
  const s={...make(),stamina:3,trust:60,mounted:true,saddle:true};
  assert.equal(step(s,'forward').event,'tired');
  assert.equal(step(step(s,'rest').state,'forward').state.x,4);
});
test('save validation, extra data discarded and old saves untouched',()=>{
  assert.equal(ride.key,'ttk.coast-ride.v1');
  for(const patch of [{v:2},{kind:'frog'},{x:-1},{x:36},{done:true},{mounted:true},{trust:200}])
    assert.throws(()=>load(JSON.stringify({...make(),...patch})));
  assert.throws(()=>load('bad'));
  assert.deepEqual(load(JSON.stringify({...make(),other:true})),make());
  assert.doesNotMatch(html,/localStorage\.(clear|removeItem)/);
});
test('UI binds, changes language, preserves save on restart and handles storage errors',()=>{
  const nodes=Object.fromEntries([...html.matchAll(/ id="([^"]+)"/g)].map(m=>[m[1],{
    style:{},dataset:{},setAttribute(){},classList:{toggle(){}},setPointerCapture(){}
  }]));
  nodes.lang.value='de';
  const storage=new Map();
  vm.runInNewContext(scripts.join('\n'),{
    window:{addEventListener(){}},
    document:{documentElement:{},getElementById:id=>nodes[id],querySelectorAll:()=>[],addEventListener(){}},
    localStorage:{setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k)},
    clearInterval,setInterval
  });
  assert.match(nodes.task.textContent,/Pflege/);
  for(const id of ['groom','equip','mount'])nodes[id].onclick();
  nodes.forward.onclick({detail:0});
  nodes.save.onclick();
  nodes.reset.onclick();
  nodes.load.onclick();
  assert.match(nodes.mode.textContent,/Sattel/);
  assert.equal(storage.size,1);
  nodes.lang.value='zh';nodes.lang.onchange();
  assert.match(nodes.task.textContent,/向右/);
  nodes.lang.value='en';nodes.lang.onchange();
  assert.match(nodes.task.textContent,/right/);
  storage.clear();nodes.load.onclick();
  assert.match(nodes.note.textContent,/valid save/);
});
