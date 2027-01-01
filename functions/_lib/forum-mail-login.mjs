import {digest} from './forum-hints.mjs';

const names={challenge:'__Host-ttk-challenge',mail:'__Host-ttk-mail',device:'__Host-ttk-review'};
const key=/^[0-9a-f]{64}$/;
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('');
function read(headers,name) {
  const match=(headers.get('Cookie')||'').split(';').map(x=>x.trim()).filter(x=>x.startsWith(name+'='));
  const token=match.length===1 ? match[0].slice(name.length+1) : '';
  return key.test(token)?token:'';
}
function cookie(response,name,value='',age=0) {
  response.headers.append('Set-Cookie',name+'='+value+'; Max-Age='+age+'; Secure; HttpOnly; SameSite=Strict; Path=/');
  return response;
}
const enabled="id=1 AND mode IN ('pilot','mail')";
const session=`EXISTS(SELECT 1 FROM forum_login_sessions s JOIN forum_login l ON l.recipient=s.recipient
  WHERE s.fingerprint=? AND s.expires>unixepoch() AND l.id=1 AND l.mode IN ('pilot','mail'))`;
const device=`EXISTS(SELECT 1 FROM forum_devices WHERE fingerprint=? AND expires_at>unixepoch())
  AND EXISTS(SELECT 1 FROM forum_login WHERE id=1 AND mode=? AND mode IN ('device','pilot'))`;

async function requestCode(db,headers,email,auth,reply) {
  if(typeof email!=='string' || email.length>254 || !/^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email.trim()))
    return reply(400,{error:'invalid-email',auth});
  const recipient=await digest('ttk-notice-v1/'+email.trim().toLowerCase());
  const nonce=random(), previous=read(headers,names.challenge);
  const mark=await digest('ttk-login-challenge-v1/'+nonce);
  // No recipient enumeration. Requests for another address consume no budget.
  // Never send to a value from the browser. The timer knows the fixed destination.
  const queue=db.prepare(`INSERT INTO forum_login_requests(nonce,recipient)
    SELECT ?,recipient FROM forum_login WHERE ${enabled} AND recipient=?
    AND NOT EXISTS(SELECT 1 FROM forum_login_requests WHERE created>unixepoch()-90)
    AND (SELECT count(*) FROM forum_login_requests WHERE created>unixepoch()-900)<3
    AND (SELECT count(*) FROM forum_login_requests WHERE created>unixepoch()-86400)<8`)
    .bind(mark,recipient);
  if(previous) {
    // An accepted replacement invalidates the previous code in the same browser.
    const before=await digest('ttk-login-challenge-v1/'+previous);
    await db.batch([queue,db.prepare(`UPDATE forum_login_requests SET verifier=NULL,state='closed'
      WHERE nonce=? AND EXISTS(SELECT 1 FROM forum_login_requests WHERE nonce=?)`).bind(before,mark)]);
  } else await queue.run();
  return cookie(reply(202,{ok:true,auth}),names.challenge,nonce,600);
}

async function verify(db,headers,code,auth,reply) {
  if(typeof code!=='string'||!/^[0-9]{8}$/.test(code)) return reply(400,{error:'invalid-format',auth});
  const raw=read(headers,names.challenge);
  const invalid=()=>reply(401,{error:'invalid-code',auth});
  if(!raw) return invalid();
  const nonce=await digest('ttk-login-challenge-v1/'+raw);
  const proof=await digest('ttk-login-code-v1/'+nonce+'/'+code);
  const token=random(),fp=await digest('ttk-login-session-v1/'+token);
  // A single transaction verifies the proof, consumes one attempt, invalidates a
  // used challenge and issues a new bearer unrelated to both the code and nonce.
  const [issued,,sessions]=await db.batch([
    db.prepare(`INSERT INTO forum_login_sessions(fingerprint,recipient,expires)
      SELECT ?,recipient,unixepoch()+3600 FROM forum_login_requests
      WHERE nonce=? AND state='sent' AND verifier=? AND attempts<5
      AND created>unixepoch()-600 AND created<=unixepoch()
      AND recipient=(SELECT recipient FROM forum_login WHERE ${enabled})`).bind(fp,nonce,proof),
    db.prepare(`UPDATE forum_login_requests SET attempts=attempts+1,
      state=CASE WHEN attempts=4 OR verifier=? OR created<=unixepoch()-600 THEN 'closed' ELSE state END,
      verifier=CASE WHEN attempts=4 OR verifier=? OR created<=unixepoch()-600 THEN NULL ELSE verifier END
      WHERE nonce=? AND state='sent' AND attempts<5`).bind(proof,proof,nonce),
    db.prepare('SELECT expires FROM forum_login_sessions WHERE fingerprint=?').bind(fp)
  ]);
  if(issued.meta.changes!==1 || !sessions.results[0]) return invalid();
  const response=reply(200,{ok:true,auth:'mail',expires:sessions.results[0].expires});
  cookie(response,names.challenge);
  return cookie(response,names.mail,token,3600);
}

