'use strict';
// Run with node italia-test.cjs [chromium|webkit] from the checked-out project.
// The synthetic clock checks deterministic physics, not real device frame rate.
const assert=require('node:assert/strict');
const path=require('node:path');
const engine=process.argv[2]||'chromium';
const origin='https://post.test/';
async function suite(){
 const browser=await require('playwright-core')[engine].launch({headless:true});
 const errors=[];
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  page.setDefaultTimeout(5000);
  page.on('pageerror',err=>errors.push(err.message));
  await page.route('**/*',r=>{
   const f=new URL(r.request().url()).pathname.slice(1);
   if(!['ankunft.webp','bergpost.webp','reise.js','Italia.html','italia-kulisse.js','italia-spiel.js'].includes(f)){
    errors.push(f);return r.abort();
   }
   return r.fulfill({path:path.join(__dirname,f)});
  });
  await page.addInitScript(()=>{
   let t=0,id=0,queue=new Map();
   window.requestAnimationFrame=fn=>{queue.set(++id,fn);return id};
   window.cancelAnimationFrame=token=>queue.delete(token);
   window.advance=(n,hz=60)=>{
    for(let i=0;i<n;i++){
     t+=1000/hz;
     const calls=queue;queue=new Map();
     for(const fn of calls.values())fn(t);
    }
   };
   window.simPad={connected:true,axes:[0,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};
   Object.defineProperty(navigator,'getGamepads',{value:()=>[window.simPad]});
  });
  const tick=(n,hz=60)=>page.evaluate(([n,hz])=>advance(n,hz),[n,hz]);
  const tap=id=>page.locator('#'+id).tap();
  const read=id=>page.locator('#'+id).textContent();
  const mode=lang=>origin+'Italia.html?lang='+lang;
  const visible=id=>page.locator('#'+id).isVisible();
  for(const lang of ['en','zh','de']){
   await page.goto(mode(lang));
   assert.equal(await page.evaluate(()=>document.documentElement.lang),lang);
   assert.ok(!await visible('finishNav'));
   assert.match(await read('story'),lang==='zh'?/博尔斯蒂/:/Borsti/);
   for(const [width,height] of [[320,568],[568,320],[844,390],[390,844],[1024,768]]){
    await page.setViewportSize({width,height});
    const layout=await page.evaluate(()=>{
     const fits=id=>{
      const b=document.getElementById(id).getBoundingClientRect();
      return b.left>=0&&b.top>=0&&b.bottom<=innerHeight+1&&b.right<=innerWidth+1&&b.height>=40
     };
     return fits('pause')&&fits('action')&&document.querySelector('#view').clientHeight>=150&&document.body.scrollWidth<=innerWidth;
    });
    assert.ok(layout,lang+' '+width+'x'+height);
   }
  }
  await page.setViewportSize({width:390,height:844});
  await tap('action');
  await tick(30);
  assert.equal(await read('timer'),'00:00.00');
  const box=await page.locator('#gas').boundingBox();
  await page.mouse.move(box.x+22,box.y+22);await page.mouse.down();
  await tick(90);
  assert.ok(+await read('speed')>35);
  assert.match(await read('timer'),/^\d\d:\d\d$/);
  await tap('up');await tick(60);
  await page.mouse.up();
  await page.keyboard.down('ArrowLeft');await tick(90);await page.keyboard.up('ArrowLeft');
  assert.equal(+await read('speed'),0);
  await tap('pause');assert.ok(await visible('gb-resume'));
  const stopped=await read('timer');assert.match(stopped,/^\d\d:\d\d\.\d\d$/);
  await tick(240);assert.equal(await read('timer'),stopped);
  await tap('gb-resume');await tick(10);
  assert.notEqual(await read('timer'),stopped);
  await page.keyboard.press('Escape');await tap('gb-restart');
  assert.equal(await read('timer'),'00:00.00');
  await page.evaluate(()=>{
   simPad.buttons[7].value=.65;advance(120);simPad.buttons[9].pressed=true;advance(2);
  });
  assert.ok(+await read('speed')>20&&await visible('gb-levels'));
  await page.evaluate(()=>{simPad.buttons[7].value=0;simPad.buttons[9].pressed=false;advance(2)});
  await tap('gb-resume');
  await page.evaluate(()=>dispatchEvent(new Event('blur')));
  assert.ok(await visible('gb-restart'));await tap('gb-restart');
  // A full story drive using keyboard, all five stamp lanes, no test-only game API.
  const result=await page.evaluate(()=>{
   const input=(key,kind='keydown')=>dispatchEvent(new KeyboardEvent(kind,{code:key}));
   input('ArrowRight');
   let lane=1,places=new Set(),moved=0;
   const turns=[[0,0],[1110,1],[1580,2],[2120,0],[2380,2],[2790,1],[3270,0],[3550,1],
     [4190,2],[4590,0],[4810,1],[5040,0],[5570,2],[6020,0],[6290,1],[6780,2],[7020,1],
     [7270,2],[7920,0],[8390,1]];
   for(let i=0;i<1400&&document.querySelector('#post').hidden;i++){
    const d=parseFloat(document.querySelector('#distance').style.transform.split('(')[1])*8760;
    places.add(document.querySelector('#town').textContent);
    if(turns.length&&d>=turns[0][0]){
     const target=turns.shift()[1];
     while(lane!==target){const dir=Math.sign(target-lane);input(dir===1?'ArrowDown':'ArrowUp');lane+=dir;moved++}
    }
    advance(1,10);
   }
   input('ArrowRight','keyup');
   return [document.querySelector('#count').textContent,places.size,moved,postCard.snapshot().journey];
  });
  assert.equal(result[0],'5/5 Marken');assert.equal(result[1],12);assert.ok(result[2]>10);assert.ok(result[3]&4);
  assert.ok(await visible('home'));
  assert.ok(await visible('finish-speed'));assert.ok(await visible('finish-levels'));
  assert.equal(await visible('finish-home'),false);
  await tap('finish-levels');assert.ok(await visible('gb-back'));
  await tap('gb-back');assert.ok(await visible('action'));
  const storyTime=await read('timer');
  const times=[];
  for(const hz of [30,60,120,144]){
   await page.goto(mode('de')+'&mode=speed');
   assert.ok(!await visible('post'));
   await page.keyboard.down('ArrowRight');await tick(110*hz,hz);await page.keyboard.up('ArrowRight');
   assert.ok(await visible('home'));times.push(await read('timer'));
   assert.equal(await read('count'),'1/5 Marken');
   assert.ok(await page.evaluate(()=>+localStorage.getItem('gb.best.1.italia')>90));
  }
  assert.equal(new Set(times).size,1);assert.notEqual(times[0],storyTime);
  assert.deepEqual(errors,[]);
  console.log(engine,'PASS • card bit 4, touch, keyboard, controller, blur/pause, restart, 3 languages × 5 viewports, 12 places, 5/5 stamps',storyTime,'• 30/60/120/144 Hz fixed-input runs',times.join(', '));
 }finally{await browser.close()}
}
if(require.main===module)suite().catch(e=>{console.error(e);process.exit(1)});
module.exports=suite;
