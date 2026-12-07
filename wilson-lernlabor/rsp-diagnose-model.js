/* Teaching assumptions only: an ideal concentric Newtonian clearance and a
 * lumped pressure controller. This is not a machine or material calibration. */
(function (root, factory) {
  const model = factory();
  if (typeof module === "object" && module.exports) module.exports = model;
  else root.RSPDiagnoseModel = model;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const defaults = Object.freeze({
    readings: Object.freeze([40,40,40,40,40,40]), ringDiameter: 39.94,
    nominalDiameter: 40, newRingDiameter: 39.94, selected: 2,
    viscosity: 300, pressure: 400, cushion: 5, capacity: 3,
    duration: 3, length: 8, compliance: .002
  });
  const preset = (readings, ringDiameter) => Object.freeze({ readings: Object.freeze(readings), ringDiameter, selected: 2 });
  const presets = Object.freeze({
    healthy: preset([40,40,40,40,40,40],39.94),
    ringWear: preset([40,40,40,40,40,40],39.70),
    barrelWear: preset([40.06,40.04,40.30,40.24,40.02,40.02],39.94),
    bothWear: preset([40.06,40.04,40.30,40.24,40.02,40.02],39.70)
  });
  function number(v, min, max, name) {
    if (typeof v !== "number" || !Number.isFinite(v) || v < min || v > max) throw new RangeError("Invalid " + name);
    return v;
  }
  function readings(values) {
    if (!Array.isArray(values) || values.length !== 6) throw new RangeError("Six bore readings required");
    return values.map(v => number(v,1,300,"bore reading"));
  }
  function inspect(values, ringDiameter) {
    const data = readings(values);
    number(ringDiameter,1,300,"ring diameter");
    const sections = [0,1,2].map(index => {
      const a=data[2*index], b=data[2*index+1];
      return { index, a, b, min:Math.min(a,b), max:Math.max(a,b), variation:Math.abs(a-b) };
    });
    const minimum=Math.min(...data), maximum=Math.max(...data);
    const diametralGaps=data.map(d=>d-ringDiameter);
    return { minimum, maximum, axialSpread:Math.max(...sections.map(s=>(s.a+s.b)/2))-Math.min(...sections.map(s=>(s.a+s.b)/2)),
      sections, diametralGaps, radialGaps:diametralGaps.map(d=>d/2), hasInterference:diametralGaps.some(d=>d<0) };
  }
  function normalize(input={}) {
    if (!input || typeof input!=="object" || Array.isArray(input)) throw new TypeError("Parameter object required");
    const p={...defaults,...input};
    p.readings=readings(p.readings);
    p.ringDiameter=number(p.ringDiameter,1,300,"ring diameter");
    p.nominalDiameter=number(p.nominalDiameter,1,300,"nominal diameter");
    p.newRingDiameter=number(p.newRingDiameter,1,300,"reference ring diameter");
    if(p.newRingDiameter>=p.nominalDiameter)throw new RangeError("Reference clearance must be positive");
    p.selected=number(p.selected,0,5,"selected reading");
    if(!Number.isInteger(p.selected))throw new RangeError("Selected reading must be an integer");
    p.viscosity=number(p.viscosity,1,5000,"viscosity");
    p.pressure=number(p.pressure,0,2000,"pressure difference");
    p.cushion=number(p.cushion,0,20,"cushion");
    p.capacity=number(p.capacity,0,30,"controller capacity");
    p.duration=number(p.duration,0,10,"duration");
    p.length=number(p.length,.1,100,"sealing length");
    p.compliance=number(p.compliance,.00001,1,"melt compliance");
    return p;
  }
  function leakage(p) {
    const d=number(p.boreDiameter,1,300,"bore diameter");
    const r=number(p.ringDiameter,1,300,"ring diameter");
    const pressure=number(p.pressure,0,2000,"pressure difference");
    const viscosity=number(p.viscosity,1,5000,"viscosity");
    const length=number(p.length,.1,100,"sealing length");
    if(r>d)throw new RangeError("Ring exceeds bore diameter");
    const diametralGap=d-r, radialGap=diametralGap/2, meanDiameter=(d+r)/2;
    // This guards the thin-gap approximation, not an OEM wear tolerance.
    if(radialGap/meanDiameter>.02)throw new RangeError("Clearance outside thin-gap teaching model");
    // SI slit-flow approximation, circumference pi*Dm. Convert mm -> m,
    // bar -> Pa and m^3 -> cm^3, giving cm^3/(s*bar).
    const conductance=Math.PI*(meanDiameter/1000)*Math.pow(radialGap/1000,3)*1e5*1e6/(12*viscosity*(length/1000));
    return { diametralGap, radialGap, meanDiameter, conductance, flow:conductance*pressure };
  }
  function simulate(input={}) {
    const p=normalize(input), inspection=inspect(p.readings,p.ringDiameter);
    if(inspection.hasInterference)throw new RangeError("Ring exceeds at least one bore reading");
    const boreDiameter=p.readings[p.selected];
    const gap=leakage({...p,boreDiameter});
    const reference=leakage({...p,boreDiameter:p.nominalDiameter,ringDiameter:p.newRingDiameter});
    const area=Math.PI*p.nominalDiameter*p.nominalDiameter/4; // mm^2
    const initialReserve=area*p.cushion/1000; // cm^3
    const K=gap.conductance, C=p.compliance, target=p.pressure;
    let remaining=initialReserve, pressure=target, delivered=0, leaked=0;
    let capacityLimited=false, exhaustionTime=null;
    const series=[];
    function row(time,supplyFlow){
      const cushion=remaining*1000/area;
      return {time,pressure,cushion,advance:p.cushion-cushion,leakFlow:K*pressure,
        supplyFlow,leakedVolume:leaked,deliveredVolume:delivered};
    }
    // No flow towards a cavity is modelled: this isolates extra screw travel
    // caused by leakage. Initial pressure is established before t=0.
    series.push(row(0,remaining>0?Math.min(p.capacity,K*target):0));
    const steps=200, dt=p.duration/steps;
    for(let i=1;i<=steps;i++){
      if(dt===0){series.push(row(0,0));continue;}
      const previousPressure=pressure;
      const oneMinusDecay=-Math.expm1(-K*dt/C);
      const required=K===0?Math.max(0,C*(target-pressure)/dt):Math.max(0,K*pressure+K*(target-pressure)/oneMinusDecay);
      const commanded=Math.min(p.capacity,required);
      if(remaining>1e-12&&required>p.capacity+1e-10)capacityLimited=true;
      const active=commanded>0?Math.min(dt,remaining/commanded):0;
      const volume=commanded*active;
      function evolve(start,seconds,flow){
        if(seconds===0)return start;
        if(K===0)return start+flow*seconds/C;
        const loss=-Math.expm1(-K*seconds/C);
        return start*(1-loss)+(flow/K)*loss;
      }
      pressure=evolve(pressure,active,commanded);
      pressure=evolve(pressure,dt-active,0);
      pressure=Math.max(0,Math.min(target,pressure));
      remaining=Math.max(0,remaining-volume);
      delivered+=volume;
      // Exact volume balance for both sub-intervals, including stored melt.
      leaked+=Math.max(0,volume+C*(previousPressure-pressure));
      if(exhaustionTime===null&&remaining<=1e-12&&K*target>0){
        exhaustionTime=(i-1)*dt+active;
      }
      series.push(row(i*dt,volume/dt));
    }
    const final=series[series.length-1];
    return { params:p, inspection, boreDiameter, diametralGap:gap.diametralGap,
      radialGap:gap.radialGap, conductance:K, flowAtTarget:gap.flow,
      referenceFlowAtTarget:reference.flow, relativeLeakage:K/reference.conductance,
      series, final, minimumPressure:Math.min(...series.map(s=>s.pressure)),
      additionalAdvance:final.advance, leakedVolume:leaked, deliveredVolume:delivered,
      capacityLimited, reserveExhausted:exhaustionTime!==null, exhaustionTime,
      area, referenceRadialGap:reference.radialGap, pressureDrop:target-final.pressure };
  }
  return Object.freeze({defaults,presets,normalize,inspect,leakage,simulate});
});
