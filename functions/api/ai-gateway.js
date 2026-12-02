import { handleGateway } from '../_lib/ai-gateway.mjs';

export const onRequest = ({request, env}) => handleGateway(request, env);
