'use strict';
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const base=(process.env.BASE_URL||'http://127.0.0.1:8080').replace(/\/+$/,'');
const url=base.endsWith('/dino-kueste')?base+'/':base+'/prototypes/dino-kueste/';
async function test(browser,phone){
  const first=phone?{width:390,height:844}:{width:1180,height:760};
  const page=await browser.newPage({viewport:first,isMobile:phone,hasTouch:phone,deviceScaleFactor:1});
  page.setDefaultTimeout(75000);
  const errors=[];
  page.on('console',e=>{const s=e.text();if(/SCRIPT ERROR|^ERROR:|RuntimeError|Parse Error|WebGL context lost/i.test(s))errors.push(s.slice(0,350));if(e.type()==='error'||s.includes('SMARAGD'))console.log(s.slice(0,350))});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
  const shot=async label=>page.screenshot({path:'coast-'+(phone?'phone-':'desktop-')+label+'.jpg',type:'jpeg',quality:90});
  const wait=async scene=>page.waitForSelector('body[data-scene="'+scene+'"]',{timeout:45000});
  const fire=id=>page.locator('#'+id)[phone?'tap':'click']();
  try{
    if(phone)await page.addInitScript(()=>{
      window.tiltRequests=0;
      Object.defineProperty(window,'DeviceOrientationEvent',{configurable:true,value:class extends Event{
        static requestPermission(){window.tiltRequests++;return Promise.resolve('granted')}
      }});
    });
    await page.goto(url+'?lang=de');
    await wait('start');
    await page.waitForTimeout(600);
    await shot('start');
    assert.match(await page.locator('#kicker').textContent(),/3D\s*·\s*12\.1/);
    assert.equal(await page.evaluate(()=>ShoreSound.state),'idle');
    assert.equal(await page.getAttribute('#music','aria-pressed'),'true');
    assert.equal(await page.locator('#title').textContent(),'Das letzte Ei');
    assert.deepEqual(await page.evaluate(()=>[Saddle3D.assisted,Saddle3D.quality,Saddle3D.hatches]),[true,phone?0:1,0]);
    if(phone){
      await fire('island');
      await page.waitForSelector('#nursery[open]');
      assert.equal(await page.textContent('#nurseryName'),'Mira');
      await page.waitForTimeout(1600);
      await shot('island');
      await fire('nurseryBook');
      await fire('bookDemo');
      assert.equal(await page.textContent('#nurseryName'),'Kivi');
      await page.waitForFunction(()=>JSON.parse(Saddle3D.islandData)[0]?.generation===3);
      await page.waitForTimeout(600);
      await shot('pedigree');
      await fire('bookNode6');
      assert.equal(await page.textContent('#nurseryName'),'Seya');
      await fire('bookBack');
      await fire('bookOwn');
      assert.equal(await page.textContent('#nurseryName'),'Mira');
      assert.equal(await page.evaluate(()=>Saddle3D.hatches),0);
      console.log('PASS COAST WebGL family book · Kivi, Seya and return to Mira');
      await fire('nurseryClose');
      assert.equal(await page.evaluate(()=>Saddle3D.onIsland),false);
      await fire('jungle');
      assert.equal(await page.evaluate(()=>Saddle3D.route),1);
      await fire('volcano');
      assert.equal(await page.evaluate(()=>Saddle3D.route),2);
      await fire('beach');
    }
    await fire('settings');
    assert.equal(await page.locator('#levels input[type=range]').count(),5);
    await page.fill('#level-music','61');
    assert.equal(await page.textContent('#percent-music'),'61 %');
    assert.equal(await page.evaluate(()=>ShoreSound.state),'idle');
    if(phone)await shot('mixer');
    await page.selectOption('#period','3');
    assert.equal(await page.evaluate(()=>Saddle3D.period),3);
    await page.selectOption('#period','0');
    await page.check('#ghost');
    assert.equal(await page.evaluate(()=>Saddle3D.ghost),true);
    await page.selectOption('#difficulty','free');
    assert.equal(await page.evaluate(()=>Saddle3D.assisted),false);
    await page.selectOption('#difficulty','easy');
    // Software WebGL on the runner also exercises the low-cost render path.
    await page.selectOption('#quality','0');
    assert(await page.isChecked('#adaptive'));
    await page.selectOption('#padding','2');
    assert.equal(await page.evaluate(()=>Saddle3D.padding),2);
    await page.selectOption('#padding','1');
    await fire('close');
    if(phone){
      await page.setViewportSize({width:844,height:390});
      await page.waitForTimeout(550);
      await shot('landscape');
    }
    await fire('go');
    await wait('run');
    await page.waitForFunction(()=>ShoreSound.state==='running');
    assert(await page.isVisible('#music'));
    await page.waitForFunction(()=>+document.body.dataset.travel>1.8);
    if(phone){
      await page.waitForFunction(()=>document.body.dataset.stage==='ride');
      assert.equal(await page.getAttribute('body','data-cargo'),'true');
      assert.equal(await page.getAttribute('body','data-health'),'100');
      await shot('egg');
      // Get off while the ground is level. The assist jump near 60 m
      // temporarily disables dismount, including on slow software renderers.
      await fire('mount');
      await page.waitForFunction(()=>+document.body.dataset.mount===0);
      await page.waitForTimeout(1100);
      await shot('walk');
      await page.touchscreen.tap(420,194);
      await page.waitForFunction(()=>Saddle3D.patId===1);
      await fire('mount');
      await page.waitForFunction(()=>+document.body.dataset.mount===1);
      const stick=await page.locator('#stick').boundingBox();
      assert(stick&&stick.x>0);
      await page.touchscreen.tap(stick.x+stick.width*.8,stick.y+stick.height*.5);
      await fire('jump');
      await page.waitForFunction(()=>document.body.dataset.airborne==='true');
      await shot('ride');
      await fire('rise');
      await fire('cam');
      assert.equal(await page.evaluate(()=>Saddle3D.side),true);
      await page.waitForTimeout(950);
      await shot('side');
      await fire('pause');
    }else{
      await page.keyboard.down('d');
      await page.keyboard.down('w');
      await page.keyboard.down('Space');
      await page.waitForFunction(()=>+document.body.dataset.offset>1&&+document.body.dataset.stand>.6);
      await page.keyboard.up('Space');await page.keyboard.up('d');await page.keyboard.up('w');
      await page.mouse.move(450,360);
      await page.mouse.down();
      await page.mouse.move(555,345);
      await page.waitForFunction(()=>+document.body.dataset.balance>.49);
      await shot('lean');
      await page.mouse.up();
      await page.mouse.down({button:'right'});
      await page.mouse.move(762,360);
      await page.waitForTimeout(600);
      await shot('look');
      await page.mouse.up({button:'right'});
      await page.keyboard.down('j');
      assert.equal(await page.evaluate(()=>Saddle3D.jump),true);
      await page.keyboard.up('j');
      await page.keyboard.press('c');
      assert.equal(await page.evaluate(()=>Saddle3D.side),true);
      await page.keyboard.press('Escape');
    }
    await wait('pause');
    await fire('settings');
    assert.equal(await page.inputValue('#level-music'),'61');
    await fire('testSound');
    assert.equal(await page.evaluate(()=>Saddle3D.mode),2);
    await fire('close');
    await fire('reset');
    await wait('start');
    if(phone){
      await page.setViewportSize(first);
      assert.equal(await page.evaluate(()=>window.tiltRequests),0);
      await fire('music');
      assert.equal(await page.getAttribute('#music','aria-pressed'),'false');
      await fire('music');
      assert.equal(await page.getAttribute('#music','aria-pressed'),'true');
      await fire('tilt');
      // Send neutral and rightward gravity through the real opt-in sensor.
      // No keys or touch while the rider shifts weight on the new run.
      await page.evaluate(()=>{
        const angle=(screen.orientation?.angle??window.orientation??0)*Math.PI/180;
        window.tiltSender=setInterval(()=>{
          const roll=document.body.dataset.scene==='run'?16:0;
          window.dispatchEvent(Object.assign(new Event('deviceorientation'),{
            beta:Math.sin(angle)*roll,gamma:Math.cos(angle)*roll
          }));
        },40);
      });
      await wait('run');
      await page.waitForFunction(()=>+document.body.dataset.balance>.39);
      await page.waitForFunction(()=>+document.querySelector('#tiltRing').dataset.roll>50);
      await page.screenshot({path:'coast-tilt-webgl.jpg',type:'jpeg',quality:90});
      await page.evaluate(()=>clearInterval(window.tiltSender));
      await fire('pause');
      await wait('pause');
      assert.equal(await page.getAttribute('#tiltRing','data-roll'),null);
      assert.equal(await page.evaluate(()=>window.tiltRequests),1);
      await page.waitForFunction(()=>ShoreSound.loaded.mira===4&&ShoreSound.loaded.wood===4&&ShoreSound.loaded.kid===4&&ShoreSound.loaded.ride);
      console.log('PASS COAST simulated tilt in Godot + 13 sounds');
      // Continue this assisted ride on touch. The real WebGL client must
      // complete the hatch, store the unlock, and start with the offspring.
      if(!process.env.BASE_URL){
        await fire('go');
        await page.waitForFunction(()=>+document.body.dataset.coconut>=.66,null,{timeout:150000});
        await shot('coconut');
        await page.waitForFunction(()=>+document.body.dataset.travel>=86,null,{timeout:260000});
        await shot('storm');
        await page.waitForFunction(()=>+document.body.dataset.travel>=93);
        await fire('cam');
        await page.waitForFunction(()=>+document.body.dataset.watch>.65);
        await page.touchscreen.tap(246,449);
        await page.waitForFunction(()=>Saddle3D.highFiveKnown);
        await shot('wave');
        await page.waitForFunction(()=>+document.body.dataset.stamp>0);
        await shot('boop');
        await page.waitForFunction(()=>!Saddle3D.inspectBaby);
        console.log('PASS COAST wave, camera contact, automatic return');
        await page.waitForFunction(()=>+document.body.dataset.travel>=127,null,{timeout:230000});
        await shot('bridge');
        await page.waitForFunction(()=>+document.body.dataset.peek>.86,null,{timeout:180000});
        await shot('chick');
        await page.waitForFunction(()=>+document.body.dataset.tickle>=0,null,{timeout:90000});
        await shot('sneeze');
        assert.equal(await page.getAttribute('body','data-tapped'),'5');
        await page.touchscreen.tap(203,360);
        await page.waitForFunction(()=>document.body.dataset.soothed==='true');
        console.log('PASS COAST five knocks, coconut, storm, live egg, sneeze and reassuring touch');
        await page.waitForSelector('body[data-scene="arrival"]',{timeout:180000});
        assert.equal(await page.evaluate(()=>Saddle3D.hatches),0);
        assert.equal(await page.isVisible('#hud'),false);
        await page.waitForFunction(()=>+document.body.dataset.home>2.65);
        await shot('handoff');
        await page.waitForFunction(()=>+document.body.dataset.home>4.4);
        await shot('steps');
        await page.waitForFunction(()=>+document.body.dataset.home>7.5);
        await shot('noses');
        await page.waitForFunction(()=>+document.body.dataset.home>9.9);
        await shot('reply');
        await page.waitForFunction(()=>+document.body.dataset.home>12.75);
        await shot('shadow');
        await page.waitForFunction(()=>+document.body.dataset.home>15.24);
        await shot('stamp');
        await page.waitForSelector('body[data-scene="finish"]',{timeout:180000});
        assert(await page.evaluate(()=>Saddle3D.sapphire>50&&Saddle3D.amber===50));
        console.log('PASS COAST single hatch after carrying, nuzzle, two sneezes and independent bond');
        await page.waitForTimeout(5500);
        await shot('hatch');
        assert.equal(await page.evaluate(()=>Saddle3D.hatches),1);
        assert(await page.evaluate(()=>Saddle3D.ghostData.length>100&&Saddle3D.hasSeen));
        await page.waitForFunction(()=>Souvenir.available);
        await fire('album');
        await page.waitForFunction(()=>document.querySelector('#keepsakes .picture')?.naturalWidth>0);
        await shot('album');
        await page.locator('#keepsakes .exit').tap();
        console.log('PASS COAST path record, shadow and photo album');
        await fire('island');
        assert.equal(await page.textContent('#nurseryName'),'Saphir');
        await shot('youngster');
        await fire('nurseryClose');
        await fire('baby');
        await wait('run');
        await page.waitForFunction(()=>document.body.dataset.stage==='nest');
        assert.deepEqual(await page.evaluate(()=>[Saddle3D.genes,Saddle3D.eggGenes]),[1,2]);
        assert.deepEqual(await page.evaluate(()=>JSON.parse(Saddle3D.caravanData).map(d=>d.name)),['Mira']);
        await shot('offspring');
        const bond=await page.evaluate(()=>Saddle3D.sapphire);
        await page.reload();
        await wait('start');
        assert.deepEqual(await page.evaluate(()=>[Saddle3D.genes,Saddle3D.hatches]),[1,1]);
        assert.equal(await page.evaluate(()=>Saddle3D.sapphire),bond);
        console.log('PASS COAST WebGL hatch, new mount and persistence');
      }
    }
    assert.deepEqual(errors,[]);
    console.log('PASS COAST',phone?'Touch + landscape':'Keyboard + mouse');
  }catch(err){
    await shot('failure').catch(()=>{});
    console.log('Screen',await page.evaluate(()=>[document.body.innerText,document.body.dataset]).catch(()=>null),errors.slice(0,4));throw err;
  }finally{await page.close()}
}
(async()=>{
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
  try{await test(browser,true);await test(browser,false)}finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
