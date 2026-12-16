import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {boards} from '../forum/words.mjs';
import {findMoldingTerms} from '../admin/molding-glossary.mjs';

// Dependency-free integration test of the actual review module with a minimal
// instrumented DOM and synthetic API. This is not a browser/layout test.
class Element {
  constructor(tag){this.tagName=tag;this.children=[];this.parent=null;this.value='';this.attrs={};this.hidden=false;this.open=false;this.className='';this.classList={toggle(){}}}
  set textContent(value){this.replaceChildren();this.value=String(value)}
  get textContent(){return this.value+this.children.map(n=>n.textContent).join('')}
  append(...nodes){for(const node of nodes){node.parent=this;this.children.push(node)}}
  replaceChildren(...nodes){for(const node of this.children)node.parent=null;this.children=[];this.value='';this.append(...nodes)}
  insertBefore(node,ref){assert.ok(this.children.includes(ref));node.parent=this;this.children.splice(this.children.indexOf(ref),0,node)}
  setAttribute(name,value){this.attrs[name]=String(value)}
  get isConnected(){return this.tagName==='root'||Boolean(this.parent?.isConnected)}
  showModal(){this.open=true}
  close(){this.open=false;this.onclose?.()}
}
const root=new Element('root'),main=new Element('main');root.append(main);
const ids={};
for(const id of ['cards','panel','logout','gate','decision','preview','setup','command','fingerprint','pair','copy','question','warning','confirm','cancel','status','pending','live','pager','pages','prev','next','retry','refresh']){
  ids[id]=new Element(id==='decision'?'dialog':'div');main.append(ids[id]);
}
const marker='PRIVATE_SYNTHETIC_81';
const item=(id,language,title,body,more={})=>({id,language,title,body,category:'molding',nick:'Demo',submitted:1700000000,published:null,thread:'',eligible:1,...more});
const pending=[item('en','en','NRV and check ring',marker+' <img src=x onerror=alert(1)> melt cushion'),
  item('zh','zh','','止逆阀，保压压力，残余料垫。',{thread:'ttk-molding',parent:'Demo'}),
  item('de','de','Heißkanal','Schnecke'),
  item('none','en','Question','No known technical words.'),
  item('pc','en','screw','screw',{category:'pc'})];
const publicItems=[item('pub','en','Barrel relining','check ring',{published:1700000100}),
  item('pubzh','zh','注塑机','止逆阀',{published:1700000100})];
