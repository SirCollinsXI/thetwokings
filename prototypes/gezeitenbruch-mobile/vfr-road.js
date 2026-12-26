import {leg,step,corners,widths,district} from './vfr-core.js';
import {createScenery} from './vfr-scenery.js';
export function createRoad(canvas,ride){
 const {m,fleet}=ride,vfrMotion=m;
 let tourScene,meters,local,straightTest,quality=2;
 const PI=Math.PI,cos=Math.cos,sin=Math.sin,r=Math.round,clamp=(n,x,y)=>Math.min(y,Math.max(x,n));
 const g=canvas.getContext('2d',{alpha:false}),ink='#201b22';
 g.imageSmoothingEnabled=false;
 const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(r(x),r(y),r(w),r(h))};
 const scenery=createScenery();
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
  if(a.tractor)return scenery.tractor(a.front);
  const c=document.createElement('canvas'),s=a.bike?22:42,t=a.bike?36:29;
  c.width=s*2;c.height=t*2;
  const h=c.getContext('2d'),[deep,mid,base,glint]=paint[a.paint];
  const ink='#181827',trim='#383347',rub='#282234',sky='#618898',glass='#26374f',sun='#fff3b9';
  const p=(x,y,w,z,col)=>{h.fillStyle=col;h.fillRect(2*x,2*y,2*w,2*z)};
  const both=(x,y,w,z,col)=>{p(x,y,w,z,col);p(s-x-w,y,w,z,col)};
  const bar=(y,w,z,col)=>p((s-w)/2,y,w,z,col);
  bar(t-3,s-2,2,'#19162570');bar(t-2,s-6,2,'#15132685');
  if(!a.bike){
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
   p(4,14,1,7,glint);p(36,15,2,6,deep)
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
 function draw(g,project){
  order.length=0;
  for(const a of fleet){
   if(a.gap>850||a.gap< -65)continue;
   const q=project(a.gap,a.lane);
   if(!q||q.q<=0||q.y>310||q.x< -100||q.x>484)continue;
   a.px=q.x;a.py=q.y;a.zoom=q.q;
   let i=order.length;
   while(i>0&&order[i-1].gap<a.gap){order[i]=order[i-1];i--}
   order[i]=a
  }
  if(!order.length)return;
  g.save();g.imageSmoothingEnabled=false;
  const alpha=g.globalAlpha;
  for(const a of order){
   const img=a.image||(a.image=sprite(a));
   const w=Math.round(img.width*a.zoom),h=Math.round(img.height*a.zoom);
   g.globalAlpha=alpha*Math.min(1,(850-a.gap)/240,(a.gap+65)/46)*(a.touched?.52:1);
   g.drawImage(img,Math.round(a.px-w/2),Math.round(a.py-h),w,h)
  }
  g.restore()
 }
 return {draw,sprite}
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
 // Knee, leathers, touring boots and gauntlets.
 for(const s of [-1,1]){
  form([[-18,38,6*s,3,3],[-10,35,7*s,5,6],[3,29,9*s,4.6,5],[7,28,8*s,3,4]],denim);
  pipe(4,28,s*10,-6,16,s*10,3.6,hide);
  pipe(3,29,s*13,-6,18,s*13,.72,steel);
  box(-4,15,11*s,5,2.6,3.5,ink);box(-4,14,s*11,5,.7,3.5,iron);
  pipe(0,51,s*8,-3,40,s*14,4.2,denim);
  pipe(-3,40,s*14,11,45,s*12,3,denim);
  pipe(-3,40,s*17,8,45,s*15,.8,gold);
  box(11,45,s*12,2.5,2.6,2.6,ink)
 }
 form([[-21,39,0,6,4],[-16,42,0,9,7],[-9,48,0,10,9],[0,51,0,11,8],[6,52,0,8,6]],denim);
 for(const s of [-1,1]){
  pipe(-19,41,4*s,-12,52,6*s,1.75,red);pipe(-12,52,6*s,-4,57,8*s,1.75,red);
  pipe(-20,41,3*s,-13,52,5*s,.76,gold);pipe(-13,52,5*s,-4,58,7*s,.76,gold);
  pipe(-3,53,s*11,-6,41,s*17,1.15,red);pipe(-4,53,s*11,-7,42,s*17,.73,gold);
 }
 box(-19.5,39.6,0,1,.8,6,iron);
 // Smoked visor, amber racing stripes, crown and light-catching trim.
 form([[-4,64,0,4,4],[-2,65,0,7.7,8],[5,65,0,9,9.5],[11,64,0,7.7,8],[15,63,0,5,6]],denim,0,14);
 form([[5,65,0,9.2,3.6],[11,64,0,8.2,4.1],[16,63,0,4.7,3.4]],0x6293a6);
 pipe(-4.4,67,-5,-4.4,67,5.1,.8,red);
 box(-4.3,66,0,.45,1.25,4,red);box(-4.5,64.5,0,.46,.53,4,gold);
 for(const s of [-1,1]){
  pipe(-4.4,66,3*s,-.6,65,8.2*s,1.4,red);
  pipe(-.8,65,8*s,4.5,65,s*9.15,1.3,red);
  pipe(-4.4,64.5,3*s,.17,63.4,8*s,.72,gold);
  pipe(-.4,63.4,8*s,5,63.4,s*9,.74,gold);
  pipe(6,68,s*8,13,66,6*s,.7,0xb7e3ea)
 }
 pipe(-1.6,70,-5,4,73,-4,.8,alloy);
 function raster(frame,bank,pitch){
  const c=document.createElement('canvas');c.width=W;c.height=H;
  const h=c.getContext('2d'),img=h.createImageData(W,H),pix=img.data,d=new Float32Array(W*H);
  d.fill(-200);
  const a=frame*PI/48,C=cos(a),S=sin(a),pos=[];
  for(let j=0;j<V.length;j+=3){
   let X=V[j],Y=V[j+1],Z=V[j+2];
   const off=pitch>=0?-25:25;
   const reach=clamp((Y-32)*.05,0,1);
   if(j>=riderStart){
    Z+=reach*bank*10;X+=reach*(Math.abs(bank)*4-pitch*6);
    Y-=reach*4*Math.abs(bank);
    if(Math.sign(Z)===Math.sign(bank)&&Y>33&&Y<47){
     Z+=bank*4;Y-=Math.abs(bank)*2;
    }
   }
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
  let side=at===24?r(lean*5):0, lift=side===0?r(pitch*4):0;
  let key=at+25*(side+5+11*(4+lift));
  return cache[key]||(cache[key]=raster(at,side/5,lift/4))
 }
})();
 const smooth=v=>{v=clamp(v,0,1);return v*v*(3-2*v)};
 const D=86,foot=189,half=146,entrance=5000-leg,outlet=5450-leg;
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
  if(kind>=12)return scenery.prop(kind);
  if(props[kind])return props[kind];
  const c=surface(74,114),h=c.getContext('2d');
  function b(x,y,w,d,k){h.fillStyle=k;h.fillRect(r(x+37),r(113-y),w,d)}

  if(kind<2){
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
   b(-3,24,6,24,ink);b(-2,23,4,22,'#efd5c0');b(-2,19,4,6,ink);b(-1,18,2,3,'#ff9b31')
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
  }
  props[kind]=c;return c
 }
 function ramp(x,k){
  if(x<=-k)return 0;if(x>=k)return x;
  const u=(x+k)/(2*k);return k*(u*u+(Math.cos(2*PI*u)-1)/(2*PI*PI))
 }
 function heading(t,s){
  if(straightTest)return 0;
  const d=t+(s-1)*leg;
  let v=0;
  for(let i=0;i<corners.length;i++){
   if(d<corners[i]-widths[i])break;
   v+=(i%2?1:-1)*(i%3===1?1.25:1.06)*ramp(d-corners[i],widths[i]);
  }
  return v
 }
 let straight,YH,yr,pivot,scale,sy,cy,origin,angle,height,front,sceneIndex,sway,tilt,transition,span;
 function location(z){
  // Keep the horizon on the tangent of the visible bend instead of
  // projecting the next several kilometres into the last pixel row.
  if(straight===1)return 0;
  const d=Math.min(810,z);
  return 1.6*(1-straight)*(heading(meters+d,tourScene)-origin-d*angle)
 }
 function projector(chase){
  sceneIndex=!straightTest&&m.distance>=5000?2:1;
  front=chase||tourScene===2?1:smooth((meters-115)/390);
  sy=sin(front*PI*.5);cy=cos(front*PI*.5);
  scale=262-(262-D)*front;
  span=106+(half-106)*front;
  yr=184+5*front;YH=96+front*(21+6*sin(m.distance*.0054)+2.25*sin(m.distance*.01));
  transition=straightTest?-10000+meters:tourScene===1?meters-leg:meters;
  straight=straightTest?0:smooth((transition-entrance+245)/218)*smooth((outlet+200-transition)/172);
  YH=YH*(1-straight)+112*straight;
  height=yr-YH;
  origin=heading(meters,tourScene);angle=(heading(meters+2,tourScene)-origin)*.5;
  sway=(location(186)*.26)*front;
  pivot=155+37*front-vfrMotion.lateral*.45*front;

  tilt=front*vfrMotion.tilt*PI/3-.17*sin(front*PI)
 }
 const panoramas=[];
 function panorama(i){
  if(!panoramas[i]){
   const c=surface(460,216),h=c.getContext('2d',{alpha:false,willReadFrequently:true});
   h.imageSmoothingEnabled=false;h.drawImage(scene(i),0,0,460,216);panoramas[i]=c
  }
  return panoramas[i]
 }
 function back(){
  const drift=r((1-front)*(35-meters*.126)-front*(1-straight)*(angle*21+8*sin(m.distance*.0024)));
  const x=-38+clamp(drift,-38,38);
  g.drawImage(panorama(sceneIndex),x,0);
  if(!straightTest){
   if(m.distance>4190&&sceneIndex===1){
    g.save();g.globalAlpha=smooth((m.distance-4190)/240);g.drawImage(panorama(2),x,0);g.restore()
   }
   scenery.departure(g,m.distance,front)
  }
 }
 let roadBuffer=null,roadBits;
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
  const oldTown=!straightTest&&m.distance<460;
  // Inverse projection, one strip for each row in the native 384×216 canvas.
  for(let y=base;y<216;y++){
   const p=Math.max(.012,(y-YH)/height),z=scale*(1/p-1),t=transition+z;
   const d=m.distance+z,bridge=!straightTest&&d>=690&&d<990,
    motorway=!straightTest&&d>=3400&&d<=4300;
   const al=!straightTest&&m.distance>4280;
   const grass=al?cool:warm,shoulder=al?'#847469':'#b07448',line=al?'#f9ecd4':'#ffdfae';
   const bore=t>=entrance&&t<outlet&&transition>=entrance-350;
   const land=(Math.floor((transition+z)/48)&1),edge=Math.max(1,r(p*6));
   let width=(p*span)/Math.max(.00005,sy),center=pivot+p*z*cy/Math.max(.00005,sy);
   center+=front*front*location(z)*p;
   let start=r(center-width),end=r(center+width);

   if(y===base||start>0||end<384){
    // At the approach only the ground inside the opening changes colour.
    rect(0,y,384,1,bridge?(land?'#698f95':'#618588'):grass[y===base?2:land]);
    if(transition<entrance&&transition>=entrance-350&&al){
     const reach=184*D/(D+outlet-transition);
     rect(pivot-reach,y,reach*2,1,grass[y===base?2:land])
    }
   }
   if(start>384||end<0)continue;
   if(start<-1500)start=-1500;if(end>1800)end=1800;
   const shade=bore?0:al?1:2;
   rect(start,y,end-start+1,1,roadColour[shade+(land&&front>.7?1:0)]);
   if(oldTown&&(front<.45||d<460)){
    // Receding staggered pavers, aligned with the route, no per-pixel allocation.
    const row=Math.floor((m.distance+z)/15),pitch=Math.max(7,r(23*p));
    const a=Math.max(0,start),b=Math.min(384,end);
    rect(a,y,b-a,1,(row&1)?'#7e6a60':'#8c7865');
    if(Math.floor((m.distance+z)/15-.17)!==row)rect(a,y,b-a,1,'#594e4e');
    else if(quality||y%2===0){
     const x0=front<.45?-r(m.distance)%pitch:r(center)%pitch;
     for(let j=x0+(row&1)*r(pitch/2);j<b;j+=pitch)if(j>a)rect(j,y,1,1,'#564a4a')
    }
   }
   if(start>-24){
    rect(start-edge*3,y,edge*3,1,bore?'#635358':shoulder);rect(start,y,edge+1,1,bore?'#f4c888':line);
    rect(start+edge+1,y,edge*2,1,roadColour[0]);
    if(!bore&&(Math.floor(t/24)&1)&&start>5)rect(start-edge*2,y,edge*2,1,al?'#e98461':'#fcaa49')
   }
   if(end<410){
    rect(end,y,edge*3,1,bore?'#635358':shoulder);rect(end-edge,y,edge+1,1,bore?'#f4c888':line);
    rect(end-3*edge,y,edge*2,1,roadColour[0]);
    if(!bore&&(Math.floor(t/24)&1)&&end<379)rect(end,y,edge*2,1,al?'#e98461':'#fcaa49')
   }
   // Paint continuous bridge and motorway rails in the same perspective
   // as the shoulder. The tops of the rails overlay the preceding scanlines.
   if((motorway||bridge)&&p>.025){
    const high=Math.max(2,r(p*(bridge?22:14))),wide=Math.max(3,r(10*p));
    for(let side=-1;side<=1;side+=2){
     const x=r(center+side*(width+edge*3+wide*.5))-r(wide/2);
     if(bridge){
      rect(x,y-high,wide,high,(Math.floor(d/20)&1)?'#9f7a5e':'#ac896c');
      rect(x,y-high,wide,Math.max(1,r(p*3)),'#f4d8ac')
     }else{
      if(Math.floor(d/30)!==Math.floor((d-2)/30))rect(x,y-high,wide,high,'#434255');
      rect(x,y-high,wide,Math.max(2,r(p*6)),'#646774');
      rect(x,y-high,wide,Math.max(1,r(p*2)),'#dfdcd0')
     }
    }
   }
   // The center line follows the same projection as the road edges.
   if(motorway){
    if((Math.floor(d/36)&1)===1)for(let k=-1;k<=1;k+=2){
     const xx=center+k*width/3;
     rect(xx-p*2,y,Math.max(1,p*4),1,'#fff2d6')
    }
   }else if(sy>.2&&!oldTown){
    let shift=-0,xx=center+p*shift/sy;
    if((Math.floor((transition+(z+shift*cy)/sy)/28)&1)===1&&xx>-20&&xx<397)rect(xx-1.6*p/sy,y,Math.max(1,3.2*p/sy),1,'#f8deb4')
   }
  }
  if(sy<=.2&&!oldTown){
   for(let i=-5;i<7;i++){
    const pos=i*86-(meters%86),z=pos*sy+0,d=scale/(scale+z);
    const x0=pivot+(pos*cy-0*sy)*d,y0=YH+height*d;
    for(let j=0;j<8;j++)rect(x0+j*5*d,y0-j*.16*sy*height/7,6*d,2,'#ffe5b7')
   }
  }
  g.putImageData(roadBuffer,0,84,0,base-84,384,216-base)
 }
 // Prepare one list per biome, back to front. The wheel, lane edges and
 // scenery use the same camera depth, including the side-to-chase rotation.
 function verge(cold,long=false){
  const list=[];
  function add(at,kind,side,offset,reach,size=1,flip=false){
   if(at<(cold?outlet:0)||at>=(long?7100:leg+(cold?0:entrance)))return;
   if(!long&&kind<12){
    const d=at+(cold?leg:0),zone=district(d);
    if((zone===0||zone===4||d>=690&&d<=990)&&kind!==4)return;
    if((zone===2||zone===5)&&kind!==4&&kind!==5)return;
    if(zone===3&&kind!==5&&kind!==7)return
   }
   list.push({at,kind,side,offset,reach,size,flip})
  }
  const end=long?7100:cold?leg:leg+entrance;
  if(!long)scenery.populate((d,...options)=>add(d-(cold?leg:0),...options),cold);
  for(let k=0;k*23<end;k++){
   for(const side of [-1,1]){
    if(k%3!==0)add(k*23,cold?8:7,side,38+(k*37+side*23+70)%68,495);
    if((k+4*side)%17===0)add(k*23,cold?10:9,side,220,780,2);
    if(k>59&&k<85&&side===1||cold&&k>12&&k<40&&side===-1)add(k*23,11,side,24,495)
   }
  }
  for(let k=0;k*39<end;k++){
   let tree=k%3===0?(cold?0:k%5?2:3):5,dir=0;
   if(cold&&k===90)tree=5;
   if(k%3===0&&k>37&&k<53)tree=0;
   for(let n=0;n<corners.length;n++)if(Math.abs(corners[n]-(cold?leg:0)-k*39)<110)dir=n%2?1:-1;
   if(!long&&dir&&tree!==6&&k%2===0)add(k*39,4,-dir,34,880,1,dir<0);
   else add(k*39,tree,k%2?-1:1,tree===5?14:38,880)
  }
  return list.sort((a,b)=>b.at-a.at)
 }
 const verges=[verge(false),verge(true)];let flatArt;
 function objects(cold){
  if(front<=.74)return;
  const pos=straightTest?meters:cold?transition:transition+leg,fade=g.globalAlpha*smooth((front-.74)/.26);
  const items=straightTest?(flatArt||(flatArt=verge(false,true))):verges[+cold];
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
   if(z< -55)break;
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
  const t=transition;
  if(t<entrance-498||t>=outlet+45)return;
  const innerRadius=184,roof=137;
  const near=Math.min(3.2,D/Math.max(1,D+entrance-t));
  const far=D/(D+outlet-t);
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
  for(let i=0;i<13;i++){
   const distance=entrance+10+i*32-t;
   if(distance<-35||distance>outlet-t)continue;
   const p=D/(D+distance);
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
  if(front<.84||gap < -44)return null;
  const q=scale/(scale+gap),x=pivot+q*(lane+front*front*location(gap)),y=YH+height*q;
  return {x,y,q}
 }
 const ghostViews=[];
 function ghostBike(rider){
  const i=Math.min(vfrMotion.elapsed,rider.finish);
  const gap=rider.path[i]-(tourScene-1)*leg-meters;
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
  const apex=n<6?corners[n]-m.distance:Infinity;
  const side=n%2?1:-1;
  const target=Math.max(0,m.limit)/3.6,speed=m.v/3.6;
  const decel=8.5*(1-.2*m.rain);
  // Physics uses 2.5 scene units per metre on this course.
  const entry=apex-(widths[n]||1)*.62;
  const brake=entry-2.5*(Math.max(0,speed*speed-target*target)/(2*decel)+.4*speed);
  const slow=training&&m.v>m.limit+3&&apex>0&&brake<165;
  if(ideal?.checked){
   for(let z=476-m.distance%28;z>7;z-=28){
    if(m.distance+z>2*leg)continue;
    const d=Math.abs(z-apex)/(widths[n]||1);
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
   brakeLabel=urgent?(document.documentElement.lang==='de'?'BREMSEN':document.documentElement.lang==='en'?'BRAKE':'刹车'):Math.ceil(brake/2.5)+' m';

  }
 }
 // Pixel instruments use a single cached face sheet. Only two needles,
 // telltales and the gear indicator move at runtime.
 let dash;
 const dialAngle=v=>PI*(.76+1.48*v);
 function dashboard(){
  if(dash)return dash;
  dash=surface(224,78);
  const c=dash.getContext('2d');
  const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(r(x),r(y),r(w),r(h))};
  const circle=(x,y,d,col)=>{
   for(let j=-d;j<=d;j++){
    const a=Math.round(Math.sqrt(d*d-j*j));box(x-a,y+j,2*a+1,1,col)
   }
  };
  // Layered fairing, instrument shroud and windscreen.
  for(let i=0;i<78;i++){
   const w=Math.min(110,r(Math.sqrt(i)*14));
   box(112-w,i,2*w,1,i<3?'#dceaffba':i<9?'#39566966':i<11?'#7b8490':i<14?'#283543':'#161923');
   if(i>34)for(const side of [-1,1]){
    const x=112+side*(w-4);
    box(x-6,i,12,1,'#801727');box(x-4,i,8,1,'#eb372d');box(x-2,i,3,1,'#ff8360')
   }
  }
  c.textAlign='center';c.textBaseline='middle';
  for(const [x,rpm] of [[78,false],[146,true]]){
   for(const [radius,col] of [[34,'#0c0f1b'],[32,'#96a4ad'],[31,'#334254'],[30,'#0b111c'],[28,'#19202a']])circle(x,43,radius,col);
   for(let i=0;i<=48;i++){
    const a=dialAngle(i/48),red=rpm&&i>=44;
    for(let d=(i%8===0?23:i%4===0?24:26);d<=27;d++)box(x+d*cos(a),43+d*sin(a),1,1,red?'#ff3e32':'#eaf1de');
    if(i%8===0){
     c.font='bold 6px monospace';c.fillStyle=red?'#ff5c3c':'#fdf7df';
     c.fillText(String(i*(rpm?.25:5)),r(x+18*cos(a)),r(43+18*sin(a)))
    }
   }
   c.fillStyle='#bad0d4';c.font='bold 6px monospace';
   c.fillText(rpm?'×1000':'km/h',x,54);
   if(rpm)c.fillText('rpm',x,61);
   else{box(x-13,58,26,7,'#090d14');c.fillStyle='#efdec4';c.fillText('RC 36',x,62)}
   box(x-8,20,16,1,'#c7e9f838');
  }
  for(const side of [-1,1]){
   const x=112+side*82;
   circle(x,51,13,'#0c111b');circle(x,51,11,'#3f505e');circle(x,51,10,'#161f2b');
   for(let i=0;i<8;i++)box(x+8*cos(PI+i*PI/7),51+8*sin(PI+i*PI/7),1,2,i===7?'#e65339':'#e4f0e2');
   c.fillStyle='#bbc9cd';c.fillText(side<0?'F':'T',x,55);
   box(x-1,45,2,7,'#e67648');circle(x,51,2,'#9099a2');
   box(x-1,68,4,4,'#8997a2');box(x-1,69,4,1,'#28303f')
  }
  return dash
 }
 function cockpit(helmet){
  const motion=helmet?clamp(m.v/120,0,1):0;
  const x=r(192-m.tilt*(helmet?17:4)+motion*1.6*sin(local*3.1));
  const y=r((helmet?154:142)+3*m.pitch+motion*sin(local*6));
  const zoom=helmet?.8:1;
  g.save();g.translate(x,y);g.rotate(m.tilt*(helmet?.19:.09));g.scale(zoom,zoom);g.translate(-112,0);
  // Brake and clutch reservoirs, black bars and polished lever pivots.
  for(const side of [-1,1]){
   g.save();g.translate(112,0);g.scale(side,1);
   rect(83,48,55,7,'#151921');rect(92,49,45,2,'#9babb0');
   rect(115,43,35,12,'#171922');rect(117,46,31,2,'#404a57');
   for(let j=0;j<7;j++)rect(118+j*4,45,1,9,'#697581');
   rect(102,34,17,14,'#2d3740');rect(101,33,19,3,'#151827');
   rect(106,39,9,3,side===1?'#bd8b52':'#191f2a');
   rect(107,46,3,3,'#c1cbd2');rect(109,51,5,4,'#df442e');
   g.restore()
  }
  g.drawImage(dashboard(),0,0);
  for(const [cx,p] of [[78,m.v/240],[146,m.rpm/12000]]){
   const a=dialAngle(p);
   for(let d=-5;d<=24;d++){
    rect(cx+d*cos(a),43+d*sin(a),2,2,d<0?'#9c3224':'#ff623e')
   }
   rect(cx-3,40,7,7,'#070d17');rect(cx-2,41,5,5,'#859797');rect(cx-1,42,3,3,'#252938')
  }
  rect(106,51,12,13,'#020a11');g.fillStyle=m.neutral?'#7ef58c':'#ffba61';
  g.font='bold 10px monospace';g.textAlign='center';g.fillText(m.neutral?'N':String(m.gear),112,61);
  rect(108,20,8,4,m.rpm>10400?'#ff3524':'#551e23');
  rect(108,25,8,3,m.neutral?'#6af291':'#193d2e');
  g.restore();
  if(helmet){
   for(let i=0;i<96;i++){
    const h=r(6+45*(1-i/96)**3);
    for(const xx of [i,383-i]){
     rect(xx,0,1,h,'#101722');rect(xx,h,1,2,'#587386');
     rect(xx,216-h,1,h,'#111722')
    }
   }
   rect(96,0,192,6,'#101722');rect(96,6,192,2,'#587386');
   rect(96,210,192,6,'#111722');rect(0,8,384,13,'#267ea428')
  }
 }
 const behind=[];
 function mirror(){
  // Mirror orientation keeps the adjacent lane on the same side. Passed
  // vehicles leave the forward collision list but keep their actual pace.
  back();
  const time=m.trafficClock,horizon=105;
  const centre=q=>192-m.lateral*q;
  for(let y=horizon;y<216;y++){
   const q=Math.max(.005,(y-horizon)/87),z=86*(1/q-1),u=m.distance-z;
   const c=centre(q),w=146*q;
   rect(0,y,384,1,(Math.floor(u/48)&1)?'#658248':'#769049');
   rect(c-w,y,2*w,1,(Math.floor(u/48)&1)?'#454354':'#504c58');
   for(const s of [-1,1])rect(c+s*w-2*q,y,Math.max(1,4*q),1,'#ffdbb6');
   if(Math.floor(u/28)&1)rect(c-q,y,Math.max(1,3*q),1,'#ffdbb6')
  }
  behind.length=0;
  if(!straightTest)for(const a of fleet){
   const z=m.distance-(a.start+a.velocity*time);
   if(z<0||z>860)continue;
   a.rearGap=z;behind.push(a)
  }
  behind.sort((a,b)=>b.rearGap-a.rearGap);
  for(const a of behind){
   const q=86/(86+a.rearGap),x=centre(q)+a.lane*q,y=horizon+87*q;
   const img=a.rearImage||(a.rearImage=traffic.sprite({...a,front:!a.front}));
   const w=r(img.width*q),h=r(img.height*q);
   g.drawImage(img,r(x-w/2),r(y-h),w,h)
  }
  rect(0,0,384,4,'#162333');rect(0,212,384,4,'#162333');
 }
 function render(course,rider,chase,detail,camera=0,rear=false){
  quality=detail;
  local=m.elapsed*step;straightTest=course==='straight';
  tourScene=!straightTest&&m.distance>=leg?2:1;
  meters=m.distance-(tourScene-1)*leg;
  projector(chase);
  const first=camera===2||camera===3,near=camera===1;
  if(rear){mirror();return}
  if(first||near){
   const head=camera===3?clamp(m.v/100,0,1):0;
   pivot=192-m.lateral*(first?1:.73)-m.tilt*head*9+head*1.3*sin(local*3);
   yr=near?199:208;
   YH-=first?16+4*m.pitch+head*1.25*sin(local*6):5;
   height=yr-YH;
   scale*=near?1.12:camera===2?1.08:.96
  }
  back();field();brakeLabel='';
  if(!straightTest&&(ideal?.checked||course==='practice'))coach(course==='practice');
  if(sceneIndex===2)objects(true);
  if(!straightTest)tunnel();
  if(sceneIndex===1)objects(false);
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
  if(brakeLabel){
   g.save();g.font='bold 10px monospace';g.textAlign='center';
   rect(256,89,61,17,'#391e21');rect(257,90,59,15,urgent?'#b53921':'#83431b');
   g.fillStyle='#fffbdb';g.fillText(brakeLabel,286,101);g.restore()
  }
  if(first){cockpit(camera===3);return}
  const x=r(pivot+m.lateral*front),y=r(yr);
  const shadow=42-r(front*18);
  rect(x-shadow,y-2,shadow*2,5,'#18142666');rect(x-shadow+6,y-1,shadow*2-12,3,'#15132688');
  const factor=near?1.16:1.09-.22*front;
  g.save();g.translate(x,y);
  g.rotate(tilt);g.scale(factor,factor);
  const pitch=m.pitch,pose=vfrPose(r(front*24),m.tilt,pitch);
  g.drawImage(pose,-67,-114);
  if(m.pedal<-.08&&Math.abs(pitch)<.24){
   const u=front*PI/2,l=-40*cos(u),h=-34-.21*sin(u)*(25-40*sin(u));
   rect(l-11,h-6,23,13,'#ff453948');rect(l-7,h-3,15,7,'#ff322b');rect(l-4,h-1,9,3,'#ffdab2')
  }
  if(Math.abs(tilt)>.81){
   const side=Math.sign(tilt);
   const extend=clamp((Math.abs(tilt)-.81)/.21,0,1);
   const elbow=19+extend*9;
   for(let j=0;j<14;j++){
    const u=j/13;rect(side*(13+u*(elbow-13))-3,-53+u*14,7,7,j===13?'#c5ceda':j<9?'#252032':'#993031')
   }
  }
  g.restore();
  if(m.spark||m.edge){
   for(let j=0;j<15;j++){
    const k=(j*.238+local*3.8)%1;
    const px=x+(m.spark?Math.sign(tilt)*40:0)+sin(j*3.5)*22*k;
    rect(px,y-3+k*27-12*sin(k*PI)*(j%4)/3,3-2*k,2,m.edge?'#dbac6d':j%3?'#ffc547':'#fff4bd')
   }
  }
  if(m.bump>.19){g.fillStyle='rgba(236,70,34,'+(m.bump-.19)*.36+')';g.fillRect(0,0,384,216)}
 }
 return {begin,render}
})();

 return vfrRoad
}
