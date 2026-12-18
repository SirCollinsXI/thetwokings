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
    if(x%1500===0){
      const {lift,air,pitch,force,speed,event,eventId}=t;
      assert.deepEqual({lift,air,pitch,force,speed,event,eventId},
        {lift:0,air:0,pitch:0,force:0,speed:1,event:'',eventId:0});
    }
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
  for(let x=0;x<=4500;x+=25)for(const route of ['coast','ridge']){
    const mount=['raptor','trex','triceratops'][x%3];
    terrain.draw(c,x/4500,false,route,mount,x/180);
    terrain.dust(c,x/4500,false,route,mount,x/180);
    terrain.weather(c,x/4500,false,route,mount,x/180);
    assert.equal(depth,0);coords=[];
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

test('Terrain · delayed balance and active suspension can earn every crown on both routes',()=>{
  const saddle=require('./balance.js');
  for(const kind of Object.keys(saddle.animals))for(const route of ['coast','ridge']){
    const ride=saddle.make(kind,0,[],55,{route});
    // 400 ms response at the coast, 200 ms on the faster ridge.
    const delay=Array(route==='ridge'?12:24).fill(0);
    let release=0,waiting=false;
    for(let i=0;i<60*48&&ride.status==='run';i++){
      delay.push(ride.wind);
      const wind=delay.shift();
      const g=ride.ground;
      // Rise as the obstacle approaches. Wait ten frames after the
      // compression cue, then pull back for twelve frames.
      let pitch=g.next<80 ? .65 : 0;
      if(ride.challenge&&!waiting)release=i+22;
      waiting=!!ride.challenge;
      if(i<release&&i>=release-12)pitch=-1;
      if(ride.notice>0&&g.next<2&&g.eventId===ride.obstacle)pitch=0;
      saddle.step(ride,Math.abs(wind)>.4 ? -.94*Math.sign(wind) : 0,1/60,pitch);
    }
    const label=kind+' · '+route;
    assert.equal(ride.status,'won',label);
    assert.equal(ride.cushions,route==='ridge'?10:7,label);
    assert.equal(ride.marks.filter(m=>m>=.6).length,3,label);
  }
});

test('Terrain · the ridge is faster, jumps higher, and two routes share checkpoint positions',()=>{
  let coastTime=0,ridgeTime=0;
  const count=[0,0,0];
  let prev=terrain.sample(0,'ridge');
  for(let x=0;x<4500;x++){
    const t=terrain.sample(x/4500,'ridge');
    coastTime+=1/at(x).speed;ridgeTime+=1/t.speed;
    if(x%1500===0)assert.equal(t.event,'');
    if(t.event==='jump'&&prev.event!=='jump')count[Math.floor(x/1500)]++;
    assert.ok(t.lift>=-15&&t.lift<=48&&t.air>=0&&t.air<=1);
    assert.ok(t.speed>=.7&&t.speed<=1.15&&Math.abs(t.force)<=.28&&Math.abs(t.pitch)<=.1);
    assert.ok(Math.abs(t.lift-prev.lift)<1&&Math.abs(t.force-prev.force)<.02);
    prev=t;
  }
  assert.ok(ridgeTime<coastTime*.9);
  assert.deepEqual(count,[2,2,2]);
  assert.ok(terrain.sample(412/4500,'ridge').lift>at(1340).lift);
  assert.equal(terrain.sample(0,'coast').next,257);
  assert.equal(terrain.sample(0,'ridge').next,292);
  assert.equal(at(700).nextEvent,'jump');
  assert.equal(at(700).eventId,700);
  assert.equal(at(700).next,526);
  assert.equal(at(1300).next,0);assert.equal(at(1300).nextEvent,'jump');
  assert.equal(at(4500).nextEvent,'');
});

test('Terrain · finite, gradual fronts and one timed instinct event per section',()=>{
  for(const route of ['coast','ridge'])for(const kind of ['triceratops','raptor','trex']){
    let rain=0,fog=0,gust=0,previous=terrain.sample(0,route,kind);
    const visits=[0,0,0];
    for(let x=0;x<=4500;x++){
      const t=terrain.sample(x/4500,route,kind);
      rain=Math.max(t.rain,rain);fog=Math.max(t.fog,fog);gust=Math.max(Math.abs(t.gust),gust);
      if(t.instinct>.8&&previous.instinct<=.8)visits[Math.floor(x/1500)]++;
      for(const field of ['rain','instinct','fog'])assert.ok(t[field]>=0&&t[field]<=1);
      assert.ok(Math.abs(t.gust)<=.16);
      for(const field of ['rain','fog','gust','instinct'])assert.ok(Math.abs(t[field]-previous[field])<.02);
      previous=t;
    }
    assert.ok(rain>=.99&&fog>.8&&gust>.1);
    assert.equal(previous.rain,0);
    assert.deepEqual(visits,[1,1,1]);
  }
});
