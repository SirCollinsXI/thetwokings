/* A fixed-step stunt. Positions, shoe contact and joint lengths are in
   coast-canvas pixels. No random calls or wall-clock input during a replay. */
(() => {
  'use strict';
  const {sin,cos,hypot,PI,min,max,atan2}=Math, h=1/120, floor=350;
  const clamp=(t,a=0,b=1)=>max(a,min(b,t));
  const ease=t=>clamp(t)**2*(3-2*clamp(t));
  // Hip, shoulder, head, far elbow/wrist, near elbow/wrist, two knees/boots.
  const bones=[[0,1,43],[1,2,24],[1,3,26],[3,4,27],[1,5,26],[5,6,27],
    [0,7,26],[7,8,27],[0,9,26],[9,10,27]];
  // Bounds on the signed turn from incoming to outgoing bone in radians.
  const bends=[[0,1,2,-.68,.73],[1,3,4,-2.61,.12],[1,5,6,-2.61,.12],
    [0,7,8,-.11,2.52],[0,9,10,-.11,2.52],[1,0,7,-2.42,.61],[1,0,9,-2.42,.61]];

  function make(seed) {
    const {kind,phase=0,wind=0,lean=0}=seed;
    const d=seed.side<0?-1:1, e=clamp(seed.energy||0), tri=kind==='triceratops', rex=kind==='trex';
    const cy=(tri?-66:rex?-80:-75)+(tri?2:3)*sin(2*phase);
    const style=seed.style||'classic', modern=style!=='classic';
    const miss=modern&&seed.miss===true, mud=modern&&!!seed.mud;
    const height=seed.lift||0;
    const x0=miss ? 289+clamp(seed.offset||0,-110,110) : 305+1.27*(-13+d*35);
    const y0=350-height+(miss ? -130 : 1.27*(cy+(tri?-35:rex?-31:-23)+32));
    const goal=497+e*27+(tri?-6:rex?8:17)+d*6+lean*3-(miss&&x0<255?42:0);
    const action=!modern?'classic':miss?'miss':kind==='raptor'&&d<0?'tail':
      e>.61?'flip':mud?'bog':'roll';
    const p=[];
    function point(x,y,r,mass) {
      p.push({x:x0+x*1.27,y:y0+y*1.27,r,w:1/mass});
    }
    point(0,0,13,4);
    if(miss){
      point(d*5,-33,15,4);point(d*9,-52,24,2.6);
      point(-14,-29,7,1);point(-27,-43,7,.65);
      point(21,-22,7,1);point(37,-34,7,.65);
      point(-2,20,8,1.3);point(-19,32,10,1);
      point(18,9,8,1.3);point(23,29,10,1);
    }else{
      point(29*d,-17,15,4); point(45*d,-27,24,2.6);
      point(10*d,-25,7,1); point(-10*d,-33,7,.65);
      point(d>0?34:-46,d>0?3:-5,7,1); point(52*d,13,7,.65);
      point(d>0?19:18,d>0?9:-9,8,1.3); point(d>0?24:34,d>0?29:4,10,1);
      point(d>0?4:14,d>0?20:15,8,1.3); point(-8*d,36,10,1);
    }
    // Relax the last handhold without treating constraint correction as speed.
    for(let j=0;j<12;j++){
      for(const [a,b,c,lo,hi] of bends)bend(p[a],p[b],p[c],lo,hi);
      for(const [a,b,len] of bones)restrict(p[a],p[b],len);
    }
    let cx=0,cy0=0,m=0;
    for(const a of p){cx+=a.x/a.w;cy0+=a.y/a.w;m+=1/a.w;}
    cx/=m;cy0/=m;
    // Launch from the saddle with conserved linear and angular momentum.
    const lift=miss?-152:action==='tail'?146:action==='roll'?230+135*e:
      action==='bog'?305:350+e*62+(rex?16:0);
    const flight=(lift+Math.sqrt(lift**2+2400*(313-cy0)))/1200;
    const vx=action==='tail'?385:(goal-cx-22)/(flight+(miss ? .17 : 0))+wind*10;
    const spin=d*(miss?7+e*3:action==='tail'?1.7:action==='roll'?(2.3+e*2.7)/flight:
      action==='bog'?3.5/flight:action==='flip'?(9.8+e)/flight:(d>0?7.95:7.2)/flight);
    for(const a of p){
      a.ox=a.x-(vx-spin*(a.y-cy0))*h;
      a.oy=a.y-(-lift+spin*(a.x-cx))*h;
    }
    return {p,goal,side:d,time:0,ticks:0,carry:0,hit:false,landed:false,style,action,mud,phase,height,spin,
      tilt:atan2(p[1].x-p[0].x,p[0].y-p[1].y),
      focus:{x:x0,y:y0},nut:{x:goal-48,y:114},impact:0,contact:0};
  }

  function restrict(a,b,len){
    const dx=b.x-a.x,dy=b.y-a.y,d=hypot(dx,dy)||1;
    const f=(d-len)/(d*(a.w+b.w));
    a.x+=dx*f*a.w;a.y+=dy*f*a.w;b.x-=dx*f*b.w;b.y-=dy*f*b.w;
  }
  function bend(a,b,c,lo,hi,shortest=false){
    const x=b.x-a.x,y=b.y-a.y,u=c.x-b.x,v=c.y-b.y;
    let r=atan2(x*v-y*u,x*u+y*v);
    if(shortest){
      const mid=(hi+lo)/2;
      if(r-mid>PI)r-=2*PI;
      if(r-mid<-PI)r+=2*PI;
    }
    if(r>=lo&&r<=hi)return;
    const turn=(clamp(r,lo,hi)-r)*.78, s=sin(turn),q=cos(turn);
    const dx=u*(q-1)-v*s,dy=v*(q-1)+u*s;
    // Counter-displace both neighbours to avoid an artificial launch impulse.
    const f=1/(1+c.w/a.w+c.w/b.w);
    a.x-=dx*f;a.y-=dy*f;b.x-=dx*f;b.y-=dy*f;c.x+=dx*(1-f);c.y+=dy*(1-f);
  }

  function tick(r){
    const t=r.time=++r.ticks*h,p=r.p,head=p[2];
    // After the roll the rider props up on one elbow and looks at the tree.
    const brace=ease((t-1.02)/.36), blink=r.hit?t-r.contact:0;
    const flinch=r.hit?sin(clamp(blink/.38)*PI)*13:0;
    const dip=r.style==='gull'?-flinch*.62:flinch, recoil=r.style==='fish'?flinch:0;
    const targets=[[0,337],[-35-recoil*.5,313+dip],[-48-recoil,292+dip],[-53,331],[-78,343],
      [-9,306+flinch],[12,322],[26,334],[52,340],[21,321],[39,340]];
    for(let i=0;i<p.length;i++){
      const a=p[i],tx=targets[i][0]+r.goal,ty=targets[i][1];
      const drag=.9996-brace*.201-(r.landed&&r.mud&&!brace ? .12 : 0);
      const dx=(a.x-a.ox)*drag,dy=(a.y-a.oy)*drag;
      a.ox=a.x; a.oy=a.y;
      a.x+=dx+brace*.021*(tx-a.x);
      a.y+=dy+1200*h*h*(1-brace)+brace*.021*(ty-a.y);
    }
    // The tucked somersault keeps the initial angular speed until
    // touchdown. Rotate about the centre of mass, never its trajectory.
    if(r.action==='flip'&&!r.landed){
      let x=0,y=0,m=0;
      for(const a of p){x+=a.x/a.w;y+=a.y/a.w;m+=1/a.w;}
      x/=m;y/=m;
      const error=r.tilt+t*r.spin-atan2(p[1].x-p[0].x,p[0].y-p[1].y);
      const delta=.31*atan2(sin(error),cos(error)),u=cos(delta),v=sin(delta);
      for(const a of p){
        const dx=a.x-x,dy=a.y-y;
        a.x=x+u*dx-v*dy;a.y=y+v*dx+u*dy;
      }
    }
    // The Raptor races on at 490 canvas pixels/s. The glove follows
    // the moving tail, slips towards its tip, then loses the last scale.
    const tail=r.action==='tail'&&t<=.55;
    const reach=tail?ease(t/.45):0;
    const tailX=256+490*t-96*reach;
    const tailY=227+14*sin(reach*PI)-5*sin(r.phase+t*2*PI*2.55)-r.height*(1-ease(t/.3));
    if(r.action==='tail'&&r.ticks===67){
      const impulse=(r.goal-p[0].x-10)/.35-(p[0].x-p[0].ox)/h;
      for(const a of p){a.ox-=impulse*h;a.oy-=75*h;}
    }
    for(let j=0;j<6;j++){
      if(tail){p[4].x=tailX;p[4].y=tailY;}
      for(const [a,b,c,lo,hi] of bends)bend(p[a],p[b],p[c],lo,hi,r.style!=='classic');
      for(const [a,b,len] of bones)restrict(p[a],p[b],len);
      for(const a of p){
        if(a.y<floor-a.r)continue;
        if(!r.landed){r.landed=true;r.impact=t;r.dust=a.x;}
        const vy=a.y-a.oy;
        a.y=floor-a.r;
        if(vy>0){a.oy=a.y+vy*(r.mud ? .03 : .23);a.ox+=(r.mud ? .56 : .15)*(a.x-a.ox);}
      }
    }
    if(r.style!=='classic'){
      // Momentum introduced by positional corrections is damped after
      // floor contact, so a trapped boot cannot catapult the rider.
      for(const a of p){
        const vy=a.y-a.oy,vx=a.x-a.ox;
        const cap=r.landed ? 4.7 : 9.5;
        const damping=min(1,cap/(hypot(vx,vy)||1));
        a.ox=a.x-vx*damping;
        a.oy=a.y-max(vy*damping,r.landed ? -1.7 : -9.5);
      }
    }
    // A wobble, a gravity-driven fall, then a short ricochet off the helmet.
    const n=r.nut,drop=1.94;
    if(r.style==='fish'||r.style==='gull'){
      if(!r.hit&&r.ticks>=288){
        r.hit=true;r.contact=t;
        if(r.style==='fish')head.ox=head.x+4;
        else head.oy=head.y+1.8;
      }
    }else if(t<drop){
      const shake=ease((t-1.3)/.45);
      n.x=r.goal-48+shake*6*sin((t-drop)*34);n.y=114+shake*5*sin(t*22);
    }else if(!r.hit){
      n.y=114+650*(t-drop)**2;
      if(n.y>=head.y-41){
        r.hit=true;r.contact=t;
        n.y=head.y-41;n.vy=-316;n.vx=-153;
        head.oy=head.y-3.6;
      }
    }else{
      n.vy+=1250*h;
      n.x+=n.vx*h; n.y+=n.vy*h;
      if(n.y>333){n.y=333;n.vy*=-.34;n.vx*=.79;}
    }
    r.focus.x+=(p[0].x*.58+head.x*.42-r.focus.x)*.11;
    r.focus.y+=((p[0].y+head.y)*.5-r.focus.y)*.11;
  }
  function step(r,dt){
    if(!(dt>0)||!Number.isFinite(dt))return;
    r.carry+=dt;
    while(r.carry+1e-10>=h&&r.ticks<456){tick(r);r.carry-=h;}
  }
  const ink='#142f38',dark='#68402d',cream='#fff0bb';
  function poly(c,fill,w,...xy){
    c.beginPath();c.moveTo(xy[0],xy[1]);
    for(let i=2;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1]);
    c.closePath();c.fillStyle=fill;c.fill();
    if(w){c.strokeStyle=ink;c.lineWidth=w;c.stroke();}
  }
  function line(c,col,w,...xy){
    c.beginPath();c.moveTo(xy[0],xy[1]);
    for(let i=2;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1]);
    c.strokeStyle=col;c.lineWidth=w;c.stroke();
  }
  function disc(c,x,y,rad,col,ry=rad){
    c.beginPath();c.ellipse(x,y,rad,ry,0,0,2*PI);c.fillStyle=col;c.fill();
  }
  function at(c,x,y,a=0,s=1){
    c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);
  }
  function palmX(r){return r.goal-48+211*(1-ease(r.time/.89));}
  function back(c,r){
    if(r.style==='fish'||r.style==='gull'){
      disc(c,r.p[0].x,351,61,'#431f1a42',7);return;
    }
    // Curved ridged trunk and wind-shaken fan of leaves.
    const t=r.time, px=palmX(r);
    const wobble=ease((t-1.26)/.34)*(1-ease((t-1.91)/.31))*sin((t-1.94)*34);
    at(c,px,91);c.lineJoin='round';
    poly(c,'#804427',2,5,0,39,26,75,68,99,129,122,244,81,244,81,176,68,113,49,66,2,18);
    poly(c,'#d58b48',0,8,7,32,28,66,70,91,137,108,239,83,242,84,170,70,112,53,63);
    for(let i=1;i<=7;i++){
      const y=30*i,x=[0,17,45,61,72,78,83,83][i],w=[0,18,19,18,20,22,25,30][i];
      poly(c,'#88492e',0,x,y,x+w,y-8,x+w+2,y-2,x+2,y+7);
      line(c,'#ffb959',2,x+1,y+8,x+13,y+1);
    }
    for(const mirror of [-1,1]){
      c.save();c.scale(mirror,1);
      for(const [a,s] of [[-.7,.93],[.38,1.08],[-.13,1.32]]){
        at(c,0,8,a+mirror*(.052*wobble+.014*sin(t*3)),s);
        poly(c,'#08776a',1,-6,3,14,-26,55,-32,83,-24,119,15,99,8,84,-4,90,7,
          71,2,57,-12,62,1,44,-2,32,-14,33,-6,8,4);
        poly(c,'#41b66e',0,0,-2,16,-24,55,-31,81,-23,108,3,75,-14,41,-14);
        poly(c,'#acdd54',0,7,-9,16,-24,56,-31,35,-22);
        c.restore();
      }
      c.restore();
    }
    disc(c,19,14,12,dark);disc(c,22,10,7,'#ad6332');
    disc(c,-16,11,11,dark);disc(c,-17,8,7,'#b06937');
    for(let i=0;i<5;i++){
      const x=75+i*11,d=i%2===0?-1:1;
      poly(c,i%2?'#13624d':'#3aa463',0,x,244,x+d*22,225,x+4,233,x+4,209,x+15,244);
    }
    c.restore();
    disc(c,r.p[0].x,351,61,'#431f1a42',7);
  }

  function helmet(c){
    poly(c,'#334a58',3,-17,6,-19,-9,-12,-20,-4,-24,8,-23,18,-15,21,-5,13,-4,8,-6,-2,-2,-9,7);
    poly(c,'#5a7880',0,-16,-11,-11,-19,0,-22,12,-18,-3,-17,-12,-9);
    line(c,'#e69733',5,-16,-6,2,-10,15,-11);
    poly(c,'#76d4d7',3,0,-14,10,-17,19,-15,19,-7,7,-5,1,-8);
    line(c,'#d9f9e1',2,5,-10,10,-14);
    disc(c,-10,6,5,ink);disc(c,-10,6,3.4,'#e49355');
  }

  function rider(c,r,reduce){
    const p=r.p,[hip,shoulder,head]=p,t=r.time;
    const angle=(a,b)=>atan2(b.x-a.x,a.y-b.y);
    const rot=angle(hip,shoulder), look=angle(shoulder,head);
    const part=(a,b,d,col,w)=>{
      const args=[a.x,a.y,b.x,b.y,d.x,d.y];
      line(c,ink,w+6,...args);line(c,col,w,...args);
    };
    function arm(i,far){
      const hand=p[i+1];
      part(shoulder,p[i],hand,far?'#c67331':'#ffce56',10);
      disc(c,hand.x,hand.y,8,ink);disc(c,hand.x,hand.y,5.2,far?'#ea9251':'#ffbe81');
    }
    function leg(i,far){
      const foot=p[i+1];
      part(hip,p[i],foot,far?'#284660':'#41678b',13);
      at(c,foot.x,foot.y,angle(foot,p[i]),1.2);
      poly(c,far?'#432e29':'#77432c',2.8,-6,-10,5,-11,6,-3,15,2,14,7,-7,7);
      line(c,'#ebaf61',3,-6,5,13,5);
      c.restore();
    }
    arm(3,true);leg(7,true);
    at(c,hip.x,hip.y,rot,1.27);
    const flutter=reduce?0:sin(t*22)*5;
    const tail=-49-(1-ease(t/1.3))*11;
    at(c,-8,-31,ease((t-1.09)/.47)*.76);c.translate(8,31);
    poly(c,'#f7512f',2,-4,-38,-34,-43+flutter,tail,-50,tail+4,-38,tail-8,-31+flutter,-8,-28);
    poly(c,'#ff9952',0,-7,-37,tail+5,-46+flutter,tail+9,-40,-23,-36);
    c.restore();
    poly(c,'#ffbd43',3,-12,-3,-14,-25,-8,-37,9,-37,13,-23,10,-2,0,4);
    poly(c,'#e08528',0,-12,-5,-12,-27,-4,-24,-2,-3);
    line(c,ink,5,-11,-4,10,-4);
    poly(c,'#fa5834',3,-15,-39,8,-38,14,-32,3,-26,-13,-32);
    c.restore();
    leg(9,false);arm(5,false);
    // Head is a separate massive body with a constrained neck. The earmuff,
    // goggles, scarf and helmet match the on-saddle silhouette.
    at(c,head.x,head.y,look,1.27);
    poly(c,'#ffc08a',3,-14,-7,14,-8,17,3,13,13,1,17,-11,12,-16,5);
    poly(c,'#d88152',0,-11,4,0,16,-10,11);
    if(r.style==='gull'&&r.hit){
      poly(c,'#693b29',3,-16,5,-21,-8,-15,-7,-19,-17,-9,-14,-13,-22,-3,-18,1,-26,4,-18,15,-18,18,-10,11,-7,4,-10,-1,-5,-9,-2,-10,7);
      poly(c,'#cd6932',0,-15,-14,-5,-10,7,-16,0,-13,-6,-16);
      disc(c,-9,6,4,ink);disc(c,-9,6,2.4,'#e49355');
    }else helmet(c);
    if((r.landed&&t<r.impact+.35)||(r.hit&&t<r.contact+.52)){
      line(c,ink,2.6,6,1,11,3,6,5);line(c,ink,2,7,10,10,8,13,9);
    }else{
      disc(c,9,2,4,cream);disc(c,9,1,2.5,ink);disc(c,10,10,2.8,ink);
    }
    c.restore();
  }

  function squelch(c,r,reduce){
    const x=r.p[0].x,y=r.p[0].y,t=r.time-r.impact;
    disc(c,x,349,93,'#6e382e',10);
    poly(c,'#a95732',2,x-75,347,x-45,336,x-31,326,x-24,333,
      x+8,325,x+33,335,x+62,331,x+55,342,x+77,348,x+27,353,x-39,350);
    line(c,'#f39853',3,x-51,341,x-27,333,x-17,336);
    line(c,'#f39853',3,x+12,331,x+28,338);
    if(!reduce&&t<.62){
      for(let i=0;i<11;i++){
        const q=t/.62;
        const px=x+(i%2?1:-1)*q*(44+10*i),py=349-q*(1-q)*(122+73*(i%4));
        disc(c,px,py,6,'#7c3d2c',10);disc(c,px-1,py-4,3,'#da7340');
      }
    }
    for(let i=0;i<3;i++){
      const b=r.p[[7,9,5][i]];
      disc(c,b.x,b.y,6,'#853f26');disc(c,b.x+6,b.y-7,3,'#b56337');
    }
    if(y>300)disc(c,x-7,y,5,'#96472b');
  }

  function spray(c,x,y,u,reduce){
    if(reduce||u<0||u>1)return;
    c.save();c.globalAlpha=1-u*u;
    disc(c,x,y,15+35*u,'#d7fafa',5);
    for(let i=0;i<10;i++){
      const px=x+(i%2?1:-1)*u*(20+9*i),py=y-4*u*(1-u)*(25+(i*29)%83);
      disc(c,px,py,5,'#5adadd',9);
      disc(c,px-1,py-2,3,'#e6ffff',5);
    }
    c.restore();
  }

  function fish(c,r,reduce){
    const t=r.time,u=t-2.4,head=r.p[2];
    const target=r.goal-48+36,start=target+127;
    spray(c,start,389,(t-1.6)/.6,reduce);
    spray(c,start,392,(t-3.22)/.57,reduce);
    if(t<1.6||t>3.32)return;
    // Breach from the water in front of the pier, slap, rebound.
    let x,y,turn;
    if(u<0){
      const s=(u+.8)/.8;
      x=start-127*s;y=434-143*s-480*s*(1-s);
      turn=atan2(623-960*s,127);
    }else if(u<.19){
      x=head.x+36;y=head.y-1;turn=-.66+u*5;
    }else{
      const s=(u-.19)/.73;
      x=target+127*s;y=291+143*s-360*s*(1-s);
      turn=.29+PI*1.52*ease(s);
    }
    if(r.hit&&u<.25&&!reduce){
      for(let i=0;i<7;i++){
        at(c,head.x+9,head.y-3,2*PI*i/7);
        poly(c,'#ffe666',2,19,-3,56-90*u,0,20,6);c.restore();
      }
    }
    at(c,x,y,turn,1.14);
    const wag=reduce?0:sin(t*31)*.39;
    at(c,21,0,wag);
    poly(c,'#fa6331',3,-7,0,18,-16,16,-3,13,0,17,5,16,16);
    poly(c,'#ffc252',0,1,1,12,-7,8,2,12,10);
    c.restore();
    poly(c,'#ffb932',2.7,-10,-11,2,-23,14,-17,16,-7);
    poly(c,'#ff7340',3,-28,-2,-18,-13,-4,-16,13,-12,25,-2,18,8,6,14,-13,15,-26,7);
    poly(c,'#ffc443',0,-24,0,-12,-12,2,-12,15,-7,6,-6,-2,-9);
    poly(c,'#ffefb5',0,-21,8,-2,7,18,4,8,11,-10,13);
    poly(c,cream,0,-6,-13,2,-13,0,1,4,11,-3,13,-7,1);
    poly(c,'#ef4e2e',2.3,-4,-2,10,-4,13,4,5,7);
    disc(c,-15,-4,7,ink);disc(c,-15,-4,5,cream);disc(c,-17,-4,3,ink);
    disc(c,-26,4,4,ink);disc(c,-26,4,2,'#d75d29');
    c.restore();
  }

  function gull(c,r,reduce){
    const t=r.time,u=t-2.4,h=r.p[2],chest=r.p[1];
    const headAngle=atan2(h.x-chest.x,chest.y-h.y);
    // The feet pass through the helmet's crown. From this frame on,
    // express the helmet in the bird's frame instead of the rider's.
    const leaving=ease(u/1.1),approach=clamp(-u/1.26);
    if(t<1.14)return;
    const x=h.x+30*sin(headAngle)-580*approach+107*leaving;
    const y=h.y-30*cos(headAngle)-180*ease(approach)-143*leaving+leaving*4*sin(t*12);
    const flap=reduce ? .7 : sin(14*t);
    at(c,x,y,0,1);
    if(r.hit){
      const swing=headAngle*(1-leaving)+.32*sin(u*9)*ease(u/.22);
      at(c,0,0,swing);c.translate(0,30);c.scale(1.27,1.27);
      helmet(c);c.restore();
    }
    // A broad white wing with dark primary feathers, on each side.
    function wing(far){
      at(c,far?8:-6,-29,(far?1.18:.82)*flap+(far?-.2:0),far ? .75 : 1);
      poly(c,far?'#a7c7d7':'#f8ffed',3,5,5,-12,-16,-36,-24,-65,-20,
        -52,-11,-56,-9,-37,-5,-41,-2,-20,2,-8,10);
      poly(c,'#30445b',0,-38,-22,-61,-19,-44,-10,-50,-9,-35,-6,-27,-12);
      line(c,'#84b4c5',3,-11,-8,-24,-14);
      c.restore();
    }
    wing(true);
    for(const side of [-1,1]){
      line(c,ink,7,side*7,-18,side*8,-3,side*5,1);
      line(c,'#eb7033',3.5,side*7,-18,side*8,-3,side*5,1);
    }
    poly(c,'#e8fafa',3,-23,-29,-49,-31,-35,-20,-41,-17,-11,-18);
    poly(c,'#f7ffef',3,-35,-27,-8,-42,7,-40,15,-52,29,-54,40,-44,
      37,-28,23,-25,11,-15,-9,-14);
    poly(c,'#9ccdd7',0,-24,-28,-16,-24,14,-27,33,-29,18,-23,10,-17,-7,-16);
    poly(c,'#ffbf39',3,31,-39,49,-36,53,-30,42,-30,32,-33);
    poly(c,'#ed5f36',0,42,-36,48,-34,50,-31,45,-31);
    disc(c,24,-42,5,ink);disc(c,25,-43,1.7,'white');
    wing(false);
    c.restore();
    if(u>.12&&u<.9&&!reduce){
      for(let i=0;i<3;i++){
        at(c,h.x-30+i*29,h.y-34-(u-.1)*30,i*.68+u*4);
        poly(c,cream,1.5,-8,-2,0,-4,10,0,0,4);c.restore();
      }
    }
  }

  function draw(c,r,reduce=false){
    c.save();c.lineJoin='round';c.lineCap='round';
    const t=r.time,n=r.nut,head=r.p[2];
    if(!reduce&&r.landed&&t<r.impact+.65){
      const f=(t-r.impact)/.65;
      for(let i=0;i<9;i++){
        const d=i%2===0?1:-1;
        disc(c,r.dust+f*d*(26+13*i),343-4*f*(1-f)*(22+i%4*11),2+(1-f)*12,r.mud?'#763326de':i%2?'#edb75eb0':'#ffeda1c4');
      }
    }
    rider(c,r,reduce);
    if(r.mud&&r.landed)squelch(c,r,reduce);
    if(r.style==='fish'||r.style==='gull'){
      if(r.style==='fish')fish(c,r,reduce);
      else gull(c,r,reduce);
      c.restore();return;
    }
    if(!reduce&&t>1.92&&t<2.96){
      const f=t-1.92;
      for(let i=0;i<6;i++){
        at(c,r.goal-48+(i%2?1:-1)*(20+i*20)*f,99+190*f*f+i*9*f,i*2+f*6);
        poly(c,i%2?'#bcdf5e':'#279d59',1,-10,0,-3,-4,12,0,4,4);
        c.restore();
      }
    }
    if(!reduce&&t>2.16&&!r.hit){
      line(c,cream,3,n.x-8,n.y-24,n.x-8,n.y-57);
      line(c,cream,4,n.x+6,n.y-24,n.x+6,n.y-85);
    }
    at(c,n.x+palmX(r)-(r.goal-48),n.y,r.hit?-(t-r.contact)*9:sin(14*t)*.2);
    poly(c,'#9b4e29',3.6,-16,-4,-9,-15,4,-18,14,-11,17,2,11,13,-2,18,-14,11);
    poly(c,'#673826',0,-15,-4,-7,7,4,10,15,1,10,12,-2,16,-13,10);
    poly(c,'#e5994f',0,-9,-7,-7,-14,5,-16,10,-11,1,-13);
    for(const [x,y] of [[0,-6],[8,-3],[2,2]])disc(c,x,y,2.5,'#40272a');
    c.restore();
    if(r.hit){
      const u=t-r.contact;
      if(u<.23){
        const radius=60-30*u/.23;
        at(c,head.x,head.y-34);
        for(let i=0;i<7;i++){
          at(c,0,0,-1.45+.49*i);
          poly(c,'#ffde54',2,-5,-21,-1,-radius,5,-21);c.restore();
        }
        c.restore();
      }
      for(let i=0;i<3;i++){
        const a=i*2*PI/3+(reduce?0:u*4.2);
        at(c,head.x+47*cos(a),head.y-61+10*sin(a),a);
        const points=[];
        for(let j=0;j<10;j++){const rad=j%2?6:14;points.push(sin(j*PI/5)*rad,-cos(j*PI/5)*rad);}
        poly(c,'#ffdb3f',2.5,...points);
        c.restore();
      }
    }
    c.restore();
  }
  const api={make,step,back,draw};
  if(typeof module!=='undefined')module.exports=api;
  if(typeof window!=='undefined')window.Acrobat=api;
})();
