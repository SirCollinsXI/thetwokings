'use strict';
// node browser.cjs chromium | webkit
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {readFileSync}=require('node:fs');
const engine=process.argv[2];
assert.ok(['chromium','webkit'].includes(engine));
// Use the same HTTPS origin for all launch queries, as on Pages. file: storage
// isolation varies by browser build. Only the checked-out game and its optional intro can load.
const url='https://harbor.test/Gezeitenbruch';
async function serveFixture(page,errors,allowFilm=()=>false){
  const body=readFileSync(path.join(__dirname,'Gezeitenbruch.html'));
  await page.route(/^https?:/,r=>{
    const req=r.request();
    if(req.url()==='https://harbor.test/reise.js')return r.fulfill({path:path.join(__dirname,'reise.js'),contentType:'application/javascript'});
    if(req.method()==='GET'&&req.isNavigationRequest()&&req.url().split('?')[0]===url)
      return r.fulfill({body,status:200,contentType:'text/html; charset=utf-8'});
    if(allowFilm()&&req.method()==='GET'&&req.url()==='https://harbor.test/Die-letzte-Post.mp4')
      return r.fulfill({path:path.join(__dirname,'Die-letzte-Post.mp4'),contentType:'video/mp4'});
    errors.push('Unexpected request '+req.url());return r.abort();
  });
}

