// Derived from the JARVIS model in PR #59 (merge bce0731f9ba1d47f72f9aa25dfbd1f020be746a3).
// The original root file is unchanged. Orthographic geometry, depth rendering and
// component picking are retained; this isolated copy adds diagnostic scene states.
// All fault positions are deliberately exaggerated educational illustrations.
window.makeBench = function(canvas, inspect) {
  const ctx=canvas.getContext('2d');
  if(!ctx){
    canvas.dataset.modelUnavailable='true';
    const noop=()=>{};
    return {state:noop,diagnosis:noop,turn:noop,zoom:noop,home:noop,destroy:noop};
  }
  let angle=-.38, tilt=.44, zoom=1, step=0, focus='', shapes=[], width,height,scale;
  let diagnostic=null, framePending=null, disposed=false, partTransform=null;
  const start=[angle,tilt];
  const ids=['case','board','slot','old','new','power','monitor','ram'];let hit;
  const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
  const requestFrame=typeof requestAnimationFrame==='function'?requestAnimationFrame:cb=>setTimeout(cb,16);
  const cancelFrame=typeof cancelAnimationFrame==='function'?cancelAnimationFrame:clearTimeout;
  function schedule(){
    if(disposed||framePending!==null)return;
    framePending=requestFrame(()=>{framePending=null;if(!disposed)draw()});
  }
  function project([x,y,z]){
    const u=x*Math.cos(angle)+z*Math.sin(angle), d=z*Math.cos(angle)-x*Math.sin(angle);
    return [width*.5+scale*u,height*.58+scale*(d*Math.sin(tilt)-y*Math.cos(tilt)),d*Math.cos(tilt)+y*Math.sin(tilt)];
  }
  function shade(hex,k){return '#'+[1,3,5].map(i=>clamp(Math.round(parseInt(hex.slice(i,i+2),16)*k),0,255).toString(16).padStart(2,'0')).join('')}
  function face(points,color,id){const p=points.map(point=>project(partTransform?partTransform(point):point));shapes.push({p,color,id,d:p.reduce((s,v)=>s+v[2],0)/p.length})}
  function box(x,y,z,w,h,d,c,id,endLift=0){
    const v=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]].map(([a,b,e])=>[x+a*w,y+b*h+e*endLift,z+e*d]);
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
  function card(x,y,z,w,n,id,lean=0){
    const previousTransform=partTransform;
    if(lean)partTransform=([u,v,q])=>[x+(u-x)*Math.cos(lean)-(v-y)*Math.sin(lean),y+(u-x)*Math.sin(lean)+(v-y)*Math.cos(lean),q];
    box(x,y,z,w,.73,.13,'#264e49',id);box(x+.035,y+.045,z+.14,w-.07,.69,.22,n===3?'#9ca8a7':'#69777b',id);
    for(let i=0;i<26;i++)box(x+.05+i*(w-.12)/26,y+.70,z+.13,.023,.052,.23,'#c5c6b8',id);
    for(let i=0;i<n;i++)fan(x+(i+.5)*w/n,y+.39,z+.37,.32,id);
    box(x-.04,y-.05,z-.035,.055,.92,.44,'#bcc6c6',id);
    for(let i=0;i<3;i++){box(x-.056,y+.09+i*.19,z+.05,.012,.095,.23,'#c7c7b9',id);box(x-.065,y+.105+i*.19,z+.07,.012,.06,.18,'#111921',id)}
    for(let i=0;i<14;i++)box(x+.35+i*.038,y-.12,z,.026,.13,.025,'#d7ad55',id);
    box(x+w-.5,y+.735,z+.13,.35,.09,.13,'#1c2929',id);
    partTransform=previousTransform;
  }
  function cable(points,c,id){
    for(let i=1;i<points.length;i++){const a=project(points[i-1]),b=project(points[i]);shapes.push({p:[a,b],d:(a[2]+b[2])/2,color:c,line:true,id})}
  }
  function draw(){
    width=canvas.clientWidth;height=canvas.clientHeight;if(!width||!height)return;
    // Software rasterisation only redraws on a change; bound memory and work on phones.
    const px=Math.min(typeof devicePixelRatio==='number'?devicePixelRatio:1,1.5,Math.sqrt(650000/(width*height)));
    if(canvas.width!==Math.round(width*px)||canvas.height!==Math.round(height*px)){canvas.width=Math.max(1,Math.round(width*px));canvas.height=Math.max(1,Math.round(height*px))}
    ctx.setTransform(px,0,0,px,0,0);ctx.clearRect(0,0,width,height);scale=Math.min(width/8,height/5.6)*zoom;shapes=[];
    const fault=diagnostic&&!diagnostic.repaired?diagnostic.fault:'';
    const hasImage=diagnostic?diagnostic.powered&&diagnostic.repaired:step===9;
    if(diagnostic){
      // Symbolic service mat and wrist strap, never a depiction of mains wiring.
      const mat=diagnostic.esdReady?'#286b65':'#405354';
      box(-3.55,-.59,-2.05,7.25,.04,5.08,mat,'');
      if(diagnostic.esdReady){
        face(Array.from({length:32},(_,i)=>[-2.25+.23*Math.cos(i*Math.PI/16),-.537,2.30+.23*Math.sin(i*Math.PI/16)]),'#a6e9d8','');
        face(Array.from({length:32},(_,i)=>[-2.25+.14*Math.cos(i*Math.PI/16),-.532,2.30+.14*Math.sin(i*Math.PI/16)]),mat,'');
        cable([[-2.48,-.53,2.30],[-2.78,-.53,2.47],[-3.25,-.53,2.47]],'#a6e9d8','');
      }
    }
    // Open chassis on its back, with the motherboard in the horizontal plane.
    box(-3.05,-.36,-1.65,4.35,.2,3.05,'#76858a','case');
    for(const z of [-1.65,1.34])box(-3.05,-.16,z,4.35,.22,.07,'#98a4a4','case');
    for(const x of [-3.05,1.23])box(x,-.16,-1.65,.07,.45,3.05,'#738286','case');
    box(-2.87,-.08,-1.48,3.83,.08,2.52,'#28463e','board');
    for(let i=0;i<18;i++)box(-2.61+i*.12,.008,-1.28,.018,.012,.42+(i%4)*.12,'#728379','board');
    box(-2.45,.03,-1.35,1.04,.55,.88,'#899999','board');
    for(let i=0;i<14;i++)box(-2.44+i*.073,.55,-1.35,.038,.15,.88,'#c1cdca','board');
    for(let i=0;i<2;i++){
      const x=-.91+i*.18,lift=fault==='ram-seat'&&i===0?.20:0;
      box(x-.022,.022,-1.39,.13,.055,1.08,'#18262b','ram');
      // The RAM case describes one compatible module; keep the other socket empty.
      const occupied=!(diagnostic&&diagnostic.fault==='ram-seat'&&i===1);
      if(occupied){
        box(x,.03,-1.35,.085,.38,1.0,'#353e47','ram',lift);
        box(x,.41,-1.35,.085,.033,1,'#b5cb93','ram',lift);
        if(lift)box(x,.035,-1.30,.086,.07,.90,'#d7ad55','ram',lift*.90);
      }
      for(const z of [-1.40,-.33])box(x-.02,.07,z,.13,(!occupied||(lift&&z===-.33))?.035:.10,.06,'#c6d1cf','ram');
    }
    for(const x of [-3.02,1.20])for(const z of [-1.64,1.31])box(x,-.14,z,.09,1.35,.09,'#87969b','case');
    box(-3.02,1.1,-1.64,4.30,.09,.08,'#7c898e','case');
    box(.28,.02,-1.39,.76,.53,1.03,'#41494d','power');
    for(let i=0;i<10;i++)box(.33+i*.065,.56,-1.30,.027,.014,.77,'#20292b','power');
    for(let i=0;i<19;i++){const x=-2.62+i*.163;box(x,.017,.56,.014,.008,.28,'#a4a587','board');}
    for(let i=0;i<8;i++)box(-2.45+i*.40,.02,.71,.18,.1,.12,'#798488','board');
    box(-2.77,.035,.23,1.67,.11,.14,'#c6d1cf','slot');box(-2.72,.143,.264,1.53,.014,.055,'#192523','slot');
    box(-1.17,.145,fault==='gpu-seat'?.40:.22,.14,fault==='gpu-seat'?.04:.12,.17,'#d0deae','slot');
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
    const oldIn=diagnostic?false:step<4,newIn=diagnostic?true:step>=5;
    const gpuLift=fault==='gpu-seat'?.19:0;
    card(oldIn?-2.76:-.15,oldIn?.17:-.42,oldIn?.22:2.08,1.68,2,'old');
    card(newIn?-2.76:-.15,newIn?.17:-.42,newIn?.22:2.08,2.36,3,'new',gpuLift/2.36);
    if(diagnostic||step<2||step>=7){
      const loose=fault==='gpu-power';
      const end=loose?[.46,.18,.89]:[oldIn?-1.42:-.71,1+gpuLift,.40];
      cable([[-.05,.14,-1.42],[.4,.53,-.42],[.23,loose?.39:1+gpuLift,.16],end],'#1b222a','power');
      box(end[0]-.12,end[1]-.025,end[2]-.07,.24,.10,.15,'#2d3d44','power');
      if(loose)for(let i=0;i<4;i++)box(end[0]-.09+i*.055,end[1]+.077,end[2]-.045,.03,.004,.09,'#c8af68','power');
    }
    box(1.70,-.34,-1.37,1.22,.10,.72,'#879498','monitor');box(2.2,-.25,-1.26,.19,.79,.19,'#758185','monitor');
    box(1.19,.47,-1.40,2.38,1.38,.13,'#263236','monitor');
    box(1.25,.55,-1.255,2.26,1.24,.015,hasImage?'#72ae9e':'#101b21','monitor');
    if(hasImage)for(let i=0;i<5;i++)box(1.38,.69+i*.16,-1.23,.38+i*.16,.033,.014,'#bee9be','monitor');
    // A monitor input selection is an OSD state, not a fictional damaged part.
    if(diagnostic&&diagnostic.powered&&diagnostic.fault==='monitor-input'){
      box(2.48,.65,-1.23,.75,.30,.015,'#36545e','monitor');
      box(2.55,.71,-1.21,diagnostic.repaired?.54:.27,.055,.01,'#e1e4c0','monitor');
    }
    const gpuPort=diagnostic?fault!=='display-port':step===9;
    cable([[2.31,.53,-1.48],[2.25,-.27,-1.70],[-3.29,-.21,-1.81],[-3.32,.19,gpuPort?.3:-1.07],[-3.01,.19,gpuPort?.3:-1.07]],'#d9ad61','monitor');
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
      if(focus&&s.id===focus){rgb[0]=rgb[0]*.72+184*.28;rgb[1]=rgb[1]*.72+239*.28;rgb[2]=rgb[2]*.72+155*.28;}
      for(let i=1;i<pts.length-1;i++)tri(pts[0],pts[i],pts[i+1],...rgb,ids.indexOf(s.id)+1);
    }
    // Outline only the visible picked pixels; concealed components cannot shine through.
    const focused=ids.indexOf(focus)+1;
    if(focused)for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
      const i=y*W+x;
      if(hit[i]===focused&&(hit[i-1]!==focused||hit[i+1]!==focused||hit[i-W]!==focused||hit[i+W]!==focused)){
        const j=i*4;frame.data[j]=213;frame.data[j+1]=255;frame.data[j+2]=168;
      }
    }
    ctx.putImageData(frame,0,0);
    ctx.save();ctx.globalCompositeOperation='destination-over';
    for(const [x,z,r] of [[-1.0,0,2.75],[.8,2.17,1.3],[2.3,-1.2,.95]]){
      const [u,v]=project([x,-.53,z]);ctx.save();ctx.translate(u,v);ctx.scale(1,.26);
      const shadow=ctx.createRadialGradient(0,0,0,0,0,r*scale);shadow.addColorStop(0,'#030f17c2');shadow.addColorStop(.58,'#07121966');shadow.addColorStop(1,'#07121900');
      ctx.fillStyle=shadow;ctx.fillRect(-r*scale,-r*scale,2*r*scale,2*r*scale);ctx.restore();
    }
    ctx.restore();
    if(diagnostic&&diagnostic.powered&&diagnostic.fault==='monitor-input'){
      const source=diagnostic.repaired?'DP':'HDMI 1';
      const label=({de:'Eingang: ',en:'Input: ',zh:'输入：'}[diagnostic.lang]||'Input: ')+source;
      ctx.save();ctx.fillStyle='#13292fe8';ctx.fillRect(width-154,12,142,32);
      ctx.fillStyle='#e2f1e8';ctx.font='600 13px system-ui,sans-serif';ctx.textAlign='center';
      ctx.fillText(label,width-83,33);ctx.restore();
    }
  }
  let drag;
  canvas.onpointerdown=e=>{
    if(disposed||drag||e.button>0)return;
    drag={x:e.clientX,y:e.clientY,a:angle,t:tilt,id:e.pointerId};
    try{canvas.setPointerCapture(e.pointerId)}catch{};
  };
  canvas.onpointermove=e=>{if(drag&&drag.id===e.pointerId){angle=drag.a+(e.clientX-drag.x)*.008;tilt=clamp(drag.t+(e.clientY-drag.y)*.006,.14,1.26);schedule()}};
  canvas.onpointercancel=e=>{if(drag&&drag.id===e.pointerId)drag=null};
  canvas.onlostpointercapture=e=>{if(drag&&drag.id===e.pointerId)drag=null};
  canvas.onpointerup=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const click=Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6;drag=null;
    if(!click)return;
    const b=canvas.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;
    if(!b.width||!b.height||x<0||y<0||x>=b.width||y>=b.height)return;
    const pixel=hit?.[Math.floor(y*canvas.height/b.height)*canvas.width+Math.floor(x*canvas.width/b.width)];
    if(pixel&&typeof inspect==='function')inspect(ids[pixel-1]);
  };
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(schedule):null;
  if(observer)observer.observe(canvas);
  else window.addEventListener('resize',schedule);
  draw();
  return {
    state(s,f){diagnostic=null;step=s;focus=ids.includes(f)?f:'';schedule()},
    diagnosis(settings={}){
      diagnostic={fault:settings.fault||'',repaired:!!settings.repaired,powered:!!settings.powered,
        esdReady:!!settings.esdReady,isolated:!!settings.isolated,lang:settings.lang||'de'};
      focus=ids.includes(settings.focus)?settings.focus:'';schedule();
    },
    turn(d){if(Number.isFinite(d)){angle+=d;schedule()}},
    zoom(){zoom=zoom>=1.5?1:zoom+.25;schedule()},
    home(){[angle,tilt]=start;zoom=1;schedule()},
    destroy(){disposed=true;if(framePending!==null)cancelFrame(framePending);observer?.disconnect();
      if(!observer)window.removeEventListener('resize',schedule);
      canvas.onpointerdown=canvas.onpointermove=canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=null;
      hit=null;shapes=[];
    }
  };
};
