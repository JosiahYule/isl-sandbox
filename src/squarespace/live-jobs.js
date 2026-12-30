// LIVE JOBS for the three Squarespace sites.
//
// On every visit the page asks the job system for the open jobs (the same public JSON feeds the old job
// boards read: Tracker RMS for AS and ADS, Avionte for ISL) and puts them on the page: the job board, the
// homepage's latest openings and search, "Open now", jobs near an office, a job's own page, the resume check
// and the job counts. So a job shows as soon as it's published, and goes as soon as it's closed.
// Two ISL tools that sum up all the jobs (pay on open jobs, and its card) keep the hourly copy.
//
// If the feed can't be reached within a few seconds, load() gives null and the page keeps the copy saved
// by the last build on GitHub (src/squarespace/core.js, live/).
//
// The rules for reading a job are the build's own (src/lib/tracker.js, avionte.js, job-listing.js,
// job-page.js), and
// the layout comes from the build too: live/job/MOULD.html is the job page with a made-up job in it.
// scripts/export-squarespace.mjs bundles this file into live-jobs.js.
import { TRACKER_URL, rowsIn, toJob } from '../lib/tracker.js';
import { AVIONTE_URL, avionteJobs } from '../lib/avionte.js';
import { payOptions } from '../lib/pay-hourly.js';
import { route, placeFrom } from '../../assistant/supabase/functions/_shared/routing.js';
import { toListings, rowParts, provinces, placesIn, shortTitle } from '../lib/job-listing.js';
import { jobPage, officeFor, tel } from '../lib/job-page.js';
import { fit, pageTitle } from '../lib/page-head.js';
import { keywordsFor } from '../lib/resume.js';

// Each brand's job page keeps the address it always had (scripts/export-squarespace.mjs, TEMPLATES)
const JOB_PAGE = { isl: '/find-work/job?id=', as: '/job-details?jobcode=', ads: '/job-details?jobcode=' };

