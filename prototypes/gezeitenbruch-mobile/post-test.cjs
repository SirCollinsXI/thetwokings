'use strict';
// Run with Node and Playwright. Measure painted amber pixels across a sight
// line on the right, independently of the projection or station functions.
const assert=require('node:assert/strict'),path=require('node:path');
const engine=process.argv[2]||'chromium';
// Compare near-field expansion on two straight approaches, 180 ms
// before passing a pair of reflectors or ceiling lights and at passage.
// Disable tint and blur so that we can identify the painted pixels.
async function measureMotion(){
 const {createRide,stationAt,scenicStages}=await import('./vfr-core.js');
 const {createRoad}=await import('./vfr-road.js');
 const ride=createRide(),m=ride.m,c=document.querySelector('canvas'),g=c.getContext('2d');
 ride.reset('scenic');ride.fleet.length=0;
 Object.assign(m,{curve:3,cobbles:0,lateral:0,started:true,blur:false,tunnel:0});
 const renderer=createRoad(c,ride),rows=[];
 const post=stationAt(3100,true,false),lamp=scenicStages[6]+10+5*32;
 function span(lens,at,dt){
  m.stage=at===post?3:6;
  m.distance=at-stationAt(m.v*dt/3.6,true,false);
  m.elapsed=Math.round(120*(1-dt));
  renderer.render('tour',null,true,2,lens,false);
  const bytes=g.getImageData(0,at===post?94:12,384,90).data;
  const [red,green,blue]=at===post?[255,179,65]:[255,243,177];
  let left=384,right=-1;
  for(let i=0;i<bytes.length;i+=4){
   if(bytes[i]!==red||bytes[i+1]!==green||bytes[i+2]!==blue)continue;
   const x=(i/4)%384;
   left=Math.min(left,x);right=Math.max(right,x)
  }
  if(left>100||right<284)throw Error('Missing marker pair '+[lens,m.v,at,dt,left,right]);
  return (right-left+1)/2
 }
 for(const lens of ['chase','near','cockpit','helmet']){
  for(const v of [50,100,150,200]){
   m.v=v;
   const movement=at=>span(lens,at,0)-span(lens,at,.18);
   rows.push({lens,v,road:movement(post),tunnel:movement(lamp)})
  }
  // The virtual camera passes the exit. Never project a negative radius.
  for(const stage of [6,7]){
   m.stage=stage;
   for(let delta=-2;delta<=46;delta+=2){
    m.distance=scenicStages[stage]+delta;
    renderer.render('tour',null,true,2,lens,false)
   }
  }
 }
 return rows
}

// Feel the Speed: read the actual gravel pixels, not renderer metadata.
// The six-and-a-quarter metre cadence must survive native pixel rounding.
async function measureVerge(){
 const {createRide,stationAt,scenicStages}=await import('./vfr-core.js');
 const {createRoad}=await import('./vfr-road.js');
 const ride=createRide(),m=ride.m,c=document.querySelector('canvas'),g=c.getContext('2d');
 ride.reset('scenic');ride.fleet.length=0;
 Object.assign(m,{stage:3,curve:3,cobbles:0,lateral:0,started:true,blur:false,tunnel:0});
 const renderer=createRoad(c,ride),cadence=[],coverage=[];
 const render=(lens='chase',quality=2)=>renderer.render('tour',null,true,quality,lens,false);
 function pixels(x=0,y=0,w=384,h=216){
  const bytes=g.getImageData(x,y,w,h).data;let count=0;
  for(let i=0;i<bytes.length;i+=4)
   if(bytes[i]===214&&bytes[i+1]===181&&bytes[i+2]===104)count++;
  return count
 }
 for(const v of [50,100,150,200,225]){
  m.v=v;const flashes=[];let on=false;
  for(let f=0;f<=Math.ceil(6*6.25*3.6/v*120);f++){
   m.distance=stationAt(3100+v/3.6*f/120,true,false);
   m.elapsed=f;render();
   const bright=pixels(350,146,1,69)>0;
   if(bright&&!on)flashes.push(f);
   on=bright
  }
  cadence.push({v,flashes,intervals:flashes.slice(2).map((f,i)=>f-flashes[i+1])})
 }
 for(const lens of ['chase','near','cockpit','helmet']){
  for(const quality of [0,2]){
   m.v=150;m.distance=stationAt(3100,true,false);m.elapsed=120;render(lens,quality);
   coverage.push({lens,quality,pixels:pixels()})
  }
 }
 m.stage=6;m.distance=scenicStages[6]+100;render();
 return {cadence,coverage,tunnel:pixels()}
}

