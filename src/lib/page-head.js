// THE BROWSER TAB'S TITLE AND THE SEARCH DESCRIPTION, for every page (Base.astro) and for a job filled in on
// the live AS and ADS sites (src/squarespace/live-jobs.js).

// A search description that fits: cut at the last full sentence, or else at a word, never mid-word
export function fit(text, max = 160) {
  const t = String(text).replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const sentence = t.slice(0, max).match(/^.*[.!?](?=\s|$)/)?.[0];
  if (sentence && sentence.length >= 80) return sentence;
  return t.slice(0, max - 1).replace(/\s+\S*$/, '').replace(/[,;:]$/, '') + '…';
}

// The brand goes after the page title when the two fit in 65 characters, about what Google shows before it
// cuts a title short; a longer page title (a long job title, an industry page) stands alone (Dec 18, 2026)
export function pageTitle(title, brandName) {
  const both = `${title} | ${brandName}`;
  return both.length <= 65 ? both : title;
}
