(() => {
  'use strict';
  const catalogue = {
    de: {
      title:'Die wandernde Fahrrinne', series:'Die Seekarte', brief:"Stell deine eigene Spielrunde zusammen oder folge der Postroute vom Leuchtturm bis zum Außenriff.", ports:'Häfen auf der Karte', skip:'Zu den Stationen', language:'Sprache', library:"Zur Startseite", legal:'Impressum', privacy:'Datenschutz', memory:'Deine freigespielten Wege bleiben auf diesem Gerät gespeichert.',
      count:'{n} von 4 Stationen abgeschlossen', ready:'Spielbereit', done:'Abgeschlossen', locked:'Noch verschlossen', start:'Station spielen', replay:'Noch einmal', bridge:'Über die Schwimmbrücke', land:'Durch das Hafentor', first:'Zuerst den Brief zum Leuchtturm bringen.', branch:'Zuerst die Piratenbucht oder den Dosenkai abschließen.',
      post:['Gezeitenpost','Der erste Brief','Hol die Post ab und bring sie bei wechselnder Tide zum Leuchtturm.','Der Leuchtturm leuchtet. Die Piratenbucht und der Dosenkai sind erreichbar.'],
      pirate:['Piratenbucht','Piratenbucht','Fang den Dino dreimal an Deck. Die Crew baut dafür eine Brücke zum Riff.','Die Schwimmbrücke führt jetzt zum Außenriff.'],
      dock:['Dosenkai','Dosenkai','Räume die Dosen vom Werftregal. Dahinter wartet das Hafentor.','Das Hafentor ist offen. Der Landweg zum Außenriff ist frei.'],
      reef:['Außenriff','Post fürs Außenriff','Bring den nächsten Brief über einen der geöffneten Wege zum Außenriff.','Die Riffpost ist angekommen. Du kannst jede offene Route erneut spielen.'],
      free: "Freies Spiel",
      freeIntro: "Wähle einen Hafen. Im freien Spiel kannst du jede Runde sofort starten.",
      modeLabel: "Spielauswahl",
      expedition: "Expedition",
      portDesert: "Wüstenbogen",
      bowAbout: "Triff die Zielscheiben in drei Zeitrunden oder meistere die zehn Level der ersten Fassung.",
      bowShort: "Zeitprüfung · 3 Runden",
      bowClassic: "Klassiker · 10 Level",
      portPirates: "Piratenjagd",
      pirateAbout: "Setze deine Netze im richtigen Moment. Wähle die kurze Jagd oder das Abenteuer mit dem Transportkäfig.",
      deckFree: "Deck frei! · Gatter und Netze",
      pirateShort: "Zeitprüfung · 3 Fänge",
      pirateLong: "Abenteuer · 10 Level",
      portCourier: "Dino-Kurier",
      mailAbout: "Lies die Gezeiten und bring die Post ans Ziel. Am Außenriff stehen dir im freien Spiel beide Routen offen.",
      postFirst: "Gezeitenpost",
      postTwo: "Zweiter Auftrag · Zwei Briefe",
      postLand: "Außenriff · Hafentor",
      postBridge: "Außenriff · Schwimmbrücke",
      portDock: "Dosenkai",
      dockAbout: "Auf dem schwimmenden Regal stehen sechs Dosen. Wie viele Korkbälle brauchst du, bis sie über Bord sind?",
      ferry: "Ballonfähre", wallStation: "Hinter der Mauer", ballistaStation: "Tor der Balliste", dockFree: "Dosenkai spielen",
      portIsland: "Samis Dino-Insel",
      islandAbout: "Die Bojen-Regatta findest du im eigenen 3D-Spiel „Das Wehr & Samis Dino-Insel“.",
      islandFree: "3D-Insel öffnen",
      tryBow: "Probeschuss",
      tryDino: "Netzfang ausprobieren",
      hub: "Zum klassischen Game Hub",
      islandPin: "Dino-Insel",
      tourIntro: "Bring den ersten Brief zum Leuchtturm. Danach entscheidest du, welcher Hafen dir den Weg zum Außenriff öffnet."
    },
    en: {
      title:'The Shifting Channel', series:'The sea chart', brief:"Pick your own games or follow the mail run from the lighthouse to the outer reef.", ports:'Ports on the chart', skip:'Skip to stations', language:'Language', library:"Back to the homepage", legal:'Legal notice', privacy:'Privacy', memory:'The routes you unlock are saved on this device.',
      count:'{n} of 4 stations completed', ready:'Ready to play', done:'Completed', locked:'Locked', start:'Play station', replay:'Play again', bridge:'Cross the floating bridge', land:'Through the harbour gate', first:'Deliver the first letter to the lighthouse.', branch:'Complete Pirate Bay or Tin Can Quay first.',
      post:['Tide Post','The first letter','Collect the letter and follow the tides to the lighthouse.','The lighthouse is lit. Pirate Bay and Tin Can Quay are within reach.'],
      pirate:['Pirate Bay','Pirate Bay','Catch the dino on deck three times. The crew will build a bridge to the reef.','The floating bridge now leads to the outer reef.'],
      dock:['Tin Can Quay','Tin Can Quay','Clear the tins from the shipyard shelf to open the harbour gate.','The harbour gate is open. The land route to the reef is clear.'],
      reef:['Outer Reef','Mail for the outer reef','Carry the next letter to the outer reef along an open route.','The reef has its mail. You can play any open route again.'],
      free: "Free play",
      freeIntro: "Choose a port. Every round is open from the start in free play.",
      modeLabel: "Play modes",
      expedition: "Expedition",
      portDesert: "Desert Archery",
      bowAbout: "Hit the targets in three timed rounds or take on ten levels in the original game.",
      bowShort: "Time trial · 3 rounds",
      bowClassic: "Classic · 10 levels",
      portPirates: "Pirate Hunt",
      pirateAbout: "Time your nets on the pirate deck. Try a short hunt or play the full adventure with the transport cage.",
      deckFree: "Clear the deck! · Gates and nets",
      pirateShort: "Time trial · 3 catches",
      pirateLong: "Adventure · 10 levels",
      portCourier: "Dino Courier",
      mailAbout: "Read the tides and deliver the mail. Both routes to the outer reef are open in free play.",
      postFirst: "The Tide Post",
      postTwo: "Second delivery · Two letters",
      postLand: "Outer reef · Harbour gate",
      postBridge: "Outer reef · Floating bridge",
      portDock: "Tin Can Quay",
      dockAbout: "Six tins balance on a floating shelf. How many cork balls will it take to knock them overboard?",
      ferry: "Balloon Ferry", wallStation: "Beyond the Wall", ballistaStation: "Ballista Gate", dockFree: "Play Tin Can Quay",
      portIsland: "Sami’s Dino Island",
      islandAbout: "The buoy regatta takes place inside the separate 3D game The Weir & Sami’s Dino Island.",
      islandFree: "Open the 3D island",
      tryBow: "Take a practice shot",
      tryDino: "Try a net catch",
      hub: "Open the classic Game Hub",
      islandPin: "Dino Island",
      tourIntro: "Deliver the first letter to the lighthouse, then choose which harbour opens your way to the outer reef."
    },
    zh: {
      title:'流动的航道', series:'航海图', brief:"挑选喜欢的小游戏，或跟随邮船从灯塔一路前往外礁。", ports:'航图上的港口', skip:'跳到各站', language:'语言', library:"返回首页", legal:'法律声明', privacy:'隐私政策', memory:'已解锁的航线保存在这台设备上。',
      count:'已完成 {n} / 4 站', ready:'可以出发', done:'已完成', locked:'尚未解锁', start:'开始本站', replay:'再玩一次', bridge:'走浮桥', land:'穿过港口大门', first:'先把第一封信送到灯塔。', branch:'先完成海盗湾或罐头码头。',
      post:['潮汐邮局','第一封信','到邮局取信，趁潮汐变化把信送到灯塔。','灯塔亮了！现在可以前往海盗湾和罐头码头。'],
      pirate:['海盗湾','海盗湾','在甲板上抓住恐龙三次，船员就会搭起通往礁石的浮桥。','浮桥搭好了，可以走浮桥去外礁。'],
      dock:['罐头码头','罐头码头','把船厂架子上的罐头全部击落，打开港口大门。','港口大门已开，通往外礁的陆路可以通行了。'],
      reef:['外礁','寄往外礁的信','选择一条已开通的路线，把下一封信送到外礁。','外礁收到来信了。你可以重玩任意一条已开通的航线。'],
      free: "自由游戏",
      freeIntro: "选择一个港口，自由模式中的所有关卡都可以直接开始。",
      modeLabel: "游戏模式",
      expedition: "航海探险",
      portDesert: "沙漠射箭",
      bowAbout: "在三轮计时挑战中射中靶心，或在初代版本中挑战十个关卡。",
      bowShort: "计时挑战 · 三轮",
      bowClassic: "经典版 · 十关",
      portPirates: "海盗捕龙",
      pirateAbout: "在甲板上把握时机撒网。可以挑战三次捕获，也可以踏上带运输笼的完整冒险。",
      deckFree: "清空甲板！· 闸门与捕网",
      pirateShort: "计时挑战 · 捕获三次",
      pirateLong: "冒险模式 · 十关",
      portCourier: "恐龙邮差",
      mailAbout: "观察潮汐，把信件送达。自由模式下，两条前往外礁的路线都可以直接游玩。",
      postFirst: "潮汐邮局",
      postTwo: "第二次投递 · 两封信",
      postLand: "外礁 · 港口大门",
      postBridge: "外礁 · 浮桥",
      portDock: "罐头码头",
      dockAbout: "浮台上放着六个铁罐。你需要几个软木球才能把它们全都打进水里？",
      ferry: "气球渡船", wallStation: "高墙之后", ballistaStation: "弩炮之门", dockFree: "游玩罐头码头",
      portIsland: "Sami 的恐龙岛",
      islandAbout: "浮标赛在独立的 3D 游戏《水坝与 Sami 的恐龙岛》中。",
      islandFree: "打开 3D 恐龙岛",
      tryBow: "试射一箭",
      tryDino: "试着撒网",
      hub: "打开经典游戏中心",
      islandPin: "恐龙岛",
      tourIntro: "先把第一封信送到灯塔，再选择一个港口，开辟通往外礁的航线。"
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
  const freePorts = {post:'hafen-post', pirate:'hafen-piraten', dock:'hafen-dosenkai', reef:'freispiel-riff'};
  function chartPin(id, label, target) {
    const pin = document.createElement('a');
    pin.className = 'pin'; pin.id = 'pin-' + id; pin.href = '#' + target;
    const name = document.createElement('span'); name.textContent = label;
    pin.append(name);
    return pin;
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
    for (const link of document.querySelectorAll('[data-free-game]')) {
      const href = new URL(link.href);
      href.searchParams.set('lang', lang);
      link.href = href.pathname + href.search + href.hash;
    }
    byId('log').textContent = words.count.replace('{n}',done.length);
    const pinList=document.createDocumentFragment(), stations=document.createDocumentFragment();
    for(const [id,path] of Object.entries(endpoints)) {
      const [short,title,intro,effect]=words[id];
      const available=window.TTKSeaMap.isOpen(id);
      const status=!available?'locked':done.includes(id)?'done':'ready';
      const pin=chartPin(id,short,freePorts[id]); pin.dataset.state=status;
      pinList.append(pin);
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
    pinList.append(chartPin('bow',words.portDesert,'hafen-bogen'),chartPin('island',words.islandPin,'hafen-insel'));
    byId('pins').replaceChildren(pinList);byId('station-list').replaceChildren(stations);
  }
  function focusReturn() {
    const trial = document.querySelector('details.trial-inline:target');
    if (trial) {trial.open = true; trial.querySelector('summary').focus();}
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
  window.addEventListener('hashchange',focusReturn);
  document.addEventListener('DOMContentLoaded',focusReturn);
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
