"use strict";
const assert=require("node:assert/strict");
const {chromium,webkit}=require("playwright");
const engine=process.env.ENGINE||"chromium";
const origin=(process.env.WILSON_ORIGIN||"http://127.0.0.1:8765").replace(/\/$/,"");
const base=origin+"/wilson-lernlabor/";
const labels={de:"Rückstromsperren · Interaktives Labor",en:"Non-return valves · Interactive lab",zh:"止逆阀 · 交互实验室"};
(async()=>{
 const browser=await ({chromium,webkit}[engine]).launch();
 try {
  for(const lang of ["de","en","zh"])for(const mode of ["desktop","touch","touchReduced"]){
   const mobile=mode!=="desktop";
   const ctx=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile,reducedMotion:mode==="touchReduced"?"reduce":"no-preference"});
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
    assert.equal(await lab.locator("#ballDrawing .melt-flow.forward").count(),1);
    assert.equal(await lab.locator("#ringDrawing .melt-flow.forward").count(),1);
    assert.equal(await lab.locator("#ballDrawing .melt-flow").evaluate(el=>getComputedStyle(el).animationName),mode==="touchReduced"?"none":"move");
    await (mobile?lab.locator("[data-phase=inject]").tap():lab.locator("[data-phase=inject]").click());
    await lab.locator("#time").evaluate(el=>{el.value="20";el.dispatchEvent(new Event("input",{bubbles:true}));});
    assert.equal(await lab.locator("#ballState").getAttribute("data-state"),"closing");
    assert.equal(await lab.locator("#ringState").getAttribute("data-state"),"sealed");
    assert.equal(await lab.locator("#ringDrawing .melt-flow").count(),0);
    assert.equal(await lab.locator("#ballDrawing .melt-flow.reverse").count(),1);
    await (mobile?lab.locator("[data-phase=hold]").tap():lab.locator("[data-phase=hold]").click());
    await lab.locator("#ringLeak").evaluate(el=>{el.value=".6";el.dispatchEvent(new Event("input",{bubbles:true}));});
    assert.equal(await lab.locator("#ringState").getAttribute("data-state"),"leaking");
    assert.equal(await lab.locator("#ringDrawing .melt-flow.reverse").count(),1);
    assert.equal(await lab.locator("#shotRows tr").count(),10);
    const next=lang==="de"?"en":lang==="en"?"zh":"de";
    await lab.locator("#lang").selectOption(next);
    assert.equal(await lab.locator("#ringLeak").inputValue(),"0.6");
    assert.equal(await lab.locator("html").getAttribute("lang"),next);
    await (mobile?lab.locator("[data-answer=right]").tap():lab.locator("[data-answer=right]").click());
    assert.equal(await lab.locator("#quizFeedback").getAttribute("data-result"),"correct");
    assert(await lab.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    const back=new URL(await lab.locator("#backToLab").getAttribute("href"),lab.url());
    assert.equal(back.searchParams.get("lang"),next);assert.equal(back.hash,"#lab/explore/screw");assert.equal(page.url(),startUrl);
    await lab.locator("#backToLab").click();
    await lab.locator(".part-reading:has(a[href*='rsp-labor.html']):visible").first().waitFor({state:"visible"});
    assert.equal(page.url(),startUrl);
    assert.deepEqual(errors,[]);
    console.log("PASS",engine,lang,mode);
   }finally{await ctx.close();}
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
