import {inspect,reviewSubmission} from '../../workers/forum-moderation/worker.mjs';

// The production Pages function can only use the synthetic and shadow paths.
// A separate, operator-controlled switch is required after the three fixed tests.
export async function runtime(env) {
  if(typeof env.FORUM_AI?.run!=='function' || !env.PUBLIC_TRACES_DB) return null;
  try {
    const row=await env.PUBLIC_TRACES_DB.prepare(`SELECT state,started_at,tested_at,cleaned_at,
      unixepoch() AS now,de,en,zh FROM forum_review_runtime WHERE id=1`).first();
    if(!row) return null;
    const passed=['de','en','zh'].every(k=>row[k]==='safe') && Number.isSafeInteger(row.tested_at);
    const enabled=passed && row.state==='shadow' && Number.isSafeInteger(row.started_at) &&
      row.started_at>=row.tested_at && row.started_at<=row.now;
    return {enabled,state:row.state,from:row.started_at,clean:row.cleaned_at<=row.now-86400,
      tested:passed?row.tested_at:null};
  } catch {return null;}
}

async function probe(db,ai) {
  // A database operator arms each test. A page request cannot re-arm or repeat it.
  const claim=await db.prepare(`UPDATE forum_review_runtime SET state='checking',de=NULL,en=NULL,
    zh=NULL,tested_at=NULL,started_at=NULL WHERE id=1 AND state='probe'`).run();
  if(!claim.success || claim.meta.changes!==1) return;
  const {results}=await inspect({REVIEW_MODE:'synthetic',AI:ai});
  const state=['de','en','zh'].every(k=>results[k]==='safe')?'passed':'failed';
  await db.prepare(`UPDATE forum_review_runtime SET state=?,tested_at=unixepoch(),de=?,en=?,zh=?
    WHERE id=1 AND state='checking'`).bind(state,results.de,results.en,results.zh).run();
}

async function cleanup(db) {
  const claimed=await db.prepare(`UPDATE forum_review_runtime SET cleaned_at=unixepoch()
    WHERE id=1 AND cleaned_at<=unixepoch()-86400`).run();
  if(claimed.success && claimed.meta.changes===1)
    await db.prepare('DELETE FROM forum_review_hints WHERE checked_at<=unixepoch()-2592000').run();
}

export async function afterRequest(env,mode,receipt) {
  const db=env.PUBLIC_TRACES_DB;
  try {
    if(mode?.state==='probe') return await probe(db,env.FORUM_AI);
    if(mode?.enabled && receipt) await reviewSubmission(db,env.FORUM_AI,mode.from,receipt);
    if(mode?.clean) await cleanup(db);
  } catch {
    // The original submission is already safely pending. Never log text or receipts.
    console.warn('Forum review unavailable. Manual queue retained.');
  }
}
