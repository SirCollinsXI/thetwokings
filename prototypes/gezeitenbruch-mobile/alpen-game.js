/* Chapter 3. Native 384 × 216 pixel art, cached scenery, fixed 120 Hz course. */
(()=>{
'use strict';
const C=AlpenCourse,$=id=>document.getElementById(id);
const view=$('view'), main=view.getContext('2d',{alpha:false});
let g=main;main.imageSmoothingEnabled=false;
const lang=Reise.lang(), speedrun=Reise.speed(), practice=new URLSearchParams(location.search).get('part')==='ski';
const text=(de,en,zh)=>lang==='en'?en:lang==='zh'?zh:de;
const title=text('Die letzte Gondel','The last cable car','末班缆车');
const skiTitle=text('Skiabfahrt','Downhill','滑雪速降');
const put=(id,t)=>{if($(id).textContent!==t)$(id).textContent=t};
document.documentElement.lang=lang;
document.title=(practice?skiTitle:title)+' · Gezeitenbruch';
for(const [id,t] of Object.entries({
  pause:text('Pause','Pause','暂停'),sfx:text('Ton','Sound','声音'),left:text('Links','Left','左'),
  right:text('Rechts','Right','右'),view:title
})){$(id).setAttribute('aria-label',t);$(id).title=t}
const {sin,cos,round:r,floor,abs,min,max}=Math;
const clamp=(n,lo,hi)=>max(lo,min(hi,n)), ink='#162139',snow='#fff8e6',blue='#8dacce',ice='#c9e2f0',
      gold='#ffbd52',sun='#ffdf86',red='#ec4b32',berry='#942c3d',sky='#5eb9d1',steel='#3e5770';
const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(r(x),r(y),r(w),r(h))};
function line(x,y,a,b,c,w=1){
  const n=max(1,r(max(abs(x-a),abs(y-b))));
  g.fillStyle=c;
  for(let i=0;i<=n;i++)g.fillRect(r(x+(a-x)*i/n),r(y+(b-y)*i/n),w,w);
}
function oval(x,y,w,h,c){
  for(let j=-h;j<=h;j++){const a=r(w*Math.sqrt(1-(j/(h+.35))**2));box(x-a,y+j,2*a+1,1,c)}
}
function layer(w,h,paint){
  const c=document.createElement('canvas'),orig=g;
  c.width=w;c.height=h;g=c.getContext('2d');g.imageSmoothingEnabled=false;
  paint();g=orig;return c;
}
let seed=2409;
function rand(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return floor(seed/4294967296*n)}
const fir=layer(42,72,()=>{
  box(18,30,6,42,ink);box(20,36,2,36,'#705056');
  for(let i=5;i>=0;i--){
    for(let j=0;j<20;j++){
      const d=r((5+i*2.9)*j/19),y=1+i*8+j;
      box(20-d,y,d*2+1,1,j<9?'#9cb9ce':j<14?'#3f727c':'#233c55');
      box(20-d,y,d,1,j<10?snow:j<15?'#74a4ab':'#316271');
      if(j>15)box(20-d+rand(2*d),y,3,2,'#163749');
    }
    for(let j=-1;j<2;j++)box(19+j*3,11+8*i,3,1+rand(4),j<=0?ice:blue)
  }
});
function tree(x,y,h){g.drawImage(fir,r(x-h*.29),r(y-h),r(h*.58),r(h))}
function cottage(x,y,s){
  g.save();g.translate(r(x),r(y));g.scale(s,s);
  box(-16,-21,32,21,'#70414b');box(-15,-21,18,21,'#c27a5a');
  box(6,-30,4,10,berry);box(6,-31,5,2,ice);
  for(let j=0;j<15;j++){
    box(-6-j,-31+j,13+j*2,1,j===14?ink:blue);
    box(-6-j,-32+j,2*j+1,1,j>4?'#d89357':snow);
    box(-6-j,-32+j,min(6,j*2+1),1,snow);
  }
  for(const a of [-12,-4,7]){
    box(a,-14,6,7,ink);box(a+1,-13,4,5,gold);box(a+1,-13,2,5,sun);box(a+2,-13,1,6,'#a85e42');
  }
  box(-17,-6,34,2,ink);box(-16,-7,32,1,ice);g.restore()
}
// Paint fractured ridge silhouettes and shadow facets once, not in the frame loop.
function peak(x,y,w,h,near){
  let a=0,b=0,c=0;
  for(let j=0;j<h;j++){
    a=clamp(a+rand(5)-2,-5,5);b=clamp(b+rand(5)-2,-5,5);c=clamp(c+rand(5)-2,-4,4);
    const start=x-r(j*w/h)+a,end=x+r(j*w/h)+b,
      ridge=clamp(x-r(j*.26)+c,start,end),top=j<h*.32;
    box(start,y+j,end-start+1,1,top?'#b4c3dd':near?'#495779':'#8989ae');
    box(start,y+j,ridge-start+1,1,top?'#fff5d5':near?'#b0868d':'#ce9e9d');
    for(let k=1;k<=4;k++){
      const u=(k+.5)/5,single=max(1,j/(k+3)*.65),cut=j<h*(.23+.085*k);
      box(ridge+(end-ridge)*u-single+rand(3),y+j,single,1,cut?'#8f9ec6':near?'#374366':'#727499');
      box(start+(ridge-start)*u-single/2+rand(3),y+j,single*.7,1,cut?'#fed8bd':near?'#895f7c':'#af8491');
    }
    if(j<h*.66)box(ridge-2,y+j,2+rand(4),1,j<h*.47?snow:ice)
  }
}
const peaks=layer(800,216,()=>{
  const grad=g.createLinearGradient(0,0,0,110);
  grad.addColorStop(0,'#426697');grad.addColorStop(.4,'#bb8da0');grad.addColorStop(.71,'#ffb17a');grad.addColorStop(1,'#ffe7a7');
  box(0,0,800,216,grad);
  for(let x=0;x<800;x+=400){
    for(let a=32;a>=15;a-=4)oval(235+x,44,a,a,'#ffb66120');
    oval(235+x,44,15,15,'#fff5b1');
  }
  for(let i=0;i<78;i++){
    const x=rand(800),y=11+rand(58);box(x,y,rand(69),1+rand(3),'#ffcfa66e');box(x-12,y+2,24,1,'#ffe3bd83')
  }
  for(let x=-15;x<870;x+=60)peak(x,41+rand(40),132,97,false);
  for(const [x,y,w] of [[35,33,133],[112,17,101],[151,31,96],[338,11,100],[440,48,100],[508,22,121],[682,26,118],[754,16,92]])peak(x,y,w,106,true);
  for(let x=0;x<800;x++){
    let j=104+11*sin(x*.034)+6*cos(x*.09)+rand(4);
    box(x,j,1,126,'#6a7693');box(x,j+14+rand(3),1,125,'#424e73');
  }
  for(let i=0;i<55;i++){const x=rand(800),y=121+rand(22);cottage(x,y,(rand(3)+3)*.1)}
  for(let x=0;x<800;x+=3)tree(x,161+11*sin(x*.04),16+rand(17));
  for(let x=0;x<800;x++){
    const y=147+12*sin(x*.033)+rand(3);
    box(x,y,1,93,'#8095ba');box(x,y+5,1,93,'#556389');box(x,y+20,1,93,'#3b466b')
  }
});
const trees=layer(920,216,()=>{
  for(let x=0;x<940;x+=7+rand(10))tree(x,187+11*sin(x*.04),22+rand(45));
  for(let x=0;x<940;x+=15+rand(8))tree(x,222,58+rand(48))
});
let quality=2,ambient=0;
function flakes(){
  g.fillStyle='#fffbea9c';
  const n=[9,24,52][quality];
  for(let i=0;i<n;i++)g.fillRect(r((i*73+ambient*(i%4+3))%384),r((i*43+ambient*(i%4+12))%216),1+(i%3===0),1);
}
function vista(x){
  g.drawImage(peaks,-r(x*.23),0);
  g.drawImage(trees,-r(x*.32),0);
}
function cable(x,y,w=1,full=true){
  g.save();g.translate(r(x),r(y));g.scale(w,w);
  box(-6,-2,12,5,ink);box(-4,0,8,1,steel);line(2,2,6,10,ink,3);line(6,10,0,19,ink,3);
  box(-19,18,39,30,ink);box(-17,16,35,34,ink);box(-17,18,35,29,red);box(-15,46,31,2,berry);
  box(-17,18,35,2,snow);box(-18,20,37,2,berry);box(-18,39,36,3,gold);
  for(const u of [-15,-4,7]){
    box(u,23,9,13,ink);box(u+1,24,7,10,'#34658a');box(u+1,24,7,4,'#6a95b3');
    line(u+1,29,u+5,25,ice)
  }
  if(full){box(-2,28,5,5,ink);box(-3,27,6,3,red);box(-2,31,4,2,gold);box(-2,33,5,2,sky)}
  box(-2,43,5,2,snow);box(0,42,1,4,snow);g.restore()
}
const slab=layer(240,128,()=>{
  box(0,0,240,128,ink);
  for(let j=4;j<125;j+=9)for(let i=-rand(20);i<240;i+=22){
    box(i,j,20,8,['#343b57','#42425d','#53465c','#364461'][rand(4)]);
    box(i+2,j,16,1,'#7f6a78');box(i+15,j+3,4,4,'#2c3049')
  }
  box(0,0,240,7,ice);box(0,0,240,4,snow);
  for(let i=0;i<240;i+=5){box(i,6,5,2+rand(4),blue);if(rand(4)===1)box(i,4,2,6+rand(11),ice)}
});
function platform(x,y,w,flying=false){
  if(flying){
    for(const a of [x+8,x+w-9]){
      box(a,0,2,y,ink);box(a-3,y-9,8,10,ink);box(a-2,y-8,6,6,gold)
    }
    box(x,y,w,13,ink);box(x,y+1,w,3,snow);box(x+1,y+5,w-2,5,'#8e4243');
    for(let i=0;i<w-9;i+=12)line(x+3+i,y+9,x+7+i,y+5,sun,2)
  }else{
    g.drawImage(slab,0,0,w,123,r(x),r(y),w,123);
    box(x,y+9,3,115,'#928092');box(x+w-4,y+11,4,114,'#232a48');
    box(x+w-28,y+1,23,4,'#ba6736');box(x+w-27,y,21,3,gold);
    for(let i=0;i<3;i++)line(x+w-26+7*i,y+3,x+w-23+7*i,y,berry,2)
  }
}
function courier(x,y,dir,pose,scale=1){
  g.save();g.translate(r(x),r(y));g.scale(scale*dir,scale);
  const a=pose==='run'?sin(s.walk*.19)*5:pose==='air'?5:2;
  for(const sign of [-1,1]){
    const f=r(sign*a),h=(pose==='run'||pose==='air')&&sign===1?-3:0;
    line(-2,-10,f-2,-4+h,ink,4);box(f-2,-3+h,6,3,ink);box(f-1,h-2,4,1,'#b07559')
  }
  box(-6,-20,12,13,ink);box(-5,-19,10,10,'#26768b');box(2,-17,3,7,sky);
  box(-6,-28,13,9,ink);box(-4,-26,10,6,'#efa26a');box(-4,-26,10,2,'#ffcb94');
  box(-5,-25,3,6,'#5a3b45');box(-5,-23,3,2,'#e28c56');box(-1,-23,2,1,'#e98058');
  box(2,-25,3,1,ink);box(3,-24,1,2,ink);box(6,-23,2,2,'#ffd08d');box(4,-21,2,1,berry);
  box(-6,-29,12,4,berry);box(-4,-30,9,4,red);box(-2,-32,4,3,snow);box(-6,-27,13,2,red);box(2,-27,5,1,'#ff8b38');
  box(-7,-27,2,3,ink);box(-5,-27,7,3,steel);box(-4,-27,4,1,ice);
  box(-4,-17,2,7,'#1c4c61');box(4,-16,1,6,gold);box(3,-9,2,1,ink);
  box(-6,-20,13,3,gold);box(-4,-20,9,1,sun);line(-5,-20,-12,-20+sin(ambient*7)*2,gold,2);
  box(-10,-17,8,11,ink);box(-9,-16,6,9,'#a04a37');box(-9,-15,6,4,'#e08534');box(-7,-12,2,2,sun);
  line(-1,-16,a*.6+2,-12,ink,4);line(0,-16,a*.6+2,-12,sky,2);box(a*.6+2,-12,3,3,ink);g.restore()
}
function flag(x,y){
  box(x-1,y-36,2,37,ink);box(x,y-37,2,34,ice);box(x-1,y-39,4,3,gold);
  for(let i=0;i<18;i++)box(x+i,y-35+r(sin(i*.28+ambient*5)),1,11-i*.53,i>2&&i<6?snow:red)
}
function star(x,y){
  oval(x,y,9,9,'#ffba3f47');oval(x,y,6,6,ink);
  for(let i=0;i<8;i++)line(x,y,x+cos(i*.785)*6,y+sin(i*.785)*6,snow,2);
  box(x-1,y-1,4,4,gold);box(x,y,2,2,berry)
}
function station(x,y,active){
  box(x-43,y-71,86,71,ink);box(x-41,y-70,82,70,'#713c48');
  for(let i=0;i<6;i++)box(x-41,y-69+i*11,82,8,'#945148');
  box(x-48,y-78,96,10,ink);box(x-48,y-78,96,4,snow);
  box(x-32,y-52,62,52,ink);box(x-27,y-49,52,49,'#29405a');box(x-22,y-45,42,45,'#47748a');
  box(x-24,y-66,46,10,ink);box(x-21,y-64,40,6,active?'#51e9b5':gold);
  for(let i=0;i<3;i++){box(x-17+i*13,y-65,4,8,ink)}
  line(x,y-48,x+192,y-95,ink,2);cable(x,y-48,.95,active);
}
function walkScene(){
  const cx=clamp(r(s.x-113),0,1230);
  vista(cx);
  g.save();g.translate(-cx,0);
  if(cx<170)cottage(35,178,1.9);
  if(cx>912)station(1550,129,false);
  for(let i=0;i<C.path.length;i++){
    const [x,,w,v]=C.path[i],y=r(C.height(i,s.steps));
    if(x>cx+384||x+w<cx)continue;
    if(C.checkpoints.includes(i)&&i)flag(x+21,y);
    if(i===2||i===5||i===8)tree(x+15,y,46);
    platform(x,y,w,!!v);
    const k=C.flowers.indexOf(i);
    if(k>=0&&!(s.flowers&1<<k))star(x+w*.51,y-49+sin(ambient*4)*2)
  }
  if(s.floor>=0){
    oval(s.x,s.y+1,10,1,'#788cac');
    if(!speedrun&&s.falls&&s.floor!==10){
      const [x,,w]=C.path[s.floor],y=s.y-11+sin(ambient*6)*2;
      line(x+w-24,y-6,x+w-17,y,ink,4);line(x+w-17,y,x+w-10,y-6,ink,4);
      line(x+w-23,y-5,x+w-16,y+1,gold,2);line(x+w-16,y+1,x+w-9,y-5,gold,2)
    }
  }
  courier(s.x,s.y,s.face,s.floor<0?'air':abs(s.vx)>6?'run':'idle');
  if(s.scene==='repair'){
    box(1509,110,7,18,ink);box(1508,110,9,8,steel);box(1510,111,5,5,gold);
    const y=93+sin(ambient*5)*3;box(1511,y-6,3,9,gold);line(1507,y,1512,y+5,sun,2);line(1512,y+5,1517,y,sun,2);
  }
  g.restore();flakes()
}
function liftScene(){
  const f=s.flight/420,u=f*f*(3-2*f),x=52+278*u,y=85-32*u+sin(u*Math.PI)*18;
  vista(1230+u*440);
  for(let i=0;i<384;i++)box(i,85-32*(i-52)/278+sin((i-52)/278*Math.PI)*18,1,2,ink);
  for(const [px,py] of [[52,85],[330,53]]){
    box(px-4,py,8,200,ink);box(px-1,py,4,200,steel);box(px-18,py-4,36,5,ink);
    box(px-18,py-6,36,2,snow);cottage(px,py+110,2);platform(px-55,py+110,110);
  }
  cable(x,y,1.4);flakes()
}
const crest=layer(500,85,()=>{
  g.drawImage(peaks,0,0,532,100,0,0,500,85);
  for(let i=0;i<500;i+=4)tree(i,82,10+rand(14));
  for(let x=14;x<495;x+=81)cottage(x,82,.6)
});
function skier(){
  const a=s.lateral/11,x=192+r(a*5+s.lean*10),h=(s.tuck?7:0)+r(abs(s.lean)*3);
  oval(192,180,21,3,'#839dc3');
  for(const j of [-1,1]){
    const f=192+j*(s.brake?13:7),b=f-r(8*a)+j*(s.brake?11:1),l=x+j*15;
    line(b,188,f+r(a*5),167,ink,4);line(b+1,187,f+1+r(a*5),167,j===1?red:berry,2);
    line(f-2,175,f+1,166,ink,6);line(f+2,166,x+j*4,158+h,ink,6);line(f+3,166,x+j*4,158+h,steel,4);
    box(f,174,6,6,berry);box(f+1,175,4,2,gold);
    line(l,158+h,l+j*7-r(a*6),182,ink,2);box(l+j*7-r(a*6)-2,182,6,2,ink);
    line(x-2+j*9,146+h,l-2,156+h,ink,7);line(x-1+j*9,146+h,l-1,154+h,sky,5);box(l-1,156+h,5,5,ink);
    for(let i=0;i<9;i++){
      const k=(i*.39+ambient*2.7)%1;
      box(b+j*(3+k*(s.brake?21:8)),180-k*(1-k)*43+8*k,3,2,i%3?snow:ice)
    }
  }
  box(x-11,143+h,23,20,ink);box(x-10,144+h,21,16,'#237383');box(x-10,144+h,3,15,sky);
  box(x-9,147+h,3,13,'#60aabb');box(x+8,148+h,2,12,'#125361');
  box(x-8,146+h,17,17,ink);box(x-7,147+h,15,15,'#a24e35');box(x-6,147+h,13,7,'#e28636');
  box(x-7,147+h,15,2,'#ffa54e');box(x-5,147+h,2,14,'#754035');box(x+4,147+h,2,14,'#754035');
  box(x-6,153+h,13,2,'#6d3540');box(x+3,156+h,4,3,snow);box(x+4,157+h,2,1,red);
  box(x-2,152+h,5,4,ink);box(x-1,152+h,3,2,gold);
  box(x-8,130+h,17,13,ink);box(x-7,129+h,15,10,berry);box(x-6,128+h,12,8,red);
  box(x-2,124+h,5,5,snow);box(x-9,135+h,19,4,red);box(x-8,135+h,14,1,'#ff9348');
  box(x+3,131+h,3,4,'#be3d3d');box(x-8,135+h,17,2,ink);box(x+4,134+h,3,3,sky);
  box(x-9,141+h,19,5,gold);box(x-7,141+h,16,2,sun);
  for(let i=0;i<19;i++)box(x-8-i-a*9,142+h+sin(ambient*11+i*.32)*2+i*.33,2,4,gold);
}
// A local ghost is measured against downhill time. Its sector deltas
// include the gate penalties. The campaign and practice records stay apart.
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const tapeKey='gb.ski.trace.v2.'+(practice?'practice':speedrun?'speed':'story');
function readGhost(){
  try{
    const b=JSON.parse(read(tapeKey));
    if(Array.isArray(b?.trace)&&b.trace.length>=4&&b.trace.length<2600&&b.trace.length%2===0&&
       Array.isArray(b.sectors)&&b.sectors.length===5&&
       b.sectors.every((n,i,a)=>Number.isInteger(n)&&n>(a[i-1]||0)&&n<18000)&&
       b.trace.every((n,i,a)=>Number.isInteger(n)&&(i%2?n>=0&&n<=C.finish*100&&(!i||i===1||n>=a[i-2]):abs(n)<=1065)))return b
  }catch{}
  return null
}
function drawGhost(depth,fx,Y,H){
  const u=(s.steps-s.splits)/12,idx=floor(u)*2;
  const path=bestTape.trace;
  if(idx+3>=path.length||u<1)return;
  const x=(path[idx]+(path[idx+2]-path[idx])*(u%1))/100;
  const d=(path[idx+1]+(path[idx+3]-path[idx+1])*(u%1))/100-s.z;
  if(d< -2||d>122||(d<3&&abs(x-s.skier)<2.1))return;
  const q=depth(d);
  g.save();g.translate(r(192+(x-s.skier)*fx*q),r(Y+H*q));g.scale(q,q);
  g.globalAlpha=.52;
  for(const side of [-1,1]){
    line(7*side,2,5*side,-15,steel,4);
    line(7*side,-2,7*side,5,blue,2);
    line(6*side,-24,14*side,-13,steel,4);
    line(14*side,-13,19*side,-1,ink,1)
  }
  box(-8,-28,17,17,steel);box(-5,-27,11,11,sky);
  box(-7,-41,15,12,ink);box(-6,-40,13,7,sun);
  g.restore()
}
const mat=['#f5f4ed','#e0e9fa'],bank=['#9bb2d8','#a6c1df'];
function raceScene(){
  // Pinhole projection. All gates share the course's metre coordinates.
  const motion=reduced.matches?0:clamp(s.speed/30,0,1);
  const fx=13,Y=72-r(6*motion+2*motion*sin(s.z*.045)),H=179-Y,F=17-motion*5;
  // Look through the turn. Stronger foreground motion at speed without
  // changing actual pole spacing or the plane used by the gate timers.
  const depth=d=>F/(F+d);
  g.drawImage(crest,-57-r(s.skier*2+motion*(C.ideal(s.z+24)-s.skier)*2),Y-72);
  for(let y=Y+1;y<216;y++){
    const q=(y-Y)/H,z=F/q-F+s.z,alt=floor(z*.125)&1;
    const x=192-s.skier*fx*q,w=fx*10.15*q;
    box(0,y,384,1,bank[alt]);box(x-w,y,2*w,1,mat[alt]);
    for(const j of [-1,1]){
      box(x+j*w,y,1+q*3,1,alt?'#c9493f':snow);
      box(x+j*w*.96,y,1+q,1,'#bccfea')
    }
    if(y%3===0)box(x+sin(floor(z*.9))*w*.8,y,abs(sin(z*3))*q*6+1,1,'#bdcce555')
  }
  for(let i=floor((s.z+126)/12);i>=floor(s.z/12);i--){
    const d=i*12-s.z;if(d< -4)continue;
    const q=depth(d),y=Y+q*H;
    for(const j of [-1,1]){
      const x=192+q*fx*(j*(12+1.6*sin(i*j))-s.skier);
      if(x< -55||x>439)continue;
      if(i%6===2)cottage(x,y,q*1.35);else tree(x,y,q*(60+14*sin(i)));
      if(quality>0)tree(x+j*37*q,y-7*q,q*92)
    }
  }
  if(skiLine&&!speedrun){
    for(let i=1;i<=38;i++){
      const z=4*floor(s.z/4)+i*4;
      if(z>C.finish)break;
      const d=z-s.z,q=depth(d),x=192+q*fx*(C.ideal(z)-s.skier),y=Y+q*H;
      // In the near field blend from the current ski position. Blue marks
      // the apex, violet the exit and amber a strongly displaced entry.
      const turn=C.gates[s.gate],near=turn&&abs(turn.z-z)<4;
      const color=near?'#1163bd':turn&&turn.z<z?'#8352b7':abs(s.skier-C.ideal(z))>5?'#ca6617':'#158485';
      const bend=clamp(d/10,0,1),w=max(1,r((near?7:3)*q));
      box(192+(x-192)*bend-w,y,2*w,max(1,q*4),color)
    }
  }
  if(showGhost&&bestTape)drawGhost(depth,fx,Y,H);
  const end=C.finish-s.z;
  if(end<140){
    const q=depth(end),x=192-q*fx*s.skier,y=Y+q*H;
    box(x-133*q,y-74*q,266*q,14*q,berry);
    for(let i=-16;i<17;i++)box(x+i*8*q,y-70*q,8*q,7*q,(i&1)?snow:ink);
    for(const j of [-1,1])box(x+j*128*q,y-74*q,6*q,75*q,red)
  }
  for(let i=min(s.gate+4,C.gates.length-1);i>=s.gate;i--){
    const point=C.gates[i],d=point.z-s.z,q=depth(d),y=Y+q*H;
    const x=192+fx*q*(point.x-s.skier),w=fx*q*point.w,c=i%2?'#1e70d4':red;
    for(const j of [-1,1]){
      const a=x+j*w;
      box(a-2*q,y-47*q,1+q*3,48*q,ink);
      box(a-q,y-46*q,max(1,q*2),45*q,c);
      const flagX=j<0?a-18*q:a;
      box(flagX,y-47*q,19*q,15*q,c);box(flagX+2*q,y-42*q,15*q,3*q,snow);
      box(a-4*q,y-2*q,max(2,8*q),3*q,steel);
    }
    if(i===s.gate){
      box(x-w,y,2*w,max(1,2*q),'#53aca7');
      line(x-7*q,y-8*q,x,y-3*q,steel,2);line(x,y-3*q,x+7*q,y-8*q,steel,2)
    }
  }
  // Twin tracks lag behind the current carving angle.
  for(const j of [-1,1]){
    const a=192+j*8;
    line(a,178,a-r(s.lateral*3)+j*4,216,'#abc0dc',3);
  }
  skier();
  if(quality>0){
    // Wind and snowfall strengthen on the exposed upper slope.
    const flurry=(1+sin(s.z*.057))*.5;
    for(let i=0;i<flurry*quality*13;i++){
      const x=(i*83+ambient*13+s.z*.9)%384,y=(i*53+ambient*21+s.z*1.6)%216;
      box(x,y,2,1+r(motion*2),'#ffffffba')
    }
  }
  flakes();
  if(s.sectors.length){
    const k=s.sectors.length-1,delta=bestTape?(s.sectors[k]-bestTape.sectors[k])/120:null;
    const label='S'+(k+1)+' '+(delta===null?time(s.sectors[k]/120):(delta>0?'+':'')+delta.toFixed(2)+' s');
    g.fillStyle=ink;g.fillRect(6,7,90,16);
    g.font='bold 10px monospace';g.fillStyle=delta>0?'#ffad94':'#88f0d7';g.fillText(label,11,18)
  }
}
const cast=new Image();
// Pixel frames from the project’s Franken.html renderWerner() and drawVFR() assets.
cast.src='data:image/png;base64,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';
let adult=false;
try{adult=sessionStorage.getItem('gb.pipe.v1')==='adult'}catch{}
function poster(){
  vista(0);
  line(-1,133,385,6,ink,2);line(-1,127,385,0,steel);
  cable(309,32,1.23,false);
  for(let i=0;i<5;i++)tree(364+i*16,183,82+i*15);
  g.drawImage(slab,0,0,224,40,0,178,224,40);g.drawImage(slab,0,0,160,40,224,178,160,40);
  if(cast.naturalWidth){
    oval(77,179,73,3,'#66749f');g.drawImage(cast,360,0,92,59,3,81,151,98);
    oval(177,181,31,3,'#687da4');
    const pose=ambient%5<2.8?(ambient%5>1&&ambient%5<2?1:0):adult?3:2;
    g.drawImage(cast,90*pose,0,90,100,132,82,90,100)
  }
  courier(281,181,-1,'idle',2.26);
  box(220,154,29,25,ink);box(221,155,27,22,'#cd743d');box(222,155,25,7,'#f8a853');
  box(232,155,4,22,sun);box(240,166,6,5,snow);flakes()
}
const camper=italiaArt(view,[],1);
function handoff(){
  vista(695);cottage(27,156,2.4);cottage(88,156,1.6);
  box(0,160,384,56,ice);box(0,160,384,4,snow);
  oval(278,168,91,5,blue);
  g.save();g.translate(282,166);g.scale(2.35,2.35);camper.van(0,0,0,false,false,false);g.restore();
  oval(155,186,126,5,'#8599bb');
  line(20,92,27,186,ink,4);line(18,104,23,183,red,2);
  line(32,93,38,185,ink,4);line(30,106,35,181,red,2);
  g.save();g.translate(161,184);g.scale(-3.35,3.35);
  const ready=camper.delivery();g.restore();
  if(!ready){
    courier(72,184,1,'idle',3.3);
    g.save();g.translate(161,184);g.scale(3.35,3.35);
    camper.person(0,0,1,-1);camper.person(23,0,2,-1);camper.parcel(-21,-18);
    g.restore()
  }
  flakes()
}
const marks=C.gates.map(()=>$('marks').appendChild(document.createElement('i')));
let recent=-1;
function showMarks(){
  if(recent===s.gate)return;
  recent=s.gate;
  for(let i=0;i<marks.length;i++)marks[i].className=i>=s.gate?'':s.marks&(1<<i)?'ok':'missed';
  const extra=C.penalty(s);
  $('trace').classList.toggle('bad',!!extra);
  put('penalty',extra?'+'+extra+' s':s.streak>=3?'×'+s.streak:'+0 s')
}
const notices={
 flag:text('Kontrollpunkt','Checkpoint','检查点'),
 flower:text('Edelweiß gesammelt','Edelweiss collected','已采集雪绒花'),
 fall:text('Zurück zur Fahne','Back to the flag','回到旗子旁'),
 fixed:text('Halterung sitzt!','Bracket fitted!','支架已装好！'),
 start:text('Los! Zwischen die Fahnen','Go! Pass between flags','出发！从旗子中间穿过'),
 miss:text('Tor verpasst  +2 s','Missed gate  +2 s','错过旗门  +2 秒'),
 clean:text('Tor geschafft','Gate cleared','通过旗门'),
};
const store=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
const read=k=>{try{return localStorage.getItem(k)}catch{return null}};
let mixer={};
try{mixer=JSON.parse(read('gb.mix.v1'))||{}}catch{}
let muted=!!mixer.muted||mixer.sfx?.enabled===false||mixer.sfx?.level===0||mixer.volume===0;
let ac=null;
function volume(){return muted?0:clamp((+mixer.volume||.55)*(+mixer.sfx?.level||1),0,1)}
function wake(){
  if(!muted)try{
    if(!ac)ac=new (window.AudioContext||window.webkitAudioContext)();
    if(ac.state==='suspended')ac.resume().catch(()=>{})
  }catch{}
}
function fx(from,to,d=.12,type='triangle'){
  if(!ac||muted||ac.state!=='running')return;
  const now=ac.currentTime,o=ac.createOscillator(),gain=ac.createGain();
  o.type=type;o.frequency.value=from;o.frequency.exponentialRampToValueAtTime(to,now+d);
  gain.gain.setValueAtTime(volume()*.09,now);gain.gain.exponentialRampToValueAtTime(.0001,now+d);
  o.connect(gain);gain.connect(ac.destination);o.start(now);o.stop(now+d)
}
function updateSound(){
  $('sfx').setAttribute('aria-pressed',String(!muted));
  $('waves').setAttribute('d',muted?'M16 8l7 8M23 8l-7 8':'M16 8q4 4 0 8M19 5q7 7 0 14')
}
$('sfx').onclick=()=>{muted=!muted;updateSound();wake();fx(800,360)};
updateSound();
const time=v=>{
  const cs=Math.round(v*100);
  return floor(cs/6000)+':'+String(floor(cs/100)%60).padStart(2,'0')+'.'+String(cs%100).padStart(2,'0')
};
const input=new Map(),edges=new Map(),actionButtons=[...document.querySelectorAll('.keys button')];
const thumbs=[null,null],axes=[$('turn'),$('pace')];
let s=C.reset(practice),screen='intro',paused=false,then=0,bankTime=0,oldPad=0,freezePad=false,deviceX=0,lastPaint=-1e4;
let touchX=0,mirrored=false,sensitivity=1,dead=5;
let bestTape=readGhost(),showGhost=read('gb.ski.ghost')!=='0',skiLine=read('gb.ski.line')!=='0';
function fitKeys(){
  const el=document.querySelector('main');
  let prefs;
  try{prefs=JSON.parse(read('gb.controls.v1'))}catch{}
  try{
    const rig=JSON.parse(read('gb.vfr.rig.v2'));
    if(Number.isFinite(rig?.sensitivity))sensitivity=clamp(rig.sensitivity,70,145)/100;
    if(Number.isFinite(rig?.dead))dead=5*clamp(rig.dead,0,22)/7
  }catch{}
  const side=read('WernerMuehlen02.side');
  mirrored=side==='1'||(side!=='0'&&prefs?.leftHand===true);
  el.classList.toggle('mirrored',mirrored);
  const inset=Number.isInteger(prefs?.inset)?clamp(prefs.inset,0,10):1;
  el.style.setProperty('--thumb',Number.isInteger(prefs?.keySize)?clamp(prefs.keySize,80,120)/100:1);
  el.style.setProperty('--padInset',inset+'%');
  el.style.setProperty('--railInset',3+inset+'px')
}
fitKeys();
function held(a,set=input){for(const key of set.values())if(key===a)return true;return false}
const active=a=>held(a)||held(a,edges);
function highlight(){
  for(const b of actionButtons)b.classList.toggle('down',held(b.dataset.action)||(b.id==='left'&&touchX<0)||(b.id==='right'&&touchX>0))
}
function clear(){
  input.clear();edges.clear();touchX=deviceX=0;freezePad=true;
  thumbs.fill(null);for(const axis of axes)axis.hidden=true;
  highlight()
}
addEventListener('pageshow',e=>{if(e.persisted){fitKeys();clear()}});
addEventListener('orientationchange',clear);
function resetClock(){then=bankTime=0;lastPaint=-1e4}
function display(name){
  screen=name;$('trace').hidden=true;recent=-1;
  document.body.className=name==='play'?'play':name;
  $('scene').classList.toggle('card',name!=='play');
  $('sheet').hidden=name!=='intro'&&name!=='result';
  $('finishNav').hidden=name!=='result';
  for(const id of ['play','hud','progress'])$(id).hidden=name!=='play';
  $('notice').hidden=true;clear();resetClock();
  view.width=384;view.height=216;main.imageSmoothingEnabled=false;
}
function intro(){
  display('intro');
  put('tag',text('Brenner · Alpenpost','Brenner Pass · Alpine mail','布伦纳山口 · 高山邮路'));
  put('title',title);
  put('radio',text('Werner am Brenner','Werner at the Brenner Pass','布伦纳山口的维尔纳'));
  put('copy',text('Bring Werners Halterung zur Talstation. Oben wartet der letzte Startplatz beim Skirennen.',
    'Carry Werner’s bracket to the lower station. There’s one spot left in the ski race at the summit.',
    '把维尔纳的支架带到山脚缆车站，山顶的滑雪比赛还剩最后一个名额。'));
  put('go',text('Film starten','Play film','播放影片'));put('other',text('Direkt los','Start playing','直接开始'));
  poster()
}
function start(){
  s=C.reset(practice);display('play');sync();draw()
}
function film(){
  if(!window.Brenner){start();return}
  display('cinema');Brenner.play({done:start,lang,volume:volume(),canvas:view,cast,adult})
}
const count=n=>n.toString(2).replace(/0/g,'').length;
function syncedName(){
  if(s.scene==='ski')return practice?text('Training','Practice','练习'):skiTitle;
  if(s.scene==='lift')return text('Gondel','Gondola','缆车');
  return text('Passweg','Pass trail','山路')
}
function sync(){
  const ski=s.scene==='ski',fix=s.scene==='repair',lift=s.scene==='lift';
  document.body.classList.toggle('ski',ski);$('trace').hidden=!ski;
  $('play').classList.toggle('guide',navigator.maxTouchPoints>0&&!s.started);
  $('brake').hidden=!ski;
  for(const b of actionButtons)b.disabled=lift||(fix&&b.id!=='act');
  put('act',ski?text('Hocke','Tuck','蹲姿'):fix?text('Einbauen','Fit','安装'):lift?text('Fahrt','Lift','缆车'):text('Springen','Jump','跳跃'));
  put('brake',text('Bremsen','Brake','刹车'));
  put('sector',syncedName());
  put('hint',ski?text('Durch die Tore fahren. Jedes verpasste Tor kostet 2 s.',
      'Ski between the flags. Each missed gate adds 2 s.','穿过旗门。每错过一道门加 2 秒。'):
    fix?text('Setze Werners Halterung am Lift ein.','Fit Werner’s bracket to the lift.','将维尔纳的支架装到缆车上。'):
    lift?text('Gleich geht’s bergab! Lenke durch die Tore.','Get ready! Steer between the flags.','即将下坡！穿过旗门。'):
    text('Lauf nach rechts. Spring an der gelben Markierung zur nächsten Kante.',
      'Run right. Jump at the yellow marks to reach the next ledge.','向右跑，在黄色标记处跳到下一个平台。'));
  put('help',ski?text('← → lenken · ↑ / A am Pad für Hocke · ↓ / B bremsen','← → steer · ↑ / gamepad A tuck · ↓ / B brake','← → 转向 · ↑ / 手柄 A 蹲姿 · ↓ / B 刹车'):
    text('← → laufen · Leertaste / A am Pad für Aktion · P Pause','← → move · Space / gamepad A for action · P pause','← → 移动 · 空格 / 手柄 A 动作 · P 暂停'));
  if(navigator.maxTouchPoints>0){
    const steer=mirrored?text('Rechts','Right','右侧'):text('Links','Left','左侧');
    const action=mirrored?text('Links','Left','左侧'):text('Rechts','Right','右侧');
    put('help',lift||fix?'':steer+text(' ziehen ↔',' drag ↔','拖动 ↔')+' · '+action+
      (ski?text(' ↑ Hocke / ↓ Bremsen',' ↑ tuck / ↓ brake',' ↑ 蹲姿 / ↓ 刹车'):
           text(' tippen zum Springen',' tap to jump','点击跳跃')))
  }
  hud()
}
function hud(){
  const ski=s.scene==='ski';
  const p=practice?s.z/C.finish:ski?.48+.52*s.z/C.finish:s.scene==='lift'?.41+.07*s.flight/420:.41*s.x/C.station;
  $('progress').style.transform='scaleX('+clamp(p,0,1).toFixed(4)+')';
  put('time',time(C.time(s)));
  if(ski)showMarks();
  put('split',ski?r(s.speed*3.6)+' km/h · '+s.hits+'/'+C.gates.length:'✿ '+count(s.flowers)+'/4');
  const msg=s.ttl?notices[s.notice]:s.scene==='repair'?text('Lift reparieren','Repair the lift','修理缆车'):
    !s.started&&ski?text('Hocke zum Start','Tuck to start','蹲下出发'):
    ski&&abs(s.skier)>9?text('Tiefschnee','Deep snow','深雪'):'';
  $('notice').hidden=!msg;$('notice').classList.toggle('miss',s.ttl>0&&s.notice==='miss');
  if(msg)put('notice',msg+(s.ttl&&s.notice==='clean'&&s.streak>=3?' ×'+s.streak:''))
}
function result(){
  const score=C.time(s),ski=(s.steps-s.splits)/120;
  if(!bestTape||s.sectors[4]<bestTape.sectors[4]){
    bestTape={trace:s.trace,sectors:s.sectors};store(tapeKey,JSON.stringify(bestTape))
  }
  const key=practice?'gb.ski.practice.v1':speedrun?'gb.best.1.alpen':'gb.alpen.story.v1';
  const last=+read(key);
  if(!practice)Reise.complete('alpen',score);
  if((practice||!speedrun)&&(!(last>0)||score<last))store(key,score);
  const pb=+read(key);
  display('result');
  put('tag',text('Zielzeit','Finish','完赛时间')+' '+time(score)+(pb>0?' · '+text('Bestzeit','Best','最佳')+' '+time(pb):''));
  put('title',practice?text('Training geschafft','Practice complete','练习完成'):text('Elke und Borsti warten!','Elke and Borsti are here!','埃尔克和霍斯特在等你！'));
  const streak=s.longest===C.gates.length?text('Perfekter Lauf','Perfect run','全门通过'):text('Serie','Streak','连过')+' ×'+s.longest;
  put('radio',(practice?'':'✿ '+count(s.flowers)+'/4 · ')+s.hits+'/'+C.gates.length+' '+text('Tore','gates','旗门')+' · '+streak+' · '+time(ski)+' + '+C.penalty(s)+' s');
  put('copy',practice?text('Im Training zählt nur die Abfahrt.','Practice only times your descent.','练习只记录速降时间。'):
    text('„Borsti, mach den Kofferraum auf! Das Paket muss mit nach Fermo.“',
      '“Borsti, open the boot! This parcel is going to Fermo.”','“博尔斯蒂，打开后备厢！这个包裹要送到费尔莫。”'));
  put('copy',$('copy').textContent+' · '+r(s.top*3.6)+' km/h · '+text('Ø Apex','Mean apex','平均偏差')+' '+(s.error/C.gates.length).toFixed(2)+' m');
  put('go',practice?text('Noch einmal','Retry','再来一次'):text('Paket übergeben','Hand over parcel','交出包裹'));
  put('other',practice?title:text('Noch einmal','Retry','再来一次'));
  handoff()
}
function proceed(){
  if(screen==='intro')film();
  else if(screen==='result'){if(practice)start();else Reise.go('italia')}
}
$('go').onclick=()=>{wake();proceed()};
$('other').onclick=()=>{wake();if(screen==='result'&&practice)Reise.go('alpen');else start()};
$('pause').onclick=()=>Reise.open();
Reise.init({
  id:practice?'ski':'alpen',
  pause(){if(screen==='cinema')return false;paused=true;clear();ac?.suspend().catch(()=>{})},
  resume(){paused=false;clear();resetClock();wake()},
  restart(){paused=false;wake();start()},
  extra(){
    if(s.scene!=='ski')return [];
    const toggle=(key,name,on,change)=>[key,name+' '+(on?'✓':'–'),()=>{
      change(!on);store('gb.ski.'+key,on?'0':'1');paused=false;clear();resetClock();wake()
    }];
    const actions=[];
    if(!speedrun)actions.push(toggle('line',text('Ideallinie','Racing line','理想线路'),skiLine,v=>skiLine=v));
    if(bestTape)actions.push(toggle('ghost',text('Geist','Ghost','影子'),showGhost,v=>showGhost=v));
    return actions
  }
});
function press(k,a){
  if(paused||screen!=='play'||s.scene==='lift'||(s.scene==='repair'&&a!=='jump')||input.get(k)===a)return;
  if(a==='brake'&&s.scene!=='ski')return;
  // A tap may start and finish between two simulation ticks. Keep its
  // rising edge for exactly one step, unless the browser cancels it.
  if(!held(a))edges.set(k,a);
  input.set(k,a);highlight()
}
function release(k,cancelled=false){
  if(cancelled)edges.delete(k);
  if(input.delete(k))highlight()
}
const keys={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'jump',KeyW:'jump',Space:'jump',ArrowDown:'brake',KeyS:'brake'};
addEventListener('keydown',e=>{
  if(paused||screen==='cinema'||e.altKey||e.ctrlKey||e.metaKey)return;
  if(['KeyP','Escape','KeyR'].includes(e.code)){
    e.preventDefault();if(!e.repeat){if(e.code==='KeyR')start();else Reise.open()}return
  }
  if(screen!=='play'){
    if((e.code==='Enter'||e.code==='Space')&&!e.repeat&&e.target.tagName!=='BUTTON'){
      e.preventDefault();wake();proceed()
    }
    return
  }
  if(keys[e.code]){e.preventDefault();if(!e.repeat){wake();press(e.code,keys[e.code])}}
});
addEventListener('keyup',e=>release(e.code));
// A thumb owns its half until release, even when crossing the centre.
// The labelled controls remain available for taps and digital input.
const playing=()=>screen==='play'&&!paused&&s.scene!=='lift';
addEventListener('pointerdown',e=>{
  if(!playing()||e.button!==0||!e.target.closest)return;
  const b=e.target.closest('button');
  if(b){
    if(b.disabled||!b.dataset.action)return;
    press(e.pointerId,b.dataset.action)
  }else{
    if(!['touch','pen'].includes(e.pointerType)||e.target.closest('a,select,input,dialog'))return;
    const side=Number((e.clientX>=innerWidth/2)!==mirrored);
    if(thumbs[side]||(!side&&s.scene==='repair'))return;
    thumbs[side]={id:e.pointerId,x:e.clientX,y:e.clientY};
    if(side&&s.scene!=='ski')press(e.pointerId,'jump');
    else{
      const axis=axes[side];
      axis.style.left=e.clientX+'px';axis.style.top=e.clientY+'px';
      axis.style.setProperty('--shift','0px');axis.classList.remove('slow');axis.hidden=false
    }
  }
  e.preventDefault();wake();
  try{e.target.setPointerCapture(e.pointerId)}catch{}
});
addEventListener('pointermove',e=>{
  if(!playing())return;
  const k=e.pointerId,i=thumbs.findIndex(t=>t?.id===k);
  if(i===-1){
    const a=input.get(k);if(!a)return;
    const next=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-action]')?.dataset.action;
    const pair=a==='left'||a==='right'?['left','right']:['jump','brake'];
    if(next!==a&&pair.includes(next))press(k,next);
    return
  }
  if(i===1&&s.scene!=='ski')return;
  const {x,y}=thumbs[i],axis=axes[i],d=i?e.clientY-y:e.clientX-x;
  const value=Math.sign(d)*clamp((abs(d)-dead)*sensitivity/32,0,1);
  if(i===0){
    const changed=Math.sign(touchX)!==Math.sign(value);
    touchX=value;if(changed)highlight()
  }else{
    if(value===0)release(k,true);else press(k,value<0?'jump':'brake');
    axis.classList.toggle('slow',value>0)
  }
  axis.style.setProperty('--shift',r(clamp(d,-37,37))+'px')
});
for(const name of ['pointerup','pointercancel','lostpointercapture'])addEventListener(name,e=>{
  const k=e.pointerId,i=thumbs.findIndex(t=>t?.id===k);
  if(i!==-1){
    thumbs[i]=null;axes[i].hidden=true;
    if(i===0){touchX=0;highlight()}
  }
  if(input.has(k))release(k,name!=='pointerup')
});
addEventListener('contextmenu',e=>{if(playing())e.preventDefault()});
for(const b of actionButtons)b.onclick=e=>{
  if(!e.pointerType&&e.detail===0){wake();press(b,b.dataset.action);release(b)}
};
function blur(){
  clear();resetClock();
  if(screen==='play'&&!paused)Reise.open()
}
addEventListener('blur',blur);
document.addEventListener('visibilitychange',()=>{if(document.hidden)blur()});
function pad(){
  let pads,p;try{pads=navigator.getGamepads?.()}catch{return}
  if(pads)for(let i=0;i<pads.length;i++)if(pads[i]?.connected!==false&&pads[i]){p=pads[i];break}
  if(!p){
    if(oldPad&&screen==='play')blur();
    oldPad=0;deviceX=0;release('gpA');release('gpB');freezePad=false;return
  }
  const down=i=>!!p.buttons[i]?.pressed;
  const buttons=Number(down(0))+Number(down(1))*2+Number(down(9))*4,edge=buttons&~oldPad;
  oldPad=buttons;
  const x=down(14)?-1:down(15)?1:p.axes[0]||0;
  if(freezePad){if(!buttons&&abs(x)<.2)freezePad=false;return}
  if(edge&4){Reise.open();return}
  if(screen!=='play'){if(edge&1)proceed();return}
  deviceX=abs(x)>.16?Math.sign(x)*clamp((abs(x)-.16)/.84,0,1):0;
  if(buttons&1)press('gpA','jump');else release('gpA');
  if(buttons&2)press('gpB','brake');else release('gpB')
}
function draw(){
  if(screen==='intro')poster();
  else if(screen==='result')handoff();
  else if(screen==='play'){
    if(s.scene==='ski')raceScene();else if(s.scene==='lift')liftScene();else walkScene();
    hud()
  }
}
function tick(){
  const dir=Number(active('right'))-Number(active('left'))||touchX||deviceX;
  const old=s.scene,gate=s.gate,flowers=s.flowers,started=s.started;
  const queued=held('jump',edges);
  C.step(s,{dir,jump:queued,tuck:active('jump'),brake:active('brake')});
  if(!started&&s.started)$('play').classList.remove('guide');
  if(queued&&old==='pass'&&s.vy<0)fx(180,530);
  edges.clear();
  if(s.gate!==gate){if(s.notice==='clean')fx(1150,660);else fx(160,63,.18)}
  if(s.flowers!==flowers)fx(900,1500,.18);
  if(old!==s.scene){
    clear();
    if(s.scene==='finish'){fx(330,1024,.45);result();return}
    if(s.scene==='lift')fx(200,88,.43,'sawtooth');
    if(s.scene==='ski')fx(940,420,.17);
    sync()
  }
}
function frame(ts){
  requestAnimationFrame(frame);
  if(document.hidden||paused||screen==='cinema')return;
  const dt=then?clamp((ts-then)*.001,0,.15):0;then=ts;ambient+=dt;
  const render=Reise.frame(ts);
  pad();if(paused||screen==='cinema')return;
  if(screen==='play'){
    bankTime+=dt;
    while(bankTime>=1/120&&screen==='play'){bankTime-=1/120;tick()}
  }
  if(render&&(screen==='play'||ts-lastPaint>=70)){
    lastPaint=ts;quality=Reise.quality();draw()
  }
}
if(speedrun||practice)start();else intro();
requestAnimationFrame(frame)
})();
