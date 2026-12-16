const $ = id => document.getElementById(id);
const words = {
  title:['Skizzenblock','Sketchpad','草图板'],
  back:['‹ Forum','‹ Forum','‹ 论坛'],
  intro:['Zeichne frei oder markiere eine Stelle im Bild. Deine Skizze bleibt auf diesem Gerät und wird beim Neuladen verworfen.','Draw or mark a detail on a picture. Your sketch stays on this device and disappears when you reload.','手绘或在图片上标出细节。草图只保留在本机，刷新页面后会消失。'],
  pen:['Stift','Pen','画笔'], arrow:['Pfeil','Arrow','箭头'], ring:['Ellipse','Oval','椭圆'], tag:['Text','Text','文字'],
  ink:['Schwarz','Black','黑色'], red:['Rot','Red','红色'], blue:['Blau','Blue','蓝色'],
  label:['Text eingeben und ins Bild tippen','Enter a label and tap the drawing','输入文字后点按画布'],
  undo:['Rückgängig','Undo','撤销'], open:['Bild öffnen','Open image','打开图片'],
  remove:['Bild entfernen','Remove image','移除图片'], save:['PNG speichern','Save PNG','保存 PNG'],
  hint:['Foto oder fertige KI-Skizze als JPG, PNG oder WebP öffnen oder einfügen. Maximal 6 MB und 16 Megapixel. Beim Entfernen des Bildes bleiben deine Markierungen erhalten.','Open or paste a photo or an existing AI sketch as JPG, PNG or WebP up to 6 MB and 16 megapixels. Removing the picture keeps your marks.','打开或粘贴照片或已有的 AI 草图。支持 JPG、PNG 和 WebP，最大 6 MB、1600 万像素。移除图片时保留标记。'],
  status:['Vorschau · Der Beitrag enthält noch keinen Bildanhang.','Preview · Images are not attached to posts yet.','预览 · 图片暂时无法随帖子发布。'],
  invalid:['Bitte eine gültige JPG-, PNG- oder WebP-Datei bis 6 MB und 16 Megapixel wählen.','Choose a valid JPG, PNG or WebP up to 6 MB and 16 megapixels.','请选择不超过 6 MB、1600 万像素的有效 JPG、PNG 或 WebP 图片。'],
  full:['Zeichenlimit erreicht. Speichere die Zeichnung oder gehe einen Schritt zurück.','Drawing limit reached. Save or undo a step.','已达到绘图上限，请保存或撤销一步。'],
  failed:['PNG konnte nicht erstellt werden.','PNG export failed.','无法创建 PNG 文件。']
};
const languages = ['de','en','zh'];
const sheet = $('sheet'), ctx = sheet.getContext('2d',{alpha:false});
const W = sheet.width, H = sheet.height;
const colors = {ink:'#172733',red:'#dd322b',blue:'#0b60d0'};
let lang, tool = 'pen', color = colors.ink, current = null, picture = null, busy = false;
let problem = '';
const marks = [];
const t = key => words[key][languages.indexOf(lang)];
function showError(key = '') {
  problem = key;
  $('error').hidden = !key;
  $('error').textContent = key ? t(key) : '';
}
function translate(value) {
  lang = languages.includes(value) ? value : 'de';
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang;
  document.title = t('title') + ' · TheTwoKings';
  $('lang').value = lang;
  $('back').href = '/forum/?lang=' + lang;
  $('back').textContent = t('back');
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
  for (const id of Object.keys(colors)) $(id).setAttribute('aria-label', t(id));
  sheet.setAttribute('aria-label', t('title'));
  showError(problem);
}
translate(new URLSearchParams(location.search).get('lang') || navigator.language.split('-')[0]);
$('lang').onchange = e => translate(e.target.value);