async function logout(db,headers,mode,auth,reply) {
  const statements=[];
  const raw=read(headers,names.mail),legacy=read(headers,names.device),nonce=read(headers,names.challenge);
  if(raw) statements.push(db.prepare('DELETE FROM forum_login_sessions WHERE fingerprint=?')
    .bind(await digest('ttk-login-session-v1/'+raw)));
  if(legacy && mode!=='mail') statements.push(db.prepare(`DELETE FROM forum_devices WHERE fingerprint=?
    AND EXISTS(SELECT 1 FROM forum_login WHERE id=1 AND mode IN ('pilot','device'))`).bind(await digest(legacy)));
  if(nonce) statements.push(db.prepare("UPDATE forum_login_requests SET state='closed',verifier=NULL WHERE nonce=?")
    .bind(await digest('ttk-login-challenge-v1/'+nonce)));
  if(statements.length) await db.batch(statements);
  const response=reply(200,{ok:true,auth});
  for(const name of Object.values(names)) cookie(response,name);
  return response;
}

// Called after the origin, method, content type, size and CSRF checks. Access
// authentication is separate. Return null only for an unconfigured installation.
export async function mailLogin(db,headers,input,reply,required) {
  const unavailable=()=>reply(503,{auth:'mail',error:'unavailable'});
  if(required!==undefined && required!=='required') return unavailable();
  const present=await db.prepare("SELECT 1 AS yes FROM sqlite_master WHERE type='table' AND name='forum_login'").first();
  if(!present) return required===undefined?null:unavailable();
  const rows=await db.prepare('SELECT id,mode,recipient FROM forum_login LIMIT 2').all();
  if(rows.results.length!==1) return unavailable();
  const {id,mode,recipient}=rows.results[0];
  if(id!==1 || !['device','pilot','mail'].includes(mode) || (required==='required'&&mode!=='mail') ||
    (recipient!==null && (typeof recipient!=='string'||!key.test(recipient))) ||
    (mode==='mail' && !recipient)) return unavailable();
  const {action}=input;
  const challenge=()=>reply(401,{auth:mode});
  if(action==='mailRequest'||action==='mailVerify') {
    if(mode==='device') return challenge();
    if(!recipient) return unavailable();
    return action==='mailRequest'?requestCode(db,headers,input.email,mode,reply):verify(db,headers,input.code,mode,reply);
  }
  const legacy=read(headers,names.device);
  if(action==='pair') {
    if(mode!=='device') return challenge();
    const token=legacy||random();
    return reply(200,{fingerprint:await digest(token)},legacy?undefined:token);
  }
  const raw=read(headers,names.mail);
  let actor;
  if(mode!=='device' && raw) {
    const fp=await digest('ttk-login-session-v1/'+raw);
    const row=await db.prepare(`SELECT s.expires FROM forum_login_sessions s JOIN forum_login l
      ON l.recipient=s.recipient WHERE l.id=1 AND l.mode IN ('pilot','mail')
      AND s.fingerprint=? AND s.expires>unixepoch()`).bind(fp).first();
    if(row) actor={access:false,auth:'mail',mailPilot:mode==='pilot',expires:row.expires,permitted:session,bindings:[fp]};
  }
  if(action==='logout') return logout(db,headers,mode,actor?.auth||(mode==='mail'?'mail':'device'),reply);
  if(actor) return actor;
  if(mode!=='mail' && legacy) {
    const bindings=[await digest(legacy),mode];
    const valid=await db.prepare('SELECT 1 AS ok WHERE '+device).bind(...bindings).first();
    if(valid) return {access:false,auth:'device',mailPilot:mode==='pilot',permitted:device,bindings};
  }
  return challenge();
}
