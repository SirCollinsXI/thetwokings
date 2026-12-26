'use strict';
// node wehr.cjs chromium|webkit [path/to/Franken.html]
// Test every mandatory barrier with the checked-out game. No network or server state.
const path=require('node:path');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
async function main(){
 const engine=process.argv[2]||'chromium',browser=await require('playwright-core')[engine].launch({headless:true});
 const html=path.resolve(process.argv[3]||path.join(__dirname,'Franken.html'));
 try{
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route(/^https?:/,r=>{errors.push('Network: '+r.request().url());return r.abort()});
  await page.addInitScript(()=>window.requestAnimationFrame=()=>1);
  await page.goto(pathToFileURL(html).href);
  await page.evaluate(()=>document.getElementById('family').click());
  // Deterministic replay of a returning player. cinema.cjs covers new cards.
  await page.evaluate(()=>{for(let i=1;i<=7;i++)postCard.film(i,true)});
  assert.deepEqual(errors,[]);
  const result=await page.evaluate(()=>{
   muted=true;begin();
   const ok=(v,text)=>{if(!v)throw Error('At '+stage+'.'+panel+', '+text)};
   const down=[[3,0],[3,1],[3,5],[3,6],[3,9],[4,7]];
   const up=[[3,2],[3,3],[3,7],[3,8],[4,1]];
   const summary={checkpointRecoveries:0,wrongLevels:0,correctLevels:0,liftedCargo:0,releasedRafts:0};
   const ticksFor=n=>{for(let i=0;i<n;i++)update(step)};
   // Respawn on each fixed checkpoint from a genuine fall and keep standing
   // even through a second complete change in the water level.
   for(let i=1;i<=4;i++)for(let j=0;j<series[i-1].length;j++)for(const low of i<3?[false]:[true,false]){
    level(i,j);clear();restoreWehr(low);moving(lands,false);cp=restPoint;place();
    ok(lands[cp].y<water,'submerged checkpoint');
    p.on=null;p.y=water+5;ticksFor(1);ok(wet>0,'fall ignored');
    ticksFor(87);ok(!wet&&p.on===lands[restPoint]&&cp===restPoint,'cannot recover on checkpoint');
    if(i>=3){toggleWehr();ticksFor(175);ok(!wet&&p.on===lands[restPoint],'unsafe checkpoint after radio call')}
    summary.checkpointRecoveries++;
   }
   function prepare(i,j,low,cup){
    level(i,j);clear();restoreWehr(low);moving(lands,false);place();ticksFor(150);
    if(cup){sip();ok(slomo>0&&!coffee,'coffee unavailable')}
   }
   // Calculate the actual longest jump from each pressure gate with constant
   // forward input, including legal coyote time after the last solid edge.
   // Highest approach to each first flooded gap, or highest grounded cargo.
   // Repeat at several wheel phases and with coffee enabled.
   for(const [i,j] of down.concat(up))for(const cup of [false,true]){
    const needsLow=down.some(pair=>pair[0]===i&&pair[1]===j);
    const task=waterTask(i,j);ok(needsLow?task==='piles':task==='crate'||task==='raft','incorrect radio instruction');
    prepare(i,j,!needsLow,cup);
    const index=origin[i]+j,start=needsLow?(i===3&&j===5?restPoint:0):1;
    const a=lands[start],blocked=lands.slice(start+1).find(b=>b.y<water);
    ok(!!blocked,'missing destination');
    if(needsLow)ok(lands.some(b=>b.kind==='pile'&&b.y>=water),'piles should be submerged');
    else if(task==='raft')ok(a.x===a.baseX&&a.y===a.baseY,'raft should sit on gravel');
    for(const n of [0,50,180,314]){
     for(let delay=0;delay<=12;delay++){
      // Reset only the test state, use the same movement, collision and water update.
      wheel=n/120;wet=0;coffee=+!cup;slomo=cup?4:0;bob=0;grace=.1;jumpQ=0;
      moving(lands,false);p.x=a.x+a.w+2.99;p.y=a.y;p.on=a;p.vx=110;p.vy=0;
      keys.add('right');ticksFor(delay);stick('up');
      for(let m=0;m<160&&!wet;m++){
       update(step);ok(roadIndex===index,'skipped barrier');
       if(p.on&&p.on!==a)throw Error('Unexpected landing at '+i+'.'+j+' platform '+lands.indexOf(p.on)+' delay '+delay);
      }
      keys.clear();ok(wet>0,'barrier bypassed');
     }
    }
    summary.wrongLevels++;
    prepare(i,j,needsLow,cup);
    if(needsLow)ok(lands.filter(b=>b.kind==='pile').every(b=>b.y<water),'piles must be dry');
    else ok(lands[1].y-lands[restPoint].y<42&&lands[1].y<water,'cargo must lift to the upper bank');
    summary.correctLevels++;
   }
   // A player stuck on grounded cargo can call for water without a restart.
   for(const [i,j] of up){
    prepare(i,j,true,false);const b=lands[1];
    p.on=b;p.x=b.x+20;p.y=b.y;p.vy=p.vx=0;
    const x=p.x,y=p.y;toggleWehr();ticksFor(168);
    ok(!wet&&p.on===b&&p.y<y-11&&Math.abs(p.y-b.y)<.01,'passenger failed to rise with water');
    if(b.kind==='raft'){ok(p.x>x+12,'raft did not leave mooring');summary.releasedRafts++}
    else summary.liftedCargo++;
   }
   return summary
  });
  assert.deepEqual(result,{checkpointRecoveries:55,wrongLevels:22,correctLevels:22,liftedCargo:3,releasedRafts:2});
  assert.deepEqual(errors,[]);console.log(engine,'PASS',result)
 }finally{await browser.close()}
}
module.exports=main;
if(require.main===module)main().catch(e=>{console.error(e);process.exit(1)});
