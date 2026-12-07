'use strict';
for(const details of document.querySelectorAll('.jarvis-preview')){
 const mount=details.querySelector('[data-jarvis-preview]');
 if(!mount)continue;
 function toggle(){
  if(!details.open){mount.replaceChildren();return;}
  if(mount.firstChild)return;
  const lang=document.documentElement.lang.startsWith('zh')?'zh':document.documentElement.lang==='en'?'en':'de';
  const frame=document.createElement('iframe');const url=new URL('jarvis-academy/preview.html',document.baseURI);url.searchParams.set('lang',lang);
  frame.src=url.href;frame.title={de:'Interaktives JARVIS 3D-Modell',en:'Interactive JARVIS 3D model',zh:'JARVIS 互动 3D 模型'}[lang];
  mount.append(frame);
 }
 details.addEventListener('toggle',toggle);if(details.open)toggle();
}
