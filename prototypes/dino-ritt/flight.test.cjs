const test=require('node:test');
const assert=require('node:assert/strict');
const S=require('./balance.js'),T=require('./trail.js');
const run=(m,play,s=7,hz=60)=>{
  for(let i=0;i<hz*s&&m.status==='run';i++){
    const [x,y]=play(m);
    S.step(m,x,1/hz,y);
  }
  return m;
};
function pilot(m){
  const dir=m.flight?.target;
  return [dir==='left'?-1:dir==='right'?1:0,dir==='center'?-1:0];
}
test('Flight school needs both steering and suspension at descent, across devices',()=>{
  for(const kind of Object.keys(S.animals)){
    const start=()=>S.make(kind,0,[],55,{practice:true});
    for(const hz of [15,30,60,120]){
      const pilotRun=run(start(),pilot,7,hz);
      assert.equal(pilotRun.status,'won');assert.equal(pilotRun.lands,1);
      const refused=run(start(),x=>[pilot(x)[0],0],7,hz);
      assert.equal(refused.status,'fail');assert.equal(refused.miss,true);
      assert.equal(run(start(),()=>[0,-1],7,hz).status,'fail');
    }
  }
});
test('Actual ridge leap without bracing can be saved over a moving mount',()=>{
  const start=()=>S.make('triceratops',0,[],55,{route:'ridge'});
  const play=m=>m.flight?pilot(m):[-m.wind,0];
  const landed=run(start(),play,4.2);
  assert.equal(landed.lands,1);assert.equal(landed.status,'run');
  const failed=run(start(),m=>[-m.wind,0],4.2);
  assert.equal(failed.miss,true);assert.equal(failed.kit.lost,true);
  const clip=T.unpack(T.stunt(failed));assert(clip.miss&&clip.route==='ridge'&&clip.style==='coconut');
});
test('Walk, trot, sprint and inherited mass affect both bodies',()=>{
  const move=(y,genes,kit)=>run(S.make('trex',0,[],55,{genes,kit}),()=>[.6,y],.65);
  assert(move(-1).time<move(0).time);assert(move(1).time>move(0).time);
  assert(move(1,{spirit:1.15}).time>move(1,{spirit:.85}).time);
  assert(move(1).time>move(1,{}, {lost:true}).time);
  assert.notEqual(move(0,{mass:.85}).body,move(0,{mass:1.15}).body);
  assert.notEqual(move(0,{mass:.85}).balance,move(0,{mass:1.15}).balance);
});
test('Wear, personal bests and new replay metadata survive a round trip',()=>{
  const m=S.make('raptor',1,[],55,{genes:{pattern:2}});
  m.ground.event='mud';m.kit.loose=true;
  const seed=T.unpack(T.stunt(m));assert.equal(seed.style,'fish');
  assert.equal(seed.pattern,2);assert.equal(seed.mud,true);
  assert.equal(T.unpack(T.stunt(m)+'_1'),null);
  assert.equal(T.unpack(T.stunt(m).replace(/_0$/,'_987')),null);
  assert.equal(T.unpack(T.stunt(S.make('trex',2))).style,'gull');
  T.wear(m.kit);assert.deepEqual(T.gear(),m.kit);
  T.wear({});assert.equal(T.gear().loose,false);
  assert(T.record('coast',32,true));assert(!T.record('coast',33,true));assert(T.record('coast',28,true));
  assert(T.record('hang',.6));assert(!T.record('hang',.2));assert.equal(T.best('hang'),.6);
});
test('A rider following the signals with sensor lag and 300 ms reaction time can land',()=>{
  for(const kind of Object.keys(S.animals)){
    for(const amplitude of [.5,.8,1]){
      const delay=Array(18).fill([0,0]);
      let hand=[0,0];
      const m=run(S.make(kind,0,[],55,{practice:true}),state=>{
        delay.push(pilot(state));
        const goal=delay.shift();
        hand=hand.map((v,i)=>v+(goal[i]*amplitude-v)*(1-Math.exp(-1000/(60*62))));
        return hand;
      });
      assert.equal(m.status,'won',kind+' '+amplitude+' → '+m.offset);
    }
  }
});
