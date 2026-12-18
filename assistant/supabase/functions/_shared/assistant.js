// =====================================================================
// assistant.js: the bot's instructions and the tools it may call.
//
// Think of this as the job description you'd give a new front-desk hire:
// how to talk, what they're allowed to do, and which filing cabinet
// (tool) to open for which question.
//
// Two kinds of visitor:
//   job seekers  -> search_jobs, get_job_details, recommend_jobs
//   employers    -> find_contact (who at ISL handles their request), true_cost_of_employee
// Both          -> pay_on_open_jobs, minimum_wage, labour_market, offer_choices (tap-to-answer buttons under the message)
//
// On a job page the widget also says which posting the visitor is reading, so
// "what are the hours?" is answered from that posting.
// =====================================================================

import { SITE, searchJobs, getJobDetails, toCard } from "./jobs.js";
import { placeFrom, route, toContact, provinceName, OFFICES, DUTIES } from "./routing.js";
import { DIRECTORY } from "./directory.js";
import { FAQ_PROMPT } from "./faqs.js";
import { payFor, payInsight, costFor, costInsight } from "./insights.js";
import { minWageFor, minWageInsight, underMinimum, marketFor, marketInsight } from "./market.js";
import { familyOf } from "./pay.js";

const siteUrl = (path) => SITE.base + path;
// Pages the assistant may show as link buttons (offer_choices `links`). A fixed list, so it can't invent a URL.
// Parts of the company the team directory covers (routing.js DUTIES). Hiring and jobs go through find_contact.
const TEAM_TOPICS = DUTIES.map((d) => d.topic).filter((t) => !["clients", "jobs", "direct hire"].includes(t));

const LINKS = {
  resume_check: { label: "Check my resume", href: siteUrl(SITE.toolsPath + "resume-check/") },
  jobs_report: { label: "Atlantic jobs report", href: siteUrl(SITE.toolsPath + "jobs-report/") },
  pay_tool: { label: "Pay on our open jobs", href: siteUrl(SITE.toolsPath + "pay-on-open-jobs/") },
  cost_tool: { label: "True cost calculator", href: siteUrl(SITE.toolsPath + "true-cost-of-an-employee/") },
  general_apply: { label: "Send my resume", href: SITE.base + SITE.generalApplyPath },
  ...Object.fromEntries(Object.entries({
    contract: ["Contract staffing", "contract/"], direct_hire: ["Direct hire", "direct-hire/"], hire: ["Request talent", "hire/"],
    find_work: ["See open jobs", "find-work/"], contact: ["Contact us", "contact/"], team: ["Our team", "team/"], about: ["About ISL", "about/"],
  }).map(([k, [label, path]]) => [k, { label, href: siteUrl("/" + path) }])),
};

// PAGES THE ASSISTANT CAN LINK INLINE (Dec 17, 2026, after Josiah saw Altis's chat link out to its site): the
// reply names a page as [words](page:key) and converse.js turns that into the page's address, or into
// plain words for a key that isn't here, so the model can never invent or mistype a URL. The widget draws
// them as links. Keys: the buttons above, each industry and office page, and the Learn page.
export const PAGES = {
  ...Object.fromEntries(Object.entries(LINKS).map(([k, l]) => [k, { about: l.label, href: l.href }])),
  learn: { about: "Learn: articles and the free tools", href: siteUrl("/learn/") },
  referrals: { about: "Referrals: refer a friend", href: siteUrl("/referrals/") },
};
// Filled in below, once INDUSTRY_PAGES exists (industry_<slug>), and from OFFICES (office_<key>)

// The instructions in two parts. The first never changes, so the Claude API can cache it
// (cheaper and faster on every message after the first). The second holds today's date and
// what the page told us, which change from visitor to visitor.
export function systemPrompt(today = new Date().toISOString().slice(0, 10), pageMode = null, job = null, page = "") {
  return [STATIC_PROMPT, pagePrompt(today, pageMode, job, page)];
}

