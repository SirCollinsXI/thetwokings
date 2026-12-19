/* Dino-Küste · short mono samples synthesised once, only on a user gesture.
   The render loop schedules contacts by distance, independent of frame rate. */
(() => {
  'use strict';
  const hz=24000, tau=2*Math.PI, {sin,exp,min,max,random,abs,cos,PI}=Math;
  const live=new Set();
  let ctx, samples, bus, surf, wind, previous, lastSave, nextCall, finished;
  let wasCarrying, wasLanding, wasOnBridge, lastPhase, lastTremor, nextCreak;
  let lastNotice, lastHealth, events;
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
      tap:sample(.14,(t,l,h)=>exp(-53*t)*(.44*sin(tau*562*t)+.21*sin(tau*931*t)+.59*h)),
      helmet:sample(.54,(t,l,h)=>exp(-12*t)*(.47*sin(tau*361*t)+.27*sin(tau*842*t)+.27*sin(tau*1493*t))+h*exp(-47*t)),
      nut:sample(.26,(t,l,h)=>.35*body(t)+(.88*l+.31*h+.55*sin(tau*227*t))*exp(-34*t)),
      sniff:sample(.52,(t,l,h)=>sin(PI*t/.52)**2*(.53*h+.8*l+.11*sin(tau*(419*t+390*t*t)))),
      // One short noisy attack, a squeaky downward slide and exhale.
      sneeze:sample(.64,(t,l,h)=>{
        const u=max(0,t-.11), puff=min(1,43*t)*exp(-9*t);
        const voice=tau*(404*u+36*(1-exp(-13*u)))+.23*sin(164*t);
        return (1.22*h+1.5*l)*puff+sin(PI*min(1,u/.39))**2*(.38*sin(voice)+.07*sin(2*voice)+.43*h);
      }),
      gravel:sample(.27,(t,l,h)=>.56*body(t)+.84*h*(.5+.45*cos(t*384))*exp(-14*t)),
      ice:sample(.32,(t,l,h)=>.39*body(t)+h*exp(-19*t)+.12*sin(tau*(1560*t-390*t*t))*exp(-11*t)),
      sand:sample(.27,(t,l,h)=>body(t)+.78*l*exp(-25*t)+
        h*(.39*exp(-73*t)+.18*exp(-35*abs(t-.064)))),
      wood:sample(.29,(t,l,h)=>.59*body(t)+.48*h*exp(-130*t)+
        exp(-24*t)*(.32*tone(t,232)+.19*tone(t,531)+.09*tone(t,804))),
      mud:sample(.33,(t,l,h)=>{
        const u=max(0,t-.058);
        return .85*body(t)+.8*l*exp(-15*t)+.29*h*exp(-30*abs(t-.086))+
          .135*sin(tau*(185*u+1160*u*u))*exp(-19*u);
      }),
      ford:sample(.37,(t,l,h)=>{
        const u=max(0,t-.057), v=max(0,t-.112);
        const plop=x=>.17*sin(tau*(434*x+2530*x*x))*exp(-31*x);
        return .47*body(t)+(.7*l+.63*h)*exp(-14*abs(t-.052))+plop(u)+plop(v*.76);
      }),
      // Grain and two slowly sliding resonances in the bridge ropes.
      creak:sample(.73,(t,l,h)=>{
        const p=tau*(198*t+63*t*t)+.64*sin(134*t);
        return sin(PI*t/.73)**2*(.25*sin(p)+.12*sin(2.07*p)+.14*h+.38*l);
      }),
      tremor:sample(2.3,(t,l,h)=>{
        const p=tau*(72*t-6*t*t)+.62*sin(36*t);
        const fall=min(1,t*22)*exp(-1.6*t);
        return fall*(1.9*l+.23*h+.34*sin(p)+.17*sin(p*1.95))+
          (.94*l+.17*h)*exp(-5*abs(t-.71));
      }),
      hatchling:sample(.34,(t,l,h)=>{
        const p=tau*(564*t+1570*t*t-3490*t*t*t)+.65*sin(121*t);
        return sin(PI*t/.34)**2*(.31*sin(p)+.17*sin(2*p)+.08*h);
      }),
      shell:sample(.20,(t,l,h)=>{
        const snap=u=>exp(-235*abs(u));
        return (h+.23*tone(t,2107)+.19*tone(t,3292))*
          (snap(t-.011)+.69*snap(t-.046)+.43*snap(t-.057)+.31*snap(t-.103));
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
      wasCarrying=wasLanding=wasOnBridge=lastPhase=null;
      events=null;lastNotice=lastHealth=null;
      lastTremor=-Infinity;
      nextCreak=0;
      finished=false;
      nextCall=ctx.currentTime+1.7;
      return true;
    }catch{stop();return false;}
  }
  function update(travel,speed,mud,saves,done,landing=0,cargo=false,stage='',phase='',offset=0,notice='',health=100,coconut=-1,peek=0,tickle=-1,tapped=0,steps=null,soil='',storm=0,soothed=false,act='',intensity=0,stamp=0,home=0,thunder=0){
    if(!bus||finished)return;
    const lost=stage==='lost';
    done=done||lost||stage==='hatched';
    if(ctx.state!=='running'){if(done)stop();return;}
    if(![travel,speed,mud,saves].every(Number.isFinite))return;
    const t=ctx.currentTime;
    if(lastHealth!==null&&health<lastHealth)play('shell',.51,.94+random()*.12);
    lastHealth=health;
    if(done){
      finished=true;
      for(const bed of [surf,wind]){
        bed.level.setTargetAtTime(0,t,.11);
        bed.src.stop(t+.65);
      }
      if(lost){
        play('mud',.39,.71);
        play('bell',.24,.75,.19);
        play('bell',.21,.50,.53);
        play('breath',.34,.74,.56);
      }else{
        [1,1.25,1.5,2].forEach((ratio,i)=>play('bell',.32,ratio,i*.136));
        play('breath',.31,.91,.4);
        if(stage==='hatched'){
          play('hatchling',.41,1,.64,.18);
          play('hatchling',.34,1.18,.92,.16);
        }
      }
      return;
    }
    if(events){
      // Trigger from simulation time, even at reduced speed or after a pause.
      if(events.thunder<.33&&thunder>=.33)play('tremor',.54,.79,.11,-.48);
      if(act==='hiccup'&&intensity>.35&&events.intensity<=.35)play('hatchling',.32,1.63);
      if(act==='bite'&&events.act!=='bite')play('nut',.39,1.8,.33,.2);
      if(act==='sleep'&&events.act!=='sleep')play('breath',.17,1.7);
      if(act==='roar'&&events.act!=='roar'){play('sniff',.24,.92);play('hatchling',.37,1.36,.51)}
      if(stamp>0&&events.stamp<=0){play('ford',.32,1.82);play('hatchling',.2,1.29,.19)}
      if(stage==='arrival'){
        for(const [at,key,gain,rate] of [[.33,'breath',.26,.75],[1.61,'creak',.17,1.1],[2.5,'sand',.23,1.15],[3.1,'sand',.23,1.03],[4.35,'shell',.25,1.13],[5,'sand',.33,1.52],[5.3,'hatchling',.29,1.1],[5.94,'breath',.39,.82],[6.58,'sand',.19,1.4],[6.94,'sand',.21,1.61],[7.74,'bell',.14,1.5],[8.28,'hatchling',.47,1.58],[8.68,'sniff',.37,1.51],[9,'sneeze',.67,1.08],[9.49,'sniff',.43,.95],[10.1,'sneeze',.67,.51],[10.68,'sand',.32,1.23],[11.03,'hatchling',.25,.84]]){
          if(events.home<at&&home>=at)play(key,gain,rate);
        }
      }
      if(events.tapped<tapped){
        play('tap',.38,1.16);play('tap',.36,1.29,.24);play('tap',.26,1.04,.47);
      }
      if(events.coconut<.80&&coconut>=.80)play('helmet',.53,1.12);
      if(events.coconut<1.6&&coconut>=1.6){play('nut',.61,1,0,.26);play('nut',.26,1.31,.16,.28)}
      if(events.peek<=.12&&peek>.12){play('shell',.29,1.17);play('hatchling',.27,1.27,.28)}
      if(events.s<176.8&&travel>=176.8&&tickle<0)play('sniff',.54,1);
      if(events.tickle<0&&tickle>=0){play('sneeze',.83);play('hatchling',.18,1.5,.57);play('breath',.45,1.23,.67)}
      if(!events.soothed&&soothed)play('hatchling',.28,.87);
      if(events.storm<.65&&storm>=.65)play('tremor',.31,.68,0,.36);
    }
    events={tapped,coconut,peek,tickle,s:travel,storm,soothed,act,intensity,stamp,home,thunder};
    if(stage==='arrival'){
      surf.level.setTargetAtTime(.043,t,.33);wind.level.setTargetAtTime(.014,t,.3);
      return;
    }
    const coast=travel<50||travel>122;
    surf.level.setTargetAtTime((coast ? .15 : .048)*(.7+.3*sin(t*1.52)),t,.15);
    wind.level.setTargetAtTime(.034+.095*storm+.009*speed+.013*sin(.88*t),t,.18);
    if(t>=nextCall){
      nextCall=t+6+random()*3;
      if(coast&&random()<.48){
        play('gull',.12,1,0,.43);
        play('gull',.09,.92,.44,.49);
      }else play('breath',.37,.91+random()*.15);
    }
    const wood=travel>=122&&travel<=148;
    const ford=travel>58&&travel<74&&offset>6.6;
    const surface=({water:'ford',gravel:'gravel',ice:'ice',bridge:'wood',clay:'mud',rock:'wood'})[soil]||
      (wood?'wood':ford?'ford':mud>.12?'mud':'sand');
    if(wasCarrying===false&&cargo){
      play('bell',.28,1);
      play('bell',.24,2,.19);
      play('hatchling',.19,.87,.41);
    }
    wasCarrying=!!cargo;
    if(lastNotice!==notice){
      if(notice==='catch'||notice==='rescue'){
        play('bell',.25,1.5);
        play('bell',.22,2,.13);
      }
      if(notice==='purr'&&!soothed)play('breath',.57,.96);
      if(notice==='shake'){play('ford',.58,1.21);play('ford',.44,.8,.25)}
      if(notice==='timber'){play('wood',.66,.74);play('shell',.34,.51,.09)}
      if(notice==='seek')play('hatchling',.27,.85,0,max(-.8,min(.8,-offset*.19)));
    }
    lastNotice=notice;
    if(travel>=12&&travel<=75&&t-lastTremor>10){
      lastTremor=t;
      play('tremor',.33,.89+.18*random(),0,-.52);
    }
    if(wood&&(wasOnBridge===false||t>=nextCreak&&speed>1.3)){
      nextCreak=t+2.35+random();
      play('creak',.21,.78+random()*.29,0,offset>0?.35:-.35);
    }
    wasOnBridge=wood;
    // A landing window spans several render frames. Strike just once.
    if((landing>0&&wasLanding===false)||(phase==='ground'&&lastPhase!==phase)){
      play(surface,.62,.68);
      play(surface,.41,.81,.079,.18);
    }
    wasLanding=landing>0;
    lastPhase=phase;
    if(lastSave!==null&&saves>lastSave){
      play('bell',.23,1.25);
      play('bell',.18,1.5,.115);
    }
    lastSave=saves;
    // Actual footfalls from the four contact sensors, including reverse.
    const count=Number.isFinite(steps)?steps:Math.floor(travel/.7125);
    if(previous!==null&&count>previous&&(Number.isFinite(steps)||speed>.04)){
      for(let i=max(count-1,previous+1);i<=count;i++){
        const rear=i%2===1;
        const volume=(rear ? .29 : .48)*(.65+.044*speed);
        const pitch=(rear?1.12:.94)+.095*(random()-.5);
        play(surface,volume,pitch,i===count&&count>previous+1?.052:0,i%4===0||i%4===3?-.22:.22);
      }
    }
    previous=count;
  }
  window.ShoreSound={enable,stop,update};
})();
