import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';
import { build } from 'esbuild';

const bundle = await build({ entryPoints: ['assistant/supabase/functions/specialist-request/index.ts'], bundle: true, write: false, platform: 'node', format: 'cjs' });
function endpoint(env = {}, response = () => new Response('{"id":"email-test"}', { status: 200 })) {
  let handler; const sends = [];
  const all = { RESEND_API_KEY: 'k', REQUEST_FROM_AS: 'AS <web@as.test>', REQUEST_FROM_ADS: 'ADS <web@ads.test>', ...env };
  vm.runInNewContext(bundle.outputFiles[0].text, { Deno: { env: { get: (k) => all[k] }, serve: (fn) => { handler = fn; } },
    crypto: webcrypto, Request, Response, TextDecoder, AbortSignal, console, fetch: async (url, options) => { sends.push({ url, options }); return response(options); } });
  return { handler, sends };
}
const body = { service: 'direct', role: 'A senior accountant', location: 'New Brunswick', name: 'Test Employer', email: 'employer@example.test' };
const req = (b, origin = 'https://www.accountantstaffing.ca') => new Request('https://example.test/functions/v1/specialist-request', { method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: JSON.stringify(b) });

test('routes by province to the recruiter who covers it, the same people for both brands', async () => {
  const { handler, sends } = endpoint();
  const r = await (await handler(req(body))).json();
  assert.equal(r.accepted, true); assert.equal(r.routedTo, 'Sarah Morin');
  const email = JSON.parse(sends[0].options.body);
  assert.deepEqual(email.to, ['sarah@accountantstaffing.com']); assert.equal(email.from, 'AS <web@as.test>'); assert.equal(email.reply_to, 'employer@example.test');
  assert(email.subject.startsWith('Accountant Staffing: A permanent hire, New Brunswick'));
  // Newfoundland and Labrador to Lori; Nova Scotia, PEI and anywhere else in Canada to Ellen; ADS the same people
  for (const location of ['Newfoundland and Labrador', 'Nova Scotia', 'Prince Edward Island', 'Elsewhere in Canada']) await handler(req({ ...body, location }));
  assert.deepEqual(sends.slice(1).map((s) => JSON.parse(s.options.body).to[0]),
    ['lori@accountantstaffing.com', 'ellen@accountantstaffing.com', 'ellen@accountantstaffing.com', 'ellen@accountantstaffing.com']);
  const ads = endpoint(); // a fresh visitor: the form allows five sends each
  await ads.handler(req({ ...body, location: 'Newfoundland and Labrador' }, 'https://www.administrativestaffing.ca'));
  const adsEmail = JSON.parse(ads.sends[0].options.body);
  assert.deepEqual(adsEmail.to, ['lori@accountantstaffing.com']); assert.equal(adsEmail.from, 'ADS <web@ads.test>');
});

test('the sandbox names the brand; a live site cannot pose as the other brand', async () => {
  const { handler, sends } = endpoint();
  const r = await (await handler(req({ ...body, location: 'Nova Scotia', brand: 'ads' }, 'https://josiahyule.github.io'))).json();
  assert.equal(r.accepted, true); assert.equal(JSON.parse(sends[0].options.body).from, 'ADS <web@ads.test>');
  await handler(req({ ...body, brand: 'ads' })); // from accountantstaffing.ca: stays AS
  assert.equal(JSON.parse(sends[1].options.body).from, 'AS <web@as.test>');
  assert.equal((await handler(req({ ...body, brand: 'isl' }, 'https://josiahyule.github.io'))).status, 400);
});

test('REQUEST_TO can send a recruiter\'s requests somewhere else; nothing is sent until the sender is set', async () => {
  const redirected = endpoint({ REQUEST_TO: JSON.stringify({ sarah: 'nb-inbox@example.test' }) });
  await redirected.handler(req(body));
  assert.deepEqual(JSON.parse(redirected.sends[0].options.body).to, ['nb-inbox@example.test']);
  const noSender = endpoint({ REQUEST_FROM_ADS: '' });
  assert.equal((await noSender.handler(req(body, 'https://www.administrativestaffing.ca'))).status, 500);
  assert.equal(noSender.sends.length, 0);
});

test('bots, bad emails, foreign sites and provider failures never become leads', async () => {
  const { handler, sends } = endpoint();
  assert.equal((await (await handler(req({ ...body, website: 'x' }))).json()).accepted, false);
  assert.equal((await handler(req({ ...body, email: 'bad' }))).status, 400);
  assert.equal((await handler(req(body, 'https://unrelated.test'))).status, 403);
  assert.equal(sends.length, 0);
  assert.equal((await endpoint({}, () => new Response('{}', { status: 500 })).handler(req(body))).status, 502);
});
