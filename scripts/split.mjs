// Once, for the move: makes each dealer's repo from its folder in the old Dealer-Websites repo.
//
//   node scripts/split.mjs <Dealer-Websites folder> <site> <dealer repo folder>
//
// Writes into the dealer repo folder: the dealer's pages as data, its dealer.yaml and the files every dealer repo has. Pages whose layout isn't
// written yet are copied as HTML; the build takes them with --html.
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { walk } from './lib.mjs';
import { convert } from './pages.mjs';
import { yaml } from './yaml.mjs';

function dealerYaml(toml) {
  const email = toml.match(/^\[params\.footer\][\s\S]*?^email = "([^"]*)"/m)?.[1];
  const social = [...toml.matchAll(/^\[\[params\.social\]\]\nname = "([^"]*)"\nicon = "([^"]*)"\nurl = "([^"]*)"/gm)]
    .map(([, name, icon, url]) => ({ name, icon, url }));
  return `# Your contacts in the footer, and your social links in the footer and over the banners.\n${yaml({ email, social })}`;
}

export function split(old, site, to) {
  const from = join(old, 'site', site);
  rmSync(join(to, 'content'), { recursive: true, force: true });
  mkdirSync(to, { recursive: true });
  writeFileSync(join(to, 'dealer.yaml'), dealerYaml(readFileSync(join(from, 'hugo.toml'), 'utf8')));
  const report = { data: [], html: [] };
  for (const file of walk(join(from, 'content'))) {
    const rel = relative(join(from, 'content'), file).replaceAll('\\', '/');
    if (rel.endsWith('_content.gotmpl')) continue;
    const out = join(to, 'content', rel);
    mkdirSync(dirname(out), { recursive: true });
    const page = convert(rel, readFileSync(file, 'utf8'));
    if (page) {
      writeFileSync(out.replace(/\.html$/, '.md'), page);
      report.data.push(rel);
    } else {
      copyFileSync(file, out);
      report.html.push(rel);
    }
  }
  if (existsSync(join(from, 'release'))) copyFileSync(join(from, 'release'), join(to, 'release'));
  return report;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [old, site, to] = process.argv.slice(2);
  if (!old || !existsSync(join(old, 'site', site || ''))) { console.log('ERROR give the old Dealer-Websites folder, the site and the dealer repo folder'); process.exit(1); }
  const r = split(old, site, to);
  const html = [...new Set(r.html.map((f) => f.replace(/\.[a-z]{2}\.html$/, '')))];
  console.log(`SPLIT ${site}: ${r.data.length} pages as data, ${r.html.length} still HTML${html.length ? ` (${html.join(', ')})` : ''}`);
}
