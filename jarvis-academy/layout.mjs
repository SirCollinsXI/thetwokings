// Reference configuration only. All dimensions in centimetres, X toward front, Y up, Z toward service side.
export const C=Object.freeze({
 case:{cx:-24,w:45,h:46,d:22},
 board:{x:-8.6,y:26.65,z:-8.35,w:24.4,h:30.5,d:.18},
 gpu:{x:-6.9,y:20.55,z:-2.15,w:27.8,h:4.9,d:11.3},
 slot:{x:-13.65,y:23.1,z:-7.9,w:10.7,h:.24,d:.8},
 psu:{x:-12.5,y:5,z:0,w:16,h:8.6,d:15},
 monitor:{x:38,y:26,z:-8,w:60,h:34,d:1.8},
 ram:{slots:[-1.6,-.65,.3,1.25],y:34.5,z:-6.7,w:.32,h:13.3,d:3},
 clearance:30,
});
export const limits=(p,offset=0)=>({x:[p.x+offset-p.w/2,p.x+offset+p.w/2],y:[p.y-p.h/2,p.y+p.h/2],z:[p.z-p.d/2,p.z+p.d/2]});
export const overlap=(a,b)=>['x','y','z'].every(k=>a[k][0]<b[k][1]&&b[k][0]<a[k][1]);
export const caseBounds={x:[C.case.cx-C.case.w/2,C.case.cx+C.case.w/2],y:[0,C.case.h],z:[-C.case.d/2,C.case.d/2]};
export function validateLayout(){
 const errors=[];
 const contains=(a,b)=>['x','y','z'].every(k=>b[k][0]>=a[k][0]&&b[k][1]<=a[k][1]);
 for(const id of ['board','gpu','psu','slot'])if(!contains(caseBounds,limits(C[id],C.case.cx)))errors.push(id+' outside enclosure');
 if(overlap(caseBounds,limits(C.monitor)))errors.push('monitor intersects enclosure');
 if(overlap(limits(C.gpu),limits(C.psu)))errors.push('GPU intersects PSU');
 if(C.gpu.w>C.clearance)errors.push('GPU exceeds specified clearance');
 if(Math.abs(limits(C.gpu).y[1]-C.slot.y)>.2)errors.push('GPU not at PCIe insertion plane');
 if(C.board.w!==24.4||C.board.h!==30.5)errors.push('reference board is not ATX size');
 return errors;
}
