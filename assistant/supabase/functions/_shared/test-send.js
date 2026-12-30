// TESTING THE FORMS WITHOUT EMAILING A RECRUITER: a form filled in with one of these addresses as the
// sender goes back to that address only, with "[TEST]" in the subject. The email's "Routed to" / "Sent to"
// line still says who a real one would have reached. Safe to leave in: anyone else using the address
// could only email its owner.
export const TEST_SENDERS = ['josiah@integratedstaffing.ca'];
export function delivery(sender, to, cc, subject) {
  const email = String(sender || '').trim().toLowerCase();
  if (TEST_SENDERS.includes(email)) return { to: [email], cc: [], subject: `[TEST] ${subject}` };
  return { to: [to], cc: cc.filter((a) => a !== to), subject };
}
