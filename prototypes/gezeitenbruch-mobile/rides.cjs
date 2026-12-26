'use strict';
// Run next to Franken.html using node rides.cjs chromium or node rides.cjs webkit.
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const engine=process.argv[2]||'chromium';

function testRide({language,swap}){
 const check=(v,msg)=>{if(!v)throw new Error([innerWidth,innerHeight,language,swap,msg].join(' '))};
 muted=true;garage.solo=true;lang=language;ride();
 if(mirrored!==swap)$('flip').click();
 const rect=id=>$(id).getBoundingClientRect();
 const ids=['veerL','straight','veerR','brake','coast','gas'];
 for(const id of ids){
  const box=rect(id);
  check(box.width>=42&&box.height>=42&&box.left>=0&&box.right<=innerWidth+1&&box.top>0&&box.bottom<=innerHeight+1,'invalid hit area '+id+' '+JSON.stringify(box));
  check(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)===$(id),'covered '+id)
 }
 check((rect('veerL').left>rect('gas').left)===swap,'inverted layout');
 check($('coast').textContent===({de:'Rollen',en:'Coast',zh:'滑行'})[language],'missing translation');
 const send=(n,type,target,bound)=>{
  const box=rect(target);
  $(bound||target).dispatchEvent(new PointerEvent('pointer'+type,{bubbles:true,cancelable:true,pointerType:'touch',pointerId:n,clientX:box.left+box.width/2,clientY:box.top+box.height/2,button:0}))
 };
 send(1,'down','straight');send(2,'down','gas');
 send(2,'move','brake','gas');send(1,'move','veerL','straight');
 check(held('left')&&held('brake')&&!held('gas'),'cannot brake and steer');
 send(2,'cancel','gas');check(held('left')&&!held('brake'),'cancel leaked');
 send(1,'up','straight');check(!tips.size,'stuck key');
 send(1,'down','straight');send(2,'down','gas');
 let n=0,last='',pedal='';
 while(phase==='ride'&&n++<10000){
  const q=rideTarget(),turn=q.distance<=q.lift;
  const dir=turn?(q.dir<0?'veerL':'veerR'):'straight';
  const power=turn?'coast':'gas';
  if(last!==dir){send(1,'move',dir,'straight');last=dir}
  if(pedal!==power){send(2,'move',power,'gas');pedal=power}
  update(step);
  if(n%35===0)draw()
 }
 check(phase==='pass'&&clean===6&&!tips.size&&vfrMotion.elapsed===n,'failed ride '+n+' '+clean);
 return n
}
function seam(){
 muted=true;garage.solo=true;ride();
 const frame=(index,z)=>{
  tourScene=index;meters=z;curve=index===1?3:0;draw();
  return new Uint32Array(g.getImageData(0,0,384,216).data.buffer)
 };
 const a=frame(1,leg),b=frame(2,0);
 let different=0;
 for(let i=0;i<a.length;i++)if(a[i]!==b[i])different++;
 if(different>128)throw new Error('Tunnel seam pixels changed '+different);
 return different
}
async function rides(){
 const browser=await require('playwright-core')[engine].launch({headless:true});
 try{
  const page=await browser.newPage({isMobile:true,hasTouch:true});
  const errors=[];page.on('pageerror',err=>errors.push(err.message));
  await page.addInitScript(()=>window.requestAnimationFrame=()=>1);
  await page.goto(pathToFileURL(path.join(__dirname,'Franken.html')).href);
  await page.evaluate(()=>document.getElementById('family').click());
  const ticks=new Set();
  for(const [width,height,language] of [[320,568,'de'],[390,844,'en'],[844,390,'zh'],[568,320,'de']]){
   await page.setViewportSize({width,height});
   for(const swap of [false,true])ticks.add(await page.evaluate(testRide,{language,swap}))
  }
  if(ticks.size!==1||errors.length)throw Error('Ride consistency '+[...ticks]+' '+errors.join('\n'));
  console.log(engine,'PASS 8 two-thumb rides, 6/6 turns, ticks',...ticks,'seam pixels',await page.evaluate(seam))
 }finally{await browser.close()}
}
module.exports=rides;
if(require.main===module)rides().catch(err=>{console.error(err);process.exitCode=1});
