// WHAT A JOB'S PAGE SAYS, worked out from the job: the posting's text in blocks, pay, more jobs nearby, the
// search description and Google's job data. Used by src/pages/find-work/[slug].astro (the build) and
// src/squarespace/live-jobs.js (the live AS and ADS sites, in the visitor's browser).
import { jobBlocks, payFromBlocks, PAY_LABEL } from './jobtext.js';
import { provinces } from './job-listing.js';

// brand: { name, since, siteUrl, logoUrl }
export function jobPage(job, jobs, { areas, brand }) {
  // Pay: the feed's figure, so the card matches the job board. When the feed has none, use the
  // posting's own "Pay:" line instead, and take that line out of the description so it isn't said twice.
  // (When both exist, the posting's line stays in the description: it often adds "+ benefits" and the like.)
  const parsed = jobBlocks(job.description, job.title);
  const fromText = job.pay ? '' : payFromBlocks(parsed);
  const pay = job.pay || fromText;
  const blocks = !fromText ? parsed : parsed
    .map((b) => (b.type === 'details' ? { ...b, items: b.items.filter((i) => !PAY_LABEL.test(i.label)) } : b))
    .filter((b) => b.type !== 'details' || b.items.length);
  const where = [job.city, job.province].filter(Boolean).join(', ');
  // No pay line unless the posting has a rate
  const payText = pay || '';
  const longDate = (d) => new Date(d + 'T12:00:00').toLocaleDateString('en-CA', { month: 'long', day: 'numeric', year: 'numeric' });
  const area = areas.find((a) => a.key === job.area);

  // More jobs: same office area first, then the same province, newest first
  const others = jobs.filter((j) => j.id !== job.id);
  const near = (area ? others.filter((j) => j.area === job.area) : []).concat(others.filter((j) => j.province === job.province && (!area || j.area !== job.area)));
  const more = near.slice(0, 4);
  const moreLabel = area ? `More jobs near ${area.label}` : `More jobs in ${provinces[job.province] || job.province}`;
  const moreHref = area ? `/find-work/?area=${area.key}` : `/find-work/?province=${job.province}`;

  // The search-result description (Dec 18, 2026): the job's own summary when it says enough; otherwise the type,
  // title, place and pay, then the summary unless it only repeats them ("Permanent role in Halifax, NS.")
  const generic = /^(permanent|temporary|temp to perm)[^.]* role in /i.test(job.snippet);
  const metaCore = `${job.typeLabel} job: ${job.title}, ${where}${payText ? `, ${payText}` : ''}.${generic ? '' : ` ${job.snippet}`}`;
  const metaFull = metaCore.length >= 70 ? metaCore : `${metaCore} Apply through ${brand.name}${brand.since ? `, recruiting in Atlantic Canada since ${brand.since}` : ''}.`;
  const metaDescription = job.snippet.length >= 90 && !generic ? job.snippet
    : metaFull.length <= 160 ? metaFull : metaFull.slice(0, 159).replace(/\s+\S*$/, '') + '…';

  // Structured data (schema.org JobPosting). Pay is only included when it's a clear hourly or yearly figure.
  function salary(pay) {
    const m = String(pay).match(/^\$([\d,.]+)(?: to \$([\d,.]+))?\/(hour|year)$/);
    if (!m) return undefined;
    const n = (s) => Number(s.replace(/,/g, ''));
    const [min, max] = [n(m[1]), m[2] ? n(m[2]) : undefined];
    if (m[3] === 'year' && min < 1000) return undefined; // a range like "$55 to $65,000" is a typo in the feed
    return { '@type': 'MonetaryAmount', currency: 'CAD', value: { '@type': 'QuantitativeValue', unitText: m[3].toUpperCase(), ...(max ? { minValue: min, maxValue: max } : { value: min }) } };
  }
  // The description Google shows is built from the same blocks as the page, so it leaves out what the
  // page leaves out: tracking codes ("INT001"), hashtags and the standard closing (the referral bonus).
  // Google accepts simple HTML here (paragraphs, lists, bold).
  const escHtml = (t) => String(t).replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]));
  const schemaDescription = blocks.map((b) => (
    b.type === 'heading' ? `<p><strong>${escHtml(b.text)}</strong></p>`
    : b.type === 'list' ? `<ul>${b.items.map((i) => `<li>${escHtml(i)}</li>`).join('')}</ul>`
    : b.type === 'details' ? b.items.map((i) => `<p><strong>${escHtml(i.label)}:</strong> ${escHtml(i.value)}</p>`).join('')
    : `<p>${escHtml(b.text)}</p>`
  )).join('');
  // Part-time roles say so (Google lets job seekers filter by it). There's no closing date
  // (validThrough) because the feed has none: a closed job leaves the site, and Google is told
  // (scripts/notify-google-jobs.mjs).
  const partTime = /\bpart[\s-]*time\b/i.test(`${job.title} ${job.note || ''} ${job.employment || ''}`);
  const schema = {
    '@context': 'https://schema.org', '@type': 'JobPosting',
    title: job.title,
    description: schemaDescription,
    identifier: { '@type': 'PropertyValue', name: brand.name, value: job.id },
    datePosted: job.posted,
    employmentType: job.type === 'direct' ? (partTime ? 'PART_TIME' : 'FULL_TIME') : (partTime ? ['TEMPORARY', 'PART_TIME'] : 'TEMPORARY'),
    hiringOrganization: { '@type': 'Organization', name: brand.name, sameAs: brand.siteUrl, logo: brand.logoUrl },
    jobLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: job.city, addressRegion: job.province, addressCountry: 'CA' } },
    baseSalary: salary(job.pay),
    directApply: false,
  };
  return { blocks, pay, payText, where, longDate, more, moreLabel, moreHref, metaDescription, schema: blocks.length ? schema : undefined };
}

// AS and ADS: who a job seeker can ask, the office that covers the job's province
export function officeFor(job, { offices, provinceOffice }) {
  const o = offices.find((x) => x.city === provinceOffice[job.province]) ?? offices[0];
  return { name: `Our ${o.city} office`, phone: o.phone };
}
export const tel = (n) => `tel:+1${n.replace(/\D/g, '')}`;
