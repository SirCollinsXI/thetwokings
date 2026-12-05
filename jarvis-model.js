// Orthographic workshop model. Dimensions use one common scene scale.
window.makeBench = function(canvas, inspect) {
  const ctx=canvas.getContext('2d');
  let angle=-.38, tilt=.44, zoom=1, step=0, focus='', shapes=[], width,height,scale;
  const start=[angle,tilt];
  const ids=['case','board','slot','old','new','power','monitor'];let hit;
  const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
  function project([x,y,z]){
    const u=x*Math.cos(angle)+z*Math.sin(angle), d=z*Math.cos(angle)-x*Math.sin(angle);
    return [width*.5+scale*u,height*.58+scale*(d*Math.sin(tilt)-y*Math.cos(tilt)),d*Math.cos(tilt)+y*Math.sin(tilt)];
  }
  function shade(hex,k){return '#'+[1,3,5].map(i=>clamp(Math.round(parseInt(hex.slice(i,i+2),16)*k),0,255).toString(16).padStart(2,'0')).join('')}
  function face(points,color,id){const p=points.map(project);shapes.push({p,color,id,d:p.reduce((s,v)=>s+v[2],0)/p.length})}
  function box(x,y,z,w,h,d,c,id){
    const v=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]].map(([a,b,e])=>[x+a*w,y+b*h,z+e*d]);
    for(const [idx,k] of [[[0,1,2,3],.65],[[4,5,6,7],.91],[[0,4,7,3],.73],[[1,5,6,2],.80],[[3,2,6,7],1.22],[[0,1,5,4],.53]])face(idx.map(i=>v[i]),shade(c,k),id);
  }
  function circle(x,y,z,r,c,id){face(Array.from({length:36},(_,i)=>[x+r*Math.cos(i*Math.PI/18),y+r*Math.sin(i*Math.PI/18),z]),c,id)}
  function fan(x,y,z,r,id){
    circle(x,y,z,r,'#9babb0',id);circle(x,y,z+.012,r*.94,'#0e171c',id);
    for(let i=0;i<11;i++){const a=i*.571;
      face([[.23,0],[.74,-.35],[.91,-.22],[.88,.08],[.51,.19],[.24,.17]].map(([s,t])=>[x+r*(s*Math.cos(a)-t*Math.sin(a)),y+r*(s*Math.sin(a)+t*Math.cos(a)),z+.025]),i%3?'#3e4d53':'#566569',id)}
    circle(x,y,z+.04,r*.24,'#758889',id);circle(x,y,z+.05,r*.12,'#293639',id)
  }
  function chassisFan(z){
    const y=.38,r=.42,x=1.333;
    function ring(radius,color,offset){
      face(Array.from({length:36},(_,i)=>[x+offset,y+radius*Math.sin(i*Math.PI/18),z+radius*Math.cos(i*Math.PI/18)]),color,'case');
    }
    ring(r,'#7f9094',0);ring(r*.91,'#121d23',.007);
    for(let i=0;i<9;i++){
      const a=i*Math.PI*2/9;
      face([[.16,0],[.75,-.30],[.91,-.17],[.78,.23],[.25,.25]].map(([u,v])=>[x+.015,y+r*(u*Math.sin(a)+v*Math.cos(a)),z+r*(u*Math.cos(a)-v*Math.sin(a))]),'#4e6469','case');
    }
    ring(.10,'#94a29d',.02);
  }
  function card(x,y,z,w,n,id){
    box(x,y,z,w,.73,.13,'#264e49',id);box(x+.035,y+.045,z+.14,w-.07,.69,.22,n===3?'#9ca8a7':'#69777b',id);
    for(let i=0;i<26;i++)box(x+.05+i*(w-.12)/26,y+.70,z+.13,.023,.052,.23,'#c5c6b8',id);
    for(let i=0;i<n;i++)fan(x+(i+.5)*w/n,y+.39,z+.37,.32,id);
    box(x-.04,y-.05,z-.035,.055,.92,.44,'#bcc6c6',id);
    for(let i=0;i<3;i++){box(x-.056,y+.09+i*.19,z+.05,.012,.095,.23,'#c7c7b9',id);box(x-.065,y+.105+i*.19,z+.07,.012,.06,.18,'#111921',id)}
    for(let i=0;i<14;i++)box(x+.35+i*.038,y-.12,z,.026,.13,.025,'#d7ad55',id);
    box(x+w-.5,y+.735,z+.13,.35,.09,.13,'#1c2929',id)
  }
  function cable(points,c,id){
    for(let i=1;i<points.length;i++){const a=project(points[i-1]),b=project(points[i]);shapes.push({p:[a,b],d:(a[2]+b[2])/2,color:c,line:true,id})}
  }
  function draw(){
    width=canvas.clientWidth;height=canvas.clientHeight;if(!width||!height)return;
    const px=Math.min(devicePixelRatio||1,2);if(canvas.width!==Math.round(width*px)||canvas.height!==Math.round(height*px)){canvas.width=Math.round(width*px);canvas.height=Math.round(height*px)}
    ctx.setTransform(px,0,0,px,0,0);ctx.clearRect(0,0,width,height);scale=Math.min(width/8,height/5.6)*zoom;shapes=[];
    // Open chassis on its back, with the motherboard in the horizontal plane.
    box(-3.05,-.36,-1.65,4.35,.2,3.05,'#76858a','case');
    for(const z of [-1.65,1.34])box(-3.05,-.16,z,4.35,.22,.07,'#98a4a4','case');
    for(const x of [-3.05,1.23])box(x,-.16,-1.65,.07,.45,3.05,'#738286','case');
    box(-2.87,-.08,-1.48,3.83,.08,2.52,'#28463e','board');
    for(let i=0;i<18;i++)box(-2.61+i*.12,.008,-1.28,.018,.012,.42+(i%4)*.12,'#728379','board');
    box(-2.45,.03,-1.35,1.04,.55,.88,'#899999','board');
    for(let i=0;i<14;i++)box(-2.44+i*.073,.55,-1.35,.038,.15,.88,'#c1cdca','board');
    for(let i=0;i<2;i++){box(-.91+i*.18,.03,-1.35,.085,.38,1.0,'#353e47','board');box(-.91+i*.18,.41,-1.35,.085,.033,1,'#b5cb93','board')}
    for(const x of [-3.02,1.20])for(const z of [-1.64,1.31])box(x,-.14,z,.09,1.35,.09,'#87969b','case');
    box(-3.02,1.1,-1.64,4.30,.09,.08,'#7c898e','case');
    box(.28,.02,-1.39,.76,.53,1.03,'#41494d','power');
    for(let i=0;i<10;i++)box(.33+i*.065,.56,-1.30,.027,.014,.77,'#20292b','power');
    for(let i=0;i<19;i++){const x=-2.62+i*.163;box(x,.017,.56,.014,.008,.28,'#a4a587','board');}
    for(let i=0;i<8;i++)box(-2.45+i*.40,.02,.71,.18,.1,.12,'#798488','board');
    box(-2.77,.035,.23,1.67,.11,.14,'#c6d1cf','slot');box(-2.72,.143,.264,1.53,.014,.055,'#192523','slot');
    box(-1.17,.145,.22,.14,.12,.17,'#d0deae','slot');
    box(-3.01,.01,-1.28,.19,.52,.79,'#abb8bb','board');
    for(let i=0;i<3;i++)box(-3.035,.10+i*.135,-1.16,.035,.085,.38,'#283039','board');
    box(-.95,.06,.68,.85,.11,.25,'#474e53','board');
    for(let i=0;i<5;i++)box(-.9+i*.15,.18,.71,.105,.025,.18,'#202929','board');
    for(let i=0;i<10;i++)box(-2.39+i*.097,.03,-.33,.047,.09,.09,'#b4b1a1','board');
    box(1.25,-.16,-1.62,.08,.99,2.98,'#3b4a50','case');
    for(const z of [-1.12,-.14,.84])chassisFan(z);
    for(const z of [-1.5,-.69,-.55,.29,.43,1.20])for(const y of [.01,.75])box(1.339,y,z,.015,.045,.045,'#bec9be','case');
    for(let i=0;i<7;i++)box(-3.03,-.065,.01+i*.17,.095,.34,.038,'#a5adae','case');
    for(let i=0;i<4;i++){const x=-2.7+i*.22;box(x,.033,-.44,.14,.13,.14,'#555d5d','board');box(x+.015,.168,-.42,.11,.015,.10,'#a8b2a7','board')}
    for(const x of [-2.7,-.81,.82])for(const z of [-1.38,.91])box(x,.023,z,.07,.015,.07,'#b3a885','board');
    const oldIn=step<4,newIn=step>=5;
    card(oldIn?-2.76:-.15,oldIn?.17:-.42,oldIn?.22:2.08,1.68,2,'old');
    card(newIn?-2.76:-.15,newIn?.17:-.42,newIn?.22:2.08,2.36,3,'new');
    if(step<2||step>=7)cable([[-.05,.14,-1.42],[.4,.53,-.42],[.23,1,.16],[oldIn?-1.42:-.71,1,.40]],'#1b222a','power');
    box(1.70,-.34,-1.37,1.22,.10,.72,'#879498','monitor');box(2.2,-.25,-1.26,.19,.79,.19,'#758185','monitor');
    box(1.19,.47,-1.40,2.38,1.38,.13,'#263236','monitor');
    box(1.25,.55,-1.255,2.26,1.24,.015,step===9?'#72ae9e':'#101b21','monitor');
    if(step===9)for(let i=0;i<5;i++)box(1.38,.69+i*.16,-1.23,.38+i*.16,.033,.014,'#bee9be','monitor');
    cable([[2.31,.53,-1.48],[2.25,-.27,-1.70],[-3.29,-.21,-1.81],[-3.32,.19,step===9?.3:-1.07],[-3.01,.19,step===9?.3:-1.07]],'#d9ad61','monitor');
    shapes.sort((a,b)=>a.d-b.d);
    // Per-pixel depth keeps the board, fan blades and contact fingers visible in the correct order.
    const W=canvas.width,H=canvas.height,frame=ctx.createImageData(W,H),depth=new Float32Array(W*H);
    depth.fill(-Infinity);hit=new Uint8Array(W*H);
    function tri(a,b,c,r,g,blue,part){
      const cross=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);if(Math.abs(cross)<.001)return;
      const x0=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0])*px)),x1=Math.min(W-1,Math.ceil(Math.max(a[0],b[0],c[0])*px));
      const y0=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1])*px)),y1=Math.min(H-1,Math.ceil(Math.max(a[1],b[1],c[1])*px));
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
        const dx=(x+.5)/px-a[0],dy=(y+.5)/px-a[1];
        const u=(dx*(c[1]-a[1])-dy*(c[0]-a[0]))/cross,v=((b[0]-a[0])*dy-(b[1]-a[1])*dx)/cross;
        if(u<0||v<0||u+v>1)continue;
        const z=a[2]+u*(b[2]-a[2])+v*(c[2]-a[2]),i=y*W+x;
        if(z<depth[i])continue;depth[i]=z;hit[i]=part;const j=4*i;
        const light=.94+.09*(1-y/H);frame.data[j]=r*light;frame.data[j+1]=g*light;frame.data[j+2]=blue*light;frame.data[j+3]=255;
      }
    }
    for(const s of shapes){
      let pts=s.p;if(s.line){const [a,b]=pts,dx=b[0]-a[0],dy=b[1]-a[1],k=scale*.026/(Math.hypot(dx,dy)||1);
        pts=[[a[0]-dy*k,a[1]+dx*k,a[2]],[b[0]-dy*k,b[1]+dx*k,b[2]],[b[0]+dy*k,b[1]-dx*k,b[2]],[a[0]+dy*k,a[1]-dx*k,a[2]]]}
      const rgb=[1,3,5].map(i=>parseInt(s.color.slice(i,i+2),16));
      if(s.id===focus){rgb[0]+=6;rgb[1]+=10;}
      for(let i=1;i<pts.length-1;i++)tri(pts[0],pts[i],pts[i+1],...rgb,ids.indexOf(s.id)+1);
    }
    ctx.putImageData(frame,0,0);
    ctx.save();ctx.globalCompositeOperation='destination-over';
    for(const [x,z,r] of [[-1.0,0,2.75],[.8,2.17,1.3],[2.3,-1.2,.95]]){
      const [u,v]=project([x,-.53,z]);ctx.save();ctx.translate(u,v);ctx.scale(1,.26);
      const shadow=ctx.createRadialGradient(0,0,0,0,0,r*scale);shadow.addColorStop(0,'#030f17c2');shadow.addColorStop(.58,'#07121966');shadow.addColorStop(1,'#07121900');
      ctx.fillStyle=shadow;ctx.fillRect(-r*scale,-r*scale,2*r*scale,2*r*scale);ctx.restore();
    }
    ctx.restore();
  }
  let drag;
  canvas.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,a:angle,t:tilt};canvas.setPointerCapture(e.pointerId)};
  canvas.onpointermove=e=>{if(drag){angle=drag.a+(e.clientX-drag.x)*.008;tilt=clamp(drag.t+(e.clientY-drag.y)*.006,.14,1.26);draw()}};
  canvas.onpointercancel=()=>{drag=null};
  canvas.onpointerup=e=>{if(!drag)return;const click=Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6;drag=null;if(!click)return;const b=canvas.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;
    const pixel=hit?.[Math.floor(y*canvas.height/b.height)*canvas.width+Math.floor(x*canvas.width/b.width)];if(pixel)inspect(ids[pixel-1]);};
  new ResizeObserver(draw).observe(canvas);draw();
  return {state(s,f){step=s;focus=f;draw()},turn(d){angle+=d;draw()},zoom(){zoom=zoom>=1.5?1:zoom+.25;draw()},home(){[angle,tilt]=start;zoom=1;draw()}};
};
