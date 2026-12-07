import test from 'node:test';
import assert from 'node:assert/strict';
import { handle } from '../server/backend.mjs';

// Synthetic test fixtures. The live rates come from the owner's private settings.
const rates = { marble_polish: 728, marble_grind: 1430, granite_polish: 932, granite_grind: 1951 };
const choice = { area: 46.25, material: 'marble', service: 'both' };
const lead = { ...choice, name: 'Test Lead', city: 'Test City', phone: '+34000000000', consent: true, key: 'test-unique-request-0001' };
function setup() {
  const records = new Map();
  let revision = 0;
  const store = {
    async get(key) { return records.get(key)?.data || null; },
    async getWithMetadata(key) { return records.get(key) || null; },
    async setJSON(key, data, { onlyIfMatch, onlyIfNew } = {}) {
      if ((onlyIfNew && records.has(key)) || (onlyIfMatch && records.get(key)?.etag !== onlyIfMatch)) return { modified: false };
      records.set(key, { data, etag: String(++revision) }); return { modified: true };
    },
    async list({ prefix }) { return { blobs: [...records.keys()].filter(k => k.startsWith(prefix)).map(key => ({ key })) }; }
  };
  const env = { getStore: () => store, password: 'synthetic-only-testing-password', initialRates: JSON.stringify(rates), readPanel: async () => 'Private panel' };
  function call(method, path, body, owner=false, extra={}) {
    const headers = { 'content-type': 'application/json', ...extra };
    if(owner) headers.authorization = 'Basic ' + Buffer.from('admin:' + env.password).toString('base64');
    return handle(new Request('https://example.test' + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }), env);
  }
  return { call, env };
}

test('all six quotes expose precisely the selection, total and currency', async () => {
  const { call } = setup();
  for(const material of ['marble','granite']) for(const service of ['polish','grind','both']) {
    const area = 2.5;
    const rate = service === 'both' ? rates[material+'_polish'] + rates[material+'_grind'] : rates[material+'_'+service];
    const res = await call('POST','/api/quote',{ area, material, service });
    assert.deepEqual(await res.json(), { area, material, service, totalCents: Math.round(area * rate), currency:'EUR' });
  }
});
test('admin pages and APIs require the owner credential', async () => {
  const {call,env} = setup();
  for(const p of ['/admin','/admin.html','/api/admin/settings','/api/admin/leads']) assert.equal((await call('GET',p)).status,401);
  assert.equal((await call('GET','/admin',undefined,true)).status,200);
  env.password = ''; assert.equal((await call('GET','/admin',undefined,true)).status,401);
});
test('settings are immediately effective and stale concurrent edits conflict', async () => {
  const { call } = setup(); const changes={...rates, marble_grind: 3200,revision:0};
  const responses=await Promise.all([call('PUT','/api/admin/settings',changes,true),call('PUT','/api/admin/settings',changes,true)]);
  assert.deepEqual(responses.map(r=>r.status).sort(),[200,409]);
  const res=await call('POST','/api/quote',{area:2,material:'marble',service:'grind'});
  assert.equal((await res.json()).totalCents,6400);
});
test('a submitted request is saved once with server total, contacts and consent', async () => {
  const { call } = setup();
  const client={...lead,totalCents:1};const first=await (await call('POST','/api/leads',client)).json();
  assert.deepEqual(await (await call('POST','/api/leads',client)).json(),first);
  assert.equal(first.totalCents,Math.round(choice.area*(rates.marble_polish+rates.marble_grind)));
  const {leads} = await (await call('GET','/api/admin/leads',undefined,true)).json();
  assert.equal(leads.length,1); assert.equal(leads[0].phone,lead.phone); assert.equal(leads[0].consent,true);
  assert.equal((await call('PATCH','/api/admin/leads',{id:first.id,status:'contacted'},true)).status,200);
  const saved=await (await call('GET','/api/admin/leads',undefined,true)).json(); assert.equal(saved.leads[0].status,'contacted');
});
test('invalid areas, missing consent and foreign origins fail',async()=>{
  const {call}=setup();
  for(const area of [-1,0,5001,1.005]) assert.equal((await call('POST','/api/quote',{...choice,area})).status,400);
  assert.equal((await call('POST','/api/leads',{...lead,consent:false})).status,400);
  assert.equal((await call('PUT','/api/admin/settings',{...rates,revision:0},true,{origin:'https://elsewhere.test'})).status,400);
});
test('owner can initialize an empty installation without dummy public prices',async()=>{
  const {call,env}=setup(); env.initialRates=undefined;
  assert.equal((await call('POST','/api/quote',choice)).status,503);
  assert.equal((await (await call('GET','/api/admin/settings',undefined,true)).json()).revision,0);
  assert.equal((await call('PUT','/api/admin/settings',{...rates,revision:0},true)).status,200);
  assert.equal((await call('POST','/api/quote',choice)).status,200);
});
