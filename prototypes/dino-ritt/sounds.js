/* Sattelfest · all Foley, calls and music are synthesised on the device.
   One context is shared across retries. Only unlock(), called in a user
   gesture, may create it. Losing audio never interrupts a ride. */
(() => {
  'use strict';
  let ctx, noise, mix, gust, lastBeat, lastZone, lastSurface;
  let nextGust, nextBreath, nextCreak, nextCall, wasSlipping, helping;
  const live = new Set();

  function unlock() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return false;
    try {
      if (!ctx || ctx.state === 'closed') {
        ctx = new Context();
        mix = gust = noise = null;
        live.clear();
      }
      if (ctx.state !== 'running') ctx.resume()?.catch(() => {});
      if (mix) return true;
      if (!noise) {
        noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
        const pcm = noise.getChannelData(0);
        for (let i=0; i<pcm.length; i++) pcm[i] = Math.random()*2 - 1;
      }
      // Prime the output synchronously, including on iOS.
      const primer = ctx.createBufferSource();
      primer.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
      primer.connect(ctx.destination);
      primer.start();
      mix = ctx.createGain();
      mix.gain.value = .63;
      mix.connect(ctx.destination);
      lastBeat = lastZone = null;
      lastSurface = '';
      nextGust = nextBreath = nextCreak = nextCall = 0;
      wasSlipping = helping = false;
      return true;
    } catch {
      mix = null;
      return false;
    }
  }

  function stop() {
    if (!mix) return;
    const t = ctx.currentTime;
    mix.gain.setTargetAtTime(0,t,.004);
    // Also cancel any future notes in the fanfare. A new ride gets a
    // separate bus, so old sounds cannot reappear when it is unmuted.
    for (const source of live) source.stop(t+.024);
    live.clear();
    mix = gust = null;
  }

  function track(source) {
    live.add(source);
    source.onended = () => live.delete(source);
  }

  function filteredNoise(hz, q) {
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
    source.buffer = noise;
    filter.type = 'bandpass';
    filter.frequency.value = hz;
    filter.Q.value = q;
    source.connect(filter);
    return {source,filter};
  }

  // A tracked strike with a pitch sweep. Filtered noise supplies the
  // friction and air transients, oscillators the body and resonances.
  function strike(type, from, to, length, volume, delay=0, attack=.004, q=.85) {
    const t = ctx.currentTime + delay, env = ctx.createGain();
    let source, pitch;
    if (type === 'air') {
      const hiss = filteredNoise(from,q);
      source = hiss.source;
      pitch = hiss.filter.frequency;
      hiss.filter.connect(env);
    } else {
      source = ctx.createOscillator();
      source.type = type;
      pitch = source.frequency;
      source.connect(env);
    }
    pitch.setValueAtTime(from,t);
    pitch.exponentialRampToValueAtTime(to,t+length*.78);
    env.gain.setValueAtTime(0,t);
    env.gain.linearRampToValueAtTime(volume,t+attack);
    env.gain.exponentialRampToValueAtTime(.0001,t+length);
    env.connect(mix);
    track(source);
    if (type === 'air') source.start(t,Math.random());
    else source.start(t);
    source.stop(t+length+.004);
  }

  function windBed(wind,t) {
    if (t < nextGust) return;
    nextGust = t+.04;
    if (!gust) {
      const {source, filter} = filteredNoise(300,.8);
      const level = ctx.createGain(), pan = ctx.createStereoPanner?.();
      level.gain.value = 0;
      filter.connect(level);
      level.connect(pan || mix);
      if (pan) pan.connect(mix);
      source.loop = true;
      track(source);
      source.start();
      gust = {source,filter,level,pan};
    }
    const a = Math.abs(wind);
    gust.filter.frequency.setTargetAtTime(290+a*550+55*Math.sin(t*7),t,.08);
    gust.level.gain.setTargetAtTime(.026+.31*a,t,.07);
    gust.pan?.pan.setTargetAtTime(.56*wind,t,.07);
  }

  function fadeWind() {
    if (!gust) return;
    const t = ctx.currentTime;
    gust.level.gain.setTargetAtTime(0,t,.04);
    gust.source.stop(t+.24);
    gust = null;
  }

  function step(kind,beat,wood,mud) {
    const swift = kind==='raptor', heavy = kind==='trex';
    const pitch = (swift ? 227 : heavy ? 131 : 165) * (beat%2 ? .94 : 1.04);
    strike('sine',pitch,pitch*.45,swift ? .09 : .18, swift ? .093 : heavy ? .22 : .16);
    strike('air',swift?2600:1200,330,.106,.23);
    if (wood) {
      strike('triangle',465,378,.115,.088);
      strike('sine',864,793,.085,.044,.009);
    } else if (mud) {
      strike('air',420,1860,.25,.32,.018,.048);
      strike('sine',240,521,.105,.068,.071);
    } else if (swift || kind==='triceratops') {
      // A claw tips forward, or the second hoof lands just behind.
      strike('air',swift?3600:865,550,.084,.164,swift ? .038 : .065);
    }
  }

  function animal(kind,delay=0) {
    if (kind==='raptor') {
      strike('triangle',860,1540,.15,.062,delay,.038);
      strike('triangle',1250,585,.225,.072,delay+.111,.036);
      strike('air',2000,1100,.29,.12,delay,.05);
    } else {
      const f = kind==='trex'?91:164;
      strike('triangle',f*1.1,f*.75,.55,.13,delay,.087);
      strike('triangle',f*2.08,f*1.48,.46,.085,delay,.081);
      strike('air',f*5.7,f*2.8,.47,.28,delay,.076,2);
    }
  }

  function update({kind, phase, wind=0, slip=0, zone=0, air=0, event='', assist=0}) {
    if (!mix || ctx.state!=='running') return;
    const t = ctx.currentTime;
    windBed(wind,t);
    // Contacts match the planted foot in drawDino, independent of fps.
    const beat = Math.floor(phase/Math.PI);
    if (lastBeat!==beat && lastBeat!==null && air<.1) {
      step(kind,beat,zone===1 || event==='plank',event==='mud');
    }
    lastBeat = beat;
    if (event!==lastSurface && (event==='plank'||event==='root')) {
      strike('triangle',348,215,.19,.107);
      strike('air',1800,325,.16,.29,.019);
    }
    lastSurface = event;
    if (slip>.14 && t>=nextCreak) {
      nextCreak = t+.72;
      strike('air',640,1710,.16,.23,0,.056,6);
      strike('air',1320,590,.14,.18,.079,.014,7);
    }
    if (!wasSlipping && slip>.45 && t>=nextBreath) {
      nextBreath = t+1.25;
      strike('air',950,2450,.32,.5,0,.132);
      strike('sine',334,535,.2,.05,.024,.064);
    }
    wasSlipping = slip>.45;
    if ((lastZone!==null && lastZone!==zone || assist>.3 && !helping) && t>=nextCall) {
      nextCall = t+1.75;
      animal(kind);
    }
    helping = assist>.3;
    lastZone = zone;
  }

  function cue(name,kind) {
    if (!mix) return;
    if (name==='fall' || name==='win') fadeWind();
    if (ctx.state!=='running') return;
    switch (name) {
      case 'rescue':
        strike('air',1590,400,.32,.29,0,.064);
        strike('sine',587,588,.19,.084);
        strike('sine',880,881,.28,.093,.092);
        break;
      case 'fall':
        strike('air',2190,425,.48,.38,0,.059);
        strike('sine',1210,182,.47,.093,.026,.069);
        animal(kind,.28);
        break;
      case 'land':
        strike('sine',198,49,.31,.34);
        strike('air',1830,305,.27,.54);
        strike('air',920,540,.35,.23,.119,.022);
        break;
      case 'launch':
        strike('air',900,2840,.35,.32);
        strike('sine',235,740,.3,.085);
        break;
      case 'spring':
        strike('sine',120,57,.16,.18);strike('triangle',437,641,.1,.047,.09);
        break;
      case 'fish':
        strike('air',460,3150,.25,.47);
        strike('sine',375,76,.138,.26);
        for(let i=0;i<4;i++)strike('sine',580+i*90,980+i*130,.095,.058,.07+i*.068);
        break;
      case 'gull':
        strike('air',820,1620,.32,.23);
        strike('triangle',730,1260,.22,.076,0,.052);
        strike('triangle',1230,790,.28,.062,.18,.043);
        strike('triangle',870,1190,.15,.051,.49,.032);
        break;
      case 'coconut':
        // Hollow shell, ringing helmet, then a smaller bounce.
        strike('triangle',454,258,.133,.237);
        strike('air',3860,615,.09,.38);
        strike('sine',1191,1175,.48,.18,.005);
        strike('sine',1936,1927,.23,.093,.006);
        strike('sine',467,278,.117,.103,.293);
        break;
      case 'win':
        [587.33,739.99,880,1174.66].forEach((hz,i) => {
          strike('triangle',hz,hz,i===3 ? .79 : .34,.139,i*.114,.01);
          strike('sine',2*hz,2*hz,.19,.05,i*.114);
        });
    }
  }
  window.RideSounds = {unlock,stop,update,cue};
})();
