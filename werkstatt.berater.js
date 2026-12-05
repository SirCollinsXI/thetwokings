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
const comparison = $('compare-form');
const compared = $('compare-result');
const options = comparison.querySelectorAll('.compare-option');
let calculated = null;

function hideComparison() {
  calculated = null;
  compared.hidden = true;
}

for (const option of options) {
  function syncOption() {
    option.querySelector('fieldset').disabled = !option.open;
    hideComparison();
  }
  option.addEventListener('toggle', syncOption);
  syncOption();
}
comparison.addEventListener('input', hideComparison);
comparison.addEventListener('change', hideComparison);
comparison.addEventListener('reset', hideComparison);
document.addEventListener('ttk:hardware-profile', hideComparison);
document.addEventListener('ttk:hardware-profile-clear', hideComparison);
form.addEventListener('input', hideComparison);
form.addEventListener('reset', () => {
  comparison.reset();
  for (const option of options) option.open = false;
  $('jarvis-compare').open = false;
  $('compare-hardware').textContent = '';
  hideComparison();
});
form.addEventListener('submit', () => {
  const hardware = read();
  const summary = [hardware.cpu, hardware.gpu, hardware.ram && hardware.ram + ' GiB'].filter(Boolean).join(' · ');
  $('compare-hardware').textContent = summary;
  $('compare-hardware').hidden = !summary;
  hideComparison();
});

function showRows(name, show) {
  for (const row of compared.querySelectorAll('[data-compare-' + name + ']')) row.hidden = !show;
}

function comparisonInputs() {
  const fields = comparison.elements;
  const value = name => fields[name].valueAsNumber;
  const data = {
    candidate: fields.candidate.value.trim(),
    price: value('price'),
    sale: value('sale') || 0,
    budget: read().budget
  };
  if (options[0].open) {
    data.energy = {
      currentWatts: value('currentWatts'), upgradeWatts: value('upgradeWatts'),
      hours: value('hours'), years: value('years'), tariff: value('tariff')
    };
  }
  if (options[1].open) {
    data.fps = {
      currentFps: value('currentFps'), upgradeFps: value('upgradeFps'), goalFps: value('goalFps')
    };
  }
  return data;
}

function calculateComparison(input) {
  const net = input.price - input.sale;
  const result = { input, net };
  if (input.energy) {
    const { currentWatts, upgradeWatts, hours, years, tariff } = input.energy;
    result.energyCost = (upgradeWatts - currentWatts) * hours * years * tariff / 1000;
    result.totalCost = net + result.energyCost;
  }
  return result;
}

function renderComparison() {
  const { input, net, energyCost, totalCost } = calculated;
  const { candidate, budget, energy, fps } = input;
  const currency = new Intl.NumberFormat(document.documentElement.lang, {style: 'currency', currency: 'EUR'});
  $('compare-candidate').textContent = candidate;
  $('compare-keep').textContent = currency.format(0);
  $('compare-net').textContent = currency.format(net);
  showRows('energy', Boolean(energy));
  showRows('budget', budget !== undefined);
  showRows('fps', Boolean(fps));
  if (budget !== undefined) $('compare-budget').textContent = currency.format(budget);
  if (energy) {
    $('compare-power').textContent = currency.format(energyCost);
    $('compare-total').textContent = currency.format(totalCost);
  }
  if (fps) {
    $('compare-current-fps').textContent = fps.currentFps >= fps.goalFps ? 'Ziel erreicht' : 'Unter dem Ziel';
    $('compare-upgrade-fps').textContent = fps.upgradeFps >= fps.goalFps ? 'Ziel erreicht' : 'Unter dem Ziel';
  }
  compared.hidden = false;
}
comparison.addEventListener('submit', event => {
  event.preventDefault();
  calculated = calculateComparison(comparisonInputs());
  renderComparison();
  $('compare-candidate').focus();
});
$('compare-csv').addEventListener('click', () => {
  if (!calculated || compared.hidden || result.hidden || !comparison.checkValidity() ||
      JSON.stringify(calculated.input) !== JSON.stringify(comparisonInputs())) {
    hideComparison();
    return;
  }
  const { input, net, energyCost, totalCost } = calculated;
  const lang = document.documentElement.lang.split('-')[0];
  const vocabulary = {
    de: { headers: ['Kennzahl', 'Wert', 'Einheit'], assumption: 'Annahme', annual: 'h/Jahr', years: 'Jahre' },
    en: { headers: ['Item', 'Value', 'Unit'], assumption: 'Assumption', annual: 'h/year', years: 'years' },
    zh: { headers: ['项目', '数值', '单位'], assumption: '比较前提', annual: '小时/年', years: '年' }
  };
  const labelsForCsv = vocabulary[lang] || vocabulary.de;
  const labels = name => comparison.elements[name].labels[0].textContent.trim();
  const output = id => $(id).previousElementSibling.textContent.trim();
  const cents = new Intl.NumberFormat('en-US', { useGrouping: false, maximumFractionDigits: 2 });
  const currency = number => Number(cents.format(number));
  const rows = [
    labelsForCsv.headers,
    [labels('candidate'), input.candidate, ''],
    [labels('price'), input.price, 'EUR'],
    [labels('sale'), input.sale, 'EUR'],
    [output('compare-keep'), 0, 'EUR'],
    [output('compare-net'), currency(net), 'EUR']
  ];
  if (input.budget !== undefined) rows.push([output('compare-budget'), input.budget, 'EUR']);
  if (input.energy) {
    const units = { currentWatts: 'W', upgradeWatts: 'W', hours: labelsForCsv.annual, years: labelsForCsv.years, tariff: 'EUR/kWh' };
    rows.push([labelsForCsv.assumption, options[0].querySelector('p').textContent, '']);
    for (const [key, unit] of Object.entries(units)) rows.push([labels(key), input.energy[key], unit]);
    rows.push([output('compare-power'), currency(energyCost), 'EUR'], [output('compare-total'), currency(totalCost), 'EUR']);
  }
  if (input.fps) {
    rows.push([labelsForCsv.assumption, options[1].querySelector('p').textContent, '']);
    for (const [key, value] of Object.entries(input.fps)) rows.push([labels(key), value, 'FPS']);
    for (const key of ['compare-current-fps', 'compare-upgrade-fps']) rows.push([output(key), $(key).textContent, '']);
  }
  downloadWorkshopCsv('jarvis-upgrade-' + lang + '.csv', rows, lang);
});
let compareLanguage = document.documentElement.lang;
new MutationObserver(() => {
  const language = document.documentElement.lang;
  if (language === compareLanguage) return;
  compareLanguage = language;
  if (!compared.hidden) renderComparison();
}).observe(document.documentElement, {attributes: true, attributeFilter: ['lang']});
$('advisor-submit').disabled=false;
})();
