'use strict';
// Pixel coordinates are independent of devicePixelRatio. The mountains and town
// skylines live on two small, repeating canvases, rebuilt only at biome changes.
function italiaArt(canvas, stops, length) {
  const family=document.getElementById('journeyCast'),post=document.getElementById('couriers');
  const view = canvas.getContext('2d',{alpha:false});
  const navy='#17303b', cream='#fff1cc', gold='#ffc35e', rust='#cc5637', teal='#14847c';
  const {sin,cos,round,floor,max,min}=Math;
  let c=view, w,h, verge, laneHeight, vanX, quality=2, cache=new Map();
  function rect(x,y,a,b,color) {
    c.fillStyle=color; c.fillRect(round(x),round(y),round(a),round(b));
  }
  function disk(x,y,r,color) {
    for(let i=-r;i<=r;i++){
      const n=round(Math.sqrt(r*r-i*i));
      rect(x-n,y+i,n*2+1,1,color);
    }
  }
  function cloud(x,y) {
    rect(x,y,52,4,'#fff7d9');rect(x+5,y-3,36,3,'#fff7d9');
    rect(x+20,y-8,15,5,'#fff7d9');rect(x+23,y-10,9,2,'#fff7d9');
    rect(x+5,y+3,52,2,'#ffdea8');rect(x-9,y+3,6,2,cream);
  }
  // Reuse tiny transparent sprites. Pixel-by-pixel painting on every frame is
  // particularly expensive on the software Canvas path on smaller devices.
  const sprites=new Map();
  function sprite(key,x,y,width,height,paint) {
    let sprite=sprites.get(key);
    if(!sprite){
      sprite=document.createElement('canvas');
      sprite.width=width;sprite.height=height;
      const previous=c;
      c=sprite.getContext('2d');paint();c=previous;sprites.set(key,sprite);
    }
    c.drawImage(sprite,round(x),round(y));
  }
  function tree(x,y,type) {
    sprite(type,x-16,y-46,33,47,()=>paintTree(16,46,type));
  }
  function paintTree(x,y,type) {
    rect(x-1,y-26,3,26,'#754938');
    if(type==='pine'){
      for(let j=0;j<3;j++)for(let k=0;k<8;k++){
        rect(x-k,y-43+j*9+k*2,2*k+1,2,'#17464a');
        rect(x-k,y-43+j*9+k*2,k+1,2,'#39715c');
      }
    } else if(type==='pineta'){
      rect(x-9,y-30,20,5,'#215951');rect(x-14,y-36,29,7,'#307355');
      rect(x-10,y-40,21,6,'#639650');rect(x-6,y-42,10,3,'#a8ba5b');
    } else {
      for(let j=0;j<4;j++) {
        disk(x,y-15-j*7,8-j,'#1d5350');disk(x-2,y-17-j*7,6-j,'#62964f');
        rect(x-4,y-18-j*7,3,5,'#a2bf5e');
      }
    }
  }
  function house(x,y,width,height,paint,roof) {
    rect(x,y-height,width,height,paint);
    rect(x+width-7,y-height,7,height,'#9b6150');
    for(let j=0;j<6;j++)rect(x-2+j,y-height-j-1,width+4-j*2,2,roof);
    rect(x-1,y-height+1,width+2,2,'#974e43');
    rect(x+4,y-height-9,3,5,'#b56348');
    for(let a=4;a<width-7;a+=8)for(let b=5;b<height-4;b+=9){
      rect(x+a,y-height+b,4,6,'#994d3f');
      rect(x+a,y-height+b,3,5,'#325059');
      rect(x+a,y-height+b+5,4,1,cream);
    }
  }
  function wall(x,y,count) {
    for(let i=0;i<count;i++){
      const p=x+i*15;
      rect(p,y-17,15,17,'#bd6347');rect(p,y-17,14,2,'#ed9565');
      rect(p,y-21,6,4,'#d67c54');rect(p+8,y-21,6,4,'#d67c54');
      rect(p+4,y-10,6,10,'#7c4138');rect(p+5,y-12,4,3,'#7c4138');
    }
  }
  function portico(x,y,cols) {
    const width=cols*14;
    house(x,y,width,40,'#dc875b','#a24532');
    rect(x,y-22,width,22,'#954838');
    rect(x-1,y-23,width+2,2,cream);
    for(let i=0;i<cols;i++){
      const p=x+14*i;
      rect(p,y-20,14,20,'#edb979');rect(p+2,y-14,10,14,'#713e3a');
      rect(p+3,y-16,8,2,'#713e3a');rect(p+5,y-17,4,2,'#713e3a');
      rect(p+4,y-12,8,12,'#302f3c');rect(p-1,y-15,4,2,cream);
    }
  }
  function boat(x,y) {
    rect(x,y-18,1,17,navy);
    for(let i=0;i<13;i++)rect(x+1,y-18+i,1+floor(i*.66),1,cream);
    rect(x-4,y-3,17,2,rust);rect(x-2,y-1,13,1,navy);
  }
  function background(biome) {
    if(cache.has(biome)) return cache.get(biome);
    const bg=document.createElement('canvas'),bw=740;
    bg.width=bw;bg.height=verge;
    c=bg.getContext('2d',{alpha:false});
    const v=verge,sea=biome===3,sunset=biome===4;
    const gradient=c.createLinearGradient(0,0,0,v);
    gradient.addColorStop(0,['#498fbf','#489fbb','#4c99bc','#479dc2','#895981'][biome]);
    gradient.addColorStop(.68,sunset?'#ff9b66':'#b9e1d4');
    gradient.addColorStop(1,sunset?'#ffd18c':'#ffe6af');
    rect(0,0,bw,v,gradient);
    disk(196,round(v*.33),min(24,round(v*.14)),sunset?'#ffdb79':'#fff4bf');
    for(let i=0;i<6;i++)cloud(i*120+15,round(v*(.2+.22*(i%3)/2)));
    if(biome<2) {
      // Broken snow line on shaded ridges of the Brenner and Rosengarten.
      for(let layer=0;layer<3;layer++){
        for(let x=0;x<bw;x++){
          const a=x*2*Math.PI/bw;
          const ridge=a*(3+layer)+layer*.93+sin(a*4)*.34+sin(a*6)*.12;
          const r=Math.pow(Math.abs(sin(ridge)),.8)*(.74+.20*sin(a*3+1.5)+.08*cos(a*7));
          const crag=.035*sin(a*23)+.02*cos(a*29)+.012*sin(a*53);
          const rough=2*sin(a*37)+1.4*cos(a*89)+3*sin(a*19);
          const z=round(v*(.66+.092*layer+crag-(.41-.095*layer-(biome*.12))*r)+rough);
          const lit=cos(ridge+crag*4)*sin(ridge)>0;
          const shade=(lit?['#7198ae','#528996','#4b8271']:['#51759b','#3e6e81','#31625f'])[layer];
          rect(x,z,1,v-z,shade);
          if(layer===0&&r>.45)rect(x,z,1,max(0,round(v*(.44+biome*.08)-z+sin(a*31)*5+cos(a*91)*3)),lit?'#fff5d8':'#c3dce2');
        }
      }
      for(let x=4;x<bw-22;x+=37) {
        if(x%7<3)continue;
        house(x,v-5,18+(x%5),14+round(sin(x)*4),x%2?cream:'#e2a261',rust);
        if(x%4===0)house(x+20,v-3,11,27,cream,'#385055');
      }
      rect(0,v-11,bw,11,'#689954');
    }else if(sea){
      const seaY=round(v*.54);
      rect(0,seaY,bw,v-seaY,'#438eaa');rect(0,seaY+1,bw,2,'#8bd3c8');
      rect(0,seaY+round(v*.16),bw,v,'#3aa2ae');rect(0,seaY+round(v*.27),bw,v,'#76c9be');
      for(let x=0;x<bw-14;x+=13){
        const y=round((v-20-seaY)*(.5+.5*sin(x*3.1)))+seaY+3;
        rect(x,y,7+x%6,1,x%2?cream:'#9ddcd1');
      }
      for(let x=45;x<bw-16;x+=124)boat(x,v-18-round(7*sin(x))-(x%3)*round(v*.08));
      rect(0,v-14,bw,14,'#f3ca7e');rect(0,v-16,bw,2,'#fff3bc');
    }else{
      for(let x=0;x<bw;x++){
        const a=x*2*Math.PI/bw;
        rect(x,v*(.69+.08*sin(4*a)+.04*sin(8*a)),1,v,sunset?'#ae6266':'#69967c');
        rect(x,v*(.8+.06*sin(5*a)),1,v,sunset?'#79485a':'#476f65');
      }
      for(let x=0;x<bw-24;x+=23){
        const y=v-(sunset?17:8)-round(6*sin(x*.02));
        house(x,y,23,17+round(sin(x)*6),x%2?'#ffbf74':'#e6a46a','#af4a35');
        if(x%253===0){house(x+10,y,12,43,'#e69060','#af4a35');rect(x+15,y-55,2,6,navy)}
      }
      rect(0,v-16,bw,16,sunset?'#794752':'#9cad59');
    }
    c=view;
    if(cache.size>=2)cache.delete(cache.keys().next().value);
    cache.set(biome,bg);
    return bg;
  }
  function scenery(x) {
    let biome=0,mix=0;
    const transitions=[890,2200,4990,8100];
    for(const boundary of transitions) {
      if(x>boundary+240)biome++;
      else {mix=max(0,(x-boundary)/240);break}
    }
    function tile(n) {
      const bg=background(n),start=-round(x*.10)%bg.width;
      c.drawImage(bg,start,0);if(start+bg.width<w)c.drawImage(bg,start+bg.width,0);
    }
    tile(biome);
    if(mix){c.globalAlpha=mix;tile(biome+1);c.globalAlpha=1}
    // Foreground runs at 36% road speed, independently of the panoramic layer.
    const left=floor(x*.36/64);
    for(let i=left;i<=left+1+w/64;i++){
      const p=round(i*64-x*.36),y=verge-2;
      if(i%5===1||(quality===0&&i%2===1))continue;
      if(biome===3&&i%3===0)continue;
      if(biome===2&&i%3===0)sprite('wall',p,y-21,60,21,()=>wall(0,21,4));
      else if(biome===4&&i%2===0)sprite('arches',p-3,y-50,90,50,()=>portico(3,50,6));
      else {
        const kind=biome<1?'pine':biome===3&&x<7350?'pineta':'poplar';
        tree(p+16+round(sin(i)*14),y,kind);
        if(quality===2&&i%5===3)tree(p+39,y+1,kind);
      }
    }
    if(x<700){
      // A last glimpse of the gondola line above the valley.
      const offset=round(135-x*.45);
      sprite('line',0,0,w,verge,()=>{
        for(let j=0;j<w;j+=3)rect(j,verge*.55+(j-w/2)*.075,3,1,'#426071');
      });
      for(let j=offset-300;j<w;j+=123){
        const y=round(verge*.55+(j-w/2)*.075);
        rect(j,y,2,7,navy);rect(j-6,y+6,15,12,navy);rect(j-5,y+7,13,10,rust);
        rect(j-4,y+8,5,4,cream);rect(j+2,y+8,5,4,cream);rect(j-3,y+17,10,2,navy);
      }
    }
    if(x>1480&&x<1970){
      const offset=round((x-1480)*.62);
      for(let i=0;i<28;i++){
        const p=i*38-offset;
        rect(p,verge-39,39,5,'#c7ab82');rect(p,verge-34,6,34,'#ab8563');
        rect(p+5,verge-34,29,2,'#816153');rect(p+5,verge-32,3,4,'#816153');
      }
      const train=round(w-(x-1480)*2.1);
      for(let i=0;i<4;i++){
        const p=train+45*i;
        rect(p,verge-51,44,12,navy);rect(p+1,verge-50,42,10,cream);
        rect(p+1,verge-43,42,3,rust);rect(p+3,verge-48,38,4,'#598996');
      }
    }
    if(x>3300&&x<4510) {
      // The unequal pair of brick towers in Bologna.
      const p=round(w*.6-(x-3900)*.47);
      for(let j=0;j<2;j++){
        const height=min(verge-6,j?47:86),left=p+j*23;
        rect(left,verge-height,15,height,'#9b5039');
        rect(left,verge-height,10,height,'#d78951');
        rect(left-1,verge-height-1,17,5,'#824137');
        for(let i=9;i<height-6;i+=12)rect(left+4,verge-height+i,2,4,navy);
      }
    }
    if(quality>0&&x>5520&&x<7950) {
      const px=round((x-5520)*.22);
      for(let j=-px%151;j<w;j+=151){
        for(let b=0;b<3;b++){
          const bx=j+17*b,by=32+round(4*sin(b+px*.031));
          rect(bx,by,3,1,navy);rect(bx+3,by+1,4,1,navy);rect(bx+7,by,3,1,navy);
        }
      }
    }
  }
  function parcel(x,y) {
    rect(x,y,14,11,navy);rect(x+1,y+1,12,9,'#e99c49');
    rect(x+1,y+1,12,2,gold);rect(x+4,y+1,2,9,'#ab5436');rect(x+8,y+5,4,3,cream);
  }
  // The same portraits appear at both ends of the handover and on arrival.
  // Three-quarter faces keep both pairs of glasses legible even when mirrored.
  function traveller(elke) {
    const ink='#182332',silver='#d6d8d1',shine='#fff3d9',
      shadow='#636f7b',peach='#ffc48f',light='#ffdab0',skin='#de8e65',blush='#ec986f',
      cloth=elke?'#181c28':'#434955',fold=elke?'#323344':'#626977',leg=elke?'#858899':'#333844';
    // Shoes, trouser seams and bent sleeves.
    c.save();c.scale(2,2);
    rect(4,28,12,5,ink);
    for(const x of [4,11]){
      rect(x,31,5,9,ink);rect(x+1,31,3,7,leg);
      rect(x+1,32,1,4,elke?'#aab0b9':'#555965');
      rect(x,38,7,2,ink);rect(x+3,38,3,1,'#655252');
    }
    rect(3,20,14,12,ink);rect(2,22,16,6,ink);rect(4,19,12,12,cloth);
    rect(5,20,10,1,fold);rect(3,22,3,6,fold);rect(3,27,3,3,cloth);
    rect(3,29,3,3,skin);rect(4,29,2,2,peach);
    rect(7,23,1,7,ink);rect(8,29,7,1,fold);
    rect(14,22,4,6,ink);rect(15,23,2,4,fold);rect(17,24,4,4,ink);
    rect(17,24,4,3,peach);rect(17,24,3,1,light);
    // Keep the 40-pixel body proportions and draw faces on a finer grid.
    // The full sprite is cached at 42 × 80, including the individual rims.
    c.restore();
    const oval=(x,y,w,h,tint)=>{
      for(let j=-h;j<=h;j++){
        const span=round(w*Math.sqrt(1-(j/(h+.16))**2));
        rect(x-span,y+j,2*span+1,1,tint)
      }
    };
    const hair='#a9b5c1',deep='#64738b',pearl='#f6ead9',strandLight='#dfdfd8',
      mid='#d47d54',rim=elke?'#312433':'#1c2633';
    if(elke){
      // A silver bob with a side part, turned-in ends and a shaded nape.
      oval(19,18,18,18,ink);rect(0,20,39,14,ink);rect(3,34,32,5,ink);
      oval(19,18,16,16,hair);rect(2,20,35,13,hair);rect(5,30,28,7,deep);
      rect(34,17,3,14,strandLight);rect(32,29,4,5,silver);
      rect(32,31,2,4,pearl);rect(4,55,9,3,'#bd8937');rect(4,55,7,1,gold);
      rect(6,54,3,3,pearl);rect(14,38,16,4,ink);rect(16,39,12,2,fold);
      for(let j=0;j<7;j++)rect(16+2*j,43+round(2.5*sin(j*Math.PI/6)),2,1,'#d7a464');
      rect(21,46,3,2,gold);rect(21,46,1,1,shine);
    }else{
      rect(15,35,13,9,ink);rect(17,35,10,7,skin);rect(20,37,5,4,peach);
      rect(11,38,8,4,fold);rect(16,41,5,4,fold);rect(26,37,6,5,fold);
      rect(24,41,4,3,fold);rect(20,43,4,14,'#323945');
      for(const y of [45,51,57])rect(21,y,2,2,silver);
      rect(9,46,8,5,'#505869');rect(9,46,8,1,'#888a94');
    }
    // Sunlit cheeks, one visible ear and a chin distinct from the neck.
    oval(21,18,15,17,ink);oval(23,23,13,13,ink);
    oval(21,18,14,15,skin);oval(23,23,12,12,skin);
    oval(24,20,11,14,peach);oval(25,14,9,8,light);
    oval(8,21,4,5,mid);oval(8,20,3,4,peach);rect(6,19,3,3,skin);
    oval(16,24,4,2,blush);oval(32,23,2,2,blush);
    rect(24,19,2,6,'#ea9a67');rect(25,23,4,2,light);rect(24,25,4,1,mid);
    rect(14,25,4,1,'#f8ba89');rect(31,24,3,1,'#f4af79');
    if(elke){
      oval(18,9,12,7,strandLight);oval(26,8,7,5,hair);
      rect(25,8,4,4,light);rect(22,10,7,3,light);rect(31,8,3,5,strandLight);
      for(let j=0;j<10;j++){
        const u=round(14-12*Math.sin(j/9*Math.PI/2));
        rect(u,3+j,12,3,strandLight);rect(u+1,4+j,5,2,pearl);rect(u+8,6+j,4,1,hair);
      }
      rect(3,13,8,17,hair);rect(2,18,5,14,strandLight);
      rect(4,15,2,12,pearl);rect(5,31,6,4,strandLight);
      rect(3,31,2,2,pearl);rect(8,29,2,4,silver);
      rect(9,23,2,4,deep);rect(10,26,2,3,gold);rect(11,26,1,1,shine);
      rect(24,3,4,2,pearl);rect(28,4,3,2,pearl);rect(30,6,3,3,pearl);
      rect(12,13,8,1,'#8e5a48');rect(28,12,5,1,'#8e5a48');
    }else{
      // Closely cropped hair, a receding temple and salt-and-pepper stubble.
      rect(9,4,24,5,ink);rect(12,2,17,5,ink);rect(16,1,10,2,ink);
      rect(7,8,6,11,deep);rect(8,7,8,7,hair);rect(8,14,3,5,strandLight);
      rect(10,5,23,5,hair);rect(12,4,18,4,silver);rect(16,3,12,3,strandLight);
      rect(11,7,6,3,strandLight);rect(14,5,4,2,pearl);rect(19,4,6,1,pearl);
      for(let i=0;i<8;i++)rect(14+i*2,8-(i%3===0),2,(i%3)+1,i%2?strandLight:hair);
      rect(17,10,12,2,light);rect(9,12,2,3,pearl);rect(7,15,2,2,silver);
      rect(12,12,9,2,shadow);rect(26,12,7,2,shadow);
      rect(13,12,4,1,silver);rect(28,12,3,1,silver);
      oval(23,29,11,6,'#b09281');rect(16,26,17,5,'#e89d72');
      rect(11,24,3,5,'#af8879');
      for(const [x,y] of [[11,23],[12,26],[14,28],[16,31],[19,32],[22,34],
                          [25,33],[27,34],[29,32],[31,31],[32,28],[18,26],[22,26],[28,26]]){
        rect(x,y,2,1,shadow);rect(x+1,y+1,1,1,silver)
      }
    }
    // Round aubergine frames for Elke, straighter dark frames for Borsti.
    rect(9,16,27,2,rim);
    for(const x of [12,25]){
      const w=x===12?12:11;
      rect(x+1,14,w-2,10,rim);rect(x,elke?16:15,w,elke?6:8,rim);
      rect(x+2,16,w-4,6,'#efc097');rect(x+1,17,w-2,4,'#ffdeaf');
      rect(x+4,17,5,4,shine);rect(x+6,17,3,4,'#334052');
      rect(x+6,17,1,1,'#fff');rect(x+2,16,2,2,'#fffdfa');
      rect(x+1,15,3,1,elke?'#945f6b':'#758190');
    }
    rect(18,27,2,2,'#a75241');rect(28,27,2,2,'#a75241');
    rect(20,28,8,3,'#933d35');rect(20,28,8,1,shine);
    rect(22,30,4,1,'#e57555');rect(22,32,4,1,elke?'#f7b584':'#c3aea3');
  }
  function person(x,y,id,face=1){
    c.save();c.translate(round(x),round(y));c.scale(face,1);
    if(id===1||id===2){
      c.imageSmoothingEnabled=false;
      c.scale(.5,.5);sprite(id===1?'elke':'borsti',-20,-80,42,80,()=>traveller(id===1));
      c.restore();return;
    }
    const shirt=id===0?teal:'#27658a';
    rect(-5,-27,10,11,navy);rect(-4,-26,9,9,'#efa56e');rect(4,-22,3,2,'#ffcd90');
    rect(-4,-25,7,5,'#ffcd90');rect(2,-23,1,2,navy);
    rect(-5,-18,10,12,navy);rect(-4,-17,8,10,shirt);
    rect(-4,-7,3,7,navy);rect(1,-7,3,7,navy);
    rect(-4,-2,5,2,'#512f30');rect(1,-2,5,2,'#512f30');
    rect(3,-14,5,4,shirt);rect(6,-14,3,3,'#f6b67a');
    if(id===0){
      rect(-6,-28,11,4,rust);rect(-3,-30,6,2,rust);rect(-5,-25,13,2,'#912f29');
      rect(-6,-18,12,3,gold);rect(-9,-16,4,10,'#995334');rect(-10,-16,6,3,'#c98749');
      rect(-13,-36,2,36,navy);rect(-17,-34,2,34,rust);
    }else{
      rect(-5,-26,3,8,navy);rect(-6,-28,12,4,navy);rect(-4,-25,11,2,teal);
    }
    c.restore();
  }
  function van(x,y,drive,load,brake,people=true) {
    c.save();c.translate(round(x),round(y));
    rect(-36,-3,75,4,'#223345');rect(-30,0,60,2,'#223345');
    for(const dx of [-22,22]){
      disk(dx,-5,6,'#152836');disk(dx,-5,3,'#a9b5b4');disk(dx,-5,1,navy);
      rect(dx+round(2*cos(drive*.16)),-5+round(2*sin(drive*.16)),1,1,cream);
    }
    rect(-35,-36,63,29,navy);rect(-36,-33,65,21,navy);
    rect(-34,-35,61,24,cream);rect(-35,-32,63,9,cream);
    rect(-34,-12,69,6,navy);rect(-34,-16,65,7,teal);
    rect(-34,-18,51,3,'#db743e');rect(-34,-13,67,2,'#4fc4a5');
    rect(-33,-33,59,2,'#fffbe6');rect(-34,-30,62,1,'#e4b375');
    rect(-35,-26,2,13,'#cf9862');rect(-35,-14,3,5,brake?'#ffef87':rust);
    // Windows with paired curtains, door and side mirror.
    for(const dx of [-29,-3]){
      rect(dx,-28,13,9,navy);rect(dx+1,-27,10,6,'#438298');
      rect(dx+1,-27,2,7,'#e49c5f');rect(dx+10,-27,2,7,'#e49c5f');
      rect(dx+5,-26,4,1,'#aedfd6');
    }
    rect(-14,-29,10,21,'#946541');rect(-13,-28,8,19,'#f1ddac');
    rect(-12,-27,6,7,navy);rect(-13,-15,8,6,teal);rect(-12,-18,2,2,navy);
    rect(12,-29,1,20,navy);rect(14,-28,12,13,navy);
    rect(15,-27,9,10,'#598996');
    if(people){
      // Side window and cab echo the larger bob and cropped hair silhouettes.
      rect(0,-29,12,13,navy);rect(1,-28,10,11,'#528296');
      rect(2,-26,8,7,'#b6c1ca');rect(3,-27,6,3,'#fff1d2');rect(2,-25,2,6,'#e7e5d7');
      rect(4,-25,6,5,'#ffca91');rect(4,-24,7,2,'#312433');rect(5,-23,1,1,cream);
      rect(8,-23,1,1,cream);rect(6,-21,2,1,'#ae513b');rect(4,-20,5,3,'#202032');
      rect(6,-19,1,1,gold);rect(9,-21,1,2,'#ccd4d5');
      rect(15,-24,9,7,'#434955');rect(15,-27,9,6,'#e4ad85');
      rect(15,-27,9,2,'#bac2c2');rect(17,-27,5,1,cream);rect(15,-26,2,4,'#d9d9c9');
      rect(17,-25,8,3,'#1b2432');rect(18,-24,2,1,cream);rect(22,-24,2,1,cream);
      rect(17,-21,7,2,'#a5a9a5');rect(19,-21,3,1,'#a24d35');rect(20,-19,1,1,'#899492');
    }
    rect(25,-25,4,11,navy);
    for(let i=0;i<10;i++)rect(26+floor(i*.65),-25+i,3,1,'#8dcbd1');
    rect(29,-15,7,9,navy);rect(26,-15,9,6,teal);rect(32,-14,3,3,gold);
    rect(29,-9,8,3,'#b5c5b9');rect(23,-18,5,3,navy);rect(-37,-9,6,3,'#b5c5b9');
    for(const dx of [-22,22]){rect(dx-5,-10,11,4,navy);rect(dx-4,-11,9,1,navy)}
    rect(-29,-38,30,2,navy);rect(-27,-41,5,5,navy);rect(-19,-42,7,5,'#bc5c3a');
    if(load)parcel(-9,-47);
    c.restore();
  }
  function lodge(x,y,i){
    if(i===1)wall(x-42,y-6,9);
    if(i===2){rect(x-37,y-7,71,7,cream);rect(x-35,y-6,67,4,'#4ebfb3')}
    for(const dx of [-72,64])tree(x+dx,y,i===0?'pine':i===3?'pineta':'poplar');
    house(x-49,y-3,31,16,i===0?'#ab7147':cream,rust);
    if(i===4){
      for(const dx of [19,42]){
        rect(x+dx,y-14,1,14,navy);
        for(let j=0;j<5;j++)rect(x+dx-2-j,y-17+j,5+j*2,1,j<3?rust:cream);
      }
    } else {
      for(let j=0;j<15;j++){
        rect(x+25-j,y-15+j,2*j+1,1,gold);
        rect(x+25,y-15+j,j,1,'#cc6137');
        rect(x+19-floor(j*.4),y-13+j,1,1,cream);
      }
    }
    // A real place name at each stop, printed against a solid plate.
    c.font='bold 10px monospace';c.textAlign='center';c.textBaseline='middle';
    const name=stops[i].name,half=round(c.measureText(name).width/2)+6;
    rect(x-9,y-25,2,24,navy);rect(x+9,y-25,2,24,navy);
    rect(x-half,y-41,half*2,17,navy);rect(x-half+1,y-40,half*2-2,15,cream);
    c.fillStyle=navy;c.fillText(name,round(x),y-32);
  }
  function road(state,objects) {
    const {x,lane,boost}=state;
    const base=verge+4;
    rect(0,verge,w,h-verge,'#3c4f60');
    rect(0,verge,w,4,'#9aa791');rect(0,verge+3,w,2,cream);
    rect(0,base+laneHeight*3-1,w,2,cream);rect(0,base+laneHeight*3+1,w,5,'#738e52');
    for(let i=0;i<3;i++){
      const y=base+i*laneHeight;
      rect(0,y+1,w,1,'#334351');
      if(i)for(let j=-round(x)%37;j<w;j+=37)rect(j,y,21,1,'#e7d3a8');
    }
    for(let j=-round(x)%105;j<w;j+=105){
      rect(j,verge-8,2,9,navy);rect(j,verge-8,2,5,cream);
      rect(j+12,base+laneHeight*3+3,16,2,'#b2c06b');
    }
    const marker=footY=>rect(vanX-27,footY+2,55,2,'#7ae6ba');
    marker(base+round((lane+.5)*laneHeight)+6);
    for(const [i,s] of stops.entries()) {
      const p=round(s.x-x+vanX);
      if(p>-105&&p<w+105)sprite('camp'+i,p-110,verge-54,220,56,()=>lodge(110,54,i));
    }
    const foot=q=>base+round((q+.5)*laneHeight)+6;
    // Draw the van in the same lane that the physics uses for collisions.
    for(let i=0;i<3;i++){
      for(const ob of objects){
        if(ob.lane!==i||ob.done)continue;
        const p=round(ob.x-x+vanX),y=foot(i);
        if(p<0||p>w+14)continue;
        if(ob.name){
          disk(p,y-11,10,navy);disk(p,y-11,9,gold);disk(p,y-11,7,'#bc6b29');
          rect(p-5,y-14,11,7,cream);rect(p-4,y-13,1,1,'#c47a3b');
          for(let j=1;j<=4;j++){rect(p-5+j,y-14+j,1,1,rust);rect(p+5-j,y-14+j,1,1,rust)}
          rect(p-3,y-1,7,2,gold);
        }else{
          rect(p-10,y-1,22,2,navy);
          if(Math.abs(lane-i)<.5&&p-vanX<168){
            rect(p-12,y+1,26,2,'#ff815e');
            rect(p-1,y-22,3,5,gold);rect(p-1,y-16,3,1,gold);
          }
          for(const j of [-7,6]){rect(p+j,y-11,3,11,navy);rect(p+j,y-14,3,3,gold)}
          rect(p-10,y-10,21,7,navy);rect(p-9,y-9,19,5,cream);
          for(let j=0;j<5;j++)for(let k=0;k<2;k++)rect(p-9+j+8*k,y-9+j,4,1,rust);
        }
      }
      if(round(lane)===i){
        const y=foot(lane);
        if(boost>0)for(let j=0;j<3;j++)rect(vanX-51+j*3,y-8-4*j,9,1,gold);
        const wheel=round(x*.16/Math.PI*4)%8;
        sprite('van'+wheel+state.braking,vanX-39,y-47,79,51,
          ()=>van(39,47,wheel*Math.PI/4/.16,true,state.braking));
      }
    }
  }
  // Keep the hands on the same parcel. Between the two transfers
  // Elke carries it to the camper. Origin at her feet.
  function delivery(finish=false,departure=false){
    if(!family?.naturalWidth||(!departure&&!post?.naturalWidth))return false;
    c.save();c.imageSmoothingEnabled=true;
    function figure(sheet,right,x,anchor,flip){
      const key=sheet.id+Number(right);
      let figure=sprites.get(key);
      if(!figure){
        // The extra pixels in the left cell include the outstretched hand.
        const left=right?325:0,width=right?sheet.naturalWidth-325:325;
        figure=document.createElement('canvas');
        figure.width=round(width*184/sheet.naturalHeight);figure.height=184;
        const brush=figure.getContext('2d');
        brush.imageSmoothingQuality='high';
        brush.drawImage(sheet,left,0,width,sheet.naturalHeight,0,0,figure.width,figure.height);
        sprites.set(key,figure)
      }
      c.save();c.translate(x,0);
      if(flip)c.scale(-1,1);
      c.drawImage(figure,-anchor*46/sheet.naturalHeight,-45,figure.width/4,46);
      c.restore()
    }
    figure(family,true,-23,121,false);
    figure(family,false,0,151,false);
    if(!departure)figure(post,finish,26,finish?112:145,true);
    c.save();c.translate(departure?3:7,-35);c.scale(.5,.5);
    rect(0,0,28,21,navy);rect(1,1,26,19,'#9b5038');
    rect(1,1,22,18,'#df8a3d');rect(1,1,22,3,'#ffcb71');
    rect(1,17,22,2,'#b56337');rect(23,1,4,3,'#b97340');
    rect(7,1,4,18,'#943d30');rect(7,1,4,3,'#ce6944');
    rect(13,6,8,7,cream);rect(14,8,6,1,'#b98d62');rect(14,10,4,1,'#b98d62');
    rect(24,5,2,12,'#b2663c');rect(2,5,1,10,'#eeaa50');
    c.restore();
    c.restore();return true
  }
  function postcard(finish) {
    const y=h-36;
    rect(0,verge,w,h-verge,finish?'#c98662':'#8ba4a3');
    for(let a=verge+2;a<h;a+=8){
      rect(0,a,w,1,finish?'#a56251':'#749295');
      for(let b=a%16;b<w;b+=20)rect(b,a,1,8,finish?'#a56251':'#749295');
    }
    if(finish){
      for(let x=-20;x<w;x+=98)portico(x,verge+3,7);
    }else{
      house(w*.74,verge,51,28,'#b97648','#874331');
      for(let j=0;j<6;j++)rect(w*.74-2+j,verge-29-j,55-2*j,2,'#fffbdd');
      tree(w*.27,verge,'pine');
    }
    if(family?.naturalWidth&&(!finish||post?.naturalWidth)){
      const scale=min(w/125,h/90,2.65),k=min(w/(finish?141:111),h/68,4.1);
      c.save();c.translate(round(w*.24),y-13);c.scale(scale,scale);
      van(0,0,0,false,false,false);c.restore();
      c.save();c.translate(round(w*(finish?.61:.69)),y+6);c.scale(k,k);
      rect(-31,-1,finish?67:42,2,finish?'#905246':'#587580');
      delivery(finish,!finish);c.restore();return
    }
    const k=min(w/192,h/83,2.95);
    c.save();c.translate(round(w/2),y);c.scale(k,k);
    van(-58,0,0,false,false,false);
    person(0,0,2,1);person(24,-1,1,1);
    c.save();c.translate(59,0);c.scale(1.24,1.24);
    person(0,0,finish?3:0,-1);c.restore();
    parcel(34,-18);
    c.restore();
  }
  function resize() {
    const ratio=canvas.clientWidth/max(1,canvas.clientHeight);
    w=round(max(272,min(720,ratio*218)));h=round(max(158,min(540,w/ratio)));
    canvas.width=w;canvas.height=h;laneHeight=max(22,min(39,round(h*.084)));verge=h-10-laneHeight*3;vanX=round(min(w*.23,126));cache.clear();sprites.delete('line');
    view.imageSmoothingEnabled=false;
  }
  return {resize,van,person,parcel,delivery,draw(state,objects) {
    quality=Reise.quality();
    scenery(state.phase==='finish'?length:state.x);
    if(state.phase==='play')road(state,objects);
    else postcard(state.phase==='finish');
  }};
}
