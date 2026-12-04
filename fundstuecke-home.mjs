import { seedFeed } from './fundstuecke-katalog.mjs';

const words = {
  title: ['Für den Nächsten', 'For the next explorer', '留给下一位探索者'],
  intro: ['Was lohnt einen zweiten Blick? Entdecke eine Stelle im Spiel, im Comic oder an der Maschine und hinterlasse deinen eigenen Hinweis.', 'What deserves a second look? Explore a moment in a game, a comic or the machine and leave a tip of your own.', '哪里值得再看一眼？探索游戏、漫画或机器中的一个细节，也留下你自己的发现。'],
  filter: ['Entdeckungen filtern', 'Filter discoveries', '筛选发现'], all: ['Alle Projekte', 'All projects', '所有项目'],
  lernen: ['Lernlabor', 'Learning lab', '学习实验室'], spiele: ['Spiele', 'Games', '游戏'], comics: ['Comics', 'Comics', '漫画'],
  write: ['Eine Beobachtung hinterlassen', 'Leave a discovery', '留下一个发现'], here: ['Hier einen Hinweis ergänzen', 'Leave a tip for this spot', '为这里留下提示'],
  where: ['Wo hast du etwas entdeckt?', 'Where did you find it?', '你是在哪里发现的？'],
  question: ['Was würdest du dem Nächsten hier zeigen?', 'What would you show the next visitor here?', '在这里，你想向下一位访客展示什么？'],
  hint: ['Ein bis zwei Sätze, höchstens 300 Zeichen. Lass Kontaktdaten und externe Links weg.', 'One or two sentences, up to 300 characters. Leave out contact details and external links.', '写一两句话，最多300个字符。请勿填写联系方式或外部链接。'],
  original: ['Sprache deines Hinweises', 'Language of your tip', '提示的原文语言'],
  kind: ['Wer hat den Hinweis geschrieben? (freiwillig)', 'Who wrote the tip? (optional)', '这条提示是谁写的？（选填）'],
  unspecified: ['Keine Angabe', 'Prefer not to say', '不填写'], human: ['Mensch', 'Human', '人类'], assisted: ['Mensch mit KI-Unterstützung', 'Human with AI assistance', '人类创作，AI 辅助'], ai: ['KI', 'AI', 'AI'],
  team: ['Vom Team', 'From the team', '团队分享'], guest: ['Gastbeitrag', 'Visitor discovery', '访客分享'],
  preview: ['Vorschau ansehen', 'Preview my tip', '预览提示'], previewTitle: ['So erscheint dein Hinweis', 'How your tip would appear', '你的提示将这样展示'],
  consent: ['Das Team darf meinen Hinweis und meine gewählte Angabe nach Prüfung öffentlich auf der Website und im Feed zeigen.', 'After review, the team may publish my tip and the information I chose on the website and in its feed.', '我同意团队审核后在网站和信息流中公开我的提示及我选择填写的信息。'],
  send: ['Zur Prüfung einreichen', 'Submit for review', '提交审核'], statusPending: ['Dein Hinweis ist beim Team. Nach der Prüfung kann er hier erscheinen. Deine Vorgangsnummer', 'The team received your tip for review. Your reference', '团队已收到你的提示，将进行审核。你的编号'],
  quota: ['Gerade gehen viele Hinweise ein. Versuche es später erneut.', 'Many tips are coming in. Please try again later.', '当前收到的提示较多，请稍后重试。'],
  invalid: ['Schreib bitte 1 bis 300 Zeichen ohne Kontaktdaten und externe Links.', 'Write 1 to 300 characters without contact details or external links.', '请填写1至300个字符，请勿包含联系方式或外部链接。'],
  sending: ['Dein Hinweis wird gesendet …', 'Sending your tip …', '正在发送提示……'],
  failed: ['Die Einsendung ist noch unbestätigt. Dein Text ist noch da. Versuche es erneut.', 'Submission has not been confirmed. Your text is still here. Please try again.', '提交尚未确认。文字仍然保留，请重试。'],
  offline: ['Die Gastbeiträge können gerade nicht geladen werden. Die Hinweise des Teams kannst du lesen.', 'Visitor discoveries could not be loaded. The team’s tips are available.', '暂时无法加载访客的发现，你仍可阅读团队的提示。'],
  private: ['Problem privat ans Team melden', 'Report a problem privately', '私下向团队报告问题'], privacy: ['Datenschutz für Fundstücke', 'Discovery privacy details', '发现分享隐私说明'],
  more: ['Weitere Wege', 'More options', '更多选项'], join: ['Mitmachen', 'Take part', '参与'], feed: ['JSON-Feed', 'JSON feed', 'JSON 信息流'],
  archive: ['Persönliche Notizen und frühere Wände', 'Personal notes and earlier walls', '私人笔记和旧留言墙'],
  permanent: ['Beitragslink', 'Permalink', '提示链接'], empty: ['Hier gibt es noch keinen veröffentlichten Hinweis.', 'No discoveries have been published here yet.', '此处尚无已发布的提示。'],
};

