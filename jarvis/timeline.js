/* Each date is explicit. Passing a target date never changes a release state.
   Localized stage text is [short label, full title, playable scope]. */
const jarvisStages = [
  {
    date: '2026-12-16', live: true, anchor: 'cpu',
    de: ['TTK-8 & Assembler', 'Virtueller TTK-8 und Assembler', 'Lade 5, addiere 3 und beobachte den neunten Takt. Erst dann schickt OUT den Dino zur Krone auf Feld 8.'],
    en: ['TTK-8 & assembler', 'Virtual TTK-8 and assembler', 'Load 5, add 3 and watch tick nine. That’s when OUT sends the dinosaur to the crown on tile 8.'],
    zh: ['TTK-8 与汇编器', '虚拟 TTK-8 处理器与汇编器', '载入 5，加上 3。观察第 9 个时钟周期，OUT 这时才让三角龙走到第 8 格拿到王冠。']
  },
  {
    date: '2027-01-10', live: false, anchor: 'adder',
    de: ['Logikgatter', 'Interaktive Logikgatter und Schaltungen', 'Verdrahte die Gatter eines Volladdierers. Prüfe alle acht Schalterstellungen und verfolge, wie sich bei 255 + 1 der Übertrag durch acht Stellen bewegt.'],
    en: ['Logic gates', 'Interactive logic gates and circuits', 'Wire the gates of a full adder. Check all eight input combinations, then trace the carry across eight bits when you add 255 and 1.'],
    zh: ['逻辑门', '交互式逻辑门与电路', '把逻辑门连接成全加器，验证全部八种输入组合，再观察 255 加 1 时进位如何逐位传递。']
  },
  {
    date: '2027-02-14', live: false, anchor: 'decode',
    de: ['Speicher & Takt', 'Register, Speicher und Steuerwerk', 'Speichere eine Dino-Position im Datenspeicher und lade sie wieder. Bei jedem Takt siehst du, welches Register liest oder schreibt.'],
    en: ['Memory & clock', 'Registers, memory and control unit', 'Save the dinosaur’s position in data memory and load it again. Follow the registers that read or write at each tick.'],
    zh: ['存储与时钟', '寄存器、存储器和控制器', '将三角龙的位置存入数据存储器再读回，逐个时钟周期查看寄存器的读写操作。']
  },
  {
    date: '2027-04-25', live: false,
    de: ['FPGA-Prozessor', 'Eigener Prozessor auf einem FPGA', 'Dasselbe Programm soll im Browser und auf einem programmierbaren Chip laufen. Dafür brauchen wir eine Testplatine und übereinstimmende Messwerte an jedem Takt.'],
    en: ['FPGA processor', 'Our own processor on an FPGA', 'Run the same program in the browser and on a programmable chip. This milestone requires a physical test board and matching results at every tick.'],
    zh: ['FPGA 处理器', '在 FPGA 上实现自己的处理器', '在浏览器和可编程芯片上运行同一个程序。此阶段需要真实开发板，并逐周期验证计算结果是否一致。']
  },
  {
    date: '2027-06-20', live: false, anchor: 'code',
    de: ['Sprache & Compiler', 'Eigene Programmiersprache und Compiler', 'Schreibe eine Spielregel für den Dino. Der erste Compiler soll daraus lesbare TTK-8-Befehle erzeugen, die du im Simulator einzeln prüfen kannst.'],
    en: ['Language & compiler', 'Our own programming language and compiler', 'Write a game rule for the dinosaur. Our first compiler should translate it into TTK-8 instructions that you can step through in the simulator.'],
    zh: ['语言与编译器', '自己的编程语言和编译器', '为三角龙写一条游戏规则。第一版编译器会将它翻译成可在模拟器中单步验证的 TTK-8 指令。']
  },
  {
    date: '2027-09-26', live: false,
    de: ['TTK Engine', 'Unabhängige TTK Engine und Küstenarena', 'In einer kleinen 3D-Küstenarena soll der Dino laufen und mit Blöcken zusammenstoßen. Wir vergleichen die Bewegung des unabhängigen C++-Kerns auf dem Rechner und im Browser.'],
    en: ['TTK Engine', 'Independent TTK Engine and coastal arena', 'Move the dinosaur around a small 3D coastal arena and collide with blocks. Compare the independent C++ simulation on desktop and in the browser.'],
    zh: ['TTK 引擎', '独立的 TTK 引擎与海岸竞技场', '让三角龙在小型三维海岸场景中移动并与方块碰撞，对比独立 C++ 核心在电脑和浏览器中的运行结果。']
  },
  {
    date: '2027-12-19', live: false,
    de: ['Wilde Blutlinien', 'Wilde Blutlinien mit Pferden, Dinos und Bauphysik', 'Erster spielbarer Hofversuch mit Rindern, Pferden und Dinos. Baue einen Koppelzaun aus Blöcken und vergleiche ein vererbtes Merkmal bei Eltern und Nachwuchs.'],
    en: ['Wild Bloodlines', 'Wild Bloodlines with horses, dinosaurs and building physics', 'A first playable farm trial with cattle, horses and dinosaurs. Build a paddock fence from blocks and compare an inherited trait in parents and offspring.'],
    zh: ['野性血脉', '野性血脉中的马、恐龙与建造物理', '首个可玩的牧场原型包含牛、马和恐龙。用方块搭建围栏，比较亲代与后代的一项遗传特征。']
  }
];

