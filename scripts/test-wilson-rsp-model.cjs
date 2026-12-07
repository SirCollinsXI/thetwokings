"use strict";
const assert=require("node:assert/strict");
const M=require("../wilson-lernlabor/rsp-model.js");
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
const i=M.at(M.defaults,"inject",20);assert(i.ball.openFraction>0);assert.equal(i.ring.openFraction,0);
const e=M.at(M.defaults,"hold",1200);assert(e.ball.loss>e.ring.loss);
const wear=M.at({...M.defaults,ringLeak:.6},"hold",1200);assert(wear.ring.loss>wear.ball.loss);
assert.deepEqual(M.series(M.defaults),M.series(M.defaults));assert.equal(M.series(M.defaults).length,10);
assert.equal(M.stats([1,2,3]).range,2);
assert.throws(()=>M.solve(1,0,0,1));assert.throws(()=>M.at({...M.defaults,ringLeak:2},"hold",0));
console.log("PASS",count,"model states, phase logic, deterministic series and leakage reversal");