const byId = id => document.getElementById(id);
const languages = ['de','en','zh'];
const form = byId('discovery-form');
const editor = byId('discovery-editor');
const place = byId('discovery-place');
const kind = byId('discovery-kind');
const note = byId('discovery-note');
const original = byId('discovery-language');
const consent = byId('discovery-consent');
const preview = byId('discovery-preview');
const filter = byId('discovery-filter');
const status = byId('discovery-status');
let language = 'de';
let feed;
let message = '';
let receipt = '';
let pending = null;
let languageChosen = false;
let request;
let isSending = false;
let unavailable = false;

function word(key) { return words[key]?.[languages.indexOf(language)] ?? ''; }
function el(tag, value, className) {
  const node = document.createElement(tag);
  if (value) node.textContent = value;
  if (className) node.className = className;
  return node;
}
function internalLink(label, path) {
  const link = el('a', label);
  if (typeof path === 'string' && path.startsWith('/') && !path.startsWith('//')) {
    const target = new URL(path, location.origin);
    if (target.origin === location.origin) link.href = target.pathname + target.search + target.hash;
  }
  return link;
}
function setStatus(key, id = '') {
  message = key;
  receipt = id;
  status.textContent = word(key) + (id ? ' · ' + id : '');
}
function resetPreview() {
  preview.hidden = true;
  consent.checked = false;
  consent.disabled = true;
  pending = null;
}
function openForPlace(id) {
  if (!feed.places.some(p => p.id === id)) return;
  if (place.value !== id) { place.value = id; resetPreview(); setStatus(''); }
  editor.open = true;
  note.focus();
}
const projectImages = {
  'werkzeug-oeffnen':'/wilson-lernlabor/assets/machine-studio.webp',
  'erstes-riff':'/game-assets/thumbs/inselpfad.jpg',
  'sams-planke':'/assets/sam-piet-planke-540.webp'
};
function card(entry, isPreview = false) {
  const article = el('article', null, 'discovery-card');
  if (entry.kind === 'team' && projectImages[entry.place]) {
    const photo = document.createElement('img');
    photo.className = 'discovery-image';
    photo.src = projectImages[entry.place];
    photo.loading = 'lazy';
    photo.decoding = 'async';
    photo.alt = '';
    article.append(photo);
  }
  article.append(el('h3',entry.title));
  const body = el('p',entry.text);
  body.dir = 'auto';
  body.lang = entry.language === 'zh' ? 'zh-Hans' : entry.language;
  const location = entry.location !== entry.title && entry.location;
  const by = el('p',[location, word(entry.kind || 'guest')].filter(Boolean).join(' · '),'discovery-by');
  article.append(body,by);
  if (isPreview) return article;
  const actions = el('div',null,'discovery-actions');
  actions.append(internalLink(entry.action,entry.source),internalLink(word('permanent'),entry.url));
  const write = el('button', word('here'), 'discovery-place-write');
  write.type = 'button';
  write.addEventListener('click', () => openForPlace(entry.place));
  article.append(actions,write);
  return article;
}
function renderList() {
  const items = feed.items.filter(item => !filter.value || item.project === filter.value);
  const target = byId('discovery-list');
  target.replaceChildren(...items.map(item => card(item)));
  byId('discovery-empty').hidden = Boolean(items.length);
  byId('discovery-feed-status').textContent = unavailable ? word('offline') : '';
}
function setFeed(next) {
  const choice = place.value;
  feed = next;
  place.replaceChildren(...feed.places.map(p => new Option(p.title,p.id)));
  if (feed.places.some(p => p.id === choice)) place.value = choice;
  renderList();
}
function draftText() { return note.value.trim().replace(/\r?\n|\r/g, ' ').normalize('NFC'); }
function renderPreview() {
  const location = feed.places.find(p => p.id === place.value);
  if (!location) return false;
  const text = draftText();
  if (!text || [...text].length > 300) {
    note.setCustomValidity(word('invalid'));
    note.reportValidity();
    return false;
  }
  byId('discovery-preview-card').replaceChildren(card({title:location.title,text,language:original.value,kind:kind.value},true));
  preview.hidden = false;
  consent.disabled = false;
  return true;
}
async function refreshLanguage() {
  const selected = document.documentElement.lang.split('-')[0];
  language = languages.includes(selected) ? selected : 'de';
  if (!languageChosen && !note.value.trim()) original.value = language;
  for (const n of document.querySelectorAll('[data-disc]')) n.textContent = word(n.dataset.disc);
  for (const n of document.querySelectorAll('[data-disc-label]')) n.setAttribute('aria-label',word(n.dataset.discLabel));
  byId('discovery-privacy').href = '/datenschutz.html?lang=' + language + '#fundstuecke' + (language === 'de' ? '' : '-' + language);
  byId('discovery-feed').href = '/api/fundstuecke?lang=' + language;
  setStatus(message,receipt);
  request?.abort();
  const controller = new AbortController();
  request = controller;
  unavailable = false;
  setFeed(seedFeed(language));
  if (!preview.hidden) renderPreview();
  try {
    const response = await fetch('/api/fundstuecke?lang=' + language,{credentials:'omit',signal:controller.signal});
    if (!response.ok) throw Error();
    const data = await response.json();
    if (controller.signal.aborted) return;
    if (data.language !== language || !Array.isArray(data.places) || !Array.isArray(data.items)) throw Error();
    unavailable = data.available === false;
    setFeed(data);
  } catch {
    if (controller.signal.aborted) return;
    unavailable = true;
    renderList();
  }
}
function handleRoute() {
  const hash = location.hash;
  const legacyAnchor = hash.startsWith('#gruss-') ? byId('grusskarte') : byId(hash.slice(1));
  if (legacyAnchor && byId('community-archiv').contains(legacyAnchor)) {
    byId('community-archiv').open = true;
    if (hash === '#teamfeedback') {
      byId('feedback-editor').open = true;
      byId('feedback-permission').checked = false;
    }
    requestAnimationFrame(() => {
      const target = hash.startsWith('#gruss-') && !byId('card-view').hidden ? byId('card-view') : legacyAnchor;
      if (target.id === 'card-view') target.focus({preventScroll:true});
      target.scrollIntoView({block:'start'});
    });
  }
  if (hash === '#fuer-den-naechsten' || hash === '#discovery-editor') {
    const id = new URL(location.href).searchParams.get('ort');
    if (id && feed?.places.some(p => p.id === id)) {
      filter.value = feed.places.find(p => p.id === id).project;
      renderList();
      place.value = id;
      if (hash === '#discovery-editor') openForPlace(id);
    }
  }
}

