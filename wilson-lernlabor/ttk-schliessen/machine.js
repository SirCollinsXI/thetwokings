/* TTK horizontal press. World axes: x = closing direction, y = up, +z = operator.
   Dimensions belong to the illustration only. The process model owns all motion. */
(function (root) {
  'use strict';
  const STROKE = 1.90, Y = 2.30, PARTING = -0.82;
  const OPEN = PARTING - STROKE;
  const PIN = STROKE * (1 - 0.72), ANGLE = STROKE * (1 - 0.58);
  const SLIDE = ANGLE * 0.34;
  const BLOCK = STROKE * (1 - 0.92);
  const colors = {
    cream: [0.94, 0.95, 0.90, 0.18], stone: [0.64, 0.70, 0.69, 0.28],
    deep: [0.046, 0.16, 0.18, 0.24], green: [0.05, 0.44, 0.42, 0.24],
    mint: [0.22, 0.87, 0.70, 0.18], amber: [1, 0.49, 0.105, 0.21],
    copper: [0.82, 0.46, 0.22, 0.55], iron: [0.32, 0.42, 0.46, 0.48],
    tool: [0.59, 0.69, 0.74, 0.56], metal: [0.74, 0.80, 0.81, 0.75],
    rod: [0.82, 0.87, 0.90, 0.98], dark: [0.11, 0.16, 0.19, 0.27],
    rubber: [0.043, 0.084, 0.10, 0.04], stop: [0.96, 0.16, 0.094, 0.18],
    glow: [0.27, 0.97, 0.78, 2], lamp: [0, 0, 0, 3],
    floor: [0, 0, 0, -1]
  };
  const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const unit = a => { const length=Math.hypot(...a); return a.map(x => x/length); };
  const limit = (x,lo,hi) => Math.min(hi,Math.max(lo,x));

  function buildMachine() {
    // All parts share a single vertex buffer. A pair of displacement weights
    // identifies the moving platen and the transverse slide in both passes.
    const vertices=[], ranges={};
    const count = () => vertices.length / 12;
    let dx=0, dy=0;
    const signs=[-1,1];
    const axis=(i,s=1) => [i===0?s:0,i===1?s:0,i===2?s:0];
    const emit=(p,n,m) => vertices.push(...p,...n,...m,dx,dy);
    function face(a,b,c,d,n,m) {
      emit(a,n,m); emit(b,n,m); emit(c,n,m);
      if (d) { emit(c,n,m); emit(d,n,m); emit(a,n,m); }
    }

    // Rectangular solids with true chamfers on the twelve edges and eight corners.
    function box(x,y,z,w,h,d,m,b=0) {
      const centre=[x,y,z], half=[w/2,h/2,d/2];
      b=Math.min(b,...half.map(x=>x*0.98));
      const point=(s,outer) => s.map((v,i)=>centre[i]+v*(half[i]-(i===outer?0:b)));
      for(let i=0;i<3;i++) {
        const j=(i+1)%3,k=(i+2)%3;
        for(const a of signs) {
          const p=(u,v)=>{ const s=[]; s[i]=a; s[j]=u; s[k]=v; return point(s,i); };
          face(p(1,1),p(-1,1),p(-1,-1),p(1,-1),axis(i,a),m);
          if (b) for(const t of signs) {
            const s=[]; s[i]=a; s[j]=t; s[k]=0;
            const n=unit(s);
            s[k]=-1; const u=point(s,i),v=point(s,j);
            s[k]=1;
            face(u,v,point(s,j),point(s,i),n,m);
          }
        }
      }
      if(b) for(const u of signs) for(const v of signs) for(const t of signs) {
        const s=[u,v,t];
        face(point(s,0),point(s,1),point(s,2),null,unit(s),m);
      }
    }
    function shaft(a,b,r,s,m,N=24) {
      const v=b.map((x,i)=>x-a[i]), length=Math.hypot(...v), n=unit(v);
      const u=unit(cross(n,Math.abs(n[1])<0.7?[0,1,0]:[0,0,1]));
      const w=cross(n,u), back=n.map(x=>-x);
      function spoke(index) {
        const t=index*2*Math.PI/N;
        const d=u.map((x,i)=>x*Math.cos(t)+w[i]*Math.sin(t));
        return [a.map((x,i)=>x+d[i]*r), b.map((x,i)=>x+d[i]*s),
          unit(d.map((x,i)=>x+n[i]*(r-s)/length))];
      }
      let [p,q,g]=spoke(0);
      for(let i=1;i<=N;i++) {
        const [P,Q,G]=spoke(i);
        emit(p,g,m);emit(q,g,m);emit(P,G,m);
        emit(q,g,m);emit(Q,G,m);emit(P,G,m);
        face(a,p,P,null,back,m);
        face(b,q,Q,null,n,m);
        p=P;q=Q;g=G;
      }
    }
    const X=(x1,x2,y,z,r,m,N,s=r)=>shaft([x1,y,z],[x2,y,z],r,s,m,N);
    const V=(x,y1,y2,z,r,m,N,s=r)=>shaft([x,y1,z],[x,y2,z],r,s,m,N);
    const Z=(x,y,z1,z2,r,m,N)=>shaft([x,y,z1],[x,y,z2],r,r,m,N);
    const pipe=(pts,r,m)=>pts.slice(1).forEach((q,i)=>shaft(pts[i],q,r,r,m,8));
    const {cream,stone,deep,green,mint,amber,copper,iron,tool,metal,rod,dark,rubber,stop,glow,lamp}=colors;

    // Machine bed. The opening under the parting plane leads to the drop chute.
    box(0,0.22,0,12.34,0.21,2.02,rubber,0.045);
    for(const z of [-0.88,0.88]) {
      for(const x of [-5.78,-3.55,-0.32,2.48,5.75]) {
        V(x,0.01,0.14,z,0.17,rubber,12);
        V(x,0.085,0.18,z,0.112,metal,12);
      }
      box(0,0.96,z,12.38,0.22,0.38,deep,0.045);
      box(-2.87,1.103,z,6.57,0.068,0.25,metal,0.016);
      box(-2.87,1.128,z,6.57,0.042,0.17,rod);
    }
    for(const [x,w] of [[-4.60,3.18],[2.65,7.1]]) {
      box(x,0.582,0,w,0.81,2.12,deep,0.065);
      box(x,1.04,0,w,0.12,1.76,iron,0.025);
      for(const z of signs) {
        box(x,0.89,z*1.065,w-0.045,0.052,0.035,mint);
        const panels=Math.round(w/1.49);
        for(let i=0;i<panels;i++) {
          const pitch=(w-0.15)/panels, pos=x+(i-(panels-1)/2)*pitch;
          box(pos,0.537,z*1.067,pitch-0.02,0.54,0.065,i===panels-1?green:cream,0.025);
          box(pos+pitch*0.32,0.708,z*1.104,0.121,0.041,0.025,deep);
          if(i===panels-1) for(let j=0;j<4;j++) box(pos,0.40+j*0.055,z*1.104,pitch*0.64,0.021,0.016,deep);
        }
      }
    }
    box(-1.955,0.515,-0.92,2.12,0.66,0.12,dark,0.045);
    box(-1.955,0.317,0,2.12,0.10,1.91,iron);
    box(-1.955,0.375,0,1.83,0.03,1.78,rubber);
    box(-1.955,0.374,1.025,2.05,0.077,0.14,amber,0.025);
    for(let i=0;i<12;i++) box(-2.84+i*0.16,0.376,1.1,0.048,0.069,0.012,deep);
    box(-1.94,0.954,1.073,1.82,0.04,0.025,lamp);

    // Clamping unit, rear housing, four tie bars and tie-bar nuts.
    box(-5.44,2.275,0,1.67,2.31,2.16,cream,0.12);
    box(-6.224,2.275,0,0.184,2.08,1.98,green,0.07);
    box(-5.50,3.418,0,1.26,0.09,1.87,deep,0.025);
    for(let i=0;i<5;i++) box(-5.93+0.22*i,3.467,0,0.063,0.022,1.48,iron);
    for(const z of signs) {
      box(-5.456,2.32,1.081*z,1.40,1.80,0.052,deep,0.024);
      box(-5.46,2.34,1.111*z,1.32,1.665,0.041,green,0.02);
      box(-5.46,2.826,1.134*z,1.24,0.049,0.018,mint);
      for(let i=0;i<9;i++) box(-5.96+i*0.125,1.91,1.136*z,0.045,0.40,0.021,deep);
    }
    // Raised geometric TTK mark on the service cover.
    for(const x of [-5.81,-5.45]) {
      box(x,2.66,1.148,0.31,0.07,0.02,cream);
      box(x,2.485,1.148,0.077,0.35,0.02,cream);
    }
    box(-5.204,2.502,1.148,0.077,0.39,0.02,cream);
    for(const k of signs) {
      const p=[-5.19,2.49,1.163],m=[-5.075,2.502+k*0.193,1.163];
      face(p,[-5.19,2.50+k*0.079,1.163],m,[m[0]+0.095,m[1],m[2]],[0,0,1],cream);
    }
    box(-4.605,Y,0,0.375,2.22,2.08,iron,0.07);
    X(-4.45,-4.29,Y,0,0.62,deep,36);
    X(-4.30,-4.21,Y,0,0.516,metal,36);
    X(-4.23,-4.155,Y,0,0.41,rubber,36);
    for(const h of signs) for(const z of signs) {
      const y=Y+0.841*h, zz=0.808*z;
      X(-4.52,0.47,y,zz,0.078,rod,20);
      X(-4.46,-4.37,y,zz,0.16,metal,12);
      X(-0.177,-0.10,y,zz,0.14,metal,12);
      X(0.35,0.407,y,zz,0.165,metal,16);
      X(0.40,0.51,y,zz,0.14,iron,6);
      X(0.50,0.53,y,zz,0.087,metal,16);
    }
    // Platen and modular bolted tool stack. Both faces use the same local datum.
    function platen(sign) {
      const x=sign===1?PARTING:OPEN;
      const plate=(at,w,h,d,m,bevel=0)=>box(x+sign*at,Y,0,w,h,d,m,bevel);
      const disc=(at,end,y,z,r,m,n=16)=>X(x+sign*at,x+sign*end,y,z,r,m,n);
      plate(0.925,0.50,2.22,2.075,iron,0.058);
      plate(0.694,0.057,2.045,1.942,tool);
      plate(0.610,0.130,1.675,1.655,metal,0.035);
      plate(0.491,0.11,1.42,1.38,dark,0.022);
      plate(0.402,0.071,1.48,1.487,sign>0?copper:green,0.016);
      plate(0.225,0.29,1.469,1.49,tool,0.025);
      plate(0.04,0.08,1.48,1.50,metal,0.012);
      for(const z of signs) {
        box(x+sign*0.925,1.208,z*0.85,0.62,0.118,0.384,deep,0.024);
        box(x+sign*0.925,Y,z*1.037,0.297,1.93,0.022,deep,0.01);
        box(x+sign*0.925,Y+0.52,z*1.051,0.106,0.665,0.015,sign>0?amber:mint);
        for(const h of signs) {
          disc(0.675,0.645,Y+0.878*h,z*0.81,0.153,iron);
          disc(1.165,1.215,Y+0.841*h,z*0.808,0.154,metal);
          Z(x+sign*0.945,Y+0.877*h,z*1.04,z*1.064,0.043,metal,6);
          Z(x+sign*0.203,Y+0.577*h,z*0.742,z*0.76,0.045,dark,12);
          Z(x+sign*0.203,Y+0.577*h,z*0.753,z*0.765,0.027,rod,6);
        }
        // Paired cooling ports with coloured collars.
        for(const h of signs) {
          Z(x+sign*0.24,Y+0.268*h,0.73*z,0.836*z,0.065,iron,6);
          Z(x+sign*0.24,Y+0.268*h,0.827*z,0.865*z,0.057,h>0?amber:green,10);
          Z(x+sign*0.24,Y+0.268*h,0.85*z,0.898*z,0.043,rod,12);
          Z(x+sign*0.24,Y+0.268*h,0.896*z,0.902*z,0.025,dark,12);
        }
      }
      for(const h of signs) for(const z of signs) {
        const y=Y+0.535*h, zz=z*0.543;
        if(sign<0) {
          disc(0,-PIN+0.038,y,zz,0.066,rod);
          X(x+PIN-0.038,x+PIN,y,zz,0.066,metal,16,0.045);
        } else {
          disc(0,-0.003,y,zz,0.106,copper);
          disc(-0.003,-0.006,y,zz,0.075,rubber);
        }
      }
      disc(0,-0.004,Y,0,0.341,iron,32);
      disc(-0.004,-0.009,Y,0,0.301,sign>0?rubber:mint,32);
      if(sign<0) X(x+0.009,x+0.114,Y,0,0.235,tool,32,0.207);
    }
    platen(1);
    dx=1;
    X(-6.108,-3.875,Y,0,0.31,rod,32);
    X(-4.065,-3.882,Y,0,0.42,deep,32);
    X(-3.938,-3.873,Y,0,0.47,metal,32);
    platen(-1);
    dx=0;

    // Carriage, nozzle and plasticising cylinder. The barrel seats against
    // the stationary side and stays on axis as the opposite half travels.
    for(const z of signs) {
      box(3.47,1.195,z*0.68,5.63,0.19,0.26,green,0.035);
      box(3.47,1.305,z*0.68,5.58,0.066,0.22,metal,0.014);
    }
    box(4.49,1.40,0,3.54,0.15,1.75,iron,0.035);
    box(3.67,1.66,0,0.607,0.43,1.226,green,0.042);
    X(0.35,0.84,Y,0,0.085,rod,32,0.247);
    X(0.737,0.868,Y,0,0.273,copper,30);
    X(0.81,3.68,Y,0,0.299,dark,36);
    X(0.873,0.994,Y,0,0.352,metal,10);
    for(let i=0;i<5;i++) {
      const x=1.04+i*0.47;
      X(x,x+0.418,Y,0,0.359,i%2?tool:metal,32);
      for(const d of [0.015,0.359]) X(x+d,x+d+0.047,Y,0,0.372,copper,32);
      box(x+0.209,Y+0.352,0,0.23,0.098,0.16,iron,0.021);
      V(x+0.209,Y+0.395,Y+0.46,0,0.045,amber,6);
      pipe([[x+0.209,2.7,0],[x+0.209,2.88,-0.05],[x+0.225,2.945,-0.224],[x+0.28,2.90,-0.504],[x+0.32,2.54,-0.573]],0.02,dark);
    }
    X(0.794,3.753,Y+0.05,-0.578,0.066,amber,12);
    X(3.328,3.464,Y,0,0.452,iron);
    box(3.757,Y,0,0.628,1.04,1.107,deep,0.076);
    box(3.757,Y,0.535,0.438,0.766,0.119,green,0.027);
    for(const h of signs) Z(3.757,Y+0.241*h,0.558,0.672,0.096,metal,6);
    X(4.02,4.183,Y,0,0.483,metal);
    X(4.143,4.47,Y,0,0.398,iron);
    for(let i=0;i<3;i++) X(4.192+0.103*i,4.24+0.103*i,Y,0,0.435,rod);
    box(5.259,2.21,0,1.754,1.51,1.748,cream,0.143);
    box(5.968,2.185,0,0.463,1.408,1.633,green,0.065);
    X(6.175,6.225,Y,0,0.542,deep,36);
    X(6.218,6.246,Y,0,0.416,iron,32);
    for(let i=-3;i<=3;i++) box(6.249,Y+0.094*i,0,0.025,0.046,0.678-0.032*i*i,rubber);
    for(const z of signs) {
      box(5.155,2.216,z*0.875,1.211,0.991,0.041,stone,0.02);
      box(5.155,2.216,z*0.899,1.159,0.935,0.041,cream,0.019);
      for(let i=0;i<9;i++) box(4.716+0.109*i,2.219,z*0.925,0.043,0.622,0.022,deep,0.01);
      box(5.192,1.581,z*0.838,1.294,0.052,0.067,amber);
    }

    // Hopper, shutoff slide and stack light.
    const feed=3.758;
    V(feed,2.78,2.966,0,0.216,metal);
    box(feed,2.974,0,0.56,0.108,0.569,green,0.02);
    box(feed,2.984,0.326,0.653,0.047,0.131,amber,0.015);
    V(feed,3.01,3.17,0,0.18,rod);
    V(feed,3.15,3.935,0,0.177,metal,40,0.679);
    V(feed,3.92,4.605,0,0.68,tool,40);
    V(feed,3.909,3.984,0,0.693,rod,40);
    V(feed,4.50,4.63,0,0.691,deep,40);
    V(feed,4.56,4.588,0,0.695,mint,40);
    V(feed,4.621,4.697,0,0.702,metal,40,0.628);
    V(feed,4.692,4.73,0,0.192,deep);
    V(feed,4.707,4.792,0,0.102,green);
    box(feed,4.248,0.682,0.116,0.426,0.023,deep,0.01);
    box(feed,4.199,0.697,0.042,0.22,0.012,glow);
    const towerX=-4.668;
    V(towerX,3.349,3.781,-0.791,0.035,rod,12);
    V(towerX,3.755,3.825,-0.791,0.113,dark,16);
    for(let i=0;i<3;i++) {
      const h=3.824+i*0.125;
      V(towerX,h,h+0.099,-0.791,0.108,[lamp,copper,stop][i],16);
      V(towerX,h+0.097,h+0.126,-0.791,0.109,dark,16);
    }

    // HMI on a cantilever, with phase lamp and segmented force display.
    Z(2.48,1.012,0.943,1.29,0.083,iron,16);
    V(2.48,0.981,1.77,1.291,0.07,metal,16);
    box(2.48,1.868,1.379,1.17,1.249,0.194,cream,0.065);
    box(2.48,1.979,1.478,1.086,0.906,0.044,deep,0.022);
    box(2.48,1.989,1.504,0.92,0.711,0.019,rubber);
    box(2.483,2.245,1.517,0.829,0.066,0.013,green);
    for(let i=0;i<4;i++) box(2.201,1.757+0.117*i,1.521,0.24,0.048,0.016,i===2?lamp:iron);
    for(let i=0;i<6;i++) box(2.423+i*0.074,1.922,1.519,0.047,0.389,0.012,dark);
    Z(2.774,1.414,1.462,1.5,0.12,amber,20);
    Z(2.774,1.414,1.504,1.574,0.079,stop,20);
    for(let i=0;i<3;i++) Z(2.133+i*0.169,1.41,1.471,1.511,0.048,i===0?lamp:dark,16);
    ranges.base=[0,count()];
    function group(name,fill) {
      const offset=count();
      fill();
      ranges[name]=[offset,count()-offset];
    }
    group('slide',()=>{
      dx=1;
      // The leading rim, not the centre of the inclined end face, reaches
      // the parting plane at the model's first engagement point.
      const tipRadius=0.061, reach=ANGLE-tipRadius*SLIDE/Math.hypot(ANGLE,SLIDE);
      shaft([OPEN,Y-0.08,0.488],[OPEN+reach,Y-0.08+reach*SLIDE/ANGLE,0.488],0.067,tipRadius,amber,16);
      dx=0;dy=1;
      box(PARTING+0.185,Y-0.128+SLIDE,0.635,0.37,0.31,0.306,copper,0.019);
      box(PARTING+0.185,Y-0.128+SLIDE,0.804,0.139,0.309,0.048,amber,0.017);
      dy=0;
    });
    group('obstacle',()=>{
      box(PARTING-BLOCK/2,Y+0.388,0.661,BLOCK,0.23,0.438,stop,0.023);
      box(PARTING-0.05,Y+0.388,0.913,0.096,0.133,0.137,amber,0.018);
    });
    group('film',()=>{
      box(PARTING-STROKE*0.0005,Y+0.388,0.661,STROKE*0.001,0.23,0.438,amber);
    });
    group('paper',()=>{
      // Two offset leaves within the illustrative gap at 99.6.
      const leaf=STROKE*0.002;
      box(PARTING-leaf/2,Y+0.32,0.704,leaf,0.19,0.498,cream);
      box(PARTING-leaf*1.5,Y+0.305,0.735,leaf,0.16,0.436,stone);
    });
    group('wear',()=>{
      X(PARTING-0.023,PARTING+0.019,Y+0.535,0.543,0.114,amber,16);
      X(PARTING-0.027,PARTING,Y+0.535,0.543,0.074,dark,16);
    });
    group('readout',()=>{
      for(let i=0;i<6;i++) {
        const h=[0.055,0.189,0.291,0.209,0.323,0.374][i];
        box(2.423+i*0.074,1.728+h/2,1.532,0.047,h,0.013,lamp);
      }
    });
    group('floor',()=>{
      face([-90,0,-90],[-90,0,90],[90,0,90],[90,0,-90],[0,1,0],colors.floor);
    });
    return {data:new Float32Array(vertices),ranges};
  }

  const vertexSource=`
    attribute vec3 point, normal;
    attribute vec4 material;
    attribute vec2 travel;
    uniform vec2 shift;
    uniform mat3 view;
    uniform vec3 scale, centre;
    uniform bool lightPass;
    varying vec3 pos, norm, shadow;
    varying vec4 paint;
    vec3 lightProjection(vec3 p) {
      return vec3((p.x+0.46*p.y-0.8)/8.0, (p.z-0.52*p.y+1.0)/4.0, (2.5-p.y)*0.32);
    }
    void main() {
      pos=point+vec3(travel*shift,0.0);
      norm=normal;
      paint=material;
      shadow=lightProjection(pos+0.021*norm)*0.5+0.5;
      vec3 p=lightPass?lightProjection(pos):(view*(pos-centre))*scale;
      gl_Position=vec4(p,1.0);
    }
  `;
  const fragmentSource=`
    precision highp float;
    varying vec3 pos, norm, shadow;
    varying vec4 paint;
    uniform bool lightPass;
    uniform vec3 eye, indicator;
    uniform float texel, pixel;
    uniform sampler2D depthMap;

    float occlusion() {
      if(texel<=0.0 || shadow.x<0.0 || shadow.x>1.0 || shadow.y<0.0 || shadow.y>1.0) return 0.0;
      float v=0.0;
      for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++){
        vec2 uv=shadow.xy+vec2(float(i),float(j))*texel;
        vec2 t=texture2D(depthMap,uv).rg;
        v+=step(dot(t,vec2(1.0,1.0/255.0))+0.0015,shadow.z);
      }
      return v/9.0;
    }
    void main() {
      if(lightPass) {
        vec2 d=fract(gl_FragCoord.zz*vec2(1.0,255.0));
        gl_FragColor=vec4(d.x-d.y/255.0,d.y,0.0,1.0);
        return;
      }
      float metal=paint.a;
      if(metal>1.5) {
        gl_FragColor=vec4(metal>2.5?indicator:paint.rgb,1.0);
        return;
      }
      float shade=occlusion();
      if(metal<0.0) {
        vec2 edge=max(abs(pos.xz)-vec2(5.8,0.94),vec2(0.0));
        float distance2=dot(edge,edge);
        vec2 grid=abs(fract(pos.xz*1.25+0.5)-0.5);
        float mark=1.0-smoothstep(0.0,pixel*2.15,min(grid.x,grid.y*max(eye.y,0.12)));
        float halo=exp(-0.74*distance2);
        vec3 base=vec3(0.043,0.129,0.165)+vec3(0.073,0.15,0.16)*exp(-0.09*distance2);
        base+=vec3(0.05,0.136,0.142)*mark*0.42*exp(-0.13*distance2);
        base*=1.0-0.64*halo;
        gl_FragColor=vec4(base*(1.0-0.53*shade),1.0);
        return;
      }
      vec3 n=normalize(norm);
      vec3 key=normalize(vec3(-0.46,1.0,0.52));
      vec3 r=reflect(-eye,n);
      float diffuse=max(0.0,dot(n,key));
      float fresnel=pow(1.0-clamp(dot(eye,n),0.0,1.0),3.0);
      vec3 fill=vec3(0.49,0.55,0.61)+0.23*n.y+vec3(0.15,0.14,0.115)*max(n.x,0.0);
      vec3 light=fill*(1.0-0.26*shade)+vec3(0.56,0.51,0.42)*diffuse*(1.0-shade);
      vec3 base=paint.rgb*light;
      // Analytic strips of light reflected in the steel, without an environment texture.
      float panel=0.78*exp(-65.0*(r.y-0.47)*(r.y-0.47))+0.39*exp(-100.0*(r.y+0.58)*(r.y+0.58));
      vec3 room=vec3(0.18,0.26,0.32)+0.15*r.y+0.51*smoothstep(0.62,0.86,r.y);
      room+=panel*vec3(0.97,1.0,1.0)+0.28*smoothstep(0.80,0.99,abs(r.x));
      vec3 col=mix(base,room*paint.rgb*(1.0-0.47*shade),metal*metal*0.82);
      col+=vec3(0.15,0.20,0.20)*metal*diffuse*(1.0-shade);
      col+=pow(max(0.0,dot(r,key)),34.0)*(1.0-shade)*(0.12+metal*0.47);
      col+=fresnel*vec3(0.16,0.24,0.25)*(0.36+metal);
      col*=0.76+0.24*smoothstep(0.0,0.58,pos.y);
      gl_FragColor=vec4(col,1.0);
    }
  `;

  function createRenderer(gl) {
    const program=gl.createProgram();
    function attach(type,code) {
      const shader=gl.createShader(type);
      gl.shaderSource(shader,code);
      gl.compileShader(shader);
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    attach(gl.VERTEX_SHADER,vertexSource);
    attach(gl.FRAGMENT_SHADER,fragmentSource);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return null;
    }
    gl.useProgram(program);
    const uniform=name=>gl.getUniformLocation(program,name);
    const u={};
    for(const k of ['shift','view','scale','centre','lightPass','eye','indicator','texel','pixel']) u[k]=uniform(k);
    const {data,ranges}=buildMachine(), vbo=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
    gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    const attr=(name,size,offset)=>{
      const loc=gl.getAttribLocation(program,name);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc,size,gl.FLOAT,false,48,offset*4);
    };
    attr('point',3,0); attr('normal',3,3); attr('material',4,6); attr('travel',2,10);
    gl.enable(gl.DEPTH_TEST);
    const size=1024, blank=gl.createTexture(), map=gl.createTexture(), buffer=gl.createFramebuffer(), depth=gl.createRenderbuffer();
    gl.bindTexture(gl.TEXTURE_2D,blank);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
    gl.bindTexture(gl.TEXTURE_2D,map);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);
    for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,map,0);
    gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
    gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,size,size);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
    const shadows=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    const draw=(name,n=1)=>{
      const [start,count]=ranges[name];
      gl.drawArrays(gl.TRIANGLES,start,Math.round(count*n));
    };
    let lastShadow='';
    return {
      draw(frame,camera,w,h) {
        const {yaw,pitch,zoom,panX,panY}=camera;
        const c=Math.cos(yaw),s=Math.sin(yaw),b=Math.cos(pitch),a=Math.sin(pitch);
        const right=[c,0,-s], up=[-s*a,b,-c*a], eye=[s*b,a,c*b];
        const span=Math.max(6.39*Math.abs(c)+1.55*Math.abs(s),2.44)/0.94;
        const top=Math.max(4.79*b-3.758*s*a,3.46*b+6.32*Math.abs(s)*a+1.09*Math.abs(c)*a,
          4.2*b+4.668*s*a+0.79*c*a,4.7*b-3.758*s*a+0.69*a);
        const low=-a*(6.22*Math.abs(s)+1.14*Math.abs(c));
        const halfH=Math.max((top-low)/1.82,span*h/w)/zoom;
        const halfW=halfH*w/h;
        const cy=(low+top)*0.5+panY*halfH*2;
        const centre=up.map((v,i)=>v*cy-right[i]*panX*halfW*2);
        gl.uniform3fv(u.centre,centre);
        gl.uniform3fv(u.scale,[1/halfW,1/halfH,-1/110]);
        gl.uniformMatrix3fv(u.view,false,[c,-s*a,s*b,0,b,a,-s,-c*a,c*b]);
        gl.uniform3fv(u.eye,eye);
        gl.uniform1f(u.pixel,2*halfW/w);
        gl.uniform2f(u.shift,STROKE*frame.x,-limit((frame.x-0.58)/0.42,0,1)*SLIDE);
        gl.uniform3fv(u.indicator,frame.phase==='fault'?[1,0.25,0.13]:
          frame.phase==='protected'||frame.clamp>0?[0.22,1,0.74]:[1,0.69,0.21]);
        const solids=()=>{
          draw('base');
          if(frame.tool==='slide') draw('slide');
          if(frame.scenario==='wear'||frame.scenario==='obstacle'||frame.scenario==='film'||frame.scenario==='paper') draw(frame.scenario);
        };
        const key=frame.x+':'+frame.tool+':'+frame.scenario;
        if(shadows && lastShadow!==key) {
          // Sample from the shadow map only after detaching it from the draw target.
          gl.bindTexture(gl.TEXTURE_2D,blank);
          gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);
          gl.viewport(0,0,size,size);
          gl.disable(gl.DITHER);
          gl.clearColor(1,1,1,1);
          gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
          gl.uniform1i(u.lightPass,1);
          solids();
          gl.bindFramebuffer(gl.FRAMEBUFFER,null);
          gl.bindTexture(gl.TEXTURE_2D,map);
          gl.enable(gl.DITHER);
          lastShadow=key;
        }
        gl.viewport(0,0,w,h);
        gl.clearColor(0.043,0.129,0.165,1);
        gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        gl.uniform1i(u.lightPass,0);
        gl.uniform1f(u.texel,shadows?1/size:0);
        solids();
        draw('readout',Math.ceil(frame.clamp*6)/6);
        draw('floor');
      },
      destroy() {
        gl.deleteBuffer(vbo); gl.deleteTexture(map); gl.deleteTexture(blank);
        gl.deleteRenderbuffer(depth); gl.deleteFramebuffer(buffer);
        gl.useProgram(null); gl.deleteProgram(program);
      }
    };
  }

  function mount(host) {
    const canvas=document.createElement('canvas');
    const gl=canvas.getContext('webgl',{alpha:false,antialias:true,powerPreference:'low-power'});
    if(!gl) return null;
    let renderer=createRenderer(gl);
    if(!renderer) return null;
    canvas.style.cssText='display:block;width:100%;height:auto;aspect-ratio:2.05;touch-action:none;cursor:grab';
    canvas.tabIndex=0;
    const descriptions={
      de:'TTK Spritzgießmaschine. Ziehen oder Pfeiltasten zum Drehen, zwei Finger oder Plus und Minus zum Zoomen, 0 zum Zurücksetzen.',
      en:'TTK injection moulding machine. Drag or use arrow keys to rotate, pinch or use plus and minus to zoom. Press 0 to reset.',
      zh:'TTK 注塑机。拖动或按方向键旋转，双指捏合或用加减键缩放，按 0 键重置。'
    };
    const inserts={
      paper:{de:'Gefaltetes Papier',en:'Folded paper',zh:'折叠纸'},
      film:{de:'Klebefilm',en:'Tape',zh:'胶带'}
    };
    const defaults=()=>({yaw:0.335,pitch:0.262,zoom:1,panX:0,panY:0});
    let camera=defaults(),frame={x:0,clamp:0,phase:'approach',tool:'guide',scenario:'clean'};
    let request=0,dead=false,language='';
    const pointers=new Map();
    function paint() {
      request=0;
      if(dead||!renderer||gl.isContextLost()) return;
      const bounds=canvas.getBoundingClientRect();
      if(bounds.width<=0||bounds.height<=0) return;
      const dpr=Math.min(2,root.devicePixelRatio||1,1450/bounds.width);
      const w=Math.round(bounds.width*dpr), h=Math.round(bounds.height*dpr);
      if(canvas.width!==w||canvas.height!==h) { canvas.width=w; canvas.height=h; }
      renderer.draw(frame,camera,w,h);
    }
    function refresh() { if(!dead&&!request) request=root.requestAnimationFrame(paint); }
    function reset() { camera=defaults(); refresh(); }
    function zoom(factor) {
      camera.zoom=limit(camera.zoom*factor,0.78,3.8);
      if(camera.zoom<=1) camera.panX=camera.panY=0;
      refresh();
    }
    function turn(x,y) {
      camera.yaw+=x;
      camera.pitch=limit(camera.pitch+y,0.055,1.44);
      refresh();
    }
    function centre() {
      const [a,b]=pointers.values();
      return b?[(a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(a[0]-b[0],a[1]-b[1])]:a;
    }
    canvas.onpointerdown=e=>{
      if(e.button!==0||pointers.size>=2)return;
      pointers.set(e.pointerId,[e.clientX,e.clientY]);
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor='grabbing';
    };
    canvas.onpointermove=e=>{
      if(!pointers.has(e.pointerId)||!canvas.clientWidth||!canvas.clientHeight) return;
      const old=centre();
      pointers.set(e.pointerId,[e.clientX,e.clientY]);
      const next=centre(), dx=(next[0]-old[0])/canvas.clientWidth,dy=(next[1]-old[1])/canvas.clientHeight;
      if(pointers.size===2||e.shiftKey) {
        if(old[2]>1 && next[2]>1) zoom(next[2]/old[2]);
        const margin=(camera.zoom-1)*0.46;
        if(margin>0) {
          camera.panX=limit(camera.panX+dx,-margin,margin);
          camera.panY=limit(camera.panY+dy,-margin,margin);
          refresh();
        }
      } else turn(-dx*4,dy*1.83);
    };
    canvas.onpointercancel=canvas.onlostpointercapture=canvas.onpointerup=e=>{
      pointers.delete(e.pointerId);
      if(!pointers.size)canvas.style.cursor='grab';
    };
    canvas.addEventListener('wheel',e=>{
      if(e.ctrlKey||e.metaKey)return;
      e.preventDefault();
      zoom(Math.exp(-limit(e.deltaY*(e.deltaMode===0?1:16),-200,200)*0.00155));
    },{passive:false});
    canvas.onkeydown=e=>{
      if(e.altKey||e.ctrlKey||e.metaKey)return;
      switch(e.key) {
        case 'ArrowLeft': turn(0.13,0); break;
        case 'ArrowRight': turn(-0.13,0); break;
        case 'ArrowUp': turn(0,0.09); break;
        case 'ArrowDown': turn(0,-0.09); break;
        case '+': case '=': zoom(1.16); break;
        case '-': zoom(1/1.16); break;
        case '0': case 'Home': reset(); break;
        default:return;
      }
      e.preventDefault();
      e.stopPropagation();
    };
    canvas.addEventListener('webglcontextlost',event=>{
      event.preventDefault();
      renderer=null;
    });
    canvas.addEventListener('webglcontextrestored',()=>{
      if(dead)return;
      renderer=createRenderer(gl);
      refresh();
    });
    host.appendChild(canvas);
    const observer=root.ResizeObserver?new ResizeObserver(refresh):null;
    if(observer)observer.observe(canvas);
    else root.addEventListener('resize',refresh);
    function render(sample,settings,lang) {
      if(language!==lang||frame.scenario!==settings.scenario) {
        language=lang;
        const insert=inserts[settings.scenario]?.[lang];
        canvas.setAttribute('aria-label',[descriptions[lang]||descriptions.de,insert].filter(Boolean).join(' · '));
      }
      const x=limit(sample.x/100,0,1), clamp=limit(sample.clamp/100,0,1);
      const {tool,scenario}=settings, phase=sample.phase;
      if(frame.x!==x||frame.clamp!==clamp||frame.tool!==tool||frame.scenario!==scenario||frame.phase!==phase) {
        frame={x,clamp,phase,tool,scenario};
        refresh();
      }
    }
    canvas.setAttribute('aria-label',descriptions.de);
    refresh();
    return {render,reset,destroy() {
      dead=true;
      if(observer)observer.disconnect();
      else root.removeEventListener('resize',refresh);
      if(request)root.cancelAnimationFrame(request);
      if(renderer)renderer.destroy();
      canvas.remove();
    }};
  }
  root.TTKMachine=Object.freeze({release:'m01-060',mount});
})(window);
