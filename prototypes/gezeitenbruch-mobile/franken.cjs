'use strict';
// node franken.cjs [chromium|webkit] with playwright-core and the requested browser installed.
// Disable automatic frame advancement only. Use the complete HTML game's own
// update, drawing, UI transitions, input state and local storage in both modes.
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const route=[{"stage":1,"panel":0,"ticks":398,"card":false,"moves":[[60,1,0],[93,1,1],[105,1,1],[98,1,1],[42,1,0]]},{"stage":1,"panel":1,"ticks":419,"card":false,"moves":[[60,1,0],[85,1,1],[84,1,1],[12,1,0],[124,1,1],[54,1,0]]},{"stage":1,"panel":2,"ticks":419,"card":false,"moves":[[66,1,0],[97,1,1],[18,1,0],[83,1,1],[24,1,0],[116,1,1],[15,1,0]]},{"stage":1,"panel":3,"ticks":489,"card":false,"moves":[[12,1,0],[113,1,1],[12,1,1],[73,0,0],[18,1,0],[52,1,1],[36,1,0],[128,1,1],[45,1,0]]},{"stage":1,"panel":4,"ticks":419,"card":false,"moves":[[84,1,0],[97,1,1],[54,1,0],[63,1,1],[107,1,1],[14,1,0]]},{"stage":1,"panel":5,"ticks":419,"card":false,"moves":[[12,1,0],[109,1,1],[115,1,1],[71,1,1],[107,1,1],[5,1,0]]},{"stage":1,"panel":6,"ticks":458,"card":true,"moves":[[93,1,0],[64,1,1],[41,0,0],[24,1,0],[87,1,1],[12,1,0],[117,1,1],[20,1,0]]},{"stage":1,"panel":7,"ticks":419,"card":false,"moves":[[30,1,0],[110,1,1],[6,1,0],[59,1,1],[115,1,1],[95,1,1],[4,1,0]]},{"stage":2,"panel":0,"ticks":423,"card":false,"moves":[[96,1,0],[112,1,1],[18,1,0],[91,1,1],[106,1,1]]},{"stage":2,"panel":1,"ticks":418,"card":false,"moves":[[42,1,0],[99,1,1],[12,1,0],[106,1,1],[30,1,0],[104,1,1],[25,1,0]]},{"stage":2,"panel":2,"ticks":420,"card":false,"moves":[[36,1,0],[108,1,1],[12,1,0],[84,1,1],[83,1,1],[93,1,1],[4,1,0]]},{"stage":2,"panel":3,"ticks":419,"card":false,"moves":[[60,1,0],[86,1,1],[6,1,0],[131,1,1],[12,1,0],[86,1,1],[38,1,0]]},{"stage":2,"panel":4,"ticks":418,"card":false,"moves":[[89,1,0],[115,1,1],[63,1,0],[101,1,1],[50,1,0]]},{"stage":2,"panel":5,"ticks":419,"card":false,"moves":[[18,1,0],[96,1,1],[89,1,1],[110,1,1],[105,1,1],[1,1,0]]},{"stage":2,"panel":6,"ticks":419,"card":false,"moves":[[84,1,0],[106,1,1],[83,1,1],[12,1,0],[87,1,1],[47,1,0]]},{"stage":2,"panel":7,"ticks":419,"card":false,"moves":[[18,1,0],[90,1,1],[79,1,1],[134,1,1],[97,1,1],[1,1,0]]},{"stage":2,"panel":8,"ticks":422,"card":false,"moves":[[78,1,0],[111,1,1],[24,1,0],[100,1,1],[6,1,0],[88,1,1],[15,1,0]]},{"stage":3,"panel":0,"ticks":419,"card":false,"toggle":true,"moves":[[48,1,0],[118,1,1],[18,1,0],[78,1,1],[12,1,0],[106,1,1],[39,1,0]]},{"stage":3,"panel":1,"ticks":419,"card":false,"moves":[[72,1,0],[113,1,1],[12,1,0],[64,1,1],[12,1,0],[113,1,1],[33,1,0]]},{"stage":3,"panel":2,"ticks":419,"card":false,"toggle":true,"moves":[[60,1,0],[95,1,1],[12,1,0],[72,1,1],[30,1,0],[120,1,1],[30,1,0]]},{"stage":3,"panel":3,"ticks":416,"card":false,"moves":[[78,1,0],[104,1,1],[18,1,0],[75,1,1],[12,1,0],[112,1,1],[17,1,0]]},{"stage":3,"panel":4,"ticks":418,"card":false,"moves":[[90,1,0],[106,1,1],[24,1,0],[73,1,1],[111,1,1],[14,1,0]]},{"stage":3,"panel":5,"ticks":419,"card":false,"toggle":true,"moves":[[42,1,0],[105,1,1],[12,1,0],[120,1,1],[24,1,0],[88,1,1],[28,1,0]]},{"stage":3,"panel":6,"ticks":419,"card":false,"moves":[[48,1,0],[112,1,1],[18,1,0],[76,1,1],[18,1,0],[107,1,1],[40,1,0]]},{"stage":3,"panel":7,"ticks":419,"card":true,"toggle":true,"moves":[[54,1,0],[97,1,1],[12,1,0],[74,1,1],[30,1,0],[114,1,1],[38,1,0]]},{"stage":3,"panel":8,"ticks":415,"card":false,"moves":[[66,1,0],[110,1,1],[24,1,0],[76,1,1],[12,1,0],[115,1,1],[12,1,0]]},{"stage":3,"panel":9,"ticks":419,"card":false,"toggle":true,"moves":[[60,1,0],[114,1,1],[70,1,1],[12,1,0],[110,1,1],[53,1,0]]},{"stage":4,"panel":0,"ticks":419,"card":false,"moves":[[48,1,0],[93,1,1],[84,1,1],[18,1,0],[124,1,1],[52,1,0]]},{"stage":4,"panel":1,"ticks":419,"card":false,"toggle":true,"moves":[[60,1,0],[95,1,1],[18,1,0],[74,1,1],[18,1,0],[104,1,1],[50,1,0]]},{"stage":4,"panel":2,"ticks":419,"card":false,"moves":[[52,1,0],[102,1,1],[4,1,0],[89,1,1],[14,1,0],[117,1,1],[41,1,0]]},{"stage":4,"panel":3,"ticks":419,"card":false,"moves":[[18,1,0],[105,1,1],[81,1,1],[83,1,1],[126,1,1],[6,1,0]]},{"stage":4,"panel":4,"ticks":418,"card":false,"moves":[[68,1,0],[102,1,1],[95,1,1],[14,1,0],[86,1,1],[53,1,0]]},{"stage":4,"panel":5,"ticks":419,"card":false,"moves":[[78,1,0],[118,1,1],[24,1,0],[104,1,1],[95,1,1]]},{"stage":4,"panel":6,"ticks":419,"card":true,"moves":[[66,1,0],[80,1,1],[94,1,1],[18,1,0],[117,1,1],[44,1,0]]},{"stage":4,"panel":7,"ticks":419,"card":false,"toggle":true,"moves":[[18,1,0],[120,1,1],[79,1,1],[116,1,1],[79,1,1],[7,1,0]]},{"stage":4,"panel":8,"ticks":391,"card":false,"moves":[[72,1,0],[77,1,1],[100,1,1],[122,1,1],[20,1,0]]}];
const engine=process.argv[2]||'chromium';
const url=pathToFileURL(path.join(__dirname,'Franken.html')).href;
const expectedTicks=route.reduce((n,r)=>n+r.ticks,0);
const stageTicks=route.reduce((out,r)=>{out[r.stage-1]=(out[r.stage-1]||0)+r.ticks;return out},[]);
const expectedSplits=stageTicks.map((_,needle)=>stageTicks.slice(0,needle+1).reduce((a,b)=>a+b,0));
assert.equal(route.length,36);
assert.equal(expectedTicks,15141);
assert.equal(route.filter(r=>r.toggle).length,7);
assert.equal(expectedSplits.length,4);

