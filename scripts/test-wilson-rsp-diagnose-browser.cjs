"use strict";
const assert=require("node:assert/strict");
const {chromium,webkit}=require("playwright");
const engine=process.env.ENGINE||"chromium";
const origin=(process.env.WILSON_ORIGIN||"http://127.0.0.1:8765").replace(/\/$/,"");
const base=origin+"/wilson-lernlabor/";
const setRange=(page,id,value)=>page.locator("#"+id).evaluate((el,v)=>{
 el.value=String(v);el.dispatchEvent(new Event("input",{bubbles:true}));
},value);
const metric=async(page,id)=>{
 const raw=await page.locator("#"+id).getAttribute("data-value");
 assert(raw!==null&&raw!=="",id+" lacks a numeric output");
 const value=Number(raw);assert(Number.isFinite(value),id+" is not finite");return value;
};
const close=(actual,expected)=>assert(Math.abs(actual-expected)<1e-6,actual+" != "+expected);
const readings=page=>page.locator("input[id^=bore]").evaluateAll(inputs=>inputs.map(el=>el.value));
(async()=>{
 const browser=await ({chromium,webkit}[engine]).launch();
 try{
  for(const lang of ["de","en","zh"])for(const mobile of [false,true]){
   const context=await browser.newContext({
    viewport:mobile?{width:320,height:844}:{width:1280,height:900},
    isMobile:mobile,hasTouch:mobile,reducedMotion:mobile?"reduce":"no-preference"
   });
   try{
    const page=await context.newPage(),errors=[];
    page.on("pageerror",error=>errors.push(String(error)));
    const click=locator=>mobile?locator.tap():locator.click();
    await page.goto(base+"rsp-diagnose.html?lang="+lang);
    assert.equal(await page.locator("#lang").inputValue(),lang);
    assert.equal(await page.locator("html").getAttribute("lang"),lang);
    assert.deepEqual(await page.locator("[data-t]").evaluateAll(elements=>elements.filter(el=>!el.textContent.trim()||el.textContent.trim()===el.dataset.t).map(el=>el.dataset.t)),[],"Translation keys must not leak into visible text");
    assert(await page.locator("#inputError").isHidden());
    close(await metric(page,"radialGap"),.03);close(await metric(page,"relativeLeak"),1);
    for(const id of ["partsDrawing","wingDrawing","micrometerDrawing","leakDrawing","pressureChart","cushionChart"]){
     assert((await page.locator("#"+id+" title").textContent()).trim().length>0,id+" lacks a title");
     assert((await page.locator("#"+id+" desc").textContent()).trim().length>0,id+" lacks a description");
    }
    for(const part of ["tip","ring","seat"]){
     await click(page.locator('[data-component="'+part+'"]'));
     assert.equal(await page.locator('[data-component="'+part+'"]').getAttribute("aria-pressed"),"true");
     assert(await page.locator('[data-component-part="'+part+'"]').count()>0,part+" is missing from the drawing");
    }
    const originalLeak=await metric(page,"modelLeak");
    for(const count of ["2","3","4"]){
     await page.locator("#wingCount").selectOption(count);
     assert.equal(await page.locator("#wingDrawing [data-wing]").count(),Number(count));
    }
    await page.locator("#carbide").check();
    assert(await page.locator("#wingDrawing [data-carbide]:visible").count()>0);
    close(await metric(page,"modelLeak"),originalLeak);
    await page.locator("#carbide").uncheck();
    assert.equal(await page.locator("#wingDrawing [data-carbide]:visible").count(),0);
    // Both worn -> exhausted reserve; changing only the ring leaves the measured barrel unchanged.
    await click(page.locator("[data-scenario=bothWear]"));
    await setRange(page,"time",3);
    assert.equal(await page.locator("#modelStatus").getAttribute("data-state"),"empty");
    close(await metric(page,"remainingCushion"),0);
    assert(await metric(page,"actualPressure")<400);
    const boreBefore=await readings(page);
    await click(page.locator("#replaceRing"));
    assert.deepEqual(await readings(page),boreBefore);
    close(Number(await page.locator("#ringDiameter").inputValue()),39.94);
    close(await metric(page,"radialGap"),.18);
    assert(await metric(page,"relativeLeak")>200);
    await setRange(page,"time",3);
    close(await metric(page,"actualPressure"),400);
    assert(await metric(page,"remainingCushion")>0);
    assert(await metric(page,"extraTravel")>2);
    assert.equal(await page.locator("#modelStatus").getAttribute("data-state"),"controlled");
    // Selecting another measured location changes the chosen model gap.
    await page.locator("#measurementPosition").selectOption("5");
    close(await metric(page,"radialGap"),.04);
    await page.locator("#measurementPosition").selectOption("2");
    const next=lang==="de"?"en":lang==="en"?"zh":"de";
    await page.locator("#lang").selectOption(next);
    assert.equal(await page.locator("html").getAttribute("lang"),next);
    assert.deepEqual(await readings(page),boreBefore);
    close(await metric(page,"radialGap"),.18);
    const back=new URL(await page.locator("#backToFunction").getAttribute("href"),page.url());
    assert(back.pathname.endsWith("/rsp-labor.html"));assert.equal(back.searchParams.get("lang"),next);
    await click(page.locator("[data-answer=correct]"));
    assert.equal(await page.locator("[data-answer=correct]").getAttribute("aria-pressed"),"true");
    assert((await page.locator("#quizFeedback").textContent()).trim().length>0);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth)<=context.viewportSize().width+1,"Diagnosis page overflows its requested viewport");
    if(lang==="de"&&!mobile){
     await page.locator("#ringDiameter").fill("40.5");
     assert(await page.locator("#inputError").isVisible(),"Impossible ring/bore fit must be explained");
     for(const id of ["radialGap","modelLeak","actualPressure","remainingCushion"]){
      const output=page.locator("#"+id),raw=await output.getAttribute("data-value");
      assert(raw===null||raw===""||!Number.isFinite(Number(raw)),id+" retained a stale model value after invalid input");
      assert(!/\d/.test(await output.textContent()),id+" still displays an old numeric result");
     }
     assert(await page.locator("#play").isDisabled(),"An invalid model must not keep playing");
     assert.equal(await page.locator("[data-model-series]").count(),0,"Invalid inputs must clear stale pressure/cushion curves");
     assert.equal(await page.locator("[data-external-leak]:visible").count(),0,"Invalid inputs must clear the old leak diagram");
    }
    await click(page.locator("#reset"));
    assert(await page.locator("#inputError").isHidden());
    assert.equal(await page.locator("#lang").inputValue(),next);
    close(await metric(page,"radialGap"),.03);close(await metric(page,"relativeLeak"),1);
    assert.equal(await page.locator("#quizFeedback").textContent(),"");
    if(lang==="de"&&!mobile){
     await page.locator("#time").focus();await page.keyboard.press("End");
     close(Number(await page.locator("#time").inputValue()),3);
     await click(page.locator("#play"));
     await page.waitForFunction(()=>Number(document.getElementById("time").value)>0&&Number(document.getElementById("time").value)<3);
     await click(page.locator("#play"));
     const paused=await page.locator("#time").inputValue();
     await page.waitForTimeout(100);
     assert.equal(await page.locator("#time").inputValue(),paused);
    }
    assert.deepEqual(errors,[]);
    console.log("PASS diagnose",engine,lang,mobile?"touch320Reduced":"desktop");
   }finally{await context.close();}
  }
  const page=await browser.newPage();
  try{
   await page.goto(base+"rsp-diagnose.html?lang=unknown");
   assert.equal(await page.locator("html").getAttribute("lang"),"de");
  }finally{await page.close();}
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
