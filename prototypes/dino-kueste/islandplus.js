/* Island-only controls. Opening a record, previewing a pair, moving the
   camera and starring an animal must never commit a different egg. */
(()=>{
 'use strict';
 const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
 function create({herd,events,book,dialog,view,panel,bar,content,button,el,icon,t,label,tagged,sexLabel,rarity,generation,pressed,select}){
   const stamina=t('Ausdauer','Stamina','耐力'),balance=t('Balance','Balance','平衡');
   const decimal=n=>String(n).replace('.',t(',','.','.'));
   const tracks={beach:t('Strand','Beach','沙滩'),jungle:t('Dschungel','Jungle','丛林'),volcano:t('Vulkan','Volcano','火山')};
   const aid=t('Mit Hilfe','Assisted','辅助'),free=t('Frei','Free','自由'),pro=t('Profi','Pro','专业');
   const records=d=>(window.CoastRecords?.forDino?.(d.id)||[]).filter(r=>r.seconds>0&&Number.isFinite(r.seconds));
   const medals=d=>records(d).length>0;
   const rosterState={query:'',sort:'new',filter:'all',page:0};
   const key='ttk.coast.stars.v1.'+herd.seed;
   const loadStars=()=>{
     try{
       const ids=JSON.parse(localStorage.getItem(key));
       if(Array.isArray(ids))return new Set(ids.filter(i=>Number.isInteger(i)&&herd.list[i]));
     }catch{}
     return new Set();
   };
   let favorites=loadStars(),goal='even',solo=false;
   const tag=(b,s)=>{b.setAttribute('aria-label',s);b.title=s;return b};
   const note=el('div','i-toast');
   note.setAttribute('role','status');
   view.append(note);
   let noticeTimer=0;
   function notify(text){
     note.textContent=text;
     clearTimeout(noticeTimer);
     noticeTimer=setTimeout(()=>note.textContent='',2600);
   }
   function picker(id,title,options,selected){
     const x=tag(el('select'),title);
     x.id='nursery'+id;
     for(const [key,value] of options)x.add(new Option(value,key));
     x.value=selected;
     return x;
   }
   // The engine renders through a transparent full-screen dialog. Reframe
   // just the unobstructed section after every rotation or divider move.
   const divider=el('div','i-split');
   divider.id='nurserySplit';divider.tabIndex=0;
   divider.setAttribute('role','separator');
   tag(divider,t('Größe der 3D-Ansicht ändern','Resize 3D view','调整三维视图大小'));
   panel.append(divider);
   let yaw=0,zoom=1,pitch=0,drag=null,observer=null,stop=false;
   const points=new Map(),layout=matchMedia('(orientation:landscape)');
   const sizes=[null,null];
   function limits(){
     const wide=layout.matches;
     const span=wide?dialog.clientWidth:dialog.clientHeight;
     const min=wide?Math.min(300,span*.46):Math.min(207,span*.38);
     const max=span-(wide?Math.min(322,span*.50):Math.min(245,span*.45));
     return {min,max,span,wide};
   }
   function camera(){
     if(stop||!view.getBoundingClientRect||!window.Saddle3D)return;
     const {span,min,max,wide}=limits();
     const rect=view.getBoundingClientRect(),area=dialog.getBoundingClientRect();
     if(!area.width||!area.height)return;
     const value=wide?rect.width:rect.height;
     divider.setAttribute('aria-orientation',wide?'vertical':'horizontal');
     for(const [k,v] of [['min',min],['max',max],['now',value]])divider.setAttribute('aria-value'+k,Math.round(v*100/span));
     const top=bar.getBoundingClientRect().bottom+3;
     const bottom=tools.getBoundingClientRect().top-5;
     const height=Math.max(50,bottom-top);
     const w=Math.max(50,rect.width-(wide?22:14));
     window.Saddle3D.islandView=JSON.stringify([yaw,zoom,
       (rect.left-area.left+rect.width/2)/area.width,
       (top-area.top+height/2)/area.height,w/area.width,height/area.height,pitch]);
   }
   function split(request){
     const {min,max,span,wide}=limits();
     if(!span)return;
     const value=clamp(request??span*(sizes[+wide]??(wide?.52:.46)),min,max);
     if(request!=null)sizes[+wide]=value/span;
     dialog.style.setProperty('--island-pane',(span-value)+'px');
     camera();
   }
   function watch(){
     if(typeof ResizeObserver==='undefined')return;
     observer=new ResizeObserver(()=>split());
     observer.observe(dialog);observer.observe(bar);
     split();
   }
   divider.onpointerdown=e=>{
     if(e.button!==0||drag)return;
     divider.setPointerCapture(e.pointerId);
     const r=view.getBoundingClientRect();
     drag={id:e.pointerId,x:e.clientX,y:e.clientY,w:r.width,h:r.height};
     divider.dataset.moving='true';
   };
   divider.onpointermove=e=>{
     if(drag?.id===e.pointerId)split(layout.matches?drag.w+e.clientX-drag.x:drag.h+e.clientY-drag.y);
   };
   divider.onlostpointercapture=divider.onpointercancel=divider.onpointerup=e=>{
     if(drag?.id===e.pointerId){drag=null;delete divider.dataset.moving}
   };
   divider.onkeydown=e=>{
     const {min,max,wide}=limits();
     const value=wide?view.clientWidth:view.clientHeight;
     const next={ArrowLeft:value-32,ArrowUp:value-32,ArrowRight:value+32,ArrowDown:value+32,Home:min,End:max};
     if(!Object.hasOwn(next,e.key))return;
     e.preventDefault();e.stopPropagation();split(next[e.key]);
   };
   const recenter=()=>{yaw=pitch=0;zoom=1;camera()};
   const tools=el('div','i-views');
   const reset=tag(button('Center','',recenter,'i-circle','center'),t('Kamera zurücksetzen','Reset view','重置视角'));
   const group=button('Family','',()=>{solo=!solo;showPreview()},'i-circle','herd');
   const play=button('Voice','',()=>sample(active[0],source),'i-circle','voice');
   tools.append(group,play,reset);view.append(tools);
   let active=[],source=herd;
   function showPreview(){
     const d=active[0],duo=active.length===2;
     group.hidden=active.length<3;
     if(!group.hidden){
       pressed(group,!solo);
       tag(group,solo?t('Eltern einblenden','Show parents','显示父母'):t('Nur dieses Tier zeigen','Show animal alone','单独显示'));
     }
     play.hidden=!window.CoastSound?.previewVoice||duo;
     tag(play,t('Ruf hören','Hear call','试听叫声')+' · '+label(d));
     const cast=(solo&&!duo?[d]:active).map((animal,i)=>{
       const award=source===herd&&medals(animal);
       return award||duo&&i===0?{...animal,...(award?{award:true}:{}),...(duo&&i===0?{duo:true}:{})}:animal;
     });
     events.select(d.id,source,cast);
     camera();
   }
   function preview(data,from){
     active=data;source=from;
     showPreview();
   }
   function distance(){
     const [a,b]=points.values();
     return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y));
   }
   view.onpointerdown=e=>{
     if(e.target!==view||e.button!==0||points.size>=2)return;
     view.setPointerCapture(e.pointerId);points.set(e.pointerId,{x:e.clientX,y:e.clientY});
   };
   view.onpointermove=e=>{
     const prev=points.get(e.pointerId);if(!prev)return;
     const span=points.size===2?distance():0;
     points.set(e.pointerId,{x:e.clientX,y:e.clientY});
     if(span)zoom=clamp(zoom*distance()/span,.75,1.55);
     else{
       yaw+=(e.clientX-prev.x)*.012;
       pitch=clamp(pitch+(e.clientY-prev.y)*.005,-.15,.66);
     }
     camera();
   };
   view.onpointerup=view.onpointercancel=view.onlostpointercapture=e=>points.delete(e.pointerId);
   view.ondblclick=e=>{if(e.target===view)recenter()};
   view.onwheel=e=>{
     if(e.target!==view)return;
     e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.0015),.75,1.55);camera();
   };
   function destroy(){
     stop=true;observer?.disconnect();points.clear();
     if(noticeTimer)clearTimeout(noticeTimer);
     if(window.Saddle3D)window.Saddle3D.islandView='[]';
   }
   function star(d){
     const toggle=button('Favorite','',()=>{
       const current=loadStars(),on=!favorites.has(d.id);
       if(on)current.add(d.id);else current.delete(d.id);
       favorites=current;
       try{localStorage.setItem(key,JSON.stringify([...favorites]))}
       catch{notify(t('Nur für diesen Besuch gespeichert.','Saved for this visit only.','仅在本次访问期间有效。'))}
       refresh();
       if(dialog.dataset.tab==='Herd')drawList();
     },'i-star','star');
     function refresh(){
       const fav=favorites.has(d.id);
       pressed(toggle,fav);
       tag(toggle,label(d)+' · '+(fav?t('Aus Favoriten entfernen','Remove from favorites','取消收藏'):t('Als Favorit markieren','Add to favorites','收藏')));
     }
     refresh();return toggle;
   }
   function sample(d,from){
     let status='error';
     try{status=window.CoastSound?.previewVoice?.(d,from)}catch{}
     notify(status==='ok'?t('Ruf von ','Call of ','叫声 · ')+label(d):
       status==='muted'?t('Ton in den Einstellungen aktivieren.','Turn on sound in Settings.','请在设置中开启声音。'):
       t('Ruf noch nicht verfügbar.','Call unavailable.','叫声暂不可用。'));
   }
   function voices(parent,from,animals){
     const sound=window.CoastSound;
     if(!sound?.voice||!sound?.previewVoice)return;
     const d=animals[0],voice=sound.voice(d,from);
     if(!voice)return;
     const area=el('section','i-voices'),row=el('div','i-samples');
     area.append(el('strong','b-heading',t('Familienrufe','Family calls','家族叫声')));
     for(const x of animals){
       const b=button('',label(x),()=>sample(x,from),'','voice');
       tag(b,t('Ruf hören','Hear call','试听叫声')+' · '+label(x));
       row.append(b);
     }
     area.append(row);
     if(animals.length===3&&from.list[voice.familyFrom]&&from.list[voice.timbreFrom]){
       const f=label(from.list[voice.familyFrom]),m=label(from.list[voice.timbreFrom]);
       area.append(el('div','n-tip',t(
        'Rufmelodie von '+f+', Klangfarbe von '+m+'. Die Tonhöhe mischt beide Eltern mit leichter Variation.',
        'Melody from '+f+', timbre from '+m+'. Pitch blends both parents with a little variation.',
        '叫声旋律来自'+f+'，音色来自'+m+'。音高结合双亲的声音并有少许变化。')));
     }else if(animals.length===2){
       area.append(el('div','n-tip',t('Ein Elternteil gibt die Melodie weiter, das andere die Klangfarbe.',
         'One parent passes on the melody, the other the timbre.','一方传递旋律，另一方传递音色。')));
     }
     parent.append(area);
   }
   function results(d){
     const section=el('section','i-results'),wins=records(d),kids=book.entry(d.id).children.length;
     section.id='nurseryResults';
     const trophies=el('div','i-badges');
     const badge=s=>trophies.append(el('span','',s));
     if(wins.length)badge(t('Ziel erreicht','Finish','到达终点'));
     if(wins.some(r=>r.mode.endsWith('-pro')))badge(t('Profi bestanden','Pro cleared','专业通过'));
     if(kids)badge(t('Nachkommen','Offspring','子代')+' '+kids);
     if(d.generation>2)badge(generation(d));
     if(d.growth===1)badge(t('Zuchtreif','Adult','已成年'));
     section.append(el('strong','b-heading',t('Erfolge & Bestzeiten','Achievements & best times','成就和最佳成绩')),trophies);
     for(const r of wins){
       const row=el('div','b-trait'),mode=(r.mode.startsWith('assisted')?aid:free)+(r.mode.endsWith('-pro')?' · '+pro:'');
       row.append(el('span','',tracks[r.track]+' · '+mode),el('b','',decimal(r.seconds.toFixed(2))+' s'));
       section.append(row);
     }
     if(!wins.length)section.append(el('div','n-tip',t('Noch keine persönliche Zeit. Reite mit '+label(d)+' vom Start bis ins Ziel.',
       'No best time yet. Ride '+label(d)+' from start to finish.','暂无个人纪录。骑着'+label(d)+'从起点到终点。')));
     content.append(section);
   }
   let drawList=()=>{};
   function roster(d){
     const state=rosterState,box=el('section','i-index');
     const tools=el('div','i-sort');
     const search=el('input');
     search.id='nurserySearch';search.type='search';search.autocomplete='off';search.spellcheck=false;
     search.placeholder=t('Name oder Nummer','Name or number','名字或编号');search.value=state.query;
     tag(search,search.placeholder);
     const groups={all:()=>true,stars:x=>favorites.has(x.id),adults:x=>x.growth===1,young:x=>x.growth<1,
       f:x=>x.sex==='f',m:x=>x.sex==='m',
       rare:x=>x.rarity===1,legend:x=>x.rarity===2,pro:x=>medals(x)};
     const filter=picker('Filter',t('Filter','Filter','筛选'),[
       ['all',t('Alle','All','全部')],['stars',t('Favoriten','Favorites','收藏')],
       ...['f','m'].map(sex=>[sex,sexLabel(sex)+' · '+herd.list.filter(groups[sex]).length]),
       ['adults',t('Zuchtreif','Adults','成年')],['young',t('Junge','Young','幼崽')],
       ['rare',rarity[1]],['legend',rarity[2]],['pro',t('Mit Zeit','Timed','有成绩')]
     ],state.filter);
     const sort=picker('Sort',t('Sortierung','Sort by','排序'),[
       ['new',t('Neueste','Newest','最新')],['name',t('Name','Name','名字')],['stamina',stamina],
       ['balance',balance],['generation',t('Generation','Generation','世代')],['rarity',t('Seltenheit','Rarity','稀有度')]
     ],state.sort);
     const grid=el('div','n-roster'),nav=el('div','i-pages'),size=10;
     tools.append(filter,sort);box.append(search,tools,grid,nav);content.append(box);
     drawList=()=>{
       const query=state.query.trim().toLowerCase();
       const entries=herd.list.filter(x=>groups[state.filter](x)&&(!query||label(x).toLowerCase().includes(query)||String(x.id+1)===query.replace(/^#/,'')));
       entries.sort((a,b)=>state.sort==='name'?label(a).localeCompare(label(b)):
         state.sort==='new'?b.id-a.id:b[state.sort]-a[state.sort]||b.id-a.id);
       const pages=Math.ceil(entries.length/size);
       state.page=clamp(state.page,0,Math.max(0,pages-1));grid.replaceChildren();nav.replaceChildren();
       for(const entry of entries.slice(state.page*size,(state.page+1)*size)){
         const tile=button('Member'+entry.id,'',()=>select(entry.id),'n-card');
         const details=el('span'),prefix=favorites.has(entry.id)?'★ ':'';
         const detail=['stamina','balance','rarity'].includes(state.sort)?
           (state.sort==='rarity'?rarity[entry.rarity]:(state.sort==='stamina'?stamina:balance)+' '+entry[state.sort]):
           generation(entry)+' · '+Math.round(entry.growth*100)+'%';
         details.append(el('b','',prefix+tagged(entry)),el('span','',detail));
         tile.append(hatchling(entry),details);
         pressed(tile,entry.id===d.id);grid.append(tile);
       }
       if(!entries.length)nav.append(el('div','n-tip',t('Keine Treffer','No matches','未找到')));
       if(pages>1){
         const flip=delta=>{state.page+=delta;drawList();box.scrollIntoView?.({block:'start'})};
         const prev=button('ListPrev','‹',()=>flip(-1)),next=button('ListNext','›',()=>flip(1));
         tag(prev,t('Vorige Seite','Previous page','上一页'));tag(next,t('Nächste Seite','Next page','下一页'));
         prev.disabled=!state.page;next.disabled=state.page+1>=pages;
         nav.append(prev,el('span','',(state.page+1)+' / '+pages),next);
       }
     };
     search.oninput=()=>{state.query=search.value;state.page=0;drawList()};
     filter.onchange=()=>{state.filter=filter.value;state.page=0;drawList()};
     sort.onchange=()=>{state.sort=sort.value;state.page=0;drawList()};
     drawList();
   }
   function suggestion(first,second,validate){
     const section=el('section','i-suggest'),row=el('div','i-sort');
     const aim=picker('Aim',t('Zuchtziel','Breeding goal','繁育目标'),[
       ['even',t('Ausgewogen','Balanced','均衡')],['stamina',stamina],['balance',balance],['rare',t('Seltenheit','Rarity','稀有度')]
     ],goal);
     const advice=el('div','n-tip'),pick=button('Recommendation','',()=>{
       if(!best||!herd.compatible(Number(first.value),best.id))return;
       second.value=String(best.id);validate();
     });
     let best;
     section.append(el('strong','b-heading',t('Partnervorschlag','Suggested mate','配偶建议')),row,advice);
     row.append(aim,pick);
     function recommend(){
       const a=Number(first.value);
       let ranking=-Infinity;best=null;
       for(const entry of second.options){
         if(!entry.value)continue;
         const id=Number(entry.value),r=book.forecast(a,id);
         if(!r.valid||r.shared.length)continue;
         const value=goal==='rare'?r.rarity[2]:goal==='even'?Math.min(r.stamina.mean,r.balance.mean):r[goal].mean;
         if(value>ranking){ranking=value;best={id,r}}
       }
       pick.disabled=!best||String(best.id)===second.value;
       pick.textContent=best?tagged(herd.list[best.id])+(pick.disabled?' ✓':' →'):'–';
       const prefix=goal==='even'?t('Beide Mittelwerte erreichen mindestens','Both means reach at least','两项平均值均不低于'):
         goal==='rare'?t('Chance auf legendär','Legendary chance','传说概率'):
         t('Höchster Mittelwert','Highest mean','最高平均值');
       advice.textContent=best?prefix+' · '+decimal(goal==='rare'?Math.round(ranking*1000)/10:ranking)+(goal==='rare'?' %':'')+
         t(' · Keine gemeinsamen Vorfahren bekannt.',' · No known shared ancestors.',' · 没有已知共同祖先。'):
         t('Kein Vorschlag ohne gemeinsame Vorfahren.','No mate without shared ancestors.','没有无共同祖先的配偶。');
     }
     aim.onchange=()=>{goal=aim.value;recommend()};
     return {section,recommend};
   }
   return {watch,destroy,preview,star,results,voices,roster,suggestion};
 }
 window.IslandPlus={create};
})();
