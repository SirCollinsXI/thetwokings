import {forumApi} from '../_lib/forum.mjs';

import {runtime,afterRequest} from '../_lib/forum-runtime.mjs';

export async function onRequest(context) {
  const {request,env}=context;
  const host = new URL(request.url).hostname.replace(/\.$/, '');
  // A shareable Pages preview never collects visitor data or opens a D1 table.
  if (host.endsWith('.pages.dev')) {
    return Response.json({available:false, preview:true}, {
      status:request.method === 'GET' ? 200 : 403,
      headers:{'Cache-Control':'no-store'}
    });
  }
  const production=new URL(request.url).origin==='https://thetwokings.de';
  const live=production && typeof context.waitUntil==='function' ? await runtime(env) : null;
  const offer=production ? (live?.enabled?'shadow-v1':null) : env.FORUM_REVIEW_OFFER;
  const response=await forumApi(request,env.PUBLIC_TRACES_DB,Date.now(),offer);
  if(live && response.ok) {
    if(request.method==='GET' && (live.state==='probe' || live.clean)) {
      context.waitUntil(afterRequest(env,live,null));
    } else if(request.method==='POST' && response.status===202 && live.enabled) {
      const row=await response.clone().json().catch(()=>null);
      if(row?.reviewChoice==='shadow-v1') context.waitUntil(afterRequest(env,live,row.receipt));
    }
  }
  return response;
}
