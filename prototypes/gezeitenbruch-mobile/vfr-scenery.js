// Fixed roadside landmarks. Rasterise each motif once at native pixel scale.
export function createScenery(){
 const ink='#212339',sand='#ffe3a2',cream='#fff0c7',rust='#be4832',oak='#733a31',glass='#284860';
 const cache=[];
 function image(id,w,h,paint,zoom=1){
  if(cache[id])return cache[id];
  const canvas=document.createElement('canvas');canvas.width=w*zoom;canvas.height=h*zoom;
  const g=canvas.getContext('2d');g.scale(zoom,zoom);
  const p=(x,y,a,b,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),a,b)};
  function label(msg,x,y,size,color){
   g.font='bold '+size+'px monospace';g.textAlign='center';g.fillStyle=color;g.fillText(msg,x,y)
  }
  paint(p,label);return cache[id]=canvas
 }
 function tractor(front){
  return image(front?31:30,42,45,(p)=>{
   const green='#44914e',lime='#9bc34d';
   const both=(x,y,w,h,k)=>{p(x,y,w,h,k);p(42-x-w,y,w,h,k)};
   p(0,42,42,2,'#24192580');p(4,43,34,2,'#15132685');
   both(9,8,2,20,ink);both(3,10,7,2,ink);both(3,8,3,7,ink);both(4,9,1,4,'#86bbbc');
   p(8,5,26,18,ink);p(10,6,22,14,glass);p(11,7,20,5,'#79b3c0');
   p(11,7,5,1,cream);p(17,11,8,10,ink);p(18,9,6,6,oak);p(18,9,6,2,sand);
   p(6,3,30,4,ink);p(7,3,28,2,cream);p(11,2,21,2,sand);
   p(29,0,4,3,'#ea781c');p(30,0,2,2,'#ffec6e');p(34,7,2,14,ink);
   p(9,19,24,17,green);both(1,21,11,21,ink);both(2,20,9,23,ink);
   for(let i=0;i<5;i++){
    both(2,22+4*i,4,2,'#534c51');both(6,23+4*i,4,2,'#363849');
   }
   both(0,18,13,5,ink);both(1,18,11,3,green);both(2,18,10,1,lime);
   if(front){
    p(12,18,18,13,green);p(13,20,16,2,lime);p(14,22,14,10,ink);
    for(let i=0;i<4;i++)p(15,23+i*2,12,1,'#595762');
    both(10,23,4,3,cream);p(13,32,16,6,ink);p(14,33,14,2,'#525260')
   }else{
    both(3,20,6,3,'#941e2d');both(3,20,4,2,'#ff6249');
    both(12,28,3,11,ink);both(13,27,1,9,sand);p(15,32,12,5,'#3b4149');
    for(let j=0;j<7;j++){
     p(20-j,21+j*2,2*j+2,2,ink);
     if(j>0)p(21-j,22+j*2,2*j,2,rust);
     if(j>2)p(23-j,21+j*2,2*j-4,2,gold)
    }
   }
   p(18,37,6,3,ink);p(20,37,2,2,'#a5a292')
  },2)
 }
 const gold='#ffc34e';
 function prop(kind){
  return image(kind,74,114,(p,label)=>{
   if(kind===12||kind===13){
    // Gabled Franconian houses and the shuttered bike workshop.
    const workshop=kind===12;
    p(5,58,65,56,ink);p(7,60,61,52,workshop?'#db995b':sand);
    p(6,47,63,14,oak);p(51,30,8,23,oak);p(50,29,10,4,ink);
    for(let i=0;i<25;i++){
     p(1+i,58-i,72-i*2,1,oak);p(2+i,58-i,69-2*i,1,i%4?rust:'#e77847');
     p(1+i,57-i,5,1,'#ffb35a')
    }
    for(let k=0;k<4;k++){
     const x=12+k*14;
     p(x,64,9,11,oak);p(x+1,65,7,9,glass);p(x+1,66,7,2,'#70a4a6');p(x+4,65,1,10,cream);
     p(x-1,74,11,2,oak);p(x,74,5,1,'#e2533b')
    }
    p(6,60,62,3,oak);p(6,77,62,3,oak);p(7,61,3,50,oak);p(64,61,3,50,oak);
    if(workshop){
     p(13,80,48,34,ink);p(15,81,44,10,'#196657');label('PETE',37,89,10,cream);
     p(15,92,44,5,'#85858a');p(15,94,44,1,'#c7c4a4');
     p(19,100,4,12,rust);p(18,99,6,3,sand);p(43,106,11,7,'#435964');p(45,105,6,2,rust)
    }else{
     for(let i=0;i<13;i++){p(11+i,82+i,3,3,oak);p(54-i,82+i,3,3,oak)}
     p(27,84,15,30,oak);p(29,86,11,25,'#366055');p(37,99,2,2,gold);
     p(7,101,21,2,oak);p(41,101,24,2,oak)
    }
   }else if(kind===14||kind===15){
    // Warm weathered limestone. Each shoulder has its own broken silhouette.
    for(let x=0;x<74;x++){
     const top=Math.max(2,Math.round(15+9*Math.sin(x*.15+kind)+3*Math.cos(x*.94)+Math.abs(36-x)*.35));
     p(x,top,1,114-top,(x%27)<15?'#be7a56':'#754547');
     p(x,top,1,5,'#607137');p(x,top+4,1,5,'#ffcb83');
     for(let i=0;i<5;i++){
      const y=top+10+i*16+Math.round(3*Math.sin(x*.41+i));
      p(x,y,1,3+(x+i)%9,(x%27)<15?'#e7aa70':'#945b4f');
      if(x%9===1)p(x,y+5,1,6,'#754946')
     }
    }
    for(let i=0;i<21;i++)p(i*4,108-(i%4)*2,6,13,i%2?'#47542f':'#657437')
   }else if(kind===18||kind===19||kind===20){
    const road=kind===18,pass=kind===19;
    const bg=road?'#22578c':pass?'#26664f':'#efb444',type=kind===20?ink:cream;
    p(11,83,4,31,ink);p(59,83,4,31,ink);p(1,42,72,48,ink);p(2,43,70,46,cream);p(4,45,66,42,bg);
    label(road?'A 8':pass?'BRENNER':'THANN',37,61,12,type);
    label(road?'MÜNCHEN':pass?'1370 m':'PETE',37,76,11,type);
   }else if(kind===21){
    // Mixed crop rows and round straw bales alongside the open straight.
    p(1,107,72,7,'#95662d');
    for(let i=0;i<4;i++){
     const x=i*15;p(x+2,96,11,15,'#ad6527');p(x,99,15,9,'#d58e34');
     p(x+2,97,9,12,'#ffc252');p(x+3,100,6,7,'#bc7737');p(x+4,101,4,4,'#f8c963')
    }

   }else if(kind===23){
    p(33,16,3,98,ink);p(34,15,1,98,cream);
    p(36,16,10,22,'#1d9062');p(46,16,10,22,'#fff9dc');p(56,16,10,22,'#cf3936');
    p(36,16,30,2,'#fff4cd77')
   }
  })
 }
 function departure(g,d,front,clock=0,west=false){
  if(d>2080&&d<4420){
   const fields=image(32,384,160,p=>{
    for(let i=0;i<384;i++){
     const a=Math.round(84+5*Math.sin(i/43)+3*Math.cos(i/17));
     p(i,0,1,a,'#9b7894');p(i,27,1,a-27,'#ed9583');p(i,52,1,a-52,'#ffc980');
     p(i,a,1,160-a,'#695768');p(i,a+6+(i%7)*.4,1,80,'#736c45');
     p(i,a+13,1,80,'#a39847');p(i,106+5*Math.cos(i*.03),1,60,'#d3a842');
     p(i,110+5*Math.sin(i*.05),1,40,'#8e7536')
    }
    for(let i=0;i<27;i++){
     const x=(i*57)%379,y=23+(i*29)%34;
     p(x,y,28,2,'#ffc98d');p(x+4,y-2,14,2,'#f8ae80')
    }
    for(let i=-13;i<=13;i++){
     const radius=Math.round(Math.sqrt(169-i*i));p(113-radius,51+i,2*radius,1,'#fff6b0')
    }
   });
   g.save();g.globalAlpha=Math.min(1,(d-2080)/200,(4420-d)/280);g.drawImage(fields,0,0);
   if(west)g.globalAlpha*=Math.max(0,Math.min(1,(3190-d)/240));
   for(const x of [25,66,270,321,353]){
    const y=50+Math.round(13*Math.sin(x)),phase=clock*(.73+.19*Math.sin(x));
    g.fillStyle='#855659';g.fillRect(x,y,3,101-y);
    g.fillStyle=sand;g.fillRect(x,y,1,100-y);
    g.fillStyle=cream;
    for(let k=0;k<3;k++){
     const a=k*2*Math.PI/3+x+phase,c=Math.cos(a),s=Math.sin(a);
     for(let j=0;j<20;j++)g.fillRect(x+Math.round(j*c),y+Math.round(j*s),j<10?2:1,2)
    }
    g.fillStyle=rust;g.fillRect(x-1,y-1,4,4)
   }
   g.restore()
  }
  if(d>=460||front>.93)return;
  g.save();g.globalAlpha=Math.min(1,(.93-front)*3);
  const offset=Math.round(d*.67);
  for(let i=0;i<6;i++){
   const x=i*147-31-offset;
   if(x<-146||x>=384)continue;
   g.drawImage(prop(i===0?12:13),x,-49,133,204)
  }
  g.drawImage(prop(20),305-offset,34,74,114);g.restore()
 }
 // Keep scenery outside the physical shoulder. Each landmark is inserted into
 // the host's sorted depth list and shares its existing mobile culling.
 function populate(add,cold){
  if(cold){
   for(let x=5480;x<7100;x+=138)add(x,0,x%4?-1:1,90,680,1.35);
   for(let x=6760;x<7200;x+=110){add(x,23,1,47,560,1.25);add(x,23,-1,47,560,1.25)}
   add(7075,19,1,80,730,1.8);
   return
  }
  for(const s of [-1,1]){
   for(let x=180;x<509;x+=115)add(x,13,s,118,670,2);

   for(let x=1260;x<2200;x+=58)if(s<0||x<1560||x>1920)add(x,x%4?14:15,s,86,610,2.1,s>0);
   for(let x=2310;x<3370;x+=216)add(x,21,s,68,540,1.5);

   for(let x=4340;x<4930;x+=83)add(x,0,s,66,620,1.4);
  }
  add(115,12,-1,116,620,2.4);add(515,20,1,65,480,1.35);
  add(3550,18,1,82,700,1.75);add(4150,18,1,84,700,1.75)
 }
 return {tractor,prop,departure,populate}
}
