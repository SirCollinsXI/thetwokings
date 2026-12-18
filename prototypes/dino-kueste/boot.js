(async()=>{
  const canvas=document.querySelector('canvas'),info=document.querySelector('#subtitle');
  const lang=document.documentElement.lang;
  const t=(de,en,zh)=>lang==='en'?en:lang==='zh'?zh:de;
  function fit(){
    const area=Math.max(1,canvas.clientWidth*canvas.clientHeight);
    const scale=Math.min(1.65,devicePixelRatio||1,Math.sqrt(([520000,1000000,2000000][window.Saddle3D?.quality]??1000000)/area));
    const w=Math.round(canvas.clientWidth*scale),h=Math.round(canvas.clientHeight*scale);
    if(w>0&&h>0&&(canvas.width!==w||canvas.height!==h)){canvas.width=w;canvas.height=h}
  }
  document.querySelector("#quality")?.addEventListener("change",()=>requestAnimationFrame(fit));new ResizeObserver(fit).observe(canvas);fit();
  function fail(error){
    console.error(error);
    document.querySelector('#card').hidden=false;
    document.querySelector('#choices').hidden=true;
    document.querySelector('#hud').hidden=true;
    document.querySelector('#reload').hidden=false;
    info.textContent=t('Öffne die Strecke mit WebGL 2 in Safari oder Chrome und lade neu.','Open with WebGL 2 in Safari or Chrome and reload.','请在支持 WebGL 2 的 Safari 或 Chrome 中重新加载。');
  }
  canvas.addEventListener('webglcontextlost',()=>fail('WebGL context lost'));
  try{
    const missing=Engine.getMissingFeatures({threads:false});
    if(missing.length||!window.DecompressionStream)throw Error(missing.join(', ')||'gzip');
    const text=info.textContent;
    const engine=new Engine({executable:'/das-wehr/index',mainPack:'coast.zip',canvas,
      canvasResizePolicy:0,focusCanvas:false,locale:lang,fileSizes:{'/das-wehr/index.wasm':39514754},
      onProgress(loaded,total){
        if(total&&document.body.dataset.scene==='loading')info.textContent=text+' '+Math.min(100,Math.floor(100*loaded/total))+' %';
      }});
    await engine.startGame();
    fit();
    setTimeout(()=>{if(document.body.dataset.scene==='loading')fail('Godot startup timeout')},30000);
  }catch(err){fail(err)}
})();