function paint(mark) {
  const {points,type,ink,text} = mark;
  const [x,y] = points[0], [u,v] = points.at(-1);
  ctx.strokeStyle = ctx.fillStyle = ink;
  ctx.lineWidth = 6;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x,y);
  if (type === 'tag') {
    ctx.font = 'bold 43px system-ui,sans-serif';
    const left = Math.max(12, Math.min(x,W-ctx.measureText(text).width-12));
    const top = Math.max(50, Math.min(H-15,y));
    ctx.strokeStyle = 'white';
    ctx.strokeText(text,left,top,W-24);
    ctx.fillText(text,left,top,W-24);
    return;
  }
  if (type === 'pen') {
    for (const p of points) ctx.lineTo(...p);
  } else if (type === 'ring') {
    ctx.beginPath();
    ctx.ellipse((x+u)/2,(y+v)/2,Math.abs(x-u)/2,Math.abs(y-v)/2,0,0,Math.PI*2);
  } else {
    ctx.lineTo(u,v);
    const angle = Math.atan2(v-y,u-x);
    const size = Math.min(34,Math.hypot(u-x,v-y)*.5);
    for (const a of [angle-.46,angle+.46]) {
      ctx.moveTo(u,v);
      ctx.lineTo(u-size*Math.cos(a),v-size*Math.sin(a));
    }
  }
  ctx.stroke();
}
function render() {
  ctx.fillStyle = '#fff';
  ctx.fillRect(0,0,W,H);
  if (picture) ctx.drawImage(picture,0,0);
  for (const mark of marks) paint(mark);
  if (current) paint(current);
  $('undo').disabled = !marks.length || !!current;
  $('remove').disabled = !picture || busy;
  $('open').disabled = busy;
  $('export').disabled = busy || !!current || (!picture && !marks.length);
}
for (const el of document.querySelectorAll('.tool')) el.onclick = () => {
  tool = el.id;
  for (const b of document.querySelectorAll('.tool')) b.setAttribute('aria-pressed',String(b===el));
  $('tagline').hidden = tool !== 'tag';
  if (tool === 'tag') $('label').focus();
};
for (const [id,ink] of Object.entries(colors)) {
  $(id).style.setProperty('--ink',ink);
  $(id).onclick = () => {
    color = ink;
    for (const b of document.querySelectorAll('.color')) b.setAttribute('aria-pressed',String(b.id===id));
  };
}
function coords(e) {
  const box = sheet.getBoundingClientRect();
  const unit = n => Math.max(0,Math.min(1,n));
  return [unit((e.clientX-box.left)/box.width)*W,unit((e.clientY-box.top)/box.height)*H];
}
sheet.onpointerdown = e => {
  if (busy || current || !e.isPrimary || e.button !== 0) return;
  showError();
  if (marks.length >= 200) return showError('full');
  const text = $('label').value.trim();
  if (tool === 'tag' && !text) { $('label').focus(); return; }
  sheet.setPointerCapture(e.pointerId);
  current = {id:e.pointerId,type:tool,ink:color,text:tool==='tag'?text:'',points:[coords(e)]};
  render();
};
function move(e) {
  if (current?.id !== e.pointerId || current.type === 'tag') return;
  const pts = current.points;
  if (current.type === 'pen' && pts.length < 2500) pts.push(coords(e));
  else pts[current.type === 'pen' ? pts.length-1 : 1] = coords(e);
}
sheet.onpointermove = e => {
  if (current?.id !== e.pointerId) return;
  move(e);
  render();
};
sheet.onpointerup = e => {
  if (current?.id !== e.pointerId) return;
  move(e);
  marks.push(current);
  current = null;
  render();
};
sheet.onpointercancel = sheet.onlostpointercapture = e => {
  if (current?.id === e.pointerId) { current = null; render(); }
};
$('undo').onclick = () => { marks.pop(); showError(); render(); };
$('remove').onclick = () => { picture = null; showError(); render(); };
$('open').onclick = () => $('file').click();
$('file').onchange = e => {
  const file = e.target.files[0];
  e.target.value = '';
  if (file) loadImage(file);
};
document.addEventListener('paste', e => {
  const file = e.clipboardData?.files[0];
  if (file && e.target !== $('label')) { e.preventDefault(); loadImage(file); }
});
async function loadImage(file) {
  if (busy || current) return;
  busy = true;
  showError();
  render();
  let bitmap;
  try {
    if (!file.size || file.size > 6000000) throw Error();
    const b = new Uint8Array(await file.slice(0,12).arrayBuffer());
    const prefix = String.fromCharCode(...b);
    const ok = (file.type === 'image/png' && prefix.startsWith('\x89PNG\r\n\x1a\n')) ||
      (file.type === 'image/jpeg' && prefix.startsWith('\xff\xd8\xff')) ||
      (file.type === 'image/webp' && prefix.startsWith('RIFF') && prefix.slice(8)==='WEBP');
    if (!ok) throw Error();
    bitmap = await createImageBitmap(file);
    const {width:w,height:h} = bitmap;
    if (!w || !h || w*h > 16000000) throw Error();
    const layer = document.createElement('canvas');
    layer.width = W; layer.height = H;
    const k = Math.min(W/w,H/h);
    layer.getContext('2d').drawImage(bitmap,(W-w*k)/2,(H-h*k)/2,w*k,h*k);
    picture = layer;
  } catch { showError('invalid'); }
  finally { bitmap?.close(); busy = false; render(); }
}
$('export').onclick = () => {
  showError();
  sheet.toBlob(blob => {
    if (!blob) return showError('failed');
    const link = document.createElement('a');
    link.download = 'TTK-Skizze.png';
    link.href = URL.createObjectURL(blob);
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href),30000);
  },'image/png');
};
render();
