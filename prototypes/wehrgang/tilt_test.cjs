'use strict';
// Deterministic synthetic orientation samples. These are logic tests,
// not a substitute for Safari and Android hardware checks.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/tilt.js','utf8');

function fixture(angle=0,mode='granted'){
  let time=0, prompts=0, dialog=false;
  const events={}, timers=new Map();
  const button={
    hidden:true,dataset:{},style:{},
    setAttribute(){},
    addEventListener(name,fn){events[name]=fn;}
  };
  const doc={
    getElementById:name=>name==='wehrgang-tilt'?button:{
      getBoundingClientRect:()=>({width:390,height:844,left:0,top:0})
    },
    querySelector:()=>dialog,
    addEventListener(name,fn){events[name]=fn;}
  };
  const orientation={angle};
  const win={
    isSecureContext:true,screen:{orientation},
    DeviceOrientationEvent:mode==='android'?{}:mode==='unsupported'?undefined:{
      requestPermission(){prompts++;return Promise.resolve(mode);}
    },
    addEventListener(name,fn){events[name]=fn;},
    removeEventListener(name){delete events[name];}
  };
  vm.runInNewContext(source,{
    window:win, document:doc,performance:{now:()=>time},
    setTimeout(fn,ms){timers.set(fn,time+ms);return fn;},
    clearTimeout(id){timers.delete(id);}
  });
  const control=win.WehrTilt;
  control.show(1,false,390,844);
  assert.equal(prompts,0);
  assert.equal(events.deviceorientation,undefined);
  function samples(beta,gamma,count=16){
    for(let i=0;i<count;i++){
      time+=45;
      for(const [fn,deadline] of timers){
        if(time>=deadline){timers.delete(fn);fn();}
      }
      events.deviceorientation?.({beta,gamma});
    }
  }
  return {control,button,events,samples,orientation,gap:()=>{time+=1350;},
    state:()=>button.dataset.state,prompts:()=>prompts,dialog:()=>{dialog=true;}};
}
async function test(){
  for(const [angle,beta,gamma] of [[0,0,29],[90,29,0],[180,0,-29],[270,-29,0],[-90,-29,0]]){
    const t=fixture(angle,angle===270?'android':'granted');
    await t.events.click();
    assert.equal(t.prompts(),angle===270?0:1);
    assert.equal(t.state(),'calibrate');
    t.samples(0,0);
    assert.equal(t.state(),'armed');
    t.samples(-beta,-gamma);
    assert.equal(t.control.take(),0,'wrong direction');
    t.samples(beta,gamma,4);
    assert.equal(t.control.take(),0,'short nudge');
    t.samples(0,0,4);
    t.samples(beta,gamma);
    assert.equal(t.control.take(),1,'tilt right '+angle);
    assert.equal(t.control.take(),0,'one action only');
    assert.equal(t.events.deviceorientation,undefined);
  }
  const paused=fixture();
  await paused.events.click();
  paused.samples(0,0);
  paused.gap();
  paused.samples(0,25,2);
  assert.equal(paused.state(),'hold','keep calibrated pose after a gap');
  paused.gap();
  paused.samples(0,25,2);
  assert.equal(paused.control.take(),0,'no credit for missing samples');
  paused.samples(0,25,8);
  assert.equal(paused.control.take(),1);
  const left=fixture();
  left.control.show(2,false,390,844);
  await left.events.click();
  left.samples(0,20);
  left.samples(0,12);
  assert.equal(left.control.take(),0,'relative neutral');
  left.samples(0,-8);
  assert.equal(left.control.take(),-1);
  const rotate=fixture();
  await rotate.events.click();
  rotate.samples(0,0);
  rotate.orientation.angle=90;
  rotate.samples(34,0);
  assert.equal(rotate.control.take(),0,'recalibrate on rotation');
  rotate.samples(60,0);
  assert.equal(rotate.control.take(),1);
  for(const mode of ['unsupported','denied']){
    const t=fixture(0,mode);
    await t.events.click();
    assert.equal(t.state(),'fallback');
    assert.equal(t.events.deviceorientation,undefined);
  }
  const noData=fixture();
  await noData.events.click();
  noData.samples(null,null,115);
  assert.equal(noData.state(),'fallback');
  const late=fixture();
  const pending=late.events.click();
  late.control.hide();
  await pending;
  assert.equal(late.button.hidden,true);
  assert.equal(late.events.deviceorientation,undefined);
  for(const action of ['hide','dialog','pagehide','cancel']){
    const t=fixture();
    await t.events.click();
    t.samples(0,0);
    if(action==='hide') t.control.hide();
    if(action==='dialog') t.dialog();
    if(action==='pagehide') t.events.pagehide();
    if(action==='cancel') await t.events.click();
    t.samples(0,25);
    assert.equal(t.control.take(),0);
    assert.equal(t.events.deviceorientation,undefined);
  }
  console.log('PASS tilt · permission, calibration, direction, hold, screen rotation, cancellation, fallback');
}
test().catch(error=>{console.error(error);process.exitCode=1;});
