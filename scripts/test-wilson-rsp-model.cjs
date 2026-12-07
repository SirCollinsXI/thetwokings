"use strict";
const assert=require("node:assert/strict");
const M=require("../wilson-lernlabor/rsp-model.js");
const D=require("../wilson-lernlabor/rsp-diagram.js");
const near=(actual,expected)=>assert(Math.abs(actual-expected)<1e-10,`${actual} != ${expected}`);
// Independently specified cases catch unit, integration and phase-boundary errors.
const ballClosed=M.solve(2.4,40,0,.06);
near(ballClosed.closeTime,.06);near(ballClosed.loss,.12);near(ballClosed.rate,0);
const ringClosed=M.solve(.8,40,0,.02);
near(ringClosed.closeTime,.02);near(ringClosed.loss,.04);near(ringClosed.rate,0);
const half=M.solve(2.4,40,.6,.03);
near(half.lift,1.2);near(half.rate,2.3);near(half.transientLoss,.09);near(half.seatLoss,.0045);
// Triangle area during closure, then a rectangle of seat leakage.
const worn=M.solve(.8,40,.6,2);
near(worn.transientLoss,.04);near(worn.seatLoss,1.194);near(worn.loss,1.234);
assert.deepEqual(M.at(M.defaults,"inject",800),M.at(M.defaults,"hold",0));
for(const stroke of [.2,.8,2.4,4]){
 const tc=stroke/40,eps=1e-8;
 assert(M.solve(stroke,40,0,tc-eps).openFraction>0);
 assert.equal(M.solve(stroke,40,0,tc).openFraction,0);
 assert.equal(M.solve(stroke,40,0,tc+eps).rate,0);
 near(M.solve(stroke,40,.6,tc+eps).rate,.6);
}
// The model must not introduce a hidden ball-versus-ring advantage.
const equal={...M.defaults,ballStroke:.8,ringStroke:.8,ballLeak:.2,ringLeak:.2};
for(const shot of M.series(equal))near(shot.ball,shot.ring);
let count=0;
for(const s of [.2,.5,.8,1,2,2.4,4])for(let v=10;v<=100;v+=5)for(let l=0;l<=10;l++){
 let prev=-1;
 for(let n=0;n<=200;n++){
  const t=n/100,a=M.solve(s,v,l/10,t);
  assert(a.openFraction>=0&&a.openFraction<=1&&a.lift>=0&&a.lift<=s+1e-10);
  assert(a.loss+1e-10>=prev&&a.loss>=0&&a.available>=0&&Math.abs(a.available+a.loss-50)<1e-8);
  assert(Math.abs(a.loss-a.transientLoss-a.seatLoss)<1e-9);
  assert.equal(t>=a.closeTime,a.openFraction===0);
  prev=a.loss;count++;
 }
}
const d=M.at(M.defaults,"dose",0);
assert.equal(d.ball.openFraction,1);assert.equal(d.ring.openFraction,1);assert.equal(d.ball.loss,0);
assert.equal(M.defaults.ballStroke,M.defaults.ringStroke,"Start without an assumed design advantage");
const i=M.at(M.defaults,"inject",20);assert.equal(i.ball.openFraction,0);assert.equal(i.ring.openFraction,0);
const e=M.at(M.defaults,"hold",1200);near(e.ball.loss,e.ring.loss);
const different=M.at({...M.defaults,ballStroke:2.4,ringStroke:.8},"inject",20);
assert(different.ball.openFraction>0);assert.equal(different.ring.openFraction,0);
const wear=M.at({...M.defaults,ringLeak:.6},"hold",1200);assert(wear.ring.loss>wear.ball.loss);
assert.deepEqual(M.series(M.defaults),M.series(M.defaults));assert.equal(M.series(M.defaults).length,10);
assert.equal(M.stats([1,2,3]).range,2);
assert.throws(()=>M.solve(1,0,0,1));assert.throws(()=>M.at({...M.defaults,ringLeak:2},"hold",0));
for(const bad of [NaN,Infinity,-Infinity])assert.throws(()=>M.solve(1,40,0,bad),RangeError);
assert.throws(()=>M.at(M.defaults,"inject",801),RangeError);
assert.throws(()=>M.at(M.defaults,"hold",1201),RangeError);
assert.throws(()=>M.at(M.defaults,"unknown",0),RangeError);

// Test the actual drawing geometry independently from the renderer's SVG strings.
function distanceToSegment(point,a,b){
 const dx=b[0]-a[0],dy=b[1]-a[1],length2=dx*dx+dy*dy;
 const t=length2===0?0:Math.max(0,Math.min(1,((point[0]-a[0])*dx+(point[1]-a[1])*dy)/length2));
 return Math.hypot(point[0]-a[0]-t*dx,point[1]-a[1]-t*dy);
}
const closed=D.geometry("ball",0,.8);
for(const side of [-1,1])near(Math.hypot(closed.cx-closed.seatX,closed.openingRadius*side),closed.r);
for(const stroke of [.5,.8,2.4,4])for(const fraction of [0,.0001,.25,.5,1]){
 const lift=stroke*fraction,g=D.geometry("ball",lift,stroke);
 near(g.cx-closed.cx,D.scale*lift);near(g.cy,closed.cy);near(g.r,closed.r);
 near(g.stopX,g.cx+g.r+D.scale*(stroke-lift));
 assert.equal(g.flowPoints.length,2,"Melt must pass on both sides of the ball");
 for(const points of g.flowPoints){
  assert(points[0][0]<g.seatX&&points.at(-1)[0]>g.cx+g.r);
  for(let n=1;n<points.length;n++){
   const clearance=distanceToSegment([g.cx,g.cy],points[n-1],points[n])-g.r;
   assert(clearance>=-1e-9,"A flow segment penetrates the ball at lift "+lift);
  }
 }
 for(const side of [-1,1]){
  const gap=Math.hypot(g.cx-g.seatX,side*g.openingRadius)-g.r;
  if(lift===0)near(gap,0);else assert(gap>0,"Open ball must clear both seat lips");
 }
}
near(D.geometry("ring",.8,.8).ringX-D.geometry("ring",0,.8).ringX,D.scale*.8);
assert.throws(()=>D.geometry("ball",-1,1),RangeError);
assert.throws(()=>D.geometry("ball",2,1),RangeError);
assert.throws(()=>D.geometry("unknown",0,1),RangeError);
console.log("PASS",count,"model states, numerical references, neutral defaults, closure boundaries and ball/seat/flow geometry");
