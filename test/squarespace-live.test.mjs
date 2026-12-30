// Squarespace pages are pasted copies: any job listed in one must sit in a part that refreshes itself
// (data-isl-live), or it stays there after the job is filled. Checks the sources.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, globSync } from 'node:fs';
test('every page that lists jobs refreshes its list on Squarespace', () => {
  for (const f of globSync('src/{pages,sites}/**/*.astro').filter((f) => /<JobRow/.test(readFileSync(f, 'utf8')) && !/find-work\/\[slug\]/.test(f))) {
    assert.match(readFileSync(f, 'utf8'), /data-isl-live=|\blive\b/, f);
  }
});
test('Squarespace’s own text weight can’t reach our pages', () => {
  assert.match(readFileSync('src/squarespace/squarespace.css', 'utf8'), /:is\(#isl-header, #isl-page, #isl-footer\) \{ font-weight: 400;/);
});
