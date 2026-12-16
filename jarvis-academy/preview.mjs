const lang=new URLSearchParams(location.search).get('lang');
const l=['de','en','zh'].includes(lang)?lang:'de';document.documentElement.lang=l==='zh'?'zh-Hans':l;
const status=document.getElementById('status');
try{const {createWorkbench}=await import('./workbench.mjs');const model=createWorkbench(document.getElementById('model'),()=>{});model.setScenario('inspect',true);status.textContent={de:'Ziehen: drehen · Zwei Finger/Mausrad: zoomen',en:'Drag: rotate · Pinch/wheel: zoom',zh:'拖动旋转 · 双指或滚轮缩放'}[l];document.documentElement.dataset.renderer='webgl'}catch(e){status.textContent={de:'3D-Vorschau nicht verfügbar.',en:'3D preview unavailable.',zh:'3D 预览不可用。'}[l];document.documentElement.dataset.renderer='failed'}
