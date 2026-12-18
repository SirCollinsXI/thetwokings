import {mailLogin} from '../_lib/forum-mail-login.mjs';
import {ensurePhotoTable} from '../_lib/forum.mjs';

import {runtime} from '../_lib/forum-runtime.mjs';
import {dashboard,advance,moderatedWrite} from '../_lib/forum-pdca.mjs';
import {addHints} from '../_lib/forum-hints.mjs';
import {accessSession,useAccess} from '../_lib/forum-access.mjs';

// The default device mode and the optional Access mode are mutually exclusive.
const origin = 'https://thetwokings.de';
const cookie = '__Host-ttk-review';
const hex = bytes => Array.from(new Uint8Array(bytes), x => x.toString(16).padStart(2,'0')).join('');
const digest = async s => hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)));
const tokenPattern = /^[a-f0-9]{64}$/;
function reply(status, data, token) {
  const headers = {'Cache-Control':'private, no-store', 'X-Content-Type-Options':'nosniff',
    'X-Robots-Tag':'noindex, nofollow', 'Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'"};
  if (token !== undefined) headers['Set-Cookie'] = cookie+'='+token+
    '; Max-Age='+(token ? 2592000 : 0)+'; Secure; HttpOnly; SameSite=Strict; Path=/';
  return Response.json(data,{status,headers});
}
const devicePermission = 'EXISTS (SELECT 1 FROM forum_devices WHERE fingerprint=? AND expires_at>unixepoch())';
// Recheck expiry and the local logout watermark in the same SQL as the operation.
const accessPermission = '(unixepoch()<? AND NOT EXISTS (SELECT 1 FROM forum_access_logout WHERE id=1 AND blocked_through>=?))';
const valid = 'p.consent_version=1 AND (p.published_at IS NOT NULL OR p.submitted_at>unixepoch()-2592000)';
const recipe = "p.category='kitchen' AND p.thread_id=''";
const hasPhoto = `(${recipe} AND EXISTS (SELECT 1 FROM forum_photos f
  WHERE f.post_id=p.public_id AND f.consent_version=1))`;
const children = 'SELECT COUNT(*) FROM forum_posts r WHERE r.thread_id=p.public_id';
const activeParent = `(p.thread_id='' OR p.thread_id='ttk-'||p.category OR EXISTS
 (SELECT 1 FROM forum_posts t WHERE t.public_id=p.thread_id AND t.category=p.category
 AND t.thread_id='' AND t.consent_version=1 AND t.published_at IS NOT NULL))`;

async function list(db, actor, input, hints) {
  const {permitted,bindings,access}=actor;
  const {page=1,live=false}=input;
  if (!Number.isInteger(page) || page<1 || page>100000 || typeof live!=='boolean') return reply(400,{});
  const [counts,rows]=await db.batch([
    db.prepare(`SELECT count(p.published_at) AS live, count(*)-count(p.published_at) AS pending
      FROM forum_posts p WHERE ${valid} AND ${permitted}`).bind(...bindings),
    db.prepare(`SELECT p.public_id AS id,p.category,p.nick,p.language,p.title,p.body,p.thread_id AS thread,
      p.submitted_at AS submitted,p.published_at AS published,t.title AS parent,
      (${children}) AS children, ${activeParent} AS eligible, ${hasPhoto} AS photo,
      (SELECT COUNT(*) FROM forum_posts r WHERE r.category=p.category AND r.thread_id=p.thread_id
        AND p.thread_id<>'' AND r.consent_version=1 AND (r.published_at<p.published_at OR
        (r.published_at=p.published_at AND r.public_id<p.public_id))) AS preceding
      FROM forum_posts p LEFT JOIN forum_posts t ON t.public_id=p.thread_id
      WHERE ${valid} AND p.published_at IS ${live?'NOT ':''}NULL AND ${permitted}
      ORDER BY ${live?'p.published_at DESC':'p.submitted_at ASC'},p.public_id LIMIT 20 OFFSET ?`).bind(...bindings,(page-1)*20)
  ]);
  const items=rows.results.map(row=>({...row,photo:!!row.photo}));
  if(hints && !live) await addHints(db,actor,items);
  const login=access?{auth:'access'}:actor.auth?{auth:actor.auth}:{};
  if(actor.mailPilot) login.mailPilot=true;
  if(actor.expires) login.expires=actor.expires;
  return reply(200,{...login,...counts.results[0],items});
}

async function act(db,actor,{action,id,photoReviewed}) {
  const {permitted,bindings}=actor;
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(String(id))
      || typeof id!=='string') return reply(400,{});
  // Only a single selected photo may leave the moderation API. Recheck access
  // inside the same query, including the expiration of unpublished submissions.
  if (action==='photo') {
    const row=await db.prepare(`SELECT f.jpeg FROM forum_photos f JOIN forum_posts p ON p.public_id=f.post_id
      WHERE p.public_id=? AND f.consent_version=1 AND ${recipe} AND ${valid} AND ${permitted}`)
      .bind(id,...bindings).first();
    return row?reply(200,{jpeg:row.jpeg}):reply(404,{error:'not-found'});
  }
  // Immutable submissions. State, TTL, device and references are checked within the write.
  let sql;
  if (action==='approve') {
    // Fail closed on old clients and if a photo was removed during review.
    sql=`UPDATE forum_posts AS p SET published_at=unixepoch()
      WHERE p.public_id=? AND p.published_at IS NULL AND ${valid} AND ${activeParent} AND ${permitted}
      AND ${photoReviewed===true?'':'NOT '}${hasPhoto}`;
  } else if (action==='removePhoto') {
    sql=`DELETE FROM forum_photos WHERE post_id=? AND EXISTS
      (SELECT 1 FROM forum_posts p WHERE p.public_id=forum_photos.post_id AND ${recipe} AND ${valid} AND ${permitted})`;
  } else if (action==='reject' || action==='remove') {
    sql=`DELETE FROM forum_posts AS p WHERE p.public_id=? AND ${permitted} AND ${valid}
      AND p.published_at IS ${action==='remove'?'NOT ':''}NULL AND (${children})=0`;
  } else return reply(400,{});
  const result=await moderatedWrite(db,actor,action,id,db.prepare(sql).bind(id,...bindings));
  return result.meta.changes>0?reply(200,{ok:true}):reply(409,{error:'stale'});
}

