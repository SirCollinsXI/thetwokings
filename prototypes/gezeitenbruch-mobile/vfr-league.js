import {encode,maxSteps,replayPass} from './vfr-core.js';
export function createLeague({lang,launchRace,chron,m}){
 const $=id=>document.getElementById(id);
 const put=(id,t)=>$(id).textContent=t;
 const visible=(id,v)=>$(id).hidden=!v;
 const label=(id,t)=>$(id).setAttribute('aria-label',t);
 const sec=n=>(n/120).toFixed(2)+' s';
 const words={
  title:['VFR-Weltrangliste','VFR world rankings','VFR 世界排行榜'],
  heading:['Weltrangliste','World rankings','世界排行榜'],
  reload:['Rangliste aktualisieren','Refresh rankings','刷新排行榜'],
  close:['Schließen','Close','关闭'],
  solo:['Solo fahren','Ride solo','单人骑行'],
  mine:['Mein Geist','My ghost','我的幽灵'],
  info:['Fahrten bis 3 Minuten zählen. Dein schnellster Geist bleibt lokal, bis du ihn freigibst.','Your fastest recorded ride up to 3 minutes stays on this device unless you publish it.','本机保留 3 分钟内最快的一次骑行录像。只有你可以选择发布。'],
  share:['Fahrt veröffentlichen','Publish ride','发布成绩'],
  alias:['Spielname','Alias','昵称'],
  privacy:['Der Server prüft deine Fahrt. Der Löschschlüssel bleibt in diesem Browser. Lösche den Eintrag, bevor du die Browserdaten löschst.','The server verifies your ride. This browser stores the deletion key. Delete the entry before clearing your browser data.','服务器会核验骑行数据。删除密钥保存在本浏览器，请在清除浏览器数据前删除记录。'],
  policy:['Datenschutz','Privacy','隐私政策'],
  consent:['Ich gebe Spielname, Zeit, Zahl der sauberen Kurven und meine Eingaben als Geist für 90 Tage öffentlich frei.','I agree to share my alias, time, clean bend count and inputs as a public ghost for 90 days.','我同意将昵称、用时、完美过弯数及用于幽灵回放的操作记录公开 90 天。'],
  submit:['Jetzt veröffentlichen','Publish now','确认发布'],
  remove:['VFR-Eintrag löschen','Delete VFR entry','删除 VFR 记录'],
  question:['Deine öffentliche VFR-Zeit und den Geist löschen? Deine lokalen Zeiten und dein eigener Geist bleiben erhalten.','Delete your public VFR time and ghost? Your local records and personal ghost will stay on this device.','删除公开的 VFR 成绩和幽灵吗？本机成绩和个人幽灵会保留。'],
  cancel:['Zurück','Cancel','取消'],
  delete:['Ja, löschen','Yes, delete','确认删除'],
  load:['Lade Zeiten …','Loading times …','正在读取成绩…'],
  check:['Prüfe Fahrt …','Checking ride …','正在核验骑行数据…'],
  deleting:['Lösche Eintrag …','Deleting entry …','正在删除记录…'],
  saved:['Fahrt bestätigt.','Ride verified.','骑行成绩已核验。'],
  removed:['Eintrag gelöscht.','Entry deleted.','已删除记录。'],
  unchanged:['Deine veröffentlichte Bestzeit bleibt bestehen.','Your published best is unchanged.','已发布的最佳成绩保持不变。'],
  offline:['Rangliste offline. ↻ erneut versuchen oder lokal fahren.','Rankings offline. Retry with ↻ or ride locally.','排行榜暂不可用。点按 ↻ 重试，或在本机骑行。'],
  later:['Zu viele Anfragen. Bitte warte eine Minute.','Too many requests. Try again in a minute.','请求过多，请一分钟后重试。'],
  invalid:['Fahrt nicht bestätigt. Lokale Zeiten bleiben erhalten.','Ride could not be verified. Local times are safe.','无法核验。本机成绩已保留。'],
  stale:['Geist nicht verfügbar. Bitte mit ↻ aktualisieren.','Ghost unavailable. Refresh with ↻.','幽灵不可用，请点按 ↻ 刷新。'],
  storage:['Löschschlüssel nicht gespeichert. Die Fahrt bleibt lokal.','Cannot save the deletion key. The ride stays local.','无法保存删除密钥。成绩仅保存在本机。'],
  rank:['Dein Platz','Your rank','你的排名'],
  next:['Auf die nächste Zeit fehlen dir','Gap to next rider','距下一名还差'],
  clean:['Kurven','bends','完美过弯'],
  race:['Geist ▶','Race ▶','挑战 ▶'],
  top:['Top 5 · Gegen einen Geist fahren','Top 5 · Race a ghost','前五名 · 挑战幽灵'],
  empty:['Noch keine Zeit. Wer fährt vor?','No times yet. Set the first one!','还没有成绩。来创造首个记录吧！'],
  more:['Weitere Plätze','More places','更多排名']
 };
 const t=k=>words[k][lang==='de'?0:lang==='en'?1:2];
 const aliases=['SirCollins',...'Amber Aqua Azure Coral Copper Crimson Flint Gold Indigo Jade Lilac Mint Pearl Ruby Silver Teal'.split(' ').flatMap(c=>'Alpaca Badger Bison Cobra Comet Dino Falcon Gecko Heron Koala Lynx Manta Otter Panda Raven Tiger'.split(' ').map(a=>c+' '+a))];
 const host=$('vfrBoard'),slot='gb.vfr.run.v3';
 let archived=false,account='gb.vfr.profile.v3';
 const online=location.protocol==='https:'||['localhost','127.0.0.1','[::1]'].includes(location.hostname);
 const inputs=new Uint16Array(maxSteps);
 let bestTape=null,rider=null,ctrl=null,serial=0,busy=false;
 const name=()=>rider?.alias||t('mine');
 $('vfrBoardLink').textContent=$('vfrBoardResult').textContent=t('title');
 function profile(){
  try{
   const p=JSON.parse(localStorage.getItem(account));
   if(typeof p?.key==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(p.key))return p
  }catch{}
  return null
 }
 function localBest(){
  try{
   const tape=localStorage.getItem(slot),run=tape&&tape!==bestTape?.tape&&replayPass(tape);
   if(run&&(!bestTape||run.steps<bestTape.steps))bestTape={...run,tape}
  }catch{}
  return bestTape
 }
 function record(n,word){
  if(n<=maxSteps)inputs[n-1]=word
 }
 function finish(){
  const previous=localBest();
  if(!m.finished||m.splitTicks.length!==6||m.elapsed>maxSteps||previous?.steps<=m.elapsed)return previous;
  const tape=encode(inputs,m.elapsed);
  bestTape={steps:m.elapsed,clean:m.clean,at:m.splitTicks.slice(),tape};
  try{localStorage.setItem(slot,tape)}catch{}
  return previous
 }
 function launch(run){
  let rival=null;
  if(run){
   const path=new Float64Array(run.steps+1),line=new Float32Array(run.steps+1),tilt=new Float32Array(run.steps+1);
   const v=replayPass(run.tape,(i,z,x,a)=>{path[i]=z;line[i]=x;tilt[i]=a});
   if(!v||v.steps!==run.steps||v.clean!==run.clean)throw {status:409};
   rival={path,line,tilt,at:v.at,finish:v.steps,alias:run.alias,tape:run.tape}
  }
  host.close();launchRace(rival)
 }
 function delta(){
  const z=m.distance;
  let lo=0,hi=rider.finish;
  while(lo<hi){const i=(lo+hi)>>1;if(rider.path[i]<z)lo=i+1;else hi=i}
  return m.elapsed-lo
 }
 function note(k){put('vfrStatus',k?t(k):'')}
 function lock(value,local=false){
  busy=value;
  for(const node of host.querySelectorAll('button:not(#vfrClose),select,input'))node.disabled=value&&!(local&&['vfrSolo','vfrLocal'].includes(node.id))
 }
 async function request(method,body,ghost){
  const headers={Accept:'application/json'},p=profile();
  if(body)headers['Content-Type']='application/json';
  else if(p)headers['X-GB-Key']=p.key;
  const active=ctrl=new AbortController(),timer=setTimeout(()=>active.abort(),10000);
  try{
   const url='/api/gezeitenbruch-vfr?v='+(archived?'2':'3')+(ghost?'&ghost='+encodeURIComponent(ghost):'');
   const res=await fetch(url,{headers,method,body:body?JSON.stringify(body):undefined,signal:active.signal,mode:'same-origin',cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'origin'});
   if(!res.ok)throw {status:res.status};
   return await res.json()
  }finally{clearTimeout(timer)}
 }
 function row(r,canRace,me){
  const line=document.createElement('div');line.className='vfrRow'+(me?.id===r.id?' self':'');
  const rank=document.createElement('b'),alias=document.createElement('span'),count=document.createElement('small'),time=document.createElement('span');
  rank.textContent=r.rank+'.';alias.textContent=r.alias;count.textContent=r.clean+'/6 '+t('clean');alias.append(count);
  time.textContent=chron(r.steps);line.append(rank,alias,time);
  if(canRace&&!archived){
   const b=document.createElement('button');b.textContent=t('race');b.dataset.ghost=r.id;
   b.setAttribute('aria-label',t('race')+' '+r.alias+' '+chron(r.steps));
   b.onclick=()=>sync('ghost',r);line.append(b)
  }
  return line
 }
 function render({rows,me,next,total}){
  const valid=r=>r&&typeof r.id==='string'&&r.id&&aliases.includes(r.alias)&&Number.isSafeInteger(r.steps)&&r.steps>0&&r.steps<=21600&&Number.isSafeInteger(r.rank)&&r.rank>0&&Number.isInteger(r.clean)&&r.clean>=0&&r.clean<=6;
  if(!Array.isArray(rows)||rows.length>20||!rows.every(valid)||!Number.isSafeInteger(total)||total<rows.length||me&&!valid(me)||next&&!valid(next))throw Error();
  // The server exposes the closest faster published run. Without a
  // published result, only the visible top five have public replays.
  const limit=me?.steps||localBest()?.steps||Infinity;
  const challenger=next&&next.steps<limit?next:rows.slice(0,5).filter(r=>r.steps<limit).pop();
  visible('vfrNext',!!challenger&&!archived);
  if(challenger){
   const msg=limit===Infinity?['Geist wählen','Race a ghost','挑战幽灵']:['Nächstschnellerer Geist','Next faster ghost','下一个更快的幽灵'];
   put('vfrNext',msg[lang==='de'?0:lang==='en'?1:2]+' · '+challenger.alias+' ▶ '+chron(challenger.steps));
   $('vfrNext').onclick=()=>sync('ghost',challenger)
  }
  const top=$('vfrList'),you=$('vfrMe');top.replaceChildren();you.replaceChildren();you.hidden=!me;
  if(me){
   you.textContent=t('rank')+' '+me.rank+' / '+total+' · '+chron(me.steps);
   if(next&&next.steps<me.steps){
    const gap=document.createElement('div');gap.textContent=t('next')+' '+sec(me.steps-next.steps);you.append(gap,row(next,true,me))
   }
  }
  const head=document.createElement('h3');head.textContent=t(rows.length?'top':'empty');top.append(head);
  const more=document.createElement('details');
  rows.forEach((r,i)=>{
   if(i===5){const s=document.createElement('summary');s.textContent=t('more');more.append(s);top.append(more)}
   (i<5?top:more).append(row(r,i<5,me))
  })
 }
 function actions(){
  const run=!archived&&localBest(),p=profile();
  visible('vfrSolo',!archived);visible('vfrArchive',online);
  const title=archived?['Aktuelle Strecke','Current course','当前赛道']:['Archiv · VFR 2','Archive · VFR 2','归档 · VFR 2'];
  put('vfrArchive',title[lang==='de'?0:lang==='en'?1:2]);
  put('vfrHeading',t('heading')+(archived?' · V2':''));
  visible('vfrLocal',!!run);visible('vfrShare',online&&!!run);visible('vfrAccount',online&&!!p);
  if(run){
   put('vfrLocal',t('mine')+' ▶ '+chron(run.steps));put('vfrShareTitle',t('share')+' · '+chron(run.steps))
  }
  $('vfrShare').open=$('vfrAccount').open=$('vfrAccept').checked=false;
  $('vfrAlias').replaceChildren()
 }
 async function sync(kind='load',r){
  if(!online||busy||!host.open||archived&&['check','ghost'].includes(kind))return;
  const stamp=++serial;
  const current=()=>stamp===serial&&host.open;
  let body,status='';
  if(kind==='check'){
   const alias=$('vfrAlias').value;
   if(!bestTape||!aliases.includes(alias)||!$('vfrAccept').checked)return;
   try{
    const key=profile()?.key||crypto.randomUUID();
    localStorage.setItem(account,JSON.stringify({alias,key}));
    if(profile()?.key!==key)throw Error();
    body={alias,key,consent:true,tape:bestTape.tape};visible('vfrAccount',true)
   }catch{return note('storage')}
  }else if(kind==='deleting'){
   const p=profile();if(!p)return actions();
   body={key:p.key}
  }
  lock(true,kind==='load');note(kind==='ghost'?'load':kind);
  try{
   if(kind==='ghost'){
    const run=await request('GET',null,r.id);
    if(!current())return;
    if(!['id','steps','clean','alias'].every(k=>r[k]===run[k]))throw {status:409};
    return launch(run)
   }
   if(body){
    const remove=kind==='deleting';
    const result=await request(remove?'DELETE':'POST',body);
    if(remove?result.status!=='removed':!['saved','unchanged'].includes(result.status))throw Error();
    if(remove&&profile()?.key===body.key){try{localStorage.removeItem(account)}catch{}}
    if(!current())return;
    status=result.status;visible('vfrNext',false);actions();note(status);$('vfrList').replaceChildren();visible('vfrMe',false)
   }
   const data=await request('GET');
   if(current()){render(data);note(status)}
  }catch(e){
   if(current()){
    const k=e.status===429?'later':[404,409].includes(e.status)?'stale':[400,413,422].includes(e.status)?'invalid':'offline';
    put('vfrStatus',(status?t(status)+' ':'')+t(k))
   }
  }finally{if(current())lock(false)}
 }
 $('vfrArchive').onclick=()=>{
  if(busy)return;
  archived=!archived;account='gb.vfr.profile.v'+(archived?2:3);
  $('vfrList').replaceChildren();visible('vfrNext',false);visible('vfrMe',false);
  actions();host.scrollTop=0;sync()
 };
 function open(){
  if(host.open)return;
  archived=false;account='gb.vfr.profile.v3';
  for(const key of ['heading','solo','info','aliasLabel','privacy','policy','consent','submit','remove','question','cancel','delete'])put('vfr'+key[0].toUpperCase()+key.slice(1),t(key==='aliasLabel'?'alias':key));
  label('vfrClose',t('close'));label('vfrReload',t('reload'));
  visible('vfrReload',online);visible('vfrMe',false);$('vfrList').replaceChildren();
  visible('vfrNext',false);actions();lock(false);host.showModal();host.scrollTop=0;
  if(online)sync();else note('offline')
 }
 host.onclose=()=>{if(host.open)return;serial++;ctrl?.abort();lock(false)};
 $('vfrClose').onclick=()=>host.close();$('vfrReload').onclick=()=>sync();
 $('vfrBoardLink').onclick=$('vfrBoardResult').onclick=open;
 $('vfrSolo').onclick=()=>launch(null);$('vfrLocal').onclick=()=>{if(bestTape)launch(bestTape)};
 $('vfrShare').ontoggle=()=>{
  const select=$('vfrAlias');
  if(!$('vfrShare').open||select.length)return;
  for(const a of aliases)select.add(new Option(a,a));
  const saved=profile()?.alias;
  select.value=aliases.includes(saved)?saved:aliases[1+Math.floor(Math.random()*256)]
 };
 $('vfrForm').onsubmit=e=>{e.preventDefault();sync('check')};
 $('vfrCancel').onclick=()=>{$('vfrAccount').open=false};
 $('vfrDelete').onclick=()=>sync('deleting');
 return {record,finish,open,delta,name,localBest,launch,begin(r){rider=r},get rider(){return rider}}
}