const calls=[],events={};let authorized=true,delayed=false,resolveDelayed;
const dataFor=input=>({items:input.live?publicItems:pending,pending:pending.length,live:publicItems.length});
const response=(obj,status=200)=>({ok:status===200,status,json:async()=>obj});
const fetch=async(url,opts)=>{
  assert.equal(url,'/api/forum-admin');assert.equal(opts.credentials,'same-origin');assert.equal(opts.cache,'no-store');
  assert.equal(opts.redirect,'error');assert.equal(opts.headers['X-TTK-Review'],'1');
  const input=JSON.parse(opts.body);calls.push(input);assert.ok(!opts.body.includes(marker));
  if(!authorized)return response({},401);
  if(input.action==='list'){
    if(delayed){delayed=false;return new Promise(resolve=>{resolveDelayed=()=>resolve(response(dataFor(input)))})}
    return response(dataFor(input));
  }
  if(input.action==='logout'){authorized=false;return response({ok:true})}
  throw Error('unexpected write '+input.action);
};
const context=vm.createContext({
  boards,findMoldingTerms,document:{createElement:tag=>new Element(tag),getElementById:id=>ids[id],querySelector:()=>main},
  window:{addEventListener:(name,fn)=>{events[name]=fn},scrollTo(){}},
  fetch,AbortController,setTimeout,clearTimeout,Intl,Date,URLSearchParams,location:{hostname:'localhost'}
});
const file=readFileSync(new URL('../admin/review.mjs',import.meta.url),'utf8');
assert.match(file,/import \{findMoldingTerms\} from '\.\/molding-glossary\.mjs\?v=1'/);
vm.runInContext(file.replace(/^import .*;\r?\n/gm,''),context);
const tick=async()=>{for(let n=0;n<4;n++)await new Promise(setImmediate)};
const all=(n,fn)=>[...(fn(n)?[n]:[]),...n.children.flatMap(c=>all(c,fn))];
const card=id=>all(ids.cards,n=>n.id==='item-'+id)[0];
const help=id=>all(card(id),n=>n.className==='glossary')[0];
const button=(id,label)=>all(card(id),n=>n.tagName==='button'&&n.textContent===label)[0];
const out=id=>all(card(id),n=>n.tagName==='blockquote')[0];
await tick();
assert.equal(ids.cards.children.length,5);
for(const [id,count] of [['en',3],['zh',3],['de',2]])assert.equal(all(help(id),n=>n.tagName==='li').length,count);
assert.ok(help('en').open);assert.ok(!help('none').open);
assert.ok(!all(card('pc'),n=>n.className==='glossary').length);
assert.ok(card('en').textContent.includes(marker+' <img'));
assert.ok(!all(card('en'),n=>n.tagName==='img').length);
assert.ok(!all(ids.cards,n=>n.tagName==='button'&&n.textContent.startsWith('Auf Deutsch')).length);
assert.deepEqual(calls,[{action:'list',live:false,page:1}]);
ids.live.onclick();await tick();
assert.ok(help('pub').open);
await button('pub','Auf Deutsch (Browser)').onclick();
assert.match(out('pub').textContent,/nicht verfügbar/);
assert.ok(help('pub').open);
let invocations=[],mode='error';
context.Translator={create:async opts=>{
  invocations.push(opts);
  if(mode==='error')throw Error('not supported');
  return {translate:async source=>{
    invocations.push(source);
    if(mode==='translate-error')throw Error('failed');
    return 'Prüfring, Lauf und Unterfütterung';
  },destroy(){invocations.push('destroy')}};
}};
await button('pub','Auf Deutsch (Browser)').onclick();
assert.match(out('pub').textContent,/nicht verfügbar/);
mode='translate-error';await button('pub','Auf Deutsch (Browser)').onclick();
assert.match(out('pub').textContent,/nicht verfügbar/);
mode='ok';await button('pub','Auf Deutsch (Browser)').onclick();
assert.match(out('pub').textContent,/Sperrring, Zylinder und Neuausbuchsung/);
button('pub','Übersetzung ausblenden').onclick();assert.ok(out('pub').hidden);assert.ok(help('pub').open);
await button('pubzh','Auf Deutsch (Browser)').onclick();
assert.ok(invocations.some(x=>x.sourceLanguage==='zh-Hans'&&x.targetLanguage==='de'));
assert.ok(!JSON.stringify(invocations).includes(marker));
ids.pending.onclick();await tick();
const prior=invocations.length;
assert.ok(!all(ids.cards,n=>n.tagName==='button'&&n.textContent.startsWith('Auf Deutsch')).length);
assert.equal(invocations.length,prior);
button('en','Freigeben').onclick();
assert.ok(ids.preview.textContent.includes(marker));
ids.cancel.onclick();assert.equal(ids.preview.textContent,'');
// A maliciously late response (ignores abort) must not repaint private data.
delayed=true;ids.refresh.onclick();await tick();
assert.equal(typeof resolveDelayed,'function');
events.pagehide();assert.equal(ids.cards.textContent,'');assert.ok(ids.panel.hidden);
resolveDelayed();await tick();assert.equal(ids.cards.textContent,'');
events.pageshow({persisted:true});await tick();assert.ok(card('en'));
ids.logout.onclick();await tick();assert.ok(ids.panel.hidden);assert.equal(ids.cards.textContent,'');
ids.retry.onclick();await tick();assert.match(ids.status.textContent,/Sitzung ist abgelaufen/);
assert.equal(ids.cards.textContent,'');
console.log('DOM harness: DE/EN/ZH, Translator absent/create/translate failure/success, unchanged originals, XSS as text, private exclusion, late response, BFCache restore, logout and denied access passed.');
