// Access must be configured on the edge for both the page and the API.
// Validate the assertion again here. Never use an unsigned identity header or a
// client-supplied key URL. An isolate caches only public keys, never user claims.
const hex64 = /^[a-f0-9]{64}$/;
const teamSlug = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const singleEmail = /^[A-Za-z0-9._+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/;
const rs256 = {name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'};
const encoder = new TextEncoder();
const utf8 = new TextDecoder('utf-8',{fatal:true});
let cached;

export function useAccess(env) {
  // Partial settings, typos and empty explicit modes must not revive device access.
  return env.FORUM_ADMIN_AUTH !== undefined || env.FORUM_ACCESS_TEAM !== undefined ||
    env.FORUM_ACCESS_AUD !== undefined || env.FORUM_ACCESS_EMAIL !== undefined;
}

function bytes(s) {
  if (!/^[A-Za-z0-9_-]+$/.test(s) || s.length%4===1) throw Error();
  const b64=s.replace(/-/g,'+').replace(/_/g,'/');
  const raw=atob(b64.padEnd(Math.ceil(b64.length/4)*4,'='));
  if (btoa(raw).replace(/=+$/,'')!==b64) throw Error();
  return Uint8Array.from(raw,c=>c.charCodeAt(0));
}
function object(s) {
  const x=JSON.parse(utf8.decode(bytes(s)));
  if (!x || typeof x!=='object' || Array.isArray(x)) throw Error();
  return x;
}

async function signingKey(issuer,kid) {
  const now=Date.now();
  if (cached?.issuer===issuer && now<cached.until) {
    const key=cached.keys.get(kid);
    if (key || now<cached.refreshAfter) return key;
  }
  const response=await fetch(issuer+'/cdn-cgi/access/certs',{
    method:'GET',redirect:'error',credentials:'omit',signal:AbortSignal.timeout(4000)
  });
  if (!response.ok) throw Error();
  const jwks=await response.json();
  if (!Array.isArray(jwks.keys) || !jwks.keys.length || jwks.keys.length>12) throw Error();
  const keys=new Map();
  for (const k of jwks.keys) {
    if (k?.kty!=='RSA' || k.alg!=='RS256' || k.use!=='sig' ||
        typeof k.kid!=='string' || !hex64.test(k.kid) || keys.has(k.kid) ||
        typeof k.n!=='string' || k.n.length>1400 || k.e!=='AQAB') throw Error();
    const key=await crypto.subtle.importKey('jwk',{kty:'RSA',n:k.n,e:k.e},rs256,false,['verify']);
    if (key.algorithm.modulusLength<2048) throw Error();
    keys.set(k.kid,key);
  }
  cached={issuer,keys,until:now+300000,refreshAfter:now+30000};
  return keys.get(kid);
}

export async function accessSession(env,headers) {
  const {FORUM_ADMIN_AUTH:mode,FORUM_ACCESS_TEAM:team,FORUM_ACCESS_AUD:aud,FORUM_ACCESS_EMAIL:email}=env;
  if (mode!=='access' || typeof team!=='string' || !teamSlug.test(team) ||
      typeof aud!=='string' || !hex64.test(aud) || typeof email!=='string' ||
      email.length>254 || !singleEmail.test(email)) throw Error('Access configuration incomplete');
  const issuer='https://'+team+'.cloudflareaccess.com';
  const jwt=headers.get('Cf-Access-Jwt-Assertion');
  if (!jwt || jwt.length>16384) return null;
  const parts=jwt.split('.');
  if (parts.length!==3) return null;
  let header,claims,sig;
  try {
    header=object(parts[0]);
    claims=object(parts[1]);
    sig=bytes(parts[2]);
  } catch {return null;}
  if (header.alg!=='RS256' || header.typ!=='JWT' || typeof header.kid!=='string' ||
      !hex64.test(header.kid) || 'crit' in header || 'b64' in header ||
      'jku' in header || 'jwk' in header || 'x5u' in header) return null;
  const {iat,nbf,exp,sub}=claims;
  const now=Math.floor(Date.now()/1000);
  // Only an interactive, single-application, single-user token. Email aliases
  // are not equivalent. OTP itself is enforced by the Access policy.
  if (claims.iss!==issuer || !Array.isArray(claims.aud) || claims.aud.length!==1 ||
      claims.aud[0]!==aud || claims.type!=='app' || typeof sub!=='string' || !sub.trim() ||
      typeof claims.email!=='string' || !singleEmail.test(claims.email) ||
      claims.email.toLowerCase()!==email.toLowerCase() || 'common_name' in claims ||
      !Number.isSafeInteger(iat) || iat>now || !Number.isSafeInteger(exp) ||
      exp<=now || exp-iat>3600 || !Number.isSafeInteger(nbf) || nbf>now) return null;
  const key=await signingKey(issuer,header.kid);
  if (!key || !await crypto.subtle.verify(rs256,key,sig,encoder.encode(parts[0]+'.'+parts[1]))) return null;
  return {issued:iat,expires:exp};
}