if (typeof module !== 'undefined' && module.exports) module.exports = jarvisStages;
if(typeof document!=='undefined') (() => {
  const ui = {
    de: ['Sieben Etappen vom Bit zum Spiel', 'Live', 'Ziel', 'Etappe', 'Geschätzter Termin für den Prototyp', 'Veröffentlicht', 'Schließen', 'Als Nächstes', 'Zum Simulator', 'Addierer ausprobieren', 'Befehl ansehen', 'Assembler erkunden'],
    en: ['Seven stages from bits to games', 'Live', 'Target', 'Stage', 'Estimated prototype date', 'Released', 'Close', 'Up next', 'Open simulator', 'Try the adder', 'Inspect an instruction', 'Explore assembly'],
    zh: ['从比特到游戏的七个阶段', '已发布', '预计', '阶段', '原型预计发布日期', '发布日期', '关闭', '下一步', '打开模拟器', '试用加法器', '查看指令', '探索汇编语言']
  };
  const labels = {cpu:8,adder:9,decode:10,code:11};
  const get = id => document.getElementById(id);
  const number = n => String(n+1).padStart(2,'0');
  const next = jarvisStages.findIndex(s=>!s.live);
  let current = -1, locale, nodes;
  function format(date, brief) {
    const [y,m,d]=date.split('-');
    if(locale==='de')return d+'.'+m+'.'+(brief?y.slice(2):y);
    if(locale==='zh')return brief?y.slice(2)+'/'+m+'/'+d:y+'年'+m+'月'+d+'日';
    return Number(d)+' '+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][Number(m)-1]+' '+(brief?y.slice(2):y);
  }
  function select(index){
    current=index;
    nodes.forEach((node,i)=>node.setAttribute('aria-expanded',String(i===index)));
    get('stage-detail').hidden=index<0;
    get('stage-next').hidden=index>=0 || next===-1;
    if(index<0)return;
    const stage=jarvisStages[index], l=ui[locale];
    get('stage-status').textContent=l[3]+' '+number(index)+'  /  '+l[stage.live?5:4]+' · '+format(stage.date,false);
    get('stage-title').textContent=stage[locale][1];
    get('stage-body').textContent=stage[locale][2];
    const link=get('stage-link');
    link.hidden=!stage.anchor;
    if(stage.anchor){
      link.href='#'+stage.anchor;
      link.textContent=l[labels[stage.anchor]]+' ↘';
    }
  }
  function close(){
    if(current<0)return;
    const trigger=nodes[current];
    select(-1);
    trigger.focus({preventScroll:true});
  }
  function init(){
    const track=get('stage-track');
    nodes=jarvisStages.map((stage,i)=>{
      const item=document.createElement('li');
      const node=document.createElement('button');
      node.type='button';
      node.dataset.stage=String(i+1);
      node.setAttribute('aria-controls','stage-detail');
      node.className=stage.live?'released':i===next?'upcoming':'';
      node.innerHTML='<span class="milestone" aria-hidden="true"></span><span class="stage-name"></span><span class="stage-date"><span></span> <time></time></span>';
      node.querySelector('.milestone').textContent=number(i);
      node.querySelector('time').dateTime=stage.date;
      node.onclick=()=>select(i===current?-1:i);
      node.onkeydown=e=>{
        const to={ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:nodes.length-1}[e.key];
        if(typeof to!=='number'||!nodes[to])return;
        e.preventDefault();
        nodes[to].focus();
        if(current!==-1)select(to);
      };
      item.appendChild(node);
      track.appendChild(item);
      return node;
    });
    get('stage-close').onclick=close;
    get('stage-next').onclick=()=>{
      if(next<0)return;
      nodes[next].focus({preventScroll:true});
      select(next);
    };
    get('roadmap').onkeydown=e=>{
      if(e.key==='Escape' && current>=0){ e.preventDefault(); close(); }
    };
    get('stage-link').onclick=()=>{
      const dest=get(jarvisStages[current].anchor);
      if(dest.tagName==='DETAILS')dest.open=true;
    };
  }
  function render(lang){
    locale=lang;
    if(!nodes)init();
    const l=ui[lang];
    get('roadmap').setAttribute('aria-label',l[0]);
    get('stage-close').setAttribute('aria-label',l[6]);
    nodes.forEach((node,i)=>{
      const stage=jarvisStages[i];
      node.querySelector('.stage-name').textContent=stage[lang][0];
      node.querySelector('.stage-date span').textContent=l[stage.live?1:2];
      node.querySelector('time').textContent=format(stage.date,true);
      node.setAttribute('aria-label',[l[3]+' '+number(i),stage[lang][1],l[stage.live?5:4],format(stage.date,false)].join(' · '));
    });
    if(next>=0)get('stage-next').textContent=l[7]+' · '+jarvisStages[next][lang][0]+' · '+l[2]+' '+format(jarvisStages[next].date,false);
    select(current);
    get('roadmap').hidden=false;
  }
  const language=get('lang');
  language.addEventListener('change',()=>render(language.value));
  render(language.value);
})();
