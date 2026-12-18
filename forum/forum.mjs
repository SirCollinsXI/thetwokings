import {boards, words} from './words.mjs?v=7';
import {recipePhoto} from './recipe-photo.mjs?v=1';

const $ = id => document.getElementById(id);
const query = new URLSearchParams(location.search);
const languages = ['de','en','zh'];
const keys = Object.keys(boards);
const area = keys.includes(query.get('category')) ? query.get('category') : 'all';
const thread = area === 'all' ? '' : query.get('thread') || '';
const page = /^[1-9]\d{0,5}$/.test(query.get('page')) ? Number(query.get('page')) : 1;
let lang = preferredLanguage();
let listing;
let problem;
let composingReply = false;
let sending = false;
let attempt;
const label = values => values[languages.indexOf(lang)];
const t = key => label(words[key]);
const photo = recipePhoto(t);
const categoryName = key => key === 'all' ? t('all') : label(boards[key].name);
const available = () => listing?.available === true && !!crypto.randomUUID;
const reviewChoice = $('review-choice');
let chosenFor = null;
const currentOffer = () => available() && !listing.preview && !location.hostname.replace(/\.$/,'').endsWith('.pages.dev')
  ? listing.reviewOffer : null;

// Keep the choice in this dialog only. A changed draft needs a fresh opt-in.
function applicableOffer() {
  const mode = currentOffer();
  if (!mode || $('nick').value || !$('photo-remove').hidden || !$('category').value ||
      !$('text').value.trim() || (!composingReply && !$('title').value.trim())) return null;
  if (mode === 'shadow-v1') return mode;
  if (mode === 'auto-v1' && composingReply && thread === 'ttk-' + area &&
      listing.autoReplies?.[$('original').value]?.includes($('text').value)) return mode;
  return null;
}
function draftKey() {
  return JSON.stringify([applicableOffer(),composingReply,lang,$('category').value,$('original').value,
    $('title').value,$('text').value,$('nick').value]);
}
function resetChoice() {
  chosenFor = null;
  reviewChoice.checked = false;
  const mode = applicableOffer();
  reviewChoice.disabled = sending || !mode;
  $('review-offer').hidden = !mode;
  $('review-label').textContent = mode ? t(mode === 'shadow-v1' ? 'reviewShadow' : 'reviewAuto') : '';
}
reviewChoice.addEventListener('change',()=>{
  if (reviewChoice.checked && !reviewChoice.disabled && applicableOffer()) chosenFor = draftKey();
  else resetChoice();
});
for (const id of ['text','title','nick','original','category','recipe-file']) {
  $(id).addEventListener('input',resetChoice);
  $(id).addEventListener('change',resetChoice);
}
$('photo-remove').addEventListener('click',resetChoice);
$('consent').addEventListener('change',()=>{ if (!$('consent').checked) resetChoice(); });

