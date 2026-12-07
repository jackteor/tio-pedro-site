import { serve } from '../server/runtime.mjs';

export const config = {
  path: '/api/leads',
  method: 'POST',
  rateLimit: { action: 'rate_limit', aggregateBy: ['ip', 'domain'], windowSize: 600, windowLimit: 8 }
};
export default serve;
