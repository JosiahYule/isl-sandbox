// INTEGRATED STAFFING'S JOB FEED, as a visitor's browser reads it (src/squarespace/live-jobs.js).
// This is the public address ISL's job board has always read in the browser; it's in that page's source.
// The build uses its own setting instead (the AVIONTE_FEED_URL secret, scripts/fetch-jobs.mjs).
import { normalizeFeed } from '../../assistant/supabase/functions/_shared/jobs.js';

export const AVIONTE_URL = 'https://myavionte.com/staff/jsonjobsv3.aspx?ID=8S3LMxrRDfIZ81tiA807FyZv/wLIPYlX&proc=getalljobs';

// The feed -> the site's jobs (a posting listed twice counts once)
export function avionteJobs(feed) {
  const seen = new Set();
  return normalizeFeed(feed, { resolvePay: false }).filter((j) => !seen.has(j.id) && seen.add(j.id));
}
