// Curated, static snapshot of Wilson's terminology, not a translation engine.
// Provenance and extensions are documented in docs/admin-molding-glossary.md.
// Keep aliases explicit: no stemming, network access, storage or browser APIs.
const term = (id, de, en, zh, aliases = [], source = 'wilson') =>
  Object.freeze({id, de, en, zh, aliases:Object.freeze(aliases), source});

export const glossary = Object.freeze([
  term('machine','Spritzgießmaschine','injection moulding machine','注塑机',['Spritzgussmaschine','Spritzgießmaschinen','Spritzgussmaschinen','injection molding machine','injection moulding machines','injection molding machines']),
  term('granules','Granulat','plastic pellets','塑料颗粒',['Granulate','Granulatkörner','pellets','plastic granules','粒料']),
  term('part','Formteil','moulded part','注塑件',['Formteile','Spritzteil','Spritzteile','Spritzgussteil','Spritzgussteile','Spritzgießteil','Spritzgießteile','molded part','moulded parts','molded parts']),
  term('hopper','Einfülltrichter','feed hopper','料斗',['Einfülltrichter','feed hoppers','hopper']),
  term('screw','Schnecke','screw','螺杆',['Schnecken','Schneckenposition','Schneckenverschleiß','screws','screw position','screw wear']),
  term('barrel','Plastifizierzylinder','plasticising barrel','塑化料筒',['Zylinder','Zylinderverschleiß','barrel','barrels','barrel wear','plasticizing barrel','料筒']),
  term('nozzle','Düse','nozzle','喷嘴',['Düsen','Maschinendüse','nozzles','machine nozzle']),
  term('mold','Werkzeug','mould','模具',['Werkzeuge','Spritzgießwerkzeug','Spritzgusswerkzeug','mold','moulds','molds']),
  term('clamp','Schließeinheit','clamping unit','锁模单元',['Schließeinheiten','clamp unit','合模单元','合模装置','锁模装置','锁模机构','合模机构']),
  term('ejector','Auswerfer','ejector','顶出机构',['Auswerfersystem','ejector system','ejectors']),
  term('guard','Schutztür','safety gate','安全门',['Schutztüren','safety door','safety gates']),
  term('melt','Schmelze','polymer melt','聚合物熔体',['Kunststoffschmelze','Polymerschmelze','melt','plastic melt','molten polymer','molten plastic','熔体','塑料熔体']),
  term('holding-pressure','Nachdruck','holding pressure','保压压力',['hold pressure','hold-pressure','holding-pressure','packing pressure','packing and holding pressure','保压压力值','保压']),
  term('back-pressure','Staudruck','back pressure','背压',['backpressure','screw back pressure','螺杆背压','塑化背压']),
  term('parting-plane','Trennebene','parting plane','分型面',['Trennfläche','Werkzeugtrennebene','parting surface','mould parting plane','mold parting plane','分模面']),
  term('ejector-pin','Auswerferstift','ejector pin','顶针',['Auswerferstifte','Auswerfstift','Ausstoßstift','ejection pin','ejector pins','推杆','顶杆','推出杆']),
  term('nrv','Rückstromsperre','non-return valve','止逆阀',['Rückstromsperren','RSP','non return valve','non-return valves','non return valves','NRV','NRVs','nonreturn valve','check valve','check valves','止回阀']),
  term('check-ring','Sperrring','check ring','止逆环',['Sperrringe','Kurzhub-Sperrring','check rings','check-ring','check-rings','short-stroke slider ring','short-stroke ring','slider ring','短行程止逆环'],'pr90+wilson'),
  term('relining','Ausbuchsen','barrel relining','料筒重新镶套',['Neuausbuchsung','relining','Zylinder ausbuchsen','Ausbuchsung','料筒镶套','料筒内衬更换'],'extension'),
  term('melt-cushion','Restmassepolster','melt cushion','残余料垫',['Massepolster','Restmassepolsters','Massepolsters','Schmelzepolster','residual melt cushion','melt-cushion','熔体垫','残余熔体垫','料垫'],'pr90+wilson'),
  term('hot-runner','Heißkanal','hot runner','热流道',['Heißkanäle','Heißkanals','hot runners','hot-runner']),
  term('manifold','Verteiler','manifold','分流板',['Heißkanalverteiler','Verteilerplatte','heated manifold','hot runner manifold','hot-runner manifold','manifolds','热流道分流板'],'pr90+wilson'),
  term('feed-throat','Einzugsöffnung','feed throat','进料口',['Einfüllstutzen','Zylindereinzug','Einzugsstutzen'],'wilson+extension'),
  term('feed-zone','Einzugszone','feed zone','加料段',['Einzugszonen','feeding zone']),
  term('compression-zone','Kompressionszone','compression zone','压缩段',['Kompressionszonen']),
  term('metering-zone','Meteringzone','metering zone','计量段',['Ausstoßzone','Dosierzone']),
  term('heater-band','Heizband','heater band','加热圈',['Heizbänder','heater bands','barrel heater','barrel heaters']),
  term('gate','Anschnitt','gate','浇口',['Anschnitte','gates','injection gate']),
  term('cavity','Kavität','cavity','型腔',['Kavitäten','Formnest','Formnester','cavities']),
  term('residence-time','Verweilzeit','residence time','停留时间',['Verweilzeiten','residence times']),
  term('drying-hopper','Trocknungstrichter','drying hopper','干燥料斗',['Trockner','dryer','dryers','drying hoppers']),
  term('tracer','Markierstoff','tracer','示踪剂',['Markerkorn','tracer pellet','示踪粒']),
  term('cycle-time','Zykluszeit','cycle time','周期时间',['Zykluszeiten','cycle times']),
  term('cold-runner','Kaltanguss','cold runner','冷流道',['Kaltangüsse','cold runners']),
  term('startup-scrap','Anfahrausschuss','start-up scrap','开机废品',['startup scrap','start up scrap']),
  term('material-scrap','materialbedingter Ausschuss','material-related scrap','材料原因废品',['material related scrap']),
  term('visual-scrap','Ausschuss wegen sichtbarer Fehler','scrap due to visual defects','外观缺陷废品',['Sichtausschuss']),
  term('hold-parts','Sperrteile','parts on hold','待判定隔离件',['Sperrteil','part on hold']),
  term('dimension-scrap','Ausschuss wegen Maßabweichung','scrap due to an out-of-tolerance dimension','尺寸超差报废件')
]);

