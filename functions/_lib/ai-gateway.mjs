/* TheTwoKings AI Gateway V1: preview-only, authenticated, simulated.
 * Real providers are intentionally not implemented or reachable.
 * This module makes no outbound HTTP requests and never logs request contents.
 */
const MAX_BODY_BYTES = 8192;
const applications = Object.freeze({
  'pc-workshop': 'hardware-advice',
  'wilsons-corner': null,
  'dino-island': null,
  'comic-workshop': null,
  'injection-molding': null,
  'ai-lounge': null,
  'ai-think-tank': null,
  'chillout-zone': null,
  'ai-social-network': null,
  'library-of-intelligence': null
});
const enums = {
  goal: ['analyze','upgrade','gaming','new'],
  usage: ['unknown','gaming','ai','creative','office','mixed'],
  symptom: ['unknown','none','fps','ram','disk'],
  resolution: ['unknown','1080p','1440p','4k','other']
};
const strings = ['cpu','gpu','board','storage','psu','caseModel'];
const bounds = {budget:[0,100000],ram:[1,4096],ramSpeed:[1,20000],gpuLoad:[0,100],ramLoad:[0,100]};
const required = ['schemaVersion','application','operation','language','consent','profile'];
const allowedLocales = ['de','en','zh'];
const plain = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const keysAllowed = (v, keys) => plain(v) && Object.keys(v).every(k=>keys.includes(k));
const allKeys = (v,keys) => keysAllowed(v,keys) && keys.every(k=>Object.hasOwn(v,k));
const response = (status, body) => Response.json(body,{status,headers:{
  'Cache-Control':'no-store, private',
  'X-Content-Type-Options':'nosniff',
  'Referrer-Policy':'no-referrer'
}});
const fail = (status,code) => response(status,{ok:false,error:{code}});
const tokenPattern = /^[A-Za-z0-9_-]{43,128}$/;
const previewPattern = /^(?:[a-z0-9-]+\.wuesten-bogen-app\.pages\.dev|localhost|127\.0\.0\.1)$/;

