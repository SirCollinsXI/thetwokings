/* Each profile trades speed for a different cadence and gust response.
   One continuous ride, split into three equal checkpoint sections. */
const Saddle = (() => {
  const animals={
    triceratops:{seconds:30, stride:1.55, weight:8, sway:.074, gust:.93},
    raptor:{seconds:24, stride:2.55, weight:12, sway:.133, gust:1.1},
    trex:{seconds:27, stride:1.8, weight:6, sway:.16, gust:1.03}
  };
  const clamp=(n,lo=-1,hi=1)=>Math.max(lo,Math.min(hi,n));
  function make(kind, zone=0, marks=[]) {
    const p=animals[kind];
    return {p,kind,time:zone*p.seconds/3, zone, balance:0, speed:0, wind:0,
      strain:0, grace:0, hurt:0, hearts:3, marks:marks.slice(0,zone),
      steady:0, samples:0, input:0, status:'run'};
  }
  // In each section the pennants move before the rider gets pushed.
  const fronts=[
    [[.11,.36,.91],[.53,.81,-.96]],
    [[.02,.24,-1],[.33,.58,.96],[.67,.95,-.91]],
    [[.01,.22,1],[.28,.51,-1],[.56,.74,.96],[.79,.97,-1]]
  ];
  function gust(z,u){
    for(const [a,b,f] of fronts[z]){
      if(u>a&&u<b) {
        const k=clamp(Math.min((u-a)/.055,(b-u)/.053),0,1);
        return f*k*k*(3-2*k);
      }
    }
    return 0;
  }
  function step(m,input,dt){
    if(m.status!=='run' || !Number.isFinite(dt) || dt<=0)return;
    const limit=Math.min(dt,.1);
    // Small integration steps keep control feel independent of refresh rate.
    const n=Math.ceil(limit*120);
    for(let i=0;i<n&&m.status==='run';i++) evolve(m,clamp(input),limit/n);
  }
  function evolve(m,input,dt){
    const p=m.p;
    m.time+=dt;
    const u=m.time*3/p.seconds-m.zone;
    m.wind=gust(m.zone,u);
    m.input+=(input-m.input)*(1-Math.exp(-9*dt));
    m.hurt=Math.max(0,m.hurt-dt*1.7);
    m.grace=Math.max(0,m.grace-dt);
    const sway=Math.sin(m.time*p.stride*Math.PI)*p.sway;
    const equilibrium=.99*m.input + gust(m.zone,u-.027)*p.gust + sway;
    m.speed+=(p.weight*p.weight*(equilibrium-m.balance)-1.78*p.weight*m.speed)*dt;
    m.balance=clamp(m.balance+m.speed*dt,-1.2,1.2);
    const tilt=Math.abs(m.balance);
    if(tilt<.39)m.steady+=dt;
    m.samples+=dt;
    if(!m.grace){
      m.strain=clamp(m.strain+dt*(tilt>.72?1.18:tilt>.56?.38:-1.45),0,1);
      if(m.strain>=1){
        m.hearts--;m.strain=0;m.hurt=1;m.grace=1.28;
        m.balance*=.38;m.speed=0;
        if(!m.hearts){m.status='fail';return;}
      }
    }
    if(u>=1){
      m.marks.push(m.steady/m.samples);
      m.steady=m.samples=0;
      if(m.zone===2){m.status='won';m.time=p.seconds;}
      else m.zone++;
    }
  }
  return {make,step,animals,gust};
})();
if(typeof module!=='undefined')module.exports=Saddle;