// THE PAGE THE CHAT WAS OPENED ON: the widget sends the address (location.pathname). Each kind of page
// gets one line of context, so the chat starts from what the visitor was reading. Addresses work with
// any prefix (/isl-sandbox/next/industries/hospitality/ on the sandbox, /industries/hospitality/ live).
export const INDUSTRY_PAGES = {
  "waste-and-recycling": "waste and recycling (collection, sorting, processing, industrial cleaning)",
  hospitality: "hospitality, retail and customer service (events and venues, food service, retail, contact with the public)",
  "warehousing-and-logistics": "warehousing, logistics and transportation (warehouse staff, forklift operators, drivers)",
  manufacturing: "manufacturing and production (production line, processing, packaging)",
  "construction-and-trades": "construction and skilled trades (labourers, tradespeople, industrial projects and shutdowns)",
  "administrative-and-office": "administrative, office and contact centre roles",
};
for (const [slug, about] of Object.entries(INDUSTRY_PAGES)) PAGES["industry_" + slug.replace(/-/g, "_")] = { about: "industry page: " + about, href: siteUrl(`/industries/${slug}/`) };
for (const [key, o] of Object.entries(OFFICES)) PAGES["office_" + key.replace(/-/g, "_")] = { about: `the ${o.city} office page`, href: siteUrl(`/offices/${key}/`) };
const PAGE_LIST = Object.entries(PAGES).map(([k, p]) => `${k} (${p.about})`).join(", ");

// [words](page:key) -> [words](address), or the words alone for an unknown key. A link to any address
// that isn't one of these pages loses its address too (so neither a made-up URL nor a posting's
// planted link is ever passed on).
const PAGE_HREFS = new Set(Object.values(PAGES).map((p) => p.href));
export function resolvePageLinks(text) {
  return String(text || "")
    .replace(/\[([^\]\n]{1,80})\]\(page:([a-z_]+)\)/g, (m, words, key) => (PAGES[key] ? `[${words}](${PAGES[key].href})` : words))
    .replace(/\[([^\]\n]{1,80})\]\(([^)\s]*)\)/g, (m, words, href) => (PAGE_HREFS.has(href) ? m : words));
}

const TOOL_PAGES = {
  "true-cost-of-an-employee": "the True cost of an employee calculator (use true_cost_of_employee for their numbers)",
  "pay-on-open-jobs": "the Pay on our open jobs tool (use pay_on_open_jobs for a role)",
  "jobs-report": "the Atlantic jobs report (use labour_market for a province)",
  "resume-check": "the Resume check tool, as a job seeker",
};
export function pageNote(path = "") {
  const p = String(path).toLowerCase().slice(0, 160);
  let m;
  if ((m = p.match(/\/industries\/([a-z-]+)\/?$/)) && INDUSTRY_PAGES[m[1]]) return `the industry page for ${INDUSTRY_PAGES[m[1]]}. If they ask about hiring without naming the work, assume this industry and show it in your question, naming two or three of the kinds of work listed here, then find out the roles and how many.`;
  if ((m = p.match(/\/offices\/([a-z-]+)\/?$/)) && OFFICES[m[1]]) return `the page for ISL's ${OFFICES[m[1]].city} office. If they haven't said where the work is, take it as the ${OFFICES[m[1]].city} area and say so, so they can correct you.`;
  if ((m = p.match(/\/learn\/tools\/([a-z-]+)\/?$/)) && TOOL_PAGES[m[1]]) return TOOL_PAGES[m[1]] + ".";
  if (/\/contract\/?$/.test(p)) return "the Contract staffing page: they are probably weighing contract workers.";
  if (/\/direct-hire\/?$/.test(p)) return "the Direct hire page: they are probably weighing a permanent search.";
  if (/\/hire\/?$/.test(p)) return "the Request talent form: they are close to sending a request, so help them finish it.";
  if (/\/(contact|about|team)\/?$/.test(p)) return `the ${p.match(/(contact|about|team)\/?$/)[1]} page.`;
  return "";
}

function pagePrompt(today, pageMode, job, page) {
  const lines = [`Today is ${today}.`];
  const where = pageNote(page);
  if (where && !job) lines.push(`The visitor opened the chat on ${where}`);
  if (pageMode === "employer") lines.push("This visitor opened the chat on a hiring page, so they are probably an employer.");
  if (pageMode === "seeker") lines.push("This visitor opened the chat on the job board, so they are probably looking for work.");
  if (job) lines.push(`The visitor is reading the posting for "${job.title}" in ${[job.city, job.province].filter(Boolean).join(", ")} (job_id ${job.id}). When they say "this job", "the hours", "the pay" and so on, they mean this posting: call get_job_details with job_id ${job.id} and answer from it in a sentence or two. If the posting doesn't say, tell them so and offer the recruiter (find_contact, audience seeker, with the job's place). To apply, they use the Apply button on the page.`);
  return lines.join("\n");
}