filter.addEventListener('change', () => {
  renderList();
  const nextPlace = feed.places.find(p => p.project === filter.value);
  if (nextPlace && !note.value.trim()) { place.value = nextPlace.id; resetPreview(); }
});
byId('discovery-show').addEventListener('click', () => {
  if (renderPreview()) preview.focus();
});
for (const field of [note,kind,place,original]) field.addEventListener('input', () => {
  note.setCustomValidity('');
  if (field === original) languageChosen = true;
  resetPreview();
  setStatus('');
});
form.addEventListener('submit',async e => {
  e.preventDefault();
  if (isSending) return;
  if (preview.hidden) { if (renderPreview()) preview.focus(); return; }
  if (!consent.checked || !form.reportValidity()) return;
  const payload = {place:place.value,language:original.value,text:draftText(),kind:kind.value,consent:true};
  if (!pending) pending = {...payload,requestId:crypto.randomUUID()};
  isSending = true;
  const controls = [...form.querySelectorAll('button,textarea,select,input')];
  controls.forEach(n => n.disabled = true);
  setStatus('sending');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(),15000);
  try {
    const response = await fetch('/api/fundstuecke',{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify(pending),signal:controller.signal});
    if (response.status === 429) { setStatus('quota'); return; }
    if (response.status === 400) { setStatus('invalid'); return; }
    if (response.status === 409) pending = null;
    if (response.status !== 202) throw Error();
    const result = await response.json();
    if (result.status !== 'pending' || result.receipt !== pending.requestId) throw Error();
    note.value = ''; kind.value = ''; languageChosen = false; original.value = language; resetPreview();
    setStatus('statusPending',result.receipt);
  } catch { setStatus('failed'); }
  finally {
    clearTimeout(timeout);
    isSending = false;
    controls.forEach(n => n.disabled = false);
    consent.disabled = preview.hidden;
  }
});

refreshLanguage();
handleRoute();
editor.hidden = false;
byId('discovery-tools').hidden = false;
window.addEventListener('hashchange',handleRoute);
new MutationObserver(refreshLanguage).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
