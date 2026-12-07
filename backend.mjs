import { createHash, timingSafeEqual } from 'node:crypto';
import { calculate, InputError, leadInput, validateRates } from './pricing.mjs';

const headers = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY' };
const json = (value, status = 200) => Response.json(value, { status, headers });
const digest = value => createHash('sha256').update(value).digest();
const missingRates = 'Set the four rates in the owner panel before opening the calculator.';

function authorized(request, password) {
  if (!password || password.length < 16) return false;
  const match = /^Basic (\S+)$/i.exec(request.headers.get('authorization') || '');
  if (!match) return false;
  return timingSafeEqual(digest(Buffer.from(match[1], 'base64')), digest(`admin:${password}`));
}

async function payload(request) {
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) throw new InputError('Invalid origin');
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') throw new InputError('JSON required');
  const raw = await request.text();
  if (Buffer.byteLength(raw) > 16000) throw new InputError('Request too large');
  try { return JSON.parse(raw); } catch { throw new InputError('Invalid JSON'); }
}

async function settings(store, initialRates) {
  const saved = await store.getWithMetadata('settings', { type: 'json' });
  if (saved) return saved;
  const initial = initialRates ? validateRates(JSON.parse(initialRates)) : {};
  return { etag: null, data: { ...initial, revision: 0, updated_at: null } };
}

async function quote(data, store, env) {
  const { data: rates } = await settings(store, env.initialRates);
  if (!rates.marble_polish) throw new Error(missingRates);
  return calculate(data, rates);
}

async function submitLead(request, store, env) {
  const input = leadInput(await payload(request));
  const key = 'leads/' + input.key;
  const stored = await store.get(key, { type: 'json' });
  const receipt = row => ({ id: row.id, totalCents: row.total_cents });
  if (stored) return json(receipt(stored));
  const estimate = await quote(input, store, env);
  const { key: id, ...contact } = input;
  const record = { ...contact, id, status: 'new', total_cents: estimate.totalCents,
    consent: true, privacy_version: '2026-12-07', created_at: new Date().toISOString() };
  const { modified } = await store.setJSON(key, record, { onlyIfNew: true });
  const saved = modified ? record : await store.get(key, { type: 'json' });
  return json(receipt(saved), modified ? 201 : 200);
}

async function saveSettings(request, store, env) {
  const input = await payload(request);
  const rates = validateRates(input);
  const current = await settings(store, env.initialRates);
  if (current.data.revision !== input.revision) return json({ error: 'Concurrent edit' }, 409);
  const next = { ...rates, revision: input.revision + 1, updated_at: new Date().toISOString() };
  const condition = current.etag ? { onlyIfMatch: current.etag } : { onlyIfNew: true };
  const { modified } = await store.setJSON('settings', next, condition);
  return modified ? json(next) : json({ error: 'Concurrent edit' }, 409);
}

async function updateLead(request, store) {
  const { id, status } = await payload(request);
  if (!/^[\w-]{16,64}$/.test(id || '') || !['new', 'contacted', 'completed'].includes(status)) throw new InputError('Invalid status');
  const key = 'leads/' + id;
  const saved = await store.getWithMetadata(key, { type: 'json' });
  if (!saved) return json({ error: 'Unknown request' }, 404);
  const result = await store.setJSON(key, { ...saved.data, status }, { onlyIfMatch: saved.etag });
  return result.modified ? json({ ok: true }) : json({ error: 'Concurrent edit' }, 409);
}

async function listLeads(store) {
  const { blobs } = await store.list({ prefix: 'leads/' });
  let recent = [];
  for (let i = 0; i < blobs.length; i += 32) {
    const chunk = await Promise.all(blobs.slice(i, i + 32).map(({ key }) => store.get(key, { type: 'json' })));
    recent = [...recent, ...chunk.filter(Boolean)].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 200);
  }
  return json({ leads: recent });
}

export async function handle(request, env) {
  const path = new URL(request.url).pathname;
  const isPanel = ['/admin', '/admin/', '/admin.html'].includes(path);
  try {
    if (isPanel || path.startsWith('/api/admin/')) {
      if (!authorized(request, env.password)) return new Response('Owner sign-in required', {
        status: 401, headers: { ...headers, 'WWW-Authenticate': 'Basic realm="Tio Pedro owner", charset="UTF-8"' }
      });
      if (isPanel && request.method === 'GET') return new Response(await env.readPanel(), {
        headers: { ...headers, 'Content-Type': 'text/html; charset=utf-8' }
      });
    }
    const store = env.getStore();
    switch (`${request.method} ${path}`) {
      case 'POST /api/quote': return json(await quote(await payload(request), store, env));
      case 'POST /api/leads': return await submitLead(request, store, env);
      case 'GET /api/admin/settings': return json((await settings(store, env.initialRates)).data);
      case 'PUT /api/admin/settings': return await saveSettings(request, store, env);
      case 'GET /api/admin/leads': return await listLeads(store);
      case 'PATCH /api/admin/leads': return await updateLead(request, store);
      default: return json({ error: 'Unknown endpoint' }, 404);
    }
  } catch (error) {
    if (error instanceof InputError) return json({ error: error.message }, 400);
    console.error('Request failed', path, error.name);
    return json({ error: 'Service temporarily unavailable' }, 503);
  }
}
