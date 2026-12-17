/* One deliberate tilt per button press. Sensor data never leave the page. */
(() => {
  'use strict';
  const button = document.getElementById('wehrgang-tilt');
  const canvas = document.getElementById('canvas');
  const DEG = Math.PI / 180;
  const angle = () => window.screen.orientation?.angle ?? window.orientation ?? 0;
  const blocked = () => document.hidden || document.querySelector('#wehrgang-plan[open]');
  let mask=0, serial=0, listening=false, timer, sensorAngle;
  let neutral, since, last, side, holding, request=0, expires=0;

  // Screen-right component of gravity, accounting for phone rotation. No
  // compass, magnetic north, location, or absolute heading required.
  function roll(beta,gamma,rotation) {
    const b=beta*DEG, g=gamma*DEG, a=rotation*DEG;
    const x=Math.sin(g)*Math.cos(b)*Math.cos(a)+Math.sin(b)*Math.sin(a);
    return Math.asin(Math.max(-1,Math.min(1,x)))/DEG;
  }

  function display(state,text) {
    if(button.dataset.state===state && button.textContent===text) return;
    button.dataset.state=state;
    button.textContent=text;
    button.setAttribute('aria-pressed',String(listening));
    button.disabled=mask===0;
  }
  function stop(reason) {
    serial++;
    clearTimeout(timer);
    window.removeEventListener('deviceorientation',sample);
    listening=false;
    request=0;
    side=0;
    neutral=since=last=holding=null;
    const title=mask?'Handy neigen':'Erst Turm bauen';
    display(reason?'fallback':'ready',reason||title);
  }
  function calibrate() {
    sensorAngle=angle();
    side=0;
    neutral=since=last=holding=null;
    display('calibrate','Kurz ruhig halten');
    clearTimeout(timer);
    timer=setTimeout(()=>stop('Kein Signal · antippen'),5000);
  }
  function sample(event) {
    if(!listening) return;
    if(blocked()) { stop(); return; }
    if(!Number.isFinite(event.beta)||!Number.isFinite(event.gamma)) return;
    const now=performance.now();
    if(sensorAngle!==angle()) calibrate();
    // A stationary phone may stop sending events. Keep its neutral pose
    // through gaps, but never count a missing interval as holding a tilt.
    if(last!==null && now-last>500) {
      holding=null;
      side=0;
      if(button.dataset.state==='calibrate') since=null;
    }
    last=now;
    const value=roll(event.beta,event.gamma,sensorAngle);
    if(button.dataset.state==='calibrate') {
      if(since===null || Math.abs(value-neutral)>5) {
        since=now;
        neutral=value;
      }
      neutral+=.12*(value-neutral);
      if(now-since<420) return;
      clearTimeout(timer);
      timer=setTimeout(()=>stop(),20000);
    }
    const diff=value-neutral;
    const direction=Math.sign(diff);
    const allowed=mask & (direction===1 ? 1 : 2);
    if(Math.abs(diff)<17 || !allowed) {
      holding=null;
      side=0;
      display('armed',mask===1?'Nach rechts →':mask===2?'← Nach links':'← Seitlich neigen →');
      return;
    }
    if(side!==direction || holding===null) {
      side=direction;
      holding=now;
      display('hold',side===1?'Kurz halten →':'← Kurz halten');
    }
    if(now-holding<310) return;
    stop();
    request=direction;
    expires=now+800;
    display('sent','Turm kippt');
  }

  // Safari needs a direct gesture before the first asynchronous boundary.
  button.addEventListener('click',async () => {
    if(!mask || blocked()) return;
    if(listening) { stop(); return; }
    stop();
    const Sensor=window.DeviceOrientationEvent;
    if(!window.isSecureContext || !Sensor) { stop('Turm antippen'); return; }
    const id=serial;
    listening=true;
    display('asking','Sensor erlauben');
    try {
      const status=typeof Sensor.requestPermission==='function' ?
        await Sensor.requestPermission() : 'granted';
      if(id!==serial) return;
      if(status!=='granted' || blocked()) { stop('Turm antippen'); return; }
      calibrate();
      window.addEventListener('deviceorientation',sample,{passive:true});
    } catch {
      if(id===serial) stop('Turm antippen');
    }
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden) stop();});
  window.addEventListener('pagehide',()=>stop());

  window.WehrTilt={
    show(directions,wide,w,h) {
      const r=canvas.getBoundingClientRect();
      const u=r.width/w, v=r.height/h;
      Object.assign(button.style,{
        left:(r.left+(wide?w-170:8)*u)+'px', top:(r.top+(wide?61:117)*v)+'px',
        width:((wide?162:176)*u)+'px', height:44*v+'px',
        fontSize:Math.min(19,15*u)+'px'
      });
      if(button.hidden || mask!==directions) {
        mask=directions;
        stop();
      }
      button.hidden=false;
    },
    hide() {
      mask=0;
      stop();
      button.hidden=true;
    },
    take() {
      if(blocked()) { if(listening||request) stop(); return 0; }
      const result=request;
      if(result) stop();
      return performance.now()<expires ? result : 0;
    }
  };
})();
