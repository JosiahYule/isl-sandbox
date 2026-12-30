// =====================================================================
// isl-contact: sends ISL's contact page form to the right person. routeContact (_shared/routing.js) picks them:
//   looking for work -> Skylar (NS), Julia (NB), Megan (PEI) or Evan (NL); hiring -> the same people as the
//   request form; anything else -> the general inbox (CONTACT_INBOX, default info@integratedstaffing.ca).
// Secrets: RESEND_API_KEY, REQUEST_FROM (the same as isl-request). How it sends: _shared/message-form.js
// Deploy: repo > Actions > "Deploy the forms"
// =====================================================================
import { routeContact } from "../_shared/routing.js";
import { pagePath } from "../_shared/lead-context.js";
import { messageForm, contactMessage, clean } from "../_shared/message-form.js";

const env = (k: string) => Deno.env.get(k);
Deno.serve(messageForm({
  name: "isl-contact", env, origins: ["https://www.integratedstaffing.ca", "https://integratedstaffing.ca"],
  compose: (body: any) => {
    const m: any = contactMessage(body);
    if (m.error) return m;
    const hiring = ["contract", "direct"].includes(clean(body.hiring, 20)) ? clean(body.hiring, 20) : "";
    const person = routeContact({ topic: m.f.topic, hiring, office: m.f.office });
    return { ...m, from: env("REQUEST_FROM"), to: person?.email || (env("CONTACT_INBOX") ?? "info@integratedstaffing.ca"),
      heading: "New message from the website",
      rows: [...m.rows, ["Sent to", person?.name || "General inbox"], ["Sent from", pagePath(body.page) || "/contact/"]] };
  },
}));
