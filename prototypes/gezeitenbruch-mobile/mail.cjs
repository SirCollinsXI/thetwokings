'use strict';
// Run next to Franken.html and franken.cjs. Replay is the unmodified benchmark route.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const engine=process.argv[2]||'chromium';
const route=JSON.parse(fs.readFileSync(path.join(__dirname,'franken.cjs'),'utf8').match(/^const route=(.+);$/m)[1]);
async function checkPost(){
 const browser=await require('playwright-core')[engine].launch({headless:true});
 try {
  for(const adult of [false,true]){
   const page=await browser.newPage({viewport:adult?{width:844,height:390}:{width:390,height:844},hasTouch:true,isMobile:true});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>window.requestAnimationFrame=()=>1);
   await page.route(/https?:.*/,r=>r.abort());
   await page.goto(require('node:url').pathToFileURL(path.join(__dirname,'Franken.html')).href);
  await page.evaluate(a=>$(a?'adult':'family').click(),adult);
   const report=await page.evaluate(({route,adult})=>{
    if(window.cherryPipe()!==adult)throw Error('wrong pipe');for(let i=1;i<=7;i++)postCard.film(i,true);
    muted=true;begin();
    const check=(ok,msg)=>{if(!ok)throw Error(msg)};
    const run=n=>{for(let i=0;i<n;i++)update(step);draw()};
    check(mailMask===0&&remainingPost()===8,'fresh mailbag');
    level(1,1);p.x=4;run(37);
    check(book.mail===1&&mailMask===1&&village[0].draft>0,'mail or draft missing');
    check(motes.some(a=>a.age<1.46)&&motes.every(a=>a.age>=1.46||a.cherry===adult),'wrong plume');
    run(120);check(village[0].time>1.15&&village[0].time<1.6,'recipient missed letter');
    run(230);check(village[0].time===3&&mailMask===1,'duplicate');
    home();backToTour();check(mailMask===1&&remainingPost()===7,'lost on resume');
    resetRoute();check(mailMask===1,'lost on retry');
    home();begin();check(mailMask===0,'new run retained mail');
    let encounters=0;
    for(const room of route){
     if(room.toggle)toggleWehr();
     for(const [duration,dir,jump] of room.moves)for(let f=0;f<duration;f++){
      keys.clear();if(dir)keys.add(dir===1?'right':'left');if(!f&&jump)stick('up');
      const prev=mailMask;update(step);
      if(mailMask!==prev){encounters++;check(prefs.get('mailAward','')!=='1','premature trophy')}
     }
    }
    check(phase==='yard'&&ticks===15141&&!drops,'campaign timing');
    check(encounters===8&&mailMask===255&&prefs.get('mailAward','')==='1','mail award '+encounters+' '+mailMask);
    return {adult,ticks,encounters,mailMask}
   },{route,adult});
   assert.deepEqual(errors,[]);console.log(engine,report);await page.close();
  }
 }finally{await browser.close()}
}
module.exports=checkPost;
if(require.main===module)checkPost().catch(err=>{console.error(err);process.exit(1)});
