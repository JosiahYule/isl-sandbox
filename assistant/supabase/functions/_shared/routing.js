// =====================================================================
// routing.js: who an employer (or job seeker) should talk to.
//
// When someone says "I need 3 labourers in rural Nova Scotia", the assistant
// works out three things: the SERVICE (contract or permanent), the PLACE
// (which office covers it), and the AUDIENCE (employer or job seeker).
// This file turns those into one person or office to contact.
//
// Like jobs.js, there's no AI in here. The AI (or the demo) gathers the facts;
// this file decides who gets the call. So the bot can't invent a contact:
// it can only hand out the people listed below.
//
// HOW TO UPDATE IT
//   - Someone changes roles: edit PEOPLE.
//   - An office names a person for new client calls: add a rule to RULES.
//   Rules are checked top to bottom; the first one that fits wins.
//
// Runs unchanged in the Supabase backend, in Node tests and in the browser demo.
// =====================================================================

const cdn = (p) => `https://images.squarespace-cdn.com/content/v1/691490c94119776708e69bbe/${p}?format=300w`;

export const OFFICES = {
  halifax: { key: "halifax", city: "Halifax", province: "NS", phone: "902-423-1919", address: "99 Wyse Road, Suite 1320, Dartmouth" },
  moncton: { key: "moncton", city: "Moncton", province: "NB", phone: "506-801-1446", address: "814 Main St, Suite 200, Moncton" },
  "saint-john": { key: "saint-john", city: "Saint John", province: "NB", phone: "506-717-0607", address: "400 Main Street, Suite 2004, Saint John" },
  charlottetown: { key: "charlottetown", city: "Charlottetown", province: "PE", phone: "902-201-4400", address: "9 Jordan Cres, Charlottetown" },
  "st-johns": { key: "st-johns", city: "St. John's", province: "NL", phone: "709-800-2454", address: "120 Torbay Rd, Suite E115, St. John's" },
};

