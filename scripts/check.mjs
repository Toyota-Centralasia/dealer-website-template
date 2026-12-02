import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, extname, join, relative } from 'node:path';
import { DESIGN, run, siteRoot, build, languages, siteDir, sites, walk, MEDIA, mediaDir } from './lib.mjs';

const root = siteRoot();
const MAX_BYTES = 25 * 1024 * 1024;
let errors = 0;
let warnings = 0;
const err = (where, msg) => { errors++; console.log(`ERROR  ${where}: ${msg}`); };
const warn = (where, msg) => { warnings++; console.log(`WARN   ${where}: ${msg}`); };
const rel = (p) => relative(root, p).replaceAll('\\', '/');
const git = (...args) => run('git', ['-C', root, ...args]);

const parts = ['hugo.toml', 'wrangler.jsonc', 'package.json', 'package-lock.json', 'content', 'data', 'i18n', 'layouts', 'static', 'templates', 'public', 'release', 'preview'];
const siteNames = sites();
if (!siteNames.length) err('site', 'no sites; each folder in it is a site with its own hugo.toml');
for (const entry of readdirSync(join(root, 'site'))) if (!siteNames.includes(entry)) err(`site/${entry}`, 'site/ holds only the sites, each a folder with its own hugo.toml');
for (const site of siteNames) {
  const dir = siteDir(site);
  for (const entry of readdirSync(dir)) if (!entry.startsWith('.') && !parts.includes(entry)) err(`site/${site}/${entry}`, `a site holds only ${parts.join(', ')}`);
  if (!existsSync(join(dir, 'release'))) err(`site/${site}/release`, 'missing; Cloudflare publishes the site only when this file changes, and the send writes it');
  const worker = existsSync(join(dir, 'wrangler.jsonc')) ? readFileSync(join(dir, 'wrangler.jsonc'), 'utf8') : '';
  if (!worker.includes(`"name": "tca-dealer-${site}"`)) err(`site/${site}/wrangler.jsonc`, `must name the site's Cloudflare Worker, tca-dealer-${site}`);
  const toml = readFileSync(join(dir, 'hugo.toml'), 'utf8');
  for (const key of ['companyId', 'countryId']) if (!new RegExp(`^${key} = "\\w+"`, 'm').test(toml)) err(`site/${site}/hugo.toml`, `must give ${key}: Identity's ids of the dealer and its country`);
  if (!toml.includes(`media = "${MEDIA}/${site}/"`)) err(`site/${site}/hugo.toml`, `params.media must be the dealer's folder in the media storage, ${MEDIA}/${site}/`);
  if (!toml.includes(`id = "${site}"`)) err(`site/${site}/hugo.toml`, `params.id must be the folder's name, ${site}`);
  if (!languages(site).includes('ru')) err(`site/${site}/hugo.toml`, 'every dealer has Russian and the language of its country');
  if (!walk(join(dir, 'templates')).some((f) => f.endsWith('.html'))) err(`site/${site}/templates`, 'no templates; make one per kind of page, new pages start from them');

  // Every text and every page exists in each of the site's languages; a missing one would show in another language, or not at all.
  const langs = languages(site);
  const keysOf = (lang) => new Set((existsSync(join(dir, 'i18n', `${lang}.toml`)) ? readFileSync(join(dir, 'i18n', `${lang}.toml`), 'utf8') : '').match(/^\w+(?= = ")/gm));
  const allKeys = new Set(langs.flatMap((l) => [...keysOf(l)]));
  for (const l of langs) for (const key of allKeys) if (!keysOf(l).has(key)) err(`site/${site}/i18n/${l}.toml`, `missing ${key}, which another language has`);
  const pages = walk(join(dir, 'content')).filter((f) => f.endsWith('.html'));
  for (const f of pages) {
    const lang = f.match(/\.([a-z]{2})\.html$/)?.[1];
    if (!langs.includes(lang)) { err(rel(f), `a page's file ends in its language: ${langs.map((l) => `.${l}.html`).join(', ')}`); continue; }
    for (const l of langs) if (!existsSync(f.replace(/\.[a-z]{2}\.html$/, `.${l}.html`))) warn(rel(f), `has no ${l} version`);
  }
  for (const l of langs) for (const name of ['_index', '404']) if (!existsSync(join(dir, 'content', `${name}.${l}.html`))) err(`site/${site}/content/${name}.${l}.html`, 'missing');
  for (const f of walk(join(dir, 'data')).filter((f) => langs.includes(basename(dirname(f))))) {
    for (const l of langs) if (!existsSync(join(dirname(f), '..', l, basename(f)))) err(rel(f), `has no ${l} version`);
  }
}
// One design, every dealer: the design files are the same in every site; every page is in every site and language, with the same
// sections in the same order and the same classes; every text and label key is in every site. What they say is each dealer's own.
const base = siteNames[0];
const shape = (file) => {
  const html = readFileSync(file, 'utf8');
  return {
    sections: [...html.matchAll(/<section\b[^>]*\sid="([^"]+)"/g)].map((m) => m[1]),
    classes: [...new Set([...html.matchAll(/\sclass="([^"]+)"/g)].flatMap((m) => m[1].split(/\s+/)))].sort(),
  };
};
const keysIn = (value, at = '') => (value && typeof value === 'object' && !Array.isArray(value) ? Object.entries(value).flatMap(([k, v]) => [`${at}${k}`, ...keysIn(v, `${at}${k}.`)]) : []);
const without = (list, other) => list.filter((x) => !other.includes(x));
const mirror = `a design change goes to every dealer: node scripts/mirror.mjs <the site it was made in>`;
for (const site of siteNames) {
  if (site !== base) {
    const files = (s) => DESIGN.flatMap((part) => walk(join(siteDir(s), part))).map((f) => relative(siteDir(s), f).replaceAll('\\', '/'));
    for (const f of without(files(base), files(site))) err(`site/${site}/${f}`, `missing, but in site/${base}; ${mirror}`);
    for (const f of without(files(site), files(base))) err(`site/${site}/${f}`, `not in site/${base}; ${mirror}`);
    for (const f of files(site)) if (files(base).includes(f) && !readFileSync(join(siteDir(site), f)).equals(readFileSync(join(siteDir(base), f)))) err(`site/${site}/${f}`, `differs from site/${base}; ${mirror}`);
  }
  // A page is compared with the Russian one of the first site.
  const pages = (s) => walk(join(siteDir(s), 'content')).map((f) => relative(join(siteDir(s), 'content'), f).replaceAll('\\', '/').replace(/\.[a-z]{2}\.html$/, ''));
  for (const p of without([...new Set(pages(base))], pages(site))) err(`site/${site}/content/${p}`, `missing, but in site/${base}; every page is on every dealer's site`);
  for (const p of without([...new Set(pages(site))], pages(base))) err(`site/${site}/content/${p}`, `not in site/${base}; every page is on every dealer's site`);
  for (const p of new Set(pages(site))) {
    const like = join(siteDir(base), 'content', `${p}.ru.html`);
    if (!existsSync(like)) continue;
    const want = shape(like);
    for (const l of languages(site)) {
      const file = join(siteDir(site), 'content', `${p}.${l}.html`);
      if (file === like || !existsSync(file)) continue;
      const have = shape(file);
      if (have.sections.join() !== want.sections.join()) err(rel(file), `its sections are ${have.sections.join(', ') || 'none'}; ${rel(like)} has ${want.sections.join(', ') || 'none'}. The same change goes to every dealer and language`);
      const [gone, added] = [without(want.classes, have.classes), without(have.classes, want.classes)];
      if (gone.length || added.length) err(rel(file), `another design than ${rel(like)}:${gone.length ? ` without class ${gone.join(', ')}` : ''}${added.length ? ` with class ${added.join(', ')}` : ''}. The same change goes to every dealer and language`);
    }
  }
  const texts = (s, l) => (readFileSync(join(siteDir(s), 'i18n', `${l}.toml`), 'utf8').match(/^\w+(?= = ")/gm) || []);
  for (const key of without(texts(base, 'ru'), texts(site, 'ru'))) err(`site/${site}/i18n`, `missing ${key}, which site/${base} has`);
  for (const key of without(texts(site, 'ru'), texts(base, 'ru'))) err(`site/${site}/i18n`, `${key} is not in site/${base}`);
  for (const f of walk(join(siteDir(base), 'data', 'ru'))) {
    for (const l of languages(site)) {
      const file = join(siteDir(site), 'data', l, basename(f));
      if (file === f) continue;
      if (!existsSync(file)) { err(rel(file), `missing, but in site/${base}`); continue; }
      const [want, have] = [keysIn(JSON.parse(readFileSync(f, 'utf8'))), keysIn(JSON.parse(readFileSync(file, 'utf8')))];
      for (const key of without(want, have).filter((k) => !/\.values\./.test(k))) err(rel(file), `missing ${key}, which ${rel(f)} has`);
    }
  }
}
if (!git('check-ignore', '-q', 'temp/x').ok) err('.gitignore', 'temp/ must be ignored by Git');
if (!git('check-ignore', '-q', '.nib/x').ok) err('.gitignore', '.nib/ must be ignored by Git');
if (!git('check-ignore', '-q', 'media/x').ok) err('.gitignore', 'media/ must be ignored by Git: the send uploads it to the storage');
if (!git('check-ignore', '-q', 'site/x/public/x').ok) err('.gitignore', 'site/*/public/ must be ignored by Git: the host builds it');
const settings = existsSync(join(root, '.claude', 'settings.json')) ? readFileSync(join(root, '.claude', 'settings.json'), 'utf8') : '';
for (const must of ['scripts/sync.mjs --rules', 'scripts/guard.mjs']) if (!settings.includes(must)) err('.claude/settings.json', `its hooks must run node ${must}; they load the rules and keep .nib read-only`);
const agents = existsSync(join(root, 'AGENTS.md')) ? readFileSync(join(root, 'AGENTS.md'), 'utf8') : '';
for (const must of ['scripts/sync.mjs', '.nib/AGENTS.md']) if (!agents.includes(must)) err('AGENTS.md', `must tell agents to use ${must}`);
const nibChanges = existsSync(join(root, '.nib', '.git')) && run('git', ['-C', join(root, '.nib'), 'status', '--porcelain']);
if (nibChanges && nibChanges.ok && nibChanges.out) err('.nib', 'has local changes; .nib is read-only in a site. Run node scripts/sync.mjs to undo them');

const allowedOutside = [];
let pageCount = 0;

for (const site of siteNames) {
  const built = join(root, 'temp', 'built', site);
  const failed = build(site, built);
  if (failed) { console.log(`ERROR  ${site}: ${failed}`); process.exit(1); }

  const pages = walk(built).filter((f) => f.endsWith('.html'));
  pageCount += pages.length;
  const address = readFileSync(join(siteDir(site), 'hugo.toml'), 'utf8').match(/^baseURL\s*=\s*"(https:\/\/[^"]+?)\/?"/m)?.[1];
  if (!address) err(`site/${site}/hugo.toml`, 'must give the site\'s address as baseURL; canonical links and sitemap.xml are checked against it');
  // One sitemap per language, listed by the one at the root.
  const sitemap = languages(site).map((l) => join(built, l, 'sitemap.xml')).filter(existsSync).map((f) => readFileSync(f, 'utf8')).join('');
  const home = join(built, languages(site)[0], 'index.html');
  const share = existsSync(home) && readFileSync(home, 'utf8').match(/<meta property="og:image" content="([^"]+)"/)?.[1];
  if (sitemap.includes('<loc>') && !(share && await fetch(share, { method: 'HEAD' }).then((r) => r.ok, () => false))) err(`site/${site}`, `its share image doesn't open (${share || 'no og:image'}); a site open to search engines shows it in shared links`);
  const unmatched = new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));

  for (const p of pages) {
    const path = relative(built, p).replaceAll('\\', '/');
    const name = `${site}: /${path}`;
    // static/_redirects takes the last slash off an address; Cloudflare would put it back for a folder's index.html, forever.
    if (/\/index\.html$/.test(path) && !/^[a-z]{2}\/index\.html$/.test(path)) err(name, 'a folder\'s main page needs url: <folder>.html in its front matter');
    const html = readFileSync(p, 'utf8').replaceAll('\r\n', '\n');
    // A section's own address that only forwards to its first page (redirect: in its front matter).
    if (/<meta http-equiv="refresh"/.test(html)) {
      if (/^[a-z]{2}\/index\.html$/.test(path)) err(name, 'a home page must not be a redirect');
      continue;
    }
    const is404 = basename(p) === '404.html';
    if (!/^[a-z0-9]+(-[a-z0-9]+)*\.html$/.test(basename(p))) err(name, 'page names are lower-case English words with hyphens');

    if (!/<html\b[^>]*\slang="[^"]+"/.test(html)) err(name, 'missing <html lang="...">');
    if (!/<meta charset="utf-8">/i.test(html)) err(name, 'missing <meta charset="utf-8">');
    if (!/<meta name="viewport"/.test(html)) err(name, 'missing the viewport meta tag');
    if (!/<title>[^<]+<\/title>/.test(html)) err(name, 'missing <title>; give the page a title in its front matter');
    const h1 = (html.match(/<h1[\s>]/g) || []).length;
    if (h1 !== 1) (is404 ? warn : err)(name, `has ${h1} <h1>; a page has exactly one`);
    if (/\sstyle="/.test(html)) err(name, 'style="..." attribute; put it in site.css');
    if (/<style[\s>]/.test(html)) err(name, '<style> block; put it in site.css');
    if (/<base[\s>]/.test(html) && !is404) err(name, 'only 404.html has a <base> tag');

    for (const tag of html.match(/<section\b[^>]*>/gi) || []) if (!/\sid="[a-z0-9]+(-[a-z0-9]+)*"/.test(tag)) err(name, `<section> without an English, hyphenated id: ${tag}`);
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    for (const id of new Set(ids.filter((id, i) => ids.indexOf(id) !== i))) err(name, `id="${id}" is used twice`);

    for (const tag of html.match(/<img\b[^>]*>/gi) || []) {
      for (const a of ['alt', 'width', 'height']) if (!new RegExp(`\\s${a}="`).test(tag)) err(name, `<img> without ${a}: ${tag}`);
    }

    if (address) {
      const own = `${address}/${path.replace(/\.html$/, '').replace(/(^|\/)index$/, '$1')}`;
      const noindex = /<meta name="robots" content="[^"]*noindex/.test(html);
      const inSitemap = unmatched.delete(own);
      if (noindex && inSitemap) err(name, 'has noindex, so it must not be in sitemap.xml');
      if (!noindex && !inSitemap) err(name, `missing from sitemap.xml: ${own}`);
      if (!noindex) {
        for (const tag of [`<link rel="canonical" href="${own}">`, '<meta name="description" content="', '<meta property="og:title"', '<meta property="og:description"', `<meta property="og:url" content="${own}">`, '<meta property="og:image"']) {
          if (!html.includes(tag)) err(name, `missing ${tag}`);
        }
        for (const l of languages(site)) if (existsSync(join(built, path.replace(/^[a-z]{2}\//, `${l}/`))) && !html.includes(`<link rel="alternate" hreflang="${l}"`)) err(name, `missing the link to its ${l} version`);
        if (html.includes('<meta name="description" content="">')) err(name, 'empty description; give the page a description in its front matter');
      }
    }

    const code = html.replace(/<!--[\s\S]*?-->/g, '');
    for (const tag of code.match(/<(?:script|link)\b[^>]*>/gi) || []) {
      const outside = tag.match(/\s(?:src|href)="(https?:\/\/[^"]+)"/)?.[1];
      if (outside && (/^<script/i.test(tag) || /rel="stylesheet"/.test(tag)) && !allowedOutside.includes(outside)) err(name, `file from another website: ${outside}; only what AGENTS.md allows`);
    }
    for (const [, url] of code.matchAll(/\s(?:href|src)="([^"]*)"/g)) {
      if (!url || /^(https?:|mailto:|tel:|data:|#|javascript:)/.test(url)) continue;
      // The sites use folders, so every link starts at the site root and leaves out .html.
      if (!url.startsWith('/')) { err(name, `relative link: ${url} (start it with /)`); continue; }
      if (/\.html(#|\?|$)/.test(url)) err(name, `link with .html: ${url} (leave it out)`);
      const [path, anchor] = url.split('#');
      const clean = decodeURIComponent(path.split('?')[0].replace(/^\//, ''));
      if (!clean) continue;
      if (clean.startsWith('media/')) {
        const file = clean.slice('media/'.length);
        if (![site, 'shared'].some((d) => existsSync(join(mediaDir(d), file)))) err(name, `missing picture or file: ${url}; add it with scripts/media.mjs`);
        continue;
      }
      const target = [join(built, clean), join(built, `${clean}.html`), join(built, clean, 'index.html')].find((c) => existsSync(c) && statSync(c).isFile());
      if (!target) { err(name, `broken link: ${url}`); continue; }
      if (anchor && target.endsWith('.html') && !new RegExp(`\\sid="${anchor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`).test(readFileSync(target, 'utf8'))) {
        err(name, `link to a missing section: ${url}`);
      }
    }
  }

  for (const url of unmatched) err(`site/${site}/layouts/sitemap.xml`, `lists ${url}, which is not a public page`);
}

const mediaTypes = new Set(['.avif', '.webp', '.mp4', '.pdf', '.svg', '.ico', '.png']);
for (const f of siteNames.flatMap((s) => walk(join(siteDir(s), 'static')))) {
  if (/^site\/[^/]+\/static\/media\//.test(rel(f))) { err(rel(f), 'media goes to the storage, not the repo; add it with scripts/media.mjs'); continue; }
  if (statSync(f).size > MAX_BYTES) err(rel(f), 'larger than 25 MB');
  if (['.jpg', '.jpeg', '.png', '.webp', '.avif', '.gif', '.mp4', '.mov', '.pdf'].includes(extname(f).toLowerCase())) warn(rel(f), 'images, video and PDFs go to the storage with scripts/media.mjs');
}
for (const f of walk(join(root, 'media'))) {
  const name = rel(f);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*\.[a-z0-9]+$/.test(basename(f))) err(name, 'media names are lower-case English words with hyphens');
  // Share images stay JPEG: not every app that shows link previews reads AVIF or WebP.
  const shareImage = /^media\/[^/]+\/site\/[^/]+\.jpg$/.test(name);
  if (!mediaTypes.has(extname(f).toLowerCase()) && !shareImage) err(name, 'not optimized; add it with scripts/media.mjs');
  if (statSync(f).size > MAX_BYTES) err(name, 'larger than 25 MB; put it on YouTube');
}

console.log(`${siteNames.length} sites, ${pageCount} pages checked: ${errors} errors, ${warnings} warnings.`);
if (errors) process.exit(1);
