// =====================================================================
// demo-mode.js: starts the assistant on a page, and says who writes its replies.
//
// ISL: every message goes to the Supabase function and Claude writes the reply (askAI below).
//
// demo-engine.js, the older scripted chat, is still here for the tests and for AS and ADS, which have
// no chat (decided December 30, 2026). It searches a snapshot of the brand's postings.
//
// The page can say which kind of visitor to expect with
//   <html data-assistant-mode="employer">   (hiring pages)
//   <html data-assistant-mode="seeker">     (the job board)
//   <html data-assistant-job="<job id>">    (one job's page: questions are about that posting)
// Any button with data-open-assistant opens the window; data-open-assistant="employer"
// opens it ready for an employer.
// =====================================================================
const base = new URL('.', import.meta.url);      // .../assistant/
// The site root (handles the /isl-sandbox/ prefix). On Squarespace the assistant's files are on GitHub
// Pages but the pages are on the brand's domain: src/squarespace/core.js says so with data-site-root.
const sqRoot = document.documentElement.dataset.siteRoot;
// The assistant's files sit in assistant/<version>/, so the site root is whatever comes before assistant/.
const site = sqRoot ? new URL(sqRoot, location.href) : new URL(base.pathname.replace(/assistant\/.*$/, ''), location.origin);
const brand = ['as', 'ads'].includes(document.documentElement.dataset.brand) ? document.documentElement.dataset.brand : 'isl';
const jobsFile = brand === 'isl' ? 'jobs-snapshot.json' : `jobs-${brand}.json`;

// The engine (and the job snapshot it searches) only load when someone sends a first message,
// so pages where nobody opens the chat don't download them.
let jobsPromise, enginePromise;
function loadJobs() {
  return (jobsPromise ||= fetch(new URL(jobsFile, base), { signal: AbortSignal.timeout(10000) })
    .then((r) => { if (!r.ok) throw new Error('Jobs unavailable'); return r.json(); })
    .then((d) => (Array.isArray(d) ? d : d.jobs)) // the AS and ADS files keep their jobs under "jobs"
    .catch((error) => { jobsPromise = null; throw error; }));
}
const respond = async (messages, context) => {
  enginePromise ||= import('./demo-engine.js').then(({ createEngine }) => createEngine({
    loadJobs,
    brand,
    siteUrl: (path) => {
      const u = new URL(path.replace(/^\//, ''), site);
      // Squarespace addresses have no trailing slash (/hire, not /hire/)
      return (sqRoot ? u.pathname.replace(/(.)\/$/, '$1') : u.pathname) + u.search;
    },
  })).catch((error) => { enginePromise = null; throw error; });
  return (await enginePromise)(messages, context);
};

// ISL always gets the AI (Supabase + Claude): on the live site and the sandbox once the switch is on
// (`assistant` in src/brands/isl.js), and before that for testers who open a sandbox page with ?pilot
// (Base.astro loads this file for them only). The scripted version above answers nobody on ISL.
const AI_ENDPOINT = 'https://hgwhpwgpulouzeqeqfei.supabase.co/functions/v1/isl-job-chat';
// The AI's links point at www.integratedstaffing.ca, written the sandbox's way (/hire/). On the live site
// they lose the last slash (/hire). On the sandbox they go to the sandbox's own copy of the page, except
// applying (careers/) and the live job pages (find-work/job), which stay live.
const LIVE_SLASH = /(https:\/\/www\.integratedstaffing\.ca\/[^"\s?#)\\]+)\/(?=["\s?#)\\])/g;
const LIVE_ROOT = /https:\/\/www\.integratedstaffing\.ca\/(?!careers\/|find-work\/job)/g;
async function askAI(messages, context) {
  let res, text;
  try {
    res = await fetch(AI_ENDPOINT, { method: 'POST', signal: AbortSignal.timeout(45000), headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages, context }) });
    text = await res.text();
  } catch { throw new Error(''); } // no connection: the widget says so in the visitor's language
  text = sqRoot ? text.replace(LIVE_SLASH, '$1') : text.replace(LIVE_ROOT, site.href);
  let data = {};
  try { data = JSON.parse(text); } catch { /* handled below */ }
  if (!res.ok) throw new Error(res.status === 429 ? data.error : '');
  return data;
}

function start() {
  const chat = window.ISLJobChat.mount({
    send: brand === 'isl' ? askAI : respond,
    brand,
    mode: document.documentElement.dataset.assistantMode,
    job: document.documentElement.dataset.assistantJob,
    fine: false, // no small print under the chat box
    // Job alerts (ISL) and the log of messages it couldn't understand: on when the page gives their addresses.
    // Without an alerts address the sign-up runs as a preview and says nothing was sent.
    // On the live site they aren't offered at all without one.
    alerts: brand === 'isl' && (!sqRoot || !!document.documentElement.dataset.chatAlerts),
    alertsEndpoint: document.documentElement.dataset.chatAlerts || '',
    // Employer requests sent from the chat go to the same function as the request form (preview without one)
    requestEndpoint: document.documentElement.dataset.chatRequests || '',
    missEndpoint: document.documentElement.dataset.chatMisses || '',
    privacyUrl: brand === 'isl' ? (sqRoot ? '/privacy' : new URL('privacy/', site).pathname) : '',
  });
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-open-assistant]');
    if (!t) return;
    e.preventDefault();
    chat.open(t.dataset.openAssistant || undefined);
  });
  // FAQ lists (src/components/AskList.astro): with the chat here, a question opens the chat with the
  // page's answer in it instead of unfolding on the page
  document.addEventListener('click', (e) => {
    const s = e.target.closest('[data-ask-chat] > summary');
    if (!s) return;
    e.preventDefault();
    const d = s.parentElement;
    chat.answer(s.textContent.trim(), d.querySelector('.ask-a').textContent.trim(), d.dataset.askChat || undefined);
  });
  document.documentElement.dataset.chatReady = '';
}
document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', start) : start();
