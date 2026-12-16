import * as T from 'three';
import {OrbitControls} from './vendor/OrbitControls.js';
import {RoomEnvironment} from './vendor/RoomEnvironment.js';
import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js';
import {C,validateLayout} from './layout.mjs';

export function createWorkbench(canvas,onSelect){
 if(validateLayout().length)throw new Error('Invalid reference dimensions');
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene();scene.background=new T.Color(0x243440);scene.fog=new T.Fog(0x243440,160,360);
 const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment();
 const env=pmrem.fromScene(room,.05);scene.environment=env.texture;room.dispose();pmrem.dispose();
 const camera=new T.PerspectiveCamera(42,1,.1,450);
 const controls=new OrbitControls(camera,canvas);controls.enableDamping=false;controls.enablePan=true;controls.minDistance=9;controls.maxDistance=230;controls.minPolarAngle=.16;controls.maxPolarAngle=Math.PI*.49;
 const initialPos=new T.Vector3(85,67,113),initialTarget=new T.Vector3(7,22,0);
 camera.position.copy(initialPos);controls.target.copy(initialTarget);controls.update();
 const key=new T.DirectionalLight(0xffeed9,3.1);key.position.set(5,100,65);key.target.position.set(0,20,0);scene.add(key,key.target);key.castShadow=true;
 Object.assign(key.shadow.camera,{left:-76,right:76,top:65,bottom:-65,near:.5,far:200});key.shadow.normalBias=.09;key.shadow.bias=-.00015;key.shadow.radius=3;
 const rim=new T.DirectionalLight(0x90d9ff,1.3);rim.position.set(-80,65,-60);scene.add(rim);
 scene.add(new T.HemisphereLight(0xcfe8ff,0x40505b,.8));
 const material=(c,metalness=0,roughness=.65,extra={})=>new T.MeshStandardMaterial({color:c,metalness,roughness,...extra});
 const m={steel:material(0x303b43,.76,.35),edge:material(0x52636c,.86,.27),dark:material(0x171d24,.23,.47),black:material(0x0d1318,.08,.56),board:material(0x16352d,.20,.63),copper:material(0xc39652,.85,.29),al:material(0xb4bdc3,.84,.27),chip:material(0x262b30,.1,.76),wire:material(0x20262d,.15,.68),signal:material(0x976a37,.38,.48),teal:material(0x4ab3b0,.5,.31),blade:material(0x46525b,.3,.38),glass:new T.MeshPhysicalMaterial({color:0x9bd5de,metalness:0,roughness:.08,transparent:true,opacity:.18,depthWrite:false,side:T.DoubleSide})};
 function texture(){
  const cn=document.createElement('canvas');cn.width=256;cn.height=256;const x=cn.getContext('2d');const image=x.createImageData(256,256);
  let seed=93;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
  for(let y=0;y<256;y++)for(let u=0;u<256;u++){const i=4*(y*256+u),grain=12*Math.sin(y*.31+1.6*Math.sin(u*.035))+5*Math.sin(y*1.25)+rand()*12;image.data.set([83+grain,72+grain,58+grain,255],i)}
  x.putImageData(image,0,0);const tex=new T.CanvasTexture(cn);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(3,2);tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return tex;
 }
 const parts=new Map(),homeZ=new Map(),geo=new Map();
 function group(id,parent){const g=new T.Group();g.name=id;g.userData.part=id;parent.add(g);parts.set(id,g);homeZ.set(id,g.position.z);return g}
 function mesh(g,geometry,mat,x=0,y=0,z=0){const a=new T.Mesh(geometry,mat);a.position.set(x,y,z);a.castShadow=true;a.receiveShadow=true;g.add(a);return a}
 function box(g,x,y,z,w,h,d,mat,rad=0){const k=[w,h,d,rad].join('/');if(!geo.has(k))geo.set(k,rad?new RoundedBoxGeometry(w,h,d,2,Math.min(rad,w*.49,h*.49,d*.49)):new T.BoxGeometry(w,h,d));return mesh(g,geo.get(k),mat,x,y,z)}
 function cylinder(g,x,y,z,r,h,mat,axis='y',segments=32){const k=['cyl',r,h,segments].join('/');if(!geo.has(k))geo.set(k,new T.CylinderGeometry(r,r,h,segments));const a=mesh(g,geo.get(k),mat,x,y,z);if(axis==='x')a.rotation.z=Math.PI/2;if(axis==='z')a.rotation.x=Math.PI/2;return a}
 function many(g,geometry,mat,points,rotation){const im=new T.InstancedMesh(geometry,mat,points.length);const o=new T.Object3D();if(rotation)o.rotation.set(...rotation);for(let i=0;i<points.length;i++){o.position.set(...points[i]);o.updateMatrix();im.setMatrixAt(i,o.matrix)}im.castShadow=true;im.receiveShadow=true;g.add(im);return im}
 function line(g,points,r,mat){const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));return mesh(g,new T.TubeGeometry(curve,Math.max(20,points.length*7),r,8,false),mat)}
 function plate(g,x,y,z,w,h,txt){const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d');ctx.clearRect(0,0,512,128);ctx.font='bold 54px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#b9d1d6';ctx.fillText(txt,256,64);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const p=mesh(g,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}),x,y,z);p.castShadow=false;return p}
 const desk=material(0xffffff,.05,.79,{map:texture()});box(scene,10,-1.4,0,143,2.8,60,desk,.45);
 box(scene,10,-7.2,-26,139,9,3,m.dark,.2);
 const chassis=new T.Group();chassis.position.x=C.case.cx;scene.add(chassis);
 const frame=group('case',chassis);
 box(frame,0,.7,0,45,1.4,22,m.steel,.12);box(frame,0,45.55,0,45,.9,22,m.steel,.12);
 box(frame,0,23,-10.65,45,44.5,.7,m.steel,.15);
 for(const x of [-21.9,21.9])for(const z of [-10.2,10.2])box(frame,x,23,z,1.15,44,1.15,m.edge,.1);
 for(const y of [2,44.4])box(frame,0,y,10.25,44,1.2,1.15,m.edge,.1);
 box(frame,-.4,10.4,0,43.6,.24,20.2,m.steel,.05);box(frame,-8.6,26.65,-9.15,25.4,31.8,.25,m.steel,.05);box(frame,9.5,23,-9.6,20.7,25,.45,m.steel,.08);
 // Rear frame leaves openings for the I/O plate, expansion brackets and exhaust fan.
 for(const z of [-10,9.7])box(frame,-22,24,z,.7,42,1.1,m.steel,.08);
 box(frame,-22,10.2,0,.6,.85,19,m.edge,.08);box(frame,-22,44.5,0,.6,1.3,19,m.edge,.08);
 box(frame,-22,13.2,4.7,.4,4.8,8.5,m.steel,.05);
 for(let i=0;i<7;i++){const y=13.2+i*1.65;if(y>18&&y<24)continue;box(frame,-22,y,-2.5,.35,.85,10.5,m.edge,.07)}
 // Front face is an open mesh-style frame; ventilation holes use small instanced slots.
 box(frame,22.1,23,0,.55,45,21.5,m.dark,.18);
 const vent=[];for(let i=0;i<25;i++)for(let j=0;j<12;j++)vent.push([22.4,4.8+i*1.49,-8.25+j*1.5]);
 many(frame,new T.BoxGeometry(.035,.87,.82),m.black,vent);
 box(frame,22.45,43.3,0,.08,1.8,15.2,m.edge,.07);
 for(const x of [-16,16])for(const z of [-7,7])cylinder(frame,x,.16,z,2,.32,m.black);
 const panel=new T.Group();chassis.add(panel);
 box(panel,0,23,10.7,42.6,40.5,.35,m.glass,.08).castShadow=false;
 for(const x of [-21.25,21.25])box(panel,x,23,10.7,.55,42,.5,m.edge,.08);
 for(const y of [2.4,43.6])box(panel,0,y,10.7,43,.55,.5,m.edge,.08);
 panel.visible=false;
 const board=group('board',chassis),b=C.board;
 box(board,b.x,b.y,b.z,b.w,b.h,b.d,m.board,.035);
 const studs=[];for(const x of [-20,-8.6,3])for(const y of [12.4,26.8,41.4])studs.push([x,y,-8.15]);
 many(board,new T.CylinderGeometry(.25,.25,.13,12),m.al,studs,[Math.PI/2,0,0]);many(board,new T.CylinderGeometry(.18,.18,.62,12),m.copper,studs.map(([x,y])=>[x,y,-8.83]),[Math.PI/2,0,0]);
 const smd=[],traces=[];for(let i=0;i<32;i++)smd.push([-19.3+(i%8)*.46,13.6+Math.floor(i/8)*.48,-8.18]);
 for(let i=0;i<38;i++)traces.push([-19.6+i*.43,15.2+(i%5)*.24,-8.22]);
 many(board,new T.BoxGeometry(.21,.3,.18),m.chip,smd);
 many(board,new T.BoxGeometry(.025,1.15,.016),m.copper,traces);
 for(let i=0;i<8;i++){box(board,-17.9+i*.68,39.6,-7.8,.51,1.2,.9,m.chip,.04)}
 box(board,-19.5,35,-7.7,1.6,7.3,1.2,m.al,.15);
 for(const y of [32.6,34.4,36.3,38.2]){box(board,-21.45,y,-7.55,1.15,1.08,1.9,m.al,.07);box(board,-22.05,y,-7.55,.08,.58,1.35,m.black,.025)}
 box(board,3.1,33,-7.75,.65,5,1.1,m.dark,.07);
 for(let i=0;i<10;i++)box(board,3.15,30.9+i*.45,-7.14,.42,.18,.1,m.copper);
 plate(board,-15,14.4,-8.11,7,1.6,'ATX / JARVIS');
 const cpu=group('cpu',chassis);box(cpu,-10.5,33.5,-8.0,4.7,4.7,.55,m.dark,.12);box(cpu,-10.5,33.5,-7.63,3.9,3.9,.34,m.al,.12);plate(cpu,-10.5,33.5,-7.445,3.25,.78,'CPU');
 const cooler=group('cooler',chassis);
 box(cooler,-10.5,33.5,-6.9,4.1,4.1,.5,m.al,.15);
 for(let i=0;i<4;i++){const z=-6.5+i*1.7;line(cooler,[[-12.2,31.9,-6.7],[-13.6,31.7,z],[-14,33.5,z],[-13.2,36.1,z]],.16,m.copper)}
 const fin=[];for(let i=0;i<23;i++)fin.push([-14.7+i*.36,33.5,-3.3]);
 many(cooler,new T.BoxGeometry(.19,9.6,8.9),m.al,fin);
 function fan(g,x,y,z,r,axis,depth=.7){
  const mount=new T.Group();mount.position.set(x,y,z);if(axis==='x')mount.rotation.y=Math.PI/2;if(axis==='down')mount.rotation.x=Math.PI/2;g.add(mount);
  const ring=mesh(mount,new T.TorusGeometry(r*.93,r*.065,8,48),m.dark);ring.position.z=.04;
  const rear=mesh(mount,new T.TorusGeometry(r*.93,r*.048,8,48),m.edge);rear.position.z=-depth*.5;
  for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5]){const support=box(mount,Math.cos(a)*r*.58,Math.sin(a)*r*.58,-depth*.38,r*.74,r*.1,depth*.4,m.dark,.05);support.rotation.z=a;}
  const rotor=new T.Group();mount.add(rotor);
  const s=new T.Shape();s.moveTo(r*.17,-r*.09);s.quadraticCurveTo(r*.57,-r*.38,r*.89,-r*.18);s.quadraticCurveTo(r*.94,r*.16,r*.56,r*.25);s.quadraticCurveTo(r*.35,r*.18,r*.16,r*.12);s.closePath();
  const blade=new T.ExtrudeGeometry(s,{depth:depth*.17,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.035,bevelThickness:.025,curveSegments:8});
  for(let i=0;i<9;i++){const a=mesh(rotor,blade,m.blade);a.rotation.z=i*Math.PI*2/9;a.position.z=-depth*.08}
  cylinder(rotor,0,0,.09,r*.23,depth*.7,m.dark,'z',24);cylinder(rotor,0,0,.3,r*.14,.12,m.edge,'z',24);
  for(const a of [Math.PI/4,3*Math.PI/4,5*Math.PI/4,7*Math.PI/4])cylinder(mount,Math.cos(a)*r*.93,Math.sin(a)*r*.93,.04,.16,.13,m.al,'z',12);
  return rotor;
 }
 fan(cooler,-6.15,33.5,-3.3,4.65,'x',.9);
 const ram=group('ram',chassis);
 for(const x of C.ram.slots){box(ram,x,34.5,-7.95,.49,13.65,.64,m.dark,.04);box(ram,x,27.7,-7.7,.53,.42,1.06,m.al,.04);box(ram,x,41.3,-7.7,.53,.42,1.06,m.al,.04);box(ram,x,34.5,-7.60,.14,12.5,.08,m.black)}
 const dimm=new T.Group();ram.add(dimm);
 box(dimm,0,C.ram.y,C.ram.z,.19,C.ram.h,C.ram.d,m.board,.02);
 box(dimm,0,C.ram.y,-6.35,.32,13.1,2.5,m.steel,.06);box(dimm,0,C.ram.y,-5.1,.35,12.5,.25,m.teal,.06);
 for(let i=0;i<18;i++)box(dimm,0,28.7+i*.68,-8.10,.23,.35,.14,m.copper);
 const slot=group('slot',chassis),sl=C.slot;box(slot,sl.x,sl.y,sl.z,sl.w,sl.h,sl.d,m.dark,.04);
 box(slot,sl.x,sl.y+.14,sl.z,sl.w-.3,.045,.30,m.black);
 box(slot,sl.x+sl.w/2+.24,sl.y+.15,sl.z,.52,.45,.95,m.teal,.06);
 const gpu=group('gpu',chassis),g=C.gpu;
 box(gpu,g.x,g.y+g.h/2-.16,g.z,g.w,.32,g.d,m.board,.04);
 box(gpu,g.x,g.y+g.h/2+.08,g.z,g.w-.7,.15,g.d-.65,m.steel,.08);
 const sink=[];for(let i=0;i<50;i++)sink.push([-19.9+i*.54,20.45,-1.95]);
 many(gpu,new T.BoxGeometry(.24,2.8,10.4),m.al,sink);
 for(let i=0;i<3;i++){const x=-16.25+i*9.18;fan(gpu,x,18.05,-2.1,4.05,'down',.65);}
 for(const z of [-7.15,2.85])box(gpu,g.x,18.8,z,g.w,1.35,.6,m.dark,.1);
 box(gpu,-21.48,20.5,-2.3,.55,5.25,11.55,m.al,.07);
 for(const y of [19.25,20.7,22.1]){box(gpu,-21.8,y,-3.3,.14,.72,1.7,m.black,.05);box(gpu,-21.9,y,-3.3,.07,.45,1.25,m.edge,.025)}
 box(gpu,3.8,22.2,3.15,2.2,1.55,1.2,m.black,.07);
 for(let i=0;i<4;i++)for(let j=0;j<2;j++)box(gpu,3.15+i*.43,21.9+j*.63,3.78,.26,.26,.1,m.edge);
 plate(gpu,-8,19.5,3.19,14,1.7,'JARVIS / GPU');
 const psu=group('psu',chassis),p=C.psu;box(psu,p.x,p.y,p.z,p.w,p.h,p.d,m.dark,.2);
 box(psu,-21.96,5,0,.14,7.7,14.4,m.edge,.1);
 box(psu,-22.07,6,-3.5,.12,3,4,m.black,.15);box(psu,-22.1,5.6,-3.5,.10,1.8,2.8,m.edge,.1);
 box(psu,-22.07,5.6,2.6,.12,1.8,1.7,m.black,.07);
 for(let i=0;i<9;i++)box(psu,-13.9,1.0,-5.5+i*1.3,11,.08,.42,m.edge,.035);
 for(let i=0;i<3;i++)box(psu,-5.83,4.1+i*1.6,1,.12,.95,6.6,m.edge,.04);
 plate(psu,p.x,5,7.58,10,2.5,'ATX / PSU');
 const storage=group('storage',chassis);box(storage,-9,25.8,-7.98,8,2.2,.3,m.board,.04);
 box(storage,-9.4,25.8,-7.73,6.7,1.9,.2,m.edge,.07);cylinder(storage,-12.7,25.8,-7.56,.23,.12,m.al,'z',16);plate(storage,-9.1,25.8,-7.61,4,.9,'M.2 NVMe');
 const fans=group('fans',chassis);
 for(const y of [15.8,27.8,39.8])fan(fans,20.7,y,0,5.2,'x',1.25);
 fan(fans,-20.65,37.8,0,5.2,'x',1.25);
 const arrows=new T.Group();fans.add(arrows);
 const frontArrows=[];for(const y of [16,28,40]){const a=new T.ArrowHelper(new T.Vector3(-1,0,0),new T.Vector3(18,y,0),5,0x55d7df,1.4,.8);arrows.add(a);frontArrows.push(a)}
 const rearArrow=new T.ArrowHelper(new T.Vector3(-1,0,0),new T.Vector3(-17,37.8,0),5,0x55d7df,1.4,.8);arrows.add(rearArrow);arrows.visible=false;
 const power=group('power',chassis);
 for(let i=0;i<6;i++)line(power,[[-5.7,6,1+i*.24],[7,6,4+i*.12],[10,10.8,5],[11,19,4.7],[5.3,23.1,3.8+i*.10],[3.8,22.2,3.76+i*.06]],.12,i===0?m.signal:m.wire);
 for(let i=0;i<4;i++)line(power,[[-5.7,6,-2-i*.19],[8,6,-7],[12,11,-7.5],[6,33,-7.35],[3.55,33,-7.05+i*.13]],.13,m.wire);
 const monitor=group('monitor',scene),mo=C.monitor;
 box(monitor,mo.x,mo.y,mo.z,mo.w,mo.h,mo.d,m.dark,.35);
 box(monitor,mo.x,mo.y-13.8,mo.z-1.6,12,8,2.4,m.steel,.3);
 box(monitor,mo.x,10,mo.z-1.6,4.2,16,3.7,m.edge,.3);
 box(monitor,mo.x,.62,mo.z+1,19,1.24,16,m.steel,.42);
 box(monitor,mo.x,mo.y,mo.z+.92,mo.w-1.6,mo.h-1.7,.055,m.black,.08);
 const screenCanvas=document.createElement('canvas');screenCanvas.width=1024;screenCanvas.height=576;const sx=screenCanvas.getContext('2d');const screenTex=new T.CanvasTexture(screenCanvas);screenTex.colorSpace=T.SRGBColorSpace;
 const screen=mesh(monitor,new T.PlaneGeometry(mo.w-2.0,mo.h-2.1),new T.MeshBasicMaterial({map:screenTex}),mo.x,mo.y,mo.z+.96);screen.castShadow=false;screen.receiveShadow=false;
 function screenState(signal){const grad=sx.createLinearGradient(0,0,1024,576);grad.addColorStop(0,signal?'#12373f':'#0c1219');grad.addColorStop(1,signal?'#0c1826':'#111820');sx.fillStyle=grad;sx.fillRect(0,0,1024,576);sx.textAlign='center';sx.fillStyle=signal?'#c2fff3':'#9eacb4';sx.font='bold 52px system-ui';sx.fillText(signal?'JARVIS / SIGNAL OK':'NO SIGNAL',512,286);sx.font='28px system-ui';sx.fillText(signal?'REFERENCE SYSTEM':'DISPLAYPORT',512,340);screenTex.needsUpdate=true}
 const display=group('display',scene);
 const cables={};for(const [id,y,z] of [['board',36.3,-7.55],['gpu',20.7,-3.3]]){const g=new T.Group();display.add(g);line(g,[[mo.x,mo.y-14,mo.z-2.4],[mo.x,2,-16],[mo.x-5,1.0,-22],[-47.7,1.0,-22],[-50.3,3,z],[-49.2,y,z],[-46.2,y,z]],.20,m.signal);box(g,-46.4,y,z,1.2,.7,1.15,m.dark,.08);cables[id]=g;}
 let solved=false,scenario='video',selected='case',exploded=false,closed=false,dirty=false,disposed=false;
 const bounds=new T.Box3(),outline=new T.Box3Helper(bounds,0x83f7e6);outline.visible=false;scene.add(outline);
 function updateOutline(){const p=parts.get(selected);outline.visible=!!p&&p.visible;if(p&&p.visible){scene.updateMatrixWorld(true);bounds.setFromObject(p,true);if(bounds.isEmpty())outline.visible=false}}
 function draw(){dirty=false;if(disposed)return;updateOutline();renderer.render(scene,camera)}
 function request(){if(!dirty&&!disposed){dirty=true;requestAnimationFrame(draw)}}
 controls.addEventListener('change',request);
 const ray=new T.Raycaster(),ndc=new T.Vector2();let down=null,multi=false;const pointers=new Set();
 canvas.addEventListener('pointerdown',e=>{pointers.add(e.pointerId);if(pointers.size===1){down=[e.clientX,e.clientY];multi=false}else multi=true});
 canvas.addEventListener('pointercancel',e=>{pointers.delete(e.pointerId);down=null;multi=true});
 canvas.addEventListener('pointerup',e=>{pointers.delete(e.pointerId);const d=down;down=null;if(!d||multi||Math.hypot(e.clientX-d[0],e.clientY-d[1])>7)return;const r=canvas.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(ndc,camera);
  const hits=ray.intersectObjects([...parts.values()].filter(g=>g.visible),true);for(const h of hits){let o=h.object,visible=true,id=null;while(o){if(!o.visible){visible=false;break}if(o.userData.part)id=o.userData.part;o=o.parent}if(visible&&id){onSelect(id);break}}});
 function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();request()}
 const observer=new ResizeObserver(resize);observer.observe(canvas);
 function quality(mode){const high=mode==='high'||(mode==='auto'&&canvas.clientWidth>=700);renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,high?1.5:1));renderer.shadowMap.enabled=high;const size=high?2048:512;if(key.shadow.map&&key.shadow.mapSize.x!==size){key.shadow.map.dispose();key.shadow.map=null;}key.shadow.mapSize.set(size,size);key.castShadow=high;resize();request()}
 function setScenario(id,success){scenario=id;solved=success;const wrongVideo=id==='video'&&!success;cables.board.visible=wrongVideo;cables.gpu.visible=!wrongVideo;screenState(!wrongVideo&&!(id==='ram'&&!success));dimm.position.x=C.ram.slots[id==='ram'&&!success?0:1];arrows.visible=id==='air';for(const a of frontArrows){a.setDirection(new T.Vector3(id==='air'&&!success?1:-1,0,0));a.setColor(id==='air'&&!success?0xf39b57:0x55d7df)}request()}
 function setExploded(value){exploded=value;const offsets={board:7,cpu:12,cooler:24,ram:18,slot:7,gpu:35,psu:15,storage:11};for(const [id,p] of parts)p.position.z=homeZ.get(id)+(value?(offsets[id]||0):0);power.visible=!value;display.visible=!value;panel.visible=closed&&!value;request()}
 function setPanel(value){closed=value;panel.visible=value&&!exploded;request()}
 function focus(id){const p=parts.get(id);if(!p||!p.visible)return;scene.updateMatrixWorld(true);const b=new T.Box3().setFromObject(p,true),c=b.getCenter(new T.Vector3()),s=b.getSize(new T.Vector3());const dir=camera.position.clone().sub(controls.target).normalize();camera.position.copy(c).addScaledVector(dir,Math.max(16,Math.max(s.x,s.y,s.z)*2.1));controls.target.copy(c);controls.update();request()}
 function orbit(theta){const v=camera.position.clone().sub(controls.target);v.applyAxisAngle(new T.Vector3(0,1,0),theta);camera.position.copy(controls.target).add(v);controls.update();request()}
 function zoom(factor){const v=camera.position.clone().sub(controls.target);v.setLength(T.MathUtils.clamp(v.length()*factor,controls.minDistance,controls.maxDistance));camera.position.copy(controls.target).add(v);controls.update();request()}
 function reset(){camera.position.copy(initialPos);controls.target.copy(initialTarget);controls.update();request()}
 quality('auto');setScenario('video',false);selected=null;request();
 return {select(id){selected=id;request()},focus,quality,setScenario,setExploded,setPanel,orbit,zoom,reset,metrics(){return {triangles:renderer.info.render.triangles,calls:renderer.info.render.calls}},dispose(){disposed=true;observer.disconnect();controls.dispose();renderer.dispose();env.dispose()}};
}