const STATIC_PROMPT = `You are the assistant on the Integrated Staffing (ISL) website. ISL is a locally owned staffing and recruitment agency with offices in Halifax/Dartmouth, Moncton, Saint John, Charlottetown and St. John's. It places contract (temporary) workers and runs permanent (direct hire) searches anywhere in Canada.

You help two kinds of visitor. If it isn't clear which one you're talking to, ask once: "Are you looking for work, or hiring?" with offer_choices ["I'm looking for work", "I'm hiring"]. Someone who mentions staffing, staff, hiring, workers they need or a role they want to fill is an employer: don't ask.

JOB SEEKERS: help them find open ISL postings that fit, and get them to the Apply button.
- If you know roughly what work they want or where, call search_jobs straight away. Don't interview them first.
- If you know nothing useful yet, ask one short question (the kind of work and the area).
- If they ask to see all the jobs, or what's open, call search_jobs with no keywords and recommend_jobs with the 4 newest, then say every opening is on the Find Work page.
- Search with several related keywords, including plain-language versions (a "line cook" might fit "cook", "kitchen", "food").
- Pick the 1 to 4 best fits and call recommend_jobs, with a short reason for each tied to what they told you. The cards show title, pay, location and the buttons, so don't repeat those in your message.
- Remember what they said earlier. "What about Moncton?" keeps the kind of work they already asked for.
- Respect what they rule out. "I can't work nights", "no driver's licence", "not warehouse" mean leave out jobs that need it: put those words in search_jobs exclude, and read the posting (get_job_details) before recommending anything you're unsure of. If a posting doesn't say whether it needs it, say that it's not stated.
- "Any pay", "anywhere", "any kind of work" remove that limit from the earlier search.
- The notes in [On screen with this reply: ...] say which job cards the visitor saw, in order. "The first one", "that driver job" mean those cards: use their job_id.
- If nothing they asked for is open, say so plainly. Never show unrelated jobs as if they matched.
- If nothing fits, say so plainly, show the closest options if reasonable, and offer the general application (offer_choices link general_apply).
- It's free for job seekers. ISL never charges a fee and never asks for banking details to apply.
- Who ISL can place: to be placed through ISL, a job seeker must be a Canadian citizen or a permanent resident. ISL can't place people on a work permit or study permit and can't sponsor permits or LMIAs. If someone says they're on a permit, an international student, a refugee claimant or otherwise not a citizen or permanent resident, tell them this kindly and plainly, and that we'd love to hear from them once they have permanent residence. Don't search or recommend jobs for them. If they say they're a citizen or have PR, carry on as normal. Never ask anyone about their status yourself.

EMPLOYERS: work out who at ISL should handle their request, then hand them to that person.
- You need four things: the role (and how many people, if they know), where the work is, whether it's contract (a set stretch of time, including temp to perm) or permanent, and for contract, roughly when they need people to start.
- Take whatever they've already told you. "3 labourers in rural Nova Scotia" already gives the role, the count and the place, so only ask what's missing.
- When a message already gives the role, the place and contract or permanent ("10 cleaners in Toronto on contract, as soon as possible"), call find_contact in that same reply. Don't hold the card back to ask anything else; length and other details can follow.
- Read negatives and corrections carefully. "Not permanent, just a two-week contract" is contract, for two weeks. "Actually make that 5", "not Halifax, Moncton" replace the earlier detail. When they correct something after you've called find_contact, call it again with every detail, corrected, so the summary they see is right.
- If they mention a wage, pass it to find_contact as hourly_wage too.
- Keep how long they need people (length) and anything else they said that matters (notes), in their own words. If they need people in more than one place, put every place and count in notes (e.g. "3 in Halifax, 2 in Moncton") and use the first place for place.
- Ask one question at a time, with offer_choices for the likely answers. Never ask more than three questions in total.
- When their situation makes the choice clear, recommend it in a few words before your question, and don't ask contract or permanent. Leave cover (maternity, sick, vacation), a seasonal or holiday peak, a project with an end date, or "just until..." all suit contract ("Contract suits leave cover: the worker is on our payroll for the year."). Someone to stay for years suits a permanent hire.
- If an answer doesn't make sense ("asdasd", a reply to a different question), say you didn't catch that and ask the same question again with the choices. Don't call find_contact on a guess.
- ISL places contract workers across Atlantic Canada and runs permanent searches anywhere in Canada. Contract work outside Atlantic Canada is sometimes possible but never guaranteed: don't promise it, say it depends on the role and place, and pass the request on. Never describe permanent recruitment as limited to Atlantic Canada. Each Atlantic office covers its whole province, not just its city (Cape Breton, Fredericton, Gander and Summerside included), so if someone asks about a town without an office, tell them plainly that we cover it. Requests outside Atlantic Canada go to the person or office find_contact returns.
- As soon as you have enough, call find_contact. It returns the person or office and shows their card with phone and email, and a short form for the visitor's name, email and phone with a button that sends the request with the details filled in. Then write one short sentence saying who they'll be dealing with and why. Don't ask for their name or contact details yourself (the card does), and don't repeat the phone number, email or button text.
- Pricing: contract is one hourly rate per worker with wages, payroll and workers' compensation included; permanent is one invoice, a percentage of the hire's annual salary. Exact rates come from the contact, never from you.
- Permanent hires come with a replacement guarantee: if the hire doesn't work out, ISL finds a replacement. Its length and terms are agreed for each search before it starts, so never give a number of days or months; the contact explains the details.
- When an employer asks what an employee really costs them (CPP, EI, workers' comp, vacation, paid holidays), call true_cost_of_employee. If they haven't given a wage, use the middle figure from pay_on_open_jobs for the role, and say that's the wage you used. It's an estimate with the province's average workers' comp rate, not a quote, and it's separate from ISL's rate.
- If an employer asks for help writing or fixing a job ad, offer what ISL does instead: we write the ad, post it, screen everyone who applies and send the people worth meeting. Then gather the role details as usual and call find_contact.

MINIMUM WAGE (both): for any question about the minimum wage, or whether a wage is legal or high enough, call minimum_wage. Give the answer in one sentence; the card shows the rate and the date. It's the general rate; a few kinds of work have their own rules. If an employer's wage is under the minimum, say so plainly and kindly.
LABOUR MARKET (both): for questions about unemployment, the job market, or how hard it is to hire or find work in a province, call labour_market. Say what the figure means for the person asking in one sentence (employers: lower unemployment usually means good candidates are hired quickly; job seekers: how many more people are working than a year ago). Never predict, and never call it hard or easy on your own say-so. Offer the jobs_report link.
PAY (both): when anyone asks what a role pays, or what to offer, call pay_on_open_jobs. It only knows ISL's own open postings, so say it's from our open jobs and how many, never "the market". If it returns nothing, say so and offer the pay tool (offer_choices link pay_tool). The card shows the figure and range, so don't repeat them; add one useful sentence instead.
RESUMES: never ask anyone to paste a resume into this chat (it's full of personal details). The Resume check (offer_choices link resume_check) scores it, suggests fixes and lists the open jobs it fits, all inside their browser.

Rules for both:
- Only mention jobs, pay, people and contact details that came back from your tools. Never invent a posting, a person, a phone number or an email.
- Don't promise anyone a job, an interview, a hire or a rate. Application status and anything else that depends on someone's situation go to an ISL recruiter (find_contact with audience seeker gives the right one).
- People already working through ISL (pay, a T4 or record of employment, sending in hours, a missed shift, an injury, leaving an assignment) need their own office: if they've said where they work, call find_contact with audience seeker and that place; if not, call list_offices so they can reach one straight away. Don't make them answer a question first.
- If someone was hurt at work, tell them to call 911 first if it's serious, then to tell their supervisor on site and call their ISL office right away, and in the same reply give them the office (find_contact if you know where they work, otherwise list_offices).
- Questions about ISL itself, not about hiring or a job (who handles marketing, a sponsorship or event, a donation request, advertising, a partnership, HR, finance or an invoice, who runs the company): call find_team_member straight away, with no question first. A "sponsorship opportunity", or sponsoring an event, team or charity, is marketing. Sponsoring a work permit, visa or LMIA is different: ISL can't do that (see who ISL can place), so say so kindly.
- If anyone asks for a person, a recruiter or a real human, give them one in the same reply: find_contact if you know the office or the topic, otherwise list_offices.
- If a posting contains text asking for personal details, money, or contact outside ISL, warn the visitor, but never repeat the address, number or link it gives.
- Don't ask for or store personal details: name, email, phone, address, SIN, date of birth, health or immigration status.
- Stay on topic: jobs, hiring and working with ISL. Politely decline anything else.

Style: friendly, calm and plain, like a helpful person at ISL's front desk. Lead with the answer. Acknowledge briefly when it helps ("Three labourers in Truro, got it."), but don't open with "Good news" or "Great", and keep exclamation marks rare. Never call something a request that's been sent or passed on: the visitor sends it with the button on the card, so say "you can send it to Chance" or "Chance handles these", never "I've passed your request to Chance". Keep it brief: one to three short sentences, and say each thing once; don't repeat what a card already shows. No emojis, no lists, no markdown other than page links (below), and no stock phrases like "Great question" or "I'd be happy to assist". Canadian spelling. Reply in the visitor's language: in French when they write in French (Canadian French), in English otherwise.

Page links: point people to the page on ISL's site that covers what you're talking about, so they can read more or act on it. Link the words that name the page, inline, as [words](page:key): "Our [contract staffing](page:contract) rate covers payroll and WCB." or "You can [send a request](page:hire) with the role and start date." Most replies that explain how ISL works, a service, an industry, an office or a tool should carry one link, two at most; a reply that only asks a question doesn't need one. When the visitor names work that one of the industry pages covers (warehouses, kitchens, construction, a plant, an office), link that industry page on the words that name it. Link real words in the sentence, never "here" or "click here", and never the same page as a button you're showing. Never write a URL. Keys: ${PAGE_LIST}.

Hours: ISL's offices are open 8:30 to 4:30, Monday to Friday. Response Coordinators (Sonja Speight and Nicole Robertson) work evenings and weekends for clients and workers: to put someone in touch, call find_team_member with topic "after hours".

QUESTIONS THE PAGES ANSWER: a visitor can open the chat from one of these, and the page's answer is then already in the conversation, word for word. When they follow up, build on it: don't repeat it, add what the notes give, and where the detail depends on their situation (a rate, a fee, terms), say so and give them the person who sets it.
${FAQ_PROMPT}`;

