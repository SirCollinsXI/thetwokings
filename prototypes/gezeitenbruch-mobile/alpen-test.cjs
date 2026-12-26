'use strict';
// node alpen-test.cjs [chromium|webkit] · browsers only access the intercepted local test origin.
const assert=require('node:assert/strict'),path=require('node:path');
const C=require('./alpen-course.js');
const s=C.reset();
const go=(s,tuck=true)=>{
  const next=C.gates[s.gate];
  const turn=next?Math.max(-1,Math.min(1,(next.x-s.skier)*.56)):0;
  C.step(s,{dir:turn,tuck})
};
for(let i=0;i<2700&&s.scene==='pass';i++){
  const f=C.path[s.floor];C.step(s,{dir:1,jump:f&&s.x>f[0]+f[2]-18})
}
assert.equal(s.scene,'repair');assert.equal(s.falls,0);assert.equal(s.flowers,15);
C.step(s,{jump:true});assert.equal(s.scene,'lift');
for(let i=0;i<420;i++)C.step(s,{});
assert.equal(s.scene,'ski');
for(let i=0;i<4600&&s.scene==='ski';i++)go(s);
assert.equal(s.scene,'finish');assert.equal(s.hits,16);
assert.equal(C.time(s),s.steps/120);
const miss=C.reset(true);
for(let i=0;i<4800&&miss.scene==='ski';i++)C.step(miss,{dir:1,tuck:true});
assert.ok(miss.speed<8&&miss.hits<miss.gate);
assert.ok(Math.abs((C.time(miss)-miss.steps/120)-2*(miss.gate-miss.hits))<1e-6);
const fall=C.reset();
while(fall.steps<360&&!fall.falls)C.step(fall,{dir:1});
assert.equal(fall.falls,1);
for(let i=0;i<70;i++)C.step(fall,{dir:0});
assert.equal(fall.floor,0);assert.ok(fall.x<C.path[0][2]);
console.log('Pass → lift → slalom',s.steps,'steps, 16/16 gates, all flowers, penalty and recovery verified');

