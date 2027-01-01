/* One world transform for the coast, mount and stunt. Playback uses a
   gameplay snapshot instead of reading controls or changing progress. */
const Stage=(()=>{
  const clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>clamp(x)**2*(3-2*clamp(x));
  function capture(key){
    const seed=Trail.unpack(key);
    if(!seed)return null;
    seed.lift=Terrain.sample(seed.progress,seed.route,seed.kind).lift;
    return {key,seed,rig:Acrobat.make(seed)};
  }
  function flightMark(c,f,g,reduce,kind){
    // The saddle itself glows to show alignment, even in cinema mode.
    c.save();
    c.translate(288,350-g.lift);
    c.fillStyle=f.target==='center'?'#99ffdb':'#ffce73';
    c.shadowBlur=reduce?0:8;c.shadowColor=c.fillStyle;
    c.beginPath();c.ellipse(0,kind==="trex"?-146:-131,31,5,0,0,Math.PI*2);c.fill();
    c.restore();
  }
  function frame(c,m,clock,motion,film,reduce){
    const r=film?.rig,s=film?.seed,t=r?.time||0;
    const progress=s?s.progress:m.time/m.p.seconds,route=s?s.route||'coast':m.route;
    const kind=s?s.kind:m.kind,swift=kind==='raptor';
    const g=s?Terrain.sample(progress,route,kind):m.ground;
    const wind=s?s.wind*(1-ease(t)):m.wind;
    const phase=s?s.phase+(swift?t:Math.min(.4,t))*Saddle.animals[kind].stride*2*Math.PI:
      m.time?m.phase:.7;
    const lean=s?0:Math.max(-1,Math.min(1,m.balance)),f=s?null:m.flight;
    const dx=r?(swift?490*t:-154*ease(t/.93)):0;
    const lift=g.lift*(1-ease(t/.3));
    const approach=ease(m.slip+.42*m.recover);
    const zoom=reduce?1:r?1.16+.13*ease(t/1.3):1+.16*approach;
    const x=r?r.focus.x:300+48*lean,y=r?r.focus.y:208;
    const sky=f?clamp(f.y/69)*(52+Math.max(0,g.lift)):0;
    const at=r?progress*30+t:clock;
    c.save();
    if(sky>0){c.fillStyle='#42b7e7';c.fillRect(0,0,720,sky+2);}
    c.translate(-clamp(x/720)*720*(zoom-1),sky-clamp(y/440)*440*(zoom-1));
    c.scale(zoom,zoom);
    drawCoast(c,720,440,progress,wind,at,reduce);
    Terrain.draw(c,progress,reduce,route,kind,at);
    if(r)Acrobat.back(c,r);
    if(dx<620){
      c.save();
      c.translate(305+dx,350);
      c.fillStyle='rgba(25,36,41,.25)';
      c.beginPath();c.ellipse(0,1-(g.event==='slope'?lift:0),128-22*g.air,12,0,0,2*Math.PI);c.fill();
      c.translate(0,-lift);c.rotate(g.pitch*(1-ease(t/.35))*(f?0:1));
      c.scale(1.27,1.27);
      const pose=r?{out:t,pattern:s.pattern||0}:{out:-1,slip:m.slip,side:m.side,recover:m.recover,
        assist:m.assist,air:g.air,motion,clock,stand:m.stand,squeeze:m.squeeze,body:m.body,
        instinct:g.instinct,pattern:m.genes.pattern,flight:f,loose:m.kit.loose?1:0,
        dirty:m.kit.dirty,lost:m.kit.lost};
      drawDino(c,kind,phase,lean,r?0:m.hurt,wind,reduce,pose);
      c.restore();
    }
    if(r)Acrobat.draw(c,r,reduce);
    else{
      Terrain.dust(c,progress,reduce,route,kind,at);
      if(f)flightMark(c,f,g,reduce,kind);
    }
    c.restore();
    if(!s||s.style)Terrain.weather(c,progress,reduce,route,kind,at);
    if(!r&&m.kit.dirty){
      c.fillStyle='#562e1773';
      for(const [x,y,a,b] of [[15,270,24,52],[61,310,9,13],[37,215,7,10],[702,214,44,19],[672,246,11,8],[632,202,5,4],[630,399,59,18]]){
        c.beginPath();c.ellipse(x,y,a,b,-.32,0,Math.PI*2);c.fill();
      }
    }
  }
  return {capture,frame};
})();
