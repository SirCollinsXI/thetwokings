'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const crypto=require('node:crypto');
const source=fs.readFileSync(path.join(__dirname,'../jarvis-model.js'),'utf8');

// Test the renderer with a Canvas-shaped memory surface; no browser dependency.
function bench({width=240,height=180,dpr=1,available=true}={}){
  const queue=new Map(),frames=[],labels=[],picked=[];
  let next=0,disconnected=false;
  const context={
    setTransform(){},clearRect(){},save(){},restore(){},translate(){},scale(){},fillRect(){},
    createImageData(w,h){return {width:w,height:h,data:new Uint8ClampedArray(w*h*4)}},
    putImageData(frame){frames.push(frame)},
    createRadialGradient(){return {addColorStop(){}}},
    fillText(text){labels.push(text)}
  };
  const canvas={clientWidth:width,clientHeight:height,width:0,height:0,dataset:{},
    getContext(){return available?context:null},setPointerCapture(){},
    getBoundingClientRect(){return {left:0,top:0,width,height}}
  };
  const window={addEventListener(){},removeEventListener(){}};
  const scope={window,devicePixelRatio:dpr,Uint8ClampedArray,Uint8Array,Float32Array,
    requestAnimationFrame(fn){const id=++next;queue.set(id,fn);return id},
    cancelAnimationFrame(id){queue.delete(id)},
    ResizeObserver:class {observe(){}disconnect(){disconnected=true}},
    setTimeout,clearTimeout
  };
  vm.runInNewContext(source,scope,{filename:'jarvis-model.js'});
  const model=window.makeBench(canvas,id=>picked.push(id));
  function flush(){for(const [id,fn] of [...queue]){queue.delete(id);fn()}}
  function hash(){return crypto.createHash('sha256').update(frames.at(-1).data).digest('hex')}
  function scene(settings){model.diagnosis(settings);flush();return hash()}
  function event(type,x,y,id=1){canvas['onpointer'+type]?.({clientX:x,clientY:y,pointerId:id,button:0})}
  return {model,canvas,frames,labels,picked,queue,flush,hash,scene,event,isDisconnected:()=>disconnected};
}

test('all six diagnostic scenes render; mechanical faults change the original geometry',()=>{
  const b=bench(),hashes={};
  for(const fault of ['display-port','gpu-power','gpu-seat','ram-seat','monitor-input','display-cable']){
    hashes[fault]=b.scene({fault,powered:true,repaired:false,focus:''});
    assert.ok(b.frames.at(-1).data.some(v=>v!==0));
  }
  assert.notEqual(hashes['gpu-power'],hashes['gpu-seat']);
  assert.notEqual(hashes['gpu-seat'],hashes['ram-seat']);
  assert.notEqual(hashes['display-port'],hashes['display-cable']);
});

test('repair alone does not illuminate the monitor; successful powered test does',()=>{
  const b=bench();
  const before=b.scene({fault:'display-cable',powered:false,repaired:false});
  const repairedButOff=b.scene({fault:'display-cable',powered:false,repaired:true});
  const faultyButOn=b.scene({fault:'display-cable',powered:true,repaired:false});
  const verified=b.scene({fault:'display-cable',powered:true,repaired:true});
  assert.equal(before,repairedButOff);
  assert.equal(before,faultyButOn);
  assert.notEqual(verified,repairedButOff);
});

test('ESD readiness and a selected RAM module are visible without changing the root model API',()=>{
  const b=bench();
  const plain=b.scene({fault:'ram-seat',powered:false});
  const protectedScene=b.scene({fault:'ram-seat',powered:false,esdReady:true});
  const selected=b.scene({fault:'ram-seat',powered:false,esdReady:true,focus:'ram'});
  assert.notEqual(plain,protectedScene);
  assert.notEqual(protectedScene,selected);
  b.model.state(9,'monitor');b.flush();
  assert.notEqual(b.hash(),selected);
});

test('monitor source label reflects the simulated OSD and selected language',()=>{
  const b=bench();
  for(const [lang,prefix] of [['de','Eingang: '],['en','Input: '],['zh','输入：']]){
    b.scene({fault:'monitor-input',powered:true,repaired:false,lang});
    assert.equal(b.labels.at(-1),prefix+'HDMI 1');
    b.scene({fault:'monitor-input',powered:true,repaired:true,lang});
    assert.equal(b.labels.at(-1),prefix+'DP');
  }
});

test('the RAM case keeps its single-module population after repair',()=>{
  const b=bench();
  const standardTwoModules=b.scene({fault:'gpu-power',powered:false,repaired:true});
  const caseSingleModule=b.scene({fault:'ram-seat',powered:false,repaired:true});
  assert.notEqual(standardTwoModules,caseSingleModule);
});

test('rapid pointer/view updates coalesce into one render and idle scenes do not animate',()=>{
  const b=bench(),initial=b.frames.length;
  for(let i=0;i<20;i++){b.model.turn(.01);b.model.zoom()}
  assert.equal(b.frames.length,initial);
  assert.equal(b.queue.size,1);
  b.flush();
  assert.equal(b.frames.length,initial+1);
  assert.equal(b.queue.size,0);
});

test('render memory is bounded on large high-density displays',()=>{
  const b=bench({width:1200,height:900,dpr:3});
  assert.ok(b.canvas.width*b.canvas.height<652000);
  assert.ok(b.canvas.width>0&&b.canvas.height>0);
});

test('outside edge clicks and cancelled drags cannot select a wrapped pixel',()=>{
  const b=bench();
  for(const [x,y] of [[-1,70],[240,70],[100,-1],[100,180]]){
    b.event('down',x,y);b.event('up',x,y);
  }
  assert.deepEqual(b.picked,[]);
  b.event('down',80,70);b.event('cancel',80,70);b.event('move',100,90);
  assert.equal(b.queue.size,0);
});

test('second pointer does not hijack the current drag; destroy releases listeners',()=>{
  const b=bench();
  b.event('down',80,70,1);b.event('down',150,70,2);
  b.event('move',170,80,2);
  assert.equal(b.queue.size,0);
  b.event('move',100,80,1);
  assert.equal(b.queue.size,1);
  b.model.destroy();
  assert.equal(b.queue.size,0);
  assert.equal(b.canvas.onpointerdown,null);
  assert.equal(b.isDisconnected(),true);
});

test('a missing Canvas context leaves a usable text-only lesson',()=>{
  const b=bench({available:false});
  assert.equal(b.canvas.dataset.modelUnavailable,'true');
  assert.doesNotThrow(()=>{
    b.model.diagnosis({fault:'gpu-seat'});b.model.state(9,'monitor');
    b.model.turn(.3);b.model.zoom();b.model.home();b.model.destroy();
  });
  assert.equal(b.frames.length,0);
});
