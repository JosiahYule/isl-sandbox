// COPY FREE STOCK PHOTOS INTO THE REPO  (node scripts/copy-stock.mjs)
// Downloads each photo listed in src/data/stock.json from Unsplash (free under the Unsplash License),
// and saves it in public/images/stock/ as a light WebP at each width the pages use:
// <key>-500w.webp ... <key>-2500w.webp. src/lib/img.js picks the right width (sized, srcset).
// Runs on GitHub (.github/workflows/copy-stock.yml): this sandbox can't reach Unsplash.
// It uses Unsplash's API, so it needs a free access key (unsplash.com/developers, "New Application")
// saved as the repository secret UNSPLASH_ACCESS_KEY. Without one it does nothing.
// Photos already saved are skipped, and files for photos no longer listed are deleted.
import sharp from 'sharp';
import { readFileSync, existsSync, mkdirSync, readdirSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';

const OUT = 'public/images/stock';
const WIDTHS = [500, 750, 1000, 1500, 2500];
const { photos } = JSON.parse(readFileSync('src/data/stock.json', 'utf8'));
mkdirSync(OUT, { recursive: true });
const KEY = process.env.UNSPLASH_ACCESS_KEY;
if (!KEY) { console.log('::notice::Stock photos: no UNSPLASH_ACCESS_KEY secret yet, so nothing was downloaded.'); process.exit(0); }

let saved = 0, failed = 0;
for (const p of photos) {
  if (WIDTHS.every((w) => existsSync(join(OUT, `${p.key}-${w}w.webp`)))) continue;
  try {
    // Unsplash's API (a free access key): the photo's file address, and the "download" it asks every
    // app to register (part of its API guidelines)
    const api = (u) => fetch(u, { headers: { Authorization: `Client-ID ${KEY}`, 'Accept-Version': 'v1' } });
    const info = await api(`https://api.unsplash.com/photos/${encodeURIComponent(p.id)}`);
    if (!info.ok) throw new Error(`API HTTP ${info.status}`);
    const photo = await info.json();
    await api(photo.links.download_location).catch(() => {});
    const res = await fetch(`${photo.urls.raw}&w=2500&q=85&fm=jpg`);
    if (!res.ok) throw new Error(`image HTTP ${res.status}`);
    const original = Buffer.from(await res.arrayBuffer());
    for (const w of WIDTHS) {
      await sharp(original).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 78, effort: 6, smartSubsample: true }).toFile(join(OUT, `${p.key}-${w}w.webp`));
    }
    saved++;
  } catch (e) { failed++; console.log(`::warning::${p.key} (${p.id}): ${e.message}`); }
}
// Files for photos taken off the list
const keep = new Set(photos.map((p) => p.key));
for (const f of readdirSync(OUT).filter((f) => f.endsWith(".webp"))) { const key = f.replace(/-\d+w\.webp$/, ''); if (!keep.has(key)) unlinkSync(join(OUT, f)); }
console.log(`::notice::Saved ${saved} stock photos (${failed} failed, ${photos.length} listed)`);
if (failed && !saved) process.exit(1);
