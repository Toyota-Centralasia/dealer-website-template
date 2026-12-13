// For the move: compares two builds of a website, page by page. VOLTS signs its photo addresses anew on every read, so those
// signatures are left out.
import { existsSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { walk } from './lib.mjs';

const [a, b] = process.argv.slice(2);
const norm = (s) => s.replace(/([?&;]|\\u0026)(se|sig)=[^&"'\s\\]*/g, '$1$2=');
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
  const [ls, lt] = [s.split('\n'), t.split('\n')];
  const i = ls.findIndex((l, n) => l !== lt[n]);
  console.log(`DIFFERS ${f}:${i + 1}\n  - ${ls[i]?.trim().slice(0, 300)}\n  + ${lt[i]?.trim().slice(0, 300)}`);
}
console.log(differ ? `${differ} files differ` : 'SAME');
process.exit(differ ? 1 : 0);