export const PEOPLE = {
  // Details from each person's bio on the live site (October 20, 2026). `slug` is their team page.
  meg: {
    name: "Meg Antonick", first: "Meg", office: "halifax", slug: "meg-antonick",
    handles: "New client requests, all of Nova Scotia",
    phone: "902-266-3775", email: "meg@integratedstaffing.ca",
    photo: cdn("08195d05-31a1-41ef-aa76-946ecfb272d5/Headshot+-+M.+Antonick.jpg"),
  },
  zowie: {
    name: "Zowie Tucker", first: "Zowie", office: "halifax", slug: "zowie-tucker",
    handles: "Leads our direct hire team, all of Canada",
    phone: "902-471-0166", email: "zowie@integratedstaffing.ca",
    photo: cdn("471bd9d6-a42f-4bdd-84bc-47ae0b3f7e5d/Integrated+Staffing+Zowie+Tucker_1+%281%29.jpg"),
  },
  kelli: {
    name: "Kelli Wetmore", first: "Kelli", office: "moncton", slug: "kelli-wetmore",
    handles: "New client requests, all of New Brunswick",
    phone: "506-851-9306", email: "kelli@integratedstaffing.ca", photo: cdn("0a6f5757-c713-4324-bedc-83e05e8973d5/Kelli-Wetmore.jpg"),
  },
  chance: {
    name: "Chance Skauge", first: "Chance", office: "charlottetown", slug: "chance-skauge",
    handles: "New client requests, all of PEI, Newfoundland and Labrador and the rest of Canada",
    phone: "902-393-3217", email: "chance@integratedstaffing.ca", photo: cdn("ed563cb9-3419-44a3-a7e5-59589393f3c7/Headshot+-+Chance+Skauge.jpg"),
  },
  // Job seekers (Josiah, December 16, 2026): contract jobs go to each province's contact, permanent
  // jobs to the direct hire recruiters. Details from each person's bio (src/data/bios.js).
  nicole: {
    name: "Nicole Fudge", first: "Nicole", office: "halifax", slug: "nicole-fudge",
    handles: "Contract jobs in Nova Scotia and outside Atlantic Canada",
    phone: "902-237-1603", email: "n.fudge@integratedstaffing.ca",
    photo: cdn("ef4581bc-24d6-4baf-9720-e7633a7936d1/websized-mdwed_2022_0128_1.jpg"),
  },
  carrie: {
    name: "Carrie Fullarton", first: "Carrie", office: "moncton", slug: "carrie-fullarton",
    handles: "Contract jobs in New Brunswick",
    phone: "506-851-9352", email: "carrie@integratedstaffing.ca",
    photo: cdn("d54271f1-1eb7-4dfa-8743-5e586e637316/Carrie+F.+Headshot"),
  },
  megan: {
    name: "Megan Ferguson", first: "Megan", office: "charlottetown", slug: "megan-ferguson",
    handles: "Contract jobs in PEI",
    phone: "902-393-0432", email: "megan@integratedstaffing.ca",
    photo: cdn("e09b703e-98d4-4fcd-81ee-784e873d0f3e/Headshot+-+Megan+Ferguson.jpg"),
  },
  evan: {
    name: "Evan Way", first: "Evan", office: "st-johns", slug: "evan-way",
    handles: "Contract jobs in Newfoundland and Labrador",
    phone: "709-689-3533", email: "evan@integratedstaffing.ca",
    photo: cdn("e87ae312-c01f-4440-b72c-e83ed212cecc/1.png"),
  },
  kayla: {
    name: "Kayla Jamieson", first: "Kayla", office: "halifax", slug: "kayla-jamieson",
    handles: "Permanent jobs, all of Canada",
    phone: "902-499-2125", email: "k.jamieson@integratedstaffing.ca",
    photo: cdn("3be903e7-f0fd-423d-8b33-5562545360b9/integrated_sept2026_0229.jpg"),
  },
  lisa: {
    name: "Lisa Laviolette", first: "Lisa", office: "halifax", slug: "lisa-laviolette",
    handles: "Permanent jobs, all of Canada",
    phone: "902-877-3624", email: "lisa@integratedstaffing.ca",
    photo: cdn("967f478a-b4c1-4236-8703-48d355f1cce2/d247e9aa-54c1-4a72-b108-ab50880696c2.jpg"),
  },
};

// audience: "employer" | "seeker"; service: "contract" | "direct" | "unsure"; office: a key from OFFICES.
// Leave a field out to match anything. The first rule that matches wins. also: a second person to
// name beside the first (permanent jobs have two recruiters).
export const RULES = [
  { audience: "employer", service: "direct", person: "zowie" },   // every permanent search, anywhere in Canada
  { audience: "employer", office: "halifax", person: "meg" },          // contract (or unsure) in Nova Scotia
  { audience: "employer", office: "moncton", person: "kelli" },        // New Brunswick
  { audience: "employer", office: "saint-john", person: "kelli" },
  { audience: "employer", office: "charlottetown", person: "chance" }, // PEI
  { audience: "employer", office: "st-johns", person: "chance" },      // Newfoundland and Labrador, for now (Josiah, December 30, 2026)
  // Job seekers: permanent jobs anywhere, then contract jobs by the office that covers the town,
  // and Nicole for anywhere else (outside Atlantic Canada, or no place given)
  { audience: "seeker", service: "direct", person: "kayla", also: "lisa" },
  { audience: "seeker", office: "halifax", person: "nicole" },
  { audience: "seeker", office: "moncton", person: "carrie" },
  { audience: "seeker", office: "saint-john", person: "carrie" },
  { audience: "seeker", office: "charlottetown", person: "megan" },
  { audience: "seeker", office: "st-johns", person: "evan" },
  { audience: "seeker", person: "nicole" },
  // Anything else (an employer who gives no place) falls through to the Halifax office's main line.
];

