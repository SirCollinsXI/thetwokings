/* Side-view mounts, all lengths in local stage units. The ground is y=0.
   The caller owns the world transform, clock and ground shadow. */
(() => {
  'use strict';
  const ink='#142f38', cream='#fff1bc', tan='#d9994b', red='#ef5734';
  const palettes={
    triceratops:['#419979','#7dce83','#246861','#174752','#cbdf8c'],
    raptor:['#dc6433','#ffa640','#a13d2a','#6e3231','#ffda86'],
    trex:['#456fa4','#74b1d6','#2b486e','#1c344f','#a6d9cd']
  };
  window.drawDino=function drawDino(c,kind,phase,lean=0,hurt=0,wind=0,reduce=false) {
    const tri=kind==='triceratops', rex=kind==='trex', swift=!rex&&!tri;
    const [skin,light,dark,far,belly]=palettes[kind]||palettes.raptor;
    const a=reduce ? .7 : phase;
    const sin=Math.sin, cos=Math.cos;
    const beat=sin(2*a), sway=sin(a), rock=reduce?0:1;
    const tilt=Math.max(-1,Math.min(1,lean));
    const shock=reduce?0:hurt;
    const cy=(tri?-66:rex?-80:-75)+(tri?2:3)*beat*rock+shock*5;
    const seat=tri?-35:rex?-31:-23;
    c.save();
    c.lineJoin='round'; c.lineCap='round';
    function path(fill,width,x,y,...p) {
      c.beginPath(); c.moveTo(x,y);
      for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
      if(fill){c.closePath();c.fillStyle=fill;c.fill();}
      if(width){c.strokeStyle=ink;c.lineWidth=width;c.stroke();}
    }
    const patch=(fill,...pts)=>path(fill,0,...pts);
    const shape=(fill,...pts)=>path(fill,3,...pts);
    function line(color,width,x,y,...p){
      c.beginPath();c.moveTo(x,y);
      for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
      c.strokeStyle=color;c.lineWidth=width;c.stroke();
    }
    function disk(x,y,r,col){
      c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fillStyle=col;c.fill();
    }
    function at(x,y,r=0){c.save(); c.translate(x,y); if(r)c.rotate(r);}
    function eye(x,y,r){
      disk(x,y,r+2,ink);disk(x,y,r,'#ffd44b');disk(x+1.6,y+.5,r*.70,ink);
      disk(x+2.6,y-2,1.9,'white');
      line(ink,3.8,x-r-3,y-r-5,x+1,y-r-1,x+r+1,y-r-2);
    }
    // A planted foot travels backwards with the ground. On the other
    // half-cycle the toes come up and the heel folds towards the hip.
    function leg(x,offset,near,front=false){
      const t=a+offset, push=cos(t), up=Math.max(0,-sin(t));
      const stride=tri?17:swift?34:27;
      const foot=x+stride*push+(tri?0:4);
      const base=-cy-(near?0:4)-up*(tri?12:swift?23:19);
      const knee=x+push*stride*.30+(tri?(front?-6:7):16)+up*7;
      const ky=tri?31-up*4:24-up*9;
      const heel=tri?foot-3:x-10+push*stride*.75-up*9;
      const hy=tri?base-14:Math.max(ky+11,base-28-up*3);
      const tone=near?skin:dark, shadow=near?dark:far;
      const thigh=tri?14:swift?12:18;
      const w=swift?5:tri?9:7;
      // Preserve shin depth when the hock folds parallel to the back.
      if(!tri){
        const radius=swift?10:14;
        line(ink,radius+4,knee,ky,heel,hy);
        line(shadow,radius,knee,ky,heel,hy);
      }
      shape(shadow,x-thigh,0,x+thigh,-1,knee+10,ky,knee+8,ky+5,
        heel+w,hy+2,foot+w,base-9,foot+w+8,base-5,foot+w+9,base,foot-w-3,base,
        foot-w,base-11,heel-w,hy,knee-12,ky+5,x-thigh,14);
      if(!tri)line(shadow,swift?10:14,knee,ky,heel,hy);
      patch(tone,x-thigh+1,-2,x+thigh-1,-1,knee+8,ky,knee-2,ky+8,knee-10,ky);
      if(near){
        patch(light,x-7,-3,x+thigh-1,-1,knee+8,ky,knee,ky-4);
        patch(skin,heel-w+3,hy,heel+w-2,hy+1,foot+w-2,base-10,foot-2,base-7);
        line(dark,3,x-8,6,x,10,x-5,12);
        patch(cream,foot+w+1,base-7,foot+w+7,base-2,foot+w,base-2);
        patch(cream,foot+w-6,base-6,foot+w-2,base-2,foot+w-8,base-2);
        if(swift)shape(cream,foot+3,base-7,foot+10,base-16,foot+14,base-17,foot+11,base-11,foot+9,base-6);
      }
    }
    at(0,cy);
    const hip=tri?-45:-29;
    leg(hip+8,Math.PI,false);
    if(tri)leg(48,0,false,true);
    // Tail hinge is covered by the flank.
    at(-48,0,rock*.07*sin(a-.8)+.06*tilt);
    if(tri){
      shape(dark,8,-20,-22,-9,-51,-7,-91,-20,-61,2,-31,13,6,16);
      patch(light,-1,-18,-25,-7,-53,-5,-80,-15,-57,-1,-20,1);
    }else{
      shape(skin,3,-22,-27,-12,-56,-10,-92,-23,-72,-5,-51,6,-17,13,4,19);
      patch(light,1,-20,-26,-10,-55,-8,-83,-18,-55,-3,-9,-1);
      patch(dark,-50,-8,-38,3,-35,-8,-27,-9,-19,7,-11,-13);
      if(swift)patch('#148c91',-62,-14,-89,-25,-75,-12,-89,-14,-65,-3);
    }
    c.restore();
    if(tri){
      shape(skin,-76,-8,-60,-25,-27,-36,8,-35,44,-26,68,-7,65,13,42,27,1,31,-43,26,-67,16);
      patch(belly,-52,14,-16,19,21,16,54,10,42,25,1,29,-43,24);
      patch(light,-70,-10,-57,-24,-26,-34,11,-33,45,-23,10,-16,-15,-21,-48,-14);
      patch(dark,-58,-22,-48,-12,-45,-27,-35,-30,-24,-14,-20,-33);
      patch(dark,13,-30,20,-13,28,-27,34,-26,37,-16,43,-23);
      leg(hip,0,true);leg(39,Math.PI,true,true);
    }else{
      const high=rex?-32:-24;
      shape(skin,-64,-13,-37,high,-7,high,21,high+5,38,high-3,58,-58,86,-49,69,-22,49,6,20,20,-13,23,-49,15,-62,0);
      patch(light,-58,-14,-36,high+2,-8,high+2,25,high+7,41,high-3,57,-54,51,-25,27,-11,-22,-16);
      patch(belly,-34,8,-4,12,25,5,44,-7,60,-34,72,-32,48,5,20,18,-13,21);
      patch(dark,-52,-20,-47,-7,-41,-26,-32,high,-22,-13,-17,high,4,high+4,17,-9,21,high+6);
      leg(hip,0,true);
      at(27,-5,.13*rock*cos(a));
      const fore=swift?24:16;
      shape(dark,-2,-5,9,0,10,fore-5,21,fore-11,26,fore-5,17,fore-3,6,fore+3,-2,7);
      patch(skin,-1,-5,7,0,6,fore-1,1,9);
      line(cream,2,20,fore-8,26,fore-4);
      c.restore();
    }
    // Neck, facial planes, harness and species-specific profile.
    const hx=tri?76:rex?87:78, hy=(tri?-4:rex?-48:-51)+rock*3*sin(2*a-.9);
    at(hx,hy,.05*rock*cos(2*a)+shock*.13);
    if(tri){
      shape(cream,-30,-55,-42,-83,-21,-72,-15,-91,-4,-74,15,-82,15,-54);
      shape('#dd782f',-12,14,-39,-9,-52,-39,-48,-64,-34,-74,-22,-72,-11,-80,2,-76,12,-63,20,-38,12,-7);
      patch('#ffbb48',-10,3,-46,-43,-43,-60,-30,-69,-10,-74,5,-67,15,-42);
      patch('#a04629',-11,-9,-41,-47,-34,-54,-21,-39,-23,-60,-13,-64,-7,-38,0,-58,7,-51,-4,-13);
      shape(cream,7,-30,20,-59,52,-77,32,-53,25,-31);
      shape(skin,-15,-33,5,-47,27,-40,42,-19,55,-16,63,-7,57,10,32,24,7,23,-11,11);
      patch(light,-11,-32,7,-45,27,-37,40,-18,17,-24,-5,-17);
      patch(belly,-4,7,24,10,54,4,38,19,16,23,4,20);
      shape(cream,-9,-39,6,-52,38,-72,20,-47,3,-32);
      shape(cream,38,-17,57,-36,56,-14);
      shape(tan,49,-6,63,-9,65,0,56,12,55,5,49,4);
      line(ink,2.6,22,3,32,8,56,4);
      eye(18,-16,6.6);
      disk(43,-8,2.3,ink);
    }else if(rex){
      shape(skin,-35,-14,-22,-39,-1,-47,25,-41,48,-32,55,-15,51,-4,19,-6,3,9,-9,21,-24,14);
      patch(light,-31,-16,-21,-37,-2,-44,27,-38,43,-29,13,-31,2,-23,-18,-25);
      patch(dark,-30,-9,-20,-20,-7,-3,-16,13,-25,9);
      patch(ink,2,0,51,-6,38,15,4,16);
      shape(belly,-9,5,4,2,14,9,45,6,43,15,18,24,0,19,-9,14);
      for(let i=0;i<4;i++){const x=10+i*10;patch(cream,x,-5,x+9,-5,x+5,i%2?3:6);}
      eye(-4,-22,7.3);
      disk(39,-20,3.2,ink);
      line(dark,3,28,-23,34,-27);
    }else{
      shape('#156771',-13,-15,-45,-20,-28,-26,-51,-40,-27,-39,-36,-52,-5,-40,-7,-50,13,-29);
      patch('#35c1b6',-37,-36,-11,-33,-20,-42,6,-29,-10,-22);
      shape(skin,-26,-5,-20,-25,-5,-32,10,-31,24,-20,51,-13,59,-3,49,4,16,3,0,13,-14,10);
      patch(light,-20,-21,-4,-30,9,-29,24,-18,46,-12,14,-13,-2,-17);
      shape(belly,-12,3,4,0,22,4,54,0,46,9,21,12,3,15);
      eye(3,-14,6);
      disk(45,-6,2.4,ink);
    }
    const bit=tri?1:-16;
    line('#683923',6,bit-11,-31,bit+1,6,bit+14,12);
    line('#edab57',2,bit-11,-32,bit+1,6,bit+14,12);
    disk(bit+3,6,5,ink); disk(bit+3,6,3.1,'#ffcb63');
    c.restore();
    // Saddle blanket on top of the rib cage. The leg keeps its stirrup
    // while the rider's torso shifts around the hip, independent of gait.
    const x=-13,y=seat+1;
    at(x,y);
    shape('#af362b',-25,-4,23,-5,25,18,5,37,-23,23);
    line('#f4bf55',3,-21,18,5,31,20,16);
    shape('#63372c',-24,-10,-17,-12,-8,-6,16,-7,23,-14,28,-9,24,5,-19,7);
    patch('#b06b40',-22,-9,-14,-7,18,-5,24,-11,23,-2,-13,0);
    c.restore();
    const rot=.70*tilt-.04+rock*.03*cos(2*a);
    const handX=x+27+12*tilt, handY=y-20+12*tilt;
    const ringX=hx+bit+3;
    line(ink,3.7,handX,handY,(ringX+handX)/2,Math.max(hy,handY)+11,ringX,hy+6);
    line('#e4aa59',1.8,handX,handY,(ringX+handX)/2,Math.max(hy,handY)+11,ringX,hy+6);
    at(x,y-5,rot);
    const flutter=rock*sin(4*a);
    const trail=-54+wind*13;
    shape(red,-9,-39,trail*.62,-43+flutter*3,trail,-51+wind*12,trail+9,-37+flutter*4,trail-6,-30+wind*8,-29,-30+flutter*3,-8,-29);
    patch('#ff9241',-12,-36,trail+13,-39+flutter*3,trail-1,-47+wind*12,-30,-41+flutter*3);
    // The free hand moves opposite the lean.
    const elbow=-22-6*tilt, reach=-33-8*tilt;
    line(ink,11,-10,-29,elbow,-23,reach,-28+tilt*7);
    line('#e49338',7,-10,-29,elbow,-23,reach,-28+tilt*7);
    disk(reach,-28+tilt*7,5.5,ink);disk(reach,-28+tilt*7,3.7,'#ffbe81');
    shape('#ffbd43',-12,-3,-14,-25,-8,-37,9,-37,13,-23,10,-2,0,4);
    patch('#e08528',-12,-5,-12,-27,-4,-24,-2,-3);
    line(ink,5,-11,-4,10,-4);
    shape('#fa5834',-15,-39,8,-38,14,-32,3,-26,-13,-32);
    // Adventure helmet with amber flight goggles.
    at(0,-53,-rot*.4);
    shape('#ffc08a',-14,-7,14,-8,17,3,13,13,1,17,-11,12,-16,5);
    patch('#d88152',-11,4,0,16,-10,11);
    shape('#334a58',-17,6,-19,-9,-12,-20,-4,-24,8,-23,18,-15,21,-5,13,-4,8,-6,-2,-2,-9,7);
    patch('#5a7880',-16,-11,-11,-19,0,-22,12,-18,-3,-17,-12,-9);
    line('#e69733',5,-16,-6,2,-10,15,-11);
    shape('#76d4d7',0,-14,10,-17,19,-15,19,-7,7,-5,1,-8);
    line('#d9f9e1',2,5,-10,10,-14);
    disk(-10,6,5,ink);disk(-10,6,3.4,'#e49355');
    if(hurt>.5)line(ink,2.8,5,1,10,3,6,5);
    else disk(9,2,2.35,ink);
    line(ink,1.8,7,9,10,10,13,8);
    c.restore();
    c.restore();
    // Arm reaches the reins even in the outer balance positions.
    const sx=x-4*cos(rot)+25*sin(rot),sy=y-5-4*sin(rot)-25*cos(rot);
    const ex=(sx+handX)/2-2,ey=(sy+handY)/2+9;
    line(ink,12,sx,sy,ex,ey,handX,handY);
    line('#ffcd56',7,sx,sy,ex,ey,handX,handY);
    disk(handX,handY,6.1,ink);disk(handX,handY,4.2,'#ffba80');
    line(ink,15,x-4,y-4,x+14,y+3,x+6,y+21);
    line('#41678b',10,x-4,y-4,x+14,y+3,x+6,y+21);
    shape('#64382a',x+2,y+14,x+12,y+17,x+10,y+23,x+18,y+28,x+17,y+32,x-5,y+29);
    line('#e0b56c',3,x-3,y+30,x+16,y+33);
    c.restore(); c.restore();
  };
})();