function preferredLanguage() {
  let saved;
  try { saved = sessionStorage.getItem('ttk-language'); } catch {}
  for (const raw of [query.get('lang'), saved, navigator.language]) {
    const short = raw?.split('-')[0];
    if (languages.includes(short)) return short;
  }
  return 'de';
}
function node(tag, className = '', text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}
function icon(name) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns,'svg');
  const glyph = document.createElementNS(ns,name === 'kitchen' ? 'path' : 'use');
  if (name === 'kitchen') {
    svg.setAttribute('viewBox','0 0 24 24');
    glyph.setAttribute('d','M5 10h14v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM2 12h3m14 0h3M4 10Q12 3 20 10M10 5h4M8 16h8');
  } else glyph.setAttribute('href','/assets/kings/icons.svg#' + name);
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('class','symbol');
  svg.append(glyph);
  return svg;
}
function boardURL(category = 'all', id = '', num = 1) {
  const url = new URL('/forum/', location.origin);
  url.searchParams.set('lang',lang);
  if (category !== 'all') url.searchParams.set('category',category);
  if (id) url.searchParams.set('thread',id);
  if (num > 1) url.searchParams.set('page',String(num));
  return url.href;
}
function link(text, href, css) {
  const el = node('a',css,text);
  el.href = href;
  return el;
}
function button(text, fn, css) {
  const el = node('button',css,text);
  el.type = 'button';
  el.addEventListener('click',fn);
  return el;
}
function translate() {
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang;
  for (const el of document.querySelectorAll('[data-i]')) el.textContent = t(el.dataset.i);
  for (const el of document.querySelectorAll('[data-preview-board]')) el.textContent = categoryName(el.dataset.previewBoard);
  for (const el of document.querySelectorAll('[data-latest-page]')) el.href = boardURL(area,thread,Number(el.dataset.latestPage));
  for (const el of document.querySelectorAll('[data-label]')) el.setAttribute('aria-label', t(el.dataset.label));
  for (const el of document.querySelectorAll('[data-lang]')) el.setAttribute('aria-pressed',String(el.dataset.lang === lang));
  for (const el of document.querySelectorAll('[data-home]')) {
    const target = new URL(el.href);
    target.searchParams.set('lang', lang);
    el.href = target.href;
  }
  $('kitchen-link').hidden = area !== 'kitchen';
  $('new').querySelector('span').textContent = t(area === 'kitchen' ? 'recipeNew' : 'new');
  $('sketch').href = '/forum/skizze/?lang=' + lang;
  for (const el of document.querySelectorAll('[data-legal]')) el.hash = 'forum' + (lang === 'de' ? '' : '-' + lang);
  $('categories').replaceChildren();
  $('category').replaceChildren(new Option(t('choose'),''));
  for (const key of ['all',...keys]) {
    const el = link('',boardURL(key));
    el.dataset.topic = key;
    if (key === area) el.setAttribute('aria-current','page');
    el.append(icon(key === 'all' ? 'grid' : key),node('span','',categoryName(key)));
    $('categories').append(el);
    if (key !== 'all') $('category').add(new Option(categoryName(key),key));
  }
  resetChoice();
  render();
}
for (const el of document.querySelectorAll('[data-lang]')) el.addEventListener('click', () => {
  lang = el.dataset.lang;
  const url = new URL(location.href);
  url.searchParams.set('lang',lang);
  history.replaceState(history.state,'',url);
  try { sessionStorage.setItem('ttk-language',lang); } catch {}
  translate();
});

