'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'../wilson-lernlabor/werkzeugschliessen.html'),'utf8');
const parts=[...html.matchAll(/<script id="(\w+)">([\s\S]*?)<\/script>/g)];
assert.equal(parts.length,2);
assert.doesNotMatch(html,/localStorage|sessionStorage|indexedDB|document\.cookie|fetch\(|XMLHttpRequest/);
const model=vm.runInNewContext(parts[0][2]+'\n;({start,advance,choose,allowed})');
const {start,choose,advance,allowed}=model;
for(const blocked of [false,true]){
  for(const delta of [.25,2.77,30,73,1000]){
    let s=start(blocked);
    assert.equal(advance(s,Infinity),s);
    assert.equal(choose(s,'build'),s);
    assert.equal(allowed(s),false);
    const run=(action,expected)=>{
      s=choose(s,action);
      for(let i=0;i<500&&s.stage!==expected;i++){
        assert.equal(allowed(s),false);
        if(blocked)assert.equal(s.force,0);
        const before=s;s=advance(s,delta);
        assert.ok(s.travel>=before.travel&&s.travel<=100);
        assert.ok(s.force>=before.force&&s.force<=100);
        if(s.force>0)assert.equal(s.travel,100);
      }
      assert.equal(s.stage,expected);
    };
    run('go','switch');assert.equal(s.travel,70);
    assert.equal(choose(s,'build'),s);
    run('protect',blocked?'fault':'closed');
    assert.equal(s.force,0);assert.equal(allowed(s),false);
    if(blocked){
      assert.equal(s.travel,90);
      for(const action of ['go','inject','build','protect','stop','build','next']){
        s=advance(choose(s,action),1000);
        assert.equal(s.force,0);assert.equal(s.travel,90);assert.equal(allowed(s),false);
      }
      assert.equal(s.stage,'stopped');
    }else{
      assert.equal(choose(s,'inject'),s);
      run('build','ready');assert.equal(allowed(s),true);
      for(const change of [{travel:99},{force:99},{blocked:true},{stage:'fault'}])
        assert.equal(allowed({...s,...change}),false);
    }
  }
}
// Run the actual event handlers against a minimal, instrumented DOM. No browser claims.
class Element {
  constructor(){this.dataset={};this.style={};this.children=[];this.attrs={}}
  setAttribute(k,v){this.attrs[k]=v}
  contains(n){return this.children.includes(n)}
  append(n){this.children.push(n)}
  replaceChildren(){this.children=[]}
}
for(const lang of ['de','en','zh','invalid']){
  for(const reduced of [false,true]){
    const ids=Object.fromEntries([...html.matchAll(/ id="([\w-]+)"/g)].map(m=>[m[1],new Element()]));
    const i18n=[...html.matchAll(/data-i="(\w+)"/g)].map(m=>({dataset:{i:m[1]}}));
    const langs=['de','en','zh'].map(code=>Object.assign(new Element(),{dataset:{lang:code}}));
    const document={documentElement:{},getElementById:id=>ids[id],createElement:()=>new Element(),
      querySelectorAll:query=>query==='[data-i]'?i18n:langs};
    let frame=0,clock=0,scheduled;
    const context=vm.createContext({document,location:{search:'?lang='+lang,protocol:'https:'},URLSearchParams,
      matchMedia:()=>({matches:reduced}),performance:{now:()=>clock},
      requestAnimationFrame(fn){scheduled=fn;return ++frame},
      cancelAnimationFrame(id){if(id===frame)scheduled=null}});
    for(const [,name,source] of parts)vm.runInContext(source,context,{filename:name+'.js'});
    function press(action){
      const button=ids.actions.children.find(b=>b.dataset.action===action);
      assert.ok(button&&button.textContent,action);
      button.onclick();
    }
    function finish(){
      for(let i=0;i<150&&scheduled;i++){
        const cb=scheduled;scheduled=null;clock+=33;cb(clock);
      }
      assert.ok(!scheduled);
    }
    assert.ok(i18n.every(n=>n.textContent));
    assert.equal(document.documentElement.lang,({en:'en',zh:'zh-Hans'})[lang]||'de');
    press('go');ids.restart.onclick();finish();assert.equal(ids.travel.value,0);
    press('go');finish();press('build');assert.ok(ids.feedback.textContent);
    press('protect');finish();press('inject');assert.equal(ids.gate.dataset.status,'locked');
    press('build');finish();assert.equal(ids.gate.dataset.status,'ready');
    press('other');press('go');if(!reduced)press('next');
    press('protect');finish();press('build');assert.ok(ids.feedback.textContent);
    assert.equal(ids.gate.dataset.status,'fault');
    for(const control of langs){
      control.onclick();
      assert.equal(ids.gate.dataset.status,'fault');
      assert.ok(ids.back.href.includes('?lang='+control.dataset.lang+'#lab/cycle/close'));
    }
    press('stop');assert.match(ids.completed.textContent,/^2\/2/);
    ids.restart.onclick();assert.equal(ids.force.value,0);assert.equal(ids.travel.value,0);
    assert.equal(ids.gate.dataset.status,'locked');
  }
}
console.log('PASS: 10 model paths, 8 simulated DOM flows, fault lock, reset, invalid-language fallback, reduced motion and return links.');
