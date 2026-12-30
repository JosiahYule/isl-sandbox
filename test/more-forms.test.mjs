// ISL's referral form, and the AS and ADS contact form: who gets each one. Sends no real email.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';
import { build } from 'esbuild';
async function endpoint(fn) {
  const code = (await build({ entryPoints: [`assistant/supabase/functions/${fn}/index.ts`], bundle: true, write: false, platform: 'node', format: 'cjs' })).outputFiles[0].text;
  return () => { let handler; const sends = [];
    const env = { RESEND_API_KEY: 'k', REQUEST_FROM: 'isl@x.test', REQUEST_FROM_AS: 'as@x.test', REQUEST_FROM_ADS: 'ads@x.test' };
    vm.runInNewContext(code, { Deno: { env: { get: (k) => env[k] }, serve: (f) => { handler = f; } }, crypto: webcrypto, Request, Response, TextDecoder, AbortSignal, console,
      fetch: async (u, o) => { sends.push(JSON.parse(o.body)); return new Response('{"id":"x"}', { status: 200 }); } });
    return { sends, post: (b, origin) => handler(new Request('https://e.test', { method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: JSON.stringify(b) })) }; };
}
const referral = await endpoint('isl-referral'), contact = await endpoint('specialist-contact');
const ref = { your_first_name: 'A', your_last_name: 'B', your_email: 'a@example.test', company: 'Acme', contact_first_name: 'C', contact_last_name: 'D', contact_email: 'c@example.test', additional_information: '' };
const msg = { first_name: 'A', last_name: 'B', email: 'a@example.test', topic: 'Something else', message: 'Hi' };

test('referrals go to Chance, and replying answers the person who made them', async () => {
  const e = referral();
  assert.equal((await e.post(ref, 'https://www.integratedstaffing.ca')).status, 200);
  assert.equal(e.sends[0].to[0], 'chance@integratedstaffing.ca'); assert.equal(e.sends[0].reply_to, ref.your_email);
  assert.equal(e.sends[0].subject, 'Referral: Acme'); assert.match(e.sends[0].text, /Contact's email: c@example\.test/);
  assert.equal((await e.post({ ...ref, contact_email: 'nope' }, 'https://www.integratedstaffing.ca')).status, 400);
  assert.equal((await e.post(ref, 'https://unrelated.test')).status, 403);
});

test('AS and ADS contact messages go to the same people as their request forms, from the right brand', async () => {
  for (const [office, who] of [['Halifax', 'ellen'], ['Moncton', 'sarah'], ["St. John's", 'lori'], ['St. John’s', 'lori'], ['Outside Atlantic Canada', 'ellen'], ['', 'ellen']]) {
    for (const [site, brand, from] of [['https://www.accountantstaffing.ca', 'Accountant', 'as@x.test'], ['https://administrativestaffing.ca', 'Administrative', 'ads@x.test']]) {
      const e = contact();
      assert.equal((await e.post({ ...msg, office, brand: 'as' }, site)).status, 200);
      assert.match(e.sends[0].to[0], new RegExp(`^${who}`), `${office} ${brand}`);
      assert.equal(e.sends[0].from, from); assert(e.sends[0].subject.startsWith(`${brand} Staffing: `));
    }
  }
});
