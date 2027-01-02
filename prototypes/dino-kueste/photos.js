/* Automatic in-game snapshots. Only Godot's JPEG bytes enter the local album. */
(() => {
  'use strict';
  const trigger=document.getElementById('album');
  const lang=new URL(location.href).searchParams.get('lang')||document.documentElement.lang;
  const t=(de,en,zh)=>lang==='en'?en:lang==='zh'?zh:de;
  const title=t('Küstenalbum','Coast album','海岸相册');
  const photo=t('Erinnerungsfoto','Riding photo','骑行纪念照');
  const routes=[t('Strand','Beach','沙滩'),t('Dschungel','Jungle','丛林'),t('Vulkan','Volcano','火山')];
  const storageKey='ttk.coast.photos.v1';
  const valid=s=>typeof s==='string'&&s.length>80&&s.length<=1600000&&
    s.length%4===0&&s.startsWith('/9j/')&&/^[A-Za-z0-9+/]+={0,2}$/.test(s);
  let gallery=[],lastRun=null,best=-Infinity,pending=false,saved=0;
  try{
    const previous=JSON.parse(localStorage.getItem(storageKey));
    if(Array.isArray(previous))gallery=previous.slice(0,4).filter(item=>item&&valid(item.jpeg)
      &&Number.isSafeInteger(item.time)&&item.time>0&&item.time<8640000000000000);
    saved=gallery.length;
  }catch{/* Private browsing may disable persistent storage entirely. */}
  function persist(){
    if(!pending)return;
    pending=false;
    // Leave room for the rest of the site and let the newest shot win.
    for(let n=gallery.length;n>0;n--){
      const items=gallery.slice(0,n);
      if(items.reduce((sum,p)=>sum+p.jpeg.length,0)>850000)continue;
      try{
        localStorage.setItem(storageKey,JSON.stringify(items));
        saved=n;
        return;
      }catch{/* Try retaining fewer images. */}
    }
    saved=0;
  }
  function store(jpeg,rank=0){
    if(!valid(jpeg))return false;
    const run=window.Saddle3D?.roundId;
    if(run!=null&&run===lastRun){
      if(rank<best)return false;
      gallery.shift();
    }
    lastRun=run;best=rank;
    gallery.unshift({jpeg,time:Date.now(),route:window.Saddle3D?.route??0});
    gallery=gallery.slice(0,4);
    if(!pending){
      pending=true;
      if(window.requestIdleCallback)requestIdleCallback(persist,{timeout:1200});
      else setTimeout(persist,100);
    }
    document.dispatchEvent(new CustomEvent('albumchange',{bubbles:true}));
    return true;
  }
  window.Souvenir={store,get available(){return gallery.length>0}};
  addEventListener('pagehide',persist);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)persist()});
  if(!trigger)return;
  trigger.setAttribute('aria-label',title);
  trigger.setAttribute('aria-haspopup','dialog');
  trigger.title=title;
  trigger.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 16 2 6l15-3 .4 2"/><rect x="6" y="8" width="16" height="13" rx="2"/><circle cx="11" cy="12" r="1"/><path d="m7 19 5-4 3 2 3-4 4 4"/></svg>';

  function open(){
    if(!gallery.length||document.getElementById('keepsakes'))return;
    persist();
    const card=document.createElement('dialog');
    card.id='keepsakes';
    card.setAttribute('aria-labelledby','albumTitle');
    card.innerHTML=`
      <style>
        #keepsakes{width:min(590px,100% - var(--edge)*2);padding:12px;
          display:grid;gap:10px;grid-template-areas:'hd' 'picture' 'strip' 'tools'}
        #keepsakes:not([open]){display:none}
        #keepsakes .head,#keepsakes .tools,#keepsakes .strip{display:flex;align-items:center;gap:8px;justify-content:space-between}
        #keepsakes .head{grid-area:hd}
        #keepsakes h2{color:var(--mint);font-size:clamp(18px,4vw,25px)}
        #keepsakes .exit{min-height:44px;width:44px;padding:0;font-size:23px}
        #keepsakes .picture{grid-area:picture;width:100%;height:clamp(150px,100dvh - var(--top) - var(--foot) - 234px,68dvh);
          border-radius:14px;object-fit:contain;background:#051e29}
        #keepsakes .strip{grid-area:strip;justify-content:center}
        #keepsakes .strip button{padding:2px;min-height:46px;width:clamp(45px,16vw,76px);border:2px solid #fff4;border-radius:12px}
        #keepsakes .strip [aria-pressed=true]{border-color:var(--mint)}
        #keepsakes .strip img{width:100%;height:42px;border-radius:8px;object-fit:cover;object-position:50% 34%}
        #keepsakes .tools{grid-area:tools}
        #keepsakes .info{white-space:pre-line;font-size:12px;line-height:1.35;color:#cff1ef}
        #keepsakes a{margin-bottom:4px;padding:0 12px;min-height:44px;border-radius:14px;white-space:nowrap;touch-action:manipulation}
        @media(orientation:landscape) and (max-height:540px){
          #keepsakes{width:min(780px,100% - var(--edge)*2);grid-template-columns:1fr minmax(205px,34%);
            grid-template-areas:'picture hd' 'picture strip' 'picture tools';grid-template-rows:auto 1fr auto}
          #keepsakes .picture{height:calc(100dvh - var(--top) - var(--foot) - 30px)}
          #keepsakes .strip{gap:4px}
          #keepsakes .tools{flex-direction:column;text-align:center}
          #keepsakes h2{font-size:19px}
        }
      </style>
      <div class="head"><h2 id="albumTitle"></h2><button class="exit" autofocus>×</button></div>
      <img class="picture" alt="">
      <div class="strip"></div>
      <div class="tools"><div class="info" aria-live="polite"></div><a class="sun" download></a></div>`;
    const q=s=>card.querySelector(s), strip=q('.strip'), preview=q('.picture'), save=q('a');
    q('h2').textContent=title;
    q('.exit').setAttribute('aria-label',t('Schließen','Close','关闭'));
    q('.exit').onclick=()=>card.close();
    save.textContent=t('Foto sichern','Save photo','保存照片');
    // Keep decoded images and object URLs out of the rendering loop.
    const items=gallery, persisted=saved;
    const urls=items.map(({jpeg})=>{
      const bytes=Uint8Array.from(atob(jpeg),c=>c.charCodeAt(0));
      return URL.createObjectURL(new Blob([bytes],{type:'image/jpeg'}));
    });
    let selected=0;
    function select(i){
      const p=items[i],date=new Date(p.time);
      selected=i;
      const place=routes[p.route]||title;
      const at=date.toLocaleString(lang==='zh'?'zh-CN':lang==='en'?'en-GB':'de-DE',
        {day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
      preview.alt=photo+' · '+place;
      preview.src=save.href=urls[i];
      save.download='TTK-'+date.toISOString().slice(0,19).replace(/[T:]/g,'-')+'.jpg';
      q('.info').textContent=place+' · '+(i+1)+' / '+items.length+'\n'+at+
        (i>=persisted?'\n'+t('Nur für diese Sitzung','This session only','仅限本次会话'):'');
      Array.from(strip.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    }
    urls.forEach((url,i)=>{
      const b=document.createElement('button'), thumb=new Image();
      b.setAttribute('aria-label',photo+' '+(i+1));
      b.onclick=()=>select(i);
      thumb.alt='';thumb.src=url;b.append(thumb);strip.append(b);
    });
    strip.hidden=items.length<2;
    card.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
      e.preventDefault();
      select((selected+(e.key==='ArrowRight'?1:-1)+items.length)%items.length);
    };
    card.onclose=()=>{
      card.remove();
      for(const url of urls)URL.revokeObjectURL(url);
    };
    select(0);
    document.body.append(card);
    card.showModal();
  }
  trigger.addEventListener('click',open);
})();
