// The dashboard works exclusively with anonymous counters and four fixed goals.
// It never reads a submission or changes a publication rule.
const el=(tag,text='',cls='')=>{
  const node=document.createElement(tag);
  node.textContent=text;
  if(cls)node.className=cls;
  return node;
};
const date=new Intl.DateTimeFormat('de-DE',{dateStyle:'medium',timeZone:'UTC'});
const number=new Intl.NumberFormat('de-DE');
const n=value=>value==null?'–':number.format(value);
const compared=row=>row.safeApproved+row.safeRejected+row.cautiousApproved+row.cautiousRejected;
const stages={plan:'Plan',do:'Do',check:'Check',act:'Act'};
const actions={plan:'Plan festlegen',do:'Test durchgeführt',check:'Ergebnis geprüft',act:'Zyklus abschließen'};
const goals={
  safety:['Risiken früher erkennen',
    'Teste kritische Grenzfälle mit erfundenen Beispielen.',
    'Welche Risiken hat die KI übersehen? Vergleiche die abgelehnten Fälle mit unauffälligem KI-Urteil.',
    'Ergänze die betroffenen Prüfregeln und nimm Grenzfälle in die Tests auf.'],
  caution:['Unnötige Warnungen reduzieren',
    'Prüfe harmlose Beispiele, bei denen die KI zur Vorsicht rät.',
    'Vergleiche die Warnungen mit den Freigaben. War der Hinweis trotzdem hilfreich?',
    'Präzisiere unklare Hinweise und behalte begründete Warnungen bei.'],
  coverage:['Mehr Fälle vergleichen',
    'Teste typische Fragen auf Deutsch, Englisch und Chinesisch mit erfundenen Texten.',
    'Welche Sprachen und Themen fehlen in der Stichprobe? Prüfe die Zahl der Vergleiche.',
    'Ergänze fehlende Testfälle. Prüfe neue Formulierungen vor dem Einsatz auf private Angaben.'],
  reliability:['Prüfausfälle verringern',
    'Teste die KI-Verbindung mit erfundenen Texten und prüfe das Antwortformat.',
    'Vergleiche die Ausfälle mit den erfolgreich bewerteten Fällen. Prüfe fehlerhafte Modellantworten.',
    'Behebe die Ursache und wiederhole den Test, bevor du den Betrieb ausweitest.']
};

function overview(data){
  const sum=fn=>data.boards.reduce((a,b)=>a+fn(b),0);
  const section=el('section','','pd-overview');
  const head=el('div','','bar');
  head.append(el('h2','Moderationsdashboard'),el('span',data.available?
    date.formatRange(data.since*1000,data.now*1000)+' · UTC':'Aktueller Bestand','pd-date'));
  const tiles=el('dl','','pd-tiles');
  for(const [label,fn,known] of [
    ['Aktuell offen',b=>b.pending,true],['Eingänge',b=>b.arrivals],
    ['Entschieden',b=>b.approved+b.rejected],['KI-Vergleiche',compared]
  ]){
    const cell=el('div');
    cell.append(el('dt',label),el('dd',n(known||data.available?sum(fn):null)));
    tiles.append(cell);
  }
  section.append(head,tiles);
  if(!data.available){
    section.append(el('p','Die Statistik ist noch nicht eingerichtet. Die offenen Beiträge siehst du bereits je Bereich.','pd-note'));
    return section;
  }
  const meters=el('div','','pd-meters');
  for(const [key,text] of [['safe','Ohne KI-Einwand'],['cautious','Mit KI-Hinweis']]){
    const approved=sum(b=>b[key+'Approved']);
    const total=approved+sum(b=>b[key+'Rejected']);
    if(!total)continue;
    const label=el('label',text+' · '),meter=el('meter');
    meter.max=total;meter.value=approved;
    label.append(el('strong',n(approved)+' von '+n(total)),' freigegeben',meter);
    meters.append(label);
  }
  if(meters.childElementCount)section.append(meters);
  const risky=sum(b=>b.safeRejected);
  const note=el('p','','pd-note'+(risky?' pd-warning':''));
  if(risky){
    note.append(el('strong',n(risky)+(risky===1?' Abweichung':' Abweichungen')),
      ' · Die KI sah keinen Anlass zur Sorge. Das Team lehnte ab. Prüfe zuerst die markierten Bereiche.');
  }else if(!sum(compared)){
    note.textContent='Noch keine Vergleichsfälle. Dafür braucht ein Beitrag eine KI-Einschätzung im Paralleltest und eine Entscheidung des Teams.';
  }else if(!sum(b=>b.safeApproved)){
    note.textContent='Bislang hat die KI in allen Vergleichsfällen zu besonderer Vorsicht geraten.';
  }else{
    note.textContent='Bisher hat das Team alle als unauffällig eingestuften Beiträge im Vergleich freigegeben.';
  }
  section.append(note);
  return section;
}