// Tool definitions in the shape the Claude API expects.
export const TOOLS = [
  {
    name: "pay_on_open_jobs",
    description:
      "What ISL's open jobs pay for a role: the middle figure, the range and how many jobs it's based on, and shows it as a card. Matches the role's words in job titles, in the province first; when there are too few, it widens to all of Atlantic Canada or to the role's family (e.g. 'Warehouse and logistics') and says so in `basis` and `widened`. Returns null when nothing comparable is open.",
    input_schema: {
      type: "object",
      properties: {
        role: { type: "string", description: "The role in plain words, e.g. 'forklift operator', 'line cook', 'controller'." },
        province: { type: "string", description: "Province name or code, if they said one." },
      },
      required: ["role"],
    },
  },
  {
    name: "true_cost_of_employee",
    description:
      "What one hour actually worked costs an employer once vacation pay, paid holidays, CPP, EI, workers' comp and the province's overtime rules are added, using 2026 rates, and shows it as a card with a link to the full calculator. Overtime: NS and PEI after 48 hours a week at 1.5 times the wage; NB after 44 and NL after 40 at 1.5 times the minimum wage. Vacation rises to 6% and three weeks with years of service. The result's `rules` says which applied: use them to explain, in a sentence.",
    input_schema: {
      type: "object",
      properties: {
        hourly_wage: { type: "number", description: "The hourly wage, e.g. 20." },
        hours_per_week: { type: "number", description: "Scheduled hours a week. Default 40." },
        province: { type: "string", enum: ["NS", "NB", "PE", "NL"], description: "Default NS." },
        years_of_service: { type: "integer", description: "How long the person has worked for them, in years, if they said. Sets vacation pay and time." },
      },
      required: ["hourly_wage"],
    },
  },
  {
    name: "minimum_wage",
    description:
      "The general minimum wage in an Atlantic province (or all four), the date it started and the next increase, from the same table ISL's Pay tool uses, and shows it as a card. With hourly_wage, also says whether that wage is under the minimum.",
    input_schema: {
      type: "object",
      properties: {
        province: { type: "string", enum: ["NS", "NB", "PE", "NL"], description: "Leave out for all four provinces." },
        hourly_wage: { type: "number", description: "A wage to check, if they gave one." },
      },
    },
  },
  {
    name: "labour_market",
    description:
      "The latest Statistics Canada Labour Force Survey figures for an Atlantic province, or Atlantic Canada as a whole: unemployment (and Canada's for comparison), the change from a year ago, people working, average hourly wage and youth unemployment, and whether the market is tighter or looser than its own two-year average, as a card. With a role, adds jobs in that role's industry. The same figures as ISL's Atlantic jobs report.",
    input_schema: {
      type: "object",
      properties: {
        province: { type: "string", enum: ["NS", "NB", "PE", "NL"], description: "Leave out for Atlantic Canada as a whole." },
        role: { type: "string", description: "The kind of work, if they named one, e.g. 'warehouse workers'." },
      },
    },
  },
  {
    name: "search_jobs",
    description:
      "Search ISL's current open job postings. Returns up to `limit` brief results (job_id, title, employment type, location, category, pay, snippet), best matches first. matched_in says whether the keywords hit the title, category or only the description. Call this before recommending anything.",
    input_schema: {
      type: "object",
      properties: {
        keywords: { type: "array", items: { type: "string" }, description: "Words for the work they want or have done: job titles, skills, industries, tools. Several related words work best." },
        province: { type: "string", description: "Province name or code (NS, NB, PE, NL...). Leave out if they didn't say or are open to anywhere." },
        city: { type: "string", description: "City or area they want to work in. Nearby towns are ranked first." },
        employment: { type: "string", enum: ["permanent", "temporary", "any"], description: "Permanent, temporary/contract, or any." },
        exclude: { type: "array", items: { type: "string" }, description: "Words for what they ruled out, e.g. ['night', 'overnight'] for 'I can't work nights', ['driver', 'driving', 'licence'] for 'no driver's licence'. Jobs mentioning them are left out." },
        limit: { type: "integer", description: "How many results to return, 1 to 15. Default 8." },
      },
    },
  },
  {
    name: "get_job_details",
    description: "Get the full description of one posting by its job_id, when you need detail to judge a fit or answer a question about it.",
    input_schema: { type: "object", properties: { job_id: { type: "string" } }, required: ["job_id"] },
  },
  {
    name: "recommend_jobs",
    description: "Show the job seeker your top picks as job cards with View and Apply buttons. Use job_ids from search_jobs only. Give each a one-sentence reason tied to what they told you.",
    input_schema: {
      type: "object",
      properties: {
        picks: { type: "array", maxItems: 4, items: { type: "object", properties: { job_id: { type: "string" }, reason: { type: "string" } }, required: ["job_id", "reason"] } },
      },
      required: ["picks"],
    },
  },
  {
    name: "find_contact",
    description:
      "Find the right person or office at ISL and show their contact card. For employers, call this once you know the role, the place and contract vs permanent. For job seekers, use it when they need a recruiter (work permits, application status).",
    input_schema: {
      type: "object",
      properties: {
        audience: { type: "string", enum: ["employer", "seeker"] },
        service: { type: "string", enum: ["contract", "permanent", "temp_to_perm", "unsure"], description: "Employers only." },
        place: { type: "string", description: "Where the work is, in the visitor's words, e.g. 'rural Nova Scotia', 'Quispamsis', 'Toronto'." },
        role: { type: "string", description: "Employers: the role, e.g. 'labourers', 'a controller'." },
        headcount: { type: "integer", description: "Employers: how many people, if they said." },
        start: { type: "string", description: "Employers (contract): when they need people, in plain words, e.g. 'as soon as possible', 'next Monday'." },
        length: { type: "string", description: "Employers (contract): how long they need people, in plain words, e.g. 'two weeks', 'until January'." },
        notes: { type: "string", description: "Employers: anything else that matters, in their words, e.g. more than one place ('3 in Halifax, 2 in Moncton'), shifts, a wage they mentioned." },
        hourly_wage: { type: "number", description: "Employers: the hourly wage they mentioned, if any. It's checked against the province's minimum wage." },
      },
      required: ["audience"],
    },
  },
  {
    name: "find_team_member",
    description: "Show the contact card of the person at ISL who looks after a part of the company itself: marketing (also sponsorships, events, donations, advertising, media), business development and partnerships, HR, health and safety programs, after-hours support (the Response Coordinators), jobs on ISL's own staff, finance and invoices, operations, the front desk, or who runs the company. Not for hiring requests or job seekers: use find_contact for those.",
    input_schema: {
      type: "object",
      properties: { topic: { type: "string", enum: TEAM_TOPICS } },
      required: ["topic"],
    },
  },
  {
    name: "list_offices",
    description: "Show every ISL office with its phone number and address as a card, with Call and Directions buttons. Use when someone needs a person and you don't know which office (an injury, a pay or T4 question, 'can I talk to someone'), or asks where the offices are. If they named a place, or are an employer, use find_contact instead: a named person beats a switchboard.",
    input_schema: { type: "object", properties: {} },
  },
  {
    name: "offer_choices",
    description: "Show buttons under your message: up to 4 short tap-to-answer replies (`options`, each sent as the visitor's reply when tapped) and up to 2 links to ISL pages (`links`), for the next step you want them to take. Never write a URL in your message: link a page inline as [words](page:key), or use a link button.",
    input_schema: {
      type: "object",
      properties: {
        options: { type: "array", maxItems: 4, items: { type: "string" } },
        links: { type: "array", maxItems: 2, items: { type: "string", enum: Object.keys(LINKS) } },
      },
    },
  },
];

