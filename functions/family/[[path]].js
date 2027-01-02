// The checkout is public. Only a random family passkey can open the sealed game.
// A successful form POST receives the entire game, with no public asset URLs,
// cookies, login database, server-side key storage or offline app cache.
import {login,nonce,sealed} from '../_lib/family-bundle.mjs';

const manifest = {
  id:'/family/', name:'Werner & Fiete · Die Küstenpost', short_name:'Küstenpost',
  start_url:'/family/', scope:'/family/', display:'standalone', lang:'de',
  background_color:'#0c2232', theme_color:'#0c2232',
  icons:[{src:'/family/icon.svg', type:'image/svg+xml', sizes:'any', purpose:'any maskable'}]
};
const icon = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 64 64">'+
  '<rect width="64" height="64" fill="#0c2232"/><rect x="11" y="21" width="42" height="27" rx="3" fill="#ffbe52"/>'+
  '<path d="M12 23 32 37 52 23M12 46 26 33M52 46 38 33" fill="none" stroke="#0c2232" stroke-width="3"/>'+
  '<path fill="#65ded0" d="M23 18 21 9 28 13 32 7 36 13 43 9 41 18Z"/></svg>';

function send(status,body='',type='text/html',extra={}) {
  const token = crypto.randomUUID();
  const csp = "default-src 'none'; script-src 'nonce-"+token+"'; style-src 'unsafe-inline'; "+
    "img-src 'self' data: blob:; manifest-src 'self' data:; font-src data:; media-src data: blob:; "+
    "base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
  if (type==='text/html' && body) body=body.replace(/<script(?=[\s>])/gi,'<script nonce="'+token+'"');
  return new Response(body,{status,headers:{
    'Content-Type':type+'; charset=utf-8','Content-Security-Policy':csp,
    'Cache-Control':'private, no-store, no-transform','CDN-Cache-Control':'no-store',
    'X-Frame-Options':'DENY','X-Robots-Tag':'noindex, nofollow, noarchive',
    'Referrer-Policy':'same-origin','X-Content-Type-Options':'nosniff',
    'Cross-Origin-Resource-Policy':'same-origin',...extra
  }});
}

// Short, bounded, per-isolate throttling only. The passkey itself has 128 random bits.
const attempts = new Map();
function denied(ip) {
  if (!ip) return false;
  const now=Date.now();
  let item=attempts.get(ip);
  if (!item || now>=item.until) {
    if (attempts.size>=512) attempts.delete(attempts.keys().next().value);
    item={until:now+60000,count:0};
    attempts.set(ip,item);
  }
  return ++item.count>12;
}

function decode(b64) {
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(b64);
  const raw=atob(b64), bytes=new Uint8Array(raw.length);
  for (let i=0;i<raw.length;i++) bytes[i]=raw.charCodeAt(i);
  return bytes;
}
async function openGame(raw) {
  const hex=raw.replace(/[\s-]/g,'');
  if (!/^[\da-f]{32}$/i.test(hex)) return null;
  const bytes=Uint8Array.from(hex.match(/../g), pair=>parseInt(pair,16));
  const key=await crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['decrypt']);
  let compressed;
  try {
    compressed=await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(nonce)},key,decode(sealed));
  } catch {return null}
  return new Response(new Response(compressed).body.pipeThrough(new DecompressionStream('gzip'))).text();
}

export async function onRequest({request}) {
  const {origin,hostname,pathname}=new URL(request.url);
  if (origin!=='https://thetwokings.de' && !['localhost','127.0.0.1','[::1]'].includes(hostname)) return send(404);
  const get=request.method==='GET'||request.method==='HEAD';
  if (pathname==='/family' && get) return send(308,null,'text/plain',{Location:'/family/'});
  if (pathname==='/family/manifest.webmanifest' && get) return send(200,JSON.stringify(manifest),'application/manifest+json');
  if (pathname==='/family/icon.svg' && get) return send(200,icon,'image/svg+xml');
  if (pathname!=='/family/') return send(404);
  if (get) return send(200,request.method==='HEAD'?null:login.replace('<!--ERROR-->',''));
  if (request.method!=='POST') return send(405,'','text/plain',{Allow:'GET, HEAD, POST'});
  const h=request.headers, ip=h.get('CF-Connecting-IP');
  if (h.get('Origin')!==origin || (h.has('Sec-Fetch-Site') && h.get('Sec-Fetch-Site')!=='same-origin')) return send(403);
  if (h.get('Content-Type')?.split(';')[0].trim()!=='application/x-www-form-urlencoded') return send(415);
  if (!request.body || Number(h.get('Content-Length'))>512) return send(413);
  if (denied(ip)) return send(429,login.replace('<!--ERROR-->','<p role="alert">Bitte warte eine Minute und versuche es erneut.</p>'),'text/html',{'Retry-After':'60'});
  try {
    let text='';
    for await (const chunk of request.body) {
      if (text.length+chunk.length>512) return send(413);
      text+=new TextDecoder().decode(chunk);
    }
    const password=new URLSearchParams(text).getAll('password');
    const html=password.length===1 && await openGame(password[0]);
    if (!html) return send(403,login.replace('<!--ERROR-->','<p role="alert">Das Familienpasswort stimmt nicht. Bitte versuche es erneut.</p>'));
    attempts.delete(ip);
    return send(200,html);
  } catch {return send(503,'Die Küstenpost ist gerade nicht erreichbar. Bitte versuche es später erneut.','text/plain')}
}
