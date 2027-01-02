/* Time on the trail is a distance coordinate. elapsed measures real running
   time, including the slow-motion catch. Inputs are signed unit vectors. */
const Saddle = (() => {
  const animals={
    triceratops:{seconds:30, stride:1.55, weight:8, sway:.074, gust:.93},
    raptor:{seconds:24, stride:2.55, weight:12, sway:.133, gust:1.1},
    trex:{seconds:27, stride:1.8, weight:6, sway:.16, gust:1.03}
  };
  const clamp=(n,lo=-1,hi=1)=>Math.max(lo,Math.min(hi,n));
  const terrain=typeof module!=='undefined' ? require('./terrain.js') : Terrain;
  const smooth=(x,k,dt)=>x*(1-Math.exp(-k*dt));
  const neutral={mass:1,grip:1,spirit:1,pattern:0};
  function make(kind, zone=0, marks=[], trust=55, options={}) {
    const p=animals[kind],practice=!!options.practice;
    const difficulty=['easy','adventure','wild'].includes(options.difficulty)?options.difficulty:'adventure';
    const route=!practice&&options.route==='ridge'?'ridge':'coast';
    const genes={...neutral,...options.genes};
    const kit={loose:false,dirty:false,lost:false,...(practice?{}:options.kit)};
    return {p,kind,genes,kit,route,practice,difficulty,time:zone*p.seconds/3,zone,start:zone,
      balance:0,speed:0,wind:0,strain:0,grace:0,hurt:0,hearts:3,marks:marks.slice(0,zone),
      steady:0,samples:0,input:0,status:'run',trust:clamp(trust,55,100),
      slip:0,side:1,recover:0,assist:0,rescues:0,caught:false,hanging:false,
      phase:zone*p.seconds/3*p.stride*Math.PI*2,ground:terrain.sample(zone/3,route,kind),
      body:0,bodySpeed:0,stand:0,pitch:0,throttle:0,squeeze:0,pace:1,elapsed:0,hang:0,longest:0,
      obstacle:0,pressTime:0,challenge:null,flight:null,landed:0,lands:0,miss:false,
      offset:0,cushions:0,autoCushions:0,bump:0,finish:0,notice:0};
  }
  const fronts=[
    [[.11,.36,.91],[.53,.81,-.96]],
    [[.02,.24,-1],[.33,.58,.96],[.67,.95,-.91]],
    [[.01,.22,1],[.28,.51,-1],[.56,.74,.96],[.79,.97,-1]]
  ];
  function gust(z,u){
    for(const [a,b,f] of fronts[z]){
      if(u>a&&u<b) {
        const k=clamp(Math.min((u-a)/.055,(b-u)/.053),0,1);
        return f*k*k*(3-2*k);
      }
    }
    return 0;
  }
  // The fifth argument lets a rider stand without accelerating. Callers with
  // only one vertical control can retain the original combined action.
  function step(m,input,dt,pitch=0,throttle=pitch){
    if(m.status!=='run' || !Number.isFinite(dt) || dt<=0)return;
    const limit=Math.min(dt,.1),n=Math.ceil(limit*120);
    const x=Number.isFinite(input)?clamp(input):0,y=Number.isFinite(pitch)?clamp(pitch):0;
    const drive=Number.isFinite(throttle)?clamp(throttle):0;
    for(let i=0;i<n&&m.status==='run';i++) evolve(m,x,y,drive,limit/n);
  }
  function launch(m){
    const sign=m.practice?-1:Math.sign(m.balance||m.ground.force||1);
    const severity=clamp(.65*m.pace+.25*Math.abs(m.balance),.5,1.3);
    const y=m.stand*15;
    // The saddle keeps moving under the rider. The horizontal velocity
    // decays from launch impulse while steering adds lateral acceleration.
    m.flight={x:sign*4,y,v:(m.practice?176:155+severity*18)-y*.55,
      vx:sign*(m.practice?118:107+severity*23),time:0,braked:false,target:sign<0?'right':'left'};
    m.challenge=null;m.strain=0;m.balance*=.38;m.speed=0;
    m.slip=0;m.hearts=3;
  }
  function fly(m,dt){
    const f=m.flight;
    const guided=m.practice&&m.difficulty==='easy';
    if(guided)dt*=.66;
    f.time+=dt;
    const grav=m.practice?194:212;
    f.y+=f.v*dt-.5*grav*dt*dt;f.v-=grav*dt;
    const power=(m.practice?106:124)*m.genes.grip;
    if(guided&&f.target==='center'){
      // The first exercise teaches steering. Once the rider has aimed
      // correctly, help arrest sideways motion and settle over the saddle.
      f.vx+=(-24*f.x-10*f.vx)*dt;
      if(f.v<-72)f.braked=true;
    }else{
      const brake=f.time>.55?clamp(-m.pitch*2,0,1):0;
      f.vx*=Math.exp(-5*brake*dt);
      f.vx+=smooth(m.input*power-f.vx,2.1+Math.abs(m.input)*2,dt);
    }
    f.x=clamp(f.x+f.vx*dt,-108,108);
    const away=f.x+f.vx*.21;
    const targetWidth=(f.target==='center'?22:15)+(guided?6:0);
    f.target=Math.abs(away)<targetWidth?'center':away<0?'right':'left';
    // Bending the knees before the apex will not store a landing.
    if(f.v<0&&m.pitch<-.24)f.braked=true;
    if(f.y>0||f.v>=0)return;
    const tolerance=(m.practice?34:27)*m.genes.grip*(m.kit.loose?.87:1);
    m.offset=f.x;
    m.flight=null;
    if(Math.abs(f.x)>tolerance||(!guided&&!f.braked)){
      m.miss=true;m.side=Math.sign(f.x)||1;m.balance=m.side;
      m.hearts=0;m.status='fail';
      if(!m.practice){m.kit.lost=true;m.kit.loose=true;}
      return;
    }
    m.landed=1.1;m.lands++;m.squeeze=1;m.balance=f.x/110;m.speed=0;
    m.grace=.95;m.stand=0;m.hurt=0;
    if(m.practice)m.finish=.78;
  }
  function assistLanding(m){
    m.autoCushions++;m.squeeze=.75;m.challenge=null;m.grace=.37;
  }
  function jolt(m,loosen){
    m.bump=.52;m.squeeze=.45;
    if(loosen)m.kit.loose=true;
  }
  function bump(m,dt){
    const g=m.ground;
    const easy=m.difficulty==='easy',wild=m.difficulty==='wild';
    if(m.challenge){
      m.challenge.left-=dt;
      if(m.pitch<-.24){
        m.cushions++;m.squeeze=1;m.notice=.82;m.grace=.37;
        m.challenge=null;m.strain=0;m.slip=0;m.hearts=3;
      }else if(m.challenge.left<=0){
        if(easy)assistLanding(m);
        else if(m.challenge.launch&&!m.hanging)launch(m);
        else jolt(m,m.challenge.loosen);
        m.challenge=null;
      }
    }
    if(!['jump','root','plank'].includes(g.event)||g.eventId===m.obstacle||
       m.time/m.p.seconds*4500<g.eventId-(g.event==='jump'?77:28))return;
    m.obstacle=g.eventId;
    // At sprint speed the next log can arrive before the first lesson's
    // generous window ends. Settle the prior contact before starting another.
    if(easy&&m.challenge)assistLanding(m);
    if(m.hanging||(!easy&&m.grace>0)||m.flight)return;
    if(m.practice){launch(m);return;}
    if(easy&&m.elapsed<7){assistLanding(m);return;}
    // Sample risk at contact, not when a late input window ends. In
    // adventure a missed attempt is no worse than riding seated.
    const jump=g.event==='jump',loosen=m.pace>.78&&jump;
    const risk=m.pace>.78&&(m.route==='ridge'||(wild&&jump)||
      (Math.abs(m.balance)>.84&&m.trust<100)||m.pace>1.12);
    if(m.stand>.36||m.pressTime>.04){
      const window=(jump ? .96 : .74)*(wild ? .75 : easy ? 1.5 : 1.15);
      m.challenge={left:window,launch:risk||wild,loosen};
    }else if(easy){
      assistLanding(m);
    }else if(risk){
      launch(m);
    }else jolt(m,loosen);
  }
  function evolve(m,input,pitch,drive,dt){
    const p=m.p;
    const easy=m.difficulty==='easy',wild=m.difficulty==='wild';
    m.elapsed+=dt;
    m.squeeze=Math.max(0,m.squeeze-dt*2.7);m.landed=Math.max(0,m.landed-dt);
    m.notice=Math.max(0,m.notice-dt);m.bump=Math.max(0,m.bump-dt);
    if(m.finish>0){m.finish-=dt;if(m.finish<=0)m.status='won';return;}
    m.input+=smooth(input-m.input,9,dt);m.pitch+=smooth(pitch-m.pitch,12,dt);
    m.throttle+=smooth(drive-m.throttle,12,dt);
    m.stand+=smooth(clamp(m.pitch*1.65,0,1)-m.stand,12,dt);
    m.pressTime=m.stand>.6?.24:Math.max(0,m.pressTime-dt);
    const rush=m.genes.spirit*(m.kit.lost?.53:1);
    const goal=m.throttle>.12?1+.48*m.throttle*rush:m.throttle<-.12?1+.47*m.throttle:1;
    m.pace+=smooth(goal-m.pace,4.2,dt);
    const reflex=m.ground.instinct*m.genes.spirit;
    const instinctPace=m.kind==='raptor'?1+.21*reflex:m.kind==='trex'?1-.16*reflex:1-.34*reflex;
    const cruise=easy?p.seconds/(p.seconds+12):1;
    const pace=m.flight?.22:m.hanging?.48:m.practice?1:m.pace*instinctPace*cruise;
    const elapsed=dt*pace*m.ground.speed;
    const prev=m.time;
    // Never settle a waypoint or award a win while a landing is pending.
    m.time=Math.min((m.zone+1)*p.seconds/3,m.time+elapsed);
    m.phase+=elapsed*p.stride*Math.PI*2;
    m.ground=terrain.sample(m.time/p.seconds,m.route,m.kind);
    const g=m.ground;
    if(!easy&&!m.practice&&g.event==='mud'&&m.pace>1.08)m.kit.dirty=true;
    m.recover=Math.max(0,m.recover-dt/.8);
    const bond=(m.trust-55)/45;
    const help=bond*Math.min(1,m.strain*2.5);
    m.assist+=smooth(help-m.assist,7,dt);
    const u=m.time*3/p.seconds-m.zone;
    // Keep visual wind and its delayed push in the same strength range.
    const breeze=m.practice ? 0 : easy ? .64*clamp((m.elapsed-7)/2,0,1) : wild ? 1.13 : 1;
    m.wind=clamp(breeze*(gust(m.zone,u)+g.gust));
    m.hurt=Math.max(0,m.hurt-dt*1.7);
    m.grace=Math.max(0,m.grace-dt);
    if(m.flight){fly(m,dt);return;}
    bump(m,dt);
    if(m.flight)return;
    const sway=Math.sin(m.phase*.5)*p.sway;
    // Two coupled masses. Weight shift pulls the mount; its delayed
    // counterstep in turn changes the rider's support and roll.
    const instinct=g.instinct*m.genes.spirit*(m.kind==='raptor'?.24:m.kind==='trex'?.15:-.16);
    const wind=clamp(breeze*(gust(m.zone,u-.027)+g.gust));
    const lateral=wind*p.gust+instinct+g.force;
    const mass=m.genes.mass;
    const load=.34*m.input+.18*m.balance+.23*lateral;
    const corrective=(.48+bond*.22)*m.balance;
    m.bodySpeed+=((load-corrective-m.body)*36/mass-9*m.bodySpeed)*dt;
    m.body=clamp(m.body+m.bodySpeed*dt);
    const wet=1+.09*g.rain+(m.kit.loose?.065:0);
    const lean=(easy ? .82 : .99)*m.input+lateral*wet/mass+sway+.31*m.body-m.assist*m.balance*.23;
    // Gradually resist extreme rolls while retaining small, deliberate
    // corrections. Getting crowns still rewards active countersteering.
    const equilibrium=easy ? .72*Math.tanh(lean/.75) : lean;
    const k=p.weight/Math.sqrt(mass);
    m.speed+=(k*k*(equilibrium-m.balance)-1.78*k*m.speed)*dt;
    m.balance=clamp(m.balance+m.speed*dt,-1.2,1.2);
    const tilt=Math.abs(m.balance);
    if(tilt<.39&&!m.hanging)m.steady+=m.time-prev;
    m.samples+=m.time-prev;
    if(!m.grace&&!m.practice&&!easy){
      if(!m.hanging){
        m.strain=clamp(m.strain+dt*(tilt>.71?1.32*wet/m.genes.grip:tilt>.56?.55:-1.6),0,1);
        m.side=m.balance<0?-1:1;
        if(m.strain>=.59){m.hanging=true;m.hurt=.5;m.hang=0;m.challenge=null;}
      }
      if(m.hanging){
        m.hang+=dt;
        m.strain+=dt*(.43-.09*bond)*(wild?1.24:1)/m.genes.grip;
        const catchByDino=m.trust===100&&!m.caught&&m.strain>.86&&m.input*m.side<.25;
        if(catchByDino || (m.input*m.side<-.24&&m.balance*m.side<.52)){
          if(catchByDino){m.caught=true;m.assist=1;}
          m.longest=Math.max(m.longest,m.hang);
          m.recover=1;m.rescues++;m.grace=.84;m.hanging=false;
          m.strain=0;m.balance*=.27;m.speed=0;m.hurt=0;
        }else if(m.strain>=1){
          m.status='fail';m.strain=m.slip=1;m.hearts=0;m.kit.loose=true;
          if(m.pace>1.22)m.kit.lost=true;
          return;
        }
      }
      m.hearts=m.strain>.73?1:m.strain>.38?2:3;
      m.slip=clamp((m.strain-.18)/.82,0,1);
    }
    if(u>=1-1e-10&&!m.challenge&&!m.hanging){
      m.marks.push(m.steady/Math.max(.001,m.samples));
      m.steady=m.samples=0;
      if(m.zone===2){m.status='won';m.time=p.seconds;}
      else m.zone++;
    }
  }
  return {make,step,animals,gust};
})();
if(typeof module!=='undefined')module.exports=Saddle;
