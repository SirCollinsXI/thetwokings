import {LANGS,words,tr,name,checkWord,shuffled,cases} from './data.mjs';
const $=id=>document.getElementById(id);
const query=new URLSearchParams(location.search);
let lang=LANGS.includes(query.get('lang'))?query.get('lang'):'de';
let mode=['diagnosis','inspect','vocabulary'].includes(query.get('mode'))?query.get('mode'):'diagnosis';
let index=0,selected=null,solved=false,inspected=false,prepared=false,attempts=0,completed=0,quizAttempts=0,quizScore=0,quizIndex=0,quizDone=false,exploded=false,closed=false,model=null,renderState='loading';
let order=shuffled(cases[0].actions),quiz=shuffled(Object.keys(words));
const copy={
 workshop:'PC-Werkstatt|PC workshop|电脑工坊',wilson:'Wilsons Lernecke|Wilson’s learning corner|Wilson 学习角',headline:'Verstehe deinen PC.|Understand your PC.|了解你的电脑。',subtitle:'Untersuche Bauprinzipien in einem interaktiven 3D-Referenzmodell. Löse Diagnosefälle und trainiere Fachvokabeln.|Explore hardware principles in an interactive 3D reference model. Solve diagnostic cases and train technical vocabulary.|在互动 3D 参考模型中了解硬件原理，解决诊断案例，练习专业词汇。',version:'V2 · Entwicklungsprototyp|V2 · development prototype|V2 · 开发原型',langLabel:'Sprache|Language|语言',diagnosis:'01 Diagnose|01 Diagnostics|01 故障诊断',inspect:'02 Erkundung|02 Explore|02 自由探索',vocabulary:'03 Fachvokabeln|03 Technical vocabulary|03 专业词汇',viewerTitle:'Referenz-Werkbank|Reference workbench|参考工作台',qualityLabel:'Grafik|Graphics|画质',qAuto:'Auto|Auto|自动',qHigh:'Hoch|High|高',qLow:'Sparsam|Economy|节能',resetView:'Ansicht|Reset view|重置视角',focus:'Bauteil fokussieren|Focus component|聚焦部件',explode:'Explosionsansicht|Exploded view|爆炸视图',panel:'Seitenwand|Side panel|侧板',gesture:'Drehen: ziehen · Zoom: Mausrad oder zwei Finger · Bauteil: antippen|Rotate: drag · Zoom: wheel or pinch · Select: tap|旋转：拖动 · 缩放：滚轮或双指 · 选择：点击',modelNote:'Generisches ATX-Modell, keine Hersteller-CAD-Daten. Keine reale Messung.|Generic ATX model, not manufacturer CAD. No actual measurements.|通用 ATX 模型，非制造商 CAD。没有真实测量。',partsTitle:'Bauteile entdecken|Explore components|探索部件',disclaimer:'Simulation mit vereinfachten Funktionsmodellen. Vor realer Hardwarearbeit Herstelleranleitung, Netztrennung und ESD-Schutz beachten. Das Netzteil niemals öffnen.|Simulation with simplified functional models. For real work follow manufacturer instructions, disconnect mains and use ESD precautions. Never open a power supply.|模拟使用简化功能模型。实际操作请遵守制造商手册，断开电源并做好防静电。切勿拆开电源。',legacy:'Bisherige GPU-Mission|Previous GPU mission|旧版显卡任务'};
