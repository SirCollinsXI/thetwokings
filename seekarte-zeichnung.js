(() => {
  'use strict';
  const canvas = document.getElementById('chart');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const islands = [
    [.14,.53,.105,.23,1], [.49,.25,.135,.17,3], [.49,.75,.14,.18,4],
    [.85,.51,.10,.245,2], [.72,.11,.031,.045,2], [.29,.88,.042,.053,1],
    [.66,.93,.025,.044,4], [.04,.17,.038,.057,3], [.78,.81,.024,.044,3]
  ];
  function coast(x, y, rx, ry, seed, scale, dy) {
    ctx.beginPath();
    for (let i=0; i<=112; i++) {
      const a=i/112*Math.PI*2;
      const shape=1+.14*Math.sin(3*a+seed)+.10*Math.cos(5*a-seed)+.055*Math.cos(9*a+seed);
      const px=x+Math.cos(a)*rx*scale*shape;
      const py=y+dy+Math.sin(a)*ry*scale*shape;
      if (i===0) ctx.moveTo(px,py); else ctx.lineTo(px,py);
    }
    ctx.closePath();
  }
  function draw() {
    const {width:w, height:h} = canvas.getBoundingClientRect();
    if (!w || !h) return;
    const dpr=Math.min(window.devicePixelRatio || 1, 2);
    canvas.width=Math.round(w*dpr); canvas.height=Math.round(h*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const water=ctx.createLinearGradient(0,0,w,h);
    water.addColorStop(0,'#427e79'); water.addColorStop(.58,'#265b61'); water.addColorStop(1,'#163d48');
    ctx.fillStyle=water;ctx.fillRect(0,0,w,h);
    ctx.lineWidth=.6;ctx.strokeStyle='rgba(233,231,184,.15)';
    const grid=Math.max(29,Math.round(w/18));
    for(let x=0;x<w;x+=grid){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}
    for(let y=0;y<h;y+=grid){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
    for(const [cx,cy,rw,rh,seed] of islands) {
      const x=cx*w,y=cy*h,rx=rw*w,ry=rh*h;
      for(const size of [1.32,1.18]){
        coast(x,y,rx,ry,seed,size,0);ctx.strokeStyle='rgba(178,223,208,.42)';ctx.lineWidth=.85;ctx.stroke();
      }
      coast(x,y,rx,ry,seed,1.04,3);ctx.fillStyle='#153f40';ctx.fill();
      coast(x,y,rx,ry,seed,1,0);ctx.fillStyle='#d5bc83';ctx.fill();
      coast(x,y,rx,ry,seed,.89,-.035*ry);ctx.fillStyle='#99ad80';ctx.fill();
      coast(x,y,rx,ry,seed,.70,-.06*ry);ctx.fillStyle='#65876b';ctx.fill();
      coast(x,y,rx,ry,seed,.43,-.10*ry);ctx.fillStyle='#527b68';ctx.fill();
    }
    const done=window.TTKSeaMap.getProgress();
    function route(a,b,c,d,active) {
      ctx.beginPath();ctx.moveTo(a[0]*w,a[1]*h);
      ctx.bezierCurveTo(b[0]*w,b[1]*h,c[0]*w,c[1]*h,d[0]*w,d[1]*h);
      ctx.strokeStyle=active?'#ffdc90':'rgba(217,222,204,.65)';ctx.lineWidth=active?2.8:1.55;ctx.setLineDash(active?[7,4]:[2,5]);ctx.stroke();ctx.setLineDash([]);
    }
    route([.14,.53],[.30,.53],[.25,.25],[.49,.25],done.includes('post'));
    route([.14,.53],[.28,.53],[.32,.78],[.49,.75],done.includes('post'));
    route([.49,.25],[.65,.18],[.68,.46],[.85,.51],done.includes('pirate') && done.includes('post'));
    route([.49,.75],[.69,.83],[.67,.56],[.85,.51],done.includes('dock') && done.includes('post'));
    function symbol(cx,cy,drawIcon) {
      ctx.save();
      const scale=Math.max(.65,Math.min(w/680,1.35));
      ctx.translate(cx*w,cy*h-12);ctx.scale(scale,scale);
      ctx.lineWidth=1.6;ctx.strokeStyle='#1f3a38';ctx.lineJoin='round';
      function shape(points,color) {
        ctx.beginPath();points.forEach(([px,py],i)=>i?ctx.lineTo(px,py):ctx.moveTo(px,py));
        ctx.closePath();ctx.fillStyle=color;ctx.fill();ctx.stroke();
      }
      function line(x1,y1,x2,y2,color) {
        ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.strokeStyle=color;ctx.stroke();ctx.strokeStyle='#1f3a38';
      }
      drawIcon(shape,line);
      ctx.restore();
    }
    symbol(.14,.53,(shape,line)=>{
      shape([[-7,-1],[7,-1],[4,-23],[-4,-23]],'#e4dbb6');
      shape([[-5,-12],[5,-12],[5,-8],[-6,-8]],'#ae6546');
      shape([[-6,-23],[6,-23],[6,-28],[-6,-28]],'#f7ce7f');
      shape([[-8,-29],[0,-34],[8,-29]],'#b27450');
      line(-10,0,10,0,'#2c554d');
    });
    symbol(.49,.25,(shape,line)=>{
      shape([[-17,-8],[16,-8],[10,-2],[-10,-2]],'#a6764f');
      line(-2,-8,-2,-29,'#374439');
      shape([[-3,-26],[-15,-11],[-3,-11]],'#e8d8ac');
      shape([[1,-25],[11,-13],[1,-13]],'#f2e6c6');
      shape([[-2,-31],[7,-29],[-2,-27]],'#ad6146');
    });
    symbol(.49,.75,(shape,line)=>{
      shape([[-14,-10],[15,-10],[15,-7],[-14,-7]],'#bc9669');
      line(-9,-7,-9,0,'#354337');line(11,-7,11,0,'#354337');
      for(const [x,y] of [[-8,-10],[-1,-10],[6,-10],[-5,-17],[2,-17],[-1,-24]])
        shape([[x,y],[x+5,y],[x+5,y-6],[x,y-6]],'#d59b68');
    });
    symbol(.85,.51,(shape,line)=>{
      shape([[-16,-3],[-9,-16],[-2,-5],[6,-22],[14,-3]],'#a2aaa0');
      line(-17,-2,16,-2,'#d0e4d4');
      line(-12,-19,-12,-29,'#3b463b');
      shape([[-12,-29],[-3,-27],[-12,-25]],'#e8c479');
    });
    if(done.includes('pirate') && done.includes('post')) {
      symbol(.70,.342,(shape,line)=>{
        shape([[-14,6],[12,16],[15,11],[-11,1]],'#c69d69');
        for(let x=-10;x<=9;x+=5)line(x,2+(x+10)*.39,x-2,7+(x+10)*.39,'#695342');
      });
    }
    if(done.includes('dock') && done.includes('post')) {
      symbol(.69,.696,(shape,line)=>{
        line(-7,16,-7,3,'#f3c880');line(7,11,7,-2,'#f3c880');
        line(-7,3,-17,0,'#dbad73');line(7,-2,13,-8,'#dbad73');
      });
    }
    const x=w*.92,y=h*.15,s=Math.max(8,Math.min(w*.017,19));
    ctx.beginPath();ctx.arc(x,y,s*.79,0,2*Math.PI);ctx.strokeStyle='#d7cf9f';ctx.lineWidth=.8;ctx.stroke();
    ctx.fillStyle='#eee1b5';ctx.beginPath();ctx.moveTo(x,y-s*1.35);ctx.lineTo(x+s*.29,y+s*.35);ctx.lineTo(x,y);ctx.lineTo(x-s*.29,y+s*.35);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.moveTo(x-s*1.12,y);ctx.lineTo(x+s*1.12,y);ctx.stroke();
  }
  new ResizeObserver(draw).observe(canvas.parentElement);
  window.addEventListener('pageshow',draw);
  window.addEventListener('storage',draw);
  draw();
})();
