import {fingerprint, POLICY} from './forum-hints.mjs';
import {POLICIES} from './forum-policy.mjs';

const boards=Object.keys(POLICIES);
const steps=['plan','do','check','act'];
const goals=['safety','caution','coverage','reliability'];
const metrics=['arrivals','approved','rejected','safeApproved','safeRejected','cautiousApproved','cautiousRejected','failed'];
const day=86400;
const expired='day < unixepoch()/86400-29';
const permissionLost=actor=>[401,{auth:actor.access?'access':actor.mailPilot?'pilot':actor.auth||'device'}];

// The first installation time is stable through repeated migrations. Probe
// optional tables before including them in the transaction of a manual action.
async function installed(db,{permitted,bindings}) {
  const row=await db.prepare(`SELECT updated FROM forum_pdca_cycles
    WHERE category='*' AND ${permitted}
    AND NOT EXISTS(SELECT day,category,metric,total FROM forum_pdca_daily WHERE 0)
    AND NOT EXISTS(SELECT h.verdict,h.fingerprint,h.policy,h.checked_at,h.version,h.automatic,c.version,c.chosen_at
      FROM forum_review_hints h JOIN forum_review_choices c ON c.post_id=h.post_id WHERE 0)`).bind(...bindings).first();
  return Number.isSafeInteger(row?.updated) ? row.updated : null;
}

function purge(db,{permitted,bindings}) {
  return db.prepare(`DELETE FROM forum_pdca_daily WHERE ${expired} AND ${permitted}`).bind(...bindings);
}

export async function dashboard(db,actor,env) {
  const {permitted,bindings}=actor;
  const start=await installed(db,actor).catch(()=>null);
  const available=start!==null;
  const statements=[
    db.prepare(`SELECT p.category, sum(p.published_at IS NULL) AS pending,
      sum(p.submitted_at>=max(?,(unixepoch()/86400-29)*86400)) AS arrivals
      FROM forum_posts p WHERE p.consent_version=1 AND p.submitted_at>unixepoch()-2592000
      AND p.submitted_at<=unixepoch() AND ${permitted} GROUP BY p.category`).bind(start||0,...bindings)
  ];
  if(available) statements.push(
    purge(db,actor),
    db.prepare(`SELECT category,metric,sum(total) AS n FROM forum_pdca_daily
      WHERE day BETWEEN unixepoch()/86400-29 AND unixepoch()/86400 AND ${permitted}
      GROUP BY category,metric`).bind(...bindings),
    db.prepare(`SELECT category,revision,goal,updated FROM forum_pdca_cycles
      WHERE category<>'*' AND ${permitted}`).bind(...bindings)
  );
  statements.push(db.prepare(`SELECT unixepoch() AS now WHERE ${permitted}`).bind(...bindings));
  const result=await db.batch(statements);
  const clock=result.pop().results[0];
  if(!clock) return permissionLost(actor);
  const now=clock.now, since=available?Math.max(start,(Math.floor(now/day)-29)*day):null;
  const rows=new Map(boards.map(category=>[category,{
    category,pending:0,...Object.fromEntries(metrics.map(key=>[key,available?0:null])),
    cycle:{step:'plan',goal:null,revision:0,updated:null}
  }]));
  for(const item of result[0].results) {
    const row=rows.get(item.category);
    if(row) {
      row.pending=item.pending;
      if(available) row.arrivals=item.arrivals;
    }
  }
  if(available) {
    for(const {category,metric,n} of result[2].results) {
      const row=rows.get(category);
      if(!row) continue;
      if(metric==='removed') row.arrivals+=n;
      else if(metrics.includes(metric)) row[metric]=n;
    }
    for(const {category,revision,goal,updated} of result[3].results) {
      if(rows.has(category) && Number.isSafeInteger(revision) && revision>=0 &&
          Number.isSafeInteger(updated) && (revision%4===0 ? goal===null : goals.includes(goal))) {
        rows.get(category).cycle={step:steps[revision%4],goal,revision,updated};
      }
    }
  }
  const offer=['shadow-v1','auto-v1'].includes(env.FORUM_REVIEW_OFFER)?env.FORUM_REVIEW_OFFER:null;
  return [200,{available,days:30,since,now,offer,hints:env.FORUM_REVIEW_HINTS==='1',boards:[...rows.values()]}];
}

