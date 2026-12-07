import { getStore } from '@netlify/blobs';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { handle } from '../server/backend.mjs';

export const serve = (request) => handle(request, {
  getStore: () => getStore({ name: 'stone-care', consistency: 'strong' }),
  password: process.env.TP_ADMIN_PASSWORD,
  initialRates: process.env.TP_INITIAL_RATES,
  readPanel: () => readFile(resolve('server/admin.html'), 'utf8')
});
