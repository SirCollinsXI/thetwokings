'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const terrain=require('./terrain.js');
const at=x=>terrain.sample(x/4500);

test('Terrain · three safe checkpoints, three distinct sections, one continuous course',()=>{
  const zones=[[],[],[]];
  let prev=at(0);
  for(let x=0;x<=4500;x++){
    const t=at(x);
    if(x%1500===0)assert.deepEqual(t,{lift:0,air:0,pitch:0,force:0,speed:1,event:''});
    if(t.event&&t.event!==prev.event)zones[Math.floor(x/1500)].push(t.event);
    assert.ok(t.lift>=-15&&t.lift<=42&&t.air>=0&&t.air<=1);
    assert.ok(t.speed>=.7&&t.speed<=1.15&&Math.abs(t.force)<=.28&&Math.abs(t.pitch)<=.1);
    assert.ok(Math.abs(t.lift-prev.lift)<1&&Math.abs(t.force-prev.force)<.02);
    prev=t;
  }
  assert.deepEqual(zones,[['root','mud','jump'],['plank','jump','plank'],['slope','root','mud','jump']]);
  assert.deepEqual(at(-1),at(0));
  assert.deepEqual(at(4600),at(4500));
});

test('Terrain · elevation, speed, bank and air respond to the trail',()=>{
  assert.ok(at(324).lift>0);
  assert.ok(at(700).speed<.85&&at(700).lift<0);
  assert.ok(at(1925).lift<0&&at(1925).force>0);
  assert.ok(at(2425).air>.99&&at(2425).lift>35);
  assert.ok(at(3275).pitch<0&&at(3275).speed<1);
  assert.ok(at(3485).pitch>0&&at(3485).speed>1);
});

test('Terrain · repeatable spray on contact, reduced motion suppresses it, drawing preserves transforms',()=>{
  let depth=0,coords=[];
  const point=(...args)=>{assert.ok(args.every(Number.isFinite));coords.push(args);};
  const c={save(){depth++;},restore(){assert.ok(depth>0);depth--;},
    beginPath(){},moveTo:point,lineTo:point,closePath(){},arc:point,translate:point,
    rotate:point,scale:point,fill(){}};
  for(let x=0;x<=4500;x+=25){
    terrain.draw(c,x/4500,false);
    terrain.dust(c,x/4500,false);
    assert.equal(depth,0);
  }
  const particles=(x,reduce)=>{
    coords=[];
    terrain.dust(c,x/4500,reduce);
    return coords;
  };
  const mud=particles(705,false);
  assert.ok(mud.length>1);
  assert.deepEqual(particles(705,true),[]);
  assert.deepEqual(particles(0,false),[]);
  assert.deepEqual(particles(705,false),mud);
});

test('Terrain · all mounts can earn three crowns with a delayed correction after each gust',()=>{
  const saddle=require('./balance.js');
  for(const kind of Object.keys(saddle.animals)){
    const ride=saddle.make(kind),delay=Array(24).fill(0); // 400 ms at 60 Hz
    for(let i=0;i<60*36&&ride.status==='run';i++){
      delay.push(ride.wind);
      const wind=delay.shift();
      saddle.step(ride,Math.abs(wind)>.4?-.94*Math.sign(wind):0,1/60);
    }
    assert.equal(ride.status,'won',kind);
    assert.equal(ride.marks.filter(m=>m>=.6).length,3,kind);
  }
});
