// TRUE COST OF AN EMPLOYEE: the arithmetic behind /learn/tools/true-cost-of-an-employee/.
// Plain functions with no page code, so the tool, its preview card and the test all use the same maths.
//
// The question it answers: you pay someone $X an hour. What does each hour they actually
// work cost you, once the costs every employer in Atlantic Canada must pay are added?
//
// Costs included (all required by law; nothing optional like benefits):
//   - overtime            hours past the province's weekly threshold, at its overtime rate:
//                         NS and PEI 1.5x the wage after 48 hours; NB after 44 and NL after 40,
//                         at 1.5x the minimum wage (so above that, an hour costs the wage itself)
//   - vacation pay        4% of wages (two weeks off, paid), 6% and three weeks with long service
//   - paid holidays       the province's paid public holidays, paid but not worked
//   - CPP                 employer share, between the basic exemption and the yearly ceiling,
//                         plus CPP2 between the first and second ceilings
//   - EI                  employer premium (1.4 x the employee rate), up to the yearly ceiling
//   - workers' comp       the province's average assessment rate, up to its yearly ceiling
//
// Every rate lives in RATES below, with where it came from. Update them each January.

export const RATES = {
  year: 2026,
  // Canada Revenue Agency, 2026 (advisor.ca, "CRA announces CPP maximum pensionable earnings for 2026")
  cpp: { rate: 0.0595, exemption: 3500, ympe: 74600, cpp2Rate: 0.04, yampe: 85000 },
  // Canada Employment Insurance Commission, 2026: employee $1.63 per $100, employer 1.4x, ceiling $68,900
  ei: { employeeRate: 0.0163, employerFactor: 1.4, max: 68900 },
  vacationPay: 0.04, // every Atlantic province starts at 4%, rising to 6% with service (vac below)
  vacationWeeks: 2,
  // Province: paid public holidays (provincial employment standards) and workers' comp
  // average assessment rate per $100 of payroll and maximum assessable earnings (AWCBC, 2026, provisional).
  // ot: weekly overtime threshold, and whether overtime is 1.5x the wage or 1.5x the minimum wage.
  // vac: years of service at which vacation pay reaches 6% and vacation time three weeks.
  // minWage: the general minimum wage (keep in step with src/lib/minwage.js; a test checks they match).
  provinces: {
    NS: { name: 'Nova Scotia', holidays: 6, wcb: 2.65, wcbMax: 79900, ot: { after: 48, basis: 'wage' }, vac: { pay6: 7, weeks3: 8 }, minWage: 17.0 },
    NB: { name: 'New Brunswick', holidays: 8, wcb: 1.10, wcbMax: 85800, ot: { after: 44, basis: 'min' }, vac: { pay6: 8, weeks3: 8 }, minWage: 15.9 },
    PE: { name: 'Prince Edward Island', holidays: 8, wcb: 1.25, wcbMax: 89300, ot: { after: 48, basis: 'wage' }, vac: { pay6: 8, weeks3: 8 }, minWage: 17.3 },
    NL: { name: 'Newfoundland and Labrador', holidays: 6, wcb: 1.73, wcbMax: 80935, ot: { after: 40, basis: 'min' }, vac: { pay6: 15, weeks3: 15 }, minWage: 16.35 },
  },
};

export const SOURCES = [
  ['CPP rates and ceilings, 2026', 'https://www.advisor.ca/tax/tax-news/cra-announces-cpp-maximum-pensionable-earnings-for-2026'],
  ['EI premium rate, 2026', 'https://www.canada.ca/en/employment-social-development/news/2025/09/canada-employment-insurance-commission-sets-the-2026-employment-insurance-premium-rate.html'],
  ['Average workers’ comp rates, 2026', 'https://awcbc.org/data-and-statistics/assessments-and-premiums/provisional-average-assessment-rates'],
  ['Workers’ comp earnings ceilings, 2026', 'https://awcbc.org/data-and-statistics/assessments-and-premiums/maximum-assessable-insurable-earnings'],
  ['New Brunswick paid holidays and vacation pay', 'https://www.gnb.ca/en/topic/jobs-workplaces/labour-market-workforce/employment-standards/holiday-vacation.html'],
  ['Nova Scotia overtime', 'https://novascotia.ca/lae/employmentrights/overtime.asp'],
  ['Overtime and minimum wage by province (CFIB)', 'https://www.cfib-fcei.ca/en/tools-resources/minimum-wage-rates-overtime-rules-canada'],
  ['Nova Scotia vacation time and pay', 'https://novascotia.ca/lae/employmentrights/vacationleavepay.asp'],
];

