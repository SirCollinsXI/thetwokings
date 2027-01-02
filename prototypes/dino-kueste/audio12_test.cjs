// Deterministic Web Audio clock. No browser, real network or external files.
// Run audio_test.cjs separately for actual MP3 decoding and PCM levels.
'use strict';
const assert=require("node:assert/strict");
const H=require('./herd.js');
const sample={herd:{v:1,seed:20261219,log:[0,0,0,0,0,[1,2,0],0,0,0,[6,5,0]]}};
const h=new H(sample);
let started=[],requested=[],time=0,listeners={};
global.fetch=async url=>{
 const id=url.split('/').pop().split('.')[0];requested.push(id);
 return {ok:true,arrayBuffer(){return id}}
};
const action=()=>{},param=()=>({setValueAtTime:action,setTargetAtTime:action,cancelScheduledValues:action,linearRampToValueAtTime:action});
const buffer=(id,duration,rate=44100)=>({id,length:Math.round(duration*rate),duration,sampleRate:rate,numberOfChannels:1,getChannelData(){return new Float32Array(this.length)}});
class AC{
 state='running';destination={};get currentTime(){return time}
 createGain(){return {gain:param(),connect:action,disconnect:action}}
 createBuffer(n,size,hz){return buffer(Math.round(size/hz*1000),size/hz,hz)}
 async decodeAudioData(id){const bpm=id.split('-')[1];return buffer(id,bpm?1920/+bpm:id==='ride'?960/108:1.6)}
 createBufferSource(){return {connect:action,disconnect:action,start(t,offset=0){assert(this.buffer,'missing buffer');assert(Number.isFinite(t)&&offset>=0&&offset<this.buffer.duration);this.id=this.buffer.id;this.time=t;this.offset=offset;started.push(this)},stop(t){this.end=t},playbackRate:{value:1}}}
}
global.window={AudioContext:AC,Saddle3D:{route:0,challenge:false,weather:4},addEventListener(evt,f){listeners[evt]=f}};
require('./sound.js');const ss=window.ShoreSound,cs=window.CoastSound;
const wait=()=>new Promise(resolve=>setImmediate(resolve));
function frame(s=6,speed=5,opts={},act='',home=0,soil='sand',done=false){
  const prev=started.length;
  ss.update(s,speed,0,1,done,0,true,done?'hatched':home?'arrival':'ride','',0,'',100,-1,.61,-1,1,s|0,soil,0,false,act,1,0,home,0,opts);
  return started.slice(prev).map(r=>r.id);
}
async function run(){
 const adults=new Set(), babies=new Set();
 for(let seed=0;seed<500;seed++){
  const a=new H({herd:{v:1,seed:seed*5173,log:sample.herd.log}});
  for(const d of a.list){
   const g=cs.voice(d,a);adults.add(g.adult);babies.add(g.baby);
   if(d.parents.length){
     const x=cs.voice(a.list[g.familyFrom],a),y=cs.voice(a.list[g.timbreFrom],a);
     assert.equal(g.family,x.family);assert.equal(g.timbre,y.timbre);
     assert(Math.abs(g.pitch-.5*(x.pitch+y.pitch))<=.025);
     assert.deepEqual(g,cs.voice(d,new H({herd:a.snapshot()})));
   }
  }
 }
 assert.equal(adults.size,60);assert.equal(babies.size,30);console.log("Passed 500 seeds, all 60 adult and 30 juvenile families and parent consistency after reload");
 assert.equal(ss.state,'idle');assert(!requested.length);ss.family(h,h.list[6],h.list[10]);
 ss.enable();await wait();
 const tests=[0,1.9,3.8,5.1,6.1,7.4,8.9],targets=[84,96,108,120,132,144,150];
 for(const [i,sp] of tests.entries()){
  for(let n=0;n<40;n++){frame(10,sp);time+=.04;await wait()}
  assert.equal(ss.score.bpm,targets[i])
 }
 for(const opt of ['restlicht','heart','route']){
   ss.setLevels({track:opt});
   for(let route=0;route<3;route++){
     for(let n=0;n<40;n++){frame(50,5,{route});time+=.04;await wait()}
     assert.equal(ss.score.track,(opt==='route'?'ride'+(route+1):opt)+'-120');
   }
 }
 window.Saddle3D.period=3;
 for(let route=0;route<3;route++){
   for(let j=0;j<40;j++){frame(50,5,{route});time+=.04;await wait()}
   assert.equal(ss.score.track,'night'+(route+1)+'-120');
 }
 window.Saddle3D.challenge=true; ss.setLevels({track:"auto"});
 for(let n=0;n<40;n++){frame(50,5);time+=.04;await wait()}
 assert.equal(ss.score.track,"restlicht-120");
 const songs=started.filter(x=>String(x.id).includes('-'));assert(songs.every(x=>x.playbackRate.value===1));
 for(let i=1;i<songs.length;i++){
   const prev=songs[i-1],s=songs[i];let d=(s.time+.028-prev.time-(i===1?0:.028))*+prev.id.split('-')[1]/60;
   assert(Math.abs(Math.round(d)-d)<1e-4);
 }
 console.log("Passed all 8 ride track switches, unit playback & beat alignment");
 listeners['coast:game']({detail:{type:'jump'}});
 frame(180,7);await wait();frame(200,0,{record:false},'',16,'sand',true);ss.stop();
 ss.island(true);await wait(); await new Promise(resolve=>setTimeout(resolve,162));
 assert.equal(ss.score.track,'island-84');
 for(const [tab,id] of [['Breed','nursery'],['Book','heritage'],['Herd','island']]){
   window.Saddle3D.islandSection=tab;
   for(let n=0;n<6;n++){time+=.35;await new Promise(r=>setTimeout(r,128))}
   assert.equal(ss.score.track,id+'-84');
 }
 assert.equal(cs.previewVoice(h.list[10],h),'ok');ss.stop();ss.setLevels({enabled:false});
 assert.equal(cs.previewVoice(h.list[10],h),'muted');assert.equal(ss.state,'idle');
 assert(!requested.some(id=>id.includes("undefined")));
 console.log("Passed island score, preview, mute",requested.length,"asset requests",started.length,"source starts");
}
run().catch(e=>{console.error(e);process.exit(1)})
