// For the move: reads the old pages' HTML, so that pages.mjs can take each page's words, pictures and buttons out of it.
const VOID = new Set(['img', 'br', 'source', 'input', 'meta', 'link', 'hr', 'wbr']);
const SHORTCODE = /\{\{<\s*([\w-]+)((?:\s+"[^"]*")*)\s*>\}\}/g;

export class ConvertError extends Error {}

export function parse(source) {
  const codes = [];
  const masked = source.replace(SHORTCODE, (_, name, args) => {
    codes.push({ name, args: [...args.matchAll(/"([^"]*)"/g)].map((m) => m[1]) });
    return `\u0000${codes.length - 1}\u0000`;
  });
  const root = { tag: '#root', attrs: {}, children: [], parent: null };
  let at = root;
  const re = /<!--[\s\S]*?-->|<\/([a-z0-9]+)\s*>|<([a-z0-9]+)((?:\s+[^\s=>\/]+(?:=(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*\/?>|[^<]+/gi;
  for (const m of masked.matchAll(re)) {
    const [all, close, open, attrText] = m;
    if (all.startsWith('<!--')) continue;
    if (close) {
      let n = at;
      while (n && n.tag !== close.toLowerCase()) n = n.parent;
      if (!n) throw new ConvertError(`</${close}> closes nothing`);
      at = n.parent;
    } else if (open) {
      const attrs = {};
      for (const a of (attrText || '').matchAll(/([^\s=>\/]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) attrs[a[1]] = a[2] ?? a[3] ?? a[4] ?? '';
      const el = { tag: open.toLowerCase(), attrs, children: [], parent: at };
      at.children.push(el);
      if (!VOID.has(el.tag)) at = el;
    } else {
      at.children.push({ text: all, parent: at });
    }
  }
  root.codes = codes;
  return root;
}

const rootOf = (n) => { while (n.parent) n = n.parent; return n; };

// The shortcodes in a piece of text or an attribute, in order.
export function codes(node, value) {
  return [...value.matchAll(/\u0000(\d+)\u0000/g)].map((m) => rootOf(node).codes[+m[1]]);
}

function compound(s) {
  const c = { tag: null, classes: [], id: null, attrs: [] };
  for (const m of s.matchAll(/([.#]?)([\w-]+)|\[([\w-]+)(?:="([^"]*)")?\]/g)) {
    if (m[3]) c.attrs.push([m[3], m[4]]);
    else if (m[1] === '.') c.classes.push(m[2]);
    else if (m[1] === '#') c.id = m[2];
    else c.tag = m[2];
  }
  return c;
}

const classes = (el) => (el.attrs?.class || '').split(/\s+/).filter(Boolean);

function matches(el, c) {
  if (!el.tag || el.tag === '#root') return false;
  if (c.tag && el.tag !== c.tag) return false;
  if (c.id && el.attrs.id !== c.id) return false;
  const cl = classes(el);
  if (!c.classes.every((x) => cl.includes(x))) return false;
  return c.attrs.every(([k, v]) => k in el.attrs && (v === undefined || el.attrs[k] === v));
}

function matchesChain(el, chain) {
  const [last, ...rest] = [...chain].reverse();
  if (!matches(el, last.c)) return false;
  let n = el, comb = last.comb;
  for (const step of rest) {
    if (comb === '>') { n = n.parent; if (!n || !matches(n, step.c)) return false; }
    else { do n = n.parent; while (n && !matches(n, step.c)); if (!n) return false; }
    comb = step.comb;
  }
  return true;
}

function chainOf(selector) {
  const parts = selector.trim().replace(/\s*>\s*/g, ' > ').split(/\s+/);
  const chain = [];
  let comb = ' ';
  for (const p of parts) {
    if (p === '>') { comb = '>'; continue; }
    chain.push({ c: compound(p), comb });
    comb = ' ';
  }
  return chain;
}

function* descendants(node) {
  for (const ch of node.children || []) {
    if (!ch.tag) continue;
    yield ch;
    yield* descendants(ch);
  }
}

export function all(node, selector) {
  const out = [];
  for (const sel of selector.split(',')) {
    const chain = chainOf(sel);
    for (const el of descendants(node)) if (matchesChain(el, chain) && isInside(el, node)) out.push(el);
  }
  return out;
}

const isInside = (el, node) => { for (let n = el.parent; n; n = n.parent) if (n === node) return true; return false; };

export function one(node, selector, { optional = false } = {}) {
  const found = all(node, selector);
  if (found.length > 1) throw new ConvertError(`${found.length} elements match "${selector}"`);
  if (!found.length) { if (optional) return null; throw new ConvertError(`nothing matches "${selector}"`); }
  return found[0];
}

export const has = (node, selector) => all(node, selector).length > 0;
export const children = (el) => el.children.filter((c) => c.tag);

export function attr(el, name, { optional = false } = {}) {
  if (!(name in el.attrs)) { if (optional) return undefined; throw new ConvertError(`<${el.tag}> has no ${name}`); }
  return el.attrs[name];
}

// An element's words, with the markup a dealer's text may carry: *red*, **bold**, _italic_, [a link](address) and a new line. A link
// to another website opens in a new tab; [a link](address)^ marks any other link that does. codes turns the shortcodes it names into
// words, such as {phone}.
export function rich(el, { codes: allowed = {} } = {}) {
  const walk = (nodes) => nodes.map((n) => {
    if (!n.tag) {
      const t = n.text.replace(/\u0000(\d+)\u0000/g, (m, i) => {
        const code = rootOf(n).codes[+i];
        if (!(code.name in allowed)) throw new ConvertError(`a shortcode inside a text: ${n.text.trim().slice(0, 60)}`);
        return `\u0001${allowed[code.name](code)}\u0001`;
      });
      return t.replace(/\s+/g, ' ').replace(/\\/g, '\\\\').replace(/\*/g, '\\*').replace(/\[/g, '\\[');
    }
    const cl = classes(n);
    if (n.tag === 'br') return '\n';
    if (n.tag === 'strong' && !Object.keys(n.attrs).length) return `**${walk(n.children)}**`;
    if (n.tag === 'em' && !Object.keys(n.attrs).length) return `_${walk(n.children)}_`;
    if (n.tag === 'span' && cl.length === 1 && cl[0] === 'red' && Object.keys(n.attrs).length === 1) return `*${walk(n.children)}*`;
    if (n.tag === 'a' && !n.attrs.class) {
      const href = n.attrs.href || '';
      const blank = JSON.stringify(n.attrs) === JSON.stringify({ href, rel: 'noopener noreferrer', target: '_blank' });
      if (!blank && JSON.stringify(n.attrs) !== JSON.stringify({ href })) throw new ConvertError(`a link with other attributes: ${JSON.stringify(n.attrs)}`);
      if (!blank && /^https?:/.test(href)) throw new ConvertError(`a link to another website that opens in the same tab: ${href}`);
      return `[${walk(n.children)}](${href})${blank && !/^https?:/.test(href) ? '^' : ''}`;
    }
    throw new ConvertError(`<${n.tag}${cl.length ? '.' + cl.join('.') : ''}> inside a text`);
  }).join('');
  return walk(el.children).replace(/ ?\n ?/g, '\n').trim().replace(/\u0001([^\u0001]*)\u0001/g, '$1');
}

// The one shortcode an element holds, such as {{< icon "money" >}}.
export function shortcode(node, name) {
  const found = [];
  const look = (n) => { for (const c of n.children || []) { if (!c.tag) found.push(...codes(n, c.text)); else look(c); } };
  look(node);
  const of = found.filter((c) => c.name === name);
  if (of.length > 1) throw new ConvertError(`${of.length} ${name} shortcodes`);
  return of[0] || null;
}

// The address in an href, which may be a model's page: {{< model-link "rav4-hev" >}}#prices.
export function href(el) {
  const value = attr(el, 'href');
  const [code] = codes(el, value);
  if (!code) return { link: value };
  if (code.name !== 'model-link') throw new ConvertError(`${code.name} in an href`);
  const rest = value.replace(/\u0000\d+\u0000/, '');
  if (rest && !rest.startsWith('#')) throw new ConvertError(`a model link followed by ${rest}`);
  return { model: code.args[0], ...(rest ? { anchor: rest.slice(1) } : {}) };
}