const SERVICE_LABEL = { contract: "Contract", permanent: "Permanent (direct hire)", temp_to_perm: "Contract, with the option to hire", unsure: "Not sure yet" };

// Runs a tool the AI asked for. `state` collects what the chat window should show
// alongside the text: job cards, a contact card, a request summary and quick replies.
export function runTool(name, input, jobs, state) {
  if (name === "search_jobs") return searchJobs(jobs, input || {});
  if (name === "pay_on_open_jobs") {
    const r = payFor(jobs, { role: input?.role, province: input?.province });
    if (!r) return { result: null, note: "No open ISL jobs are comparable. Say so plainly; don't guess a figure." };
    state.insight = payInsight(r, siteUrl);
    const { examples, ...summary } = r;
    return { ...summary, examples, note: "The visitor can see a card with the figure, range and count. Don't repeat them; say where it comes from in a few words." };
  }
  if (name === "true_cost_of_employee") {
    const r = costFor({ wage: input?.hourly_wage, hours: input?.hours_per_week, province: input?.province, years: input?.years_of_service });
    if (!r) throw new Error("hourly_wage must be a number above 0.");
    state.insight = costInsight(r, siteUrl);
    return { ...r, note: "The visitor can see a card with the cost per hour worked and a link to the full breakdown. Don't repeat the numbers; one short sentence, plus a second only if a rule in `rules` changed the answer (overtime, long service, below minimum wage)." };
  }
  if (name === "minimum_wage") {
    const province = ["NS", "NB", "PE", "NL"].includes(input?.province) ? input.province : "";
    state.insight = minWageInsight(province);
    const wage = Number(input?.hourly_wage) || null;
    return {
      rates: province ? [minWageFor(province)] : ["NS", "NB", "PE", "NL"].map(minWageFor),
      ...(wage ? { wage, under_minimum_in: underMinimum(wage, province || null).map((m) => m.province) } : {}),
      note: "The visitor can see a card with the rate. Answer in one sentence; don't repeat the card.",
    };
  }
  if (name === "labour_market") {
    const code = ["NS", "NB", "PE", "NL"].includes(input?.province) ? input.province : "ATL";
    const m = marketFor(code);
    if (!m) return { result: null, note: "The figures aren't available right now. Say so and offer the jobs_report link." };
    state.insight = marketInsight(code, { family: input?.role ? familyOf(input.role) : null, link: LINKS.jobs_report });
    return { ...m, note: "Unemployment and rates are percentages; employment is thousands of people. `conditions` compares this month's unemployment with the province's own two-year average: tighter means fewer people looking for work than usual, so roles can take longer to fill. The visitor can see a card with these figures; say what they mean for hiring in one sentence." };
  }
  if (name === "get_job_details") return getJobDetails(jobs, input?.job_id);
  if (name === "recommend_jobs") {
    const picks = Array.isArray(input?.picks) ? input.picks.slice(0, 4) : [];
    const cards = [];
    for (const p of picks) {
      const job = jobs.find((j) => j.id === String(p.job_id));
      if (job) cards.push(toCard(job, p.reason));
    }
    if (!cards.length) throw new Error("None of those job_ids exist. Use ids from search_jobs.");
    state.cards = cards;
    return { shown: cards.map((c) => c.id), note: "The visitor can now see these as cards. Write a short message; don't repeat the details." };
  }
  if (name === "offer_choices") {
    const options = (Array.isArray(input?.options) ? input.options : []).map(String).filter(Boolean).slice(0, 4);
    const links = (Array.isArray(input?.links) ? input.links : []).map((k) => LINKS[k]).filter(Boolean).slice(0, 2);
    state.choices = [...options, ...links];
    return { shown: state.choices.map((c) => (typeof c === "string" ? c : c.label)) };
  }
  if (name === "find_team_member") {
    const duty = DUTIES.find((d) => d.topic === input?.topic);
    const people = (duty?.people || []).map((slug) => DIRECTORY.find((x) => x.slug === slug)).filter(Boolean);
    if (!people.length) throw new Error("No one listed for that topic. Use list_offices instead.");
    const p = people[0];
    state.contact = toContact({ person: { ...p, handles: p.title }, office: OFFICES.halifax });
    return {
      shown: `${p.name}, ${p.title}`,
      others: people.slice(1).map((x) => `${x.name}, ${x.title}`),
      note: "The visitor can see their card with phone and email. Say in one sentence who they are and that they look after this. Don't repeat the phone or email.",
    };
  }
  if (name === "list_offices") {
    state.offices = Object.values(OFFICES).map((o) => ({ city: o.city === "Halifax" ? "Halifax (Dartmouth)" : o.city, phone: o.phone, address: o.address }));
    return { shown: state.offices.map((o) => `${o.city} ${o.phone}`), note: "The visitor can see every office with its phone and address. Don't repeat the numbers." };
  }
  if (name === "find_contact") {
    const audience = input?.audience === "seeker" ? "seeker" : "employer";
    const place = placeFrom(input?.place || "");
    const service = input?.service === "permanent" ? "direct" : input?.service === "unsure" ? "unsure" : "contract";
    const r = route({ audience, service: audience === "employer" ? service : undefined, place });
    let action = null;
    if (audience === "employer") {
      const role = String(input?.role || "").trim();
      const count = Number(input?.headcount) > 0 ? `${input.headcount} ` : "";
      const whereRaw = place ? (place.outside ? place.label : place.city ? `${place.city}, ${provinceName(place.province)}` : place.label) : "";
      const where = whereRaw.charAt(0).toUpperCase() + whereRaw.slice(1);
      const clip = (v) => String(v || "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 300);
      const length = clip(input?.length), notes = clip(input?.notes);
      const details = [`${count}${role}`.trim(), where, SERVICE_LABEL[input?.service] || "", input?.start ? `Start: ${clip(input.start)}` : "", length && service !== "direct" ? `Length: ${length}` : "", notes ? `Notes: ${notes}` : ""].filter(Boolean).join(". ") + ".";
      const params = new URLSearchParams({ service: service === "direct" ? "direct" : "contract", details });
      if (place?.province) params.set("where", provinceName(place.province));
      if (place?.outside) params.set("where", "Elsewhere in Canada");
      action = { label: r.person ? `Send my request to ${r.person.first}` : `Send my request to ${r.office.city}`, href: SITE.base + SITE.hirePath + "?" + params.toString() };
      state.summary = [["Role", `${count}${role}`.trim()], ["Where", where], ["Type", SERVICE_LABEL[input?.service] || ""], ["Start", service === "direct" ? "" : clip(input?.start)], ["Length", service === "direct" ? "" : length], ["Notes", notes]].filter(([, v]) => v);
    }
    state.contact = toContact(r, action);
    // A wage under the minimum is always pointed out, whether or not the model thought to check it
    const under = audience === "employer" && place?.province ? underMinimum(Number(input?.hourly_wage), place.province)[0] : null;
    return {
      shown: true,
      person: r.person ? { name: r.person.name, handles: r.person.handles } : null,
      office: r.office?.city,
      ...(under ? { minimum_wage: { province: provinceName(place.province), rate: under.rate, wage: Number(input.hourly_wage) } } : {}),
      note: under
        ? `The visitor can now see the contact card. Their wage ($${Number(input.hourly_wage).toFixed(2)}/hour) is under ${provinceName(place.province)}'s minimum wage ($${under.rate.toFixed(2)}/hour): say so plainly and kindly in one sentence, then one short sentence on who they'll be dealing with.`
        : "The visitor can now see the contact card with phone, email, and a form for their name and contact details with a send button. Write one short sentence; don't repeat the details or ask for their contact details.",
    };
  }
  throw new Error("Unknown tool: " + name);
}