function replay({route,fast}) {
  const ui=id=>document.getElementById(id);
  const check=(ok,why)=>{if(!ok)throw new Error((fast?'Race':'Story')+' '+phase+' '+stage+'/'+panel+' tick '+ticks+': '+why)};
  const visible=id=>{const el=ui(id);if(!el)return false;const r=el.getBoundingClientRect();return !!(r.width&&r.height&&getComputedStyle(el).visibility!=='hidden')};
  function sprite(expected){
    const c=ui('wernerSprite');
    check(visible('wernerSprite'),'missing Werner');
    check(c.width===expected&&c.height===expected,'bad Werner native width '+c.width+' (expected '+expected+')');
    const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    let px=0;
    for(let i=3;i<data.length;i+=4)if(data[i]>35)px++;
    check(px>200,'empty sprite');
    return c.width;
  }
  check(phase==='cover'&&visible('start'),'start screen missing');
  check((visible('race')||visible('mode'))===fast,'speedrun visibility');
  if(fast&&!ui('race').checked)ui('race').click();
  if(!muted){ui('audio').click();ui('mute').click();ui('done').click()}
  ui('start').click();
  check(phase==='play'&&race===fast&&ticks===0,'start failed');
  check(!drops&&!stamps,'uncleared state');
  const field=ui('screen').getBoundingClientRect();
  const walkRect=key=>ui('walk').querySelector('[data-k='+key+']').getBoundingClientRect();
  check(field.width>645&&field.height>360,'landscape field too small');
  check(walkRect('left').top<walkRect('right').top&&walkRect('left').x<field.left,'thumb control order');
  for(const swapped of [true,false]){
    ui('pause').click();ui('gb-swap').click();
    check(!paused&&((walkRect('left').x>field.right)===swapped),'thumb control swap failed');
  }
  const native=[],splits=[],acquired=[],rooms=[0,0,0,0];
  let total=0,jumps=0;
  for(const room of route){
    const id=room.stage+'/'+room.panel;
    check(phase==='play'&&stage===room.stage&&panel===room.panel,'expected room '+id);
    rooms[stage-1]++;
    draw();live();native.push(sprite(144));
    if(room.toggle){
      const old=wehrOffen;check(visible('wehr'),'missing weir');
      ui('wehr').click();
      check(wehrOffen!==old&&radioFlash>0&&ui('wehr').getAttribute('aria-pressed')===String(!old),'missing radio response');
    }
    const before=ticks;
    for(const [duration,dir,jump] of room.moves) {
      if(jump)jumps++;
      for(let f=0;f<duration;f++) {
        check(phase==='play'&&room.stage===stage&&room.panel===panel,'left room '+id+' too soon');
        keys.clear();
        if(dir)keys.add(dir===1?'right':'left');
        if(!f&&jump)stick('up');
        const flags=stamps;
        update(step);total++;
        check(!wet&&!drops,'unexpected water contact');
        if(stamps!==flags)acquired.push(ticks);
        if(total%21===0){draw();live()}
      }
    }
    check(ticks===total&&ticks-before===room.ticks,'unexpected time');
    if(stage!==room.stage)splits.push(ticks);
    check(!!room.card===(acquired.length>0&&acquired[acquired.length-1]>before),'card mismatch '+id);
  }
  check(phase==='yard'&&stage===0&&stamps===7,'yard transition or cards');
  keys.clear();draw();
  const yard=sprite(192);
  const result={fast:race,rooms,jumps,ticks,drops,stamps,splits,acquired,best,walker:[...new Set(native)],yard};
  result.gameSplits=[...timing];
  function advance(frames){
    for(let f=0;f<frames;f++){update(step);if(f%25===0)draw()}
    draw();
  }
  advance(400);
  if(fast){
    check(phase==='yard'&&garage.mode==='result'&&visible('playAgain')&&!visible('turnGear'),'speedrun should end at delivery');
  }else{
    check(garage.mode==='result'&&visible('tour')&&visible('finish-levels'),'story summary missing');
    ui('tour').click();
    check(garage.mode==='release'&&visible('stripGear')&&!visible('turnGear'),'cassette plate missing');
    seatGear();turnKey();turnBy(1);
    check(garage.mode==='release'&&garage.n===0,'skipped plate');
    ui('stripGear').click();advance(12);
    check(garage.mode==='remove'&&visible('stripGear')&&!visible('fitGear'),'old gear missing');
    seatGear();turnKey();check(garage.mode==='remove','skipped removal');
    ui('stripGear').click();advance(55);
    check(garage.mode==='align'&&visible('turnGear')&&visible('fitGear'),'missing cam gear');
    ui('fitGear').click();
    check(garage.mode==='align'&&garage.wrong>0&&visible('benchHelp')&&ui('benchHelp').classList.contains('bad'),'missing misalignment warning');
    for(let i=0;i<3;i++)ui('turnGear').click();
    advance(45);
    ui('fitGear').click();
    check(garage.mode==='key'&&visible('keyStart')&&!ui('keyStart').disabled,'ignition unavailable');
    const gas=ui('benchGas');
    const key=(type,code)=>document.dispatchEvent(new KeyboardEvent(type,{bubbles:true,cancelable:true,code}));
    const touch=type=>gas.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:100,pointerType:'touch',button:0}));
    check(visible('benchGas')&&!garage.crank,'test throttle unavailable or automatic start');
    touch('pointerdown');advance(60);
    check(!garage.crank.rpm&&garage.crank.spin>0&&!garage.crank.gears,'cold starter not in neutral');
    advance(180);
    const spin=garage.crank.spin;
    check(garage.crank.rpm>10400&&gas.getAttribute('aria-pressed')==='true','no response to touch throttle');
    ui('keyStart').click();key('keydown','Space');key('keyup','Space');advance(800);
    check(garage.mode==='key'&&!ridden&&garage.crank.spin>spin&&garage.crank.rpm<=11500,'throttle caused departure or overrun');
    touch('pointercancel');advance(360);
    const idle=garage.crank.rpm;
    check(idle>1250&&idle<1450&&!ui('benchDepart').disabled&&!held('bench'),'failed to coast to warm idle');
    advance(84);check(Math.abs(garage.crank.rpm-idle)>1,'idle does not fluctuate');
    key('keydown','KeyW');advance(60);key('keydown','ArrowUp');key('keyup','KeyW');advance(60);
    check(garage.crank.rpm>10000&&held('bench')&&tips.size===1,'keyboard throttle / simultaneous release');
    key('keyup','ArrowUp');advance(240);check(garage.crank.rpm<1500&&!held('bench'),'keyboard throttle stuck');
    touch('pointerdown');advance(80);ui('pause').click();advance(120);
    check(paused&&!held('bench')&&!garage.crank&&!engine,'pause left engine running');
    ui('gb-resume').click();advance(60);
    check(!paused&&garage.mode==='key'&&!held('bench')&&!garage.crank,'unexpected restart after pause');
    touch('pointerdown');advance(140);touch('pointerup');advance(240);
    check(garage.crank.rpm<1700&&gas.getAttribute('aria-pressed')==='false','pointer release ignored');
    // Stop the optional quick test and use the key instead.
    ui('pause').click();ui('gb-resume').click();
    check(visible('keyStart')&&!garage.crank,'test did not restore key');
    // Exercise the archived v1 replay after checking the common workshop.
    depart=()=>ride();ui('keyStart').click();
    check(garage.mode==='rev','ignition failed');
    check(ui('benchDepart').disabled,'departure before ignition');
    advance(180);
    const cold=garage.crank.rpm;
    advance(660);
    check(phase==='yard'&&garage.mode==='rev'&&cold>garage.crank.rpm&&garage.crank.rpm>1100,'missing idle after cold start');
    check(visible('benchGas')&&visible('benchDepart')&&visible('benchTach')&&!ui('benchDepart').disabled,'missing workshop controls');
    ui('benchDepart').click();
    check(phase==='ride'&&!visible('benchGas')&&!visible('wernerSprite'),'failed to depart from workshop');
    const rideScenes=new Set();
    advance(300);
    check(!meters&&!rideV&&!vfrMotion.elapsed,'automatic departure');
    let rideSteps=0;
    while(phase==='ride'&&rideSteps<10800){
      rideScenes.add(tourScene);
      const cue=rideTarget();
      keys.clear();keys.add(cue.distance>cue.lift?'gas':cue.dir<0?'left':'right');
      update(step);
      if(rideSteps++%25===0){draw();live()}
    }
    check(phase==='pass'&&clean===6,'bad trip '+clean+'/6');
    draw();result.pass=sprite(192);result.curves=clean;result.rideScenes=[...rideScenes];
    result.rideSeconds=rideSteps*step;
    check(roadRecord.finish===rideSteps&&roadRecord.at.length===6&&visible('curveSheet'),'missing timed ride');
    advance(1090);
    check(local>9&&sprite(192)===192,'pass animation');
    // No steering: even full throttle cannot clear the first turn.
    ui('tour').click();keys.add('gas');advance(1900);
    check(vfrMotion.blocked&&rideV===0&&curve===0&&meters===track[0],'unattended throttle advanced');
    keys.add('left');advance(80);
    check(!vfrMotion.blocked&&curve===1&&meters>track[0],'recovery failed');
    pauseIt(true);const frozen=vfrMotion.elapsed;advance(120);
    check(vfrMotion.elapsed===frozen,'paused time');
    ui('roadStop').click();check(vfrMotion.skipped&&phase==='pass'&&roadRecord.finish===rideSteps,'shortcut wrote a record');
    // Entering too fast has a measurable cost. Late controlled braking wins time.
    for(const braking of [false,true]){
      ui('tour').click();let n=0;
      while(phase==='ride'&&n++<10800){
        const q=rideTarget();keys.clear();
        if(q.distance<135)keys.add(q.dir<0?'left':'right');
        keys.add(!braking||q.distance>(158*158-(q.limit-5)**2)/262?'gas':'brake');
        update(step);if(n%100===0)draw()
      }
      check(phase==='pass'&&!vfrMotion.skipped&&vfrMotion.elapsed===n,'missing finish');
      if(!braking)check(!clean&&n>rideSteps&&roadRecord.finish===rideSteps,'no penalty for excessive speed');
      else check(clean===6&&n<rideSteps&&roadRecord.finish===n,'braking did not improve time');
      result[braking?'lateBrake':'fullGas']=n
    }
  }
  check(unlocked&&ticks===total,'post-delivery unlock or changed level time');
  ui('back').click();
  check(phase==='cover'&&visible('start'),'cannot return home');
  return result;
}

