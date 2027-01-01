'use strict';
// iOS can classify fast taps (also on an SVG or label inside a key)
// as a zoom gesture. These controls already use pointerdown/up for play.
// Cancel only the browser gesture, never the second input or a menu click.
(()=>{
 const keys='#keyRow [data-key],#walk [data-k],#drive [data-k],#benchGas,.keys [data-action],#trip .cluster button,#steer,#power,#lookBack,#freeSteer,#freePower';
 const surfaces='#view,canvas#game,#game>canvas,.screen,.scene';
 const controls=keys+','+surfaces;
 const style=document.createElement('style');
 style.textContent=`
 button,button *{touch-action:manipulation}
 :is(#plus,#minus,#switchGear,#again,#camera,#cup,#wehr,#turnGear,#stripGear),
 :is(#plus,#minus,#switchGear,#again,#camera,#cup,#wehr,#turnGear,#stripGear) *{touch-action:none;-webkit-touch-callout:none}
 :is(${controls}),:is(${keys}) *{touch-action:none;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
 `;
 document.head.append(style);
 function protect(e){
  if(!e.cancelable||!e.target.closest)return;
  const control=e.target.closest(controls);
  if(!control||e.target.closest('dialog,input,select,a,textarea,[contenteditable]'))return;
  if(e.target.closest('button')&&!e.target.closest(keys))return;
  e.preventDefault()
 }
 if(window.PointerEvent){
  for(const name of ['touchstart','gesturestart','dblclick'])
   document.addEventListener(name,protect,{capture:true,passive:false});
 }
})();
// Memory Card v1. Share only campaign progress. Racing profiles and tapes stay separate.
window.postCard=(()=>{
 const P='WernerMuehlen02.',slot='gb.card.v1',meta='gb.trip.v1';
 let failed=false;
 const read=(key,d='')=>{try{return localStorage.getItem(key)??d}catch{failed=true;return d}};
 const write=(key,v)=>{try{localStorage.setItem(key,v);return true}catch{failed=true;return false}};
 const get=(k,d=null)=>{try{return JSON.parse(read(k))??d}catch{return d}};
 const put=(k,v)=>write(k,JSON.stringify(v)),int=(x,limit=2147483647)=>Number.isInteger(+x)&&+x>=0&&+x<=limit?+x:0;
 const token=()=>get(slot),safeKey=k=>typeof k==='string'&&/^[a-f0-9]{64}$/.test(k);
 let pending=false,alarm,status='local',retry=0;
 const tell=s=>{status=s;window.dispatchEvent(new Event('card-state'))};
 const routes=['low','high','cycle'];
 const history=()=>routes.map(r=>get('gb.tides.1.'+r,{}));
 // Film IDs 1–7 are bits 0–6. Progress grants access, never a viewing credit.
 const filmSlot='gb.films.v1';
 let sessionFilms={unlocked:1,seen:0},oldRace,restoring=false;
 function unionFilms(a,b){
  const mask=n=>Number.isInteger(n)&&n>=0&&n<=127?n:0;
  const seen=mask(a?.seen)|mask(b?.seen);
  return {unlocked:1|seen|mask(a?.unlocked)|mask(b?.unlocked),seen}
 }
 function earned(progress){
  const p=progress||{};
  return unionFilms(p.films,{unlocked:
   (p.harbor||p.routes||p.deliveries?6:0)|(p.done||p.book?.i>=3?8:0)|
   (p.done?16:0)|(p.key?32:0)|(p.rides||p.vfr01?.finish?64:0)})
 }
 function films(){
  // Avoid decoding the replay history on each visit to the gallery.
  const harbor=int(read('gb.harbor.1.routes'),7)||['0','1'].includes(read('gb.harbor.1.speedrun'));
  if(!harbor&&oldRace===undefined)oldRace=history().some(h=>Array.isArray(h?.runs)&&h.runs.length>0);
  const m=get(meta,{});
  const legacy=earned({harbor:harbor||oldRace,deliveries:int(m.deliveries),book:get(P+'bookmark'),
   done:int(read(P+'done'),1),key:int(read(P+'key'),1),rides:int(m.rides),vfr01:get(P+'vfr01')});
  return unionFilms(unionFilms(sessionFilms,get(filmSlot)),legacy)
 }
 function keepFilms(next){
  const saved=get(filmSlot);
  sessionFilms=unionFilms(unionFilms(sessionFilms,saved),next);
  if(sessionFilms.unlocked!==(saved?.unlocked??1)||sessionFilms.seen!==(saved?.seen??0))
   put(filmSlot,sessionFilms);
  return {...sessionFilms}
 }
 function film(id,seen=false){
  const current=films();
  if(!Number.isInteger(id)||id<1||id>7)return current;
  const bit=1<<(id-1);
  const next=unionFilms(current,{unlocked:bit,seen:seen===true?bit:0});
  if(next.unlocked!==current.unlocked||next.seen!==current.seen){
   keepFilms(next);mark()
  }
  return next
 }
 function snapshot(){
  const m=get(meta,{}),book=get(P+'bookmark');
  const a=history(),runs=a.flatMap(h=>Array.isArray(h.runs)?h.runs:[]);
  const marks=int(read('gb.harbor.1.routes'),7);
  const harbor=+(!!marks||!!runs.length||['0','1'].includes(read('gb.harbor.1.speedrun')));
  const totals=a.reduce((n,h)=>n+int(h.count),0),done=int(read(P+'done'),1);
  const checkpoint=get('gb.quay.1');
  const save={v:1,awards:int(read('gb.vfr.trophies.v2'),255),journey:int(read("gb.journey.1"),7),mailAward:int(read(P+'mailAward'),1),quay:checkpoint||null,harbor,routes:marks,done,key:int(read(P+'key'),1),cards:int(m.cards,7)|int(read(P+'cards'),7),
    letters:Math.max(int(m.letters,3),...runs.map(r=>int(r?.marks,3))),
    dry:+(!!int(m.dry,1)||runs.some(r=>r?.dips===0)),clean:int(m.clean,6),
    deliveries:Math.max(int(m.deliveries),totals,harbor),tours:Math.max(int(m.tours),done),rides:Math.max(int(m.rides),+!!get(P+'vfr01')),
    book:book?.revision===2?book:null,pbGate:int(read(P+'pbGate')),recordGate:get(P+'recordGate'),vfr01:get(P+'vfr01')};
  save.films=unionFilms(unionFilms(sessionFilms,get(filmSlot)),earned(save));
  return save
 }
 const saveMeta=m=>put(meta,Object.fromEntries(['cards','letters','dry','clean','deliveries','tours','rides'].map(k=>[k,m[k]])));
 function merge(row,key){
  const a=snapshot(),b=row.save;
  if(!b||b.v!==1)throw Error('version');
  for(const k of ['letters','dry','clean','deliveries','tours','rides'])a[k]=Math.max(a[k],b[k]||0);
  a.cards|=b.cards||0;saveMeta(a);
  write('gb.vfr.trophies.v2',String(a.awards|(b.awards||0)));
  write('gb.journey.1',String(a.journey|(b.journey||0)));
  if(b.harbor&&!a.harbor)write('gb.harbor.1.speedrun','0');
  if(b.routes)write('gb.harbor.1.routes',String(b.routes|a.routes));
  if(b.done)write(P+'done','1');
  if(b.mailAward)write(P+'mailAward','1');
  if(b.key)write(P+'key','1');
  write(P+'cards',String(a.cards));
  if(b.pbGate&&(!a.pbGate||b.pbGate<a.pbGate)){write(P+'pbGate',String(b.pbGate));put(P+'recordGate',b.recordGate||null)}
  if(b.vfr01&&(!a.vfr01||b.vfr01.finish<a.vfr01.finish))put(P+'vfr01',b.vfr01);
  if('quay' in b)put('gb.quay.1',b.quay);
  if('book' in b)write(P+'bookmark',b.book?JSON.stringify(b.book):'');
  // Preserve films earned on either device. Re-save a union only when this
  // device contributes extra bits. Older cards without films remain readable.
  const remote=earned(b),gallery=keepFilms(unionFilms(a.films,remote));
  const dirty=!!(a.awards & ~(b.awards||0))||!!(a.journey & ~(b.journey||0))||!!(a.mailAward&&!b.mailAward)||gallery.seen!==remote.seen||gallery.unlocked!==remote.unlocked;
  if(failed||!put(slot,{key,revision:row.revision,updated:row.updated,dirty}))throw Error('storage');
  // The new menu owns any pending write after this restore. The outgoing
  // document's pagehide must not race it with a duplicate PUT.
  restoring=true;
  location.replace('./Gezeitenbruch.html?menu=1&lang='+document.documentElement.lang.slice(0,2))
 }
 async function request(key,method='GET',body){
  const abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),9000);
  try{
   const r=await fetch('/api/gezeitenbruch-save',{method,headers:{Authorization:'Bearer '+key,...(body?{'Content-Type':'application/json'}:{})},
    signal:abort.signal,cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',keepalive:method==='PUT',body:body?JSON.stringify(body):undefined});
   if(!r.ok)throw Object.assign(Error('save'),{code:r.status});
   return await r.json()
  }finally{clearTimeout(timeout)}
 }
 function problem(e){
  tell(failed?'memory':e.code===409?'conflict':e.code===404?'missing':'offline');
  if(status==='offline'&&token()?.dirty&&retry++<3){clearTimeout(alarm);alarm=setTimeout(flush,15000*retry)}
 }
 async function flush(){
  clearTimeout(alarm);
  const c=token();if(restoring||!c||!c.dirty||pending||!safeKey(c.key))return;
  pending=true;tell('sync');
  try{
   const save=snapshot(),prev=c.inflight||null;
   // If a page closed before its response arrived, reconcile that exact write only.
   put(slot,{...c,inflight:save});
   let data;
   try{data=await request(c.key,'PUT',{revision:c.revision,save})}
   catch(e){
    if(e.code!==409)throw e;
    data=await request(c.key);
    if(JSON.stringify(data.save)!==JSON.stringify(save)){
     if(data.revision!==c.revision+1||!prev||JSON.stringify(data.save)!==JSON.stringify(prev))throw e;
     data=await request(c.key,'PUT',{revision:data.revision,save})
    }
   }
   const next=token();
   if(next?.key!==c.key||next.revision>data.revision)return;
   const dirty=JSON.stringify(snapshot())!==JSON.stringify(save);
   if(data.save?.films)keepFilms(data.save.films);
   put(slot,{key:c.key,revision:data.revision,updated:data.updated,dirty});
   retry=0;tell(dirty?'sync':'saved');if(dirty)alarm=setTimeout(flush,450)
  }catch(e){problem(e)}finally{pending=false}
 }
 function mark(kind,value,extra){
  if(kind==='quay'){
   put('gb.quay.1',value);kind=null
  }
  if(kind){
   const m=get(meta,{});
   if(kind==='deliveries'&&m.deliveries==null){
    const sum=history().reduce((n,h)=>n+int(h.count),0);m.deliveries=Math.max(0,sum-(extra?.speed?1:0))
   }
   if(kind==='deliveries'){put('gb.quay.1',null);m.letters=Math.max(m.letters||0,value);if(extra.dips===0)m.dry=1}
   if(kind==='tours')m.cards=(m.cards||0)|value;
   if(kind==='rides')m.clean=Math.max(m.clean||0,value);
   m[kind]=int(m[kind])+1;saveMeta(m)
  }
  // Remember milestones even when the next chapter replaces its checkpoint.
  keepFilms(films());
  const c=token();if(!c)return;
  put(slot,{...c,dirty:true});clearTimeout(alarm);
  if(status!=='conflict'&&status!=='missing'){tell('sync');alarm=setTimeout(flush,450)}
 }
 async function connect(key){
  if(pending)return;
  if(!key){
    if(token())return;
    const random=crypto.getRandomValues(new Uint8Array(32));
    const key=Array.from(random,n=>n.toString(16).padStart(2,'0')).join('');
    if(!put(slot,{key,revision:0,dirty:true}))return tell('memory');
    return flush()
  }
  if(!safeKey(key))return tell('invalid');
  pending=true;tell('sync');
  try{const row=await request(key);merge(row,key)}catch(e){problem(e)}finally{pending=false}
 }
 async function refresh(){
  const c=token();if(!c||pending)return;
  if(c.dirty)return flush();
  pending=true;tell('sync');
  try{
   const row=await request(c.key);
   if(token()?.key!==c.key)return;
   if(token()?.dirty){alarm=setTimeout(flush,100);return}
   if(row.revision!==c.revision){
    if(document.getElementById('postMenu')?.open)merge(row,c.key);
    else tell('conflict')
   }else tell('saved')
  }catch(e){problem(e)}finally{pending=false}
 }
 async function remove(){
  const c=token();if(!c||pending)return;
  pending=true;tell('sync');
  try{
   await request(c.key,'DELETE',{revision:c.revision||1});
   localStorage.removeItem(slot);tell('local')
  }catch(e){problem(e)}finally{pending=false}
 }
 window.addEventListener('online',()=>{retry=0;flush()});
 window.addEventListener('pagehide',flush);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()});
 if(token()){
   status=token().dirty?'sync':'last';
   if(token().dirty)alarm=setTimeout(flush,800)
 }
 return {get state(){return failed?'memory':status},snapshot,token,mark,films,film,connect,remove,refresh,flush,
  save(){mark();return flush()},local(){return write(meta,read(meta,'{}'))}}
})();

