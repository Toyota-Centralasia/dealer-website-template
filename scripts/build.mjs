// Builds one dealer's website: this template's design with the dealer repo's content. The host runs it when it publishes, and
// the preview and the check run it on a computer.
//
//   node scripts/build.mjs <dealer repo> --site <site> [--out <folder>] [--host]
//
// --host       on Cloudflare: refuses media that was never uploaded, and writes the Worker's config next to the pages.
// On Cloudflare the site comes from the DEALER variable of the Worker's build settings, never from the dealer repo, so a dealer
// repo can't build itself as another dealer.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ACCOUNT, dealer, run, template, walk } from './lib.mjs';

const slash = (p) => p.replaceAll('\\', '/');

// The dealer repo gives only its pages, its dealer.yaml and, on a computer, its media waiting to be sent. Everything else comes from
// here, so nothing in a dealer repo can change the design, the live data or where the website is published.
export function mounts(d, repo, { host = false } = {}) {
  const t = (p) => slash(join(template, p));
  const r = (p) => slash(join(repo, p));
  const list = [
    { source: r('content'), target: 'content', files: ['*.md', '**/*.md'] },
    { source: t('content'), target: 'content' },
    { source: t('layouts'), target: 'layouts' },
    { source: t('i18n'), target: 'i18n' },
    { source: t('data'), target: 'data' },
    { source: t(`countries/${d.countryId}/data`), target: 'data' },
    { source: r('dealer.yaml'), target: 'data/dealer.yaml' },
    { source: t('static'), target: 'static' },
    { source: t(`countries/${d.countryId}/forms`), target: 'static/forms' },
    { source: slash(join(work(d.site), 'static')), target: 'static' },
  ];
  if (!host && existsSync(join(repo, 'media'))) list.push({ source: r('media'), target: 'static/media' });
  return list;
}

export const work = (site) => join(template, '.build', site);

// A page is its data and nothing else: the template's layout for it writes the HTML.
function pagesAreData(repo) {
  const wrong = [];
  for (const file of walk(join(repo, 'content'))) {
    const rel = slash(relative(repo, file));
    if (!rel.endsWith('.md')) { wrong.push(`${rel} is not a page: pages are .md files`); continue; }
    const body = readFileSync(file, 'utf8').replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '');
    if (body.trim()) wrong.push(`${rel} has text after its data; every word goes in the data between the --- lines`);
  }
  if (wrong.length) throw new Error(wrong.join('\n'));
}

// Addresses without a language go to the default one; Cloudflare reads _redirects, the local preview static/index.html.
function addresses(d) {
  const [first] = d.languages;
  const others = [...d.languages.filter((l) => l !== 'ru'), ...d.languages.filter((l) => l === 'ru')];
  const pad = (a, b, code) => `${a.padEnd(21)}${b.padEnd(23)}${code}`;
  const pages = ['about', 'contacts', 'legal-information', 'models', 'promotions', 'service'];
  const lines = [
    pad('/', `/${first}/`, 302),
    ...others.map((l) => pad(`/${l}`, `/${l}/`, 301)),
    ...pages.flatMap((p) => [pad(`/${p}`, `/${first}/${p}`, 301), pad(`/${p}/`, `/${first}/${p}`, 301)]),
    pad('/models/:page', `/${first}/models/:page`, 301),
    pad('/models/:page/', `/${first}/models/:page`, 301),
    ...others.map((l) => pad(`/${l}/*/`, `/${l}/:splat`, 301)),
    `/media/*                ${d.media}:splat 301`,
  ];
  const index = `<!doctype html>
<html lang="${first}">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex">
<title>${d.title}</title>
<meta http-equiv="refresh" content="0; url=/${first}/">
</head>
<body><a href="/${first}/">${d.title}</a></body>
</html>
`;
  return { '_redirects': `${lines.join('\n')}\n`, 'index.html': index };
}

// Writes the generated files and returns Hugo's arguments for this dealer.
export function prepare(site, repo, opts = {}) {
  const d = dealer(site);
  repo = resolve(repo);
  for (const need of ['content', 'dealer.yaml']) if (!existsSync(join(repo, need))) throw new Error(`${repo} is not a dealer repo: it has no ${need}`);
  pagesAreData(repo);
  const dir = work(site);
  mkdirSync(join(dir, 'static'), { recursive: true });
  for (const [name, text] of Object.entries(addresses(d))) writeFileSync(join(dir, 'static', name), text);
  writeFileSync(join(dir, 'mounts.json'), JSON.stringify({ module: { mounts: mounts(d, repo, opts) } }, null, 2));
  const config = ['hugo.toml', `dealers/${site}.toml`, slash(join(dir, 'mounts.json'))].join(',');
  return { d, dir, args: ['--source', template, '--config', config, '--noBuildLock', '--cacheDir', join(template, '.build', 'cache', site)] };
}

// Links to /media/... are files waiting in the dealer's media/ folder. On a computer they are in the build; on the host they
// never are, so a page that still links one was never sent.
function unsentMedia(out, baseURL) {
  const escape = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const link = new RegExp(`(?:(?<![\\w.-])|${escape(baseURL.replace(/\/$/, ''))})/media/[^\\s"'()<>,]+`, 'g');
  const missing = new Set();
  for (const file of walk(out).filter((f) => f.endsWith('.html'))) {
    for (const [found] of readFileSync(file, 'utf8').matchAll(link)) {
      const path = found.slice(found.indexOf('/media/'));
      if (!existsSync(join(out, decodeURIComponent(path)))) missing.add(`${slash(relative(out, file))}: ${path}`);
    }
  }
  return [...missing].sort();
}

export function build(site, repo, { out, host = false } = {}) {
  const { d, dir, args } = prepare(site, repo, { host });
  out = resolve(out || join(dir, 'public'));
  const r = run('hugo', [...args, '--destination', out, '--cleanDestinationDir']);
  if (r.missing) return { error: 'Hugo is not installed' };
  if (!r.ok) {
    const said = `${r.out}\n${r.err}`.split('\n').filter((l) => /^(error|warn)/i.test(l)).join('\n');
    return { error: `Hugo could not build ${site}:\n${said || r.out || r.err}` };
  }
  const missing = unsentMedia(out, d.baseURL);
  if (missing.length) {
    return { error: `${host ? 'Never sent to the media storage' : 'Not in media/'}, so the website would show them broken:\n${missing.join('\n')}` };
  }
  if (host) {
    writeFileSync(join(dir, 'wrangler.json'), JSON.stringify({
      name: `tca-dealer-${site}`,
      account_id: ACCOUNT,
      compatibility_date: '2026-11-01',
      workers_dev: true,
      preview_urls: true,
      previews: {},
      assets: { directory: slash(out), html_handling: 'auto-trailing-slash', not_found_handling: '404-page' },
    }, null, 2));
  }
  return { out, dealer: d };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const argv = process.argv.slice(2);
  const flag = (name) => argv.includes(name);
  const option = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined; };
  const host = flag('--host');
  const site = host ? process.env.DEALER : option('--site') || process.env.DEALER;
  const repo = argv.find((a, i) => !a.startsWith('--') && !['--site', '--out'].includes(argv[i - 1])) || '.';
  if (!site) { console.log(host ? 'ERROR the Worker\'s build settings must set DEALER to the dealer\'s site' : 'ERROR name the dealer: --site <site>'); process.exit(1); }
  let r;
  try { r = build(site, repo, { out: option('--out'), host }); } catch (e) { r = { error: e.message }; }
  if (r.error) { console.log(`ERROR ${r.error}`); process.exit(1); }
  console.log(`BUILT ${site} ${slash(r.out)}`);
}
