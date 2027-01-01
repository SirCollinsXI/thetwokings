/* Hand-placed trail features. Distances use the same 4500 px scroll as
   coast.js, measured from the feet of the mount, not the edge of the view.
   All contacts and weather fronts are deterministic by distance. The
   supplied clock animates foliage, creatures, mist and individual rain drops. */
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
  const ridge=[
    [412,120,'jump',1], [790,66,'root',-1], [1220,130,'jump',-1],
    [1725,62,'plank',-1], [2125,120,'jump',1], [2475,65,'plank',1], [2825,112,'jump',-1],
    [3270,66,'root',1], [3550,125,'jump',1], [4230,124,'jump',-1]
  ];
  const paths=route=>route==='ridge'?ridge:trail;
  const sites={coast:[962,2200,3570],ridge:[980,1935,3870]};
  const clamp=x=>max(0,min(1,x));
  const ease=x=>clamp(x)**2*(3-2*clamp(x));
  const wrap=(v,m)=>v-m*Math.floor(v/m);
  const pulse=(s,x,d)=>abs(s-x)<d?bump((s-x)/d):0;
  const bump=u=>.5+.5*cos(PI*u);
  const height=u=>19*bump(u);
  function front(s,route){
    const high=route==='ridge';
    const rain=high?max(.66*pulse(s,850,590),pulse(s,2380,1060)):
      max(.36*pulse(s,1230,545),pulse(s,2260,810));
    const fog=high?max(.56*pulse(s,1350,620),pulse(s,3340,900)):
      max(.35*pulse(s,1770,475),.83*pulse(s,3260,710));
    const gust=rain*(.105*sin(s*.011)+.052*sin(s*.023));
    return {rain,fog,gust};
  }
  function sample(progress,route='coast',mount='triceratops'){
    const s=distance(progress),high=route==='ridge';
    const {rain,fog,gust}=front(s,route);
    const site=sites[high?'ridge':'coast'][min(2,Math.floor(s/1500))];
    const instinct=pulse(s,site,mount==='raptor'?148:120);
    const t={lift:0,air:0,pitch:0,force:0,speed:high?1.12:1,event:'',eventId:0,
      next:4500,nextEvent:'',rain,gust,fog,instinct};
    // Announce the same leading edge used by contact physics. Mud and
    // hills require no deliberate rebound, so they never mask the next cue.
    for(const [x,r,kind,direction] of paths(route)){
      if(x+r<=s)continue;
      if(kind!=='mud'&&kind!=='slope'){
        t.next=max(0,x-r-s);t.nextEvent=kind;
      }
      if(s<=x-r){
        if(t.nextEvent)break;
        continue;
      }
      t.eventId=x;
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
        t.lift=(high?48:41)*arc;
        t.air=arc;
        t.pitch=.088*sin(PI*u);
        t.force=direction*(high ? .26 : .21)*sin(PI*u);
      }
      if(t.nextEvent)break;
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
  // The ridge follows a mossy fallen tree over the old pier. Its end
  // grain, bark and distant tree ferns move at separate parallax speeds.
  function timber(c){
    poly(c,'#472e30',-68,-1,-64,-27,-46,-40,-10,-36,4,-47,9,-44,3,-32,41,-30,55,-35,68,-22,65,-4,40,6,-47,7);
    poly(c,'#974d2e',-56,-4,-57,-25,-46,-36,37,-28,49,-2,34,2,-33,3);
    poly(c,'#df8642',-56,-25,-47,-36,43,-28,42,-20,-7,-26,4,-22,-26,-21);
    poly(c,'#68382c',-51,-4,-13,-10,19,-9,41,-12,43,2,-26,4);
    poly(c,'#d07439',-50,-12,-32,-17,-1,-13,-15,-11,-27,-14);
    poly(c,'#7eb538',-66,-25,-60,-36,-44,-43,-24,-42,-16,-36,-21,-32,-32,-34,-47,-29,-51,-20,-55,-26);
    poly(c,'#cbdf50',-60,-36,-44,-43,-24,-42,-18,-38,-41,-39);
    dot(c,'#472e30',48,-14,22);dot(c,'#f4af53',48,-14,18);
    dot(c,'#ad5931',48,-14,12);dot(c,'#ffcb71',48,-14,9);
    dot(c,'#a85632',47,-13,4);
    poly(c,'#743431',63,-26,51,-17,60,-21);
    poly(c,'#fff1a7',35,-23,41,-30,54,-30,43,-27);
  }
  function ridgePath(c,s,time){
    c.save();
    // Hanging vines frame the fast route without hiding a landing.
    for(let i=0;i<5;i++){
      const x=wrap(215*i-s*.58,1075)-80;
      const len=i%2?70:108;
      c.save();c.translate(x,0);c.rotate(.04*sin(time*2+i));
      poly(c,'#155653',-7,-3,-5,len*.6,3,len,1,len*.66,-1,-3);
      for(let j=0;j<4;j++){
        const a=j%2?1:-1,y=(j+1)*len/5;
        poly(c,'#14695b',-1,y,18*a,y-4,29*a,y+14,21*a,y+9,16*a,y+16,6*a,y+11);
        poly(c,'#50a958',-1,y,18*a,y-4,29*a,y+14,20*a,y+5);
      }
      poly(c,'#114b47',-129,-14,111,-11,106,5,80,24,50,17,48,30,27,19,6,36,-22,25,-49,33,-75,18,-99,26,-129,12);
      poly(c,'#207760',-93,-7,50,-1,37,8,7,5,-11,22,-34,11,-53,18);
      c.restore();
    }
    // A continuous chestnut bark ledge. Rope bands visibly tie it down.
    poly(c,'#583637',0,330,720,330,720,390,0,390);
    poly(c,'#985033',0,350,720,350,720,375,0,375);
    poly(c,'#d0793e',0,331,720,331,720,361,0,361);
    poly(c,'#efa64b',0,331,720,331,720,350,0,350);
    const start=Math.floor((s-305)/126);
    for(let j=start-1;j<start+7;j++){
      const x=305+j*126-s;
      c.save();c.translate(x,350);
      poly(c,'#ffe184',-3,-14,67,-16,116,-12,68,-12,41,-8,15,-9);
      poly(c,'#f6c956',22,-4,78,-7,111,-3,89,-1);
      poly(c,'#bc6133',-1,4,50,8,107,4,82,11,54,10,26,13);
      poly(c,'#623b32',11,17,62,20,106,11,98,19,61,24,37,20,20,22);
      poly(c,'#492831',1,27,32,31,76,26,129,29,111,39,39,40);
      poly(c,'#285f3e',0,-16,10,-29,26,-30,36,-38,55,-35,65,-27,76,-32,103,-22,126,-26,127,-15,80,-13,65,-17,39,-12);
      poly(c,'#80bf42',-2,-17,12,-24,29,-26,40,-33,57,-29,63,-21,81,-26,101,-19,126,-22,127,-15,88,-16,70,-13,54,-18,22,-14);
      poly(c,'#c4de51',5,-20,32,-24,37,-30,51,-27,38,-27,34,-21,18,-20);
      if(j%2===0){
        poly(c,'#3e2f30',-14,-13,-9,13,-16,43,11,43,16,8,13,-15,3,-10);
        for(let i=0;i<2;i++){
          const a=-10+i*12;
          poly(c,'#d29558',a,-13,a+7,-14,a+9,9,a+5,41,a-3,41,a+2,9);
          poly(c,'#fae09c',a,-13,a+4,-13,a+5,12,a+2,9);
        }
      } else {
        poly(c,'#114b47',42,36,72,29,97,32,113,41,98,40,92,60,85,40,68,45,57,60,56,41);
        poly(c,'#419359',51,35,73,28,92,36,68,34,56,43);
      }
      c.restore();
    }
    c.restore();
  }

  function fern(c,time){
    for(let j=-2;j<=2;j++){
      c.save();c.rotate(j*.68+.075*sin(time*3+j));c.scale(1,1-abs(j)*.12);
      poly(c,'#154735',-6,0,-10,-25,-7,-21,-9,-41,1,-61,9,-42,7,-28,10,-30,6,-10,3,-2);
      poly(c,'#6daf39',-2,0,-7,-28,-2,-23,-7,-40,1,-58,7,-42,3,-31,7,-36,5,-17);
      poly(c,'#ceeb52',0,-6,1,-51,4,-41,1,-27);
      c.restore();
    }
    for(let i=0;i<4;i++){const x=i*7-12,y=-11-5*(i%2);dot(c,'#6a362d',x,y,6);dot(c,'#fe7038',x,y-2,4.7);}
  }
  function lizard(c,time){
    const kick=sin(time*19);
    const tail=sin(time*8)*5;
    poly(c,'#164346',-19,-7,-47,-2,-59,-11+tail,-42,-8,-20,-17);
    poly(c,'#69cc60',-19,-10,-45,-5,-54,-9+tail,-42,-7,-20,-15);
    for(let i=-1;i<=1;i+=2){
      const x=i*12;
      poly(c,'#19443f',x-3,-9,x+5,-9,x+kick*6,-1,x+kick*6+9,1,x+kick*6,4,x+kick*6-7,1);
    }
    poly(c,'#174649',-27,-9,-23,-18,-15,-18,-10,-25,-6,-20,1,-25,6,-19,14,-27,26,-29,38,-19,36,-10,21,-9,7,-5,-15,-5);
    poly(c,'#62ca52',-21,-11,-17,-16,2,-17,13,-16,17,-24,26,-25,35,-18,32,-13,13,-12,8,-9,-14,-8);
    poly(c,'#e2ed54',-13,-15,2,-17,11,-12,5,-12);
    dot(c,'#0e4042',23,-22,6);dot(c,'#fff896',23,-22,4);dot(c,'#123437',24,-22,2.4);
    if(kick>.2)poly(c,'#df4142',35,-14,47,-16,55,-15,49,-14,54,-11,46,-13,35,-12);
  }
  function bird(c,time){
    const flap=sin(time*10);
    poly(c,'#263448',-14,-4,4,-22-13*flap,33,-19-13*flap,9,-9-11*flap,7,-2);
    poly(c,'#e3eaed',-8,-4,5,-19-13*flap,24,-18-13*flap,9,-10-11*flap,4,-4);
    poly(c,'#253547',-39,-8,-22,-6,5,-10,10,-19,22,-18,26,-10,39,-4,25,-2,14,7,-6,8,-27,0,-39,0);
    poly(c,'#fff7dd',-31,-5,-17,-4,9,-7,13,-16,21,-15,24,-4,12,4,-3,5,-21,-1);
    dot(c,'#243643',18,-10,2.8);
    poly(c,'#ffa73a',24,-8,36,-5,24,-4);
    poly(c,'#273748',8,-3,-18,-24-26*flap,-53,-23-29*flap,-37,-16-25*flap,-17,-11-22*flap,-5,1);
    poly(c,'#cde4e4',4,-4,-20,-21-26*flap,-40,-21-28*flap,-20,-14-24*flap,-8,-1);
  }
  function encounter(c,s,route,mount,time){
    for(const x of sites[route==='ridge'?'ridge':'coast']){
      const delta=s-x;
      if(delta< -295||delta>585)continue;
      c.save();
      const escape=ease((delta+82)/302);
      const base=route==='ridge'?326:332;
      if(mount==='raptor'){
        c.translate(532-delta+435*escape+2.3*max(0,delta-200),base-3+2*sin(20*time)-36*sin(PI*escape));
        lizard(c,time);
      }else if(mount==='trex'){
        c.translate(525-delta+450*escape+2.3*max(0,delta-200),base-13-260*escape+5*sin(time*5));
        bird(c,time);
      }else{
        c.translate(494-delta,base);
        fern(c,time);
      }
      c.restore();
    }
  }
  function sky(c,s,route,time){
    const high=route==='ridge';
    const {rain,fog}=front(s,route);
    if(!high&&!rain&&!fog)return;
    c.save();
    // Only the background loses contrast. The saddle and obstacles stay
    // readable in mist. Lightning fades locally over a single forked bolt.
    if(high || rain){
      c.globalAlpha=.38*rain+(high ? .065 : 0);
      poly(c,'#082c52',0,0,720,0,720,440,0,440);
    }
    if(fog){
      c.globalAlpha=.42*fog;
      poly(c,'#ddfff7',0,0,720,0,720,334,0,334);
      c.globalAlpha=.4*fog;
      for(let j=0;j<7;j++){
        const x=wrap(217*j+time*24-s*.17,1130)-210,y=132+j%4*45;
        poly(c,'#f1fff8',x-170,y,x-45,y-12,x+16,y-9,x+98,y-23,x+225,y,x+161,y+3,x+88,y+11,x-38,y+7);
      }
    }
    if(rain>.001){
      const skyline=[],start=wrap(time*12-s*.085,186)-186;
      for(let j=0;j<5;j++){
        const x=start+j*186, y=54+7*sin((x+120)*.013+time*.4);
        skyline.push(x,y-7,x+14,y+3,x+43,y+8,x+71,y+7,x+89,y+2,
          x+104,y-10,x+108,y-4,x+128,y+1,x+151,y,x+170,y-7);
      }
      c.globalAlpha=.76*rain;
      poly(c,'#436883',start,-10,...skyline,start+930,47,start+930,-10);
      c.globalAlpha=.7*rain;
      c.save();c.translate(0,-14);
      poly(c,'#234666',start,-10,...skyline,start+930,47,start+930,-10);
      c.restore();
    }
    for(const [x,site,sign] of [[566,high?2090:2010,1],[147,high?2620:2520,-1]]){
      const glow=pulse(s,site,117);
      if(!glow)continue;
      c.save();c.translate(x,42);c.scale(sign,1);
      c.globalAlpha=.3*glow;
      poly(c,'#c7fdff',-6,0,16,0,-13,50,18,42,-5,89,6,92,-51,177,-13,97,-20,96,0,51,-24,57);
      c.globalAlpha=.95*glow;
      poly(c,'#fffae7',0,0,9,0,-14,51,13,44,-7,91,2,91,-47,171,-9,95,-13,95,5,50,-20,55);
      poly(c,'#d7fafd',-3,77,34,65,21,89,57,85,18,94,29,69,-4,81);
      c.restore();
    }
    c.restore();
  }
  function weather(c,progress,reduce,route='coast',mount='triceratops',clock=0){
    const s=distance(progress),{rain,gust,fog}=front(s,route);
    const t=reduce?0:clock;
    if(rain<=0&&fog<=0)return;
    c.save();
    if(rain>0){
      const slant=-.12+gust*2.7;
      // Each streak returns above the view when it leaves the bottom.
      c.globalAlpha=.56*rain;
      for(let j=0;j<68;j++){
        const y=wrap(j*87+t*(440+42*(j%5)),492)-40;
        const x=wrap(j*181+y*slant-s*.18,780)-28;
        const d=10+4*(j%4);
        poly(c,'#d4f1ff',x,y,x+1.6,y,x+d*slant,y+d);
      }
      if(!reduce){
        c.globalAlpha=.8*rain;
        for(let j=0;j<10;j++){
          const a=wrap(t*2.35+j*.21,1);
          const x=wrap(j*128-s,958)-116,y=341+j%4*6;
          if(a<.68){
            const dy=21*a*(1-a);
            dot(c,'#ebfaff',x+8*a,y-dy,2.1-a*2.4);
            dot(c,'#d3fff2',x-9*a,y-dy*1.3,1.8-2.2*a);
          }
        }
      }
      // Integrate the fronts spatially so leaves swing with each gust.
      const drift=rain*(-65*cos(s*.011)-15*cos(s*.023));
      for(let i=0;i<4;i++){
        c.save();c.globalAlpha=.87*rain;
        c.translate(wrap(247*i-s*.07+t*10+drift,866)-60,114+i*76+sin(2.4*t+i)*17);
        c.rotate(sin(t*4+i)*.75-.55);
        poly(c,'#448345',-11,4,0,-5,12,-2,4,5);
        poly(c,'#b4d34c',-11,4,0,-5,12,-2,0,0);
        c.restore();
      }
    }
    if(fog>0){
      c.globalAlpha=fog*.42;
      for(let j=0;j<4;j++){
        const x=wrap(331*j-s*.38+t*41,1180)-230,y=381+j%2*37;
        poly(c,'#c8fcf0',x-184,y,x+17,y-18,x+73,y-13,x+105,y-16,x+234,y+4,x+156,y+12,x+41,y+7,x-24,y+16);
      }
    }
    c.restore();
  }
  function draw(c,progress,reduce,route='coast',mount='triceratops',clock=0){
    const s=distance(progress),time=reduce?0:clock;
    sky(c,s,route,time);
    if(route==='ridge')ridgePath(c,s,time);
    encounter(c,s,route,mount,time);
    for(const [x,r,kind] of paths(route)){
      const d=s-x,delta=305-d;
      if(delta+r< -20 || delta-r>740)continue;
      c.save();c.translate(delta,350);
      if(kind==='root')root(c);
      if(kind==='mud')mud(c,r,d,reduce);
      if(kind==='plank')plank(c,d,false,reduce);
      if(kind==='slope')hill(c,r);
      if(kind==='jump'){
        if(route==='ridge')timber(c);
        else if(x>1500&&x<3000)plank(c,d,true,reduce);
        else rocks(c);
      }
      if(kind!=='mud'&&kind!=='slope'){
        // Two painted chevrons signal the take-off edge.
        for(const a of [-r-23,-r-6]){
          poly(c,'#7f462d',a,-17,a+10,-17,a+18,-8,a+10,1,a,1,a+8,-8);
          poly(c,'#fff4c2',a,-17,a+7,-17,a+15,-9,a+7,-1,a,-1,a+8,-9);
        }
      }
      c.restore();
    }
  }
  function dust(c,progress,reduce,route='coast'){
    if(reduce)return;
    const s=distance(progress);
    for(const [x,r,kind] of paths(route)){
      if(s<x-r||s>x+r+98||kind==='slope')continue;
      const wet=kind==='mud', wood=kind==='plank'||(route==='ridge'&&kind==='jump');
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
  const api={sample,draw,dust,weather};
  if(typeof window!=='undefined')window.Terrain=api;
  if(typeof module!=='undefined')module.exports=api;
})();
