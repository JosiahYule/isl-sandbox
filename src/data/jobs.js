// JOBS for the brand being built.
// ISL: real jobs from the Avionte feed (below). AS and ADS: their shared Tracker RMS feed, which
// scripts/fetch-tracker.mjs saves to src/brands/jobs/as.json and ads.json before every build.
//
// ISL's jobs come from its Avionte feed.
// One file feeds both the website and the job assistant: assistant/data/jobs-snapshot.json.
// When the AVIONTE_FEED_URL secret is set in GitHub, scripts/fetch-jobs.mjs refreshes it from the
// live feed before every build (the deploy runs on a schedule, so the board stays current).
// Without it, the build uses the saved snapshot from October 19, 2026.
//
// Avionte's job types fall into the site's two services:
//   Permanent                         -> 'direct'   (ISL blue)
//   Temporary / contract, Temp to perm -> 'contract' (near-black)
//
// Each job gets its own page at /find-work/<slug>/. The slug is the title and city in words
// (readable, and good for search) plus the posting's ID (so two "Labourer, Halifax" postings
// never collide, and a job's address never changes while it's open).
import islSnapshot from '../../assistant/data/jobs-snapshot.json';
import islMeta from '../../assistant/data/jobs-meta.json';
import asSample from '../brands/jobs/as.json';
import adsSample from '../brands/jobs/ads.json';
import { areaFor } from './areas.js';
import { url } from '../lib/url.js';
import { toListings } from '../lib/job-listing.js';
import { industryOf } from './industries.js';
import { BRAND, services } from './site.js';

const source = { isl: { jobs: islSnapshot, saved: islMeta.fetched }, as: { jobs: asSample.jobs, saved: asSample.saved }, ads: { jobs: adsSample.jobs, saved: adsSample.saved } }[BRAND];
const snapshot = source.jobs;

// When the jobs were last read, e.g. "October 19, 2026"
export const snapshotDate = new Date(source.saved).toLocaleDateString('en-CA', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'America/Halifax' });

// The tidying and labels are in src/lib/job-listing.js, which the live AS and ADS sites use too
export const jobs = toListings(snapshot, {
  labels: { direct: services.direct.jobLabel, contract: services.contract.jobLabel },
  areaFor, industryOf: BRAND === 'isl' ? industryOf : undefined, // '' when it's none of ISL's six industry pages
  link: (j) => url(`/find-work/${j.slug}/`),
});

export { provinces } from '../lib/job-listing.js';
