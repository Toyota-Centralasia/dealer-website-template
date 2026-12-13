// Writes data as YAML that people can read and agents can edit: plain words where YAML allows them, a block for text with
// line breaks, quotes otherwise. Only what the pages need: maps, lists, strings, numbers and true or false.
const plain = (s) =>
  /^[^\s\-?:,[\]{}#&*!|>'"%@`][^\n]*$/.test(s) && !/[\s]$/.test(s) && !/: |\s#|:$/.test(s) &&
  !/^(true|false|yes|no|on|off|null|~|[-+]?(\d[\d_]*(\.\d*)?|\.\d+)([eE][-+]?\d+)?|0x[\da-fA-F]+|\d{4}-\d\d-\d\d.*)$/i.test(s);

function scalar(v, indent) {
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  const s = String(v);
  if (s.includes('\n') && !/^\s|\s$/.test(s) && !/[ \t]\n/.test(s) && !s.includes('\r')) {
    return `|-\n${s.split('\n').map((l) => (l ? indent + l : '')).join('\n')}`;
  }
  return plain(s) ? s : JSON.stringify(s);
}

const isMap = (v) => v && typeof v === 'object' && !Array.isArray(v);
const empty = (v) => v === undefined || v === null;

export function yaml(value, indent = '') {
  const lines = [];
  for (const [k, v] of Object.entries(value)) {
    if (empty(v)) continue;
    if (Array.isArray(v)) {
      if (!v.length) { lines.push(`${indent}${k}: []`); continue; }
      lines.push(`${indent}${k}:`);
      for (const item of v) lines.push(listItem(item, `${indent}  `));
    } else if (isMap(v)) {
      lines.push(`${indent}${k}:`, yaml(v, `${indent}  `).replace(/\n$/, ''));
    } else {
      lines.push(`${indent}${k}: ${scalar(v, `${indent}  `)}`);
    }
  }
  return lines.length ? `${lines.join('\n')}\n` : '';
}

function listItem(item, indent) {
  if (isMap(item)) {
    const body = yaml(item, `${indent}  `).replace(/\n$/, '');
    return `${indent}- ${body.slice(indent.length + 2)}`;
  }
  if (Array.isArray(item)) return `${indent}- ${JSON.stringify(item)}`;
  return `${indent}- ${scalar(item, `${indent}  `)}`;
}

export const frontMatter = (data, body = '') => `---\n${yaml(data)}---\n${body}`;
