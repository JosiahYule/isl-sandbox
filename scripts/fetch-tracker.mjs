// FETCH TRACKER JOBS: refresh Accountant Staffing's and Administrative Staffing's job boards from
// their shared Tracker RMS feed before a build.
//
// Runs automatically before every build (see "prebuild" in package.json), right after ISL's Avionte
// fetch. One Tracker feed lists both brands' open jobs; its "sector" field says whose each one is:
//   Accountancy            -> Accountant Staffing      (src/brands/jobs/as.json)
//   Admin and Secretarial  -> Administrative Staffing  (src/brands/jobs/ads.json)
//   (blank)                -> whichever the title fits (accounting words go to AS)
// Only jobs that are open and set to "Publish on My Website?" in Tracker appear in the feed.
//
// The feed is public (it's what Tracker's own job board widget reads), so there's no secret.
// If it can't be reached, the build carries on with the jobs saved last time and says so.
//
// Tracker's field list (academy.tracker-rms.com, lesson 346) also offers description, salaryfrom,
// salaryto, salaryper and joblink. We ask for them; whichever the account returns get used.
import { writeFileSync, renameSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { TRACKER_URL, rowsIn, toJob } from '../src/lib/tracker.js';

export * from '../src/lib/tracker.js';

export async function refreshTracker({ url = TRACKER_URL, out = { as: 'src/brands/jobs/as.json', ads: 'src/brands/jobs/ads.json' }, fetchFeed = fetch } = {}) {
  const res = await fetchFeed(url, { signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`feed answered ${res.status}`);
  const data = await res.json();
  const rows = rowsIn(data);
  const jobs = rows.map(toJob).filter(({ job }) => job.id && job.title);
  if (!jobs.length) throw new Error('feed returned no jobs');
  const fields = [...new Set(rows.flatMap((r) => Object.keys(r || {})))];
  const saved = new Date().toISOString();
  const counts = {};
  const files = Object.entries(out).map(([brand, path]) => {
    const mine = jobs.filter((j) => j.brand === brand).map((j) => j.job);
    counts[brand] = mine.length;
    return [path, JSON.stringify({ saved, source: `Live from Tracker RMS (fields: ${fields.join(', ')})`, jobs: mine }, null, 1)];
  });
  try {
    for (const [path, text] of files) writeFileSync(path + '.tmp', text);
    for (const [path] of files) renameSync(path + '.tmp', path);
  } finally { for (const [path] of files) rmSync(path + '.tmp', { force: true }); }
  counts.described = jobs.filter((j) => j.job.description).length;
  counts.paid = jobs.filter((j) => j.job.pay).length;
  return { counts, fields };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const notice = (msg) => { console.log(`fetch-tracker: ${msg}`); if (process.env.GITHUB_ACTIONS) console.log(`::notice title=Tracker feed::${msg}`); };
  // Laptops and this sandbox's tests may not reach Tracker; GitHub does. Set TRACKER_OFFLINE=1 to skip.
  if (process.env.TRACKER_OFFLINE) notice('skipped, using the saved AS and ADS jobs.');
  else try {
    const { counts, fields } = await refreshTracker(process.env.TRACKER_FEED_URL ? { url: process.env.TRACKER_FEED_URL } : {});
    notice(`${counts.as} Accountant Staffing and ${counts.ads} Administrative Staffing jobs from the live feed; ${counts.described} with a description, ${counts.paid} with pay. Fields Tracker sent: ${fields.join(', ')}.`);
  } catch (e) {
    console.warn(`fetch-tracker: couldn't refresh (${e.message}), using the saved AS and ADS jobs.`);
    if (process.env.GITHUB_ACTIONS) console.log(`::warning title=Tracker feed::Couldn't reach Tracker RMS (${e.message}). The AS and ADS boards show the jobs saved last time.`);
  }
}
