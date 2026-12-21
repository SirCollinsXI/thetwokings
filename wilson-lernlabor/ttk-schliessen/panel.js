/* TTK M01 · one clock for the geometry, curves and all readings. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const all = selector => [...document.querySelectorAll(selector)];
  const set = (id, value) => { $(id).textContent = value; };
  const last = items => items[items.length - 1];
  const M = window.TTKModel, Lab = window.TTKLab, Trend = window.TTKTrend;
  const qs = new URLSearchParams(location.search);
  // Read the same preference as the homepage, without changing browser data.
  const systemTheme = matchMedia('(prefers-color-scheme: dark)');
  function applyTheme() {
    let choice;
    try { choice = localStorage.getItem('ttk-home-theme'); } catch { /* Private or local context. */ }
    document.documentElement.dataset.theme = choice === 'light' || choice === 'dark'
      ? choice : systemTheme.matches ? 'dark' : 'light';
  }
  applyTheme();
  if (systemTheme.addEventListener) systemTheme.addEventListener('change', applyTheme);
  else if (systemTheme.addListener) systemTheme.addListener(applyTheme);
  window.addEventListener('storage', event => {
    if (event.key === 'ttk-home-theme' || event.key === null) applyTheme();
  });
  window.addEventListener('pageshow', applyTheme);
  if (qs.get('embed')==='1' && window.parent!==window) {
    $('back').addEventListener('click',event=>{
      const frame=window.frameElement;
      if (frame?.id==='closure-frame') {
        event.preventDefault();
        frame.ownerDocument.getElementById('dialog-close').click();
      }
    });
    document.addEventListener('keydown',e=>{ if(e.key==='Escape') $('back').click(); });
  }
  // Only the two known guest entries have a different return path. Never accept a URL.
  const source = qs.get('from');
  const night = qs.get('mode')==='probe' && qs.get('embed')!=='1' &&
    (source==='nachtschicht' || source==='nachtschicht-preview');
  const languages = ['de','en','zh'];
  let lang = languages.includes(qs.get('lang')) ? qs.get('lang') : 'de';
  $('returnLab').href='./?lang='+lang+'#lab/cycle/close';
  if (qs.get('embed')==='1' && window.parent!==window) {
    $('returnLab').onclick=e=>{ e.preventDefault(); $('back').click(); };
  }
  const release = 'm01-062';
  const dependencies = [M, Lab, Trend, window.TTKScope, window.TTKMachine, window.TTKSection];
  const css = getComputedStyle(document.documentElement).getPropertyValue('--m01-release').trim();
  if (document.body.dataset.release!==release || css!==release ||
      window.TTKWordsRelease!==release || dependencies.some(dep=>dep?.release!==release)) {
    const note=$('updateNote');
    if (note && window.TTKWords?.update) {
      note.lang=lang;
      note.textContent=window.TTKWords.update[languages.indexOf(lang)];
      note.hidden=false;
    }
    return;
  }
  const text = (key, ...args) => key ? window.TTKWords[key][languages.indexOf(lang)].replace(/\{(\d+)\}/g, (_,i)=>args[i]) : '';
  const number = (n,d=0) => n.toFixed(d).replace('.',lang === 'de' ? ',' : '.');
  const sec = cs => number(cs/100,2)+' s';
  const size = (key,value) => key==='timeout' ? sec(value) : number(value)+(key==='start'?' %':'');
  const section = window.TTKSection.mount($('sectionView'));
  const scope = window.TTKScope.mount($('plot'), t=>seek(t));
  const guard = window.TTKScope.mountGuard($('guardTrace'), t=>seek(t));
  let activeField = 'force', bookmark = null;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const storage = 'ttk.m01.reference.v1';
  const fields = {
    start:[0,99], force:[1,100], speed:[20,60], timeout:[1,500],
    tool:['guide','slide'], scenario:['clean','obstacle','film','paper','wear']
  };
  const slots = {1:['start'],2:['force'],3:['timeout'],4:[],5:[],6:['start'],
    free:['tool','scenario','start','speed','force','timeout']};
  let saved = null, saveMessage = '', memoryOnly = false;
  try { saved = Lab.validate(JSON.parse(localStorage.getItem(storage))); } catch { /* Optional, private mode. */ }
  let machine, in3d = false, missingGL = false;
  let step = 1, settings = Lab.lesson(1), result, run, sample, channel = 'speed';
  let pausedLesson, freeSettings, tested = false, finished = false, showTip = false, trendData = null;
  let playing = false, position = 0, rate = 1, frame = 0, lastFrame;
  const isFree = ()=>step==='free';
  let demo = null;

  function translate() {
    document.documentElement.lang = lang==='zh' ? 'zh-Hans' : lang;
    document.title = 'TTK M01 · '+text('title');
    $('back').href = (location.protocol==='file:'?'https://thetwokings.de/wilson-lernlabor/':'./')+'?lang='+lang+'#lab/cycle/close';
    for (const n of all('[data-i]')) n.textContent = text(n.dataset.i);
    if (night) {
      const preview = source==='nachtschicht-preview' ? '&from=homepage-preview' : '';
      $('back').href = 'nachtschicht?lang='+lang+preview+'#fall-2';
      $('back').querySelector('span').textContent = text('nightBack');
    }
    for (const b of all('[data-lang]')) b.setAttribute('aria-pressed',String(b.dataset.lang===lang));
    for (const [id,label] of [['position','seek'],['rate','rate'],['homeCamera','camera']]) {
      $(id).setAttribute('aria-label',text(label));
      $(id).title=text(label);
    }
    $('terms').replaceChildren();
    for (const [name,key] of [['start','defStart'],['force','defForce'],['timeout','defTimeout'],['clamp','defClamp'],['wear','defWear']]) {
      const dt=document.createElement('dt'), dd=document.createElement('dd'), pair=document.createElement('div');
      dt.textContent=text(name); dd.textContent=text(key);
      pair.append(dt,dd); $('terms').append(pair);
    }
  }

  function view(whole) {
    $('machineView').hidden=!whole;
    if (whole && !machine && !missingGL) {
      try { machine = window.TTKMachine.mount($('machineView')); }
      catch { machine = null; }
      if (!machine) missingGL = true;
    }
    in3d = whole && !!machine;
    $('sectionView').hidden=in3d;
    $('machineView').hidden=!in3d;
    $('homeCamera').hidden=!in3d;
    $('slice').setAttribute('aria-pressed',String(!in3d));
    $('whole').setAttribute('aria-pressed',String(in3d));
    $('viewHelp').hidden=!in3d && !(whole && missingGL);
    set('viewHelp',text(missingGL?'fallback':'drag'));
    if (demo) paint(demo.point);
    else if (sample) paint(sample);
  }

  function paint(p) {
    const scene=demo ? demo.settings : settings;
    (in3d?machine:section).render(p,scene,lang);
    const paper=scene.scenario==='paper';
    $('filmDetail').hidden=!paper && scene.scenario!=='film';
    if (!$('filmDetail').hidden) {
      $('filmJaw').setAttribute('x',String(43-Math.min(60,(100-p.x)*60)));
      $('fold').setAttribute('display',paper?'inline':'none');
      $('tape').setAttribute('display',paper?'none':'inline');
      set('detailLabel',text(paper?'paperDetail':'filmDetail'));
    }
    if (!demo) {
      sample=p;
      scope.cursor(p);
      if (isFree()) guard.cursor(p);
    }
    $('state').dataset.phase=p.phase;
    set('state',text(demo && p.t===0?'tourReady':p.phase==='clamp'?'clampPhase':p.phase));
    set('travel',number(p.x,1)+' %');
    set('actual',number(p.v,1));
    set('drive',number(p.drive));
    set('clamp',number(p.clamp)+' %');
    if (demo) { demo.point=p; return; }
    set('clock',p.phase==='setup'?'—':number(position,2)+' s');
    $('position').value=Math.round(1000*position/last(run.samples).t);
    fill($('position'));
    $('position').setAttribute('aria-valuetext',text('travel')+' '+number(p.x,1)+' %');
  }
  function recorded() {
    if (isFree() && saved && settings.tool===saved.tool) return M.run(saved);
    if (step===4 || step===5) return M.run({...settings,scenario:'clean'});
    return null;
  }
  function trace() {
    for (const b of all('[data-curve]')) b.setAttribute('aria-pressed',String(channel===b.dataset.curve));
    scope.plot(run,settings,recorded(),lang,channel);
    if (isFree()) controller();
    if (sample) scope.cursor(sample);
    set('scopeNote',text(tested?'recorded':'predicted')+' · '+text('scopeHelp'));
  }
  function controls() {
    const action = playing ? 'pause' : demo ? demoAction() : !isFree() && !tested ? 'tourStart' : 'play';
    $('play').setAttribute('aria-label',text(action));
    $('play').title=text(action);
    if (demo) {
      set('playText',text(action));
      describeDemo();
    }
    $('playIcon').setAttribute('d',playing?'M6 4h4v16H6zM14 4h4v16h-4z':'M7 4L20 12L7 20Z');
    set('rate',String(rate).replace('.',lang==='de'?',':'.')+'×');
    $('run').disabled=playing;
    set('cycle',text(playing?'pause':tested && !finished?'resume':'run'));
  }
  function stop() {
    cancelAnimationFrame(frame);
    playing=false;
    controls();
  }
  function seek(t) {
    stop();
    position=Math.max(0,Math.min(last(run.samples).t,t));
    paint(M.at(run,position));
    if (tested && !finished && position>=last(run.samples).t) complete();
  }
  function complete() {
    stop();
    position=last(run.samples).t;
    paint(M.at(run,position));
    finished=true;
    controls(); feedback();
  }
  function animate(now) {
    if (!playing) return;
    if (lastFrame!=null) position+=Math.min(.1,(now-lastFrame)/1000)*rate;
    lastFrame=now;
    if (position>=last(run.samples).t) { complete(); return; }
    paint(M.at(run,position));
    frame=requestAnimationFrame(animate);
  }
  function play() {
    if (reduced.matches) { complete(); return; }
    lastFrame=null; playing=true; controls();
    frame=requestAnimationFrame(animate);
  }
  function test() {
    stop(); tested=true; finished=false; showTip=false; position=0;
    result=Lab.trial(step,settings);
    run=Lab.view(step,result);
    trace(); paint(run.samples[0]); feedback(); play();
  }
  function preview() {
    tested=false; finished=false; showTip=false; stop();
    result=Lab.trial(step,settings);
    run=Lab.view(step,result);
    trace();
    if (isFree() && bookmark && activeField!=='start') {
      position=bookmark.t;
      paint(bookmark);
    } else if (step===1 || step===6 || isFree()) {
      // The setup view is a static clearance check at the chosen mark.
      position=Math.min(run.entry,settings.start)/80;
      paint({x:settings.start,t:position,phase:'setup',drive:0,clamp:0,target:0,v:0});
    } else {
      position=0;
      paint({...run.samples[0],phase:'setup',v:0,drive:0});
    }
    feedback();
  }
  function fill(input) {
    const pct=100*(Number(input.value)-Number(input.min))/(Number(input.max)-Number(input.min));
    input.style.setProperty('--pct',pct+'%');
  }
  function create(tag,props={}) {
    return Object.assign(document.createElement(tag),props);
  }
  function clearTrend() {
    trendData=null;
    $('trendChart').replaceChildren();
  }
  function renderTrend() {
    $('trendBox').hidden=!isFree();
    const chart=$('trendChart');
    chart.replaceChildren();
    if (!isFree() || !trendData) return;
    for (const item of trendData.rows) {
      const state=item.outcome!=='closed'?'stop':item.slowed?'slow':'good';
      const row=create('div',{className:'trend-row'+(item.variant===0?' group-start':'')});
      row.dataset.group=item.group;
      row.dataset.state=state;
      row.dataset.outcome=item.outcome;
      row.dataset.clamp=String(item.clamp);
      const label=create('span',{className:'trend-label',
        textContent:text(item.group==='reference'?'trendReference':'trendCurrent')+' '+(item.variant+1)});
      const time=create('span',{className:'trend-track trend-time'});
      const peak=create('span',{className:'trend-track trend-peak'});
      time.append(create('i'));
      peak.append(create('i'));
      time.firstChild.style.width=(100*item.time/trendData.maxTime).toFixed(1)+'%';
      peak.firstChild.style.width=(100*item.peak/trendData.maxPeak).toFixed(1)+'%';
      const status=create('span',{className:'trend-status',textContent:text('trend'+state[0].toUpperCase()+state.slice(1))});
      row.title=text('trendTime')+' '+number(item.time,3)+' s · '+text('trendPeak')+' '+number(item.peak);
      row.setAttribute('aria-label',label.textContent+' · '+row.title+' · '+status.textContent);
      row.append(label,time,peak,status);
      chart.append(row);
    }
  }
  function selectField(key) {
    activeField=key;
    for (const b of all('[data-parameter]')) {
      const field=b.dataset.parameter;
      b.querySelector('b').textContent=size(field,settings[field]);
      b.setAttribute('aria-pressed',String(field===key));
      b.setAttribute('aria-controls','adjust-'+field);
      $('adjust-'+field).hidden=field!==key;
    }
  }

  function controller() {
    selectField(activeField);
    const span=M.protection(run,result.ref.runs[settings.variant]);
    set('modelOnly',text(tested?'modelRun':'modelOnly'));
    bookmark=span && (span.loss || span.block || span.peak);
    guard.plot(span,bookmark,settings.force,text,number);
    if (sample) guard.cursor(sample);
    const status= $('finding');
    const blocked=run.outcome==='blocked';
    const timedOut=run.outcome==='timeout';
    const drag=span?.drag;
    const event=!span ? 'late' : blocked ? 'jam' : span.loss ? 'under' :
      timedOut ? 'timeLimit' : drag ? 'masked' : 'matched';
    status.dataset.event=event;
    let reason='';
    if (!span) reason=text('lateBody',run.entry);
    else if (span.loss) {
      const p=span.loss;
      reason=text('lossAt',Math.round((p.t-span.start)*1000),p.x,p.demand,p.drive,
        number(p.target,1),number(p.v,1));
      if (timedOut) reason+=' '+text('timeLimit')+'.';
    } else if (timedOut) reason=text('timeOnly');
    else if (!drag && !blocked) reason=text('fullSpeed',span.peak.demand,settings.force);
    if (blocked) reason+=' '+text(settings.scenario==='film'?'filmWhy':settings.scenario==='paper'?'paperWhy':'good4');
    if (drag) reason+=' '+text('dragCheck',drag.point.x,drag.normal,drag.point.demand);
    $('cover').hidden=!span;
    const passed=result.batch.filter(cycle=>cycle.outcome==='closed' && !cycle.slowed).length;
    set('cover',text('fullTravel',passed));
    set('diagnosis',text(event));
    set('reason',reason);
    $('locate').hidden=!span;
    set('locate',text(span?.loss?'findLoss':span?.block?'findBlock':'findPeak'));
    set('openSetup',text(settings.tool)+' · '+text(settings.scenario)+'  ↓');
    set('toControl','↑  '+text('guard'));
    set('stationBack','↑  '+text('guard'));
  }

  function buildFields() {
    $('fields').replaceChildren();
    $('adjustments').replaceChildren();
    for (const k of slots[step]) {
      const group=create('div',{className:'field'}), label=create('label',{htmlFor:k,textContent:text(k)});
      if (isFree() && typeof fields[k][0]==='number') {
        group.id='adjust-'+k;
        $('adjustments').append(group);
      } else $('fields').append(group);
      if (typeof fields[k][0]==='string') {
        const select=create('select',{id:k});
        for (const value of fields[k]) select.append(create('option',{value,textContent:text(value)}));
        select.value=settings[k];
        select.onchange=()=>{
          settings[k]=select.value;
          if (k==='tool') activeField='start';
          saveMessage=''; clearTrend(); preview();
        };
        group.append(label,select);
        continue;
      }
      const [min,max]=fields[k];
      const input=create('input',{id:k,type:'range',min,max,step:1,value:settings[k]});
      const output=create('output',{textContent:size(k,settings[k])});
      output.setAttribute('for',k);
      input.setAttribute('aria-valuetext',output.textContent);
      const change=()=>{
        settings[k]=input.valueAsNumber;
        output.textContent=size(k,settings[k]);
        input.setAttribute('aria-valuetext',output.textContent);
        fill(input); saveMessage=''; clearTrend(); preview();
      };
      input.oninput=change;
      const nudge=delta=>{
        const b=create('button',{textContent:delta===1?'+':'−'});
        b.setAttribute('aria-label',text(k)+' '+b.textContent);
        b.onclick=()=>{ input.value=settings[k]+delta; change(); };
        return b;
      };
      const row=create('div',{className:'field-head'}), adjust=create('div',{className:'adjust'});
      row.append(label,output);
      adjust.append(nudge(-1),input,nudge(1));
      group.append(row,adjust); fill(input);
    }
  }
  function report() {
    const area=$('results'); area.replaceChildren();
    if ((step===2 && finished) || step===3) {
      const runs=step===3 ? result.ref.runs : result.batch;
      area.append(create('b',{textContent:text(step===3?'needed':'peakList')}));
      const cells=create('div',{className:'batch'});
      for (const r of runs) {
        const bad=step===3 ? r.protectionTime>settings.timeout/100+1e-8 : r.slowed;
        const value=step===3 ? number(r.protectionTime,3)+' s' : number(r.peak);
        cells.append(create('span',{textContent:(bad?'× ':'✓ ')+value,className:bad?'bad':''}));
      }
      area.append(cells);
    }
    if ((step===4||step===5) && !finished) {
      area.append(create('b',{textContent:text('compare')+' · '+size('start',settings.start)+' / '+settings.force+' / '+sec(settings.timeout)}));
    }
    if (finished && isFree() && run.outcome!=='late') {
      area.append(create('b',{textContent:text('runTime')+' '+number(run.protectionTime,3)+' s · '+text('peak')+' '+number(run.peak)}));
    }
  }
  function memory() {
    $('reference').hidden=!isFree();
    if (!isFree()) return;
    $('saveRef').disabled=!(finished && Lab.canSave(settings,run));
    set('saveRef',text(saved?'substitute':'save'));
    $('erase').disabled=$('loadRef').disabled=!saved;
    let message=text('noRef');
    if (saved) {
      message=[text(saved.tool), text('start')+' '+size('start',saved.start),
        text('speed')+' '+saved.speed, text('force')+' '+saved.force, sec(saved.timeout)].join(' · ');
      if (settings.tool!==saved.tool) message+=' · '+text('otherTool');
      else if (settings.start!==saved.start || settings.speed!==saved.speed) message+=' · '+text('mismatch');
    }
    set('memory',message);
    set('saveState',text(saveMessage || (memoryOnly?'volatile':'')));
  }
  function feedback() {
    report();
    memory();
    const passed=finished && result.pass;
    const completeStep=!isFree() && passed;
    $('panel').dataset.passed=String(passed);
    // Do not reveal where the sample stops before the trial.
    $('position').disabled=step===4 && !tested;
    $('graph').hidden=!!demo || (step===4 && !tested);
    $('station').dataset.outcome=finished?run.outcome:'idle';
    $('answers').replaceChildren();
    $('advice').replaceChildren();
    $('advice').hidden=!finished && !showTip;
    $('advice').dataset.tone=passed?'ok':(finished && (!result.answers.length || result.wrong)?'bad':'');
    if (finished) {
      const title=text(result.title,run.entry);
      if (title) $('advice').append(create('strong',{textContent:title}));
      const params = {
        missBody:[run.entry,run.entry-5], lateBody:[run.entry], good1:[settings.start],
        good2:[settings.force, settings.force-1, settings.speed, number(result.dip?.[1]??0,1)],
        good3:[number(settings.timeout/100,2)]
      };
      if (result.body) $('advice').append(document.createTextNode(text(result.body,...(params[result.body]||[]))));
      for (const id of result.answers) {
        const button=create('button',{textContent:text(id)});
        button.dataset.answer=id;
        button.onclick=()=>{
          stop();
          result=Lab.answer(step,result,id);
          if (result.nextFilm) {
            enter(4,{...settings,scenario:'film'});
            $('question').focus();
            return;
          }
          if (step===1 && result.pass) {
            position=last(run.samples).t;
            run=Lab.view(step,result);
            channel='clamp';
            trace();
            finished=false;
            feedback();
            play();
          } else complete();
        };
        $('answers').append(button);
      }
    }
    if (showTip) {
      const clue=step===2 ? result.ref.minForce : step===3 ? number(result.ref.minTimeout/100,2) : run.entry;
      $('advice').append(create('p',{textContent:text('hint'+step,clue)}));
    }
    set('run',text(finished?'retry':step===2||step===3?'batch':'run'));
    $('run').hidden=completeStep || (finished && result.answers.length>0);
    $('next').hidden=!completeStep;
    set('next',text(step===6?'finish':'next')+'  →');
    $('hint').hidden=completeStep || showTip || ![1,2,3,6].includes(step) || (finished && result.answers.length>0);
    set('hint',text('tip'));
    [...$('progress').children].forEach((el,i)=>{
      el.className=i+1<step || (i+1===step && passed) ? 'done' : i+1===step?'current':'';
    });
  }
  function labels() {
    $('control').hidden=$('stationBack').hidden=$('toControl').hidden=!isFree();
    $('control').parentElement.classList.toggle('controlled',isFree());
    $('watch').setAttribute('aria-pressed','false');
    $('learn').setAttribute('aria-pressed',String(!isFree()));
    $('manual').setAttribute('aria-pressed',String(isFree()));
    $('panel').dataset.step=step;
    $('panel').parentElement.dataset.lesson=step;
    $('panel').classList.toggle('free',isFree());
    $('progress').hidden=$('mould').hidden=isFree();
    set('mould','M0'+(settings.tool==='guide'?'1':'2')+' · '+text(settings.tool));
    const filmCheck=step===4 && settings.scenario==='film';
    set('step',isFree()?'TTK M01 · '+text('manual'):text('step')+' 0'+step+(step===4?(filmCheck?'B':'A'):'')+' / 06');
    set('question',text(filmCheck?'filmQ':isFree()?'free':'q'+step));
    set('instruction',text(filmCheck?'filmI':isFree()?'ifree':'i'+step));
    buildFields();
    renderTrend();
  }
  function enter(next,preset) {
    step=next;
    settings=preset ? {...preset} : Lab.lesson(step,settings);
    channel='speed';
    saveMessage='';
    clearTrend();
    labels(); preview();
  }
  function changeMode(free) {
    if (free===isFree()) return;
    stop();
    if (free) {
      pausedLesson={step,settings,result,finished,tested,channel,position,sample,showTip};
      enter('free',freeSettings);
    } else {
      freeSettings={...settings};
      if (!pausedLesson) { enter(1);return; }
      ({step,settings,result,finished,tested,channel,position,sample,showTip}=pausedLesson);
      run=Lab.view(step,result);
      labels(); trace(); paint(sample); feedback(); controls();
    }
  }
  for (const b of all('[data-lang]')) b.onclick=()=>{
    lang=b.dataset.lang;
    try {
      const url=new URL(location.href);
      url.searchParams.set('lang',lang);
      history.replaceState(null,'',url);
    } catch { /* Local files may disallow history changes. */ }
    translate();
    if (!demo) { labels(); trace(); feedback(); }
    controls(); view(in3d);
  };
  for (const b of all('[data-curve]')) b.onclick=()=>{ channel=b.dataset.curve; trace(); };
  for (const b of all('[data-parameter]')) b.onclick=()=>selectField(b.dataset.parameter);
  $('locate').onclick=()=>{ if (bookmark) seek(bookmark.t); };
  $('cycle').onclick=()=>{
    if (playing) stop();
    else if (tested && !finished) play();
    else test();
  };
  $('openSetup').onclick=()=>{ $('tool').focus(); $('panel').scrollIntoView({block:'start'}); };
  $('openStation').onclick=()=>{ $('slice').focus(); $('station').scrollIntoView({block:'start'}); };
  $('stationBack').onclick=$('toControl').onclick=()=>{ $(activeField).focus(); $('control').scrollIntoView({block:'start'}); };
  function borderline() {
    const example=Lab.lesson('free');
    example.force=M.reference(example).minForce-1;
    activeField='force';
    enter('free',example);
  }
  $('borderline').onclick=borderline;
  $('slice').onclick=()=>view(false);
  $('whole').onclick=()=>view(true);
  $('homeCamera').onclick=()=>machine?.reset();
  $('run').onclick=test;
  $('trendRun').onclick=()=>{ trendData=Trend.series(settings); renderTrend(); };
  // A demonstration owns its clock and geometry. No trial, score, or
  // reference write is triggered by its transport, even on a replay.
  function demoAction() {
    if (demo.index===demo.stops.length) return 'tourAgain';
    if (demo.t>0 && demo.t!==demo.stops[demo.index-1]?.t) return 'resume';
    return demo.index ? 'tourForce' : 'tourStart';
  }
  function describeDemo() {
    const kind=demo.settings.scenario;
    const finished=demo.index===demo.stops.length;
    const title=finished ? {clean:'demoClamped',film:'filmFound',paper:'paperFound'}[kind]
      : demo.index ? (playing || demo.t>demo.stops[0].t ? 'demoRising' : 'demoContact') : {clean:'demoClean',film:'demoFilm',paper:'demoPaper'}[kind];
    const body=finished && kind!=='clean' ? kind+'Why' :
      !finished && kind!=='clean' ? 'probeBody' : title+'Body';
    if ($('tourTitle').textContent!==text(title)) {
      set('tourTitle',text(title));
      set('tourBody',text(body));
    }
    set('practice',text((isFree()?pausedLesson:step!==1 || tested || settings.start!==78)?'returnPractice':'practice'));
  }
  function demonstrate(kind) {
    stop();
    demo={...Lab.demonstration(kind),index:0,t:0};
    const board=$('station').parentElement;
    board.classList.add('showcase');
    board.classList.remove('controlled');
    $('control').hidden=$('stationBack').hidden=$('panel').hidden=$('graph').hidden=true;
    $('tour').hidden=$('playText').hidden=false;
    $('watch').setAttribute('aria-pressed','true');
    for (const id of ['learn','manual']) $(id).setAttribute('aria-pressed','false');
    for (const b of all('[data-probe]')) b.setAttribute('aria-pressed',String(kind===b.dataset.probe));
    $('station').dataset.outcome='idle';
    paint(demo.run.samples[0]); controls();
  }
  function showWorkspace(free) {
    if (demo) {
      stop();
      demo=null;
      $('station').parentElement.classList.remove('showcase');
      $('tour').hidden=$('playText').hidden=true;
      $('panel').hidden=false;
      $('watch').setAttribute('aria-pressed','false');
      labels(); trace(); paint(sample); feedback(); controls();
    }
    changeMode(free);
  }
  function demoFrame(now) {
    if (!demo || !playing) return;
    const halt=demo.stops[demo.index];
    if (reduced.matches) demo.t=halt.t;
    else if (lastFrame!=null) demo.t+=Math.min(.1,(now-lastFrame)/1000)*0.55;
    lastFrame=now;
    if (demo.t>=halt.t) {
      demo.t=halt.t;
      demo.index++;
      paint(halt);
      stop();
      return;
    }
    paint(M.at(demo.run,demo.t));
    frame=requestAnimationFrame(demoFrame);
  }
  function playDemo() {
    if (demo.index===demo.stops.length) demonstrate(demo.settings.scenario);
    lastFrame=null; playing=true; controls();
    demoFrame(performance.now());
  }
  $('watch').onclick=()=>{ if (!demo) demonstrate('clean'); };
  for (const b of all('[data-probe]')) b.onclick=()=>{
    if (demo?.settings.scenario!==b.dataset.probe) demonstrate(b.dataset.probe);
  };
  $('practice').onclick=()=>{
    showWorkspace(false);
    $('question').focus({preventScroll:true});
    $('station').scrollIntoView({block:'start'});
  };
  $('learn').onclick=()=>showWorkspace(false);
  $('manual').onclick=()=>showWorkspace(true);
  $('restart').onclick=()=>{ activeField='force'; enter(isFree()?'free':1); };
  $('hint').onclick=()=>{ showTip=true; feedback(); };
  $('next').onclick=()=>{
    if (!(finished && result.pass)) return;
    if (step===6) {
      freeSettings={...settings};
      changeMode(true);
    } else enter(step+1);
    if (matchMedia('(max-width:900px)').matches) $(isFree()?'control':'station').scrollIntoView({block:'start'});
  };
  $('saveRef').onclick=()=>{
    if (!finished || !Lab.canSave(settings,run)) return;
    saved={...settings};
    try {
      localStorage.setItem(storage,JSON.stringify({version:1,settings:saved}));
      memoryOnly=false;
    } catch { memoryOnly=true; }
    saveMessage=memoryOnly?'volatile':'saved';
    memory(); trace();
  };
  $('loadRef').onclick=()=>{ if (saved) enter('free',saved); };
  $('erase').onclick=()=>{
    try {
      localStorage.removeItem(storage);
      saveMessage='erased';
    } catch { saveMessage='eraseError'; if (!memoryOnly) { memory(); return; } }
    saved=null; memoryOnly=false; memory(); trace();
  };
  $('play').onclick=()=>{
    if (playing) stop();
    else if (demo) playDemo();
    else if (!tested && !isFree()) { demonstrate('clean'); playDemo(); }
    else if (!tested) test();
    else {
      if (position>=last(run.samples).t) position=0;
      play();
    }
  };
  $('position').oninput=e=>seek(last(run.samples).t*e.target.valueAsNumber/1000);
  $('rate').onclick=()=>{ rate=rate===1 ? .5 : rate===.5 ? .25 : 1;controls(); };
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) stop(); });
  for (let i=0;i<6;i++) $('progress').append(create('span'));
  translate();
  if (qs.get('mode')==='control') borderline();
  else if (qs.get('mode')==='film') enter('free',{...Lab.lesson('free'),scenario:'film',force:40,timeout:90});
  else {
    enter(1);
    const mode=qs.get('mode');
    if (mode!=='practice') demonstrate(mode==='probe'?'film':mode==='paper'?'paper':'clean');
  }
  view(qs.get('view')==='3d');
  document.body.dataset.built=release;
  document.body.dataset.ready='true';
})();

