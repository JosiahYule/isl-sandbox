// FIT TITLE (Dec 2026, Josiah: hero statements are never more than two lines).
// Any element with data-fit-lines="2" is measured once the fonts have loaded: if it wraps to more lines
// than that, its font size steps down (4% at a time, to no less than 60% of the design size) until it
// fits. It's measured again when the window is resized. The CSS already sizes most titles to fit, so
// this only trims the longest ones, mostly on phones.
const fit = (el: HTMLElement) => {
  const max = Number(el.dataset.fitLines) || 2;
  el.style.fontSize = '';
  const base = parseFloat(getComputedStyle(el).fontSize);
  const lines = () => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight));
  for (let scale = 1; lines() > max && scale > 0.6; ) {
    scale -= 0.04;
    el.style.fontSize = `${(base * scale).toFixed(1)}px`;
  }
};
const all = () => document.querySelectorAll<HTMLElement>('[data-fit-lines]').forEach(fit);
all();
document.fonts?.ready.then(all);
let t = 0;
addEventListener('resize', () => { clearTimeout(t); t = window.setTimeout(all, 120); });
