// A JOB AS THE SITE LISTS IT: a job from the feed with its title tidied, pay checked, office area, service
// and one-line summary worked out. Used by src/data/jobs.js (the build) and src/squarespace/live-jobs.js
// (the live AS and ADS sites, in the visitor's browser), so both show a job the same way.
import { jobSummary } from './jobtext.js';
import { MIN_WAGE } from './minwage.js';
import { payHourly } from './pay-hourly.js';
import { resolveCompensation } from '../../assistant/supabase/functions/_shared/compensation.js';

export const provinces = {
  NS: 'Nova Scotia', NB: 'New Brunswick', PE: 'Prince Edward Island', NL: 'Newfoundland and Labrador',
  QC: 'Quebec', ON: 'Ontario', MB: 'Manitoba', SK: 'Saskatchewan', AB: 'Alberta', BC: 'British Columbia',
  YT: 'Yukon', NT: 'Northwest Territories', NU: 'Nunavut',
};

// Feed titles sometimes carry things that belong elsewhere: a year ("General Labourer 2025")
// or the town again ("Garbage Collector - Saint John"). Both come off for display.
function tidyTitle(title, city) {
  let t = title.replace(/\s*\/\s*/g, ' / ').trim();          // "Driver/ Labourer" -> "Driver / Labourer"
  t = t.replace(/\s+(19|20)\d{2}$/, '');                       // trailing year
  if (city) t = t.replace(new RegExp(`\\s*[-–]\\s*${city.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'), '');
  return t.trim();
}

// "$55 to $65,000/year": the low end was typed in thousands. Read it as $55,000.
function tidyPay(pay) {
  const m = String(pay || '').match(/^\$([\d,]+) to \$([\d,]+)\/year$/);
  if (!m) return pay;
  const lo = Number(m[1].replace(/,/g, '')), hi = Number(m[2].replace(/,/g, ''));
  return lo < 1000 && lo * 1000 <= hi ? `$${(lo * 1000).toLocaleString('en-CA')} to $${m[2]}/year` : pay;
}

const slugify = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/['’]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

// A yearly salary below what full-time minimum wage pays over a year (2,080 hours) can't be for full-time
// hours, so on its own it reads as underpaid (a seasonal tax preparer at "$25,000 to $30,000/year").
// Those jobs carry a short note beside the pay, worded from the posting itself.
function payNoteFor(pay, province, description = '', note = '') {
  const m = String(pay).match(/^\$([\d,]+)(?: to \$([\d,]+))?\/year$/);
  const floor = MIN_WAGE[province]?.rate;
  if (!m || !floor) return '';
  const top = Number((m[2] || m[1]).replace(/,/g, ''));
  if (top >= floor * 2080) return '';
  const text = `${description} ${note}`;
  return /season/i.test(text) ? 'Seasonal hours' : /part[\s-]*time/i.test(text) ? 'Part-time hours' : 'Not full-time hours';
}

// labels: { direct, contract } (the brand's words for permanent and temporary)
// areaFor(city) -> an office area's key; industryOf(title) -> an industry; link(job) -> its page
export function toListings(raw, { labels, areaFor, industryOf = () => '', link }) {
  return raw.map(resolveCompensation).map((j) => {
    // Leave the city out when the title already names it ("Garbage Collector Saint John")
    const city = slugify(j.title).includes(slugify(j.city)) ? '' : slugify(j.city);
    const slug = [slugify(j.title), city, slugify(j.id)].filter(Boolean).join('-');
    return {
      ...j,
      title: tidyTitle(j.title, j.city),
      pay: tidyPay(j.pay),
      payNote: payNoteFor(tidyPay(j.pay), j.province, j.description, j.note),
      slug,
      // No pay: the board and the job page show nothing (payLabel is kept for the chat's own notes)
      payLabel: j.payLabel || '',
      url: link({ ...j, slug }),
      area: areaFor(j.city),
      industry: industryOf(j.title),
      type: j.employment === 'Permanent' ? 'direct' : 'contract',
      typeLabel: j.employment === 'Permanent' ? labels.direct : j.employment === 'Temp to perm' ? 'Temp to perm' : labels.contract,
      snippet: jobSummary(j.description, j.title) || `${j.note ? `${j.note} ` : ''}${j.employment === 'Permanent' ? 'permanent' : 'temporary'} role in ${[j.city, j.province].filter(Boolean).join(', ')}.`.replace(/^./, (c) => c.toUpperCase()),
    };
  })
    // Newest first
    .sort((a, b) => (b.posted || '').localeCompare(a.posted || ''));
}

// What one row of the job board shows and what its search reads (JobRow.astro)
export function rowParts(job, areas) {
  const field = [job.category, job.subcategory].filter(Boolean).join(', ');
  // The search reads the posting, plus the office area the town is in, so "Halifax" also finds Dartmouth,
  // Bedford and Timberlea (the feed names the town, and most of the Halifax area's jobs are listed under
  // one of them), and the province's full name, so "Nova Scotia" works.
  const areaLabel = areas.find((a) => a.key === job.area)?.label ?? '';
  return {
    where: [job.city, job.province].filter(Boolean).join(', '),
    posted: job.posted ? new Date(job.posted + 'T12:00:00').toLocaleDateString('en-CA', { month: 'short', day: 'numeric' }) : '',
    payHour: payHourly(job.pay),
    search: [job.title, field, job.city, areaLabel, job.province, provinces[job.province], job.province === 'PE' && 'PEI', job.description || job.snippet].filter(Boolean).join(' '),
  };
}

// The homepage's list. Postings often carry the client or a code after a dash ("Construction Manager - NB
// Power"): the row shows the job, the posting has the rest
export const shortTitle = (t) => String(t).split(/\s+[-–—]\s*|\s*[-–—]\s+/)[0].replace(/\s*\/\s*/g, ' / ').trim();
// The places with open jobs right now, busiest first, for the homepage search's second box
export const placesIn = (jobs) => [...new Set(jobs.map((j) => j.province).filter(Boolean))]
  .map((code) => ({ code, label: provinces[code] || code, n: jobs.filter((j) => j.province === code).length }))
  .sort((a, b) => b.n - a.n);
