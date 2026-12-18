/* Hand-placed trail features. Distances use the same 4500 px scroll as
   coast.js, measured from the feet of the mount, not the edge of the view.
   Playback, physics and particles use distance as their sole clock. */
(() => {
  'use strict';
  const {PI, sin, cos, abs, min, max}=Math;
  const distance=p=>4500*min(1,max(0,p||0));
  const trail=[
    // Centre, half width of contact, feature and initial push.
    [324,67,'root',-1], [700,130,'mud',1], [1340,114,'jump',1],
    [1925,64,'plank',1], [2425,116,'jump',-1], [2725,62,'plank',1],
    [3380,218,'slope',-1], [3800,67,'root',-1], [4050,112,'mud',1],
    [4320,110,'jump',-1]
  ];
  const bump=u=>.5+.5*cos(PI*u);
  const height=u=>19*bump(u);
  function sample(progress){
    const s=distance(progress);
    const t={lift:0,air:0,pitch:0,force:0,speed:1,event:''};
    for(const [x,r,kind,direction] of trail){
      if(abs(s-x)>=r)continue;
      const u=(s-x)/r,b=bump(u),arc=1-u*u;
      t.event=kind;
      if(kind==='root'){
        t.lift=14*b;
        t.force=.18*direction*b;
        t.pitch=.076*sin(PI*u);
      }else if(kind==='mud'){
        const sink=1-u**4;
        t.speed=1-.26*sink;
        t.lift=-sink*(6+2*sin(4*PI*u));
        t.force=sink*.12*sin(2*PI*u);
        t.pitch=.041*sink*cos(3*PI*u);
      }else if(kind==='plank'){
        t.lift=-11*b;
        t.force=.195*direction*b;
        t.pitch=-.087*sin(PI*u);
      }else if(kind==='slope'){
        t.lift=height(u);
        t.pitch=.092*sin(PI*u);
        t.speed=1+t.pitch;
        t.force=t.pitch*1.6;
      }else{
        t.lift=41*arc;
        t.air=arc;
        t.pitch=.088*sin(PI*u);
        t.force=direction*.21*sin(PI*u);
      }
      break;
    }
    return t;
  }
  function poly(c,color,...points){
    c.fillStyle=color;
    c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.closePath();c.fill();
  }
  function dot(c,color,x,y,r){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill();
  }
  function root(c){
    poly(c,'#ae663e',-68,3,-19,-6,57,-4,71,3,-20,7);
    poly(c,'#543936',-54,2,-33,-7,-24,-20,-7,-26,5,-21,19,-28,20,-21,11,-14,29,-5,57,1,25,3,7,-4,-1,-11,-18,-9,-30,-1);
    poly(c,'#c87337',-49,1,-29,-7,-22,-18,-6,-23,18,-6,45,0,22,-3,0,-13,-18,-11,-30,-3);
    poly(c,'#ffb758',-30,-6,-21,-19,-6,-23,7,-13,-9,-19,-21,-15);
    poly(c,'#3b743b',-11,-22,-22,-32,-11,-31,-8,-24,0,-35,7,-34,3,-27);
    poly(c,'#aad555',-11,-24,-21,-32,-11,-31,-7,-24,0,-35,7,-34);
    poly(c,'#99532f',-6,-15,-20,-2,-26,5,-16,3,-3,-12);
    poly(c,'#ffbc5f',-7,-14,-19,0,-24,3,-20,-4);
  }
  function mud(c,r,d,reduce){
    c.scale(r/130,1);
    poly(c,'#b8673a',-143,-7,-123,-17,-51,-25,18,-18,78,-22,141,-4,88,10,-16,6,-75,11);
    poly(c,'#623a33',-135,-7,-116,-14,-62,-22,23,-15,79,-19,126,-6,75,5,21,1,-79,8);
    poly(c,'#8e4d32',-123,-5,-54,-16,10,-9,73,-15,117,-5,61,3,34,-1,-79,7);
    // Flat reflections broken by the mount passing through the pool.
    for(let j=0;j<6;j++){
      const b=j*39-99,y=j%2?-4:-9;
      const ripple=reduce?0:max(0,1-abs(d-b)/82);
      const y2=y+3*ripple*sin((d-b)*.12);
      poly(c,'#efaa64',b-12,y2,b+6,y2-2,b+14,y2,b-2,y2+1);
    }
    for(const x of [-108,-79,58,98]){
      dot(c,'#552f2c',x,3,4);dot(c,'#9b6244',x+1,1,3);
    }
  }
  function board(c,x,y,angle){
    c.save();c.translate(x,y);c.rotate(angle);
    poly(c,'#4e3431',-24,-18,23,-19,24,12,-24,13);
    poly(c,'#ad5531',-22,1,22,-1,22,10,-21,11);
    poly(c,'#f59645',-22,-17,21,-17,21,1,-22,2);
    poly(c,'#ffca65',-22,-16,16,-16,18,-13,-22,-12);
    poly(c,'#8c452e',-20,-6,5,-9,-4,-5,18,-3,-8,-3);
    dot(c,'#343541',12,-11,3);
    dot(c,'#fff5b9',13,-12,1.3);
    c.restore();
  }
  function plank(c,d,broken,reduce){
    // Align to the 50 px planks of the original pier.
    poly(c,'#362f34',-25,-20,25,-20,25,15,-25,15);
    if(broken){
      poly(c,'#147789',-18,-20,21,-20,19,6,-17,6);
      poly(c,'#89e9cf',-17,-13,4,-16,17,-14,7,-12);
      poly(c,'#81412f',-25,-20,-5,-18,-17,-13,-7,-11,-22,-5,-17,4,-25,8);
      poly(c,'#d0894c',25,-19,8,-16,15,-10,5,-6,25,-4);
      poly(c,'#ffc554',25,-19,8,-16,22,-14);
      board(c,-51,-8,-.25);
      board(c,51,-6,.2);
    }else{
      const dip=reduce?0:bump(min(1,abs(d)/64));
      board(c,0,-7+18*dip,-.25+.49*dip);
      poly(c,'#fff0af',-17,-36,-12,-29,-22,-36,-27,-46);
      poly(c,'#fff0af',-7,-41,-3,-48,1,-50,-6,-34);
    }
  }
  function hill(c,r){
    // The top of the hill shares the exact profile sampled by the feet.
    const edge=[];
    for(let i=-16;i<=16;i++)edge.push(i*r/16,-height(i/16));
    function layer(color,h,depth){
      c.save();c.translate(0,h);poly(c,color,...edge,r,depth,-r,depth);c.restore();
    }
    layer('#4f823e',-26,41);
    layer('#9bd048',-23,36);
    layer('#deb05b',-19,25);
    layer('#ffe083',-15,16);
    for(let i=-3;i<=3;i++){
      const x=i*r/4,y=-height(i/4);
      poly(c,'#ffc259',x-11,y,x-5,y-4,x+10,y-2,x+18,y+1);
      poly(c,'#689332',x-12,y-19,x-20,y-29,x-9,y-24,x-5,y-34,x,y-19);
    }
  }
  function rocks(c){
    poly(c,'#54433b',-52,2,-39,-9,-24,-7,-16,-25,6,-28,26,-18,28,-9,40,-11,54,1);
    poly(c,'#718589',-25,0,-14,-23,5,-25,11,-14,4,-1);
    poly(c,'#465961',5,-25,24,-17,27,-4,4,-1,10,-14);
    poly(c,'#ddd89c',-21,-11,-14,-23,5,-25,0,-19,-12,-18);
    poly(c,'#909e85',-45,0,-38,-7,-18,-4,-13,0);
    poly(c,'#88a08a',25,-4,39,-9,47,-2);
  }
  function draw(c,progress,reduce){
    const s=distance(progress);
    for(const [x,r,kind] of trail){
      const d=s-x,delta=305-d;
      if(delta+r< -20 || delta-r>740)continue;
      c.save();c.translate(delta,350);
      if(kind==='root')root(c);
      if(kind==='mud')mud(c,r,d,reduce);
      if(kind==='plank')plank(c,d,false,reduce);
      if(kind==='slope')hill(c,r);
      if(kind==='jump'){
        if(x>1500&&x<3000)plank(c,d,true,reduce);
        else rocks(c);
        // Two painted chevrons signal the take-off edge.
        for(const a of [-r-23,-r-6]){
          poly(c,'#7f462d',a,-17,a+10,-17,a+18,-8,a+10,1,a,1,a+8,-8);
          poly(c,'#fff4c2',a,-17,a+7,-17,a+15,-9,a+7,-1,a,-1,a+8,-9);
        }
      }
      c.restore();
    }
  }
  function dust(c,progress,reduce){
    if(reduce)return;
    const s=distance(progress);
    for(const [x,r,kind] of trail){
      if(s<x-r||s>x+r+98||kind==='slope')continue;
      const wet=kind==='mud', wood=kind==='plank';
      // Bursts are bound to contact points along the trail. Ejected
      // material drifts backwards and follows a short ballistic arc.
      const emissions=wet?6:1;
      for(let j=0;j<emissions;j++){
        const point=wet?x-r+j*2*r/emissions:kind==='jump'?x+r:x;
        const age=(s-point)/(wet?94:73);
        if(age<0||age>=1)continue;
        for(let i=0;i<8;i++){
          const side=i%3===0?1:-1;
          const dx=side*(21+9*i)*(age+.2);
          const px=305+point-s+dx;
          const py=351+(i%3)*3-age*(1-age)*(wet?209:138)*(1-((i*3+j)%7)/11);
          const size=(1-age)*(i%3+4)*(wet?1.55:1.04);
          if(wood){
            poly(c,'#ce7634',px-size,py,px,py-2*size,px+size,py+size);
          }else{
            dot(c,wet?'#834329':'#ffe3a2',px,py,size);
            dot(c,wet?'#d2894c':'#fff6ca',px+size*.2,py-size*.35,size*.5);
          }
        }
      }
    }
  }
  const api={sample,draw,dust};
  if(typeof window!=='undefined')window.Terrain=api;
  if(typeof module!=='undefined')module.exports=api;
})();
