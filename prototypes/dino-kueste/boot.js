(async()=>{
  const canvas=document.querySelector('canvas'),info=document.querySelector('#subtitle');
  const lang=document.documentElement.lang;
  const t=(de,en,zh)=>lang==='en'?en:lang==='zh'?zh:de;
  const game=window.Saddle3D;
  let factor=1,frames=0,elapsed=0,previous=0,fast=0;
  function fit(){
    const area=Math.max(1,canvas.clientWidth*canvas.clientHeight);
    const scale=Math.min(1.65,devicePixelRatio||1,Math.sqrt(([520000,1000000,2000000][game.renderTier]??1000000)*factor/area));
    const w=Math.round(canvas.clientWidth*scale),h=Math.round(canvas.clientHeight*scale);
    if(w>0&&h>0&&(canvas.width!==w||canvas.height!==h)){canvas.width=w;canvas.height=h}
  }
  function reset(){
    game.limit=game.quality;factor=1;frames=elapsed=previous=fast=0;
    requestAnimationFrame(fit);
  }
  // Budget by measured animation frames, independently of the 60 Hz
  // simulation. Hysteresis keeps isolated slow frames from resizing the canvas.
  function adapt(now){
    requestAnimationFrame(adapt);
    const delta=now-previous;previous=now;
    if(document.hidden||game.mode!==1||!game.adaptive||delta<=0||delta>900){frames=elapsed=fast=0;return}
    frames++;elapsed+=delta;
    if(elapsed<2600||frames<7)return;
    const fps=1000*frames/elapsed;
    frames=elapsed=0;
    if(fps<26){
      fast=0;
      if(factor>.64)factor-=.20;
      else if(game.renderTier>0){game.limit=game.renderTier-1;factor=.90}
      else factor=.55;
    }else if(fps>41){
      if(++fast<3)return;
      fast=0;
      if(factor<1)factor=Math.min(1,factor+.15);
      else if(game.renderTier<game.quality){game.limit=game.renderTier+1;factor=.67}
    }else{fast=0;return}
    fit();
  }
  for(const id of ['quality','adaptive'])document.getElementById(id).addEventListener('change',reset);
  new ResizeObserver(fit).observe(canvas);reset();fit();
  requestAnimationFrame(adapt);
  function fail(error){
    console.error(error);
    game.bookOnly();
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