// Keep the real simulation, painting and input handlers. Supply only the frame clock.
function clock(){
  let time=100,queue=[];
  const paint=window.requestAnimationFrame.bind(window);
  window.nextPaint=()=>new Promise(resolve=>paint(resolve));
  window.requestAnimationFrame=fn=>queue.push(fn);
  window.advance=(interval=1000/60)=>{
    const callbacks=queue;queue=[];time+=interval;
    for(const f of callbacks)f(time);
  };
  // Keep the synthetic clock independent of the compositor. A timer alone
  // can queue thousands of canvas draws without presenting them in WebKit.
  window.advanceMany=async count=>{
    for(let i=1;i<=count;i++){
      advance();
      if(i%3===0)await nextPaint();
    }
  };
}
// Installed only on the local game pages. Compute expected hundredths directly
// from ticks rather than using the game's formatting or comparison helpers.
function timingProbe(){
  const el=id=>document.getElementById(id);
  const visible=node=>node.getClientRects().length>0&&getComputedStyle(node).visibility!=='hidden';
  const rect=node=>node.getBoundingClientRect();
  function inside(node,parent){
    const r=rect(node),p=rect(parent);
    if(!visible(node)||r.left<p.left-1||r.right>p.right+1||r.top<p.top-1||r.bottom>p.bottom+1||
       node.scrollWidth>node.clientWidth+1||node.scrollHeight>node.clientHeight+1)
      throw Error('Clipped '+(node.id||node.textContent)+' at '+innerWidth+'×'+innerHeight);
  }
  function separate(a,b){
    if(!visible(a)||!visible(b))return;
    const x=rect(a),y=rect(b);
    if(Math.min(x.right,y.right)>Math.max(x.left,y.left)+1&&Math.min(x.bottom,y.bottom)>Math.max(x.top,y.top)+1)
      throw Error('Overlap '+a.id+' / '+(b.id||b.textContent)+' at '+innerWidth+'×'+innerHeight);
  }
  function value(node,hundredths,signed){
    const label=node.textContent.trim().replace(/\s*s$/,'');
    let expected='—';
    if(hundredths!==null){
      const sign=hundredths<0?'−':signed&&hundredths>0?'+':'';
      expected=sign+(Math.abs(hundredths)/100).toFixed(2).replace('.',',');
    }
    if(label!==expected)throw Error((node.id||'Times cell')+' expected '+expected+', found '+label);
  }
  const elapsed=(ticks,i)=>i<0?0:Math.floor(ticks[i]*100/120);
  window.checkHeader=()=>{
    const bar=document.querySelector('header');
    const buttons=['fiete','personal','worldBtn','sound','restart','pause'].map(el);
    if(bar.getBoundingClientRect().right>innerWidth+1)throw Error('Header wider than viewport');
    buttons.forEach((b,i)=>{
      inside(b,bar);
      for(const other of buttons.slice(i+1))separate(b,other);
      separate(b,document.querySelector('h1'));
    });
  };
  window.watchGates=()=>{
    const route=world.cycle?2:Number(world.high),best=deliveries[route];
    const ref=best?[...best.line.gates]:null,bestTime=best?.time;
    const gates=world.line.gates,banner=el('splitBanner');
    if(visible(banner)||visible(el('times'))||gates.length)throw Error('Stale split at start');
    function checkReference(){
      const run=world.reference;
      if(ref?(!run||run.time!==bestTime||String(run.line.gates)!==String(ref)):run!==null)
        throw Error('Route reference changed during run');
    }
    checkReference();
    function compare(i,sectorCell,netCell,row){
      const total=elapsed(gates,i),part=total-elapsed(gates,i-1);
      const net=ref?total-elapsed(ref,i):null;
      value(sectorCell,ref?part-(elapsed(ref,i)-elapsed(ref,i-1)):null,true);
      value(netCell,net,true);
      if(row){value(row.cells[1],part,false);value(row.cells[3],total,false)}
    }
    window.checkSheet=()=>{
      checkReference();
      const won=world.phase==='won',table=el('times'),panel=el('panel');
      const container=won?el('insights'):panel;
      if(won){
        if(visible(table))throw Error('Detailed splits should not occupy the result screen');
        for(const id of ['resume','race','analyse','suggest'])inside(el(id),panel);
        const plan=world.challenge;
        if(!plan||plan.target!==undefined&&(!el('suggest').textContent.includes('Ziel '+fmt(plan.target)+' s')||
          !el('suggest').textContent.includes(sections[plan.index])||plan.target+plan.gain!==elapsed(gates,3)))
          throw Error('Training goal inconsistent with the clock');
        el('analyse').click();
        if(!container.open)throw Error('Analysis not opened');
        if(plan.detail&&el('training')?.textContent!==plan.detail)throw Error('Missing explanation for training goal');
        table.scrollIntoView({block:'center',behavior:'instant'});
      }
      const rows=table.querySelectorAll('tbody tr');
      if(visible(banner)||rows.length!==4)throw Error('Split panel');
      inside(table,container);
      if(!won)for(const id of ['result','score','logbook'])separate(table,el(id));
      rows.forEach((row,i)=>{
        if(row.cells.length!==5)throw Error('Timing columns');
        for(const cell of row.cells){
          const comparison=[2,4].includes(cell.cellIndex);
          if(comparison&&!ref&&won){
            if(visible(cell))throw Error('No empty delta columns on the first finish');
          }else if(!comparison||ref||visible(cell))inside(cell,table);
        }
        if(i<gates.length)compare(i,row.cells[2],row.cells[4],row);
      });
      if(won){
        el('closeStats').click();
        if(container.open||visible(table)||!visible(el('resume')))throw Error('Back to finish');
      }else for(const b of panel.querySelectorAll('button'))if(visible(b)){
        inside(b,panel);separate(table,b);
      }
    };
    let seen=0,expired=false;
    return ()=>{
      if(world.phase==='won'){
        if(seen!==3||gates.length!==4||gates[3]!==world.line.steps)throw Error('Missing finish split');
        return;
      }
      if(gates.length===seen){
        if(seen&&!expired&&world.line.steps-gates[seen-1]>320){
          if(visible(banner))throw Error('Stale split banner');
          expired=true;
        }
        return;
      }
      const i=seen++;expired=false;
      if(!Number.isInteger(gates[i])||gates[i]<world.line.steps-2)throw Error('Gate tick');
      const x=[502,732,1200][i];
      if(world.p.x<x||world.p.x>x+3)throw Error('Split not at the expected quay flag');
      inside(banner,el('game'));
      for(const id of ['message','perf','level'])separate(banner,el(id));
      const sector=el('splitSector'),net=el('splitNet');
      inside(sector,banner);inside(net,banner);separate(sector,net);
      compare(i,sector,net);
      if(i===0&&world.cycle){
        el('pause').click();el('gb-details').click();window.checkSheet();
        if(ref){
          // Inspect a previous lap, then recover the current pause table.
          el('personal').click();
          el('privateList').querySelector('[data-run]').click();
          if(!visible(el('times')))throw Error('Historical split table missing');
          el('closeStats').click();
          if(world.phase!=='paused')throw Error('History resumed a manually paused race');
          window.checkSheet();
        }
        el('resume').click();
        return true; // Pausing releases the movement pointer.
      }
    };
  };
}
async function cross(){
  const gate=window.watchGates?.();
  const right=document.querySelector('[data-key="right"]');
  const jump=document.querySelector('[data-key="jump"]');
  function touch(button,type,pointerId){
    button.dispatchEvent(new PointerEvent(type,{
      pointerId,pointerType:'touch',bubbles:true,cancelable:true,button:0,
      buttons:type==='pointerdown'?1:0
    }));
  }
  const visited=new Set(),path=world.platforms.slice().sort((a,b)=>a.x-b.x);
  let moving=false,paired=false;
  for(let i=0;i<60*75 && world.phase!=='won';i++){
    const p=world.p,b=p.on;
    let go=true,leap=false;
    if(b){
      visited.add(b);
      if(b.kind==='ferry' && b.travel<5.45)go=p.x<b.x+b.w/2-6;
      else if(p.x>b.x+b.w-7 && p.x<GOAL)leap=true;
    }else{
      const target=path.find(a=>!visited.has(a));
      if(target && p.x>=target.x+target.w/2-1 && target.w<68)go=false;
    }
    if(moving!==go){touch(right,go?'pointerdown':'pointerup',21);moving=go}
    if(leap)touch(jump,'pointerdown',22);
    advance();
    if(leap){
      paired ||= right.classList.contains('down') && jump.classList.contains('down') &&
        world.p.vx>0 && world.p.vy<0;
      touch(jump,'pointerup',22);
    }
    if(world.dips)throw Error('Missed landing at x='+p.x);
    if(gate?.())moving=false;
    if(i%3===0)await nextPaint();
  }
  touch(right,'pointercancel',21);
  const end=world.clock;
  const panel=document.getElementById('panel');
  let frames=0;
  while(panel.hidden&&frames<70){advance();frames++;if(frames%10===0)await nextPaint()}
  if(frames===0||frames===70||end!==world.clock)throw Error('Finish animation or clock');
  window.checkSheet?.();
  if(document.querySelectorAll('#track .collected').length!==world.marks.filter(m=>m.got).length)
    throw Error('Stamp track');
  if(document.getElementById('mailCount').textContent!==world.marks.filter(m=>m.got).length+'/3')
    throw Error('Stamp order');
  const anchor=document.getElementById('anchor');
  if(anchor.hidden||anchor.style.left!==((world.land[4].x+23-START)/(GOAL-START)*100).toFixed(1)+'%')
    throw Error('Checkpoint track');
  return {
    paired,won:world.phase==='won',all:visited.size===path.length,delivered:world.p.parcel,
    result:!document.getElementById('panel').hidden&&document.getElementById('result').textContent
  };
}
// Only this draft has this Cloudflare branch alias. Do not follow redirects
// or execute a stale page while the new build is being published.
async function preview(browser){
  const address='https://prototype-gezeitenbruch-mobi.wuesten-bogen-app.pages.dev/prototypes/gezeitenbruch-mobile/Gezeitenbruch';
  const expected=readFileSync(path.join(__dirname,'Gezeitenbruch.html'));
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.addInitScript(()=>localStorage.setItem('gb.harbor.1.speedrun','1'));
  await page.addInitScript(clock);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.route('**/*',async route=>{
    const request=route.request();
    if(request.url()===new URL('reise.js',address).href)return route.fulfill({path:path.join(__dirname,'reise.js'),contentType:'application/javascript'});
    if(request.url()!==address||request.resourceType()!=='document')return route.abort();
    for(let i=0;i<5;i++){
      if(i)await new Promise(resolve=>setTimeout(resolve,10000));
      try{
        const response=await route.fetch({maxRedirects:0,timeout:8000});
        if(response.ok()&&expected.equals(await response.body()))return route.fulfill({response});
        console.log('Waiting for matching Pages HTML, HTTP',response.status());
      }catch{console.log('Pages preview unavailable, attempt',i+1)}
    }
    return route.abort();
  });
  await page.goto(address,{timeout:95000});
  await page.locator('#go-speed').tap();await page.locator('#go-route1').tap();
  await page.locator('#high').tap();
  assert.ok(await page.evaluate(()=>world.high));
  assert.deepEqual(await page.evaluate(cross),{
    paired:true,won:true,all:true,delivered:true,result:'Paket zugestellt!'
  });
  await page.locator('#race').tap();
  assert.ok(await page.evaluate(()=>world.opponent===deliveries[1]&&!!world.opponent));
  assert.deepEqual(errors,[]);
  console.log('Pages preview PASS',address,'identical HTML, Flut, shadow start');
  await page.close();
}
// Watch the actual Web Audio sources without replacing decoding or playback.
function listen(){
  window.sounds=[];
  const outputs=new WeakMap(),connect=AudioNode.prototype.connect;
  AudioNode.prototype.connect=function(destination,...args){
    outputs.set(this,destination);
    return connect.call(this,destination,...args);
  };
  const play=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...args){
    window.soundContext=this.context;
    if(this.loop&&this.buffer.duration>30)window.scoreBus=outputs.get(this);
    if(this.loop&&this.buffer.duration>5&&this.buffer.duration<10)window.tideBus=outputs.get(this);
    if(this.loop&&this.buffer.duration>5&&this.buffer.duration<10)
      window.fxBus=outputs.get(outputs.get(this));
    sounds.push({duration:this.buffer.duration,loop:this.loop,start:args[1]||0,
      rate:this.playbackRate.value,level:outputs.get(this)?.gain?.value,
      from:this.loopStart,to:this.loopEnd});
    return play.apply(this,args);
  };
}
async function checkMix(browser){
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await serveFixture(page,errors);
  await page.addInitScript(()=>localStorage.setItem('gb.harbor.1.speedrun','1'));
  await page.addInitScript(clock);await page.addInitScript(listen);
  await page.goto(url+'?route=cycle&perf=1');
  const tap=async selector=>{
    const rect=await page.locator(selector).boundingBox();
    assert.ok(rect);
    await page.touchscreen.tap(rect.x+rect.width/2,rect.y+rect.height/2);
  };
  const state=async expected=>page.waitForFunction(value=>window.soundContext?.state===value,expected,
    {polling:30,timeout:6000});
  const waitFor=fn=>page.waitForFunction(fn,null,{polling:35,timeout:6000});
  assert.ok(await page.evaluate(()=>world.cycle&&!sounds.length&&!window.soundContext));
  assert.ok(await page.evaluate(()=>$('musicToggle').getAttribute('aria-pressed')==='true'&&
    $('musicVolume').value==='30'&&$('sfxVolume').value==='100'&&$('volume').value==='55'&&
    $('timeClick').checked&&localStorage.getItem('gb.mix.v1')===null),'Default mix without writing on load');
  await tap('[data-key="jump"]');
  await page.evaluate(()=>{advance();advance()});
  await state('running');
  await waitFor(()=>sounds.filter(s=>s.loop).length===3);
  assert.ok(await page.evaluate(()=>{
    const loops=sounds.filter(s=>s.loop).sort((a,b)=>a.duration-b.duration);
    return Math.abs(scoreBus.gain.value-.30*.58)<.002&&loops.length===3&&
      loops.every((s,i)=>s.start===s.from&&Math.abs(s.to-s.from-[2.88,6.86,32][i])<.001);
  }));
  await tap('#restart');
  await tap('#sound');
  await tap('#mute');await state('suspended');
  await page.locator('#volume').fill('32');
  assert.equal(await page.locator('#percent').textContent(),'32 %');
  await state('running');
  await tap('#done');await state('suspended');
  await tap('[data-key="jump"]');
  await page.evaluate(()=>{advance();advance()});
  await state('running');
  await page.evaluate(()=>{for(let i=0;i<60;i++)advance()});
  assert.ok(await page.evaluate(()=>sounds.some(s=>!s.loop&&s.duration>.38&&s.duration<.5)),'wood landing');
  // Lose focus, then return via the overlay without needing a movement key.
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
  await state('suspended');
  assert.ok(await page.evaluate(()=>world.phase==='paused'));
  await tap('#gb-resume');await state('running');
  await tap('#sound');
  assert.ok(await page.evaluate(()=>{
    const t=world.clock,w=world.water;
    for(let i=0;i<60;i++)advance();
    return world.phase==='paused'&&world.clock===t&&world.water===w;
  }));
  await tap('#closeMix');
  assert.ok(await page.evaluate(()=>world.phase==='run'));
  await page.keyboard.down('d');
  await page.evaluate(()=>{for(let i=0;i<110;i++)advance()});
  await page.keyboard.up('d');
  assert.ok(await page.evaluate(()=>world.dips===1&&sounds.some(s=>!s.loop&&s.duration<.32)&&
    sounds.some(s=>!s.loop&&s.duration>.55)),'step and splash');
  assert.ok(await page.evaluate(()=>{
    const splashes=sounds.filter(s=>!s.loop&&s.duration>.55);
    const power=world.dunk.power;
    return splashes.length===1&&Math.abs(splashes[0].rate-(1.14-.34*power))<.001&&
      Math.abs(splashes[0].level-(.51+.39*power))<.001;
  }),'A single impact controls the pitch and level of the splash');
  await tap('#restart');await state('suspended');
  assert.ok(await page.evaluate(()=>world.cycle&&world.clock===0&&sounds.filter(s=>s.loop).length===3));
  // The channels share one master. Muting either leaves the other running.
  await tap('#sound');
  assert.equal(await page.locator('#musicToggle').getAttribute('aria-pressed'),'true');
  await waitFor(()=>window.scoreBus?.gain.value>.01&&window.fxBus?.gain.value>.95);
  assert.ok(await page.evaluate(()=>{
    const track=sounds.find(s=>s.loop&&s.duration>30);
    return track&&track.from>=.125&&track.from===track.start&&Math.abs(track.to-track.from-32)<.001;
  }),'Guarded 32 s soundtrack loop');
  await waitFor(()=>window.tideBus&&Math.abs(tideBus.gain.value-.33)<.002);
  await page.locator('#musicVolume').fill('42');
  await page.locator('#sfxVolume').fill('68');
  await waitFor(()=>Math.abs(scoreBus.gain.value-.42*.58)<.002&&Math.abs(fxBus.gain.value-.68)<.002);
  await tap('#sfxToggle');
  await waitFor(()=>fxBus.gain.value<.001&&scoreBus.gain.value>.2);
  assert.ok(await page.locator('#timeClick').isDisabled());
  await tap('#mute');await state('suspended');
  await tap('#sfxToggle');await state('suspended');
  await tap('#mute');await state('running');
  await tap('#musicToggle');
  await waitFor(()=>scoreBus.gain.value<.001&&fxBus.gain.value>.65);
  await tap('#timeClick');
  const before=await page.evaluate(()=>sounds.length);
  await tap('#timeClick');
  assert.ok(await page.evaluate(n=>sounds.length===n+1&&!sounds[n].loop,before));
  await tap('#musicToggle');
  await tap('#sfxToggle');
  await tap('#done');
  await state('suspended');
  await tap('[data-key="jump"]');
  await page.evaluate(()=>{advance();advance()});
  await state('running');
  const count=await page.evaluate(()=>sounds.length);
  await page.evaluate(()=>{for(let i=0;i<60;i++)advance()});
  assert.equal(await page.evaluate(()=>sounds.length),count,'Muted SFX must not play at landing');
  await tap('#restart');
  await page.setViewportSize({width:568,height:320});
  await tap('#sound');
  await waitFor(()=>scoreBus.gain.value>.2&&fxBus.gain.value<.001);
  assert.ok(await page.evaluate(()=>{
    const box=document.getElementById('mix');
    return box.scrollHeight<=box.clientHeight+1&&box.scrollWidth<=box.clientWidth+1&&
      document.getElementById('musicVolume').value==='42'&&
      document.getElementById('sfxVolume').value==='68'&&
      sounds.filter(s=>s.loop).length===3;
  }),'One music source, no mixer clipping and levels kept on restart');
  await tap('#musicToggle');await state('suspended');
  await tap('#sfxToggle');await state('running');
  await tap('#timeClick');
  await tap('#mute');
  await tap('#done');
  await page.reload();
  await tap('#sound');
  assert.ok(await page.evaluate(()=>!window.soundContext&&!sounds.length&&
    $('mute').textContent==='Ton an'&&$('volume').value==='32'&&!$('timeClick').checked&&
    $('musicToggle').getAttribute('aria-pressed')==='false'&&$('musicVolume').value==='42'&&
    $('sfxToggle').getAttribute('aria-pressed')==='true'&&$('sfxVolume').value==='68'),
    'Reload keeps mute, switches and levels without starting audio');
  await tap('#mute');
  await waitFor(()=>sounds.filter(s=>s.loop).length===2&&Math.abs(fxBus.gain.value-.68)<.002);
  assert.ok(await page.evaluate(()=>!window.scoreBus),'Music stays off after unmuting the master');
  await tap('#musicToggle');await tap('#sfxToggle');
  await tap('#done');
  await page.reload();
  await tap('[data-key="jump"]');
  await page.evaluate(()=>{advance();advance()});
  await waitFor(()=>Math.abs(window.scoreBus?.gain.value-.42*.58)<.002&&window.fxBus?.gain.value===0);
  assert.ok(await page.locator('#timeClick').isDisabled());
  console.log(engine,'Mixer PASS · first input, 32 s loop, restart, master, independent levels and watch on reload');
  assert.deepEqual(errors,[]);
  console.log(engine,'Hafenton PASS · both loops, steps, landing, splash, mute, volume, pause, blur, restart');
  await page.close();
}
// Wall-clock cost of the synchronous button action only, excluding physical
// input latency, display scanout and the synthetic animation clock.
async function retryCheck(){
  const button=document.querySelector('[data-key="jump"]'),times=[];
  const fire=type=>button.dispatchEvent(new PointerEvent(type,{
    pointerId:77,pointerType:'touch',button:0,bubbles:true,cancelable:true
  }));
  for(const route of [false,true,'cycle']){
    start(route);
    for(let i=0;i<10;i++){
      advance();
      fire('pointerdown');fire('pointercancel');fire('lostpointercapture');advance(17);
      if(world.phase!=='ready'||world.clock||world.line.steps||queued)throw Error('Cancelled jump started timer');
      fire('pointerdown');fire('pointerup');fire('lostpointercapture');advance(17);
      if(world.phase!=='run'||world.p.vy>=0)throw Error('Lost a short tap');
      fire('pointerdown');
      const before=performance.now();
      $('restart').click();
      times.push(performance.now()-before);
      fire('pointerup');advance();advance(17);
      if(routeOf(world)!==route||world.phase!=='ready'||world.clock||world.line.steps||
         world.dips||queued||pressed('jump')||world.p.on!==world.land[0])throw Error('Unclean restart');
      await nextPaint();
    }
  }
  times.sort((a,b)=>a-b);
  return {runs:times.length,median:(times[14]+times[15])/2,p95:times[28],max:times[29]};
}
// Exercise the real frame loop at a known step cadence. No player teleport
// or manual writes to the contact state. The reference replay remains dry.
async function fallCheck(route){
  $(route).click();advance();
  const right=document.querySelector('[data-key="right"]');
  right.dispatchEvent(new PointerEvent('pointerdown',{button:0,pointerId:66,pointerType:'touch',bubbles:true,buttons:1}));
  const advanceTicks=async n=>{
    for(let i=0;i<n;i++){
      advance(1000/120+.00001);
      if(i%12===11)await nextPaint();
    }
  };
  await advanceTicks(route==='cycle'?277:176);
  const s=world,hit=s.dunk;
  if(!hit||!s.fall||s.dips!==1||!hit.parcel||hit.vx!==84||hit.t!==s.t)throw Error('Missing water entry');
  right.dispatchEvent(new PointerEvent('pointerup',{pointerId:66,pointerType:'touch',bubbles:true}));
  await advanceTicks(40);
  const x=round(hit.x-camera),y=round(s.water+offset);
  const pixels=g.getImageData(x-18,y-12,44,12).data;
  let redPixels=0;
  for(let i=0;i<pixels.length;i+=4)if(pixels[i]===227&&pixels[i+1]===83&&pixels[i+2]===60)redPixels++;
  if(redPixels<14)throw Error('Floating red hat missing');
  const time=s.t,steps=s.line.steps;
  pause();advance(240);pause();advance();
  if(s.t!==time||s.line.steps!==steps||s.dunk!==hit)throw Error('Impact advanced during pause');
  await advanceTicks(33);
  if(!s.fall||hit.rescued!==null)throw Error('Too early at dock');
  await advanceTicks(1);
  if(s.fall||s.dunk!==hit||hit.rescued!==s.t||s.p.on!==s.land[0]||
     !s.p.parcel||s.dips!==1||s.line.steps!==steps+34)throw Error('Rescue timing or cargo changed');
  await advanceTicks(60);
  if(s.dunk)throw Error('Stale impact');
  restart();
  if(world.dunk||world.dips||world.line.steps)throw Error('Stale impact on restart');
  return hit.power;
}
async function checkFiete(browser){
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await serveFixture(page,errors);
  await page.addInitScript(()=>localStorage.setItem('gb.harbor.1.speedrun','1'));
  await page.addInitScript(clock);await page.addInitScript(listen);
  await page.goto(url+'?route=cycle');
  await page.locator('#mission').tap();
  assert.ok(await page.evaluate(()=>$('deck').open&&!$('jobPane').hidden&&$('mailList').children.length===3));
  await page.locator('#touchTab').tap();
  await page.locator('#leftHand').check();
  await page.locator('#lead').uncheck();
  await page.evaluate(()=>{
    $('keySize').value='110';$('keySize').dispatchEvent(new Event('change'));
    $('inset').value='5';$('inset').dispatchEvent(new Event('change'));
  });
  await page.locator('#saveKeys').tap();
  await page.reload();
  assert.ok(await page.evaluate(()=>{
    const x=k=>document.querySelector('[data-key='+k+']').getBoundingClientRect().x;
    return keyPrefs.keySize===110&&keyPrefs.inset===5&&!keyPrefs.lead&&x('jump')<x('left')&&x('left')<x('right');
  }));
  await page.locator('#fiete').tap();
  assert.ok(await page.evaluate(()=>!$('dynamic').checked&&$('method').textContent.includes('Speedrun')));
  await page.locator('[data-sector="1"]').tap();
  assert.ok(await page.evaluate(()=>$('startNote').textContent.includes('Tempo und Tide')));
  await page.locator('#dynamic').check();
  await page.locator('#touchTab').tap();
  await page.locator('#coachTab').tap();
  assert.ok(await page.evaluate(()=>$('dynamic').checked&&$('method').textContent.includes('Fähre')));
  await page.locator('#dynamic').uncheck();
  await page.locator('#beginPractice').tap();
  assert.ok(await page.evaluate(async()=>{
    const s=world;
    advance();advance();
    if(s.phase!=='ready'||s.line.steps!==679||s.practice.from!==679||s.inputs||s.clock<5||s.p.x<502)return false;
    const tape=atob(dlhTape());
    for(let n=679;n<1007;n++){
      if(n===720){
        $('fiete').click();advance(240);$('deckClose').click();advance();
        if(s.line.steps!==n||s.phase!=='run')return false;
      }
      const code=tape.charCodeAt(n);
      held.add('KeyD');queued=!!(code&4);advance(1000/120+.000001);
      if(n%12===0)await nextPaint();
    }
    const score=$('score').textContent;
    return score.includes('Trainingsbestzeit · 2,74 s')&&!/Klassik|Dynamik/.test(score)&&
      s.phase==='won'&&s.practice.time===274&&s.practice.diff===0&&!s.record&&!deliveries[2]&&
      !localStorage.getItem('gb.tides.1.cycle')&&!$('panel').hidden&&!$('shell').classList.contains('finished');
  }),'Original race input must produce the exact sector with no saved score');
  await page.locator('#resume').tap();
  assert.ok(await page.evaluate(()=>world.practice.from===679&&world.line.steps===679));
  await page.setViewportSize({width:568,height:320});
  await page.locator('#fiete').tap();
  await page.locator('[data-sector="0"]').tap();
  await page.locator('#dynamic').tap();
  await page.locator('#showPacer').uncheck();
  assert.ok(await page.evaluate(()=>$('beginPractice').getBoundingClientRect().bottom<=innerHeight&&
    $('deckBody').scrollWidth<=$('deckBody').clientWidth+1));
  await page.locator('#beginPractice').tap();
  assert.ok(await page.evaluate(async()=>{
    const hop=async hold=>{
      restart();advance();queued=true;
      if(hold)held.add('Space');
      await advanceMany(18);
      return world.p.y;
    };
    const short=await hop(false),high=await hop(true);
    return world.practice.flex&&short>high+10&&!world.record&&logs[2].count===0;
  }),'Variable jump tap and hold must produce distinct heights');
  await page.locator('#fiete').tap();
  assert.ok(await page.evaluate(()=>$('dynamic').checked&&!$('showPacer').checked&&!world.opponent&&
    segmentChoice===0&&referenceRun.ai));
  await page.locator('#deckClose').tap();
  await page.locator('#leave').tap();
  assert.ok(await page.evaluate(()=>world.cycle&&!world.practice&&!world.opponent&&world.inputs.length===MAX_TICKS&&world.line.steps===0));
  await page.locator('#fiete').tap();
  assert.ok(await page.evaluate(()=>!$('dynamic').checked&&$('showPacer').checked));
  await page.locator('#deckClose').tap();
  await page.goto(url+'?route=cycle&ghost=dlh&training=3');
  assert.ok(await page.evaluate(()=>world.practice?.from===1007&&world.practice.gate===2&&
    world.opponent.ai&&world.phase==='ready'&&$('hint').textContent==='DLH · 5,57 s'));
  await page.locator('#leave').tap();
  await page.locator('#sound').tap();
  await page.waitForFunction(()=>sounds.filter(s=>s.loop).length===3,null,{polling:40,timeout:6000});
  await page.locator('#done').tap();
  await page.locator('[data-key="jump"]').tap();
  await page.evaluate(()=>advanceMany(90));
  const delivered=await page.evaluate(cross);
  assert.ok(delivered.won&&delivered.delivered);
  assert.ok(await page.evaluate(async()=>{
    await nextPaint();advance();
    const sheet=$('landscape'),data=()=>sheet.toDataURL(),ticks=world.line.steps;
    if(!ticketLight||!sounds.some(v=>!v.loop&&Math.abs(v.rate-.78)<.001))return false;
    const before=data();advance(800);
    if(before===data())return false;
    advance(8300);
    const settled=data();advance(300);
    return settled===data()&&!ticketLight&&ticks===world.line.steps&&world.phase==='won';
  }),'Lighthouse switch, rotating light, frozen clock and quiet ticket after two turns');
  await page.locator('#fiete').tap();
  assert.ok(await page.evaluate(()=>{
    const select=$('pacerChoice');
    if(select.options.length!==2||referenceRun.name!=='Mein Geist')return false;
    select.selectedIndex=1;select.dispatchEvent(new Event('change'));
    return referenceRun.ai&&referenceRun.line.steps===2273;
  }),'Chooser must offer both the recorded ghost and the DLH reference');
  console.log(engine,'Lighthouse PASS · relight, beam and resting ticket, selectable personal ghost');
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(engine,'Fiete PASS · letters, controls after reload, touch, practice, exact splits, no writes, variable jump');
}

