// Presentation-free trial logic. Both views, the plots and feedback use one run.
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./model.js'));
  else root.TTKLab = factory(root.TTKModel);
})(globalThis, function (model) {
  'use strict';
  const base = { tool:'guide', start:67, speed:40, force:65, timeout:160, scenario:'clean', variant:2 };
  function lesson(step, previous = base) {
    switch (step) {
      case 1: return { ...base, start:78, timeout:500 };
      case 2: return { ...previous, force:65, timeout:500 };
      case 3: return { ...previous, timeout:model.reference(previous).minTimeout + 35 };
      case 4: return { ...previous, scenario:'obstacle' };
      case 5: return { ...previous, scenario:'wear' };
      case 6: return { ...base, tool:'slide', timeout:500 };
      case 'free': return { ...base };
      default: throw new RangeError('lesson');
    }
  }

  function trial(step, settings) {
    const run = model.run(settings);
    const ref = model.reference(settings);
    const batch = [2,3,'free'].includes(step) ? [0,1,2].map(variant =>
      variant===settings.variant ? run : model.run({...settings,variant})) : [];
    const result = { run, ref, batch, pass:false, title:null, body:null, answers:[] };
    function feedback(title, body, pass=false, answers=[]) {
      return Object.assign(result, {title,body,pass,answers});
    }
    if (run.outcome === 'late') return feedback('late','lateBody');
    // The target offset belongs to this exercise only. Keep the full
    // adjustment range in the sandbox and in saved reference profiles.
    if ((step === 1 || step === 6) && settings.start !== run.entry - 5) {
      return feedback('miss','missBody');
    }
    if (step === 2) {
      if (batch.some(r => r.slowed || r.outcome !== 'closed')) return feedback('dragLoss','tooLow');
      if (settings.force > ref.minForce) return feedback('more','high');
      const lower = model.run({...settings, force:settings.force - 1});
      const worst = lower.samples.filter(p => p.phase==='protected' && p.v<p.target)
        .sort((a,b)=>(b.target-b.v)-(a.target-a.v))[0];
      result.dip = [worst.target, worst.v];
      return feedback('ok','good2',true);
    }
    if (step === 3) {
      if (batch.some(r=>r.outcome!=='closed')) return feedback('timeLimit','short');
      if (settings.timeout > ref.minTimeout) return feedback('more','long');
      return feedback('ok','good3',true);
    }
    if (settings.scenario === 'paper' && run.outcome === 'blocked') return feedback('paperFound','paperWhy');
    if (settings.scenario === 'film' && run.outcome === 'blocked') {
      return step === 4 ? feedback('filmFound','filmAsk',false,['allowClamp','keepLocked'])
                        : feedback('filmFound','filmWhy');
    }
    if (step === 4 && run.outcome === 'blocked') return feedback('jam','locked',false,['extend','inspect']);
    if (step === 5 && run.slowed) {
      return feedback(run.outcome==='timeout'?'timeLimit':'dragLoss','compare5',false,['friction','pressure']);
    }
    if (run.outcome !== 'closed') {
      const title = { timeout:'timeLimit', blocked:'jam', stall:'stalled' }[run.outcome];
      return feedback(title, 'locked');
    }
    if (step === 1) return feedback('atContact',null,false,['build','inject']);
    if (step === 6) return feedback('first',null,false,['pillar','pin']);
    return run.slowed ? feedback('dragLoss','speedDrop') : feedback('normal','freeGood',true);
  }
  function answer(step, result, choice) {
    const film = step===4 && result.answers.includes('keepLocked');
    const key = film ? 'keepLocked' : {1:'build',4:'inspect',5:'friction',6:'pin'}[step];
    if (!result.answers.includes(choice) || !key) return result;
    if (choice !== key) return { ...result, wrong:true, body:film?'filmWhy':{1:'notYet',4:'locked',5:'wrong5',6:'wrong6'}[step] };
    if (step===4 && !film) return { ...result, nextFilm:true, answers:[], wrong:false };
    return { ...result, title:step===6?'mastered':'ok', body:film?'filmWhy':'good'+step, answers:[], pass:true, wrong:false };
  }

  function view(step, result) {
    // At station 1 the operator must confirm clamping. This restriction
    // also applies to the time slider, graph, replay and reduced-motion mode.
    if ((step!==1 && result.title!=='miss') || result.pass || result.run.outcome!=='closed') return result.run;
    return { ...result.run, outcome:'contact', samples: result.run.samples.filter(p=>p.phase!=='clamp') };
  }
  function canSave(settings, run) {
    return settings.scenario==='clean' && run.outcome==='closed' && !run.slowed;
  }
  function validate(saved) {
    if (!saved || saved.version!==1 || !saved.settings) return null;
    const candidate = {};
    for (const key of Object.keys(base)) candidate[key] = saved.settings[key];
    if (candidate.variant!==2) return null;
    try {
      return canSave(candidate, model.run(candidate)) ? candidate : null;
    } catch { return null; }
  }
  // Keep the example isolated from grading, lesson settings and stored references.
  function demonstration(scenario) {
    if (!['clean','film','paper'].includes(scenario)) throw new RangeError('demonstration');
    const settings = { ...base, scenario };
    const run = model.run(settings);
    const stops = run.samples.filter(p=>p.phase==='contact' || p.phase==='fault');
    if (run.outcome==='closed') stops.push(run.samples.at(-1));
    return {settings,run,stops};
  }
  return Object.freeze({release:'m01-063',lesson,trial,answer,view,canSave,validate,demonstration});
});