// The feed -> one brand's jobs, or null when it holds nothing at all (a fault, not a quiet week)
export function jobsIn(feed, brandKey) {
  if (brandKey === 'isl') { const jobs = avionteJobs(feed); return jobs.length ? jobs : null; }
  const rows = rowsIn(feed); // AS and ADS share one feed
  return rows.length ? rows.map(toJob).filter(({ brand, job }) => brand === brandKey && job.id && job.title).map(({ job }) => job) : null;
}
const curly = (t) => String(t ?? '').replace(/(\w)'(\w)/g, '$1’$2'); // as the build does (astro.config.mjs, typography)

// A new element that this part of the page's styles apply to (Astro marks elements with data-astro-cid-*)
function make(like, tag, text, attrs = {}) {
  const el = document.createElement(tag);
  for (const a of like.attributes) if (a.name.startsWith('data-astro-cid')) el.setAttribute(a.name, '');
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (text != null) el.textContent = curly(text);
  return el;
}
const say = (el, text) => { if (el) el.textContent = curly(text); };

// The brand's jobs and the mould's HTML -> everything the page needs. (Separate from load() for the tests.)
export function board(raw, mouldHtml, brandKey) {
  const holder = document.createElement('div');
  holder.innerHTML = mouldHtml;
  const mould = holder.querySelector('template').content;
  const cfg = JSON.parse(mould.querySelector('[data-live-config]').textContent);
  const { areas, labels } = cfg;
  const industries = cfg.industries.map((i) => ({ ...i, match: new RegExp(i.match, 'i') }));
  const jobs = toListings(raw, {
    labels,
    areaFor: (city = '') => areas.find((a) => a.towns.includes(city.trim().toLowerCase()))?.key ?? '',
    industryOf: (title = '') => industries.find((i) => i.match.test(title))?.slug ?? '',
    link: (j) => JOB_PAGE[brandKey] + encodeURIComponent(j.id),
  });
  const inArea = (key) => jobs.filter((j) => j.area === key).length;
  const rowMould = mould.querySelector('article.job');

  // One row of the board (JobRow.astro)
  function row(job) {
    const el = rowMould.cloneNode(true);
    const p = rowParts(job, areas);
    el.classList.remove('job--direct', 'job--contract');
    el.classList.add(`job--${job.type}`);
    Object.assign(el.dataset, { jobId: job.id, type: job.type, province: job.province, area: job.area, industry: job.industry, search: p.search });
    if (p.payHour == null) delete el.dataset.payHour; else el.dataset.payHour = p.payHour;
    const a = el.querySelector('h3 a');
    a.href = job.url; say(a, job.title);
    say(el.querySelector('.where'), p.where);
    const svc = el.querySelector('.svc');
    svc.classList.remove('svc--direct', 'svc--contract');
    svc.classList.add(`svc--${job.type}`);
    say(svc, job.typeLabel);
    const pay = el.querySelector('.pay'), note = el.querySelector('.pay-note');
    pay.classList.toggle('pay--none', !job.pay);
    pay.textContent = job.pay || '';
    if (job.pay && job.payNote) { say(note, job.payNote); pay.append(note); }
    if (p.posted) say(el.querySelector('.posted'), `Posted ${p.posted}`); else el.querySelector('.posted').remove();
    const apply = el.querySelector('.apply');
    apply.href = job.applyUrl;
    say(apply.querySelector('.visually-hidden'), ` for ${job.title}`);
    return el;
  }

  // The choices in a province menu, keeping its first one ("All provinces")
  function options(select, list) {
    const [all] = select.options;
    select.replaceChildren(all, ...list.map(([value, label]) => make(select, 'option', label, { value })));
  }

  // Every part of a page that lists jobs
  function fillLists(page) {
    const part = (name) => page.querySelector(`[data-isl-live$="~${name}"]`);

    const results = part('results'); // Find work
    if (results) {
      results.querySelector('[data-list]').replaceChildren(...jobs.map(row));
      options(results.querySelector('#prov'), [...new Set(jobs.map((j) => j.province))].map((c) => [c, provinces[c] ?? c]).sort((a, b) => a[1].localeCompare(b[1])));
      const ind = results.querySelector('#ind'), payMenu = results.querySelector('#pay');
      if (ind) options(ind, industries.filter((i) => jobs.some((j) => j.industry === i.slug)).map((i) => [i.slug, i.name]));
      if (payMenu) options(payMenu, payOptions(jobs).map((o) => [String(o.min), `$${o.min}+ an hour`]));
      for (const type of ['contract', 'direct']) say(results.querySelector(`.t[data-type="${type}"] span`), jobs.filter((j) => j.type === type).length);
      results.querySelectorAll('.near a[data-area]').forEach((a) => {
        const n = inArea(a.dataset.area);
        a.closest('li').hidden = n === 0;
        say(a.querySelector('.n'), n);
      });
      say(results.querySelector('[data-count]'), jobs.length);
      say(results.querySelector('[data-more]'), `Show all ${jobs.length} roles`);
    }

    const search = part('search'); // the homepage's search
    if (search) options(search.querySelector('select'), placesIn(jobs).map((p) => [p.code, p.label]));

    const latest = part('latest'); // the homepage's newest openings: three, or on AS and ADS the section stays away
    if (latest) {
      latest.hidden = jobs.length < (brandKey === 'isl' ? 1 : 3);
      say(latest.querySelector('.latest-head a'), jobs.length >= 10 ? `All ${jobs.length} jobs` : 'All jobs');
      const list = latest.querySelector('.latest-list');
      list.replaceChildren(...jobs.slice(0, 3).map((j) => {
        const li = make(list, 'li');
        const a = make(list, 'a', null, { href: j.url });
        a.append(make(list, 'strong', shortTitle(j.title)), ' ', make(list, 'span', [j.city, j.province].filter(Boolean).join(', '), { class: 'where' }), ' ', make(list, 'span', j.pay, { class: 'pay' }));
        li.append(a);
        return li;
      }));
    }

    const open = part('open'); // "Open now": Register with us (AS and ADS), an industry's page (ISL)
    if (open) {
      const slug = page.dataset.islPage?.match(/^industries--(.+)$/)?.[1];
      const fits = slug ? jobs.filter((j) => j.industry === slug) : jobs;
      open.hidden = !fits.length;
      open.querySelector('.list').replaceChildren(...fits.slice(0, slug ? 6 : 4).map(row));
      if (slug) say(open.querySelector('.lead a'), `See all ${fits.length}`);
    }

    const office = part('jobs'); // an office's page (ISL): jobs nearby, or a line saying there are none
    const key = page.dataset.islPage?.match(/^offices--(.+)$/)?.[1];
    const area = areas.find((a) => a.key === key);
    if (office && area) {
      const near = jobs.filter((j) => j.area === key), like = office.querySelector('.section-head');
      office.querySelectorAll('.list, .none, .wrap > .more').forEach((el) => el.remove());
      if (near.length) {
        const list = make(like, 'div', null, { class: 'list', 'data-stagger': '' });
        list.append(...near.slice(0, 5).map(row));
        like.after(list, make(like, 'a', near.length > 5 ? `See all ${near.length} jobs near ${area.label}` : 'Search all open jobs', { class: 'more', href: `/find-work?area=${key}` }));
      } else {
        const none = make(like, 'p', 'Nothing open nearby right now. ', { class: 'none' });
        none.append(make(like, 'a', 'Send your resume', { href: 'https://www.integratedstaffing.ca/careers/general-apply' }), ' and we’ll contact you when something fits.');
        like.after(none);
      }
    }

    const terms = page.querySelector('#job-terms'); // the resume check
    if (terms) {
      const place = (j, sep) => [j.city, j.province].filter(Boolean).join(sep);
      const list = jobs.map((j) => ({ id: j.id, title: j.title, place: place(j, ', '), label: `${j.title}, ${place(j, ' ')}`, url: j.url, pay: j.pay, type: j.type, terms: keywordsFor(j) }));
      terms.textContent = JSON.stringify(list);
      const select = page.querySelector('select[name="job"]');
      if (select) options(select, list.map((j) => [j.id, j.label]));
    }
  }

  // Who a job seeker can ask, as [slug].astro does: ISL, a named recruiter or the town's office; AS and ADS, the
  // province's office
  function askFor(job) {
    if (cfg.provinceOffice) return [{ ...officeFor(job, cfg), href: '/contact' }];
    const { person, also, office } = route({ audience: 'seeker', service: job.type, place: placeFrom(`${job.city} ${provinces[job.province] || job.province}`) });
    return person ? [person, also].filter(Boolean).map((p) => ({ name: p.name, phone: p.phone, href: `/team/member?name=${p.slug}` }))
      : [{ name: `Our ${office.city} office`, phone: office.phone, href: `/offices/${office.key}` }];
  }

  // A job's own page ([slug].astro): what showTemplate in core.js needs, or null when the feed no longer lists it
  function jobTemplate(id) {
    const job = jobs.find((j) => j.id.toLowerCase() === String(id).toLowerCase());
    if (!job) return null;
    const p = jobPage(job, jobs, { areas, brand: cfg.brand });
    const root = mould.cloneNode(true);
    const $ = (s) => root.querySelector(s);
    root.querySelector('[data-live-config]').remove();
    $('.jp').dataset.jobId = job.id;
    say($('h1'), job.title);
    say($('.jp-head .where'), p.where);
    const card = $('.card');
    card.classList.remove('card--direct', 'card--contract');
    card.classList.add(`card--${job.type}`);
    // Pay, type, posted
    const [pay, type, posted] = card.querySelectorAll('.facts > div');
    if (p.payText) {
      const dd = pay.querySelector('dd'), note = dd.querySelector('.pay-note');
      dd.textContent = p.payText;
      if (job.payNote) { say(note, job.payNote); dd.append(note); }
    } else pay.remove();
    say(type.querySelector('dd'), job.typeLabel);
    if (job.posted) { const t = posted.querySelector('time'); t.dateTime = job.posted; say(t, p.longDate(job.posted)); } else posted.remove();
    root.querySelectorAll('.card a.btn, .body > .end a.btn, .applybar .ab-go').forEach((a) => { a.href = job.applyUrl; });
    const resume = card.querySelector('.more a');
    if (job.description) resume.href = `/learn/tools/resume-check?job=${encodeURIComponent(job.id)}`; else resume.remove();
    const who = card.querySelector('.ask-who');
    const lines = askFor(job).map((ask) => {
      const line = who.cloneNode(true), name = line.querySelector('a'), phone = line.querySelector('.tel');
      name.href = ask.href; say(name, ask.name);
      phone.href = tel(ask.phone); phone.textContent = ask.phone;
      return line;
    });
    card.querySelectorAll('.ask-who').forEach((el) => { if (el !== who) el.remove(); });
    who.replaceWith(...lines);
    // The posting
    const body = $('.body'), end = body.querySelector(':scope > .end');
    const el = (tag, text, attrs) => make(body, tag, text, attrs);
    const wrap = (tag, kids, attrs) => { const w = el(tag, null, attrs); w.append(...kids); return w; };
    body.replaceChildren(...(p.blocks.length ? p.blocks.map((b) => (
      b.type === 'heading' ? el('h2', b.text)
      : b.type === 'list' ? wrap('ul', b.items.map((i) => el('li', i)))
      : b.type === 'details' ? wrap('dl', b.items.map((i) => wrap('div', [el('dt', i.label), el('dd', i.value)])), { class: 'details' })
      : el('p', b.text)
    )) : [el('p', 'Call us for the full description of this role.')]), end);
    // Phones: the Apply bar
    say($('.ab-title'), job.title);
    if (p.payText) say($('.ab-pay'), p.payText); else $('.ab-pay').remove();
    // More jobs nearby
    const more = $('.more-head').closest('section');
    if (p.more.length) {
      say(more.querySelector('h2'), p.moreLabel);
      more.querySelector('.lead a').href = p.moreHref.replace('/?', '?');
      more.querySelector('.list').replaceChildren(...p.more.map(row));
    } else more.remove();
    return { content: root, title: curly(pageTitle(`${job.title}, ${p.where}`, cfg.brand.name)), description: fit(p.metaDescription), assistantJob: job.id, data: p.schema ? [JSON.stringify(p.schema)] : [] };
  }

  const counts = { all: jobs.length, ...Object.fromEntries(areas.map((a) => [`area:${a.key}`, inArea(a.key)])) };
  return { jobs, counts, fillLists, jobTemplate };
}

// The feed and the mould together, or null when either doesn't come in time
export async function load(root, brandKey, ms = 5000) {
  const get = async (url, options) => {
    const res = await fetch(url, { signal: AbortSignal.timeout(ms), ...options });
    if (!res.ok) throw new Error(`${url} answered ${res.status}`);
    return res;
  };
  try {
    const [feed, mould] = await Promise.all([
      get(brandKey === 'isl' ? AVIONTE_URL : TRACKER_URL, { cache: 'no-store' }).then((r) => r.json()),
      get(`${root}live/job/MOULD.html`, { cache: 'no-cache' }).then((r) => r.text()),
    ]);
    const jobs = jobsIn(feed, brandKey);
    if (!jobs) throw new Error('the feed was empty');
    return board(jobs, mould, brandKey);
  } catch (e) {
    console.warn(`[jobs] Couldn't read the job feed (${e.message}); showing the saved copy.`);
    return null;
  }
}
