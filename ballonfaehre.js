(() => {
  const station = window.HarbourStation;
  const words = {
    title: ['Ballonfähre', 'Balloon Ferry', '气球渡船'],
    wallStation: ['Weiter: Hinter der Mauer', 'Next: Beyond the Wall', '下一站：高墙之后'],
    series: ['Windwerft · Station 3', 'Wind Wharf · Station 3', '风帆船厂 · 第三站'],
    brief: ['Die Fähre schaukelt. Triff drei Ballons in der angezeigten Reihenfolge. Tippe auf das gesuchte Symbol oder wähle es mit Tab und Enter.', 'The ferry rocks. Hit three balloons in the order shown. Tap the matching symbol or use Tab and Enter.', '渡船在摇晃。按提示依次击中三个气球。轻点对应符号，或用 Tab 键选择并按回车。'],
    aim: ['Gesucht', 'Find', '目标'], star: ['Stern','Star','星星'], moon: ['Mond','Moon','月亮'], cloud: ['Wolke','Cloud','云朵'],
    miss: ['Falscher Ballon. Schau auf das Symbol.', 'Wrong balloon. Check the symbol.', '气球选错了，请看提示符号。'],
    done: ['Alle drei getroffen!', 'All three hit!', '全部击中！'], throws: ['Würfe','throws','次投掷']
  };
  const symbols = {star:'★', moon:'☾', cloud:'☁'};
  const lanes = ['cloud','star','moon'];
  let order, hits, throws, missed;
  function reset() {
    order = [...lanes];
    for (let i=order.length-1;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1));
      [order[i],order[j]]=[order[j],order[i]];
    }
    hits=0; throws=0; missed=false;
  }
  function render() {
    const t=station.text;
    document.title=t('title')+' · TheTwoKings';
    const target=order[hits];
    document.querySelector('#target').textContent=target ? (hits+1)+'/3 · '+t('aim')+' '+symbols[target]+' '+t(target) : t('done');
    document.querySelector('#result').textContent=(missed?t('miss')+' · ':'')+throws+' '+t('throws');
    for (const button of document.querySelectorAll('[data-symbol]')) {
      const key=button.dataset.symbol;
      button.disabled=order.slice(0,hits).includes(key);
      button.setAttribute('aria-label',t(key));
    }
    station.renderScores('ballonfaehre','throws');
  }
  for(const key of lanes) {
    const button=document.createElement('button');
    button.dataset.symbol=key; button.textContent=symbols[key];
    button.onclick=()=>{
      throws++;
      missed=order[hits]!==key;
      if(!missed && ++hits===order.length) station.finish('ballonfaehre',throws);
      render();
    };
    document.querySelector('.balloons').append(button);
  }
  document.querySelector('#restart').onclick=()=>{reset();render();};
  reset(); station.init(words,render);
})();
