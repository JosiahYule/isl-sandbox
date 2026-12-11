// FIT TITLE (Dec 2026, Josiah: hero statements are never more than two lines).
// Any element with data-fit-lines="2" is measured once the fonts have loaded: if it wraps to more lines
// than that, its font size steps down (4% at a time, to no less than 60% of the design size, or
// data-fit-min, e.g. 0.5 for job titles, which can be long) until it fits. It's measured again when the window is resized. The CSS already sizes most titles to fit, so
// this only trims the longest ones, mostly on phones.
const fit = (el: HTMLElement) => {
  const max = Number(el.dataset.fitLines) || 2;
  const floor = Number(el.dataset.fitMin) || 0.6;
  el.style.fontSize = '';
  const base = parseFloat(getComputedStyle(el).fontSize);
  const lines = () => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight));
  for (let scale = 1; lines() > max && scale > floor; ) {
    scale -= 0.04;
    el.style.fontSize = `${(base * scale).toFixed(1)}px`;
  }
};
const all = () => document.querySelectorAll<HTMLElement>('[data-fit-lines]').forEach(fit);
all();
document.fonts?.ready.then(all);
let t = 0;
addEventListener('resize', () => { clearTimeout(t); t = window.setTimeout(all, 120); });
