"use strict";
const assert=require("node:assert/strict");
const {chromium,webkit}=require("playwright");
const engine=process.env.ENGINE||"chromium";
const origin=(process.env.WILSON_ORIGIN||"http://127.0.0.1:8765").replace(/\/$/,"");
const base=origin+"/wilson-lernlabor/";
const labels={de:"Rückstromsperren · Interaktives Labor",en:"Non-return valves · Interactive lab",zh:"止逆阀 · 交互实验室"};
const setRange=(page,id,value)=>page.locator("#"+id).evaluate((el,v)=>{el.value=String(v);el.dispatchEvent(new Event("input",{bubbles:true}));},value);
const ballCenter=page=>page.locator('#ballDrawing [data-part="ball"]').evaluate(el=>{
 const box=el.getBoundingClientRect();return {x:box.x+box.width/2,y:box.y+box.height/2,width:box.width,height:box.height};
});
async function assertSeatContact(page,closed){
 const geometry=await page.locator("#ballDrawing").evaluate(svg=>{
  const b=svg.querySelector('[data-part="ball"]'),s=svg.querySelector('[data-part="seat"]');
  const n=key=>Number(b.getAttribute(key));
  return {x:n("cx"),y:n("cy"),r:n("r"),seatX:Number(s.dataset.contactX),opening:Number(s.dataset.openingRadius),axis:Number(s.dataset.axisY)};
 });
 for(const sign of [-1,1]){
  const distance=Math.hypot(geometry.x-geometry.seatX,geometry.y-(geometry.axis+sign*geometry.opening));
  if(closed)assert(Math.abs(distance-geometry.r)<1e-6,"Ball must touch both seat lips, without a gap or overlap");
  else assert(distance>geometry.r,"Open ball must have clearance from its seat");
 }
}
async function assertFlowAvoidsBall(page){
 const clearance=await page.locator("#ballDrawing").evaluate(svg=>{
  const ball=svg.querySelector('[data-part="ball"]'),matrix=ball.getScreenCTM();
  const center=new DOMPoint(Number(ball.getAttribute("cx")),Number(ball.getAttribute("cy"))).matrixTransform(matrix);
  const radius=ball.getBoundingClientRect().width/2;
  let minimum=Infinity;
  for(const path of svg.querySelectorAll(".melt-flow")){
   if(path.getBoundingClientRect().width===0||getComputedStyle(path).visibility==="hidden")continue;
   const length=path.getTotalLength(),transform=path.getScreenCTM();
   for(let i=0;i<=200;i++){
    const point=path.getPointAtLength(length*i/200);
    const screen=new DOMPoint(point.x,point.y).matrixTransform(transform);
    minimum=Math.min(minimum,Math.hypot(screen.x-center.x,screen.y-center.y)-radius);
   }
  }
  return minimum;
 });
 assert(clearance>=-.25,"Melt path must pass around the ball, not through its body (clearance="+clearance+")");
}
async function assertFlow(page,kind,direction){
 const paths=page.locator("#"+kind+"Drawing .melt-flow."+direction+":visible");
 assert(await paths.count()>0,kind+" "+direction+" flow missing");
 for(const path of await paths.all()){
  assert.notEqual(await path.getAttribute(direction==="forward"?"marker-end":"marker-start"),null);
  assert(await path.evaluate(el=>el.getPointAtLength(0).x<el.getPointAtLength(el.getTotalLength()).x),"Melt path must run from screw side to reservoir before reversing the marker");
 }
}
async function assertBallVisible(page){
 const ball=page.locator('#ballDrawing [data-part="ball"]');
 assert.equal(await ball.count(),1,"One explicit moving ball must be present");
 assert.equal(await ball.evaluate(el=>el.tagName.toLowerCase()),"circle");
 assert(await ball.isVisible());
 const b=await ballCenter(page);
 assert(b.width>=24,"Ball must be recognisable at the narrowest viewport");
 assert(Math.abs(b.width-b.height)<1,"Ball cross-section must remain circular");
 const description=(await page.locator("#ballDrawing desc").textContent()).trim();
 assert(description.length>0&&!/^ballDesc/.test(description),"Cross-section requires a translated accessible description");
}
(async()=>{
 const browser=await ({chromium,webkit}[engine]).launch();
 try {
  for(const lang of ["de","en","zh"])for(const mode of ["desktop","touch","touchReduced"]){
   const mobile=mode!=="desktop";
   const ctx=await browser.newContext({viewport:mobile?{width:mode==="touchReduced"?320:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile,reducedMotion:mode==="touchReduced"?"reduce":"no-preference"});
   try {
    const page=await ctx.newPage(),errors=[];
    page.on("pageerror",e=>errors.push(String(e)));
    const click=async locator=>mobile?locator.tap():locator.click();
    await page.goto(base+"?lang="+lang+"#lab/explore/screw");
    const detail=page.locator(".part-reading:has(a[href*='rsp-labor.html']):visible").first();
    await detail.waitFor({state:"visible"});
    if(!await detail.evaluate(el=>el.open))await click(detail.locator("summary"));
    const link=detail.locator("a[href*='rsp-labor.html']");
    assert.equal(await link.textContent(),labels[lang]);
    assert.equal(await link.getAttribute("target"),"_blank");
    const startUrl=page.url(),popup=page.waitForEvent("popup");
    if(mobile)await link.tap();else {await link.focus();await page.keyboard.press("Enter");}
    const lab=await popup;lab.on("pageerror",e=>errors.push(String(e)));
    await lab.waitForLoadState("domcontentloaded");
    assert.equal(await lab.locator("#lang").inputValue(),lang);
    assert.equal(await lab.locator("#ballState").getAttribute("data-state"),"open");
    await assertBallVisible(lab);
    await assertSeatContact(lab,false);
    assert.equal(await lab.locator("#ballStroke").inputValue(),await lab.locator("#ringStroke").inputValue(),"The initial comparison must use equal travel");
    const shortTravel=await ballCenter(lab);
    // Deliberately change one teaching assumption, rather than assigning a design disadvantage by default.
    await setRange(lab,"ballStroke",2.4);
    assert((await ballCenter(lab)).x>shortTravel.x,"Changing ball travel must change the drawn lift");
    await assertFlow(lab,"ball","forward");await assertFlow(lab,"ring","forward");
    await assertFlowAvoidsBall(lab);
    const animation=await lab.locator("#ballDrawing .melt-flow:visible").first().evaluate(el=>getComputedStyle(el).animationName);
    if(mode==="touchReduced")assert.equal(animation,"none");else assert.notEqual(animation,"none");
    const open=await ballCenter(lab);
    await click(lab.locator("[data-phase=inject]"));
    await setRange(lab,"time",20);
    assert.equal(await lab.locator("#ballState").getAttribute("data-state"),"closing");
    const closing=await ballCenter(lab);
    assert(closing.x<open.x,"The ball must move rearwards towards its seat");
    assert.equal(await lab.locator("#ringState").getAttribute("data-state"),"sealed");
    assert.equal(await lab.locator("#ringDrawing .melt-flow:visible").count(),0);
    await assertFlow(lab,"ball","reverse");
    await assertFlowAvoidsBall(lab);
    await setRange(lab,"time",60);
    assert.equal(await lab.locator("#ballState").getAttribute("data-state"),"sealed");
    assert.equal(await lab.locator("#ballDrawing .melt-flow:visible").count(),0,"Ideal closed seat must not show a bypass stream");
    const closed=await ballCenter(lab);
    assert(closed.x<closing.x);
    await assertSeatContact(lab,true);
    await click(lab.locator("[data-phase=hold]"));
    await setRange(lab,"ballLeak",.05);
    assert.equal(await lab.locator("#ballLeakValue").textContent(),lang==="de"?"0,05 g/s":"0.05 g/s");
    assert.equal(await lab.locator("#ballState").getAttribute("data-state"),"leaking");
    await assertFlow(lab,"ball","reverse");
    await setRange(lab,"ringLeak",.6);
    assert.equal(await lab.locator("#ringState").getAttribute("data-state"),"leaking");
    await assertFlow(lab,"ring","reverse");
    assert.equal(await lab.locator("#shotRows tr").count(),10);
    const next=lang==="de"?"en":lang==="en"?"zh":"de";
    await lab.locator("#lang").selectOption(next);
    assert.equal(await lab.locator("#ringLeak").inputValue(),"0.6");
    assert.equal(await lab.locator("html").getAttribute("lang"),next);
    await click(lab.locator("[data-answer=right]"));
    assert.equal(await lab.locator("#quizFeedback").getAttribute("data-result"),"correct");
    const table=lab.locator("details:has(#shotRows)");
    await click(table.locator("summary"));
    assert(await lab.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"Expanded table must fit the viewport");
    await click(lab.locator("#reset"));
    assert.equal(await lab.locator("#lang").inputValue(),next,"Reset must preserve the selected language");
    assert.equal(await lab.locator("#ballState").getAttribute("data-state"),"open");
    assert.equal(await lab.locator("#ballLeak").inputValue(),"0");
    assert.equal(await lab.locator("#ringLeak").inputValue(),"0");
    assert.equal(await lab.locator("#ballStroke").inputValue(),await lab.locator("#ringStroke").inputValue());
    assert.equal(await lab.locator("#quizFeedback").textContent(),"");
    assert(await lab.locator("#play").isDisabled());
    // Native keyboard slider control and a real play/pause sequence, once per engine.
    if(lang==="de"&&mode==="desktop"){
     await click(lab.locator("[data-phase=inject]"));
     await lab.locator("#time").focus();await lab.keyboard.press("End");
     assert.equal(await lab.locator("#time").inputValue(),"800");
     await click(lab.locator("#play"));
     await lab.waitForFunction(()=>Number(document.getElementById("time").value)>0&&Number(document.getElementById("time").value)<800);
     await click(lab.locator("#play"));
     const paused=await lab.locator("#time").inputValue();
     await lab.waitForTimeout(100);
     assert.equal(await lab.locator("#time").inputValue(),paused,"Pause must stop the timeline");
    }
    const back=new URL(await lab.locator("#backToLab").getAttribute("href"),lab.url());
    assert.equal(back.searchParams.get("lang"),next);assert.equal(back.hash,"#lab/explore/screw");assert.equal(page.url(),startUrl);
    await click(lab.locator("#backToLab"));
    await lab.locator(".part-reading:has(a[href*='rsp-labor.html']):visible").first().waitFor({state:"visible"});
    assert.equal(page.url(),startUrl);
    assert.deepEqual(errors,[]);
    console.log("PASS",engine,lang,mode);
   }finally{await ctx.close();}
  }
  const direct=await browser.newPage();
  try{
   for(const lang of ["de","en","zh","invalid"]){
    await direct.goto(base+"rsp-labor.html?lang="+lang);
    assert.equal(await direct.locator("html").getAttribute("lang"),lang==="invalid"?"de":lang);
    assert(await direct.locator("#returnNav").isHidden());
    await assertBallVisible(direct);
   }
  }finally{await direct.close();}
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
