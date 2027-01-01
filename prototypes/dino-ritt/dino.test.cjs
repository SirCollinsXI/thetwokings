'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs');
const vm=require('node:vm');
const api={};
vm.runInNewContext(fs.readFileSync(__dirname+'/dino.js','utf8'),{window:api});
const kinds=['triceratops','raptor','trex'];

// Trace the actual path transforms without requiring a native canvas on CI.
// The coloured torso and saddle are drawn from their respective pivots.
function trace(kind,pose,phase=1,reduce=false){
  const stack=[],parts=new Map();
  let mat=[1,0,0,1,0,0];
  const finite=(...n)=>{if(!n.every(Number.isFinite))assert.fail('nonfinite path');};
  const ctx={
    save(){stack.push(mat.slice());},restore(){mat=stack.pop();assert(mat);},
    translate(x,y){finite(x,y);mat[4]+=x*mat[0]+y*mat[2];mat[5]+=x*mat[1]+y*mat[3];},
    rotate(r){
      finite(r);
      const [a,b,c,d,x,y]=mat,s=Math.sin(r),k=Math.cos(r);
      mat=[a*k+c*s,b*k+d*s,c*k-a*s,d*k-b*s,x,y];
    },
    scale(x,y){finite(x,y);mat[0]*=x;mat[1]*=x;mat[2]*=y;mat[3]*=y;},
    beginPath(){},closePath(){},arc:finite,moveTo:finite,lineTo:finite,quadraticCurveTo:finite,
    stroke(){finite(this.lineWidth);},
    fill(){if(!parts.has(this.fillStyle))parts.set(this.fillStyle,mat.slice());}
  };
  api.drawDino(ctx,kind,phase,.35,0,.2,reduce,pose);
  assert.equal(stack.length,0);
  const hip=parts.get('#ffbd43'),seat=parts.get('#af362b');
  assert(seat);
  const offset=hip&&[(hip[4]-seat[4])*1.27,(seat[5]-hip[5]-5)*1.27];
  return {parts,seat,hip,offset};
}

test('Dino · flight is detached in world units, suspension takes up the landing',()=>{
  for(const kind of kinds){
    const calm=trace(kind,{}),up=trace(kind,{stand:1}),land=trace(kind,{squeeze:1});
    assert(up.offset[1]>14 && land.offset[1]<0);
    assert(up.hip[5]<calm.hip[5] && land.hip[5]>calm.hip[5]);
    for(const x of [-110,0,110])for(const y of [0,20,95])for(const reduced of [true,false]){
      const {offset}=trace(kind,{flight:{x,y,v:210},body:-.8,instinct:.72,stand:.5},.22,reduced);
      assert(Math.abs(offset[0]-x)<.00001 && Math.abs(offset[1]-y)<.00001);
    }
    assert(!trace(kind,{out:1}).hip);
  }
});
test('Dino · coats, kit, blink and animal reactions survive animated poses',()=>{
  for(const kind of kinds){
    const normal=trace(kind,{clock:.1});
    const damaged=trace(kind,{lost:true,dirty:true,loose:1});
    assert(normal.parts.has('#88432b')&&!damaged.parts.has('#88432b'));
    assert(damaged.parts.has('#965638'));
    const colours=[0,1,2].map(pattern=>[...trace(kind,{pattern}).parts.keys()].join(' '));
    assert.equal(new Set(colours).size,3);
    const eye=p=>p.parts.get('#ffd44b');
    const closed=eye(trace(kind,{clock:.94})),open=eye(normal);
    assert(Math.abs(closed[3])<.1&&Math.abs(open[3])>.8);
    assert.notDeepEqual(eye(trace(kind,{instinct:1,clock:.1})),open);
    const m=api.RiderMotion.make();
    for(let i=0;i<60;i++){
      const a=i/5,pose={motion:m,clock:i/30,slip:i/60,side:i%2?1:-1,assist:.8,
        air:.45,instinct:Math.abs(Math.sin(a)),body:Math.cos(a),pattern:i%3,loose:.9};
      api.RiderMotion.step(m,1/30,a,Math.sin(a),.8,pose);
      trace(kind,pose,a);
    }
  }
});