// Land on each upper belt, let the runner settle, then compare actual travel
// with the scrolling chevrons. Six ticks are shorter than one arrow spacing.
function checkBelts(){
  const advance=n=>{for(let k=0;k<n;k++)update(step)};
  const near=(a,b)=>Math.abs(a-b)<1e-6;
  let count=0;
  muted=true;race=false;
  for(const [i,j] of [[3,4],[4,5]]){
    level(i,j);clear();restoreWehr(false);
    const belts=lands.filter(b=>b.belt);
    function measure(b,dir,speed){
      clear();p.x=b.x+(dir<0?b.w-2:2);p.y=b.y-1;p.vx=p.vy=0;p.on=null;
      advance(10);
      if(dir)keys.add(dir<0?'left':'right');
      advance(18);
      const start=p.x,offset=beltShift;
      advance(6);
      const travelled=p.x-start,arrows=(beltShift-offset+9)%9;
      if(p.on!==b||!near(travelled,(110*dir+speed)*6*step)||!near(arrows,speed*6*step))
        throw Error('Belt '+i+'.'+j+' x='+b.x+', input '+dir+', speed '+speed+', player '+travelled+', arrows '+arrows);
    }
    for(const b of belts){
      measure(b,0,48);measure(b,-1,48);measure(b,1,48);count++;
    }
    restoreWehr(true);
    for(const b of belts)measure(b,0,0);
    restoreWehr(false);sip();
    for(const b of belts)measure(b,0,48*.27);
  }
  return count;
}

