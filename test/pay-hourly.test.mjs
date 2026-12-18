import { test } from 'node:test';
import assert from 'node:assert/strict';
import { payHourly, payOptions } from '../src/lib/pay-hourly.js';

test('pay as an hourly figure: the top of the range, a year as 2,080 hours', () => {
  assert.equal(payHourly('$18/hour'), 18);
  assert.equal(payHourly('$20 to $24/hour'), 24);
  assert.equal(payHourly('$17.50/hour'), 17.5);
  assert.equal(payHourly('$55,000 to $65,000/year'), 31.25);
  assert.equal(payHourly(''), null);
  assert.equal(payHourly('Competitive'), null);
  assert.equal(payHourly('$55 to $65/year'), null); // a typo in the feed
});

test('the filter offers only steps that leave jobs, and nothing when few jobs show pay', () => {
  const jobs = ['$18/hour', '$22/hour', '$26/hour', '$31/hour', '$60,000/year', ''].map((pay) => ({ pay }));
  assert.deepEqual(payOptions(jobs).map((o) => [o.min, o.n]), [[20, 4], [25, 3], [30, 1]]);
  assert.deepEqual(payOptions(jobs.slice(0, 3)), []);
});
