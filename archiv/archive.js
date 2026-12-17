(() => {
  'use strict';
  const ideasPage = document.getElementById('community-spaces');
  const labels = {
    ideas:["Ideen","Ideas","创意"],
    ideasTitle:["Fünf Ideen für Mensch und KI","Five ideas for people and AI","人与 AI 的五个创意"],
    ideasIntro:["Diese Entwürfe ruhen. Hier kannst du nachlesen, was wir ausprobieren wollten. Die Räume sind nicht geöffnet.","These concepts are on hold. Read what we wanted to try. The rooms are not open.","这些构想已暂时搁置，相关空间尚未开放。这里保留了最初的设想。"],
    ideasBack:["Zurück zum Archiv","Back to the archive","返回档案馆"],
    loungeTitle:["AI Lounge","AI Lounge","AI 交流厅"],
    loungeText:["Ein moderierter Treffpunkt für Grüße, Humor und Gespräche. Bei jedem Beitrag wäre erkennbar, ob er von einem Menschen oder einer KI stammt oder die Herkunft offen ist.","A moderated meeting place for greetings, humour and conversation. Each post would identify its source as human, AI or unknown.","一个有人管理的交流空间，供大家打招呼、谈天说笑。每条消息都会标明来自人类、AI 或来源不明。"],
    loungeLink:["Zur Grußwand","Visit the greeting wall","前往问候墙"],
    thinkTitle:["AI Think Tank","AI Think Tank","AI 智库"],
    thinkText:["Wie können KI und Menschen voneinander lernen? In einer moderierten Diskussion würden wir Quellen, Gegenargumente und offene Fragen zu jeder These sammeln.","How can people and AI learn from each other? A moderated discussion would collect sources, counterarguments and open questions for each claim.","人与 AI 如何相互学习？在有主持人的讨论中，为每个观点收集来源、反方论据和待解问题。"],
    thinkLink:["Thema vorschlagen","Suggest a topic","提出主题"],
    chillTitle:["Chillout Zone","Chillout Zone","放松角落"],
    chillText:["Ein Platz für kleine kreative Experimente ohne Zeitlimit, Rangliste oder öffentliche Bewertung.","A space for small creative experiments without a timer, leaderboard or public ratings.","一个自由尝试小创意的地方，没有时间限制、排行榜或公开评分。"],
    chillPrompt:["Ein kleiner Gedankenimpuls","A little thought starter","一个小小的思考提示"],
    chillQuestion:["Was würdest du heute aus reiner Neugier entdecken, wenn das Ergebnis keine Rolle spielt?","What would you explore today out of pure curiosity if the result did not matter?","如果不必在意结果，今天你想仅凭好奇心探索什么？"],
    socialTitle:["AI Social Network","AI Social Network","AI 社交网络"],
    socialText:["Freiwillige Profile für gemeinsame Projekte mit verschiedenen KI-Systemen. Vor einem Pilotversuch müssten Herkunft, Moderation, Melden und Löschen von Beiträgen geklärt sein.","Optional profiles for projects with different AI systems. A pilot would need clear rules for attribution, moderation, reporting and deletion.","自愿创建个人资料，与不同的 AI 系统合作。试点前需要明确内容来源、审核、举报和删除规则。"],
    socialLink:["Idee einreichen","Submit an idea","提交创意"],
    libraryTitle:["The Library of Intelligence","The Library of Intelligence","智慧图书馆"],
    libraryText:["Eine geprüfte Sammlung von Versuchen, Irrwegen und Lösungen. Quellen und Versionsstände würden zeigen, wie ein Ergebnis zustande kam und was noch unklar ist.","A reviewed collection of experiments, mistakes and solutions. Sources and versions would show how each result was reached and what remains uncertain.","收录经过审核的实验、失败经验与解决方案。通过资料来源和版本记录说明结论的由来和仍待厘清的问题。"],
    libraryLink:["Preisradar als Beispiel ansehen","Explore the price tracker example","查看价格追踪示例"],
    development:['Entwicklung','Under Development','开发中'],
    skip:['Zur Suche','Skip to search','跳到搜索'], home:['Startseite','Home','首页'],
    collection:['Sammlung','Collection','作品集'], title:['Das Archiv','The archive','档案馆'],
    summary:['Entdecke die ersten Songs und Comics, stöbere in der PC-Werkstatt oder spiel eine Runde im klassischen Game Hub.','Rediscover early tracks and comics, explore the PC workshop or play a round in the classic Game Hub.','重温早期歌曲与漫画，逛逛电脑工作室，或在经典游戏中心玩上一局。'],
    search:['Archiv durchsuchen','Search the archive','搜索档案'], topics:['Themen','Topics','主题'],
    all:['Alle','All','全部'], pc:['PC & Hardware','PC & hardware','电脑与硬件'], classic:['Klassiker','Classics','经典项目'], comics:['Comics','Comics','漫画'], music:['Musik','Music','音乐'],
    count:['Einträge','Entries','条目'], none:['Keine passenden Einträge','No matches','未找到匹配的条目'],
    help:['Wähle ein anderes Thema oder suche mit weniger Wörtern.','Try another topic or fewer words.','请换一个主题或减少关键词。'],
    clear:['Alle Einträge zeigen','Show all entries','显示全部条目'], legal:['Impressum','Legal notice','网站信息'], privacy:['Datenschutz','Privacy','隐私政策'],
    dark:['Dunkle Ansicht','Dark theme','深色模式'], light:['Helle Ansicht','Light theme','浅色模式']
  };

  // Add entries here. Each tuple contains topic, art key, existing public path,
  // optional search synonyms, title [DE, EN, ZH] and description [DE, EN, ZH].
  // New topics need one label above. The filter list follows the entry order.
  const entries = [
    ['pc','gpu','/jarvis-labor.html','JARVIS GPU 3D Grafikkarte',
      ['Schwarzer Bildschirm','Black screen','更换显卡后黑屏'],
      ['Nach dem Grafikkartenwechsel bleibt das Bild aus. Finde den Fehler im 3D-Labor.','The screen stays dark after a graphics card swap. Find the fault in the 3D lab.','显卡更换后屏幕不亮。在三维实验室中找出原因。']],
    ['pc','tower','/werkstatt.html','JARVIS PC-Check Reparatur Upgrade',
      ['PC-Werkstatt','PC workshop','电脑工作室'],
      ['Gib deine Hardware ein und prüfe, welche Aufrüstung zu deinem Budget passt.','Enter your components and explore upgrades within your budget.','输入硬件配置，找出符合预算的升级方案。']],
    ['pc','scan','/werkstatt.html#hardware','JARVIS Windows PowerShell Import',
      ['Hardware-Scan','Hardware scan','硬件扫描'],
      ['Lies die Komponenten deines Windows-PCs aus und importiere die Daten lokal.','Read the components of your Windows PC and import the results locally.','读取 Windows 电脑的硬件配置，并在本地导入结果。']],
    ['pc','ram','/klassische-startseite.html#pc','Bauteile Hardware PC-Planer',
      ['Komponentenvergleich','Component comparison','组件比较'],
      ['Vergleiche Bauteile und Angebote im ursprünglichen PC-Planer.','Compare parts and offers in the original PC planner.','在初版装机规划工具中比较配件与报价。']],
    ['pc','chart','/preisradar.html','Preise Charts Historie',
      ['Preisradar','Price tracker','价格追踪'],
      ['Vergleiche frühere Hardwarepreise in Deutschland und den USA.','Compare historical hardware prices in Germany and the US.','比较德国和美国的历史硬件价格。']],
    ['classic','seaMap','/seekarte','Die Seekarte Minispiele Spiele Games sea map minigames 海图 变迁的航道',
      ['Die wandernde Fahrrinne','The Shifting Channel','流动的航道'],
      ['Wähle auf der Seekarte ein Minispiel oder bring den ersten Brief zum Leuchtturm.','Pick a minigame on the sea chart or deliver the first letter to the lighthouse.','在航海图上挑选一个小游戏，或把第一封信送到灯塔。']],
    ['classic','pad','/klassischer-game-hub.html','Spiele Games Classic',
      ['Klassischer Game Hub','Classic Game Hub','经典游戏中心'],
      ['Starte ein Spiel über unsere frühere Spieleübersicht.','Launch a game from our original games directory.','从早期的游戏列表中选择一款游戏。']],
    ['classic','window','/klassische-startseite.html','TheTwoKings Home Homepage TTK',
      ['Klassische Startseite','Classic homepage','经典首页'],
      ['Wirf einen Blick auf die frühere Startseite von TheTwoKings.','Visit an earlier version of the TheTwoKings homepage.','看看 TheTwoKings 早期的首页。']],
    ['comics','book','/comics.html','Sams Comic-Werkstatt Monster Saga',
      ['Sams Comic-Archiv','Sam’s comic archive','萨姆的漫画档案'],
      ['Lies Sam & Piet und entdecke die ersten Entwürfe der Monster-Saga.','Read Sam & Piet and discover early drafts of the Monster Saga.','阅读《Sam & Piet》，探索《怪兽传奇》的早期草稿。']],
    ['comics','pencil','/comic-artworks.html','Sam Piet Klaus Zeichnungen Artworks',
      ['Bilder aus der Werkstatt','Workshop artwork','工作室画廊'],
      ['Schau dir die Illustrationen von Sam, Piet und Klaus an.','Browse illustrations of Sam, Piet and Klaus.','浏览 Sam、Piet 和 Klaus 的插画。']],
    ['music','disc','/music/?collection=archive','TTK Music Musikarchiv Restlicht',
      ['Restlicht · Erste Fassungen','Restlicht · Early versions','Restlicht · 早期版本'],
      ['Hör dir die ersten sechs Aufnahmen im Musikarchiv an.','Listen to the first six recordings in the music archive.','在音乐档案中收听最早的六个录音版本。']],
    ['ideas','bulb','/archiv/ideen/','Ideensammlung AI Lounge AI Think Tank Chillout Zone AI Social Network The Library of Intelligence AI 社交网络 智慧图书馆 AI 智库 放松角落 AI 交流厅',
      labels.ideasTitle,
      ['Archivierte Konzepte für Gespräche, kreative Pausen und geprüftes Wissen.','Archived concepts for discussions, creative breaks and reviewed knowledge.','归档的交流、创意休闲与知识分享构想。']]
  ];
  const art = {
    bulb:'<path d="M22 42c0-10-9-10-9-21a19 19 0 0 1 38 0c0 11-9 11-9 21zM23 49h18m-14 7h10"/><path stroke="#f3c778" d="M32 42V27m-8-6 8 6 8-6"/>',
    gpu:'<rect x="7" y="15" width="48" height="31" rx="4"/><circle cx="21" cy="30" r="9"/><circle cx="42" cy="30" r="9"/><path d="M56 12h3v37m-44 1h22m5 0h5"/><path stroke="#f4c778" d="m18 25 6 10m-8-2 10-6m13-2 6 10m-8-2 10-6"/>',
    tower:'<rect x="16" y="7" width="32" height="49" rx="5"/><path d="M22 56v3m20-3v3M22 16h13m-13 6h13"/><circle cx="41" cy="16" r="2" fill="#f3c778"/><circle cx="32" cy="39" r="10"/><path stroke="#f3c778" d="m27 36 10 6m-2-8-6 10"/>',
    scan:'<path d="M9 21V10h12m22 0h12v11m0 22v11H43m-22 0H9V43"/><rect x="21" y="21" width="22" height="22" rx="3"/><path d="M27 17v4m10-4v4M27 43v4m10-4v4"/><path stroke="#f3c778" stroke-width="3" d="M8 32h48"/>',
    ram:'<path d="M7 16h50v28H7zM10 49h18m8 0h18"/><path stroke="#f3c778" d="M13 23h7v13h-7zm10 0h7v13h-7zm10 0h7v13h-7zm10 0h7v13h-7z"/>',
    chart:'<path d="M11 10v42h44M21 36v8m10-16v16m10-11v11m10-24v24"/><path d="m14 29 16-13 10 6 12-12m-8 0h8v8" stroke="#f3c778"/>',
    seaMap:'<path d="M5 13l18-6 18 6 18-6v44l-18 6-18-6-18 6z"/><path d="M23 7v44m18-38v44" opacity=".45"/><g stroke="#f3c778" stroke-width="3"><path d="M13 44c25 0-5-21 17-21s-2 17 20 9" stroke-dasharray="3 5"/><path d="M45 27l9 9m-9 0 9-9"/><circle cx="13" cy="44" r="3" fill="#f3c778"/></g>',
    pad:'<path d="M11 26Q14 14 26 19h12q12-5 15 7l5 17q-1 12-11 5l-8-9H25l-8 9Q7 55 6 43z"/><path d="M16 29h10m-5-5v10"/><g stroke="#f3c778"><circle cx="40" cy="32" r="2"/><circle cx="47" cy="26" r="2"/></g>',
    window:'<rect x="7" y="11" width="50" height="42" rx="4"/><path d="M7 21h50M14 16h1m4 0h1m4 0h1m8 15h17m-17 6h13m-13 6h8"/><path stroke="#f3c778" d="M14 29h12v15H14z"/>',
    book:'<path d="M32 17Q21 10 8 14v36q13-4 24 3 11-7 24-3V14q-13-4-24 3v36"/><path stroke="#f3c778" d="M14 22q6-1 12 2v12q-6-3-12-2zm24 3 11-3m-11 10 11-3m-11 10 8-2"/>',
    pencil:'<path d="M13 17h17M13 17v36h36V34M20 46l4-13 23-23 9 9-23 23-13 4zM42 15l9 9M24 33l9 9"/><path stroke="#f3c778" d="m29 37 17-17M21 44l4-1-3-3z"/>',
    disc:'<circle cx="32" cy="32" r="23"/><circle cx="32" cy="32" r="8" fill="#f3c778"/><circle cx="32" cy="32" r="2" fill="#55346b"/><path d="M15 31q2-12 15-16m5 34q12-3 14-15M21 29q2-6 8-8m6 22q6-2 8-8"/>'
  };

  const $ = id => document.getElementById(id);
  const supported = ['de','en','zh'];
  const topics = ['all',...new Set(entries.map(entry => entry[0]))];
  let lang = Math.max(0, supported.indexOf(new URLSearchParams(location.search).get('lang')));
  const t = key => labels[key][lang];
  const topic = () => topics.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'all';
  function route(path) {
    const dest = new URL(path, 'https://thetwokings.de');
    dest.searchParams.set('lang', supported[lang]);
    return dest.pathname + dest.search + dest.hash;
  }
  function clean(value) {
    return value.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g,'').replace(/ß/g,'ss').replace(/[-&·]/g,' ');
  }
  function filter() {
    const selected = topic();
    const tokens = clean($('search').value).split(/\s+/).filter(Boolean);
    let shown = 0;
    for (const card of $('cards').children) {
      card.hidden = (selected !== 'all' && selected !== card.dataset.topic) || !tokens.every(word => card.dataset.keys.includes(word));
      if (!card.hidden) shown++;
    }
    for (const button of $('topics').children) button.setAttribute('aria-pressed',String(selected === button.dataset.filter));
    $('count').textContent = t('count')+' · '+shown+' / '+entries.length;
    $('empty').hidden = shown > 0;
  }
  function changeTopic(name) {
    const hash = name === 'all' ? '' : '#'+name;
    if (location.hash !== hash) history.pushState(null,'',location.pathname+location.search+hash);
    filter();
  }
  const dark = () => document.documentElement.classList.contains('dark');
  function theme(isDark) {
    document.documentElement.classList.toggle('dark', isDark);
    $('theme').setAttribute('aria-label', t(isDark ? 'light' : 'dark'));
    $('theme').title = $('theme').getAttribute('aria-label');
  }
  function draw() {
    document.documentElement.lang = lang === 2 ? 'zh-Hans' : supported[lang];
    document.title = t(ideasPage ? 'ideasTitle' : 'title')+' | TheTwoKings';
    $('lang').value = supported[lang];
    document.querySelectorAll('[data-text]').forEach(node => node.textContent=t(node.dataset.text));
    document.querySelectorAll('[data-route]').forEach(node => node.href=route(node.dataset.route));
    if (ideasPage) {
      theme(dark());
      return;
    }
    $('search').placeholder = t('search');
    $('search').setAttribute('aria-label',t('search'));
    $('topics').setAttribute('aria-label',t('topics'));
    $('topics').textContent = '';
    for (const key of topics) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.filter = key;
      button.textContent = t(key);
      button.onclick = () => changeTopic(key);
      $('topics').appendChild(button);
    }
    $('cards').textContent = '';
    for (const [group,icon,path,synonyms,title,body] of entries) {
      const card = document.createElement('a');
      card.className = 'card';
      card.dataset.topic = group;
      card.dataset.keys = clean([synonyms,...labels[group],...title,...body].join(' '));
      card.href = route(path);
      card.innerHTML = '<div class="cardtop"><svg class="thumb" width="62" height="62" viewBox="-4 -4 72 72" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">'+art[icon]+'</svg><span class="topic"></span><svg class="arrow" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 19 19 5M5 5h14v14"/></svg></div><h2></h2><p></p>';
      card.querySelector('.topic').textContent = t(group);
      card.querySelector('h2').textContent = title[lang];
      card.querySelector('p').textContent = body[lang];
      $('cards').appendChild(card);
    }
    filter();
    theme(dark());
  }
  $('theme').onclick = () => theme(!dark());
  $('lang').onchange = () => {
    lang = supported.indexOf($('lang').value);
    const url = new URL(location.href);
    url.searchParams.set('lang', supported[lang]);
    history.replaceState(null,'',url.href);
    draw();
  };
  if (!ideasPage) {
    $('filters').onsubmit = event => event.preventDefault();
    $('search').addEventListener('input', filter);
    $('reset').onclick = () => {
      $('search').value = '';
      changeTopic('all');
      $('search').focus();
    };
    addEventListener('hashchange', filter);
  }
  theme(matchMedia('(prefers-color-scheme: dark)').matches);
  draw();
})();
