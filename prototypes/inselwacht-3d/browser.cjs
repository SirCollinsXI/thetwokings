'use strict';
const {chromium}=require('playwright-core');
const delay = ms => new Promise(resolve=>setTimeout(resolve,ms));
async function gameTest(){
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 let coord, history=[], errors=[];
 page.on('console',e=>{
   const line=e.text();
   if(line.startsWith('MAP3D ')) { coord=JSON.parse(line.slice(6)); console.log('Resized',coord.aspect); return; }
   console.log(line.slice(0,240));
   if(/SCRIPT ERROR|^ERROR:|RuntimeError|Parse Error/.test(line)) errors.push(line);
   history.push(line);
 });
 page.on('pageerror',err=>{errors.push(err.message);console.error(err.message)});
 async function until(fn,desc){
   for(let i=0;i<240;i++){
     if(errors.length) throw Error(errors.join(' '));
     if(fn())return;
     await delay(200);
   }
   throw Error('Timed out: '+desc);
 }
 const wait=s=>until(()=>history.some(x=>x.includes(s)),s);
 const snap=async name=>{
   await delay(350);
   const img=await page.screenshot({path:'insel-'+name+'.jpg',type:'jpeg',quality:80});
   if(name==='hoch'||name==='quer'||name==='sieg') console.log('PREVIEW-'+name+' '+img.toString('base64'));
 };
 async function tap(id){
   const {width:w,height:h}=page.viewportSize();
   const [u,v]=Array.isArray(id)?id:coord[id];
   await page.touchscreen.tap(u*w,v*h); await delay(225);
 }
 async function wall(){
   for (const z of [-1,0,1]) for(let i=0;i<2;i++) await tap('p0,'+z);
 }
 try{
   await page.goto('http://127.0.0.1:8080/prototypes/inselwacht-3d/?qa=1');
   await wait('INSEL3D READY');
   await page.locator('main').waitFor({state:'hidden',timeout:12000});
   await until(()=>coord && coord.aspect<.55,'portrait');
   await snap('hoch');
   await tap('help');await tap([.5,.65]);await tap('audio');
   await tap('0'); await wall();
   await tap('launch');
   await wait('INSEL3D ATTACK 6');
   await wait('INSEL3D RESULT false 6');
   await snap('erde');
   await tap([.72,.95]); await tap('clear');
   await page.setViewportSize({width:844,height:390});
   await until(()=>coord && coord.aspect>2,'landscape');
   await tap('2'); await wall();
   await snap('quer');
   await tap('launch');
   await wait('INSEL3D RESULT true 30');
   await snap('sieg');
   history=[];
   await tap([.37,.90]);
   await wait('INSEL3D ATTACK 30 -1 true');
   await tap([.37,.90]);
   await wait('INSEL3D RESULT true 30');
   if(errors.length) throw Error(errors.join(' '));
   console.log('PASS mobile build, breach, rotate, win and replay');
 } finally {await browser.close();}
}
gameTest().catch(err=>{console.error(err);process.exitCode=1;});
