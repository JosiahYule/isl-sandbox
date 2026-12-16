// THE QUESTIONS THE PAGES ANSWER (Contract staffing and Direct hire), in one place.
// The pages show q and a (src/components/AskList.astro); with the chat on, a question opens the chat
// with that answer in it. The chat's instructions (assistant.js) carry the same list plus `more`:
// what to say when the visitor follows up, so it can expand on the page's answer without inventing.
// `more` is never shown on the page. Change an answer here and both the page and the chat follow
// (the chat after the next "Deploy the chat" run).

export const CONTRACT_FAQS = [
  { q: "How quickly can you supply workers?",
    a: "Often within hours for general roles. Skilled or specialized roles take longer, and we’ll give you a timeline when you call.",
    more: "General roles are often filled within hours. Skilled and specialized roles take longer; the recruiter for their area gives a timeline once they know the role (find_contact, employer, with their place)." },
  { q: "What does the hourly rate include?",
    a: "Their wages, CPP, EI, vacation and holiday pay, workers’ compensation, recruiting, screening, payroll and ongoing support. Anything specialized is agreed in advance.",
    more: "The rate itself depends on the role, the wage and where the work is, so it's quoted by the recruiter for their area (find_contact). To see what a wage costs when they hire directly, use true_cost_of_employee or link the True cost calculator." },
  { q: "Who employs the workers?",
    a: "We do. They stay on our payroll, and we handle the remittances and employment paperwork while they work for you.",
    more: "ISL is the employer: the workers are on its payroll, and it handles the remittances (CPP, EI and tax), workers’ compensation and employment paperwork. For anything more specific, offer the recruiter for their area (find_contact)." },
  { q: "Can I hire a contract worker permanently?",
    a: "Yes. Once the agreed requirements are met, there’s no buyout fee.",
    more: "The requirements are set in each client's agreement, so the recruiter for their area confirms what applies to them (find_contact). Don't state a number of hours or weeks." },
  { q: "What if someone isn’t the right fit?",
    a: "Tell us. We’ll sort out the concern or send a replacement.",
    more: "They tell their recruiter or office, who deals with it and sends a replacement when needed (find_contact with their place)." },
  { q: "Is there support outside office hours?",
    a: "Yes. Our Response Coordinators work evenings and weekends, for clients and workers.",
    more: "The Response Coordinators are Sonja Speight and Nicole Robertson. To put the visitor in touch, call find_team_member with topic \"after hours\", which shows their card. Offices are open 8:30 to 4:30, Monday to Friday." },
  { q: "Is there a minimum assignment length?",
    a: "No set minimum: anything from a single shift to a long-term partnership. Any minimum billing is agreed before work starts.",
    more: "Any minimum billing is agreed with the recruiter for their area before work starts (find_contact)." },
];

export const DIRECT_FAQS = [
  { q: "What roles do you recruit for?",
    a: "Professional, technical, skilled trades, management and leadership roles, from specialists to senior leaders.",
    more: "The Direct hire page lists the fields: engineering and technical; construction and industrial; management and leadership; manufacturing and production; supply chain and logistics; skilled trades and maintenance; sales and business development; human resources and safety; customer service and contact centres. For a specific role, offer the direct hire team (find_contact, service direct)." },
  { q: "Can you reach people who aren’t looking?",
    a: "Yes. Beyond job ads, our recruiters use their networks and reach out directly to people who aren’t searching.",
    more: "The recruiters approach people already working in similar roles, alongside ISL's candidate network of over 150,000 people." },
  { q: "How much does a search cost?",
    a: "A percentage of the hire’s annual salary, on a one-invoice retainer. The terms are agreed with you before the search begins.",
    more: "The percentage isn't published: it depends on the role and the search, so the direct hire team quotes it (find_contact, service direct). Don't give a figure." },
  { q: "How long does a search take?",
    a: "It depends on the role and the market. Our searches average 47 days from brief to hire.",
    more: "Senior or very specialized roles can take longer; roles with a strong local talent pool can be quicker. The direct hire team sets a timeline at the start." },
  { q: "What if the hire doesn’t work out?",
    a: "Every permanent hire comes with a replacement guarantee. Its terms are agreed before the search starts.",
    more: "The guarantee's length and conditions are set per search, so the direct hire team confirms them (find_contact, service direct). Don't state a period. Of every 100 people ISL places permanently, 92 stay." },
  { q: "Can you run a confidential search?",
    a: "Yes. We can replace someone, or fill a sensitive role, discreetly.",
    more: "How the search is kept discreet is agreed with the direct hire team before it starts (find_contact, service direct)." },
  { q: "Do you recruit outside Atlantic Canada?",
    a: "Yes. Our direct hire team recruits anywhere in Canada.",
    more: "Permanent searches run anywhere in Canada. Contract staffing is across Atlantic Canada." },
];

// For the chat's instructions: every question, the page's answer, and what to add when asked more
export const FAQ_PROMPT = [
  ["Contract staffing page", CONTRACT_FAQS],
  ["Direct hire page", DIRECT_FAQS],
].map(([page, items]) => `${page}:\n${items.map((f) => `- "${f.q}" Page answer: ${f.a} If they ask more: ${f.more}`).join("\n")}`).join("\n\n");