function starter(key, part) {
  const board = boards[key];
  return {id:'ttk-' + key, category:key, title:label(board.title), text:label(board.text),
    language:lang, editorial:true, replies:part?.replies, latest:part?.latest};
}
function byline(item) {
  if (item.editorial) return t('team');
  const stamp = new Intl.DateTimeFormat(lang,{day:'numeric', month:'short', year:'numeric'}).format(new Date(item.published));
  return [item.nick ? t('by') + ' · ' + item.nick : t('guest'), stamp, item.language.toUpperCase()].join(' · ');
}
function dishImage(title, src) {
  const image = node('img','dish-photo');
  image.width = 960;
  image.height = 720;
  image.alt = title;
  image.loading = 'lazy';
  image.decoding = 'async';
  image.addEventListener('error',() => image.remove(),{once:true});
  image.src = src;
  return image;
}
const publicPhoto = item => dishImage(item.title,'/api/forum?photo='+encodeURIComponent(item.id));
function row(item) {
  const key = item.category || area;
  const line = link('', boardURL(key,item.id),'thread-line');
  line.dataset.topic = key;
  const col = node('div','row-copy');
  const title = node('h3','',item.title);
  title.lang = item.language;
  col.append(node('span','topic',categoryName(key)),title,node('span','by',byline(item)));
  if (key === 'kitchen' && item.photo === true) line.append(publicPhoto(item));
  line.append(col);
  if (Number.isInteger(item.replies)) {
    const count = node('span','replies',String(item.replies));
    count.prepend(icon('forum'));
    count.append(node('span','sr-only',' ' + t(item.replies === 1 ? 'reply' : 'replies')));
    line.append(count);
  }
  line.append(icon('arrow'));
  return line;
}
function showOverview() {
  const entries = (listing?.threads ?? []).slice();
  if (page === 1) {
    for (const key of area === 'all' ? keys : [area]) {
      entries.push(starter(key,listing?.starters?.find(s => s.category === key) || listing?.starter));
    }
  }
  entries.sort((a,b) => (b.latest || '').localeCompare(a.latest || ''));
  $('stream').append(...entries.map(row));
  if (!entries.length && listing) $('stream').append(link(t('all'),boardURL(area)));
}
async function copyURL(el,url) {
  try {
    await navigator.clipboard.writeText(url);
    el.textContent = t('copied');
    setTimeout(() => {el.textContent = t('link');},2400);
  } catch {
    const input = node('input','copy-url');
    input.type = 'text';
    input.value = url;
    input.readOnly = true;
    input.setAttribute('aria-label',t('link'));
    el.replaceWith(input);
    input.select();
  }
}
// Only paired, standalone fences have meaning. All content stays plain text.
const fence = '```';
function messageBody(text, language) {
  const body = node('div','body-text');
  body.lang = language;
  const lines = text.split('\n');
  let start = 0;
  for (let i=0; i<lines.length; i++) {
    if (lines[i] !== fence) continue;
    const end = lines.indexOf(fence, i+1);
    if (end === -1) break;
    if (i > start) body.append(node('p','',lines.slice(start,i).join('\n')));
    const snippet = lines.slice(i+1,end).join('\n');
    if (!snippet.trim()) {
      body.append(node('p','',lines.slice(i,end+1).join('\n')));
      start = end+1;
      i = end;
      continue;
    }
    const pre = node('pre');
    pre.append(node('code','',snippet));
    body.append(pre);
    start = end+1;
    i = end;
  }
  if (start < lines.length) body.append(node('p','',lines.slice(start).join('\n')));
  return body;
}
function message(item, original = false) {
  const card = node('article','message');
  card.id = 'post-' + item.id;
  const text = messageBody(item.text,item.language);
  const bar = node('div','message-footer');
  const url = boardURL(area,thread,original ? 1 : page) + (original ? '' : '#' + card.id);
  bar.append(button(t('link'), e => copyURL(e.currentTarget,url),'text-link'));
  if (!item.editorial) bar.append(link(t('report'),'/?lang=' + lang + '#teamfeedback'));
  card.append(node('div','by',byline(item)));
  if (original && area === 'kitchen' && item.photo === true) card.append(publicPhoto(item));
  card.append(text,bar);
  return card;
}
function showThread() {
  const item = thread === 'ttk-' + area ? starter(area,listing?.thread) : listing?.thread;
  $('back').hidden = false;
  $('back').href = boardURL(area);
  $('back').textContent = '← ' + categoryName(area);
  if (!item) return;
  $('heading').textContent = item.title;
  $('heading').lang = item.language;
  $('stream').append(message(item,true));
  if (!available()) return;
  const replyBar = node('div','reply-header');
  replyBar.append(node('h3','',t(item.replies === 1 ? 'reply' : 'replies') + ' (' + item.replies + ')'),
    button(t('respond'),()=>compose(true),'action create'));
  $('stream').append(replyBar);
  if (!item.replies) $('stream').append(node('p','note',t('fresh')));
  for (const reply of listing.replies) $('stream').append(message(reply));
  if (location.hash.startsWith('#post-')) $(location.hash.slice(1))?.scrollIntoView();
}
function render() {
  document.querySelector('[data-i="moderated"]').textContent = t(currentOffer() === 'auto-v1' ? 'moderatedAuto' : 'moderated');
  $('new').disabled = !available();
  $('new').hidden = problem === 'preview';
  $('heading').textContent = categoryName(area);
  $('back').hidden = true;
  $('notice').replaceChildren();
  $('notice').hidden = !!listing;
  $('stream').replaceChildren();
  $('stream').setAttribute('aria-busy',String(!listing && !problem));
  $('paging').replaceChildren();
  if (!listing) {
    $('notice').append(t(problem || 'loading'));
    if (problem && problem !== 'preview') $('notice').append(button(t('retry'),load,'text-link'));
  }
  if (thread) showThread();
  else showOverview();
  document.title = $('heading').textContent + ' · ' + t('forum') + ' · TheTwoKings';
  if (page > 1) $('paging').append(link('← ' + t('prev'), boardURL(area,thread,page-1)));
  if (listing?.hasMore) $('paging').append(link(t('next') + ' →', boardURL(area,thread,page+1)));
}
async function request(path, options = {}) {
  const stop = new AbortController();
  const timer = setTimeout(()=>stop.abort(),15000);
  try {
    const response = await fetch(path,{...options, cache:'no-store',signal:stop.signal});
    return {status:response.status, data:await response.json()};
  } finally { clearTimeout(timer); }
}
function listingPath() {
  const args = new URLSearchParams({category:area, page:String(page)});
  if (thread) args.set('thread',thread);
  return '/api/forum?' + args;
}

