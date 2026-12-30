// The ISL contact form's sending function: who gets each message (Josiah, December 30, 2026). Sends no real email.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';
import { build } from 'esbuild';
const bundle = await build({ entryPoints: ['assistant/supabase/functions/isl-contact/index.ts'], bundle: true, write: false, platform: 'node', format: 'cjs' });
function endpoint(response = () => new Response('{"id":"email-test"}', { status: 200 })) {
  let handler; const sends = [];
  const env = { RESEND_API_KEY: 'test-key', REQUEST_FROM: 'website@example.test' };
  vm.runInNewContext(bundle.outputFiles[0].text, { Deno: { env: { get: (k) => env[k] }, serve: (fn) => { handler = fn; } },
    crypto: webcrypto, Request, Response, TextDecoder, AbortSignal, console, fetch: async (url, options) => { sends.push(JSON.parse(options.body)); return response(); } });
  return { handler, sends };
}
const body = { first_name: 'Test', last_name: 'Person', email: 'test@example.test', topic: 'Looking for work', office: '', message: 'Line one\nLine two', page: '/contact' };
const req = (b, origin = 'https://www.integratedstaffing.ca') => new Request('https://example.test', { method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: JSON.stringify(b) });
const sentTo = async (b) => { const e = endpoint(); assert.equal((await e.handler(req({ ...body, ...b }))).status, 200); return e.sends[0].to[0].split('@')[0]; };

test('people looking for work reach the person for their province', async () => {
  for (const [office, who] of [['Halifax', 'skylar'], ['Moncton', 'julia'], ['Saint John', 'julia'], ['Charlottetown', 'megan'], ["St. John's", 'evan'], ['St. John’s', 'evan'], ['', 'skylar'], ['Outside Atlantic Canada', 'skylar']]) {
    assert.equal(await sentTo({ office }), who, office || 'no office');
  }
});

test('hiring messages reach the same people as the request form, and the rest go to the general inbox', async () => {
  const hire = (hiring, office) => sentTo({ topic: hiring === 'direct' ? 'Direct hire' : 'Contract staffing', hiring, office });
  assert.equal(await hire('contract', 'Halifax'), 'meg');
  assert.equal(await hire('contract', 'Saint John'), 'kelli');
  assert.equal(await hire('contract', 'Charlottetown'), 'chance');
  assert.equal(await hire('contract', "St. John's"), 'chance');
  assert.equal(await hire('contract', 'Outside Atlantic Canada'), 'chance');
  assert.equal(await hire('direct', 'Moncton'), 'zowie');
  assert.equal(await sentTo({ topic: 'Payroll and timesheets', office: 'Moncton' }), 'info');
});

test('the message is escaped, replies go to the sender, and bad or failed sends are not accepted', async () => {
  const e = endpoint();
  await e.handler(req({ ...body, message: '<b>hi</b>\nthere' }));
  assert.equal(e.sends[0].reply_to, body.email);
  assert(e.sends[0].html.includes('&lt;b&gt;hi&lt;/b&gt;\nthere'));
  assert.equal((await e.handler(req({ ...body, email: 'nope' }))).status, 400);
  assert.equal((await e.handler(req({ ...body, website: 'bot' }))).status, 200);
  assert.equal((await e.handler(req(body, 'https://unrelated.test'))).status, 403);
  assert.equal(e.sends.length, 1);
  assert.equal((await endpoint(() => new Response('{}', { status: 500 })).handler(req(body))).status, 502);
});

test('a test from Josiah comes back to him alone and says who it was for', async () => {
  const e = endpoint();
  assert.equal((await e.handler(req({ ...body, email: 'Josiah@integratedstaffing.ca', office: 'Moncton' }))).status, 200);
  assert.deepEqual([...e.sends[0].to], ['josiah@integratedstaffing.ca']);
  assert.match(e.sends[0].subject, /^\[TEST\] /);
  assert.match(e.sends[0].text, /Sent to: Julia Parker/);
});
