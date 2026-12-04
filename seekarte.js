(() => {
  'use strict';
  const catalogue = {
    de: {
      title:'Die wandernde Fahrrinne', series:'Die Seekarte', brief:'Bring den ersten Brief zum Leuchtturm. Von dort führen zwei Wege zum Außenriff.', ports:'Häfen auf der Karte', skip:'Zu den Stationen', language:'Sprache', library:'Zur Spielesammlung', legal:'Impressum', privacy:'Datenschutz', memory:'Deine freigespielten Wege bleiben auf diesem Gerät gespeichert.',
      count:'{n} von 4 Stationen abgeschlossen', ready:'Spielbereit', done:'Abgeschlossen', locked:'Noch verschlossen', start:'Station spielen', replay:'Noch einmal', bridge:'Über die Schwimmbrücke', land:'Durch das Hafentor', first:'Zuerst den Brief zum Leuchtturm bringen.', branch:'Zuerst die Piratenbucht oder den Dosenkai abschließen.',
      post:['Gezeitenpost','Der erste Brief','Hol die Post ab und bring sie bei wechselnder Tide zum Leuchtturm.','Der Leuchtturm leuchtet. Die Piratenbucht und der Dosenkai sind erreichbar.'],
      pirate:['Piratenbucht','Piratenbucht','Fang den Dino dreimal an Deck. Die Crew baut dafür eine Brücke zum Riff.','Die Schwimmbrücke führt jetzt zum Außenriff.'],
      dock:['Dosenkai','Dosenkai','Räume die Dosen vom Werftregal. Dahinter wartet das Hafentor.','Das Hafentor ist offen. Der Landweg zum Außenriff ist frei.'],
      reef:['Außenriff','Post fürs Außenriff','Bring den nächsten Brief über einen der geöffneten Wege zum Außenriff.','Die Riffpost ist angekommen. Du kannst jede offene Route erneut spielen.']
    },
    en: {
      title:'The Shifting Channel', series:'The sea chart', brief:'Deliver the first letter to the lighthouse. From there, two routes lead to the outer reef.', ports:'Ports on the chart', skip:'Skip to stations', language:'Language', library:'Back to the games', legal:'Legal notice', privacy:'Privacy', memory:'The routes you unlock are saved on this device.',
      count:'{n} of 4 stations completed', ready:'Ready to play', done:'Completed', locked:'Locked', start:'Play station', replay:'Play again', bridge:'Cross the floating bridge', land:'Through the harbour gate', first:'Deliver the first letter to the lighthouse.', branch:'Complete Pirate Bay or Tin Can Quay first.',
      post:['Tide Post','The first letter','Collect the letter and follow the tides to the lighthouse.','The lighthouse is lit. Pirate Bay and Tin Can Quay are within reach.'],
      pirate:['Pirate Bay','Pirate Bay','Catch the dino on deck three times. The crew will build a bridge to the reef.','The floating bridge now leads to the outer reef.'],
      dock:['Tin Can Quay','Tin Can Quay','Clear the tins from the shipyard shelf to open the harbour gate.','The harbour gate is open. The land route to the reef is clear.'],
      reef:['Outer Reef','Mail for the outer reef','Carry the next letter to the outer reef along an open route.','The reef has its mail. You can play any open route again.']
    },
    zh: {
      title:'流动的航道', series:'航海图', brief:'先把第一封信送到灯塔，再从两条航线中任选一条前往外礁。', ports:'航图上的港口', skip:'跳到各站', language:'语言', library:'返回游戏合集', legal:'法律声明', privacy:'隐私政策', memory:'已解锁的航线保存在这台设备上。',
      count:'已完成 {n} / 4 站', ready:'可以出发', done:'已完成', locked:'尚未解锁', start:'开始本站', replay:'再玩一次', bridge:'走浮桥', land:'穿过港口大门', first:'先把第一封信送到灯塔。', branch:'先完成海盗湾或罐头码头。',
      post:['潮汐邮局','第一封信','到邮局取信，趁潮汐变化把信送到灯塔。','灯塔亮了！现在可以前往海盗湾和罐头码头。'],
      pirate:['海盗湾','海盗湾','在甲板上抓住恐龙三次，船员就会搭起通往礁石的浮桥。','浮桥搭好了，可以走浮桥去外礁。'],
      dock:['罐头码头','罐头码头','把船厂架子上的罐头全部击落，打开港口大门。','港口大门已开，通往外礁的陆路可以通行了。'],
      reef:['外礁','寄往外礁的信','选择一条已开通的路线，把下一封信送到外礁。','外礁收到来信了。你可以重玩任意一条已开通的航线。']
    }
  };
  const endpoints = {post:'/inselpfad', pirate:'/piratenjagd', dock:'/dosenkai', reef:'/aussenriff'};
  const byId = id => document.getElementById(id);
  const ownLang = value => Object.hasOwn(catalogue,value) ? value : null;
  let storedLang;
  try { storedLang = ownLang(sessionStorage.getItem('ttk-language')); } catch { }
  let lang = ownLang(new URLSearchParams(location.search).get('lang')) || storedLang || ownLang(navigator.language?.split('-')[0]) || 'de';
  function appearance() {
    let saved;
    try { saved = localStorage.getItem('ttk-home-theme'); } catch { }
    const dark = saved === 'dark' || (saved !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.tone = dark ? 'dark' : 'light';
  }
  function render() {
    const words = catalogue[lang];
    const done = window.TTKSeaMap.getProgress();
    document.documentElement.lang = lang==='zh' ? 'zh-Hans' : lang;
    document.title = words.title + ' · TheTwoKings';
    for(const el of document.querySelectorAll('[data-copy]')) el.textContent = words[el.dataset.copy];
    for(const el of document.querySelectorAll('[data-label]')) el.setAttribute('aria-label',words[el.dataset.label]);
    for(const el of document.querySelectorAll('[data-lang]')) el.setAttribute('aria-pressed',String(el.dataset.lang===lang));
    byId('home').href = byId('library').href = '/?lang='+lang+'#spiele';
    byId('log').textContent = words.count.replace('{n}',done.length);
    const pinList=document.createDocumentFragment(), stations=document.createDocumentFragment();
    for(const [id,path] of Object.entries(endpoints)) {
      const [short,title,intro,effect]=words[id];
      const available=window.TTKSeaMap.isOpen(id);
      const status=!available?'locked':done.includes(id)?'done':'ready';
      const pin=document.createElement('a');
      pin.className='pin'; pin.id='pin-'+id; pin.href='#station-'+id; pin.dataset.state=status;
      pin.setAttribute('aria-label',short+' · '+words[status]);
      const name=document.createElement('span');name.textContent=short;pin.append(name);pinList.append(pin);
      const li=document.createElement('li');
      li.className='station'; li.id='station-'+id; li.tabIndex=-1; li.dataset.state=status;
      const state=document.createElement('span');state.className='state';state.textContent=words[status];
      const heading=document.createElement('h3');heading.textContent=title;
      const detail=document.createElement('p');detail.textContent=status==='done'?effect:intro;
      li.append(state,heading,detail);
      if(!available) {
        const hint=document.createElement('p');hint.textContent=done.includes('post')?words.branch:words.first;li.append(hint);
      } else {
        const actions=document.createElement('div');actions.className='station-actions';
        const routes=id==='reef'?[...(done.includes('pirate')?['bridge']:[]),...(done.includes('dock')?['land']:[])]:[''];
        for(const route of routes) {
          const a=document.createElement('a');const query=new URLSearchParams({lang,expedition:id});
          if(route)query.set('route',route);
          a.href=path+'?'+query;
          a.textContent=route?words[route]:words[status==='done'?'replay':'start'];
          a.setAttribute('aria-label',title+' · '+a.textContent);
          actions.append(a);
        }
        li.append(actions);
      }
      stations.append(li);
    }
    byId('pins').replaceChildren(pinList);byId('station-list').replaceChildren(stations);
  }
  function focusReturn() {
    const id=location.hash.slice(1);
    if(Object.keys(endpoints).some(key=>id==='station-'+key))byId(id)?.focus();
  }
  for(const button of document.querySelectorAll('[data-lang]')) button.addEventListener('click',()=>{
    lang=button.dataset.lang;
    const url=new URL(location.href);url.searchParams.set('lang',lang);history.replaceState(null,'',url);
    try {sessionStorage.setItem('ttk-language',lang);}catch{}
    render();
  });
  appearance();render();focusReturn();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change',appearance);
  window.addEventListener('storage', event=>{
    if (!event.key || event.key === 'ttk-home-theme') appearance();
    if (!event.key || event.key.startsWith('ttk-seekarte-v1.')) {
      const station = document.activeElement?.closest('.station, .pin')?.id;
      render();
      if (station) byId(station)?.focus({preventScroll:true});
    }
  });
  window.addEventListener('pageshow',event=>{if(event.persisted){render();focusReturn();}});
})();
