// True cost of an employee: the provincial rules the calculator applies (overtime, long service)
import test from 'node:test';
import assert from 'node:assert/strict';
import { trueCost, RATES } from '../src/lib/payroll.js';
import { MIN_WAGE } from '../src/lib/minwage.js';

test('payroll minimum wages match src/lib/minwage.js', () => {
  for (const [code, p] of Object.entries(RATES.provinces)) assert.equal(p.minWage, MIN_WAGE[code].rate, code);
});

test('a 40-hour week has no overtime anywhere in Atlantic Canada', () => {
  for (const code of Object.keys(RATES.provinces)) assert.equal(trueCost({ wage: 20, hours: 40, province: code }).overtime.hours, 0, code);
});

test('Nova Scotia overtime: 1.5x the wage after 48 hours, fewer in a week with a holiday', () => {
  const r = trueCost({ wage: 20, hours: 50, province: 'NS' });
  // 50 working weeks; the 6 with a holiday work 40 hours, so only the other 44 run 2 hours over
  assert.equal(r.overtime.hours, 88);
  assert.equal(r.overtime.rate, 30);
  assert.ok(Math.abs(r.lines.find((l) => l.key === 'overtime').year - 88 * 10) < 1e-6);
});

test('New Brunswick overtime is 1.5x the minimum wage, so a high wage adds no premium', () => {
  const low = trueCost({ wage: 20, hours: 45, province: 'NB' });
  assert.equal(low.overtime.hours, 42);
  assert.ok(Math.abs(low.overtime.rate - 23.85) < 1e-9);
  const high = trueCost({ wage: 30, hours: 45, province: 'NB' });
  assert.equal(high.lines.find((l) => l.key === 'overtime').year, 0);
});

test('long service: 6% and three weeks, at each province’s own threshold', () => {
  assert.equal(trueCost({ wage: 20, province: 'NS', years: 7 }).vacation.rate, 0.06);
  assert.equal(trueCost({ wage: 20, province: 'NS', years: 7 }).vacation.weeks, 2);
  assert.equal(trueCost({ wage: 20, province: 'NS', years: 8 }).vacation.weeks, 3);
  assert.equal(trueCost({ wage: 20, province: 'NL', years: 14 }).vacation.rate, 0.04);
  assert.equal(trueCost({ wage: 20, province: 'NL', years: 15 }).vacation.rate, 0.06);
  // More time off is fewer hours worked, so each worked hour costs more
  assert.ok(trueCost({ wage: 20, province: 'NB', years: 8 }).perHour > trueCost({ wage: 20, province: 'NB' }).perHour);
});

test('the $20, 40-hour Nova Scotia example is unchanged', () => {
  assert.equal(trueCost({ wage: 20, hours: 40, province: 'NS' }).perHour.toFixed(2), '23.52');
});