// Check only the public view of an open discussion. Keep the current
// position, private previews and any edits intact until the reader chooses.
let checking = false, lastCheck = 0;
const canCheck = () => thread && available() && !document.hidden &&
  !$('compose').open && !sending && !$('updates').firstChild;

async function checkReplies() {
  if (checking || !canCheck() || Date.now() - lastCheck < 30000) return;
  checking = true;
  lastCheck = Date.now();
  try {
    const {status,data} = await request(listingPath());
    if (status !== 200 || !data.available || !canCheck() || data.thread?.id !== thread) return;
    const previous = listing.thread;
    if (!data.thread.replies || (data.thread.replies <= previous.replies &&
        (!data.thread.latest || data.thread.latest <= (previous.latest || '')))) return;
    const latestPage = Math.max(1,Math.ceil(data.thread.replies / 20));
    const notice = link(t('newReplies'),boardURL(area,thread,latestPage),'action create');
    notice.dataset.i = 'newReplies';
    notice.dataset.latestPage = String(latestPage);
    $('updates').append(notice);
  } catch { /* Leave a readable discussion in place on connection errors. */ }
  finally { checking = false; }
}
if (thread) {
  document.addEventListener('visibilitychange',checkReplies);
  window.addEventListener('pageshow',checkReplies);
  window.setInterval(checkReplies,120000);
}
async function load() {
  problem = '';
  render();
  try {
    lastCheck = Date.now();
    const {status,data} = await request(listingPath());
    if (status === 200 && data.available) listing = data;
    else if (data.preview === true) problem = 'preview';
    else problem = [400,404].includes(status) ? 'missing' : 'unavailable';
  } catch { problem = 'unavailable'; }
  render();
  const newRecipe = area === 'kitchen' && !thread && query.get('new') === 'recipe';
  if ((query.get('new') === '1' || newRecipe) && available()) {
    const url = new URL(location.href);
    url.searchParams.delete('new');
    history.replaceState(history.state,'',url);
    query.delete('new');
    compose(false);
  }
}

// A local copy of the confirmed submission, separate from the public listing.
function showPreview({category, title, text, language, photo}) {
  const card = node('article');
  card.tabIndex = -1;
  const status = node('strong','',t('privatePreview'));
  status.dataset.i = 'privatePreview';
  const note = node('p','note',t('previewInfo'));
  note.dataset.i = 'previewInfo';
  const board = node('span','topic',categoryName(category));
  board.dataset.previewBoard = category;
  card.append(status, note, board);
  if (title) card.append(Object.assign(node('h3','',title), {lang:language}));
  if (photo) card.append(dishImage(title,'data:image/jpeg;base64,'+photo.jpeg));
  const body = messageBody(text,language);
  const dismiss = button(t('dismissPreview'),()=>{
    card.remove();
    $('heading').focus();
  },'text-link');
  dismiss.dataset.i = 'dismissPreview';
  card.append(body, dismiss);
  $('previews').prepend(card);
  $('compose').addEventListener('close',()=>{
    card.focus({preventScroll:true});
    card.scrollIntoView({block:'start'});
  }, {once:true});
}
window.addEventListener('pagehide',()=>{
  $('previews').replaceChildren();
  photo.reset();
  resetChoice();
  attempt = null;
});
window.addEventListener('pageshow',resetChoice);

function composerLabels() {
  $('form').querySelector('[data-i="hint"]').textContent = t(currentOffer()==='auto-v1'?'hintAuto':'hint');
  const recipe = !composingReply && $('category').value === 'kitchen';
  $('compose-title').textContent = composingReply ? t('response') + ' · ' + $('heading').textContent
    : t(recipe ? 'recipeNew' : 'new');
  $('title-wrap').querySelector('span').textContent = t(recipe ? 'recipeTitle' : 'title');
  $('form').querySelector('[data-i="text"]').textContent = t(recipe ? 'recipeText' : 'text');
  $('recipe-hint').hidden = !recipe;
  photo.show(recipe);
  $('form').querySelector('.code-tools').hidden = $('sketch').hidden = recipe;
  $('text').setAttribute('aria-describedby',recipe ? 'recipe-hint length' : 'code-hint length');
}
$('category').addEventListener('change',composerLabels);

