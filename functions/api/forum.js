import {forumApi} from '../_lib/forum.mjs';

export function onRequest({request, env}) {
  const host = new URL(request.url).hostname.replace(/\.$/, '');
  // A shareable Pages preview never collects visitor data or opens a D1 table.
  if (host.endsWith('.pages.dev')) {
    return Response.json({available:false, preview:true}, {
      status:request.method === 'GET' ? 200 : 403,
      headers:{'Cache-Control':'no-store'}
    });
  }
  return forumApi(request, env.PUBLIC_TRACES_DB, Date.now(), env.FORUM_REVIEW_OFFER);
}