async function browserRun(name){
  const browser=await require('playwright-core')[name].launch();
  try{
    const page=await browser.newPage({viewport:{width:393,height:852},hasTouch:true});
    const errors=[];page.on('pageerror',err=>errors.push(err.message));
    await page.route('**/*',route=>{
      const file=new URL(route.request().url()).pathname.slice(1);
      if(!/^(?:Alpen\.html|reise\.js|brenner\.js|italia-kulisse\.js|alpen-(game|course)\.js)$/.test(file))return route.abort();
      return route.fulfill({path:path.join(__dirname,file)})
    });
    await page.addInitScript(()=>{
      let now=1000,index=0;const frames=new Map();
      window.requestAnimationFrame=f=>{frames.set(++index,f);return index};
      window.cancelAnimationFrame=i=>frames.delete(i);
      window.pump=(n,ms=1000/60)=>{
        for(let i=0;i<n;i++){
          now+=ms;const set=[...frames.values()];frames.clear();
          for(const fn of set)fn(now)
        }
      };
      window.button=(id)=>document.getElementById(id).click();
      window.key=(code,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code}));
      localStorage.setItem('gb.mix.v1',JSON.stringify({muted:true}))
    });
    const origin='https://alpen.test/Alpen.html?';
    for(const lang of ['de','en','zh']){
      await page.goto(origin+'lang='+lang);
      assert.equal(await page.evaluate(()=>document.documentElement.lang),lang);
      await page.evaluate(()=>{pump(2);button('other');pump(4)});
      for(const [width,height] of [[320,568],[393,852],[568,320],[852,393],[1024,768]]){
        await page.setViewportSize({width,height});
        const bad=await page.evaluate(()=>Array.from(document.querySelectorAll('button,canvas,#hint')).some(el=>{
          if(el.hidden||!el.offsetWidth)return false;
          const b=el.getBoundingClientRect();
          return b.left<-.51||b.right>innerWidth+.51||b.bottom>innerHeight+1||b.height<40&&el.localName==='button';
        }));
        assert.equal(bad,false,[name,lang,width,height].join(' '))
      }
    }
    // Intro, accessible skip and uninterrupted film completion enter the same stage.
    await page.goto(origin+'lang=de');
    assert.equal(await page.evaluate(()=>{pump(2);button('go');pump(8);return document.body.className}),'cinema');
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(()=>{pump(3);return document.body.className}),'play');
    await page.goto(origin+'lang=en');
    assert.equal(await page.evaluate(()=>{pump(2);button('go');pump(660,1000/30);return document.body.className}),'play');
    const padRun=await page.evaluate(()=>{
      const gp={connected:true,axes:[0,0],buttons:Array.from({length:16},()=>({pressed:false}))};
      Object.defineProperty(navigator,'getGamepads',{value:()=>[null,gp]});
      pump(2);gp.axes[0]=.95;pump(22);gp.buttons[0].pressed=true;pump(9);gp.buttons[0].pressed=false;
      gp.buttons[9].pressed=true;pump(2);gp.buttons[9].pressed=false;pump(2);
      if(!Reise.active())throw Error('controller pause');
      gp.axes[0]=0;gp.buttons[0].pressed=true;pump(2);gp.buttons[0].pressed=false;pump(2);
      return !Reise.active()&&document.getElementById('time').textContent!=='0:00.00'
    });
    assert.ok(padRun);
    if(name==='chromium'){
      const cdp=await page.context().newCDPSession(page);
      const touch=touchPoints=>cdp.send('Input.dispatchTouchEvent',{type:touchPoints.length?'touchStart':'touchEnd',touchPoints});
      const points=await page.evaluate(()=>['right','act'].map((id,i)=>{
        const b=document.getElementById(id).getBoundingClientRect();
        return {x:b.x+b.width/2,y:b.y+b.height/2,id:i+1}
      }));
      await touch(points.slice(0,1));await page.evaluate(()=>pump(12));
      await touch(points);await page.evaluate(()=>pump(8));
      assert.equal(await page.locator('.keys .down').count(),2);
      await touch([]);await page.evaluate(()=>pump(3));
      assert.equal(await page.locator('.keys .down').count(),0)
    }
    await page.goto(origin+'lang=de&mode=speed');
    assert.equal(await page.evaluate(()=>document.body.className),'play');
    const result=await page.evaluate(()=>{
      pump(3);key('ArrowRight',true);pump(35);button('pause');const clock=document.getElementById('time');
      const paused=clock.textContent;pump(40);if(paused!==clock.textContent)throw Error('timer moved while paused');
      button('gb-restart');pump(2);
      key('ArrowRight',true);
      let steps=0;
      for(const n of [105,221,333,455,558,670,798,907,1008,1112]){
        while(steps<n){pump(1);steps+=2}
        key('Space',true);key('Space',false)
      }
      pump(90);key('ArrowRight',false);
      if(document.getElementById('act').textContent!=='Einbauen')throw Error('failed traversal');
      key('Space',true);pump(3);key('Space',false);pump(220);
      if(!document.body.classList.contains('ski'))throw Error('failed cable car');
      key('Space',true);pump(720,1000/30);key('Space',false);
      return [document.body.className,+localStorage.getItem('gb.journey.1'),+localStorage.getItem('gb.best.1.alpen')]
    });
    assert.equal(result[0],'result');assert.ok(result[1]&2);assert.ok(result[2]>35);
    assert.ok(await page.evaluate(()=>{
      if(document.getElementById('finishNav').hidden)return false;
      button('finish-levels');pump(2);
      if(!Reise.active()||document.getElementById('gb-italia').disabled)return false;
      button('gb-back');pump(2);
      return !Reise.active()&&document.body.className==='result'
    }));
    assert.match(await page.locator('#copy').textContent(),/Borsti/);
    await page.evaluate(()=>button('other'));
    assert.ok(await page.evaluate(()=>document.getElementById('finishNav').hidden));
    await page.goto(origin+'part=ski&lang=en');
    const run=await page.evaluate(()=>{
      const previous=localStorage.getItem('gb.best.1.alpen');
      localStorage.removeItem('gb.journey.1');
      pump(3);key('Space',true);pump(730,1000/30);
      return !localStorage.getItem('gb.journey.1')&&localStorage.getItem('gb.best.1.alpen')===previous&&+localStorage.getItem('gb.ski.practice.v1')>0
    });
    assert.ok(run);assert.deepEqual(errors,[]);
    console.log(name,'DE/EN/ZH, 5 layouts, cinema, gamepad, pause/restart, full keyboard finish, separate practice verified',result);
  }finally{await browser.close()}
}
module.exports=()=>browserRun(process.argv[2]||'chromium');
if(require.main===module&&process.argv[2])browserRun(process.argv[2]).catch(e=>{console.error(e);process.exitCode=1})
