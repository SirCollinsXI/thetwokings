(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const el = (name, value) => {
    const node = document.createElement(name);
    node.textContent = value;
    return node;
  };
  const set = (id, value) => {
    const node = $(id);
    if (node.textContent !== value) node.textContent = value;
  };
  const label = (node, text) => {
    node.title = text;
    node.setAttribute('aria-label', text);
  };
  const locales = ['de', 'en', 'zh'];
  let lang = Math.max(0, locales.indexOf(new URLSearchParams(location.search).get('lang')));
  const t = (id,...args) => (blockLabels[id] || words[id])[lang].replace(/\{(\d+)\}/g, (_,i) => args[i]);
  const pad = x => String(x).padStart(2,'0');
  const binary = x => x.toString(2).padStart(8,'0');
  const hex = x => x.toString(16).toUpperCase().padStart(2,'0');
  const renderNumber = x => $('format').value === '2' ? binary(x) : $('format').value === '16' ? hex(x) : x;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  try {
    const theme = localStorage.getItem('ttk-home-theme');
    if (['light','dark'].includes(theme)) document.documentElement.classList.add(theme);
  } catch (_) {}

  // Each mission keeps its own draft and paused CPU until the tab closes.
  function draft(index, preset = BridgeGame.presets[index]) {
    const run = BridgeGame.create(index, preset.source, preset.gates);
    return {source:preset.source, gates:preset.gates.slice(), run, input:0, solved:false};
  }
  const slots = BridgeGame.presets.map((_, i) => draft(i));
  let index = 0, mode = 0, slot = slots[0], timer = 0, hint = false, inspecting = '';
  let bit = 0, probe = null, overflow = false, voltage = 0;
  let previousByte = null, frame = 0, visible = true, drawn = -Infinity;
  let from = 0, at = 0, destination = 0, since = 0;
  const gates = all('[data-g]'), pins = all('[data-pin]');
  const nextType = {OR:'XOR', XOR:'AND', AND:'OR'};
  const wires = all('[data-wire]').map(wire => {
    const pulse = wire.cloneNode();
    pulse.removeAttribute('data-wire');
    pulse.classList.add('pulse');
    wire.parentNode.append(pulse);
    return {wire, pulse};
  });

  function animate(now) {
    frame = 0;
    const f = reduced.matches ? 1 : Math.max(0, Math.min(1, (now-since)/420));
    at = from + (destination-from)*f*f*(3-2*f);
    const game = slot.run;
    if (now-drawn >= 55 || reduced.matches) {
      Coast.draw($('island'), at, game.goal, reduced.matches ? 0 : now/1000, game.won && f===1);
      drawn = now;
    }
    if (!document.hidden && visible && !reduced.matches) frame = requestAnimationFrame(animate);
  }
  function paint() {
    if (frame) cancelAnimationFrame(frame);
    drawn = -Infinity;
    animate(performance.now());
  }

  // The probe can inspect a truth-table row without injecting a CPU input.
  function inspectRow(row) {
    probe = row;
    drawBoard();
  }
  function drawTable() {
    const rows = Circuit.check(slot.gates);
    const passed = rows.filter(r => r.ok).length;
    set('grade', t('grade',passed));
    $('grade').classList.toggle('good', passed === 8);
    const body = document.querySelector('#table tbody');
    body.textContent = '';
    rows.forEach(r => {
      const row = el('tr','');
      if (!r.ok) row.className = 'bad';
      const cell = el('td','');
      const button = el('button', [r.a,r.b,r.cin].join(' '));
      button.onclick = () => {
        inspectRow([r.a, r.b, r.cin]);
        $('hardware').scrollIntoView({block:'start'});
        pins[0].focus({preventScroll:true});
      };
      cell.append(button);
      row.append(cell, el('td', r.sum+' '+r.cout), el('td',r.expectedSum+' '+r.expectedCarry), el('td',r.ok?'✓':'×'));
      body.append(row);
    });
  }
  const chain = [];
  for (let i=7;i>=0;i--) {
    const button = el('button','');
    button.append(el('b',''),el('small',''));
    button.onclick = () => { bit = i; inspectRow(null); };
    $('chain').append(button);
    chain[i] = button;
  }
  function example() {
    return overflow ? {a:255,b:1} : slot.run.trace || {a:5,b:3};
  }
  function drawBoard() {
    const {a,b,subtract} = example();
    const total = Circuit.add(slot.gates,a,b,subtract);
    const row = probe ? Circuit.bit(slot.gates,...probe) : total.bits[bit];
    const signals = [row.a,row.b,row.cin,...row.nodes];
    wires.forEach(({wire,pulse},i) => {
      wire.classList.toggle('on',!!signals[i]);
      pulse.style.display = signals[i] ? '' : 'none';
    });
    [...pins,$('sum'),$('carry')].forEach((pin,i) => {
      const value = i < 3 ? signals[i] : i === 3 ? row.sum : row.cout;
      pin.classList.toggle('on',!!value);
      pin.querySelector('b').textContent = value;
      if (i<3) {
        label(pin,t('pin',['A','B','Cᵢ'][i]));
        pin.setAttribute('aria-pressed',String(!!value));
      }
    });
    gates.forEach((button,i) => {
      const type = slot.gates[i];
      button.dataset.type = type;
      button.querySelector('span').textContent = type;
      button.classList.toggle('on',!!row.nodes[i]);
      button.classList.toggle('prompt',i===0 && index===0 && type!=='XOR' && mode===0);
      label(button,t('block',i+1,type,row.nodes[i],nextType[type]));
    });
    set('probe',probe?t('manual')+' · '+probe.join(' + '):t('probe',bit));
    set('answer','S '+row.sum+' · Cₒ '+row.cout);
    set('how',t('how'+mode));
    set('math',(overflow || !slot.run.trace?t('sample'):t('last'))+' · '+a+(subtract?' − ':' + ')+b+' = '+total.value+' · C '+total.carry);
    set('overflow',overflow?t('backSample'):'255 + 1');
    $('overflow').setAttribute('aria-pressed',String(overflow));
    total.bits.forEach(({sum,cout},i) => {
      const button = chain[i];
      button.firstChild.textContent = sum;
      button.lastChild.textContent = 'C'+cout;
      button.setAttribute('aria-pressed',String(!probe && i===bit));
      button.classList.toggle('on',!!sum);
      label(button,t('bit',i,sum,cout));
    });
    set('chainInfo',t('chain')+(subtract?' '+t('inverse'):''));
    set('voltage','IN '+voltage);
    set('channels',t('conducts',voltage?'nMOS':'pMOS'));
    set('not','OUT '+(1-voltage));
  }
  gates.forEach((node,i) => node.onclick = () => {
    slot.gates[i] = nextType[slot.gates[i]];
    restart(true);
  });
  pins.forEach((button,i) => button.onclick = () => {
    const values = pins.map(p => Number(p.querySelector('b').textContent));
    values[i] ^= 1;
    inspectRow(values);
  });
  $('grade').onclick = () => {
    $('table').open = true;
    $('table').querySelector('summary').focus();
    $('table').scrollIntoView({block:'nearest'});
  };
  $('overflow').onclick = () => { overflow = !overflow; bit = overflow?7:0; inspectRow(null); };
  $('voltage').onclick = () => { voltage ^= 1; drawBoard(); };

  function advice() {
    const game = slot.run;
    if (slot.error) return errorText();
    if (index!==3 && game.won) return t('win'+index);
    if (hint) return t('hint'+(!game.valid && index!==3?0:index),game.goal-1);
    if (!game.valid && index!==3) {
      if (index===0 && slot.gates.join()===BridgeGame.presets[0].gates.join())
        return game.cpu.halted ? t('wrong',game.cpu.out&15) : t('intro0');
      return t('invalid');
    }
    if (index===2) return t('intro2',game.crowns,game.goal);
    if (index===3) return t('intro3');
    if (game.delivered) return t('delivered');
    if (game.sumReady) return t(game.cpu.halted?'intro1':'waiting');
    if (game.cpu.halted) return t('need');
    if (index===0) return t('fix');
    return game.cpu.program.includes(0x40)?t('runAgain'):t('intro1');
  }
  function guidance() {
    const won = index!==3 && slot.run.won;
    if (won) slot.solved = true;
    all('[data-m]').forEach((b,i) => {
      b.setAttribute('aria-pressed',String(i===index));
      b.classList.toggle('solved',slots[i].solved);
    });
    set('advice',advice());
    set('up',t(won?'success':'up'));
    $('up').classList.toggle('success',won);
    set('hint',t(hint?'hideHint':'hint'));
    $('hint').hidden = won || !!slot.error;
    $('next').hidden = !won;
  }
  function errorText() {
    return slot.error ? t('line',slot.error.line,t(slot.error.code)) : '';
  }
  function updateCPU() {
    const {cpu,goal,crowns} = slot.run;
    const pos = cpu.out & 15;
    const exec = cpu.cycles && cpu.phase===0;
    $('a').querySelector('b').textContent = renderNumber(cpu.acc);
    $('out').querySelector('b').textContent = renderNumber(cpu.out);
    $('a').classList.toggle('hot',!!exec && [1,2,3,7].includes(cpu.opcode));
    $('out').classList.toggle('hot',!!exec && cpu.opcode===4);
    $('transfer').classList.toggle('live',!!exec && cpu.opcode===4);
    if (inspecting) {
      const value = inspecting==='a'?cpu.acc:cpu.out;
      set('inspect',value+' · '+binary(value)+' · 0x'+hex(value)+'  '+t(inspecting));
    }
    set('run',(timer?'Ⅱ ':'▷ ')+t(timer?'pause':cpu.halted?'replay':cpu.cycles?'resume':'start'));
    $('run').disabled = !!slot.error;
    $('step').disabled = !!slot.error || cpu.halted;
    set('count',t('count')+' '+pad(cpu.cycles));
    const action = cpu.halted ? 'stopped' : ['exec','fetch','decode'][cpu.phase];
    set('op',cpu.cycles?t(action)+' · '+TTK8.disassemble(cpu.ir):t('ready'));
    set('cpuDetail','PC '+pad(cpu.pc)+' · IR '+binary(cpu.ir)+' · Z '+cpu.zero+' · C '+cpu.carry);
    set('location',(index===2?crowns+'/3 · ':'')+t('tile',pos,goal));
    $('island').setAttribute('aria-label',t('island',pos,goal));
    const byte = $('bytes').querySelector('[data-addr="'+cpu.addr+'"]');
    if (previousByte!==byte) {
      if (previousByte) previousByte.classList.remove('current');
      if (byte) byte.classList.add('current');
      previousByte=byte;
      if (byte && cpu.cycles && document.activeElement!==$('code')) {
        const height = byte.getBoundingClientRect().height;
        const top = Array.from($('bytes').children).indexOf(byte) * height;
        const box = $('code');
        if (top < box.scrollTop || top+height > box.scrollTop+box.clientHeight-15) {
          $('bytes').scrollTop = box.scrollTop = Math.max(0, top-height);
        }
      }
    }
    guidance();
    if (destination!==pos) {
      from = at;
      destination = pos;
      since = performance.now();
      paint();
    } else if (reduced.matches || cpu.halted) paint();
  }
  function drawProgram() {
    const bytes = $('bytes');
    bytes.textContent = '';
    let address = 0;
    $('code').value.split(/\r\n?|\n/).forEach(line => {
      const active = !slot.error && line.split(/[;#]/,1)[0].trim();
      const entry = el('span',active ? pad(address)+'  '+(mode===2?binary(slot.run.cpu.program[address]):hex(slot.run.cpu.program[address])):'');
      if (active) entry.dataset.addr = address++;
      bytes.append(entry);
    });
    bytes.scrollTop = $('code').scrollTop;
    set('length',address+' / 16 B');
    set('programTitle',t(index===2?'fixed':'program'));
    set('error',errorText());
    $('save').disabled = $('copy').disabled = !!slot.error;
    $('code').setAttribute('aria-invalid',String(!!slot.error));
    $('code').readOnly = index===2;
    $('copy').hidden = index===3;
    $('steer').hidden = !slot.run.cpu.program.includes(0x70);
    set('input',String(slot.input));
    $('slider').value = slot.input;
    previousByte = null;
  }
  function stop() {
    clearInterval(timer);
    timer = 0;
  }
  function restart(edit=false) {
    stop();
    slot.error = null;
    try {
      slot.run = BridgeGame.create(index,slot.source,slot.gates);
    } catch (e) {
      if (!e.code || !words[e.code]) throw e;
      slot.error = e;
      slot.run = BridgeGame.create(index,BridgeGame.presets[index].source,slot.gates);
    }
    hint = false;
    if (!edit) {
      probe = null;
      overflow = false;
      bit = 0;
      $('code').scrollTop = 0;
    }
    from = at = destination = 0;
    set('receipt','');
    drawProgram();
    drawTable();
    drawBoard();
    updateCPU();
    paint();
  }
  function step() {
    if (slot.error || slot.run.cpu.halted) return;
    const last = slot.run.trace;
    BridgeGame.tick(slot.run,slot.input);
    if (slot.run.trace!==last && !overflow) {
      probe = null;
      drawBoard();
    }
    if (slot.run.cpu.halted) stop();
    updateCPU();
  }
  function start() {
    stop();
    timer = setInterval(step,1000/parseInt($('rate').value,10));
  }
  $('run').onclick = () => {
    if (timer) { stop(); updateCPU(); return; }
    if (slot.run.cpu.halted) restart();
    start();
    step();
  };
  $('step').onclick = () => { stop(); step(); };
  $('reset').onclick = () => restart();
  $('rate').onchange = () => { if (timer) start(); };
  $('format').onchange = updateCPU;
  $('code').oninput = () => {
    slot.source = $('code').value;
    restart(true);
  };
  $('code').onscroll = () => { $('bytes').scrollTop = $('code').scrollTop; };
  $('slider').oninput = () => {
    slot.input = Number($('slider').value);
    set('input',String(slot.input));
  };
  for (const id of ['less','more']) $(id).onclick = () => {
    $('slider').value = slot.input + (id==='more'?1:-1);
    $('slider').oninput();
  };
  for (const id of ['a','out']) $(id).onclick = () => {
    inspecting = inspecting===id?'':id;
    $('inspect').hidden = !inspecting;
    for (const name of ['a','out']) $(name).setAttribute('aria-expanded',String(name===inspecting));
    updateCPU();
  };
  $('hint').onclick = () => { hint = !hint; guidance(); };


  function selectMission(i) {
    stop();
    index = i;
    slot = slots[i];
    slot.visited = true;
    hint = overflow = false;
    bit = 0;
    probe = null;
    $('lab').dataset.mission = i;
    $('code').value = slot.source;
    $('code').scrollTop = 0;
    from = at = destination = slot.run.cpu.out & 15;
    set('receipt','');
    drawProgram();
    drawTable();
    drawBoard();
    updateCPU();
    paint();
  }
  all('[data-m]').forEach((b,i) => b.onclick = () => { if (index!==i) selectMission(i); });
  $('jump').onclick = () => {
    $('machine').scrollIntoView({block:'start'});
    $(slot.error?'code':'run').focus({preventScroll:true});
  };
  $('up').onclick = () => {
    if (!$('next').hidden) { $('next').click(); return; }
    $('missions').scrollIntoView({block:'start'});
    all('[data-m]')[index].focus({preventScroll:true});
  };
  $('next').onclick = () => {
    if (!slot.run.won || index===3) return;
    // Carry a working design into an untouched mission. Preserve earlier experiments.
    const dest = slots[index+1];
    if (index<2 && !dest.visited) slots[index+1] = draft(index+1,{source:dest.source,gates:slot.gates});
    selectMission(index+1);
    all('[data-m]')[index].focus();
    $('missions').scrollIntoView({block:'nearest'});
  };
  function setMode(i) {
    mode = i;
    all('[data-mode]').forEach((b,n) => {
      b.disabled = false;
      b.setAttribute('aria-pressed',String(i===n));
    });
    $('cpuDetail').hidden = i!==2;
    $('commands').open = i===1;
    $('table').open = i===2;
    drawProgram();
    drawBoard();
    updateCPU();
  }
  all('[data-mode]').forEach((b,i) => b.onclick = () => setMode(i));

  // Explicit local save only. Check imported content before replacing a draft.
  const key = 'ttk-jarvis-blocks-v1';
  function changed(i) {
    const preset = BridgeGame.presets[i];
    return slots[i].source!==preset.source || slots[i].gates.join()!==preset.gates.join();
  }
  function sandbox(source,gates) {
    if (typeof source!=='string' || source.length>1600 || !Array.isArray(gates)) throw new Error('source');
    const copy = draft(3,{source,gates});
    if (changed(3) && !confirm(t('replace'))) return false;
    slots[3] = copy;
    selectMission(3);
    return true;
  }
  $('restore').onclick = () => {
    if (changed(index) && !confirm(t('undo'))) return;
    slots[index] = draft(index);
    selectMission(index);
  };
  $('copy').onclick = () => { if (sandbox(slot.source,slot.gates)) $('code').focus(); };
  $('save').onclick = () => {
    try {
      if (localStorage.getItem(key)!==null && !confirm(t('overwrite'))) return;
      localStorage.setItem(key,JSON.stringify({source:slot.source,gates:slot.gates}));
      set('receipt',t('saved'));
    } catch (_) { set('receipt',t('failed')); }
  };
  $('clear').onclick = () => {
    try {
      if (localStorage.getItem(key)!==null && !confirm(t('erase'))) return;
      localStorage.removeItem(key);
      set('receipt',t('cleared'));
    } catch (_) { set('receipt',t('failed')); }
  };
  $('load').onclick = () => {
    try {
      const raw = localStorage.getItem(key);
      if (raw===null) { set('receipt',t('cleared')); return; }
      const saved = JSON.parse(raw);
      if (sandbox(saved.source,saved.gates)) set('receipt',t('loadedSave'));
    } catch (_) { set('receipt',t('failed')); }
  };

  function localize() {
    const locale = locales[lang];
    document.documentElement.lang = locale==='zh'?'zh-Hans':locale;
    document.title = t('work')+' · TTK-8 | TheTwoKings';
    $('lang').value = locale;
    $('home').href = '/?lang='+locale+'#werkstatt';
    $('return').href = $('back').href = '../?lang='+locale+'#cpu';
    all('[data-t]').forEach(node => { node.textContent=t(node.dataset.t); });
    ['rate','reset','less','more','missions','modes'].forEach(id => label($(id),t(id)));
    const list = document.querySelector('#commands dl');
    list.textContent = '';
    for (const name of ['LDI n','ADD n','SUB n','OUT','IN','JMP n','JNZ n','NOP','HLT']) {
      list.append(el('dt',name),el('dd',t(name.split(' ')[0])));
    }
    set('receipt','');
    drawProgram();
    drawTable();
    drawBoard();
    updateCPU();
  }
  $('lang').onchange = () => {
    lang = locales.indexOf($('lang').value);
    const url = new URL(location.href);
    url.searchParams.set('lang',locales[lang]);
    try { history.replaceState(null,'',url); } catch (_) {}
    localize();
  };
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(records => { visible = records[0].isIntersecting; paint(); }).observe($('island'));
  }
  document.addEventListener('visibilitychange',() => {
    if (document.hidden) { stop(); updateCPU(); }
    paint();
  });
  if (reduced.addEventListener) reduced.addEventListener('change',paint);
  selectMission(0);
  localize();
  setMode(0);
  $('lab').hidden = false;
  $('loading').hidden = true;
})();

