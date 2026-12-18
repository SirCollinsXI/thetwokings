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
    const x0=305+1.27*(-13+d*35), y0=350-(seed.lift||0)+1.27*(cy+(tri?-35:rex?-31:-23)+32);
    const goal=497+e*27+(tri?-6:rex?8:17)+d*6+lean*3;
    const p=[];
    function point(x,y,r,mass) {
      p.push({x:x0+x*1.27,y:y0+y*1.27,r,w:1/mass});
    }
    point(0,0,13,4); point(29*d,-17,15,4); point(45*d,-27,24,2.6);
    point(10*d,-25,7,1); point(-10*d,-33,7,.65);
    point(d>0?34:-46,d>0?3:-5,7,1); point(52*d,13,7,.65);
    point(d>0?19:18,d>0?9:-9,8,1.3); point(d>0?24:34,d>0?29:4,10,1);
    point(d>0?4:14,d>0?20:15,8,1.3); point(-8*d,36,10,1);
    // Relax the last handhold without treating constraint correction as speed.
    for(let j=0;j<12;j++){
      for(const [a,b,c,lo,hi] of bends)bend(p[a],p[b],p[c],lo,hi);
      for(const [a,b,len] of bones)restrict(p[a],p[b],len);
    }
    let cx=0,cy0=0,m=0;
    for(const a of p){cx+=a.x/a.w;cy0+=a.y/a.w;m+=1/a.w;}
    cx/=m;cy0/=m;
    // Launch from the saddle with conserved linear and angular momentum.
    const lift=350+e*62+(rex?16:0), flight=(lift+Math.sqrt(lift**2+2400*(313-cy0)))/1200;
    const vx=(goal-cx-22)/flight+wind*10;
    const spin=d*(d>0?7.95:7.2)/flight;
    for(const a of p){
      a.ox=a.x-(vx-spin*(a.y-cy0))*h;
      a.oy=a.y-(-lift+spin*(a.x-cx))*h;
    }
    return {p,goal,side:d,time:0,ticks:0,carry:0,hit:false,landed:false,
      focus:{x:x0,y:y0},nut:{x:goal-48,y:114},impact:0,contact:0};
  }

  function restrict(a,b,len){
    const dx=b.x-a.x,dy=b.y-a.y,d=hypot(dx,dy)||1;
    const f=(d-len)/(d*(a.w+b.w));
    a.x+=dx*f*a.w;a.y+=dy*f*a.w;b.x-=dx*f*b.w;b.y-=dy*f*b.w;
  }
  function bend(a,b,c,lo,hi){
    const x=b.x-a.x,y=b.y-a.y,u=c.x-b.x,v=c.y-b.y;
    const r=atan2(x*v-y*u,x*u+y*v);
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
    const targets=[[0,337],[-35,313+flinch],[-48,292+flinch],[-53,331],[-78,343],
      [-9,306+flinch],[12,322],[26,334],[52,340],[21,321],[39,340]];
    for(let i=0;i<p.length;i++){
      const a=p[i],tx=targets[i][0]+r.goal,ty=targets[i][1];
      const drag=.9996-brace*.201;
      const dx=(a.x-a.ox)*drag,dy=(a.y-a.oy)*drag;
      a.ox=a.x; a.oy=a.y;
      a.x+=dx+brace*.021*(tx-a.x);
      a.y+=dy+1200*h*h*(1-brace)+brace*.021*(ty-a.y);
    }
    for(let j=0;j<6;j++){
      for(const [a,b,c,lo,hi] of bends)bend(p[a],p[b],p[c],lo,hi);
      for(const [a,b,len] of bones)restrict(p[a],p[b],len);
      for(const a of p){
        if(a.y<floor-a.r)continue;
        if(!r.landed){r.landed=true;r.impact=t;r.dust=a.x;}
        const vy=a.y-a.oy;
        a.y=floor-a.r;
        if(vy>0){a.oy=a.y+vy*.23;a.ox+=.15*(a.x-a.ox);}
      }
    }
    // A wobble, a gravity-driven fall, then a short ricochet off the helmet.
    const n=r.nut,drop=1.94;
    if(t<drop){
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
    poly(c,'#334a58',3,-17,6,-19,-9,-12,-20,-4,-24,8,-23,18,-15,21,-5,13,-4,8,-6,-2,-2,-9,7);
    poly(c,'#5a7880',0,-16,-11,-11,-19,0,-22,12,-18,-3,-17,-12,-9);
    line(c,'#e69733',5,-16,-6,2,-10,15,-11);
    poly(c,'#76d4d7',3,0,-14,10,-17,19,-15,19,-7,7,-5,1,-8);
    line(c,'#d9f9e1',2,5,-10,10,-14);
    disc(c,-10,6,5,ink);disc(c,-10,6,3.4,'#e49355');
    if((r.landed&&t<r.impact+.35)||(r.hit&&t<r.contact+.52)){
      line(c,ink,2.6,6,1,11,3,6,5);line(c,ink,2,7,10,10,8,13,9);
    }else{
      disc(c,9,2,4,cream);disc(c,9,1,2.5,ink);disc(c,10,10,2.8,ink);
    }
    c.restore();
  }

  function draw(c,r,reduce=false){
    c.save();c.lineJoin='round';c.lineCap='round';
    const t=r.time,n=r.nut,head=r.p[2];
    if(!reduce&&r.landed&&t<r.impact+.65){
      const f=(t-r.impact)/.65;
      for(let i=0;i<9;i++){
        const d=i%2===0?1:-1;
        disc(c,r.dust+f*d*(26+13*i),343-4*f*(1-f)*(22+i%4*11),2+(1-f)*12,i%2?'#edb75eb0':'#ffeda1c4');
      }
    }
    rider(c,r,reduce);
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
