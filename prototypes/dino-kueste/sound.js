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
  // The short clips use one shared bank. Decode two at a time, with the
  // next requested sound ahead of ambient and supporting voices.
  const takes={mira:[],kid:[],wood:[]}, lastTake={};
  const calls=['purr','snort','chuff','sapphire','flute','amber','trumpet',
    'horn','trill','whistle','trilldeep','rumble','bass','coo','croon'];
  const young=['kidsoft','kidplay','kidwow','kidsleep','kidcall','kidchirp','kiddream','kidlaugh'];
  const field=['waves','forest','volcano','rain','wind','birds'];
  const variant=(id,n,count=4)=>id+(n%count?String(n%count+1):'');
  const shortCache=new Map();
  function storeClip(id,b){
    const key=recorded(id);
    samples[key]=b;
    const take=id.slice(0,-1);
    if(takes[take]){takes[take].push(key);return}
    if(id==='ride')return;
    shortCache.set(id,b.length*b.numberOfChannels*4);
    // Keep at most ~13 MiB of decoded supporting clips on mobile.
    let bytes=0;
    for(const n of shortCache.values())bytes+=n;
    for(const [name,n] of shortCache){
      if(bytes<=13*1024*1024)break;
      shortCache.delete(name);failed.delete(name);
      delete samples[recorded(name)];bytes-=n;
    }
  }
  const grounds=['sand','wood','mud','rock','water','grass'];
  const recorded=id=>'clip_'+id;
  let loading=false, enabled=true, track='auto', islandMode=false;
  let queue=[], pending=0, failed=new Set(), ambientLayers=[];
  const requestable=()=>typeof fetch==='function'&&ctx?.decodeAudioData;
  async function decode(id,owner){
    const res=await fetch('audio/'+id+'.mp3?v=12',{credentials:'same-origin'});
    if(!res.ok)throw Error('Missing audio');
    const data=await res.arrayBuffer();
    return new Promise((resolve,reject)=>{
      const job=owner.decodeAudioData(data,resolve,reject);
      if(job?.then)job.then(resolve,reject);
    });
  }
  function loadClip(id,priority=false){
    if(!requestable()||samples[recorded(id)]||failed.has(id))return;
    if(priority)queue.unshift(id);else queue.push(id);
    failed.add(id); // also prevents duplicates while queued
    pump();
  }
  function pump(){
    const owner=ctx;
    while(pending<2&&queue.length){
      const id=queue.shift();
      pending++;
      decode(id,owner).then(b=>{
        if(!b||owner!==ctx||b.duration<.04||b.duration>(/^(wild|finale)/.test(id)?20:9.2))return;
        storeClip(id,b);
      }).catch(()=>{}).finally(()=>{
        if(owner===ctx){pending--;pump()}
      });
    }
  }
  function loadRecordings(){
    if(loading||!requestable())return;
    loading=true;
    for(let i=1;i<=4;i++)for(const family of Object.keys(takes))loadClip(family+i);
  }
  function ready(id,fallback){return samples[recorded(id)]?recorded(id):fallback}
  function soundOf(g,baby,serial=0){
    // A repeat uses another take of the same creature. Variants 31 and
    // 32 share the baby's laugh family with 29 and 30.
    const n=(baby?g.baby:g.adult)-1;
    return variant((baby?young:calls)[n>>2],n+serial);
  }
  function outroId(route,record){
    return variant(record?'finale':'wild',child.baby+route,record?7:8);
  }
  function warmRide(){
    if(levels.effects){
      loadClip(variant('sandstep',weather));
      for(const id of ['leap','touchdown','crack'])loadClip(variant(id,weather));
    }
    if(levels.voices){
      loadClip(soundOf(rider,false),true);loadClip(soundOf(child,true),true);
      loadClip(variant('purr',rider.family));
    }
  }
  // Keep the player's faders independent of score ducking, fades and weather.
  function setLevels(values){
    if(typeof values?.enabled==='boolean')enabled=values.enabled;
    if(['auto','restlicht','route','heart'].includes(values?.track))track=values.track;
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
    if(!enabled||levels.master===0)stop();
  }
  function outputFor(key){
    switch(key){
      case 'sniff':case 'sneeze':case 'breath':case 'hatchling':return channels.voices;
      case 'waves':case 'air':case 'gull':return channels.ambient;
      default:return channels.effects;
    }
  }
  function play(key,volume,rate=1,delay=0,pan=0,loop=false,output=outputFor(key),gate=0,offset=0,range=null){
    const src=ctx.createBufferSource(), gain=ctx.createGain();
    src.buffer=range?.buffer||samples[key];
    if(range){src.loopStart=range.begin;src.loopEnd=range.end}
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
    src.onended=()=>{live.delete(src);src.disconnect?.();gain.disconnect?.()};
    src.start(when,offset);
    if(gate>0)src.stop(when+gate+.01);
    live.add(src);
    return {src,level:gain.gain};
  }
  // Acoustic traits are derived from the birth log, never from age, the
  // selected mount, runtime randomness or save order. Evaluate ancestors
  // before the child, including very deep pedigrees without recursion.
  function profile(dino,herd){
    const voices=new Map(), stack=[dino||{id:0}];
    while(stack.length){
      const d=stack[stack.length-1], id=d.id|0;
      const pair=(d.parents||[]).map(k=>k>=0&&k<id?herd?.list?.[k]:null);
      const parents=pair.length===2&&pair[0]&&pair[1];
      if(parents){
        const missing=pair.find(x=>!voices.has(x.id));
        if(missing){stack.push(missing);continue}
      }
      let seed=((herd?.seed||0)^Math.imul(id+1,0x71d67fff)^parseInt((d.color||'').slice(1),16))>>>0;
      const randomGene=()=>{
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        return seed/4294967296;
      };
      const side=randomGene()<.5?0:1;
      const a=parents&&voices.get(pair[side].id), b=parents&&voices.get(pair[1-side].id);
      const family=a?a.family:(id<3?id+1:1+Math.floor(randomGene()*6));
      // The two named founders have distinct recorded calls in every herd.
      const timbre=b?b.timbre:id===1?2:id===2?1:1+Math.floor(randomGene()*5);
      const pitch=a?(a.pitch+b.pitch)*.5+(randomGene()-.5)*.05:
        [.97,.88,1.10,1.06,.82,1.15][family-1]+(randomGene()-.5)*.095;
      const baby=(family-1)*5+timbre, register=randomGene()<.5?0:1;
      voices.set(id,{family,timbre,pitch,adult:2*baby-1+register,baby,
        familyFrom:a?pair[side].id:null,timbreFrom:b?pair[1-side].id:null});
      stack.pop();
    }
    return voices.get(dino?.id|0);
  }
  let rider=profile({id:0}), child=profile({id:1});
  function family(herd,mount,egg){
    lastTake.kidCount=lastTake.miraCount=0;
    rider=profile(mount,herd);
    child=profile(egg,herd);
  }
  const contours=[[1,.94],[1,.83],[1,1.17,1.08],[1,1.26,1.04],[1,.89,.76],[1,1.12]];
  function callAnimal(g,baby,gain,pitch,delay,pan,gate,preview=false){
    if(!levels.voices)return;
    const key=baby?'kid':'mira';
    const n=preview?0:(lastTake[key+'Count']||0);
    if(!preview)lastTake[key+'Count']=n+1;
    const age=soundOf(g,baby,n);
    loadClip(age,true);
    const fallback=baby?'hatchling':'breath';
    let id=ready(age,fallback);
    if(!preview&&(id===fallback||id===lastTake[key])&&takes[key].length){
      const pool=takes[key];
      id=pool[(pool.indexOf(lastTake[key])+1)%pool.length];
    }
    if(!preview){lastTake[key]=id;loadClip(soundOf(g,baby,n+1))}
    // 6 call contours × 5 overtone colours × two adult registers.
    const register=baby?1:g.adult%2? .946:1.059;
    const rate=g.pitch*pitch*register;
    const shade=g.timbre-1, contour=contours[g.family-1];
    play(id,gain*(.98-.055*shade),rate,delay,pan,false,channels.voices,gate);
    contour.forEach((v,i)=>{
      const wait=i*(baby? .095:.158);
      if(wait>=gate-.05)return;
      const layer=baby?'hatchling':shade===4?'sniff':'breath';
      play(layer,gain*(.16+.056*shade),v*rate*(.78+shade*.128),delay+wait,pan*.68,
        false,channels.voices,min(gate-wait,baby? .19:.35));
    });
  }
  let previewTimer=0, previewNodes=[];
  function clearPreview(){
    if(previewTimer){clearTimeout(previewTimer);previewTimer=0}
    for(const node of previewNodes)if(live.has(node))try{node.stop()}catch{}
    previewNodes=[];
  }
  function previewVoice(dino,herd){
    if(!enabled||!levels.master||!levels.voices)return 'muted';
    if(!dino||!openMixer())return 'error';
    try{
      clearPreview();
      const g=profile(dino,herd), baby=dino.growth<1;
      const chosen=soundOf(g,baby);
      loadClip(chosen,true);
      // A cold cache gets a short loading window before using the synth.
      let tries=0;
      const listen=()=>{
        if(!bus||!levels.voices||!enabled)return;
        if(!samples[recorded(chosen)]&&requestable()&&tries++<16){
          previewTimer=setTimeout(listen,25);return;
        }
        if(islandMode)music.gain.setTargetAtTime(.14,ctx.currentTime,.018);
        voiceUntil=ctx.currentTime+1.62;
        const before=new Set(live);
        callAnimal(g,baby,.79,1,0,0,1.62,true);
        previewNodes=[...live].filter(node=>!before.has(node));
      };
      listen();
      return 'ok';
    }catch{return 'error'}
  }
  function voice(name,gain,pitch=1,delay=0,pan=0,gate=1.5){
    if(name!=='wood'){
      const baby=name==='kid';
      callAnimal(baby?child:rider,baby,gain,pitch,delay,pan,gate);
      return;
    }
    const pool=takes.wood;
    let id=pool[Math.floor(random()*pool.length)];
    if(id&&id===lastTake.wood)id=pool[(pool.indexOf(id)+1)%pool.length];
    lastTake.wood=id;
    play(id||'creak',gain,pitch*(.965+.07*random()),delay,pan,false,channels.effects,gate);
  }
  function knock(reply=false){
    if(!music||finished||ctx.state!=='running')return;
    play('tap',.43,reply?(amber?1.2:1.39):.86,0,reply? .14:-.09);
  }
  // The masters were stretched offline, so even the 84→150 change
  // stays at unit playback rate. Keep only the playing and upcoming loop.
  let current=null, pendingBeat=null, desired='', changedAt=0, bpm=108;
  let waiting='', cached=null, scoreFailures=new Set();
  let timer=0, voiceUntil=0, weather=0, ambientDue=0, landIndex=0, loadedRide=false;
  function title(route){
    if(islandMode){
      const tab=window.Saddle3D?.islandSection;
      return tab==='Breed'?'nursery':tab==='Book'?'heritage':'island';
    }
    if(track==='heart')return track;
    if(track==='restlicht'||(track==='auto'&&window.Saddle3D?.challenge))return 'restlicht';
    return (window.Saddle3D?.period===3?'night':'ride')+(route+1);
  }
  function tempo(speed,soil,travel,sprinting,stage,act){
    if(islandMode||act==='sleep'||stage==='arrival')return 84;
    const slow=soil==='water'||soil==='clay'||soil==='mud';
    const fast=soil==='rock'||soil==='ice';
    const goal=travel>=185?1.8:travel>=167?.85:0;
    const v=abs(speed)+(sprinting&&speed>1?1.22:0)+(slow?-1.07:fast?.36:0)+goal;
    return v<.55?84:v<2.8?96:v<4.2?108:v<5.55?120:v<6.65?132:v<8.5?144:150;
  }
  function edges(buffer,seconds){
    const hz=buffer.sampleRate;
    const extra=Math.round((buffer.duration-seconds)*44100);
    // Account for decoders retaining LAME priming, or also the Info frame.
    const lead=extra>=2302?2257:extra>=1102?1105:0;
    const begin=Math.round(lead*hz/44100)/hz;
    const end=min(buffer.duration,begin+Math.round(seconds*hz)/hz);
    const a=Math.round(begin*hz), b=Math.round(end*hz), n=Math.round(.002*hz);
    for(let c=0;c<buffer.numberOfChannels;c++){
      const data=buffer.getChannelData(c);
      for(let i=0;i<n;i++){data[a+i]*=i/n;data[b-i-1]*=i/n}
    }
    return {buffer,begin,end};
  }
  function requestMusic(id,n){
    if(!requestable()||waiting||pendingBeat||!levels.music||cached?.id===id||current?.id===id||
       pendingBeat?.id===id||scoreFailures.has(id))return;
    const owner=ctx;
    waiting=id;
    decode(id,owner).then(b=>{
      if(ctx!==owner)return;
      if(abs(b.duration-1920/n)>.15)throw Error('Bad loop length');
      cached={id,bpm:n,...edges(b,1920/n)};loadedRide=true;
    }).catch(()=>{
      if(ctx!==owner)return;
      scoreFailures.add(id);
      // v0.11 audio pack, when only the original soundtrack is installed.
      if(!current&&!cached)loadClip('ride',true);
    }).finally(()=>{if(ctx===owner)waiting=''});
  }
  function want(t,n,route){
    const id=title(route)+'-'+n;
    if(id!==desired){desired=id;changedAt=t}
    if(cached&&cached.id!==id&&current)cached=null;
    if(!current||t-changedAt>.18)requestMusic(id,n);
  }
  function advance(t){
    if(pendingBeat&&t>=pendingBeat.start){
      current=pendingBeat;pendingBeat=null;
      bpm=current.bpm;bed=current.node;
    }
    if(!pendingBeat&&levels.music){
      let use=null;
      if(cached&&(cached.id===desired||!current&&cached.id.split('-')[0]===desired.split('-')[0])){
        use=cached;cached=null;
      }else if(!current&&samples.clip_ride){
        use={id:'ride',bpm:108,...edges(samples.clip_ride,960/108)};
      }
      if(use){
        const old=current;
        const step=old?.step||60/bpm;
        const origin=old?.start??(nextNote===null?t+.06:nextNote-(beat%2)*step*.5);
        const delta=max(0,Math.ceil((t+.052-origin)/step));
        const start=origin+step*delta, index=((old?.index??Math.floor(beat/2))+delta)%32;
        const span=use.end-use.begin, gap=old?.028:0;
        const stride=span/(use.id==='ride'?16:32);
        const offset=use.begin+((index*stride+span-gap)%span);
        const node=play('',0,1,start-gap-t,0,true,music,0,offset,use);
        node.level.setValueAtTime(0,start-gap);
        node.level.linearRampToValueAtTime(use.id==='ride'?.40:1,start+.028);
        const plan={id:use.id,bpm:use.bpm,start,index,step:stride,node};
        if(old){
          old.node.level.setValueAtTime(old.id==='ride'?.40:1,start-gap);
          old.node.level.linearRampToValueAtTime(0,start+.028);
          old.node.src.stop(start+.031);
          pendingBeat=plan;
        }else{
          current=plan;bed=node;bpm=use.bpm;
        }
      }
    }
    return current&&current.id!=='ride';
  }
  const verse=[[-3,0,4,7],[-7,-3,0,4],[0,4,7,14],[-5,0,2,7]];
  const volcano=[[-3,0,4,7],[-7,-3,0,4],[-8,-5,-1,4],[-10,-7,-3,2]];
  const motif=[1,-1,2,3,-1,2,-1,-1,1,-1,3,-1,2,-1,1,-1];
  function score(t,stage,act,phase,home,route,streak,speed,near,storm,soil,travel,sprint){
    const target=tempo(speed,soil,travel,sprint,stage,act);
    want(t,target,route);
    if(!current&&t-changedAt>.18)bpm=target;
    const recordedScore=advance(t);
    const eighth=60/bpm/2;
    const rest=act==='sleep', end=stage==='arrival';
    const danger=!!phase||near>0;
    if(danger&&t>=hush){
      hush=t+min(.86,60/bpm*(near>0?.96:1.16));
      play('heart',.49,.89);
      play('heart',.34,1.08,.19);
    }
    // Leave room for both sneezes and the shadow sequence's comic pauses.
    const space=end&&((home>7.7&&home<11)||(home>12.2&&home<15.6));
    const level=t<hush? .035:space? .045:rest||t<voiceUntil? .14:end? .48:
      act==='check'? .14:islandMode?.49:recordedScore?.76:.43;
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
    if(recordedScore)return;
    while(nextNote<t+.20){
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
  // Six independent beds and thunder, each with four recorded takes.
  // Route, weather seed and time of day affect the active layers.
  function atmosphere(t,route,storm,travel,speed){
    if(t<ambientDue||!levels.ambient)return;
    ambientDue=t+.24;
    const coast=travel<50||travel>122;
    const night=window.Saddle3D?.period===3;
    const volumes=[islandMode?.28:route===0&&coast?.25:.045,
      islandMode?.13:route===1?.26:coast?0:.072,
      route===2?.18+storm*.085:0,storm*.36,.055+speed*.01+storm*.11,
      (night?.028:islandMode?.145:.08)*(1-storm*.9)];
    if(storm>.02)loadClip(variant('thunder',weather));
    for(let i=0;i<field.length;i++){
      const n=(weather+i+route)%5;
      const key=variant(field[i],n);
      let layer=ambientLayers[i];
      if(!layer){
        if(volumes[i]<.01)continue;
        if(!samples[recorded(key)]){loadClip(key);continue}
        const b=samples[recorded(key)], range=edges(b,min(8,b.duration));
        layer=ambientLayers[i]=play('',0,n===4?.88:1,0,(i%2?.28:-.24),true,
          channels.ambient,0,range.begin,range);
      }
      const gust=(n===4||night||storm>.65)?.76+.24*cos(.89*t+i):1;
      layer.level.setTargetAtTime(volumes[i]*gust,t,.32);
    }
  }
  const materials={wood:1,mud:2,gravel:3,rock:3,ice:3,ford:4,grass:5};
  function contact(surface,landing,index,volume,pitch,delay,pan){
    // Six surfaces, leap, touchdown, landing and skid with four takes each.
    const material=materials[surface]||0, variantNo=(weather+index)&3;
    const id=variant(grounds[material]+'step',variantNo);
    if(levels.effects)loadClip(id);
    const fallback=material===5?'sand':surface;
    const step=ready(id,fallback), tone=pitch*[1.025,.965,1.064,.937][variantNo];
    play(step,volume,tone,delay,pan);
    if(landing){
      const id=variant((index>>2)%2?'landing':'touchdown',weather+index);
      if(levels.effects)loadClip(id);
      play(ready(id,fallback),volume*.78,tone*1.14,delay+.059+.008*variantNo,-pan);
    }
    if(step!==fallback)play(fallback,volume*.42,tone*.94,delay+.014,pan);
  }
  const celebration=[[0,4,7,12],[0,7,9,16],[4,7,12,16],[0,2,7,9],[7,4,9,12]];
  function hatchSong(route,record){
    // 5 phrases with 3 cadences, a shell opening and the newborn's call.
    const notes=celebration[(child.baby-1)%5], mode=(route+child.family)%3;
    const crack=variant('crack',weather);
    play(ready(crack,'shell'),.47,.96+mode*.06);
    notes.forEach((v,i)=>play('bell',.26,2**((v+[0,2,-3][mode])/12),i*(.119+mode*.024)));
    voice('kid',.59,1.04,.63,.16);
    const outro=outroId(route,record);
    if(samples[recorded(outro)])play(recorded(outro),.64,1,.08,0,false,channels.music);
  }
  function island(open){
    stop();
    if(!open||!enabled||!levels.master)return false;
    islandMode=true;
    if(!enable()){islandMode=false;return false}
    const tick=()=>{
      if(!music||!islandMode)return;
      const t=ctx.currentTime;
      score(t,'island','','',0,0,0,0,0,0,'sand',0,false);
      atmosphere(t,0,0,0,0);
      surf.level.setTargetAtTime(.089,t,.44);wind.level.setTargetAtTime(.038,t,.37);
      timer=setTimeout(tick,120);
    };
    tick();
    return true;
  }
  function stop(){
    clearPreview();
    // Discard queued work from a previous scene, keeping already-decoded
    // sounds as well as requests for the small legacy fallback bank.
    queue=queue.filter(id=>{
      if(id==='ride'||takes[id.slice(0,-1)])return true;
      failed.delete(id);
      return false;
    });
    if(timer){clearTimeout(timer);timer=0}
    islandMode=false;ambientLayers=[];ambientDue=0;voiceUntil=0;
    current=pendingBeat=null;desired='';
    if(!bus)return;
    const t=ctx.currentTime;
    bus.gain.setTargetAtTime(0,t,.005);
    if(ctx.state!=='running')bus.disconnect();
    for(const src of live)try{src.stop(t+.028)}catch{}
    live.clear();
    bus=channels=surf=wind=music=bed=null;
  }
  // Call synchronously in the gesture, before decoding or awaiting anything.
  // Safari also reports "interrupted" after calls and app switches.
  function openMixer(){
    const Context=window.AudioContext||window.webkitAudioContext;
    if(!Context||!enabled||!levels.master)return false;
    try{
      if(!ctx||ctx.state==='closed'){
        ctx=new Context();
        ctx.onstatechange=()=>window.dispatchEvent(new Event('shoresoundstate'));
        bus=channels=surf=wind=music=bed=samples=null;
        loading=false;loadedRide=false;cached=null;waiting='';
        scoreFailures.clear();shortCache.clear();queue=[];pending=0;failed.clear();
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
    if((!music&&live.size)||finished){const flag=islandMode;stop();islandMode=flag}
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
      weather=window.Saddle3D?.weather||0;landIndex=0;
      bpm=islandMode?84:108;
      want(ctx.currentTime,bpm,window.Saddle3D?.route||0);
      if(!islandMode)warmRide();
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
    if(!music||finished||islandMode)return;
    const lost=stage==='lost';
    done=done||lost||stage==='hatched';
    if(ctx.state!=='running'){if(done)stop();return;}
    if(![travel,speed,mud,saves].every(Number.isFinite))return;
    const t=ctx.currentTime;
    const {egg=1,route=0,energy=100,slip=0,streak=0,near=0,spring=0,high=0,sneezeAt=180,
      stress=.58+.25*speed/8,strap=0}=options;
    amber=egg===2;
    if(levels.music&&travel>=165){
      loadClip(outroId(route,false));
      if(travel>=182)loadClip(outroId(route,true));
    }
    if(lastHealth!==null&&health<lastHealth)play('shell',.51,.94+random()*.12);
    lastHealth=health;
    if(done){
      finished=true;
      music.gain.setTargetAtTime(0,t,.18);
      for(const loop of [surf,wind,bed,pendingBeat?.node,...ambientLayers]){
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
        hatchSong(route,options.record);
        play('breath',.31,.91,.4);
        if(stage==='hatched'){
          play('hatchling',.41,1,.64,.18);
          play('hatchling',.34,1.18,.92,.16);
        }
      }
      return;
    }
    score(t,stage,act,phase,home,route,streak,speed,near,storm,soil,travel,options.sprint);
    atmosphere(t,route,storm,travel,speed);
    if(events){
      if(events.slip<=.36&&slip>.36){
        const id=variant('skid',weather+landIndex);
        if(levels.effects)loadClip(id);
        play(ready(id,'gravel'),.36,1.04);
      }
      // Trigger from simulation time, even at reduced speed or after a pause.
      if(events.thunder<.33&&thunder>=.33)play(ready(variant('thunder',weather),'tremor'),.54,.92,.11,-.48,false,channels.ambient);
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
    events={slip,tapped,coconut,peek,tickle,s:travel,storm,soothed,act,intensity,stamp,home,thunder,spring,high};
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
    const surface=({grass:'grass',water:'ford',gravel:'gravel',ice:'ice',bridge:'wood',clay:'mud',rock:'gravel'})[soil]||
      (wood?'wood':ford?'ford':mud>.12?'mud':route===1?'grass':'sand');
    if(levels.effects){
      loadClip(variant('skid',weather+landIndex));
      loadClip(variant('leap',weather+landIndex));
      loadClip(variant((landIndex>>2)%2?'landing':'touchdown',weather+landIndex));
    }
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
      if(notice==='purr'&&!soothed){
        play(ready(variant('purr',rider.family),'breath'),.48,rider.pitch,0,0,false,channels.voices);
        nextVoice=t+2.1;
      }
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
      contact(surface,true,landIndex++,.66,.82,0,-.18);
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
        contact(surface,false,i,volume,pitch,i===count&&count>previous+1? .052:0,i%4===0||i%4===3?-.22:.22);
      }
    }
    previous=count;
  }
  window.addEventListener?.('coast:game',event=>{
    if(!music||islandMode||finished||ctx.state!=='running')return;
    if(event.detail?.type==='jump'){
      const id=variant('leap',weather+landIndex);
      if(levels.effects)loadClip(id);
      play(ready(id,'cinch'),.39,.97+landIndex%4*.048);
    }
  });
  window.CoastSound={voice:profile,previewVoice};
  window.ShoreSound={enable,stop,prime:openMixer,unlock,preview,setLevels,update,knock,island,family,
    get state(){return ctx?.state==='running'&&!bus?'idle':ctx?.state||'idle'},
    get score(){return {bpm,track:current?.id||'synth',target:desired,island:islandMode}},
    get loaded(){return {mira:takes.mira.length,kid:takes.kid.length,wood:takes.wood.length,
      ride:!!(loadedRide||samples?.clip_ride)}}
  };
})();
