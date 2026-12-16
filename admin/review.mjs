import {boards} from '/forum/words.mjs?v=1';
import {findMoldingTerms} from './molding-glossary.mjs?v=1';
const $=id=>document.getElementById(id);
const el=(tag,text,cls='')=>{const n=document.createElement(tag); n.textContent=text;n.className=cls;return n};
const btn=(text,handler,cls='')=>{const b=el('button',text,cls);b.onclick=handler;return b};
let live=false,page=1,busy=false,choice=null;
let pageActive=true,lifecycle=0,activeRequest=null,restorePending=false;
const dt=new Intl.DateTimeFormat('de-DE',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Berlin'});
function message(text,error=false){$('status').textContent=text;$('status').classList.toggle('error',error)}
function lock(){
  $('cards').replaceChildren();$('panel').hidden=true;$('logout').hidden=true;$('gate').hidden=false;
  closeDecision();
  $('setup').hidden=true;$('command').textContent='';$('fingerprint').textContent='';
}
async function call(action,data={}){
  // Standard AbortController also works where AbortSignal.timeout is missing.
  if(!pageActive)throw new Error('inactive');
  const epoch=lifecycle,controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),15000);
  activeRequest=controller;
  try{
    const res=await fetch('/api/forum-admin',{method:'POST',headers:{'X-TTK-Review':'1','Content-Type':'application/json'},
      credentials:'same-origin',cache:'no-store',redirect:'error',body:JSON.stringify({action,...data}),signal:controller.signal});
    if(!res.ok)throw new Error(String(res.status));
    const result=await res.json();
    if(!pageActive||epoch!==lifecycle)throw new Error('inactive');
    return result;
  }finally{clearTimeout(timeout);if(activeRequest===controller)activeRequest=null}
}
async function run(fn){
  if(busy||!pageActive)return;
  const epoch=lifecycle;
  busy=true;document.querySelector('main').inert=true;
  try{await fn()}catch(e){
    if(epoch!==lifecycle||!pageActive)return;
    lock();message(location.hostname.endsWith('.pages.dev')?'Vorschau · Moderation nur auf thetwokings.de verfügbar.':e.message==='401'?'Dieser Browser ist noch nicht freigeschaltet oder die Sitzung ist abgelaufen.':
      e.message==='409'?'Der Beitrag wurde bereits bearbeitet oder hat Antworten. Bitte neu laden.':
      'Status unklar. Prüfe den Zugang und lade den aktuellen Stand vor der nächsten Aktion.',e.message!=='401');
  }finally{
    busy=false;document.querySelector('main').inert=false;
    if(restorePending&&pageActive){restorePending=false;run(()=>refresh())}
  }
}
$('pair').onclick=()=>run(async()=>{
  const {fingerprint:fp}=await call('pair');
  if(!/^[a-f0-9]{64}$/.test(fp))throw new Error();
  $('fingerprint').textContent=fp;
  $('command').textContent="INSERT INTO forum_devices (fingerprint,expires_at) VALUES ('"+fp+"',unixepoch()+2592000) ON CONFLICT(fingerprint) DO UPDATE SET expires_at=excluded.expires_at;";
  $('setup').hidden=false;
});
$('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText($('command').textContent);$('copy').textContent='Kopiert'}
  catch{$('copy').textContent='Bitte Befehl manuell kopieren'}
};
$('logout').onclick=()=>run(async()=>{await call('logout');lock();message('Gerätefreigabe aufgehoben.')});
function decide(action,row,label){
  choice={action,id:row.id,label};
  $('question').textContent=label+'?';
  $('warning').textContent=action==='approve'?'Dieser Beitrag wird mit dem angegebenen Nick öffentlich sichtbar.':
    'Dieser einzelne Beitrag wird endgültig gelöscht. Die Aktion kann nicht rückgängig gemacht werden.';
  $('preview').textContent=[row.nick||'Gast',row.title,row.body].filter(Boolean).join('\n\n');
  $('confirm').className=action==='approve'?'primary':'danger';
  $('confirm').textContent=label;
  $('decision').showModal();
}
// The native close event may fire after another dialog has opened.
function clearDecision(){
  $('preview').textContent='';
  choice=null;
}
function closeDecision(){
  clearDecision();
  if($('decision').open)$('decision').close();
}
$('cancel').onclick=closeDecision;
$('decision').oncancel=clearDecision;
$('decision').onclose=()=>{if(!$('decision').open)clearDecision()};
$('confirm').onclick=()=>{
  if(!choice||busy)return;
  const {action,id}=choice;
  closeDecision();
  run(async()=>{await call(action,{id});await refresh(action==='approve'?'Freigegeben. ':action==='reject'?'Abgelehnt. ':'Entfernt. ')});
};
// Glossary results are synchronously derived from original title/body, regardless
// of post language or Translator support. Never render user text as HTML.
function moldingHelp(row){
  const found=findMoldingTerms(row.title,row.body);
  const details=el('details','','glossary');
  details.open=found.length>0;
  details.append(el('summary','Fachbegriffe · '+found.length+' Treffer (DE / EN / ZH)'),
    el('p','Lokales Wilson-Glossar · Begriffshilfe, keine vollständige Übersetzung. Original und fachlichen Kontext prüfen.','glossary-note'));
  if(!found.length){
    details.append(el('p','Keine bekannten Fachbegriffe im Originaltext gefunden.','glossary-note'));
    return details;
  }
  const list=el('ul','','glossary-list');
  for(const entry of found){
    const item=el('li','');
    for(const [lang,label] of [['de','DE'],['en','EN'],['zh-Hans','ZH']]){
      const cell=el('div','','glossary-cell'),word=el('span',entry[lang==='zh-Hans'?'zh':lang]);
      word.lang=lang;
      cell.append(el('span',label,'glossary-label'),word);
      item.append(cell);
    }
    if(entry.source==='extension'||entry.source==='wilson+extension')
      item.append(el('p','Terminologie-Ergänzung · Fachfreigabe offen','glossary-extension'));
    list.append(item);
  }
  details.append(list);
  return details;
}
function isPublic(row){return live&&Number(row.published)>0}
async function translate(button,out,row){
  // Only previously published posts, never content awaiting moderation.
  if(!isPublic(row)||!pageActive||!button.isConnected)return;
  button.disabled=true;out.hidden=false;button.setAttribute('aria-expanded','true');out.textContent='Übersetzung wird vorbereitet …';
  out.setAttribute('role','status');
  let translator;
  try{
    if(typeof globalThis.Translator?.create!=='function')throw new Error('unavailable');
    translator=await globalThis.Translator.create({sourceLanguage:row.language==='zh'?'zh-Hans':'en',targetLanguage:'de'});
    if(!pageActive||!button.isConnected||!isPublic(row))return;
    const source=[row.title,row.body].filter(Boolean).join('\n\n');
    let text=await translator.translate(source);
    if(!pageActive||!button.isConnected||!isPublic(row))return;
    // Retain PR #90 corrections for the optional, published English translation only.
    // These affect the artificial reading aid, never the submitted original.
    if(row.category==='molding'&&row.language==='en'){
      if(/\bcheck ring\b/i.test(source))text=text.replace(/\b(?:Scheck|Prüf)ring(es|s|e|en)?\b/g,'Sperrring$1');
      if(/\bscrew\b/i.test(source)&&/\b(?:NRV|non-return valve)\b/i.test(source))
        text=text.replace(/\bSchraubenposition\b/g,'Schneckenposition').replace(/\bSchraube\b/g,'Schnecke');
      if(/\bbarrel\b/i.test(source))text=text.replace(/\bLaufverschleiß/g,'Zylinderverschleiß')
        .replace(/\bLauf(s|es)?\b/g,'Zylinder$1');
      if(/barrel relining/i.test(source))text=text.replace(/\bUnterfütterung\b/g,'Neuausbuchsung');
    }
    out.replaceChildren(el('strong','Maschinelle Lesehilfe · Original maßgeblich'),el('p',text));
    button.textContent='Übersetzung ausblenden';
    button.setAttribute('aria-expanded','true');
    button.onclick=()=>{
      out.hidden=!out.hidden;
      button.setAttribute('aria-expanded',String(!out.hidden));
      button.textContent=out.hidden?'Übersetzung zeigen':'Übersetzung ausblenden';
    };
  }catch{
    if(out.isConnected)out.textContent='Browser-Übersetzung nicht verfügbar. Originaltext bleibt unverändert.';
  }finally{
    try{translator?.destroy()}catch{}
    button.disabled=false;
  }
}
function card(row){
  const n=el('article',''),meta=el('div','','meta'),board=boards[row.category];
  n.id='item-'+row.id;
  meta.append(el('strong',board.name[0]),el('span',row.language.toUpperCase()),el('b',row.nick||'Gast'),
    el('span',dt.format((row.published||row.submitted)*1000)+' Uhr'));
  const subject=row.title||row.parent||board.title[0];
  const body=el('p',row.body,'body');body.lang=row.language;body.dir='auto';
  const actions=el('div','','buttons'),out=el('blockquote','');out.hidden=true;
  const heading=el('h2',(row.thread?'Antwort auf „'+subject+'“':subject));heading.lang=row.language;heading.dir='auto';
  n.append(meta,heading,body);
  if(row.category==='molding')n.append(moldingHelp(row));
  n.append(out,actions);
  if(!live){
    if(row.eligible)actions.append(btn('Freigeben',()=>decide('approve',row,'Freigeben'),'primary'));
    else n.append(el('p','Ursprüngliches Thema nicht verfügbar.'));
    actions.append(btn('Ablehnen',()=>decide('reject',row,'Ablehnen'),'danger'));
  }
  if(row.language==='en'||row.language==='zh'){
    if(isPublic(row)){
      out.id='translation-'+row.id;
      const b=btn('Auf Deutsch (Browser)',()=>translate(b,out,row));
      b.setAttribute('aria-controls',out.id);b.setAttribute('aria-expanded','false');
      actions.append(b);
    }else{
      n.insertBefore(el('p','Privater Beitrag · keine Browser- oder Online-Übersetzung.','privacy-note'),actions);
    }
  }
  if(live||row.thread){
    const link=el('a',live?'Im Forum ↗':'Zum Thema ↗');
    const q=new URLSearchParams({lang:row.language,category:row.category,thread:row.thread||row.id});
    if(live&&row.thread)q.set('page',String(1+Math.floor(row.preceding/20)));
    link.href='/forum/?'+q+(live?'#post-'+row.id:'');link.target='_blank';link.rel='noopener noreferrer';
    actions.append(link);
  }
  if(live){
    if(row.children)actions.append(el('span','Vor dem Entfernen erst Antworten prüfen ('+row.children+').'));
    else actions.append(btn('Entfernen',()=>decide('remove',row,'Entfernen'),'danger'));
  }
  return n;
}
async function refresh(note=''){
  const data=await call('list',{live,page});
  const max=Math.max(1,Math.ceil((live?data.live:data.pending)/20));
  if(page>max){page=max;return refresh(note)}
  $('gate').hidden=true;$('panel').hidden=false;$('logout').hidden=false;
  $('pending').textContent='Offen · '+data.pending;$('live').textContent='Veröffentlicht · '+data.live;
  $('pending').setAttribute('aria-pressed',String(!live));$('live').setAttribute('aria-pressed',String(live));
  $('cards').replaceChildren(...data.items.map(card));
  if(!data.items.length){
    const box=el('section','');box.append(el('h2',live?'Noch keine Veröffentlichungen':'Keine offenen Beiträge'),
      el('p',live?'Freigegebene Beiträge erscheinen hier.':'Alle eingegangenen Beiträge sind bearbeitet.'));$('cards').append(box);
  }
  $('pager').hidden=max<=1;$('pages').textContent=page+' / '+max;$('prev').disabled=page===1;$('next').disabled=page>=max;
  message(note+'Stand '+dt.format(new Date())+' Uhr · Berlin');
}
function navigate(to,num){run(async()=>{live=to;page=num;await refresh();window.scrollTo(0,0)})}
$('live').onclick=()=>navigate(true,1);$('pending').onclick=()=>navigate(false,1);
$('next').onclick=()=>navigate(live,page+1);$('prev').onclick=()=>navigate(live,page-1);
$('retry').onclick=$('refresh').onclick=()=>run(()=>refresh());
window.addEventListener('pagehide',()=>{
  pageActive=false;lifecycle++;restorePending=false;
  activeRequest?.abort();lock();
});
window.addEventListener('pageshow',e=>{
  if(!e.persisted)return;
  pageActive=true;
  if(busy)restorePending=true;
  else run(()=>refresh());
});
run(()=>refresh());
