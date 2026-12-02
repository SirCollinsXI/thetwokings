/* TheTwoKings · Local PC advisor. No network, persistence or model calls. */
(function(){
'use strict';
const choices={goal:['analyze','upgrade','gaming','new'],usage:['unknown','gaming','ai','creative','office','mixed'],symptom:['unknown','none','fps','ram','disk'],resolution:['unknown','1080p','1440p','4k','other']};
const strings=['cpu','gpu','board','storage','psu','caseModel'];
const numbers={budget:[0,100000],ram:[1,4096],ramSpeed:[1,20000],gpuLoad:[0,100],ramLoad:[0,100]};
function profile(raw){
 const out={schemaVersion:1};
 for(const [key,allowed] of Object.entries(choices))out[key]=allowed.includes(raw[key])?raw[key]:allowed[0];
 for(const key of strings){const value=typeof raw[key]==='string'?raw[key].trim().slice(0,160):'';if(value)out[key]=value;}
 for(const [key,[min,max]] of Object.entries(numbers)){const v=raw[key];if(v===null||v===undefined||String(v).trim()==='')continue;const n=Number(v);if(Number.isFinite(n)&&n>=min&&n<=max&&(['gpuLoad','ramLoad'].includes(key)||Number.isInteger(n)))out[key]=n;}
 return out;
}
function plan(p){
 const findings=[],missing=[];
 if(p.goal==='new'){
  findings.push('Plane zuerst nach Anwendungen, Zielauflösung und Gesamtbudget. Bestehende Teile nur übernehmen, wenn ihre Eignung geprüft ist.');
 }else if(p.symptom==='none'){
  findings.push('Behalten ist auch ein Upgrade-Plan. Ohne neues Leistungsziel ist kein Kaufbedarf belegt.');
 }else if(p.symptom==='disk'){
  findings.push('Prüfe freien Speicherplatz und vorhandene Datenträger. Ein Kapazitätsproblem allein begründet keinen Plattformwechsel.');
 }else if(p.symptom==='ram'||p.ramLoad>=90){
  findings.push('Arbeitsspeicher gezielt prüfen: Hintergrundprogramme schließen, Auslastung und Reaktionszeit unter gleicher Last erneut messen.');
 }else if(p.goal==='gaming'||p.symptom==='fps'){
  findings.push(p.gpuLoad>=95?'Die GPU ist unter der gemeldeten Last stark ausgelastet. Prüfe dieselbe Szene mit niedrigerer Auflösung oder Grafikqualität.':'Vergleiche dieselbe Spielszene oder Aufgabe bei unveränderter und reduzierter Grafiklast. Beobachte CPU, GPU und RAM; die Ursache ist noch offen.');
 }else{
  findings.push('Beobachte eine typische Aufgabe und notiere, was zu langsam ist. Ohne reproduzierbares Symptom lässt sich kein Engpass bestätigen.');
 }
 if(p.gpuLoad>=95&&p.ramLoad>=90) findings.push('GPU und RAM sind stark ausgelastet. Prüfe beide Einflüsse getrennt, bevor du Hardware austauschst.');
 if(p.budget===0)findings.push('Ohne Kaufbudget stehen Messung, Einstellungen und Weiterverwendung im Vordergrund.');
 else if(p.budget!==undefined)findings.push('Behandle dein Budget als Obergrenze, nicht als Pflichtausgabe. Berücksichtige mögliche Zusatzkosten für Netzteil und Kühlung.');
 if(p.usage==='ai')findings.push('Für lokale KI sind Modellgröße, VRAM-Bedarf, unterstützte Software und Arbeitsspeicher entscheidend. Kläre zuerst dein konkretes Modell.');
 if(p.goal!=='new'){
  if(!p.cpu)missing.push('CPU-Modell ergänzen.');
  if(!p.gpu)missing.push('GPU-Modell ergänzen.');
  if(!p.ram)missing.push('RAM-Kapazität ergänzen.');
  if(!p.board)missing.push('Exaktes Mainboard-Modell und BIOS-Version prüfen.');
  if(!p.psu)missing.push('Exaktes Netzteilmodell, Leistung und Anschlüsse ermitteln.');
  if(!p.caseModel)missing.push('Gehäuse und verfügbaren Platz für die Grafikkarte ermitteln.');
 }
 if(p.budget===undefined)missing.push('Maximales Gesamtbudget festlegen.');
 if((p.goal==='gaming'||p.usage==='gaming'||p.goal==='new')&&p.resolution==='unknown')missing.push('Monitorauflösung und gewünschte Bildrate festlegen.');
 missing.push('Vor einem Kauf Herstellerangaben zu Sockel, BIOS, RAM, Anschlüssen, Abmessungen und Leistungsbedarf sowie aktuelle Preise prüfen.');
 return {findings,missing};
}
if(typeof module==='object'&&module.exports){module.exports={profile,plan};return;}
const $=id=>document.getElementById(id),form=$('advisor-form');
if(!form)return;
const result=$('advisor-result'),empty=$('advisor-empty'),imported=new Map();
function read(){return profile(Object.fromEntries(new FormData(form)));}
function renderList(el,items){el.replaceChildren(...items.map(item=>{const li=document.createElement('li');li.textContent=item;return li;}));}
function invalidate(){result.hidden=true;empty.hidden=false;$('advisor-export').value='';$('advisor-copy-status').textContent='';}
form.addEventListener('input',invalidate);
form.addEventListener('reset',()=>{imported.clear();invalidate();});
form.addEventListener('submit',e=>{e.preventDefault();const p=read(),r=plan(p);
 renderList($('advisor-findings'),r.findings);renderList($('advisor-missing'),r.missing);
 $('advisor-export').value=JSON.stringify(p,null,2);$('advisor-copy-status').textContent='';
 empty.hidden=true;result.hidden=false;$('advisor-result-title').focus();
});
$('advisor-copy').addEventListener('click',async()=>{const field=$('advisor-export');
 try{await navigator.clipboard.writeText(field.value);$('advisor-copy-status').textContent='Kopiert. Es wurde nichts versendet.';}
 catch{field.focus();field.select();$('advisor-copy-status').textContent='Text ausgewählt. Kopiere ihn mit Strg + C.';}
});
document.addEventListener('ttk:hardware-profile',e=>{
 const p=profile(e.detail||{});
 for(const key of ['cpu','gpu','board','storage','ram','ramSpeed']){
  const field=$('advisor-'+key);if(!field)continue;
  const old=imported.get(key),v=p[key]===undefined?'':String(p[key]);
  if(field.value===''||field.value===old){field.value=v;if(v)imported.set(key,v);else imported.delete(key);}
 }
 invalidate();
});
document.addEventListener('ttk:hardware-profile-clear',()=>{
 for(const [key,value] of imported){const field=$('advisor-'+key);if(field&&field.value===value)field.value='';}
 imported.clear();invalidate();
});
$('advisor-submit').disabled=false;
})();
