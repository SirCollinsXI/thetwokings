'use strict';
// A/B diagnostic on the exact retained V53 web export. Never deploys, never
// touches user saves. The direct variant changes ONLY three known bridge
// expressions in the HTTP response, not the repository's product engine.
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const http=require('node:http');
const path=require('node:path');
const crypto=require('node:crypto');
const {setTimeout:delay}=require('node:timers/promises');
const {PNG}=require('pngjs');
const pw=require('playwright');
const root=path.resolve(__dirname,'../das-wehr');
const mode=process.env.DINO_DESKTOP_CASE||'strict-original';
const kind=process.env.DINO_DESKTOP_BROWSER||'chromium';
const output=process.env.DINO_DESKTOP_OUTPUT||path.join(process.cwd(),'desktop-diagnostic');
const engine='engine-1b0e53e05581b69f.js';
const manifest='assets-4dcc31991cae3cc4.js';
const sha='1b0e53e05581b69f9c553b2e8a705d9acd0ba21ccab1109551381fbfb094d231';
const policy="script-src 'self' 'wasm-unsafe-eval'";
const needle='if(p_use_global_ctx){const global_eval=eval;eval_ret=global_eval(js_code)}else{eval_ret=eval(js_code)}';
const expressions=[
 ["navigator.maxTouchPoints > 0 && window.matchMedia('(pointer: coarse)').matches","navigator.maxTouchPoints > 0 && window.matchMedia('(pointer: coarse)').matches","device"],
 ["document.querySelector('canvas')?.getBoundingClientRect().width || window.innerWidth","document.querySelector('canvas')?.getBoundingClientRect().width || window.innerWidth","layout"],
 ["([new URLSearchParams(location.search).get('lang'), ...(navigator.languages || [navigator.language])]).filter(Boolean).join(',')","([new URLSearchParams(location.search).get('lang'), ...(navigator.languages || [navigator.language])]).filter(Boolean).join(',')","locale"]
];
function bounded(promise,ms,label){
 let timer;
 return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(label+' timed out')),ms)})]).finally(()=>clearTimeout(timer));
}
async function readSlot(){
 const request=r=>new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
 const list=await indexedDB.databases();
 if(!list.some(d=>d.name==='/userfs'))return null;
 const db=await request(indexedDB.open('/userfs'));
 try{
   for(const name of db.objectStoreNames){
     const store=()=>db.transaction(name).objectStore(name);
     const key=(await request(store().getAllKeys())).find(k=>String(k).endsWith('/dino-expedition.save'));
     if(key)return Array.from(new Uint8Array((await request(store().get(key))).contents));
   }
 }finally{db.close()}
 return null;
}
function decode(data){
 if(!data)return null;
 const b=Buffer.from(data);
 assert.ok(crypto.createHash('sha256').update(b.subarray(32)).digest().equals(b.subarray(0,32)),'save checksum');
 function offset(name,type){
   const key=b.indexOf(name,32);assert.ok(key>=0,name);
   const p=(key+name.length+3)&~3;assert.equal(b[p],type,name);return p+4;
 }
 const pos=offset('resume',9), yaw=offset('yaw',3);
 return {x:b.readFloatLE(pos),z:b.readFloatLE(pos+8),yaw:(b.readUInt32LE(yaw-4)&65536)?b.readDoubleLE(yaw):b.readFloatLE(yaw)};
}
async function run(){
 assert.ok(['control','strict-original','strict-direct'].includes(mode));
 assert.ok(['chromium','firefox'].includes(kind));
 await fs.mkdir(output,{recursive:true});
 const original=await fs.readFile(path.join(root,engine),'utf8');
 assert.equal(crypto.createHash('sha256').update(original).digest('hex'),sha);
 assert.equal(original.split(needle).length,2,'unique shipped bridge');
 const direct=expressions.map(([expression,implementation,label],i)=>
  (i?'else ':'')+'if(p_use_global_ctx&&js_code==='+JSON.stringify(expression)+'){eval_ret=('+implementation+');console.log("DINO_DIRECT '+label+'")}'
 ).join('')+'else{'+needle+'}';
 const engineBody=mode==='strict-direct'?original.replace(needle,direct):original;
 const html=await fs.readFile(path.join(root,'index.html'),'utf8');
 assert.ok(html.includes(engine)&&html.includes(manifest),'pinned V53 product');
 const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.bin':'application/octet-stream','.png':'image/png','.wasm':'application/wasm','.svg':'image/svg+xml','.txt':'text/plain'};
 const server=http.createServer(async(req,res)=>{
   try{
    const url=new URL(req.url,'http://127.0.0.1');
    const name=decodeURIComponent(url.pathname==='/das-wehr/'?'index.html':url.pathname.replace(/^\/das-wehr\//,''));
    assert.ok(name&&!name.includes('/')&&!name.includes('\\')&&!name.includes('..'));
    const body=name===engine?Buffer.from(engineBody):await fs.readFile(path.join(root,name));
    res.setHeader('Content-Type',mime[path.extname(name)]||'application/octet-stream');
    res.setHeader('Cache-Control','no-store');
    if(mode!=='control')res.setHeader('Content-Security-Policy',policy);
    res.end(body);
   }catch(e){res.statusCode=404;res.end('Not found')}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 const report={kind,mode,csp:mode==='control'?null:policy,engine,manifest,stage:'launch',status:'failed',console:[],pageErrors:[]};
 let browser,page;
 const view={width:960,height:600};
 async function state(label){
  const value=await bounded(page.evaluate(()=>({focus:document.hasFocus(),active:document.activeElement?.id,lock:document.pointerLockElement?.id||null,touch:navigator.maxTouchPoints,coarse:matchMedia('(pointer: coarse)').matches,canvas:[document.getElementById('canvas').width,document.getElementById('canvas').height],probe:window.__desktopProbe})),90000,label);
  report[label]=value;
  return value;
 }
 async function screen(name){
  const png=await page.screenshot({path:path.join(output,name+'.png'),timeout:90000});
  return PNG.sync.read(png);
 }
 async function waitSlot(predicate,label){
  const end=Date.now()+120000;let last=null;
  do{
   const data=await bounded(page.evaluate(readSlot),Math.min(90000,Math.max(1,end-Date.now())),label);
   last=decode(data);
   if(last&&predicate(last))return last;
   await delay(350);
  }while(Date.now()<end);
  throw Error(label+' no matching checkpoint: '+JSON.stringify(last));
 }
 async function frames(n){
  await bounded(page.evaluate(n=>new Promise(resolve=>{function tick(){if(--n<=0)resolve();else requestAnimationFrame(tick)}requestAnimationFrame(tick)}),n),90000,'render heartbeat');
 }
 try{
  browser=await pw[kind].launch(kind==='chromium'?{headless:false,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}:{headless:false,firefoxUserPrefs:{'webgl.disabled':false,'webgl.force-enabled':true}});
  report.browserVersion=browser.version();
  const context=await browser.newContext({viewport:view,screen:view,isMobile:false,hasTouch:false,deviceScaleFactor:1,locale:'de-DE'});
  await context.addInitScript(()=>{
    const p=window.__desktopProbe={keys:0,mouse:0,frames:0,locks:0,violations:[]};
    document.addEventListener('securitypolicyviolation',e=>{if(p.violations.length<20)p.violations.push({directive:e.effectiveDirective,blocked:e.blockedURI,source:e.sourceFile,line:e.lineNumber})});
    document.addEventListener('pointerlockchange',()=>p.locks++);
    window.addEventListener('keydown',e=>{if(['KeyW','KeyA','KeyS','KeyD','Escape'].includes(e.code))p.keys++},true);
    window.addEventListener('mousemove',e=>{if(e.movementX||e.movementY)p.mouse++},true);
    function raf(){p.frames++;requestAnimationFrame(raf)}requestAnimationFrame(raf);
  });
  page=await context.newPage();await page.bringToFront();
  page.on('console',m=>{const s=m.text().slice(0,1000);if(report.console.length<60&&(/Godot Engine|OpenGL|EvalError|DINO_DIRECT|Content Security|Refused|SCRIPT ERROR|ERROR:/.test(s)||m.type()==='error'))report.console.push({type:m.type(),text:s})});
  page.on('pageerror',e=>report.pageErrors.push(String(e).slice(0,1000)));
  page.on('crash',()=>report.pageErrors.push('page crashed'));
  const r=await page.goto(origin+'/das-wehr/?lang=de',{waitUntil:'domcontentloaded'});
  assert.equal(r.status(),200);
  report.responseCsp=(await r.allHeaders())['content-security-policy']||null;
  await page.locator('#play').click({timeout:30000});
  await page.waitForSelector('#launch[hidden]',{state:'attached',timeout:120000});
  await frames(3);
  const initial=await state('afterLaunch');
  assert.equal(initial.touch,0,'true desktop context');
  assert.equal(initial.coarse,false);
  const image=await screen('01-after-launch');
  // The actual desktop menu button from wehr.gd: center x, y=.63*height,
  // height 52 design units, dark teal #20424c. Detect it before clicking.
  const y=Math.round(view.height*.63+26*view.height/900);
  let panelPixels=0;
  for(let dx=-65;dx<=-30;dx++){
    const i=(y*image.width+Math.round(view.width/2)+dx)*4;
    const [r,g,b]=image.data.subarray(i,i+3);
    if((Math.abs(r-32)<9&&Math.abs(g-66)<9&&Math.abs(b-76)<9)||(Math.abs(r-49)<9&&Math.abs(g-89)<9&&Math.abs(b-98)<9))panelPixels++;
  }
  report.menu={expectedCenter:[view.width/2,y],panelPixels};
  report.stage='campaign start';
  assert.ok(panelPixels>8,'desktop start button is actually visible');
  await page.mouse.click(view.width/2,y);
  const before=await waitSlot(()=>true,'campaign start');
  report.before=before;
  await frames(3);
  const playing=await state('afterStart');
  await screen('02-after-start');
  report.stage='movement and look';
  await page.keyboard.down('w');
  try{await frames(12);await delay(500)}finally{await page.keyboard.up('w')}
  await page.mouse.move(view.width/2+45,view.height/2,{steps:2});
  await page.mouse.move(view.width/2+95,view.height/2+12,{steps:2});
  await frames(3);
  await state('afterInput');
  await screen('03-after-input');
  await page.keyboard.press('Escape');
  report.after=await waitSlot(s=>Math.hypot(s.x-before.x,s.z-before.z)>.10||Math.abs(s.yaw-before.yaw)>.01,'pause after desktop input');
  report.movement=Math.hypot(report.after.x-before.x,report.after.z-before.z);
  report.yawChange=Math.atan2(Math.sin(report.after.yaw-before.yaw),Math.cos(report.after.yaw-before.yaw));
  await state('afterPause');
  await screen('04-after-pause');
  assert.ok(report.movement>.10,'actual saved WASD displacement');
  assert.ok(Math.abs(report.yawChange)>.01,'actual saved mouse yaw');
  assert.deepEqual(report.pageErrors,[]);
  report.stage='complete';report.status='passed';
 }catch(e){report.error=String(e);if(page&&!page.isClosed()){
   try{await state('failureState')}catch(_){}
   try{await bounded(screen('99-failure'),15000,'failure screenshot')}catch(_){}
 }}
 finally{
  await fs.writeFile(path.join(output,'result.json'),JSON.stringify(report,null,2));
  console.log('V53_DESKTOP_DIAGNOSTIC '+JSON.stringify(report));
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
 }
 if(report.status!=='passed')process.exitCode=1;
}
run().catch(e=>{console.error(e);process.exitCode=1});
