// Called only by the private scheduled notifier after its normal recipient check.
export async function sendLogin(env) {
  const {FORUM:db,NOTICE,FORUM_FROM:from,FORUM_TO:to,RECIPIENT_DIGEST:target}=env;
  const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),
    n=>n.toString(16).padStart(2,'0')).join('');
  if(!db || typeof to!=='string' || to!==to.toLowerCase() || await hash('ttk-notice-v1/'+to)!==target) return 'disabled';
  const query=(sql,...args)=>db.prepare(sql).bind(...args);
  const conf=await db.prepare("SELECT mode,recipient FROM forum_login WHERE id=1").first();
  if(!['pilot','mail'].includes(conf?.mode) || (conf.recipient!==null && conf.recipient!==target)) return 'disabled';
  if(conf.recipient===null) await query("UPDATE forum_login SET recipient=? WHERE id=1 AND mode IN ('pilot','mail') AND recipient IS NULL",target).run();
  const [, , , pending]=await db.batch([
    db.prepare('DELETE FROM forum_login_sessions WHERE expires<=unixepoch()'),
    db.prepare('DELETE FROM forum_login_requests WHERE created<=unixepoch()-86400'),
    db.prepare("UPDATE forum_login_requests SET verifier=NULL,state='closed' WHERE created<=unixepoch()-600 AND state<>'closed'"),
    query("SELECT nonce FROM forum_login_requests WHERE state='pending' AND recipient=? AND created>unixepoch()-600 AND created<=unixepoch() ORDER BY created LIMIT 1",target)
  ]);
  const nonce=pending.results[0]?.nonce;
  if(!nonce) return 'quiet';
  let n;
  do n=crypto.getRandomValues(new Uint32Array(1))[0]; while(n>=4200000000);
  const code=String(n%100000000).padStart(8,'0');
  const proof=await hash('ttk-login-code-v1/'+nonce+'/'+code);
  const claim=await query(`UPDATE forum_login_requests SET state='claimed',verifier=?
    WHERE nonce=? AND state='pending' AND recipient=? AND created>unixepoch()-600
    AND EXISTS(SELECT 1 FROM forum_login WHERE id=1 AND mode IN ('pilot','mail') AND recipient=?)`,proof,nonce,target,target).run();
  if(claim.meta.changes!==1) return 'quiet';
  let ok=false;
  try {
    const sent=await NOTICE.send({from,to,subject:'TheTwoKings · Anmeldung im Admin Center',
      text:'Dein Anmeldecode lautet '+code+'. Er gilt nur im anfragenden Browser bis zehn Minuten nach Anforderung. Gib ihn nur auf https://thetwokings.de/admin/ ein. Wenn du ihn nicht angefordert hast, ignoriere diese Nachricht.'});
    ok=typeof sent?.messageId==='string' && !!sent.messageId.trim();
  } catch { /* Never log the message or repeat an uncertain delivery. */ }
  const done=await query(`UPDATE forum_login_requests SET state=?,verifier=?
    WHERE nonce=? AND state='claimed' AND verifier=? AND created>unixepoch()-600`,
    ok?'sent':'closed',ok?proof:null,nonce,proof).run();
  return ok && done.meta.changes===1?'accepted':'uncertain';
}