// The presentation clock never sets the physics step or advances a ghost.
window.Reise=(()=>{
 const query=new URLSearchParams(location.search);
 const read=k=>{try{return localStorage.getItem(k)}catch{return null}};
 const write=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
 const supported=v=>['de','en','zh'].includes(v)?v:null;
 const initial=supported(query.get('lang'))||supported(read('gb.language.v1'))||'de';
 let hooks=null,dialog,anchor,gamepadFrame,pressed=[],page;
 const lang=()=>hooks?.lang?.()||initial;
 const t=(de,en,zh)=>({de,en,zh})[lang()]||de;
 const speed=()=>query.get('mode')==='speed';
 const active=()=>!!dialog?.open;
 const names={
  north:['Nordsee · Fiete','North Sea · Fiete','北海 · 菲特'],
  frank:['Franken · Werner','Franconia · Werner','弗兰肯 · 维尔纳'],
  workshop:['Petes Werkstatt','Pete’s workshop','皮特的修理厂'],
  vfr:['VFR · Zum Brenner','VFR · Brenner Pass','VFR · 布伦纳山口'],
  alpen:['Die letzte Gondel','The last gondola','最后一班缆车'],
  ski:['Skiabfahrt · Training','Downhill practice','滑雪训练'],
  italia:['Italien · Paket für Fermo','Italy · Parcel for Fermo','意大利 · 费尔莫的包裹']
 };
 const label=id=>t(...names[id]);
 const trophies=()=>[
  '☕ '+t('Kaffeefahrt','Coffee ride','咖啡之旅'),
  '⚙️ '+t('Zahnradmeister','Gear master','换挡大师'),
  '🔥 '+t('Funkenflug','Flying sparks','火花四溅'),
  '🏍️ '+t('Kurvenkönig','Corner king','弯道之王'),
  '🪶 '+t('Federleicht','Featherlight','轻如鸿毛'),
  '🌧️ '+t('Regenmeister','Rain master','雨战大师'),
  '👻 '+t('Geisterjäger','Ghost hunter','幽灵猎手'),
  '👑 King of the Brenner'
 ];
 const bits={vfr:1,alpen:2,italia:4};
 function complete(id,seconds,clean=0){
  if(!bits[id]||!(seconds>0&&Number.isFinite(seconds)))return;
  const key=id==='vfr'?'gb.best.3.vfr':'gb.best.1.'+id;
  if(speed()&&(+read(key)<=0||seconds<+read(key)))write(key,String(seconds));
  write('gb.journey.1',String((Number(read('gb.journey.1'))&7)|bits[id]));
  if(id==='vfr')postCard.mark('rides',Math.max(0,Math.min(6,clean|0)));
  else postCard.mark();
 }
 function go(id,quick=false,scenic=false){
  const paths={home:'Gezeitenbruch',north:'Gezeitenbruch',frank:'Franken',workshop:'Franken',vfr:'VFR',alpen:'Alpen',ski:'Alpen',italia:'Italia'};
  if(!Object.hasOwn(paths,id))return;
  const url=new URL('./'+paths[id]+'.html',location.href);
  const p=url.searchParams;
  p.set('lang',lang());
  if(quick||id==='north')p.set('mode',quick?'speed':'story');
  if(id==='home')p.set('menu','1');
  if(id==='north')p.set('play','1');
  if(id==='frank')p.set('enter',quick?'speed':'story');
  if(id==='workshop')p.set('enter','workshop');
  if(id==='vfr'&&scenic&&!quick){
   p.set('enter','scenic');
   if(document.getElementById('adjustBike')?.checked)p.set('pit','1')
  }
  if(id==='ski')p.set('part','ski');
  postCard.flush();location.href=url.href;
 }
 // Hysteresis prevents quality oscillations. Keep the 60 Hz phase when the
 // panel is faster (90, 120, 144 Hz), even if a frame arrives a little early.
 let quality=2,previous=-1,due=0,since=0,painted=0,fps=0,stable=0;
 const period=1000/60;
 function reset(){previous=-1;stable=0}
 function frame(now){
  if(!Number.isFinite(now))return true;
  if(previous<0||now-previous>400||now<previous){
   previous=since=now;due=now+period;painted=0;return true
  }
  previous=now;
  if(now<due-1.6)return false;
  due+=Math.max(1,1+Math.floor((now-due)/period))*period;
  if(due<now+1.6)due+=period;
  painted++;
  const elapsed=now-since;
  if(elapsed>=1000){
   fps=Math.round(1000*painted/elapsed);since=now;painted=0;
   if(fps<52){quality=Math.max(0,quality-1);stable=0}
   else if(fps>=58){if(++stable>=5){quality=Math.min(2,quality+1);stable=0}}
   else stable=0;
  }
  return true
 }
 document.addEventListener('visibilitychange',reset);
 const icon={
  resume:'M7 4L20 12 7 20Z',restart:'M3 4v7h7 M3 11a9 9 0 1 1 2 7',
  speed:'M6 22V3m0 1h13l-3 5 3 5H6',levels:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16',
  home:'M2 11l10-9 10 9M5 10v11h5v-7h4v7h5V10',back:'M21 12H3m8-8-8 8 8 8',option:'M5 12h14M12 5v14'
 };
 function create(){
  const style=document.createElement('style');
  style.textContent=`
#gbPause{position:fixed;inset:0;margin:auto;box-sizing:border-box;width:min(410px,94vw);height:fit-content;max-height:calc(100dvh - 26px - env(safe-area-inset-top) - env(safe-area-inset-bottom));max-width:94vw;background:#0d2330;color:#ffefcd;border:2px solid #527580;border-radius:16px;padding:17px;font:700 15px/1.26 ui-monospace,monospace;text-align:left;overflow:auto;touch-action:pan-y;overscroll-behavior:contain;box-shadow:0 12px 48px #020e18aa;letter-spacing:normal}
#gbPause:not([open]){display:none}
#gbPause::backdrop{background:#03131eca}
#gbPause .gbHeading{color:#ffbf62;letter-spacing:.13em;font-size:12px;display:flex;justify-content:space-between}
#gbPause h2{color:#ffefcd;line-height:1.15;font:inherit;font-size:clamp(17px,4vw,21px);margin:7px 0 16px}
#gbPause .gbItems{display:grid;grid-template-columns:1fr;gap:8px}
#gbPause button{display:flex;flex-direction:row;gap:10px;justify-content:flex-start;align-items:center;text-align:left;min-width:0;width:100%;height:auto;min-height:48px;color:inherit;background:#183847;border:1px solid #426473;box-shadow:inset 0 -3px #0002;border-radius:9px;padding:9px 13px;font:inherit;white-space:normal;cursor:pointer;touch-action:manipulation;letter-spacing:normal;box-sizing:border-box;position:static;transform:none}
#gbPause button:first-child{color:#092a30;background:#7de5c6;border-color:#96ebcd;grid-column:1/-1}
#gbPause button:disabled{opacity:.52}
#gbPause button:focus-visible,#gbPause button:hover{outline:2px solid #ffc567;outline-offset:1px}
#gbPause svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex-shrink:0}
#gbPause .gbFoot{color:#acd1de;font-size:11px;margin-top:12px;line-height:1.4}
@media(max-height:500px) and (min-width:470px){
 #gbPause{width:min(580px,92vw);padding:11px 15px}
 #gbPause .gbItems{grid-template-columns:1fr 1fr;gap:5px}
 #gbPause h2{font-size:16px;margin:3px 0 8px}
 #gbPause button{font-size:13px;min-height:44px;padding:5px 10px}
 #gbPause .gbFoot{margin-top:5px}
}`;
  document.head.append(style);
  dialog=document.createElement('dialog');dialog.id='gbPause';
  dialog.setAttribute('aria-labelledby','gbTitle');
  dialog.addEventListener('cancel',e=>{e.preventDefault();back()});
  document.body.append(dialog);
 }
 function close(fn){
  if(!active())return;
  cancelAnimationFrame(gamepadFrame);dialog.close();reset();
  if(anchor?.isConnected)anchor.focus({preventScroll:true});
  fn();
 }
 const back=()=>page==='finishLevels'?close(()=>{}):page==='main'?close(hooks.resume):show('main');
 function show(next){
  page=next;dialog.replaceChildren();
  function line(parent,tag,cls,text){
   const el=document.createElement(tag);el.className=cls;el.textContent=text;parent.append(el);return el
  }
  const id=hooks.current?.()||hooks.id;
  const heading=line(dialog,'div','gbHeading',next==='main'?t('PAUSE','PAUSED','暂停'):t('LEVELWAHL','LEVELS','选择关卡'));
  line(heading,'span','',fps?fps+' FPS':'GEZEITENBRUCH');
  line(dialog,'h2','',label(id)).id='gbTitle';
  const items=line(dialog,'div','gbItems','');
  function button(key,title,fn,pic=key){
   const el=line(items,'button','','');el.id='gb-'+key;
   el.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(icon[pic]||icon.option)+'"/></svg>';
   line(el,'span','',title);if(!fn)el.disabled=true;else el.onclick=fn;
  }
  const canRace=hooks.canRace?.()!==false;
  if(page==='main'){
   button('resume',t('Weiter','Resume','继续'),back);
   button('restart',t('Neustart','Restart','重新开始'),()=>close(hooks.restart));
   const race=()=>hooks.race?close(hooks.race):go(id==='ski'?'alpen':id,true);
   button('speed',t('Speedrun','Speedrun','计时挑战'),canRace?race:null);
   button('levels',t('Levelwahl','Levels','选择关卡'),()=>show('levels'));
   button('home',t('Hauptmenü','Main menu','主菜单'),()=>go('home'));
   for(const [key,title,fn] of hooks.extra?.()||[])button(key,title,()=>close(fn));
  }else{
   button('back',t('Zurück','Back','返回'),back);
   const p=postCard.snapshot();
   const unlocked={north:true,frank:p.harbor||p.done||p.book,workshop:p.done,vfr:p.key,alpen:p.rides||p.journey,ski:p.rides||p.journey,italia:p.journey&6};
   for(const k of Object.keys(names))button(k,label(k),unlocked[k]||id===k?()=>go(k,false,k==='vfr'):null,'levels');
  }
  const speedHint=canRace?t('Speedrun startet einen neuen Lauf.','Speedrun starts a new attempt.','计时挑战将开始新一轮。'):
   t('Stell das erste Paket zu, um Speedrun freizuschalten.','Deliver your first parcel to unlock Speedrun.','完成首次投递后即可解锁计时挑战。');
  line(dialog,'div','gbFoot',page==='main'?speedHint:t('Weitere Etappen öffnest du in der Geschichte.','Continue the story to unlock stages.','继续故事即可解锁新关卡。'));
  if(!active())dialog.showModal();
  dialog.scrollTop=0;items.firstChild.focus({preventScroll:true})
 }
 function move(step){
  const list=[...dialog.querySelectorAll('button:enabled')];
  list[(list.indexOf(document.activeElement)+list.length+step)%list.length]?.focus()
 }
 let padFailed=false,oldMask=0,waiting=false;
 function controller(){
  if(!navigator.getGamepads||padFailed)return null;
  try{for(const p of navigator.getGamepads())if(p&&p.connected!==false&&(p.mapping==='standard'||(!p.mapping&&p.buttons?.length>=10)))return p}
  catch{padFailed=true}
  return null
 }
 // North Sea and Franconia share digital movement. A held button after a
 // resume, page change or dialog never becomes a second jump.
 function controls(enabled,actions){
  const device=controller();
  const down=i=>device?.buttons[i]?.pressed;
  const x=device?.axes?.[0]||0;
  let mask=+(down(14)||x<-.38)|((down(15)||x>.38)<<1)|(down(0)<<2)|(down(9)<<3)|(down(2)<<4)|(down(3)<<5);
  if(!enabled||active()){waiting=!!mask;mask=0}
  else if(!mask)waiting=false;
  if(waiting)return;
  if(mask!==oldMask){
   const edge=mask&~oldMask;oldMask=mask;
   if(edge&8){waiting=true;oldMask=0;open();return}
   actions(mask,edge)
  }
 }
 function poll(){
  if(!active())return;
  const pad=controller();
  if(pad){
   const state=[0,1,9,12,13,14,15].map(i=>!!pad.buttons[i]?.pressed);
   const edge=i=>state[i]&&pressed[i]===false;
   if(edge(0))document.activeElement?.click();else if(edge(1)||edge(2))back();
   else if(edge(3)||edge(5))move(-1);else if(edge(4)||edge(6))move(1);
   pressed=state
  }
  if(active())gamepadFrame=requestAnimationFrame(poll)
 }
 function open(){
  if(!hooks||active())return;
  anchor=document.activeElement;
  if(hooks.pause()===false)return;
  if(!dialog)create();show('main');pressed=[];gamepadFrame=requestAnimationFrame(poll)
 }
 window.addEventListener('keydown',e=>{
  if(!active())return;
  e.stopImmediatePropagation();
  if(e.code==='Escape'||e.code==='KeyP'){e.preventDefault();if(!e.repeat)back()}
  if(e.code.startsWith('Arrow')){e.preventDefault();move(['ArrowDown','ArrowRight'].includes(e.code)?1:-1)}
 },true);
 // Keep the level's own result, rematch and continuation. The same three
 // secondary destinations are available on every finish screen.
 function init(h){
  hooks=h;
  // Keep the existing ignition, departure reel and save path. Open the
  // optional setup panel only after a normal departure from Pete's.
  if(h.id==='frank'&&document.getElementById('benchGuide')&&!document.getElementById('adjustBike')){
   const option=document.createElement('label'),check=document.createElement('input');
   check.type='checkbox';check.id='adjustBike';
   option.style.cssText='display:flex;align-items:center;gap:6px;min-height:36px;font-size:13px';
   option.append(check,({de:'Fahrwerk vor der Abfahrt einstellen',en:'Adjust suspension before riding',zh:'出发前调校悬架'})[lang()]);
   document.getElementById('benchGuide').after(option)
  }
  const nav=document.getElementById('finishNav');
  if(!nav||!document.head)return;
  const style=document.createElement('style');
  style.textContent=`
#finishNav:not([hidden]){display:flex;flex-flow:row wrap;gap:6px;margin-top:8px;align-items:stretch;width:100%;box-sizing:border-box}
body #finishNav button{flex:1 1 77px;min-height:44px;min-width:0;width:auto;height:auto;position:static;font:700 clamp(12px,1.9vw,14px)/1.16 ui-monospace,monospace;white-space:normal;overflow-wrap:anywhere;letter-spacing:-.3px;box-shadow:none;padding:6px 3px;border:1px solid #47707f;background:#12313e;color:#cdf2ed;border-radius:7px;cursor:pointer;touch-action:manipulation}
body #finishNav button:focus-visible,body #finishNav button:active{color:#082232;background:#7de5c6}
#shell:not(.finished) #panel #finishNav{display:none}
#shell.finished #panel #finishNav{position:absolute;z-index:2;margin:0}
#shell.finished #panel #finishNav button{background:#102e41f5;font-size:clamp(12px,2vw,14px);padding-inline:3px;min-height:44px}
@media (orientation:portrait) and (max-width:720px){#shell.finished #panel #finishNav{top:12px;left:4%;width:92%}}
@media (orientation:landscape),(min-width:721px){#shell.finished #panel #finishNav{bottom:calc(5% + clamp(44px,9dvh,56px) + 10px);right:3.5%;width:38%;max-width:370px}}
`;
  document.head.append(style);
  const bind=(id,fn)=>{
   const b=document.createElement('button');b.id='finish-'+id;b.type='button';b.onclick=fn;nav.append(b);return b
  };
  const again=bind('speed',()=>{
   const level=hooks.current?.()||hooks.id;
   go(level==='ski'?'alpen':level==='workshop'?'frank':level,true)
  });
  const levels=bind('levels',()=>{
   if(active())return;
   anchor=levels;
   if(!dialog)create();
   show('finishLevels');pressed=[];gamepadFrame=requestAnimationFrame(poll)
  });
  const home=document.getElementById('home')||bind('home',()=>go('home'));
  function labels(){
   again.textContent=t('Speedrun','Speedrun','计时挑战');
   levels.textContent=t('Levelwahl','Levels','选择关卡');
   home.textContent=t('Hauptmenü','Main menu','主菜单')
  }
  labels();
  document.addEventListener('gb-language',labels);
  document.getElementById('lang')?.addEventListener?.('change',()=>queueMicrotask(labels));
 }
 return {init,open,go,lang,label,speed,active,complete,trophies,controls,frame,quality:()=>quality,fps:()=>fps};
})();
