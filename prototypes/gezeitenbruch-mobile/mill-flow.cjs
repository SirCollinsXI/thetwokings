'use strict';
// Run next to Franken.html and franken.cjs or pass the game as argument 3.
// Standalone, offline check. The original two-mode benchmark stays unchanged.
const assert=require('node:assert/strict');
const path=require('node:path');
const {readFileSync}=require('node:fs');
const {pathToFileURL}=require('node:url');
async function checkFlow(){
 const engine=process.argv[2]||'chromium';
 const html=path.resolve(process.argv[3]||path.join(__dirname,'Franken.html'));
 const route=JSON.parse(readFileSync(path.join(path.dirname(html),'franken.cjs'),'utf8').match(/^const route=(.+);$/m)[1]);
 const browser=await require('playwright-core')[engine].launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route(/^https?:/,r=>{errors.push('Network: '+r.request().url());return r.abort()});
  await page.addInitScript(()=>window.requestAnimationFrame=()=>1);
  await page.goto(pathToFileURL(html).href);
  await page.evaluate(()=>$('family').click());
  const result=await page.evaluate(route=>{
   for(let i=1;i<=7;i++)postCard.film(i,true);
   const ok=(v,m)=>{if(!v)throw Error([lang,stage,panel,ticks,m,$('hint').textContent].join(' '))};
   const advance=n=>{for(let k=0;k<n;k++)update(step);draw();live()};
   const fallOnce=()=>{clear();p.on=null;p.y=water+5;advance(204);ok(!wet&&p.on===lands[cp],'respawn')};
   const radio=()=>$('wehr').classList.contains('call');
   const won=()=>$('hint').textContent.startsWith('★');
   const found=new Set();
   muted=true;begin();
   for(const a of route){
    if(a.toggle)toggleWehr();
    for(const [duration,dir,jump] of a.moves)for(let f=0;f<duration;f++){
     keys.clear();if(dir)keys.add(dir===1?'right':'left');if(!f&&jump)stick('up');
     update(step);
     if(phase==='play'&&won())found.add(stage);
    }
   }
   ok(ticks===15141&&!drops&&stamps===7&&mailMask===255,'story changed');
   ok(found.has(1)&&found.has(2),'missed lift/boat');
   for(const code of ['de','en','zh']){
    lang=code;race=false;clear();
    // Jump from spawn, then jump on the first landing. Release the stick
    // early for the close second post and later on the high belt.
    for(const [i,j,release] of [[3,1,145],[4,5,161]]){
     level(i,j);if(i===3){toggleWehr();advance(180)}
     ok($('hint').textContent.startsWith('☆'),'challenge missing');
     let jumps=0;
     for(let k=0;k<230&&!won();k++){
      if(k===0)keys.add('right');if(k===release)keys.clear();
      if(p.on&&jumps<2){stick('up');jumps++}
      update(step);
     }
     ok(won()&&!wet&&jumps===2,'pair not credited');found.add(stage);clear();draw()
    }
    level(3,1);fallOnce();ok(!radio(),'help too early');fallOnce();
    ok(radio()&&messageForRoom()===T('piles'),'lower the water');
    toggleWehr();advance(180);ok(!radio()&&millFlow.hint(),'radio stayed highlighted');
    level(3,2);restoreWehr(true);fallOnce();fallOnce();
    ok(radio()&&messageForRoom()===T('crate'),'raise the water');
    level(1,0);fallOnce();ok(!millFlow.hint(),'arrow too early');
    fallOnce();ok(!radio()&&millFlow.hint()&&$('hint').textContent===millFlow.hint(),'arrow missing');
    for(const [n,d,jump] of route[0].moves){
     keys.clear();if(d)keys.add('right');if(jump)stick('up');
     for(let k=0;k<n&&!cp;k++)update(step);
     if(cp)break
    }
    ok(cp===restPoint&&!millFlow.hint()&&!radio(),'guide leaked past checkpoint');clear();
    ok(!Object.keys(book).some(k=>/bonus|guide|flow/i.test(k)),'save format');
   }
   race=true;ticks=1;level(1,2);fallOnce();fallOnce();
   ok(!millFlow.hint()&&!radio()&&messageForRoom()===T('tips').lift,'speedrun changed');
   return [...found].sort();
  },route);
  assert.deepEqual(result,[1,2,3,4]);assert.deepEqual(errors,[]);
  console.log(engine,'PASS, four optional challenges, 15,141 story ticks, DE/EN/ZH, radio, checkpoint, no speedrun guide');
 }finally{await browser.close()}
}
module.exports=checkFlow;
if(require.main===module)checkFlow().catch(err=>{console.error(err);process.exit(1)});
