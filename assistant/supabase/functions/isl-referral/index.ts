// =====================================================================
// isl-referral: sends ISL's "Know a company that's hiring?" form to REFERRAL_PERSON (_shared/routing.js),
// Chance Skauge (Josiah, December 30, 2026). Replying answers the person who made the referral.
// Secrets: RESEND_API_KEY, REQUEST_FROM (the same as isl-request). How it sends: _shared/message-form.js
// Deploy: repo > Actions > "Deploy the forms"
// =====================================================================
import { PEOPLE, REFERRAL_PERSON } from "../_shared/routing.js";
import { pagePath } from "../_shared/lead-context.js";
import { messageForm, clean, cleanMessage, isEmail } from "../_shared/message-form.js";

const env = (k: string) => Deno.env.get(k);
const FIELDS = ["your_first_name", "your_last_name", "your_email", "company", "contact_first_name", "contact_last_name", "contact_email"];
Deno.serve(messageForm({
  name: "isl-referral", env, origins: ["https://www.integratedstaffing.ca", "https://integratedstaffing.ca"],
  compose: (body: any) => {
    const f: Record<string, string> = Object.fromEntries(FIELDS.map((k) => [k, clean(body[k])]));
    const missing = FIELDS.filter((k) => !f[k]);
    if (missing.length || !isEmail(f.your_email) || !isEmail(f.contact_email)) return { error: "invalid", missing };
    const from = `${f.your_first_name} ${f.your_last_name}`;
    const person = (PEOPLE as any)[REFERRAL_PERSON];
    return {
      from: env("REQUEST_FROM"), to: person.email, replyTo: f.your_email, replyName: from,
      heading: "New referral from the website", subject: `Referral: ${f.company}`, message: cleanMessage(body.additional_information),
      rows: [["Company", f.company], ["Contact", `${f.contact_first_name} ${f.contact_last_name}`], ["Contact's email", f.contact_email],
        ["Contact's phone", clean(body.contact_phone) || "Not given"], ["Type of work", clean(body.type_of_work) || "Not given"],
        ["Referred by", from], ["Their email", f.your_email], ["Sent to", person.name], ["Sent from", pagePath(body.page) || "/referrals/"]],
    };
  },
}));
