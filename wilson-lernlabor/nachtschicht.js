// A guest round. The full lab and the M01 exercise keep their own progress.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const url = new URL(location.href);
  const languages = ['de', 'en', 'zh'];
  let language = Math.max(0, languages.indexOf(url.searchParams.get('lang')));
  const tr = value => value.split('|')[language];
  // Follow the existing homepage preference without changing it or any learning data.
  try {
    const theme = localStorage.getItem('ttk-home-theme');
    if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
  } catch { /* Device preference still works without storage. */ }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const text = {
    challenge: 'Schichtprobe · 3 Kurvenpaare|Shift challenge · 3 pairs|夜班挑战 · 三组曲线',
    traceA: 'A|A|A',
    traceB: 'B|B|B',
    neither: 'Keine|Neither|都没有',
    advance: 'Nächstes Paar →|Next pair →|下一组 →',
    finish: 'Zurück zum Fall|Back to the case|返回案例',
    name: 'Nachtschicht am Kai|Night shift at the quay|码头夜班',
    follow: 'Dem Korn folgen →|Follow the pellet →|跟随颗粒 →',
    cycle: 'Modellzyklus starten · 29 s|Start model cycle · 29 s|启动模拟周期 · 29 秒',
    skip: 'Zum Ergebnis springen|Skip to the result|跳到结果',
    case: 'Was stoppt die Maschine? →|What stopped the machine? →|机器为什么停了？ →',
    lost: 'Der Ring ging beim Auswerfen verloren.|The ring was lost during ejection.|环在顶出时掉了。',
    stop: 'Das Werkzeug hat die Schließposition nicht erreicht.|The mould did not reach its closed position.|模具没有到达合模终点。',
    radio: 'Wilson fragen|Ask Wilson|问问 Wilson',
    probe: 'Werkzeugschutz selbst testen →|Try the mould protection test →|模拟测试模具保护 →',
    again: 'Noch einen Ring herstellen|Make another ring|再做一个环',
    reset: 'Ansicht zurücksetzen|Reset view|重置视角',
    lab: 'Zum ganzen Lernlabor →|Explore the full lab →|进入完整实验室 →',
    note: 'Virtuelles Modell · Die Schutztür bleibt geschlossen.|Virtual model · The safety gate stays closed.|虚拟模型 · 安全门始终关闭。',
    legal: 'Impressum|Legal notice|法律声明',
    privacy: 'Datenschutz|Privacy|隐私政策',
    mysteryText: '99,9 %|99.9%|99.9%'
  };
  const prompts = {
    intro: [
      'Auftrag 01 · Granulat|Order 01 · Pellets|任务 01 · 塑料颗粒',
      'Ein Ring für die letzte Fähre|One ring for the last ferry|末班渡轮还差一个环',
      'In der Musterkiste fehlt ein grüner Ring. Tippe auf das markierte Korn oben im Trichter.|The sample crate is one green ring short. Tap the marked pellet at the top of the hopper.|样品箱里还缺一个绿色的环。点击料斗顶部标出的颗粒。'
    ],
    path: [
      'Auftrag 01 · Materialweg|Order 01 · Material path|任务 01 · 材料路径',
      'Vom Korn zur Schmelze|From pellet to melt|从颗粒到熔体',
      'Die Schnecke schmilzt das Granulat auf. Die Schmelze gelangt durch die Düse ins Werkzeug. Für deinen Ring ist sie schon dosiert.|The screw melts the pellets. The melt enters the mould through the nozzle. A shot is already metered for your ring.|螺杆使颗粒熔化，熔体通过喷嘴进入模具。制作这个环所需的熔体已计量完毕。'
    ],
    cycle: [
      'Auftrag 01 · Modellzyklus|Order 01 · Model cycle|任务 01 · 模拟周期',
      'Behalte den Ring im Blick.|Watch the ring.|观察这个环。',
      'Beim Öffnen bleibt er auf der beweglichen Werkzeughälfte. Dann schieben ihn die Auswerfer vom Kern.|As the mould opens, the ring stays on the moving half. The ejector pins then push it off the core.|开模时，环留在动模一侧，然后由顶针从型芯上顶出。'
    ],
    ring: [
      'Auftrag 01 · Erledigt|Order 01 · Complete|任务 01 · 已完成',
      'Dein Ring ist fertig!|Your ring is ready!|你的环做好了！',
      'Die Fähre kann ablegen. Doch beim nächsten Versuch bleibt die Rutsche leer. Findest du heraus, warum?|The ferry can leave. But on the next run the chute stays empty. Can you work out why?|渡轮可以出发了。但下一次运行时，滑道上却空空如也。你能找出原因吗？'
    ],
    case: [
      'Fall 02 · Schließweg|Case 02 · Closing travel|任务 02 · 合模行程',
      'Warum fehlt der zweite Ring?|Where is the second ring?|第二个环去哪了？',
      'Die durchgezogene Linie zeigt deinen ersten Lauf. Der zweite ist gestrichelt. Was kannst du sicher erkennen?|The solid line shows your first run. The dashed line shows the second. What can you tell for sure?|实线表示第一次运行，虚线表示第二次。你能确定什么？'
    ],
    solved: [
      'Fall 02 · Gelöst|Case 02 · Solved|任务 02 · 已解决',
      'Richtig gestoppt.|A good stop.|停得对！',
      'Bei 99,9 % fehlte die Freigabe. Die Maschine hat nicht eingespritzt. Erst die Kontrolle im Modell zeigt die Ursache. Ein Klebestreifen lag in der Trennebene.|At 99.9% injection was still blocked. The machine did not inject. Only a separate inspection in the model reveals a strip of tape on the parting line.|合模行程达到 99.9% 时仍未满足注射条件，机器没有注射。检查模型后才发现原因，分型面上有一条胶带。'
    ]
  };
  const feedback = {
    lost: 'Vergleiche zuerst die Endpunkte. Kam es überhaupt zum Einspritzen?|Compare the endpoints first. Did injection even happen?|先比较两条线的终点。注射真的发生了吗？',
    radio: 'Wilson · Die letzten 0,1 % sind entscheidend. Nur bei bestätigter Schließposition kann das Modell den Schuss freigeben.|Wilson · The last 0.1% matters. The model requires confirmation of full closure before it can enable injection.|Wilson · 最后的 0.1% 很关键。模型必须确认合模到位，才允许注射。'
  };
  const actions = {
    intro: ['follow'], path: ['cycle'], cycle: ['pause', 'skip'], ring: ['case', 'again'],
    case: ['lost', 'stop', 'radio'], solved: ['probe', 'challenge', 'again'],
    read: ['traceA', 'traceB', 'neither', 'finish'], reveal: ['advance', 'finish']
  };
  const phases = [
    [0, 'close', 'Schließen|Closing|合模'],
    [3500, 'inject', 'Einspritzen|Injection|注射'],
    [8500, 'hold', 'Nachdruck|Holding pressure|保压'],
    [13000, 'cool', 'Kühlen & Dosieren|Cooling and recovery|冷却与计量'],
    [21000, 'open', 'Öffnen|Opening|开模'],
    [25000, 'eject', 'Auswerfen|Ejection|顶出']
  ];
  const duration = 29000;
  let step = 'intro', hint = '', lockedUntil = 0, scene;
  let elapsed = 0, started = 0, timer = null, phase = -1, tourTimer, tourIndex = 0;
  const tour = [
    ['granules', 'Granulat|Pellets|塑料颗粒'], ['screw', 'Schnecke|Screw|螺杆'],
    ['nozzle', 'Düse|Nozzle|喷嘴'], ['mold', 'Werkzeug|Mould|模具']
  ];
  // Tenths of a percent, sampled at equal intervals. Stop drawing on first contact.
  // Neither trace is a machine setting. The only task is reading the plotted travel.
  const pairs = [
    [
      [[990,993,996,998,1000], [990,996,999,999,999]],
      [[990,996,998,1000], [990,992,995,997,998]]
    ],
    [
      [[990,992,995,997,997], [990,995,998,999,999]],
      [[990,995,996,996,996], [990,992,995,998,998]]
    ],
    [
      [[990,995,998,1000], [990,992,994,997,1000]],
      [[990,993,998,1000], [990,996,997,999,1000]]
    ]
  ];
  let deck = [], round = 0, score = 0, pick = '';
  const playing = () => step === 'read' || step === 'reveal';
  const randomIndex = length => Math.floor(Math.random() * length);
  function deal() {
    const last = deck[0];
    deck = pairs.map(group => {
      const pair = group[randomIndex(group.length)];
      return randomIndex(2) ? pair : [...pair].reverse();
    });
    for (let i = deck.length - 1; i > 0; i--) {
      const j = randomIndex(i + 1);
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    if (last && last[0] === deck[0][0]) deck.push(deck.shift());
    round = score = 0;
    pick = '';
  }
  function answer() {
    const [a, b] = deck[round].map(values => values.indexOf(1000));
    if (a < 0 && b < 0) return 'neither';
    return b < 0 || (a >= 0 && a < b) ? 'traceA' : 'traceB';
  }
  function renderRound() {
    const percent = value => new Intl.NumberFormat(languages[language], {
      style: 'percent', maximumFractionDigits: 1
    }).format(value / 1000);
    const reveal = step === 'reveal';
    const final = round === deck.length - 1;
    const winner = answer();
    const tag = tr('Schichtprobe|Shift challenge|夜班挑战');
    $('number').textContent = (round + 1) + ' / ' + deck.length;
    $('label').textContent = tag + ' · ' + score + '/3 ' + tr('richtig|correct|答对');
    $('gesture').textContent = tr('Schließweg · Zeit nach rechts →|Closing travel · Time runs right →|合模行程 · 时间向右 →');
    $('scaleMid').textContent = percent(995);
    const alt = [];
    deck[round].forEach((data, i) => {
      const id = i ? 'B' : 'A';
      const points = data.map((v, k) => [120 + k * 111, 252 - (v - 990) * 20]);
      const [x,y] = points.at(-1);
      $('line' + id).setAttribute('points', points.join(' '));
      $('end' + id).setAttribute('transform', 'translate(' + x + ' ' + y + ')');
      $('end' + id).classList.toggle('winner', reveal && winner === 'trace' + id);
      const offset = data.at(-1) === 1000 ? -3 : 20;
      $('end' + id).querySelector('text').setAttribute('y', offset);
      alt.push(id + ' · ' + data.map(percent).join(', '));
    });
    $('picture').textContent = tr('Gleiche Zeitabstände|Equal time intervals|等时间间隔') + '. ' + alt.join('. ');
    $('title').textContent = tr('Welche Spur erreicht zuerst 100 %?|Which trace reaches 100% first?|哪条曲线先达到 100%？');
    $('lead').textContent = tr('A ist durchgezogen, B gestrichelt. Die obere Linie markiert die Schließposition.|A is solid, B is dashed. The top line marks full closure.|A 是实线，B 是虚线。顶线表示合模到位。');
    if (!reveal) return;
    const correct = pick === winner;
    $('title').textContent = (correct ? tr('Richtig|Correct|答对了') : tr('Lösung|Answer|答案')) + ' · ' + $(winner).textContent;
    const [a,b] = deck[round];
    if (a.at(-1) === 1000 && b.at(-1) === 1000) {
      $('lead').textContent = tr('Beide kommen an. Der linke Endpunkt auf der 100-%-Linie liegt einen Zeitschritt früher.|Both reach the line. The left endpoint on the 100% line is one interval earlier.|两条曲线都到达了顶线，左侧终点比右侧早一个时间间隔。');
    } else {
      $('lead').textContent = 'A · ' + percent(a.at(-1)) + '   /   B · ' + percent(b.at(-1)) + '. ' +
        tr(winner === 'neither' ? 'Beide bleiben unter der Marke.|Both stop short.|两条曲线都未到达顶线。' :
        'Nur eine Spur erreicht die Marke. Der Weg allein verrät die Ursache des Stopps nicht.|Only one reaches the line. Travel alone cannot explain the other stop.|只有一条曲线到达顶线。仅凭行程无法判断另一次停止的原因。');
    }
    if (final) $('advance').textContent = tr('Neue Runde →|Play again →|再来一轮 →');
  }
  const isChart = () => step === 'case' || step === 'solved';
  const graphic = (id, show) => $(id).setAttribute('display', show ? 'inline' : 'none');
  function positionPin(point) {
    $('pin').hidden = step !== 'intro' || !point.visible;
    if (!$('pin').hidden) {
      $('pin').style.left = point.x + 'px';
      $('pin').style.top = Math.max(27, point.y) + 'px';
    }
  }
  function diagram(ms) {
    const clamp = n => Math.min(1, Math.max(0, n));
    const closure = ms < 3500 ? clamp(ms / 3500) : 1 - clamp((ms - 21000) / 4000);
    $('moving').setAttribute('transform', 'translate(' + 78 * (reduced.matches ? Math.round(closure) : closure) + ' 0)');
    graphic('inside', ms >= 4800 && ms < 26000);
    graphic('drop', ms >= 26000);
    const y = reduced.matches ? 0 : 50 * (clamp((ms - 26000) / 2100) - 1);
    $('drop').setAttribute('transform', 'translate(0 ' + y + ')');
  }
  function updateClock(ms) {
    const index = phases.findLastIndex(([start]) => ms >= start);
    const [start, stage, label] = phases[index];
    const end = phases[index + 1]?.[0] ?? duration;
    const progress = (ms - start) / (end - start);
    if (scene) {
      scene.setStage(stage, reduced.matches ? Math.round(progress) : progress);
      if (phase !== index) scene.focusCycle(stage, reduced.matches);
    } else diagram(ms);
    phase = index;
    const title = (index + 1) + '/6 · ' + tr(label);
    if ($('phase').textContent !== title) $('phase').textContent = title;
    $('time').textContent = Math.floor(ms / 1000) + ' / 29 s';
    $('meter').value = ms;
  }
  function tick() {
    const ms = elapsed + performance.now() - started;
    if (ms >= duration) go('ring', $('actions').contains(document.activeElement));
    else updateClock(ms);
  }
  function pause() {
    if (timer !== null) elapsed += performance.now() - started;
    clearInterval(timer);
    timer = null;
    $('pause').textContent = tr('Fortsetzen|Resume|继续');
  }
  function resume() {
    started = performance.now();
    timer = setInterval(tick, 50);
    $('pause').textContent = tr('Pause|Pause|暂停');
  }
  function caption() {
    let line = tr('Ziehen zum Drehen|Drag to rotate|拖动旋转');
    if (isChart()) line = tr('Schließweg über die Zeit · Abstand vergrößert|Closing travel over time · Gap exaggerated|合模行程随时间变化 · 差距已放大');
    else if (step === 'path' && reduced.matches) line = tr('Granulat → Schnecke → Düse → Werkzeug|Pellets → screw → nozzle → mould|塑料颗粒 → 螺杆 → 喷嘴 → 模具');
    else if (step === 'path') line = tr('Symbolischer Weg|Illustrative path|路径示意') + ' · ' + tr(tour[tourIndex][1]);
    else if (!scene) line = tr('Schematische Ansicht|Schematic view|示意图');
    $('gesture').textContent = line;
  }
  function visit(index) {
    tourIndex = index;
    const id = tour[index][0];
    scene?.select(id);
    scene?.focus(id, reduced.matches);
    caption();
    if (index < tour.length - 1 && !reduced.matches) tourTimer = setTimeout(() => visit(index + 1), 1500);
  }
  function visual() {
    const chart = isChart() || playing();
    $('machine').hidden = !scene || chart;
    $('reset').hidden = !scene || chart;
    $('picturePanel').toggleAttribute('hidden', !!scene && !chart);
    $('pin').hidden = true;
    graphic('machineScene', !chart && step !== 'ring');
    graphic('ringScene', step === 'ring');
    graphic('mystery', isChart());
    graphic('traces', playing());
    graphic('grain', step === 'intro');
    graphic('flow', step === 'path');
    if (chart) return;
    if (!scene) {
      diagram(elapsed);
      if (step === 'intro') {
        $('pin').hidden = false;
        $('pin').style.left = '81.85%';
        $('pin').style.top = '20%';
      }
      return;
    }
    if (step === 'ring') {
      scene.setStage('done', 1);
      scene.select('part');
      scene.focus('part', reduced.matches);
    } else if (step === 'intro') {
      scene.setStage('close', 0);
      scene.resetView();
      scene.select('granules');
    }
  }
  function render() {
    document.body.dataset.step = step;
    const lang = languages[language];
    document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : lang;
    document.title = tr(text.name) + ' · TheTwoKings';
    document.querySelector('nav').ariaLabel = tr('Sprache|Language|语言');
    document.querySelectorAll('[data-lang]').forEach(button => button.setAttribute('aria-pressed', button.dataset.lang === lang));
    for (const [id, value] of Object.entries(text)) $(id).textContent = tr(value);
    const back = url.searchParams.get('from') === 'homepage-preview' ? '/homepage-preview.html' : '/';
    $('back').href = back + '?lang=' + lang + '#welten';
    $('lab').href = './?lang=' + lang;
    $('probe').href = 'werkzeugschliessen?lang=' + lang + '&mode=probe&from=' +
      (url.searchParams.get('from') === 'homepage-preview' ? 'nachtschicht-preview' : 'nachtschicht');
    $('legal').href = '/impressum.html?lang=' + lang;
    $('privacy').href = '/datenschutz.html?lang=' + lang;
    $('pin').ariaLabel = tr(text.follow);
    $('number').textContent = isChart() ? '02 / 02' : '01 / 02';
    const alt = tr(isChart() ? 'Gutlauf 100 %, zweiter Lauf 99,9 %|Good run 100%, second run 99.9%|第一次 100%，第二次 99.9%' :
      step === 'ring' ? 'Grüner Musterring|Green sample ring|绿色样环' : 'Spritzgießmaschine im Schnitt|Injection moulding machine cutaway|注塑机剖视图');
    $('picture').textContent = alt;
    $('machine').ariaLabel = alt;
    if (!playing()) ['label','title','lead'].forEach((id, i) => { $(id).textContent = tr(prompts[step][i]); });
    for (const button of $('actions').children) button.hidden = !actions[step].includes(button.id);
    $('feedback').hidden = !hint;
    $('feedback').textContent = hint ? tr(feedback[hint]) : '';
    $('clock').hidden = step !== 'cycle';
    $('meter').ariaLabel = tr(prompts.cycle[0]);
    $('pause').textContent = tr(timer === null ? 'Fortsetzen|Resume|继续' : 'Pause|Pause|暂停');
    if (step === 'cycle') updateClock($('meter').value);
    caption();
    if (playing()) renderRound();
  }
  function go(next, focus = true) {
    clearTimeout(tourTimer);
    pause();
    // The solved case is a guest checkpoint, not a stored learning result.
    // Replace the current history entry so reloads, Back and the homepage shell
    // retain the case even if the M01 link has not been opened yet.
    if (next === 'solved' && url.hash !== '#fall-2') {
      url.hash = 'fall-2';
      history.replaceState(history.state, '', url);
    } else if (next === 'intro' && url.hash === '#fall-2') {
      url.hash = '';
      history.replaceState(history.state, '', url);
    }
    step = next;
    hint = '';
    elapsed = 0;
    phase = -1;
    $('meter').value = 0;
    visual();
    if (step === 'path') visit(0);
    if (step === 'cycle') resume();
    render();
    if (focus) $(actions[step][0]).focus({preventScroll:true});
    if (playing() || step === 'solved') {
      // A scrolled hint or a small screen can leave the next chart off screen.
      const view = document.querySelector('.view');
      if (view.getBoundingClientRect().top < 0) view.scrollIntoView({block:'start'});
    }
    lockedUntil = performance.now() + 300;
  }
  function act(id) {
    if (performance.now() < lockedUntil || !actions[step].includes(id)) return;
    if (id === 'finish') return go('solved');
    if (id === 'challenge' || id === 'advance') {
      if (id === 'challenge' || round === deck.length - 1) deal();
      else round++;
      return go('read');
    }
    if (step === 'read') {
      pick = id;
      if (pick === answer()) score++;
      return go('reveal');
    }
    if (id === 'pause') return timer === null ? resume() : pause();
    if (id === 'radio' || id === 'lost') {
      hint = id;
      render();
      $('feedback').scrollIntoView({block:'nearest'});
      return;
    }
    const next = {follow:'path', cycle:'cycle', skip:'ring', case:'case', stop:'solved', again:'intro'}[id];
    if (next) go(next);
  }
  $('actions').addEventListener('click', event => {
    if (performance.now() < lockedUntil) event.preventDefault();
    else act(event.target.id);
  });
  $('pin').onclick = () => act('follow');
  $('reset').onclick = () => {
    clearTimeout(tourTimer);
    if (step === 'path') visit(0);
    else if (step === 'cycle') { scene.resetView(); scene.focusCycle(phases[phase][1], reduced.matches); }
    else visual();
  };
  for (const button of document.querySelectorAll('[data-lang]')) {
    button.onclick = () => {
      language = languages.indexOf(button.dataset.lang);
      url.searchParams.set('lang', languages[language]);
      history.replaceState(history.state, '', url);
      render();
    };
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  window.addEventListener('pagehide', pause);
  if (window.WilsonScene) {
    const model = new window.WilsonScene($('machine'), {
      extendedChute: true,
      onSelect(id) { if (id === 'hopper' || id === 'granules') act('follow'); },
      onView(points) { if (scene) positionPin(points.granules); },
      onError() { if (scene) { scene = null; document.body.dataset.view = 'fallback'; visual(); caption(); } }
    });
    if (model.healthy) scene = model;
  }
  document.body.dataset.view = scene?.mode === 'webgl' ? 'webgl' : 'fallback';
  scene?.setCutaway(true);
  scene?.setHighlight('outline');
  go(url.hash === '#fall-2' ? 'solved' : 'intro', false);
  lockedUntil = 0;
})();
