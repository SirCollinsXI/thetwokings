import {boards} from '/forum/words.mjs?v=5';
const $=id=>document.getElementById(id);
const el=(tag,text,cls='')=>{const n=document.createElement(tag); n.textContent=text;n.className=cls;return n};
const btn=(text,handler,cls='')=>{const b=el('button',text,cls);b.onclick=handler;return b};
let live=false,page=1,busy=false,choice=null;
const dt=new Intl.DateTimeFormat('de-DE',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Berlin'});
function message(text,error=false){$('status').textContent=text;$('status').classList.toggle('error',error)}
function lock(){
  $('cards').replaceChildren();$('panel').hidden=true;$('logout').hidden=true;$('gate').hidden=false;
  $('decision').close();$('preview').textContent='';choice=null;
  $('setup').hidden=true;$('command').textContent='';$('fingerprint').textContent='';
}
async function call(action,data={}){
  const res=await fetch('/api/forum-admin',{method:'POST',headers:{'X-TTK-Review':'1','Content-Type':'application/json'},
    credentials:'same-origin',cache:'no-store',redirect:'error',body:JSON.stringify({action,...data}),signal:AbortSignal.timeout(15000)});
  if(!res.ok) throw new Error(String(res.status));
  return res.json();
}
async function run(fn){
  if(busy)return;
  busy=true;document.querySelector('main').inert=true;
  try{await fn()}catch(e){
    lock();message(location.hostname.endsWith('.pages.dev')?'Vorschau · Moderation nur auf thetwokings.de verfügbar.':e.message==='401'?'Dieser Browser ist noch nicht freigeschaltet oder die Sitzung ist abgelaufen.':
      e.message==='409'?'Der Beitrag wurde bereits bearbeitet oder hat Antworten. Bitte neu laden.':
      'Status unklar. Prüfe den Zugang und lade den aktuellen Stand vor der nächsten Aktion.',e.message!=='401');
  }finally{busy=false;document.querySelector('main').inert=false}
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
  if(action==='approve'&&row.category==='kitchen'&&!row.thread)
    $('warning').textContent='Das Rezept wird im Forum und in Emmas Küche veröffentlicht. Bitte zuerst Zutaten, Mengen und Zubereitung prüfen.';
  $('preview').textContent=[row.nick||'Gast',row.title,row.body].filter(Boolean).join('\n\n');
  $('confirm').className=action==='approve'?'primary':'danger';
  $('confirm').textContent=label;
  $('decision').showModal();
}
$('cancel').onclick=()=>$('decision').close();
$('decision').onclose=()=>{$('preview').textContent='';choice=null};
$('confirm').onclick=()=>{
  if(!choice||busy)return;
  const {action,id}=choice;
  $('decision').close();
  run(async()=>{await call(action,{id});await refresh(action==='approve'?'Freigegeben. ':action==='reject'?'Abgelehnt. ':'Entfernt. ')});
};
async function translate(button,out,row,body){
  button.disabled=true;out.hidden=false;out.textContent='Übersetzung wird vorbereitet …';
  let translator;
  try{
    translator=await Translator.create({sourceLanguage:row.language==='zh'?'zh-Hans':'en',targetLanguage:'de'});
    const source=[row.title,row.body].filter(Boolean).join('\n\n');
    let text=await translator.translate(source);
    if(row.category==='molding' && row.language==='en'){
      // Correct unambiguous literal mistranslations only when the original term occurs.
      if(/\bcheck ring\b/i.test(source)) text=text.replace(/\b(?:Scheck|Prüf)ring(es|s|e|en)?\b/g,'Sperrring$1');
      if(/\bscrew\b/i.test(source)&&/\b(?:NRV|non-return valve)\b/i.test(source))
        text=text.replace(/\bSchraubenposition\b/g,'Schneckenposition').replace(/\bSchraube\b/g,'Schnecke');
      if(/\bbarrel\b/i.test(source))text=text.replace(/\bLaufverschleiß/g,'Zylinderverschleiß')
        .replace(/\bLauf(s|es)?\b/g,'Zylinder$1');
      if(/barrel relining/i.test(source))text=text.replace(/\bUnterfütterung\b/g,'Neuausbuchsung');
    }
    out.replaceChildren(el('strong','Maschinelle Lesehilfe · Original maßgeblich'),el('p',text));
    if(row.category==='molding' && row.language==='en'){
      const terms=[['non-return valve','Rückstromsperre'],['check ring','Sperrring'],['screw','Schnecke'],
        ['barrel','Plastifizierzylinder'],['relining','Ausbuchsen'],['melt cushion','Restmassepolster'],
        ['holding pressure','Nachdruck'],['hot runner','Heißkanal'],['manifold','Verteiler']];
      const found=terms.filter(([en])=>source.toLowerCase().includes(en));
      if(found.length)out.append(el('hr',''),el('strong','Fachbegriffe'),el('p',found.map(pair=>pair.join(' → ')).join('\n')));
    }
    button.textContent='Übersetzung ausblenden';
    button.onclick=()=>{out.hidden=!out.hidden;button.textContent=out.hidden?'Übersetzung zeigen':'Übersetzung ausblenden'};
  }catch{
    out.textContent='Lokale Übersetzung hier nicht verfügbar. Markiere den Text und nutze bei Bedarf „Übersetzen“ auf deinem Gerät.';
    const range=document.createRange();range.selectNodeContents(body);getSelection()?.removeAllRanges();getSelection()?.addRange(range);
  }finally{translator?.destroy();button.disabled=false}
}
function card(row){
  const n=el('article',''),meta=el('div','','meta'),board=boards[row.category];
  n.id='item-'+row.id;
  meta.append(el('strong',board.name[0]),el('span',row.language.toUpperCase()),el('b',row.nick||'Gast'),
    el('span',dt.format((row.published||row.submitted)*1000)+' Uhr'));
  const subject=row.title||row.parent||board.title[0];
  const body=el('p',row.body,'body');body.lang=row.language;body.dir='auto';
  const actions=el('div','','buttons'),out=el('blockquote','');out.hidden=true;
  n.append(meta,el('h2',(row.thread?'Antwort auf „'+subject+'“':subject)),body,out,actions);
  if(!live){
    if(row.eligible)actions.append(btn('Freigeben',()=>decide('approve',row,'Freigeben'),'primary'));
    else n.append(el('p','Ursprüngliches Thema nicht verfügbar.'));
    actions.append(btn('Ablehnen',()=>decide('reject',row,'Ablehnen'),'danger'));
  }
  if(row.language!=='de'){
    const b=btn('Auf Deutsch',()=>translate(b,out,row,body));actions.append(b);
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
window.addEventListener('pagehide',lock);
window.addEventListener('pageshow',e=>{if(e.persisted)run(()=>refresh())});
run(()=>refresh());
