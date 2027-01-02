(function (global) {
  'use strict';

  const terms = {
    close:  {de:'die Schließeinheit', en:'clamping unit', zh:'锁模单元', pinyin:'suǒmó dānyuán', aliases:{en:['clamp unit'],zh:['合模单元','合模装置','锁模装置','锁模机构','合模机构']}},
    inject: {de:'die Schmelze', en:'polymer melt', zh:'聚合物熔体', pinyin:'jùhéwù róngtǐ', aliases:{de:['die Kunststoffschmelze','die Polymerschmelze'],en:['melt','plastic melt','molten polymer','molten plastic'],zh:['熔体','塑料熔体']}},
    hold:   {de:'der Nachdruck', en:'holding pressure', zh:'保压压力', pinyin:'bǎoyā yālì', aliases:{en:['hold pressure','packing pressure','packing and holding pressure'],zh:['保压压力值','保压']}},
    cool:   {de:'der Staudruck', en:'back pressure', zh:'背压', pinyin:'bèiyā', aliases:{en:['backpressure','screw back pressure'],zh:['螺杆背压','塑化背压']}},
    open:   {de:'die Trennebene', en:'parting plane', zh:'分型面', pinyin:'fēnxíngmiàn', aliases:{de:['die Trennfläche','die Werkzeugtrennebene'],en:['parting surface','mould parting plane','mold parting plane'],zh:['分模面']}},
    eject:  {de:'der Auswerferstift', en:'ejector pin', zh:'顶针', pinyin:'dǐngzhēn', aliases:{de:['der Auswerfstift','der Ausstoßstift'],en:['ejection pin'],zh:['推杆','顶杆','推出杆']}}
  };
  const labels = {
    de:{
      chart:'Zyklusdiagramm', live:'Aktuelle Phase', end:'Zyklus abgeschlossen', of:'von', model:'Modellzeit', total:'Zykluszeit',
      note:'Die Schmelze kühlt ab, sobald sie das Werkzeug berührt. Während der Restkühlzeit dosiert die Schnecke den nächsten Schuss.',
      overlap:'Innenring · Dosieren während der Restkühlzeit', practice:'Fachwörter zum Zyklus üben', phase:'Prozessphase', direction:'Lernrichtung',
      ask:'Übersetze den Begriff', deAnswer:'Deine Antwort mit Artikel', answer:'Deine Antwort', check:'Prüfen', reveal:'Lösung zeigen',
      next:'Nächste Phase üben', retry:'Versuch es noch einmal.', article:'Tipp: Achte auf den Artikel.', empty:'Gib zuerst ein Wort ein.',
      yes:'Richtig!', key:'Lösung', motion:'Schneckenbewegung', nozzle:'Düse', drive:'Antrieb', stroke:'Axialhub', rotation:'Drehung', melt:'Schmelzevorlage',
      stationary:'Schnecke steht', forward:'Einspritzen · vor zur Düse, ohne Drehung', pack:'Nachdruck · kleiner Resthub, ohne Drehung', recovery:'Dosieren · rotierend zurück gegen Staudruck',
      atMetered:'Dosierposition', towardNozzle:'Vorwärts zur Düse', fineForward:'Resthub zur Düse', towardDrive:'Zurück zum Antrieb', on:'aktiv', off:'aus', cushion:'Das orange Schmelzepolster vor der Schnecke bleibt sichtbar.',
      langs:{de:'Deutsch',en:'Englisch',zh:'Chinesisch'}
    },
    en:{
      chart:'Cycle diagram', live:'Current phase', end:'Cycle complete', of:'of', model:'Model time', total:'Cycle time',
      note:'The melt starts cooling on contact with the mould. During the remaining cooling time, the screw meters the next shot.',
      overlap:'Inner ring · screw recovery during remaining cooling time', practice:'Practise cycle vocabulary', phase:'Process phase', direction:'Language direction',
      ask:'Translate the term', deAnswer:'Your answer with the article', answer:'Your answer', check:'Check', reveal:'Show answer',
      next:'Practise the next phase', retry:'Try again.', article:'Hint: Check the article.', empty:'Enter a word first.',
      yes:'Correct!', key:'Answer', motion:'Screw movement', nozzle:'Nozzle', drive:'Drive', stroke:'Axial stroke', rotation:'Rotation', melt:'Melt charge',
      stationary:'Screw stationary', forward:'Injection · forward to the nozzle, no rotation', pack:'Holding pressure · short final stroke, no rotation', recovery:'Metering · rotating back against back pressure',
      atMetered:'Metering position', towardNozzle:'Forward to nozzle', fineForward:'Final stroke to nozzle', towardDrive:'Back towards drive', on:'active', off:'off', cushion:'The orange melt cushion remains visible in front of the screw.',
      langs:{de:'German',en:'English',zh:'Chinese'}
    },
    zh:{
      chart:'注塑周期图', live:'当前阶段', end:'周期已完成', of:'/', model:'模拟时间', total:'周期时间',
      note:'熔体与模具接触后便开始冷却。在剩余冷却时间内，螺杆同时为下一模计量备料。',
      overlap:'内环 · 在剩余冷却时间内同步计量', practice:'练习各阶段的术语', phase:'工艺阶段', direction:'翻译方向',
      ask:'翻译这个术语', deAnswer:'请输入带冠词的德语答案', answer:'你的答案', check:'核对', reveal:'查看答案',
      next:'练习下一阶段', retry:'再试一次。', article:'提示：请检查冠词。', empty:'请先输入答案。',
      yes:'答对了！', key:'参考答案', motion:'螺杆运动', nozzle:'喷嘴', drive:'驱动端', stroke:'轴向行程', rotation:'旋转', melt:'螺杆前端熔体',
      stationary:'螺杆静止', forward:'注射 · 向喷嘴前进，不旋转', pack:'保压 · 小幅继续前进，不旋转', recovery:'计量 · 旋转并克服背压后退',
      atMetered:'计量位置', towardNozzle:'向喷嘴前进', fineForward:'小幅向喷嘴前进', towardDrive:'向驱动端后退', on:'工作中', off:'停止', cushion:'螺杆前端始终保留可见的橙色熔体垫。',
      langs:{de:'德语',en:'英语',zh:'中文'}
    }
  };
  const colors = ['#41786a','#c7803e','#846491','#417e92','#b9ac69','#627ca3'];
  const directions = ['en-de','zh-de','de-en','zh-en','de-zh','en-zh'];
  function normalize(value, lang) {
    const text = value.normalize('NFKC').trim().toLowerCase().replace(/ß/g,'ss').replace(/[.!?。！？]+$/,'').replace(/\s+/g,' ').trim();
    if (lang === 'en') return text.replace(/^the /,'');
    if (lang === 'zh') return text.replace(/\s+/g,'');
    return text;
  }
  function accepts(term, lang, value) {
    const expected = [term[lang], ...(term.aliases[lang] || [])];
    return expected.some(word => normalize(word,lang) === normalize(value,lang));
  }
  function seconds(ms, lang) {
    return (Math.round(ms / 100) / 10).toLocaleString(lang,{maximumFractionDigits:1}) + (lang === 'zh' ? ' 秒' : ' s');
  }
  const clamp01 = value => Math.max(0,Math.min(1,Number(value)||0));
  const smooth = value => { const p=clamp01(value); return p*p*(3-2*p); };
  function screwFrame(stage, progress) {
    const p=clamp01(progress), eased=smooth(p);
    const filled=(1.69-1.57)/(2.58-1.57), cushion=(1.57-1.48)/(2.58-1.48);
    let position=1, charge=1, turns=0, state='stationary', stroke='atMetered';
    if(stage==='inject'){
      position=1+(filled-1)*eased;
      charge=1+(((1.69-1.48)/(2.58-1.48))-1)*eased;
      state='forward';stroke='towardNozzle';
    }else if(stage==='hold'){
      position=filled*(1-eased);
      charge=((1.69-1.48)/(2.58-1.48))+ (cushion-(1.69-1.48)/(2.58-1.48))*eased;
      state='pack';stroke='fineForward';
    }else if(stage==='cool'){
      position=p;charge=cushion+(1-cushion)*p;turns=6*p;
      state='recovery';stroke='towardDrive';
    }
    return {stage,position,charge,turns,rotating:stage==='cool'&&p>0&&p<1,state,stroke};
  }

  function timeline(durations) {
    const boundaries = [0];
    durations.forEach(duration => boundaries.push(boundaries[boundaries.length-1] + duration));
    const total = boundaries[boundaries.length-1];
    return {total, stops:boundaries.map(ms => ms / total * 100)};
  }
  function frame(total, stageIndex, elapsedMs, finished) {
    return {
      active:finished ? -1 : Math.max(0,stageIndex),
      elapsed:finished ? total : Math.min(Math.max(0,elapsedMs),total)
    };
  }
  function mount(host, options) {
    const {phases, durations, onPractice} = options;
    const {total,stops} = timeline(durations);
    const segments = colors.map((color,i) => color+' '+stops[i]+'% '+stops[i+1]+'%');
    const metering = phases.findIndex(phase => phase.id === 'cool');
    host.innerHTML = `
      <div class="cl-chart">
        <h2 data-cl="chart"></h2>
        <div class="cl-figure">
          <div class="cl-dial" role="img">
            <div class="cl-overlap"></div><div class="cl-hand"><i></i></div>
            <div class="cl-readout"><span data-cl="model"></span><strong class="cl-time"></strong><small class="cl-of"></small></div>
          </div>
          <ol class="cl-legend"></ol>
        </div>
        <div class="cl-status" aria-live="polite"></div>
        <section class="cl-motion">
          <div class="cl-motion-head"><strong data-cl="motion"></strong><span class="cl-motion-state"></span></div>
          <div class="cl-machine" aria-hidden="true"><span class="cl-nozzle"></span><span class="cl-melt"></span><span class="cl-screw"><i class="cl-flights"></i></span></div>
          <div class="cl-machine-labels"><span data-cl="nozzle"></span><span data-cl="drive"></span></div>
          <div class="cl-motion-values">
            <span><small data-cl="stroke"></small><strong class="cl-stroke"></strong></span>
            <span><small data-cl="rotation"></small><strong class="cl-rotation"></strong></span>
          </div>
          <div class="cl-charge"><span data-cl="melt"></span><i aria-hidden="true"><b></b></i></div>
          <p data-cl="cushion"></p>
        </section>
        <p class="cl-overlap-label"><i aria-hidden="true"></i><span data-cl="overlap"></span></p>
        <p class="cl-caption" data-cl="note"></p>
      </div>
      <details class="cl-practice">
        <summary><span data-cl="practice"></span></summary>
        <form class="cl-form" autocomplete="off">
          <div class="cl-pickers">
            <label><span data-cl="phase"></span><select name="phase"></select></label>
            <label><span data-cl="direction"></span><select name="direction"></select></label>
          </div>
          <div class="cl-question"><span data-cl="ask"></span><strong></strong></div>
          <label class="cl-answer"><span></span><input name="answer" type="text" maxlength="100" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
          <div class="cl-feedback" role="status"></div>
          <div class="cl-actions"><button type="submit" class="primary-button" data-cl="check"></button><button type="button" class="text-button" data-cl="reveal"></button><button type="button" class="secondary-button" data-cl="next" hidden></button></div>
        </form>
      </details>`;
    const get = selector => host.querySelector(selector);
    const dial = get('.cl-dial'), legend = get('.cl-legend'), hand = get('.cl-hand');
    const readout = get('.cl-time'), totalText = get('.cl-of'), stageText = get('.cl-status');
    const motionHost=get('.cl-motion'), motionState=get('.cl-motion-state'), screw=get('.cl-screw'), melt=get('.cl-melt');
    const flights=get('.cl-flights'), strokeText=get('.cl-stroke'), rotationText=get('.cl-rotation'), charge=get('.cl-charge b');
    dial.style.background = 'conic-gradient('+segments.join(',')+')';
    if (metering >= 0) get('.cl-overlap').style.background = 'conic-gradient(#e9efeb 0% '+stops[metering]+'%, #215c68 '+stops[metering]+'% '+stops[metering+1]+'%, #e9efeb '+stops[metering+1]+'% 100%)';
    const details = get('details'), form = get('form'), answer = form.elements.answer;
    const {phase:phasePicker, direction:directionPicker} = form.elements;
    const question = get('.cl-question strong'), targetLabel = get('.cl-answer span'), feedback = get('.cl-feedback');
    const check = get('[data-cl="check"]'), reveal = get('[data-cl="reveal"]'), next = get('[data-cl="next"]');
    const rows = phases.map((phase,i) => {
      const row = document.createElement('li');
      row.innerHTML = '<i aria-hidden="true"></i><span></span><time></time>';
      row.firstElementChild.style.background = colors[i];
      legend.append(row);
      phasePicker.add(new Option('',String(i)));
      return row;
    });
    directions.forEach(pair => directionPicker.add(new Option('',pair)));
    let lang = '', active = -1, done = false, picked = 0, pair = 'en-de', result = '';
    let tick = -1;
    function word() { return terms[phases[picked].id]; }
    function repaintQuestion() {
      const [from,to] = pair.split('-'), t = labels[lang], term = word();
      phasePicker.value = String(picked);
      directionPicker.value = pair;
      question.textContent = term[from];
      question.lang = from;
      targetLabel.textContent = (to === 'de' ? t.deAnswer : t.answer) + ' · ' + t.langs[to];
      answer.lang = to;
      const solved = result === 'yes' || result === 'key';
      feedback.replaceChildren();
      feedback.className = 'cl-feedback' + (result ? ' cl-'+result : '');
      answer.readOnly = solved;
      check.hidden = reveal.hidden = solved;
      next.hidden = !solved;
      if (solved) {
        const heading = document.createElement('strong');
        heading.textContent = t[result];
        feedback.append(heading);
        for (const language of [to,...['de','en','zh'].filter(key => key !== to)]) {
          const line = document.createElement('div'), label = document.createElement('span'), value = document.createElement('span');
          label.textContent = {de:'DE',en:'EN',zh:'中文'}[language];
          value.textContent = term[language]; value.lang = language;
          line.append(label,value);
          if (language === 'zh') {
            const pronunciation = document.createElement('small');
            pronunciation.textContent = term.pinyin; pronunciation.lang = 'zh-Latn';
            line.append(pronunciation);
          }
          feedback.append(line);
        }
      } else if (result) {
        feedback.textContent = t[result] + ((result === 'retry' && to === 'de') ? ' ' + t.article : '');
      }
    }
    function startQuestion(index) {
      picked = index; result = ''; answer.value = ''; repaintQuestion();
    }
    function localize() {
      const t = labels[lang];
      host.setAttribute('aria-label',t.chart);
      dial.setAttribute('aria-label',t.total+' · '+seconds(total,lang));
      host.querySelectorAll('[data-cl]').forEach(node => { node.textContent = t[node.dataset.cl]; });
      rows.forEach((row,i) => {
        row.children[1].textContent = phases[i][lang];
        row.children[2].textContent = seconds(durations[i],lang);
        row.children[2].dateTime = 'PT'+(durations[i] / 1000)+'S';
        phasePicker.options[i].textContent = phases[i][lang];
      });
      directions.forEach((value,i) => {
        directionPicker.options[i].textContent = value.split('-').map(code => t.langs[code]).join(' → ');
      });
      repaintQuestion();
    }
    details.addEventListener('toggle',() => {
      if (!details.open || host.hidden) return;
      if (onPractice) onPractice();
      startQuestion(done ? picked : Math.max(0,active));
    });
    phasePicker.addEventListener('change',() => { startQuestion(Number(phasePicker.value)); });
    directionPicker.addEventListener('change',() => { pair = directionPicker.value; startQuestion(picked); });
    form.addEventListener('submit',event => {
      event.preventDefault();
      if (answer.readOnly) return;
      result = answer.value.trim() ? (accepts(word(),pair.split('-')[1],answer.value) ? 'yes' : 'retry') : 'empty';
      repaintQuestion();
      if (result === 'yes') next.focus();
      else { answer.focus(); answer.select(); }
    });
    reveal.addEventListener('click',() => { result='key'; repaintQuestion(); next.focus(); });
    next.addEventListener('click',() => { startQuestion((picked+1) % phases.length); answer.focus(); });
    return {update({visible, language, stageIndex, elapsedMs, done:finished}) {
      const hidden = !visible;
      if (host.hidden !== hidden) host.hidden = hidden;
      if (!visible) { if (details.open) details.open = false; return; }
      const changedLanguage = language !== lang;
      if (changedLanguage) { lang = language; localize(); }
      const {active:current, elapsed:at} = frame(total,stageIndex,elapsedMs,finished);
      if (current !== active || done !== finished || changedLanguage) {
        active = current; done = finished;
        rows.forEach((row,i) => {
          if (active === i) row.setAttribute('aria-current','step');
          else row.removeAttribute('aria-current');
        });
        stageText.textContent = done ? labels[lang].end : labels[lang].live + ' · ' + phases[current][lang];
        totalText.textContent = done ? labels[lang].total : labels[lang].of+' '+seconds(total,lang);
        hand.hidden = done;
      }
      const newTick = Math.round(at / 100);
      if (newTick !== tick || changedLanguage) {
        tick = newTick;
        readout.textContent = seconds(at,lang);
        hand.style.transform = 'rotate('+(360*at/total)+'deg)';
      }
      const phaseIndex=finished ? phases.length-1 : Math.max(0,current);
      const phaseStart=durations.slice(0,phaseIndex).reduce((sum,value)=>sum+value,0);
      const phaseProgress=finished ? 1 : clamp01((at-phaseStart)/durations[phaseIndex]);
      const motion=screwFrame(finished?'eject':phases[phaseIndex].id,phaseProgress);
      const t=labels[lang];
      motionHost.dataset.phase=motion.stage;
      motionState.textContent=t[motion.state];
      strokeText.textContent=t[motion.stroke];
      rotationText.textContent=t[motion.rotating?'on':'off'];
      screw.style.left=(8+motion.position*78)+'%';
      melt.style.width=(4+motion.position*78)+'%';
      flights.style.backgroundPositionX=(motion.turns*18)+'px';
      charge.style.width=(motion.charge*100)+'%';
      motionHost.setAttribute('aria-label',t.motion+'. '+t[motion.state]+'. '+t.stroke+': '+t[motion.stroke]+'. '+t.rotation+': '+t[motion.rotating?'on':'off']+'.');
    }};
  }
  if (typeof module === 'object' && module.exports) module.exports = {terms, accepts, timeline, frame, screwFrame};
  else global.WilsonCycleLearning = {mount, screwFrame};
})(globalThis);
