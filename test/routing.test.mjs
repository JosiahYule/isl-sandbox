// Who a job seeker is pointed to (job pages and the chat): Josiah, December 16, 2026
import test from 'node:test';
import assert from 'node:assert/strict';
import { route } from '../assistant/supabase/functions/_shared/routing.js';

const who = (service, place) => { const r = route({ audience: 'seeker', service, place }); return [r.person?.first, r.also?.first].filter(Boolean).join(' + '); };

test('contract jobs go to each province’s contact, and Nicole anywhere else', () => {
  assert.equal(who('contract', { province: 'NS', city: 'Dartmouth' }), 'Nicole');
  assert.equal(who('contract', { province: 'NB', city: 'Moncton' }), 'Carrie');
  assert.equal(who('contract', { province: 'NB', city: 'Saint John' }), 'Carrie');
  assert.equal(who('contract', { province: 'PE', city: 'Charlottetown' }), 'Megan');
  assert.equal(who('contract', { province: 'NL', city: "St. John's" }), 'Evan');
  assert.equal(who('contract', { province: 'ON', city: 'Toronto', outside: true }), 'Nicole');
  assert.equal(who('contract', null), 'Nicole');
});

test('permanent jobs go to both direct hire recruiters, wherever they are', () => {
  for (const place of [{ province: 'NS', city: 'Halifax' }, { province: 'NL', city: "St. John's" }, { province: 'AB', city: 'Calgary', outside: true }]) {
    assert.equal(who('direct', place), 'Kayla + Lisa');
  }
});

test('employers are routed as before', () => {
  assert.equal(route({ audience: 'employer', service: 'contract', place: { province: 'NS', city: 'Halifax' } }).person.first, 'Meg');
  assert.equal(route({ audience: 'employer', service: 'direct', place: { province: 'NB', city: 'Moncton' } }).person.first, 'Zowie');
});
