// GOOGLE REVIEWS FROM ISL'S BUSINESS PROFILE  (node scripts/fetch-reviews.mjs)
// Reads every review on ISL's Google Business Profile locations through Google's Business Profile API
// (accounts.locations.reviews.list), keeps the five-star ones with something to quote, and writes
// src/data/reviews.json. src/brands/isl.js shows those on the site (newest first), ahead of the
// hand-picked ones, and uses the profile's own review count.
//
// Runs on GitHub every morning (.github/workflows/update-reviews.yml). It needs these secrets, and does
// nothing until they're set (so the hand-picked reviews keep showing):
//   GBP_CLIENT_ID, GBP_CLIENT_SECRET   an OAuth client from Google Cloud (APIs & Services > Credentials)
//   GBP_REFRESH_TOKEN                  from signing in once as a manager of ISL's Business Profile
//   GBP_ACCOUNT                        the account id (the number in accounts/123...)
//   GBP_LOCATIONS                      the location ids, comma separated (one per office listed on Google)
// Google has to approve the project for the Business Profile API first: see the README's "Google reviews".
import { writeFileSync, readFileSync, existsSync } from 'node:fs';

const { GBP_CLIENT_ID, GBP_CLIENT_SECRET, GBP_REFRESH_TOKEN, GBP_ACCOUNT, GBP_LOCATIONS } = process.env;
const OUT = 'src/data/reviews.json';
if (!GBP_CLIENT_ID || !GBP_CLIENT_SECRET || !GBP_REFRESH_TOKEN || !GBP_ACCOUNT || !GBP_LOCATIONS) {
  console.log('::notice::Google reviews: not set up yet (no GBP_ secrets), so the hand-picked reviews stay.');
  process.exit(0);
}

// 1. A short-lived access token from the saved sign-in
const tok = await fetch('https://oauth2.googleapis.com/token', {
  method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({ client_id: GBP_CLIENT_ID, client_secret: GBP_CLIENT_SECRET, refresh_token: GBP_REFRESH_TOKEN, grant_type: 'refresh_token' }),
}).then((r) => r.json());
if (!tok.access_token) { console.log(`::error::Google sign-in failed: ${tok.error || 'no token'} ${tok.error_description || ''}`); process.exit(1); }
const auth = { authorization: `Bearer ${tok.access_token}` };

// 2. Every review on every location (50 a page)
const all = [];
let total = 0, ratingSum = 0;
for (const loc of GBP_LOCATIONS.split(',').map((s) => s.trim()).filter(Boolean)) {
  let pageToken = '', first = true;
  do {
    const q = new URLSearchParams({ pageSize: '50', orderBy: 'updateTime desc', ...(pageToken ? { pageToken } : {}) });
    const res = await fetch(`https://mybusiness.googleapis.com/v4/accounts/${GBP_ACCOUNT}/locations/${loc}/reviews?${q}`, { headers: auth });
    const data = await res.json();
    if (!res.ok) { console.log(`::error::Reviews for location ${loc}: HTTP ${res.status} ${data.error?.message || ''}`); process.exit(1); }
    if (first) { total += data.totalReviewCount || 0; ratingSum += (data.averageRating || 0) * (data.totalReviewCount || 0); first = false; }
    all.push(...(data.reviews || []));
    pageToken = data.nextPageToken || '';
  } while (pageToken);
}

// 3. Five stars, a real name, the reviewer's own words (Google's machine translations are left out),
// and enough to quote. Quotes end at the end of a sentence.
const sentences = (t) => t.match(/[^.!?]+[.!?]+["”’)]*\s*|[^.!?]+$/g)?.map((s) => s.trim()).filter(Boolean) ?? [t];
const upTo = (t, max) => { let out = ''; for (const s of sentences(t)) { if ((out + ' ' + s).trim().length > max) break; out = (out + ' ' + s).trim(); } return out; };
const display = (n) => { const parts = n.trim().split(/\s+/); return parts.length > 1 ? `${parts[0]} ${parts.at(-1)[0].toUpperCase()}.` : parts[0]; };
const items = all
  .filter((r) => r.starRating === 'FIVE' && !r.reviewer?.isAnonymous && r.reviewer?.displayName && r.comment && !/\((Translated by Google|Original)\)/.test(r.comment))
  .map((r) => ({ text: r.comment.replace(/\s+/g, ' ').trim(), r }))
  .filter(({ text }) => text.length >= 60)
  .map(({ text, r }) => ({ name: display(r.reviewer.displayName), who: '', quote: upTo(text, 320), short: upTo(text, 150), date: (r.createTime || '').slice(0, 10) }))
  .filter((x) => x.quote && x.short)
  .sort((a, b) => b.date.localeCompare(a.date));

const fiveStar = all.filter((r) => r.starRating === 'FIVE').length;
const next = { updated: new Date().toISOString().slice(0, 10), total, fiveStar, average: total ? Math.round((ratingSum / total) * 10) / 10 : null, items };
const before = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : null;
if (before && JSON.stringify({ ...before, updated: '' }) === JSON.stringify({ ...next, updated: '' })) { console.log('::notice::Google reviews: no change.'); process.exit(0); }
writeFileSync(OUT, JSON.stringify(next, null, 1) + '\n');
console.log(`::notice::Google reviews: ${items.length} five-star reviews to show, ${total} in all (average ${next.average}).`);
