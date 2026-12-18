/* Dino-Küste · short mono samples synthesised once, only on a user gesture.
   The render loop schedules contacts by distance, independent of frame rate. */
(() => {
  'use strict';
  const hz=24000, tau=2*Math.PI, {sin,exp,min,max,random,abs,cos,PI}=Math;
  const live=new Set();
  let ctx, samples, bus, surf, wind, previous, lastSave, nextCall, finished;
  function sample(length, fn) {
    const buffer=ctx.createBuffer(1,Math.ceil(length*hz),hz);
    const data=buffer.getChannelData(0);
    // Two bands of filtered noise for a deep rustle and a sandy transient.
    let low=0, mid=0;
    for(let i=0;i<data.length;i++){
      const n=random()*2-1;
      mid+=.53*(n-mid);
      low+=.102*(mid-low);
      data[i]=min(1,i/55,(data.length-1-i)/140)*fn(i/hz,low,mid-low);
    }
    return buffer;
  }
  function palette(){
    const body=t=>.51*exp(-21*t)*sin(tau*(70*t+2.7*(1-exp(-34*t))))+
      .21*exp(-44*t)*sin(tau*193*t);
    const tone=(t,f)=>sin(tau*f*t);
    return {
      sand:sample(.27,(t,l,h)=>body(t)+.78*l*exp(-25*t)+
        h*(.39*exp(-73*t)+.18*exp(-35*abs(t-.064)))),
      wood:sample(.29,(t,l,h)=>.59*body(t)+.48*h*exp(-130*t)+
        exp(-24*t)*(.32*tone(t,232)+.19*tone(t,531)+.09*tone(t,804))),
      mud:sample(.33,(t,l,h)=>{
        const u=max(0,t-.058);
        return .85*body(t)+.8*l*exp(-15*t)+.29*h*exp(-30*abs(t-.086))+
          .135*sin(tau*(185*u+1160*u*u))*exp(-19*u);
      }),
      breath:sample(.88,(t,l,h)=>{
        const p=tau*(128*t-28*t*t)+.44*sin(61*t);
        return sin(PI*t/.88)**2*(.64*l+.14*h+.19*sin(p)+.1*sin(2.03*p)+.07*sin(3*p));
      }),
      gull:sample(.54,(t,l,h)=>{
        const p=tau*(820*t+94*t*t)-29*cos(8*t);
        return sin(PI*t/.54)**2*(.31*sin(p)+.06*sin(2*p)+.05*h);
      }),
      bell:sample(.85,t=>.39*exp(-5*t)*tone(t,587.33)+.11*exp(-10*t)*tone(t,1176)),
      waves:sample(3.79,(t,l,h)=>l+.16*h),
      air:sample(3.17,(t,l,h)=>.72*l+.29*h)
    };
  }
  function play(key,volume,rate=1,delay=0,pan=0,loop=false){
    const src=ctx.createBufferSource(), gain=ctx.createGain();
    src.buffer=samples[key];
    src.playbackRate.value=rate;
    src.loop=loop;
    gain.gain.value=volume;
    src.connect(gain);
    if(pan&&ctx.createStereoPanner){
      const p=ctx.createStereoPanner();
      p.pan.value=pan;
      gain.connect(p);
      p.connect(bus);
    }else gain.connect(bus);
    src.onended=()=>live.delete(src);
    src.start(ctx.currentTime+delay);
    live.add(src);
    return {src,level:gain.gain};
  }
  function stop(){
    if(!bus)return;
    const t=ctx.currentTime;
    bus.gain.setTargetAtTime(0,t,.005);
    for(const src of live)src.stop(t+.028);
    live.clear();
    bus=surf=wind=null;
  }
  function enable(){
    const Context=window.AudioContext||window.webkitAudioContext;
    if(!Context)return false;
    try{
      if(!ctx||ctx.state==='closed'){
        ctx=new Context();
        bus=samples=null;
        live.clear();
      }
      if(ctx.state!=='running')ctx.resume()?.catch(()=>{});
      if(bus&&!finished)return true;
      stop();
      bus=ctx.createGain();
      bus.gain.value=.56;
      bus.connect(ctx.destination);
      if(!samples)samples=palette();
      surf=play('waves',0,.86,0,.39,true);
      wind=play('air',0,1.08,0,-.17,true);
      previous=null;
      lastSave=null;
      finished=false;
      nextCall=ctx.currentTime+1.7;
      return true;
    }catch{stop();return false;}
  }
  function update(travel,speed,mud,saves,done){
    if(!bus||finished)return;
    if(ctx.state!=='running'){if(done)stop();return;}
    if(![travel,speed,mud,saves].every(Number.isFinite))return;
    const t=ctx.currentTime;
    if(done){
      finished=true;
      for(const bed of [surf,wind]){
        bed.level.setTargetAtTime(0,t,.11);
        bed.src.stop(t+.65);
      }
      [1,1.25,1.5,2].forEach((ratio,i)=>play('bell',.32,ratio,i*.136));
      play('breath',.31,.91,.4);
      return;
    }
    const coast=travel<50||travel>122;
    surf.level.setTargetAtTime((coast ? .15 : .048)*(.7+.3*sin(t*1.52)),t,.15);
    wind.level.setTargetAtTime(.034+.009*speed+.013*sin(.88*t),t,.18);
    if(t>=nextCall){
      nextCall=t+6+random()*3;
      if(coast&&random()<.48){
        play('gull',.12,1,0,.43);
        play('gull',.09,.92,.44,.49);
      }else play('breath',.37,.91+random()*.15);
    }
    if(lastSave!==null&&saves>lastSave){
      play('bell',.23,1.25);
      play('bell',.18,1.5,.115);
    }
    lastSave=saves;
    // The leg cycle is 2.85 metres, with quarter-cycle offsets. A sprint
    // can plant two feet between updates. Preserve their timing, skip backlog.
    const foot=2.85/4, end=Math.floor(travel/foot);
    if(previous!==null&&speed>.04&&travel>previous){
      const wood=travel>=122&&travel<=148;
      for(let i=max(end-1,Math.floor(previous/foot)+1);i<=end;i++){
        const key=wood?'wood':mud>.12?'mud':'sand';
        const rear=i%2===1;
        const volume=(rear ? .29 : .48)*(.65+.044*speed);
        const pitch=(rear?1.12:.94)+.095*(random()-.5);
        const delay=max(0,.06-(travel-i*foot)/speed);
        play(key,volume,pitch,delay,i%4===0||i%4===3?-.22:.22);
      }
    }
    previous=travel;
  }
  window.ShoreSound={enable,stop,update};
})();
