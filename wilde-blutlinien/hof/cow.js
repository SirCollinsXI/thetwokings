// Wilde Blutlinien · hand-shaped Holstein. Metres, Y up, muzzle towards −X.
(() => {
  'use strict';
  const PI = Math.PI;
  const sub = (a,b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
  const lerp = (a,b,t) => a.map((v,i) => v + (b[i]-v)*t);
  const cross = ([x,y,z],[u,v,w]) => [y*w-z*v, z*u-x*w, x*v-y*u];
  const unit = a => {
    const length = Math.hypot(...a) || 1;
    return a.map(v => v/length);
  };
  const ivory = '#fff9eb', dark = '#22252c', hoof = '#473b35';
  const tan = '#eaa191', pink = '#ffbfac', lip = '#9b514d';

  function build(api, generation = 0, seed = 1, features, time = 0) {
    // Independent of the simulation RNG. The same animal keeps its markings.
    let state = (seed ^ Math.imul(generation+1, 0x9e3779b9)) >>> 0;
    function random() {
      state = (Math.imul(state,1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    }
    const trait = (i,j) => (Math.max(1, Math.min(9, features?.[i]?.[j] ?? 5)) - 5) / 4;
    const ribs = trait(0,0), neck = trait(0,1)*.085;
    const depth = trait(1,0)*.068, chest = trait(1,1)*.032;
    const hock = trait(2,0), angle = trait(2,1);
    const udder = trait(3,0)*.047, attachment = trait(3,1)*.085;
    const ball = (p,r,c,n=8,m=5,rot=[0,0,0]) => api.ellipsoid(p,r,c,rot,n,m);

    // An interpolated boundary cuts through the mesh. No repeated texture,
    // overlapping patches, or jagged colour changes at triangle centroids.
    function draw(a,b,c,material) {
      const emit = (p,q,r,col) => api.triangle(p.p,q.p,r.p,col,p.n,q.n,r.n);
      if (typeof material === 'string') return emit(a,b,c,material);
      const white = a.f < 0;
      if (white === (b.f < 0) && white === (c.f < 0)) return emit(a,b,c,white ? ivory : dark);
      if (white === (b.f < 0)) [a,b,c] = [c,a,b];
      else if (white === (c.f < 0)) [a,b,c] = [b,c,a];
      function boundary(v) {
        const t = Math.min(.999, Math.max(.001, a.f/(a.f-v.f)));
        return {p:lerp(a.p,v.p,t), n:unit(lerp(a.n,v.n,t))};
      }
      const e = boundary(b), f = boundary(c);
      emit(a,e,f,a.f < 0 ? ivory : dark);
      emit(e,b,c,b.f < 0 ? ivory : dark);
      emit(e,c,f,b.f < 0 ? ivory : dark);
    }

    // Smooth normals from neighbouring section tangents. First and last
    // stations may be inside adjacent solids, or a single rounded pole.
    function loft(rows, sides, point, material) {
      const mesh = rows.map(row => Array.from({length:sides}, (_,j) => {
        const a = 2*PI*j/sides, p = point(row,Math.cos(a),Math.sin(a));
        return {p, f:typeof material === 'function' ? material(...p) : 0};
      }));
      const end = rows.length-1;
      mesh.forEach((ring,i) => ring.forEach((v,j) => {
        const around = sub(ring[(j+1)%sides].p,ring[(j+sides-1)%sides].p);
        const along = sub(mesh[Math.min(i+1,end)][j].p,mesh[Math.max(0,i-1)][j].p);
        v.pole = Math.hypot(...around) < 1e-8;
        if (v.pole) {
          const adjacent = mesh[i ? end-1 : 1];
          const axial = sub(v.p,lerp(adjacent[0].p, adjacent[sides/2].p,.5));
          v.n = Math.hypot(...axial) < 1e-8 ? [0,-1,0] : unit(axial);
        } else v.n = unit(cross(around,along));
      }));
      for (let i=0; i<end; i++) for (let j=0; j<sides; j++) {
        const k=(j+1)%sides, a=mesh[i][j], b=mesh[i][k], c=mesh[i+1][k], d=mesh[i+1][j];
        const paint = Array.isArray(material) ? material[i] : material;
        if (!a.pole) draw(a,b,c,paint);
        if (!d.pole) draw(a,c,d,paint);
      }
    }
    const legPoint = ([x,y,z,r,w],a,b) => [x+r*a,y,z+w*b];
    const phase = random()*6.28, wave = random()*6.28;
    const shoulder = -.69 + .14*random(), hip = .59 + .13*random();
    const patch = -.225 + random()*.49, patchSize = .107 + random()*.19;
    const knee = .44 + random()*.25;
    const shoulderSize = .188+random()*.12, hipSize = .18+random()*.16;
    const splitX = -.47 + random()*.95, splitY = 1.0 + random()*.48;
    const cheek = random()*.045;
    function coat(x,y,z) {
      const u = x + .057*Math.sin(13*y+phase+z*2) + .022*Math.sin(29*y+17*z+wave)
                  + .07*z + .053*Math.cos(8*z+wave);
      const v = y + .048*Math.sin(11*x+wave+6*z) + .024*Math.cos(19*x-15*z+phase);
      const oval = (a,b,r,h) => 1-((u-a)/r)**2-((v-b)/h)**2;
      const ink = Math.max(
        oval(shoulder,1.21,shoulderSize,.36), oval(shoulder+.08,.88,.14,.87-knee),
        oval(patch,1.21,patchSize,.29), oval(patch+.093,.95,patchSize*.62,.18),
        oval(hip,1.19,hipSize,.37), oval(hip+.056,.87,.157,.86-knee),
        oval(-1.04-neck,1.39,.21,.11), oval(.30,.99,.075,.10),
        oval(-.36,.98,.088,.12)
      );
      return Math.min(ink, -oval(splitX,splitY,.14,.21)) + .22*Math.cos(17*x+12*y+phase+z*12);
    }

    // Vertebral line, sternum / belly and half-width, from throat to rump.
    // The full rib cage flows into the hollow in front of the hip bones.
    loft([
      [-1.108-neck,1.406,1.252,.081],[-1.012-neck,1.455,1.153,.125],
      [-.93-neck*.76,1.451,1.018,.142],[-.81-neck*.43,1.449,.858,.169],
      [-.741,1.445,.75,.19+chest],[-.647,1.464,.676,.247+chest],
      [-.555,1.446,.645,.259+chest],[-.451,1.415,.623-depth*.3,.258+chest*.8],
      [-.34,1.403,.589-depth*.65,.294+chest*.45],[-.236,1.401,.556-depth*.8,.322],
      [-.121,1.394,.536-depth,.341],[0,1.394,.531-depth,.346],
      [.115,1.401,.544-depth,.343],[.218,1.41,.577-depth*.9,.318],
      [.32,1.421,.617-depth*.66,.277],[.409,1.438,.674-depth*.27,.262],
      [.484,1.458,.71,.286],[.562,1.445,.732,.294],
      [.67,1.43,.759,.281],[.766,1.409,.787,.239],
      [.834,1.388,.843,.189],[.881,1.351,.94,.13],
      [.905,1.291,1.085,.068],[.914,1.214,1.214,0]
    ],26,([x,top,base,w],a,b) => {
      const barrel = Math.max(0,1-2*Math.abs(x));
      const arc = 1-.22*Math.max(0,a) + barrel*(.04+ribs*.09)*(1-a*a);
      return [x,(top+base)/2 + a*(top-base)/2,w*b*arc];
    },coat);

    // Cleft udder with a continuous fore attachment and two rear quarters.
    const floor = .423 - udder;
    loft([
      [.716,1.033,0,0,0],[.65,.939,0,.175,.1],[.55,.832,0,.26,.159],
      [.486,.74,0,.285,.188],[.403,.647,0,.316+attachment*.44,.214],
      [.364,.562,0,.315+attachment*.52,.219],[.379,floor+.054,0,.247,.202],
      [.398,floor+.012,0,.172,.158],[.407,floor,0,.101,.092],[.407,floor,0,0,0]
    ],16,([x,y,z,r,w],a,b) => [
      x+a*r-Math.max(0,-a)*attachment*.5*Math.min(1,r/.25),
      y + Math.max(0, .55-y)*.39*(1-Math.abs(b)*Math.min(1,w/.08))**4, z+b*w
    ],'#ffd3b3');
    for (const side of [-1,1]) {
      for (const dx of [-1,1]) {
        const x=.395+dx*.101, z=side*(dx < 0 ? .102 : .075);
        loft([
          [x,floor+.054,z,.038,.036],[x,floor+.009,z,.024,.021],
          [x+dx*.005,floor-.05,z+side*.007,.017,.016],
          [x+dx*.006,floor-.06,z+side*.007,0,0]
        ],8,legPoint,tan);
      }
    }

    function foot(x,z) {
      const heel = .084 + angle*.01;
      for (const sign of [-1,1]) {
        const toeZ = z + sign*.028;
        loft([
          [x,.117,z+sign*.017,.028,.017],
          [x-.016,heel,toeZ,.063,.029],
          [x-.037,.019,toeZ,.087,.026],
          [x-.038,0,toeZ,.086,.025],
          [x-.038,0,toeZ,0,0]
        ],8,([u,v,w,r,b],a,s) => [u+r*a,v,w+b*s+sign*b*.10*Math.max(0,-a)],hoof);
        ball([x+.043,.135,toeZ],[.015,.026,.014],hoof,6,3,[0,0,.37]);
      }
    }

    for (const side of [-1,1]) {
      const f = .20*side, offset = .019*side;
      const front = -.58+offset;
      loft([
        [-.53,1.398,f*.41,0,0],[-.55,1.294,f*.57,.13,.099],
        [-.582,1.101,f*.76,.164,.118],[-.574,.896,f*.87,.169,.114],
        [-.539,.759,f*.94,.153,.104],[-.535,.661,f,.123,.082],
        [-.562+offset,.537,f,.072,.062],[-.584+offset,.441,f,.06,.053],
        [-.583+offset,.392,f,.059,.055],[-.57+offset,.325,f,.042,.044],
        [-.555+offset,.195,f,.04,.039],[-.553+offset,.149,f,.052,.049],
        [front,.081,f,.05,.05],[front-.012,.065,f,.041,.044]
      ],12,legPoint,coat);
      foot(front,f);
      const h = side*.207, back=.728-offset;
      const joint=.787 + hock*.051 - offset;
      loft([
        [.576,1.412,h*.45,0,0],[.57,1.339,h*.66,.166,.12],
        [.62,1.165,h*.84,.212,.14],[.638,.954,h*.927,.228,.135],
        [.625,.834,h,.227,.122],[.588,.746,h,.176,.104],
        [.594,.672,h,.12,.086],[.679-hock*.017,.594,h,.103,.071],
        [joint-.026,.526,h,.078,.06],[joint,.476,h,.069,.056],
        [joint-.012,.411,h,.048,.045],[back+.024,.29,h,.04,.039],
        [back+.031,.205,h,.041,.043],[back+.033,.155,h,.054,.051],
        [back,.084,h,.052,.05],[back-.016,.064,h,.043,.045]
      ],12,legPoint,coat);
      foot(back,h);
    }

    // Tail, narrower through the shaft, dark switch tapering to a lock of hair.
    api.pivot('tail',[.851,1.365,0]);
    loft([
      [.829,1.388,0,.047,.045],[.891,1.357,.004,.046,.042],
      [.919,1.287,.014,.032,.03],[.942,1.138,.032,.022,.021],
      [.95,.962,.048,.019,.018],[.936,.723,.063,.018,.016],
      [.916,.522,.068,.015,.015],[.918,.455,.072,.012,.013]
    ],8,legPoint, (x,y) => y-1.11);
    const switchHair = random() < .4 ? ivory : '#392f2a';
    loft([
      [.916,.535,.068,0,0],[.919,.476,.072,.021,.022],[.932,.371,.086,.042,.035],
      [.92,.274,.083,.035,.027],[.889,.188,.07,0,0]
    ],8,legPoint,switchHair);
    for (const sign of [-1,1]) {
      loft([
        [.926,.466,.079,0,0],[.936+sign*.018,.355,.086+sign*.013,.023,.022],
        [.913+sign*.027,.279,.075+sign*.017,.019,.02],[.879+sign*.036,.215,.067+sign*.02,0,0]
      ],6,legPoint,switchHair);
    }

    // Skull coordinates follow a sloping nose axis, with a white blaze
    // running between the two pigmented eye orbits.
    const skull = -1.106-neck;
    api.pivot('head',[skull+.052,1.322,0]);
    const head = (s,d,z) => [skull-.64*s-.7684*d, 1.335-.7684*s+.64*d,z];
    const blaze = .027 + .049*random();
    loft([
      [-.163,0,0,-.013],[-.133,.096,.082,-.007],[-.101,.132,.122,.004],
      [-.054,.155,.14,.006],[.008,.161,.149,.006],[.052,.163,.143,.003],
      [.119,.157,.128,-.01],[.184,.127,.10,-.009],[.255,.097,.083,-.005],
      [.314,.085,.085,0],[.359,.07,.07,0],[.378,0,0,0]
    ],18,([s,r,w,q],a,b) => head(s,q+r*a,-b*w), (x,y,z) => {
      const s=-(x-skull)*.64-(y-1.335)*.7684;
      const d=-(x-skull)*.7684+(y-1.335)*.64;
      const line = Math.abs(z+.011*Math.sin(s*22+phase)) - blaze - cheek + .095*s;
      return Math.min(.31-s+.012*Math.sin(25*z+wave), Math.max(line,.05-d));
    });
    // The lip line follows the section of the muzzle all the way to the jaw.
    loft([
      [.104,.353,0,0],[.079,.352,.055,.08],[.036,.36,.086,.111],
      [-.016,.356,.089,.111],[-.034,.353,.078,.106],[-.043,.352,.071,.099],
      [-.052,.347,.071,.096],[-.079,.332,.065,.09],[-.094,.324,.039,.061],[-.1,.318,0,0]
    ],14,([d,s,r,w],a,b) => head(s+a*r,d+.12*w*b*b,-b*w),
    [pink,pink,pink,tan,lip,'#643936',tan,tan,tan]);
    for (const side of [-1,1]) {
      ball(head(.409,.058,side*.057),[.017,.03,.024],lip,10,5,[0,side*.39,.25]);
      ball(head(.417,.062,side*.058),[.014,.024,.017],'#402a30',10,5,[0,side*.39,.25]);
      // Lateral eye and lid. Keep the catchlight small on phone screens.
      ball(head(.047,.094,side*.113),[.041,.029,.016],'#584434',10,5,[0,side*.57,.21]);
      ball(head(.051,.106,side*.117),[.032,.024,.017],'#130f12',10,5,[0,side*.57,.21]);
      ball(head(.049,.118,side*.131),[.006,.006,.005],'#fdfaf4',6,4);
      // Flared ears, open toward the nose. The ear tag hangs vertically.
      const ear = (r,a,b) => [skull+r[1]+a*r[3], r[2]+b*r[4], side*r[0]];
      loft([
        [.104,.026,1.396,.022,.024],[.162,.049,1.397,.03,.044],
        [.228,.071,1.393,.034,.059],[.289,.091,1.406,.024,.049],
        [.364,.112,1.443,0,0]
      ],10,(r,a,b) => ear(r,a,-side*b), dark);
      loft([
        [.143,.017,1.397,0,0],[.201,.031,1.394,.009,.024],
        [.256,.049,1.401,.01,.03],[.321,.077,1.421,0,0]
      ],8,(r,a,b) => ear(r,a,-side*b), '#b17b73');
      const tag = (u,v) => [skull+.048+.81*u,1.38+v,side*(.258+.59*u)];
      const outline = [[-.014,.019],[.014,.019],[.015,-.007],[.041,-.027],[.041,-.095],[-.041,-.095],[-.041,-.027],[-.015,-.007]];
      const normal = unit([-.59,0,.81*side]);
      const print = (a,b,c,color) => api.triangle(a,side > 0 ? c : b,side > 0 ? b : c,color,normal,normal,normal);
      outline.forEach(([u,v],k) => print(tag(0,-.034),tag(u,v),tag(...outline[(k+1)%outline.length]),'#ffbe24'));
      ball(tag(0,-.015),[.009,.009,.009],'#795114',6,3);
      for (let k=0;k<Math.min(4,generation+1);k++) {
        const u=(k-generation/2)*.017;
        const mark=(a,b)=>tag(u+a,b).map((v,i)=>v+.001*normal[i]);
        const a=mark(-.004,-.046),b=mark(.004,-.046),c=mark(.004,-.076),d=mark(-.004,-.076);
        print(a,b,c,'#56360d');
        print(a,c,d,'#56360d');
      }
    }
    api.pivot('body');
  }
  window.TTKCow = { build };
})();