// A clean install enters the story. Other fixtures use an unlocked Speedrun profile.
async function checkStory(browser){
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  let requestedFilm=false;await serveFixture(page,errors,()=>requestedFilm);
  await page.addInitScript(clock);await page.addInitScript(listen);
  await page.goto(url+'?route=cycle&ghost=dlh&training=3');
  assert.ok(await page.evaluate(()=>world.story&&world.cycle&&!world.practice&&!world.opponent));
  await page.goto(url+'?play=1&mode=speed');
  assert.ok(await page.evaluate(()=>!unlocked&&world.story&&world.cycle&&$('low').hidden&&$('high').hidden));
  await page.locator('#pause').tap();
  assert.ok(await page.locator('#gb-speed').isDisabled());
  assert.match(await page.locator('#gbPause .gbFoot').textContent(),/erste Paket/);
  await page.locator('#gb-resume').tap();
  assert.ok(await page.evaluate(()=>world.story&&world.phase==='ready'&&!localStorage.getItem('gb.harbor.1.speedrun')));
  await page.goto(url+'?play=1');
  assert.ok(await page.evaluate(()=>world.story&&world.cycle&&$('shell').classList.contains('story')&&$('low').hidden&&$('high').hidden&&$('toFranken').hidden));
  for(const id of ['time','worldBtn','personal','splitBanner','speedrunNext'])
    assert.equal(await page.locator('#'+id).isVisible(),false,id);
  await page.locator('#fiete').tap();
  assert.equal(await page.locator('#speedrun').isVisible(),false);
  await page.locator('#gameLanguage').selectOption('zh');
  assert.match(await page.locator('#travel').getAttribute('href'),/Reisepost.html\?lang=zh$/);
  assert.ok(await page.evaluate(()=>!$('introVideo').getAttribute('src')));
  requestedFilm=true;await page.locator('#introButton').tap();
  assert.ok(await page.evaluate(()=>$('introDialog').open&&world.line.steps===0));
  await page.locator('#skipIntro').tap();
  assert.ok(await page.evaluate(()=>$('deck').open&&!$('introDialog').open&&!$('introVideo').getAttribute('src')));
  assert.ok(await page.evaluate(()=>document.documentElement.lang.startsWith('zh')&&/[一-鿿]/u.test($('jobTab').textContent)));
  await page.locator('#deckClose').tap();
  await page.reload();
  assert.ok(await page.evaluate(()=>gameLang==='zh'&&world.story));
  await page.goto(url+'?route=cycle&lang=en');
  assert.ok(await page.evaluate(()=>gameLang==='en'&&document.documentElement.lang==='en'&&$('high').textContent!=='Flut'));
  await page.goto(url+'?route=cycle&lang=de');
  await page.locator('#sound').tap();
  await page.waitForFunction(()=>sounds.filter(s=>s.loop).length===3,null,{polling:40,timeout:6000});
  await page.locator('#done').tap();
  await page.locator('[data-key="jump"]').tap();
  await page.evaluate(()=>advanceMany(90));
  const delivered=await page.evaluate(cross);
  assert.ok(delivered.won&&delivered.delivered);
  assert.ok(await page.evaluate(()=>{
    const paper=sounds.filter(v=>!v.loop&&Math.abs(v.level-.56)<.001);
    return world.story&&!localStorage.getItem('gb.tides.1.cycle')&&logs[2].count===0&&
      !sounds.some(v=>!v.loop&&Math.abs(v.level-.58)<.001)&&paper.length>0&&
      paper.length===world.marks.filter(m=>m.got).length;
  }),'A story delivery sounds each letter once, without timing clicks or a ranked run');
  assert.ok(await page.evaluate(()=>!$('toFranken').hidden&&/Franken.html[?]lang=de$/.test($('toFranken').href)&&$('other').textContent.includes('Franken')));
  await page.locator('#speedrunNext').check();
  await page.locator('#resume').tap();
  assert.ok(await page.evaluate(()=>!world.story&&world.phase==='ready'&&!$('low').hidden&&!$('high').hidden));
  await page.locator('#low').tap();
  assert.ok(await page.evaluate(()=>!world.cycle&&!world.high));
  await page.locator('#high').tap();
  assert.ok(await page.evaluate(()=>!world.cycle&&world.high));
  assert.ok(await page.locator('#time').isVisible());
  await page.reload();
  assert.ok(await page.evaluate(()=>!world.story&&gameLang==='de'));
  await page.locator('#fiete').tap();
  await page.locator('#speedrun').uncheck();
  await page.locator('#deckClose').tap();
  await page.reload();
  assert.ok(await page.evaluate(()=>world.story));
  await page.locator('#pause').tap();
  assert.ok(await page.locator('#gb-speed').isEnabled());
  await page.locator('#gb-speed').tap();
  assert.ok(await page.evaluate(()=>!world.story&&world.cycle&&world.phase==='ready'&&!$('high').hidden));
  await page.goto(url+'?play=1&mode=speed');
  assert.ok(await page.evaluate(()=>!world.story&&!$('low').hidden&&localStorage.getItem('gb.harbor.1.speedrun')==='0'));
  console.log(engine,'Speedrun PASS · pause and direct links respect first delivery and saved preference');
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(engine,'Story PASS · language, delivery, paper, Speedrun opt-in and saved preference');
}