/**
 * trueCost({ wage: 20, hours: 40, province: 'NS', wcb: 2.65, years: 0 })
 *   -> { perHour, wage, uplift, worked, total, lines: [{ key, label, year, hour }], overtime, vacation, belowMin }
 * wage: hourly pay. hours: scheduled hours a week. wcb: optional, per $100 (defaults to the
 * province's average; an employer's own rate depends on their industry). years: years of service,
 * which sets vacation pay (4% or 6%) and vacation time (two weeks or three).
 */
export function trueCost({ wage, hours = 40, province = 'NS', wcb, years = 0 } = {}) {
  const p = RATES.provinces[province] || RATES.provinces.NS;
  const wcbRate = (Number.isFinite(wcb) ? wcb : p.wcb) / 100;
  const daily = hours / 5;
  const yrs = Math.max(0, Number(years) || 0);
  const vacRate = yrs >= p.vac.pay6 ? 0.06 : RATES.vacationPay;
  const vacWeeks = yrs >= p.vac.weeks3 ? 3 : RATES.vacationWeeks;

  // Hours: the whole year is scheduled; vacation weeks and paid holidays are paid but not worked
  const scheduled = 52 * hours;
  const vacationHours = vacWeeks * hours;
  const holidayHours = p.holidays * daily;
  const worked = scheduled - vacationHours - holidayHours;

  // Overtime: the hours past the threshold in each working week. A week with a paid holiday has
  // one day fewer worked, so it runs past the threshold by less (or not at all).
  const weeks = 52 - vacWeeks;
  const over = (h) => Math.max(0, h - p.ot.after);
  const otHours = (weeks - p.holidays) * over(hours) + p.holidays * over(hours - daily);
  // NS and PEI: 1.5x the wage. NB and NL: at least 1.5x the minimum wage, which only adds a
  // premium while the wage is below that rate
  const otRate = p.ot.basis === 'wage' ? wage * 1.5 : Math.max(wage, p.minWage * 1.5);
  const otPremium = (otRate - wage) * otHours;

  // Pay: every scheduled hour except vacation weeks is paid as wages (holidays included), plus the
  // overtime premium; vacation pay (4% or 6% of those wages) covers the weeks off.
  const workedPay = wage * worked;
  const holidayPay = wage * holidayHours;
  const wages = workedPay + holidayPay + otPremium;
  const vacation = wages * vacRate;
  const gross = wages + vacation;

  const { cpp: c, ei: e } = RATES;
  const cpp = Math.max(0, Math.min(gross, c.ympe) - c.exemption) * c.rate
    + Math.max(0, Math.min(gross, c.yampe) - c.ympe) * c.cpp2Rate;
  const ei = Math.min(gross, e.max) * e.employeeRate * e.employerFactor;
  const comp = Math.min(gross, p.wcbMax) * wcbRate;

  const total = gross + cpp + ei + comp;
  const per = (v) => v / worked;
  const lines = [
    { key: 'wage', label: 'Wages for hours worked', year: workedPay },
    { key: 'overtime', label: 'Overtime premium', year: otPremium },
    { key: 'holidays', label: `${p.holidays} paid holidays`, year: holidayPay },
    { key: 'vacation', label: `Vacation pay (${Math.round(vacRate * 100)}%)`, year: vacation },
    { key: 'cpp', label: 'CPP, employer share', year: cpp },
    { key: 'ei', label: 'EI, employer premium', year: ei },
    { key: 'wcb', label: 'Workers’ comp', year: comp },
  ].map((l) => ({ ...l, hour: per(l.year) }));

  return {
    perHour: per(total), wage, uplift: per(total) / wage - 1, worked, total, gross, lines, province: p,
    overtime: { hours: otHours, perWeek: over(hours), after: p.ot.after, basis: p.ot.basis, rate: otRate },
    vacation: { rate: vacRate, weeks: vacWeeks, hours: vacationHours },
    holidayHours,
    belowMin: wage < p.minWage,
  };
}

export const money = (n, cents = true) =>
  '$' + n.toLocaleString('en-CA', { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 });
