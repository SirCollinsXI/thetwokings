import {discoveriesApi} from '../_lib/fundstuecke.mjs';

export function onRequest({request, env}) {
  return discoveriesApi(request, env.PUBLIC_TRACES_DB);
}