async function measureSpray(){
 const {createRide}=await import('./vfr-core.js'),{createRoad}=await import('./vfr-road.js');
 const ride=createRide(),m=ride.m,c=document.querySelector('canvas'),g=c.getContext('2d');
 ride.reset('scenic');ride.fleet.length=0;
 Object.assign(m,{started:true,distance:3100,stage:3,curve:3,v:120,cobbles:0});
 const scene=createRoad(c,ride),paint=g.fillRect;
 const colours=['#ffcd56','#fff2b5','#d8ae73','#b0d7e2','#cfccd2'];
 let seen=[];
 g.fillRect=function(...args){
  if(colours.includes(this.fillStyle)&&this.globalAlpha<1&&args[1]>145)seen.push([this.fillStyle,...args]);
  return paint.apply(this,args)
 };
 function frame(t){
  seen=[];m.elapsed=t;scene.render('tour',null,true,2,'chase',false);return seen
 }
 try{
  const result=[];
  for(const key of ['spark','edge','wetness','rearSlip']){
   m[key]=1;frame(0);frame(10);
   const live=frame(18),paused=frame(18);
   m[key]=0;
   const after=frame(20);frame(40);
   result.push({key,live:live.length,paused:JSON.stringify(live)===JSON.stringify(paused),
    tail:after.length,expired:frame(55).length})
  }
  return result
 }finally{g.fillRect=paint}
}

