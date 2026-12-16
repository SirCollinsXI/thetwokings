const $ = id => document.getElementById(id);
const words = {
  title:['Skizzenblock','Sketchpad','草图板'],
  back:['‹ Forum','‹ Forum','‹ 论坛'],
  intro:['Zeichne frei oder markiere eine Stelle im Bild. Deine Skizze bleibt auf diesem Gerät und wird beim Neuladen verworfen.','Draw or mark a detail on a picture. Your sketch stays on this device and disappears when you reload.','手绘或在图片上标出细节。草图只保留在本机，刷新页面后会消失。'],
  pen:['Stift','Pen','画笔'], arrow:['Pfeil','Arrow','箭头'], ring:['Ellipse','Oval','椭圆'], tag:['Text','Text','文字'],
  ink:['Schwarz','Black','黑色'], red:['Rot','Red','红色'], blue:['Blau','Blue','蓝色'],
  label:['Text eingeben und ins Bild tippen','Enter a label and tap the drawing','输入文字后点按画布'],
  tools:['Zeichenwerkzeuge','Drawing tools','绘图工具'],
  palette:['Farbe und Stärke','Colour and weight','颜色和粗细'],
  weight:['Strichstärke und Textgröße','Stroke weight and text size','线宽和字号'],
  fine:['Fein','Fine','细'], medium:['Mittel','Medium','中'], thick:['Kräftig','Bold','粗'],
  stylus:['Nur Eingabestift','Stylus only','仅触控笔'],
  stylusHint:['Finger und Maus sind gesperrt. Zum Freigeben „Nur Eingabestift“ ausschalten.','Finger and mouse input is off. Disable “Stylus only” to draw with them.','已禁用手指和鼠标绘图。关闭“仅触控笔”即可恢复。'],
  redo:['Wiederholen','Redo','重做'],
  hide:['Bild ausblenden','Hide photo','隐藏图片'], show:['Bild einblenden','Show photo','显示图片'],
  visiblePhoto:['Das PNG enthält das sichtbare Foto und alle Markierungen.','The PNG includes the visible photo and all annotations.','PNG 包含显示的照片和所有标记。'],
  hiddenPhoto:['Bild ausgeblendet. Das PNG enthält nur die Markierungen auf Weiß.','Photo hidden. The PNG will only contain marks on white.','图片已隐藏。PNG 仅包含白底标记。'],
  drag:['Zieh vom Anfang bis zum Ende der Form.','Drag from the start to the end of the shape.','从图形起点拖到终点。'],
  penHint:['Zeichne frei. Ein Tippen setzt einen Punkt.','Draw freely. Tap once to add a dot.','自由绘制，点按一次即可画点。'],
  help:['Bedienung','Controls','操作提示'],
  shortcuts:['Die Stärke gilt für neue Striche und Texte. „Nur Eingabestift“ schützt vor versehentlichen Handballenstrichen. Strg oder ⌘ mit Z nimmt die letzte Markierung zurück, zusätzlich mit Umschalt stellst du sie wieder her. Esc bricht den aktuellen Strich ab.','Weight affects new strokes and labels. “Stylus only” prevents stray palm marks. Press Ctrl or ⌘ with Z to undo a mark, add Shift to redo. Escape cancels the current stroke.','粗细仅影响新笔画和文字。“仅触控笔”可防止手掌误触。按 Ctrl 或 ⌘ 加 Z 撤销，另加 Shift 重做。按 Esc 取消当前笔画。'],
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
const marks = [], undone = [];
let stylusOnly = false, pictureVisible = true;
const visiblePicture = () => picture && pictureVisible;
const t = key => words[key][languages.indexOf(lang)];
function showError(key = '') {
  problem = key;
  $('error').hidden = !key;
  $('error').textContent = key ? t(key) : '';
}
function guide() {
  const hint = stylusOnly ? 'stylusHint' : tool === 'pen' ? 'penHint' : tool === 'tag' ? 'label' : 'drag';
  $('guide').textContent = [picture && t(pictureVisible ? 'visiblePhoto' : 'hiddenPhoto'), t(hint)].filter(Boolean).join(' ');
  $('visibility').textContent = t(pictureVisible ? 'hide' : 'show');
}
function translate(value) {
  lang = languages.includes(value) ? value : 'de';
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang;
  document.title = t('title') + ' · TheTwoKings';
  $('lang').value = lang;
  $('back').href = '/forum/?lang=' + lang;
  $('back').textContent = t('back');
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
  for (const el of document.querySelectorAll('[data-name]')) {
    el.title = t(el.dataset.name);
    el.setAttribute('aria-label',el.title);
  }
  for (const id of Object.keys(colors)) {
    $(id).title = t(id);
    $(id).setAttribute('aria-label', t(id));
  }
  guide();
  sheet.setAttribute('aria-label', t('title'));
  showError(problem);
}
translate(new URLSearchParams(location.search).get('lang') || navigator.language.split('-')[0]);
$('lang').onchange = e => translate(e.target.value);

function paint(mark) {
  const {points,type,ink,text,weight} = mark;
  const [x,y] = points[0], [u,v] = points.at(-1);
  ctx.strokeStyle = ctx.fillStyle = ink;
  ctx.lineWidth = weight;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x,y);
  if (type === 'tag') {
    const fontSize = weight === 3 ? 32 : weight === 14 ? 68 : 43;
    ctx.font = 'bold '+fontSize+'px system-ui,sans-serif';
    ctx.lineWidth = fontSize/7;
    const left = Math.max(12, Math.min(x,W-ctx.measureText(text).width-12));
    const top = Math.max(fontSize+5, Math.min(H-fontSize*.3,y));
    ctx.strokeStyle = 'white';
    ctx.strokeText(text,left,top,W-24);
    ctx.fillText(text,left,top,W-24);
    return;
  }
  if (type === 'pen') {
    if (points.every(p=>p[0]===x && p[1]===y)) {
      ctx.arc(x,y,weight/2,0,Math.PI*2);
      ctx.fill();
      return;
    }
    for (const p of points) ctx.lineTo(...p);
  } else if (type === 'ring') {
    ctx.beginPath();
    ctx.ellipse((x+u)/2,(y+v)/2,Math.abs(x-u)/2,Math.abs(y-v)/2,0,0,Math.PI*2);
  } else {
    ctx.lineTo(u,v);
    const angle = Math.atan2(v-y,u-x);
    const size = Math.min(Math.max(28,weight*4),Math.hypot(u-x,v-y)*.5);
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
  if (visiblePicture()) ctx.drawImage(picture,0,0);
  for (const mark of marks) paint(mark);
  if (current) paint(current);
  const locked = busy || !!current;
  $('undo').disabled = !marks.length || locked;
  $('redo').disabled = !undone.length || locked;
  $('visibility').hidden = !picture;
  $('visibility').disabled = locked;
  $('remove').disabled = !picture || locked;
  $('open').disabled = locked;
  $('export').disabled = locked || (!visiblePicture() && !marks.length);
}
for (const el of document.querySelectorAll('.tool')) el.onclick = () => {
  tool = el.id;
  for (const b of document.querySelectorAll('.tool')) b.setAttribute('aria-pressed',String(b===el));
  $('tagline').hidden = tool !== 'tag';
  guide();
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
$('stylus').onclick = () => {
  stylusOnly = !stylusOnly;
  $('stylus').setAttribute('aria-pressed',String(stylusOnly));
  guide();
};
sheet.onpointerdown = e => {
  if (stylusOnly && e.pointerType !== 'pen') return;
  if (busy || current || !e.isPrimary || e.button !== 0) return;
  showError();
  if (marks.length >= 200) return showError('full');
  const text = $('label').value.trim();
  if (tool === 'tag' && !text) { $('label').focus(); return; }
  sheet.setPointerCapture(e.pointerId);
  current = {id:e.pointerId,type:tool,ink:color,weight:Number($('weight').value),text:tool==='tag'?text:'',points:[coords(e)]};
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
  const [[x,y],[u,v]=[x,y]] = current.points;
  const tooSmall = (current.type === 'arrow' && Math.hypot(u-x,v-y)<4)
    || (current.type === 'ring' && Math.min(Math.abs(u-x),Math.abs(v-y))<4);
  if (!tooSmall) {
    marks.push(current);
    undone.length = 0;
  } else showError('drag');
  current = null;
  render();
};
function cancel() {
  if (!current) return;
  const {id} = current;
  current = null;
  if (sheet.hasPointerCapture(id)) sheet.releasePointerCapture(id);
  render();
}
sheet.onpointercancel = sheet.onlostpointercapture = e => {
  if (current?.id === e.pointerId) cancel();
};
function historyStep(source,target) {
  if (busy || current || !source.length) return;
  target.push(source.pop());
  showError();
  render();
}
$('undo').onclick = () => historyStep(marks,undone);
$('redo').onclick = () => historyStep(undone,marks);
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && current) { cancel(); return; }
  if (!(e.ctrlKey || e.metaKey) || e.altKey || e.isComposing || e.target.closest('input,select,[contenteditable]')) return;
  const key = e.key.toLowerCase();
  if (key !== 'z' && key !== 'y') return;
  e.preventDefault();
  $(key === 'y' || e.shiftKey ? 'redo' : 'undo').click();
});
$('visibility').onclick = () => {
  pictureVisible = !pictureVisible;
  showError(); guide(); render();
};
$('remove').onclick = () => { picture = null; pictureVisible = true; showError(); guide(); render(); };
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
const MAX_BYTES = 6000000;
const MAX_PIXELS = 16000000;
const textAt = (bytes,start,length) => String.fromCharCode(...bytes.slice(start,start+length));
const u16be = (bytes,at) => bytes[at]*256 + bytes[at+1];
const u16le = (bytes,at) => bytes[at] + bytes[at+1]*256;
const u32be = (bytes,at) => bytes[at]*0x1000000 + bytes[at+1]*0x10000 + bytes[at+2]*0x100 + bytes[at+3];
const u32le = (bytes,at) => bytes[at] + bytes[at+1]*0x100 + bytes[at+2]*0x10000 + bytes[at+3]*0x1000000;
function pngSize(bytes) {
  if (bytes.length < 24 || textAt(bytes,0,8) !== '\x89PNG\r\n\x1a\n' || textAt(bytes,12,4) !== 'IHDR') return null;
  return [u32be(bytes,16),u32be(bytes,20)];
}
function jpegSize(bytes) {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) return null;
  const sof = new Set([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf]);
  let at = 2;
  while (at + 3 < bytes.length) {
    if (bytes[at++] !== 0xff) continue;
    while (at < bytes.length && bytes[at] === 0xff) at++;
    const marker = bytes[at++];
    if (marker === 0xd9 || marker === 0xda) break;
    if (marker === 0x01 || marker >= 0xd0 && marker <= 0xd8) continue;
    if (at + 1 >= bytes.length) return null;
    const length = u16be(bytes,at);
    if (length < 2 || at + length > bytes.length) return null;
    if (sof.has(marker) && length >= 7) return [u16be(bytes,at+5),u16be(bytes,at+3)];
    at += length;
  }
  return null;
}
function webpSize(bytes) {
  if (bytes.length < 20 || textAt(bytes,0,4) !== 'RIFF' || textAt(bytes,8,4) !== 'WEBP') return null;
  let at = 12;
  while (at + 8 <= bytes.length) {
    const type = textAt(bytes,at,4), length = u32le(bytes,at+4), data = at + 8;
    if (length < 0 || data + length > bytes.length) return null;
    if (type === 'VP8X' && length >= 10) {
      return [1+bytes[data+4]+bytes[data+5]*0x100+bytes[data+6]*0x10000,
        1+bytes[data+7]+bytes[data+8]*0x100+bytes[data+9]*0x10000];
    }
    if (type === 'VP8L' && length >= 5 && bytes[data] === 0x2f) {
      const bits = u32le(bytes,data+1);
      return [1+(bits&0x3fff),1+((bits>>>14)&0x3fff)];
    }
    if (type === 'VP8 ' && length >= 10 && textAt(bytes,data+3,3) === '\x9d\x01\x2a') {
      return [u16le(bytes,data+6)&0x3fff,u16le(bytes,data+8)&0x3fff];
    }
    at = data + length + (length&1);
  }
  return null;
}
function imageSize(file,bytes) {
  if (file.type === 'image/png') return pngSize(bytes);
  if (file.type === 'image/jpeg') return jpegSize(bytes);
  if (file.type === 'image/webp') return webpSize(bytes);
  return null;
}
async function loadImage(file) {
  if (busy || current) return;
  busy = true;
  showError();
  render();
  let bitmap;
  try {
    if (!file.size || file.size > MAX_BYTES) throw Error();
    const bytes = new Uint8Array(await file.arrayBuffer());
    const size = imageSize(file,bytes);
    if (!size) throw Error();
    const [w,h] = size;
    if (!w || !h || w*h > MAX_PIXELS) throw Error();
    bitmap = await createImageBitmap(file);
    if (!bitmap.width || !bitmap.height || bitmap.width*bitmap.height > MAX_PIXELS) throw Error();
    const layer = document.createElement('canvas');
    layer.width = W; layer.height = H;
    // Phone pictures may have been rotated during decoding.
    const k = Math.min(W/bitmap.width,H/bitmap.height);
    const dw = bitmap.width*k, dh = bitmap.height*k;
    layer.getContext('2d').drawImage(bitmap,(W-dw)/2,(H-dh)/2,dw,dh);
    picture = layer;
    pictureVisible = true;
    guide();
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