async function checkPost(browser){
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('request',req=>{if(!req.url().startsWith('file:'))errors.push(req.url())});
  await page.addInitScript(()=>window.requestAnimationFrame=()=>1);
  await page.goto(pathToFileURL(path.join(__dirname,'Reisepost.html')).href);
  for(const lang of ['en','zh','de']){
    await page.selectOption('#lang',lang);await page.reload();
    assert.equal(await page.locator('#lang').inputValue(),lang);
    for(const [width,height] of [[320,568],[568,320],[390,844],[844,390],[1024,730]]){
      await page.setViewportSize({width,height});
      assert.ok(await page.evaluate(()=>{
        for(let i=0;i<3;i++){
          fit();start(i);
          if(document.body.scrollWidth>innerWidth||document.body.scrollHeight>innerHeight)return false;
          if([...tabs,$('up'),$('info')].some(el=>el.scrollWidth>el.clientWidth+2))return false;
          panel('help');
          if($('veil').scrollHeight>$('veil').clientHeight+3)return false;
          panel('');
        }
        return true;
      }),[lang,width,height].join(' '));
    }
  }
  await page.setViewportSize({width:390,height:844});await page.evaluate(()=>{fit();start(0)});
  // Recorded inputs as [buttons, ticks]. Bit 1 moves right, bit 2 jumps.
  const journeys=[
    [[2,82],[6,1],[2,73],[0,54],[6,1],[2,151],[6,1],[2,62],[0,105],[6,1],[2,138]],
    [[2,78],[6,1],[2,82],[0,83],[6,1],[2,162],[0,193],[6,1],[2,198]],
    [[2,66],[6,1],[2,85],[0,20],[6,1],[2,191],[6,1],[2,98],[0,20],[6,1],[2,158]]
  ];
  for(const [index,tape] of journeys.entries()){
    // Reloading after changing the language can restore focus to the picker.
    // Send gameplay keys to the canvas, then use the real continuation button.
    await page.locator('#view').focus();
    assert.deepEqual(await page.evaluate(()=>[level,t,mode,document.activeElement.id]),[index,0,'','view']);
    let last=0;
    for(const [buttons,count] of tape){
      if((buttons^last)&2)await page.keyboard[buttons&2?'down':'up']('ArrowRight');
      if((buttons^last)&4)await page.keyboard[buttons&4?'down':'up']('Space');
      const input=await page.evaluate(count=>{
        const mask=held;
        for(let n=0;n<count;n++)tick(held&3);
        draw();
        return mask;
      },count);
      assert.equal(input,buttons,'Biome '+index+' · keyboard input');
      last=buttons;
    }
    await page.keyboard.up('ArrowRight');
    const finish=await page.evaluate(()=>({mode,cp,level,t,x:p.x,y:p.y}));
    assert.ok(finish.mode==='won'&&finish.cp===1,JSON.stringify(finish));
    await page.locator('#cont').press('Enter');
    assert.equal(await page.evaluate(()=>level),(index+1)%journeys.length);
  }
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(engine,'Reisepost PASS · 45 layouts, three languages, three deliveries');
}

