/* Side-on coastal panorama. The trail is continuous in world coordinates:
   the pier joins the two cliffs exactly at the one-third marks. */
(() => {
  'use strict';
  const {sin,cos,PI,floor,max,min,abs}=Math;
  const length=4500, jetty=1805, land=3305;
  const tile=(x,n)=>x-floor(x/n)*n;

  window.drawCoast=function(c,w,h,progress,wind,phase,reduce) {
    const p=max(0,min(1,progress)), scroll=length*p;
    const t=reduce?0:phase, breeze=max(-1,min(1,wind));
    function shape(color,...pts) {
      c.fillStyle=color;
      c.beginPath(); c.moveTo(pts[0],pts[1]);
      for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
      c.closePath(); c.fill();
    }
    function box(color,x,y,a,b){c.fillStyle=color;c.fillRect(x,y,a,b);}
    function disc(color,x,y,r){
      c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,PI*2);c.fill();
    }
    function fade(y,a,b,height){
      const gr=c.createLinearGradient(0,y,0,y+height);
      gr.addColorStop(0,a);gr.addColorStop(1,b);
      box(gr,0,y,720,height);
    }
    function at(x,y,s=1,flip=1){
      c.save();c.translate(x,y);c.scale(flip*s,s);
    }
    function cloud(x,y,s){
      at(x,y,s);
      shape('#fffde5db',-101,4,-86,-9,-56,-10,-44,-25,-30,-24,-14,-44,8,-49,30,-40,48,-17,69,-17,84,-3,101,2);
      shape('#e0f6e8',-101,4,0,-1,42,-7,63,-4,101,2,53,7,-54,8);
      c.restore();
    }
    function palm(x,y,s,flip){
      at(x,y,s,flip);
      shape('#764936',-13,1,-17,-66,-10,-131,11,-185,23,-185,3,-129,-1,-64,10,1);
      shape('#d58a45',-7,-3,-12,-64,-6,-130,15,-181,22,-183,4,-128,-1,-63,10,1);
      for(let i=0;i<5;i++){
        const a=[-12,-15,-15,-12,-4][i],b=-24-32*i;
        shape('#98573b',a,b,a+17-i,b-6,a+16-i,b-1,a,b+4);
      }
      c.translate(17,-180);
      c.rotate(flip*(.06*breeze+.018*sin(2*t+x)));
      for(const [angle,scale] of [[2.74,.94],[.6,1],[3.32,1.08],[-.09,1.1],[4.02,.75],[-.94,.83]]){
        c.save();c.rotate(angle);c.scale(scale,angle>2?-scale:scale);
        shape('#087568',-5,0,18,-20,52,-23,76,-14,99,15,68,4,59,-5,62,4,49,1,39,-9,41,0,18,-3);
        shape('#3dae68',-5,0,18,-20,52,-23,76,-14,99,15,65,-7,38,-12);
        shape('#9ed85b',-5,0,18,-20,52,-23,34,-16);
        c.restore();
      }
      disc('#794331',-4,9,7);disc('#ab6336',7,13,7);disc('#da8a42',9,10,3);
      c.restore();
    }
    function islet(x,y,s,flip){
      at(x,y,s,flip);
      shape('#b0f3db',-125,4,-43,-8,105,-4,137,6,36,12);
      shape('#398988',-118,3,-90,-16,-80,-49,-52,-57,-36,-30,-22,-76,20,-90,57,-67,66,-32,102,-24,119,4);
      shape('#216f79',-55,1,-36,-30,-22,-76,10,-84,5,-34,29,-20,18,3);
      shape('#5daf8c',17,-81,27,-49,53,-30,45,-62);
      shape('#54b76a',-31,-62,-21,-84,11,-98,49,-89,67,-64,48,-67,39,-59,22,-69,-10,-68,-17,-52);
      shape('#a6d861',-31,-62,-21,-84,11,-98,49,-89,11,-89);
      shape('#eacc86',-119,3,-88,-6,-17,-3,54,-10,119,4);
      palm(9,-93,.26,1);palm(25,-86,.21,-1);
      c.restore();
    }
    function pennant(x,y,s,finish=false){
      at(x,y,s);
      box('#71462e',-4,0,8,157);box('#e9b55d',-1,0,3,155);
      disc('#6d422d',0,-2,8);disc('#ffe692',1,-4,6);
      c.scale(finish?1:breeze<0?-1:1,1);
      const drift=finish?0:1-abs(breeze);
      const end=80-40*drift;
      const wave=z=>8+(6*drift+1)*sin(4*z-t*4)*z+drift*28*z;
      if(finish){
        for(let i=0;i<6;i++)for(let j=0;j<3;j++){
          const a=wave(i/6)+j*13,b=wave((i+1)/6)+j*13;
          shape((i+j)%2?'#153b49':'#fff9de',3+i*13,a,16+i*13,b,16+i*13,b+13,3+i*13,a+13);
        }
      } else {
        shape('#c33f2a',3,5,27,wave(.45),end,wave(1)+12,28,wave(.45)+23,3,32);
        shape('#ff783a',3,5,27,wave(.45),end,wave(1)+12,25,wave(.45)+9,3,18);
        shape('#fff7ca',11,9,19,10,19,29,11,30);
      }
      c.restore();
    }
    function barn(){
      at(61-scroll,330);
      box('#af5934',-88,-111,176,112);
      for(let i=-84;i<88;i+=16)box('#df8241',i,-111,12,112);
      shape('#693f33',-88,-100,-88,-126,0,-192,88,-126,88,-98);
      shape('#bf4d31',-88,-117,0,-187,88,-117);
      shape('#953631',-108,-113,0,-205,106,-113,98,-101,0,-179,-99,-101);
      shape('#ff8640',-108,-117,0,-205,106,-117,100,-111,0,-190,-101,-111);
      box('#fff0b0',-88,-113,176,10);box('#ffde94',-47,-95,94,96);
      box('#483539',-39,-86,78,87);
      box('#ffaa4b',-36,-51,72,52);
      shape('#ffdc94',-36,-51,-25,-51,36,-8,36,0,26,0,-36,-43);
      shape('#ffdc94',36,-51,25,-51,-36,-8,-36,0,-26,0,36,-43);
      disc('#ffdd91',0,-142,15);disc('#443644',0,-142,9);
      c.restore();
    }
    function lighthouse(x){
      at(x,300);
      shape('#226b68',-152,30,-94,-21,-36,-40,46,-46,112,-30,184,30);
      shape('#7eb854',-146,23,-85,-27,-3,-52,65,-47,126,-20,57,-21,-63,-7);
      shape('#fff1c8',-40,-30,-21,-166,21,-166,40,-30);
      shape('#e65037',-34,-74,-29,-108,29,-108,34,-74);
      shape('#e65037',-26,-133,-21,-166,21,-166,26,-133);
      shape('#693a4b39',-12,-30,1,-165,21,-165,40,-30);
      box('#163b4b',-33,-174,66,10);box('#26495a',-20,-208,40,36);
      box('#ffc353',-15,-202,30,22);box('#fff7aa',-12,-202,13,22);
      shape('#ab372b',-30,-207,0,-232,31,-207);
      shape('#fa6343',-30,-207,0,-232,9,-207);
      disc('#ffc661',0,-232,4);
      for(let y=-151;y<=-66;y+=36){disc('#224251',0,y,5);box('#224251',-5,y,10,8);}
      box('#7a4231',-12,-53,24,23);
      c.restore();
    }
    c.save(); c.scale(w/720,h/440);
    fade(0,'#42b7e7','#fceec6',226);
    const sun=553-170*p;
    disc('#fff7b551',sun,98,63);disc('#ffefac',sun,98,47);disc('#fff6c6',sun,96,44);
    for(let i=0;i<4;i++)cloud(tile(i*292+214-scroll*.049+t*1.6,1168)-166,91+i%3*28,.72+i%2*.27);
    at(364-285*p,231,.91);
    for(let i=0;i<6;i++){
      const n=tile(t*.32+i/6,1);
      c.globalAlpha=(1-n)*.75;
      disc('#fff7db',n*65+sin(n*8)*7,-126-n*85,9+n*16);
    }
    c.globalAlpha=1;
    shape('#568b96',-227,0,-124,-42,-86,-58,-19,-129,19,-129,74,-68,142,-25,248,0);
    shape('#87b3a5',-202,0,-92,-42,-15,-125,16,-125,53,-43,111,0);
    shape('#659798',-63,-51,-16,-122,-31,-54,-83,-10);
    shape('#d9c2a1',-49,-97,-19,-129,19,-129,50,-95,24,-110,16,-98,2,-119,-19,-110,-19,-90,-28,-107);
    shape('#f68c54',-22,-128,-1,-133,19,-129,28,-116,13,-125,-10,-123,-31,-106);
    c.restore();
    for(let i=0;i<6;i++){
      const x=tile(i*238+30-scroll*.085,1428)-220;
      shape(i%2?'#66ac9c':'#76b8a2',x,226,x+55,190,x+89,184,x+112,161+i%3*9,x+147,171,x+204,211,x+281,226);
    }
    fade(219,'#16899d','#5adde0',149);
    for(let i=0;i<9;i++){
      const x=tile(scroll*-.13+237*i+95+t*.8,975)-120,y=219+(i*29)%80;
      box('#9cf3dd88',x,y,i%3*22+27,2);
    }
    for(let i=0;i<12;i++){
      const y=222+i*8;
      box('#fff8bf91',sun+cos(i*42+t*1.8)*28-17,y,51+sin(i*3+t)*24,3);
    }
    for(let j=0;j<3;j++)islet(tile(214+562*j-scroll*.214,1686)-135,247+18*(j%2),j===1?.93:.61,j%2?-1:1);
    for(let j=0;j<4;j++){
      const x=tile(147+89*j-scroll*.095+t*7,820)-43,y=77+j%3*21+sin(t*.72+j)*5;
      const wing=sin(t*3+j)*5;
      shape('#285368',x-14,y-6+wing,x-4,y-4,x,y-1,x+6,y-5,x+15,y-4+wing,x+7,y-2,x,y+4,x-6,y-1);
    }
    for(let j=0;j<32;j++){
      const x=tile(113*j-scroll*.33+sin(j+t)*9,842)-90,y=261+(j*47)%87;
      shape(j%3?'#d8fbde99':'#1eaeb8',x,y,x+13,y-3,x+27,y,x+56,y,x+32,y+3,x+18,y+1);
    }
    const lx=570+(1-p)*1510;
    if(lx<895)lighthouse(lx);
    for(const a of [212,737,852,1390,1750,3380,3510,4060,4480,4640]){
      const x=a-scroll;
      if(x>-137&&x<857)palm(x,337,.69+tile(a*.041, .46),a%4<2?1:-1);
    }
    if(scroll<180)barn();
    // Seawater between the trestles, with progressively deeper turquoise.
    fade(341,'#52d4c9','#087c9c',99);
    for(let j=0;j<12;j++){
      const x=tile(159*j-scroll*.52,899)-140,y=369+(j*13)%70;
      shape('#9bebda',x,y,x+22,y-4,x+62,y,x+99,y,x+60,y+4);
    }
    const left=jetty-scroll,right=land-scroll;
    if(left<720&&right>0){
      box('#633e36',left,350,land-jetty,27);
      for(let i=max(0,floor(-left/150));i<10&&left+i*150<=720;i++){
        const x=left+i*150;
        shape('#603f38',x,368,x+20,368,x+87,411,x+145,368,x+150,378,x+97,420,x+130,440,x+109,440,x+84,425,x+59,440,x+39,440,x+72,416,x,378);
        box('#865636',x-7,313,21,128);box('#d58a48',x-7,313,7,128);
        box('#ffd481',x-8,311,23,6);box('#553b35',x-8,324,23,10);
        box('#f5ca7a',x-9,325,25,3);box('#f5ca7a',x-9,330,25,3);
      }
      for(let i=max(0,floor(-left/50));i<30&&left+i*50<=720;i++){
        const x=left+i*50;
        box('#905132',x,349,50,16);box('#c77839',x,349,47,13);
        shape(i%2?'#f0aa51':'#ffd071',x+3,330,x+49,330,x+47,349,x,349);
        box('#ffdf8a',x,347,47,3);disc('#915731',x+8,338,2);
      }
    }
    function cliff(a,b){
      if(a>720||b<0)return;
      c.save();c.beginPath();c.rect(a,305,b-a,145);c.clip();
      box('#46383a',0,328,720,114);
      for(let i=floor(scroll/102)-1;i*102-scroll<720;i++){
        const x=i*102-scroll;
        shape('#824836',x,348,x+76,348,x+102,382,x+84,411,x+27,439,x-3,407);
        shape('#a86037',x,348,x+76,348,x+102,382,x+28,400,x-3,407);
        shape('#6d4034',x+28,400,x+102,382,x+84,411,x+27,439);
        shape('#b7733d',x+7,384,x+49,370,x+61,382,x+29,390);
      }
      box('#4f823e',0,324,720,48);box('#9bd048',0,324,720,39);box('#deb05b',0,331,720,25);
      box('#ffe083',0,335,720,16);
      for(let i=floor(scroll/58)-1;i*58-scroll<720;i++){
        const x=i*58-scroll;
        shape('#75ab39',x,326,x+4,315,x+10,321,x+15,309,x+14,320,x+27,316,x+19,326);
        shape('#be7b3d',x+4,347,x+13,344,x+26,347);
        box('#efb351',x+32,336,19,3);
        shape('#719832',x,359,x+28,363,x+16,375,x+7,368,x,373);
        shape('#a0d044',x+20,353,x+54,356,x+40,362);
      }
      c.restore();
    }
    cliff(-scroll-20,left);cliff(right,right+2150);
    for(const a of [92,692,1270,1840,2340,2840,3370,3930,4450]){
      const x=a-scroll;
      if(x>-90&&x<810)pennant(x,225,.68);
    }
    if(scroll>4250)pennant(4985-scroll,188,1,true);
    for(let i=0;i<4;i++){
      const x=tile(i*295+219-scroll*1.28,1180)-180;
      if(x>735 || (x>left-110&&x<right))continue;
      at(x,440,.7+tile(i*.321,.52));
      shape('#16524e',0,0,-13,-32,10,-16,13,-57,29,-21,56,-48,42,-20,72,-31,47,0);
      shape('#096455',13,-57,30,-15,56,-48,32,0);
      shape('#3a8670',-13,-32,23,-3,12,-5);
      shape('#263e43',49,0,65,-23,97,-33,130,0);
      shape('#476865',65,-23,97,-33,85,-11,49,0);
      c.restore();
    }
    c.restore();
  };
})();
