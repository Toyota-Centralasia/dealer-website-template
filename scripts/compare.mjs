// For the move: compares two builds of a website, page by page. VOLTS signs its photo addresses anew on every read, so those
// signatures are left out. So are the differences a browser doesn't see: how much white space, and how a character is written
// (&#39; or ').
import { existsSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { walk } from './lib.mjs';

const [a, b] = process.argv.slice(2);
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };
const BLOCK = 'p|div|li|ul|ol|dl|dt|dd|h[1-6]|section|article|figure|figcaption|blockquote|picture|source|img|br|form|label|template|main|header|footer|nav';
const norm = (s) => s
  .replace(/([?&;]|\\u0026)(se|sig)=[^&"'\s\\]*/g, '$1$2=')
  .replace(/&(#x?[\da-f]+|[a-z]+);/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(parseInt(e.slice(1).replace(/^x/i, ''), /^#x/i.test(e) ? 16 : 10)) : NAMED[e] ?? m)
  .replace(/\s+/g, ' ')
  .replace(new RegExp(`\\s*(</?(?:${BLOCK})\\b[^>]*>)\\s*`, 'g'), '$1');
const files = (d) => walk(d).map((f) => relative(d, f).replaceAll('\\', '/'));
let differ = 0;
for (const f of new Set([...files(a), ...files(b)])) {
  const [x, y] = [join(a, f), join(b, f)];
  if (!existsSync(x) || !existsSync(y)) { differ++; console.log(`ONLY ${existsSync(x) ? 'first' : 'second'}: ${f}`); continue; }
  const [p, q] = [readFileSync(x), readFileSync(y)];
  if (p.equals(q)) continue;
  const [s, t] = [norm(p.toString('utf8')), norm(q.toString('utf8'))];
  if (s === t) continue;
  differ++;
  let i = 0;
  while (s[i] === t[i]) i++;
  console.log(`DIFFERS ${f}\n  - ${s.slice(Math.max(0, i - 120), i + 180)}\n  + ${t.slice(Math.max(0, i - 120), i + 180)}`);
}
console.log(differ ? `${differ} files differ` : 'SAME');
process.exit(differ ? 1 : 0);