// ---- The contact page's message form (ISL) ------------------------------
// Who gets a message, from what it's about and the nearest office picked (Josiah, December 30, 2026):
//   Looking for work    -> the person below for the office's province
//   Hiring (contract or permanent) -> the same people as the request form (RULES above)
//   Anything else       -> null: the sending function's general inbox
// These are only for the contact form. Job pages and the chat keep the job seeker RULES above.
export const LOOKING_FOR_WORK = "Looking for work"; // the form's choice, word for word
export const CONTACT_SEEKER_PEOPLE = {
  NS: { name: "Skylar Hardwick", email: "skylar@integratedstaffing.ca" },
  NB: { name: "Julia Parker", email: "julia@integratedstaffing.ca" },
  PE: { name: "Megan Ferguson", email: "megan@integratedstaffing.ca" },
  NL: { name: "Evan Way", email: "evan@integratedstaffing.ca" },
};
// hiring: "contract", "direct" or "" (not a hiring message). office: the city picked, or "" for none.
export function routeContact({ topic = "", hiring = "", office = "" } = {}) {
  const picked = Object.values(OFFICES).find((o) => o.city === office.replace(/’/g, "'"));
  // No office picked, or outside Atlantic Canada: the head office's person
  if (topic === LOOKING_FOR_WORK) return CONTACT_SEEKER_PEOPLE[picked?.province || "NS"];
  if (!hiring) return null;
  const place = picked ? { province: picked.province, city: picked.city } : /^outside/i.test(office) ? { outside: true } : null;
  return route({ audience: "employer", service: hiring, place }).person;
}

// Who gets a referral of a company that's hiring (Josiah, December 30, 2026)
export const REFERRAL_PERSON = "chance";

