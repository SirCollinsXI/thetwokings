/* Each profile trades speed for a different cadence and gust response.
   One continuous ride, split into three equal checkpoint sections. */
const Saddle = (() => {
  const animals={
    triceratops:{seconds:30, stride:1.55, weight:8, sway:.074, gust:.93},
    raptor:{seconds:24, stride:2.55, weight:12, sway:.133, gust:1.1},
    trex:{seconds:27, stride:1.8, weight:6, sway:.16, gust:1.03}
  };
  const clamp=(n,lo=-1,hi=1)=>Math.max(lo,Math.min(hi,n));
  const terrain=typeof module!=='undefined' ? require('./terrain.js') : Terrain;
  function make(kind, zone=0, marks=[], trust=55) {
    const p=animals[kind];
    return {p,kind,time:zone*p.seconds/3, zone, balance:0, speed:0, wind:0,
      strain:0, grace:0, hurt:0, hearts:3, marks:marks.slice(0,zone),
      steady:0, samples:0, input:0, status:'run', trust:clamp(trust,55,100),
      slip:0, side:1, recover:0, assist:0, rescues:0, caught:false, hanging:false,
      phase:zone*p.seconds/3*p.stride*Math.PI*2, ground:terrain.sample(zone/3)};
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
    const pace=m.hanging ? .48 : 1;
    const elapsed=dt*pace*m.ground.speed;
    m.time+=elapsed;
    m.phase+=elapsed*p.stride*Math.PI*2;
    m.ground=terrain.sample(m.time/p.seconds);
    m.recover=Math.max(0,m.recover-dt/0.8);
    const bond=(m.trust-55)/45;
    const help=bond*Math.min(1,m.strain*2.5);
    m.assist+=(help-m.assist)*(1-Math.exp(-7*dt));
    const u=m.time*3/p.seconds-m.zone;
    m.wind=gust(m.zone,u);
    m.input+=(input-m.input)*(1-Math.exp(-9*dt));
    m.hurt=Math.max(0,m.hurt-dt*1.7);
    m.grace=Math.max(0,m.grace-dt);
    const sway=Math.sin(m.time*p.stride*Math.PI)*p.sway;
    const equilibrium=.99*m.input + gust(m.zone,u-.027)*p.gust + sway
      +m.ground.force - m.assist*m.balance*.23;
    m.speed+=(p.weight*p.weight*(equilibrium-m.balance)-1.78*p.weight*m.speed)*dt;
    m.balance=clamp(m.balance+m.speed*dt,-1.2,1.2);
    const tilt=Math.abs(m.balance);
    if(tilt<.39&&!m.hanging)m.steady+=elapsed;
    m.samples+=elapsed;
    // The three hearts are grip, not extra lives. A real correction can
    // restore them before the last hand lets go. Course time slows while
    // hanging, so a change of heading is possible even on a fast raptor.
    if(!m.grace){
      if(!m.hanging){
        m.strain=clamp(m.strain+dt*(tilt>.71?1.32:tilt>.56?.55:-1.6),0,1);
        m.side=m.balance<0?-1:1;
        if(m.strain>=.59){m.hanging=true;m.hurt=.5;}
      }
      if(m.hanging){
        m.strain+=dt*(.43-.09*bond);
        const catchByDino=m.trust===100&&!m.caught&&m.strain>.86&&m.input*m.side<.25;
        if(catchByDino || (m.input*m.side<-.24 && m.balance*m.side<.52)){
          if(catchByDino){m.caught=true;m.assist=1;}
          m.recover=1;m.rescues++;m.grace=.84;m.hanging=false;
          m.strain=0;m.balance*=.27;m.speed=0;m.hurt=0;
        }else if(m.strain>=1){
          m.status='fail';m.strain=m.slip=1;m.hearts=0;return;
        }
      }
      m.hearts=m.strain>.73?1:m.strain>.38?2:3;
      m.slip=clamp((m.strain-.18)/.82,0,1);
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
