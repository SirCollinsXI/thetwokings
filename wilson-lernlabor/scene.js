/* Wilsons Corner · Injection moulding lab · standalone WebGL renderer.
   Original procedural geometry; no network, images, fonts or third-party engine.
   This is a schematic teaching model, not machine control or process simulation. */
(function () {
  'use strict';
  const PI = Math.PI;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t * t * (3 - 2 * t);
  const overviewTarget = [0,2.1,0];
  const overviewDistance = 18.6;
  const focusDuration = 480;
  const nozzleInspectionGap = 1.48;
  const barrelFront = 1.48;
  // Positions relative to the stationary barrel. A melt cushion remains after packing.
  const meteredTip = 2.58, filledTip = 1.69, packedTip = 1.57;
  const colors = {
    white: [0.82, 0.85, 0.87], whiteTop: [0.91, 0.93, 0.94],
    steel: [0.56, 0.61, 0.66], silver: [0.83, 0.87, 0.91],
    dark: [0.10, 0.22, 0.20], green: [0.09, 0.37, 0.31],
    greenLight: [0.19, 0.57, 0.45], gold: [0.95, 0.72, 0.27],
    copper: [0.69, 0.36, 0.19], heater: [0.91, 0.56, 0.30],
    black: [0.12, 0.18, 0.18], ground: [0.86, 0.89, 0.90],
    grid: [0.82, 0.87, 0.83], shadow: [0.70, 0.77, 0.72],
    red: [0.75, 0.19, 0.16], glow: [0.54, 0.78, 0.65],
    melt: [1.0, 0.66, 0.16], blue: [0.42, 0.68, 0.77]
  };
  // Metalness and roughness distinguish turned steel, cast surfaces and lacquer.
  const finishes = new Map([
    [colors.silver, [.98,.19]], [colors.steel, [.85,.33]], [colors.copper, [.85,.32]],
    [colors.heater, [.72,.39]], [colors.black, [.12,.66]], [colors.dark, [.35,.58]],
    [colors.white, [.11,.32]], [colors.whiteTop, [.13,.26]], [colors.green, [.15,.28]],
    [colors.greenLight, [.02,.24]], [colors.ground, [-1,.88]]
  ]);
  const polymerFinish = [0,.38];
  const finishFor = color => finishes.get(color) || polymerFinish;
  const ids = ['machine', 'granules', 'hopper', 'screw', 'barrel', 'nozzle', 'mold', 'clamp', 'ejector', 'guard', 'part'];
  const idIndex = Object.fromEntries(ids.map((id, i) => [id, i + 1]));
  const keyLight=normalize([-.45,.9,.65]),fillLight=normalize([.8,.25,-.6]);

  function multiply(a, b) {
    const r = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let row = 0; row < 4; row++) {
      r[c * 4 + row] = a[row] * b[c * 4] + a[4 + row] * b[c * 4 + 1] + a[8 + row] * b[c * 4 + 2] + a[12 + row] * b[c * 4 + 3];
    }
    return r;
  }
  function perspective(fov, aspect, near, far) {
    const f = 1 / Math.tan(fov / 2), nf = 1 / (near - far);
    return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
  }
  function normalize(v) { const l = Math.hypot(...v) || 1; return v.map(x => x / l); }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function lookAt(eye, target) {
    const z = normalize(eye.map((v, i) => v - target[i]));
    const x = normalize(cross([0, 1, 0], z)), y = cross(z, x);
    const dot = a => -(a[0] * eye[0] + a[1] * eye[1] + a[2] * eye[2]);
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, dot(x), dot(y), dot(z), 1]);
  }
  function model(p, s, rx = 0, ry = 0, rz = 0) {
    const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz);
    // Rotation Rz * Ry * Rx; columns are the scaled local axes.
    const r = [cz * cy, sz * cy, -sy,
      cz * sy * sx - sz * cx, sz * sy * sx + cz * cx, cy * sx,
      cz * sy * cx + sz * sx, sz * sy * cx - cz * sx, cy * cx];
    return {
      matrix: new Float32Array([r[0] * s[0], r[1] * s[0], r[2] * s[0], 0, r[3] * s[1], r[4] * s[1], r[5] * s[1], 0, r[6] * s[2], r[7] * s[2], r[8] * s[2], 0, p[0], p[1], p[2], 1]),
      normal: new Float32Array(r.map((n, i) => n / (s[Math.floor(i / 3)] || 1)))
    };
  }

  function meshBuilder() {
    const p = [], n = [];
    function tri(a, b, c, normal) {
      const norm = normal || normalize(cross(b.map((v, i) => v - a[i]), c.map((v, i) => v - a[i])));
      for (const v of [a, b, c]) { p.push(...v); n.push(...norm); }
    }
    function quad(a, b, c, d, normal) { tri(a, b, c, normal); tri(a, c, d, normal); }
    return {p, n, tri, quad};
  }
  function cube() {
    const m = meshBuilder(), v = [[-0.5,-0.5,-0.5],[0.5,-0.5,-0.5],[0.5,0.5,-0.5],[-0.5,0.5,-0.5],[-0.5,-0.5,0.5],[0.5,-0.5,0.5],[0.5,0.5,0.5],[-0.5,0.5,0.5]];
    for (const [a,b,c,d] of [[4,5,6,7],[1,0,3,2],[0,4,7,3],[5,1,2,6],[3,7,6,2],[0,1,5,4]]) m.quad(v[a],v[b],v[c],v[d]);
    return m;
  }
  // X-axis cylinders use x +/-0.5, radius 1; half-shell omits the camera-facing half.
  function cylinder(segments = 24, half = false, tip = 1, caps = true) {
    const m = meshBuilder(), start = half ? PI : 0, end = half ? 2 * PI : 2 * PI;
    const steps = half ? Math.ceil(segments / 2) : segments;
    for (let i = 0; i < steps; i++) {
      const a = start + (end - start) * i / steps, b = start + (end - start) * (i + 1) / steps;
      const p1 = [-0.5,Math.cos(a),Math.sin(a)], p2 = [0.5,Math.cos(a)*tip,Math.sin(a)*tip], p3 = [0.5,Math.cos(b)*tip,Math.sin(b)*tip], p4 = [-0.5,Math.cos(b),Math.sin(b)];
      m.quad(p1,p2,p3,p4,normalize([1-tip,Math.cos((a+b)/2),Math.sin((a+b)/2)]));
      if (caps) { m.tri([-0.5,0,0],p4,p1,[-1,0,0]); m.tri([0.5,0,0],p2,p3,[1,0,0]); }
    }
    return m;
  }
  function ring(segments = 28, inner = 0.65) {
    const m = meshBuilder();
    for (let i=0;i<segments;i++) {
      const a=i/segments*2*PI,b=(i+1)/segments*2*PI;
      const pt=(x,r,t)=>[x,r*Math.cos(t),r*Math.sin(t)];
      m.quad(pt(-.5,1,a),pt(.5,1,a),pt(.5,1,b),pt(-.5,1,b),[0,Math.cos((a+b)/2),Math.sin((a+b)/2)]);
      m.quad(pt(.5,inner,a),pt(-.5,inner,a),pt(-.5,inner,b),pt(.5,inner,b),[0,-Math.cos((a+b)/2),-Math.sin((a+b)/2)]);
      m.quad(pt(.5,1,a),pt(.5,inner,a),pt(.5,inner,b),pt(.5,1,b),[1,0,0]);
      m.quad(pt(-.5,inner,a),pt(-.5,1,a),pt(-.5,1,b),pt(-.5,inner,b),[-1,0,0]);
    }
    return m;
  }
  // Turned profiles run along X. The radial section includes both outer and
  // inner surfaces where a rim or a bore is visible to the learner.
  function turned(profile,segments,section=false){
    const m=meshBuilder();
    for(let j=1;j<profile.length;j++){
      const [x0,r0]=profile[j-1],[x1,r1]=profile[j];
      for(let i=section?segments/2:0;i<segments;i++){
        const a=i*2*PI/segments,b=(i+1)*2*PI/segments;
        const point=(x,r,t)=>[x,r*Math.cos(t),r*Math.sin(t)];
        const normal=t=>normalize([r0-r1,(x1-x0)*Math.cos(t),(x1-x0)*Math.sin(t)]);
        const v=[point(x0,r0,a),point(x0,r0,b),point(x1,r1,b),point(x1,r1,a)];
        for(const k of [0,1,2,0,2,3]){
          m.p.push(...v[k]);m.n.push(...normal(segments===6?(a+b)/2:k===0||k===3?a:b));
        }
      }
    }
    return m;
  }
  // Outer radius and bore radius share axial stations, so cutting the body
  // also exposes the true wall thickness on either side of the melt channel.
  function boredBody(stations, segments, section=false) {
    const outside=stations.map(([x,r])=>[x,r]);
    const inside=stations.map(([x,,r])=>[x,r]).reverse();
    const mesh=turned([...outside,...inside,outside[0]],segments,section);
    if(section){
      for(let i=1;i<stations.length;i++){
        const [x0,r0,b0]=stations[i-1],[x1,r1,b1]=stations[i];
        for(const side of [-1,1]){
          mesh.quad([x0,side*r0,0],[x1,side*r1,0],[x1,side*b1,0],[x0,side*b0,0],[0,0,1]);
        }
      }
    }
    return mesh;
  }
  // Annular faces and cylinders form real recesses and bores along the X axis.
  // Ring samples include the corners when connected to a square plate.
  function axialProfile(profile, segments, section=false) {
    const mesh=meshBuilder(),steps=section?segments/2:segments;
    const ringPoint=([x,r,square],angle)=>{
      const y=Math.cos(angle),z=Math.sin(angle);
      const radius=square?r/Math.max(Math.abs(y),Math.abs(z)):r;
      return [x,radius*y,radius*z];
    };
    for(let i=0;i<steps;i++){
      const a=i/segments*2*PI+(section?PI:0),b=a+2*PI/segments;
      for(let j=1;j<profile.length;j++){
        const inner=profile[j-1],outer=profile[j];
        mesh.quad(ringPoint(inner,a),ringPoint(outer,a),ringPoint(outer,b),ringPoint(inner,b));
      }
    }
    return mesh;
  }
  function castPlate(){
    const m=meshBuilder();
    // Chamfer the planform at the corners and bevel both parting edges.
    const corners=[[-.41,-.5],[.41,-.5],[.5,-.41],[.5,.41],[.41,.5],[-.41,.5],[-.5,.41],[-.5,-.41]];
    const rings=[[-.5,.974],[-.43,1],[.43,1],[.5,.974]].map(([x,s])=>corners.map(([y,z])=>[x,y*s,z*s]));
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      for(let k=0;k<3;k++)m.quad(rings[k][i],rings[k][j],rings[k+1][j],rings[k+1][i]);
      m.tri([-.5,0,0],rings[0][j],rings[0][i],[-1,0,0]);
      m.tri([.5,0,0],rings[3][i],rings[3][j],[1,0,0]);
    }
    return m;
  }
  // Bent flexible lines are generated once; each assembly reuses their mesh.
  function hose(segments,sides){
    const m=meshBuilder(),points=[];
    const curve=t=>[t, -.36*Math.sin(PI*t),.15*Math.sin(PI*t*2)];
    for(let j=0;j<=segments;j++){
      const t=j/segments,center=curve(t);
      const tangent=normalize([1,-.36*PI*Math.cos(PI*t),.30*PI*Math.cos(2*PI*t)]);
      const side=normalize(cross(tangent,[0,0,1])),up=cross(tangent,side);
      points.push(Array.from({length:sides},(_,i)=>{
        const angle=i*2*PI/sides;
        return center.map((v,k)=>v+.028*(side[k]*Math.cos(angle)+up[k]*Math.sin(angle)));
      }));
    }
    for(let j=0;j<segments;j++)for(let i=0;i<sides;i++){
      const k=(i+1)%sides;
      m.quad(points[j][i],points[j][k],points[j+1][k],points[j+1][i]);
    }
    return m;
  }
  function screw(segmentsPerTurn=26) {
    const m=meshBuilder(),turns=7,steps=turns*segmentsPerTurn,length=3.48;
    // Feed is at +X. The root becomes thicker through the compression zone
    // towards the nozzle, leaving a shallower metering channel.
    for(let i=0;i<steps;i++){
      const flight=t=>{
        const angle=t*turns*2*PI,x=-length/2+t*length;
        const root=.173+.12*(1-ease(clamp((t-.24)/.42,0,1)));
        return [[x-.038,root],[x-.015,.389],[x+.026,.389],[x+.049,root]]
          .map(([axial,r])=>[axial,r*Math.cos(angle),r*Math.sin(angle)]);
      };
      const a=flight(i/steps),b=flight((i+1)/steps);
      for(let j=0;j<3;j++)m.quad(a[j],b[j],b[j+1],a[j+1]);
    }
    return m;
  }
  function sphere(segments=10,rings=6) {
    const m=meshBuilder();
    const p=(a,b)=>[Math.cos(a)*Math.sin(b),Math.cos(b),Math.sin(a)*Math.sin(b)];
    for(let j=0;j<rings;j++) for(let i=0;i<segments;i++) {
      const a=i*2*PI/segments,b=(i+1)*2*PI/segments,c=j*PI/rings,d=(j+1)*PI/rings;
      m.quad(p(a,c),p(b,c),p(b,d),p(a,d),normalize(p((a+b)/2,(c+d)/2)));
    }
    return m;
  }

  const lightView=multiply(new Float32Array([
    1/8,0,0,0, 0,1/6.5,0,0, 0,0,-2/28,0, 0,0,-1,1
  ]),lookAt([-6.1,13.2,9.3],[0,2.0,0]));
  const shadowVertex=`attribute vec3 aPosition; uniform mat4 uModel; uniform mat4 uLight;
    void main(){gl_Position=uLight*uModel*vec4(aPosition,1.0);}`;
  const shadowFragment=`precision mediump float;
    void main(){float depth=gl_FragCoord.z*255.0;
      gl_FragColor=vec4(floor(depth)/255.0,fract(depth),0.0,1.0);}`;
  const vertex = `precision highp float; attribute vec3 aPosition; attribute vec3 aNormal;
    uniform mat4 uModel; uniform mat4 uViewProjection; uniform mat4 uLight; uniform mat3 uNormal;
    varying mediump vec3 vShadow;
    varying mediump vec3 vNormal; varying mediump vec3 vWorld; varying mediump float vDepth;
    void main(){ vec4 w=uModel*vec4(aPosition,1.0); vWorld=w.xyz; vShadow=(uLight*w).xyz*.5+.5; vNormal=normalize(uNormal*aNormal); gl_Position=uViewProjection*w; vDepth=gl_Position.w; }`;
  const fragment = `precision mediump float;
    uniform vec4 uColor;
    uniform float uPick;
    uniform vec3 uPickColor;
    uniform vec3 uEye;
    uniform vec2 uFinish;
    uniform sampler2D uShadow;
    uniform float uShadowStep;
    varying mediump vec3 vShadow;
    float blocked(vec2 delta,float threshold){
      vec2 packedDepth=texture2D(uShadow,vShadow.xy+delta*uShadowStep).rg;
      return smoothstep(.0005,.0025,threshold-packedDepth.x-packedDepth.y/255.0);
    }
    float shadow(float lightFacing){
      if(uShadowStep<=0.0)return 0.0;
      float depth=vShadow.z-.0025-.0025*(1.0-lightFacing);
      return .25*(blocked(vec2(-1.3,-.6),depth)+blocked(vec2(.6,-1.3),depth)
        +blocked(vec2(1.3,.6),depth)+blocked(vec2(-.6,1.3),depth));
    }
    varying mediump vec3 vNormal; varying mediump vec3 vWorld; varying mediump float vDepth;
    // Analytic reflections from a studio floor, ceiling panels and two strip lights.
    // The soft margins widen with surface roughness.
    vec3 studio(vec3 r,float rough){
      float margin=.035+.30*rough;
      float horizon=smoothstep(-.18-margin,.16+margin,r.y);
      vec3 env=mix(vec3(.18,.22,.24),vec3(.54,.62,.71),horizon);
      float strip=1.0-smoothstep(.10,.10+margin,abs(r.y-.30+.22*r.x));
      float side=1.0-smoothstep(.12,.12+margin,abs(r.x+.55));
      float overhead=smoothstep(.43,.88,r.y);
      return env+strip*vec3(.65,.67,.67)+side*overhead*vec3(.52,.56,.63)+overhead*.28;
    }
    void main(){
      if(uPick>.5){gl_FragColor=vec4(uPickColor,1.0);return;}
      if(uFinish.x<0.0){
        vec2 outside=max(abs(vWorld.xz-vec2(.02,0.0))-vec2(5.77,1.19),vec2(0.0));
        float distanceToChassis=length(outside);
        float contact=(1.0-smoothstep(0.0,1.62,distanceToChassis))*.20
          +(1.0-smoothstep(0.0,.38,distanceToChassis))*.13;
        vec2 seam=abs(fract((vWorld.xz+.012)/2.0)-.5);
        float grid=smoothstep(.493,.5,max(seam.x,seam.y));
        gl_FragColor=vec4(uColor.rgb*(1.0-contact-grid*.036-.13*shadow(1.0)),1.0);
        return;
      }
      vec3 n=normalize(vNormal),v=normalize(uEye-vWorld);
      vec3 key=normalize(vec3(-.57,.82,.78));
      float hemi=n.y*.5+.5,ndl=max(dot(n,key),0.0);
      float rim=pow(1.0-max(dot(n,v),0.0),5.0);
      float rough=uFinish.y,metal=uFinish.x;
      float visibility=1.0-.65*shadow(ndl);
      float grain=fract(dot(fract(vWorld*vec3(73.1,79.7,64.9)),vec3(.26,.39,.35)))-.5;
      vec3 diffuse=uColor.rgb*(.33+.25*hemi+.47*ndl*visibility);
      vec3 environment=studio(reflect(-v,n),rough);
      float highlight=pow(max(dot(n,normalize(key+v)),0.0),mix(94.0,13.0,rough));
      vec3 lit=mix(diffuse,uColor.rgb*(.20+.82*environment+.09*ndl)*(.65+.35*visibility),metal)
        +(.065+.09*metal)*highlight+(.045+.09*rim)*(1.0-metal)*environment;
      lit*=1.0+grain*(.018+.040*metal);
      float fog=clamp((vDepth-19.0)/90.0,0.0,0.12);
      gl_FragColor=vec4(mix(lit,vec3(.90,.92,.93),fog),uColor.a);
    }`;
  const highlightVertex = `attribute vec2 aPosition;
    varying vec2 vUV;
    void main(){vUV=aPosition*.5+.5;gl_Position=vec4(aPosition,0.0,1.0);}`;
  const highlightFragment = `precision mediump float;
    uniform sampler2D uMask;
    uniform vec2 uPixel;
    uniform float uGlow;
    varying vec2 vUV;
    float mask(vec2 offset){return texture2D(uMask,vUV+uPixel*offset).r;}
    float spread(float radius){
      vec2 a=vec2(radius,0.0), b=vec2(radius*.707);
      return max(max(max(mask(a),mask(-a)),max(mask(a.yx),mask(-a.yx))),
        max(max(mask(b),mask(-b)),max(mask(vec2(b.x,-b.y)),mask(vec2(-b.x,b.y)))));
    }
    void main(){
      float outside=1.0-mask(vec2(0.0));
      float edge=max(spread(1.5),spread(3.0))*outside;
      float halo=(spread(5.0)*.54+spread(8.0)*.30+spread(12.0)*.16)*uGlow*outside;
      gl_FragColor=vec4(mix(vec3(0.0,.49,.79),vec3(1.0,.60,.055),uGlow),max(edge*.96,halo));
    }`;

  class WilsonScene {
    constructor(canvas, opts = {}) {
      this.canvas=canvas; this.opts=opts; this.healthy=false; this.destroyed=false;
      this.selected=''; this.highlight='original'; this.cutaway=true; this.stage='idle'; this.progress=0;
      this.theta=.47; this.phi=.35; this.distance=overviewDistance; this.target=overviewTarget.slice();
      this.raf=0; this.meshes={}; this._listeners=[]; this._pointers=new Map();
      this.compact=window.matchMedia('(pointer: coarse)').matches;
      try {
        const contextOptions={antialias:!this.compact,alpha:true,preserveDrawingBuffer:false,premultipliedAlpha:false};
        try{this.gl=canvas.getContext('webgl',contextOptions)||canvas.getContext('experimental-webgl',contextOptions);}catch(_){this.gl=null;}
        if(!this.gl){this.ctx=canvas.getContext('2d',{alpha:true});if(!this.ctx)throw new Error('Dieser Browser stellt weder WebGL noch Canvas bereit.');}
        this.mode=this.gl?'webgl':'software';
        this._initialize(); this._input(); this._resize();
        this.resizeObserver=typeof ResizeObserver==='function'?new ResizeObserver(()=>this._resize()):null;
        if(this.resizeObserver)this.resizeObserver.observe(canvas);
        else this._listen(window,'resize',()=>this._resize());
        this._listen(document,'visibilitychange',()=>{
          if(document.hidden){cancelAnimationFrame(this.raf);this.raf=0;}
          else this._invalidate();
        });
        this._listen(canvas,'webglcontextlost',event=>{event.preventDefault();this.healthy=false;this.opts.onError?.('Der 3D-Kontext ist vorübergehend ausgefallen.');});
        this._listen(canvas,'webglcontextrestored',()=>{
          try{this._initialize();this._resize();this.healthy=true;this._invalidate();this.opts.onReady?.();}
          catch(e){this.opts.onError?.(e.message);}
        });
        this.healthy=true; this._invalidate(); this.opts.onReady?.();
      }catch(error){this.lastError=error.message;this.opts.onError?.(error.message);}
    }
    _initialize(){
      const detailed=this.gl&&!this.compact;
      const radialSegments=detailed?40:24;
      const cavityProfile=[
        [.57,.28],[.623,.23],[.618,.183],[.592,.129],[.572,.070],[.568,.049],[.18,.079],[.18,.575],[.165,.595],[.015,.605],
        [0,.62],[0,.64,true],[.57,.64,true],[.57,.28]
      ].reverse();
      const ejectorBore=[
        [0,.052],[-.37,.052],[-.37,.31,true],[0,.31,true],[0,.052]
      ].reverse();
      const coreProfile=[[0,.25],[.162,.25],[.172,.237],[.172,0]].reverse();
      const ringProfile=[[.008,.253],[.008,.593],[.143,.586],[.166,.558],[.166,.251],[.008,.253]].reverse();
      // Open radius nozzle, local origin at the outlet. The convex seat,
      // straight shank and spanner flats are distinct from the barrel head.
      const nozzleBody=[
        [0,.047,.036],[.006,.074,.036],[.016,.103,.036],[.032,.137,.037],
        [.057,.169,.039],[.097,.185,.041],[.245,.194,.049],[.277,.212,.051],
        [.300,.215,.052],[.308,.197,.052],[.324,.197,.053],[.331,.215,.053],
        [.527,.215,.057],[.542,.196,.059],[.626,.196,.062]
      ];
      const nozzleFlats=[[.345,.221,.209],[.366,.252,.209],[.489,.252,.209],[.511,.221,.209]];
      const head=[[1.183,.225,.062],[1.213,.308,.066],[1.26,.352,.075],
        [1.32,.410,.12],[1.38,.438,.23],[barrelFront,.47,.392]];
      const platen=[[.585,.54],[.585,1.42,true],[1.115,1.42,true],[1.115,.58],[1.085,.54],[.585,.54]].reverse();
      const generators={
        cube:cube(),cylinder:cylinder(detailed?24:20),collar:cylinder(detailed?36:24),
        pin:cylinder(detailed?12:8),hex:cylinder(6),half:cylinder(detailed?52:32,true,1,false),
        barrel:cylinder(detailed?52:32),cone:cylinder(detailed?48:32,false,.23,false),
        fixedPlaten:axialProfile(platen,radialSegments),
        fixedPlatenSection:axialProfile(platen,radialSegments,true),ring:ring(detailed?40:28),
        plate:castPlate(),
        cavity:axialProfile(cavityProfile,radialSegments),
        cavitySection:axialProfile(cavityProfile,radialSegments,true),
        ejectorBore:axialProfile(ejectorBore,16),
        core:axialProfile(coreProfile,radialSegments),
        coreSection:axialProfile(coreProfile,radialSegments,true),
        mouldedRing:axialProfile(ringProfile,radialSegments),
        mouldedRingSection:axialProfile(ringProfile,radialSegments,true),
        hose:hose(detailed?16:9,detailed?8:5),
        hopper:turned([[.0,.172],[.08,.187],[.81,.775],[.85,.79],[1.45,.79],[1.469,.816],[1.495,.827],[1.52,.809],[1.526,.786],[1.507,.761],[.86,.761],[.13,.16],[0,.146],[0,.172]],detailed?64:32),
        root:turned([[-1.95,.292],[-1.04,.292],[-.78,.285],[.05,.229],[.55,.178],[.9,.173],[1.86,.173]],detailed?40:23),
        valve:turned([[-.20,.025],[-.135,.194],[-.075,.288],[-.034,.292],[-.016,.214],[.035,.214],[.045,.289],[.112,.289],[.118,.215],[.17,.215]],detailed?40:22),
        sprueNozzle:boredBody(nozzleBody,radialSegments),
        sprueNozzleSection:boredBody(nozzleBody,radialSegments,true),
        nozzleOutlet:turned([[.08,.039],[.028,.0358],[.005,.0358]],radialSegments),
        nozzleFlats:boredBody(nozzleFlats,6),nozzleFlatsSection:boredBody(nozzleFlats,6,true),
        barrelHead:boredBody(head,radialSegments),barrelHeadSection:boredBody(head,radialSegments,true),
        meltReducer:turned(head.map(([x,,r])=>[x,r*.99]),radialSegments),
        stackLens:turned([[-.5,0],[-.5,.87],[-.44,1],[-.29,.94],[-.20,1],[0,.94],[.13,1],[.29,.94],[.39,1],[.5,.86],[.5,0]],detailed?18:12),
        screw:screw(detailed?30:18),sphere:sphere(detailed?10:8,detailed?6:5),disc:cylinder(detailed?48:32)
      };
      if(!this.gl){
        this._initializeSoftware(generators);
        return;
      }
      this._initializeWebGL(generators);
    }
    _initializeSoftware(generators){
      // Recombine coplanar triangles into their original quads for Canvas2D.
      this.cpuMeshes={};
      for(const [name,data] of Object.entries(generators)){
        const faces=[];
        const same=(array,a,b)=>Math.abs(array[a]-array[b])<1e-6&&Math.abs(array[a+1]-array[b+1])<1e-6&&Math.abs(array[a+2]-array[b+2])<1e-6;
        for(let i=0;i<data.p.length;){
          const points=[data.p.slice(i,i+3),data.p.slice(i+3,i+6),data.p.slice(i+6,i+9)];
          const normal=data.n.slice(i,i+3);
          if(i+18<=data.p.length&&same(data.p,i,i+9)&&same(data.p,i+6,i+12)&&same(data.n,i,i+9)){
            points.push(data.p.slice(i+15,i+18));i+=18;
          }else i+=9;
          const center=points[0].map((_,axis)=>points.reduce((sum,point)=>sum+point[axis],0)/points.length);
          faces.push({points,normal,center});
        }
        this.cpuMeshes[name]=faces;
      }
    }
    _initializeWebGL(generators){
      const gl=this.gl,compile=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error('3D-Shader konnte nicht geladen werden: '+gl.getShaderInfoLog(s));return s;};
      const link=(vert,frag)=>{
        const program=gl.createProgram(),vs=compile(gl.VERTEX_SHADER,vert),fs=compile(gl.FRAGMENT_SHADER,frag);
        gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
        gl.deleteShader(vs);gl.deleteShader(fs);
        if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('3D-Renderer konnte nicht initialisiert werden.');
        return program;
      };
      this.pickTarget=null;
      this.program=link(vertex,fragment);
      const shadowProgram=link(shadowVertex,shadowFragment);
      this.shadowPass={
        program:shadowProgram,position:gl.getAttribLocation(shadowProgram,'aPosition'),
        light:gl.getUniformLocation(shadowProgram,'uLight'),model:gl.getUniformLocation(shadowProgram,'uModel'),
        size:this.compact?512:1024,lastKey:null
      };
      const program=link(highlightVertex,highlightFragment),quad=gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER,quad);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
      this.highlightPass={
        program,quad,position:gl.getAttribLocation(program,'aPosition'),
        pixel:gl.getUniformLocation(program,'uPixel'),glow:gl.getUniformLocation(program,'uGlow'),
        mask:gl.getUniformLocation(program,'uMask'),frame:gl.createFramebuffer(),
        texture:gl.createTexture(),depth:gl.createRenderbuffer(),width:0,height:0,ready:false
      };
      this.attr={p:gl.getAttribLocation(this.program,'aPosition'),n:gl.getAttribLocation(this.program,'aNormal')}; this.uni={};
      for(const name of ['uModel','uViewProjection','uNormal','uColor','uEye','uFinish','uPick','uPickColor','uLight','uShadowStep','uShadow'])this.uni[name]=gl.getUniformLocation(this.program,name);
      for(const [name,data] of Object.entries(generators)) {
        const p=gl.createBuffer(),n=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,p);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data.p),gl.STATIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,n);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data.n),gl.STATIC_DRAW);
        this.meshes[name]={p,n,count:data.p.length/3};
      }
      gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);
    }
    _listen(target,name,fn,opts){target.addEventListener(name,fn,opts);this._listeners.push([target,name,fn,opts]);}
    _input(){
      const c=this.canvas; c.style.touchAction='none'; c.style.cursor='grab';
      this._listen(c,'pointerdown',e=>{
        if(e.button!==undefined&&e.button!==0)return;
        this._focusMotion=null;
        this._pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
        this._down={x:e.clientX,y:e.clientY,travel:0,multi:this._pointers.size>1};
        if(this._pointers.size>1)this._pinch=this._pinchDistance();
        try{c.setPointerCapture(e.pointerId);}catch(_){} c.style.cursor='grabbing';
      });
      this._listen(c,'pointermove',e=>{
        const old=this._pointers.get(e.pointerId);if(!old)return;
        const dx=e.clientX-old.x,dy=e.clientY-old.y;
        this._pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
        if(this._down)this._down.travel+=Math.hypot(dx,dy);
        if(this._pointers.size>1){
          if(this._down)this._down.multi=true;
          const d=this._pinchDistance();if(this._pinch)this.distance=clamp(this.distance*this._pinch/d,2.1,29);
          this._pinch=d;
        }else{this.theta-=dx*.006;this.phi=clamp(this.phi+dy*.005,.09,1.08);}
        this._invalidate();
      });
      const end=e=>{
        const didDrag=!this._down||this._down.travel>(e.pointerType==='touch'?11:7)||this._down.multi;
        this._pointers.delete(e.pointerId);this._pinch=0;
        if(!didDrag&&e.type==='pointerup')this._pick(e.clientX,e.clientY);
        if(!this._pointers.size){this._down=null;c.style.cursor='grab';}
      };
      this._listen(c,'pointerup',end);this._listen(c,'pointercancel',end);
      this._listen(c,'lostpointercapture',e=>{
        this._pointers.delete(e.pointerId);this._pinch=0;
        if(!this._pointers.size){this._down=null;c.style.cursor='grab';}
      });
      this._listen(c,'wheel',e=>{e.preventDefault();this.zoom(e.deltaY*.008);},{passive:false});
      this._listen(c,'contextmenu',e=>e.preventDefault());
      this._listen(c,'keydown',e=>{
        let handled=true;
        if(e.key==='ArrowLeft')this.theta+=.11;
        else if(e.key==='ArrowRight')this.theta-=.11;
        else if(e.key==='ArrowUp')this.phi=clamp(this.phi+.08,.09,1.08);
        else if(e.key==='ArrowDown')this.phi=clamp(this.phi-.08,.09,1.08);
        else if(e.key==='+'||e.key==='=')this.zoom(-1.2);
        else if(e.key==='-'||e.key==='−')this.zoom(1.2);
        else if(e.key==='0')this.resetView();
        else handled=false;
        if(handled){e.preventDefault();this._focusMotion=null;this._invalidate();}
      });
    }
    _pinchDistance(){const a=[...this._pointers.values()];return a.length>1?Math.max(1,Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)):0;}
    _resize(){
      if(!this.gl&&!this.ctx)return;
      const rect=this.canvas.getBoundingClientRect(),width=Math.max(1,rect.width),height=Math.max(1,rect.height);
      const maximumPixels=this.gl?1500000:750000;
      const preferredRatio=this.gl?(this.compact?1.5:2):(this.compact?1:1.25);
      const ratio=Math.min(window.devicePixelRatio||1,preferredRatio,Math.sqrt(maximumPixels/(width*height)));
      const w=Math.max(1,Math.round(width*ratio)),h=Math.max(1,Math.round(height*ratio));
      if(width===this.width&&height===this.height&&ratio===this.dpr)return;
      this.width=width;this.height=height;this.dpr=ratio;
      if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;}
      this._invalidate();
    }
    select(id){
      const selected=ids.includes(id)?id:'';
      if(selected!==this.selected){
        this.selected=selected;
        if(selected!=='nozzle')this._nozzleInspection=false;
        this._invalidate();
      }
    }
    setHighlight(mode){
      const highlight=['outline','glow'].includes(mode)?mode:'original';
      if(highlight!==this.highlight){this.highlight=highlight;this._invalidate();}
    }
    setCutaway(value){
      if(!!value!==this.cutaway){this.cutaway=!!value;this._invalidate();}
    }
    setStage(stage,progress=0){
      const nextStage=['idle','close','inject','hold','cool','open','eject','done','inspect-pins','inspect-open'].includes(stage)?stage:'idle';
      const nextProgress=clamp(Number(progress)||0,0,1);
      if(nextStage===this.stage&&nextProgress===this.progress)return;
      if(nextStage!=='idle'&&nextStage!=='done')this._nozzleInspection=false;
      this.stage=nextStage;this.progress=nextProgress;this._invalidate();
    }
    resetView(){
      this._focusMotion=null;this._cycleView=null;
      this.theta=.47;this.phi=.35;this.distance=overviewDistance;this.target=overviewTarget.slice();this._invalidate();
    }
    zoom(delta){this._focusMotion=null;this.distance=clamp(this.distance+delta,2.1,29);this._invalidate();}
    focus(id,immediate=false){
      if(!this.healthy||!ids.includes(id))return;
      this._cycleView=null;
      this._nozzleInspection=id==='nozzle'&&(this.stage==='idle'||this.stage==='done');
      this._scene();
      if(this._nozzleInspection){
        this._frameCamera([.92+nozzleInspectionGap,2.68,0],2.65,-.38,.46,immediate);
        return;
      }
      const anchor=this.anchors[id];
      if(id==='machine'){this.resetView();return;}
      // Anchors label the top edges. Compose the camera on the actual part centre.
      const views={
        granules:[4.9,-.35,.20,.64],hopper:[6.5,-.83,.47,.29],screw:[7.7,0,.19,.24],
        barrel:[8.4,-.50,.24,.31],nozzle:[4.6,.02,-.31,.27],mold:[6.5,-.77,.40,.30],
        clamp:[12.0,-.96,.52,.34],ejector:[5.6,.25,.72,.26],
        guard:[12.2,-1.38,.36,.25],part:[4.3,.07,.35,.46]
      };
      const [distance,offsetY,theta,phi]=views[id];
      const target=[anchor[0],anchor[1]+offsetY,anchor[2]];
      this._frameCamera(target,distance,theta,phi,immediate);
    }
    focusCycle(stage,immediate=false) {
      // Hold the view still through the forward stroke, pack and recovery so
      // the barrel gives a fixed reference for comparing the screw positions.
      const view=['inject','hold','cool'].includes(stage)?'screw':'mold';
      this.select(stage==='eject'?'ejector':view==='screw'?'screw':'mold');
      if(this._cycleView===view)return;
      this._cycleView=view;
      if(view==='screw')this._frameCamera([3.08,2.71,0],5.85,.04,.47,immediate);
      else this._frameCamera([-.77,2.63,0],7.20,.42,.26,immediate);
    }
    inspectMold(view,immediate=false) {
      // A dry-run pose exposes the pins without creating a moulded part.
      this.setStage(view==='closed'?'close':view==='pins'?'inspect-pins':'inspect-open',view==='closed'?1:0);
      this._frameCamera(view==='nozzle'?[.18,2.68,0]:
        view==='closed'?[0,2.68,0]:[-1.60,2.68,0],
        5.3,view==='nozzle'?-.78:view==='closed'?0:.76,view==='closed'?.10:.24,immediate);
    }
    _frameCamera(target,distance,theta,phi,immediate) {
      const yawDelta=Math.atan2(Math.sin(theta-this.theta),Math.cos(theta-this.theta));
      if(immediate){
        this._focusMotion=null;this.target=target;this.distance=distance;this.theta=theta;this.phi=phi;
      }else{
        this._focusMotion={start:performance.now(),from:this.target,fromDistance:this.distance,target,distance,
          fromTheta:this.theta,theta:this.theta+yawDelta,fromPhi:this.phi,phi};
      }
      this._invalidate();
    }
    _moveFocus(time){
      const move=this._focusMotion;
      if(!move)return;
      const progress=clamp((time-move.start)/focusDuration,0,1),t=ease(progress);
      this.target=move.from.map((value,i)=>lerp(value,move.target[i],t));
      this.distance=lerp(move.fromDistance,move.distance,t);
      this.theta=lerp(move.fromTheta,move.theta,t);this.phi=lerp(move.fromPhi,move.phi,t);
      if(progress===1)this._focusMotion=null;
    }
    _camera(){
      const aspect=this.width/this.height,fit=Math.max(1,1.48/aspect),d=this.distance*fit;
      const eye=[this.target[0]+Math.sin(this.theta)*Math.cos(this.phi)*d,this.target[1]+Math.sin(this.phi)*d,this.target[2]+Math.cos(this.theta)*Math.cos(this.phi)*d];
      this.eye=eye;
      this.vp=multiply(perspective(PI/5.6,aspect,.32,110),lookAt(eye,this.target));
    }
    _scene(){
      const previous=this.sceneState;
      if(previous&&previous.stage===this.stage&&previous.progress===this.progress&&previous.cutaway===this.cutaway&&previous.inspection===this._nozzleInspection)return previous.list;
      const list=[],add=(mesh,color,p,s,id,extra={})=>list.push({mesh,color:typeof color==='string'?colors[color]:color,p,s,id,...extra});
      const box=(color,p,s,id,extra)=>add('cube',color,p,s,id,extra);
      const cyl=(color,p,s,id,extra)=>add('cylinder',color,p,s,id,extra);
      const sphere=(color,p,s,id,extra)=>add('sphere',color,p,s,id,extra);
      const t=ease(this.progress),stage=this.stage;
      const closure=stage==='idle'?0:stage==='close'?t:['inject','hold','cool'].includes(stage)?1:stage==='open'?1-t:0;
      const moving=-1.7*(1-closure);
      const injected=['hold','cool','open','eject','done'].includes(stage)?1:stage==='inject'?t:0;
      let screwTip=meteredTip;
      if(stage==='inject')screwTip=lerp(meteredTip,filledTip,t);
      if(stage==='hold')screwTip=lerp(filledTip,packedTip,t);
      if(stage==='cool')screwTip=lerp(packedTip,meteredTip,this.progress);
      const screwRotation=stage==='cool'?this.progress*PI*12:0;
      const ejection=stage==='eject'?t:stage==='inspect-pins'?.5:stage==='done'?1:0;

      // Floating studio floor, softly layered contact shadows and measured grid.
      box('ground',[0,-.10,0],[24,.15,18],null);
      if(!this.gl){
        for(let x=-10;x<=10;x+=2)box('grid',[x,-.018,0],[.013,.007,16],null);
        for(let z=-8;z<=8;z+=2)box('grid',[0,-.016,z],[22,.007,.013],null);
        add('disc',[.80,.85,.81],[0,.002,0],[.012,7.4,2.5],null,{rz:PI/2});
        add('disc','shadow',[0,.012,0],[.014,6.6,1.8],null,{rz:PI/2});
      }

      // Machine chassis: independent feet, structural plinth and green cabinet panels.
      for(const x of [-5.2,-1.7,2.2,5.3])for(const z of [-1.12,1.12]) {
        box('black',[x,.16,z],[.6,.25,.5],'machine');
        box('steel',[x,.32,z],[.43,.2,.34],'machine');
      }
      box('dark',[.15,.66,0],[12.15,.58,2.85],'machine');
      // The plinth remains bridged below the chute. The upper cabinet and
      // deck leave a clear opening from the mould space to the front exit.
      for(const [color,y,h,width] of [['green',.96,.34,2.8],['whiteTop',1.18,.15,2.96]]){
        box(color,[-3.975,y,0],[4.05,h,width],'machine');
        box(color,[2.80,y,0],[6.68,h,width],'machine');
        box(color,[-1.245,y,-.825],[1.41,h,1.10],'machine');
      }
      for(const x of [-4.7,-2.80,.34,2.55,4.7]) {
        const panelWidth=x===.34?1.52:1.75;
        box('green',[x,.76,1.43],[panelWidth,.39,.035],'machine');
        box('silver',[x+.63,.8,1.458],[.22,.025,.02],'machine');
      }
      // Identification plaque and fine cabinet seam.
      box('whiteTop',[-4.5,.9,1.466],[.86,.19,.018],'machine');
      box('gold',[-4.83,.9,1.48],[.08,.12,.02],'machine');
      for(let i=0;i<4;i++)box('dark',[-4.55+i*.13,.91,1.485],[.07,.024,.021],'machine');

      // Fixed rear clamp platen and four full-length tie bars.
      add('plate','steel',[-5.25,2.68,0],[.65,3.0,2.82],'clamp');
      add('plate','green',[-5.62,2.68,0],[.12,2.73,2.6],'clamp');
      const sectional=this.cutaway&&closure>.9;
      add(sectional?'fixedPlatenSection':'fixedPlaten','steel',[0,2.68,0],[1,1,1],'clamp');
      if(sectional){
        for(const side of [-1,1]){
          box('steel',[.85,2.68+side*.985,0],[.53,.87,.012],'clamp');
        }
      }
      for(const x of [-5.62,1.15])for(const y of [2.28,3.08]){
        box('dark',[x,y,0],[.035,.073,2.55],'clamp');
      }
      for(const y of [1.65,3.72])for(const z of [-1.04,1.04]) {
        cyl('silver',[-2.15,y,z],[6.8,.115,.115],'clamp');
        for(const x of [-5.70,1.17]){
          add('hex','dark',[x,y,z],[.19,.224,.224],'clamp');
          cyl('steel',[x+Math.sign(x)*.095,y,z],[.035,.145,.145],'clamp');
        }
        add('collar','steel',[-.64+moving,y,z],[.11,.215,.215],'clamp');
        add('collar','dark',[-.57+moving,y,z],[.045,.16,.16],'clamp');
      }
      add('plate','steel',[-.95+moving,2.68,0],[.57,2.84,2.66],'clamp');
      // Hydraulic clamping drive is deliberately schematic.
      add('collar','green',[-4.3,2.68,0],[1.35,.61,.61],'clamp');
      add('collar','dark',[-3.63,2.68,0],[.13,.48,.48],'clamp');
      const shaftStart=-3.65,shaftEnd=-1.24+moving;
      cyl('silver',[(shaftStart+shaftEnd)/2,2.68,0],[Math.max(.15,shaftEnd-shaftStart),.28,.28],'clamp');
      cyl('white',[-4.98,2.68,0],[.13,.69,.69],'clamp');

      for(const y of [2.28,3.08])for(const z of [-.4,.4]){
        cyl('steel',[-4.32,y,z],[1.32,.051,.051],'clamp');
        add('hex','steel',[-3.59,y,z],[.13,.086,.086],'clamp');
      }
      add('hose','black',[-4.84,2.58,.56],[1.28,1.85,.85],'clamp');
      add('hose','black',[-4.80,2.46,.59],[1.23,1.83,.80],'clamp');

      // Horizontal two-plate mould. X = 0 is the stationary parting face.
      // Cut through the front only when the mould is nearly closed.
      const zCenter=sectional?-.48:0,zWidth=sectional?.96:1.92;
      const pinStroke=.20;
      const pinPush=ejection<.30?ejection/.30*pinStroke:ejection<.74?pinStroke:(1-ejection)*pinStroke/.26;

      function toolSurround(x,depth,color) {
        for(const y of [1.88,3.48])box(color,[x,y,zCenter],[depth,.32,zWidth],'mold');
        box(color,[x,2.68,-.80],[depth,1.28,.32],'mold');
        if(!sectional)box(color,[x,2.68,.80],[depth,1.28,.32],'mold');
      }

      // Nozzle side: a recessed die with a separate feed bore.
      toolSurround(.285,.57,'steel');
      add(sectional?'cavitySection':'cavity','silver',[0,2.68,0],[1,1,1],'mold');
      if(sectional){
        box('steel',[.09,2.68+.62,.003],[.18,.033,.012],'mold');
        box('steel',[.09,2.68-.62,.003],[.18,.033,.012],'mold');
        for(const direction of [-1,1]){
          box('steel',[.376,2.68+direction*.36,.002],[.38,.55,.009],'mold');
        }
      }
      // A schematic runner on the recessed floor connects the sprue to the ring.
      box('dark',[.177,2.96,sectional?-.018:0],[.014,.45,sectional?.035:.07],'mold');

      // Ejector side: core, bored insert and an ejector package between spacers.
      toolSurround(-.185+moving,.37,'steel');
      for(const dy of [-.31,.31])for(const z of sectional?[-.31]:[-.31,.31]){
        const y=2.68+dy;
        add('ejectorBore','silver',[moving,y,z],[1,1,1],'mold');
        add('pin','steel',[-.29+moving+pinPush,y,z],[.58,.038,.038],'ejector');
        add('pin','steel',[moving-.002+pinPush,y,z],[.012,.037,.037],'ejector');
      }
      add(sectional?'coreSection':'core','steel',[moving,2.68,0],[1,1,1],'mold');
      if(sectional)box('steel',[moving+.085,2.68,.001],[.17,.49,.008],'mold');
      for(const z of sectional?[-.83]:[-.83,.83]){
        box('dark',[-.515+moving,2.68,z],[.29,1.88,.21],'mold');
      }
      box('steel',[-.645+moving,2.68,zCenter],[.055,1.92,zWidth],'mold');
      // When viewed in section the ejector plate is visible beside the mould core.
      box('copper',[-.608+moving+pinPush,2.68,zCenter*.5],[.065,1.18,sectional?.59:1.18],'ejector');
      box('steel',[-.646+moving+pinPush,2.68,zCenter*.5],[.025,1.18,sectional?.59:1.18],'ejector');

      for(const [dy,z] of [[-.76,-.77],[.76,-.77],[.76,.77],[-.76,.77]]){
        if(sectional&&z>0)continue;
        const y=2.68+dy;
        const exposedLength=Math.min(.34,-moving);
        if(exposedLength>.002)add('pin','steel',[moving+exposedLength/2,y,z],[exposedLength,.056,.056],'mold');
        add('ring','dark',[-.002,y,z],[.012,.087,.087],'mold');
      }
      if(!sectional)for(const x of [.40,-.2+moving])for(const y of [2.26,3.1]){
        add('hex','steel',[x,y,-.985],[.10,.105,.105],'mold',{ry:PI/2});
        add('pin','blue',[x,y,-1.09],[.15,.072,.072],'mold',{ry:PI/2});
      }
      // Injection unit, housing, barrel and segmented heater bands.
      // Rails stay on the machine bed. For nozzle inspection the slider, barrel,
      // drive and hopper retract together; this is never part of the cycle.
      for(const z of [-.59,.59]){
        cyl('silver',[4.12,1.79,z],[5.34,.097,.097],'machine');
      }
      const unitStart=list.length;
      box('white',[3.65,1.56,0],[4.5,.58,1.52],'machine');
      box('steel',[3.65,1.88,0],[4.64,.12,1.6],'machine');
      for(const x of [2.0,4.95])box('dark',[x,2.12,0],[.24,.44,.75],'barrel');
      const shell=this.cutaway?'half':'barrel';
      add(shell,'steel',[3.48,2.68,0],[4.00,.47,.47],'barrel');
      box('dark',[3.53,2.11,-.52],[3.95,.075,.09],'barrel');
      for(let i=0;i<5;i++) {
        const x=1.7+i*.76;
        add(shell,'heater',[x,2.68,0],[.42,.51,.51],'barrel');
        add(shell,'silver',[x-.175,2.68,0],[.042,.524,.524],'barrel');
        add(shell,'silver',[x+.175,2.68,0],[.042,.524,.524],'barrel');
        box('steel',[x,2.52,-.49],[.19,.13,.12],'barrel');
        add('pin','black',[x,2.31,-.52],[.39,.029,.029],'barrel',{rz:PI/2});
        if(!this.cutaway)box('dark',[x,3.22,.04],[.18,.12,.19],'barrel');
      }
      // The physical screw reciprocates and rotates; the half-shell is a virtual section.
      if(this.cutaway){
        add('root','steel',[screwTip+2.10,2.68,0],[1,1,1],'screw');
        add('screw','silver',[screwTip+2.10,2.68,0],[1,1,1],'screw',{rx:screwRotation});
        add('valve','silver',[screwTip+.20,2.68,0],[1,1,1],'screw',{rx:screwRotation});
      }
      const cutNozzle=this.cutaway&&!this._nozzleInspection;
      add(cutNozzle?'sprueNozzleSection':'sprueNozzle','silver',[.568,2.68,0],[1,1,1],'nozzle');
      if(!cutNozzle)add('nozzleOutlet','dark',[.568,2.68,0],[1,1,1],'nozzle');
      add(cutNozzle?'nozzleFlatsSection':'nozzleFlats','steel',[.568,2.68,0],[1,1,1],'nozzle');
      add(cutNozzle?'barrelHeadSection':'barrelHead','steel',[0,2.68,0],[1,1,1],'barrel');
      if(this.cutaway){
        // The entire charge fills the bore ahead of the tip. It shrinks on
        // injection and packing, then grows as the next shot is metered.
        cyl('melt',[(barrelFront+screwTip)/2,2.68,0],[screwTip-barrelFront,.389,.389],'barrel');
        if(cutNozzle){
          cyl('melt',[.878,2.68,0],[.62,.035,.035],'nozzle');
          add('meltReducer','melt',[0,2.68,0],[1,1,1],'barrel');
        }
        if(sectional&&injected>0){
          cyl('melt',[.376,2.68,.022],[.386,.030,.030],'mold');
          box('melt',[.169,2.68+.44*injected/2,.016],[.012,.44*injected,.045],'mold');
          const cooled=stage==='cool'?t:stage==='open'?1:0;
          const material=colors.melt.map((v,i)=>lerp(v,colors.greenLight[i],cooled));
          add('mouldedRingSection',material,[moving,2.68,0],[Math.max(.05,injected),1,1],'part');
          // Flat cut face of the solidifying ring, visible through the front section.
          for(const direction of [-1,1]){
            box(material,[moving+.084*injected,2.68+direction*.418,.004],
              [.15*injected,.326,.008],'part');
          }
        }
      }
      add('plate','green',[5.66,2.68,0],[.82,1.52,1.59],'machine');
      add('collar','dark',[6.21,2.68,0],[.54,.48,.48],'machine');
      for(let i=0;i<5;i++){
        cyl('steel',[6.0+i*.09,2.68,0],[.032,.52,.52],'machine');
      }
      for(let i=0;i<7;i++)box('dark',[5.67,2.25+i*.12,.80],[.50,.041,.025],'machine');
      for(const z of [-.59,.59]){
        add('plate','green',[4.95,1.96,z],[.69,.29,.42],'machine');
      }

      // Stainless material hopper with rolled lip, sight glass and feed slide.
      const upright={rz:PI/2};
      cyl('steel',[4.62,3.32,0],[.53,.20,.20],'hopper',upright);
      add('collar','steel',[4.62,3.54,0],[.095,.32,.32],'hopper',upright);
      box('steel',[4.62,3.62,0],[.62,.11,.5],'hopper');
      box('dark',[4.97,3.64,0],[.53,.031,.20],'hopper');
      box('black',[5.22,3.64,0],[.095,.11,.33],'hopper');
      for(const x of [4.40,4.84])for(const z of [-.18,.18]){
        add('hex','dark',[x,3.692,z],[.046,.044,.044],'hopper',upright);
      }
      add('hopper','silver',[4.62,3.67,0],[1,1,1],'hopper',upright);
      box('dark',[4.62,4.82,.782],[.208,.45,.045],'hopper');
      box('blue',[4.62,4.82,.811],[.126,.336,.024],'hopper');
      box('gold',[4.62,4.75,.829],[.116,.18,.015],'hopper');
      cyl('gold',[4.62,5.04,0],[.03,.754,.754],'granules',upright);
      for(let i=0;i<23;i++){
        const a=i*2.39996,r=.65*Math.sqrt((i+.5)/23);
        add('pin',i%3?'gold':'heater',[4.62+Math.cos(a)*r,5.069+(i%3)*.016,Math.sin(a)*r],
          [.098,.046,.048],'granules',{rz:a,ry:a*.6});
      }

      const unitOffset=this._nozzleInspection?nozzleInspectionGap:0;
      if(unitOffset)for(let i=unitStart;i<list.length;i++)list[i].p[0]+=unitOffset;

      // The drop chute starts below the open tool and exits below the front guard.
      const chuteX=-1.24,chuteAngle=.21;
      // A longer delivery chute lets the sample clear the front rail in the guest round.
      const extra=this.opts.extendedChute?1:0;
      const centreZ=.94+extra/2,offsetY=extra/2*Math.tan(chuteAngle);
      const chuteLength=2.17+extra/Math.cos(chuteAngle);
      add('cube','steel',[chuteX,1.04-offsetY,centreZ],[1.28,.065,chuteLength],'machine',{rx:chuteAngle});
      for(const x of [chuteX-.64,chuteX+.64]){
        add('cube','steel',[x,1.13-offsetY,centreZ],[.065,.19,chuteLength],'machine',{rx:chuteAngle});
      }
      box('dark',[chuteX,.64,1.56],[1.28,.15,.075],'machine');

      // The sole production part rides out with the moving half, then is pushed
      // along X by the pins before gravity carries it to the chute.
      const chuteExit=[chuteX,1.00-2*offsetY,1.38+extra];
      let partPosition=chuteExit;
      if(stage==='idle'||stage==='done'){
        add('mouldedRing','greenLight',partPosition,[1,1,1],'part',{rz:PI/2,ry:-chuteAngle});
      }else if(stage==='inspect-open'||stage==='inspect-pins'){
        // Technical inspection pose: one real part remains on the moving/core
        // half. The fixed-side recess is cavity steel, never a duplicate part.
        partPosition=[moving+(stage==='inspect-pins'?pinStroke:0),2.68,0];
        add('mouldedRing','greenLight',partPosition,[1,1,1],'part');
      }else if(!sectional&&(stage==='open'||stage==='eject')){
        const releaseAt=.30,landAt=.65;
        const fall=stage==='eject'?clamp((ejection-releaseAt)/(landAt-releaseAt),0,1):0;
        const slide=stage==='eject'?clamp((ejection-landAt)/(1-landAt),0,1):0;
        const x=lerp(moving+(fall>0?pinStroke:pinPush),chuteX,ease(fall));
        const y=lerp(lerp(2.68,1.22,fall*fall),chuteExit[1],ease(slide));
        const z=lerp(.39*ease(fall),chuteExit[2],ease(slide));
        partPosition=[x,y,z];
        add('mouldedRing','greenLight',partPosition,[1,1,1],'part',{rz:PI/2*ease(fall),ry:-chuteAngle*ease(fall)});
      }
      // Closed guard frame. A section view removes only the schematic glazing.
      for(const x of [-3.75,1.36])box('green',[x,2.75,1.49],[.09,3.10,.09],'guard');
      for(const y of [1.25,4.27])box('green',[-1.20,y,1.49],[5.2,.09,.09],'guard');
      box('silver',[1.06,2.70,1.59],[.07,.65,.065],'guard');
      box('gold',[.95,3.83,1.55],[.29,.21,.028],'guard');
      for(const y of [1.67,3.83]){
        box('steel',[-3.73,y,1.56],[.28,.17,.07],'guard');
        add('pin','dark',[-3.76,y,1.63],[.21,.058,.058],'guard',{rz:PI/2});
      }
      box('dark',[1.33,3.52,1.56],[.20,.24,.093],'guard');
      box('gold',[1.31,3.54,1.615],[.085,.06,.02],'guard');
      if(!this.cutaway)add('cube',[.58,.78,.72],[-1.20,2.76,1.49],[5.05,2.95,.018],'guard',{alpha:.12});

      // The fixed rear guard stays in place in both views. The viewing opening
      // and the chamfered service cover give the enclosure its folded-sheet profile.
      for(const x of [-5.64,-3.78,1.30]){
        add('plate','white',[x,2.77,-1.37],[.16,3.05,.26],'guard');
      }
      box('white',[-2.15,1.52,-1.40],[7.12,.54,.15],'guard');
      box('whiteTop',[-2.15,4.19,-1.39],[7.12,.21,.23],'guard');
      box('dark',[-1.22,4.05,-1.36],[5.01,.087,.16],'guard');
      box('dark',[-1.22,1.87,-1.36],[5.01,.10,.15],'guard');
      add('plate','white',[-4.73,2.97,-1.39],[1.77,2.37,.15],'guard');
      add('plate','whiteTop',[-4.72,4.18,-.03],[1.9,.27,2.82],'guard');
      // Extend the front-side service fascia above the clamping drive only.
      add('plate','white',[-4.74,3.98,1.40],[1.80,.55,.13],'guard');
      add('plate','green',[-4.75,1.64,1.40],[1.86,.75,.14],'guard');
      for(let i=0;i<5;i++){
        box('black',[-4.75,1.48+i*.082,1.477],[1.17,.029,.016],'guard');
      }
      for(const x of [-5.58,-3.90]){
        box('white',[x,2.82,1.40],[.12,2.85,.13],'guard');
      }
      if(!this.cutaway){
        add('cube',[.46,.63,.66],[-4.74,2.81,1.40],[1.56,1.70,.022],'guard',{alpha:.23});
        add('cube',[.46,.63,.66],[-1.22,2.96,-1.38],[5.00,2.09,.025],'guard',{alpha:.18});
      }

      // Operator panel: a readable pictorial interface, not operational controls.
      // Signal column on the fixed enclosure.
      const towerX=-5.15,towerZ=-1.05;
      cyl('black',[towerX,4.18,towerZ],[.14,.18,.18],'machine',upright);
      cyl('steel',[towerX,4.43,towerZ],[.42,.061,.061],'machine',upright);
      for(const [i,tint] of ['greenLight','gold','red'].entries()){
        add('stackLens',tint,[towerX,4.72+i*.154,towerZ],[.145,.124,.124],'machine',upright);
      }
      cyl('black',[towerX,5.12,towerZ],[.055,.128,.128],'machine',upright);
      // Operator-side HMI on a swivel arm at the transition to the injection unit.
      cyl('dark',[1.63,1.86,1.51],[1.37,.072,.072],'machine',upright);
      cyl('steel',[1.63,1.32,1.51],[.12,.155,.155],'machine',upright);
      box('dark',[1.88,2.43,1.69],[.55,.105,.40],'machine');
      box('steel',[2.16,2.43,1.86],[.27,.28,.20],'machine');
      add('plate','white',[2.24,2.76,1.96],[1.21,.89,.23],'machine');
      box('black',[2.24,2.86,2.087],[1.06,.59,.028],'machine');
      box('dark',[2.24,2.86,2.105],[.93,.48,.015],'machine');
      box('blue',[2.24,3.053,2.118],[.9,.05,.01],'machine');
      for(let i=0;i<4;i++){
        box('steel',[1.94+i*.199,2.91,2.12],[.15,.14,.014],'machine');
        box(i===1?'gold':'greenLight',[1.94+i*.199,2.81,2.12],[.109,.021,.014],'machine');
      }
      for(const x of [1.9,2.07,2.24])box('whiteTop',[x,2.48,2.10],[.098,.07,.041],'machine');
      cyl('gold',[2.68,2.49,2.108],[.025,.104,.104],'machine',{ry:PI/2});
      cyl('red',[2.68,2.49,2.145],[.062,.070,.070],'machine',{ry:PI/2});


      this.anchors={
        machine:[-.4,.95,1.45],granules:[4.62+unitOffset,5.08,0],hopper:[4.62+unitOffset,4.76,.49],screw:[screwTip+1.29+unitOffset,2.7,.3],
        barrel:[2.68+unitOffset,3.22,0],nozzle:[.85+unitOffset,2.68,.17],mold:[-.25+moving*.5,3.55,0],clamp:[-4.1,3.73,0],
        ejector:[-.65+moving,2.22,.55],guard:[-2.7,4.3,1.49],part:partPosition
      };
      this.sceneState={stage:this.stage,progress:this.progress,cutaway:this.cutaway,inspection:this._nozzleInspection,list};
      return list;
    }
    _castShadows(list){
      const gl=this.gl,pass=this.shadowPass;
      if(!pass.frame){
        pass.frame=gl.createFramebuffer();pass.texture=gl.createTexture();pass.depth=gl.createRenderbuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER,pass.frame);gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D,pass.texture);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,pass.size,pass.size,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
        for(const parameter of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,parameter,gl.NEAREST);
        for(const parameter of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,parameter,gl.CLAMP_TO_EDGE);
        gl.bindRenderbuffer(gl.RENDERBUFFER,pass.depth);
        gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,pass.size,pass.size);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,pass.depth);
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,pass.texture,0);
        pass.ready=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      }
      // Camera orbit reuses the map. Moving assemblies update in discrete poses.
      const key=this.stage+':'+Math.round(this.progress*(this.compact?8:16))+':'+Number(this.cutaway)+':'+Number(!!this._nozzleInspection);
      if(!pass.ready||pass.lastKey===key)return;
      gl.bindFramebuffer(gl.FRAMEBUFFER,pass.frame);gl.viewport(0,0,pass.size,pass.size);
      gl.clearColor(1,1,1,1);gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.DITHER);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(pass.program);
      gl.uniformMatrix4fv(pass.light,false,lightView);
      if(this.attr.n!==pass.position)gl.disableVertexAttribArray(this.attr.n);
      gl.enableVertexAttribArray(pass.position);
      let bound=null;
      for(const o of list){
        if(!o.id||o.alpha)continue;
        const mesh=this.meshes[o.mesh];
        if(mesh!==bound){
          gl.bindBuffer(gl.ARRAY_BUFFER,mesh.p);gl.vertexAttribPointer(pass.position,3,gl.FLOAT,false,0,0);bound=mesh;
        }
        gl.uniformMatrix4fv(pass.model,false,this._transform(o).matrix);
        gl.drawArrays(gl.TRIANGLES,0,mesh.count);
      }
      pass.lastKey=key;gl.disableVertexAttribArray(pass.position);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    }
    _draw(picking=false){
      if(!this.gl){if(!picking)this._drawSoftware();return;}
      const gl=this.gl;if(!gl||!this.healthy||this.destroyed)return;
      this._camera(); const list=this._scene();
      if(!picking)this._castShadows(list);
      gl.viewport(0,0,this.canvas.width,this.canvas.height);gl.clearColor(picking?0:.945,picking?0:.963,picking?0:.947,picking?1:0);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);this.drawCalls=0;
      const sorted=list.filter(o=>!o.alpha).concat(list.filter(o=>o.alpha));
      this._drawObjects(sorted,picking?'pick':'normal');
      if(!picking&&this.selected&&this.highlight!=='original')this._drawHighlight(sorted);
      if(!picking&&this.opts.onView){
        const positions={};for(const [id,p] of Object.entries(this.anchors))positions[id]=this._project(p);
        this.opts.onView(positions);
      }
    }
    _drawObjects(list,mode){
      const gl=this.gl,normal=mode==='normal',mask=mode==='mask';
      gl.useProgram(this.program);
      gl.uniformMatrix4fv(this.uni.uViewProjection,false,this.vp);
      gl.uniform1f(this.uni.uPick,normal?0:1);
      if(normal){
        gl.enable(gl.DITHER);gl.uniform3fv(this.uni.uEye,this.eye);
        gl.uniformMatrix4fv(this.uni.uLight,false,lightView);
        gl.uniform1i(this.uni.uShadow,1);gl.uniform1f(this.uni.uShadowStep,this.shadowPass.ready?1/this.shadowPass.size:0);
        gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.shadowPass.texture);
      }
      else gl.disable(gl.DITHER);
      gl.enableVertexAttribArray(this.attr.p);
      gl.enableVertexAttribArray(this.attr.n);
      gl.disable(gl.BLEND);
      gl.depthMask(true);
      let boundMesh=null, blending=false, lastColor=null, lastAlpha=0, lastPick=-1;
      for(const o of list){
        if(mask&&o.alpha)continue;
        const mesh=this.meshes[o.mesh],m=this._transform(o);
        if(mesh!==boundMesh){
          gl.bindBuffer(gl.ARRAY_BUFFER,mesh.p);
          gl.vertexAttribPointer(this.attr.p,3,gl.FLOAT,false,0,0);
          gl.bindBuffer(gl.ARRAY_BUFFER,mesh.n);
          gl.vertexAttribPointer(this.attr.n,3,gl.FLOAT,false,0,0);
          boundMesh=mesh;
        }
        gl.uniformMatrix4fv(this.uni.uModel,false,m.matrix);
        if(normal){
          gl.uniformMatrix3fv(this.uni.uNormal,false,m.normal);
          const transparent=Boolean(o.alpha),alpha=o.alpha||1;
          if(transparent!==blending){
            if(transparent){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);}
            else gl.disable(gl.BLEND);
            gl.depthMask(!transparent);
            blending=transparent;
          }
          if(lastColor!==o.color)gl.uniform2fv(this.uni.uFinish,finishFor(o.color));
          if(lastColor!==o.color||lastAlpha!==alpha)gl.uniform4f(this.uni.uColor,...o.color,alpha);
          lastColor=o.color;lastAlpha=alpha;
        }else{
          const value=mask?Number(o.id===this.selected):(idIndex[o.id]||0)/255;
          if(value!==lastPick)gl.uniform3f(this.uni.uPickColor,value,0,0);
          lastPick=value;
        }
        gl.drawArrays(gl.TRIANGLES,0,mesh.count);this.drawCalls++;
      }
      if(blending){gl.depthMask(true);gl.disable(gl.BLEND);}
    }
    _drawHighlight(list){
      const gl=this.gl,pass=this.highlightPass,{width,height}=this.canvas;
      gl.bindFramebuffer(gl.FRAMEBUFFER,pass.frame);
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,pass.texture);
      if(pass.width!==width||pass.height!==height){
        pass.width=width;pass.height=height;
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
        gl.bindRenderbuffer(gl.RENDERBUFFER,pass.depth);
        gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,width,height);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,pass.depth);
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,pass.texture,0);
        pass.ready=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
      }
      if(!pass.ready){gl.bindFramebuffer(gl.FRAMEBUFFER,null);return;}
      gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      this._drawObjects(list,'mask');
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.useProgram(pass.program);
      gl.bindBuffer(gl.ARRAY_BUFFER,pass.quad);gl.vertexAttribPointer(pass.position,2,gl.FLOAT,false,0,0);
      gl.enableVertexAttribArray(pass.position);
      gl.uniform1i(pass.mask,0);gl.uniform2f(pass.pixel,this.dpr/width,this.dpr/height);
      gl.uniform1f(pass.glow,this.highlight==='glow'?1:0);
      gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);this.drawCalls++;
      gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);
    }
    _transform(object){
      if(!object.transform)object.transform=model(object.p,object.s,object.rx||0,object.ry||0,object.rz||0);
      return object.transform;
    }
    _drawSoftware(){
      if(!this.ctx||!this.healthy||this.destroyed)return;
      this._camera();const list=this._scene(),faces=[],vp=this.vp,eye=this.eye;
      const viewKey=[this.theta,this.phi,this.distance,this.width,this.height,...this.target].join(',');
      if(this._softwareViewKey!==viewKey){this._softwareCache=[];this._softwareViewKey=viewKey;}
      const halfWidth=this.width*.5,halfHeight=this.height*.5;
      for(let objectIndex=0;objectIndex<list.length;objectIndex++){
        const o=list[objectIndex];
        const cacheKey=[o.mesh,o.id,...o.color,...o.p,...o.s,o.rx||0,o.ry||0,o.rz||0,o.alpha||1].join(',');
        const cached=this._softwareCache[objectIndex];
        if(cached&&cached.key===cacheKey){faces.push(...cached.faces);continue;}
        const objectFaces=[],transform=this._transform(o),m=transform.matrix,nm=transform.normal;
        const mvp=multiply(vp,m);
        const twoSided=['half','cone'].includes(o.mesh)||o.alpha;
        for(const face of this.cpuMeshes[o.mesh]){
          const [a,b,c]=face.normal;
          const normal=normalize([nm[0]*a+nm[3]*b+nm[6]*c,nm[1]*a+nm[4]*b+nm[7]*c,nm[2]*a+nm[5]*b+nm[8]*c]);
          if(!twoSided){
            const [x,y,z]=face.center;
            const cx=m[0]*x+m[4]*y+m[8]*z+m[12];
            const cy=m[1]*x+m[5]*y+m[9]*z+m[13];
            const cz=m[2]*x+m[6]*y+m[10]*z+m[14];
            if(normal[0]*(eye[0]-cx)+normal[1]*(eye[1]-cy)+normal[2]*(eye[2]-cz)<0)continue;
          }
          const points=[];
          let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,totalDepth=0;
          for(const [x,y,z] of face.points){
            const depth=mvp[3]*x+mvp[7]*y+mvp[11]*z+mvp[15];
            if(depth<=.1)break;
            const px=halfWidth*(1+(mvp[0]*x+mvp[4]*y+mvp[8]*z+mvp[12])/depth);
            const py=halfHeight*(1-(mvp[1]*x+mvp[5]*y+mvp[9]*z+mvp[13])/depth);
            minX=Math.min(minX,px);maxX=Math.max(maxX,px);
            minY=Math.min(minY,py);maxY=Math.max(maxY,py);
            totalDepth+=depth;points.push({x:px,y:py,depth});
          }
          if(points.length!==face.points.length)continue;
          if(maxX<0||minX>this.width||maxY<0||minY>this.height)continue;
          if((maxX-minX)*(maxY-minY)<.06)continue;
          const depth=totalDepth/points.length;
          const key=Math.max(0,normal.reduce((sum,v,i)=>sum+v*keyLight[i],0));
          const top=clamp(normal[1]*.5+.5,0,1),fog=clamp((depth-19)/90,0,.12);
          const [metal,rough]=finishFor(o.color);
          let reflectance=0;
          if(metal>0){
            const [x,y,z]=face.center;
            const vx=eye[0]-(m[0]*x+m[4]*y+m[8]*z+m[12]);
            const vy=eye[1]-(m[1]*x+m[5]*y+m[9]*z+m[13]);
            const vz=eye[2]-(m[2]*x+m[6]*y+m[10]*z+m[14]);
            const scale=1/(Math.hypot(vx,vy,vz)||1);
            const dot=(vx*normal[0]+vy*normal[1]+vz*normal[2])*scale;
            const ry=2*dot*normal[1]-vy*scale,rx=2*dot*normal[0]-vx*scale;
            const panel=clamp(1-Math.abs(ry-.30+.22*rx)/(.15+.3*rough),0,1);
            reflectance=.40+.42*clamp(ry+.40,0,1)+.52*panel;
          }
          const weight=Math.max(0,metal);
          const shade=(.35+.24*top+.46*key)*(1-weight)+reflectance*weight;
          const rgb=o.color.map((v,i)=>Math.round(255*clamp(lerp(v*shade+.025,[.9,.92,.93][i],fog),0,1)));
          objectFaces.push({points,depth,id:o.id,alpha:o.alpha||1,color:`rgb(${rgb.join(',')})`,minX,maxX,minY,maxY,
            layer:o.id?(o.alpha?2:1):(-10+objectIndex*.0001)});
        }
        this._softwareCache[objectIndex]={key:cacheKey,faces:objectFaces};faces.push(...objectFaces);
      }
      faces.sort((a,b)=>a.layer-b.layer||b.depth-a.depth);
      const ctx=this.ctx;ctx.setTransform(this.dpr,0,0,this.dpr,0,0);ctx.clearRect(0,0,this.width,this.height);
      ctx.lineWidth=.45;ctx.lineJoin='round';
      for(const face of faces){
        ctx.globalAlpha=face.alpha;ctx.fillStyle=face.color;ctx.strokeStyle=face.color;
        this._softwarePath(ctx,face.points);
        ctx.fill();if(face.alpha===1)ctx.stroke();
      }
      ctx.globalAlpha=1;this._softwareFaces=faces;this.drawCalls=faces.length;
      if(this.selected&&this.highlight!=='original')this._drawSoftwareHighlight(ctx,faces);
      if(this.opts.onView){const positions={};for(const[id,p]of Object.entries(this.anchors))positions[id]=this._project(p);this.opts.onView(positions);}
    }
    _softwarePath(ctx,points){
      ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);
      for(let i=1;i<points.length;i++)ctx.lineTo(points[i].x,points[i].y);
      ctx.closePath();
    }
    _drawSoftwareHighlight(ctx,faces){
      if(!this.softwareHighlight){
        const mask=document.createElement('canvas'),overlay=document.createElement('canvas');
        this.softwareHighlight={mask,overlay,maskContext:mask.getContext('2d',{willReadFrequently:true}),overlayContext:overlay.getContext('2d')};
      }
      const {mask,overlay,maskContext,overlayContext}=this.softwareHighlight;
      if(!maskContext||!overlayContext)return;
      const {width,height}=this.canvas,scale=this.dpr;
      const bounds=[width,height,0,0];
      for(const face of faces){
        if(face.id!==this.selected||face.alpha<1)continue;
        bounds[0]=Math.min(bounds[0],Math.floor(face.minX*scale)-1);
        bounds[1]=Math.min(bounds[1],Math.floor(face.minY*scale)-1);
        bounds[2]=Math.max(bounds[2],Math.ceil(face.maxX*scale)+1);
        bounds[3]=Math.max(bounds[3],Math.ceil(face.maxY*scale)+1);
      }
      const [left,top,right,bottom]=bounds.map((value,i)=>clamp(value,0,i%2?height:width));
      if(right<=left||bottom<=top)return;
      for(const canvas of [mask,overlay]){
        if(canvas.width!==width)canvas.width=width;
        if(canvas.height!==height)canvas.height=height;
      }
      maskContext.setTransform(1,0,0,1,0,0);
      maskContext.clearRect(0,0,width,height);
      maskContext.fillStyle='#000';maskContext.fillRect(left,top,right-left,bottom-top);
      maskContext.setTransform(scale,0,0,scale,0,0);
      for(const face of faces){
        if(!face.id||face.alpha<1||face.maxX*scale<left||face.minX*scale>right||
          face.maxY*scale<top||face.minY*scale>bottom)continue;
        maskContext.fillStyle=face.id===this.selected?'#fff':'#000';
        this._softwarePath(maskContext,face.points);maskContext.fill();
      }
      const pixels=maskContext.getImageData(left,top,right-left,bottom-top);
      for(let i=0;i<pixels.data.length;i+=4)pixels.data[i+3]=pixels.data[i];
      maskContext.setTransform(1,0,0,1,0,0);
      maskContext.clearRect(0,0,width,height);maskContext.putImageData(pixels,left,top);
      const glow=this.highlight==='glow',radius=3*scale;
      overlayContext.globalCompositeOperation='source-over';overlayContext.clearRect(0,0,width,height);
      if(glow){
        overlayContext.shadowColor='#ffad16';overlayContext.shadowBlur=13*scale;
        overlayContext.drawImage(mask,0,0);overlayContext.shadowBlur=0;
      }
      for(let i=0;i<8;i++){
        const angle=i*PI/4;
        overlayContext.drawImage(mask,Math.cos(angle)*radius,Math.sin(angle)*radius);
      }
      overlayContext.globalCompositeOperation='destination-out';overlayContext.drawImage(mask,0,0);
      overlayContext.globalCompositeOperation='source-in';overlayContext.fillStyle=glow?'#ffac1c':'#007fcb';
      overlayContext.fillRect(0,0,width,height);
      ctx.drawImage(overlay,0,0,width,height,0,0,this.width,this.height);
    }
    _pickSoftware(x,y){
      if(this.dirty||!this._softwareFaces)this._drawSoftware();
      let nearest=Infinity,chosen=null;
      for(const face of this._softwareFaces||[]){
        if(!face.id||x<face.minX||x>face.maxX||y<face.minY||y>face.maxY)continue;
        for(let i=1;i<face.points.length-1;i++){
          const a=face.points[0],b=face.points[i],c=face.points[i+1];
          const denominator=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y);
          if(Math.abs(denominator)<1e-8)continue;
          const u=((b.y-c.y)*(x-c.x)+(c.x-b.x)*(y-c.y))/denominator;
          const v=((c.y-a.y)*(x-c.x)+(a.x-c.x)*(y-c.y))/denominator,w=1-u-v;
          if(u<-.00001||v<-.00001||w<-.00001)continue;
          // Interpolate inverse camera depth, so overlapping triangles pick the
          // nearest actual 3D surface rather than their average painter order.
          const depth=1/(u/a.depth+v/b.depth+w/c.depth);
          if(depth<nearest){nearest=depth;chosen=face.id;}
        }
      }
      return chosen;
    }
    _project(p){
      const m=this.vp,x=p[0],y=p[1],z=p[2],w=m[3]*x+m[7]*y+m[11]*z+m[15];
      const nx=(m[0]*x+m[4]*y+m[8]*z+m[12])/w,ny=(m[1]*x+m[5]*y+m[9]*z+m[13])/w;
      return {x:(nx*.5+.5)*this.width,y:(1-(ny*.5+.5))*this.height,visible:w>0&&Math.abs(nx)<1.07&&Math.abs(ny)<1.07};
    }
    _getPickTarget(){
      if(this.pickTarget)return this.pickTarget;
      const gl=this.gl, frame=gl.createFramebuffer(),depth=gl.createRenderbuffer(),texture=gl.createTexture();
      gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
      gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
      gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,1,1);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
      const ready=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
      gl.bindTexture(gl.TEXTURE_2D,null);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      this.pickTarget={frame,depth,texture,ready};
      return this.pickTarget;
    }
    _pick(clientX,clientY){
      if(!this.healthy)return;
      if(!this.gl){
        const rect=this.canvas.getBoundingClientRect(),id=this._pickSoftware(clientX-rect.left,clientY-rect.top);
        if(id){if(this.opts.onSelect)this.opts.onSelect(id);else this.select(id);}return;
      }
      const rect=this.canvas.getBoundingClientRect(),{width,height}=this.canvas;
      const x=clamp(Math.floor((clientX-rect.left)*width/rect.width),0,width-1);
      const y=clamp(height-1-Math.floor((clientY-rect.top)*height/rect.height),0,height-1);
      const gl=this.gl,target=this._getPickTarget(),pixel=new Uint8Array(4);
      if(target.ready){
        // Shift the full camera viewport so the touched device pixel lands at (0,0).
        gl.bindFramebuffer(gl.FRAMEBUFFER,target.frame);
        gl.viewport(-x,-y,width,height);
        gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        this._camera();
        const list=this._scene();
        this._drawObjects(list.filter(o=>!o.alpha).concat(list.filter(o=>o.alpha)),'pick');
        gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);
        gl.viewport(0,0,width,height);
      }else{
        this._draw(true);
        gl.readPixels(x,y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
        this._draw(false);
      }
      const id=ids[pixel[0]-1];if(id){if(this.opts.onSelect)this.opts.onSelect(id);else this.select(id);}
    }
    _invalidate(){
      this.dirty=true;
      if(!this.raf&&this.healthy&&!this.destroyed&&!document.hidden){
        this.raf=requestAnimationFrame(time=>this._renderFrame(time));
      }
    }
    _renderFrame(time){
      this.raf=0;
      if(this.destroyed||!this.healthy||document.hidden)return;
      const frameInterval=this.compact?38:29;
      if(!this.gl&&this._lastFrame!==undefined&&time-this._lastFrame<frameInterval){
        this._invalidate();
        return;
      }
      this._moveFocus(time);
      this._draw();this.dirty=false;this._lastFrame=time;
      if(this._focusMotion)this._invalidate();
    }
    destroy(){
      this.destroyed=true;cancelAnimationFrame(this.raf);this.resizeObserver?.disconnect();
      for(const [target,name,fn,opts]of this._listeners)target.removeEventListener(name,fn,opts);
      if(this.gl){
        const gl=this.gl;
        for(const m of Object.values(this.meshes)){gl.deleteBuffer(m.p);gl.deleteBuffer(m.n);}
        gl.deleteProgram(this.program);
        const shadows=this.shadowPass;
        if(shadows){
          gl.deleteProgram(shadows.program);
          if(shadows.frame){gl.deleteFramebuffer(shadows.frame);gl.deleteTexture(shadows.texture);gl.deleteRenderbuffer(shadows.depth);}
        }
        if(this.pickTarget){
          gl.deleteTexture(this.pickTarget.texture);gl.deleteRenderbuffer(this.pickTarget.depth);
          gl.deleteFramebuffer(this.pickTarget.frame);
        }
        const pass=this.highlightPass;
        if(pass){
          gl.deleteProgram(pass.program);gl.deleteBuffer(pass.quad);gl.deleteFramebuffer(pass.frame);
          gl.deleteRenderbuffer(pass.depth);gl.deleteTexture(pass.texture);
        }
      }
    }
  }
  window.WilsonScene=WilsonScene;
})();