function matrix(row){
  const box=el('div');
  box.append(el('h3','Entscheidungen des Teams'),el('p',n(row.approved)+' freigegeben · '+n(row.rejected)+' abgelehnt'));
  const table=el('table');
  table.append(el('caption','Davon mit KI-Einschätzung im Paralleltest'));
  const head=table.createTHead().insertRow();
  for(const name of ['KI-Hinweis','Freigegeben','Abgelehnt']){
    const th=el('th',name);th.scope='col';head.append(th);
  }
  const body=table.createTBody();
  for(const [label,a,b,alert] of [
    ['Unauffällig',row.safeApproved,row.safeRejected,true],
    ['Vorsicht',row.cautiousApproved,row.cautiousRejected,false]
  ]){
    const line=body.insertRow(),th=el('th',label);
    th.scope='row';
    line.append(th,el('td',n(a)),el('td',n(b),alert&&b?'pd-risk':''));
  }
  box.append(table,el('p','„Vorsicht“ umfasst Rückfragen und Warnungen. Auch bei einer Freigabe kann ein Hinweis sinnvoll sein.','pd-small'),
    el('p','KI-Ausfälle bei der Entscheidung · '+n(row.failed),'pd-small'));
  return box;
}

function improvement(row,change){
  const {step,revision,goal,updated}=row.cycle;
  const panel=el('div','','pd-cycle'),steps=el('ol');
  const index=Object.keys(stages).indexOf(step);
  const title=el('div','','bar');
  title.append(el('h3','PDCA'),el('span','Schritt '+(index+1)+' von 4','pd-small'));
  for(const [key,name] of Object.entries(stages)){
    const item=el('li',name);
    if(step===key)item.setAttribute('aria-current','step');
    steps.append(item);
  }
  panel.append(title,steps);
  const next=el('button',actions[step],'primary');
  next.type='button';
  const payload={category:row.category,revision};
  if(step==='plan'){
    const select=el('select'),label=el('label','Ziel für diesen Bereich');
    const recommended=row.safeRejected?'safety':row.failed?'reliability':row.cautiousApproved?'caution':'coverage';
    select.append(new Option('Ziel auswählen',''));
    for(const [key,[text]] of Object.entries(goals))select.append(new Option(text,key));
    label.append(select);
    panel.append(label,el('p','Vorschlag · '+goals[recommended][0],'pd-small'));
    next.disabled=true;
    select.onchange=()=>{payload.goal=select.value;next.disabled=!Object.hasOwn(goals,select.value)};
  }else{
    panel.append(el('strong',goals[goal][0]),el('p',goals[goal][index]));
  }
  next.onclick=()=>change(payload);
  panel.append(next,el('p','Speichert nur den Arbeitsstand. Regeln und Beiträge bleiben unverändert.','pd-small'));
  if(updated)panel.append(el('p','Zuletzt geändert am '+date.format(updated*1000)+' (UTC)','pd-small'));
  return panel;
}

export function renderDashboard(data,boards,expanded,change){
  const out=document.createDocumentFragment(),list=el('section','','pd-boards');
  out.append(overview(data),list);
  const title=el('div','','bar');
  title.append(el('h2','Forenbereiche'));
  if(data.available)title.append(el('span','Zum Vergleichen und Planen aufklappen','pd-small'));
  list.append(title);
  const labels=['Bereich','Offen','Eingänge','Vergleiche','PDCA'];
  const header=el('div','','pd-row pd-head');
  header.setAttribute('aria-hidden','true');
  header.append(...labels.map(x=>el('span',x)));
  list.append(header);
  for(const b of data.boards){
    const line=el(data.available?'summary':'div','','pd-row');
    const name=el('span',boards[b.category].name[0],'pd-name');
    if(b.safeRejected)name.append(el('small','Prüfen · '+n(b.safeRejected),'pd-risk'));
    line.append(name);
    [b.pending,b.arrivals,data.available?compared(b):null].forEach((value,i)=>{
      const cell=el('span',n(value),'pd-value');
      cell.prepend(el('span',labels[i+1]+' '));
      line.append(cell);
    });
    line.append(el('span',data.available?stages[b.cycle.step]:'–','pd-stage'));
    if(!data.available){list.append(line);continue;}
    const block=el('details'),detail=el('div','','pd-detail');
    block.name='pdca-category';
    block.dataset.board=b.category;
    block.open=expanded===b.category;
    detail.append(matrix(b),improvement(b,change));
    block.append(line,detail);list.append(block);
  }
  if(data.available){
    const foot=el('footer');
    const mode=({'shadow-v1':'Paralleltest','auto-v1':'Kurzantworten'})[data.offer]||'aus';
    foot.append(el('p','Offen zeigt die aktuelle Warteschlange. Die übrigen Werte zählen ab Messbeginn über höchstens '+data.days+' Kalendertage (UTC). Das Team kann auch ältere Eingänge im Admin Center bearbeiten.'),
      el('p','KI-Angebot im Formular · '+mode+' / Hinweise in der Warteschlange · '+(data.hints?'ein':'aus')+'. Die Einstellungen bestätigen keinen erfolgreichen KI-Lauf.'));
    if(data.tested) foot.append(el('p','Modelltest mit drei erfundenen Beispielen bestanden am '+
      new Date(data.tested*1000).toLocaleString('de-DE',{timeZone:'Europe/Berlin'})+' Uhr (Berlin).'));
    out.append(foot);
  }
  return out;
}
