"use strict";
const assert=require("node:assert/strict");
const test=require("node:test");
const M=require("../wilson-lernlabor/rsp-diagnose-model.js");
function close(actual,expected,relative=1e-10,absolute=1e-12){
 assert(Math.abs(actual-expected)<=absolute+relative*Math.abs(expected),actual+" != "+expected);
}
const wornBore={...M.presets.barrelWear};
function checkBalance(result){
 const C=result.params.compliance,P0=result.params.pressure;
 let last=result.series[0];
 for(const row of result.series){
  close(row.deliveredVolume+C*P0,row.leakedVolume+C*row.pressure);
  close(row.deliveredVolume,result.area*row.advance/1000);
  assert(row.pressure>=0&&row.pressure<=P0+1e-9);
  assert(row.cushion>=0&&row.cushion<=last.cushion+1e-10);
  assert(row.leakedVolume+1e-12>=last.leakedVolume);
  assert(row.deliveredVolume+1e-12>=last.deliveredVolume);
  last=row;
 }
}

test("Six readings preserve section differences and the actual ring clearance",()=>{
 const a=M.inspect(M.presets.barrelWear.readings,39.94);
 close(a.minimum,40.02);close(a.maximum,40.30);close(a.axialSpread,.25);
 close(a.sections[0].variation,.02);close(a.sections[1].variation,.06);
 close(a.sections[2].variation,0);close(a.diametralGaps[2],.36);close(a.radialGaps[2],.18);
 assert.equal(a.hasInterference,false);
 assert.equal(M.inspect([40,40,40,40,40,39.9],39.94).hasInterference,true);
});

test("Leakage has independently specified units and pressure/viscosity/length scaling",()=>{
 // Dm=40 mm, h=0.1 mm, L=10 mm, eta=100 Pa s, deltaP=120 bar.
 // The SI slit-flow expression reduces to Q=0.04*pi cm^3/s.
 const p={boreDiameter:40.1,ringDiameter:39.9,pressure:120,viscosity:100,length:10};
 const a=M.leakage(p);
 close(a.flow,.12566370614359173);close(a.radialGap,.1);close(a.meanDiameter,40);
 close(M.leakage({...p,pressure:240}).flow/a.flow,2);
 close(M.leakage({...p,viscosity:200}).flow/a.flow,.5);
 close(M.leakage({...p,length:20}).flow/a.flow,.5);
 // Keep mean diameter fixed while doubling the radial gap: precisely 2^3.
 close(M.leakage({...p,boreDiameter:40.2,ringDiameter:39.8}).flow/a.flow,8);
 assert.equal(M.leakage({...p,pressure:0}).flow,0);
 assert.equal(M.leakage({...p,ringDiameter:40.1}).flow,0);
});

test("A new ring does not restore a worn barrel or force a pressure drop",()=>{
 const before=M.simulate(M.presets.bothWear);
 const after=M.simulate({...M.presets.bothWear,ringDiameter:M.defaults.newRingDiameter});
 assert.deepEqual(after.params.readings,before.params.readings);
 close(after.boreDiameter,40.3);close(after.radialGap,.18);
 close(after.flowAtTarget,1.020929647823410);
 close(after.relativeLeakage,(40.12/39.97)*216);
 assert(after.flowAtTarget<before.flowAtTarget);
 assert(after.flowAtTarget>M.simulate().flowAtTarget*200);
 close(after.final.pressure,400);assert(after.additionalAdvance>2);
 assert.equal(after.capacityLimited,false);assert.equal(after.reserveExhausted,false);
 const differentPosition=M.simulate({...wornBore,selected:5});
 close(differentPosition.boreDiameter,40.02);
 assert(differentPosition.flowAtTarget<after.flowAtTarget);
 checkBalance(before);checkBalance(after);
});

test("Compensated leakage consumes cushion while pressure stays constant",()=>{
 for(const patch of [{},wornBore]){
  const a=M.simulate(patch),Q=a.flowAtTarget,T=a.params.duration;
  close(a.deliveredVolume,Q*T);close(a.leakedVolume,Q*T);
  close(a.additionalAdvance,Q*T*1000/a.area);
  assert(a.additionalAdvance>0);
  for(const row of a.series)close(row.pressure,a.params.pressure);
  assert.equal(a.capacityLimited,false);assert.equal(a.reserveExhausted,false);
  checkBalance(a);
 }
 const healthy=M.simulate();
 close(healthy.flowAtTarget,.004708854688652);
 close(healthy.relativeLeakage,1);
});

