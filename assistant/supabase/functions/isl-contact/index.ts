// =====================================================================
// isl-contact: sends the contact page's "Send us a message" form (ISL) to the right person.
//
// What happens when someone presses Send message on /contact/:
//   1. The page posts the form here as JSON.
//   2. We check it (required fields, a real-looking email, not a bot).
//   3. routeContact (_shared/routing.js) picks the person from the topic and the nearest office:
//      looking for work -> Skylar (NS), Julia (NB), Megan (PEI) or Evan (NL); hiring -> the same people
//      as the request form; anything else -> the general inbox (CONTACT_INBOX).
//   4. Resend emails it to them, with Reply-To set to the sender, so replying goes straight back.
//
// Secrets (Supabase > Edge Functions > Secrets, never in this file):
//   RESEND_API_KEY, REQUEST_FROM   the same ones isl-request uses
// Optional:
//   CONTACT_INBOX     who gets everything else (default info@integratedstaffing.ca)
//   ALLOWED_ORIGINS   comma-separated sites allowed to post here
//   CLIENT_IP_HEADER, LOG_IP_HEADERS   see _shared/guard.js
//
// Deploy: repo > Actions > "Deploy the forms" (.github/workflows/forms-deploy.yml)
// =====================================================================

import { routeContact } from "../_shared/routing.js";
import { isLeadId, pagePath } from "../_shared/lead-context.js";
import { readJson, BodyError } from "../_shared/http.js";
import { createGuard, guardEnv } from "../_shared/guard.js";
import { delivery } from "../_shared/test-send.js";

const RESEND_KEY = Deno.env.get("RESEND_API_KEY") ?? "";
const FROM = Deno.env.get("REQUEST_FROM") ?? "";
const INBOX = Deno.env.get("CONTACT_INBOX") ?? "info@integratedstaffing.ca";
const ALLOWED = (Deno.env.get("ALLOWED_ORIGINS") ??
  "https://www.integratedstaffing.ca,https://integratedstaffing.ca,https://josiahyule.github.io").split(",").map((s) => s.trim());

// 5 messages per visitor in 10 minutes, and 200 a day for everyone combined (_shared/guard.js)
const guard = createGuard({ name: "isl-contact", visitor: [5, 600], everyone: [200, 86400], env: guardEnv((k) => Deno.env.get(k)) });

const clean = (v: unknown, max = 200) => (typeof v === "string" ? v : "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);
// The message keeps its line breaks
const cleanMessage = (v: unknown) => (typeof v === "string" ? v : "").replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, " ").trim().slice(0, 4000);
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  const headers = {
    "Access-Control-Allow-Origin": origin && ALLOWED.includes(origin) ? origin : ALLOWED[0],
    "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "content-type, accept", "Vary": "Origin",
    "Content-Type": "application/json", "Cache-Control": "no-store",
  };
  const answer = (status: number, body: Record<string, unknown>) => new Response(JSON.stringify(body), { status, headers });
  if (origin && !ALLOWED.includes(origin)) return answer(403, { ok: false, error: "origin" });
  if (req.method === "OPTIONS") return new Response(null, { headers });
  if (req.method !== "POST") return answer(405, { ok: false, error: "method" });

  let body: Record<string, unknown>;
  try { body = await readJson(req, 16384); } catch (e) { return e instanceof BodyError ? answer(e.status, { ok: false, error: e.message }) : answer(400, { ok: false, error: "json" }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return answer(400, { ok: false, error: "json" });
  // Bots fill every field, including the hidden "website" one people never see
  if (clean(body.website, 10)) return answer(200, { ok: true, accepted: false });
  const limit = await guard(req);
  if (limit) return answer(limit === "rate" ? 429 : 503, { ok: false, error: limit });

  const f = {
    first_name: clean(body.first_name), last_name: clean(body.last_name), email: clean(body.email),
    phone: clean(body.phone), company: clean(body.company), topic: clean(body.topic), office: clean(body.office),
    message: cleanMessage(body.message),
  };
  const missing = ["first_name", "last_name", "email", "topic", "message"].filter((k) => !f[k as keyof typeof f]);
  if (missing.length || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email)) return answer(400, { ok: false, error: "invalid", missing });

  const hiring = ["contract", "direct"].includes(clean(body.hiring, 20)) ? clean(body.hiring, 20) : "";
  const person = routeContact({ topic: f.topic, hiring, office: f.office });
  const to = person?.email || INBOX;
  const name = `${f.first_name} ${f.last_name}`;
  const leadId = isLeadId(body.lead_id) ? String(body.lead_id) : "lead_" + crypto.randomUUID();

  const rows: [string, string][] = [
    ["About", f.topic], ["Nearest office", f.office || "No preference"],
    ["Name", name], ["Email", f.email], ["Phone", f.phone || "Not given"], ["Company", f.company || "Not given"],
    ["Sent to", person?.name || "General inbox"], ["Sent from", pagePath(body.page) || "/contact/"], ["Reference", leadId],
  ];
  const html = `<p><strong>New message from the website</strong></p>
<p style="white-space:pre-wrap">${esc(f.message)}</p>
<table cellpadding="4" style="border-collapse:collapse;font-size:14px">${rows.map(([k, v]) => `<tr><td style="color:#666">${k}</td><td>${esc(v)}</td></tr>`).join("")}</table>
<p style="color:#666;font-size:13px">Reply to this email to answer ${esc(name)} directly.</p>`;
  const text = `New message from the website\n\n${f.message}\n\n${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}`;

  if (!RESEND_KEY || !FROM) return answer(500, { ok: false, error: "not_configured" });
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      signal: AbortSignal.timeout(10000),
      headers: { Authorization: `Bearer ${RESEND_KEY}`, "Content-Type": "application/json", "Idempotency-Key": "isl-contact/" + leadId },
      body: JSON.stringify({ from: FROM, reply_to: f.email, ...delivery(f.email, to, [], `Website message: ${f.topic}${f.office ? `, ${f.office}` : ""}`), html, text }),
    });
    const receipt = res.ok ? await res.json().catch(() => null) : null;
    if (typeof receipt?.id !== "string" || !receipt.id) return answer(502, { ok: false, error: "send" });
  } catch { return answer(502, { ok: false, error: "send" }); }
  return answer(200, { ok: true, accepted: true, lead_id: leadId });
});