const t=s=>tr(s,lang);
const button=(s,fn,attrs={})=>{const b=document.createElement('button');b.type='button';b.textContent=t(s);for(const [k,v] of Object.entries(attrs))b.setAttribute(k,v);b.addEventListener('click',fn);return b};
function saveURL(){const u=new URL(location.href);u.searchParams.set('lang',lang);u.searchParams.set('mode',mode);history.replaceState(null,'',u)}
function status(s){$('feedback').textContent=t(s)}
function labels(){
 document.documentElement.lang=lang==='zh'?'zh-Hans':lang;$('lang').value=lang;
 for(const [id,s] of Object.entries(copy))$(id).textContent=t(s);
 for(const [id,s] of Object.entries({left:'Links drehen|Rotate left|向左旋转',right:'Rechts drehen|Rotate right|向右旋转',zoomIn:'Vergrößern|Zoom in|放大',zoomOut:'Verkleinern|Zoom out|缩小',model:'Drehbares PC-Modell|Rotatable PC model|可旋转电脑模型',modeGroup:'Lernmodus|Learning mode|学习模式'}))$(id).setAttribute('aria-label',t(s));
 for(const [id,path] of [['home','../index.html'],['workshop','../werkstatt.html'],['wilson','../wilson.html'],['legacy','../jarvis-labor.html']]){const u=new URL(path,location.href);u.searchParams.set('lang',lang);$(id).href=u.href}
 $('renderState').hidden=renderState==='ready';$('renderState').textContent=t(renderState==='loading'?'3D wird geladen …|Loading 3D …|正在加载 3D…':'3D nicht verfügbar. Aufgaben und Bauteilliste bleiben nutzbar.|3D unavailable. Tasks and component list remain usable.|3D 不可用，任务与部件列表仍可使用。');
 for(const id of ['left','right','zoomIn','zoomOut','resetView','focus','explode','panel','quality'])$(id).disabled=renderState!=='ready';
}
function paintParts(){
 $('parts').replaceChildren();const hiddenNames=mode==='vocabulary';
 Object.keys(words).forEach((id,i)=>{const label=hiddenNames?String(i+1):name(id,lang);const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.part=id;b.setAttribute('aria-pressed',String(selected===id));b.onclick=()=>select(id);$('parts').append(b)});
 $('wordLabels').replaceChildren();$('wordLabels').hidden=mode==='vocabulary'&&!quizDone;
 if(!selected){$('partName').textContent=t('Wähle ein Bauteil|Select a component|选择部件');$('partDesc').textContent='';return}
 if(mode==='vocabulary'&&!quizDone){$('partName').textContent=t('Gesuchtes Bauteil|Target component|目标部件');$('partDesc').textContent=t('Begriff aus dem markierten Modell ableiten.|Identify the highlighted component.|根据高亮部件识别词汇。');return}
 $('partName').textContent=name(selected,lang);$('partDesc').textContent=t(words[selected][5]);
 for(const [s,l] of [[words[selected][0]+' · '+words[selected][1],'de'],[words[selected][2],'en'],[words[selected][3]+' · '+words[selected][4],'zh-Hans']]){const el=document.createElement('span');el.textContent=s;el.lang=l;$('wordLabels').append(el)}
}
function select(id){
 if(!Object.hasOwn(words,id))return;
 if(mode==='vocabulary'&&!quizDone)return;
 selected=id;model?.select(id);paintParts();
 if(mode==='diagnosis'&&!solved&&id===cases[index].target&&!inspected){inspected=true;paintTask();status('Bauteil untersucht. Wähle den nächsten sinnvollen Schritt.|Component inspected. Choose the next sensible action.|已检查部件。请选择合理的下一步。')}
}
function setMode(m){
 mode=m;exploded=false;closed=false;$('explode').setAttribute('aria-pressed','false');$('panel').setAttribute('aria-pressed','false');model?.setExploded(false);model?.setPanel(false);selected=null;
 if(m==='vocabulary'){selected=quiz[quizIndex];model?.setScenario('inspect',true);model?.select(selected);model?.focus(selected)}
 else if(m==='diagnosis'){model?.setScenario(cases[index].id,solved);model?.reset();model?.select(null)}
 else{model?.setScenario('inspect',true);model?.reset();model?.select(null)}
 saveURL();paint();
}
function resetCase(){solved=false;inspected=false;prepared=false;selected=null;order=shuffled(cases[index].actions);model?.setExploded(false);exploded=false;$('explode').setAttribute('aria-pressed','false');model?.setScenario(cases[index].id,false);model?.select(null);model?.reset();paint()}
function nextCase(){index++;if(index>=cases.length){index=0;attempts=0;completed=0}resetCase()}
function paintTask(){
 $('taskControls').replaceChildren();$('feedback').textContent='';const controls=$('taskControls');
 if(mode==='inspect'){
  $('taskKicker').textContent=t('FREIE ERKUNDUNG|FREE EXPLORATION|自由探索');$('taskTitle').textContent=t('Dein PC von innen.|Inside your PC.|认识电脑内部。');$('taskText').textContent=t('Wähle ein Bauteil im Modell oder in der Liste. Nutze Fokus und Explosionsansicht, um die Anordnung zu verstehen.|Select a component in the model or list. Use focus and exploded view to understand its location.|在模型或列表中选择部件，使用聚焦和爆炸视图了解位置。');$('score').textContent='';return;
 }
 if(mode==='diagnosis'){
  const c=cases[index];$('taskKicker').textContent='MISSION '+String(index+1).padStart(2,'0')+' / '+String(cases.length).padStart(2,'0');
  $('taskTitle').textContent=t(c.title);$('taskText').textContent=t(c.symptom);$('score').textContent=t('Gelöst|Solved|已解决')+': '+completed+' / '+cases.length+' · '+t('Versuche|Attempts|尝试')+': '+attempts;
  if(solved){status(c.explain);controls.append(button(index===cases.length-1?'Neue Runde starten|Start a new round|开始新一轮':'Nächster Fall|Next case|下一个案例',nextCase,{id:'nextCase'}));return}
  if(!inspected){const b=button('Gesuchtes Bauteil anzeigen|Show target component|显示目标部件',()=>{select(c.target);model?.focus(c.target)},{id:'showTarget'});controls.append(b);return}
  if(c.id!=='video'&&!prepared){controls.append(button('Sicher vorbereiten: herunterfahren, Netz trennen, ESD beachten|Prepare safely: shut down, disconnect mains, use ESD precautions|安全准备：关机、断电、防静电',()=>{prepared=true;paintTask();status('Sicherheitsvorbereitung simuliert.|Safety preparation simulated.|已模拟安全准备。')},{id:'prepare'}));return}
  for(const [id,label] of order){controls.append(button(label,()=>{attempts++;if(id===c.correct){solved=true;completed++;model?.setScenario(c.id,true);paintTask()}else{$('score').textContent=t('Gelöst|Solved|已解决')+': '+completed+' / '+cases.length+' · '+t('Versuche|Attempts|尝试')+': '+attempts;status('Noch nicht richtig. Prüfe Symptom, Bauteil und Sicherheit erneut.|Not quite right. Recheck the symptom, component and safety.|不正确。请重新检查现象、部件和安全措施。')}},{'data-action':id}));}
  return;
 }
 const id=quiz[quizIndex],w=words[id];
 $('taskKicker').textContent=t('WILSON · FACHVOKABELN|WILSON · TECHNICAL VOCABULARY|WILSON · 专业词汇')+' '+(quizIndex+1)+' / '+quiz.length;
 $('taskTitle').textContent=t('Wie heißt dieses Bauteil auf Deutsch?|What is this component called in German?|这个部件的德语名称是什么？');
 $('taskText').textContent=t('Gib Artikel und Singular sowie Artikel und Plural ein. Hinweis:|Enter the article and singular, then article and plural. Hint:|输入冠词和单数，再输入冠词和复数。提示：')+' '+w[2]+' · '+w[3];
 $('score').textContent=t('Richtig ohne Wiederholung|Correct first time|首次答对')+': '+quizScore+' / '+quiz.length;
 if(quizDone){status(w[0]+' · '+w[1]);controls.append(button('Nächstes Wort|Next word|下一个词',()=>{quizIndex=(quizIndex+1)%quiz.length;if(!quizIndex){quiz=shuffled(Object.keys(words));quizScore=0}quizDone=false;quizAttempts=0;selected=quiz[quizIndex];model?.select(selected);model?.focus(selected);paint()},{id:'nextWord'}));return}
 const form=document.createElement('form');form.id='wordForm';form.style.display='grid';form.style.gap='8px';
 for(const [key,label] of [['singular','Artikel + Singular|Article + singular|冠词 + 单数'],['plural','Artikel + Plural|Article + plural|冠词 + 复数']]){const l=document.createElement('label');l.textContent=t(label);const input=document.createElement('input');input.id=key;input.required=true;input.autocomplete='off';input.spellcheck=false;input.lang='de';l.append(input);form.append(l)}
 const submit=document.createElement('button');submit.type='submit';submit.textContent=t('Prüfen|Check|检查');form.append(submit);
 form.onsubmit=e=>{e.preventDefault();const correct=checkWord(id,$('singular').value,$('plural').value);if(correct){if(quizAttempts===0)quizScore++;quizDone=true;paint()}else{quizAttempts++;status('Noch nicht ganz richtig. Achte auf Artikel und Plural.|Not quite right. Check the articles and plural.|还不完全正确。请检查冠词与复数。')}};
 controls.append(form,button('Lösung anzeigen|Reveal answer|显示答案',()=>{quizDone=true;paint()},{id:'reveal'}));
}
function paint(){labels();for(const id of ['diagnosis','inspect','vocabulary'])$(id).setAttribute('aria-pressed',String(id===mode));paintParts();paintTask()}
$('lang').onchange=e=>{lang=e.target.value;saveURL();paint()};
for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>setMode(b.dataset.mode);
$('left').onclick=()=>model?.orbit(-.28);$('right').onclick=()=>model?.orbit(.28);$('zoomIn').onclick=()=>model?.zoom(.8);$('zoomOut').onclick=()=>model?.zoom(1.25);$('resetView').onclick=()=>model?.reset();$('focus').onclick=()=>model?.focus(selected||'case');
$('explode').onclick=()=>{exploded=!exploded;$('explode').setAttribute('aria-pressed',String(exploded));if(exploded){closed=false;$('panel').setAttribute('aria-pressed','false');model?.setPanel(false)}model?.setExploded(exploded)};
$('panel').onclick=()=>{if(exploded){exploded=false;$('explode').setAttribute('aria-pressed','false');model?.setExploded(false)}closed=!closed;$('panel').setAttribute('aria-pressed',String(closed));model?.setPanel(closed)};
$('quality').onchange=e=>model?.quality(e.target.value);
$('model').addEventListener('webglcontextlost',()=>{renderState='failed';document.documentElement.dataset.renderer='failed';labels()});
if(mode==='vocabulary')selected=quiz[quizIndex];paint();
try{const {createWorkbench}=await import('./workbench.mjs');model=createWorkbench($('model'),select);renderState='ready';document.documentElement.dataset.renderer='webgl';
 if(mode==='diagnosis'){model.setScenario(cases[index].id,solved);model.select(selected)}else{model.setScenario('inspect',true);model.select(selected);if(mode==='vocabulary')model.focus(selected)}
 labels();
}catch(e){console.warn('JARVIS WebGL fallback',e);renderState='failed';document.documentElement.dataset.renderer='failed';labels()}
