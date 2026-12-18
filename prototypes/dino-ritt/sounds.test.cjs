'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const script = fs.readFileSync(__dirname+'/sounds.js','utf8');

function fixture(mode) {
  const sources = [], contexts = [];
  function param() {
    function validate(value,at) {
      assert(Number.isFinite(value));
      assert(Number.isFinite(at));
    }
    return {
      setValueAtTime:validate, linearRampToValueAtTime:validate,
      exponentialRampToValueAtTime(value,at) {assert(value>0);validate(value,at);},
      setTargetAtTime(value,at,smoothing) {assert(smoothing>0);validate(value,at);}
    };
  }
  function node() {
    return {gain:param(),frequency:param(),Q:param(),connect(dest){assert(dest);}};
  }
  function voice() {
    return Object.assign(node(),{
      start(at=0) { this.startTime=at;sources.push(this); },
      stop(at) { this.endTime=at; }
    });
  }
  class Context {
    constructor() {
      if (mode==='disabled') throw Error('audio disabled');
      this.state='suspended';
      this.currentTime=2;
      this.sampleRate=24000;
      this.destination={};
      contexts.push(this);
    }
    resume(){this.state='running';return Promise.resolve();}
    createBuffer(channels,size){return {getChannelData:()=>new Float32Array(size)};}
    createBufferSource(){return voice();}
    createOscillator(){return voice();}
    createGain(){return node();}
    createBiquadFilter(){return node();}
  }
  const window = mode==='missing'?{}:{webkitAudioContext:Context};
  vm.runInNewContext(script,{window});
  return {sounds:window.RideSounds,contexts,sources};
}

test('audio is opt-in and does not interrupt play if unavailable',()=>{
  for (const mode of ['missing','disabled']) {
    const {sounds} = fixture(mode);
    assert.equal(sounds.unlock(),false);
    sounds.update({phase:2});sounds.cue('fall');sounds.stop();
  }
  const {sounds,contexts}=fixture();
  sounds.update({phase:0});sounds.cue('rescue');
  assert.equal(contexts.length,0);
  sounds.unlock();sounds.unlock();
  assert.equal(contexts.length,1);
});

test('one continuous wind bed, contact-gated steps, one gasp and finite cues',()=>{
  for (const kind of ['triceratops','raptor','trex']) {
    const {sounds,sources,contexts}=fixture();
    sounds.unlock();
    const frame={kind,phase:0,wind:-1,slip:.7};
    sounds.update(frame);
    const count=sources.length;
    for(let i=0;i<60;i++) sounds.update(frame);
    assert.equal(sources.length,count);
    sounds.update({...frame,phase:Math.PI,air:.9});
    assert.equal(sources.length,count);
    sounds.update({...frame,phase:Math.PI*2});
    assert(sources.length>count);
    sounds.update({...frame,phase:Math.PI*3,event:'mud',assist:.75});
    sounds.update({...frame,phase:Math.PI*4,zone:1,event:'plank'});
    assert.equal(sources.filter(x=>x.loop).length,1);
    for(const cue of ['rescue','fall','land','coconut','win']) {
      const n=sources.length;
      sounds.cue(cue,kind);
      assert(sources.length>n);
    }
    for (const s of sources.slice(1)) assert(s.endTime>s.startTime);
    sounds.stop();sounds.stop();
    for(const s of sources.slice(1)) assert(s.endTime<contexts[0].currentTime+.03);
    const all=sources.length;
    sounds.update(frame);sounds.cue('win');
    assert.equal(sources.length,all);
    sounds.unlock();sounds.update(frame);
    assert.equal(contexts.length,1);
    assert.equal(sources.filter(x=>x.loop).length,2);
  }
});