// ---- Who looks after what inside ISL ----------------------------------
// For "who's in charge of marketing?" and "who do I talk to about partnerships?".
// Each line: the words people use for a topic, and the team member(s) to show (slugs from the
// team page, src/data/team.js). To change who looks after something, change the slug. A topic
// that isn't listed gets "I'm not sure", with the team page and the Halifax office.
// Special cases handled in code: "clients" routes to the client services person for the province,
// and "jobs" routes to the recruiter for the job seeker's area.
export const DUTIES = [
  { topic: "marketing", words: /\b(marketing|social media|instagram|facebook|linkedin|tiktok|youtube|web ?site|advertising|advertisements?|ads|brand(ing)?|logo|media|press|newsletter|sponsor(s|ship|ships|ing)?|events? (sponsorship|partnership))\b/, people: ["josiah-yule"] },
  { topic: "jobs on ISL's own team", words: /\b(jobs (at|with) (isl|you|your company)|work(ing)? (at|for) (isl|you|integrated)|join(ing)? (your|the isl|isl'?s) team|internal (jobs|positions|hiring|recruitment|roles|openings)|hiring for (isl|your own team|your team))\b/, people: ["shelley-lewis"] },
  { topic: "health and safety", words: /\b(health (and|&) safety|ohs|oh&s|ohsa|safety|whmis|ppe|safety training|safety orientation|incident reports?)\b/, people: ["shelley-lewis"] },
  { topic: "human resources", words: /\b(hr|human resources)\b/, people: ["shelley-lewis"] },
  { topic: "talent and culture", words: /\b(talent (and|&) culture|company culture|employee engagement)\b/, people: ["erika-smeltzer"] },
  { topic: "business development", words: /\b(business development|partnerships?|partner(ing)? with (you|isl)|new business|bd)\b/, people: ["chance-skauge"] },
  { topic: "finance", words: /\b(finance|financial|accounting|accounts (receivable|payable)|the books|bookkeeping)\b/, people: ["michaila-doiron"] },
  { topic: "direct hire", words: /\b(direct hire|permanent (placements?|searches|search|division|team|hires?|hiring|recruitment)|perm (division|team|placements?|side))\b/, people: ["zowie-tucker"] },
  { topic: "after hours", words: /\b(response coordinators?|after[- ]hours( support| line| contact| number)?|outside (office|business) hours|on[- ]call)\b/, people: ["sonja-speight", "nicole-robertson"] },
  { topic: "operations", words: /\b(operations|general manager|day[- ]to[- ]day)\b/, people: ["ross-argante"] },
  { topic: "corporate services", words: /\bcorporate services\b/, people: ["greg-white"] },
  { topic: "the front desk", words: /\b(reception|front desk|office administrator|the office admin)\b/, people: ["amber-antle"] },
  { topic: "clients", words: /\b(new clients?|client (requests?|services|accounts?)|hiring requests?|staffing requests?|contract (staffing|workers|placements?)|temps?)\b/, people: [] },
  { topic: "jobs", words: /\b(a job|jobs|job postings?|applying|applications?|my application|a position|job seekers?|candidates?)\b/, people: [] },
  { topic: "the company", words: /\b(the company|isl|integrated staffing|ceo|president|owners?|own (isl|the company)|the boss|leadership|in charge( here)?|running (the|this) (company|place|show))\b/, people: ["greg-white", "ross-argante"] },
];

// ---- Places ------------------------------------------------------------

// Every province and territory: jobs can be anywhere in Canada
const PROVINCE_NAMES = {
  NS: "Nova Scotia", NB: "New Brunswick", PE: "Prince Edward Island", NL: "Newfoundland and Labrador",
  QC: "Quebec", ON: "Ontario", MB: "Manitoba", SK: "Saskatchewan", AB: "Alberta", BC: "British Columbia",
  YT: "Yukon", NT: "Northwest Territories", NU: "Nunavut",
};
export const provinceName = (code) => PROVINCE_NAMES[code] || code;

// Towns people mention, with their province and (for New Brunswick) the nearer office.
const TOWNS = {
  NS: ["halifax", "dartmouth", "bedford", "sackville", "lower sackville", "burnside", "cole harbour", "timberlea", "fall river", "enfield",
    "hammonds plains", "truro", "bridgewater", "kentville", "windsor", "wolfville", "antigonish", "new glasgow", "stellarton", "pictou",
    "yarmouth", "amherst", "sydney", "glace bay", "digby", "lunenburg", "port hawkesbury", "elmsdale", "goffs", "prospect bay",
    "cape breton", "north sydney", "sydney mines", "new waterford", "baddeck", "inverness", "chester", "liverpool", "shelburne",
    "middleton", "greenwood", "berwick", "annapolis royal", "oxford", "springhill", "tatamagouche", "mahone bay", "hantsport"],
  NB: ["moncton", "dieppe", "riverview", "shediac", "scoudouc", "sackville nb", "miramichi", "bathurst", "edmundston", "campbellton",
    "saint john", "quispamsis", "rothesay", "grand bay-westfield", "sussex", "st. stephen", "fredericton", "oromocto",
    "woodstock", "grand falls", "caraquet", "shippagan", "tracadie", "st. andrews", "hampton", "florenceville", "lower queensbury"],
  PE: ["charlottetown", "stratford", "cornwall", "summerside", "montague", "souris", "kensington", "alberton", "alexandra",
    "slemon park", "o'leary", "tignish", "georgetown", "north rustico", "cavendish", "borden-carleton", "crapaud"],
  NL: ["st. john's", "st johns", "mount pearl", "paradise", "conception bay south", "cbs", "torbay", "portugal cove", "gander",
    "grand falls-windsor", "grand falls - windsor", "corner brook", "clarenville", "carbonear", "bay roberts", "goose bay",
    "happy valley-goose bay", "labrador city", "stephenville", "deer lake", "marystown", "placentia", "bonavista", "twillingate"],
};
// Every town name above, for spelling correction in the scripted assistant ("halifx" -> "halifax").
export const TOWN_NAMES = Object.values(TOWNS).flat();
const SAINT_JOHN_AREA = ["saint john", "quispamsis", "rothesay", "grand bay-westfield", "sussex", "st. stephen", "fredericton", "oromocto"];
const OUTSIDE = /\b(ontario|toronto|ottawa|quebec|québec|montreal|montréal|manitoba|winnipeg|saskatchewan|regina|saskatoon|alberta|calgary|edmonton|british columbia|vancouver|victoria|yukon|nunavut|northwest territories|across canada|anywhere in canada|elsewhere in canada|outside (of )?atlantic|out west)\b/i;

const PROVINCE_RE = [
  ["NS", /\bnova scotia\b|\bn\.?s\.?\b(?!\w)/i],
  ["NB", /\bnew brunswick\b|\bn\.?b\.?\b(?!\w)/i],
  ["PE", /\bprince edward island\b|\bp\.?e\.?i\.?\b|\bpe\b/i],
  ["NL", /\bnewfoundland\b|\blabrador\b|\bn\.?l\.?\b(?!\w)/i],
];

const title = (s) => s.replace(/(^|[\s-])([a-z])/g, (m, p, c) => p + c.toUpperCase()).replace(/\bSt\. John'S\b/, "St. John's");

/**
 * placeFrom("3 labourers in rural nova scotia")
 *   -> { province: "NS", city: "", rural: true, outside: false, label: "rural Nova Scotia" }
 * Returns null when the text names no place.
 */
export function placeFrom(text) {
  const t = " " + String(text || "").toLowerCase().replace(/[’]/g, "'") + " ";
  if (OUTSIDE.test(t)) {
    const m = t.match(OUTSIDE);
    return { province: "", city: "", rural: false, outside: true, label: /elsewhere|across|anywhere|outside/.test(m[0]) ? "elsewhere in Canada" : title(m[0].trim()) };
  }
  let city = "", province = "";
  for (const [code, towns] of Object.entries(TOWNS)) {
    // Longest names first so "lower sackville" beats "sackville"
    const hit = [...towns].sort((a, b) => b.length - a.length).find((name) => new RegExp(`[^a-z]${name.replace(/[.]/g, "\\.")}[^a-z]`).test(t));
    if (hit && hit.length > city.length) { city = hit; province = code; }
  }
  const named = (PROVINCE_RE.find(([, re]) => re.test(t)) || [])[0];
  if (named) province = named;
  if (!city && !province) return null;
  const rural = /\b(rural|outside (of )?(the )?city|small town|countryside|out of town)\b/.test(t);
  const cityLabel = city ? title(city === "st johns" ? "st. john's" : city) : "";
  const label = cityLabel ? cityLabel : (rural ? "rural " : "") + provinceName(province);
  return { province, city: cityLabel, rural, outside: false, label };
}

// Who takes contract (or unsure) requests for work outside Atlantic Canada; permanent goes to Zowie.
export const OUTSIDE_PERSON = "chance";

// Which office covers a place.
export function officeFor(place) {
  if (!place || place.outside) return null;
  const c = String(place.city || "").toLowerCase();
  switch (place.province) {
    case "NS": return OFFICES.halifax;
    case "PE": return OFFICES.charlottetown;
    case "NL": return OFFICES["st-johns"];
    case "NB": return SAINT_JOHN_AREA.includes(c) ? OFFICES["saint-john"] : OFFICES.moncton;
    default: return null;
  }
}

/**
 * route({ audience, service, place })
 *   -> { person, office, unavailable }
 *   person:      an entry from PEOPLE, or null (then use the office's main line)
 *   office:      the office that covers the place (or the person's office)
 *   also:        a second person to name beside the first, or null
 *   unavailable: always null now (kept so older callers still work)
 */
export function route({ audience = "employer", service = "unsure", place = null } = {}) {
  const office = officeFor(place);
  // Contract staffing reaches anywhere in Canada. Work outside Atlantic Canada has no local
  // office, so employers go to OUTSIDE_PERSON (Chance).
  if (audience === "employer" && service !== "direct" && place?.outside) {
    const p = PEOPLE[OUTSIDE_PERSON];
    return { person: p, office: OFFICES[p.office], unavailable: null };
  }
  const rule = RULES.find((r) =>
    (!r.audience || r.audience === audience) &&
    (!r.service || r.service === service) &&
    (!r.office || r.office === office?.key));
  const person = rule?.person ? PEOPLE[rule.person] : null;
  const also = rule?.also ? PEOPLE[rule.also] : null;
  return { person, also, office: office || (person ? OFFICES[person.office] : OFFICES.halifax), unavailable: null };
}

// ---- Accountant Staffing and Administrative Staffing ---------------------
// The two specialist brands share three offices (the same as src/brands/specialist.js) and
// route by office, not by person: the office that covers the province takes the request.
// PEI has no office of its own, so Halifax covers it. Anywhere outside Atlantic Canada goes to
// Halifax, the head office (the website's request form does the same).
export const SPECIALIST_OFFICES = {
  halifax: { key: "halifax", city: "Halifax", province: "NS", phone: "902-491-1301", address: "99 Wyse Road, Suite 1320, Dartmouth" },
  moncton: { key: "moncton", city: "Moncton", province: "NB", phone: "506-800-0074", address: "814 Main St, Suite 200, Moncton" },
  "st-johns": { key: "st-johns", city: "St. John's", province: "NL", phone: "709-800-8818", address: "E115-120 Torbay Rd, St. John's" },
};
const SPECIALIST_PROVINCE = { NS: "halifax", PE: "halifax", NB: "moncton", NL: "st-johns" };
export const specialistOffice = (province) => SPECIALIST_OFFICES[SPECIALIST_PROVINCE[province] || "halifax"];
// The request form names a person instead: the same three recruiters take requests for both brands.
// Lori in Newfoundland and Labrador, Sarah in New Brunswick, and Ellen for Nova Scotia, PEI and the
// rest of Canada. (The chatbot still names the office; it's paused on both brands.)
const asCdn = (p) => `https://images.squarespace-cdn.com/content/v1/69777a61171eae1f3b4946ce/${p}?format=300w`;
export const SPECIALIST_PEOPLE = {
  ellen: { key: "ellen", name: "Ellen Richards", first: "Ellen", office: "halifax", handles: "Nova Scotia, PEI and across Canada",
    phone: "902-593-1400", email: "ellen@accountantstaffing.com", photo: asCdn("3a6e3202-fb5b-4adf-aa6a-4db8a8e1a884/EllenPower.jpg") },
  sarah: { key: "sarah", name: "Sarah Morin", first: "Sarah", office: "moncton", handles: "New Brunswick",
    phone: "782-446-8500", email: "sarah@accountantstaffing.com", photo: asCdn("8f43141b-44b6-4d95-bda6-8df93f70fb86/integrated_sept2026_0043.jpg") },
  lori: { key: "lori", name: "Lori Loveless", first: "Lori", office: "st-johns", handles: "Newfoundland and Labrador",
    phone: "709-685-1633", email: "lori@accountantstaffing.com", photo: asCdn("72f811e1-59f0-4403-90e5-cf785d1bc740/lori-loveless-accountant-staffing-st.johns-newfoundland_0.jpg") },
};
const SPECIALIST_PROVINCE_PERSON = { NB: "sarah", NL: "lori" };
export const specialistRecruiter = (province) => SPECIALIST_PEOPLE[SPECIALIST_PROVINCE_PERSON[province] || "ellen"];

export function routeSpecialist({ place = null } = {}) {
  return { person: null, office: specialistOffice(place && !place.outside ? place.province : ""), unavailable: null };
}

// What the chat window shows as a contact card.
export function toContact({ person, office }, action) {
  return {
    name: person?.name || `${office.city} office`,
    first: person?.first || "",
    handles: person ? person.handles : `${office.address}`,
    phone: person?.phone || office?.phone || "",
    email: person?.email || "",
    photo: person?.photo || "",
    office: office?.city || "",
    officeKey: office?.key || "",
    action: action || null, // { label, href } for the main button
  };
}
