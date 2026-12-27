'use strict';
// Hand-animated cutscene. The same 384 × 216 stage and character sheet as
// the pass. Nothing in this sequence is part of the 120 Hz competition.
window.Brenner=(()=>{
 const length=18.6,red='#e84938',ink='#192337',warm='#ffcb74',milk='#fff2d6';
 const {sin,cos,round:r,PI}=Math;
 const f=(t,a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a)));
 function ease(t,a,b){const x=f(t,a,b);return x*x*(3-2*x)}
 function brush(g){
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(r(x),r(y),r(w),r(h))};
  const line=(x,y,a,b,w,c)=>{
   let n=Math.max(Math.abs(r(a-x)),Math.abs(r(b-y)),1);
   for(let j=0;j<=n;j++)box(x+(a-x)*j/n,y+(b-y)*j/n,w,w,c)
  };
  const oval=(x,y,w,h,c)=>{for(let k=-h;k<=h;k++){const a=r(w*Math.sqrt(1-(k/h)**2));box(x-a,y+k,a*2+1,1,c)}};
  const text=(x,y,s,size,c)=>{g.font='bold '+size+'px monospace';g.textAlign='center';g.fillStyle=c;g.fillText(s,x,y)};
  return {box,line,oval,text}
 }
 function landscape(){
  const layer=document.createElement('canvas');layer.width=384;layer.height=216;
  const g=layer.getContext('2d'),{box,line,oval,text}=brush(g);
  let seed=8631;const n=k=>Math.floor((seed=seed*16807%2147483647)/2147483647*k);
  ['#355885','#4d75a4','#7697bf','#b0bfd8','#edb6aa','#ffc38d','#ffdc99'].forEach((c,i)=>box(0,17*i,384,18,c));
  oval(289,56,27,27,'#ffd397');oval(289,56,21,21,'#fff4bf');
  for(let i=0;i<54;i++)box(n(400)-16,21+n(57),10+n(55),1+n(3),'#fff8cd42');
  for(let i=0;i<20;i++)box(n(384),n(26),1,1,'#fffae39a');
  // Facets are generated once. Snow tongues follow separate ridgelines.
  function peak(x,y,w,b,far){
   const cold=far?'#8287a7':'#4c577a',light=far?'#b29aa2':'#a66e72';
   for(let i=-w;i<=w;i++){
    const dx=Math.abs(i/w),rug=sin(i*.18)*3+sin(i*.65)*2+sin(i*.06)*4+n(3);
    const top=r(y+dx*(b-y)+rug),sun=i>0;
    box(x+i,top,1,b-top,sun?light:cold);
    const h=r((1-dx)*20+sin(.22*i)*6+cos(.12*i)*7+n(6));
    if(top<y+(b-y)*.68)box(x+i,top,1,Math.max(1,h),sun?milk:'#c8cfe1');
    if(i%4===0)line(x+i,top+h,x+i-7,top+h+12+n(23),1,sun?'#ffd19d88':'#323c6373')
   }
  }
  box(0,110,384,55,'#85748c');
  for(let i=-10;i<460;i+=27+n(28))peak(i,53+n(38),59+n(26),133,true);
  peak(36,38,95,137,false);peak(103,64,76,151,false);
  peak(227,39,92,141,false);peak(361,49,65,136,false);
  for(let k=0;k<3;k++){
   const c=['#52556c','#303d52','#1a2e3c'][k];
   for(let x=0;x<384;x++){
    const y=114+14*k+12*sin(x*.016+k)+8*sin(x*.033-1);
    box(x,y,1,171-y,c);
    if(n(4)===0)for(let j=0;j<=5;j++)box(x-j*.5,y-7-k*3+j*2,1+j,4,c)
   }
  }
  for(let i=0;i<13;i++){
   const x=185+n(120),y=144+n(11);
   box(x,y,14,9,'#876273');box(x+1,y+3,2,2,warm);box(x+7,y+3,2,2,warm);
   for(let j=0;j<5;j++)box(x-1+j*1.6,y-j,16-3*j,1,j===4?milk:'#45314b')
  }
  // The stranded cabin hangs motionless until the player repairs the lift.
  for(const off of [0,4])line(-1,103+off,384,3+off,1,ink);
  const x=286,y=30;
  line(x-11,y+2,x+10,y-3,3,ink);
  line(x,y,x-5,y+18,3,ink);line(x-5,y+18,x+1,y+22,3,ink);
  box(x-17,y+21,37,29,ink);box(x-15,y+23,33,25,'#b73139');
  box(x-15,y+23,33,4,'#ff7442');box(x-16,y+40,34,4,'#f95932');
  for(let k=0;k<3;k++){const a=x-14+11*k;box(a,y+27,9,12,'#293048');box(a,y+27,8,2,'#8097a4');line(a+2,y+36,a+6,y+29,1,'#d7c2af')}
  box(x-17,y+20,36,2,milk);box(x-12,y+49,26,3,ink);box(x-6,y+41,13,1,warm);
  for(let j=0;j<3;j++){const a=354+j*12;box(a,96,5,72,ink);for(let i=0;i<24;i++)box(a-i,82+i*3,2*i+1,4,ink)}
  box(0,158,384,58,'#283044');box(0,159,384,3,'#f3bf97');box(0,162,384,5,'#a16d72');
  for(let i=0;i<115;i++)box(n(384),168+n(48),1+n(13),1,n(2)?'#3f4056':'#202b42');
  for(let i=0;i<384;i+=48){box(i,144,5,22,ink);box(i,146,2,17,'#778ea0')}
  box(0,144,384,6,'#46546a');box(0,144,384,2,'#b2b6af');
  box(334,104,4,60,ink);box(310,100,54,30,ink);box(311,101,52,28,milk);box(313,103,48,24,'#1c5d66');
  text(337,114,'BRENNER',10,milk);text(337,123,'BRENNERO',8,milk);
  return layer
 }
 function render(g,bg,cast,adult,lang,t){
  const {box,line,oval,text}=brush(g);
  const say=(a,b,c)=>lang==='en'?b:lang==='zh'?c:a;
  g.imageSmoothingEnabled=false;
  g.save();
  const z=1+.64*ease(t,.98,2.4)*(1-ease(t,7.2,11.8));
  g.translate(192,111);g.scale(z,z);g.translate(-192,-111);
  g.drawImage(bg,0,0);
  const stop=ease(t,-.85,1.58),bx=r(108+373*(1-stop));
  oval(bx,184,80,4,'#131d31');oval(205,184,30,3,'#141b30');
  const paint=(sx,sy,w,h,x,y,a=w,b=h)=>{if(cast?.naturalWidth)g.drawImage(cast,sx,sy,w,h,r(x),r(y),r(a),r(b))};
  const dismount=ease(t,1.25,2.32);
  const wx=r(bx+13+dismount*84),wy=r(56+28*dismount-9*sin(PI*dismount));
  const helmet=(x,y)=>{
   oval(x,y,23,21,ink);oval(x,y-1,21,19,'#9b2539');oval(x-3,y-5,18,14,red);
   box(x-15,y-11,34,5,milk);box(x-6,y-16,16,10,milk);box(x-3,y-16,5,12,red);
   box(x-10,y-6,32,15,ink);box(x-7,y-4,27,7,'#475572');line(x+6,y-4,x+1,y+3,2,'#aecbd7');
   box(x-5,y+9,26,6,red);box(x-4,y+11,23,2,milk);box(x-13,y+15,31,4,ink);box(x-16,y,3,4,warm)
  };
  if(dismount<.55){
   g.save();g.translate(wx,wy);g.scale(-1,1);paint(0,0,72,75,-45,0);g.restore();
   g.save();g.translate(wx+2,wy+24);g.scale(-1,1);helmet(0,0);g.restore()
  }
  const pitch=.057*ease(t,1.3,1.9);
  g.save();g.translate(bx,184);g.rotate(pitch);
  paint(360,0,92,59,-82,-103,164,103);g.restore();
  if(t<1.6){box(bx+66,118,10,5,'#ff6339');box(bx+68,119,6,2,milk)}
  if(dismount>=.55){
   const pose=t>7.5?(adult?3:2):t>6.67?1:0;
   paint(pose*90,0,90,100,wx-45,wy);
   // Lower the helmet onto the pillion seat, then unscrew and tilt the flask.
   if(t<4.2){
    const lift=ease(t,2.45,3.05),swing=ease(t,2.84,4.14);
    const x=wx-62*swing,y=wy+24-35*lift+23*swing;
    line(wx-14,wy+53,x-6,y+12,6,ink);line(wx-13,wy+53,x-5,y+12,3,'#774639');
    helmet(x,y)
   }else helmet(143,96);
   if(t>4.05&&t<6.76){
    const u=ease(t,4.05,4.91),angle=.97*ease(t,4.86,5.26)*(1-ease(t,5.87,6.32)),down=ease(t,6.22,6.75);
    const x=wx-16+31*u-33*down,y=wy+60-35*u+32*down;
    line(wx-10,wy+49,x,y,8,ink);line(wx-8,wy+50,x+2,y,4,'#5e3a32');
    if(t>5.23&&t<6.13)line(wx+27,wy+17,wx+34,wy+48,2,'#af5520');
    g.save();g.translate(x,y);g.rotate(angle);
    box(-6,-13,13,30,ink);box(-5,-11,11,26,'#89969f');box(-4,-9,4,24,milk);
    box(-4,-17,9,6,ink);box(-3,-16,7,5,'#ddd1b8');
    if(t<4.9){box(-6,-19-r(ease(t,4.68,4.9)*5),13,6,ink);box(-5,-18-r(ease(t,4.68,4.9)*5),10,4,red)}
    g.restore();oval(x,y+3,5,4,'#ffb276')
   }
   if(t>7.8&&t<14.15)box(wx+2,wy+32,9,3,'#653633');
   if(t>14.3&&t<15.9){line(wx+1,wy+34,wx+8,wy+34,2,milk);box(wx+9,wy+32,2,2,milk)}
   if(t>7.8&&adult)for(let j=0;j<3;j++){const h=(t*14+11*j)%36;box(wx+31+3*sin(h*.16),wy+27-h,3,2,'#ffefdf99')}
  }
  // The welded bracket and the signed parcel travel together.
  box(252,162,28,21,ink);box(254,164,24,17,'#d38643');box(254,164,24,6,warm);
  box(264,164,4,17,'#fbe6ab');box(269,171,7,5,milk);
  line(254,162,254,151,3,'#c7c9be');line(254,159,272,159,3,'#848899');box(255,157,4,4,milk);
  box(237,159,13,24,ink);box(239,162,9,6,'#436354');line(239,159,237,144,2,ink);
  box(241,164,6,2,t>10.9&&t<14.1&&sin(t*30)>0?warm:'#78ad8d');
  for(let i=0;i<3;i++)box(240,172+2*i,7,1,'#667281');
  g.restore();
  if(t<2.1){box(9,9,103,20,ink);text(61,23,'BRENNER  ·  IT',11,warm)}
  if(t>=11.28&&t<14.37||t>=14.58&&t<16.1){
   const reply=t>14.5;
   box(8,187,368,24,ink);box(8,187,4,24,reply?warm:'#7be2d3');
   text(193,203,reply?say('„Freilich.“','“Of course.”','“当然。”'):say('„Werner? Hast du das geschweißte Teil dabei?“','“Werner? Did you bring the welded part?”','“维尔纳？你带了焊好的零件吗？”'),reply?14:12,milk)
  }
  if(t>16){
   g.save();g.globalAlpha=ease(t,16,16.55);box(0,0,384,216,'#0b1727bb');
   text(192,86,say('K A P I T E L   3','C H A P T E R   3','第三章'),13,warm);
   text(192,119,say('Die letzte Gondel','The last gondola','最后一班缆车'),26,milk);
   box(166,135,52,2,'#81dfd0');g.restore()
  }
 }
 function sound(volume){
  if(!(volume>0))return null;
  let ac;
  try{ac=new (window.AudioContext||window.webkitAudioContext)()}catch{return null}
  const out=ac.createGain();out.gain.value=volume;out.connect(ac.destination);
  ac.resume().catch(()=>{});
  function envelope(node,t,d,v){
   const gain=ac.createGain();node.connect(gain);gain.connect(out);
   gain.gain.setValueAtTime(.0001,t);gain.gain.linearRampToValueAtTime(v,t+.006);
   gain.gain.exponentialRampToValueAtTime(.0001,t+d)
  }
  function tone(t,hz,end,d,v,type='sine'){
   const osc=ac.createOscillator();osc.type=type;
   osc.frequency.setValueAtTime(hz,t);osc.frequency.exponentialRampToValueAtTime(end,t+d);
   envelope(osc,t,d,v);osc.start(t);osc.stop(t+d+.02)
  }
  function noise(t,d,v,freq){
   const b=ac.createBuffer(1,Math.ceil(ac.sampleRate*d),ac.sampleRate),a=b.getChannelData(0);
   for(let i=0;i<a.length;i++)a[i]=2*Math.random()-1;
   const node=ac.createBufferSource(),filter=ac.createBiquadFilter();filter.type='bandpass';filter.frequency.value=freq;
   node.buffer=b;node.connect(filter);envelope(filter,t,d,v);node.start(t)
  }
  const now=ac.currentTime;
  for(let i=0;i<4;i++)tone(now,127+i*8,45+5*i,1.81,.135,'triangle');
  for(let i=0;i<32;i++)tone(now+i*.041+Math.pow(i/32,2)*.28,92,48,.104,.21,'triangle');
  // Slowly spreading high-Q pings as the exhaust cools, flask, liquid, squelch.
  for(const [i,t] of [1.71,1.93,2.38,3.06,4.27,6.43,9.43].entries()){
   const h=1562+sin(i*3.4)*310;
   tone(now+t,h,h*.97,.31,.035);tone(now+t,h*1.65,h*1.65,.095,.017);noise(now+t,.079,.08,4700)
  }
  noise(now+2.55,.5,.16,980);noise(now+4.12,.36,.25,670);
  tone(now+4.87,720,510,.2,.17);noise(now+5.25,.95,.1,1800);
  for(let i=0;i<16;i++)tone(now+5.22+i*.049,440+112*cos(i*3),820+sin(i)*190,.138,.05);
  for(const t of [10.93,11.02,11.17,14.18])noise(now+t,.25,.67,2300);
  for(const [name,at,v] of [['cool',1.71,.66],['funk',11.29,1],['werner',14.54,1.1]]){
   fetch('./brenner-'+name+'.mp3').then(r=>r.arrayBuffer()).then(buf=>ac.decodeAudioData(buf))
    .then(buf=>{
     if(ac.state==='closed'||ac.currentTime>now+at)return;
     const src=ac.createBufferSource(),gain=ac.createGain();src.buffer=buf;
     gain.gain.value=v;src.connect(gain);gain.connect(out);src.start(now+at)
    }).catch(()=>{}) // Captions remain available without a codec or connection.
  }
  return ac
 }
 function play({done,lang,volume,canvas,cast,adult}){
  const g=canvas.getContext('2d'),bg=landscape(),ac=sound(volume);
  const el=document.createElement('button');el.id='brennerSkip';
  el.style.cssText='position:fixed;z-index:25;top:max(9px,env(safe-area-inset-top));right:max(9px,env(safe-area-inset-right));padding:0 12px;min-height:44px;background:#0c1b2ce6;border:1px solid #d5e0dc;color:#fff4d8;border-radius:8px;font:bold 13px monospace';
  el.textContent=({de:'Überspringen',en:'Skip',zh:'跳过'})[lang]+'  ›';
  document.body.append(el);
  let released=false,frame=0,ended=false,elapsed=0,previous=performance.now(),paint=-1;
  function finish(){
   if(ended)return;
   ended=true;cancelAnimationFrame(frame);el.remove();
   window.removeEventListener('keydown',key,true);window.removeEventListener('pagehide',finish);
   document.removeEventListener('visibilitychange',visibility);
   ac?.close().catch(()=>{});done()
  }
  function key(e){if(!e.repeat&&['Escape','Enter','Space'].includes(e.code)){e.stopImmediatePropagation();e.preventDefault();finish()}}
  function visibility(){previous=performance.now();if(ac)(document.hidden?ac.suspend():ac.resume()).catch(()=>{})}
  function step(now){
   if(!document.hidden)elapsed+=Math.max(0,now-previous)/1000;
   previous=now;
   const t=ac?.state==='running'?ac.currentTime:elapsed;
   if(t>=length)return finish();
   let down=false;
   try{for(const pad of navigator.getGamepads?.()||[])if(pad?.buttons[0]?.pressed||pad?.buttons[9]?.pressed)down=true}catch{}
   if(!down)released=true;else if(released)return finish();
   if(t-paint>=1/60-.001){render(g,bg,cast,adult,lang,t);paint=t}
   frame=requestAnimationFrame(step)
  }
  el.onclick=finish;window.addEventListener('keydown',key,true);
  window.addEventListener('pagehide',finish);
  document.addEventListener('visibilitychange',visibility);
  step(previous)
 }
 return {play}
})();
