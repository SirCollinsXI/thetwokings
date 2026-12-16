/* Wilde Blutlinien · hand-built pasture. Coordinates in metres, y up, +z forward
   from the barn. Host owns the responsive canvas bounds and the touch buttons. */
(function(root) {
  'use strict';
  const PI = Math.PI, TAU=2*PI;
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const sub=(p,q)=>[p[0]-q[0],p[1]-q[1],p[2]-q[2]];
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const unit=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n);};
  function rotate([x,y,z],[rx,ry,rz]) {
    const s=Math.sin,c=Math.cos;
    [y,z]=[y*c(rx)-z*s(rx),z*c(rx)+y*s(rx)];
    [x,z]=[x*c(ry)+z*s(ry),z*c(ry)-x*s(ry)];
    return [x*c(rz)-y*s(rz), y*c(rz)+x*s(rz), z];
  }
  function geometry() {
    const vertices=[],pal=new Map(), pivots={head:[0,0,0],tail:[0,0,0]};
    let mode=0;
    function pivot(key,point){
      if(point)pivots[key]=point;
      mode=key==='head'?1:key==='tail'?2:0;
    }
    function triangle(a,b,c,hex,p,q=p,r=p) {
      if(!p) p=q=r=unit(cross(sub(b,a),sub(c,a)));
      if(!pal.has(hex)) {
        const color=parseInt(hex.slice(1),16);
        pal.set(hex,[(color>>16)/255,(color>>8&255)/255,(color&255)/255]);
      }
      const m=pal.get(hex);
      vertices.push(...a,...p,...m,mode,...b,...q,...m,mode,...c,...r,...m,mode);
    }
    function quad(a,b,c,d,hex) {
      triangle(a,b,c,hex); triangle(a,c,d,hex);
    }
    function box(center,size,hex,rotation=[0,0,0]) {
      const corners=[];
      for(let j=0;j<8;j++){
        const d=rotate(size.map((v,i)=>v*((j&(1<<i))?0.5:-0.5)),rotation);
        corners.push(d.map((v,i)=>v+center[i]));
      }
      for(const [a,b,c,d] of [[0,2,3,1],[4,5,7,6],[1,3,7,5],[0,4,6,2],[0,1,5,4],[2,6,7,3]]) {
        quad(corners[a],corners[b],corners[c],corners[d],hex);
      }
    }
    function tube(a,b,rA,rB,hex,sides=12){
      const n=unit(sub(b,a)),u=unit(cross(n,Math.abs(n[1])<.9?[0,1,0]:[1,0,0])),v=cross(n,u);
      let p,q;
      for(let j=0;j<=sides;j++){
        const s=j*TAU/sides,k=u.map((x,i)=>x*Math.cos(s)+v[i]*Math.sin(s));
        const P=a.map((x,i)=>x+k[i]*rA),Q=b.map((x,i)=>x+k[i]*rB);
        if(j) {
          quad(p,P,Q,q,hex);
          triangle(a,P,p,hex);triangle(b,q,Q,hex);
        }
        p=P;q=Q;
      }
    }
    function ellipsoid(center,radii,hex,rot=[0,0,0],sides=16,rings=10,flat=false) {
      let row=[];
      for(let j=0;j<=rings;j++) {
        const t=(j/rings-.5)*PI, y=Math.sin(t), r=Math.cos(t);
        const next=[];
        for(let i=0;i<=sides;i++){
          const a=TAU*i/sides,w=[r*Math.cos(a),y,r*Math.sin(a)];
          const pos=rotate(w.map((x,k)=>x*radii[k]),rot).map((x,k)=>x+center[k]);
          const normal=flat?undefined:unit(rotate(w.map((x,k)=>x/radii[k]),rot));
          next.push([pos,normal]);
          if(i&&j){
            const [A,N]=row[i-1],[B,M]=next[i-1],[C,L]=row[i];
            if(j<rings)triangle(A,B,pos,hex,N,M,normal);
            if(j>1)triangle(A,pos,C,hex,N,normal,L);
          }
        }
        row=next;
      }
    }
    return {triangle,quad,box,tube,ellipsoid,pivot,vertexCount(){return vertices.length/10;},layer(i){mode=i;},finish(){
      return {data:new Float32Array(vertices),pivots};
    }};
  }

  function pasture() {
    const g=geometry(),{box,tube,quad,triangle,ellipsoid,layer}=g;
    let seed=127;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const pick=list=>list[Math.floor(list.length*random())];
    const blob=(p,r,c,n=8)=>ellipsoid(p,r,c,[0,random()*2,random()*.2],n,5,true);
    // Outer skyline and clouds are drawn far behind the field, never in the shadow pass.
    layer(4);
    ellipsoid([0,0,0],[94,94,94],'#ffffff',[0,0,0],28,16);
    layer(5);
    for(let i=0;i<18;i++) {
      const a=i/18*TAU, x=54*Math.sin(a),z=54*Math.cos(a),y=8+random()*11;
      for(let j=-1;j<=1;j++){
        const h=j===0?2.45:1.55;
        blob([x+j*3.1*Math.cos(a),y-h*.3+(j===0?1.27:0),z-j*3.1*Math.sin(a)],
          [4.1,h,3.8],'#fff9e6');
      }
    }
    layer(6);
    for(const [r,h,amp,c] of [[70,10,5,'#87b6bd'],[49,5.8,4,'#599993'],[32,3.5,2.1,'#789d5a'],[22,1.3,1.38,'#a1be55']]) {
      const ridge=(a,k)=>{
        const strength=0.46*Math.sin(a*4+r)+.26*Math.cos(a*8-r)+.22*Math.sin(13*a+r);
        const radius=r+k*7;
        return [Math.sin(a)*radius,k===-1?-.22:h+strength*amp-Math.abs(k)*2,Math.cos(a)*radius];
      };
      for(let i=0;i<88;i++){
        const a=i*TAU/88,b=(i+1)*TAU/88;
        quad(ridge(a,-1),ridge(b,-1),ridge(b,0),ridge(a,0),c);
      }
    }
    const start=g.vertexCount();
    layer(3);
    quad([-40,0,-40],[-40,0,40],[40,0,40],[40,0,-40],'#90bc58');
    layer(0);
    const path=z=>3.39-.33*z+Math.sin(z*.41)*.38;
    for(let j=-13;j<15;j++){
      const side=(z,s)=>[path(z)+s*(.65+.08*Math.sin(z*1.6)),.008,z];
      quad(side(j,-1),side(j+1,-1),side(j+1,1),side(j,1),'#dab77a');
    }

    // Red timber dairy barn with ridge cap, white timber cross braces and raised sign.
    const red='#ad4234', vermilion='#d34e35',darkRed='#742e2a', chalk='#fff2cd', roof='#304658', glass='#385668';
    function barn(x,z,w,d,h) {
      const rise=w*.317, slope=Math.atan(rise/(w/2));
      const plank=(u,y,v,a,b,c,color,angle=0)=>box([x+u,y,z+v],[a,b,c],color,[0,0,angle]);
      plank(0,h/2,-d/2,w,h,d,red);
      plank(0,.15,-d/2,w+.07,.3,d+.08,'#ab9b88');
      for(const dz of [0,-d])triangle([x-w/2,h,z+dz],[x+w/2,h,z+dz],[x,h+rise,z+dz],vermilion);
      for(let i=-9;i<=9;i++)plank(w*i/20,h*.54,.003,.041,h*.92,.038,vermilion);
      for(const s of [-1,1]){
        plank(s*w*.5,h*.5,0,.15,h,.15,chalk);
        const L=Math.hypot(w*.5,rise)+.35;
        plank(s*w/4,h+.5*rise,-d/2,L,.18,d+.70,roof,-s*slope);
        plank(s*w/4,h+.5*rise,.359,L,.145,.12,chalk,-s*slope);
        plank(s*w*.39,h*.56,.08,w*.123,h*.38,.09,chalk);
        plank(s*w*.39,h*.56,.14,w*.104,h*.328,.05,glass);
        plank(s*w*.39,h*.56,.18,.043,h*.34,.02,chalk);
        plank(s*w*.39,h*.56,.18,w*.109,.043,.02,chalk);
        plank(s*w*.122,h*.405,.075,w*.238,h*.793,.062,darkRed);
        plank(s*w*.122,h*.405,.123,w*.201,h*.74,.04,red);
        for(const k of [-1,1])plank(s*w*.122,h*.406,.16,Math.hypot(w*.203,h*.719),.094,.055,chalk,k*Math.atan2(h*.72,w*.205));
        plank(s*w*.244,h*.404,.15,.13,h*.81,.095,chalk);
        for(let i=1;i<=5;i++){
          plank(s*(w+.07)/2,h*.54,-d*i/6,.14,h*.31,.71,chalk);
          plank(s*(w+.117)/2,h*.54,-d*i/6,.15,h*.265,.61,glass);
        }
      }
      plank(0,h+rise,.0,.22,.21,.76,roof);
      plank(0,h+rise+.04,-d/2,.27,.15,d+.56,roof);
      plank(0,h,.067,w,.13,.124,chalk);
      plank(0,h*.4,.162,.09,h*.79,.09,chalk);
      plank(0,h*.818,.144,w*.54,.135,.12,chalk);
      plank(0,h+.525,.089,2.13,.818,.115,chalk);
      plank(0,h+.525,.157,2.041,.712,.044,'#145c52');
      for(const u of [-.571,0]){
        plank(u,h+.717,.189,.435,.081,.021,chalk);
        plank(u,h+.49,.189,.089,.42,.021,chalk);
      }
      plank(.41,h+.52,.189,.083,.50,.021,chalk);
      for(const k of [-1,1])plank(.609,h+.52+k*.111,.189,.43,.075,.02,chalk,k*.628);
    }
    barn(7.85,-12.4,6.64,6.32,2.93);
    const silo=[11.955,0,-14.71];
    tube(silo,[11.955,5.21,-14.71],1.13,1.13,'#c7c7af',20);
    for(const y of [.5,2,3.5,4.96])tube([11.955,y,-14.71],[11.955,y+.081,-14.71],1.17,1.17,'#80928e',20);
    tube([11.955,5.2,-14.71],[11.955,6.212,-14.71],1.24,.16,roof,20);

    function tree(x,z,h) {
      const shade=pick(['#3a733e','#598a40','#547f39','#2f734c']);
      const light=pick(['#83ab3a','#70a238','#669943','#8cae47']);
      tube([x,0,z],[x+.07*h,h*.715,z],.05*h,.021*h,'#78513c',7);
      blob([x,h*.72,z],[.289*h,.337*h,.283*h],shade);
      blob([x+.185*h,h*.783,z-.065*h],[.235*h,.216*h,.235*h],light);
      blob([x-.123*h,h*.978,z],[.212*h,.238*h,.219*h],light);
    }
    for(const t of [[-2.76,-8,3.52],[-8,-5.7,3.5],[-2.69,-9,2.50],[.98,-10,1.58],[12,-6.8,4.51],
                     [9,1,3.5],[8.65,7,4.6],[-8,4.9,3.56],[-12,8,4.3],[-1,10,3.67],[0,12,4.65]])tree(...t);
    for(let i=0;i<42;i++){
      const t=TAU*i/42,r=15+random()*6;
      blob([Math.cos(t)*r,.76,Math.sin(t)*r],[1.76,.94+random(),1.86],pick(['#5f9040','#6a9c5e','#84ae56']),7);
    }

    // Enclosed paddock. Navigation is kept inside the rails.
    function fence(n,x,z,dx,dz) {
      for(let j=0;j<=n;j++){
        const px=x+j*dx,pz=z+j*dz;
        box([px,.542,pz],[.123,1.084,.123],'#92613b');
        box([px,1.073,pz],[.149,.068,.149],'#eec685');
        if(j===n || (dx && Math.abs(px+dx/2-path(z))<1.12))continue;
        for(const y of [.40,.815])box([px+dx/2,y,pz+dz/2],[dx||.069,.107,dz||.069],'#d3a16a');
      }
    }
    for(const s of [-1,1]) {
      fence(7,-7,6*s,2,0);
      fence(6,7*s,-6,0,2);
    }
    // Individual grass blades and clusters of buttercups, daisies and clover.
    for(let j=0;j<1920;j++){
      const x=random()*14-7,z=random()*12-6;
      if(Math.abs(x-path(z))<.784 || Math.abs(z)<.59&&Math.abs(x)<1.76)continue;
      const h=.042+random()*.112, k=random()*.053;
      const tint=pick(['#71a433','#c1dc56','#c2cc5e','#82bf4b','#719334']);
      for(const s of [-1,1])
        triangle([x-.028,0,z+k*s],[x+.028,0,z-k*s],[x+s*h*.52,h,z+k],tint);
      if(j%9===1) {
        const c=pick(['#fff9d8','#fff5dc','#ffbf28','#be8ade']);
        const yy=h*1.13;
        triangle([x-.019,0,z],[x+.013,0,z],[x,yy,z],'#54833c');
        for(const a of [0,PI*.5]){
          const p=Math.cos(a)*.045,q=Math.sin(a)*.045;
          quad([x-p,yy-.026,z-q],[x+p,yy-.026,z+q],[x+p,yy+.018,z+q],[x-p,yy+.018,z-q],c);
        }
      }
    }
    return {...g.finish(),start};
  }

  const vertex=`
    attribute vec3 p,n;
    attribute vec4 col;
    uniform mat3 view;
    uniform vec3 eye,head,tail;
    uniform vec2 fov,pose;
    uniform bool depthPass;
    varying vec3 world,normal,lightUV;
    varying vec4 paint;
    vec3 projectLight(vec3 w) {
      return vec3((w.x+.53*w.y)/11.,(w.z-.48*w.y)/11.,(3.5-w.y)*.235);
    }
    void main() {
      world=p;
      normal=n;
      paint=col;
      if(col.a>0.5 && col.a<2.5) {
        bool isHead=col.a<1.5;
        float a=isHead?pose.x:pose.y;
        mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));
        if(isHead){
          world.xy=head.xy+r*(p.xy-head.xy);
          normal.xy=r*n.xy;
        }else{
          world.yz=tail.yz+r*(p.yz-tail.yz);
          normal.yz=r*n.yz;
        }
      }
      lightUV=projectLight(world+.018*normal)*.5+.5;
      if(depthPass) gl_Position=vec4(projectLight(world),1.0);
      else {
        vec3 v=view*(world-eye);
        float d=-v.z;
        gl_Position=vec4(v.xy/fov,1.000834*d-.10004,d);
      }
    }
  `;
  const fragment=`
    precision highp float;
    uniform bool depthPass;
    uniform sampler2D shadows;
    uniform vec3 eye;
    uniform float texel;
    varying vec3 world,normal,lightUV;
    varying vec4 paint;

    float hash21(vec2 a) {
      vec3 p=fract(a.xyx*vec3(.1031,.1030,.0973));
      p+=dot(p,p.yzx+33.33);
      return fract((p.x+p.y)*p.z);
    }
    float grain(vec2 a) {
      vec2 i=floor(a), f=fract(a);
      f=f*f*(3.-2.*f);
      return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),
                 mix(hash21(i+vec2(0.,1.)),hash21(i+1.),f.x),f.y);
    }
    float shadowAt(vec2 uv) {
      vec2 packedDepth=texture2D(shadows,uv).rg;
      return smoothstep(.001,.0035,lightUV.z-dot(packedDepth,vec2(1.,1./255.)));
    }
    float shade() {
      if(texel<=0.||lightUV.x<=0.0||lightUV.x>=1.0||lightUV.y<=0.0||lightUV.y>=1.0)return 0.;
      vec2 k=vec2(texel*.765,texel*.41);
      return .25*(shadowAt(lightUV.xy+k)+shadowAt(lightUV.xy-k)+
        shadowAt(lightUV.xy+vec2(k.y,-k.x))+shadowAt(lightUV.xy+vec2(-k.y,k.x)));
    }
    void main() {
      if(depthPass){
        vec2 d=fract(gl_FragCoord.zz*vec2(1.,255.));
        gl_FragColor=vec4(d.x-d.y/255.,d.y,0.,1.);
        return;
      }
      vec3 v=normalize(eye-world);
      float depth=length(eye-world);
      float m=paint.a;
      vec3 horizon=vec3(1.,.959,.775);
      if(m>3.5 && m<4.5){
        float h=pow(max(-v.y,0.),.57);
        vec3 sky=mix(horizon,vec3(.285,.726,.924),smoothstep(.0,.53,h));
        sky=mix(sky,vec3(.077,.397,.809),smoothstep(.43,1.,h));
        sky+=vec3(.28,.195,.061)*pow(max(0.,dot(-v,normalize(vec3(-.25,.25,-.95)))),20.);
        gl_FragColor=vec4(sky,1.);
        return;
      }
      vec3 n=normalize(normal);
      if(dot(n,v)<0.) n=-n;
      vec3 light=normalize(vec3(-.53,1.,.48));
      float sun=clamp(dot(n,light),0.,1.);
      if(m>4.5 && m<5.5) {
        gl_FragColor=vec4(mix(vec3(.79,.871,.887),vec3(1.,.991,.912),.28+.5*sun+.21*n.y),1.);
        return;
      }
      float sh=m>5.5?0.:shade();
      vec3 color=paint.rgb;
      if(m>2.5&&m<3.5) {
        vec2 q=world.xz;
        float meadow=grain(q*.95)+grain(q*3.1)*.52+grain(q*14.)*.235;
        color=mix(vec3(.302,.572,.233),vec3(.707,.807,.259),meadow*.51);
        // Four soft hoof contacts and a broader occlusion patch below the belly.
        vec2 foot=(vec2(min(abs(q.x+.615),abs(q.x-.69)),abs(abs(q.y)-.206)))*vec2(8.,11.);
        color*=1.-.49*exp(-dot(foot,foot));
        color*=1.-.39*exp(-q.x*q.x-q.y*q.y*3.35);
      }
      vec3 ambient=vec3(.633,.691,.747)+.098*n.y-.085*mix(1.,sh,smoothstep(0.,.26,sun));
      vec3 lit=ambient+vec3(.444,.366,.255)*sun*(1.-sh);
      vec3 result=color*lit;
      float rim=pow(clamp(1.-dot(n,v),0.,1.),3.);
      result+=rim*vec3(.131,.11,.057)*(.24+.76*sun)*(1.-sh);
      float fog=smoothstep(7.,70.,depth);
      result=mix(result,mix(vec3(.54,.779,.827),horizon,.21),.82*fog);
      gl_FragColor=vec4(result,1.);
    }
  `;

  function createRenderer(gl,farm) {
    const program=gl.createProgram();
    function attach(type,code) {
      const shader=gl.createShader(type);
      gl.shaderSource(shader,code);
      gl.compileShader(shader);
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    attach(gl.VERTEX_SHADER,vertex);
    attach(gl.FRAGMENT_SHADER,fragment);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
      gl.deleteProgram(program);
      return null;
    }
    gl.useProgram(program);
    const u={};
    for(const k of ['eye','view','fov','pose','head','tail','depthPass','texel'])u[k]=gl.getUniformLocation(program,k);
    const attrs=['p','n','col'].map(k=>gl.getAttribLocation(program,k));
    for(const a of attrs)gl.enableVertexAttribArray(a);
    const scene=gl.createBuffer(), animal=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,scene);
    gl.bufferData(gl.ARRAY_BUFFER,farm.data,gl.STATIC_DRAW);
    const count=farm.data.length/10;
    let cowCount=0;
    function draw(batch,start,end){
      gl.bindBuffer(gl.ARRAY_BUFFER,batch);
      attrs.forEach((a,i)=>gl.vertexAttribPointer(a,i===2?4:3,gl.FLOAT,false,40,12*i));
      gl.drawArrays(gl.TRIANGLES,start,end-start);
    }
    const size=Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),1536);
    const map=gl.createTexture(), blank=gl.createTexture(), target=gl.createFramebuffer(), depth=gl.createRenderbuffer();
    gl.bindTexture(gl.TEXTURE_2D,blank);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
    gl.bindTexture(gl.TEXTURE_2D,map);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);
    for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER,target);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,map,0);
    gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
    gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,size,size);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
    const shadows=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.enable(gl.DEPTH_TEST);
    let shadowAge=NaN;
    return {
      animal(mesh){
        gl.bindBuffer(gl.ARRAY_BUFFER,animal);
        gl.bufferData(gl.ARRAY_BUFFER,mesh.data,gl.STATIC_DRAW);
        cowCount=mesh.data.length/10;
        gl.uniform3fv(u.head,mesh.pivots.head);
        gl.uniform3fv(u.tail,mesh.pivots.tail);
        shadowAge=NaN;
      },
      paint({eye,right,up,back,tx,ty},pose,w,h,time) {
        gl.uniformMatrix3fv(u.view,false,[
          right[0],up[0],back[0],right[1],up[1],back[1],right[2],up[2],back[2]
        ]);
        gl.uniform3fv(u.eye,eye);
        gl.uniform2f(u.fov,tx,ty);
        gl.uniform2fv(u.pose,pose);
        // Refresh the sun map at a lower rate than camera motion.
        if(shadows&&(!Number.isFinite(shadowAge)||time-shadowAge>0.18)) {
          gl.bindTexture(gl.TEXTURE_2D,blank);
          gl.bindFramebuffer(gl.FRAMEBUFFER,target);
          gl.viewport(0,0,size,size);
          gl.disable(gl.DITHER);
          gl.clearColor(1,1,1,1);
          gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
          gl.uniform1i(u.depthPass,1);
          draw(scene,farm.start,count);
          draw(animal,0,cowCount);
          gl.bindFramebuffer(gl.FRAMEBUFFER,null);
          gl.enable(gl.DITHER);
          shadowAge=time;
        }
        gl.bindTexture(gl.TEXTURE_2D,shadows?map:blank);
        gl.uniform1f(u.texel,shadows?1/size:0);
        gl.uniform1i(u.depthPass,0);
        gl.viewport(0,0,w,h);
        gl.clearColor(.578,.764,.862,1);
        gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        draw(animal,0,cowCount);
        draw(scene,0,count);
      },
      destroy(){
        gl.deleteBuffer(animal);gl.deleteBuffer(scene);
        gl.deleteRenderbuffer(depth);
        gl.deleteFramebuffer(target);
        gl.deleteTexture(map);gl.deleteTexture(blank);
        gl.useProgram(null);gl.deleteProgram(program);
      }
    };
  }

  const initial=()=>({x:-1.24,z:3.25,y:1.055,yaw:0,pitch:0,zoom:1,follow:true,step:0});
  function camera(state,aspect){
    if(state.follow){
      const offset=state.x+.22;
      state.yaw=Math.atan2(offset,state.z);
      state.pitch=Math.atan2(state.y-.822,Math.hypot(offset,state.z));
    }
    const a=Math.sin(state.yaw),b=Math.cos(state.yaw),c=Math.sin(state.pitch),d=Math.cos(state.pitch);
    const right=[b,0,-a],up=[-a*c,d,-b*c],back=[a*d,c,b*d];
    const tx=Math.max(.518,.358*aspect)/state.zoom;
    return {eye:[state.x,state.y,state.z],right,up,back,tx,ty:tx/aspect};
  }
  function advance(s,keys,delta) {
    const x=Number(keys.has('right'))-Number(keys.has('left'));
    const z=Number(keys.has('back'))-Number(keys.has('forward'));
    const dist=Math.hypot(x,z);
    if(!dist){s.y=1.055;return;}
    const v=1.82*delta/dist,c=Math.cos(s.yaw),a=Math.sin(s.yaw);
    s.x=clamp(s.x+(c*x+a*z)*v,-6.47,6.47);
    s.z=clamp(s.z+(-a*x+c*z)*v,-5.47,5.47);
    // Keep the eye outside the animal even while moving diagonally.
    const r=Math.hypot((s.x+.215)/1.998,s.z/1.056);
    if(r<1&&r>0) {s.x=(s.x+.215)/r-.215;s.z/=r;}
    s.step+=delta*10;
    s.y=1.055+.016*Math.sin(s.step);
  }
  function picked(mesh,view,pose,u,v) {
    if(!mesh||!view)return false;
    const ray=view.back.map((n,k)=>-n+u*view.tx*view.right[k]+v*view.ty*view.up[k]);
    // Test the actual triangles, including the animated head and tail. A tap
    // through a gap between the legs belongs to the meadow.
    const rays=[[view.eye,ray]];
    for(let i=0;i<2;i++){
      const centre=i===0?mesh.pivots.head:mesh.pivots.tail;
      const angles=i===0?[0,0,-pose[0]]:[-pose[1],0,0];
      rays.push([rotate(sub(view.eye,centre),angles).map((x,k)=>x+centre[k]),rotate(ray,angles)]);
    }
    const d=mesh.data;
    const vec=i=>[d[i],d[i+1],d[i+2]];
    for(let i=0;i<d.length;i+=30){
      const [origin,dir]=rays[d[i+9]];
      const a=vec(i),ab=sub(vec(i+10),a),ac=sub(vec(i+20),a);
      const n=cross(dir,ac),f=dot(ab,n);
      if(Math.abs(f)<1e-10)continue;
      const t=sub(origin,a),l=dot(t,n)/f;
      if(l<0||l>1)continue;
      const q=cross(t,ab),m=dot(dir,q)/f;
      if(m>=0&&l+m<=1&&dot(ac,q)/f>.05)return true;
    }
    return false;
  }

  function mount(canvas,onCow) {
    if(!root.TTKCow||!canvas)return null;
    const gl=canvas.getContext('webgl',{alpha:false,antialias:true,powerPreference:'low-power'});
    if(!gl)return null;
    const farm=pasture();
    let renderer=createRenderer(gl,farm);
    if(!renderer)return null;
    const motion=root.matchMedia('(prefers-reduced-motion: reduce)');
    const keys=new Set(), fingers=new Map(), cleanup=[];
    const previousTouch=canvas.style.touchAction;
    canvas.style.touchAction='none';
    let mesh=null,state=initial(),pose=[0,0],view=null;
    let visible=true,dead=false,last=0,frame=0,timer=0,clock=0;
    let width=0,height=0,tap=null;
    function bind(el,key,fn,opts){
      el.addEventListener(key,fn,opts);
      cleanup.push(()=>el.removeEventListener(key,fn,opts));
    }
    const active=()=>!dead&&visible&&renderer&&width>0&&height>0&&!document.hidden;
    function cancel(){
      root.clearTimeout(timer); timer=0;
      if(frame)root.cancelAnimationFrame(frame);
      frame=0; last=0;
    }
    function refresh(){
      if(!active()||frame)return;
      root.clearTimeout(timer);
      timer=0;frame=root.requestAnimationFrame(paint);
    }
    function paint(stamp){
      frame=0;
      if(!active())return;
      const dt=last?Math.min(.125,(stamp-last)*.001):0;
      last=stamp;
      advance(state,keys,Math.min(dt,.06));
      if(motion.matches)state.y=1.055;
      clock+=dt;
      pose=motion.matches?[0,0]:[
        .068*Math.sin(clock*1.14)+.04*Math.sin(clock*1.86),
        .23*Math.sin(clock*2.7)*(.55+.45*Math.sin(clock))
      ];
      view=camera(state,width/height);
      renderer.paint(view,pose,width,height,clock);
      if(keys.size)refresh();
      else if(!motion.matches)timer=root.setTimeout(refresh,84);
    }
    function resize(){
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w||!h){width=height=0;cancel();return;}
      const dpr=Math.min(root.devicePixelRatio||1,2,Math.sqrt(1280000/(w*h)));
      width=Math.max(1,Math.round(w*dpr));height=Math.max(1,Math.round(h*dpr));
      if(canvas.width!==width)canvas.width=width;
      if(canvas.height!==height)canvas.height=height;
      refresh();
    }
    function setCow(generation,seed,features){
      if(dead)return;
      const model=geometry();
      root.TTKCow.build(model,generation,seed,features,0);
      mesh=model.finish();
      if(renderer)renderer.animal(mesh);
      refresh();
    }
    function home(){
      fingers.clear();keys.clear();tap=null;
      state=initial();last=0;
      refresh();
    }
    function walk(direction,active){
      if(dead)return;
      if(active){
        if(keys.has(direction))return;
        const first=!keys.size;
        keys.add(direction);
        if(first){
          // A quick touch may end before a second animation frame arrives.
          last=0;
          advance(state,keys,.04);
        }
      }else keys.delete(direction);
      refresh();
    }
    function release(){
      tap=null;fingers.clear();keys.clear();last=0;
      refresh();
    }
    function zoom(factor){
      state.zoom=clamp(state.zoom*factor,.745,2.52);
      refresh();
    }
    function gap(){
      const [a,b]=fingers.values();
      return b?Math.hypot(a[0]-b[0],a[1]-b[1]):0;
    }
    function pick(e) {
      const r=canvas.getBoundingClientRect();
      if(picked(mesh,view,pose,2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height))onCow();
    }
    bind(canvas,'pointerdown',e=>{
      if(e.button!==0||fingers.size>=2)return;
      fingers.set(e.pointerId,[e.clientX,e.clientY]);
      tap=fingers.size===1?[e.clientX,e.clientY]:null;
      canvas.setPointerCapture(e.pointerId);
    });
    bind(canvas,'pointermove',e=>{
      const prev=fingers.get(e.pointerId);
      if(!prev)return;
      const before=gap();
      if(tap&&Math.hypot(e.clientX-tap[0],e.clientY-tap[1])<6)return;
      tap=null;
      fingers.set(e.pointerId,[e.clientX,e.clientY]);
      if(fingers.size>1) {
        if(before>1&&gap()>1)zoom(gap()/before);
        return;
      }
      state.follow=false;
      state.yaw+=(e.clientX-prev[0])*2.4/Math.max(canvas.clientWidth,260);
      state.pitch=clamp(state.pitch-(e.clientY-prev[1])*1.34/Math.max(canvas.clientHeight,240),-.77,1.00);
      refresh();
    });
    bind(canvas,'pointerup',e=>{
      if(!fingers.delete(e.pointerId))return;
      const hit=tap&&Math.hypot(e.clientX-tap[0],e.clientY-tap[1])<6;
      tap=null;
      if(hit&&onCow)pick(e);
    });
    const lost=e=>{if(fingers.delete(e.pointerId))tap=null;};
    bind(canvas,'pointercancel',lost);
    bind(canvas,'lostpointercapture',lost);
    bind(canvas,'wheel',e=>{
      if(e.ctrlKey||e.metaKey)return;
      e.preventDefault();
      zoom(Math.exp(-clamp(e.deltaY*(e.deltaMode===0?1:16),-200,200)*.0015));
    },{passive:false});
    const directions={KeyW:'forward',KeyA:'left',KeyS:'back',KeyD:'right',ArrowUp:'forward',ArrowDown:'back',ArrowLeft:'left',ArrowRight:'right'};
    bind(root,'keydown',e=>{
      if(!active()||e.metaKey||e.ctrlKey||e.altKey||e.defaultPrevented||!directions[e.code])return;
      if(e.target.closest?.('input,textarea,select,[contenteditable="true"],[role="slider"],dialog,[role="dialog"]'))return;
      if(document.querySelector('dialog[open]'))return;
      e.preventDefault();
      if(!e.repeat)walk(directions[e.code],true);
    });
    bind(root,'keyup',e=>{if(keys.has(directions[e.code]))walk(directions[e.code],false);});
    bind(root,'blur',release);
    bind(document,'visibilitychange',()=>{
      if(document.hidden){cancel();release();}else resize();
    });
    bind(canvas,'webglcontextlost',event=>{
      event.preventDefault();
      renderer=null;cancel();release();
    });
    bind(canvas,'webglcontextrestored',()=>{
      renderer=createRenderer(gl,farm);
      if(renderer&&mesh)renderer.animal(mesh);
      resize();
    });
    const size=root.ResizeObserver?new ResizeObserver(resize):null;
    if(size)size.observe(canvas);else bind(root,'resize',resize);
    const seen=root.IntersectionObserver?new IntersectionObserver(entries=>{
      visible=entries[entries.length-1].isIntersecting;
      if(!visible){cancel();release();}else resize();
    }):null;
    if(seen)seen.observe(canvas);
    resize();
    return {setCow,home,walk,destroy(){
      dead=true;cancel();
      if(seen)seen.disconnect();
      if(size)size.disconnect();
      cleanup.forEach(fn=>fn());
      if(renderer)renderer.destroy();
      canvas.style.touchAction=previousTouch;
    }};
  }
  root.TTKFarm=Object.freeze({mount});
})(window);
