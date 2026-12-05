/* TheTwoKings Fährpost: browser shell. Rules are exclusively in FaehrKern. */
'use strict';

(() => {
  const $ = id => document.getElementById(id);
  let browserStorage;
  try { browserStorage = window.localStorage; } catch (_) { browserStorage = null; }
  const storage = FaehrSpeicher.create(browserStorage, FaehrKern.VERSION);
  const preferences = storage.getPreferences();
  const url = new URL(window.location.href);
  const requested = (url.searchParams.get('lang') || preferences.lang || 'de').toLowerCase().split('-')[0];
  let lang = Object.hasOwn(FaehrTexte, requested) ? requested : 'de';
  const initialMission = FaehrKern.missions.some(item => item.id === url.searchParams.get('mission')) ? url.searchParams.get('mission') : 'faehrdienst';
  let model = FaehrKern.createMission(initialMission);
  let state = model.start();
  let event = 'start';
  let facing = 'right';
  let assisted = false;
  let hintAction = null;
  let winRecord = null;
  let pendingRestart = null;
  let theme = preferences.theme || 'light';
  let motion = preferences.motion !== false;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const board = $('board');
  const scene = $('scene');
  const cells = [];
  const directions = {up:[0,-1], right:[1,0], down:[0,1], left:[-1,0]};
  const errors = new Set(['far','edge','sea','tide','ferryAway','stayAboard','bagFull','notAtPost','unknownLetter','alreadyDelivered','wrongRecipient','empty']);
  const missionName = id => id === 'faehrdienst' ? 'mission1' : 'mission2';
  const t = (key, values = {}) => {
    const text = FaehrTexte[lang][key] ?? FaehrTexte.de[key] ?? key;
    return text.replace(/\{(\w+)\}/g, (match, token) => Object.hasOwn(values, token) ? String(values[token]) : match);
  };
  const svgIcon = name => '<svg class="icon" aria-hidden="true"><use href="#i-' + name + '"/></svg>';
  const locationName = ferry => t(ferry.dock === 'west' ? 'westDock' : ferry.dock === 'east' ? 'eastDock' : 'channel');
  const atPost = () => !state.aboard && state.x === model.config.post.x && state.y === model.config.post.y;

  for (let y = 0; y < model.height; y++) {
    for (let x = 0; x < model.width; x++) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'tile';
      Object.assign(button.dataset, {x,y});
      button.tabIndex = -1;
      board.append(button);
      cells.push(button);
    }
  }

  function updateURL() {
    if (!['https:','http:'].includes(url.protocol)) return;
    url.searchParams.set('lang', lang);
    url.searchParams.set('mission', model.config.id);
    try { window.history.replaceState(null, '', url.href); } catch (_) { /* file and embedded modes remain playable */ }
  }

  function currentFocus() {
    board.querySelector('.current')?.focus({preventScroll:true});
  }

  function animationTransform(node) {
    const match = node?.getAttribute('transform')?.match(/translate\((-?[\d.]+)\s+(-?[\d.]+)\)\s+scale\(([\d.]+)\)/);
    return match ? `translate(${match[1]}px, ${match[2]}px) scale(${match[3]})` : null;
  }

  function draw(animate) {
    const old = {};
    if (animate && motion && !reducedMotion.matches) {
      for (const selector of ['.ferry-art','.courier-art']) old[selector] = animationTransform(scene.querySelector(selector));
    }
    FaehrSzene.draw(scene, model, state, {facing,lang,reducedMotion:!motion || reducedMotion.matches});
    for (const selector of Object.keys(old)) {
      const node = scene.querySelector(selector);
      const next = animationTransform(node);
      if (node?.animate && old[selector] && next && old[selector] !== next) {
        node.animate([{transform:old[selector]},{transform:next}], {duration:230, easing:'cubic-bezier(.2,.7,.3,1)'});
      }
    }
  }

  function renderScores() {
    const records = storage.getRecords();
    const target = $('scores-content');
    target.replaceChildren();
    for (const mission of FaehrKern.missions) {
      const section = document.createElement('section');
      section.className = 'score-block';
      const heading = document.createElement('h3');
      heading.textContent = t(missionName(mission.id));
      section.append(heading);
      for (const mode of ['unassisted','assisted']) {
        const row = document.createElement('div');
        row.className = 'score-line';
        const label = document.createElement('span');
        label.textContent = t(mode);
        const score = document.createElement('strong');
        const value = records[mission.id]?.[mode];
        score.textContent = value == null ? t('noBest') : t('bestTurns',{n:value});
        row.append(label,score);
        section.append(row);
      }
      target.append(section);
    }
    $('scores-version').textContent = t('rules') + ' ' + FaehrKern.VERSION;
  }

  function render(animate = false) {
    document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : lang;
    document.documentElement.dataset.theme = theme;
    document.documentElement.classList.toggle('reduced-motion', !motion || reducedMotion.matches);
    document.title = t('title') + ' · TheTwoKings';
    document.querySelectorAll('[data-copy]').forEach(node => { node.textContent = t(node.dataset.copy); });
    document.querySelectorAll('[data-label]').forEach(node => { node.setAttribute('aria-label',t(node.dataset.label)); });
    document.querySelectorAll('[data-lang]').forEach(button => button.setAttribute('aria-pressed',String(button.dataset.lang === lang)));
    const records = storage.getRecords();
    document.querySelectorAll('[data-mission]').forEach(button => {
      button.setAttribute('aria-pressed',String(button.dataset.mission === model.config.id));
      button.classList.toggle('completed',(records[button.dataset.mission]?.completions || 0)>0);
    });
    $('theme-button').setAttribute('aria-label',t(theme === 'light' ? 'themeDark' : 'themeLight'));
    $('theme-button').title = t(theme === 'light' ? 'themeDark' : 'themeLight');
    $('theme-icon').setAttribute('href',theme === 'light' ? '#i-moon' : '#i-sun');
    $('theme-help-button').textContent=t(theme==='light'?'themeDark':'themeLight');
    $('motion-button').textContent = t(motion && !reducedMotion.matches ? 'motionOn' : 'motionOff');
    $('motion-button').setAttribute('aria-pressed',String(motion && !reducedMotion.matches));
    $('motion-button').disabled = reducedMotion.matches;
    $('version').textContent = FaehrKern.VERSION;
    $('send-feedback').href = '/?lang='+lang+'&section=inselpfad#mitgestalten';
    $('chart-link').href = $('result-chart').href = '/seekarte?lang='+lang+'#hafen-post';
    $('mission-description').textContent = t(model.config.id === 'faehrdienst' ? 'mission1Desc' : 'mission2Desc');

    const ferry = model.ferry(state);
    Object.assign(board.dataset,{x:state.x,y:state.y,turn:state.turn,mission:state.missionId,status:state.won?'won':'playing',aboard:state.aboard,carrying:state.carrying||'',delivered:state.delivered.join(','),tide:model.tide(state)});
    for (const cell of cells) {
      const x = Number(cell.dataset.x), y = Number(cell.dataset.y);
      const terrain = model.terrain(x,y);
      const current = state.x === x && state.y === y;
      const available = !state.won && !model.blocked(state,x,y);
      cell.dataset.terrain = terrain;
      cell.classList.toggle('current',current);
      cell.classList.toggle('available',available);
      cell.tabIndex = current && !state.won ? 0 : -1;
      if (current) cell.setAttribute('aria-current','location'); else cell.removeAttribute('aria-current');
      const name = x === ferry.x && y === ferry.y ? t('ferry') : terrain === 'dock' ? t(x<4?'westDock':'eastDock') : t(terrain);
      const label = t('cell',{row:y+1,col:x+1,terrain:name});
      cell.setAttribute('aria-label',[label,current?t('current'):'',available?t('reachable'):''].filter(Boolean).join(' · '));
      cell.disabled = state.won;
    }
    draw(animate);
    $('turn').textContent = String(state.turn);
    $('tide').textContent = t(model.tide(state));
    $('tide').title = t('tideNext') + ': ' + t(model.tide({turn:state.turn+1}));
    $('ferry-state').textContent = state.aboard ? t('onBoard') : locationName(ferry);
    $('forecast').replaceChildren();
    model.forecast(state).forEach((position,index) => {
      const item = document.createElement('li');
      item.dataset.x = position.x;
      item.dataset.phase = position.phase;
      const when = document.createElement('small');
      when.textContent = t(['now','inOne','inTwo'][index]);
      const where = document.createElement('strong');
      where.textContent = locationName(position);
      const water = document.createElement('span');
      water.textContent = t(model.tide({turn:state.turn+index}));
      item.append(when,where,water);
      $('forecast').append(item);
    });

    let objective = 'goPost';
    let explanation = 'postHint';
    if (state.won) { objective='allDelivered'; explanation=model.config.id==='faehrdienst'?'result1':'result2'; }
    else if (state.carrying) { objective=state.carrying==='lighthouse'?'goLighthouse':'goWorkshop'; explanation='carryHint'; }
    else if (atPost() && !model.config.autoPickup) { objective='chooseLetter'; explanation='chooseHint'; }
    else if (state.delivered.length) objective='returnPost';
    if (state.aboard) explanation='onBoardHint';
    $('objective').textContent = t(objective);
    $('objective-hint').textContent = t(explanation);
    $('bag-content').textContent = state.carrying ? t('letterFor',{place:t(state.carrying)}) : t('bagEmpty');
    $('bag-capacity').textContent = state.carrying ? t('bagFull') : '0 / 1';
    $('aboard-note').hidden = !state.aboard;
    const deliveries = $('delivery-list');
    deliveries.replaceChildren();
    for (const letter of model.config.letters) {
      const done = state.delivered.includes(letter.id);
      const row = document.createElement('div');
      row.className = 'delivery-item' + (done?' complete':'');
      row.dataset.recipient = letter.recipientId;
      row.dataset.delivered = String(done);
      const symbol = document.createElement('span');
      symbol.className = 'delivery-symbol';
      symbol.setAttribute('aria-hidden','true');
      symbol.innerHTML = done ? svgIcon('check') : FaehrSzene.icon(letter.recipientId);
      const text = document.createElement('div');
      const name = document.createElement('strong');
      name.textContent = t(letter.recipientId);
      const status = document.createElement('small');
      status.textContent = t(done?'done':'pending');
      text.append(name,status);
      row.append(symbol,text);
      deliveries.append(row);
    }
    const pickup = $('pickup');
    const available = model.config.autoPickup ? [] : model.availableLetters(state);
    const priorPickup = document.activeElement?.dataset.pickup;
    pickup.replaceChildren();
    for (const letter of available) {
      const button = document.createElement('button');
      button.type='button';
      button.dataset.pickup=letter.id;
      button.textContent=t('pickup',{place:t(letter.recipientId)});
      pickup.append(button);
    }
    pickup.hidden=available.length===0;
    if (priorPickup && available.some(item=>item.id===priorPickup)) pickup.querySelector('[data-pickup="'+priorPickup+'"]').focus({preventScroll:true});

    const signalText = t('event_'+event);
    if ($('signal').textContent !== signalText) $('signal').textContent=signalText;
    $('signal').dataset.error=String(errors.has(event));
    $('wait').disabled=state.won;
    $('wait-label').textContent=t(state.aboard?'ride':'wait');
    document.querySelectorAll('[data-dir]').forEach(button=>{button.disabled=state.won;});
    $('hint').disabled=state.won;
    $('hint-text').hidden=!hintAction;
    if (hintAction) $('hint-text').textContent = hintAction.startsWith('pickup:') ? t('hintPickup',{place:t(hintAction.slice(7))}) : t('hintMove',{action:t(hintAction)});
    $('active-mission').hidden=state.won;
    $('result').hidden=!state.won;
    if (state.won) {
      $('result-description').textContent=t(model.config.id==='faehrdienst'?'result1':'result2');
      $('result-turns').textContent=String(state.turn);
      $('result-best').textContent=winRecord?.isNewBest ? t('newBest') : t('best')+': '+t('bestTurns',{n:winRecord?.best ?? state.turn});
      $('result-assistance').textContent=t(assisted?'assisted':'unassisted');
      $('next-mission').hidden=model.config.id!=='faehrdienst';
    }
    $('feedback-context').textContent=t('feedbackPrefill',{mission:t(missionName(model.config.id)),version:FaehrKern.VERSION});
    $('storage-note').hidden=storage.isAvailable();
    if ($('scores-dialog').open) renderScores();
  }

  function move(action,focus = false) {
    if (state.won) return;
    const result=model.step(state,action);
    const changed=result.state!==state;
    if (changed && (action==='left'||action==='right')) facing=action;
    state=result.state;
    event=result.event;
    if (changed) hintAction=null;
    if (state.won) winRecord=storage.recordWin(model.config.id,state.turn,assisted);
    render(changed);
    if (state.won) {
      $('result-title').focus({preventScroll:true});
      if (window.innerWidth <= 880) $('result').scrollIntoView({block:'center',behavior:motion&&!reducedMotion.matches?'smooth':'instant'});
    }
    else if (event==='chooseLetter' && model.availableLetters(state).length && !model.config.autoPickup) {
      $('pickup').querySelector('button')?.focus({preventScroll:true});
      if (window.innerWidth <= 880) document.querySelector('.mission-panel').scrollIntoView({block:'start',behavior:motion&&!reducedMotion.matches?'smooth':'instant'});
    } else {
      if (focus) currentFocus();
      if (action.startsWith('pickup:') && window.innerWidth <= 880) $('play-region').scrollIntoView({block:'start',behavior:motion&&!reducedMotion.matches?'smooth':'instant'});
    }
  }

  function reset(id=model.config.id) {
    model=FaehrKern.createMission(id);
    state=model.start();
    event='start';
    facing='right';
    assisted=false;
    hintAction=null;
    winRecord=null;
    updateURL();
    render();
    currentFocus();
    if (window.innerWidth <= 880) $('play-region').scrollIntoView({block:'start',behavior:motion&&!reducedMotion.matches?'smooth':'instant'});
  }

  function askReset(id) {
    if (state.turn===0 || state.won) { reset(id); return; }
    pendingRestart=id;
    $('reset-dialog').showModal();
    $('cancel-reset').focus();
  }

  board.addEventListener('click',click=>{
    const cell=click.target.closest('.tile');
    if (!cell||state.won) return;
    const dx=Number(cell.dataset.x)-state.x,dy=Number(cell.dataset.y)-state.y;
    if (Math.abs(dx)+Math.abs(dy)===1) move(dx===1?'right':dx===-1?'left':dy===1?'down':'up',true);
    else {event=dx===0&&dy===0?'current':'far';render();currentFocus();}
  });
  document.querySelectorAll('[data-dir]').forEach(button=>button.addEventListener('click',()=>move(button.dataset.dir)));
  $('wait').addEventListener('click',()=>move('wait'));
  $('pickup').addEventListener('click',click=>{
    const button=click.target.closest('[data-pickup]');
    if (button) move('pickup:'+button.dataset.pickup,true);
  });
  document.addEventListener('keydown',key=>{
    if (key.altKey||key.ctrlKey||key.metaKey||key.repeat||document.querySelector('dialog[open]')) return;
    const target=key.target;
    if (target.closest('input,textarea,select,[contenteditable=true]')) return;
    const inBoard=board.contains(target);
    const inControls=target.closest('.control-row');
    const inPage=target===document.body||target===document.documentElement;
    if (!inBoard&&!inControls&&!inPage) return;
    const actions={ArrowUp:'up',ArrowRight:'right',ArrowDown:'down',ArrowLeft:'left',KeyW:'up',KeyD:'right',KeyS:'down',KeyA:'left'};
    let action=actions[key.code]||actions[key.key];
    if ((key.code==='Space'||key.key===' ')&&(inBoard||inPage)) action='wait';
    if (!action) return;
    key.preventDefault();
    move(action,true);
  });
  document.querySelectorAll('[data-lang]').forEach(button=>button.addEventListener('click',()=>{
    lang=button.dataset.lang;
    storage.setPreferences({lang});
    $('copy-status').textContent='';
    updateURL();
    render();
  }));
  document.querySelectorAll('[data-mission]').forEach(button=>button.addEventListener('click',()=>{
    if (button.dataset.mission!==model.config.id) askReset(button.dataset.mission);
  }));
  $('reset').addEventListener('click',()=>askReset(model.config.id));
  $('again').addEventListener('click',()=>reset());
  $('next-mission').addEventListener('click',()=>reset('zwei-briefe'));
  $('confirm-reset').addEventListener('click',()=>{
    $('reset-dialog').close();
    reset(pendingRestart||model.config.id);
    pendingRestart=null;
  });
  $('cancel-reset').addEventListener('click',()=>{$('reset-dialog').close();pendingRestart=null;});
  $('hint').addEventListener('click',()=>{
    const solution=model.solve(state);
    if (solution?.length) {assisted=true;hintAction=solution[0];render();}
  });
  const toggleTheme=()=>{
    theme=theme==='light'?'dark':'light';storage.setPreferences({theme});render();
  };
  $('theme-button').addEventListener('click',toggleTheme);
  $('theme-help-button').addEventListener('click',toggleTheme);
  $('motion-button').addEventListener('click',()=>{
    motion=!motion;storage.setPreferences({motion});render();
  });
  reducedMotion.addEventListener?.('change',()=>render());
  $('help-button').addEventListener('click',()=>$('help-dialog').showModal());
  $('scores-button').addEventListener('click',()=>{renderScores();$('scores-dialog').showModal();});
  $('feedback-button').addEventListener('click',()=>{$('copy-status').textContent='';$('feedback-copy-fallback').hidden=true;$('feedback-dialog').showModal();});
  document.querySelectorAll('[data-close]').forEach(button=>button.addEventListener('click',()=>button.closest('dialog').close()));
  $('copy-feedback').addEventListener('click',async()=>{
    const text=$('feedback-context').textContent+'\n'+t('turns')+': '+state.turn+'\n\n'+$('feedback-note').value.trim();
    try {await navigator.clipboard.writeText(text);$('copy-status').textContent=t('copied');}
    catch (_) {
      $('copy-status').textContent=t('copyFailed');
      const fallback=$('feedback-copy-fallback');
      fallback.value=text;fallback.hidden=false;fallback.focus();fallback.select();
    }
  });

  // Read-only public diagnostics, also useful to an automated browser test.
  window.FaehrApp=Object.freeze({
    getState:()=>({...state,delivered:[...state.delivered]}),
    getLanguage:()=>lang,
    getMission:()=>model.config.id,
    version:FaehrKern.VERSION
  });
  updateURL();
  render();
})();