export async function onRequest({request,env}) {
  const h=request.headers, url=new URL(request.url);
  if (url.origin!==origin || request.method!=='POST' || h.get('Origin')!==origin ||
      h.get('X-TTK-Review')!=='1' || h.get('Content-Type')!=='application/json' ||
      (h.has('Sec-Fetch-Site') && h.get('Sec-Fetch-Site')!=='same-origin')) return reply(403,{});
  if (!request.body || Number(h.get('Content-Length'))>1024) return reply(400,{});
  let input;
  try {
    let buf='';
    for await(const part of request.body) {
      buf+=new TextDecoder().decode(part);
      if(buf.length>1024) return reply(400,{});
    }
    input=JSON.parse(buf);
    if (!input || typeof input.action!=='string') return reply(400,{});
  } catch {return reply(400,{});}
  const db=env.PUBLIC_TRACES_DB;
  const access=useAccess(env);
  try {
    let actor;
    const mail=access?null:await mailLogin(db,h,input,reply,env.FORUM_MAIL_LOGIN);
    if(mail instanceof Response) return mail;
    if(mail) actor=mail;
    else if(access) {
      const session=await accessSession(env,h);
      if(!session || input.action==='pair') return reply(401,{error:'access-required',auth:'access'});
      const {issued,expires}=session;
      if(input.action==='logout') {
        // One allowed identity. Invalidate all earlier sessions immediately.
        // A replay of an already logged-out token cannot move this cutoff.
        const result=await db.prepare(`INSERT INTO forum_access_logout(id,blocked_through)
          SELECT 1,unixepoch()+30 WHERE unixepoch()<?
          ON CONFLICT(id) DO UPDATE SET blocked_through=excluded.blocked_through
          WHERE forum_access_logout.blocked_through<?`).bind(expires,issued).run();
        if(result.meta.changes!==1) return reply(401,{error:'access-required',auth:'access'});
        return reply(200,{ok:true,auth:'access'},'');
      }
      actor={access:true,permitted:accessPermission,bindings:[expires,issued]};
      const active=await db.prepare('SELECT 1 AS active WHERE '+accessPermission).bind(...actor.bindings).first();
      if(!active) return reply(401,{error:'access-required',auth:'access'});
    } else {
      const raw=(h.get('Cookie')||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(cookie+'='))?.slice(cookie.length+1);
      const token=tokenPattern.test(raw||'')?raw:'';
      if(input.action==='pair') {
        const key=token||hex(crypto.getRandomValues(new Uint8Array(32)));
        return reply(200,{fingerprint:await digest(key)},token?undefined:key);
      }
      if(!token) return reply(401,{auth:'device'});
      const fp=await digest(token);
      if(input.action==='logout') {
        await db.prepare('DELETE FROM forum_devices WHERE fingerprint=?').bind(fp).run();
        return reply(200,{ok:true},'');
      }
      const device=await db.prepare('SELECT expires_at FROM forum_devices WHERE fingerprint=? AND expires_at>unixepoch()').bind(fp).first();
      if(!device) return reply(401,{auth:'device'});
      actor={access:false,permitted:devicePermission,bindings:[fp]};
    }
    const live=['pdca','list'].includes(input.action)?await runtime(env):null;
    const hints=live?.enabled || env.FORUM_REVIEW_HINTS==='1';
    if(input.action==='pdca') {
      const [status,data]=await dashboard(db,actor,{
        FORUM_REVIEW_OFFER:live?.enabled?'shadow-v1':null,FORUM_REVIEW_HINTS:hints?'1':'0'
      });
      if(status===200 && live) data.tested=live.tested;
      return reply(status,data);
    }
    if(input.action==='pdcaUpdate') return reply(...await advance(db,actor,input));
    await ensurePhotoTable(db);
    if(input.action==='list') return await list(db,actor,input,hints);
    return await act(db,actor,input);
  } catch {return reply(503,{error:'unavailable',...(access?{auth:'access'}:{})});}
}
