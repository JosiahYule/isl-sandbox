// The top of a job's pay as an hourly figure, for the pay filter on Find work (Dec 18, 2026).
// "$20 to $24/hour" -> 24; "$55,000 to $65,000/year" -> 31.25 (a year counted as 2,080 hours).
// The top of the range, so a filter for "$22+ an hour" keeps a job that pays up to $24. Pay in any other
// form, or none, gives null: those jobs only show when no pay filter is set.
export function payHourly(pay) {
  const m = String(pay || '').match(/^\$([\d,.]+)(?: to \$([\d,.]+))?\/(hour|year)$/);
  if (!m) return null;
  const top = Number((m[2] || m[1]).replace(/,/g, ''));
  if (!top) return null;
  const hourly = m[3] === 'year' ? top / 2080 : top;
  return hourly >= 10 && hourly <= 500 ? Math.round(hourly * 100) / 100 : null; // a typo in the feed stays out
}

// The steps the filter offers: those that leave at least one job (none at all when too few jobs show pay)
export const PAY_STEPS = [20, 25, 30, 40];
export function payOptions(jobs, minJobsWithPay = 5) {
  const hours = jobs.map((j) => payHourly(j.pay)).filter((h) => h != null);
  if (hours.length < minJobsWithPay) return [];
  return PAY_STEPS.map((min) => ({ min, n: hours.filter((h) => h >= min).length })).filter((o) => o.n > 0);
}
