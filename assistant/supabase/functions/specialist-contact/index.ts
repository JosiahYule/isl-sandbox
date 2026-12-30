// =====================================================================
// specialist-contact: sends Accountant Staffing's and Administrative Staffing's contact page form to the same
// people as their request forms (Josiah, December 30, 2026), by the nearest office picked:
//   Moncton -> Sarah Morin, St. John's -> Lori Loveless, Halifax, anywhere else or none -> Ellen Richards.
// Secrets: RESEND_API_KEY, REQUEST_FROM_AS, REQUEST_FROM_ADS (as specialist-request). How it sends: _shared/message-form.js
// Deploy: repo > Actions > "Deploy the forms"
// =====================================================================
import { specialistRecruiter } from "../_shared/routing.js";
import { pagePath } from "../_shared/lead-context.js";
import { messageForm, contactMessage, clean, SANDBOX } from "../_shared/message-form.js";

const env = (k: string) => Deno.env.get(k);
const SITES: Record<string, string> = {
  "https://www.accountantstaffing.ca": "as", "https://accountantstaffing.ca": "as",
  "https://www.administrativestaffing.ca": "ads", "https://administrativestaffing.ca": "ads",
};
const BRANDS: Record<string, { name: string; from: string }> = {
  as: { name: "Accountant Staffing", from: "REQUEST_FROM_AS" }, ads: { name: "Administrative Staffing", from: "REQUEST_FROM_ADS" },
};
const OFFICE_PROVINCE: Record<string, string> = { Halifax: "NS", Moncton: "NB", "St. John's": "NL" };
Deno.serve(messageForm({
  name: "specialist-contact", env, origins: Object.keys(SITES),
  compose: (body: any, origin: string | null) => {
    // The brand: from the live site, or (sandbox only) from the page
    const brand = BRANDS[(origin && SITES[origin]) || (!origin || origin === SANDBOX ? clean(body.brand, 5) : "")];
    if (!brand) return { error: "brand" };
    const m: any = contactMessage(body);
    if (m.error) return m;
    const person = specialistRecruiter(OFFICE_PROVINCE[m.f.office.replace(/\u2019/g, "'")] ?? "");
    return { ...m, from: env(brand.from), to: person.email, subject: `${brand.name}: ${m.subject}`,
      heading: `New message from the ${brand.name} website`,
      rows: [...m.rows, ["Sent to", person.name], ["Sent from", pagePath(body.page) || "/contact/"]] };
  },
}));