async function test(){
 const {metresAt,stationAt,createRide,pack}=await import('./vfr-core.js');
 for(const [story,straight] of [[true,false],[false,true],[false,false]]){
  for(let n=0;n<150;n++){
   const x=stationAt(n*50,story,straight);
   assert.ok(Math.abs(metresAt(x,story,straight)-50*n)<1e-8)
  }
 }
 const r=createRide();r.reset('scenic');
 for(let i=0;i<30000&&r.m.distance<2446;i++)r.tick(pack(0,(93.62-r.m.v)*.25,0));
 assert.equal(r.m.curve,3);assert.equal(r.m.clean,0);
 const b=await require('playwright-core')[engine].launch({headless:true});
 try{
  const p=await b.newPage({reducedMotion:'no-preference'});
  await p.route('**/*',route=>{
   const name=new URL(route.request().url()).pathname.slice(1);
   if(!name)return route.fulfill({contentType:'text/html',body:'<!doctype html><canvas width=384 height=216></canvas>'});
   return /^vfr-(core|road|scenery)\.js$/.test(name)?route.fulfill({path:path.resolve(__dirname,name)}):route.abort()
  });
  await p.goto('https://road.test/');
  for(const row of await p.evaluate(measureSpray)){
   console.log(engine,'VFR spray',row);
   assert.ok(row.live>0&&row.paused&&row.tail>0&&!row.expired,JSON.stringify(row))
  }
  const motion=await p.evaluate(measureMotion);
  for(const row of motion){
   // Half-width change in native pixels. Allow for the lamp's wider
   // painted core, integer rounding and the edge of the helmet visor.
   console.log(engine,'180ms',row);
   assert.ok(row.road>0&&row.tunnel>0&&Math.abs(row.road-row.tunnel)<=4,JSON.stringify(row));
   if(row.v===200)assert.ok(row.tunnel>=30,JSON.stringify(row))
  }
  await p.emulateMedia({reducedMotion:'reduce'});
  for(const row of await p.evaluate(measureSpray))assert.equal(row.live,0,JSON.stringify(row));
  const reduced=await p.evaluate(measureMotion);
  for(const row of reduced){
   if(row.v===200)assert.ok(row.tunnel>0&&row.tunnel<24,JSON.stringify(row))
  }
  await p.emulateMedia({reducedMotion:'no-preference'});
  const verge=await p.evaluate(measureVerge);
  for(const row of verge.cadence){
   console.log(engine,'6.25m verge',row);
   assert.ok(row.flashes.length>=5,JSON.stringify(row));
   assert.ok(row.intervals.every(f=>Math.abs(f-6.25*3.6/row.v*120)<=2),JSON.stringify(row))
  }
  for(const row of verge.coverage){
   console.log(engine,'verge coverage',row);
   assert.ok(row.pixels>=25,JSON.stringify(row))
  }
  assert.equal(verge.tunnel,0);
  const data=await p.evaluate(async()=>{
   const {createRide,pack}=await import('./vfr-core.js'),{createRoad}=await import('./vfr-road.js');
   const ride=createRide(),m=ride.m,c=document.querySelector('canvas'),g=c.getContext('2d',{willReadFrequently:true});
   const renderer=createRoad(c,ride);
   const report=[];
   for(const [target,route] of [[93,'scenic'],[120,'scenic'],[180,'scenic'],[120,'straight']]){
    ride.reset(route);
    let flash=false,frames=[],sum=0,dist=0,integral=0;
    for(let i=0;i<31000;i++){
     const inZone=m.distance>=2490;
     const goal=inZone||route==='straight'?target:85;
     const err=goal-m.v;
     integral=Math.min(.99,Math.max(-.35,integral+.0035*err));
     ride.tick(pack(-m.lateral*.018-m.dx*.004,integral+.11*err,0));
     if(m.distance<2920)continue;
     // Keep the entire observation on the open country road.
     if(m.distance>3650)break;
     sum+=m.v;dist+=m.v/432;
     if(i%2!==0)continue;
     renderer.render(route==='scenic'?'tour':route,null,true,2,'chase',false);
     const bytes=g.getImageData(348,141,12,55).data;
     let on=false;
     for(let j=0;j<bytes.length;j+=4){
      if(bytes[j]===255&&bytes[j+1]===179&&bytes[j+2]===65){on=true;break}
     }
     if(on&&!flash&&(!frames.length||m.elapsed/120-frames.at(-1)[0]>.25))frames.push([m.elapsed/120,sum,dist]);
     flash=on;
     if(frames.length===6)break;
    }
    const a=frames[0],z=frames.at(-1),n=Math.max(0,frames.length-1);
    report.push({route,target,flashes:frames.length,avg:n?(z[0]-a[0])/n:0,
     observed:n?180*n/(z[0]-a[0]):0,dash:n?(z[1]-a[1])/((z[0]-a[0])*120):0,
     intervals:frames.slice(1).map((f,i)=>+(f[0]-frames[i][0]).toFixed(4))})
   }
   return report
  });
  for(const d of data)console.log(engine,d.route,d.target,d.flashes,d.avg.toFixed(5)+'s',d.observed.toFixed(3),'vs',d.dash.toFixed(3),d.intervals);
  for(const d of data){
   assert.equal(d.flashes,6);
   assert.ok(Math.abs(d.dash-d.target)<.4);
   assert.ok(Math.abs(d.observed/d.dash-1)<.01);
   assert.ok(d.intervals.every(t=>Math.abs(t-180/d.target)<.05))
  }
 }finally{await b.close()}
}
module.exports=test;
if(require.main===module)test().catch(e=>{console.error(e);process.exitCode=1});
