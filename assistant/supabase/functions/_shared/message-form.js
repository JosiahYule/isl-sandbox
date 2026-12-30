// =====================================================================
// message-form.js: what every plain website form's sending function does. Each function
// (isl-contact, isl-referral, specialist-contact) only says who gets the email and what's in it.
//   1. Refuse other websites, oversized or malformed messages, bots and floods (guard.js).
//   2. Ask `compose` for the email: { from, to, subject, message, rows, replyTo } or { error, missing }.
//   3. Send it with Resend. Reply goes straight back to the sender. (test-send.js: safe tests.)
//
// Secrets: RESEND_API_KEY, and the sender each function names. Optional: ALLOWED_ORIGINS.
// =====================================================================
import { isLeadId } from './lead-context.js';
import { readJson, BodyError } from './http.js';
import { createGuard, guardEnv } from './guard.js';
import { delivery } from './test-send.js';

export const SANDBOX = 'https://josiahyule.github.io';
export const clean = (v, max = 200) => (typeof v === 'string' ? v : '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
// A longer message keeps its line breaks
export const cleanMessage = (v) => (typeof v === 'string' ? v : '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, 4000);
export const isEmail = (v) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function messageForm({ name, origins, env, compose }) {
  const key = env('RESEND_API_KEY') ?? '';
  const allowed = (env('ALLOWED_ORIGINS') ?? [...origins, SANDBOX].join(',')).split(',').map((s) => s.trim());
  // 5 messages per visitor in 10 minutes, and 200 a day for everyone combined
  const guard = createGuard({ name, visitor: [5, 600], everyone: [200, 86400], env: guardEnv(env) });
  return async (req) => {
    const origin = req.headers.get('origin');
    const headers = {
      'Access-Control-Allow-Origin': origin && allowed.includes(origin) ? origin : allowed[0],
      'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'content-type, accept', Vary: 'Origin',
      'Content-Type': 'application/json', 'Cache-Control': 'no-store',
    };
    const answer = (status, body) => new Response(JSON.stringify(body), { status, headers });
    if (origin && !allowed.includes(origin)) return answer(403, { ok: false, error: 'origin' });
    if (req.method === 'OPTIONS') return new Response(null, { headers });
    if (req.method !== 'POST') return answer(405, { ok: false, error: 'method' });
    let body;
    try { body = await readJson(req, 16384); } catch (e) { return e instanceof BodyError ? answer(e.status, { ok: false, error: e.message }) : answer(400, { ok: false, error: 'json' }); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return answer(400, { ok: false, error: 'json' });
    // Bots fill every field, including the hidden "website" one people never see
    if (clean(body.website, 10)) return answer(200, { ok: true, accepted: false });
    const limit = await guard(req);
    if (limit) return answer(limit === 'rate' ? 429 : 503, { ok: false, error: limit });

    const mail = compose(body, origin);
    if (mail.error) return answer(400, { ok: false, ...mail });
    if (!key || !mail.from || !mail.to) return answer(500, { ok: false, error: 'not_configured' });
    const leadId = isLeadId(body.lead_id) ? String(body.lead_id) : 'lead_' + crypto.randomUUID();
    const rows = [...mail.rows, ['Reference', leadId]];
    const html = `<p><strong>${esc(mail.heading)}</strong></p>
${mail.message ? `<p style="white-space:pre-wrap">${esc(mail.message)}</p>` : ''}
<table cellpadding="4" style="border-collapse:collapse;font-size:14px">${rows.map(([k, v]) => `<tr><td style="color:#666">${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</table>
<p style="color:#666;font-size:13px">Reply to this email to answer ${esc(mail.replyName)} directly.</p>`;
    const text = `${mail.heading}\n\n${mail.message ? mail.message + '\n\n' : ''}${rows.map(([k, v]) => `${k}: ${v}`).join('\n')}`;
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        signal: AbortSignal.timeout(10000),
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'Idempotency-Key': `${name}/${leadId}` },
        body: JSON.stringify({ from: mail.from, reply_to: mail.replyTo, ...delivery(mail.replyTo, mail.to, [], mail.subject), html, text }),
      });
      const receipt = res.ok ? await res.json().catch(() => null) : null;
      if (typeof receipt?.id !== 'string' || !receipt.id) return answer(502, { ok: false, error: 'send' });
    } catch { return answer(502, { ok: false, error: 'send' }); }
    return answer(200, { ok: true, accepted: true, lead_id: leadId });
  };
}

// The contact page's form, the same on all three sites: its answers, checked and laid out for the email
export function contactMessage(body) {
  const f = Object.fromEntries(['first_name', 'last_name', 'email', 'phone', 'company', 'topic', 'office'].map((k) => [k, clean(body[k])]));
  const message = cleanMessage(body.message);
  const missing = ['first_name', 'last_name', 'email', 'topic'].filter((k) => !f[k]);
  if (!message) missing.push('message');
  if (missing.length || !isEmail(f.email)) return { error: 'invalid', missing };
  const name = `${f.first_name} ${f.last_name}`;
  return {
    f, message, replyTo: f.email, replyName: name,
    subject: `Website message: ${f.topic}${f.office ? `, ${f.office}` : ''}`,
    rows: [['About', f.topic], ['Nearest office', f.office || 'No preference'], ['Name', name], ['Email', f.email],
      ['Phone', f.phone || 'Not given'], ['Company', f.company || 'Not given']],
  };
}
