import { serve } from '../server/runtime.mjs';

export const config = {
  path: ['/admin', '/admin/', '/admin.html', '/api/admin/settings', '/api/admin/leads', '/api/quote']
};
export default serve;
