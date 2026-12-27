'use strict';
// Run with Node and Playwright. Measure painted amber pixels across a sight
// line on the right, independently of the projection or station functions.
const assert=require('node:assert/strict'),path=require('node:path');
const engine=process.argv[2]||'chromium';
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
  const p=await b.newPage();
  await p.route('**/*',route=>{
   const name=new URL(route.request().url()).pathname.slice(1);
   if(!name)return route.fulfill({contentType:'text/html',body:'<!doctype html><canvas width=384 height=216></canvas>'});
   return /^vfr-(core|road|scenery)\.js$/.test(name)?route.fulfill({path:path.resolve(__dirname,name)}):route.abort()
  });
  await p.goto('https://road.test/');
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
