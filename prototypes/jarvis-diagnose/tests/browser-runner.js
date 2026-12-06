/* Same-origin browser integration tests. No application state is injected.
 * Only visible controls are changed/clicked; assertions read rendered output.
 * This is a DOM integration runner, not a substitute for trusted pointer or
 * keyboard events, Playwright browser coverage, or real-device acceptance. */
(() => {
  'use strict';
  const Data=window.JarvisDiagnosisData;
  const frame=document.getElementById('test-frame');
  const summary=document.getElementById('summary');
  const tbody=document.getElementById('results');
  const runButton=document.getElementById('run');
  const stopButton=document.getElementById('stop');
  const exportButton=document.getElementById('export');
  const questionMap=new Map([
    ...Data.safetyQuestions,Data.externalSafetyQuestion,
    ...Data.cases.flatMap(item=>[item.diagnosis,item.repair,item.verification])
  ].map(item=>[item.id,item]));
  const report={status:'idle',startedAt:null,finishedAt:null,userAgent:navigator.userAgent,results:[]};
  let running=false,cancelled=false,frameErrors=[];
  const doc=()=>frame.contentDocument;
  const get=selector=>doc().querySelector(selector);
  const all=selector=>[...doc().querySelectorAll(selector)];
  const text=selector=>get(selector)?.textContent;
  const visible=element=>!!(element&&element.getClientRects().length&&frame.contentWindow.getComputedStyle(element).visibility!=='hidden');
  const assert=(condition,message)=>{if(!condition)throw new Error(message);};
  const equal=(actual,expected,message)=>assert(actual===expected,message+'; expected '+JSON.stringify(expected)+', got '+JSON.stringify(actual));
  const same=(actual,expected,message)=>equal(JSON.stringify(actual),JSON.stringify(expected),message);
  const scenario=id=>Data.cases.find(item=>item.id===id);
  const phase=()=>get('#actions')?.dataset.phase;
  const qid=()=>get('#actions')?.dataset.questionId;
  const ids=()=>all('#actions [data-option-id]').map(item=>item.dataset.optionId);
  document.getElementById('environment').textContent=navigator.userAgent;

  function setStatus(status,message){
    report.status=status;document.documentElement.dataset.status=status;
    summary.dataset.status=status;summary.textContent=message;
  }
  function stopCheck(){if(cancelled)throw new Error('Testlauf abgebrochen.');}
  function paint(){
    return Promise.race([
      new Promise(resolve=>frame.contentWindow.requestAnimationFrame(()=>frame.contentWindow.requestAnimationFrame(resolve))),
      new Promise(resolve=>setTimeout(resolve,300))
    ]);
  }
  // Text/DOM checks may use the short yield above. Pixel checks must receive
  // real animation frames: a background/offscreen iframe may not paint at all.
  function waitForCanvasFrames(){
    const win=frame.contentWindow;
    return new Promise((resolve,reject)=>{
      let requestId=0;
      const timer=setTimeout(()=>{
        win.cancelAnimationFrame(requestId);
        reject(new Error('Keine zwei echten Canvas-Frames innerhalb von 8 Sekunden. Testtab sichtbar halten und den Lauf erneut starten.'));
      },8000);
      requestId=win.requestAnimationFrame(()=>{
        requestId=win.requestAnimationFrame(()=>{
          clearTimeout(timer);
          if(document.hidden||win.document.hidden){
            reject(new Error('Canvas-Testtab war nicht sichtbar. Testtab sichtbar halten und den Lauf erneut starten.'));
            return;
          }
          resolve();
        });
      });
    });
  }
  async function click(selector){
    stopCheck();const element=get(selector);
    assert(visible(element),'Control is visible: '+selector);assert(!element.disabled,'Control is enabled: '+selector);
    element.click();await paint();
  }
  async function change(selector,value){
    stopCheck();const element=get(selector);
    assert(visible(element),'Select is visible: '+selector);
    element.value=value;element.dispatchEvent(new frame.contentWindow.Event('change',{bubbles:true}));await paint();
  }
  async function load(item,lang,width=1440,height=1100){
    stopCheck();frameErrors=[];frame.style.width=width+'px';frame.style.height=height+'px';
    document.getElementById('frame-info').textContent=width+' × '+height+' CSS px · '+lang.toUpperCase()+' · '+item.id;
    const url=new URL('../index.html',location.href);url.searchParams.set('lang',lang);url.searchParams.set('case',item.id);
    await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(new Error('Prototype frame did not load within 15 seconds.')),15000);
      frame.onload=()=>{clearTimeout(timer);frame.onload=null;resolve();};
      frame.src=url.href;
    });
    assert(doc()&&get('#actions'),'Same-origin prototype document is accessible');
    frame.contentWindow.addEventListener('error',event=>frameErrors.push(event.message||'Resource or script error'),true);
    frame.contentWindow.addEventListener('unhandledrejection',event=>frameErrors.push(String(event.reason)));
    await paint();
    assert(get('#case-select').options.length===Data.cases.length,'All six cases loaded');
    equal(phase(),'safety','Initial safety phase');
    equal(get('#lang').value,lang,'Selected language');
    equal(text('#case-title'),item.title[lang],'Localized case title');
    assert(doc().documentElement.lang.startsWith(lang),'Document language matches');
    equal(frame.contentWindow.innerWidth,width,'Iframe viewport width');
  }
  async function answer(){
    const question=questionMap.get(qid());assert(question,'Question ID is known');
    const correct=question.options.find(item=>item.correct);assert(correct,'Correct fixture option exists');
    await click('#actions [data-option-id="'+correct.id+'"]');return question.id;
  }
  function checkLayout(width,touch=false){
    assert(doc().documentElement.scrollWidth<=width+1,'No horizontal overflow: '+doc().documentElement.scrollWidth+' > '+width);
    for(const element of all('button,select').filter(visible)){
      const r=element.getBoundingClientRect();const label=element.id||element.dataset.part||element.dataset.optionId||element.textContent.trim();
      assert(r.x>=-1&&r.right<=width+1,'Control fits horizontally: '+label+' ('+r.x+' to '+r.right+')');
      if(touch)assert(r.width>=43.5&&r.height>=43.5,'Touch target ≥44×44: '+label+' is '+r.width.toFixed(1)+'×'+r.height.toFixed(1));
    }
  }
  function checkErrors(){
    same(frameErrors,[],'No observed frame errors after loading');
    const content=doc().body.innerText;
    assert(!/undefined|\[object Object\]|\bNaN\b/.test(content),'No unresolved values in visible content');
    const origin=location.origin;
    for(const entry of frame.contentWindow.performance.getEntriesByType('resource')){
      if(/^https?:/.test(entry.name))equal(new URL(entry.name).origin,origin,'Prototype assets stay same-origin');
      if(typeof entry.responseStatus==='number'&&entry.responseStatus)assert(entry.responseStatus<400,'Resource HTTP status: '+entry.name+' ('+entry.responseStatus+')');
    }
  }
  async function solve(item,lang,width=1440,touch=false){
    const seen=[];
    for(let i=0;i<30;i++){
      stopCheck();checkLayout(width,touch);
      if(phase()==='complete'){
        assert(visible(get('#assessment')),'Assessment is visible');
        equal(all('#evidence-list li').length,item.checks.length,'Both observations retained');
        assert(!visible(get('#hint')),'Hint hidden after completion');checkErrors();return seen;
      }
      if(phase()==='inspect'){
        const before=all('#evidence-list li').length;
        const check=get('#actions [data-check-id]:not(:disabled)');assert(check,'Uncollected observation is available');
        await click('#actions [data-check-id="'+check.dataset.checkId+'"]');
        equal(all('#evidence-list li').length,before+1,'Observation added exactly once');continue;
      }
      const question=questionMap.get(qid());assert(question,'Rendered question has a fixture');
      equal(text('#task'),question.title[lang],'Localized question title');equal(text('#desc'),question.prompt[lang],'Localized prompt');
      for(const option of question.options){const button=get('#actions [data-option-id="'+option.id+'"]');assert(visible(button),'All options visible');assert(button.textContent.includes(option.label[lang]),'Localized option '+option.id);}
      seen.push(await answer());
    }
    throw new Error('Case failed to complete in 30 UI interactions: '+item.id);
  }
  function fingerprint(){
    const canvas=get('#model'),ctx=canvas.getContext('2d');assert(ctx,'Canvas 2D context is available');
    assert(canvas.width>0&&canvas.height>0,'Canvas has a rendering surface');
    const data=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    let pixels=0,hash=2166136261;
    for(let i=0;i<data.length;i+=4){if(data[i+3])pixels++;hash=Math.imul(hash^data[i],16777619);hash=Math.imul(hash^data[i+1],16777619);hash=Math.imul(hash^data[i+2],16777619);}
    return {pixels,hash:hash>>>0};
  }
  const tests=[];
  const add=(name,action)=>tests.push({name,action});

  for(const lang of Data.languages)for(const item of Data.cases){
    add('Desktop · '+lang.toUpperCase()+' · '+item.id,async()=>{
      await load(item,lang);const seen=await solve(item,lang);
      same(seen,[...(item.internal?Data.safetyQuestions:[Data.externalSafetyQuestion]).map(q=>q.id),item.diagnosis.id,item.repair.id,item.verification.id],'Complete phase/question order');
      equal(text('#score-total'),'100','Perfect attempt scores 100/100');equal(text('#solved-count'),'1','One completed case');
      assert(!get('#safety-review'),'No safety warning on a correct attempt');
      return 'Alle Phasen, übersetzte Texte und Befunde korrekt; 100/100.';
    });
  }
  for(const [width,height] of [[390,844],[360,800]])for(const lang of Data.languages){
    add('Mobil '+width+'×'+height+' · '+lang.toUpperCase(),async()=>{
      const item=scenario(width===390?'gpu-seat':'monitor-input');
      await load(item,lang,width,height);await solve(item,lang,width,true);equal(text('#score-total'),'100','Mobile case completes');
      return 'Kein horizontaler Überlauf in allen Phasen; Bedientasten ≥44×44 CSS px; 100/100.';
    });
  }
  add('Sprachwechsel bewahrt Reihenfolge und Befunde',async()=>{
    const item=scenario('gpu-power');await load(item,'de');
    for(let i=0;i<3;i++)await answer();
    await click('#actions [data-check-id="'+item.checks[0].id+'"]');await change('#lang','zh');
    equal(all('#evidence-list li').length,1,'Partial evidence survives language switch');
    assert(text('#evidence-list').includes(item.checks[0].observation.zh),'Evidence is translated');
    await click('#actions [data-check-id="'+item.checks[1].id+'"]');const before=ids();
    for(const lang of ['en','de','zh']){await change('#lang',lang);equal(qid(),item.diagnosis.id,'Question persists');same(ids(),before,'Option order persists');equal(all('#evidence-list li').length,2,'Evidence persists');}
    await solve(item,'zh');equal(text('#score-total'),'100','No penalty for changing language');
    return 'DE/EN/ZH-Wechsel erhält Frage, beide Befunde und Antwortreihenfolge.';
  });
  add('ESD-Sperre, Fehler, Hinweis und neuer Versuch',async()=>{
    const item=scenario('gpu-power');await load(item,'en');
    await click('#parts [data-part="power"]');equal(all('#evidence-list li').length,0,'Part selection does not bypass safety');
    const q=Data.safetyQuestions[0],wrong=q.options.find(option=>option.unsafe);
    for(let i=0;i<2;i++){await click('#actions [data-option-id="'+wrong.id+'"]');equal(qid(),q.id,'Unsafe answer cannot advance');equal(text('#feedback'),wrong.feedback.en,'Localized unsafe feedback');equal(all('#actions [data-check-id]').length,0,'Internal checks remain locked');}
    await click('#hint');equal(text('#hint-box'),q.hint.en,'Localized hint');assert(get('#hint').disabled,'Repeated hint is disabled');
    await answer();equal(qid(),'safety-residual','Isolation precedes residual-power step');equal(all('#actions [data-check-id]').length,0,'Checks still locked');
    await answer();equal(qid(),'safety-esd','Residual-power step precedes ESD');equal(all('#actions [data-check-id]').length,0,'Checks locked until ESD');
    await solve(item,'en');equal(text('#score-total'),'92.5','One unique wrong answer plus hint deducts 7.5 points');equal(text('[data-domain="safety"] b'),'22.5 / 30','Safety subtotal');assert(visible(get('#safety-review')),'Unsafe choice is visible in review');
    await click('#restart');equal(qid(),q.id,'Restart requires safety again');equal(all('#evidence-list li').length,0,'Restart clears observations');assert(!visible(get('#assessment')),'Restart hides old assessment');assert(!visible(get('#hint-box')),'Restart clears hint');assert(!get('#hint').disabled,'Hint available in fresh attempt');
    await solve(item,'en');equal(text('#score-total'),'100','New attempt starts without old deductions');assert(!get('#safety-review'),'Safety warning cleared for new correct attempt');
    return 'Unsichere Antwort blockiert; Wiederholung ohne Zusatzabzug; 92,5/100 mit Hinweis, danach 100/100 beim Neustart.';
  });
  add('3D-Canvas wird gezeichnet und reagiert auf Drehung',async()=>{
    await load(scenario('ram-seat'),'de');
    frame.scrollIntoView({block:'start',behavior:'instant'});
    await waitForCanvasFrames();
    const before=fingerprint();assert(before.pixels>100,'Model is not blank');
    await click('#rotateR');
    await waitForCanvasFrames();
    const after=fingerprint();assert(after.pixels>100,'Rotated model is not blank');assert(after.hash!==before.hash,'Rotate control changes rendered pixels');checkErrors();
    return 'Canvas enthält Modellpixel; sichtbare Drehtaste verändert das gerenderte Bild.';
  });
  add('Unbekannte Sprach-/Fallwerte fallen gültig zurück',async()=>{
    const item=scenario('display-port');
    await load(item,'de');
    const url=new URL('../index.html',location.href);url.searchParams.set('lang','unsupported');url.searchParams.set('case','unknown');
    await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('Fallback frame load timed out')),15000);frame.onload=()=>{clearTimeout(timer);frame.onload=null;resolve();};frame.src=url.href;});
    await paint();equal(get('#lang').value,'de','Unsupported language falls back to DE');equal(phase(),'safety','Unknown case opens a valid attempt');
    assert(Data.cases.some(item=>item.id===new URL(frame.contentWindow.location.href).searchParams.get('case')),'Selected case is known');
    return 'Ungültige Parameter erzeugen einen spielbaren deutschen Fall.';
  });

  runButton.addEventListener('click',async()=>{
    if(running)return;running=true;cancelled=false;runButton.disabled=true;stopButton.disabled=false;exportButton.disabled=true;
    tbody.replaceChildren();report.results=[];report.startedAt=new Date().toISOString();report.finishedAt=null;
    setStatus('running','0 / '+tests.length+' Prüfungen abgeschlossen.');
    for(const entry of tests){
      if(cancelled)break;
      const row=document.createElement('tr');row.dataset.status='running';
      const cells=Array.from({length:4},()=>document.createElement('td'));cells[0].textContent='LÄUFT';cells[1].textContent=entry.name;row.append(...cells);tbody.append(row);
      const started=performance.now();let status='passed',message;
      try{message=await entry.action();}catch(error){status='failed';message=error.message||String(error);}
      const durationMs=Math.round(performance.now()-started);report.results.push({name:entry.name,status,durationMs,message});
      row.dataset.status=status;cells[0].textContent=status==='passed'?'PASS':'FAIL';cells[2].textContent=(durationMs/1000).toFixed(2)+' s';cells[3].textContent=message;
      const passed=report.results.filter(item=>item.status==='passed').length;
      setStatus('running',report.results.length+' / '+tests.length+' abgeschlossen · '+passed+' bestanden · '+(report.results.length-passed)+' fehlgeschlagen.');
      await new Promise(resolve=>setTimeout(resolve,0));
    }
    report.finishedAt=new Date().toISOString();const passed=report.results.filter(item=>item.status==='passed').length;
    const failed=report.results.length-passed;const status=cancelled?'cancelled':failed?'failed':'passed';
    setStatus(status,(cancelled?'Abgebrochen. ':'')+passed+' / '+tests.length+' Prüfungen bestanden; '+failed+' fehlgeschlagen.');
    document.title='JARVIS checks: '+passed+'/'+tests.length+' '+status.toUpperCase();
    summary.dataset.passed=String(passed);summary.dataset.failed=String(failed);summary.dataset.total=String(tests.length);
    running=false;runButton.disabled=false;stopButton.disabled=true;exportButton.disabled=false;
  });
  stopButton.addEventListener('click',()=>{cancelled=true;stopButton.disabled=true;});
  exportButton.addEventListener('click',()=>{
    const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
    const link=document.createElement('a');link.href=url;link.download='jarvis-browser-test-results.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
})();
