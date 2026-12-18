import {boards} from '/forum/words.mjs?v=7';
const $=id=>document.getElementById(id);
const el=(tag,text,cls='')=>{const n=document.createElement(tag); n.textContent=text;n.className=cls;return n};
const btn=(text,handler,cls='')=>{const b=el('button',text,cls);b.onclick=handler;return b};
let live=false,page=1,busy=false,choice=null,access=false;
const dt=new Intl.DateTimeFormat('de-DE',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Berlin'});
function message(text,error=false){$('status').textContent=text;$('status').classList.toggle('error',error)}
function lock(){
  $('cards').replaceChildren();$('panel').hidden=true;$('logout').hidden=true;$('gate').hidden=false;
  $('decision').close();$('access-logout').close();clearDecision();
  $('pending').textContent='Offen';$('live').textContent='Veröffentlicht';$('pages').textContent='';
  $('device-login').hidden=true;$('access-help').hidden=!access;$('logout-fallback').hidden=true;
  $('retry').hidden=false;$('signin').hidden=false;
  $('setup').hidden=true;$('command').textContent='';$('fingerprint').textContent='';
}
async function call(action,data={}){
  const res=await fetch('/api/forum-admin',{method:'POST',headers:{'X-TTK-Review':'1','Content-Type':'application/json'},
    credentials:'same-origin',cache:'no-store',redirect:'error',body:JSON.stringify({action,...data}),signal:AbortSignal.timeout(15000)});
  if(!res.ok) {
    const err=new Error(String(res.status));
    if(res.headers.get('Content-Type')?.split(';')[0].trim()==='application/json') {
      const problem=await res.json().catch(()=>null);
      err.auth=problem?.auth;
    }
    throw err;
  }
  return res.json();
}
function handleError(e) {
  // Only an explicit device challenge may expose the D1 pairing instructions.
  const device=e.message==='401'&&e.auth==='device';
  if(device)access=false;
  if(e.auth==='access')access=true;
  lock();
  if(location.hostname.endsWith('.pages.dev')) {
    message('Vorschau · Moderation nur auf thetwokings.de verfügbar.',true);
    return;
  }
  $('device-login').hidden=!device;
  $('signin').hidden=device;
  message(device?'Dieser Browser ist noch nicht freigeschaltet oder die Sitzung ist abgelaufen.':
    e.message==='409'?'Der Beitrag wurde bereits bearbeitet oder hat Antworten. Bitte neu laden.':
    access&&e.message==='401'?'Die Access-Sitzung ist abgelaufen oder ungültig.':
    access&&e.message==='503'?'Der geschützte Zugang ist vorübergehend nicht verfügbar.':
    'Status unklar. Prüfe den Zugang und lade den aktuellen Stand vor der nächsten Aktion.',!device);
}
async function run(fn){
  if(busy)return;
  busy=true;document.querySelector('main').inert=true;
  try{await fn()}catch(e){handleError(e)}
  finally{busy=false;document.querySelector('main').inert=false}
}
$('pair').onclick=()=>run(async()=>{
  if($('gate').hidden||$('device-login').hidden||access)return;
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
function logout(){
  run(async()=>{
    // Remove private data before waiting for a network round-trip.
    lock();
    message('Abmeldung läuft …');
    try {
      const result=await call('logout');
      if(!result.ok||access!==(result.auth==='access'))throw new Error();
      if(access){
        message('Ansicht gesperrt. Abmeldung bei Cloudflare läuft …');
        location.replace('/cdn-cgi/access/logout');
      }else message('Gerätefreigabe aufgehoben.');
    }catch{
      $('logout-fallback').hidden=!access;
      message('Ansicht gesperrt. Die Abmeldung konnte nicht bestätigt werden.',true);
    }
  });
}
$('logout').onclick=()=>{if(access)$('access-logout').showModal();else logout()};
$('logout-cancel').onclick=()=>$('access-logout').close();
$('logout-confirm').onclick=logout;
function clearDecision(){
  choice=null;
  $('preview').textContent='';
  $('photo-preview').replaceChildren();
  $('photo-status').textContent='';
  $('review-check').hidden=true;
  $('photo-reviewed').checked=false;
  $('confirm').disabled=true;
}
async function showPhoto(pending,title){
  $('photo-status').textContent='Gerichtsfoto wird geladen …';
  try{
    const {jpeg}=await call('photo',{id:pending.id});
    if(choice!==pending)return;
    const image=new Image();
    image.alt='Eingereichtes Foto zu „'+title+'“';
    image.src='data:image/jpeg;base64,'+jpeg;
    await image.decode();
    if(choice!==pending)return;
    if(image.naturalWidth!==960||image.naturalHeight!==720)throw new Error();
    $('photo-preview').replaceChildren(image);
    $('photo-status').textContent='';
    if(pending.action==='approve'){
      pending.loaded=true;
      $('review-check').hidden=false;
    }
  }catch(error){
    if(choice!==pending)return;
    if(['401','403','503'].includes(error.message)||error instanceof TypeError){
      handleError(error);
      return;
    }
    $('photo-status').textContent='Foto nicht verfügbar. Bitte den aktuellen Stand neu laden.';
  }
}
function decide(action,row,label){
  clearDecision();
  choice={action,id:row.id,photo:row.photo,loaded:false};
  $('question').textContent=label+'?';
  $('warning').textContent=action==='approve'?'Dieser Beitrag wird mit dem angegebenen Nick öffentlich sichtbar.':
    'Dieser einzelne Beitrag wird endgültig gelöscht. Die Aktion kann nicht rückgängig gemacht werden.';
  if(action==='approve'&&row.category==='kitchen'&&!row.thread)
    $('warning').textContent=(row.photo?'Rezept und Foto werden':'Das Rezept wird')+' im Forum und in Emmas Küche veröffentlicht. Bitte zuerst Zutaten, Mengen und Zubereitung prüfen.';
  else if(action==='removePhoto')
    $('warning').textContent='Das Foto wird endgültig gelöscht. Rezept, Antworten und Freigabestatus bleiben erhalten.';
  else if(row.photo)
    $('warning').textContent='Rezept und Foto werden endgültig gelöscht. Die Aktion kann nicht rückgängig gemacht werden.';
  $('preview').textContent=[row.nick||'Gast',row.title,row.body].filter(Boolean).join('\n\n');
  $('confirm').className=action==='approve'?'primary':'danger';
  $('confirm').textContent=label;
  $('confirm').disabled=action==='approve'&&row.photo;
  $('decision').showModal();
  $('decision').scrollTop=0;
  if(row.photo)showPhoto(choice,row.title);
}
$('cancel').onclick=()=>$('decision').close();
$('decision').onclose=()=>{if(!$('decision').open)clearDecision()};
$('photo-reviewed').onchange=()=>{
  $('confirm').disabled=!(choice?.loaded&&$('photo-reviewed').checked);
};
$('confirm').onclick=()=>{
  if(!choice||busy||$('confirm').disabled)return;
  const {action,id,photo,loaded}=choice;
  const data={id};
  if(action==='approve'&&photo){
    if(!loaded||!$('photo-reviewed').checked)return;
    data.photoReviewed=true;
  }
  $('decision').close();
  const note={approve:'Freigegeben. ',reject:'Abgelehnt. ',remove:'Entfernt. ',removePhoto:'Foto entfernt. '};
  run(async()=>{await call(action,data);await refresh(note[action])});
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
  if(row.photo)meta.append(el('strong','Mit Gerichtsfoto'));
  const subject=row.title||row.parent||board.title[0];
  const body=el('p',row.body,'body');body.lang=row.language;body.dir='auto';
  const actions=el('div','','buttons'),out=el('blockquote','');out.hidden=true;
  n.append(meta,el('h2',(row.thread?'Antwort auf „'+subject+'“':subject)),body,out);
  if(!live && row.hint) {
    const hint=el('details','',row.hint.priority?'hint priority':'hint');
    hint.append(el('summary',row.hint.label+' · Einschätzung anzeigen'),el('p',row.hint.text));
    n.append(hint);
  }
  n.append(actions);
  if(!live){
    if(row.eligible)actions.append(btn(row.photo?'Rezept und Foto prüfen':'Freigeben',
      ()=>decide('approve',row,row.photo?'Rezept und Foto freigeben':'Freigeben'),'primary'));
    else n.append(el('p','Ursprüngliches Thema nicht verfügbar.'));
    actions.append(btn('Ablehnen',()=>decide('reject',row,'Ablehnen'),'danger'));
  }
  if(row.photo)actions.append(btn('Nur Foto entfernen',()=>decide('removePhoto',row,'Nur Foto entfernen'),'danger'));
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
  access=data.auth==='access';
  $('device-login').hidden=true;$('setup').hidden=true;
  $('fingerprint').textContent='';$('command').textContent='';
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
