import {precheck, REASONS, safeForAuto} from './forum-policy.mjs';

export const POLICY = 'boards-1';
export async function digest(text) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(hash), b=>b.toString(16).padStart(2,'0')).join('');
}
export const fingerprint = p => digest(JSON.stringify([
  POLICY,p.public_id,p.submitted_at,p.category,p.language,p.thread_id,p.title,p.body,p.nick,p.photo
]));

const messages = {
  manual: 'Persönliche Prüfung erforderlich. Der Text wurde nicht an die KI gesendet.',
  started: 'Prüfung noch offen. Bitte selbst entscheiden.',
  failed: 'KI-Prüfung nicht verfügbar. Bitte selbst prüfen.',
  hold: 'Die KI hat ein mögliches Risiko erkannt. Bitte genau prüfen.',
  review: 'Die KI ist unsicher. Bitte den Zusammenhang prüfen.',
  safe: 'Die KI sieht keinen Einwand. Bitte selbst entscheiden.'
};

// A missing migration or unavailable AI must never block the manual queue.
export async function addHints(db, actor, items) {
  if (!items.length) return;
  let stored = new Map();
  try {
    const rows = await db.prepare(`SELECT h.post_id,h.fingerprint,h.verdict,h.version,h.eligible
      FROM forum_review_hints h JOIN forum_review_choices c ON c.post_id=h.post_id AND c.version=h.version
      JOIN forum_posts p ON p.public_id=h.post_id
      WHERE h.post_id IN (SELECT value FROM json_each(?)) AND h.policy=? AND h.checked_at>unixepoch()-2592000
      AND p.published_at IS NULL AND p.consent_version=1 AND p.submitted_at>unixepoch()-2592000
      AND ${actor.permitted}`).bind(JSON.stringify(items.map(r=>r.id)),POLICY,...actor.bindings).all();
    stored = new Map(rows.results.map(h=>[h.post_id,h]));
  } catch { /* Local hints only. */ }
  for(const item of items) {
    const post = {...item,public_id:item.id,submitted_at:item.submitted,thread_id:item.thread};
    const check = precheck(post);
    const hint = stored.get(item.id);
    if(check.kind !== 'candidate') {
      item.hint = {label:'Bereichsregeln',text:REASONS[check.reason],priority:check.kind==='hold'};
    } else if(hint && Object.hasOwn(messages,hint.verdict) && hint.fingerprint===await fingerprint(post)) {
      const match = hint.verdict==='safe' && hint.eligible===1 && safeForAuto(post);
      const text = match && hint.version==='shadow-v1'
        ? 'Passt zur Freigabeliste. Im Test bleibt die Entscheidung bei dir.'
        : messages[hint.verdict];
      item.hint = {label:hint.verdict==='manual'?'Bereichsregeln':hint.version==='shadow-v1'?'KI · Testbetrieb':'KI · Vorprüfung',text,priority:hint.verdict==='hold'};
    } else {
      item.hint = {label:'Bereichsregeln',text:'Kein automatisches Urteil. Bitte selbst prüfen.',priority:false};
    }
  }
}
