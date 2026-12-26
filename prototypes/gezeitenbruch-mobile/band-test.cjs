'use strict';
// Offline check of the actual Franken game. No live writes or separate physics copy.
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
async function run(){
 const engine=process.argv[2]||'chromium';
 const browser=await require('playwright-core')[engine].launch({headless:true});
 const errors=[];
 try{
  const page=await browser.newPage({viewport:{width:375,height:720},hasTouch:true,isMobile:true});
  page.on('pageerror',e=>errors.push(e.message));
  await page.route(/^https?:/,r=>{errors.push(r.request().url());return r.abort()});
  await page.addInitScript(()=>window.requestAnimationFrame=()=>1);
  await page.goto(pathToFileURL(path.join(__dirname,'Franken.html')).href);
  const stats=await page.evaluate(()=>{
   $('family').click();for(let i=1;i<=7;i++)postCard.film(i,true);
   const ok=(v,n)=>{if(!v)throw Error([stage,panel,ticks,n].join(' · '))};
   const run=n=>{for(let i=0;i<n;i++)update(step);live();draw()};
   const stand=b=>{clear();Object.assign(p,{x:b.x+7,y:b.y,vx:0,vy:0,on:b});grace=.1};
   muted=true;begin();const check={belts:0};
   for(const a of lineup)if(a.beds.some(b=>b.belt)){
    level(a.i,a.j);
    for(const b of lands.filter(b=>b.belt)){
     restoreWehr(false);stand(b);
     const x=p.x;run(30);
     ok(p.x>x+10&&p.on===b&&p.vx===48,'conveyor should move idle passenger');
     keys.add('left');run(10);ok(p.vx<0&&p.vx>=-62,'walk against conveyor');
     stand(b);keys.add('right');run(18);
     ok(p.vx===158,'run with conveyor');stick('up');run(1);ok(!p.on&&p.vx>150,'carry takeoff speed');
     restoreWehr(true);stand(b);const x0=p.x;run(30);
     ok(p.x===x0&&p.vx===0,'inactive conveyor drift');check.belts++
    }
   }
   ok(check.belts>=6,'missing belts');
   const land=b=>{
    clear();Object.assign(p,{x:b.x+8,y:b.y-.25,vx:90,vy:45,on:null});
    keys.add('right');run(1);ok(p.on===b,'landing failed');clear()
   };
   race=false;level(1,0);$('cup').click();
   ok(!coffee&&slomo===4&&$('cup').disabled,'first sip');
   const before=wheel;run(60);ok(Math.abs(wheel-before-.135)<1e-6,'slowdown');
   land(lands[1]);const once=slomo;
   ok(thermos.beans===1&&once>4.23,'landing extension');
   land(lands[1]);ok(thermos.beans===1&&slomo<once,'repeated platform');
   land(lands[2]);writeMark();const saved=slomo;
   home();backToTour();
   ok(thermos.beans===2&&slomo===saved,'local inventory restore');
   pauseIt(true);run(70);ok(slomo===saved,'pause burned coffee');pauseIt(false);
   land(lands[3]);land(lands[4]);
   ok(coffee&&slomo>6.4&&$('cup').disabled,'cup recharged while active');
   const old=slomo;sip();ok(old===slomo,'cannot stack');
   stand(lands[4]);run(790);
   ok(coffee&&!slomo&&!$('cup').disabled,'cup remains ready');sip();
   ok(!coffee&&thermos.beans===0&&slomo===4,'second sip');
   land(lands[2]);ok(thermos.beans===0,'repeating old landing should not refill');
   fall();run(33);ok(!wet&&coffee&&slomo===0,'active recovery');
   race=true;ticks=1;level(1,0);sip();
   for(const b of lands.slice(1))land(b);
   ok(thermos.beans===0&&slomo<4&&!coffee,'race bonus');
   stand(lands[1]);run(480);ok(!slomo&&!coffee&&$('cup').disabled,'race refill');
   return check
  });
  assert.deepEqual(errors,[]);
  console.log(engine,'PASS',stats.belts,'conveyors, all directions, jump, sluice, story refill, local resume, race isolation');
 }finally{await browser.close()}
}
if(require.main===module)run().catch(e=>{console.error(e);process.exit(1)});
module.exports=run;
