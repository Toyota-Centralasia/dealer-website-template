// Once, for the move: makes each dealer's repo from its folder in the old Dealer-Websites repo.
//
//   node scripts/split.mjs <Dealer-Websites folder> <site> <dealer repo folder>
//
// Writes into the dealer repo folder: the dealer's pages as data, its dealer.yaml and the files every dealer repo has (dealer/files/,
// with <site> and <dealer> filled in). It stops at a page it can't take apart.
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { dealer, template, walk } from './lib.mjs';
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
  const pages = [];
  for (const file of walk(join(from, 'content'))) {
    const rel = relative(join(from, 'content'), file).replaceAll('\\', '/');
    if (rel.endsWith('_content.gotmpl')) continue;
    const out = join(to, 'content', rel);
    mkdirSync(dirname(out), { recursive: true });
    const page = convert(rel, readFileSync(file, 'utf8'));
    if (!page) throw new Error(`${rel}: the template has no layout for this page`);
    writeFileSync(out.replace(/\.html$/, '.md'), page);
    pages.push(rel);
  }
  if (existsSync(join(from, 'release'))) copyFileSync(join(from, 'release'), join(to, 'release'));
  const files = join(template, 'dealer', 'files');
  for (const rel of readdirSync(files, { recursive: true })) {
    const file = join(files, rel);
    if (statSync(file).isDirectory()) continue;
    const out = join(to, rel);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, readFileSync(file, 'utf8').replaceAll('<site>', site).replaceAll('<dealer>', dealer(site).title));
  }
  return pages;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [old, site, to] = process.argv.slice(2);
  if (!old || !existsSync(join(old, 'site', site || ''))) { console.log('ERROR give the old Dealer-Websites folder, the site and the dealer repo folder'); process.exit(1); }
  try {
    console.log(`SPLIT ${site}: ${split(old, site, to).length} pages as data`);
  } catch (e) {
    console.log(`ERROR ${e.message}`);
    process.exit(1);
  }
}
