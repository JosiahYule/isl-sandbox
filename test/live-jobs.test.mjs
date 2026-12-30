// The live sites read their job feed on every visit (src/squarespace/live-jobs.js). These use a small
// job page in the shape [slug].astro builds, and a made-up feed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><body></body>', { url: 'https://www.administrativestaffing.ca/' });
globalThis.document = dom.window.document;
const { board: build, jobsIn, load } = await import('../src/squarespace/live-jobs.js');

const board = (rows, html, brand) => build(jobsIn({ Jobs: { Job: rows } }, brand), html, brand);

const config = { industries: [], areas: [{ key: 'halifax', label: 'Halifax', towns: ['halifax', 'dartmouth'] }, { key: 'moncton', label: 'Moncton', towns: ['moncton'] }],
  offices: [{ city: 'Halifax', phone: '902-491-1301' }, { city: 'Moncton', phone: '506-800-0074' }], provinceOffice: { NS: 'Halifax', NB: 'Moncton' },
  labels: { direct: 'Permanent', contract: 'Temporary' }, field: 'administrative', brand: { name: 'Administrative Staffing', siteUrl: 'https://www.administrativestaffing.ca', logoUrl: 'https://x/l.png' } };
const rowHtml = '<article class="job job--direct" data-astro-cid-row data-job-id="M" data-pay-hour="1"><h3><a href="#">Job</a></h3><p class="where"></p><p class="svc svc--direct"></p><p class="pay">$1<span class="pay-note">N</span></p><div class="end"><p class="posted"></p><a class="apply" href="#">Apply<span class="visually-hidden"></span></a></div></article>';
const mould = `<template><article class="jp" data-job-id="M"><header class="jp-head"><h1>Job</h1><p class="where"></p></header>
<aside class="card card--direct"><dl class="facts"><div><dt>Pay</dt><dd>$1<span class="pay-note">N</span></dd></div><div><dt>Type</dt><dd></dd></div><div><dt>Posted</dt><dd><time></time></dd></div></dl><a class="btn" href="#">Apply now</a><p class="more"><a href="#">Check your resume</a></p><p class="ask-who"><a href="/contact"></a><a class="tel" href="#"></a></p></aside>
<div class="body" data-astro-cid-page><p>Text.</p><div class="end"><a class="btn" href="#">Apply</a></div></div></article>
<div class="applybar"><p><span class="ab-title"></span><span class="ab-pay"></span></p><a class="ab-go" href="#">Apply</a></div>
<section><div class="more-head"><h2></h2><p class="lead"><a href="#">See all</a></p></div><div class="list">${rowHtml}</div></section>
<script type="application/json" data-live-config>${JSON.stringify(config)}</script></template>`;
const row = (n, title, location, sector = 'Admin and Secretarial', more = {}) => ({ reference: `JOB-${n}`, title, location, worktype: 'Permanent', sector, publishdate: '18 Dec 2026', description: { '#cdata-section': '<p>A <strong>busy</strong> office &amp; team in Halifax.</p>' }, ...more });
const feed = [row(1, 'Office Administrator', 'Dartmouth, NS'), row(2, 'Controller', 'Halifax, NS', 'Accountancy'), row(3, 'Receptionist <img src=x onerror=alert(1)>', 'Moncton, NB', undefined, { worktype: 'Contract', publishdate: '20 Dec 2026' })];

test('each brand gets its own jobs, newest first, with counts to match', () => {
  const ads = board(feed, mould, 'ads');
  assert.deepEqual(ads.jobs.map((j) => j.id), ['JOB-3', 'JOB-1']);
  assert.deepEqual(ads.counts, { all: 2, 'area:halifax': 1, 'area:moncton': 1 });
  assert.deepEqual(board(feed, mould, 'as').jobs.map((j) => j.id), ['JOB-2']);
});

