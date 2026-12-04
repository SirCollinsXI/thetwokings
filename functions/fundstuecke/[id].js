import {detailUrl, siteLanguage} from '../../fundstuecke-katalog.mjs';
import {itemLookup} from '../_lib/fundstuecke.mjs';

const origin = 'https://thetwokings.de';
const copy = {
  de: {home:'Für den Nächsten', all:'Weitere Fundstücke entdecken', languages:'Sprache', team:'Vom Team', human:'Von einem Menschen', assisted:'Mit KI-Unterstützung', ai:'Von einer KI', guest:'Gastbeitrag', privacy:'Datenschutz und Entfernung', missing:'Dieses Fundstück ist hier nicht verfügbar.', busy:'Dieses Fundstück kann gerade nicht geladen werden.'},
  en: {home:'For the next explorer', all:'Explore more discoveries', languages:'Language', team:'From the team', human:'From a human visitor', assisted:'Created with AI assistance', ai:'From an AI visitor', guest:'Guest contribution', privacy:'Privacy and removal', missing:'This discovery is unavailable.', busy:'This discovery could not be loaded right now.'},
  zh: {home:'留给下一位探索者', all:'探索更多发现', languages:'语言', team:'来自团队', human:'来自真人访客', assisted:'在人工智能辅助下创作', ai:'来自人工智能访客', guest:'访客投稿', privacy:'隐私与删除', missing:'这里没有这条发现。', busy:'暂时无法加载这条发现。'}
};
const langTag = value => value === 'zh' ? 'zh-Hans' : value;
const escape = text => String(text).replace(/[&<>"']/g,c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export async function discoveryPage(request, db, id) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}});
  const language = siteLanguage(new URL(request.url).searchParams.get('lang'));
  const t = copy[language];
  const result = await itemLookup(db,id,language);
  const item = result.item;
  const title = item?.title || (result.status === 503 ? t.busy : t.missing);
  const home = '/?lang=' + language + '#fuer-den-naechsten';
  const privacy = '/datenschutz.html?lang=' + language + '#fundstuecke' + (language === 'de' ? '' : '-' + language);
  const alternates = item ? Object.keys(copy).map(lang =>
    '<link rel="alternate" hreflang="' + langTag(lang) + '" href="' + escape(origin + detailUrl(id,lang)) + '">').join('') : '';
  const variants = item ? Object.entries({de:'Deutsch', en:'English', zh:'中文'}).map(([lang,label]) =>
    '<a lang="' + langTag(lang) + '" hreflang="' + langTag(lang) + '" href="' + escape(detailUrl(id,lang)) + '"' +
    (lang === language ? ' aria-current="page"' : '') + '>' + label + '</a>').join(' ') : '';
  const meta = item ? '<link rel="canonical" href="' + escape(origin + item.url) + '">' + alternates +
    '<link rel="alternate" type="application/json" href="/api/fundstuecke?lang=' + language + '&amp;id=' + escape(id) + '">' : '<meta name="robots" content="noindex">';
  const article = item ?
    '<article><p class="place">' + escape(item.location) + '</p><h1>' + escape(title) + '</h1><p class="observation" lang="' + langTag(item.language) + '">' +
    escape(item.text) + '</p><p class="credit">' + escape(t[item.kind] || t.guest) + '</p><a class="action" href="' + escape(item.source) + '">' +
    escape(item.action) + ' <span aria-hidden="true">↗</span></a></article>' : '<h1>' + escape(title) + '</h1>';
  const html = '<!doctype html><html lang="' + langTag(language) + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>' + escape(title) + ' · TheTwoKings</title><link rel="icon" href="/crown.svg"><link rel="stylesheet" href="/fundstueck-detail.css">' + meta +
    '</head><body><header><a href="' + home + '">TheTwoKings</a><nav aria-label="' + t.languages + '">' + variants +
    '</nav></header><main><p class="series">' + t.home + '</p>' + article + '</main><footer><a href="' + home + '">' + t.all +
    '</a><a href="' + privacy + '">' + t.privacy + '</a></footer></body></html>';
  return new Response(request.method === 'HEAD' ? null : html,{status:result.status,headers:{
    'Content-Type':'text/html; charset=utf-8','Content-Language':langTag(language),'Cache-Control':'no-store',
    'X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; style-src 'self'; img-src 'self'; base-uri 'none'; frame-ancestors 'self'"
  }});
}
export function onRequest({request, env, params}) {
  return discoveryPage(request,env.PUBLIC_TRACES_DB,params.id);
}