test("Capacity limitation alone follows the analytic constant-supply pressure response",()=>{
 const a=M.simulate({...wornBore,capacity:.5,cushion:20});
 const K=a.conductance,C=a.params.compliance,q=.5;
 for(const row of a.series){
  close(row.pressure,q/K+(400-q/K)*Math.exp(-K*row.time/C));
  close(row.deliveredVolume,q*row.time);
 }
 assert.equal(a.capacityLimited,true);assert.equal(a.reserveExhausted,false);
 checkBalance(a);
});

test("No cushion gives pressure decay, not a fictional capacity fault or extra screw travel",()=>{
 const a=M.simulate({...wornBore,cushion:0,capacity:3});
 for(const row of a.series){
  close(row.pressure,400*Math.exp(-a.conductance*row.time/a.params.compliance));
  assert.equal(row.cushion,0);assert.equal(row.advance,0);assert.equal(row.deliveredVolume,0);
 }
 assert.equal(a.capacityLimited,false);
 assert.equal(a.reserveExhausted,true);close(a.exhaustionTime,0);
 assert(a.pressureDrop>0);checkBalance(a);
});

test("Capacity and reserve limitation use the correct within-step exhaustion time",()=>{
 const a=M.simulate(M.presets.bothWear);
 // Independently integrate two analytic intervals: capacity-limited inflow,
 // followed by pressure relaxation once the finite displacement is spent.
 const q=3,K=4.712388980384690/400,C=.002;
 const reserve=Math.PI*40*40/4*5/1000,tx=reserve/q;
 const atEmpty=q/K+(400-q/K)*Math.exp(-K*tx/C);
 const expected=atEmpty*Math.exp(-K*(3-tx)/C);
 close(a.exhaustionTime,tx);close(a.final.pressure,expected);
 close(a.deliveredVolume,reserve);close(a.additionalAdvance,5);
 assert.equal(a.final.cushion,0);
 assert.equal(a.capacityLimited,true);assert.equal(a.reserveExhausted,true);
 checkBalance(a);
});

test("Zero leakage, zero pressure and zero duration do not consume reserve",()=>{
 for(const p of [{ringDiameter:40},{pressure:0},{duration:0}]){
  const a=M.simulate(p);
  close(a.final.cushion,5);close(a.deliveredVolume,0);close(a.leakedVolume,0);
  close(a.final.pressure,a.params.pressure);checkBalance(a);
 }
});

test("A tiny positive clearance does not lose its required compensation to cancellation",()=>{
 const a=M.simulate({ringDiameter:39.999999});
 assert(a.flowAtTarget>0);
 close(a.deliveredVolume,a.flowAtTarget*a.params.duration,1e-9,0);
 close(a.final.pressure,400);
 checkBalance(a);
});

test("Invalid measurements and impossible geometry are rejected without mutating inputs",()=>{
 const input={readings:[40,40,40,40,40,40]},saved=JSON.stringify(input);
 M.simulate(input);assert.equal(JSON.stringify(input),saved);
 for(const bad of [
  {readings:[40,40]},{readings:[40,40,40,40,40,NaN]},{ringDiameter:40.01},
  {selected:1.5},{selected:6},{viscosity:0},{pressure:-1},{capacity:-1},
  {cushion:-1},{duration:11},{length:0},{compliance:0},{newRingDiameter:40}
 ])assert.throws(()=>M.simulate(bad),RangeError);
 assert.throws(()=>M.simulate(null),TypeError);
 assert.throws(()=>M.leakage({boreDiameter:40,ringDiameter:41,pressure:400,viscosity:300,length:8}),RangeError);
 assert.throws(()=>M.leakage({boreDiameter:50,ringDiameter:40,pressure:400,viscosity:300,length:8}),RangeError,"A wide annulus is outside the thin-gap approximation");
});
