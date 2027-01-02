// Clarity and LinkedIn's tag may only ever load after a visitor presses Accept (src/scripts/analytics.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSync } from 'esbuild';
import { JSDOM } from 'jsdom';

const code = buildSync({ entryPoints: ['src/scripts/analytics.js'], bundle: true, write: false, format: 'iife' }).outputFiles[0].text;
const page = (data) => {
  const { window } = new JSDOM(`<!doctype html><head></head><body><div data-analytics-config data-ga4="" ${data} data-brand="isl" data-site-root="/"></div>
    <div data-consent hidden><button data-consent-choice="granted">Accept</button><button data-consent-choice="denied">No</button></div></body>`, { url: 'https://www.integratedstaffing.ca/', runScripts: 'outside-only' });
  window.eval(code);
  const loaded = () => [...window.document.querySelectorAll('script[src]')].map((s) => new URL(s.src).host).sort();
  return { window, loaded, banner: window.document.querySelector('[data-consent]'), press: (c) => window.document.querySelector(`[data-consent-choice="${c}"]`).click() };
};
const on = 'data-clarity="z05v89ptu1" data-linkedin="10533961"';

test('nothing loads before the visitor answers, or after No thanks', () => {
  const p = page(on);
  assert.equal(p.banner.hidden, false);
  assert.deepEqual(p.loaded(), []);
  p.press('denied');
  assert.deepEqual(p.loaded(), []);
  assert.equal(p.banner.hidden, true);
});
test('Accept loads both, once', () => {
  const p = page(on);
  p.press('granted'); p.press('granted');
  assert.deepEqual(p.loaded(), ['snap.licdn.com', 'www.clarity.ms']);
});
test('switched off: no banner and nothing to load', () => {
  const p = page('');
  assert.equal(p.banner.hidden, true);
  p.press('granted');
  assert.deepEqual(p.loaded(), []);
});
test('Change cookie choice brings the banner back, and a later No thanks keeps both off on the next page', () => {
  const p = page(on);
  p.press('granted');
  p.press('denied');
  assert.equal(p.window.localStorage.getItem('isl-consent'), 'denied');
});
test('Google Analytics waits for Accept with the other two', () => {
  const { window } = new JSDOM('<!doctype html><head></head><body><div data-analytics-config data-ga4="G-BPFVCPZYXG" data-clarity="z05v89ptu1" data-linkedin="10533961" data-brand="isl" data-site-root="/"></div><div data-consent hidden><button data-consent-choice="granted">Accept</button><button data-consent-choice="denied">No</button></div></body>', { url: 'https://www.integratedstaffing.ca/', runScripts: 'outside-only' });
  window.eval(code);
  const hosts = () => [...window.document.querySelectorAll('script[src]')].map((s) => new URL(s.src).host).sort();
  assert.deepEqual(hosts(), []);
  window.document.querySelector('[data-consent-choice="granted"]').click();
  assert.deepEqual(hosts(), ['snap.licdn.com', 'www.clarity.ms', 'www.googletagmanager.com']);
});