async function run(){
  const errors=[],network=[],browser=await require('playwright-core')[engine].launch({headless:true});
  try{
    const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2,locale:'de-DE'});
    page.on('pageerror',e=>{errors.push(e.message);console.error(engine,e.message)});
    await page.route(/^(?:https?|ftp):/i,r=>{network.push(r.request().url().slice(0,160));return r.abort()});
    page.on('websocket',ws=>network.push(ws.url().slice(0,160)));
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>1});
    await page.goto(url);
  await page.evaluate(()=>document.getElementById('family').click());
  // Deterministic replay of a returning player. cinema.cjs covers new cards.
  await page.evaluate(()=>{for(let i=1;i<=7;i++)postCard.film(i,true)});
    const results=[];
    for(const fast of [false,true]){
      const res=await page.evaluate(replay,{route,fast});
      console.log(engine,fast?'Speedrun':'Story',res.ticks,'ticks, splits',res.splits,fast?'':res.curves+'/6 curves, '+res.rideSeconds.toFixed(2)+' s');
      assert.equal(res.fast,fast);
      assert.deepEqual(res.rooms,[8,9,10,9]);
      assert.equal(res.ticks,expectedTicks);
      assert.equal(res.drops,0);
      assert.equal(res.stamps,7);
      assert.equal(res.acquired.length,3);
      assert.deepEqual(res.splits,expectedSplits);
      assert.deepEqual(res.gameSplits,expectedSplits);
      assert.deepEqual(res.walker,[144]);
      assert.equal(res.yard,192);
      if(!fast)console.log(engine,'VFR full gas / late braking',res.fullGas/120,res.lateBrake/120);
      if(fast)assert.equal(res.best,res.ticks);
      else{
        assert.equal(res.pass,192);
        assert.equal(res.curves,6);
        assert.deepEqual(res.rideScenes,[1,2]);
        assert.ok(res.rideSeconds>=45&&res.rideSeconds<=90);
      }
      results.push(res)
    }
    assert.deepEqual(results[0].acquired,results[1].acquired);
    await page.reload();
    const saved=await page.evaluate(()=>({unlocked,ridden,best,pace,road:roadRecord.finish}));
    assert.deepEqual(saved,{unlocked:true,ridden:true,best:expectedTicks,pace:expectedSplits,road:results[0].lateBrake});
    assert.equal(await page.evaluate(checkBelts),6);
    assert.deepEqual(errors,[]);
    assert.deepEqual(network,[]);
    console.log(engine,'PASS, story + speedrun, 36 rooms, no external requests, PB retained');
  }finally{await browser.close()}
  await require('./wehr.cjs')();
}
module.exports=run;
if(require.main===module)run().catch(err=>{console.error(err);process.exit(1)});
