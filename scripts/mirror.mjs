import { cpSync, existsSync, readFileSync, rmSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { DESIGN, siteDir, siteRoot, sites, walk } from './lib.mjs';

// One design, every dealer: copies the design files (DESIGN in lib.mjs) from the site they were changed in to every other site.
const from = process.argv[2];
if (!sites().includes(from)) { console.log(`ERROR usage: mirror.mjs <site the design was changed in>   (sites: ${sites().join(', ')})`); process.exit(1); }
const others = sites().filter((s) => s !== from);
const rel = (p) => relative(siteRoot(), p).replaceAll('\\', '/');

// A design file changed later in another site would be lost: it must reach this one first.
const newer = others.flatMap((to) => DESIGN.flatMap((part) => walk(join(siteDir(to), part)))
  .filter((file) => {
    const source = join(siteDir(from), relative(siteDir(to), file));
    if (!existsSync(source)) return false;
    return statSync(file).mtimeMs > statSync(source).mtimeMs && !readFileSync(file).equals(readFileSync(source));
  }));
if (newer.length) {
  console.log(`ERROR changed later than in ${from}, so nothing was copied. Make those changes in ${from} too, then run this again:\n${newer.map(rel).join('\n')}`);
  process.exit(1);
}

for (const to of others) {
  for (const part of DESIGN) {
    rmSync(join(siteDir(to), part), { recursive: true, force: true });
    if (existsSync(join(siteDir(from), part))) cpSync(join(siteDir(from), part), join(siteDir(to), part), { recursive: true, preserveTimestamps: true });
  }
}
console.log(others.length ? `MIRRORED ${from} -> ${others.join(', ')}. A page's own HTML (content/) and the labels (data/, i18n/) are not copied: make the same change in each site, in each language; the check lists what is left.` : `Nothing to copy: ${from} is the only site.`);
