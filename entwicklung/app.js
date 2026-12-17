(() => {
  'use strict';
  const {projects,climate} = window.ttkDevelopment;
  const $ = id => document.getElementById(id);
  const groups = ['prototypen','brainstorming','konzepte'];
  const languages = ['de','en','zh'];
  const copy = {
    compact:['Liste','List','列表'], compactLabel:['Kompakte Liste','Compact list','紧凑列表'],
    stages:['Freie Fahrt · vier Aufgaben','Open road · Four stages','畅通无阻 · 四关挑战'],
    village:['Wie das Dorf weiterwachsen könnte','How the village could grow','村庄未来的发展'],
    home:['Startseite','Home','首页'], here:['Entwicklung','Development','开发中'], archive:['Archiv','Archive','档案馆'], forum:['Forum','Forum','论坛'],
    skip:['Zur Suche','Skip to search','跳到搜索'], legal:['Impressum','Legal notice','网站信息'], privacy:['Datenschutz','Privacy','隐私政策'],
    intro:['Probiere Spiele aus und entdecke neue Ideen. Mit dem Stern merkst du dir Projekte auf diesem Gerät.', 'Try games and explore new ideas. Use the star to save favourites on this device.', '试玩游戏，探索新点子。点击星标，在此设备上收藏项目。'],
    quickPlay:['Wehrgang','Wall walk','城墙通道'], quickWorld:['Tierwelt','Animals','动物世界'],
    direct:['3D spielen','Play in 3D','3D 试玩'], discover:['Entdecken','Explore','探索构想'],
    playable:['Spielbar','Playable','可试玩'], saved:['Favoriten','Favourites','收藏'],
    star:['Auf diesem Gerät merken','Save on this device','在此设备收藏'],unstar:['Aus Favoriten entfernen','Remove from favourites','取消收藏'],
    starred:['Auf diesem Gerät gemerkt','Saved on this device','已在此设备收藏'],removed:['Aus Favoriten entfernt','Removed from favourites','已取消收藏'],
    transient:['Der Browser erlaubt keine Speicherung. Die Auswahl gilt nur für diese Sitzung.', 'Storage is unavailable. Favourites last for this session only.', '浏览器无法保存，仅在本次会话中有效。'],
    clear:['Zurücksetzen','Reset','重置'], clearLabel:['Alle Filter und die Suche zurücksetzen','Reset search and all filters','重置所有筛选和搜索'],
    share:['Link zu dieser Auswahl kopieren','Copy link to this selection','复制当前筛选链接'],
    privateCopy:['Link kopiert. Der Favoritenfilter nutzt die Sterne des jeweiligen Geräts.', 'Link copied. The favourites filter uses stars on the receiving device.', '链接已复制。收藏筛选会使用接收设备的星标。'],
    noStars:['Noch keine Favoriten','No favourites yet','还没有收藏'],
    starHint:['Tippe auf den Stern eines Projekts. Hier findest du danach deine Auswahl auf diesem Gerät.', 'Tap a star on a project. Your favourites on this device will appear here.', '点击项目的星标，即可在此查看本设备上的收藏。'],
    readOnly:['Konzepte zum Lesen','Concepts to read','概念暂供阅读'],
    readHint:['Schalte „Spielbar“ aus, um die Ideen zu lesen. Für einen Spieltest wähle Prototypen oder Brainstorming.', 'Turn off Playable to read the ideas. For a playtest, choose Prototypes or Brainstorming.', '关闭“可试玩”即可阅读创意。想试玩，请选择原型或头脑风暴。'],
    surprise:['Überrasch mich','Surprise me','随机试玩'], question:['Was würdest du anders machen?','What would you change?','你想怎么改？'],
    join:['Nenn uns das Projekt und den Moment, in dem du etwas ändern wolltest.', 'Tell us which project you tried and when you wanted something to change.', '告诉我们你试了哪个项目，在哪一刻想做出改变。'],
    discuss:['Im Forum mitreden','Join the forum','去论坛讨论'], close:['Schließen','Close','关闭'], copy:['Link kopieren','Copy link','复制链接'], copied:['Link kopiert','Link copied','链接已复制'],
    sections:['Bereich wählen','Choose a section','选择分区'], search:['Projekte suchen','Search projects','搜索项目'], placeholder:['Spiel oder Thema suchen','Find a game or topic','搜索游戏或主题'],
    all:['Alle','All','全部'], prototypen:['Prototypen','Prototypes','原型'], brainstorming:['Brainstorming','Brainstorming','头脑风暴'], konzepte:['Konzepte','Concepts','概念'],
    prototypenIntro:['Direkt ausprobieren. Alle Vorschauen öffnen sich im Browser.', 'Open a preview and try it in your browser.', '在浏览器中直接打开预览并体验。'],
    brainstormingIntro:['Frühe Versuche und Spiele aus dem Archiv. Welche Idee trägt weiter?', 'Early tests and games from the archive. Which idea has potential?', '早期尝试与馆藏游戏。哪个创意值得继续？'],
    konzepteIntro:['Hier kannst du die Ideen lesen. Eine spielbare Demo gibt es noch nicht.', 'Read the ideas here. Playable demos are still to come.', '这里可以阅读创意，暂时没有可玩的演示。'],
    count:['Treffer','matches','项结果'], none:['Kein Treffer','Nothing found','未找到匹配项'], hint:['Such in allen Bereichen oder nimm ein kürzeres Wort.', 'Try all sections or a shorter word.', '试试所有分区，或使用更短的关键词。'],
    reset:['Alle anzeigen','Show everything','显示全部'], dark:['Dunkle Ansicht','Dark theme','深色模式'], light:['Helle Ansicht','Light theme','浅色模式'],
    lab:['Lernlabor','Lab','学习实验室'], game:['Spiel','Game','游戏'], classic:['Archiv','Archive','档案馆'], sketch:['Spielversuch','Playtest','玩法试验'], idea:['Konzept','Concept','概念'], rest:['Pausiert','On hold','暂停'],
    launch:['Ausprobieren','Try it','试一试'], test:['Testen','Try it','体验'], play:['Spielen','Play','开始游戏'], nozzle:['Düse testen','Try nozzle','体验喷嘴'], chart:['Zur Seekarte','Sea chart','打开海图'],
    detail:['Details','Details','详情'], read:['Idee lesen','Read idea','阅读创意'], paths:['Beide Wege lesen','Read both paths','阅读两个分支'], list:['Alle Spiele','All games','全部游戏'],
    islandPath:['Freie Fahrt','Open road','畅通无阻'], islandWall:['Mauerbau','Build a wall','筑墙'], walk:['Erste Schritte','First steps','第一步'],
    street:['Tube · Straße','Glue · Street','胶水 · 街道'],workshop:['Schlüssel · Industrie','Key · Industry','钥匙 · 工业'],
    animals:['Ideen und 5 Tests','Ideas and 5 tests','构想与 5 个实验'],
    alternate:['Fünf mögliche Enden','Five possible endings','五种可能的结局'], new:['Neuer Vorschlag','New suggestion','新提案'],
    campaign:['Vom Hühnerstall zum Weltmarkt','From chicken coop to global market','从鸡舍走向全球市场'],
    back:['Wieder an die Kreuzung','Back to the crossroads','回到十字路口'],
    tryNext:['Noch eine Idee','Pick another','再来一个'],
    choose:['Wähle einen Weg zum Weiterlesen.','Choose a story to read.','选择一个分支继续阅读。'],
    preview:['Vorschau','Preview','预览'], old:['Originalspiel','Original game','原作'],
    folder:['Einstiege','routes','个入口']
  };
  const pictograms = {
    cow:'M5 19 2 9l8 3m17 7 3-10-8 3M7 15c-7-2-6 7 1 5m17-5c7-2 6 7-1 5M8 12q8-6 16 0l-1 12q-7 6-14 0zM10 22q6-5 12 0m-9 1v1m6-1v1M12 15v1m8-1v1',
    dino:'M3 19q6 4 10-4l1-8 5-3 10 2v8h-8v3h6v3h-8l-1 5h4v3h-7v-4h-4v4H6v-3h2zM20 9h1',
    map:'M3 7l9-3 8 3 9-3v21l-9 3-8-3-9 3zm9-3v21m8-18v21M5 20l5-4m4-1 4-2m4-3 4 4m0-4-4 4',
    mail:'M3 8h26v18H3zM4 9l12 10L28 9M4 25l9-9m15 9-9-9M8 4h16',
    tool:'M4 5h6v22H4zm18 0h6v22h-6zM10 10h8v3h-8m12 6h-8v3h8',
    chip:'M7 7h18v18H7zm5 5h8v8h-8zM11 3v4m5-4v4m5-4v4M3 11h4m-4 5h4m-4 5h4m4 4v4m5-4v4m5-4v4m4-18h4m-4 5h4m-4 5h4',
    world:'M30 16a14 14 0 1 1-28 0 14 14 0 1 1 28 0M16 2q-13 14 0 28 13-14 0-28M3 12h26M3 20h26',
    light:'M11 23C11 18 6 18 6 12a10 10 0 0120 0c0 6-5 6-5 11zM12 27h8m-6 3h4M16 23v-9l4-4m-4 4-4-4'
  };
  const detail = $('detail'), search = $('search');
  const starKey='ttk-dev-stars-v1';
  const stars=new Set();
  try {
    const saved=JSON.parse(localStorage.getItem(starKey)||'[]');
    if(Array.isArray(saved)) for(const p of projects) if(saved.includes(p.id)) stars.add(p.id);
  } catch { /* No storage access or an invalid list. Start empty. */ }
  let playable=false, favourites=false, noticeTimer;
  const getLang = () => Math.max(0,languages.indexOf(new URLSearchParams(location.search).get('lang')));
  let lang = getLang(), section = 'all', last = null, caller;
  const tr = value => Array.isArray(value) ? value[lang] : value;
  const t = key => tr(copy[key]);
  const clean = s => s.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g,'').replace(/ß/g,'ss').replace(/[-/·]/g,' ');
  const keys = new Map(projects.map(p=>[p.id,clean([p.id,p.title,p.keywords,p.summary,p.try,p.note,p.sequence,p.links,p.references,p.id==='klimakleber'?Object.values(climate):''].flat(Infinity).join(' '))]));
  const node = (tag, cls, txt) => {
    const n = document.createElement(tag);
    if(cls) n.className = cls;
    if(txt) n.textContent = txt;
    return n;
  };
  function button(cls,text,click) {
    const b=node('button',cls,text);
    b.type='button'; b.onclick=click; return b;
  }
  function url(path) {
    const dest=new URL(path,location.origin);
    dest.searchParams.set('lang',languages[lang]);
    return dest.href;
  }
  function prepareLink(a,path) {
    a.href=url(path);
    if(a.origin!==location.origin) a.referrerPolicy='no-referrer';
    // Let full-screen games use the entire viewport outside the music player.
    else if(window.self!==window.top && /^\/(prototypes|wilde-blutlinien)\//.test(a.pathname)) {
      a.target='_blank';
      a.rel='noopener';
    }
  }
  function link(path,caption,cls='') {
    const a=node('a',cls,caption);
    prepareLink(a,path);
    return a;
  }
  function picture(p) {
    if(p.art) {
      const img = node('img','poster');
      img.alt=''; img.src='art/'+p.art+(p.art==='rex'?'.webp':'.svg'); img.width=640; img.height=320;
      return img;
    }
    const icon=node('span','icon');
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    const shape=document.createElementNS(svg.namespaceURI,'path');
    svg.setAttribute('viewBox','0 0 32 32');
    svg.setAttribute('aria-hidden','true');
    shape.setAttribute('d',pictograms[p.icon]); svg.append(shape); icon.append(svg);
    return icon;
  }
  function notice(message) {
    const n=$('notice');
    (detail.open?detail:document.body).append(n);
    n.textContent=message;
    clearTimeout(noticeTimer);
    noticeTimer=setTimeout(()=>{n.textContent='';},3600);
  }
  function paintStar(b,p) {
    const active=stars.has(p.id);
    b.setAttribute('aria-pressed',String(active));
    b.title=t(active?'unstar':'star')+' · '+tr(p.title);
    b.setAttribute('aria-label',b.title);
  }
  function starButton(p) {
    const b=button('favorite','',()=>{
      if(stars.has(p.id)) stars.delete(p.id); else stars.add(p.id);
      let message=t(stars.has(p.id)?'starred':'removed');
      try {
        if(stars.size) localStorage.setItem(starKey,JSON.stringify([...stars]));
        else localStorage.removeItem(starKey);
      } catch { message=t('transient'); }
      paintStar(b,p);
      paintStar($('item-'+p.id).querySelector('.favorite'),p);
      filter();
      if(!detail.open && $('item-'+p.id).hidden) $('favourites').focus();
      notice(message);
    });
    const icon=$('favourites').querySelector('svg').cloneNode(true);
    icon.setAttribute('width','22');icon.setAttribute('height','22');
    b.append(icon);
    paintStar(b,p);
    return b;
  }
  function randomEntries(){
    return projects.filter(p=>p.url && !$('item-'+p.id).hidden);
  }
  function surprise() {
    const pool=randomEntries();
    const others=pool.filter(p=>p.id!==last);
    if(!others.length && !pool.length) return;
    const items=others.length?others:pool;
    const p=items[Math.floor(Math.random()*items.length)];
    last=p.id; openItem(p,true);
  }
  function card(p) {
    const el=node('article','project '+(p.art?'illustrated':'compact'));
    el.id='item-'+p.id; el.dataset.id=p.id;
    const head=node('div','cardhead');
    head.append(picture(p));
    const badge=node('span','badge',t(p.kind));
    head.append(badge);
    const body=node('div','cardbody');
    body.append(node('h3','',tr(p.title)),node('p','',tr(p.summary)));
    const actions = node('div','actions');
    const caption = !p.url ? (p.id==='klimakleber'?'paths':p.id==='blutlinien'?'animals':'read') : p.id==='seekarte'?'list':'detail';
    const more=button(p.url?'open':'open read',t(caption),()=>openItem(p));
    more.setAttribute('aria-label',t(caption)+' · '+tr(p.title));
    more.setAttribute('aria-haspopup','dialog');
    if(p.url) {
      const a = link(p.url,t(p.id==='inselwacht'?'islandWall':p.action),'launch primary');
      a.setAttribute('aria-label',a.textContent+' · '+tr(p.title));
      actions.append(a);
      if(p.id==='inselwacht') actions.append(link(p.links[0][0],t('islandPath'),'launch path'));
    }
    actions.append(more);
    body.append(actions);
    el.append(head,body,starButton(p));
    return el;
  }
  // URLs contain the filter choices. Actual favourite IDs never leave the browser.
  function viewUrl(id='') {
    const u=new URL(location.href);
    for (const [k,v] of [['q',search.value],['play',playable?'1':''],['fav',favourites?'1':''],['bereich',id && section!=='all'?section:'']]) {
      if(v) u.searchParams.set(k,v);
      else u.searchParams.delete(k);
    }
    u.hash=id||(section==='all'?'':section);
    return u;
  }
  function remember(push=false) {
    const next=viewUrl();
    if(push && next.href!==location.href) history.pushState({},'',next);
    else history.replaceState({},'',next);
  }
  function filter() {
    const tokens=clean(search.value).trim().split(/\s+/).filter(Boolean);
    let shown=0;
    for(const group of groups) {
      let count=0;
      for(const p of projects.filter(p=>p.group===group)){
        const el=$('item-'+p.id);
        const match=tokens.every(word=>keys.get(p.id).includes(word));
        el.hidden=!match || (section!=='all' && section!==group) || (playable && !p.url) || (favourites && !stars.has(p.id));
        if(!el.hidden) count++;
      }
      $('part-'+group).hidden=!count;
      $('amount-'+group).textContent=count;
      shown+=count;
    }
    for(const b of $('filters').children) b.setAttribute('aria-pressed',String(b.dataset.filter===section));
    $('playable').setAttribute('aria-pressed',String(playable));
    $('favourites').setAttribute('aria-pressed',String(favourites));
    $('starCount').textContent=String(stars.size);
    $('clear').hidden=!(section!=='all'||search.value||playable||favourites);
    $('shareField').hidden=true;
    const emptyStars=favourites&&!stars.size, ideas=playable&&section==='konzepte';
    $('empty').querySelector('h2').textContent=t(emptyStars?'noStars':ideas?'readOnly':'none');
    $('empty').querySelector('p').textContent=t(emptyStars?'starHint':ideas?'readHint':'hint');
    $('empty').hidden=!!shown;
    $('surprise').hidden=!randomEntries().length;
    $('count').textContent=shown+' '+t('count');
  }
  function choose(key) {
    section=key;
    remember(true);
    filter();
    const first=document.querySelector('.part:not([hidden])') || $('empty');
    if(first.getBoundingClientRect().top < $('bar').getBoundingClientRect().bottom)
      first.scrollIntoView({block:'start'});
  }
  function draw() {
    document.documentElement.lang=lang===2?'zh-Hans':languages[lang];
    $('lang').value=languages[lang];
    for(const n of document.querySelectorAll('[data-i]')) n.textContent=t(n.dataset.i);
    for(const a of document.querySelectorAll('[data-route]')) a.href=url(a.dataset.route);
    prepareLink($('quick-wehrgang'),projects.find(p=>p.id==='wehrgang').url);
    $('shortcuts').hidden=false;
    for(const [id,key] of [['share','share'],['shareField','share'],['clear','clearLabel'],['surprise','surprise']]) {
      $(id).title=t(key);
      $(id).setAttribute('aria-label',t(key));
    }
    search.placeholder=t('placeholder');
    search.setAttribute('aria-label',t('search'));
    $('filters').setAttribute('aria-label',t('sections'));
    $('mode').setAttribute('aria-label',t('compactLabel'));
    $('filters').replaceChildren(...['all',...groups].map(key=>{
      const b=button('',t(key),()=>choose(key)); b.dataset.filter=key; return b;
    }));
    $('sections').replaceChildren();
    for(const group of groups) {
      const part=node('section','part '+group); part.id='part-'+group;
      const heading = node('h2','',t(group));
      const amount=node('span','amount'); amount.id='amount-'+group;
      heading.append(amount);
      part.append(heading,node('p','subtitle',t(group+'Intro')));
      const grid=node('div','grid');
      for(const item of projects.filter(p=>p.group===group)) grid.append(card(item));
      part.append(grid); $('sections').append(part);
    }
    $('bar').hidden=false;
    $('close').setAttribute('aria-label',t('close'));
    theme(document.documentElement.classList.contains('dark'));
  }
  function story(parent) {
    const options=node('div','storybuttons'), list=node('div','storytext');
    list.setAttribute('aria-live','polite');
    function show(key) {
      for(const b of options.children) b.setAttribute('aria-pressed',String(b.dataset.path===key));
      list.replaceChildren(node('h3','',t(key==='street'?'alternate':'campaign')));
      const steps=node('ol','steps');
      for(const [i,[heading,desc]] of climate[key].entries()) {
        const li=node('li'), title=node('strong','',tr(heading));
        if(key==='street'){
          li.dataset.ending=String(i+1);
          if(i===4) title.append(node('small','fresh',t('new')));
        }
        li.append(title,node('p','',tr(desc))); steps.append(li);
      }
      const back=button('back',t('back'),()=>{
        options.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
        options.scrollIntoView({block:'center'});
      });
      list.append(steps,back);
    }
    for(const key of ['street','workshop']){
      const b=button('',t(key),()=>show(key)); b.dataset.path=key; options.append(b);
    }
    parent.append(options,list);
    show('street');
  }
  function showItem(p,random) {
    const box=$('inside');
    detail.querySelector('.favorite')?.remove();
    $('close').before(starButton(p));
    $('category').textContent=t(p.group)+'  /  '+t(p.kind);
    const title=node('h2','',tr(p.title)); title.id='headline';
    box.replaceChildren(picture(p),title,node('p','lead',tr(p.try)));
    if(p.id==='klimakleber') story(box);
    if(p.url) box.append(link(p.url,t(p.id==='inselwacht'?'islandWall':p.action),'launch primary'));
    if(p.links) {
      if(p.id==='seekarte') box.append(node('h3','',t('list')+' · '+p.links.length+' '+t('folder')));
      const links=node('div','sublinks');
      for(const [path,name] of p.links) links.append(link(path,tr(name)));
      box.append(links);
    }
    if(p.note) box.append(node('p','note',tr(p.note)));
    if(p.sequence) {
      const steps=node('ol','steps');
      for(const [heading,body] of p.sequence) {
        const li=node('li');
        li.append(node('strong','',tr(heading)),node('p','',tr(body)));
        steps.append(li);
      }
      box.append(node('h3','',p.sequenceHeading?tr(p.sequenceHeading):t(p.id==='dorf'?'village':'stages')),steps);
    }
    if(p.references) {
      const details=node('details','references');
      details.append(node('summary','',tr(['12 Quellen zur Tierwelt','12 animal world references','12 篇动物世界参考资料'])));
      details.append(node('p','',tr(['Aus unserer Recherche vom 6. Dezember 2026. Die verlinkten Texte sind in der jeweiligen Originalsprache.', 'Collected on 6 December 2026. Each source is in its original language.', '收集于 2026 年 12 月 6 日。各资料保留原始语言。'])));
      const links=node('div','sublinks');
      for(const [href,name] of p.references){
        const a=node('a','',name);
        a.href=href;
        a.referrerPolicy='no-referrer';
        links.append(a);
      }
      details.append(links);
      box.append(details);
    }
    if(p.reading) box.append(link(p.reading[0],tr(p.reading[1]),'back'));
    const controls=node('div','dialogtools');
    if(random && randomEntries().length>1) controls.append(button('next',t('tryNext'),surprise));
    const share=button('',t('copy'),async()=>{
      try { await navigator.clipboard.writeText(location.href); share.textContent=t('copied'); }
      catch {
        const field=node('input'); field.value=location.href; field.readOnly=true;
        field.setAttribute('aria-label',t('copy')); share.replaceWith(field); field.select();
      }
    });
    controls.append(share,link('/forum/?category=dev',t('discuss')));
    box.append(controls);
    if(!detail.open) detail.showModal();
    detail.scrollTop=0; $('close').focus({preventScroll:true});
    document.title=tr(p.title)+' · Under Development';
  }
  function openItem(p,random=false) {
    const next=viewUrl(p.id);
    const data={fromGrid:true,random};
    if(detail.open) history.replaceState(data,'',next);
    else {
      caller=document.activeElement;
      remember();
      history.pushState(data,'',next);
    }
    showItem(p,random);
  }
  function leave() {
    if(history.state?.fromGrid) history.back();
    else {
      remember();
      sync();
    }
  }
  function sync() {
    const key=location.hash.slice(1);
    const p=projects.find(item=>item.id===key);
    const state=history.state||{};
    if(getLang()!==lang) { lang=getLang(); draw(); }
    const params=new URLSearchParams(location.search);
    const group=params.get('bereich');
    section=groups.includes(key)?key:(p && groups.includes(group)?group:'all');
    search.value=(params.get('q')||'').slice(0,search.maxLength);
    playable=params.get('play')==='1';
    favourites=params.get('fav')==='1';
    filter();
    if(p) showItem(p,state.random);
    else {
      document.title='Under Development · TheTwoKings';
      if(detail.open) {
        detail.close();
        if(caller?.isConnected && !caller.closest('[hidden]')) caller.focus({preventScroll:true});
        else search.focus({preventScroll:true});
      }
    }
  }
  function theme(dark) {
    document.documentElement.classList.toggle('dark',dark);
    $('theme').title=t(dark?'light':'dark');
    $('theme').setAttribute('aria-label',$('theme').title);
  }
  document.querySelector('.skip').onclick=e=>{
    e.preventDefault();
    search.focus();
    $('bar').scrollIntoView({block:'start'});
  };
  $('mode').onclick=()=>{
    const active=$('sections').classList.toggle('as-list');
    $('mode').setAttribute('aria-pressed',String(active));
    const first=document.querySelector('.part:not([hidden])');
    if(first && first.getBoundingClientRect().top < 0) first.scrollIntoView({block:'start'});
  };
  $('theme').onclick=()=>theme(!document.documentElement.classList.contains('dark'));
  $('lang').onchange=()=>{
    lang=languages.indexOf($('lang').value);
    const target=new URL(location.href);target.searchParams.set('lang',languages[lang]);
    history.replaceState(history.state,'',target);draw();filter();
  };
  search.oninput=()=>{
    remember();filter();
    const first=document.querySelector('.part:not([hidden])') || $('empty');
    if(first.getBoundingClientRect().top < $('bar').getBoundingClientRect().bottom)
      first.scrollIntoView({block:'start'});
  };
  $('reset').onclick=$('clear').onclick=()=>{
    search.value=''; playable=favourites=false;
    choose('all'); $('filters').firstElementChild.focus({preventScroll:true});
  };
  $('playable').onclick=()=>{playable=!playable;choose(section);};
  $('favourites').onclick=()=>{favourites=!favourites;choose(section);};
  $('share').onclick=async()=>{
    const href=viewUrl().href;
    try {
      await navigator.clipboard.writeText(href);
      notice(t(favourites?'privateCopy':'copied'));
    } catch {
      const field=$('shareField');
      field.value=href; field.hidden=false; field.focus(); field.select();
    }
  };
  $('quick-tierwelt').onclick=()=>openItem(projects.find(p=>p.id==='blutlinien'));
  $('surprise').onclick=surprise;
  $('close').onclick=leave;
  detail.oncancel=e=>{e.preventDefault();leave();};
  detail.onclick=e=>{
    if(e.target!==detail) return;
    const r=detail.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) leave();
  };
  addEventListener('popstate',sync);
  let pref;
  try { pref=localStorage.getItem('ttk-home-theme'); } catch { /* use the browser preference */ }
  theme(pref==='dark'||(pref!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches));
  draw();
  sync();
})();