export async function advance(db,actor,input) {
  const {category,revision,goal=null}=input;
  if(Object.keys(input).some(k=>!['action','category','revision','goal'].includes(k)) ||
     !boards.includes(category) || !Number.isSafeInteger(revision) || revision<0 ||
     revision===Number.MAX_SAFE_INTEGER || ((goal!==null || revision%4===0) && !goals.includes(goal)))
    return [400,{error:'invalid-cycle'}];
  if((await installed(db,actor).catch(()=>null))===null) return [503,{error:'pdca-unavailable'}];
  const {permitted,bindings}=actor;
  // A stale tab cannot create a missing cycle at a later step or replace a goal.
  const next=revision===0
    ? db.prepare(`INSERT INTO forum_pdca_cycles(category,revision,goal)
        SELECT ?,1,? WHERE ${permitted} ON CONFLICT(category) DO NOTHING`).bind(category,goal,...bindings)
    : db.prepare(`UPDATE forum_pdca_cycles SET revision=revision+1,updated=unixepoch(),
        goal=CASE revision%4 WHEN 0 THEN ? WHEN 3 THEN NULL ELSE goal END
        WHERE category=? AND revision=? AND (revision%4=0 OR ? IS NULL OR goal=?)
        AND ${permitted}`).bind(goal,category,revision,goal,goal,...bindings);
  return (await next.run()).meta.changes===1?[200,{ok:true}]:[409,{error:'stale'}];
}

async function record(db,actor,row,action,start) {
  const {permitted,bindings}=actor;
  const events=[];
  // Reconstruct arrivals even when a rejection or withdrawal deletes the post.
  // The day of arrival and the day of decision may differ.
  if(action!=='approve' && row.submitted_at>=start && row.submitted_at<=row.decided)
    events.push([Math.floor(row.submitted_at/day),'removed']);
  if(action!=='remove') {
    const today=Math.floor(row.decided/day);
    const approved=action==='approve';
    events.push([today,approved?'approved':'rejected']);
    if(row.fingerprint && !row.photo && row.nick==='' &&
       row.fingerprint===await fingerprint({...row,photo:false})) {
      if(row.verdict==='failed') events.push([today,'failed']);
      else if(['safe','review','hold'].includes(row.verdict)) {
        const label=row.verdict==='safe'?'safe':'cautious';
        events.push([today,label+(approved?'Approved':'Rejected')]);
      }
    }
  }
  const statements=events.map(([stamp,metric])=>db.prepare(`INSERT INTO forum_pdca_daily(day,category,metric,total)
    SELECT ?,?,?,1 WHERE ? BETWEEN unixepoch()/86400-29 AND unixepoch()/86400 AND ${permitted}
    ON CONFLICT(day,category,metric) DO UPDATE SET total=total+1`)
    .bind(stamp,row.category,metric,stamp,...bindings));
  await db.batch([purge(db,actor),...statements]);
}

// Read before deletion and take the moderator action in one transaction. Only
// a single successful change can contribute. Counters are best effort after
// commit, never a reason to retry an already completed moderation action.
export async function moderatedWrite(db,actor,action,id,mutation) {
  if(!['approve','reject','remove'].includes(action)) return mutation.run();
  const start=await installed(db,actor).catch(()=>null);
  if(start===null) return mutation.run();
  const {permitted,bindings}=actor;
  const before=db.prepare(`SELECT p.category,p.submitted_at,unixepoch() AS decided,
      p.public_id,p.language,p.title,p.body,p.nick,p.thread_id,
      EXISTS(SELECT 1 FROM forum_photos WHERE post_id=p.public_id) AS photo,h.fingerprint,h.verdict
    FROM forum_posts p
    LEFT JOIN forum_review_choices c ON c.post_id=p.public_id AND c.version='shadow-v1'
      AND c.chosen_at BETWEEN p.submitted_at AND unixepoch()
    LEFT JOIN forum_review_hints h ON h.post_id=c.post_id AND h.version=c.version AND h.policy=?
      AND h.checked_at BETWEEN c.chosen_at AND unixepoch() AND h.automatic=0
    WHERE p.public_id=? AND p.consent_version=1 AND ${permitted}`).bind(POLICY,id,...bindings);
  const [snapshot,result]=await db.batch([before,mutation]);
  const row=snapshot.results[0];
  // The target key is unique. Cascades on a rejection still represent one decision.
  if(result.meta.changes>0 && row && boards.includes(row.category))
    await record(db,actor,row,action,start).catch(()=>{});
  return result;
}
