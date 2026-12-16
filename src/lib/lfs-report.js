// A short description of the largest absolute annual employment changes.
// Rows use people, rather than the thousands used in the source tables.
export function industryTakeaway(rows, province, since) {
  const comparable = rows.filter((r) => Number.isFinite(r.y));
  const intro = `Since ${since}`;
  if (!comparable.length) return `Annual industry comparisons are not available for ${province}.`;
  const high = Math.max(...comparable.map((r) => r.y));
  const low = Math.min(...comparable.map((r) => r.y));
  if (high === 0 && low === 0) return `${intro}, employment was unchanged across the reported industries in ${province}.`;
  const describe = (value, gain) => {
    const tied = comparable.filter((r) => r.y === value);
    const amount = `${gain ? '+' : '−'}${Math.abs(value).toLocaleString('en-CA')}`;
    if (tied.length > 1) return `${tied.length} industries shared the largest ${gain ? 'gain' : 'decline'} (${amount} people each)`;
    const name = tied[0].name.replace(/^./, (c) => c.toLowerCase());
    return `${name} ${gain ? 'gained' : 'lost'} the most workers (${amount})`;
  };
  const parts = [];
  if (high > 0) parts.push(describe(high, true));
  if (low < 0) parts.push(describe(low, false));
  if (high <= 0) parts.push('no industry recorded a gain');
  if (low >= 0) parts.push('no industry recorded a decline');
  return `In ${province} since ${since}, ${parts.join('; ')}.`;
}

// HIRING CONDITIONS: is a province's labour market tighter or looser than it has been lately?
// The unemployment rate this month against its own average over the previous 24 months (fewer
// months if the survey history is shorter). Within 0.3 points of that average is "about usual":
// the survey's month-to-month noise in a small province is about that size.
// series: [{ month: '2026-11', value: 5.9 }, ...]; month: the latest month.
export function hiringCondition(series, month, band = 0.3) {
  const s = (series ?? []).filter((p) => p.value != null).sort((a, b) => a.month.localeCompare(b.month));
  const now = s.find((p) => p.month === month)?.value;
  const before = s.filter((p) => p.month < month).slice(-24).map((p) => p.value);
  if (now == null || before.length < 6) return null;
  const avg = before.reduce((a, b) => a + b, 0) / before.length;
  const diff = now - avg;
  const all = [...before, now];
  return {
    now, avg, diff, months: before.length,
    lo: Math.min(...all), hi: Math.max(...all),
    verdict: diff <= -band ? 'tighter' : diff >= band ? 'looser' : 'usual',
  };
}
