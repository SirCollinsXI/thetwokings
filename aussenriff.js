(() => {
  'use strict';
  const map = window.HarbourStation;
  const words = {
    title: ['Das Außenriff','The Outer Reef','外海礁群'], series: ['Dino-Kurier · Zweite Zustellung','Dino Courier · Second delivery','恐龙邮差 · 第二次投递'],
    brief: ['Der Nebel zieht auf. Hol die Ersatzlinse in der Werkstatt und bring sie zum Leuchtfeuer am Außenriff.','Fog is rolling in. Collect the spare lens from the workshop and deliver it to the outer reef beacon.','雾要来了。去工坊取备用透镜，送到外海礁群的灯塔。'],
    map: ['Karte des Außenriffs','Chart of the outer reef','外海礁群地图'], land: ['Hafentor · Landweg','Harbour gate · Land route','港口大门 · 陆路'], bridge: ['Schwimmbrücke · Riffpassage','Floating bridge · Reef passage','浮桥 · 礁石航道'],
    startLand: ['Der Weg beginnt am Westtor. Folge den Stegen nach Osten zur Werkstatt.','Start at the west gate. Follow the jetties east towards the workshop.','从西门出发，沿栈道向东前往工坊。'],
    startBridge: ['Die Crew hat die Schwimmbrücke ausgelegt. Folge ihr nach rechts und überquere das erste Riff bei Ebbe.','The crew has laid out the floating bridge. Head right, then cross the first reef at low tide.','船员已经搭好浮桥。向右走，趁低潮跨过第一片礁石。'],
    toPost: ['Die Ersatzlinse abholen','Collect the spare lens','领取备用透镜'], toBeacon: ['Zum Leuchtfeuer','Reach the beacon','前往灯塔'],
    onLand: ['Die Werkstatt liegt zwei Felder östlich und eins südlich vom Tor.','The workshop is two squares east and one south of the gate.','工坊在大门以东两格、以南一格。'],
    onBridge: ['Am Ende der Schwimmbrücke geht es nach Norden zur Werkstatt.','At the end of the floating bridge, turn north to reach the workshop.','走到浮桥尽头，向北即可到达工坊。'],
    carryLand: ['Vom Südpfad führt ein trockener Umweg zum Feuer. Quer übers Riff geht es kürzer.','The southern path stays dry. The reef crossing is shorter.','南边的小路不受潮汐影响，穿过礁石则距离更短。'],
    carryBridge: ['Folge den Stegen nach Osten. Hinter dem letzten Riff geht es nach Norden zum Feuer.','Follow the jetties east. Turn north after the last reef to reach the beacon.','沿栈道向东走。越过最后一片礁石后，向北前往灯塔。'],
    end: ['Am Außenriff brennt wieder Licht.','The outer reef beacon is lit again.','外海礁群的灯塔又亮起来了。'], endHint: ['Deine Linse weist den Schiffen den Weg.','Your lens is guiding ships through the fog.','你送来的透镜正在为雾中的船只指路。'],
    tide: ['Wasserstand','Tide now','当前潮位'],next:['Nächster Zug','Next turn','下一回合'],low:['Ebbe','Low tide','低潮'],high:['Flut','High tide','高潮'],turns:['Züge','turns','回合'],
    wait:['Warten','Wait','等待'], how:['Tippe auf ein Nachbarfeld oder nutze die Pfeiltasten. Mit der Leertaste wartest du. Bei Ebbe kannst du ein Riff betreten.','Tap an adjacent square or use the arrow keys. Press Space to wait. Enter reef squares at low tide.','轻点相邻格或按方向键移动，空格键等待。低潮时可以进入礁石格。'],
    parcel:['Linse verstaut. Weiter zum Leuchtfeuer!','Lens packed. On to the beacon!','已装好透镜，前往灯塔！'], empty:['Ohne Ersatzlinse bleibt das Leuchtfeuer dunkel. Zuerst zur Werkstatt!','The beacon needs its spare lens. Visit the workshop first.','灯塔需要备用透镜，请先去工坊。'],
    tideBlock:['Das Riff ist überflutet. Warte auf die Ebbe.','The reef is submerged. Wait for low tide.','礁石被淹没了，等一回合吧。'],sea:['Wasser','Water','海水'],seaBlock:['Hier ist tiefes Wasser. Wähle einen Steg.','This is deep water. Choose a jetty.','这里是深水区，请走栈道。'], edge:['Hier endet die Karte.','This is the edge of the chart.','这里是地图边缘。'], far:['Wähle ein direkt benachbartes Feld.','Choose a directly adjacent square.','请选择紧邻的格子。'], waited:['Der Dino wartet, die Tide wechselt.','The dino waits as the tide turns.','小恐龙原地等待，潮位变了。'], walked:['Angekommen','Arrived','已到达'],
    dock:['Einstieg','Start','起点'], post:['Werkstatt','Workshop','工坊'], beacon:['Leuchtfeuer','Beacon','灯塔'], island:['Land','Land','陆地'], reef:['Riff','Reef','礁石'], here:['Hier bist du','You are here','当前位置'],
    move:['Bewegen','Move','移动'],up:['Nach oben','Move up','向上'],down:['Nach unten','Move down','向下'],left:['Nach links','Move left','向左'],right:['Nach rechts','Move right','向右']
  };
  const id = value => document.getElementById(value);
  const routeParam = new URLSearchParams(location.search).get('route');
  const earned = window.TTKSeaMap?.getProgress() || [];
  const route = routeParam === 'bridge' || (!routeParam && earned.includes('pirate') && !earned.includes('dock')) ? 'bridge' : 'land';
  const core = GezeitenKern.outerReef[route];
  const station = 'aussenriff-' + route;
  const feedbackLink = document.querySelector('a[data-word="feedback"]');
  const feedbackTarget = new URL(feedbackLink.href);
  feedbackTarget.searchParams.set('route',route);
  feedbackLink.href = feedbackTarget.href;
  const board = id('board');
  const directions = { ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right' };
  const cells = [];
  let state = core.start();
  let signal = route === 'land' ? 'startLand' : 'startBridge';

  for (let y = 0; y < core.height; y++) {
    for (let x = 0; x < core.width; x++) {
      const tile = document.createElement('button');
      tile.className = 'tile';
      Object.assign(tile.dataset,{x,y,terrain:core.terrain(x,y)});
      const label = document.createElement('span');
      label.className = 'tile-name';
      tile.append(label);
      cells.push(tile);
      board.append(tile);
    }
  }
  function render() {
    const t = map.text;
    document.title = t('title') + ' · TheTwoKings';
    const tide = core.tide(state);
    Object.assign(board.dataset,{x:state.x,y:state.y,tide,carrying:state.carrying,status:state.won?'won':'playing',route});
    for (const tile of cells) {
      const {x,y,terrain} = tile.dataset;
      const here = +x === state.x && +y === state.y;
      tile.tabIndex = here ? 0 : -1;
      tile.classList.toggle('current',here);
      tile.classList.toggle('step',!state.won && !core.blocked(state,+x,+y));
      tile.setAttribute('aria-label', [t(terrain),String.fromCharCode(65 + +x) + (+y + 1), here ? t('here') : ''].filter(Boolean).join(' · '));
      tile.firstChild.textContent = ['dock','post','beacon'].includes(terrain) ? t(terrain) : '';
    }
    id('turn').textContent = state.turn;
    id('tide').textContent = t(tide);
    id('next').textContent = state.won ? '—' : t(tide === 'low' ? 'high' : 'low');
    id('route-name').textContent = t(route);
    id('objective').textContent = t(state.won ? 'end' : state.carrying ? 'toBeacon' : 'toPost');
    id('objective-hint').textContent = t(state.won ? 'endHint' : (state.carrying ? 'carry' : 'on') + (route === 'land' ? 'Land' : 'Bridge'));
    const message = signal === 'walked' ? t(signal) + ' · ' + t(core.terrain(state.x,state.y)) : t(signal);
    id('signal').textContent = state.won ? t('end') + ' · ' + state.turn + ' ' + t('turns') : message;
    id('signal').dataset.event = state.won ? 'won' : signal;
    id('wait').disabled = state.won;
    document.querySelectorAll('[data-dir]').forEach(button => { button.disabled = state.won; });
    id('round-return').hidden = !state.won;
    map.renderScores(station,'turns');
    window.GezeitenBild.draw(board);
  }
  function move(direction, focusBoard) {
    if (state.won) return;
    const result = core.step(state,direction);
    state = result.state;
    signal = ({tide:'tideBlock',sea:'seaBlock'})[result.event] || result.event;
    if (state.won) map.finish(station,state.turn,'reef');
    render();
    if (state.won) id('round-return').focus({preventScroll:true});
    else if (focusBoard) board.querySelector('.current').focus({preventScroll:true});
  }
  id('public-board').dataset.ranking = station;
  id('wait').onclick = () => move('wait',false);
  id('reset').onclick = () => {
    state = core.start(); signal = route === 'land' ? 'startLand' : 'startBridge'; render();
    board.querySelector('.current').focus({preventScroll:true});
  };
  document.querySelectorAll('[data-dir]').forEach(button => button.onclick = () => move(button.dataset.dir,false));
  board.onclick = e => {
    const tile = e.target.closest('.tile');
    if (!tile || state.won) return;
    const dx = +tile.dataset.x - state.x, dy = +tile.dataset.y - state.y;
    if (Math.abs(dx) + Math.abs(dy) === 1) move(dx ? (dx>0?'right':'left') : (dy>0?'down':'up'),true);
    else { signal='far'; render(); }
  };
  board.onkeydown = e => {
    const action = directions[e.key] || (e.key === ' ' ? 'wait' : '');
    if (action) { e.preventDefault(); move(action,true); }
  };
  map.init(words,render);
})();
