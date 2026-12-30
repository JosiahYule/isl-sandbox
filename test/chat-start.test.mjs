// The chat's start-up file (assistant/demo-mode.js): on ISL every message goes to the AI, on the live site
// and the sandbox alike, with links that work on each. Calls nothing real.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { transformSync } from 'esbuild';
import { JSDOM } from 'jsdom';

const LIVE = 'https://www.integratedstaffing.ca';
const reply = { reply: 'ok', links: [`${LIVE}/hire/?service=contract`, `${LIVE}/offices/halifax/`, `${LIVE}/find-work/job?id=1`, `${LIVE}/careers/apply?rpid=1`], text: `[us](${LIVE}/team/)` };
function start({ url, fileUrl, live, response }) {
  const w = new JSDOM('<!doctype html><html data-brand="isl"></html>', { url, runScripts: 'outside-only' }).window;
  if (live) w.document.documentElement.dataset.siteRoot = '/';
  const calls = []; let opts;
  w.document.documentElement.dataset.chatRequests = 'https://forms.example.test/isl-request';
  w.ISLJobChat = { mount: (o) => { opts = o; return {}; } };
  w.AbortSignal.timeout = () => undefined;
  w.fetch = async (u, o) => { calls.push(u); return response ? response() : { ok: true, status: 200, text: async () => JSON.stringify(reply) }; };
  const code = readFileSync('assistant/demo-mode.js', 'utf8').replaceAll('import.meta.url', JSON.stringify(fileUrl));
  w.eval(transformSync(code, { format: 'iife' }).code);
  w.document.dispatchEvent(new w.Event('DOMContentLoaded'));
  return { opts, calls };
}
const onLive = { url: `${LIVE}/contract`, fileUrl: 'https://josiahyule.github.io/isl-sandbox/sq/isl/assistant/abc/demo-mode.js', live: true };

test('the live site asks the AI, keeps links on its own pages without a trailing slash, and can send requests', async () => {
  const { opts, calls } = start(onLive);
  const out = await opts.send([], {});
  assert.match(calls[0], /functions\/v1\/isl-job-chat$/);
  assert.deepEqual([...out.links], [`${LIVE}/hire?service=contract`, `${LIVE}/offices/halifax`, `${LIVE}/find-work/job?id=1`, `${LIVE}/careers/apply?rpid=1`]);
  assert.equal(out.text, `[us](${LIVE}/team)`);
  assert.equal(opts.requestEndpoint, 'https://forms.example.test/isl-request');
});

test('the sandbox asks the AI too, and its links stay on the sandbox except applying and live job pages', async () => {
  const root = 'https://josiahyule.github.io/isl-sandbox/';
  const { opts, calls } = start({ url: root, fileUrl: root + 'assistant/abc/demo-mode.js' });
  const out = await opts.send([], {});
  assert.match(calls[0], /isl-job-chat$/);
  assert.deepEqual([...out.links], [`${root}hire/?service=contract`, `${root}offices/halifax/`, `${LIVE}/find-work/job?id=1`, `${LIVE}/careers/apply?rpid=1`]);
});

test('visitors never see a technical error', async () => {
  const down = start({ ...onLive, response: () => { throw new Error('Failed to fetch'); } });
  await assert.rejects(down.opts.send([], {}), { message: '' });
  const refused = start({ ...onLive, response: () => ({ ok: false, status: 403, text: async () => '{"error":"Origin not allowed."}' }) });
  await assert.rejects(refused.opts.send([], {}), { message: '' });
});

test('the Squarespace files hand the chat its request address, and no pasted page can hold the chat off', () => {
  const core = readFileSync('src/squarespace/core.js', 'utf8'), kit = readFileSync('scripts/export-squarespace.mjs', 'utf8');
  assert(core.includes('html.dataset.chatRequests = CHAT.requests') && kit.includes('requests: htmlEl.dataset.chatRequests'));
  assert(!/islAssistant/.test(core) && !/data-isl-assistant/.test(kit));
});