test('a job posted since the last build has a full page; one Tracker no longer lists has none', () => {
  const b = board(feed, mould, 'ads');
  const t = b.jobTemplate('job-1');
  assert.equal(t.title, 'Office Administrator, Dartmouth, NS | Administrative Staffing');
  assert.equal(t.content.querySelector('h1').textContent, 'Office Administrator');
  assert.match(t.content.querySelector('.body').textContent, /A busy office & team in Halifax\./);
  assert.equal(t.content.querySelector('.body p').hasAttribute('data-astro-cid-page'), true); // or it would show unstyled
  assert.match(t.content.querySelector('.btn').href, /jobcode=1$/);
  assert.equal(t.content.querySelector('.tel').textContent, '902-491-1301');
  assert.equal(t.content.querySelector('[data-live-config]'), null);
  assert.equal(JSON.parse(t.data[0])['@type'], 'JobPosting');
  assert.equal(b.jobTemplate('JOB-99'), null);
  assert.equal(b.jobTemplate('JOB-2'), null); // the other company's
  assert.equal(b.jobTemplate('MOULD'), null);
});

test('text from Tracker can only ever be text', () => {
  assert.equal(board(feed, mould, 'ads').jobTemplate('JOB-3').content.querySelector('img'), null);
});

test('a filled job leaves a pasted list, and an empty board says so', () => {
  const page = document.createElement('div');
  const html = `<section data-isl-live="job-seekers~open"><div class="list">${rowHtml}</div></section>`;
  page.innerHTML = html;
  board(feed, mould, 'ads').fillLists(page);
  assert.deepEqual([...page.querySelectorAll('article')].map((a) => a.dataset.jobId), ['JOB-3', 'JOB-1']);
  page.innerHTML = html;
  board([feed[1]], mould, 'ads').fillLists(page); // only the other company has a job open
  assert.equal(page.querySelectorAll('article').length, 0);
  assert.equal(page.querySelector('section').hidden, true);
});

test('no answer, an error or an empty feed keeps the saved copy', async () => {
  const real = globalThis.fetch, warn = console.warn;
  console.warn = () => {};
  const answer = (jobs, ok = true) => { globalThis.fetch = async (u) => (/tracker-rms/.test(u) ? { ok, status: ok ? 200 : 500, json: async () => ({ Jobs: jobs }) } : { ok: true, text: async () => mould }); };
  try {
    answer({ Job: feed }); assert.equal((await load('/', 'ads')).jobs.length, 2);
    answer(null); assert.equal(await load('/', 'ads'), null);
    answer({ Job: feed }, false); assert.equal(await load('/', 'ads'), null);
    globalThis.fetch = async () => { throw new Error('offline'); }; assert.equal(await load('/', 'ads'), null);
  } finally { globalThis.fetch = real; console.warn = warn; }
});

test('ISL reads Avionte: its own job address, industry and recruiter, and each posting once', async () => {
  const raw = { ReqID: 'KJ1', Name: 'Warehouse Worker', JobType: 'Contract', JobCity: 'DARTMOUTH', JobState: 'NS', PostDate: '12/17/2026 11:44:45 PM', PostId: '5', PostId20: 'x', PayMin: '18', PayMax: '20', JobDesc_HTML: '<p>Pick and pack orders in our warehouse.</p>' };
  const isl = mould.replace(JSON.stringify(config), JSON.stringify({ ...config, provinceOffice: null, industries: [{ slug: 'warehousing-and-logistics', name: 'Warehousing', match: 'warehouse' }] }));
  const b = build(jobsIn([raw, raw], 'isl'), isl, 'isl');
  assert.equal(b.jobs.length, 1);
  assert.equal(b.jobs[0].url, '/find-work/job?id=KJ1');
  assert.equal(b.jobs[0].posted, '2026-12-17'); // the day as written, in any time zone
  assert.equal(b.jobs[0].industry, 'warehousing-and-logistics');
  assert.match(b.jobTemplate('KJ1').content.querySelector('.ask-who a').getAttribute('href'), /^\/team\/member\?name=[\w-]+$/);
  assert.equal(jobsIn([], 'isl'), null);
});

test('without the live feed, the site script uses the saved copy', () => {
  assert.match(readFileSync('src/squarespace/core.js', 'utf8'), /if \(!live\) \{\s+const fresh/);
});
