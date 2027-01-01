/* The camera and 3D animals stay in Godot. This dialog owns only the
   controls and commits choices through the same save path as a ride. */
(()=>{
 'use strict';
 const lang=new URL(location.href).searchParams.get('lang')||document.documentElement.lang;
 const t=(de,en,zh)=>lang==='en'?en:lang==='zh'?zh:de;
 const generation=d=>t('Gen. ','Gen. ','第 ')+d.generation+(lang==='zh'?' 代':'');
 const label=d=>d.id===1?t('Saphir','Sapphire','蓝宝石'):d.id===2?t('Bernstein','Amber','琥珀'):d.name;
 // Native iOS menus only display the option text. Keep the symbol first so
 // it survives truncation, and spell out its meaning in the profile.
 const sexSymbol=sex=>sex==='m'?'♂':'♀';
 const sexLabel=sex=>sexSymbol(sex)+' '+(sex==='m'?t('Männchen','Male','雄性'):t('Weibchen','Female','雌性'));
 const tagged=d=>sexSymbol(d.sex)+' '+label(d);
 const rarity=[t('Häufig','Common','普通'),t('Selten','Rare','稀有'),t('Legendär','Legendary','传说')];
 const marks=[t('Punkte','Dots','斑点'),t('Flecken','Spots','斑块'),t('Streifen','Stripes','条纹'),t('Goldrauten','Gold diamonds','金菱形')];
 const icons={
  center:'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5M8 12a4 4 0 1 1 8 0 4 4 0 1 1-8 0',
  voice:'M3 9v6h4l5 4V5L7 9zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  back:'M15 5l-7 7 7 7',
  next:'M9 5l7 7-7 7',
  arrow:'M4 12h16m-7-7 7 7-7 7',
  check:'M4 12l5 5L20 6',
  star:'m12 3 2.8 5.9 6.4.9-4.6 4.5 1.1 6.4-5.7-3-5.7 3 1.1-6.4-4.6-4.5 6.4-.9z',
  down:'m6 9 6 6 6-6',
  herd:'M8 3a3 3 0 1 1 0 6 3 3 0 1 1 0-6Zm-6 15c0-8 12-8 12 0v2H2Zm13-14a3 3 0 1 1 0 6m1 3c3 0 6 1 6 5v2h-4',
  egg:'M12 2C7 2 3.5 11 4 15a8.1 8.1 0 0 0 16 0c.5-4-3-13-8-13Zm-8 11 4-2 4 3 4-3 4 2',
  paw:'M5 8a1.8 2.6 0 1 1-.1 0m7-5a2 2.8 0 1 1-.1 0m7 5a1.8 2.6 0 1 1-.1 0M6 17c0-2 4-6 6-6s6 4 6 6c0 5-4 3-6 3s-6 2-6-3Z'
 };
 function icon(key){
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
   svg.setAttribute('viewBox','0 0 24 24');
   svg.setAttribute('aria-hidden','true');
   const path=document.createElementNS(svg.namespaceURI,'path');
   path.setAttribute('d',icons[key]);svg.append(path);
   return svg;
 }
 function el(tag,cls='',text=''){
   const element=document.createElement(tag);
   if(cls)element.className=cls;
   if(text)element.textContent=text;
   return element;
 }
 function button(id,text,action,cls='',symbol){
   const b=el('button',cls);
   b.type='button';
   if(id)b.id='nursery'+id;
   if(symbol)b.append(icon(symbol));
   b.append(text);b.onclick=action;
   return b;
 }
 function arrow(id,symbol,name,action){
   const b=button(id,'',action,'n-round',symbol);
   b.setAttribute('aria-label',name);
   return b;
 }
 function pressed(element,value){element.setAttribute('aria-pressed',String(value))}
 function open(herd,events,initial=''){
   if(document.getElementById('nursery')||!herd.list.length)return;
   const byId=new Map(herd.list.map(d=>[d.id,d]));
   const adults=herd.list.filter(d=>d.growth>=1);
   const name=id=>label(byId.get(id));
   let index=herd.list.length-1,tab=initial?'Book':'Profile',closed=false,draft=null;
   let source=herd,ownIndex=index,example;
   const history=[];
   const current=()=>source.list[index];
   const book=new CoastBook(herd);
   const dialog=el('dialog');
   dialog.id='nursery';
   dialog.setAttribute('aria-label',t('Meine Insel','My island','我的岛屿'));
   const view=el('div','n-view'),bar=el('div','n-bar'),panel=el('section','n-panel');
   const tabs=el('div','n-tabs'),content=el('div','n-content');
   const close=button('Close',t('Zurück','Back','返回'),()=>exit(),'', 'back');
   const picker=el('label','n-picker'),count=el('span'),quick=el('select');
   quick.id='nurserySelect';
   quick.setAttribute('aria-label',t('Dino auswählen','Choose a dino','选择恐龙'));
   function populate(){
     quick.replaceChildren();
     source.list.forEach(d=>quick.add(new Option(tagged(d)+' · '+generation(d),String(d.id))));
     prev.hidden=next.hidden=source.list.length<2;
   }
   quick.onchange=()=>select(Number(quick.value));
   picker.append(count,icon('down'),quick);
   bar.append(close,picker);
   const prev=arrow('Prev','back',t('Voriger Dino','Previous dino','上一只'),()=>move(-1));
   const next=arrow('Next','next',t('Nächster Dino','Next dino','下一只'),()=>move(1));
   populate();
   const portrait=el('div','b-portrait');
   portrait.setAttribute('aria-hidden','true');
   view.append(portrait);
   view.append(bar,prev,next);
   const pages=[
    ['Profile',t('Dino','Dino','恐龙'),'paw'],
    ['Herd',t('Herde','Herd','群体'),'herd'],
    ['Breed',t('Zucht','Breeding','繁育'),'egg'],
    ['Book',t('Zuchtbuch','Studbook','血统簿'),'book']
   ];
   for(const [id,title,symbol] of pages){
     tabs.append(button(id,title,()=>{
       if(tab===id)return;
       tab=id;
       if(source!==herd)switchBook(false);
       else {history.length=0;render()}
     },'',symbol));
   }
   const identity=el('div','n-identity');
   identity.setAttribute('aria-live','polite');
   const heading=el('div','n-heading');
   heading.append(identity,tabs);
   panel.append(heading,content);dialog.append(view,panel);
   const plus=IslandPlus.create({herd,events,book,dialog,view,panel,bar,content,button,el,icon,t,label,tagged,sexLabel,rarity,generation,pressed,select});
   const family=d=>[d,...d.parents.map(id=>source.list[id])];
   function exit(rideId=null){
     if(closed)return;
     closed=true;plus.destroy();
     if(dialog.open)dialog.close();
     dialog.remove();
     document.body.classList.remove('nursery-open');
     if(rideId===null)events.close();
     else events.ride(rideId);
   }
   function switchBook(demo){
     if(demo){
       ownIndex=index;
       example??=Pedigree.example();
       source=example;
     }else source=herd;
     populate();
     select(demo?10:ownIndex);
   }
   function select(id,keepHistory=false){
     if(!source.list[id]||source.list[id].id!==id)return;
     if(!keepHistory)history.length=0;
     index=id;draft=null;
     quick.value=String(id);
     count.textContent=(source===herd?t('Meine Insel','My island','我的岛屿'):t('Beispiel','Example','示例'))+
       '  ·  '+(index+1)+' / '+source.list.length;

     portrait.replaceChildren(hatchling(current()));
     render();
   }
   function move(delta){select((index+delta+source.list.length)%source.list.length)}
   function visit(id){
     if(id===index)return;
     history.push(index);
     if(history.length>128)history.shift();
     select(id,true);
   }
   function readBook(d){
     const demo=source!==herd;
     Pedigree.show({d,source,book:demo?new CoastBook(source):book,demo,content,
       label,tagged,sexLabel,generation,marks,rarity,t,el,visit,switchBook,
       previous:history.length?source.list[history[history.length-1]]:null,
       back:()=>select(history.pop(),true),
       plan:()=>{
         const partner=adults.find(a=>herd.compatible(d.id,a.id));
         if(!partner||source!==herd)return;
         draft=[d.id,partner.id];tab='Breed';render();
       }
     });
   }
   function update(focus){
     events.change();
     render();
     if(focus)dialog.querySelector('#nursery'+focus)?.focus({preventScroll:true});
   }
   function mount(d){
     herd.mount=d.id;
     if(herd.pin===d.id)herd.pin=null;
   }
   function profile(d){
     const stats=el('div','n-stats');
     for(const [caption,value,unit=''] of [
       [t('Ausdauer','Stamina','耐力'),d.stamina],[t('Balance','Balance','平衡'),d.balance],
       [t('Wachstum','Growth','成长'),d.growth*100,'%']
     ]){
       const cell=el('div'),line=el('div','n-value'),meter=el('progress');
       line.append(caption,el('b','',String(Math.round(value))+unit));
       meter.max=100;meter.value=value;
       meter.setAttribute('aria-label',caption);
       cell.append(line,meter);stats.append(cell);
     }
     const choose=button('Mount',herd.mount===d.id?t('Reittier','Mount','坐骑'):t('Als Reittier','Set mount','选为坐骑'),
        ()=>{mount(d);update('Ride')},'n-choose',herd.mount===d.id?'check':undefined);
     pressed(choose,herd.mount===d.id);choose.disabled=herd.mount===d.id;
     const ride=button('Ride',t('Losreiten','Ride','出发'),()=>{
       mount(d);events.change();exit(d.id);
     },'n-primary');
     ride.append(icon('arrow'));
     const actions=el('div','n-actions');actions.append(choose,ride);
     content.append(stats,actions);
     const lineage=el('div','n-family');
     if(d.parents.length&&d.parents.every(id=>byId.has(id))){
       lineage.append(t('Eltern','Parents','父母'));
       d.parents.forEach(id=>lineage.append(button('',tagged(byId.get(id)),()=>select(id),'n-link')));
     }else{
       lineage.append(d.id===0?t('Mira war als Erste auf der Insel.','Mira was first on the island.','米拉最先来到岛上。'):
         t('An der Smaragdküste gefunden.','Found on the Emerald Coast.','发现于翡翠海岸。'));
     }
     content.append(lineage);
     const rides=Math.max(0,Math.ceil((1-d.growth)*4));
     if(rides)content.append(el('div','n-tip',t(
       'Bis zur Zuchtreife noch '+rides+(rides===1?' Ei':' Eier')+' retten.',
       'Rescue '+rides+(rides===1?' more egg':' more eggs')+' to reach adulthood.',
       '再救'+rides+'枚蛋即可成年。')));
     if(herd.list.length===1)content.append(el('div','n-tip',t(
       'Rette dein erstes Ei. Das Jungtier zieht hier ein und kann dich gleich begleiten.',
       'Save an egg. The hatchling moves in and can join your very next ride.',
       '救出第一枚蛋，小恐龙就会入住并陪你骑行。')));
   }
   function companions(d){
     const all=button('All',t('Ganze Herde','Whole herd','全体跟随'),()=>{
       herd.all=!herd.all;update('All');
     },'n-option','herd');
     const toggle=el('span','n-switch');all.append(toggle);pressed(all,herd.all);
     const active=herd.pin===d.id,riding=herd.mount===d.id;
     const pin=button('Pin',riding?t('Dein Reittier','Your mount','当前坐骑'):active?t('Fester Begleiter','Always joins','固定同伴'):t('Immer mitnehmen','Always bring along','设为同伴'),
       ()=>{herd.pin=active?null:d.id;update('Pin')},'n-option','star');
     pressed(pin,active);pin.disabled=riding;
     if(active)pin.append(icon('check'));
     pin.title=active?t('Begleitung lösen','Unpin companion','取消固定'):pin.textContent;
     content.append(all,pin);
     const hasPin=byId.has(herd.pin);
     const line=el('div','n-tip');
     if(herd.list.length===1)line.textContent=t('Rette ein Ei, damit Mira Gesellschaft bekommt.','Rescue an egg to give Mira a companion.','救出一枚蛋，给米拉找个同伴。');
     else if(herd.all)line.textContent=herd.list.length-1>herd.limit?
      t('Bis zu '+herd.limit+' Dinos wechseln sich ab. Ein fester Begleiter bleibt immer dabei.',
        'Up to '+herd.limit+' dinos take turns. Your chosen companion always joins.',
        '最多'+herd.limit+'只轮流跟随，固定同伴每次都会一起。'):
      t('Alle anderen Dinos begleiten dich.','All your other dinos will join.','其他恐龙都一起出发。');
     else line.textContent=hasPin?t('Nur dein fester Begleiter kommt mit.','Only your chosen companion joins.','只有固定同伴跟随。'):
       t('Du reitest allein. Wähle einen Dino aus, wenn er mitkommen soll.','You ride solo. Pick a dino above to bring it along.','你将独自骑行。可选择上方恐龙随行。');
     content.append(line);
     const plan=el('div','n-family');
     plan.append(t('Reittier','Mount','坐骑'),button('',name(herd.mount),()=>select(herd.mount),'n-link'));
     if(hasPin)plan.append(t('Begleiter','Companion','同伴'),button('',name(herd.pin),()=>select(herd.pin),'n-link'));
     content.append(plan);
     plus.roster(d);
   }
   function breeding(d){
     const valid=herd.pair.length===2&&herd.compatible(...herd.pair);
     const pending=valid?herd.pair:herd.legacyPair;
     const status=el('div','n-plan');
     status.setAttribute('aria-live','polite');
     status.textContent=t('Nächstes Ei','Next egg','下一枚蛋')+' · '+(pending?pending.map(id=>tagged(byId.get(id))).join(' × '):t('Wildfund','Wild','野生'));
     if(herd.reward)status.append(' · '+rarity[herd.reward]);
     if(herd.legacyPair)status.append(el('div','n-legacy',t(
       'Früher vorgemerkt. Dieses Ei bleibt erhalten, bis du es rettest oder eine neue Wahl bestätigst.',
       'Reserved earlier. Your egg stays until you rescue it or confirm a new choice.',
       '旧版本已预订。确认新选择前，这枚蛋将一直保留到获救。')));
     content.append(status);
     if(adults.length<2){
       const missing=herd.list.filter(a=>a.growth<1).sort((a,b)=>b.growth-a.growth)[0];
       content.append(el('div','n-tip',t(
         'Für ein Paar brauchst du ein erwachsenes ♀ Weibchen und ein erwachsenes ♂ Männchen. Jedes gerettete Ei bringt den Jungtieren 25 % Wachstum.',
         'You need an adult ♀ female and an adult ♂ male. Each rescued egg adds 25% growth to every youngster.',
         '需要成年雌性 ♀ 与成年雄性 ♂ 配对。每救一枚蛋，所有幼崽成长25%。')));
       if(missing)content.append(button('',tagged(missing)+' · '+Math.round(missing.growth*100)+' %',()=>{tab='Profile';select(missing.id)},'n-link'));
       return;
     }
     const rows=el('div','n-parents');
     function parent(suffix,title,count){
       const box=el('label','',title),select=el('select');
       select.id='nurseryParents'+suffix;
       if(count)box.append(count);
       box.append(select);rows.append(box);return select;
     }
     const females=adults.filter(x=>x.sex==='f').length;
     const first=parent('A',t('Zuchtreif','Adults','成年'),el('span','n-count',' · '+females+' ♀ '+(adults.length-females)+' ♂'));
     const partnerCount=el('span','n-count');
     const second=parent('B',t('Passend','Eligible','可配对'),partnerCount);
     const actions=el('div','n-actions');
     const wild=button('Wild',t('Wildfund','Wild egg','野生蛋'),()=>{herd.pair=[];update('Pair')});
     const pair=button('Pair',t('Paar wählen','Choose pair','选择配对'),()=>{
       const ids=[Number(first.value),Number(second.value)];
       if(!second.value||!herd.compatible(...ids))return;
       herd.pair=ids;update('Wild');
     },'n-primary');
     const help=el('div','n-tip'),empty=el('div','n-tip n-empty');
     empty.setAttribute('role','status');
     const forecast=el('section','b-forecast');
     forecast.id='bookForecast';
     forecast.setAttribute('aria-live','polite');
     const suggestion=plus.suggestion(first,second,validate);
     const voices=el('div');
     function validate(){
       const a=Number(first.value),b=Number(second.value);
       const match=!!second.value&&herd.compatible(a,b);
       const saved=match&&valid&&herd.pair.includes(a)&&herd.pair.includes(b);
       draft=match?[a,b]:null;
       forecast.hidden=!match;
       suggestion.section.hidden=!match;
       help.hidden=!match;
       empty.hidden=match;
       voices.replaceChildren();
       if(match){
         const duo=[byId.get(a),byId.get(b)];
         const title=el('h2','i-pair-title',duo.map(tagged).join(' × '));
         title.id='nurseryName';
         identity.replaceChildren(swatch(duo[0]),title,swatch(duo[1]));
         plus.preview(duo,herd);
         Pedigree.forecast({forecast,book,a,b,t,el,name,rarity});
         plus.voices(voices,herd,duo);
       }else{
         const title=el('h2','',tagged(byId.get(a)));
         title.id='nurseryName';
         identity.replaceChildren(swatch(byId.get(a)),title);
         plus.preview([byId.get(a)],herd);
       }
       suggestion.recommend();
       wild.disabled=!pending;pair.disabled=!match||saved;
       pair.textContent=saved?t('Gewählt','Selected','已选'):t('Paar wählen','Choose pair','选择配对');
       help.textContent=t(
        'Das nächste gerettete Ei erbt Farben und Fähigkeiten beider Eltern. Danach findest du wieder wilde Eier.',
        'The next rescued egg inherits colors and traits from both parents. Later eggs are wild again.',
        '下一枚获救的蛋会继承双亲的颜色与能力，之后恢复为野生蛋。');
     }
     function options(prior=second.value){
       const a=Number(first.value),other=byId.get(a).sex==='m'?'f':'m';
       second.replaceChildren();
       for(const entry of adults)if(herd.compatible(a,entry.id))second.add(new Option(tagged(entry),String(entry.id)));
       partnerCount.textContent=' · '+second.options.length+' '+sexSymbol(other);
       if(!second.options.length){
         second.add(new Option(t('Kein Paar','No match','无配对'),''));
         empty.textContent=adults.some(x=>x.sex===other)?t(
           'Die passenden Erwachsenen sind zu eng verwandt. Wähle ein anderes erstes Tier oder rette weitere Eier.',
           'The other adults of the required sex are close relatives. Pick a different first parent or rescue more eggs.',
           '异性成体均为近亲。请更换第一只恐龙或继续救蛋。'):t(
           'Es fehlt noch ein erwachsenes '+sexLabel(other)+'. Rette weitere Eier, damit die Jungtiere wachsen.',
           'You still need an adult '+sexLabel(other)+'. Rescue more eggs to help the youngsters grow.',
           '还缺少成年'+sexLabel(other)+'。继续救蛋，让幼崽长大。');
       }
       else if([...second.options].some(o=>o.value===prior))second.value=prior;
       second.disabled=!second.value;validate();
     }
     adults.forEach(entry=>first.add(new Option(tagged(entry),String(entry.id))));
     const choice=draft||(valid?herd.pair:null);
     first.value=String(choice?choice[0]:d.growth===1?d.id:adults[0].id);
     options(choice?String(choice[1]):'');
     first.onchange=()=>options();second.onchange=validate;
     actions.append(wild,pair);content.append(rows,empty,actions,suggestion.section,forecast,voices,help);
   }
   function swatch(d){
     const chip=el('div','n-swatch');
     chip.style.setProperty('--coat',d.color);
     chip.style.setProperty('--accent',d.accent);
     chip.dataset.mark=String(d.mark);
     chip.setAttribute('role','img');
     chip.setAttribute('aria-label',marks[d.mark]);
     return chip;
   }
   function render(){
     const d=current();
     dialog.dataset.tab=tab;
     if(window.Saddle3D)window.Saddle3D.islandSection=tab;
     dialog.dataset.demo=String(source!==herd);
     for(const b of tabs.children)pressed(b,b.id==='nursery'+tab);
     const title=el('h2','',label(d));title.id='nurseryName';
     const info=el('span','n-type');
     info.append(el('b','n-sex',sexLabel(d.sex)),generation(d)+' · '+rarity[d.rarity]);
     info.dataset.rarity=String(d.rarity);
     identity.replaceChildren(swatch(d),title,info);
     if(source===herd)identity.append(plus.star(d));
     if(tab!=='Breed'||adults.length<2)plus.preview(family(d),source);
     content.replaceChildren();
     if(tab==='Profile'){
       profile(d);
       plus.results(d);
       plus.voices(content,source,family(d));
     }
     else if(tab==='Herd')companions(d);
     else if(tab==='Book'){
       readBook(d);
       plus.voices(content,source,family(d));
     }
     else breeding(d);
     content.scrollTop=0;
   }
   dialog.onkeydown=e=>{
     if(['SELECT','INPUT'].includes(e.target.tagName)||e.metaKey||e.altKey||e.ctrlKey)return;
     if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
       e.preventDefault();move(e.key==='ArrowLeft'?-1:1);
     }
   };
   dialog.oncancel=e=>{e.preventDefault();exit()};
   dialog.onclose=()=>exit();
   document.body.append(dialog);
   document.body.classList.add('nursery-open');
   dialog.showModal();
   plus.watch();
   if(initial==='kivi')switchBook(true);
   else select(current().id);
 }
 window.Nursery={open};
})();
