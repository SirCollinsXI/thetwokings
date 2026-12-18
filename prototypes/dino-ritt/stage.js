/* One world transform for the coast, mount and stunt. Playback uses a
   gameplay snapshot instead of reading controls or changing progress. */
const Stage=(()=>{
  const clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>clamp(x)**2*(3-2*clamp(x));
  function capture(key){
    const seed=Trail.unpack(key);
    if(!seed)return null;
    seed.lift=Terrain.sample(seed.progress).lift;
    return {key,seed,rig:Acrobat.make(seed)};
  }
  function frame(c,m,clock,motion,film,reduce){
    const r=film?.rig,s=film?.seed,t=r?.time||0;
    const progress=s?s.progress:m.time/m.p.seconds;
    const g=s?Terrain.sample(progress):m.ground;
    const kind=s?s.kind:m.kind,swift=kind==='raptor';
    const wind=s?s.wind*(1-ease(t)):m.wind;
    const phase=s?s.phase+(swift?t:Math.min(.4,t))*Saddle.animals[kind].stride*2*Math.PI:
      m.time?m.phase:.7;
    const lean=s?0:Math.max(-1,Math.min(1,m.balance));
    const dx=r?(swift?490*t:-154*ease(t/.93)):0;
    const lift=g.lift*(1-ease(t/.3));
    const approach=ease(m.slip+.42*m.recover);
    const zoom=reduce?1:r?1.16+.13*ease(t/1.3):1+.16*approach;
    const x=r?r.focus.x:300+48*lean,y=r?r.focus.y:208;
    c.save();
    // Bound the viewport to the painted area even when the head rolls.
    c.translate(-clamp(x/720)*720*(zoom-1),-clamp(y/440)*440*(zoom-1));
    c.scale(zoom,zoom);
    drawCoast(c,720,440,progress,wind,r?progress*30+t:clock,reduce);
    Terrain.draw(c,progress,reduce);
    if(r)Acrobat.back(c,r);
    if(dx<620){
      c.save();
      c.translate(305+dx,350);
      c.fillStyle='rgba(25,36,41,.25)';
      c.beginPath();c.ellipse(0,1-(g.event==='slope'?lift:0),128-22*g.air,12,0,0,2*Math.PI);c.fill();
      c.translate(0,-lift);c.rotate(g.pitch*(1-ease(t/.35)));
      c.scale(1.27,1.27);
      const pose=r?{out:t}:{out:-1,slip:m.slip,side:m.side,recover:m.recover,assist:m.assist,air:g.air,motion};
      drawDino(c,kind,phase,lean,r?0:m.hurt,wind,reduce,pose);
      c.restore();
    }
    if(r)Acrobat.draw(c,r,reduce);
    else Terrain.dust(c,progress,reduce);
    c.restore();
  }
  return {capture,frame};
})();
