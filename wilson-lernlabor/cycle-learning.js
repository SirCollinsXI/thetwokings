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
      yes:'Richtig!', key:'Lösung', langs:{de:'Deutsch',en:'Englisch',zh:'Chinesisch'}
    },
    en:{
      chart:'Cycle diagram', live:'Current phase', end:'Cycle complete', of:'of', model:'Model time', total:'Cycle time',
      note:'The melt starts cooling on contact with the mould. During the remaining cooling time, the screw meters the next shot.',
      overlap:'Inner ring · screw recovery during remaining cooling time', practice:'Practise cycle vocabulary', phase:'Process phase', direction:'Language direction',
      ask:'Translate the term', deAnswer:'Your answer with the article', answer:'Your answer', check:'Check', reveal:'Show answer',
      next:'Practise the next phase', retry:'Try again.', article:'Hint: Check the article.', empty:'Enter a word first.',
      yes:'Correct!', key:'Answer', langs:{de:'German',en:'English',zh:'Chinese'}
    },
    zh:{
      chart:'注塑周期图', live:'当前阶段', end:'周期已完成', of:'/', model:'模拟时间', total:'周期时间',
      note:'熔体与模具接触后便开始冷却。在剩余冷却时间内，螺杆同时为下一模计量备料。',
      overlap:'内环 · 在剩余冷却时间内同步计量', practice:'练习各阶段的术语', phase:'工艺阶段', direction:'翻译方向',
      ask:'翻译这个术语', deAnswer:'请输入带冠词的德语答案', answer:'你的答案', check:'核对', reveal:'查看答案',
      next:'练习下一阶段', retry:'再试一次。', article:'提示：请检查冠词。', empty:'请先输入答案。',
      yes:'答对了！', key:'参考答案', langs:{de:'德语',en:'英语',zh:'中文'}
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
    }};
  }
  if (typeof module === 'object' && module.exports) module.exports = {terms, accepts, timeline, frame};
  else global.WilsonCycleLearning = {mount};
})(globalThis);
