/* View and clock for TTK-8. CPU logic is entirely in core.js. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const pad = n => String(n).padStart(2,'0');
  const binary = n => n.toString(2).padStart(8,'0');
  const bits = n => binary(n).slice(0,4)+' '+binary(n).slice(4);
  const languages = ['de','en','zh'];
  const query = new URLSearchParams(location.search);
  let lang = Math.max(0,languages.indexOf(query.get('lang')));
  const t = (id,...args) => words[id][lang].replace(/\{(\d+)\}/g,(_,n)=>args[n]);
  const label = (id,text) => { $(id).title=text; $(id).setAttribute('aria-label',text); };
  const presets = {
    demo:'LDI 5\nADD 3\nOUT\nHLT',
    challenge:'LDI 5\nADD 0\nOUT\nHLT',
    route:'LDI 3\nOUT\nADD 2\nOUT\nADD 3\nOUT\nHLT',
    input:'IN\nOUT\nJMP 0'
  };
  let mode='demo', source=presets.demo, goal=8, editorMode, length;
  let cpu, timer=0, historyStack=[], trace, usesInput;
  let a=5, b=3, bit=0;
  let pos=0, movingFrom=0, destination=0, since=0, frame=0, lastDraw=0;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const site=location.protocol==='file:'?'https://thetwokings.de':'';
  try {
    const theme=localStorage.getItem('ttk-home-theme');
    if(theme==='light'||theme==='dark')document.documentElement.classList.add(theme);
  } catch(_) {}

  function localize() {
    const locale=languages[lang];
    $('lang').value=locale;
    document.documentElement.lang=locale==='zh'?'zh-Hans':locale;
    document.title='JARVIS · '+t('title')+' | TheTwoKings';
    all('[data-t]').forEach(n=>n.textContent=t(n.dataset.t));
    ['back','reset','close','rate','alu'].forEach(id=>label(id,t(id==='alu'?'ch1':id)));
    const home=query.get('from')==='homepage-preview'?'/homepage-preview.html':'/';
    $('home').href=$('home2').href=site+home+'?lang='+locale+'#werkstatt';
    all('[data-path]').forEach(n=>{
      const [path,fragment]=n.dataset.path.split('#');
      n.href=site+'/'+path+'?lang='+locale+(fragment?'#'+fragment:'');
    });
    all('.isa').forEach(dl=>{
      dl.textContent='';
      ['LDI n','ADD n','SUB n','OUT','IN','JMP n','JNZ n','NOP','HLT'].forEach(name=>{
        const dt=document.createElement('dt'), dd=document.createElement('dd');
        dt.textContent=name; dd.textContent=t(name.split(' ')[0]); dl.append(dt,dd);
      });
    });
    displayAdder(); display();
  }
  $('lang').onchange=()=>{
    lang=languages.indexOf($('lang').value);
    const url=new URL(location.href);
    url.searchParams.set('lang',languages[lang]);
    try { history.replaceState(null,'',url); } catch(_) {}
    localize();
  };

  function animate(now){
    frame=0;
    const silent=reduced.matches;
    const f=silent?1:Math.max(0,Math.min(1,(now-since)/620));
    pos=movingFrom+(destination-movingFrom)*f*f*(3-2*f);
    if(now-lastDraw>=55 || f===1 && pos!==lastPosition || silent){
      drawIsland($('island'),pos,goal,silent?0:now/1000);
      lastDraw=now;lastPosition=pos;
    }
    if(!silent&&!document.hidden&&visible) frame=requestAnimationFrame(animate);
  }
  let visible=true,lastPosition=-1;
  function paint() {
    if(frame) cancelAnimationFrame(frame);
    frame=0; lastDraw=-Infinity;
    animate(performance.now());
  }
  if('IntersectionObserver' in window) {
    new IntersectionObserver(records=>{visible=records[0].isIntersecting;paint();}).observe($('island'));
  }
  if(reduced.addEventListener)reduced.addEventListener('change',paint);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();paint();});

  function putProgram() {
    const mem=$('program');
    mem.textContent='';
    cpu.program.forEach((v,i)=>{
      const row=document.createElement('div');
      row.className='word'; row.hidden=i>=length;
      const addr=document.createElement('span'),asm=document.createElement('b'),byte=document.createElement('code');
      addr.textContent=pad(i);asm.textContent=TTK8.disassemble(v);byte.textContent=bits(v);
      row.append(addr,asm,byte);mem.append(row);
    });
  }
  function explain(){
    if(!cpu.cycles)return t('beg');
    const asm=TTK8.disassemble(cpu.ir);
    if(cpu.phase===1)return t('get',cpu.addr,bits(cpu.ir),cpu.pc);
    if(cpu.phase===2)return t('split',bits(cpu.ir),asm,t(asm.split(' ')[0]));
    switch(cpu.opcode){
      case 0:return t('noOp');
      case 1:return t('loaded',cpu.acc,cpu.out);
      case 2:case 3:return t('calc',trace,cpu.acc,cpu.out);
      case 4:return t('write',cpu.out,cpu.out & 15);
      case 5:case 6:return t('jump',cpu.pc);
      case 7:return t('readIn',cpu.acc);
      case 15:return t('stop',cpu.acc,cpu.out);
    }
  }
  function display(){
    const posNow=cpu.out&15;
    const won=posNow===goal;
    const executing=cpu.cycles>0 && cpu.phase===0;
    $('run').querySelector('span').textContent=t(timer?'pause':cpu.halted?'replay':cpu.cycles?'resume':'start');
    $('run').querySelector('use').setAttribute('href',timer?'#ico-pause':'#ico-play');
    $('status').textContent=t(timer?'running':cpu.halted?'stopped':cpu.cycles?'paused':'ready');
    $('count').textContent=t('count')+' '+pad(cpu.cycles);
    $('step').disabled=cpu.halted;
    $('back').disabled=!historyStack.length;
    const idx=cpu.cycles?cpu.addr:0;
    const mem=$('program');
    Array.from(mem.children).forEach((row,i)=>{
      row.hidden=i>=length && i>idx;
      row.classList.toggle('current',i===idx);
      if(i===idx)row.setAttribute('aria-current','step');
      else row.removeAttribute('aria-current');
    });
    const memBox=mem.getBoundingClientRect(), current=mem.children[idx].getBoundingClientRect();
    if(current.top<memBox.top)mem.scrollTop-=memBox.top-current.top;
    if(current.bottom>memBox.bottom)mem.scrollTop+=current.bottom-memBox.bottom;
    $('pc').textContent=pad(cpu.pc);
    $('ir').textContent=cpu.cycles?bits(cpu.ir):'0000 0000';
    $('op').textContent=cpu.opcode===null?'—':TTK8.disassemble(cpu.ir);
    $('math').textContent=(cpu.opcode===2||cpu.opcode===3)?trace:'A ± n';
    $('irUnit').classList.toggle('hot',cpu.phase===1||cpu.phase===2);
    $('alu').classList.toggle('hot',executing&&(cpu.opcode===2||cpu.opcode===3));
    $('accUnit').classList.toggle('hot',executing&&[1,2,3,7].includes(cpu.opcode));
    document.querySelector('.flow').classList.toggle('live',cpu.phase===1);
    $('acc').textContent=cpu.acc;
    $('zero').textContent='Z '+cpu.zero; $('carry').textContent='C '+cpu.carry;
    $('out').textContent='OUT '+pad(cpu.out);
    $('outbadge').textContent='OUT '+bits(cpu.out);
    $('accbits').innerHTML=binary(cpu.acc).split('').map(v=>'<i class="'+(v==='1'?'on':'')+'">'+v+'</i>').join('');
    all('.steps span').forEach((span,i)=>span.classList.toggle('active',cpu.cycles>0&&i===(cpu.cycles-1)%3));
    $('explain').textContent=explain();
    $('pos').textContent=pad(posNow); $('goal').textContent=pad(goal);
    $('island').setAttribute('aria-label',t('island',posNow,goal));
    if(posNow!==destination){
      movingFrom=pos;destination=posNow;since=performance.now();paint();
    }
    $('task').textContent=t(won?'taskWin':mode==='challenge'?'challenge':mode==='demo'?'task':mode==='input'?'manual':'free');
    $('desc').textContent=t(won?'win':mode==='challenge'?'puzzle':mode==='demo'?'story':mode==='input'?'gameInput':'freeDesc',goal);
    document.querySelector('.input').hidden=!usesInput;
    $('taskBtn').querySelector('span').textContent=t(mode==='input'?'startAgain':won?(mode==='demo'?'doChallenge':'loadIn'):mode==='demo'?'doChallenge':'edit');
  }
  function stopTimer(){ clearInterval(timer);timer=0; }
  function pause(){stopTimer();display();}
  function init(){
    stopTimer();
    const bytes=TTK8.assemble(source);
    length=bytes.length;
    usesInput=bytes.includes(0x70);
    historyStack=[];cpu=TTK8.create(bytes);trace='';
    destination=movingFrom=pos=0;
    putProgram();paint();display();
  }
  function tick(){
    if(cpu.halted)return;
    historyStack.push({cpu:{...cpu},trace,slider:$('slider').value});
    if(historyStack.length>512)historyStack.shift();
    TTK8.tick(cpu,Number($('slider').value));
    if(cpu.phase===2 && [2,3].includes(cpu.opcode)){
      trace=cpu.acc+(cpu.opcode===2?' + ':' − ')+cpu.operand;
    }
    if(cpu.halted)stopTimer();
    display();
  }
  function reveal(){
    if(innerWidth<891 && cpu.cycles===0 && $('cpu').getBoundingClientRect().top>40)
      $('cpu').scrollIntoView();
  }
  function run(){
    if(timer){pause();return;}
    if(cpu.halted)init();
    reveal();
    timer=setInterval(tick,Number($('rate').value));
    tick();
  }
  $('run').onclick=run;
  $('rate').onchange=()=>{if(timer){stopTimer();timer=setInterval(tick,Number($('rate').value));}};
  $('step').onclick=()=>{stopTimer();reveal();tick();};
  $('back').onclick=()=>{
    stopTimer();
    const old=historyStack.pop();if(!old)return;
    cpu=old.cpu;trace=old.trace;
    $('input').textContent=$('slider').value=old.slider;display();
  };
  $('reset').onclick=init;
  $('slider').oninput=()=>{$('input').textContent=$('slider').value;};
  $('alu').onclick=()=>{
    pause();$('adder').open=true;
    if(cpu.opcode===2){
      a=cpu.phase===2?cpu.acc:(cpu.acc-cpu.operand)&255;b=cpu.operand;
      displayAdder();
    }
    $('adder').scrollIntoView();
  };
  function choose(which){
    mode=which;goal=which==='challenge'?12:8;
    source=presets[which];
    $('input').textContent=$('slider').value='0';
    init();$('cpu').scrollIntoView();
  }
  all('[data-load]').forEach(button=>button.onclick=()=>choose(button.dataset.load));
  $('taskBtn').onclick=()=>{
    if(mode==='demo')choose('challenge');
    else if(mode==='input')choose('demo');
    else if((cpu.out&15)===goal)choose('input');
    else edit();
  };
  function validate(){
    try{
      const bytes=TTK8.assemble($('src').value);
      $('bytes').textContent=bytes.map((v,i)=>pad(i)+'  '+bits(v)).join('\n');
      $('error').classList.remove('bad');$('error').textContent=bytes.length+' / 16';
      $('load').disabled=false;
      return true;
    } catch(e) {
      $('error').textContent=t('line',e.line,t(e.code));$('error').classList.add('bad');
      $('bytes').textContent='';$('load').disabled=true;return false;
    }
  }
  // Keep the four drafts separate until the editor closes. No browser storage.
  let drafts;
  function showDraft(name){
    editorMode=name;
    const hint={current:'draftHint',route:'routeHint',challenge:'puzzle',input:'gameInput'}[name];
    $('preset-info').textContent=t(hint);
    all('[data-preset]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.preset===name)));
    $('src').value=drafts[name];
    validate();
  }
  function edit(){
    pause();
    drafts={current:source, route:presets.route, challenge:presets.challenge, input:presets.input};
    showDraft('current');
    $('editor').showModal();$('src').focus();
  }
  $('edit').onclick=edit;
  $('src').oninput=validate;
  $('close').onclick=()=>$('editor').close();
  all('[data-preset]').forEach(button=>button.onclick=()=>{
    drafts[editorMode]=$('src').value;
    showDraft(button.dataset.preset);
  });
  $('load').onclick=()=>{
    if(!validate())return;
    source=$('src').value;
    const target=editorMode==='current'?mode:editorMode;
    mode=target==='challenge'?'challenge':source===presets.input?'input':source===presets.demo?'demo':'free';
    goal=mode==='challenge'?12:8;
    $('editor').close();init();$('cpu').scrollIntoView();
    $('run').focus({preventScroll:true});
  };

  // Bit 0 is the rightmost switch. Both this view and the CPU use TTK8.add.
  function displayAdder(){
    const result=TTK8.add(a,b);
    const stage=result.bits[bit];
    const focus=document.activeElement && document.activeElement.id;
    $('bits').textContent='';$('bitpicker').textContent='';
    ['A','B','='].forEach((name,n)=>{
      const row=document.createElement('div');
      const value=[a,b,result.value][n];
      const heading=document.createElement('b');heading.textContent=name;row.append(heading);
      for(let i=7;i>=0;i--){
        const cell=document.createElement(n<2?'button':'b');
        const val=(value>>i)&1;
        cell.textContent=val;
        if(n<2){
          cell.id='bit'+n+'-'+i;
          cell.setAttribute('aria-label',name+' · Bit '+i+' ('+(1<<i)+')');
          cell.setAttribute('aria-pressed',String(!!val));
          cell.title=name+' · Bit '+i+' ('+(1<<i)+')';
          if(val)cell.className='lit';
          cell.onclick=()=>{ if(n===0)a^=1<<i;else b^=1<<i;bit=i;displayAdder(); };
        }
        row.append(cell);
      }
      const decimal=document.createElement('b');decimal.textContent=value;row.append(decimal);$('bits').append(row);
    });
    for(let i=7;i>=0;i--){
      const button=document.createElement('button');button.textContent=i;button.id='stage'+i;
      button.setAttribute('aria-pressed',String(bit===i));button.setAttribute('aria-label',t('gate',i));
      if(bit===i)button.className='lit';
      button.onclick=()=>{bit=i;displayAdder();};$('bitpicker').append(button);
    }
    if(focus && /^(bit[01]-|stage)\d$/.test(focus))$(focus).focus({preventScroll:true});
    $('gateTitle').textContent=t('gate',bit);
    $('bitInfo').textContent=t('bitInfo',stage.a,stage.b,stage.cin,stage.a+stage.b+stage.cin,stage.sum,stage.cout);
    $('formula').innerHTML='S = ('+stage.a+' XOR '+stage.b+') XOR '+stage.cin+' = '+stage.sum+'<br>C = ('+stage.a+' AND '+stage.b+') OR ('+(stage.a^stage.b)+' AND '+stage.cin+') = '+stage.cout;
    $('equation').textContent=a+' + '+b+' = '+(a+b)+' · C '+result.carry;
    $('overflow').textContent=t(a===255&&b===1?'example':'overflow');
  }
  $('overflow').onclick=()=>{
    if(a===255&&b===1){a=5;b=3;bit=0;}else{a=255;b=1;bit=7;}
    displayAdder();
  };

  // Decorative copper tracks and a perspective package, independent of the working datapath.
  function drawChip(){
    let art='<defs><linearGradient id="top" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#395854"/><stop offset="1" stop-color="#0e1e21"/></linearGradient><linearGradient id="metal"><stop stop-color="#b78137"/><stop offset=".6" stop-color="#ffdf91"/><stop offset="1" stop-color="#a97331"/></linearGradient></defs>';
    for(let side of [0,1]){
      art+='<g transform="'+(side?'translate(440 0) scale(-1 1)':'')+'">';
      for(let i=0;i<10;i++){
        const x=6+((i*37+side*22)%85),y=13+i*15,v=i<5?22:-22;
        const path='M'+x+' '+y+' H'+(95+(i%5)*8)+' l25 '+v+' H220';
        art+='<path class="pcbline" d="'+path+'"/><circle fill="#689985" cx="'+x+'" cy="'+y+'" r="2.5"/>';
        if(i%3===0)art+='<path class="packet" style="animation-delay:-'+i*.58+'s" d="'+path+'"/>';
      }
      art+='</g>';
    }
    art+='<g transform="translate(220 80) scale(1 .60) rotate(-30)">';
    for(let k=0;k<4;k++){
      art+='<g transform="rotate('+k*90+')">';
      for(let i=-72;i<=72;i+=12)art+='<path d="M'+i+' 72v20h7V72Z" fill="url(#metal)" stroke="#ae7b39" stroke-width=".7"/>';
      art+='</g>';
    }
    art+='<rect x="-91" y="-63" width="166" height="166" rx="11" fill="#06241d" opacity=".18"/>';
    for(let h=13;h>=0;h--)art+='<rect x="'+(-82-h*.55)+'" y="'+(-82+h)+'" width="164" height="164" rx="10" stroke="#304842" fill="'+(h?'#0c201e':'url(#top)')+'"/>';
    art+='<rect x="-72" y="-72" width="144" height="144" rx="6" fill="none" stroke="#66827b"/><circle cx="-60" cy="-60" r="4" fill="#ffce77"/><path d="M-25 -50l10 8 6-12 6 12 9-8-4 18h-23Z" fill="#ffce77"/><path d="M8 -50l9 8 6-12 6 12 9-8-4 18H12Z" fill="#dae4d8"/><text x="0" y="12" font-size="38" fill="#ffffec" font-family="monospace" text-anchor="middle" font-weight="bold">TTK-8</text><text x="0" y="42" font-size="13" fill="#95debb" font-family="monospace" text-anchor="middle" letter-spacing="3">JARVIS</text></g>';
    $('circuit').innerHTML=art;
  }
  drawChip();init();localize();
})();