// Keep word boundaries for Latin-script terms (including German letters).
// Han phrases occur without spaces: match them directly, including in mixed text.
// Longest overlapping known phrase wins, then deduplicate by concept.
const normalize = value => String(value || '').normalize('NFKC').toLowerCase()
  .replace(/ß/g,'ss').replace(/[‐‑‒–—−]/g,'-').replace(/\s+/g,' ');
const latinWord = /[a-z0-9_\u00c0-\u024f\u0300-\u036f]/i;
const isHan = /[\u3400-\u9fff\uf900-\ufaff]/;
const aliases = glossary.flatMap(entry =>
  [...new Set([entry.de, entry.en, entry.zh, ...entry.aliases].map(normalize))]
    .map(word => ({entry,word,han:isHan.test(word)})));

export function findMoldingTerms(title, body) {
  // Process title and body separately: don't invent phrases across field boundaries.
  const found = new Map();
  for (const value of [title, body]) {
    const source = normalize(value);
    const candidates = [];
    for (const {entry,word,han} of aliases) {
      let start = source.indexOf(word);
      while (start !== -1) {
        const end = start + word.length;
        if (han || (!latinWord.test(source[start-1] || '') && !latinWord.test(source[end] || '')))
          candidates.push({entry,start,end});
        start = source.indexOf(word,start+1);
      }
    }
    // Pick the longest overlapping expression even when it starts inside another
    // (e.g. 塑化料筒重新镶套). Then display in original reading order.
    candidates.sort((a,b)=>(b.end-b.start)-(a.end-a.start) || a.start-b.start);
    const selected=[];
    for (const hit of candidates) {
      if (!selected.some(previous=>hit.start<previous.end&&hit.end>previous.start))selected.push(hit);
    }
    selected.sort((a,b)=>a.start-b.start);
    for (const hit of selected)if(!found.has(hit.entry.id))found.set(hit.entry.id,hit.entry);
  }
  return [...found.values()];
}
