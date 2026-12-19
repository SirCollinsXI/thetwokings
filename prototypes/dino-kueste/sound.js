/* Smaragdküste · local character recordings, foley and adaptive score.
   No network request or AudioContext before a start or sound test gesture.
   The score uses the audio clock; actions use Godot simulation events. */
(() => {
  'use strict';
  const hz=24000, tau=2*Math.PI, {sin,exp,min,max,random,abs,cos,PI}=Math;
  const live=new Set();
  const levels={master:1,music:1,voices:1,effects:1,ambient:1};
  let ctx, samples, bus, channels, surf, wind, previous, lastSave, nextCall, finished;
  let wasCarrying, wasLanding, wasOnBridge, lastPhase, lastTremor, nextCreak;
  let lastNotice, lastHealth, events, music, beat, nextNote, hush, mix, amber;
  let nextLeather, nextPant, nextVoice, nextWarning, bed;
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
      // Short cinch under load, then the buckle clicking against the leather.
      cinch:sample(.46,(t,l,h)=>sin(PI*t/.46)**2*(.29*l+.17*h+
        .18*sin(tau*(154*t+561*t*t)+.35*sin(197*t))) +
        exp(-129*abs(t-.36))*(.36*h+.32*tone(t,1279))),
      heart:sample(.23,t=>exp(-15*t)*(.60*tone(t,70)+.25*tone(t,143))),
      // Instruments in D. These voices are built once and transposed by
      // resampling, including the piano harmonics, soft detuning and mallet.
      key:sample(1.7,(t,l,h)=>exp(-2.8*t)*(.39*tone(t,293.66)+.22*tone(t,294.5)+
        exp(-5*t)*(.33*tone(t,587.9)+.16*tone(t,881.65))+.12*h*exp(-80*t))),
      pad:sample(2.28,t=>min(1,t*6)*min(1,(2.28-t)*1.8)*(.20*tone(t,146.83)+
        .19*tone(t,147.44)+.12*tone(t,293.55)+.05*tone(t,439.88))),
      bass:sample(.58,t=>exp(-5*t)*(.62*tone(t,73.42)+.36*tone(t,146.84)+
        .18*exp(-8*t)*tone(t,220.26))),
      kick:sample(.29,(t,l,h)=>exp(-13*t)*(.7*sin(tau*(58*t+1.85*(1-exp(-57*t))))+
        .23*tone(t,118)+.41*h*exp(-74*t))),
      seed:sample(.12,(t,l,h)=>h*exp(-33*t)),
      rim:sample(.21,(t,l,h)=>exp(-28*t)*(.29*tone(t,407)+.32*tone(t,890)+.65*h)),
      waves:sample(3.79,(t,l,h)=>l+.16*h),
      air:sample(3.17,(t,l,h)=>.72*l+.29*h)
    };
  }
  // Decode the four takes in each family progressively. For field tests
  // without a network or decoder, all three families have a synth voice.
  const takes={mira:[],kid:[],wood:[]}, lastTake={};
  let loading=false;
  async function loadRecordings(){
    if(loading||typeof fetch!=='function'||!ctx.decodeAudioData)return;
    loading=true;
    const owner=ctx, bank=samples;
    const jobs=[];
    for(let i=1;i<=4;i++)for(const family of Object.keys(takes))jobs.push([family,family+i]);
    jobs.splice(3,0,['music','ride']);
    async function worker(){
      while(jobs.length&&owner===ctx){
        const [family,id]=jobs.shift();
        try{
          const response=await fetch('audio/'+id+'.mp3?v=9',{credentials:'same-origin'});
          if(!response.ok)continue;
          const b=await owner.decodeAudioData(await response.arrayBuffer());
          if(owner!==ctx||!b||b.duration<.04||b.duration>(family==='music'?60:8))continue;
          if(family==='music'){
            // The four-bar master is already looped. Keep its exact duration;
            // remove any discontinuity left at the splice by MP3 decoding.
            const n=Math.round(.002*b.sampleRate);
            for(let c=0;c<b.numberOfChannels;c++){
              const pcm=b.getChannelData(c);
              const edge=(pcm[0]+pcm[pcm.length-1])*.5;
              for(let i=0;i<n;i++){
                const blend=.5+.5*cos(PI*i/n), j=pcm.length-1-i;
                pcm[j]+=blend*(edge-pcm[j]);
                pcm[i]+=blend*(edge-pcm[i]);
              }
            }
            bank.ride=b;
            continue;
          }
          bank[id]=b;
          takes[family].push(id);
        }catch{/* The procedural sound already in the palette remains available. */}
      }
    }
    await Promise.all([worker(),worker()]);
  }
  // Keep the player's faders independent of score ducking, fades and weather.
  function setLevels(values){
    for(const key of Object.keys(levels)){
      const value=values?.[key];
      if(!Number.isFinite(value))continue;
      levels[key]=max(0,min(1,value));
      if(!channels)continue;
      const gain=channels[key].gain, now=ctx.currentTime, from=gain.value;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(from,now);
      gain.linearRampToValueAtTime(levels[key],now+.016);
    }
  }
  function outputFor(key){
    switch(key){
      case 'sniff':case 'sneeze':case 'breath':case 'hatchling':return channels.voices;
      case 'waves':case 'air':case 'gull':return channels.ambient;
      default:return channels.effects;
    }
  }
  function play(key,volume,rate=1,delay=0,pan=0,loop=false,output=outputFor(key),gate=0,offset=0){
    const src=ctx.createBufferSource(), gain=ctx.createGain();
    src.buffer=samples[key];
    src.playbackRate.value=rate;
    src.loop=loop;
    gain.gain.value=volume;
    const when=ctx.currentTime+delay;
    if(gate>0&&src.buffer.duration>gate*rate){
      gain.gain.setValueAtTime(volume,when+gate*.72);
      gain.gain.linearRampToValueAtTime(0,when+gate);
    }
    src.connect(gain);
    if(pan&&ctx.createStereoPanner){
      const p=ctx.createStereoPanner();
      p.pan.value=pan;
      gain.connect(p);
      p.connect(output);
    }else gain.connect(output);
    src.onended=()=>live.delete(src);
    src.start(when,offset);
    if(gate>0)src.stop(when+gate+.01);
    live.add(src);
    return {src,level:gain.gain};
  }
  // Pick a different take at each call. Amber sounds rounder and lower.
  function voice(family,gain,pitch=1,delay=0,pan=0,gate=1.5){
    const pool=takes[family];
    let id=pool[Math.floor(random()*pool.length)];
    if(id&&id===lastTake[family])id=pool[(pool.indexOf(id)+1)%pool.length];
    lastTake[family]=id;
    const rate=pitch*(.965+.07*random())*(family==='kid'?(amber? .89:1.07):1);
    if(id)play(id,gain,rate,delay,pan,false,family==='wood'?channels.effects:channels.voices,gate);
    else play(({mira:'breath',kid:'hatchling',wood:'creak'})[family],gain,rate,delay,pan);
  }
  function knock(reply=false){
    if(!music||finished||ctx.state!=='running')return;
    play('tap',.43,reply?(amber?1.2:1.39):.86,0,reply? .14:-.09);
  }
  // 108 BPM. Shared harmonic rhythm keeps every layer in phase as the
  // player moves between the main groove, a gallop and the sleeping bridge.
  const verse=[[-3,0,4,7],[-7,-3,0,4],[0,4,7,14],[-5,0,2,7]];
  const volcano=[[-3,0,4,7],[-7,-3,0,4],[-8,-5,-1,4],[-10,-7,-3,2]];
  const motif=[1,-1,2,3,-1,2,-1,-1,1,-1,3,-1,2,-1,1,-1];
  const eighth=60/108/2;
  function score(t,stage,act,phase,home,route,streak,speed,near,storm){
    const rest=act==='sleep', end=stage==='arrival';
    const danger=!!phase||near>0;
    if(danger&&t>=hush){
      hush=t+.88;
      play('heart',.49,.89);
      play('heart',.34,1.08,.19);
    }
    // Leave room for both sneezes and the shadow sequence's comic pauses.
    const space=end&&((home>7.7&&home<11)||(home>12.2&&home<15.6));
    const level=t<hush? .015:space? .045:rest? .13:end? .48:act==='check'? .14:.43;
    if(mix!==level){
      music.gain.setTargetAtTime(level,t,level<mix? .04:.19);
      mix=level;
    }
    if(nextNote===null)nextNote=t+.04;
    // Do not play all the missed beats in a burst after a renderer stall.
    if(nextNote<t){
      const gap=Math.ceil((t-nextNote)/eighth);
      beat+=gap;nextNote+=gap*eighth;
    }
    if(!bed&&samples.ride){
      // Enter at the current phrase position even on a slow connection.
      const step=samples.ride.duration/32;
      bed=play('ride',0,step/eighth,nextNote-t,0,true,music,0,(beat%32)*step);
      bed.level.setTargetAtTime(.4,nextNote,.55);
    }
    while(nextNote<t+.32){
      const i=beat%8, bar=Math.floor(beat/8)%4;
      const dark=!end&&route===2, jungle=!end&&route===1;
      const chord=end?verse[2]:(dark?volcano:verse)[bar];
      const groove=!end&&!rest&&stage==='ride'&&speed>.8;
      const gallop=groove&&streak>=2;
      const wait=nextNote-t+(i%2? .014:0);
      const note=(key,gain,n=0,pan=0)=>play(key,gain,2**(n/12),wait,pan,false,music);
      if(i===0&&!rest){
        note('pad',end? .41:.26,chord[0],-.27);
        note('pad',end? .3:.18,chord[2],.27);
      }
      if(groove){
        if(i===0||i===4||(gallop&&i%2===0))note('kick',dark? .43:.34);
        if(i===0||i===5||gallop&&i===3||dark&&i===6)
          note('bass',dark? .51:.43,chord[0]+(gallop&&i===3?12:0));
        if(i%2||gallop)note('seed',i%2? .31:.14,2,i%4===1? .4:-.4);
        if(i===2||i===6||jungle&&i===3)note('rim',jungle? .24:.16,jungle?-4:1,-.28);
      }
      if(rest){
        if(i===0||i===4)note('key',.47,chord[i===0?2:1],.13);
      }else if(end){
        if(i%2===0)note('key',.33,[0,4,7,14,12,7,4,2][beat%16/2],.17);
      }else{
        const j=motif[beat%16];
        if(j>=0)note('key',dark? .20:.32,chord[j]+(jungle&&i===0?12:0),i%2? .2:-.12);
        if(groove&&storm>.5&&i%2)note('bass',.15,chord[0]+12);
      }
      beat++;nextNote+=eighth;
    }
  }
  function stop(){
    if(!bus)return;
    const t=ctx.currentTime;
    bus.gain.setTargetAtTime(0,t,.005);
    if(ctx.state!=='running')bus.disconnect();
    for(const src of live)src.stop(t+.028);
    live.clear();
    bus=channels=surf=wind=music=bed=null;
  }
  // Call synchronously in the gesture, before decoding or awaiting anything.
  // Safari also reports "interrupted" after calls and app switches.
  function openMixer(){
    const Context=window.AudioContext||window.webkitAudioContext;
    if(!Context)return false;
    try{
      if(!ctx||ctx.state==='closed'){
        ctx=new Context();
        ctx.onstatechange=()=>window.dispatchEvent(new Event('shoresoundstate'));
        bus=channels=surf=wind=music=bed=samples=null;
        loading=false;
        for(const family in takes)takes[family].length=0;
        live.clear();
      }
      if(ctx.state!=='running')ctx.resume()?.catch(()=>{});
      if(bus)return true;
      bus=ctx.createGain();
      bus.gain.value=.56;
      bus.connect(ctx.destination);
      channels={};
      for(const key of Object.keys(levels)){
        const node=channels[key]=ctx.createGain();
        node.gain.value=levels[key];
        node.connect(key==='master'?bus:channels.master);
      }
      if(!samples)samples=palette();
      loadRecordings();
      return true;
    }catch{stop();return false;}
  }
  function unlock(){
    if(!music||finished)return false;
    return ctx.state==='closed'?enable():openMixer();
  }
  function preview(){
    // A test during pause must not start a score, wind or surf loop. Replace
    // the last paused test on repeated taps instead of stacking sounds.
    if(!music||finished)stop();
    if(!openMixer())return false;
    play('waves',.16,.86,0,.39,false,channels.ambient,1.22);
    play('helmet',.38,1.12);
    play('key',.34,1.5,.04,-.15,false,channels.music);
    voice('kid',.51,1.02,.21,.17,.95);
    return true;
  }
  function enable(){
    if((!music&&live.size)||finished)stop();
    if(!openMixer())return false;
    if(music)return true;
    try{
      music=ctx.createGain();
      mix=music.gain.value=0;
      music.connect(channels.music);
      beat=hush=nextLeather=nextPant=nextVoice=nextWarning=0;
      nextNote=null;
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
  const finale=[
    [.33,'breath',.26,.75],[1.61,'creak',.17,1.1],[2.5,'sand',.23,1.15],
    [3.1,'sand',.23,1.03],[4.35,'shell',.25,1.13],[5,'sand',.33,1.52],
    [5.3,'hatchling',.29,1.1],[5.94,'mira',.39,.94],[6.58,'sand',.19,1.4],
    [6.94,'sand',.21,1.61],[7.74,'bell',.14,1.5],[8.28,'hatchling',.47,1.58],
    [8.68,'sniff',.37,1.51],[9,'sneeze',.67,1.08],[9.49,'sniff',.43,.95],
    [10.1,'sneeze',.67,.51],[10.68,'sand',.32,1.23],[11.03,'hatchling',.25,.84],
    [12.5,'kid',.42,.97],[13.35,'hatchling',.44,1.5],[14.12,'sniff',.31,1.17],
    [14.65,'hatchling',.54,1.32],[15.45,'sand',.85,.58],[15.52,'nut',.32,.81],
    [15.85,'kid',.48,1.26]
  ];
  function update(travel,speed,mud,saves,done,landing=0,cargo=false,stage='',phase='',offset=0,notice='',health=100,coconut=-1,peek=0,tickle=-1,tapped=0,steps=null,soil='',storm=0,soothed=false,act='',intensity=0,stamp=0,home=0,thunder=0,options={}){
    if(!music||finished)return;
    const lost=stage==='lost';
    done=done||lost||stage==='hatched';
    if(ctx.state!=='running'){if(done)stop();return;}
    if(![travel,speed,mud,saves].every(Number.isFinite))return;
    const t=ctx.currentTime;
    const {egg=1,route=0,energy=100,slip=0,streak=0,near=0,spring=0,high=0,sneezeAt=180,
      stress=.58+.25*speed/8,strap=0}=options;
    amber=egg===2;
    if(lastHealth!==null&&health<lastHealth)play('shell',.51,.94+random()*.12);
    lastHealth=health;
    if(done){
      finished=true;
      music.gain.setTargetAtTime(0,t,.18);
      for(const loop of [surf,wind,bed]){
        if(!loop)continue;
        loop.level.setTargetAtTime(0,t,.11);
        loop.src.stop(t+.65);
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
    score(t,stage,act,phase,home,route,streak,speed,near,storm);
    if(events){
      // Trigger from simulation time, even at reduced speed or after a pause.
      if(events.thunder<.33&&thunder>=.33)play('tremor',.54,.79,.11,-.48);
      if(act==='hiccup'&&intensity>.35&&events.intensity<=.35)play('hatchling',.32,1.63);
      if(act==='bite'&&events.act!=='bite')play('nut',.39,1.8,.33,.2);
      if(act==='sleep'&&events.act!=='sleep'){
        voice('kid',.24,.77,0,.13);
        play('breath',.22,1.7,1.1);
      }
      if(act==='check'&&events.act!=='check'){
        play('sniff',.34,.83);
        voice('kid',.43,1.17,.49,.21,.9);
        voice('mira',.41,.84,1.33,-.12);
      }
      if(act==='heights'&&events.act!=='heights')voice('kid',.35,.93,0,.24,.8);
      if(act==='wake'&&events.act!=='wake')voice('kid',.41,1.21,.12,.17);
      if(high>0&&!(events.high>0)){
        play('rim',.53,.91);
        play('tap',.38,1.4,.025);
        voice('kid',.43,1.18,.12,0,.88);
      }
      if(spring>0&&!(events.spring>0))play('hatchling',.38,1.43);
      if(act==='roar'&&events.act!=='roar'){play('sniff',.24,.92);play('hatchling',.37,1.36,.51)}
      if(stamp>0&&events.stamp<=0){play('ford',.32,1.82);play('hatchling',.2,1.29,.19)}
      if(stage==='arrival'){
        for(const [at,key,gain,rate] of finale){
          if(events.home>=at||home<at)continue;
          if(key==='kid'||key==='mira')voice(key,gain,rate,0,0,key==='kid'? .75:1.08);
          else play(key,gain,key==='hatchling'&&amber?rate*.86:rate);
        }
      }
      if(events.tapped<tapped){
        play('tap',.38,1.16);play('tap',.36,1.29,.24);play('tap',.26,1.04,.47);
      }
      if(events.coconut<.80&&coconut>=.80)play('helmet',.53,1.12);
      if(events.coconut<1.6&&coconut>=1.6){play('nut',.61,1,0,.26);play('nut',.26,1.31,.16,.28)}
      if(events.peek<=.12&&peek>.12){play('shell',.29,1.17);voice('kid',.41,1.12,.28,.14)}
      if(events.s<sneezeAt-3.2&&travel>=sneezeAt-3.2&&tickle<0)play('sniff',.54,1);
      if(events.tickle<0&&tickle>=0){play('sneeze',.83);play('hatchling',.18,1.5,.57);play('breath',.45,1.23,.67)}
      if(!events.soothed&&soothed&&!high)voice('kid',.34,.88);
      if(events.storm<.65&&storm>=.65)play('tremor',.31,.68,0,.36);
    }
    events={tapped,coconut,peek,tickle,s:travel,storm,soothed,act,intensity,stamp,home,thunder,spring,high};
    if(stage==='arrival'){
      surf.level.setTargetAtTime(.043,t,.33);wind.level.setTargetAtTime(.014,t,.3);
      return;
    }
    const coast=travel<50||travel>122;
    const tiring=min(1,max(0,(55-energy)/55));
    if(tiring>0&&t>=nextPant){
      play('breath',.29+.27*tiring,.98+.4*tiring);
      nextPant=t+2.6-1.6*tiring;
    }
    const strain=min(1,max(strap,slip));
    if(cargo&&strain>.54&&t>=nextLeather){
      play('cinch',.32+.31*strain,.76+.42*strain,0,.16);
      nextLeather=t+1.12-.59*strain;
    }
    surf.level.setTargetAtTime((coast ? .15 : .048)*(.7+.3*sin(t*1.52)),t,.15);
    wind.level.setTargetAtTime(.034+.095*storm+.009*speed+.013*sin(.88*t),t,.18);
    if(t>=nextCall){
      nextCall=t+6+random()*3;
      if(coast&&random()<.48){
        play('gull',.12,1,0,.43);
        play('gull',.09,.92,.44,.49);
      }else if(!tiring&&act!=='sleep'&&t>=nextVoice){
        if(speed<.24)play('sniff',.32,.74);
        else voice('mira',.38,.93+random()*.17);
        nextVoice=t+2;
      }
    }
    const wood=travel>=122&&travel<=148;
    const ford=travel>58&&travel<74&&offset>6.6;
    const surface=({water:'ford',gravel:'gravel',ice:'ice',bridge:'wood',clay:'mud',rock:'wood'})[soil]||
      (wood?'wood':ford?'ford':mud>.12?'mud':'sand');
    if(wasCarrying===false&&cargo){
      play('bell',.28,1);
      play('bell',.24,2,.19);
      play('hatchling',.19,.87,.41);
      voice('mira',.34,.98,.79,-.08);
      nextVoice=t+2.6;
    }
    wasCarrying=!!cargo;
    if(lastNotice!==notice){
      if(notice==='catch'||notice==='rescue'){
        play('bell',.25,1.5);
        play('bell',.22,2,.13);
      }
      if(notice==='purr'&&!soothed){voice('mira',.56,.95);nextVoice=t+2.1}
      if(notice==='shake'){play('ford',.58,1.21);play('ford',.44,.8,.25)}
      if(notice==='timber'){play('wood',.66,.74);play('shell',.34,.51,.09)}
      if(notice==='seek')play('hatchling',.27,.85,0,max(-.8,min(.8,-offset*.19)));
    }
    lastNotice=notice;
    if(travel>=12&&travel<=75&&t-lastTremor>10){
      lastTremor=t;
      play('tremor',.33,.89+.18*random(),0,-.52);
    }
    if(wood&&(stress>.79||speed>6.1)&&t>=nextWarning){
      voice('wood',.59,.78,0,offset>0? .27:-.27,1.15);
      play('shell',.24,.56,.11);
      nextWarning=t+1.43;
      nextCreak=t+1.73;
    }else if(wood&&(wasOnBridge===false||t>=nextCreak&&speed>1.3)){
      nextCreak=t+2.35+random();
      voice('wood',.29,.94+random()*.23,0,offset>0? .35:-.35);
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
        play(surface,volume,pitch,i===count&&count>previous+1? .052:0,i%4===0||i%4===3?-.22:.22);
      }
    }
    previous=count;
  }
  window.ShoreSound={enable,stop,prime:openMixer,unlock,preview,setLevels,update,knock,
    get state(){return ctx?.state||'idle'},
    get loaded(){return {mira:takes.mira.length,kid:takes.kid.length,wood:takes.wood.length,ride:!!samples?.ride}}
  };
})();