function positiveLimit(value, max) {
  if(typeof value !== 'string' || !/^[1-9]\d{0,6}$/.test(value))return null;
  const n=Number(value);
  return Number.isSafeInteger(n)&&n<=max?n:null;
}
export function config(env,host) {
  if(env?.TTK_AI_MODE!=='mock'||env.TTK_AI_TEST_HOST!==host||!previewPattern.test(host))return null;
  if(typeof env.TTK_AI_TEST_TOKEN!=='string'||!tokenPattern.test(env.TTK_AI_TEST_TOKEN))return null;
  const limits={
    day:positiveLimit(env.TTK_AI_DAY_LIMIT,1000),
    month:positiveLimit(env.TTK_AI_MONTH_LIMIT,10000),
    appDay:positiveLimit(env.TTK_AI_PC_DAY_LIMIT,1000),
    appMonth:positiveLimit(env.TTK_AI_PC_MONTH_LIMIT,10000)
  };
  if(Object.values(limits).some(x=>x===null)||limits.day>limits.month||limits.appDay>limits.appMonth||limits.appDay>limits.day||limits.appMonth>limits.month)return null;
  if(typeof env.AI_GATEWAY_DB?.prepare!=='function')return null;
  return {token:env.TTK_AI_TEST_TOKEN,limits,db:env.AI_GATEWAY_DB};
}
async function authenticate(header, token) {
  const match=typeof header==='string'?header.match(/^Bearer ([A-Za-z0-9_-]{43,128})$/):null;
  if(!match)return false;
  const encoder=new TextEncoder();
  const a=new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(match[1])));
  const b=new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(token)));
  let difference=0;
  for(let i=0;i<a.length;i++)difference|=a[i]^b[i];
  return difference===0;
}
async function readJson(request) {
  const contentType=(request.headers.get('Content-Type')||'').split(';')[0].trim().toLowerCase();
  if(contentType!=='application/json')throw new Error('content_type');
  const length=request.headers.get('Content-Length');
  if(length!==null&&(!/^\d+$/.test(length)||Number(length)>MAX_BODY_BYTES))throw new Error('body_size');
  if(!request.body)throw new Error('body_json');
  const reader=request.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});
  let bytes=0,raw='';
  try{
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      bytes+=value.byteLength;
      if(bytes>MAX_BODY_BYTES){
        try{await reader.cancel();}catch{}
        throw new Error('body_size');
      }
      raw+=decoder.decode(value,{stream:true});
    }
    raw+=decoder.decode();
    return JSON.parse(raw);
  }catch(error){if(error.message==='body_size')throw error;throw new Error('body_json');}
  finally{reader.releaseLock();}
}
export function validate(input) {
  if(!allKeys(input,required)||input.schemaVersion!==1||!allowedLocales.includes(input.language))return null;
  if(!Object.hasOwn(applications,input.application)||typeof applications[input.application]!=='string'||input.operation!==applications[input.application])return null;
  if(!allKeys(input.consent,['version','mode','accepted'])||input.consent.version!==1||input.consent.mode!=='mock'||input.consent.accepted!==true)return null;
  const allowed=['schemaVersion',...Object.keys(enums),...strings,...Object.keys(bounds)];
  const p=input.profile;
  if(!keysAllowed(p,allowed)||p.schemaVersion!==1)return null;
  const profile={schemaVersion:1};
  for(const [key,values] of Object.entries(enums)){
    if(!values.includes(p[key]))return null;
    profile[key]=p[key];
  }
  for(const key of strings){
    if(!Object.hasOwn(p,key))continue;
    const value=p[key];
    if(typeof value!=='string'||value.trim()!==value||value.length<1||value.length>160||/[\p{Cc}\p{Cf}<>@]|https?:|www\./iu.test(value))return null;
    profile[key]=value;
  }
  for(const [key,[min,max]] of Object.entries(bounds)){
    if(!Object.hasOwn(p,key))continue;
    const value=p[key];
    if(typeof value!=='number'||!Number.isFinite(value)||value<min||value>max||(!['gpuLoad','ramLoad'].includes(key)&&!Number.isInteger(value)))return null;
    profile[key]=value;
  }
  return {schemaVersion:1,application:input.application,operation:input.operation,language:input.language,profile};
}
// All four budget constraints and the reservation occur in one write statement.
// No hardware data, tokens, IPs, model inputs or outputs are stored in the ledger.
// Mock units are not money and never represent actual provider billing.
const reserveSQL = [
  'INSERT INTO ai_mock_usage (request_id, created_at, utc_day, utc_month, application, units)',
  'SELECT ?1, ?2, ?3, ?4, ?5, 1',
  'WHERE (SELECT COALESCE(SUM(units),0) FROM ai_mock_usage WHERE utc_day=?3)+1<=?6',
  'AND (SELECT COALESCE(SUM(units),0) FROM ai_mock_usage WHERE utc_month=?4)+1<=?7',
  'AND (SELECT COALESCE(SUM(units),0) FROM ai_mock_usage WHERE utc_day=?3 AND application=?5)+1<=?8',
  'AND (SELECT COALESCE(SUM(units),0) FROM ai_mock_usage WHERE utc_month=?4 AND application=?5)+1<=?9'
].join(' ');
export async function reserve(db,limits,application,requestId,now=new Date()) {
  const stamp=now.toISOString(),day=stamp.slice(0,10),month=stamp.slice(0,7);
  const r=await db.prepare(reserveSQL).bind(requestId,stamp,day,month,application,limits.day,limits.month,limits.appDay,limits.appMonth).run();
  if(r?.success!==true||![0,1].includes(r?.meta?.changes))throw new Error('ledger_unavailable');
  return r.meta.changes===1;
}
const localized = {
  de:{
    summary:'Simulierter technischer Beratungsbericht – keine echte KI-Analyse.',
    none:'Ohne neuen Leistungsbedarf ist kein Kaufbedarf belegt.',
    fps:'Wiederhole dieselbe Aufgabe mit niedrigerer Grafiklast und vergleiche die Leistung.',
    ram:'Miss Arbeitsspeicherauslastung und Reaktionszeit unter reproduzierbarer Last.',
    disk:'Prüfe freien Speicherplatz und die vorhandenen Datenträger.',
    unknown:'Dokumentiere zuerst eine reproduzierbare Beobachtung.',
    new:'Lege Anwendungen, Zielauflösung und Gesamtbudget fest, bevor du Komponenten auswählst.',
    gpuHigh:'Die gemeldete GPU-Auslastung ist hoch. Das allein bestätigt keinen Engpass.',
    ramHigh:'Die gemeldete RAM-Auslastung ist hoch. Prüfe ihren Einfluss getrennt.',
    check:'Vor einem Kauf Herstellerdaten zu Kompatibilität, Platz, Netzteil und Kühlung abgleichen.',
    missing:{cpu:'CPU-Modell',gpu:'GPU-Modell',board:'Mainboard-Modell und BIOS',ram:'RAM-Kapazität',psu:'Netzteilmodell und Anschlüsse',caseModel:'Gehäuse und Abmessungen',budget:'Gesamtbudget'},
    limitation:'Nur deterministische Testdaten. Keine Benchmarks, verifizierten Kompatibilitätsaussagen, Live-Preise oder externen Quellen.'
  },
  en:{
    summary:'Simulated technical report – not an actual AI analysis.',
    none:'Without a new performance need, a purchase is not justified.',
    fps:'Repeat the same task with lower graphics load and compare performance.',
    ram:'Measure memory utilization and responsiveness under reproducible load.',
    disk:'Check free storage and installed drives.',
    unknown:'First document a reproducible observation.',
    new:'Set applications, target resolution and total budget before choosing parts.',
    gpuHigh:'Reported GPU usage is high. This alone does not confirm a bottleneck.',
    ramHigh:'Reported memory usage is high. Test its impact separately.',
    check:'Before buying, verify manufacturer specifications for compatibility, clearance, PSU and cooling.',
    missing:{cpu:'CPU model',gpu:'GPU model',board:'Motherboard model and BIOS',ram:'RAM capacity',psu:'PSU model and connectors',caseModel:'Case and dimensions',budget:'Total budget'},
    limitation:'Deterministic test data only. No benchmarks, confirmed compatibility, live prices or external sources.'
  },
  zh:{
    summary:'模拟技术咨询报告，并非真实 AI 分析。',
    none:'没有新的性能需求，就没有明确购买理由。',
    fps:'在降低图形负载的情况下重复相同任务，比较性能。',
    ram:'在可复现负载下测量内存使用率与响应速度。',
    disk:'检查剩余存储空间及现有磁盘。',
    unknown:'先记录可复现的现象。',
    new:'选择配件前先明确应用、目标分辨率和总预算。',
    gpuHigh:'报告的 GPU 使用率较高，但仅凭此项不能确认瓶颈。',
    ramHigh:'报告的内存使用率较高，请单独测试其影响。',
    check:'购买前核查厂商兼容性、安装空间、电源与散热规格。',
    missing:{cpu:'CPU 型号',gpu:'GPU 型号',board:'主板型号与 BIOS',ram:'内存容量',psu:'电源型号与接口',caseModel:'机箱与尺寸',budget:'总预算'},
    limitation:'仅为确定性的测试数据，不包含基准测试、已确认兼容性、实时价格或外部来源。'
  }
};
export const providerRegistry = Object.freeze({mock:'available',openai:'not-implemented',kimi:'not-implemented'});
function mockAdvice({profile:p,language}) {
  const c=localized[language],findings=[p.goal==='new'?c.new:c[p.symptom]];
  if(p.gpuLoad>=95)findings.push(c.gpuHigh);
  if(p.ramLoad>=90)findings.push(c.ramHigh);
  const missing=Object.entries(c.missing).filter(([key])=>!Object.hasOwn(p,key)).map(([,label])=>label);
  return {summary:c.summary,findings,missing,checks:[c.check],options:[],sources:[],limitations:[c.limitation]};
}
export function providerAdapter(name) {
  if(name!=='mock')throw new Error('provider_disabled');
  return Object.freeze({id:'local-mock',generate:async input=>mockAdvice(input)});
}
export async function handleGateway(request,env) {
  const url=new URL(request.url);
  const cfg=config(env,url.hostname);
  if(!cfg)return fail(404,'gateway_disabled');
  if(request.method!=='POST')return fail(405,'method_not_allowed');
  const origin=request.headers.get('Origin');
  if(origin!==null&&origin!==url.origin)return fail(403,'origin_denied');
  try{if(!await authenticate(request.headers.get('Authorization'),cfg.token))return fail(401,'unauthorized');}
  catch{return fail(503,'authentication_unavailable');}
  let raw;
  try{raw=await readJson(request);}
  catch(e){return fail(e.message==='body_size'?413:e.message==='content_type'?415:400,e.message==='body_size'?'body_too_large':e.message==='content_type'?'unsupported_media_type':'invalid_json');}
  const input=validate(raw);
  if(!input)return fail(422,'invalid_request');
  const requestId=crypto.randomUUID();
  try{
    if(!await reserve(cfg.db,cfg.limits,input.application,requestId))return fail(429,'mock_quota_exhausted');
  }catch{return fail(503,'ledger_unavailable');}
  try{
    const adapter=providerAdapter('mock');
    const report=await adapter.generate(input);
    return response(200,{ok:true,schemaVersion:1,requestId,application:input.application,operation:input.operation,
      language:input.language,provider:adapter.id,simulated:true,billable:false,reservedMockUnits:1,report});
  }catch{return fail(503,'mock_unavailable');}
}