function compose(reply) {
  if (!available()) return;
  composingReply = reply;
  $('form').reset();
  photo.reset();
  $('category-wrap').hidden = $('title-wrap').hidden = reply;
  $('category').disabled = $('title').disabled = reply;
  $('category').value = area === 'all' ? '' : area;
  composerLabels();
  $('original').value = lang;
  resetChoice();
  $('sent').hidden = $('error').hidden = true;
  $('form').hidden = false;
  $('length').textContent = '0 / 1200';
  $('compose').showModal();
  $(reply ? 'text' : area === 'all' ? 'category' : 'title').focus();
}
function busy(value) {
  sending = value;
  reviewChoice.disabled = value || !applicableOffer();
  photo.busy(value);
  for (const id of ['cancel','send','close','text','code-block','nick','original','consent']) $(id).disabled = value;
  $('category').disabled = $('title').disabled = value || composingReply;
  $('send').textContent = t(value ? 'sending' : 'send');
}
function showError(key) {
  $('error').textContent = t(key);
  $('error').hidden = false;
}
$('new').addEventListener('click',()=>compose(false));
$('compose').addEventListener('cancel',e => { if (sending) e.preventDefault(); });
$('compose').addEventListener('close',() => {
  photo.reset();
  resetChoice();
  attempt = null;
});
for (const id of ['close','cancel','done']) $(id).addEventListener('click',()=>$('compose').close());
$('text').addEventListener('input',()=>{
  $('length').textContent = $('text').value.length + ' / 1200';
  if ($('error').textContent === t('codeLimit')) $('error').hidden = true;
});
$('code-block').addEventListener('click',()=>{
  if (sending) return;
  const input = $('text');
  const {value,selectionStart:start,selectionEnd:end} = input;
  const before = (start && value[start-1] !== '\n' ? '\n' : '') + fence + '\n';
  const after = '\n' + fence + (end < value.length && value[end] !== '\n' ? '\n' : '');
  if (value.length + before.length + after.length > input.maxLength) return showError('codeLimit');
  input.setRangeText(before + value.slice(start,end) + after,start,end);
  input.focus();
  input.setSelectionRange(start+before.length,end+before.length);
  input.dispatchEvent(new Event('input',{bubbles:true}));
});
$('form').addEventListener('submit',async e => {
  e.preventDefault();
  if (sending || !available() || !$('consent').checked) return;
  const body = {category:$('category').value, thread:composingReply ? thread : '',
    title:composingReply ? '' : $('title').value.trim(), text:$('text').value.trim(),
    nick:$('nick').value.trim(), language:$('original').value, consent:true};
  if (!body.text || (!composingReply && !body.title)) return showError('invalid');
  if (body.category === 'kitchen' && !body.thread) {
    try {
      const attachment = photo.attachment();
      if (attachment) body.photo = attachment;
    } catch { return showError('photoFailed'); }
  }
  // Keep the receipt stable even if an optional choice changes after a lost
  // response. The original, accepted submission always wins on the server.
  const signature = JSON.stringify(body);
  if (attempt?.signature !== signature) attempt = {signature, requestId:crypto.randomUUID()};
  const offer = applicableOffer();
  if (offer && !body.photo && !body.nick && reviewChoice.checked && !reviewChoice.disabled &&
      !$('review-offer').hidden && chosenFor === draftKey()) body.reviewChoice = offer;
  busy(true);
  $('error').hidden = true;
  try {
    const {status,data} = await request('/api/forum',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({...body,requestId:attempt.requestId})});
    if (status === 202 && data.status === 'pending' && data.receipt === attempt.requestId) {
      $('receipt').textContent = data.receipt;
      $('compose-title').textContent = t('pending');
      $('form').reset();
      photo.reset();
      resetChoice();
      const notice = body.reviewChoice && data.reviewChoice !== body.reviewChoice ? 'reviewUnconfirmed'
        : data.reviewChoice === 'auto-v1' ? 'receivedAuto' : 'received';
      $('sent').querySelector('[data-i="received"]').textContent = t(notice);
      $('form').hidden = true;
      $('sent').hidden = false;
      $('done').focus();
      attempt = null;
      showPreview(body);
    } else if (data.error === 'photo') showError('photoFailed');
    else if (data.error === 'photoCapacity') showError('photoCapacity');
    else showError(({400:'invalid',404:'missing',429:'quota',503:'unavailable'})[status] || 'failed');
  } catch { showError('failed'); }
  finally { busy(false); }
});
translate();
load();