async function run(){
  let browser=await require('playwright-core')[engine].launch({headless:true});
  try{
    for(const [width,height,high] of [[844,390,true],[390,844,false]]){
      const errors=[];
      async function harborPage(storageState){
        const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,storageState});
        page.on('pageerror',err=>errors.push(err.message));
        await serveFixture(page,errors);
        await page.emulateMedia({reducedMotion:'no-preference'});
        await page.addInitScript(()=>localStorage.setItem('gb.harbor.1.speedrun','1'));
        await page.addInitScript(clock);
        await page.addInitScript(timingProbe);
        await page.goto(url+'?play=1');
        return page;
      }
      let page=await harborPage();
      assert.equal(await page.locator('#perf').isVisible(),false);
      const tap=async selector=>{
        const box=await page.locator(selector).boundingBox();
        assert.ok(box);
        await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
      };
      await tap(high?'#high':'#low');
      assert.equal(await page.evaluate(()=>world.high),high);
      const layout=await page.evaluate(()=>{
        checkHeader();
        const el=document.querySelector('canvas'), scene=el.getBoundingClientRect();
        const pixels=el.getContext('2d').getImageData(0,0,el.width,el.height);
        const palette=new Set(new Uint32Array(pixels.data.buffer));
        return {
          painted:palette.size>=12,
          space:scene.width>300 && scene.height>170,
          fits:[...document.querySelectorAll('footer button')].every(b=>{
            const r=b.getBoundingClientRect();
            return r.width>=55 && r.height>=55 && r.left>=0 && r.right<=innerWidth+1 &&
              r.bottom<=innerHeight+1 && (innerWidth>innerHeight
                ? (b.dataset.key==='jump'?r.left>=scene.right:r.right<=scene.left)&&r.top>=scene.top
                : r.top>=scene.bottom);
          })
        };
      });
      assert.deepEqual(layout,{painted:true,space:true,fits:true});
      // Playwright's touchscreen sends a genuine single tap. Two concurrent
      // fingers below are simulated DOM events and do not test physical hardware.
      // Present the selected route once before tapping on a rotated viewport.
      await page.evaluate(async()=>{
        await nextPaint();
        window.tapTrace=[];
        const pad=document.querySelector('[data-key="jump"]');
        for(const type of ['pointerdown','pointerup','pointercancel','lostpointercapture','touchstart','touchend','touchcancel'])
          pad.addEventListener(type,()=>tapTrace.push([type,queued,jumpTouches.size]),{once:true,passive:true});
      });
      await tap('[data-key="jump"]');
      const tapped=await page.evaluate(()=>{
        const pending=queued;
        advance();advance();
        return {pending,phase:world.phase,vy:world.p.vy,steps:world.line.steps,events:tapTrace};
      });
      console.log(engine,width+'x'+height,'Jump tap',JSON.stringify(tapped));
      assert.ok(tapped.pending&&tapped.vy<0,JSON.stringify(tapped));
      assert.ok(await page.evaluate(()=>{
        if(world.delayed)return false;
        const before=world.line.steps,partial=debt;
        advance(135);
        if(world.delayed||world.line.steps-before!==10)return false;
        // A manual pause must not discard the remainder of a slow frame.
        pause();advance(530);pause();advance();advance(17);
        const used=(world.line.steps-before)*STEP+debt-partial;
        if(world.delayed||Math.abs(used-.152)>1e-8||debt>=STEP)return false;
        const caughtUp=world.line.steps;
        advance(345);
        return world.delayed&&world.line.steps>caughtUp&&world.line.steps-caughtUp<=10;
      }),'A stall over the catch-up budget must remove public eligibility');
      await tap('#restart');
      assert.ok(await page.evaluate(()=>{
        advance();advance(135);
        return world.phase==='ready'&&world.t===0&&!world.delayed;
      }),'A gap while idle must not invalidate a fresh attempt');
      // Slide the captured direction pointer across to the other key mid-jump.
      assert.ok(await page.evaluate(()=>{
        const [left,right,jump]=document.querySelectorAll('[data-key]');
        const box=left.getBoundingClientRect();
        const fire=(button,type,id)=>button.dispatchEvent(new PointerEvent(type,{
          pointerId:id,pointerType:'touch',button:0,buttons:1,bubbles:true,cancelable:true,
          clientX:box.left+box.width/2,clientY:box.top+box.height/2
        }));
        fire(right,'pointerdown',41);fire(jump,'pointerdown',42);fire(right,'pointermove',41);
        advance();advance();
        const ok=left.classList.contains('down')&&!right.classList.contains('down')&&
          jump.classList.contains('down')&&world.p.vx<0&&world.p.vy<0;
        fire(right,'pointercancel',41);fire(jump,'pointercancel',42);
        return ok&&!left.classList.contains('down')&&!jump.classList.contains('down');
      }));
      await tap('#restart');
      // A shared jump action has one rising edge, even with multiple fingers.
      assert.ok(await page.evaluate(()=>{
        const jump=document.querySelector('[data-key="jump"]');
        const fire=(type,id)=>jump.dispatchEvent(new PointerEvent(type,{
          pointerId:id,pointerType:'touch',button:0,bubbles:true,cancelable:true
        }));
        fire('pointerdown',61);const first=queued;queued=false;
        fire('pointerdown',62);const second=!queued;
        fire('pointerup',61);const held=jump.classList.contains('down');
        fire('pointercancel',62);const released=!jump.classList.contains('down');
        fire('pointerdown',63);const rearmed=queued;
        fire('pointerup',63);queued=false;
        return first&&second&&held&&released&&rearmed;
      }));
      // Real browser keyboard events, including two aliases for one action.
      await page.keyboard.down('ArrowRight');
      await page.keyboard.down('d');
      await page.keyboard.up('ArrowRight');
      assert.ok(await page.locator('[data-key="right"]').evaluate(b=>b.classList.contains('down')));
      await page.keyboard.up('d');
      assert.ok(await page.locator('[data-key="right"]').evaluate(b=>!b.classList.contains('down')));
      await tap('#restart');
      assert.ok(await page.locator('#anchor').evaluate(el=>el.hidden));
      const result=await page.evaluate(cross);
      assert.deepEqual(result,{paired:true,won:true,all:true,delivered:true,result:'Paket zugestellt!'});
      assert.match(await page.locator('#logbook').textContent(),high?/Ebbe.*Goldschal/:/Flut.*Goldschal/);
      // Check the optional race UI even on short screens before a rematch.
      await page.setViewportSize(high?{width:568,height:320}:{width:320,height:568});
      await page.evaluate(()=>window.checkSheet());
      assert.ok(await page.evaluate(()=>{
        const panel=document.getElementById('panel').getBoundingClientRect();
        return [...document.querySelectorAll('#panel button')].filter(b=>b.getClientRects().length).every(b=>{
          const r=b.getBoundingClientRect();
          return r.width>=44&&r.height>=40&&r.left>=panel.left&&r.right<=panel.right&&
            r.top>=panel.top&&r.bottom<=panel.bottom;
        });
      }),'Clipped finish actions');
      assert.ok(await page.evaluate(()=>{
        const line=document.getElementById('suggest');
        const sample=line.cloneNode(true);
        sample.style.position='absolute';sample.style.width=line.clientWidth+'px';
        sample.style.visibility='hidden';
        sample.innerHTML='<span>Ziel <b>19,36 s</b></span> · <span>Leuchtturm −0,09 s</span>';
        line.after(sample);
        const [time,leg]=[...sample.children].map(node=>node.getBoundingClientRect());
        const fits=sample.scrollWidth<=sample.clientWidth+1&&Math.abs(time.y-leg.y)<1;
        sample.remove();return fits;
      }),'Training goal must fit on one line on small phones');
      await page.setViewportSize({width,height});
      await tap('#race');
      assert.ok(await page.evaluate(()=>{
        const start=world.t;
        for(let i=0;i<45;i++)advance();
        return world.opponent===deliveries[Number(world.high)]&&world.line.steps===0&&
          world.t===start&&!document.getElementById('pace').hidden;
      }));
      await tap('[data-key="jump"]');
      assert.ok(await page.evaluate(()=>{
        for(let i=0;i<35;i++)advance();
        return shadow(world).x>world.p.x+30&&world.p.y<116;
      }));
      await tap('#pause');
      assert.equal(await page.locator('#race').textContent(),'Solo weiter');
      assert.equal(await page.locator('#times').isVisible(),false);
      await tap('#gb-restart');
      assert.equal(await page.evaluate(()=>!!world.opponent&&world.phase==='ready'),true);
      const race=await page.evaluate(cross);
      assert.match(race.result,/^Ziel · /);
      assert.deepEqual({...race,result:result.result},result);
      assert.equal(await page.evaluate(()=>[1,3,4].every(n=>world.line.splits[n]>0)),true);
      await tap('#other');
      assert.equal(await page.evaluate(()=>world.high),!high);
      assert.equal(await page.evaluate(()=>world.opponent===null),true);
      assert.deepEqual(await page.evaluate(cross),result);
      assert.match(await page.locator('#logbook').textContent(),/Beide Routen.*Goldschal/);
      await tap('#resume');
      assert.equal(await page.evaluate(()=>world.phase==='ready'&&world.clock===0&&
        !world.p.parcel&&world.dips===0&&document.getElementById('panel').hidden),true);
      assert.deepEqual(errors,[]);
      await page.setViewportSize(high?{width:568,height:320}:{width:320,height:568});
      // A fresh device history is empty. A normal reload must keep the personal bests.
      const saved=await page.evaluate(()=>deliveries.map(s=>s?.line.steps??null));
      assert.ok(await page.evaluate(()=>['low','high'].every(route=>JSON.parse(localStorage.getItem('gb.tides.1.'+route))?.runs.length>0)),'Both recordings must be persisted before navigation');
      assert.ok(saved[0]>0&&saved[1]>0&&saved[2]===null);
      await page.evaluate(()=>checkHeader());
      await page.goto(url+'?play=1&perf=1');
      assert.deepEqual(await page.evaluate(()=>deliveries.map(s=>s?.line.steps??null)),saved);
      assert.ok(await page.evaluate(()=>[0,1].every(i=>{
        const route=i?'high':'low';
        const data=JSON.parse(localStorage.getItem('gb.tides.1.'+route));
        return data.count>0&&data.runs.some(s=>s.steps===deliveries[i].line.steps&&
          s.tape&&verify(route,s.tape)?.steps===s.steps);
      })),'Saved controls must replay to the same finish on each route');
      if(high)await tap('#high');
      await tap('#personal');
      assert.ok(await page.evaluate(()=>{
        const d=document.getElementById('insights'), list=document.getElementById('privateList');
        if(!d.open||!list.querySelector('.myRuns'))return false;
        list.querySelector('[data-filter=all]').click();
        const matches=!!list.querySelector('.myRuns')===!world.high;
        list.querySelector('details').open=true;
        document.getElementById('forgetRuns').click();
        return matches&&!d.open&&deliveries.every(r=>!r)&&world.phase==='ready';
      }),'3/3 classes and local erase');
      await page.reload();
      assert.equal(await page.evaluate(()=>deliveries.every(d=>d===null)),true);
      // The accelerated crossings queue thousands of canvas updates. Release
      // the previous WebKit renderer before exercising the moving tide, and
      // carry the actual saved state across the boundary.
      const state=await page.context().storageState();
      await page.close();
      page=await harborPage(state);
      assert.equal(await page.evaluate(()=>deliveries.every(d=>d===null)),true);
      await tap('#cycle');
      await page.evaluate(()=>checkHeader());
      assert.ok(await page.evaluate(()=>world.cycle&&!world.high&&!document.getElementById('level').hidden));
      assert.ok(await page.evaluate(async()=>{
        await advanceMany(540);
        return world.tide===0&&world.t===0&&world.clock===0&&world.line.steps===0&&
          document.getElementById('levelText').textContent==='Wasser ↑';
      }),'Idle time must not alter the starting tide');
      await tap('[data-key="jump"]');
      assert.ok(await page.evaluate(async()=>{
        await advanceMany(540);
        return world.tide>.9&&document.getElementById('levelText').textContent==='Wasser ↓';
      }));
      await tap('#restart');
      assert.ok(await page.evaluate(()=>{
        return world.tide===0&&world.t===0&&world.line.steps===0;
      }));
      // Spend the first 1.5 s jumping in place so the rematch sets a new PB.
      await tap('[data-key="jump"]');
      await page.evaluate(()=>advanceMany(90));
      assert.deepEqual(await page.evaluate(cross),result);
      assert.match(await page.locator('#logbook').textContent(),/Wechsel-Bestzeit/);
      assert.match(await page.locator('#suggest').textContent(),/^Ziel \d+,\d\d s · \w+ −\d+,\d\d s$/);
      assert.ok(await page.evaluate(()=>deliveries[2]&&!bothTides()&&!deliveries[0]&&!deliveries[1]));
      await tap('#race');
      assert.ok(await page.evaluate(()=>world.cycle&&world.opponent===deliveries[2]));
      await tap('#restart');
      const repeat=await page.evaluate(cross);
      assert.match(repeat.result,/^Ziel · /);
      assert.ok(await page.evaluate(()=>world.line.start.t===world.opponent.line.start.t));
      assert.deepEqual({...repeat,result:result.result},result);
      assert.ok(await page.evaluate(()=>world.reference.time>world.clock&&
        deliveries[2].line===world.line),'Record must keep the previous reference');
      // Both restart buttons preserve a race and use the new personal best.
      await tap('#resume');
      assert.ok(await page.evaluate(()=>world.phase==='ready'&&world.opponent===deliveries[2]));
      // Opt out of the replay and keep the new record for a slower solo lap.
      await tap('#pause');
      await tap('#gb-solo');
      assert.ok(await page.evaluate(()=>!world.opponent&&world.reference.time===deliveries[2].time));
      await tap('[data-key="jump"]');
      await page.evaluate(()=>advanceMany(90));
      assert.deepEqual(await page.evaluate(cross),result);
      assert.ok(await page.evaluate(()=>world.reference.time<world.clock),'Positive total delta');
      assert.ok(await page.evaluate(()=>world.challenge.source==='single'&&
        world.challenge.index===0&&document.getElementById('suggest').textContent.includes('Westbecken')),
        'Use the one faster personal split on the first leg');
      assert.ok(await page.evaluate(()=>{
        const data=JSON.parse(localStorage.getItem('gb.tides.1.cycle'));
        if(!data||data.count!==3||data.runs.length!==3)return false;
        const [first,record,last]=data.runs;
        return record.steps<first.steps&&record.steps<last.steps&&
          String(record.compare)===String(first.gates)&&String(last.compare)===String(record.gates)&&
          data.runs.every(s=>verify('cycle',s.tape)?.steps===s.steps);
      }),'Three complete replays, including a paused run, with stable comparisons');
      await tap('#personal');
      assert.ok(await page.evaluate(()=>{
        const d=document.getElementById('insights'), list=document.getElementById('privateList');
        if(!d.open||list.querySelectorAll('circle.point').length!==3||
           list.querySelectorAll('.myRuns [data-run]').length!==3||
           list.querySelector('.myRuns .topRun button').dataset.run!=='2')return false;
        list.querySelector('[data-sort=time]').click();
        if(list.querySelector('.myRuns [data-run]').dataset.run!=='3')return false;
        list.querySelector('[data-filter=all]').click();
        const point=list.querySelector('circle[data-index="1"]');
        if(!point)return false;
        point.dispatchEvent(new MouseEvent('click',{bubbles:true}));
        if(!document.querySelector('#breakdown h3').textContent.includes('Lauf 2'))return false;
        const graph=document.querySelector('#breakdown .chart').innerHTML;
        document.querySelector('#breakdown [data-mode=net]').click();
        return graph!==document.querySelector('#breakdown .chart').innerHTML&&
          document.querySelector('#statBody').scrollWidth<=document.querySelector('#statBody').clientWidth+1;
      }),'Personal rank, 3/3 chart, detail and cumulative view');
      await tap('#closeStats');
      await tap('#other');
      assert.ok(await page.evaluate(()=>!world.cycle&&world.high&&!world.opponent&&document.getElementById('level').hidden));
      assert.deepEqual(errors,[]);
      console.log(engine,width+'x'+height,'Quay sectors PASS · fixed start, stall, PB, solo, pause, details, persisted replays, compact layout');
      console.log(engine,width+'x'+height,'Wechsel + shadow PASS');
      console.log(engine,width+'x'+height,high?'Flut → Ebbe':'Ebbe → Flut','PASS');
      await page.close();
    }
    await checkStory(browser);await checkPost(browser);
    await checkMix(browser);
    // Release the previous WebKit compositing and audio processes before
    // running the full delivery and lighthouse tests in a fresh browser.
    if(engine==='webkit'){
      await browser.close();
      browser=await require('playwright-core')[engine].launch({headless:true})
    }
    await checkFiete(browser);
    const perf=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    const unexpected=[];await serveFixture(perf,unexpected);
    await perf.addInitScript(clock);
    await perf.addInitScript(()=>localStorage.setItem('gb.harbor.1.speedrun','1'));
    await perf.goto(url+'?play=1&perf=1');
    assert.equal(await perf.locator('#perf').isVisible(),true);
    assert.ok(await perf.evaluate(()=>{
      const fill=g.fillRect, image=g.drawImage;
      let calls=0;
      g.fillRect=function(...args){calls++;return fill.apply(this,args)};
      g.drawImage=function(...args){calls++;return image.apply(this,args)};
      try{
        const before=g.getImageData(0,0,W,H).data;
        for(let i=0;i<600;i++)advance();
        const after=g.getImageData(0,0,W,H).data;
        if(calls!==0||world.phase!=='ready'||world.t!==0||world.line.steps!==0||!before.every((v,i)=>v===after[i]))return false;
        $('cycle').click();
        if(!world.cycle||calls===0)return false;
        calls=0;
        advance();advance();
        if(calls!==0)return false;
        const right=document.querySelector('[data-key="right"]');
        const fire=type=>right.dispatchEvent(new PointerEvent(type,{button:0,pointerId:98,pointerType:'touch',bubbles:true}));
        fire('pointerdown');advance();advance();fire('pointerup');
        if(world.phase!=='run'||world.line.steps===0||calls===0)return false;
        restart();calls=0;advance();advance();
        return world.phase==='ready'&&world.line.steps===0&&calls===0;
      }finally{g.fillRect=fill;g.drawImage=image}
    }),'No idle canvas draws; route change, first input and restart repaint');
    console.log(engine,'Idle render PASS · 600 synthetic frames without canvas draw calls');
    const retries=await perf.evaluate(retryCheck);
    assert.equal(retries.runs,30);
    console.log(engine,'Restart PASS · cancelled touch, short tap, 3 routes, synchronous handler ms',JSON.stringify(retries));
    assert.ok(await perf.evaluate(()=>{
      perfReset(true);
      for(let i=0;i<=60;i++)perfSample(i*17,true);
      const value=document.getElementById('perf').textContent;
      perfSample(2000,false);perfSample(9000,true);perfSample(9050,true);
      return value==='59 FPS · max 17.0 ms · >33 ms 0'&&perfElapsed===50&&perfSlow===1;
    }));
    assert.equal(await perf.locator('#perf').evaluate(el=>getComputedStyle(el).pointerEvents),'none');
    const strong=await perf.evaluate(fallCheck,'cycle');
    const light=await perf.evaluate(fallCheck,'high');
    assert.ok(strong>light&&light>0&&strong<=1);
    console.log(engine,'Water PASS · momentum, red hat, pause, 74 ticks, cargo, cleanup');
    const calls=[];
    perf.on('request',req=>{if(req.url().includes('/api/'))calls.push(req.url())});
    await perf.goto(url+'?route=cycle&ghost=dlh');
    assert.ok(await perf.evaluate(()=>{
      const ai=world.opponent;
      return world.cycle&&ai?.ai&&ai.line.steps===2273&&world.phase==='ready'&&
        $('target').textContent==='DLH · AI 18,94 s'&&!world.reference&&!logs[2].runs.length;
    }));
    await perf.locator('[data-key="right"]').tap();
    assert.ok(await perf.evaluate(()=>{
      queued=true;advance();advance();
      const active=world.phase==='run'&&world.line.steps>0;
      restart();
      return active&&world.phase==='ready'&&world.opponent.ai&&world.line.steps===0;
    }));
    await perf.locator('#low').tap();
    assert.ok(await perf.evaluate(()=>!world.opponent&&!$('target').classList.contains('ai')));
    await perf.goto(url+'?ghost=dlh');
    assert.ok(await perf.evaluate(()=>!world.cycle&&!world.opponent));
    assert.deepEqual(calls,[]);
    console.log(engine,'DLH direct duel PASS · verified time, restart, route isolation, no API requests');
    assert.deepEqual(unexpected,[]);
    await perf.close();
    if(engine==='chromium'&&process.env.GITHUB_HEAD_REF==='prototype/gezeitenbruch-mobile'&&
       process.env.GITHUB_REPOSITORY?.toLowerCase()==='sircollinsxi/thetwokings')await preview(browser);
  }finally{await browser.close()}
}
async function journey(){
  await run();
  for(const name of ['campaign','franken','cinema','mail','rides','mixer','vfr-browser','mill-flow',
                     'band-test','camera-test','vfr-pass-browser','vfr-sound-test','alpen-test','italia-test','reise-test']){
    await require('./'+name+'.cjs')();
  }
}
journey().catch(err=>{console.error(err);process.exitCode=1});
