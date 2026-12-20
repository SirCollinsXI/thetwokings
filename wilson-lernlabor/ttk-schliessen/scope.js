// TTK · Closing cycle scope. Travel is the common axis for comparing tools.
// Clamping force builds at constant travel, so it needs a time axis instead.
(() => {
  'use strict';
  const words = {
    speed: ['Ist', 'Actual', '实际速度'],
    drive: ['Antrieb', 'Drive', '驱动力'],
    clamp: ['Schließkraft', 'Clamp', '锁模力'],
    target: ['Soll', 'Target', '目标速度'],
    limit: ['Grenze', 'Limit', '上限'],
    reference: ['Referenz', 'Reference', '参考曲线'],
    travel: ['Weg', 'Travel', '行程'],
    time: ['Zeit', 'Time', '时间'],
    mark: ['Schutzmarke', 'Set point', '保护设定点'],
    seek: ['Kurve abfahren', 'Scrub trace', '沿曲线查看'],
    stopped: ['Stopp', 'Stop', '停止']
  };
  const ink = '#e2f5f7', subdued = '#a0bfca', mint = '#52e5c1';
  const amber = '#ffb364', lavender = '#bab6ff', coral = '#ff8b7e';
  const height = 210, top = 56, bottom = 156, left = 35;
  const bound = (x, min, max) => Math.max(min, Math.min(max, x));
  const last = list => list[list.length - 1];
  const round = n => Math.round(n * 100) / 100;

  // Interpolate the comparison at equal *travel*, even when the cycles run
  // at different speeds. Beyond the reference stop there is no measurement.
  function read(samples, axis, at, key) {
    if (at < samples[0][axis] || at > last(samples)[axis]) return null;
    if (at === last(samples)[axis]) return last(samples)[key];
    let lo = 0, hi = samples.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (samples[mid][axis] <= at) lo = mid;
      else hi = mid;
    }
    const a = samples[lo], b = samples[hi];
    if (axis === 'x' && key !== 't') return a[key];
    return a[key] + (b[key] - a[key]) * (at - a[axis]) / (b[axis] - a[axis]);
  }

  function mount(host, onSeek) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.style.cssText = 'display:block;width:100%;height:210px;background:#0b212a;' +
      'touch-action:pan-y;user-select:none;cursor:crosshair;outline-offset:-3px;' +
      'font-family:system-ui,sans-serif;font-variant-numeric:tabular-nums';
    svg.setAttribute('role', 'slider');
    svg.setAttribute('tabindex', '0');
    svg.setAttribute('aria-valuemin', '0');
    svg.setAttribute('preserveAspectRatio', 'none');
    host.replaceChildren(svg);
    let width = Math.max(260, svg.clientWidth || host.clientWidth || 320);
    let samples, saved, settings, axis, mode, key, label, number;
    let point, position, detail, marker, tracking, live, legend, x, y, fullScale;

    function add(tag, attrs, value) {
      const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
      for (const [k,v] of Object.entries(attrs)) el.setAttribute(k, v);
      if (value !== undefined) el.textContent = value;
      svg.appendChild(el);
      return el;
    }
    const line = (x1,y1,x2,y2,stroke,w=1,dash='none') =>
      add('line',{ x1,y1,x2,y2,stroke,'stroke-width':w,'stroke-dasharray':dash });
    const text = (x,y,s,fill,size,anchor='start',weight=500) =>
      add('text',{ x,y,fill,'font-size':size,'text-anchor':anchor,'font-weight':weight },s);

    function draw() {
      if (!samples) return;
      const right = width - 18;
      const maxY = mode === 'speed' ? 80 : 100;
      const stop = last(samples);
      fullScale = axis === 'x' ? 100 :
        Math.max(0.4, Math.ceil(Math.max(stop.t, saved ? last(saved).t : 0) * 5) / 5);
      x = u => round(left + (right-left) * u / fullScale);
      y = v => round(bottom - (bottom-top) * bound(v,0,maxY) / maxY);
      svg.replaceChildren();
      svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
      svg.setAttribute('aria-label', label('seek') + ' · ' + label(mode));
      svg.setAttribute('aria-valuemax', stop[axis]);

      // The top strip is also the readout for the current cursor position.
      legend = [{ name:mode, color:mint, dash:'none' }];
      if (mode !== 'clamp') legend.push({
        name:mode === 'drive' ? 'limit' : 'target', color:amber, dash:'6 3'
      });
      if (saved) legend.push({ name:'reference', color:lavender, dash:'2 3' });
      const cell = width / legend.length;
      for (const [i,entry] of legend.entries()) {
        const px = Math.floor(cell*i) + 10;
        if (i) line(px-10,9,px-10,39,'#274650');
        line(px,15,px+14,15,entry.color,2.4,entry.dash);
        text(px+20,19,label(entry.name),subdued,cell<110 ? 11 : 12);
        entry.value = text(px,39,'',entry.color,17,'start',650);
      }

      // Only shade the interval actually covered by protection.
      const firstGuard = samples.find(p => p.phase === 'protected');
      const afterGuard = firstGuard && (samples.find(p => p.phase === 'contact' || p.phase === 'fault') || stop);
      if (firstGuard) {
        const u = x(firstGuard[axis]), end = x(afterGuard[axis]);
        add('rect',{x:u,y:top,width:Math.max(0,end-u),height:bottom-top,fill:'#143b40'});
        line(u,top,u,bottom,'#56bbab',1,'3 3');
        line(u,top,end,top,'#56bbab',2);
      }
      for (let i=0; i<=4; i++) {
        const value = maxY*i/4, ux = x(fullScale*i/4), vy = y(value);
        line(left,vy,right,vy,i ? '#25444e' : '#50707a');
        line(ux,top,ux,bottom,'#2b4952',1,i && i<4 ? '2 3' : 'none');
        text(left-7,vy+4,value,subdued,11,'end');
        text(ux,bottom+17,number(fullScale*i/4,2),subdued,11,'middle');
      }

      // The model holds speed and drive constant throughout each interval.
      // Drawing straight diagonals instead would put the switch one step early.
      const path = (list,k) => list.map((p,i) => {
        const u=x(p[axis]), v=y(p[k]);
        const step = axis === 'x' && i && p[k] !== list[i-1][k];
        return (step ? u+','+y(list[i-1][k])+' ' : '') + u+','+v;
      }).join(' ');
      const trace = (points,stroke,w,dash='none') => add('polyline',{
        points,stroke,fill:'none','stroke-width':w,'stroke-dasharray':dash,'stroke-linejoin':'round'
      });
      const points = path(samples,key);
      add('polygon',{points:left+','+bottom+' '+points+' '+x(stop[axis])+','+bottom,
        fill:mint,'fill-opacity':0.08});
      if (saved) trace(path(saved,key),lavender,2.3,'2 3');
      if (mode === 'speed') {
        // A small loss of speed should still be easy to spot on a phone.
        for (let i=1;i<samples.length;i++) {
          const a=samples[i-1], b=samples[i];
          if (a.phase === 'protected' && a.v < a.target - 0.01) {
            line(x(a.x),bottom-2,x(b.x),bottom-2,coral,3);
          }
        }
      }
      trace(points,mint,2.8);
      if (mode === 'speed') trace(path(samples,'target'),amber,1.7,'6 3');
      if (mode === 'drive' && firstGuard) {
        line(x(firstGuard.x),y(settings.force),x(afterGuard.x),y(settings.force),amber,1.8,'6 3');
      }
      const fault = stop.phase === 'fault';
      if (fault) {
        const u = x(stop[axis]);
        line(u,top,u,bottom,coral,1.5,'3 3');
        add('path',{d:'M'+(u-4)+' '+(top-5)+'h8l-4 6Z',fill:coral});
      }
      position = text(12,198,'',ink,12,'start',650);
      detail = text(width-12,198,label('mark')+' '+settings.start+' %',
        axis === 'x' ? mint : subdued,12,'end');
      tracking = line(0,top-4,0,bottom+3,ink,1.2);
      marker = add('circle',{r:4.7,stroke:'#0b212a','stroke-width':2,fill:ink});
      cursor(point);
    }

    function cursor(sample) {
      if (!sample || !samples) return;
      point = sample;
      const u = sample[axis], fault = sample.phase === 'fault';
      const setup = sample.phase === 'setup';
      const values = {
        [mode]: sample[key], target:sample.target,
        limit:sample.phase === 'protected' ? settings.force : null,
        reference:saved ? read(saved,axis,u,key) : null
      };
      const readout = [];
      for (const row of legend) {
        const v=values[row.name], display=setup || v == null ? '—' : number(v,1);
        row.value.textContent = display;
        readout.push(label(row.name)+' '+display);
      }
      const px=x(u);
      tracking.setAttribute('x1',px);
      tracking.setAttribute('x2',px);
      marker.setAttribute('visibility',setup ? 'hidden' : 'visible');
      marker.setAttribute('cx',px);
      marker.setAttribute('cy',y(sample[key]));
      marker.setAttribute('fill',fault ? coral : ink);
      const loc = axis === 'x' ? label('travel')+' '+number(u,1)+' %' :
        label('time')+' '+number(u,2)+' s';
      if (axis === 't') detail.textContent=label('travel')+' '+number(sample.x,1)+' %';
      position.textContent = loc + (fault ? ' · '+label('stopped') : '');
      position.setAttribute('fill',fault ? coral : ink);
      // A late setup mark can be beyond the simulated stop. Scrubbing stays on the run.
      svg.setAttribute('aria-valuemax',Math.max(last(samples)[axis], u));
      svg.setAttribute('aria-valuenow',u);
      svg.setAttribute('aria-valuetext',[position.textContent,...readout].join(', '));
    }

    function plot(run, config, referenceRun, lang='de', channel='speed') {
      mode=channel;
      samples=run.samples;
      point=samples[0];
      saved=referenceRun?.samples?.length ? referenceRun.samples : null;
      settings=config;
      axis=mode === 'clamp' ? 't' : 'x';
      key=mode === 'speed' ? 'v' : mode;
      const locale = Math.max(0,['de','en','zh'].indexOf(lang));
      label = name => words[name][locale];
      number = (v,places) => {
        const str = String(+v.toFixed(places));
        return locale === 0 ? str.replace('.',',') : str;
      };
      draw();
    }

    function seek(value) {
      const at = bound(value,0,last(samples)[axis]);
      onSeek(axis === 't' ? at : read(samples,'x',at,'t'));
    }
    function drag(event) {
      const box = svg.getBoundingClientRect();
      if (box.width) seek(((event.clientX-box.left)*width/box.width-left)*fullScale/(width-18-left));
    }
    svg.addEventListener('pointerdown', event => {
      if (!samples || event.button !== 0 || !event.isPrimary) return;
      live = event.pointerId;
      svg.setPointerCapture(live);
      drag(event);
    });
    svg.addEventListener('pointermove',event => {
      if (event.pointerId === live) drag(event);
    });
    svg.addEventListener('lostpointercapture',() => { live=undefined; });
    svg.addEventListener('keydown', event => {
      if (!samples) return;
      const step = axis === 't' ? 0.01 : 1;
      const deltas = { ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1,PageUp:10,PageDown:-10 };
      if (event.key === 'Home') onSeek(0);
      else if (event.key === 'End') seek(last(samples)[axis]);
      else if (Object.hasOwn(deltas,event.key)) seek(point[axis]+step*deltas[event.key]);
      else return;
      event.preventDefault();
    });
    function resize() {
      const next = Math.max(260,svg.clientWidth || host.clientWidth || 320);
      if (next !== width) { width=next; draw(); }
    }
    const observer = new ResizeObserver(resize);
    observer.observe(svg);
    return { plot, cursor, destroy:() => { observer.disconnect(); svg.remove(); } };
  }
  // One shared protection-time axis. Keep the final interval visible even
  // with zero travel (stall/obstruction), without drawing contact or clamp.
  function mountGuard(host, onSeek) {
    const [force, speed] = host.querySelectorAll('svg');
    const ticks = [...host.querySelectorAll('.ticks span')];
    let span, focus, rulers, pointer, label, number, x;
    const set = (id, value) => { document.getElementById(id).textContent = value; };
    const ms = p => Math.round((p.t - span.start) * 1000);
    function path(chart, d, stroke, weight, dash='none') {
      const node = document.createElementNS(chart.namespaceURI, 'path');
      node.setAttribute('d', d);
      node.setAttribute('stroke', stroke);
      node.setAttribute('stroke-width', weight);
      node.setAttribute('stroke-dasharray', dash);
      node.setAttribute('fill', 'none');
      node.setAttribute('vector-effect', 'non-scaling-stroke');
      chart.append(node);
      return node;
    }
    function plot(guard, mark, limit, translate, format) {
      span = guard;
      focus = mark;
      host.hidden = !span;
      if (!span) return;
      label = translate;
      number = format;
      const duration = span.end - span.start;
      x = t => round(600 * (t - span.start) / duration);
      host.setAttribute('aria-label', label('traceSeek'));
      host.setAttribute('aria-valuemax', Math.round(duration * 1000));
      set('capValue', limit);
      ticks.forEach((tick,i) => { tick.textContent = Math.round(duration * 250 * i); });
      rulers = [];
      for (const chart of [force, speed]) {
        chart.replaceChildren();
        const y = v => round(100 - 100 * v / (chart === force ? 100 : 60));
        for (let i=1; i<=3; i++) path(chart, 'M'+(150*i)+' 0v100 M0 '+(25*i)+'h600','#284650',1);
        // Only highlight an actual deficit. Programmed braking never qualifies.
        for (const [i,p] of span.points.entries()) {
          if (p.v >= p.target) continue;
          const band = document.createElementNS(chart.namespaceURI, 'rect');
          band.setAttribute('x', x(p.t));
          band.setAttribute('width', x(span.points[i+1]?.t ?? span.end) - x(p.t));
          band.setAttribute('height', 100);
          band.setAttribute('fill', p.demand === null ? '#69482b' : '#653338');
          chart.append(band);
        }
        // Values are held over [t_i, t_i+1). Do not extrapolate demand
        // through a trapped part or join the discrete steps diagonally.
        const trace = key => span.points.reduce((str, p, i) => {
          if (p[key] == null) return str;
          const lead = i === 0 ? 'M0 ' : 'V';
          return str + lead + y(p[key]) + 'H' + x(span.points[i+1]?.t ?? span.end);
        }, '');
        path(chart, trace(chart === force ? 'drive' : 'v'), mint, 3.2);
        path(chart, trace(chart === force ? 'demand' : 'target'), ink, 1.6, '7 4');
        if (chart === force) path(chart, 'M0 '+y(limit)+'H600', amber, 2, '2 4');
        path(chart, 'M'+x(focus.t)+' 0v100', span.loss ? coral : lavender, 2, '4 3');
        rulers.push(path(chart,'',ink,1.3));
      }
    }
    function cursor(sample) {
      if (!span || !sample) return;
      // Outside the protected phase show a labelled bookmark, never values
      // from approach, a late setup mark or the subsequent clamp cycle.
      const atBlock = span.block?.phase === 'fault' && sample.t === span.end;
      const pinned = sample.phase !== 'protected' && !atBlock;
      const p = pinned ? focus : sample;
      for (const ruler of rulers) ruler.setAttribute('d', 'M'+x(p.t)+' 0v100');
      const pos = (pinned ? label('bookmark')+' ' : '') + ms(p)+' ms · '+number(p.x,1)+' %';
      set('guardCursor',pos);
      const need = p.demand ?? '—';
      set('need',need);
      set('used',p.drive);
      set('targetV',number(p.target,1));
      set('usedV',number(p.v,1));
      host.dataset.loss = String(p.v<p.target);
      host.setAttribute('aria-valuenow',ms(p));
      host.setAttribute('aria-valuetext',[pos,label('demand')+' '+need,label('drive')+' '+p.drive,
        label('targetV')+' '+number(p.target,1),label('actual')+' '+number(p.v,1)].join(', '));
    }
    // The usual right edge belongs to contact or timeout. Only include it
    // when it is itself the obstruction marker.
    const seekEnd = () => span.block?.phase === 'fault' ? span.end : span.end - 1e-8;
    function drag(event) {
      if (!span) return;
      const box = force.getBoundingClientRect();
      if (box.width) {
        const f = bound((event.clientX-box.left)/box.width, 0, 1);
        onSeek(f === 1 ? seekEnd() : Math.min(seekEnd(), span.start + (span.end-span.start)*f));
      }
    }
    host.addEventListener('pointerdown', event => {
      if (!span || event.button!==0 || !event.isPrimary) return;
      pointer = event.pointerId;
      host.setPointerCapture(pointer);
      drag(event);
    });
    host.addEventListener('pointermove',event => { if (pointer===event.pointerId) drag(event); });
    host.addEventListener('lostpointercapture',() => { pointer=undefined; });
    host.addEventListener('keydown', event => {
      if (!span) return;
      const points = span.points;
      const value = Number(host.getAttribute('aria-valuenow'));
      if (event.key==='Home') onSeek(span.start);
      else if (event.key==='End') onSeek(seekEnd());
      else if (['ArrowRight','ArrowUp'].includes(event.key)) {
        onSeek(points.find(p=>ms(p)>value)?.t ?? seekEnd());
      } else if (['ArrowLeft','ArrowDown'].includes(event.key)) {
        onSeek(points.findLast(p=>ms(p)<value)?.t ?? span.start);
      } else return;
      event.preventDefault();
    });
    return { plot, cursor };
  }

  window.TTKScope = { release:'m01-061', mount, mountGuard };
})();
