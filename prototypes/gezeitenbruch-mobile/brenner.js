'use strict';
// The original reel, a hand-animated parcel transfer and a local pixel
// fallback share a clock. None of the film counts towards the race.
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
 // A close-up bridges the original bracket shot and Werner's coffee.
 // One parcel, two hands. The receiver has a grip before the sender lets go.
 function delivery(g,bg,cast,t,carryPart){
  const {box,line,oval,text}=brush(g);
  const reach=ease(t,.04,.45),take=ease(t,.57,.97);
  const x=r(149+45*reach+39*take),y=r(137-14*reach+7*take);
  const left=91+r(14*reach-21*take),right=294-r(13*reach-10*take);
  g.save();g.imageSmoothingEnabled=false;
  // The peaks fill the close-up, keeping the gondola clear of the postman’s hat.
  g.drawImage(bg,36,24,224,192,0,0,384,216);box(0,0,384,216,'#19233727');
  oval(left,180,51,5,ink);oval(right,180,44,4,ink);
  if(cast?.naturalWidth){
   // The supplied standing pose carries a cup on the right. Crop out
   // that forearm and replace it with a hand that follows the parcel.
   g.drawImage(cast,0,0,90,44,left-67,30,135,66);
   g.drawImage(cast,0,44,59,56,left-67,96,89,84);
   box(left+20,96,6,22,'#1c1c2a')
  }
  else{
   box(left-21,100,48,77,ink);box(left-18,55,43,48,ink);
   box(left-13,63,38,33,'#f8ae73');box(left+14,70,4,6,ink);box(left+9,83,17,3,ink);
   box(left-9,100,5,59,warm);box(left+16,100,5,59,red)
  }
  // The same green coat, hat feather, white beard and red scarf as in the reel.
  g.save();g.translate(right,180);g.scale(2,2);
  for(const a of [-9,2]){
   box(a,-16,8,16,ink);box(a+1,-15,6,9,'#516579');
   box(a-3,-4,11,4,ink);box(a-2,-3,8,2,'#774539')
  }
  box(-14,-42,27,28,ink);box(-12,-40,24,24,'#0d5354');box(-12,-38,18,19,'#16715d');
  box(-7,-36,2,19,warm);box(-12,-20,22,3,ink);box(-4,-21,6,4,warm);box(-3,-20,4,2,ink);
  line(-13,-38,10,-21,4,ink);line(-12,-38,10,-22,3,'#9b5039');line(-11,-38,10,-23,1,warm);
  box(6,-38,10,16,ink);box(7,-37,7,13,'#186d5b');box(7,-36,6,3,'#38a27d');
  box(3,-26,20,16,ink);box(5,-24,16,12,'#bf743d');box(5,-24,16,7,warm);box(9,-23,9,6,ink);
  box(10,-22,7,4,milk);line(10,-22,13,-20,1,'#975339');line(16,-22,13,-20,1,'#975339');
  box(-14,-43,26,8,ink);box(-13,-42,24,5,red);box(-12,-40,17,2,'#a52934');
  g.translate(0,r(2*sin(PI*reach)));
  box(-14,-63,28,20,ink);box(-12,-61,24,17,'#e9915e');box(-12,-59,18,13,'#ffcb94');
  box(5,-60,7,11,'#aa9f90');box(8,-55,6,6,ink);box(9,-54,4,4,'#ffa567');
  box(-14,-49,22,8,ink);box(-13,-51,20,8,'#faf2d8');box(4,-55,5,10,'#ddd6c9');
  box(-8,-44,12,2,'#bdc1b6');box(-9,-47,8,2,ink);box(-3,-48,3,1,ink);
  for(const a of [-12,-4]){
   box(a,-58,6,2,ink);box(a,-56,5,4,milk);
   box(a,-56,2,4,ink);box(a,-56,1,1,milk)
  }
  box(-14,-52,7,3,'#d06b45');box(-14,-52,6,2,'#ffab69');
  box(-19,-64,36,5,ink);box(-18,-63,33,2,'#49b18d');box(-12,-71,24,9,ink);
  box(-10,-73,19,3,ink);box(-10,-70,20,6,'#115854');box(-9,-71,12,6,'#237861');
  box(-10,-66,20,3,'#c5313b');line(8,-69,15,-79,3,ink);
  line(9,-69,15,-78,2,milk);box(13,-79,4,5,milk);box(7,-67,4,4,ink);box(8,-66,2,2,warm);
  g.restore();
  const offer=1-ease(t,.57,.82),grip=ease(t,.16,.44);
  function arm(leftSide,hold){
   const dir=leftSide?1:-1,start=leftSide?left+24:right-19;
   const a=start+dir*11,b=x-31*dir;
   const u=r(a+(b-a)*hold),v=r(151+(y-143)*hold);
   const elbow=r((u+start)*.5),bend=r(147-15*hold);
   for(const [w,c] of [[15,ink],[10,leftSide?'#5c3a36':'#14655d'],[4,leftSide?'#e77b38':'#4aa788']]){
    line(start-w/2,112-w/2,elbow-w/2,bend-w/2,w,c);
    line(elbow-w/2,bend-w/2,u-w/2,v-w/2,w,c)
   }
   return ()=>{
    oval(u,v,10,9,ink);oval(u,v-1,8,6,leftSide?'#9c5940':'#dd854a');
    box(u-5,v-5,11,3,leftSide?'#e18a4a':'#ffc46c');box(u-4,v+1,9,1,'#86412c')
   }
  }
  const give=arm(true,offer),receive=arm(false,grip);
  g.translate(x,y);
  box(-33,-23,66,46,ink);box(-31,-21,62,41,'#8e462f');box(-31,-21,62,35,'#d78b40');
  box(-30,-20,60,10,'#f8ba5c');box(-30,-19,60,2,'#ffe7a4');
  box(-30,-10,61,3,'#9a583b');box(-19,-21,7,41,'#a95636');box(-18,-21,4,40,milk);
  box(-10,-6,32,17,'#ffe9b7');text(6,6,'FERMO',10,ink);
  box(19,-17,9,9,milk);box(20,-16,7,7,red);box(22,-15,3,4,milk);
  if(carryPart){
   box(-22,-36,43,14,ink);box(-20,-34,39,10,'#9eb1c8');
   box(-16,-32,6,6,ink);box(11,-32,6,6,ink);
   box(-9,-47,14,14,ink);box(-7,-45,10,10,'#bcc6cc');box(-6,-44,6,6,ink);
   line(3,-45,11,-36,2,'#dfdfc9');box(-8,-36,17,2,warm);box(8,-34,5,12,red)
  }
  g.translate(-x,-y);give();receive();g.restore()
 }
 function render(g,bg,cast,adult,lang,time){
  const t=time<9?time:time-4.9;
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
   if(t>7.8){
    for(let j=0;j<3;j++){
     const h=(t*12+11*j)%36,x=wx+31+3*sin(h*.16),y=wy+27-h;
     if(adult)box(x,y,3,2,'#ffefdf99');
     else{oval(x,y,3,3,'#8de4f688');oval(x,y,2,2,'#bfd3ff54');box(x-1,y-2,2,1,milk)}
    }
   }
  }
  g.restore();
  if(time>15.1){
   g.save();g.globalAlpha=ease(time,15.1,15.7);box(0,0,384,216,'#0b1727bb');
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
  noise(now+2.55,.5,.16,980);noise(now+7.61,.36,.25,670);
  tone(now+8.76,720,510,.2,.17);noise(now+8.98,.95,.1,1800);
  for(let i=0;i<16;i++)tone(now+8.98+i*.049,440+112*cos(i*3),820+sin(i)*190,.138,.05);
  for(const t of [.47,.56,.71,3.8])noise(now+t,.25,.67,2300);
  for(const [name,at,v] of [['cool',1.71,.66],['funk',.85,1],['werner',4.1,1.1]]){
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
  // Decode the earlier pass reel inline. Only the image is used. The mix
  // above supplies the current cooling sounds and radio conversation.
  const clip=document.createElement('video'),caption=document.createElement('div');
  clip.playsInline=true;clip.muted=true;clip.disablePictureInPicture=true;
  clip.setAttribute('aria-hidden','true');
  clip.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;opacity:0';
  clip.id='brennerFilm';
  caption.id='brennerLine';caption.setAttribute('role','status');
  caption.style.cssText='position:absolute;bottom:2.6%;left:3%;right:3%;padding:.35em .4em;text-align:center;color:#fff4d8;background:#101c30ed;border-radius:4px;font:bold clamp(12px,min(3.1vw,4.6vh),25px)/1.2 monospace;pointer-events:none';
  canvas.parentNode.append(clip,caption);
  const say=(a,b,c)=>lang==='en'?b:lang==='zh'?c:a;
  const lines=[
   [0,.82,say('Brennerpass','Brenner Pass','布伦纳山口')],
   [.82,4,say('„Werner? Hast du das geschweißte Teil dabei?“','“Werner? Did you bring the welded part?”','“维尔纳？你带了焊好的零件吗？”')],
   [4,5.75,say('„Freilich.“','“Of course.”','“当然。”')],
   [6.05,9,say('„Und das Paket für Fermo!“','“And the parcel for Fermo!”','“还有这个寄往费尔莫的包裹！”')]
  ];
  let discarded=false,showing=false,lastLine='',exchange=0;
  function discard(){
   if(discarded)return;
   discarded=true;clip.onerror=null;clip.pause();clip.removeAttribute('src');clip.load();clip.remove()
  }
  function resumeClip(){
   if(discarded)return;
   try{clip.play()?.catch(()=>{if(!document.hidden)discard()})}catch{discard()}
  }
  const hd=canvas.clientWidth*(window.devicePixelRatio||1)>768&&!navigator.connection?.saveData;
  if(navigator.onLine===false||!clip.canPlayType('video/mp4'))discard();
  else{
   clip.onerror=discard;
   clip.src='./'+(hd?'kino/':'')+(adult?'Brennerpost-Abend':'Brennerpost')+'.mp4';
   resumeClip()
  }
  function shot(t){
   // A stalled stream or an unsupported codec must never block the next level.
   // Catch up after a slow first HD frame without a seek. A seek on
   // mobile connections without byte ranges may restart the entire clip.
   const lag=t-clip.currentTime;
   const ready=!discarded&&clip.readyState>=2&&Math.abs(lag)<1.9;
   if(ready){
    const rate=lag>.16?(lag>.68?1.3:1.15):lag<-.16?.9:1;
    if(Math.abs(clip.playbackRate-rate)>.01)clip.playbackRate=rate
   }else if(t>3.85)discard();
   if(!exchange&&t>=4.2)exchange=ready?6.05:4.2;
   if(exchange===6.05&&!ready&&t<6.05)exchange=4.2;
   const transfer=exchange>0&&t>=exchange&&t<9;
   const show=ready&&!transfer&&t<15;
   if(show!==showing){showing=show;clip.style.opacity=show?'1':'0'}
   if(transfer)delivery(g,bg,cast,f(t,exchange,9),exchange<6);
   else if(!show)render(g,bg,cast,adult,lang,t);
   const line=lines.find(([a,b])=>t>=a&&t<b)?.[2]||'';
   if(line!==lastLine){caption.textContent=lastLine=line;caption.hidden=!line}
  }
  const el=document.createElement('button');el.id='brennerSkip';
  el.style.cssText='position:fixed;z-index:25;top:max(9px,env(safe-area-inset-top));right:max(9px,env(safe-area-inset-right));padding:0 12px;min-height:44px;background:#0c1b2ce6;border:1px solid #d5e0dc;color:#fff4d8;border-radius:8px;font:bold 13px monospace';
  el.textContent=({de:'Überspringen',en:'Skip',zh:'跳过'})[lang]+'  ›';
  document.body.append(el);
  let released=false,frame=0,ended=false,elapsed=0,previous=performance.now(),paint=-1;
  function finish(){
   if(ended)return;
   ended=true;cancelAnimationFrame(frame);discard();caption.remove();el.remove();
   window.removeEventListener('keydown',key,true);window.removeEventListener('pagehide',finish);
   document.removeEventListener('visibilitychange',visibility);
   ac?.close().catch(()=>{});done()
  }
  function key(e){if(!e.repeat&&['Escape','Enter','Space'].includes(e.code)){e.stopImmediatePropagation();e.preventDefault();finish()}}
  function visibility(){
   previous=performance.now();
   if(document.hidden)clip.pause();else resumeClip();
   if(ac)(document.hidden?ac.suspend():ac.resume()).catch(()=>{})
  }
  function step(now){
   if(!document.hidden)elapsed+=Math.max(0,now-previous)/1000;
   previous=now;
   const t=ac?.state==='running'?ac.currentTime:elapsed;
   if(t>=length)return finish();
   let down=false;
   try{for(const pad of navigator.getGamepads?.()||[])if(pad?.buttons[0]?.pressed||pad?.buttons[9]?.pressed)down=true}catch{}
   if(!down)released=true;else if(released)return finish();
   if(!document.hidden&&t-paint>=1/30-.001){shot(t);paint=t}
   frame=requestAnimationFrame(step)
  }
  el.onclick=finish;window.addEventListener('keydown',key,true);
  window.addEventListener('pagehide',finish);
  document.addEventListener('visibilitychange',visibility);
  step(previous)
 }
 return {play}
})();
