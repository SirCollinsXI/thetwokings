'use strict';
// node test.cjs · requires no browser, network or dependencies
const {readFileSync}=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const html=readFileSync(path.join(__dirname,'Gezeitenbruch.html'),'utf8');
const scripts=Array.from(html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g),m=>m[1]);
assert.equal(scripts.length,3);
const {harbour,step:tick,shadow,gateStats,STEP,GOAL}=vm.runInNewContext(scripts[0]+';({harbour,step,shadow,gateStats,STEP,GOAL})');
const centre=b=>b.x+b.w/2;
function play(high,delay=0,hunt=false,best=null){
  const s=harbour(high,best),p=s.p;
  for(let i=0;i<delay;i++)tick(s,0,false);
  assert.equal(s.line.steps,0);
  assert.equal(s.line.gates.length,0);
  if(best&&high)assert.equal(s.t,best.line.start.t);
  const path=s.platforms.slice().sort((a,b)=>a.x-b.x);
  const seen=new Set(), boardings=[];
  let jumps=0,stopped=0;
  // Only steer, jump or wait. All landings, waves and ferry transfers are simulated.
  for(let i=0;i<120*90 && s.phase!=='won';i++){
    const b=p.on;
    let direction=1,jump=false;
    if(b){
      seen.add(b);
      if(b.kind==='ferry' && b.travel<5.45){
        if(b.travel===0)boardings.push(b.x);
        // Vertical hop while the second ferry moves under the stamp.
        if(hunt&&b===s.path[4]&&p.x>1006&&!s.marks[1].got&&b.travel<2.2)jump=true;
        direction=p.x<centre(b)-6 ? 1:0;
        if(!direction)stopped++;
      }else if(p.x>b.x+b.w-7 && p.x<GOAL){
        jump=true;jumps++;
      }
    }else{
      const target=path.find(a=>!seen.has(a));
      if(target && p.x>=centre(target)-1 && target.w<68)direction=0;
    }
    if(hunt&&!b&&s.path[4].travel>0&&s.path[4].travel<5)direction=0;
    tick(s,direction,jump);
    if(best&&s.phase!=='won'&&s.line.steps%best.line.stride===0){
      const ghost=shadow(s);
      assert.equal(ghost.x,Math.round(p.x));
      assert.equal(ghost.y,Math.round(p.y));
      assert.equal(ghost.face,p.face);
    }
    assert.equal(s.dips,0,'Missed landing at x='+p.x+' delay='+delay+' high='+high);
  }
  assert.equal(s.phase,'won');
  assert.equal(s.line.gates.length,4);
  assert.equal(s.line.gates[3],s.line.steps);
  let sum=0;
  for(let i=0;i<4;i++){
    assert.ok(s.line.gates[i]>(s.line.gates[i-1]??0));
    const stats=gateStats(s.line,best?.line,i);
    sum+=stats.sector;
    assert.equal(stats.total,sum);
    assert.equal(stats.delta,best?0:null);
    assert.equal(stats.net,best?0:null);
  }
  assert.equal(sum,Math.floor(s.line.steps*100/120));
  for(const m of s.marks)if(m.got)assert.ok(m.at>0&&m.at<s.t);
  assert.equal(seen.size,path.length);
  assert.equal(jumps,path.length-1);
  assert.equal(boardings.length,s.high?2:0);
  assert.equal(p.parcel,true);
  assert.equal(s.checkpoint,4);
  if(s.high)assert.ok(stopped>700);
  const endTime=s.clock;
  tick(s,1,true);assert.equal(s.clock,endTime);
  return s;
}
for(const high of [false,true]){
  for(const delay of [0,27,83,147,245,308,470,610,1000,1203]){
    const s=play(high,delay);
    if(high&&!delay){
      assert.equal(s.marks[1].got,false);
      assert.ok(s.line.gates[1]>0,'Ferry crosses the line even without collecting the stamp');
    }
    if(!delay)console.log(high?'Flut':'Ebbe',s.clock.toFixed(2)+' s',s.marks.filter(m=>m.got).length,'marks');
  }
}
// All optional stamps are attainable on both routes using input alone.
for(const high of [false,true])assert.ok(play(high,0,high).marks.every(m=>m.got));
// Identical controls after different idle times must match the old trajectory,
// including the moving crates. Neither route may modify the reference run.
for(const high of [false,true]){
  const best=play(high,147);
  const original=Array.from(best.line.xy);
  Object.freeze(best.line.gates);
  const race=play(high,503,false,best);
  assert.deepEqual(race.line.gates,best.line.gates);
  assert.equal(race.clock,best.clock);
  for(const flag of [1,3,4]){
    assert.ok(race.line.splits[flag]>0);
    assert.equal(race.line.splits[flag],best.line.splits[flag]);
  }
  assert.deepEqual(Array.from(best.line.xy),original);
  assert.equal(shadow(race).x,GOAL);
}
// Five minutes without movement after a jump, including two compactions.
{
  const s=harbour(false);
  for(let i=0;i<16;i++)tick(s,0,i===0);
  const firstHeight=Math.round(s.p.y);
  assert.ok(firstHeight<116);
  for(let i=16;i<300/STEP;i++)tick(s,0,false);
  assert.equal(s.line.stride,16);
  assert.equal(s.line.xy.byteLength,14400);
  const race=harbour(false,s);
  for(const step of [0,16,24000,35999]){
    race.line.steps=step;
    assert.equal(shadow(race).x,31);
    assert.equal(shadow(race).y,step===16?firstHeight:116);
  }
}
// Walking off the first quay should give a short grace period for a late jump.
{
  const s=harbour(false);
  while(s.p.on)tick(s,1,false);
  for(let i=0;i<6;i++)tick(s,1,false);
  tick(s,1,true);
  assert.ok(s.p.vy<0);
  for(let i=0;i<85;i++)tick(s,0,false);
  assert.ok(s.p.vy>0);
}
// A jump pressed just before landing is remembered, but never repeats on hold.
{
  const s=harbour(false);
  tick(s,0,true);
  for(let i=0;i<88;i++)tick(s,0,false);
  tick(s,0,true);
  assert.ok(s.p.vy>0);
  for(let i=0;i<12;i++)tick(s,0,false);
  assert.ok(s.p.vy<0);
  for(let i=0;i<120;i++)tick(s,0,false);
  assert.equal(s.p.on,s.land[0]);
}
// Loaded and unloaded crates react differently to the same current.
{
  const s=harbour(true),control=harbour(true);
  const b=s.path[0], free=control.path[0];
  for(let i=0;i<900;i++){
    tick(s,0,false);tick(control,0,false);
  }
  assert.ok(Math.abs(b.x-b.home)>1);
  Object.assign(s.p,{on:b,x:centre(b),y:b.y});
  for(let i=0;i<120;i++){
    tick(s,0,false);tick(control,0,false);
    assert.ok(Math.abs(centre(b)-s.p.x)<1e-7);
    assert.equal(s.p.y,b.y);
  }
  assert.ok(b.y>free.y+3);
}
// A hard landing on either floating surface records a bounded, cosmetic splash.
// A soft landing, a fixed dock and a fresh round do not create one.
for(const index of [0,1]){
  const s=harbour(true), b=s.path[index];
  for(let i=0;i<120;i++)tick(s,0,false);
  Object.assign(s.p,{on:null,x:centre(b),y:b.y-2,vx:0,vy:190});
  for(let i=0;i<12&&!s.p.on;i++)tick(s,0,false);
  assert.equal(s.p.on,b);assert.ok(s.splash);
  assert.ok(s.splash.power>=.3&&s.splash.power<=1);
  assert.ok(Math.abs(s.splash.x-centre(b))<4);
  assert.ok(Math.abs(s.splash.y-s.water)<1);
  const hit=s.splash;
  for(let i=0;i<120;i++)tick(s,0,false);
  assert.equal(s.splash,hit,'No new impact while standing');
  assert.equal(harbour(true).splash,null);
}
{
  const s=harbour(false);const b=s.land[0];
  Object.assign(s.p,{on:null,x:31,y:b.y-1,vx:0,vy:190});
  tick(s,0,false);assert.equal(s.p.on,b);assert.equal(s.splash,null);
}
{
  const s=harbour(true),b=s.path[1];
  for(let i=0;i<120;i++)tick(s,0,false);
  Object.assign(s.p,{on:null,x:centre(b),y:b.y-.01,vx:0,vy:12});
  for(let i=0;i<12&&!s.p.on;i++)tick(s,0,false);
  assert.equal(s.p.on,b);assert.equal(s.splash,null);
}
// Respawn at a reached quay, retain the parcel, return the ferry to the near bank.
{
  const s=harbour(true);
  const b=s.land[3];
  Object.assign(s.p,{on:b,x:centre(b),y:b.y});
  s.path[4].travel=5.5;
  for(let i=0;i<110&&!s.fall;i++)tick(s,1,false);
  assert.equal(s.dips,1);
  const race=harbour(true,s);
  race.line.steps=s.line.steps+8;
  for(let i=0;i<80&&s.fall;i++)tick(s,0,false);
  assert.equal(s.fall,0);
  assert.equal(s.path[4].dx,0);
  assert.equal(shadow(race).y,0,'Hide the shadow during a fall');
  assert.equal(s.p.on,b);
  assert.equal(s.p.parcel,true);
  assert.equal(s.path[4].x,s.path[4].home);
}
// Exercise the real input handlers with fake events and a stub canvas.
// This verifies the wiring only. It cannot test layout, pixels, latency or hardware.
{
  function node(key){
    const listeners={},classes=new Set();
    return {
      dataset:{key},style:{},clientWidth:375,clientHeight:512,
      setPointerCapture(){},setAttribute(){},addEventListener(t,fn){listeners[t]=fn},
      send(type,id,props){listeners[type]({pointerId:id,button:0,preventDefault(){},...props})},
      closest(){return this},
      classList:{toggle(name,on){if(on)classes.add(name);else classes.delete(name)}},
      active(){return classes.has('down')},
      getContext(){return {fillRect(){},save(){},restore(){},translate(){},scale(){}}}
    };
  }
  const nodes={}, canvas=node(), controls=['left','right','jump'].map(node);
  const byId=id=>nodes[id]??=node();
  const ctx=vm.createContext({
    window:{...node(),location:{search:'?perf=1'}},document:{...node(),getElementById:byId,querySelector:()=>canvas,querySelectorAll:()=>controls},
    matchMedia:()=>({matches:false}),ResizeObserver:class {observe(){}},requestAnimationFrame(){}
  });
  for(const src of scripts)vm.runInContext(src,ctx);
  const run=source=>vm.runInContext(source,ctx);
  const [left,right,jump]=controls;
  assert.equal(run('bothTides()'),false);
  // Follow the HUD from a stationary start on either ferry, including wave extremes.
  for(const [index,dock] of [[1,1],[4,4]])for(let wave=0;wave<24;wave++){
    const s=run('harbour(true)'),b=s.path[index];
    s.t=wave*STEP*27;s.phase='run';s.p.parcel=true;
    Object.assign(s.p,{on:b,x:centre(b),y:b.y});
    ctx.trip=s;
    assert.equal(run('hint(trip)'),index===4?'↑ Marke holen':'Loslassen · mitfahren');
    while(b.travel<5.2)tick(s,0,false);
    assert.equal(run('hint(trip)'),'Zum Bug →');
    while(s.p.x<b.x+b.w-12)tick(s,1,false);
    assert.equal(run('hint(trip)'),'Jetzt springen ↗');
    s.p.vx=0;
    tick(s,1,true);
    for(let i=0;i<120&&!s.p.on;i++)tick(s,1,false);
    assert.equal(s.p.on,s.land[dock]);
  }
  // Checkpoint feedback is separate from movement progress and route best times.
  for(const route of [false,true,'cycle']){
    ctx.route=route;run('start(route)');
    assert.equal(byId('anchor').hidden,true);
    run("world.fall=.61");
    assert.equal(run('hint(world)'),'Rettung: Start');
    for(const [index,n] of [[1,1],[3,2],[4,3]]){
      run(`world.fall=0;world.phase='run';world.clock=10;world.checkpoint=${index};
        world.line.splits[${index}]=10;world.p.on=world.land[${index}];hud()`);
      assert.equal(byId('hint').textContent,'Kai '+n+'/3 gesichert');
      assert.equal(byId('anchor').hidden,false);
      assert.equal(byId('anchor').style.left,run('clamp(100*(world.land[world.checkpoint].x+23-START)/(GOAL-START),0,100).toFixed(1)+"%"'));
      run('world.clock=12;hud()');
      assert.notEqual(byId('hint').textContent,'Kai '+n+'/3 gesichert');
      run('world.fall=.61;hud()');
      assert.equal(byId('hint').textContent,'Rettung: Kai '+n+'/3');
      run('respawn(world);hud()');
      assert.equal(byId('anchor').hidden,false);
    }
    run('restart()');
    assert.equal(byId('anchor').hidden,true);
    assert.equal(run('world.checkpoint'),0);
  }
  run('start(false)');
  assert.equal(byId('perf').hidden,false);
  run('perfReset(true);for(let i=0;i<=60;i++)perfSample(i*17,true)');
  assert.match(byId('perf').textContent,/^59 FPS · max 17\.0 ms · >33 ms 0$/);
  run('perfSample(2000,false);perfSample(9000,true);perfSample(9050,true)');
  assert.equal(run('perfElapsed'),50);assert.equal(run('perfSlow'),1);
  run('perfReset(true);perfSample(0,true);perfSample(1000,true)');
  assert.match(byId('perf').textContent,/^1 FPS · max 1000\.0 ms · >33 ms 1$/);
  run('perfReset(true)');
  // Keyboard aliases are independent; releasing one must not release another,
  // and a second jump alias must not queue a fresh jump while held.
  const key=(type,code)=>ctx.window.send(type,0,{code});
  key('keydown','ArrowRight');key('keydown','KeyD');
  key('keyup','ArrowRight');assert.ok(right.active());
  right.send('pointerdown',60);
  key('keyup','KeyD');assert.ok(right.active());
  right.send('pointerup',60);assert.ok(!right.active());
  key('keydown','Space');assert.ok(run('queued'));
  run('queued=false');
  key('keydown','KeyW');assert.ok(!run('queued'));
  key('keyup','Space');assert.ok(jump.active());
  key('keyup','KeyW');assert.ok(!jump.active());
  // Extra fingers and mixed input must not re-arm jump until all are released.
  run('queued=false');jump.send('pointerdown',70);assert.ok(run('queued'));
  run('queued=false');jump.send('pointerdown',71);assert.ok(!run('queued'));
  jump.send('pointerdown',70);assert.ok(!run('queued'));
  key('keydown','Space');assert.ok(!run('queued'));
  jump.send('pointerup',70);jump.send('pointercancel',71);assert.ok(jump.active());
  jump.send('pointerdown',72);assert.ok(!run('queued'));
  key('keyup','Space');assert.ok(jump.active());
  jump.send('pointerup',72);assert.ok(!jump.active());
  jump.send('pointerdown',73);assert.ok(run('queued'));
  jump.send('pointerup',73);run('queued=false');
  key('keydown','ArrowLeft');key('keydown','KeyA');
  ctx.window.send('blur');assert.ok(!left.active());
  assert.equal(run('held.size'),0);
  right.send('pointerdown',4);jump.send('pointerdown',5);
  run('frame(100);frame(140)');
  assert.ok(run('world.p.vx>0 && world.p.vy<0'));
  ctx.document.elementFromPoint=()=>left;
  right.send('pointermove',4,{pointerType:'touch'});
  assert.ok(left.active()&&!right.active()&&jump.active());
  ctx.document.elementFromPoint=()=>jump;
  right.send('pointermove',4,{pointerType:'touch'});
  assert.ok(left.active()&&!right.active()&&jump.active());
  ctx.document.elementFromPoint=()=>right;
  right.send('pointermove',4,{pointerType:'touch'});
  jump.send('pointerup',5);assert.ok(right.active());assert.ok(!jump.active());
  right.send('pointercancel',4);assert.ok(!right.active());
  byId('pause').onclick();const t=run('world.clock');run('frame(210)');
  assert.equal(run('world.clock'),t);
  byId('resume').onclick();assert.equal(run('world.phase'),'run');
  byId('high').onclick();assert.equal(run('world.high'),true);
  assert.equal(run('world.clock'),0);
  right.send('pointerdown',7);
  run('frame(300);frame(340)');
  ctx.window.send('blur');assert.ok(!right.active());
  assert.equal(run('world.phase'),'paused');
  byId('restart').onclick();
  assert.equal(run('world.high && world.phase==="ready" && world.dips===0'),true);
  byId('low').onclick();assert.equal(run('world.high'),false);
  // Finish fixtures isolate the result animation, session logbook and reduced motion.
  function arrive(time){
    run(`Object.assign(world.p,{x:GOAL,on:world.land[8],y:66,parcel:true});
      world.clock=${time};frame(100);frame(120)`);
    assert.equal(run('world.phase'),'won');
  }
  arrive(36.75);
  assert.ok(byId('panel').hidden);
  run('frame(590);frame(850);frame(1100)');
  assert.ok(!byId('panel').hidden);
  assert.equal(run('world.clock'),36.75);
  assert.match(byId('logbook').textContent,/Flut.*00:36,75/);
  assert.equal(byId('race').hidden,false);
  byId('race').onclick();
  assert.ok(run('world.opponent===deliveries[0] && world.phase==="ready"'));
  right.send('pointerdown',14);run('frame(100);frame(150)');
  byId('pause').onclick();
  const saved=run('world.line.steps');
  run('frame(300)');assert.equal(run('world.line.steps'),saved);
  assert.equal(byId('race').textContent,'Solo weiter');
  byId('race').onclick();
  assert.ok(run('!world.opponent&&world.phase==="run"'));
  assert.equal(run('world.line.steps'),saved);
  assert.ok(byId('pace').hidden);
  assert.equal(run('gap(31,32.25)'),'1,25 s vorn');
  assert.equal(run('gap(40,39.5)'),'0,50 s zurück');
  assert.equal(run('gap(40,40)'),'Gleichauf');
  byId('restart').onclick();arrive(36.75);
  run('frame(590);frame(850);frame(1100)');
  byId('resume').onclick();arrive(39);
  assert.equal(run('bothTides()'),false);
  assert.equal(run('deliveries[0].time'),36.75);
  // Fast restart midway through the animation cancels it.
  byId('restart').onclick();run('frame(1800)');
  assert.ok(byId('panel').hidden);
  byId('high').onclick();run('still=true');arrive(31);
  assert.equal(run('bothTides()'),true);
  assert.ok(!byId('panel').hidden);
  assert.match(byId('logbook').textContent,/Beide Routen.*00:31,00/);
  byId('other').onclick();assert.ok(run('bothTides()&&!world.high'));
  assert.ok(run('world.marks.every(m=>!m.got)'));
}
console.log('PASS: 26 crossings, 48 guided ferry jumps, both shadow races, splits, bounded memory, stamps, jump timing, load, respawn, thumb slide, finish, double delivery');
// Start every quarter second across a full cycle, taking every landing and
// stamp without respawning. Race a recording from a different idle phase.
{
  let best;
  for(let i=0;i<64;i++){
    const s=play('cycle',i*30);
    assert.ok(s.cycle&&!s.high&&s.marks.every(m=>m.got));
    if(i===29)best=s;
  }
  Object.freeze(best.line.gates);
  const race=play('cycle',503,false,best);
  assert.deepEqual(race.line.gates,best.line.gates);
  assert.equal(race.clock,best.clock);
  assert.deepEqual(race.line.xy,best.line.xy);
  assert.equal(race.water,best.water);
}
// Stay on one deck through both reversals. The water and every landing
// stay continuous at 120 Hz, including after a pause.
{
  const s=harbour('cycle'), b=s.path[3];
  Object.assign(s.p,{on:b,x:centre(b),y:b.y});
  s.phase='run';
  assert.equal(s.water,166);
  for(let i=1;i<=1920;i++){
    const before=s.water;
    if(i===400){
      s.phase='paused';
      const t=s.t;
      for(let j=0;j<90;j++)tick(s,1,true);
      assert.equal(s.t,t);assert.equal(s.water,before);
      s.phase='run';
    }
    tick(s,0,false);
    assert.ok(Math.abs(s.water-before)<.071);
    assert.ok(s.tide>=0&&s.tide<=1);
    if(i===480||i===1440)assert.equal(s.rising,i===480);
    if(i===960)assert.ok(Math.abs(s.water-123)<1e-8);
    for(const deck of s.path){
      assert.ok(Math.abs(deck.dy)<.05);
      assert.ok(s.water-deck.y>=12);
    }
    assert.equal(s.p.on,b);assert.equal(s.p.y,b.y);assert.equal(s.dips,0);
  }
  assert.ok(Math.abs(s.water-166)<1e-8);
}
// A fall advances the tide but preserves the reached checkpoint and parcel.
{
  const s=harbour('cycle'), dock=s.land[3];
  Object.assign(s.p,{on:dock,x:dock.x+dock.w-1,y:dock.y});
  for(let i=0;i<120&&!s.fall;i++)tick(s,i<16?1:0,false);
  const water=s.water;
  assert.equal(s.dips,1);
  for(let i=0;i<80&&s.fall;i++)tick(s,0,false);
  assert.equal(s.p.on,dock);assert.equal(s.p.parcel,true);
  assert.ok(s.water<water);
  const reset=harbour('cycle');
  assert.equal(reset.tide,0);assert.equal(reset.checkpoint,0);assert.equal(reset.dips,0);
}
console.log('PASS: 64 tidal crossings with all stamps, tidal shadow race, moving deck, pause and respawn');
// A pickup within reach is not a crossing. Count the exact X even on a
// non-sampled tick, then reverse, recross and respawn without overwriting it.
{
  const s=harbour(false),b=s.path[2],m=s.marks[0];
  Object.assign(s.p,{on:b,x:m.x-.7,y:b.y});
  tick(s,0,false);
  assert.ok(m.got);assert.equal(s.line.gates.length,0);
  s.p.vx=84;
  tick(s,1,false);
  assert.equal(s.p.x,m.x);assert.equal(s.line.gates[0],1);
  s.phase='paused';
  for(let i=0;i<120;i++)tick(s,1,true);
  assert.equal(s.line.steps,1);
  s.phase='run';
  for(let i=0;i<27;i++)tick(s,-1,false);
  assert.ok(s.p.x<m.x);
  for(let i=0;i<120&&!s.fall;i++)tick(s,s.p.on?1:0,false);
  assert.ok(s.p.x>m.x&&s.fall>0);
  for(let i=0;i<80&&s.fall;i++)tick(s,0,false);
  assert.equal(s.p.on,s.land[0]);assert.deepEqual([...s.line.gates],[1]);
  assert.equal(harbour(false).line.gates.length,0);
}
// A forward teleport to a checkpoint or the finish never invents missed times.
{
  const s=harbour(false);
  s.phase='run';s.checkpoint=4;s.fall=STEP;
  tick(s,0,false);
  assert.equal(s.line.gates.length,0);
  Object.assign(s.p,{x:GOAL,on:s.land[8],y:s.land[8].y,parcel:true});
  tick(s,0,false);
  assert.equal(s.phase,'won');
  for(let i=0;i<3;i++)assert.equal(gateStats(s.line,null,i).total,null);
  assert.deepEqual({...gateStats(s.line,null,3)},{total:1,sector:null,delta:null,net:null});
}
// Positive = slower. A faster sector can still leave the runner behind.
{
  const line={gates:[121,243,366,480]}, ref={gates:[127,236,364,486]};
  assert.deepEqual({...gateStats(line,ref,0)},{total:100,sector:100,delta:-5,net:-5});
  assert.deepEqual({...gateStats(line,ref,1)},{total:202,sector:102,delta:11,net:6});
  assert.deepEqual({...gateStats(line,ref,2)},{total:305,sector:103,delta:-4,net:2});
  assert.deepEqual({...gateStats(line,ref,3)},{total:400,sector:95,delta:-7,net:-5});
  assert.deepEqual({...gateStats(line,{},3)},{total:400,sector:95,delta:null,net:null});
}
console.log('PASS: stamp lines, exact sector sums and signed differences, backtracking and missing gates');
