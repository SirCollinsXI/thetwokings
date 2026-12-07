(function(root){ "use strict"; const model=(function createModel(){
  const limits=Object.freeze({injection:.8,hold:1.2,target:50,openRate:4});
  const defaults=Object.freeze({ballStroke:2.4,ringStroke:.8,speed:40,ballLeak:0,ringLeak:0});
  function finite(v,min,max){v=Number(v);if(!Number.isFinite(v)||v<min||v>max)throw new RangeError("Invalid model parameter");return v;}
  function normalize(p){
    return {ballStroke:finite(p.ballStroke,.5,4),ringStroke:finite(p.ringStroke,.2,2),speed:finite(p.speed,10,100),ballLeak:finite(p.ballLeak,0,1),ringLeak:finite(p.ringLeak,0,1)};
  }
  function solve(stroke,speed,leak,t){
    if(![stroke,speed,leak,t].every(Number.isFinite)||stroke<=0||speed<=0||leak<0||leak>limits.openRate||t<0||t>limits.injection+limits.hold+1e-9)throw new RangeError("Invalid model state");
    const tc=stroke/speed;
    const c=Math.min(t,tc);
    const openFraction=Math.max(0,1-t/tc);
    const openIntegral=c-c*c/(2*tc);
    const transientLoss=limits.openRate*openIntegral;
    const seatLoss=leak*(t-openIntegral);
    const loss=transientLoss+seatLoss;
    return {closeTime:tc,openFraction,lift:stroke*openFraction,transientLoss,seatLoss,loss,available:limits.target-loss,rate:limits.openRate*openFraction+leak*(1-openFraction)};
  }
  function at(p,phase,ms){
    p=normalize(p);if(!["dose","inject","hold"].includes(phase))throw new RangeError("Invalid phase");
    const elapsed=phase==="dose"?0:phase==="inject"?finite(ms,0,800)/1000:limits.injection+finite(ms,0,1200)/1000;
    const make=(stroke,leak)=>phase==="dose"?{closeTime:stroke/p.speed,openFraction:1,lift:stroke,transientLoss:0,seatLoss:0,loss:0,available:limits.target,rate:0}:solve(stroke,p.speed,leak,elapsed);
    return {elapsed,ball:make(p.ballStroke,p.ballLeak),ring:make(p.ringStroke,p.ringLeak)};
  }
  const speedFactors=Object.freeze([1,.90,1.08,.96,1.12,.88,1.04,.92,1.10,.98]);
  const leakFactors=Object.freeze([1,1.15,.85,1.1,.95,1.2,.9,1.05,.8,1]);
  function series(p){
    p=normalize(p);
    return speedFactors.map((factor,i)=>{
      const v=p.speed*factor,l=leakFactors[i],t=limits.injection+limits.hold;
      return {shot:i+1,speed:v,leakFactor:l,ball:solve(p.ballStroke,v,p.ballLeak*l,t).available,ring:solve(p.ringStroke,v,p.ringLeak*l,t).available};
    });
  }
  function stats(values){
    const mean=values.reduce((sum,v)=>sum+v,0)/values.length;
    return {mean,range:Math.max(...values)-Math.min(...values)};
  }
  return Object.freeze({limits,defaults,normalize,solve,at,series,stats,speedFactors,leakFactors});
})(); if(typeof module==="object"&&module.exports)module.exports=model;else root.RSPModel=model; })(typeof globalThis==="object"?globalThis:this);
