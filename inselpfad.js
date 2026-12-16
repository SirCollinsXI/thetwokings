'use strict';

(() => {
  const words = {
    de: {
      home: 'Zur Spielecke', language: 'Sprache', series: 'Dino-Kurier', title: 'Die Gezeitenpost',
      brief: 'Brief abholen → Leuchtturm', routeA: 'Oben trocken, unten zwei Riffe.',
      express: '02 · Die letzte Fähre →', standard: 'Zurück zu Auftrag 01', relay: 'Ersatzlinse abholen', rush: 'Linse zum Leuchtturm',
      rule: 'Nach dem Verlassen versinkt jedes Riff.', deadline: 'Letzte Fähre · Noch {n} Züge', finalTurn: 'Letzte Fähre · Letzter Zug',
      late: 'Fähre verpasst', rescue: 'Die Linse muss bis Zug 13 ankommen. Probiere den Weg im Norden.',
      relayed: 'Das Licht brennt!', rescueWin: 'Die Fähre sieht das Signal. Der nächste Hafen ist offen.',
      relayStart: 'Hol die Linse im Westen. Das Licht muss vor der Abfahrt brennen.', sunk: 'Riff versunken. Kein Rückweg über dieses Feld.',
      lens: 'Linse an Bord. Jetzt zum Leuchtturm im Nordosten.', noLens: 'Die Ersatzlinse liegt noch im Posthaus.', opening2: 'Nur bei Ebbe aufs Riff. Warte einen Zug.',
      lost: 'Die Fähre ist abgefahren. Gleich noch einmal?', retry: 'Erneut versuchen',
      map: 'Inselkarte', how: 'Nachbarfeld antippen oder Pfeiltasten nutzen. Leertaste zum Warten.',
      stamps: 'Bonusstempel für schnelle Zustellung', ridge: 'Höhenweg', reefRoute: 'Riffweg',
      earned: 'Stempel', both: 'Beide Stempel!', bonus: 'Bonus für die nächste Runde', goal: 'Ziel',
      opening: 'Riff unter Wasser. Einmal warten für Ebbe.', open: 'Ebbe! Jetzt ist der Riffweg frei.',
      order: 'Dein Postauftrag', walk: 'Laufen', up: 'Nach oben', right: 'Nach rechts', down: 'Nach unten', left: 'Nach links',
      tide: 'Jetzt', next: 'Danach', turns: 'Züge', low: 'Ebbe', high: 'Flut',
      wait: 'Warten', reset: 'Neu starten', again: 'Nochmal',
      toPost: 'Zum Posthaus', postHint: 'Das Posthaus liegt zwei Felder über dem Steg.',
      toBeacon: 'Zum Leuchtturm', beaconHint: 'Der Brief ist in deiner Tasche. Oben führt der trockene Weg herum. Unten liegen zwei Riffe.',
      delivered: 'Post zugestellt!', endHint: 'Der Leuchtturm hat deinen Brief erhalten.',
      dock: 'Steg', post: 'Posthaus', beacon: 'Leuchtturm', island: 'Land', reef: 'Riff', sea: 'Wasser',
      here: 'Dein Standort', available: 'Erreichbar', column: 'Spalte', row: 'Reihe',
      start: 'Hol den Brief im Posthaus, zwei Felder über dem Steg.', walked: 'Angekommen', waited: 'Du bleibst stehen. Der Wasserstand wechselt.',
      seaBlocked: 'Hier ist tiefes Wasser. Such dir ein benachbartes Landfeld.',
      edge: 'Hier endet die Karte. Dein Dino bleibt stehen.', far: 'Immer ein Feld pro Zug. Wähle ein direktes Nachbarfeld.',
      tideBlocked: 'Das Riff liegt unter Wasser. Warte einen Zug auf die Ebbe oder nimm den Höhenweg.',
      parcel: 'Brief abgeholt! Jetzt zum Leuchtturm.', empty: 'Der Leuchtturm wartet auf seinen Brief. Hol ihn zuerst im Posthaus.',
      secondMission: 'Nächster Auftrag · Zwei Briefe', won: 'Zustellung geschafft', current: 'Hier steht dein Dino. Wähle ein Nachbarfeld oder warte auf die nächste Tide.'
    },
    en: {
      home: 'Back to games', language: 'Language', series: 'Dino Courier', title: 'The Tide Post',
      brief: 'Collect the letter → Lighthouse', routeA: 'Dry ridge above, two reefs below.',
      express: '02 · The last ferry →', standard: 'Back to delivery 01', relay: 'Collect the spare lens', rush: 'Lens to the lighthouse',
      rule: 'Each reef sinks as soon as you leave it.', deadline: 'Last ferry · {n} turns left', finalTurn: 'Last ferry · Final turn',
      late: 'Ferry missed', rescue: 'Deliver the lens by turn 13. Try the northern route.',
      relayed: 'The light is on!', rescueWin: 'The ferry sees the signal. The next harbour is open.',
      relayStart: 'Get the lens in the west. Light the beacon before departure.', sunk: 'Reef lost. You cannot return across that square.',
      lens: 'Lens collected. Head for the lighthouse in the northeast.', noLens: 'Pick up the lens at the post office first.', opening2: 'Cross at low tide. Wait one turn.',
      lost: 'The ferry has left. Try again?', retry: 'Try again',
      map: 'Island map', how: 'Tap a neighbour or use the arrow keys. Press Space to wait.',
      stamps: 'Bonus stamps for a quick delivery', ridge: 'Ridge', reefRoute: 'Reefs',
      earned: 'Stamp', both: 'Both stamps!', bonus: 'Next bonus', goal: 'Goal',
      opening: 'Reef submerged. Wait once for low tide.', open: 'Low tide! The reef path is open.',
      order: 'Your delivery', walk: 'Move', up: 'Move up', right: 'Move right', down: 'Move down', left: 'Move left',
      tide: 'Now', next: 'Next', turns: 'Turns', low: 'Low tide', high: 'High tide',
      wait: 'Wait', reset: 'Start over', again: 'Play again',
      toPost: 'Reach the post office', postHint: 'The post office is two squares above the dock.',
      toBeacon: 'Reach the lighthouse', beaconHint: 'You have the letter. The dry ridge loops around the top. Two reefs cross the lower channel.',
      delivered: 'Letter delivered!', endHint: 'Your letter has reached the lighthouse.',
      dock: 'Dock', post: 'Post office', beacon: 'Lighthouse', island: 'Land', reef: 'Reef', sea: 'Water',
      here: 'You are here', available: 'Within reach', column: 'Column', row: 'Row',
      start: 'Collect the letter at the post office, two squares above the dock.', walked: 'Arrived', waited: 'You stay put while the tide turns.',
      seaBlocked: 'That is deep water. Choose a neighbouring land square.',
      edge: 'That is the edge of the map. Your dino stays put.', far: 'One square at a time. Choose a direct neighbour.',
      tideBlocked: 'This reef is submerged. Wait one turn for low tide or take the ridge.',
      parcel: 'Letter collected! Next stop, the lighthouse.', empty: 'The lighthouse is waiting for its letter. Pick it up at the post office first.',
      secondMission: 'Next delivery · Two letters', won: 'Delivery complete', current: 'Your dino is here. Choose a neighbouring square or wait for the tide.'
    },
    zh: {
      home: '返回游戏区', language: '语言', series: '恐龙邮差', title: '潮汐邮局',
      brief: '取信 → 灯塔', routeA: '上方是旱路，下方有两处礁石。',
      express: '02 · 末班渡轮 →', standard: '返回任务 01', relay: '领取备用透镜', rush: '把透镜送到灯塔',
      rule: '一离开礁石，它就会沉下去。', deadline: '末班渡轮 · 还剩 {n} 回合', finalTurn: '末班渡轮 · 最后一回合',
      late: '错过了渡轮', rescue: '在第 13 回合结束前送达透镜。试试北边的路线。',
      relayed: '灯亮了！', rescueWin: '渡轮看到了信号，下一个港口开放了。',
      relayStart: '先去西边取透镜，再赶在开船前点亮灯塔。', sunk: '礁石沉了，无法原路返回。',
      lens: '透镜已到手，前往东北方向的灯塔。', noLens: '请先去邮局取透镜。', opening2: '退潮才能走礁石，等一回合。',
      lost: '渡轮已经开走了，再试一次？', retry: '重试',
      map: '海岛地图', how: '点相邻格子或按方向键移动，按空格键等待。',
      stamps: '快速送达可获邮戳', ridge: '高地', reefRoute: '礁石',
      earned: '邮戳', both: '两枚邮戳已集齐！', bonus: '下次挑战', goal: '目标',
      opening: '礁石被淹没了。等一回合就退潮。', open: '退潮了！可以走礁石了。',
      order: '你的送信任务', walk: '移动', up: '向上走', right: '向右走', down: '向下走', left: '向左走',
      tide: '当前潮位', next: '下一回合', turns: '回合数', low: '低潮', high: '高潮',
      wait: '等待', reset: '重新开始', again: '再玩一次',
      toPost: '前往邮局', postHint: '邮局在码头正上方两格。', toBeacon: '前往灯塔', beaconHint: '信已装进邮袋。上方的高地可以绕行，下方的近路要经过两处礁石。',
      delivered: '信已送达！', endHint: '灯塔收到了你送来的信。',
      dock: '码头', post: '邮局', beacon: '灯塔', island: '陆地', reef: '礁石', sea: '海水',
      here: '你的位置', available: '可以抵达', column: '列', row: '行',
      start: '邮局在码头正上方两格，先去那里取信。', walked: '已到达', waited: '你原地等了一回合，潮位变了。',
      seaBlocked: '这里是深水区。请选择相邻的陆地。',
      edge: '已经到地图边缘了，小恐龙留在原地。', far: '每回合只能走一格，请选择上下左右相邻的格子。',
      tideBlocked: '礁石被海水淹没了。等一回合退潮，或者沿高地绕行。',
      parcel: '信已取到！下一站是灯塔。', empty: '灯塔正在等信，请先去邮局取信。',
      secondMission: '下一单 · 两封信', won: '送信成功', current: '小恐龙就在这里。可以走到相邻格子，或等一回合让潮位变化。'
    }
  };

  // The return run is a local puzzle. Only the original chart counts for the
  // expedition and leaderboard, so old saves and scores stay comparable.
  const expressMap = GezeitenKern.createMap(['lrllb', 'rsssl', 'plrld', 'sllls']);
  const departure = 13;
  let core = GezeitenKern;
  const submerged = new Set();
  const key = (x, y) => y * core.width + x;
  const directions = { up: [0,-1], down: [0,1], left: [-1,0], right: [1,0] };
  const express = () => core === expressMap;
  const missed = () => express() && !state.won && state.turn >= departure;
  const ended = () => state.won || missed();
  const byId = id => document.getElementById(id);
  const board = byId('board');
  const cells = [];
  const languageButtons = [...document.querySelectorAll('[data-lang]')];
  const directionButtons = [...document.querySelectorAll('[data-dir]')];
  const arrows = { ArrowUp: 'up', ArrowRight: 'right', ArrowDown: 'down', ArrowLeft: 'left', w: 'up', d: 'right', s: 'down', a: 'left', ' ': 'wait' };
  const url = new URL(window.location.href);
  const requested = (url.searchParams.get('lang') || 'de').toLowerCase().split('-')[0];
  let lang = Object.hasOwn(words, requested) ? requested : 'de';
  let state = core.start();
  let feedback = 'start';
  // Optional replay goals for this visit only. Saving, scoring and the map stay unchanged.
  const limits = { ridge: 9, reefRoute: 8 };
  const stamps = new Set();
  let approach = null;

  for (let y = 0; y < core.height; y++) {
    for (let x = 0; x < core.width; x++) {
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'tile';
      Object.assign(cell.dataset, { x, y, terrain: core.terrain(x, y) });
      const art = document.createElement('span');
      art.className = 'tile-art';
      art.setAttribute('aria-hidden', 'true');
      const label = document.createElement('span');
      label.className = 'tile-name';
      cell.append(art, label);
      board.append(cell);
      cells.push(cell);
    }
  }
  function message(t, nearReef) {
    if (express()) {
      if (missed()) return t.lost;
      if (state.won) return t.rescueWin;
      if (feedback === 'start') return t.relayStart;
      if (feedback === 'parcel') return t.lens;
      if (feedback === 'empty') return t.noLens;
      if (feedback === 'sunk') return t.sunk;
      if (feedback === 'tide') return t.opening2;
    }
    if (nearReef && (state.carrying || express()) && ['walked', 'waited'].includes(feedback)) {
      return core.tide(state) === 'high' ? t.opening : t.open;
    }
    if (feedback === 'walked') {
      return lang === 'zh' ? '已到达' + t[core.terrain(state.x, state.y)] + '。' : t.walked + ' · ' + t[core.terrain(state.x, state.y)] + '.';
    }
    if (feedback === 'won') {
      const score = state.turn + (lang === 'zh' ? ' 回合' : lang === 'en' ? ' turns' : ' Züge');
      const result = t.won + ' · ' + score;
      if (state.turn > limits[approach]) return result;
      return result + ' · ' + (stamps.size === 2 ? t.both : t.earned + ' ' + t[approach]);
    }
    return t[{ sea: 'seaBlocked', tide: 'tideBlocked' }[feedback] || feedback];
  }
  function render() {
    const t = words[lang];
    const tide = core.tide(state);
    document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : lang;
    document.title = t.title + ' · TheTwoKings';
    document.querySelectorAll('[data-copy]').forEach(el => { el.textContent = t[el.dataset.copy]; });
    document.querySelectorAll('[data-label]').forEach(el => { el.setAttribute('aria-label', t[el.dataset.label]); });
    languageButtons.forEach(el => el.setAttribute('aria-pressed', String(el.dataset.lang === lang)));
    const returnPath = url.searchParams.get('from') === 'homepage-preview' ? '/homepage-preview' : '/';
    byId('home').href = returnPath + '?lang=' + lang + '#spiele';
    Object.assign(board.dataset, {
      mission: express() ? 'express' : 'post',
      x: state.x, y: state.y, status: state.won ? 'won' : missed() ? 'missed' : 'playing', tide, carrying: state.carrying
    });
    let nearReef = false;
    for (const cell of cells) {
      const { x, y } = cell.dataset;
      const sunk = submerged.has(key(+x, +y));
      const terrain = sunk ? 'sea' : core.terrain(+x, +y);
      cell.dataset.terrain = terrain;
      cell.classList.toggle('submerged', sunk);
      const current = +x === state.x && +y === state.y;
      const available = !ended() && !sunk && !core.blocked(state, +x, +y);
      const goal = !ended() && terrain === (state.carrying ? 'beacon' : 'post');
      if (terrain === 'reef' && Math.abs(+x-state.x) + Math.abs(+y-state.y) === 1) nearReef = true;
      cell.classList.toggle('delivery-goal', goal);
      cell.classList.toggle('current', current);
      cell.classList.toggle('step', available);
      cell.tabIndex = current ? 0 : -1;
      const location = lang === 'zh' ? '第' + (+y + 1) + '行第' + (+x + 1) + '列' : t.column + ' ' + (+x + 1) + ', ' + t.row + ' ' + (+y + 1);
      cell.setAttribute('aria-label', [t[terrain], location, goal ? t.goal : '', current ? t.here : available ? t.available : ''].filter(Boolean).join(' · '));
      cell.lastElementChild.textContent = ['dock', 'post', 'beacon'].includes(terrain) ? t[terrain] : '';
    }
    for (const [id, route] of [['ridge-stamp','ridge'], ['reef-stamp','reefRoute']]) {
      const badge = byId(id);
      const earned = stamps.has(route);
      badge.dataset.earned = String(earned);
      badge.textContent = (earned ? '✓ ' : '☆ ') + t[route] + ' · ' + limits[route];
      badge.title = t[route] + ' · ' + (earned ? t.earned : t.turns + ' ≤ ' + limits[route]);
    }
    byId('chapter').textContent = express() ? '02' : '01';
    byId('objective').textContent = express()
      ? t[state.won ? 'relayed' : missed() ? 'late' : state.carrying ? 'rush' : 'relay']
      : t[state.won ? 'delivered' : state.carrying ? 'toBeacon' : 'toPost'];
    const remaining = Object.keys(limits).find(route => !stamps.has(route));
    byId('route').textContent = !state.won ? t[state.carrying ? 'routeA' : 'brief']
      : remaining ? t.bonus + ' · ' + t[remaining] + ' · ' + t.turns + ' ≤ ' + limits[remaining]
      : t.both;
    if (express()) {
      const remainingTurns = departure - state.turn;
      byId('route').textContent = state.won ? t.delivered : missed() ? t.rescue
        : (remainingTurns === 1 ? t.finalTurn : t.deadline.replace('{n}', remainingTurns));
    }
    byId('budget').textContent = express() ? ' / ' + departure : '';
    byId('controls').hidden = ended();
    byId('express').hidden = !state.won || express();
    byId('standard').hidden = !express();
    document.querySelector('.postmarks').hidden = express();
    document.querySelector('[data-ranking="inselpfad"]').hidden = express();
    byId('how').textContent = express() ? t.rule : t.how;
    byId('how').hidden = ended();
    byId('tide').textContent = t[tide];
    byId('next').textContent = ended() ? '—' : t[tide === 'low' ? 'high' : 'low'];
    byId('turn').textContent = String(state.turn);
    byId('signal').dataset.event = missed() ? 'missed' : feedback;
    byId('signal').textContent = message(t, nearReef);
    byId('wait').classList.toggle('tide-window', !ended() && nearReef && tide === 'high');
    byId('wait').disabled = ended();
    directionButtons.forEach(el => {
      el.setAttribute('aria-label', t[el.dataset.dir]);
      el.disabled = ended();
    });
    byId('reset').textContent = t[missed() ? 'retry' : state.won ? 'again' : 'reset'];
    byId('second-mission').hidden = !state.won;
    byId('second-mission').href = '/faehrpost/?mission=zwei-briefe&lang=' + lang;
    byId('chart-return').hidden = !state.won;
    window.GezeitenBild.draw(board);
  }
  function move(action, focusBoard) {
    if (ended()) return;
    // A vanished reef stays impassable even if the tide changes.
    const [dx, dy] = directions[action] || [0, 0];
    const x = state.x + dx, y = state.y + dy;
    const sunk = core.terrain(x, y) === 'reef' && submerged.has(key(x, y));
    const result = sunk ? { state, event: 'sunk' } : core.step(state, action);
    if (express() && result.state !== state && action !== 'wait' && core.terrain(state.x, state.y) === 'reef') {
      submerged.add(key(state.x, state.y));
      if (result.event === 'walked') result.event = 'sunk';
    }
    if (result.state.won && !express()) {
      // The beacon has exactly two entrances, from the ridge or from the last reef.
      approach = core.terrain(state.x, state.y) === 'reef' ? 'reefRoute' : 'ridge';
      if (result.state.turn <= limits[approach]) stamps.add(approach);
    }
    state = result.state;
    feedback = result.event;
    render();
    if (state.won && !express()) {
      window.TTKSeaMap?.complete('post');
      window.TTKLeaderboard?.finish('inselpfad', state.turn);
    }
    if (ended()) byId('reset').focus({ preventScroll: true });
    else if (focusBoard) board.querySelector('.current').focus({ preventScroll: true });
  }
  board.addEventListener('click', event => {
    const cell = event.target.closest('.tile');
    if (!cell || ended()) return;
    const dx = +cell.dataset.x - state.x;
    const dy = +cell.dataset.y - state.y;
    if (Math.abs(dx) + Math.abs(dy) === 1) {
      move(dx > 0 ? 'right' : dx < 0 ? 'left' : dy < 0 ? 'up' : 'down', true);
    } else {
      feedback = dx === 0 && dy === 0 ? 'current' : 'far';
      render();
      board.querySelector('.current').focus({ preventScroll: true });
    }
  });
  document.addEventListener('keydown', event => {
    // Let the player start with the keyboard and switch back from the pad.
    // Preserve button activation with Space and leave other page controls alone.
    if (!board.contains(event.target) && event.target !== document.body) {
      if (event.key === ' ' || (event.target !== byId('wait') && !directionButtons.includes(event.target))) return;
    }
    if (ended()) return;
    if (event.altKey || event.ctrlKey || event.metaKey || !Object.hasOwn(arrows, event.key)) return;
    event.preventDefault();
    if (!event.repeat) move(arrows[event.key], true);
  });
  directionButtons.forEach(el => el.addEventListener('click', () => move(el.dataset.dir, false)));
  byId('wait').addEventListener('click', () => move('wait', false));
  function restart(map) {
    core = map;
    submerged.clear();
    state = core.start();
    approach = null;
    feedback = 'start';
    render();
    board.querySelector('.current').focus({ preventScroll: true });
  }
  byId('reset').addEventListener('click', () => restart(core));
  byId('express').addEventListener('click', () => restart(expressMap));
  byId('standard').addEventListener('click', () => restart(GezeitenKern));
  languageButtons.forEach(el => el.addEventListener('click', () => {
    lang = el.dataset.lang;
    if (url.protocol === 'https:' || url.protocol === 'http:') {
      url.searchParams.set('lang', lang);
      history.replaceState(null, '', url);
    }
    render();
  }));
  render();
})();
