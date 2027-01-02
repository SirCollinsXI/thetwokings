import {leg,step,districts,district,corners,widths,scenicStages,scenicBends,scenicRadii,bridgeAt,metresAt,stationAt,postInterval} from './vfr-core.js';
import {createScenery} from './vfr-scenery.js';
export function createRoad(canvas,ride){
 const {m,fleet}=ride,vfrMotion=m;
 const scenery=createScenery();
 let local,straightTest,quality=2;
 // Both layouts use absolute world positions, but the stage lengths differ.
 // Anchor the shared village, fields, cliffs and flags to the right section.
 function mapStage(d,i,from,to){
  const u=(d-from[i])/((from[i+1]??2*leg)-from[i]);
  return to[i]+u*((to[i+1]??2*leg)-to[i])
 }
 let stages,bends,radii,entrance,outlet;
 const PI=Math.PI,cos=Math.cos,sin=Math.sin,r=Math.round,clamp=(n,x,y)=>Math.min(y,Math.max(x,n));
 const g=canvas.getContext('2d',{alpha:true}),ink='#201b22';
 g.imageSmoothingEnabled=false;
 const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(r(x),r(y),r(w),r(h))};
 const traffic=(()=>{
 const order=[];
 const paint=[
  ['#94482a','#cd792c','#ffbe49','#ffe49a'],
  ['#174863','#19677b','#3ab6b1','#abe8cc'],
  ['#791e36','#b42d45','#e9564b','#ffad7b'],
  ['#605575','#9f9cb2','#e1dfd3','#fff6cf']
 ];
 // Each 2x2 logical pixel is drawn once per vehicle. The atlas is private to
 // this scene and stays cached between restarts.
 function sprite(a){
  if(a.tractor&&!m.scenic)return scenery.tractor(a.front);
  const tall=m.scenic&&['truck','van','bus','camper'].includes(a.type);
  const low=m.scenic&&(a.type==='sport'||a.type==='express');
  const c=document.createElement('canvas'),s=a.tractor?48:a.bike?22:tall?46:42,t=a.tractor?48:a.bike?36:tall?49:29;
  c.width=s*2;c.height=t*2;
  const h=c.getContext('2d'),[deep,mid,base,glint]=paint[a.paint];
  const ink='#181827',trim='#383347',rub='#282234',sky='#618898',glass='#26374f',sun='#fff3b9';
  const p=(x,y,w,z,col)=>{h.fillStyle=col;h.fillRect(2*x,2*y,2*w,2*z)};
  const both=(x,y,w,z,col)=>{p(x,y,w,z,col);p(s-x-w,y,w,z,col)};
  const bar=(y,w,z,col)=>p((s-w)/2,y,w,z,col);
  bar(t-3,s-2,2,'#19162570');bar(t-2,s-6,2,'#15132685');
  if(a.tractor){
   // Green cab, ribbed tyres, beacon and a triangular hitch marker.
   both(13,5,3,20,ink);bar(3,28,21,ink);bar(6,23,12,sky);
   bar(9,22,9,glass);bar(6,2,12,trim);bar(11,5,7,ink);
   p(16,6,3,4,'#aec8be');p(32,2,4,3,'#ffb747');
   bar(4,30,3,'#315a40');bar(3,30,2,'#bdda70');bar(19,31,16,'#548348');
   bar(21,35,3,'#a1be51');both(1,21,13,25,ink);both(3,22,9,22,trim);
   for(let j=22;j<41;j+=5){both(2,j,6,2,rub);both(7,j+1,6,2,rub)}
   both(0,19,15,4,ink);both(1,19,13,2,'#bdda70');both(4,20,7,2,a.front?sun:'#fa4c28');
   bar(32,20,4,ink);bar(24,16,8,'#214234');
   if(a.front){
    bar(20,16,4,'#7fb64b');both(16,25,4,3,sun);
    for(let i=0;i<5;i++)p(20+i*2,25,1,6,trim)
   }else{
    for(let j=0;j<7;j++)bar(23+j,2*j+2,1,j===6?'#fc5a37':'#ffb451');
    bar(35,5,4,'#8c7969');bar(38,7,2,ink)
   }
  }else if(tall){
   const cargo=a.type==='truck', bus=a.type==='bus', camper=a.type==='camper';
   const light=camper?'#fff5d5':glint;
   both(4,38,7,9,ink);bar(1,35,3,ink);bar(3,40,40,ink);
   bar(3,36,36,light);bar(28,36,9,mid);bar(30,36,5,base);
   both(0,13,4,10,trim);both(1,13,2,7,sky);
   if(a.front||bus||camper){
    bar(7,32,18,ink);bar(8,30,15,glass);bar(8,30,4,sky);bar(18,30,2,trim);
    bar(7,2,17,trim);p(10,9,5,2,'#e1e7db');
    if(bus){bar(3,24,4,ink);bar(4,16,2,'#ffc059')}
   }else{
    both(6,5,1,24,mid);bar(4,1,30,trim);both(7,15,11,3,base);
    if(cargo)both(10,8,2,26,trim);
    for(let i=0;i<3;i++)both(5,9+i*9,3,2,trim)
   }
   if(a.front){bar(30,21,8,ink);bar(32,19,1,sky);bar(35,19,1,trim)}
   bar(40,38,2,trim);both(6,36,6,4,ink);both(6,37,5,2,a.front?sun:'#fc5748');
   bar(38,9,3,trim);bar(39,7,1,sun)
  }else if(!a.bike){
   // Quarter windows, chrome bumpers, deep tyre cutouts and a lit grille.
   both(4,17,6,11,ink);both(5,22,4,5,rub);both(6,23,1,4,trim);
   bar(1,21,2,ink);bar(2,26,3,ink);
   for(let i=0;i<5;i++)bar(4+2*i,28+i*2,2,ink);
   bar(12,38,12,ink);bar(16,40,6,ink);
   bar(2,22,2,glint);bar(3,26,2,base);
   for(let i=0;i<4;i++){
    bar(5+2*i,26+2*i,2,base);bar(5+2*i,24+2*i,2,glass);
    bar(5+2*i,22+2*i,1,i<2?sky:'#375671');
    p(14-i*2,5+i*2,3,2,i<2?'#b9d1c7':sky)
   }
   both(0,10,5,3,ink);both(1,10,3,2,base);both(1,10,2,1,glint);
   both(10,9,5,4,'#18273a');bar(12,32,1,ink);
   bar(13,36,9,mid);bar(13,34,2,glint);bar(14,32,2,base);
   bar(16,38,5,deep);bar(16,36,4,base);bar(20,36,2,mid);
   bar(22,36,2,trim);bar(22,36,1,'#a9a4a1');bar(24,30,1,ink);
   if(a.front){
    bar(16,20,5,ink);bar(17,18,1,trim);bar(19,18,1,trim);
    bar(17,2,2,'#d7cbb0');
    both(4,16,7,5,ink);both(4,17,2,3,'#ee6b2e');both(6,17,4,3,'#ffc251');
    both(6,17,4,2,'#fffbd9');both(3,15,8,7,'#ffec8628');bar(21,8,2,sun)
   }else{
    bar(13,34,1,deep);bar(14,30,1,base);bar(14,4,1,glint);
    both(4,16,9,5,ink);both(5,17,7,3,'#a42435');
    both(5,17,6,1,'#ff513f');both(5,18,3,1,'#ff8670');
    both(5,19,3,1,'#ffa33c');both(9,19,2,1,'#ffd688');
    bar(16,14,5,deep);bar(17,11,3,'#e6d6ae');bar(17,9,1,sun);
    p(17,18,1,1,sky);p(19,18,3,1,trim);p(23,18,2,1,trim);
    p(30,24,4,2,ink);p(30,24,3,1,'#c6af92')
   }
   p(4,14,1,7,glint);p(36,15,2,6,deep);
   if(low){
    if(!a.front){bar(9,39,2,ink);bar(9,37,1,mid);bar(18,31,1,'#fb363e');both(8,23,4,2,sky)}
    else {both(4,16,9,1,'#fffae5');bar(20,25,2,ink)}
    const coupe=document.createElement('canvas');coupe.width=s*2;coupe.height=44;coupe.getContext('2d').drawImage(c,0,0,s*2,44);
    return coupe
   }
   if(m.scenic&&a.type==='estate'){both(10,0,3,2,trim);bar(0,24,1,trim);bar(13,25,3,glass)}
  }else{
   // Visor, gloves, fairing, fork, single headlamp or red tail and exhaust.
   bar(24,6,10,ink);bar(26,4,8,rub);bar(29,2,5,trim);
   bar(10,12,15,ink);bar(19,16,8,ink);both(3,25,4,4,ink);
   both(4,19,3,7,trim);both(4,19,2,4,mid);both(4,20,1,2,glint);
   bar(8,10,6,ink);bar(9,12,4,trim);bar(11,14,3,base);
   both(3,12,4,6,ink);both(3,12,3,3,mid);both(3,12,3,1,glint);
   both(0,11,3,2,ink);both(1,11,2,1,glint);both(2,13,1,4,ink);
   both(1,17,5,2,ink);both(2,17,2,1,trim);
   bar(1,6,10,ink);bar(3,10,6,ink);bar(2,8,8,base);
   bar(2,6,1,glint);p(7,3,3,2,glint);bar(8,8,2,mid);
   if(a.front){
    bar(5,8,4,ink);bar(5,6,2,sky);bar(6,6,2,glass);p(8,5,3,1,'#bdd6d7');
    bar(12,8,8,glass);bar(13,6,2,sky);p(8,14,3,2,'#abcad0');
    bar(16,12,5,base);bar(19,10,4,mid);bar(17,8,5,ink);
    bar(18,6,3,'#ffc34a');bar(18,4,2,'#ffffe5');bar(17,10,5,'#fffd9728');
    both(5,17,1,2,'#ffbd55');both(7,22,1,5,'#a7a4aa');bar(23,6,3,base)
   }else{
    bar(7,8,1,ink);bar(8,6,1,glint);
    bar(11,8,8,trim);bar(13,8,1,glint);bar(14,8,2,mid);
    bar(18,10,5,ink);bar(19,12,1,glint);bar(20,12,2,mid);
    bar(21,8,3,ink);bar(21,6,2,'#dd2940');bar(21,4,1,'#ff9558');
    both(5,22,2,1,'#ffac34');bar(24,6,3,'#d2c49f');bar(25,4,1,trim);
    p(15,24,3,5,'#b3a5a2');p(16,25,2,3,ink)
   }
   if(a.group){
    both(2,12,4,2,'#ffb33e');both(3,14,2,1,'#ffeaa0');
    bar(2,2,3,'#fff6db');both(3,20,3,2,'#fff1c1')
   }
  }
  return c
 }
 function draw(g,project,reverse=false){
  const dir=reverse?-1:1;
  order.length=0;
  for(const a of fleet){
   const gap=dir*a.gap;
   if(gap>850||gap<(reverse?0:-65))continue;
   // Near-plane handoff. A passing vehicle moves into the mirror once
   // behind the tyre. No negative-depth enlargement under the rider.
   if(m.scenic&&!reverse&&gap<=0)continue;
   const q=project(gap,a.lane);
   if(!q||q.q<=0||q.y>310||q.x< -100||q.x>484)continue;
   a.px=q.x;a.py=q.y;a.zoom=q.q;
   let i=order.length;
   while(i>0&&order[i-1].gap*dir<gap){order[i]=order[i-1];i--}
   order[i]=a
  }
  if(!order.length)return;
  g.save();g.imageSmoothingEnabled=false;
  const alpha=g.globalAlpha;
  for(const a of order){
   const img=reverse?(a.reverseImage||(a.reverseImage=sprite({...a,front:!a.front}))):(a.image||(a.image=sprite(a)));
   const w=Math.round(img.width*a.zoom),h=Math.round(img.height*a.zoom);
   g.globalAlpha=alpha*Math.min(1,(850-dir*a.gap)/240,(dir*a.gap+65)/46)*(a.touched?.52:1);
   if(m.scenic&&!reverse&&a.gap<8)g.globalAlpha*=a.gap/8;
   if(m.scenic&&m.rain>.01&&quality){
    g.save();g.globalAlpha*=m.rain*.28;g.translate(0,r(2*a.py));g.scale(1,-1);
    g.drawImage(img,r(a.px-w/2),r(a.py-h*.4),w,h*.4);g.restore()
   }
   g.drawImage(img,Math.round(a.px-w/2),Math.round(a.py-h),w,h)
   if(a.indicator&&(Math.floor(local*3)&1)){
    const side=dir*a.indicator;
    g.fillStyle='#ffcc39';
    g.fillRect(r(a.px+w*side*.343-w*.085),r(a.py-h*.4),Math.max(2,r(w*.17)),Math.max(1,r(h*.11)))
   }
  }
  g.restore()
 }
 return {draw}
})();
function paintRide(g,scene){
  g.save();
  const alpine=scene===2,cos=Math.cos,sin=Math.sin,r=Math.round;
  let seed=298465+29*scene;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>8)/16777216;
  const n=k=>Math.floor(rand()*k),one=a=>a[n(a.length)],clamp=(v,l,h)=>Math.max(l,Math.min(v,h));
  function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(r(x),r(y),r(w),r(h))}
  function dot(x,y,c){rect(x,y,1,1,c)}
  function oval(x,y,rx,ry,c){
    for(let i=-ry;i<=ry;i++){const dx=r(rx*Math.sqrt(1-i*i/(ry*ry)));rect(x-dx,y+i,dx*2+1,1,c)}
  }
  function line(x,y,x1,y1,c,w=1){
    const steps=Math.max(1,Math.ceil(Math.max(Math.abs(x1-x),Math.abs(y1-y))));
    for(let i=0;i<=steps;i++)rect(x+(x1-x)*i/steps,y+(y1-y)*i/steps,w,w,c)
  }
  function mix(a,b,t){
    const v=[16,8,0].map(k=>r((a>>k&255)*(1-t)+(b>>k&255)*t));
    return 'rgb('+v.join(',')+')'
  }
  function band(y,h,a,b){for(let j=0;j<h;j+=2)rect(0,y+j,384,2,mix(a,b,j/h))}
  const sx=alpine?106:99,sy=alpine?31:51,cream='#fff0bb',gold='#ffd46d',warm='#f7995a';
  if(alpine){band(0,39,0x597ead,0xc0cbd3);band(39,85,0xc0cbd3,0xffdba8)}
  else{band(0,36,0x786892,0xe6887f);band(36,87,0xe6887f,0xffde6f)}
  for(let i=0;i<24;i++){
    let x=n(428)-44,y=n(59),w=n(37)+12;
    const c=alpine?one(['#d0d5df','#f2d9d4','#dfd8dc']):y<24?'#df8b86':'#ffb76f';
    for(let k=0;k<15;k++){const a=x+n(w),b=y+n(5)+r(1.7*sin(a*.13));rect(a,b,n(8)+2,2,c);rect(a,b+2,n(9)+2,1,alpine?'#ffe6c8':'#ffd78a')}
  }
  for(let i=47;i>10;i-=4)oval(sx,sy,i,i,'#fff09314');
  oval(sx,sy,13,13,'#fff1a6');oval(sx,sy,11,11,'#fffcd7');
  for(let j=0;j<4;j++)rect(sx-20+n(15),sy+4+j*3,24,1,alpine?'#ffebc5':'#ffd680');
  function ridge(points,x){
    let i=1;while(i<points.length-1&&points[i][0]<x)i++;
    const [a,b]=points[i-1],[c,d]=points[i];
    return b+(x-a)*(d-b)/(c-a)
  }
  function fir(x,y,h,dark,light,trim){
    rect(x,y-h,1,h,dark);
    for(let j=0;j<h*.86;j++){
      const left=r((.46+.47*((j*8/h)%1))*j*.29),yy=y-h+j;
      rect(x-left,yy,2*left+1,1,dark);
      if(light)rect(x-left,yy,left,1,light);
      if(trim&&n(4)===0)dot(x-left-1,yy,trim);
      if(n(2))dot(x+left+1,yy+1,dark)
    }
  }
  function shrub(x,y,w,h,p){
    oval(x,y,w,h,p[0]);
    for(let i=0;i<17;i++){
      const a=rand()*6.283,t=rand()**.5,dx=cos(a)*w*t,dy=sin(a)*h*t;
      const col=clamp(r(1.1-.79*dy/h-.49*dx/w),0,2);
      const xx=x+dx,yy=y+dy;
      oval(xx,yy,1+n(3),1+n(3),p[col]);
      for(let j=0;j<4;j++)rect(xx+n(5)-3,yy-2+n(3),1+n(2),1,p[col+n(2)])
    }
  }
  function settlement(x,y,peak){
    const wall=peak?'#ffdeb0':'#ffd285',shade=peak?'#9b6b5b':'#9d5a48',roof=peak?'#75424a':'#b8553f';
    function hut(x,y,w){
      rect(x,y,w,5,wall);rect(x+w-4,y,4,5,shade);
      rect(x+1,y+1,1,2,shade);rect(x+3,y+1,1,2,roof);
      for(let i=0;i<3;i++){rect(x-1+i,y-i,w+2-2*i,1,roof);dot(x-2+i,y-i,'#f88b4e')}
    }
    for(let i=0;i<17;i++)hut(x+n(69)-34,y+n(11)-2,7+n(6));
    rect(x,y-11,7,17,wall);rect(x+5,y-11,2,17,shade);
    rect(x+2,y-9,2,4,roof);rect(x+2,y,2,4,roof);
    for(let i=0;i<13;i++){
      const w=r((12-i)*.30);rect(x+3-w,y-11-i,1+2*w,1,peak?'#4e4b54':'#943f3f');
      if(w>1)dot(x+3-w,y-11-i,peak?'#c88660':'#ed8851')
    }
    rect(x+3,y-26,1,4,shade);rect(x+2,y-25,3,1,shade);dot(x+3,y-26,cream);
    for(let i=0;i<7;i++)hut(x+n(53)-24,y+6+n(6),9+n(3))
  }
  if(alpine){
    // Angular scarps with a different snow line and a sun-facing ridge on each summit.
    const mountain=(x,y,w,h,near)=>{
      const shadow=near?'#495a77':'#7983a1',lit=near?'#c28f79':'#dfada0';
      for(let j=0;j<h;j++){
        const span=(j/h)**1.17*w, l=r(x-span+Math.min(j*.15,1)*2*sin(.57*j+x)-n(3)),
        a=r(x+.13*j+sin(j*.37)*1.6),b=r(x+.65*span+sin(.39*j)*3+2+n(3));
        if(b<l)continue;
        rect(l,y+j,a-l+2,1,lit);rect(a,y+j,b-a+1,1,shadow);
        for(let xx=l;xx<=b;xx++){
          const dx=xx-x,frac=dx/Math.max(1,span),crease=sin(21*frac+sin(j*.20)*.4+x)+.55*cos(38*frac-.3*sin(j*.36));
          const bright=xx<a+crease*5;
          if(j<h*(.23+.082*crease+.028*sin(dx*.57)+rand()*.05)){
            dot(xx,y+j,bright?one(['#fff9df','#fff2d6','#ffe5bb']):near?'#aabed2':'#cfdae4')
          }else if(crease>1.10&&j<h*.45)dot(xx,y+j,bright?'#f1bbbb':'#8191a4');
          else if(crease<-.62&&j<h*.65)dot(xx,y+j,bright?near?'#9c7d78':'#c59488':near?'#425471':'#697c9d')
        }
      }
    };
    for(let i=0;i<8;i++)mountain(i*62,33+n(22),78,96,false);
    mountain(364,10,109,119,true);mountain(259,17,84,108,true);
    mountain(197,37,74,95,true);mountain(35,21,80,112,true);
    for(let j=0;j<3;j++){
      const lineY=[[[0,62],[76,85],[160,97],[247,68],[384,45]],[[0,67],[107,94],[188,107],[271,86],[320,68],[384,72]],[[0,83],[112,113],[199,117],[273,104],[384,67]]][j];
      const dark=['#506982','#386276','#325863'][j],lt=['#7b869b','#66817d','#4d7672'][j];
      for(let x=0;x<384;x++){
        const y=r(ridge(lineY,x)+2*sin(x*.103+j));rect(x,y,1,156-y,dark);
        if(x%2===0)fir(x,y+3,4+n(7),dark,lt);
        for(let k=0;k<3;k++)rect(x,y+1+n(22),1,2,lt)
      }
      for(let i=0;i<6;i++)rect(0,86+j*13+i*2,384,2,i<4?'#ffe3bd20':'#d7e4f015')
    }
    for(let x=0;x<384;x++){
      const y=r(111+8*sin(x*.019)-3*cos(x*.044)-.07*(x-140));
      rect(x,y,1,155-y,'#8e9a52');
      rect(x,y,1,6+r(3*sin(x*.048)),'#d7b85b');
      rect(x,y+10,1,5+r(4*cos(x*.05)),'#aea94e');dot(x,y+n(7),gold)
    }
    for(let i=0;i<30;i++)fir(35+n(290),127+n(10),5+n(9),'#34595b','#59755b');
    settlement(275,106,true);
    for(let x=149;x<359;x++){let y=135+r(3*sin(x*.049));rect(x,y,1,6+r(3*cos(x*.094)),'#667d42');if(n(8)===0)fir(x,147,n(7)+8,'#264e46','#56754a')}
    for(let j=0;j<22;j++){
      const y=130+j,px=133-r(j*.13+j*j*.12);
      rect(px,y,13+j*1.6,1,'#6fa4ac');rect(px+2+n(j+3),y,n(8)+3,1,'#f5d894')
    }
    // A small train and the tall stone arches of a distant line.
    for(let i=0;i<8;i++){
      const x=6+i*20,y=115+r(i*.8);
      for(let k=0;k<20;k++){
        const h=14-r(Math.sqrt(Math.max(0,8*8-(k-10)**2)));
        rect(x+k,y,1,h,'#ae9078');rect(x+k,y+h-2,1,2,'#725e5e')
      }
      rect(x,y,4,27,'#856d65');rect(x,y,1,26,'#dba470');
      rect(x,y-1,20,2,'#504e53');rect(x,y-2,20,1,'#d19970')
    }
    for(let i=0;i<3;i++){
      const x=66+i*16,y=110+r(.73*i);
      rect(x,y,15,5,'#b84434');rect(x+1,y-1,13,1,'#ffe0ae');rect(x+1,y+1,13,2,'#524853');
      for(let k=0;k<4;k++)rect(x+3+k*3,y+1,1,2,'#d9b795')
    }
    for(let j=0;j<34;j++){
      const x=j<18?n(54):334+n(56);
      fir(x,149-n(9),15+n(54),'#173744','#294d49','#73803d')
    }
    fir(23,152,91,'#152c3c','#1d4340','#829043');
    fir(366,153,103,'#122c39','#244e46','#929f44')
  }else{
    for(let i=0;i<3;i++){
      for(let x=0;x<384;x++){
        const y=r(68+16*i+7*sin(x*.029+i*.94)+6*cos(x*.041+i*1.46)+3*sin(x*.069));
        const col=['#9c6171','#78606c','#5b5859'][i];rect(x,y-n(4),1,156-y,col);
        if(i>0&&n(2))dot(x,y-3,one(['#c88859','#a2704e']));
        if(i>0)rect(x,y+5,1,2+n(5),i===2?'#857346':'#946959')
      }
    }
    for(let x=0;x<384;x++){
      const y=102+r(4*cos(x*.048));rect(x,y,1,55,'#8c823f');
      rect(x,y,1,5,'#c59547');rect(x,y+4,1,5+r(2*sin(x*.05)),'#dda74b');dot(x,y+n(7),'#f0b958')
    }
    settlement(87,110,false);
    for(let i=0;i<38;i++)shrub(n(115),129+n(13),9,5,['#58533b','#70602b','#b1842e','#dea93e']);
    for(let i=0;i<30;i++){
      const x=116+18*sin(i*.19)+i*.55,y=121+i;
      rect(x,y,22+i*1.42,1,'#63757a');
      rect(x+1,y,16+i*.92,1,i%3?'#ae8580':'#868692');
      rect(x+n(14),y,7+n(13),1,i%2?gold:'#f29f66');
      for(let j=0;j<7;j++)rect(x+n(20+i),y,2+n(5),1,one(['#efb062','#897584','#d97658']))
    }
    const leaves=['#3c4436','#60592c','#8b6828','#d3912f'];
    for(let x=183;x<392;x++){
      const y=r(ridge([[180,126],[227,84],[261,62],[290,54],[326,69],[384,46]],x))+n(3);
      rect(x,y,1,152-y,'#495033')
    }
    for(let i=0;i<45;i++){
      const x=203+n(191);
      shrub(x,106+n(23)-r((x-209)*.24),8+n(10),9+n(11),leaves)
    }
    function rock(x,y,w,h) {
      for(let i=0;i<w;i++){
        const top=Math.floor(3*sin(i*.56)+2*cos(i*.86)+Math.abs(i-w*.48)*.16)+n(3),lit=i<w*.62;
        const col=lit?one(['#d49570','#e9ae76','#eeb674']):one(['#995e50','#b06c53','#985e58']);
        rect(x+i,y+top,1,h-top,col);rect(x+i,y+top,1,n(3)+1,'#ffca82');
        if(!(i%5))rect(x+i,y+top+n(7),1,n(17),'#ad6852');
        for(let j=0;j<4;j++)rect(x+i,y+7+n(h-8),2+n(5),1,lit?'#bf7758':'#835650')
      }
      for(let k=0;k<4;k++)shrub(x+n(w),y+h-2-n(5),6,4,leaves)
    }
    rock(254,61,40,44);rock(241,72,17,40);rock(222,90,17,30);rock(293,67,23,33);rock(331,72,16,30);
    rock(5,64,15,64);rock(18,76,15,47);
    for(let i=0;i<22;i++)shrub(n(49),111+n(36),10,10,leaves);
    function wall(x,y,w,h,side){
      for(let i=0;i<h;i++){
        rect(x,y+i,w,1,side?'#a66250':'#e6a16c');
        if(!(i%3))for(let k=n(4);k<w-3;k+=4)rect(x+k,y+i,3,2,side?one(['#b36a4c','#905348']):one(['#ffc480','#e69d64','#d78c59']))
      }
      for(let k=0;k<w;k+=3){const j=n(3);rect(x+k,y-j,3,j+1,side?'#915248':'#ffca82')}
    }
    wall(250,61,22,10,false);wall(258,56,19,10,false);wall(296,59,14,10,true);wall(306,54,10,13,false);
    wall(273,24,18,40,false);wall(291,25,11,41,true);wall(273,20,9,10,false);wall(291,22,6,9,true);
    rect(273,22,2,39,'#ffd990');rect(286,34,2,7,'#74444a');rect(295,36,2,6,'#653942');
    rect(278,48,5,10,'#7b4140');rect(279,46,3,4,'#7b4140');
    rect(296,50,2,4,'#60363b');rect(253,65,2,5,'#935346');
    for(let i=0;i<14;i++)shrub(232+n(100),70+n(7),5,4,leaves);
    for(let i=0;i<18;i++)shrub(319+n(78),56+n(71),11,9,leaves);
    for(let i=0;i<30;i++)shrub(197+n(194),132+n(12),9+n(9),6+n(8),leaves);
    for(let i=0;i<4;i++){const x=149+i*10,y=30+n(9);line(x,y,x+2,y+2,'#674857');line(x+2,y+2,x+5,y,'#674857')}
  }
  const verge=alpine?['#325443','#48714b','#678a48','#adad4c']:['#45422b','#68612c','#9c822f','#d4a638'];
  for(let k=0;k<42;k++)shrub(n(386),145+n(12),6+n(8),4+n(6),verge);
  for(let i=0;i<384;i++){
    const y=145+n(5);rect(i,y,1,11,one(verge));line(i,y+3,i-2,y-n(7),one(verge));
    if(n(4)===0)rect(i,y-n(5),2,1,one(alpine?[cream,'#bf9eed','#ded4ef',gold]:[gold,'#f77d32','#ffd993','#c04c36']))
  }
  g.restore()
}
const vfrRoad=(()=>{
// Fixed-volume model for the tracked camera. Rasterize each heading only once.
const vfrPose=(()=>{
 const V=[],faces=[],cache=[],W=134,H=129;
 const ink=0x1c1521, rubber=0x292335, denim=0x363245, hide=0x383341,
  iron=0x837789,alloy=0xcdbeb8,glint=0xffeed9,steel=0x6a6274,
  berry=0x8c1e34,red=0xe92c2b,hot=0xff6d3b,gold=0xffba39;
 function tone(c,q){const k=n=>Math.min(255,Math.round((c>>n&255)*q));return k(0)+k(8)*256+k(16)*65536}
 const point=(x,y,z)=>{V.push(x,y,z);return V.length/3-1};
 function quad(a,b,c,d,sw){faces.push(a,b,c,sw,a,c,d,sw)}
 // Loft cross sections down the longitudinal (X) or lateral (Z) axis.
 function form(rows,color,axis=0,n=10){
  let base=V.length/3;
  for(let i=0;i<rows.length;i++){
   let [x,y,z,w,h,col]=rows[i];
   for(let j=0;j<n;j++){
    const a=2*PI*(j+.5)/n,u=w*cos(a),v=h*sin(a);
    const k=point(x+(axis?u:0),y+v,z+(axis?0:u));
    if(i){
     const f=(j+1)%n-j,l=Math.sin(a+PI/n),facing=Math.cos(a+PI/n);
     quad(k-n,k,k+f,k-n+f,tone(col||color,.89+.18*l-.13*facing))
    }
   }
   if(!i||i===rows.length-1){
    const first=base+n*i;
    for(let j=1;j<n-1;j++)faces.push(first,first+j,first+j+1,tone(col||color,!i?1.06:.86))
   }
  }
 }
 function panel(c,...p){
  let id=V.length/3;
  for(let i=0;i<p.length;i+=3)point(...p.slice(i,i+3));
  for(let j=1;j<p.length/3-1;j++)faces.push(id,id+j,id+j+1,c)
 }
 function box(x,y,z,a,b,c,k){
  for(const s of [-1,1]){
   let X=x+s*a,Y=y+s*b,Z=z+s*c;
   panel(tone(k,s===1?.83:1),X,y-b,z-c,X,y-b,z+c,X,y+b,z+c,X,y+b,z-c);
   panel(tone(k,s===1?1.18:.64),x-a,Y,z-c,x-a,Y,z+c,x+a,Y,z+c,x+a,Y,z-c);
   panel(tone(k,s===1?.84:1.04),x-a,y-b,Z,x-a,y+b,Z,x+a,y+b,Z,x+a,y-b,Z)
  }
 }
 function pipe(x,y,z,X,Y,Z,a,c){
  const u=X-x,v=Y-y,w=Z-z,m=Math.hypot(u,v)||1,n=Math.hypot(u,v,w)||1;
  let start=V.length/3;
  for(let i=0;i<6;i++){
   const k=i*PI/3,s=sin(k)*a,b=cos(k)*a,px=s*v/m+b*w*u/m/n,py=-s*u/m+b*w*v/m/n,pz=-b*m/n;
   point(x+px,y+py,z+pz);point(X+px,Y+py,Z+pz)
  }
  for(let i=0;i<6;i++){
   const j=start+i*2,l=start+(i+1)%6*2;
   quad(j,j+1,l+1,l,tone(c,[1.15,.85,.67,.95,1.05,1][i]))
  }
 }
 for(const x of [-25,25]){
  const w=x<0?4.8:3.3;
  form([[x,13,-w,10,10],[x,13,-w*.58,13,13],[x,13,0,13.3,13.3,0x35303d],[x,13,w*.58,13,13],[x,13,w,10,10]],rubber,1,16);
  for(const s of [-1,1]){
   const z=s*(w+.2);
   form([[x,13,z-.1,9.3,9.3],[x,13,z+.1,9.3,9.3]],alloy,1,14);
   form([[x,13,z+s*.24,8.2,8.2],[x,13,z+s*.4,8.2,8.2]],ink,1,14);
   for(let j=0;j<6;j++){
    const a=j*PI/3;
    pipe(x,13,z+s*.58,x+cos(a)*8.3,13+sin(a)*8.3,z+s*.58,1.12,steel);
   }
   form([[x,13,z+s*.6,3.8,3.8],[x,13,z+s*.9,3.8,3.8]],alloy,1);
   pipe(x,13,z+s, x*.56,34,z+s,2.1,alloy);
   pipe(x,13,z+s*.95,0,18,4*s,2.2,steel)
  }
 }
 // Fairing, vents, front fender, tank, tail and rear lamp.
 form([[16,23,0,3,1],[23,25,0,5,3],[30,25,0,4,2],[36,23,0,1,.4]],red);
 form([[-11,22,0,4,8],[-4,22,0,9,13],[9,21,0,9,14],[18,33,0,10,11],[29,36,0,6,6],[33,36,0,4,4]],red);
 form([[13,42,0,5,2],[17,46,0,8,4],[24,43,0,6,4],[29,41,0,4,1]],0x586781);
 box(33,36,0,1.4,2.4,4,glint);
 form([[-15,33,0,5,2],[0,37,0,9,5],[9,38,0,8,7],[14,38,0,4,2]],red);
 form([[-40,34,0,6,3],[-32,34,0,10,5],[-13,31,0,10,5],[0,30,0,8,5]],red);
 form([[-37,37,0,6,1],[-28,37,0,9,3],[-4,35,0,9,3],[5,37,0,5,1]],ink);
 box(-35,29,0,1.2,5,4,ink);box(-36,27,0,1,2.4,3.5,glint);
 box(-39,34,0,1.3,2.4,7,berry);box(-40,34,0,.7,1.5,5,0xff653b);
 for(const s of [-1,1]){
  box(-36,33,s*9,2,1.5,2,gold);
  box(24,36,s*8,3,1,1,gold);
  for(let j=0;j<3;j++)pipe(6+j,19+j*3,9*s,13+j,21+j*3,9*s,.72,ink);
  pipe(-37,36,s*7,-18,34,s*10,.76,hot);
  pipe(12,40,s*8,19,48,s*16,.85,ink);
  box(19,48,s*16,1.5,1.5,2.5,denim);box(17.2,48,s*16,.4,.7,1.7,alloy);
  pipe(-33,18,s*9,-4,12,s*7,2.4,steel);
 }
 // Single polished silencer and right-side outlet.
 form([[-37,18,10,3.3,3.3],[-35,18,10,4,4],[-14,14,10,3.7,3.7],[-10,13,10,2,2]],alloy);
 form([[-38,18,10,2.2,2.2],[-37.4,18,10,2.2,2.2]],ink);
 const riderStart=V.length;
 const bodyFaces=faces.length;
 function body(bank){
  // Feet lock to the pegs and wrists stay on the grips. The hip slides
  // on the saddle and the torso rotates across the tank before the head.
  V.length=riderStart;faces.length=bodyFaces;
  const force=Math.abs(bank),sign=Math.sign(bank),q=force*PI/3;
  const tuck=force**.88, slide=bank*(.48+.52*tuck), hip=slide*8.6, waist=slide*12, chest=slide*17.6;
  const pad=(x,y,radius,reach)=>Math.min(reach,((y+.21*(x+25))*cos(q)-radius)/Math.max(.05,sin(q)));
  const shoulders=52-8*tuck;
  const pale=0xffdfac,black=0x171929,navy=0x2d3144,brass=0xff9a32;
  for(const s of [-1,1]){
   const inside=s===sign,open=inside?force:0;
   const knee=s*(inside?pad(3,27,4.4,10+17*open*open):10-1.6*force);
   const upper=hip+6*s;
   pipe(-16,39,upper,3,28,knee,5.1,denim);
   pipe(-12,39,upper+3*s,4,28,knee+2*s,1.3,red);
   pipe(3,28,knee,-7,16,s*9,3.8,hide);
   pipe(3,28,knee+s*3,-7,16,s*12,.9,alloy);
   box(-6,15,10*s,6,2.4,3.3,ink); box(-5,14,s*10,5.6,.8,3.3,iron);
   box(2,27,knee+s*2.7,3,2.3,1,black); box(2,27,knee+s*3.4,2.3,1.5,.9,pale);
   const armZ=chest+s*8.5, armY=shoulders-bank*s*2.4;
   const ex=-5-3*tuck,ey=40-(inside?4.1:-4)*force;
   const ez=inside?s*pad(ex,ey,3.8,14+14*open):s*14+force*sign*12;
   pipe(3,armY,armZ,ex,ey,ez,4.4,navy);
   pipe(3,armY,armZ+s*2,ex,ey,ez+s*2,2.1,red);
   pipe(ex,ey,ez,11,45,s*12,3,ink);
   pipe(ex,ey,ez+1.6*s,8,44,13*s,1.25,brass);
   box(ex,ey,ez,3.2,3.2,3.8,navy);
   box(ex-3.7,ey-1.25,ez+2.2*s,1.7,2.15,1.85,brass);box(ex-5.3,ey-1.3,ez+2.86*s,1.15,1.52,1.85,glint);
   box(11,45,s*12,2.7,3,3,ink)
  }
  form([[-21,39,hip,7,5],[-14,42-tuck,hip,10,7],[-8,47-2*tuck,waist,9.3,9],[-1,shoulders-1,chest,12,8],[6,shoulders,chest,10,6]],navy);
  for(const s of [-1,1]){
   pipe(-20,41,hip+5*s,-12,50-tuck,waist+s*6,2.1,red);
   pipe(-12,50-tuck,waist+6*s,-4,shoulders+6,chest+9*s,2.2,red);
   pipe(-17,42,hip+4*s,-8,54-3*tuck,waist+6*s,.86,brass);
   pipe(-2,shoulders+5,chest+9*s,2,shoulders-1,chest+11*s,2.4,pale);
   pipe(-4,shoulders+6,chest+8*s,3,shoulders+3,chest+10*s,1.7,red);
  }
  box(-20,40,hip,.85,.85,5,iron);
  // A vented, dark touring helmet with an amber stripe.
  const h=65-9*tuck, head=slide*24, f=5+6*tuck;
  pipe(-1,shoulders,chest,f,h-5,head,5.2,ink);
  form([[f-9,h,head,4,4],[f-7,h,head,7.7,8],[f,h,head,9,9.5],[f+6,h-1,head,7.7,8],[f+10,h-2,head,5,6]],navy,0,14);
  form([[f,h,head,9.2,3.6],[f+6,h-1,head,8.2,4.1],[f+11,h-2,head,4.7,3.4]],0x77b5c3);
  pipe(f-9,h-1,head-5,f-9,h-1,head+5,1.2,red);
  box(f-9,h-1,head,.55,.44,5,brass);
  for(const s of [-1,1]){
   pipe(f-9,h-1,head+4*s,f-5,h-2,head+s*8.6,1.25,red);
   pipe(f-5,h-2,head+s*8.6,f,h-2,head+s*9.3,1.05,brass);
   pipe(f+1,h+3,head+s*8,f+7,h+1,head+s*7,.7,0xb7e3ea);
  }
  pipe(f-8,h+3,head-5,f-2,h+8,head-3,1.14,alloy);pipe(f-8,h+3,head-3,f-2,h+8,head-.7,1.1,red);box(f-9,h+1,head,.55,.49,5,ink);
 }
 function raster(frame,bank,pitch){
  body(bank);
  const c=document.createElement('canvas');c.width=W;c.height=H;
  const h=c.getContext('2d'),img=h.createImageData(W,H),pix=img.data,d=new Float32Array(W*H);
  d.fill(-200);
  const a=frame*PI/48,C=cos(a),S=sin(a),pos=[];
  for(let j=0;j<V.length;j+=3){
   let X=V[j],Y=V[j+1],Z=V[j+2];
   const off=pitch>=0?-25:25;
   const aPitch=pitch*.36,u=X-off,v=Y-13;
   X=off+cos(aPitch)*u-sin(aPitch)*v;
   Y=13+sin(aPitch)*u+cos(aPitch)*v;
   const z=S*X-C*Z;
   pos.push([67+X*C+Z*S,114-Y-.21*S*(z+25),-z+.21*S*Y])
  }
  for(let i=0;i<faces.length;i+=4){
   const [x,y,z]=pos[faces[i]],[u,v,w]=pos[faces[i+1]],[p,q,t]=pos[faces[i+2]],col=faces[i+3];
   const xx=u-x,yy=v-y,px=p-x,py=q-y,det=xx*py-yy*px;
   if(!det)continue;
   const left=Math.ceil(Math.min(x,u,p)),right=Math.floor(Math.max(x,u,p)),top=Math.ceil(Math.min(y,v,q)),bottom=Math.floor(Math.max(y,v,q));
   for(let j=Math.max(top,0);j<=Math.min(H-1,bottom);j++)for(let k=Math.max(0,left);k<=Math.min(W-1,right);k++){
    const b=((k-x)*py-(j-y)*px)/det,c=((j-y)*xx-(k-x)*yy)/det;
    if(b<-.00001||c<-.00001||b+c>1.00001)continue;
    const depth=z+b*(w-z)+c*(t-z),idx=k+j*W;if(depth<d[idx])continue;
    d[idx]=depth;const off=idx*4;
    pix[off]=col>>16;pix[off+1]=col>>8&255;pix[off+2]=col&255;pix[off+3]=255
   }
  }
  for(let i=W+1;i<d.length-W-1;i++){
   const src=d[i],max=Math.max(d[i-1],d[i+1],d[i-W],d[i+W]),off=i*4;
   if(src===-200&&max>-200||max-src>14){
    pix[off]=26;pix[off+1]=18;pix[off+2]=30;pix[off+3]=255
   }
  }
  h.putImageData(img,0,0);
  return c
 }
 return (at,lean=0,pitch=0)=>{
  let side=at===24?r(lean*18):0, lift=side===0?r(pitch*4):0;
  let key=at+25*(side+18+37*(4+lift));
  return cache[key]||(cache[key]=raster(at,side/18,lift/4))
 }
})();
 const smooth=v=>{v=clamp(v,0,1);return v*v*(3-2*v)};
 const D=86,half=146;
 const roadColour=['#393847','#43424c','#4f4b52','#514d54'];
 const stageArt=[null,null,null],props=[];
 function surface(w,h){
  const a=document.createElement('canvas');a.width=w;a.height=h;return a
 }
 function scene(i){
  if(!stageArt[i]){
   const c=surface(384,216),ctx=c.getContext('2d',{alpha:false});
   ctx.imageSmoothingEnabled=false;paintRide(ctx,i);stageArt[i]=c
  }
  return stageArt[i]
 }
 function begin(){
  if(canvas===document.getElementById('view'))setup3D();
  scene(1);vfrPose(0);
  // One angular view at a time, before the next bend.
  let frame=1;
  function warm(){
   if(document.hidden)return;
   if(frame<=24){vfrPose(frame++);requestAnimationFrame(warm)}
   else if(!stageArt[2]){if(window.requestIdleCallback)requestIdleCallback(()=>scene(2),{timeout:8000});else setTimeout(()=>scene(2),300)}
  }
  requestAnimationFrame(warm)
 }
 function prop(kind){
  if(kind>=12&&kind<24)return scenery.prop(kind);
  if(props[kind])return props[kind];
  const c=surface(74,114),h=c.getContext('2d');
  function b(x,y,w,d,k){h.fillStyle=k;h.fillRect(r(x+37),r(113-y),w,d)}

  if(kind>=27&&kind<=35){
   const [route,city]=[['A 6','NÜRNBERG'],['A 9','MÜNCHEN'],['A 99','OST'],['A 8','SALZBURG'],
    ['A 93','KUFSTEIN'],['A 6','KOCHERTAL'],['A 6','HEILBRONN'],['A 81','STUTTGART'],['P','RAST']][kind-27];
   for(const x of [-21,18]){b(x,43,4,43,'#383346');b(x,42,2,41,'#aeafb0')}
   b(-37,82,74,45,'#1b243a');b(-36,81,72,43,'#fff5cf');b(-34,79,68,39,'#185382');
   b(-30,76,45,17,'#3078a7');
   h.font='bold 14px monospace';h.textAlign='center';h.fillStyle='#fffae5';h.fillText(route,30,50);
   h.font='bold 11px monospace';h.fillText(city,37,68);
   for(let i=0;i<5;i++)b(24-i,73-i,1+i*2,1,'#fff9de');
   b(23,69,3,7,'#fff9de')
  }else if(kind===36){
   b(-8,3,16,3,ink);b(-5,25,10,22,'#fff8df');
   for(let i=0;i<3;i++)for(let j=0;j<10;j++)b(j-5,25-i*7-j*.42,1,4,'#dd4f32');
   b(-3,30,6,5,'#ffb42c')
  }else if(kind<2){
   b(-4,74,9,74,'#462e2d');b(-3,74,3,73,'#946345');
   for(let j=0;j<68;j++){
    const u=j*1.32,w=r((j+3)*.35*(.56+.5*(j%15)/15));
    b(-w,105-u,w*2+1,3,'#173645');b(-w,105-u,w,2,'#315549');
    b(-w,105-u,3,2,w%3?'#698143':'#79a14d');
    if(j%2)b(w-3,105-u,4,1,'#214543')
   }
  }else if(kind===2){
   b(-3,79,6,79,'#503634');b(-2,77,2,75,'#90603a');
   for(let i=0;i<32;i++){
    const x=r(19*sin(i*7)),y=r(65+17*sin(i*13.4));
    for(let j=-11;j<12;j++){
     let w=r(Math.sqrt(121-j*j)*1.3);
     b(x-w,y+j,w*2+1,1,j<0?'#384135':j<5?'#64632d':'#87812b');
     if(j%3)b(x-w,y+j,2,2,j<0?'#76732c':'#d99d37')
    }
   }
  }else if(kind===3){
   // Layered limestone, grass on the ridge, shade along the base.
   for(let j=0;j<29;j++){
    const x=2*j-28,y=10+r(32*(1-Math.abs(x)/30)+4*sin(.6*j)+2*cos(j));
    b(x,y,2,y,j<13?'#c9865c':'#905447');
    b(x,y,2,4,'#eeb47a');b(x,y+3,2,3,j%3?'#798039':'#62682e');
    if(j%4===0)b(x,y-6,1,y-7,'#714346');
    for(let i=8;i<y-5;i+=10)b(x,i,2,2,'#ac674c')
   }
   b(-30,4,60,4,'#897039');
  }else if(kind===4){
   b(-2,24,4,24,'#312134');b(-1,23,2,22,'#bb7950');
   b(-12,63,26,42,'#392535');b(-10,61,22,38,'#ffecb4');b(-8,58,18,33,'#cb3c23');
   for(let i=-15;i<=15;i++)b(3-Math.abs(i)*.63,42+i,7,1,'#fffada')
  }else if(kind===5){
   b(-3,24,6,24,ink);b(-2,23,4,22,'#fff0cc');b(-2,20,4,8,ink);b(-1,19,2,5,'#ffb341')
  }else if(kind===6){
   b(-2,66,4,66,'#4e4253');b(-33,74,66,24,ink);b(-31,72,62,20,'#fff3c9');b(-29,70,58,16,'#226758');
   h.font='bold 11px monospace';h.fillStyle='#ffedcd';h.textAlign='center';h.fillText('BRENNER',37,55);
  }else if(kind===7||kind===8){
   const cold=kind===8;
   for(let j=0;j<35;j++){
    const x=r(34*sin(j*41+j*j*2)),y=2+Math.floor((sin(j*3)+1)*(8-Math.abs(x)*.16));
    b(x,y,2,Math.max(1,y-2),cold?'#67823d':'#7d6e28');
    b(x-1,y,2,2,cold?'#bdb845':'#d99a45');
    if(j%7===1)b(x-1,y+2,3,3,cold?(j%2?'#eeead0':'#ad96c6'):(j%2?'#f78739':'#fbce64'))
   }
  }else if(kind===9||kind===10){
   const cold=kind===10;
   b(-30,33,60,33,'#48333b');b(-27,32,28,30,cold?'#efd296':'#ffb878');
   b(1,32,26,30,cold?'#b68b65':'#c3845d');
   for(let i=0;i<20;i++){
    b(-33+i,31+i,38-2*i,1,cold?'#72514d':'#c6603b');
    if(i<15)b(-29+i,31+i,30-2*i,1,cold?'#dca361':'#ffc17b');
    b(4-i,31+i,30,1,cold?'#704345':'#bc512f');
    if(i%4===0)b(5-i,31+i,29,1,'#e2774a');
   }
   for(let x=-25;x<24;x+=12){
    b(x,26,8,9,'#64372f');b(x+2,25,4,7,'#f8c064');b(x+3,23,2,5,'#845854')
   }
   if(cold){b(-30,15,60,5,'#765033');b(-29,15,57,1,'#c0863f')}
   b(-20,12,8,11,'#6a352d');b(-19,11,5,9,'#ae6038');b(18,55,5,15,'#654957');
   b(17,57,7,3,'#3b3339');b(20,54,2,11,'#eeaa7c')
  }else if(kind===11){
   b(-28,15,56,15,'#594e52');
   for(let row=0;row<3;row++)for(let j=0;j<5;j++){
    b(-26+j*11,14-row*5,10,4,(row+j)%2?'#b09576':'#aa7e68')
   }
   b(-29,16,58,3,'#e9c687')
  }else if(kind===24){
   // Pete's garage has the same red shutter, chequerboard and yellow sign
   // when it is receding into the distance as it has on the grid.
   b(-36,47,72,47,'#382538');b(-34,43,68,43,'#de9257');
   b(-36,48,72,5,'#8e2c32');b(-35,48,70,2,'#ffb563');
   b(-31,32,41,32,'#852d32');b(-29,30,37,29,'#292035');
   for(let i=0;i<4;i++)b(-29,30-i*2,37,1,'#e24434');
   b(-23,17,13,13,'#782832');b(-23,17,13,2,'#ffb660');
   for(let i=0;i<3;i++)b(-21,13-i*3,9,1,'#c18662');
   b(14,32,17,32,'#7c3d3b');b(16,30,13,18,'#553c48');b(17,30,10,14,'#dc9d68');
   b(16,25,13,1,'#533844');b(21,30,2,18,'#533844');b(16,9,3,2,'#fac471');
   b(-24,46,48,13,'#312338');
   for(let i=0;i<8;i++)for(let j=0;j<2;j++)b((i<4?-36:12)+3*i,44-3*j,3,3,(i+j)%2?'#fcebb4':'#3e2d38');
   h.font='900 11px monospace';h.fillStyle='#ffcb55';h.textAlign='center';h.fillText('PETE’S',37,78);
  }else if(kind===25){
   // Motorway sign, white overpass on blue.
   b(-3,48,6,48,'#493f4a');b(-1,46,2,46,'#b8c5c6');
   b(-17,75,34,38,ink);b(-15,73,30,34,'#f8f6df');b(-14,72,28,32,'#176698');
   for(let j=0;j<24;j++)for(const side of [-1,1])b(-1+side*(4+j*.17),68-j,3,1,'#fffada');
   b(-11,62,22,3,'#fffada');b(-10,62,20,1,'#fffada');
  }else if(kind===26){
   b(-2,56,4,56,'#5e5664');b(-1,54,1,54,'#e7d4be');
   b(-16,55,32,31,'#334662');b(-14,53,28,27,'#f1e0a9');
   for(let i=0;i<19;i++)b(-10+i,33+i*.63,1,4+i*.63,'#7c413f');
   h.font='bold 10px monospace';h.fillStyle='#633031';h.textAlign='center';h.fillText('7%',33,75)
  }
  props[kind]=c;return c
 }
 function ramp(x,k){
  if(x<=-k)return 0;if(x>=k)return x;
  const u=(x+k)/(2*k);return k*(u*u+(Math.cos(2*PI*u)-1)/(2*PI*PI))
 }
 function heading(d){
  if(straightTest)return 0;
  let x=m.scenic?-.82*ramp(d-168,112):0;
  for(let i=0;i<bends.length;i++){
   const u=d-bends[i],w=radii[i];
   if(u<=-w)break;
   const strength=m.scenic?(i<3?1.04:1.28):(i%3===1?1.25:1.06);
   x+=(i%2?1:-1)*strength*ramp(u,w)
  }
  return x
 }
 let straight,YH,yr,pivot,scale,sy,cy,origin,angle,height,front,sceneIndex,tilt,span;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let cameraOffset=0,headX=0,headY=0;
 function location(z){
  // Keep the horizon on the tangent of the visible bend instead of
  // projecting the next several kilometres into the last pixel row.
  if(straight===1)return 0;
  const d=Math.min(810,z);
  return 1.6*(1-straight)*(heading(m.distance+d)-origin-d*angle)+cameraOffset*z/scale
 }
 function projector(chase,lens){
  sceneIndex=!straightTest&&m.distance>=entrance?2:1;
  const leaving=m.scenic&&chase&&lens==='chase';
  // Side elevation at Pete's. Rotate with the left bend, then get
  // completely behind the bike before any oncoming vehicle reaches it.
  front=leaving?smooth((m.distance-53)/187):chase?1:smooth((m.distance-115)/390);
  sy=sin(front*PI*.5);cy=cos(front*PI*.5);
  scale=262-(262-D)*front;
  span=106+(half-106)*front;
  yr=184+5*front;YH=96+front*(21+6*sin(m.distance*.0054)+2.25*sin(m.distance*.01));
  straight=straightTest?0:smooth((m.distance-entrance+245)/218)*
   (m.scenic?smooth((outlet+75-m.distance)/70):smooth((outlet+200-m.distance)/172));
  if(m.scenic){
   YH-=m.grade*116;
   if(m.cobbles&&!reduced.matches)YH+=m.cobbles*sin(m.distance*.37)*.87
  }
  YH=YH*(1-straight)+112*straight;
  height=yr-YH;
  origin=heading(m.distance);angle=(heading(m.distance+2)-origin)*.5;
  // Keep the road, ideal line, traffic and signs in a single perspective.
  // Moving the camera in its lane changes the foreground, not the horizon.
  const near=lens==='near',first=lens==='helmet'||lens==='cockpit';
  const motion=lens==='helmet'&&!reduced.matches?Math.min(m.v/50,1):0;
  const look=first&&!straightTest&&!reduced.matches?Math.min(m.v/50,1):0;
  const focus=m.scenic?clamp(m.focusGap||145,65,215):165;
  const aim=m.scenic&&Number.isFinite(m.focusLane)?clamp((m.focusLane-m.lateral)*.09,-7,7):0;
  const apex=clamp((heading(m.distance+focus)-origin-focus*angle)*.21+aim,-24,24);
  headX=r(motion*(m.tilt*6+sin(local*3.1)*1.5)+look*apex*(lens==='helmet'?1:.58));
  headY=r(motion*(sin(local*4.4)*1.5+sin(m.distance*.071)*.65));
  if(near||first){
   yr+=near?11:-20;
   YH+=near?-5:-14+headY+(!reduced.matches?m.pitch*7-m.nod*153:0);
   YH=Math.max(86,YH);height=yr-YH
  }
  cameraOffset=(first?.55:near?.25:0)*m.lateral*(1-straight);
  pivot=155+37*front-vfrMotion.lateral*.45*front-cameraOffset-headX;

  // One lens for the world mesh, paint, guide and moving objects. In
  // particular a pole always reaches the tyre plane at q=1. The rapid
  // expansion near this plane is what communicates speed on small screens.
  if(m.scenic&&front>.999&&m.distance>245&&!reduced.matches){
   // Straighten the view in the tunnel without zooming back to the
   // starting lens. The road, portals and lamps must expand together.
   const rate=smooth((m.v-25)/200),blend=smooth((m.distance-245)/120);
   const w=blend*(1-straight);
   const focal=(first?57:near?66:76)-(first?33:near?37:42)*rate;
   scale+=(focal-scale)*blend;
   // The chase mount follows damped fork pitch; leave the HUD level.
   if(!first)YH-=clamp(m.nod*(near?108:72),-4,4);
   const lookAhead=first?0:apex*(near?.9:.6);
   pivot-=lookAhead*w;
   const duck=motion*Math.abs(m.tilt);
   const buzz=rate*(.33*sin(local*64)+.25*sin(m.distance*.23));
   headY+=r(duck*5+buzz);
   YH+=w*((near?-7:-5)-rate*5+4*duck+2*buzz);
   yr-=w*((first?10:near?5:8)*rate+duck*10);
   YH=clamp(YH,86,yr-40);height=yr-YH;
  }
  tilt=front*vfrMotion.tilt*PI/3-(leaving?.09:.17)*sin(front*PI)
 }
 const panoramas=[];
 function panorama(i){
  if(!panoramas[i]){
   const c=surface(460,216),h=c.getContext('2d',{alpha:false,willReadFrequently:true});
   h.imageSmoothingEnabled=false;h.drawImage(scene(i),0,0,460,216);panoramas[i]=c
  }
  return panoramas[i]
 }
 function back(g){
  const drift=r((1-front)*(35-m.distance*.126)-front*(1-straight)*(angle*21+8*sin(m.distance*.0024)));
  const left=-38+clamp(drift,-38,38);
  const alpine=straightTest?0:m.scenic?smooth((m.distance-4390)/520):smooth((m.distance-4190)/240);
  if(alpine<1)g.drawImage(panorama(1),left,0);
  if(alpine>0){
   g.save();g.globalAlpha=alpine;g.drawImage(panorama(2),left,0);g.restore()
  }
  if(!straightTest)scenery.departure(g,m.scenic?mapStage(m.distance,m.stage,scenicStages,districts):m.distance,front,
   m.scenic&&!reduced.matches?local:0,m.scenic&&m.west);
  if(m.scenic&&front>.99){
   // Cooler light ahead of the rain. Keep the sky and skyline moving
   // together whether they are painted by the canvas or under Godot.
   const cold=smooth((m.distance-4380)/710);
   g.fillStyle='rgba(23,40,78,'+(.19*cold+.22*m.rain)+')';
   g.fillRect(0,0,384,216);
   if(m.west&&m.distance>3410&&m.distance<4580){
    g.save();
    g.globalAlpha=smooth((m.distance-3410)/220)*smooth((4580-m.distance)/75);
    const hills=['#a67b68','#797361','#495b51'];
    for(let i=0;i<3;i++)for(let x=0;x<384;x+=3){
     const y=r(YH-26+i*11+9*sin(x*.031+i*4+m.distance*.002)+3*sin(x*.11+i));
     g.fillStyle=hills[i];g.fillRect(x,y,3,180-y)
    }
    // Long parallel bridge deck with slender concrete supports visible
    // across the Kocher valley during the approach.
    for(let i=0;i<8;i++){
     const x=r(i*57-((m.distance-3410)*.14)%57),y=r(YH-19-x*.042);
     g.fillStyle='#6b5861';g.fillRect(x,y,9,65);
     g.fillStyle='#c3987a';g.fillRect(x,y,4,65);
     g.fillStyle='#47394c';g.fillRect(x,y-4,57,6);
     g.fillStyle='#eeac74';g.fillRect(x,y-5,57,2);
     g.fillStyle='#705864';g.fillRect(x,y-10,1,5)
    }
    g.restore()
   }
  }
 }
 let roadBuffer=null,roadBits;
 // Godot draws only the road in an isolated WebGL viewport. The same 384×216
 // pixel art, controls and simulation continue while the optional engine loads.
 let bankCanvas,bankCtx;
 let terrain=null,sky=null,pane=null,engine=null,seq=0,frameSeen=0,watch=0,fail,timeout,resize;
 const samples=new Float32Array(65);
 function setup3D(){
  const choice=document.getElementById('terrain'),label=document.getElementById('terrainLabel');
  if(!choice||!label)return;
  const lang=Reise.lang(),t=(de,en,zh)=>lang==='en'?en:lang==='zh'?zh:de;
  const note=state=>label.textContent='Godot 3D · '+state;
  function dispose(){
   clearInterval(watch);clearTimeout(timeout);resize?.disconnect();pane?.remove();
   sky=engine=pane=terrain=null;frameSeen=seq=0;
   delete canvas.dataset.engine
  }
  fail=()=>{
   dispose();choice.checked=false;
   note(t('Pixelansicht aktiv – erneut versuchen','Pixel view active – retry','像素视角 · 重试'));
   try{sessionStorage.removeItem('gb.godot')}catch{}
  };
  function apply(){
   dispose();
   try{sessionStorage.setItem('gb.godot',+choice.checked)}catch{}
   if(!choice.checked){note('10 MB');return}
   if(!window.DecompressionStream||!window.WebGL2RenderingContext||!window.WebAssembly)return fail();
   const probe=surface(1,1).getContext('webgl2');
   if(!probe)return fail();
   probe.getExtension('WEBGL_lose_context')?.loseContext();
   note(t('lädt …','loading …','加载中 …'));
   terrain=document.createElement('iframe');
   terrain.tabIndex=-1;terrain.setAttribute('aria-hidden','true');
   // Let the browser layer the two pixel canvases around WebGL. Reading
   // the WebGL framebuffer back into a 2D context stalls mobile GPUs.
   pane=document.createElement('div');
   pane.setAttribute('aria-hidden','true');
   pane.style.cssText='position:absolute;top:50%;left:50%;width:384px;height:216px;pointer-events:none;opacity:0;background:#101424;overflow:hidden;image-rendering:pixelated';
   terrain.style.cssText='position:absolute;inset:0;width:384px;height:216px;pointer-events:none;border:0;background:transparent';
   terrain.src='./motor3d/terrain.html';
   pane.append(terrain);canvas.before(pane);
   resize=new ResizeObserver(()=>{
    if(!pane)return;
    const fit=getComputedStyle(canvas).objectFit;
    const x=canvas.clientWidth/384,y=canvas.clientHeight/216;
    const scale=fit==='contain'?Math.min(x,y):fit==='cover'?Math.max(x,y):0;
    pane.style.transform='translate(-50%,-50%) scale('+(scale||x)+','+(scale||y)+')'
   });
   resize.observe(canvas);
   timeout=setTimeout(fail,40000);
   watch=setInterval(()=>{
    try{
     const w=terrain.contentWindow;
     if(w.terrainError)return fail();
     if(!w.terrainReady||engine)return;
     sky=w.document.getElementById('sky').getContext('2d',{alpha:false});
     sky.imageSmoothingEnabled=false;engine=w;
     clearTimeout(timeout);
     note(t('bereit · ab der Ausfahrt','ready · after the turn','已就绪 · 出弯后启用'));
    }catch{fail()}
   },250)
  }
  choice.onchange=apply;
  const q=new URLSearchParams(window.location.search);
  let saved=false;
  try{saved=sessionStorage.getItem('gb.godot')==='1'}catch{}
  choice.checked=q.has('godot')?q.get('godot')==='1':saved;
  if(choice.checked)apply()
 }
 function depthPass(){
  if(!engine||straightTest||front<.999||straight>.01||m.tunnel>0)return false;
  try{
   // Consume only an acknowledged, recent projection of this view. A
   // context loss, a restart or a stalled tab always returns to scanlines.
   const prev=engine.trackFrame,ack=engine.terrainFrame;
   const fresh=prev&&ack>0&&seq-ack<4&&Math.abs(prev.d-m.distance)<14&&
    Math.abs(prev.height-height)<5&&Math.abs(prev.pivot-pivot)<18;
   if(fresh){
    if(!reduced.matches)height+=engine.sag||0;
    frameSeen=ack
   }
   if(seq>frameSeen+180){fail();return false}
   for(let i=0;i<65;i++)samples[i]=location(i*16-64);
   engine.trackFrame={id:++seq,tick:m.elapsed,d:m.distance,scenic:+m.scenic,
    bridge:m.bridge,town:stages[1],motorway:stages[4],hills:stages[5],bore:entrance,rain:m.rain,
    height:yr-YH,horizon:YH,pivot,curve:samples,motion:!reduced.matches,
    focal:scale,west:!!(m.scenic&&m.west),dryLane:m.focusLane??65,wetness:m.wetness||0,
    nod:m.nod,travel:m.travel};
   return !!fresh
  }catch{fail();return false}
 }
 const nativeColour={};
 function field(){
  if(!roadBuffer){
   roadBuffer=g.createImageData(384,132);
   roadBits=new Uint32Array(roadBuffer.data.buffer)
  }
  function rect(x,y,w,h,hex){
   let pixel=nativeColour[hex];
   if(pixel===undefined){
    const sw=parseInt(hex.slice(1),16);
    pixel=nativeColour[hex]=(0xff000000|sw>>16|(sw&255)<<16|(sw&65280))>>>0
   }
   const a=Math.max(0,r(x)),b=Math.min(384,r(x)+r(w));
   if(a>=b)return;
   for(let j=0;j<h;j++){const row=(r(y)+j-84)*384;if(row>=0&&row<roadBits.length)roadBits.fill(pixel,row+a,row+b)}
  }
  const warm=['#a37b39','#9c773a','#c79643'],cool=['#7c9347','#779349','#a0a64f'];
  const base=r(152+(YH-151)*front);
  let stoneRow=-1;
  // The railing can still project on screen below the final ground row.
  const stage=straightTest?-1:m.scenic?m.stage:district(m.distance);
  const rows=stage===1||stage===4||stage===5?
    Math.ceil(216+16*(216-YH)/(height-16)):216;
  // Inverse projection, one strip for each row in the native 384×216 canvas.
  for(let y=base;y<rows;y++){
   const p=Math.max(.012,(y-YH)/height),z=scale*(1/p-1),world=m.distance+z;
   const bridge=straightTest?0:m.scenic?bridgeAt(world):+(world>=690&&world<990);
   const highway=!straightTest&&world>=stages[4]&&world<stages[5];
   const al=!straightTest&&(m.scenic?world>=stages[5]:m.distance>4280);
   const oldTown=!straightTest&&m.distance<stages[1]&&(front<.45||world<stages[1]);
   const grass=al?cool:warm,shoulder=al?'#847469':'#b07448',line=al?'#f9ecd4':'#ffdfae';
   const bore=!straightTest&&world>=entrance&&world<outlet&&m.distance>=entrance-350;
   const land=(Math.floor(world/(m.scenic?18:48))&1),edge=Math.max(1,r(p*6));
   let width=(p*(span-(m.scenic?36*bridge:0)))/Math.max(.00005,sy),center=pivot+p*z*cy/Math.max(.00005,sy);
   center+=front*front*location(z)*p;
   let start=r(center-width),end=r(center+width);

   if(y===base||start>0||end<384){
    // At the approach only the ground inside the opening changes colour.
    if(bridge>.48){
     rect(0,y,384,1,land?'#467e88':'#508b8b');
     const ripple=(y*149+y*y*7+r(local*8))%204;
     rect(ripple,y,27*p,1,'#91bbb0');rect(ripple+172,y,41*p,1,'#ffcb8c')
    }else rect(0,y,384,1,grass[y===base?2:land]);
   }
   if(m.scenic&&highway){
    // Separate deck for oncoming traffic. Trim its edges against the
    // horizon and retain the median even when the player is in lane 3.
    const left=center-488*p,right=center-196*p;
    if(m.west&&world>3950&&world<4570){
     rect(0,y,384,1,land?'#69877c':'#58746b');
     rect(end+9*p,y,18*p,1,land?'#688d95':'#7397a3')
    }
    rect(left,y,292*p,1,land?'#44444f':'#474855');
    rect(left,y,3*p,1,'#eee8c9');rect(right-3*p,y,3*p,1,'#eee8c9');
    rect(right,y,50*p,1,land?'#47483f':'#525446');
    if(world%18.45<6.15)for(const k of [-389,-295])
     rect(center+(k-2)*p,y,Math.max(1,p*4),1,'#eee8c9');
   }
   if(start>384||end<0)continue;
   if(start<-1500)start=-1500;if(end>1800)end=1800;
   const shade=bore?0:al?1:2;
   rect(start,y,end-start+1,1,roadColour[shade+(land&&front>.7?1:0)]);
   if(m.scenic&&!oldTown&&p>.12&&!bore){
    const t=Math.floor(world*1.7);
    for(const side of [-1,1]){
     rect(center+width*(side*.55-.19),y,width*.38,1,land?'#464450':'#474550');
     const rock=t*73%137/156;
     rect(center+width*side*rock,y,p*1.7,1,t%2?'#635965':'#383745')
    }
   }
   if(m.scenic&&m.rain>.01&&p>.1){
    const lane=clamp(m.focusLane??65,-110,110);
    rect(center-137*p,y,274*p,1,land?'#343e4f':'#364156');
    rect(center+(lane-24)*p,y,48*p,1,'#494c59');
    if(sin(world*3.1)>.45)rect(center+(-102+39*cos(world*.11))*p,y,58*p,1,'#495267')
   }
   if(oldTown&&(p>.15||front<.45)){
    // Stagger the paving stones by half a stone in alternate rows.
    const row=Math.floor(world/12),size=Math.max(7,r(20*p));
    const a=Math.max(0,start),b=Math.min(384,end+1);
    rect(a,y,b-a,1,row===stoneRow?((row&1)?'#7e6a60':'#8c7865'):'#594e59');
    if(row===stoneRow&&(quality||!(y&1))){
     const x0=front<.45?-r(m.distance)%size:r(center)%size;
     for(let x=x0+(row&1)*r(size/2);x<b;x+=size)if(x>a)rect(x,y,1,1,'#635862')
    }
    stoneRow=row
   }
   if(start>-24){
    rect(start-edge*3,y,edge*3,1,bore?'#635358':shoulder);rect(start,y,edge+1,1,bore?'#f4c888':line);
    rect(start+edge+1,y,edge*2,1,roadColour[0]);
    if(!bore&&(Math.floor(world/24)&1)&&start>5)rect(start-edge*2,y,edge*2,1,al?'#e98461':'#fcaa49')
   }
   if(end<410){
    rect(end,y,edge*3,1,bore?'#635358':shoulder);rect(end-edge,y,edge+1,1,bore?'#f4c888':line);
    rect(end-3*edge,y,edge*2,1,roadColour[0]);
    if(!bore&&(Math.floor(world/24)&1)&&end<379)rect(end,y,edge*2,1,al?'#e98461':'#fcaa49')
   }
   if((bridge>0||highway)&&p>.095){
    // Project the whole rail, including the stone parapet over the river.
    // Fill each narrow upright strip from back to front like the road.
    const stone=bridge>0,w=Math.max(4,r(p*6)),h=Math.max(2,r(16*p));
    const top=y-h,post=world%39<5,marker=metresAt(world,m.scenic,straightTest)%postInterval<1.15;
    for(let side=-1;side<=1;side+=2){
     const x=side<0?start-edge*3-w:end+edge*3;
     if(x<=-w||x>=384)continue;
     rect(x,top,w,stone||post?h:r(h*.5),stone?post?'#694c47':land?'#926652':'#ac8161':'#514c5f');
     rect(x,top,w,Math.max(1,r(h*.36)),stone?'#77524c':'#a7a5a1');
     rect(x,top,w,Math.max(1,r(2*p)),stone?'#f8cb8b':'#f6ead3');
     if(marker)rect(x,top+1,w,Math.max(1,r(4*p)),'#f7683d')
    }
   }
   // The center line follows the same projection as the road edges.
   if(highway&&m.scenic){
    // Six metre dashes and twelve metre gaps, in scenic station units.
    if(world%18.45<6.15)for(const k of [-47,47])
     rect(center+(k-2)*p,y,Math.max(1,p*4),1,world%18.45<.84?'#ffcd72':'#f3eddb')
   }else if(highway&&!m.scenic){
    if((Math.floor(world/36)&1)===1)for(let k=-1;k<=1;k+=2)
     rect(center+k*width/3-p*2,y,Math.max(1,p*4),1,'#fff2d6')
   }else if(!oldTown&&sy>.2){
    if((bridge>.2||(m.scenic?(m.distance+z/sy)%13.325<4.1:(Math.floor((m.distance+z/sy)/28)&1)===1))&&center>-20&&center<397)
     rect(center-1.6*p/sy,y,Math.max(1,3.2*p/sy),1,highway?'#fff7e2':'#f8deb4')
   }
  }
  if(sy<=.2&&stage!==0){
   for(let i=-5;i<7;i++){
    const pos=i*86-(m.distance%86),z=pos*sy,d=scale/(scale+z);
    const x0=pivot+pos*cy*d,y0=YH+height*d;
    for(let j=0;j<8;j++)rect(x0+j*5*d,y0-j*.16*sy*height/7,6*d,2,'#ffe5b7')
   }
  }
  g.putImageData(roadBuffer,0,84,0,base-84,384,216-base)
 }
 // One depth list per side of the tunnel. Scenery beyond its exit
 // appears through the opening, never in front of the portal.
 function postVisible(at){
  if(straightTest)return true;
  return at>=stages[1]&&(at<entrance||at>=outlet)&&
    (m.scenic?!bridgeAt(at):at<690||at>990)
 }
 const verges=[];
 function verge(){
  const groups=[[],[]];
  function add(at,kind,side,offset,reach=760,size=1,flip=false){
   if(!straightTest&&at>=entrance&&at<outlet)return;
   if(m.scenic&&side<0&&at>=stages[4]&&at<stages[5]&&kind!==5)offset+=344;
   if(kind===14||kind===15){
    const seed=Math.floor(at/58);
    if(side<0&&at>2060&&at<2370)return;
    if(seed%4===0||seed%7===1)return;
    size=1.13+(seed*13%9)*.13;
    offset=69+seed*71%80;
   }
   groups[+(!straightTest&&at>=outlet)].push({at,kind,side,offset,reach,size,flip})
  }
  if(!straightTest)for(const cold of [false,true])scenery.populate((at,kind,...opts)=>{
   const d=m.scenic?mapStage(at,district(at),districts,scenicStages):at;
   if(m.scenic&&kind===18)return;
   add(d,m.scenic&&kind===12?24:kind,...opts)
  },cold);
  // Pair the reflectors at a fixed metre station. Keep the same grid
  // through the town/bridge/tunnel, even when the poles are hidden.
  const length=straightTest?6200:2*leg;
  for(let n=1;n*postInterval<=metresAt(length,m.scenic,straightTest);n++){
   const at=stationAt(n*postInterval,m.scenic,straightTest);
   if(!postVisible(at))continue;
   for(const side of [-1,1])add(at,5,side,10,530,1.12)
  }
  if(m.scenic){
   for(let j=77;j<160;j++){
    const at=j*19;
    for(const side of [-1,1]){
     if((j+2*side)%4===0)add(at,7,side,31,335,1.28);
     if((j+3*side)%8===1)add(at,2,side,118+13*(j%7),590,(j%4)*.37+1.12);
     if((j+side)%7===2)add(at,0,side,221,625,1.5+sin(j)*.53)
    }
   }
   for(let i=0;i<180;i++){
    const at=i*41,side=i%2?-1:1,alpine=at>=stages[5];
    // Keep the workshop and Thann sign clear of foreground trees.
    if(at<stages[1]+100||bridgeAt(at)>0)continue;
    if(at>=stages[4]&&!alpine){
     if(m.west)continue;
     if(i%6===0)add(at,2,side,118,680,1.5);
     continue
    }
    add(at,alpine?8:7,-side,46+i*31%76,495);
    if(at>=stages[2]&&at<stages[3]){
     if(i%3===0)add(at,3,side,85,720,1.6)
    }else if(i%3===0)add(at,alpine?0:2,side,69+i*11%77,780,1.42);

    if(at>=outlet&&i%3!==0)add(at,11,-side,44)
   }
   for(let i=0;i<6;i++)for(let d=-93;d<100;d+=62){
    const dir=i%2?1:-1;
    add(bends[i]+d,4,-dir,33,870,1,dir<0)
   }
   // The west option has its own approach, motorway works and viaduct.
   const boards=m.west?[[3750,27],[3910,32],[4430,33],[4610,34]]:
     [[3710,27],[3880,28],[4050,29],[4280,30],[4500,31]];
   for(const [d,kind] of boards)add(d,kind,1,47,650,1.34);
   add(4150,35,1,34,410,1.13);
   if(m.west)for(let k=0;k<8;k++)add(4460+15*k,36,1,-9,325,.95);
   add(stages[4],25,-1,42,780,1.3);
   add(stages[5],26,1,36,740,1.45)
  }else{
   const end=straightTest?7100:2*leg;
   function roadside(at,kind,...opts){
    if(!straightTest&&kind!==4){
     const zone=district(at);
     if(at<stages[1]+100||zone===4||at>=690&&at<=990)return;
     if((zone===2||zone===5)&&kind!==5)return;
     if(zone===3&&kind!==5&&kind!==7)return
    }
    add(at,kind,...opts)
   }
   for(let k=0;k*23<end;k++){
    const d=k*23,cold=!straightTest&&d>=outlet;
    for(const side of [-1,1]){
     if(k%3!==0)roadside(d,cold?8:7,side,38+(k*37+side*23+70)%68,495);
     if((k+4*side)%17===0)roadside(d,cold?10:9,side,220,780,2);
     if(k>59&&k<85&&side===1||cold&&side===-1)roadside(d,11,side,24,495)
    }
   }
   for(let k=0;k*39<end;k++){
    const at=k*39,cold=!straightTest&&at>=outlet;
    let tree=k%3===0?(cold?0:k%5?2:3):5,dir=0;
    for(let n=0;n<bends.length;n++)if(Math.abs(bends[n]-at)<110)dir=n%2?1:-1;
    if(!straightTest&&dir&&k%2===0)roadside(at,4,-dir,34,880,1,dir<0);
    else if(tree!==5)roadside(at,tree,k%2?-1:1,38,880)
   }
  }
  for(const list of groups)list.sort((a,b)=>b.at-a.at);
  return groups
 }
 // VFR 2.2: stationary, metre-spaced verge details. Both compositors
 // use this projection, so foreground flow stays attached to the road
 // even on Godot, curved approaches and after a fallback to scanlines.
 function nearVerge(){
  if(!m.scenic||front<.999||m.distance>=entrance&&m.distance<outlet)return;
  const spacing=6.25,metres=metresAt(m.distance,true,straightTest);
  // Fixed workload: at most 25 stations, no time-based particles.
  // Lower detail and reduced motion retain the near reference band.
  const stride=quality===0||reduced.matches?2:1;
  const end=Math.floor((metres+140)/spacing/stride)*stride;
  const start=Math.floor((metres-10)/spacing/stride)*stride;
  for(let n=end;n>=start;n-=stride){
   const at=stationAt(n*spacing,true,straightTest),z=at-m.distance;
   if(at<stages[1]||!postVisible(at))continue;
   if(!straightTest&&m.west&&at>3950&&at<4570)continue;
   const motorway=!straightTest&&at>=stages[4]&&at<stages[5];
   const alpine=!straightTest&&at>=stages[5];
   // Short, contrasted gravel edge and a second staggered grass band.
   // The latter is wider and nearer to the peripheral field of vision.
   for(const side of [-1,1]){
    for(let band=1;band>=0;band--){
     if(band&&(stride>1||n%2))continue;
     const offset=band?(motorway&&side<0?43:62+(n%3)*7):23;
     const point=project(z,side*(half+offset));
     if(!point||point.q<.22||point.y>218||point.x< -24||point.x>408)continue;
     const {x,y,q}=point,w=Math.max(2,r(q*(band?21:15))),h=Math.max(1,r(q*(band?6:3)));
     // Small silhouettes, not luminous floating particles; the near
     // band remains visible in dry daylight and at the lowest setting.
     rect(x-w*.5,y-h,w,h,band?(alpine?'#415940':'#726037'):'#786954');
     rect(x-w*.5,y-h,w*.7,Math.max(1,r(q*1.6)),band?(alpine?'#91a45b':'#b09a50'):'#d6b568');
     if(band)rect(x+w*.16,y-h*1.6,Math.max(1,r(q*2)),h,alpine?'#738b4b':'#9a8041')
    }
   }
  }
 }
 function objects(cold){
  if(front<=.74)return;
  const pos=m.distance,fade=g.globalAlpha*smooth((front-.74)/.26);
  const index=straightTest?2:m.scenic?m.west?3:1:0;
  const items=(verges[index]||(verges[index]=verge()))[+cold];
  let lo=0,hi=items.length;
  while(lo<hi){
   const i=(lo+hi)>>1;
   if(items[i].at>pos+880)lo=i+1;else hi=i
  }
  g.save();
  for(let i=lo;i<items.length;i++){
   const a=items[i],z=a.at-pos;
   if(z>a.reach)continue;
   if(quality<2&&(a.kind===7||a.kind===8)&&(quality===0||i%2))continue;
   if(quality===0&&z>500&&a.kind!==4&&a.kind!==6)continue;
   if(z < -Math.min(55,.70*scale))break;
   const q=scale/(scale+z),y=r(YH+height*q);
   const x=r(pivot+q*((z*cy+a.side*(span+a.offset))/sy+front*front*location(z)));
   const w=Math.max(2,r(q*74*a.size*(a.kind===11?1.25:1)));
   if(x+w*.5<0||x-w*.5>384)continue;
   const h=Math.max(4,r(q*114*a.size));
   if(y>219&&(a.kind===7||a.kind===8||a.kind===11)&&y-h*.18>217)continue;
   g.globalAlpha=fade*smooth((a.reach-z)/175);
   if(a.kind<5||a.kind===6)rect(x-w*.4,y-1,w*.8,3*q,'#2c274a4d');
   if(a.flip){g.save();g.translate(x,y);g.scale(-1,1);g.drawImage(prop(a.kind),-r(w/2),-h,w,h);g.restore()}
   else g.drawImage(prop(a.kind),x-r(w/2),y-h,w,h)
  }
  g.restore()
 }
 // Entry and exit are two fixed planes in the road's perspective. The horizon,
 // lane paint and lamps share the same running coordinate across the biome seam.
 let rockPortal;
 function masonry(){
  if(rockPortal)return rockPortal;
  rockPortal=surface(768,218);
  const g=rockPortal.getContext('2d'),height=77,innerRadius=184,roof=137,p=1,x=0,y=0;
  g.setTransform(2/3,0,0,2/3,384,166);
  const rect=(u,v,w,h,c)=>{g.fillStyle=c;g.fillRect(u,v,w,h)};
  const stroke=(c,b)=>{g.strokeStyle=c;g.lineWidth=b;g.stroke()};
  const fill=c=>{g.fillStyle=c;g.fill()};
  function arch(p,radius=innerRadius,depth=roof){
   const w=radius*p,h=depth*p;
   g.moveTo(x-w,y+height*p);g.lineTo(x-w,y);
   g.ellipse(x,y,w,h,0,PI,2*PI);
   g.lineTo(x+w,y+height*p)
  }
  g.save();g.beginPath();g.rect(-576,-249,1152,327);arch(p);g.closePath();g.clip('evenodd');
  g.save();
  g.beginPath();g.moveTo(-575,height);g.lineTo(-505,height-69);g.lineTo(-394,height-84);
  g.lineTo(-355,-97);g.lineTo(-265,-132);g.lineTo(-218,-187);g.lineTo(-136,-204);
  g.lineTo(-77,-249);g.lineTo(68,-237);g.lineTo(121,-190);g.lineTo(233,-172);
  g.lineTo(269,-118);g.lineTo(402,-68);g.lineTo(489,height-65);g.lineTo(565,height);
  g.closePath();fill('#6e4d44');g.clip();
  for(let j=0;j<39;j++){
   const u=j*29-560,f=Math.abs(u),l=-243+f*.42+21*sin(j*6.5);
   rect(u,l,32,325,j%3===0?'#97624a':j%3===1?'#795345':'#84523f');
   rect(u,l,33,38,'#5e6738');rect(u,l+37,8,198,j%4===0?'#60423e':'#c78355');
   rect(u,l+82+57*sin(j),24,6,'#5c4044')
  }
  for(let j=-2;j<4;j++)rect(-561,height-11-28*j,1121,5,'#4e40454d');
  g.restore();
  g.save();g.beginPath();arch(p,237,182);g.closePath();fill('#c39169');g.clip();
  for(let j=0;j<15;j++){
   const y0=y+(height-j*19)*p;
   rect(x-240*p,y0-18*p,480*p,Math.max(1,17*p),j%2?'#90695b':'#9e7561');
   for(let i=-5;i<5;i++)rect(x+(i*53+j%2*26)*p,y0-18*p,Math.max(1,p*2),19*p,'#60474b')
  }
  g.restore();
  g.beginPath();arch(p,223,171);stroke('#e5b981',6*p);
  g.beginPath();arch(p,195,148);stroke('#5a4147',23*p);
  g.beginPath();arch(p,204,154);stroke('#c57a53',5*p);
  rect(x-15*p,y-170*p,30*p,28*p,'#f3d9a0');g.restore();
  return rockPortal
 }
 function tunnel(){
  const t=m.distance;
  // Cull planes behind the bike before their projection exceeds the
  // 3.2x opening or crosses the eye (especially the short helmet lens).
  const backLimit=scale*(1-1/3.2);
  if(t<entrance-498||t>=outlet+Math.min(45,backLimit))return;
  const innerRadius=184,roof=137;
  const near=Math.min(3.2,scale/Math.max(1,scale+entrance-t));
  const far=scale/(scale+outlet-t);
  const x=pivot,y=YH;
  const stroke=(c,b)=>{g.strokeStyle=c;g.lineWidth=b;g.stroke()};
  const fill=c=>{g.fillStyle=c;g.fill()};
  function arch(p,radius=innerRadius,depth=roof){
   const w=radius*p,h=depth*p;
   g.moveTo(x-w,y+height*p);g.lineTo(x-w,y);
   g.ellipse(x,y,w,h,0,PI,2*PI);
   g.lineTo(x+w,y+height*p)
  }
  function beam(a,b,c,d,sw){
   g.beginPath();g.moveTo(x+a*near,y+b*near);g.lineTo(x+c*near,y+d*near);
   g.lineTo(x+c*far,y+d*far);g.lineTo(x+a*far,y+b*far);g.closePath();fill(sw)
  }
  g.save();g.globalAlpha=smooth((t-entrance+360)/155);
  // Static masonry and hillside share one cached transparent texture.
  if(t<entrance+44){
   const p=near;
   g.drawImage(masonry(),r(x-576*p),r(y-249*p),r(1152*p),r((249+height)*p))
  }
  // The Alps are already visible through the far opening before the clock
  // passes from one region to the next. Keep road and scenery disjoint.
  if(sceneIndex===1){
   g.save();g.beginPath();arch(far);g.closePath();g.clip();
   g.save();g.beginPath();g.rect(0,0,384,y+1);g.clip();g.drawImage(panorama(2),-38,0);g.restore();
   objects(true);g.restore()
  }
  g.save();
  g.beginPath();arch(near);g.lineTo(x+innerRadius*far,y+height*far);
  g.lineTo(x+innerRadius*far,y);g.ellipse(x,y,innerRadius*far,roof*far,0,0,PI,true);
  g.lineTo(x-innerRadius*far,y+height*far);g.closePath();fill('#222335');
  // Perspective ribs, ceiling, lower service walkway and safety rails.

  for(const s of [-1,1]){
   beam(s*184,4,s*184,height,'#414052');
   beam(s*184,15,s*184,20,'#95796e');
   beam(s*184,22,s*184,36,'#51454e');
   beam(s*184,39,s*184,43,'#e3a15b');
   beam(s*184,50,s*184,73,'#312e42');
   beam(s*152,height,s*185,height,'#625460');
   beam(s*160,height,s*163,height,'#a98877')
  }
  for(let i=0;i*32<outlet-entrance;i++){
   const distance=entrance+10+i*32-t;
   if(distance< -Math.min(35,backLimit)||distance>outlet-t)continue;
   const p=scale/(scale+distance);
   g.beginPath();arch(p);stroke('#151724',Math.max(1,p*5));
   if(i%2===0){g.beginPath();arch(p*1.04);stroke('#524456',Math.max(1,p*4))}
   for(const s of [-1,1]){
    const a=x+s*154*p,b=y-72*p;
    rect(a-16*p,b-8*p,32*p,16*p,'#f1984336');
    rect(a-11*p,b-5*p,22*p,11*p,'#f3945266');
    rect(a-8*p,b-2*p,Math.max(2,16*p),Math.max(1,5*p),'#fff3b1');
    rect(x+s*182*p-2*p,y+19*p,5*p,20*p,'#ffc169')
   }
  }
  g.restore();
  g.beginPath();arch(far);stroke('#151722',Math.max(1,far*7));
  g.beginPath();arch(far*1.025);stroke('#c5a572',Math.max(1,far*3));
  g.restore()
 }
 function project(gap,lane){
  if(front<.84||gap < -Math.min(44,.55*scale))return null;
  const q=scale/(scale+gap),x=pivot+q*(lane+front*front*location(gap)),y=YH+height*q;
  return {x,y,q}
 }
 const ghostViews=[];
 function ghostBike(rider){
  const i=Math.min(vfrMotion.elapsed,rider.finish);
  const gap=rider.path[i]-m.distance;
  if(gap>450||gap< -80)return;
  const lane=rider.line[i],z=gap*sy-lane*cy;
  if(z< -scale*.34)return;
  const q=scale/(scale+z),y=r(YH+height*q);
  const x=r(pivot+q*(gap*cy+lane*sy+front*front*location(z)));
  if(x< -75||x>460||y>222)return;
  const frame=r(front*24);
  if(!ghostViews[frame]){
   const src=vfrPose(frame),c=surface(src.width,src.height),h=c.getContext('2d');
   h.drawImage(src,0,0);
   h.globalCompositeOperation='source-atop';h.fillStyle='#69efedab';
   h.fillRect(0,0,c.width,c.height);h.fillStyle='#cfffff80';
   for(let j=0;j<c.height;j+=4)h.fillRect(0,j,c.width,1);
   ghostViews[frame]=c
  }
  const opacity=smooth((450-gap)/190)*smooth((221-y)/23)*smooth((gap+80)/65);
  const separation=Math.hypot(x-pivot-vfrMotion.lateral*front,y-yr);
  const factor=q*(1.09-.22*front);
  g.save();g.translate(x,y);
  g.globalAlpha=opacity;g.fillStyle='#143738';
  const arrow=-r(96*factor)-5;
  for(let j=0;j<7;j++)g.fillRect(j-7,arrow+j-1,14-2*j,2);
  g.fillStyle='#9dfff3';
  for(let j=0;j<5;j++)g.fillRect(j-5,arrow+j,10-2*j,1);
  g.globalAlpha=opacity*(.18+.59*smooth(separation/32));
  g.rotate(front*rider.tilt[i]*PI/3-.17*sin(front*PI));
  g.scale(factor,factor);g.drawImage(ghostViews[frame],-67,-114);
  g.restore()
 }

 // A narrow line through the safe corridor leaves room for both lanes of
 // traffic. Shift slightly outside on entry, then towards the apex.
 const ideal=document.getElementById('ideal');
 let brakeLabel='',urgent=false;
 function coach(training){
  if(front<.92)return;
  const n=m.curve;
  const apex=n<6?bends[n]-m.distance:Infinity;
  const radius=radii[n]||1;
  const side=n%2?1:-1;
  const target=Math.max(0,m.limit)/3.6,speed=m.v/3.6;
  const decel=8.5*(1-.2*m.rain);
  const units=2.5*m.compression;
  const entry=apex-radius*.62;
  const brake=entry-units*(Math.max(0,speed*speed-target*target)/(2*decel)+.4*speed);
  const slow=training&&m.v>m.limit+3&&apex>0&&brake<165;
  if(m.scenic&&m.drawLine){
   if(ideal?.checked)m.drawLine(g,project);
   return
  }
  if(ideal?.checked){
   for(let z=476-m.distance%28;z>7;z-=28){
    if(m.distance+z>2*leg)continue;
    const d=Math.abs(z-apex)/radius;
    const lane=4+side*(d<1?9-16*smooth(d):-7*(1-smooth(d-1)));
    const p=project(z,lane);
    if(!p)continue;
    const w=Math.max(2,r(8*p.q)),h=Math.max(1,r(w*.38));
    const stopping=slow&&z>=brake&&z<apex;
    rect(p.x-w-1,p.y-1,w*2+2,h+2,'#14283d');
    rect(p.x-w,p.y,w*2,h,stopping?'#ff7858':'#69ffe3')
   }
  }
  if(slow){
   // The red line is the last safe braking position, shown independently
   // of the optional line. Clamp it in view if the rider has passed it.
   const p=project(Math.max(8,brake),0);
   if(p){
    for(let i=-6;i<6;i++)rect(p.x+i*19*p.q,p.y,15*p.q,Math.max(2,4*p.q),'#ff7848')
   }
   urgent=brake<4;
   brakeLabel=urgent?(document.documentElement.lang==='de'?'BREMSEN':document.documentElement.lang==='en'?'BRAKE':'刹车'):Math.ceil(brake/units)+' m';

  }
 }
 // Original 384-pixel instrument panel. Paint the engraved scales, metal,
 // fairing and fasteners once. The two mechanical needles sample live state.
 const digits=[
  '75557','26227','71747','71717','55711','74717','74757','71111','75757','75717'
 ];
 function pixelLine(ctx,x,y,toX,toY,col,size=1){
  const n=Math.max(1,Math.ceil(Math.hypot(toX-x,toY-y)));
  ctx.fillStyle=col;
  for(let i=0;i<=n;i++)ctx.fillRect(r(x+(toX-x)*i/n),r(y+(toY-y)*i/n),size,size)
 }
 function disc(ctx,x,y,rad,col){
  ctx.fillStyle=col;
  for(let i=-rad;i<=rad;i++){
   const w=Math.floor(Math.sqrt(rad*rad-i*i));ctx.fillRect(x-w,y+i,2*w+1,1)
  }
 }
 function figure(ctx,value,x,y,col){
  const s=String(value);ctx.fillStyle=col;
  for(let i=0;i<s.length;i++){
   const glyph=s[i]==='N'?'57555':digits[+s[i]];
   for(let j=0;j<5;j++)for(let k=0;k<3;k++){
    if(glyph[j]&(4>>k))ctx.fillRect(x-2*s.length+1+i*4+k,y-2+j,1,1)
   }
  }
 }
 const dialAngle=t=>PI*(.755+1.49*clamp(t,0,1));
 let dashboard;
 function fairing(){
  if(dashboard)return dashboard;
  const panel=surface(432,124),ctx=panel.getContext('2d');
  ctx.translate(24,-128);
  const blk='#111622',rubber='#263043',steel='#677589',ivory='#fff3d4';
  function bar(x,y,w,h,col){ctx.fillStyle=col;ctx.fillRect(x,y,w,h)}
  function pair(x,y,w,h,col){bar(x,y,w,h,col);bar(384-x-w,y,w,h,col)}
  bar(-24,196,432,60,blk);
  for(let i=0;i<38;i++){
   const x=i*4-24,y=r(143+Math.sqrt(i)*6+i*.54);
   pair(x,y,4,73,blk);pair(x,y+3,4,52,'#802332');pair(x,y+4,4,32,'#d72c31');
   pair(x,y+6,4,3,'#ff8154');pair(x,y+14,4,7,'#ad2431');
   pair(x,y+30,4,4,'#ff5938');pair(x,y+35,4,5,'#402334')
  }
  pair(37,192,60,5,blk);pair(45,193,44,2,steel);
  pair(56,178,23,19,blk);pair(59,179,17,7,steel);pair(60,179,14,2,'#cad7ce');
  pair(37,198,62,20,blk);pair(40,200,40,4,rubber);
  for(let j=0;j<5;j++)pair(43+j*7,199,3,14,rubber);
  for(let j=0;j<16;j++){
   const x=83+j*3,y=186-j*3;
   pair(x,y,3,72,blk);pair(x,y+2,3,3,steel);pair(x,y+5,3,12,rubber)
  }
  bar(129,137,126,79,blk);bar(135,134,114,11,steel);bar(138,135,108,10,rubber);
  bar(167,142,50,62,rubber);bar(184,147,16,46,blk);bar(186,150,12,39,'#050d18');
  for(const x of [147,237]){
   const tach=x>192;
   disc(ctx,x,173,39,blk);disc(ctx,x,172,37,steel);disc(ctx,x,171,36,'#a8b7b9');
   disc(ctx,x,172,35,blk);disc(ctx,x,172,32,'#202938');
   disc(ctx,x,172,25,'#182130');
   for(let i=0;i<=48;i++){
    const a=dialAngle(i/48),major=i%8===0;
    const dx=cos(a),dy=sin(a),radius=major?25:i%2?30:28;
    const color=tach&&i>=42?'#ff6349':major?ivory:'#afcbc8';
    pixelLine(ctx,x+dx*radius,172+dy*radius,x+dx*31,172+dy*31,color,major?2:1);
    if(major)figure(ctx,i*(tach?.25:5),x+r(dx*20),172+r(dy*20),color)
   }
   ctx.textAlign='center';ctx.fillStyle=ivory;ctx.font='bold 7px monospace';
   ctx.fillText(tach?'×1000':'km/h',x,197);
   bar(x-10,200,20,1,tach?'#ff6553':'#70d9bf');
   for(const [rad,c] of [[11,blk],[9,steel],[7,'#a9b5b6'],[5,rubber],[3,'#6f7a83']])disc(ctx,x+(tach?54:-54),201,rad,c)
  }
  return dashboard=panel
 }
 function needle(ctx,x,value){
  const a=dialAngle(value),dx=cos(a),dy=sin(a);
  pixelLine(ctx,x-6*dx,172-6*dy,x+27*dx,172+27*dy,'#ff442d',2);
  pixelLine(ctx,x+4*dx,172+4*dy,x+27*dx,172+27*dy,'#ffbe72');
  ctx.fillStyle='#080e18';ctx.fillRect(x-3,169,7,7);
  ctx.fillStyle='#a5afc0';ctx.fillRect(x-2,170,5,5);
  ctx.fillStyle='#343849';ctx.fillRect(x-1,171,3,3)
 }
 function cockpit(helmet){
  g.save();
  g.translate(192+headX,172+headY+(helmet?19:0));
  if(!reduced.matches)g.rotate(m.tilt*(m.scenic?(helmet?.46:.18):(helmet?.185:.105)));
  if(helmet)g.scale(.79,.79);
  g.translate(-192,-172);
  if(m.scenic){
   // The visor survey is wider than the instrument atlas. Extend the
   // fairing cheeks beneath both visor edges even with full head roll.
   for(const x of [-154,406]){
    rect(x,143,132,180,'#111622');rect(x,146,132,21,'#ad2431');
    rect(x,148,132,5,'#e34032');rect(x,149,132,2,'#ff8154')
   }
   rect(-24,251,432,80,'#111622')
  }
  g.drawImage(fairing(),-24,128);
  needle(g,147,m.v/240);needle(g,237,m.rpm/12000);
  rect(188,152,8,4,m.rpm>=10400?'#ff3e24':'#65242b');
  rect(188,159,8,3,m.neutral?'#5cffa5':'#234c46');
  rect(187,167,10,12,m.neutral?'#76fbd2':'#ffc566');
  figure(g,m.neutral?'N':m.gear,192,173,'#131822');
  rect(188,183,8,3,m.pedal<-.15?'#ff6048':'#473030');
  g.restore();
  if(helmet){
   for(let i=0;i<12;i++){
    const x=i*16,b=r(7+30*(1-i/12)**4);
    for(const side of [x,368-x]){
     rect(side,0,16,b,'#101424');rect(side,b,16,2,'#56737d');
     rect(side,216-b,16,b,'#0e1221');rect(side,215-b,16,1,'#494459')
    }
   }
   for(const x of [0,377]){
    rect(x,29,7,165,'#101525');rect(x+3,58,1,95,'#495761')
   }
  }
 }

 // The mirror follows the same road tangent and signed gaps as the forward
 // projection. Passing traffic shows the opposite side of each vehicle.
 let rearCanvas;
 function rearView(inset){
  if(inset&&!rearCanvas)rearCanvas=surface(384,216);
  const ctx=inset?rearCanvas.getContext('2d'):g;
  ctx.imageSmoothingEnabled=false;
  const horizon=99,depth=94,width=121,zScale=m.scenic&&!reduced.matches?73-32*smooth(m.v/225):90;
  const center=(z,q)=>192+q*(location(-Math.min(z,810))+cameraOffset*Math.min(z,810)/scale-.78*m.lateral);
  const projection=(z,lane)=>{
   const q=zScale/(zScale+z);
   return {x:center(z,q)+q*lane*.78,y:horizon+depth*q,q:q*.78}
  };
  ctx.save();ctx.translate(384,0);ctx.scale(-1,1);
  ctx.drawImage(panorama(sceneIndex),-38+clamp(r(angle*21),-38,38),0);ctx.restore();
  const cave=!straightTest&&m.distance>=entrance&&m.distance<outlet;
  if(cave){
   ctx.fillStyle='#201f32';ctx.fillRect(0,0,384,216);
   for(let k=0;k<11;k++){
    const z=k*32+m.distance%32,q=zScale/(zScale+z),c=center(z,q);
    for(const side of [-1,1]){
     ctx.fillStyle='#ffd38c';ctx.fillRect(r(c+side*q*154),r(horizon-q*71),r(15*q),r(6*q));
     ctx.fillStyle='#9f6950';ctx.fillRect(r(c+side*q*157),r(horizon+q*50),r(13*q),r(10*q))
    }
   }
  }
  const increment=inset?3:2;
  for(let y=horizon;y<216;y+=increment){
   const q=Math.max(.02,(y-horizon)/depth),z=zScale*(1/q-1),c=center(z,q),span=r(q*width);
   const stripe=Math.floor((m.distance-z)/32)&1;
   ctx.fillStyle=cave?'#343246':sceneIndex===2?(stripe?'#7a8b4c':'#819650'):(stripe?'#a97a47':'#b2864d');
   ctx.fillRect(0,y,384,increment);
   ctx.fillStyle=stripe?'#414250':'#494852';ctx.fillRect(r(c)-span,y,span*2,increment);
   ctx.fillStyle='#ffe0af';
   for(const side of [-1,1])ctx.fillRect(r(c)+side*span,y,Math.max(1,r(4*q)),increment);
   if(m.scenic&&m.distance-z>=stages[4]&&m.distance-z<stages[5]){
    ctx.fillStyle='#494852';ctx.fillRect(r(c-381*q),y,r(228*q),increment);
    ctx.fillStyle='#b8b2a1';ctx.fillRect(r(c-130*q),y,r(9*q),increment);
    ctx.fillStyle='#ffe0af';
    if((m.distance-z)%18.45<6.15)for(const lane of [-389,-295,-47,47])
     ctx.fillRect(r(c+lane*.78*q),y,Math.max(1,r(3*q)),increment);
   }else if(stripe)ctx.fillRect(r(c),y,Math.max(1,r(3*q)),increment)
  }
  if(!cave){
   for(let k=Math.floor((m.distance-570)/64);k*64<m.distance;k++){
    for(const side of [-1,1]){
     const divided=m.scenic&&k*64>=stages[4]&&k*64<stages[5];
     if(divided&&m.west)continue;
     const p=projection(m.distance-k*64,side*(k%2?195:235)-(divided&&side<0?342:0));
     const kind=sceneIndex===2?0:Math.abs(k%2)+2;
     ctx.drawImage(prop(kind),r(p.x-37*p.q),r(p.y-114*p.q),r(74*p.q),r(114*p.q))
    }
   }
  }
  if(!cave){
   const last=Math.floor(metresAt(m.distance,m.scenic,straightTest)/postInterval);
   for(let n=last;n>0;n--){
    const at=stationAt(n*postInterval,m.scenic,straightTest);
    if(m.distance-at>530)break;
    if(!postVisible(at))continue;
    for(const side of [-1,1]){
     const p=projection(m.distance-at,side*156),q=1.12*p.q;
     ctx.drawImage(prop(5),r(p.x-37*q),r(p.y-114*q),r(74*q),r(114*q))
    }
   }
  }
  if(!straightTest)traffic.draw(ctx,projection,true);
  if(m.rain>.06){ctx.fillStyle='#6089ac38';ctx.fillRect(0,0,384,216)}
  if(inset){
   rect(133,41,118,41,'#0b1725');rect(135,42,114,38,'#788793');
   g.drawImage(rearCanvas,0,76,384,127,137,43,110,36)
  }
 }
 function render(course,rider,chase,detail,lens='chase',mirror=false){
  quality=detail;
  local=m.elapsed*step;straightTest=course==='straight';
  stages=m.scenic?scenicStages:districts;
  bends=m.scenic?scenicBends:corners;radii=m.scenic?scenicRadii:widths;
  entrance=stages[6];outlet=stages[7];
  projector(chase||lens!=='chase',lens);
  if(!m.scenic||lens==='rear'||lens==='helmet'||lens==='cockpit')lastSpray=-100;
  if(lens==='rear'){canvas.dataset.engine='mirror';rearView(false);return}
  const using3D=depthPass();
  if(pane)pane.style.opacity=using3D?'1':'0';
  if(using3D){back(sky);g.clearRect(0,0,384,216)}
  else{back(g);field()}
  const renderer=using3D?'godot':front===0?'side':front<.999?'turn':'pixel';
  if(canvas.dataset.engine!==renderer)canvas.dataset.engine=renderer;
  nearVerge();
  brakeLabel='';
  const training=course==='practice'||m.scenic;
  if(!straightTest&&(ideal?.checked||training))coach(training);
  if(sceneIndex===2)objects(true);
  if(!straightTest)tunnel();
  if(sceneIndex===1)objects(false);
  if(m.tunnel>0){
   g.save();g.globalAlpha=m.tunnel*.29;rect(0,0,384,216,'#101735');
   if(m.scenic){
    g.globalAlpha=m.tunnel*(.045+.04*cos((m.distance-entrance-10)*PI/16));
    rect(0,29,384,187,'#ffa149')
   }
   g.restore()
  }
  if(!straightTest){
   g.save();g.globalAlpha=smooth((front-.84)/.16);
   traffic.draw(g,project);g.restore()
  }
  if(rider)ghostBike(rider);
  if(m.rain>0){
   // Descending mist and a wet central road sheen use the same camera
   // coordinates as the lane. Reflections stay faint behind the bike.
   g.save();g.globalAlpha=m.rain;
   rect(0,0,384,216,'#233c5960');
   for(let j=0;j<quality*6;j++){
    const q=(j*.078+local*.29)%1;
    rect(pivot+q*56,YH+height*q,1+28*q,1,'#b3daec33')
   }
   for(let j=0;j<14+quality*20;j++){
    const x=(j*361.45+local*331)%391,y=(j*79.77+local*518)%228;
    rect(x,y,1,4,'#c6ebffad');rect(x+1,y+4,1,3,'#cde9ff66')
   }
   g.restore()
  }
  if(m.scenic&&m.rain>.01){
   g.save();
   for(let j=0;j<8;j++){
    g.globalAlpha=m.rain*(8-j)*.015;rect(0,YH-28+j*5,384,5,'#c7cfe0')
   }
   if(lens==='helmet'||lens==='cockpit'){
    g.globalAlpha=m.rain*.73;
    for(let j=0;j<10+quality*9;j++){
     const drift=reduced.matches?0:local*(.08+.06*(j%3));
     const u=(j*.684+drift)%1,x=(j*127)%385,y=r(174-172*u);
     rect(x,y,3,4,'#1c344b');rect(x,y+1,2,2,'#83adc3');rect(x,y,2,1,'#deeff5')
    }
   }
   g.restore()
  }
  if(m.scenic&&m.blur&&!reduced.matches&&m.v>95&&quality>0&&front>.99){
   // Only the two peripheral strips are smeared along the optical flow.
   const strength=smooth((m.v-95)/130);
   g.save();g.globalAlpha=.23*strength;
   for(const side of [0,338]){
    const shift=side?1:-1;
    g.drawImage(canvas,side,69,46,147,side+shift*r(strength*6),67,46,154)
   }
   g.restore()
  }
  if(brakeLabel){
   g.save();g.font='bold 10px monospace';g.textAlign='center';
   rect(256,89,61,17,'#391e21');rect(257,90,59,15,urgent?'#b53921':'#83431b');
   g.fillStyle='#fffbdb';g.fillText(brakeLabel,286,101);g.restore()
  }
  // The Godot viewport contains the sky and asphalt. Bank it in the
  // compositor with the roadside sprites, leaving the instruments level.
  const roll=m.scenic&&!reduced.matches&&front>.999&&Math.abs(m.tilt)>.006?
    -m.tilt*(lens==='helmet'?clamp(m.rollLimit??29,0,35)*PI/180:lens==='cockpit'?.33:lens==='near'?.09:.048):0;
  // Only the visor can expose a dark rim. Other views cover the frame.
  const k=roll?Math.min(lens==='helmet'?1.31:2.1,cos(roll)+(384/216)*Math.abs(sin(roll))):1;
  if(using3D)terrain.style.transform=roll?'rotate('+roll+'rad) scale('+k+')':'';
  if(roll){
   if(!bankCanvas){bankCanvas=surface(384,216);bankCtx=bankCanvas.getContext('2d');bankCtx.imageSmoothingEnabled=false}
   if(using3D)bankCtx.clearRect(0,0,384,216);
   bankCtx.drawImage(canvas,0,0);
   if(using3D)g.clearRect(0,0,384,216);
   else if(lens==='helmet')rect(0,0,384,216,'#101424');
   g.save();g.translate(192,108);g.rotate(roll);
   g.scale(k,k);g.drawImage(bankCanvas,-192,-108);g.restore()
  }
  if(lens==='cockpit'||lens==='helmet')cockpit(lens==='helmet');
  else bike(lens==='near');
  if(mirror)rearView(true);
  if(m.bump>.19){g.fillStyle='rgba(236,70,34,'+(m.bump-.19)*.36+')';g.fillRect(0,0,384,216)}
 }
 // A small screen-space pool local to this camera, never part of a replay.
 // Positions use the physics clock. Repainting a paused frame emits nothing.
 const flecks=Array.from({length:48},()=>({life:0}));
 let lastSpray=-1,slot=0;
 function spray(x,y,factor){
  const tick=m.elapsed;
  if(reduced.matches||!m.started||tick<lastSpray||tick-lastSpray>24){
   for(const p of flecks)p.life=0;
   lastSpray=tick;slot=0;return
  }
  const slip=Math.max(m.rearSlip,m.skid);
  const wet=m.wetness>.12;
  const active=m.v>12&&(m.edge||m.spark||wet||slip>.14);
  const stride=quality<1?6:quality===1?4:2;
  if(active)for(let t=lastSpray+1;t<=tick;t++){
   if(t%stride)continue;
   const metal=m.spark,gravel=m.edge;
   const sign=metal?Math.sign(tilt):((t/stride)&1?1:-1);
   const p=flecks[slot],f=((t*71)%113)/113;
   slot=(slot+1)%flecks.length;
   p.life=metal?25:gravel?32:wet?20:27;
   p.born=t;p.x=x+sign*(metal?25*factor:4);p.y=y-2;
   p.vx=sign*(19+f*62)-m.dx*.12;
   p.vy=(metal?-78:wet?-60:-42)*f;
   p.gravity=220+m.v*2;
   p.size=metal?2:gravel?3:wet?2:4;
   p.colour=metal?(f>.5?'#ffcd56':'#fff2b5'):gravel?'#d8ae73':wet?'#b0d7e2':'#cfccd2';
   p.alpha=metal ? .96 : gravel ? .8 : wet ? .6*m.wetness : .55*slip
  }
  lastSpray=tick;
  g.save();
  for(const p of flecks){
   if(!p.life)continue;
   const age=tick-p.born;
   if(age>=p.life){p.life=0;continue}
   const time=age*step;
   g.globalAlpha=p.alpha*(1-age/p.life);
   rect(p.x+p.vx*time,p.y+p.vy*time+p.gravity*time*time,p.size,2,p.colour)
  }
  g.restore()
 }
 function bike(near){
  const slide=m.scenic&&!reduced.matches?m.tilt*Math.min(6,(m.rearSlip||0)*8)*front:0;
  const x=r(pivot+m.lateral*front-slide),y=r(yr);
  const shadow=42-r(front*18);
  if(m.scenic){
   const reach=sin(tilt)*55;
   g.save();g.globalAlpha=(1-m.tunnel*.8)*(1-m.rain*.52);
   for(let i=0;i<6;i++)rect(x+(reach-24)*(i/6)-10,y-2-i,19+i,3,'#21173152');
   g.restore()
  }
  rect(x-shadow,y-2,shadow*2,5,'#18142666');rect(x-shadow+6,y-1,shadow*2-12,3,'#15132688');
  const close=m.scenic?smooth((m.distance-260)/140):0;
  const pull=m.scenic&&!reduced.matches?smooth(m.v/225)*.12:0;
  const factor=near?1.18+.15*close-pull*.45:1.09-.22*front+.23*close-pull;
  g.save();g.translate(x,y+(reduced.matches?0:r(m.travel*154)));
  g.rotate(tilt+m.nod*(1-front));g.scale(factor,factor*(1-m.travel*.62));
  // Tuck towards the inside on approach. Feet and hands remain anchored.
  const pre=m.scenic&&m.curveDir&&m.v>30?m.curveDir*.08*(1-Math.abs(m.tilt)):0;
  const pitch=m.pitch,pose=vfrPose(r(front*24),clamp(.78*m.tilt+.22*m.dir+pre,-1,1),pitch);
  g.drawImage(pose,-67,-114);
  if(m.pedal<-.08&&Math.abs(pitch)<.24){
   const u=front*PI/2,l=-40*cos(u),h=-34-.21*sin(u)*(25-40*sin(u));
   rect(l-11,h-6,23,13,'#ff453948');rect(l-7,h-3,15,7,'#ff322b');rect(l-4,h-1,9,3,'#ffdab2')
  }
  g.restore();
  if(m.scenic&&(m.knee||m.elbow)){
   const side=Math.sign(tilt);
   if(m.knee)rect(x+side*35*factor-3,y-2,7,2,'#f9d49b');
   if(m.elbow)rect(x+side*44*factor-2,y-2,6,2,'#ffc079')
  }
  if(m.scenic)spray(x,y,factor);
  else if(m.spark||m.edge){
   for(let j=0;j<15;j++){
    const k=(j*.238+local*3.8)%1;
    const px=x+(m.spark?Math.sign(tilt)*(m.scenic?25:46)*factor:0)+sin(j*3.5)*22*k;
    rect(px,y-3+k*27-12*sin(k*PI)*(j%4)/3,3-2*k,2,m.edge?'#dbac6d':j%3?'#ffc547':'#fff4bd')
   }
  }
 }
 return {begin,render}
})();

 return vfrRoad
}
