'use strict';
// Local intercepted origin, no replay uploads. Run with chromium or webkit.
const {join}=require('node:path');
const assert=require('node:assert/strict');
const engine=process.argv[2]||'chromium';
async function check(){
 const browser=await require('playwright-core')[engine].launch();
 try {
  const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  await page.route('**/*',r=>{
   const name=new URL(r.request().url()).pathname.slice(1);
   if(!/^(?:VFR\.html|reise\.js|vfr-[a-z-]+\.js)$/.test(name))return r.abort();
   return r.fulfill({path:join(__dirname,name)})
  });
  await page.addInitScript(()=>{
    localStorage.setItem('gb.mix.v1',JSON.stringify({muted:true}));
    const fns=new Map();let n=0,t=0;
    window.requestAnimationFrame=f=>{fns.set(++n,f);return n};
    window.cancelAnimationFrame=i=>fns.delete(i);
    window.advance=frames=>{for(let i=0;i<frames;i++){t+=1000/60;const batch=Array.from(fns.values());fns.clear();for(const f of batch)f(t)}};
  });
  await page.goto('https://vfr.test/VFR.html?lang=de');
  const advance=frames=>page.evaluate(n=>advance(n),frames);
  const click=id=>page.evaluate(id=>document.getElementById(id).click(),id);
  const states=new Set();
  const shot=async(name,mode)=>{
   await advance(2);
   assert.equal(await page.locator('.scene').getAttribute('data-view'),mode);
   assert.ok(await page.evaluate(()=>['camera','rear','pause','help','gear'].every(id=>{
    const b=document.getElementById(id).getBoundingClientRect();
    return b.width>=20&&b.height>=20&&b.top>=0&&b.left>=0&&b.right<=innerWidth+.1&&b.bottom<=innerHeight+.1
   })),name);
   states.add(await page.evaluate(()=>document.querySelector('#view').toDataURL()));
   if(process.env.CAM_SHOTS)await page.screenshot({path:join(process.env.CAM_SHOTS,'cam-'+engine+'-'+name+'.png')})
  };
  await shot('chase','chase');
  await click('camera');await shot('near','near');
  await page.keyboard.press('c');await shot('cockpit','cockpit');
  const needles=()=>page.evaluate(()=>{
   const c=document.querySelector('#view').getContext('2d');
   return [158,226].map(x=>{
    const p=c.getImageData(x-25,160,52,52).data;
    let x0=0,y0=0,n=0;
    for(let i=0;i<p.length;i+=4)if(p[i]===255&&p[i+1]===98&&p[i+2]===62){x0+=(i/4)%52;y0+=Math.floor(i/4/52);n++}
    return [x0/n,y0/n,n]
   })
  });
  const a=await needles();
  await page.keyboard.down('w');await advance(280);await shot('clocks','cockpit');
  const b=await needles();
  for(let i=0;i<2;i++){
   assert.ok(a[i][2]>20&&b[i][2]>20);
   assert.ok(Math.hypot(a[i][0]-b[i][0],a[i][1]-b[i][1])>5)
  }
  await click('camera');await shot('helmet','helmet');
  await page.keyboard.down('b');await shot('back','rear');
  await page.keyboard.up('b');await shot('return','helmet');
  await page.keyboard.up('w');await click('camera');await shot('pan','pan');
  await click('camera');await shot('again','chase');
  assert.ok(states.size>=6);
  for(const [w,h] of [[320,568],[568,320],[844,390],[1024,768]]){
   await page.setViewportSize({width:w,height:h});
   await click('again');await click('help');
   await page.selectOption('#cameraMode','2');await click('close');
   await shot('dash'+w,'cockpit');
   await click('rear');await shot('reverse'+w,'rear');await click('rear')
  }
  // A passed vehicle is no longer in the forward collision list. It must
  // still be visible at its simulated distance in the rear-view mirror.
  assert.ok(await page.evaluate(async()=>{
   const {createRide}=await import('./vfr-core.js');
   const {createRoad}=await import('./vfr-road.js');
   const ride=createRide();ride.reset();
   const c=document.createElement('canvas');c.width=384;c.height=216;
   const road=createRoad(c,ride),a=ride.fleet.find(x=>!x.front);
   a.done=true;
   ride.m.distance=a.start+55;
   road.render('tour',null,true,2,0,true);
   const pixels=c.toDataURL();
   a.start+=500;road.render('tour',null,true,2,0,true);
   return pixels!==c.toDataURL()
  }));
  assert.deepEqual(errors,[]);
  console.log(engine,'PASS VFR chase default, close chase, cockpit, both needles, helmet, rear, pan, 5 viewport sizes')
 } finally{await browser.close()}
}
if(require.main===module)check().catch(e=>{console.error(e);process.exitCode=1});
module.exports=check;
