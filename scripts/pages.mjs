// For the move: takes each page of the old repo apart into its data, the words, pictures, buttons and lists the template's layout
// for that page draws (layouts/_partials/content/<page>.html). What the layout writes the same for every dealer is left out; the
// compare then shows that the page built from the data is the old page.
import { all, attr, children, ConvertError, href, one, parse, rich, shortcode } from './html.mjs';
import { frontMatter } from './yaml.mjs';

const classes = (el) => (el.attrs.class || '').split(/\s+/).filter(Boolean);
const textContent = (el) => (el.tag ? el.children.map(textContent).join('') : el.text);

export const image = (img) => ({
  src: attr(img, 'src'),
  ...(img.parent?.tag === 'picture' ? { mobile: attr(one(img.parent, 'source'), 'srcset') } : {}),
  alt: attr(img, 'alt'),
  width: +attr(img, 'width'),
  height: +attr(img, 'height'),
});

export function button(el, { plain = false, outline = false } = {}) {
  const icon = shortcode(el, 'icon')?.args[0];
  const label = plain ? rich(el, { codes: { icon: () => '' } }) : rich(one(el, 'span'));
  const b = { label, ...(icon ? { icon } : {}), ...(outline && classes(el).includes('btn--outline') ? { outline: true } : {}) };
  if (el.tag === 'a') return { ...b, ...href(el) };
  if ('data-open' in el.attrs) {
    return { ...b, open: attr(el, 'data-open').replace(/^promo-/, ''), ...(el.attrs['aria-label'] ? { aria: el.attrs['aria-label'] } : {}) };
  }
  if ('data-dialog' in el.attrs) {
    const payload = el.attrs['data-payload'];
    if (payload && payload !== '{"generalTicketType":"PartInquiry"}') throw new ConvertError(`a button's payload ${payload}`);
    const optional = (name, key) => (el.attrs[name] ? { [key]: el.attrs[name] } : {});
    return {
      ...b,
      dialog: attr(el, 'data-dialog'),
      ...optional('data-title', 'title'),
      ...optional('data-submit', 'submit'),
      source: attr(el, 'data-source-form'),
      ...optional('data-subject', 'subject'),
      ...(payload ? { part: true } : {}),
    };
  }
  throw new ConvertError(`a button that is neither a link nor a form: ${JSON.stringify(el.attrs)}`);
}

// Paragraphs, lists and headings in a row, as in a legal page or a promotion's terms.
export function blocks(el) {
  for (const n of el.children) if (!n.tag && n.text.trim()) throw new ConvertError(`text outside a paragraph: ${n.text.trim().slice(0, 60)}`);
  return children(el).map((c) => {
    const cl = classes(c);
    if (cl.some((x) => x !== 'gap')) throw new ConvertError(`<${c.tag} class="${c.attrs.class}"> in a text`);
    const gap = cl.includes('gap') ? { gap: true } : {};
    if (c.tag === 'p') return { text: rich(c), ...gap };
    if (c.tag === 'h2' && !cl.length) return { heading: rich(c) };
    if (c.tag === 'ul' || c.tag === 'ol') {
      const items = children(c).map((li) => { if (li.tag !== 'li') throw new ConvertError(`<${li.tag}> in a list`); return rich(li); });
      return { [c.tag === 'ul' ? 'list' : 'numbered']: items, ...gap };
    }
    throw new ConvertError(`<${c.tag}> in a text`);
  });
}

export const text = (node, selector) => rich(one(node, selector));
export const section = (doc, id) => one(doc, `section#${id}`);
const steps = (node) => all(node, '.steps li').map((li) => ({ title: text(li, 'h3'), text: text(li, 'p') }));
const form = (node, card) => ({ title: text(node, `${card} h3`), subtitle: text(node, `${card} > p`), button: text(node, `${card} [data-form-submit] span`) });

// The two buttons of a banner: the first on a computer is the main one, the other an outline.
function pair(node, selector) {
  const [primary, secondary] = all(node, selector);
  return { primary: button(primary), secondary: button(secondary) };
}

function details(dialog) {
  const body = one(dialog, '.promo-panel-body');
  const [ended, ...rest] = children(body);
  const hasEnded = classes(ended).includes('promo-ended');
  const parts = hasEnded ? rest : [ended, ...rest];
  const prose = parts.find((c) => classes(c).includes('promo-prose'));
  const contact = parts.find((c) => c.tag === 'p');
  if (parts.length !== [prose, contact].filter(Boolean).length) throw new ConvertError('a promotion with other parts');
  return {
    title: text(dialog, 'h2[id]'),
    ...(hasEnded ? { ended: rich(ended) } : {}),
    ...(prose ? { body: blocks(prose) } : {}),
    ...(contact ? { contact: rich(contact, { codes: { branch: (c) => `{${c.args[0]}}` } }) } : {}),
  };
}

function article(doc) {
  const head = one(doc, 'section.article-head');
  return {
    heading: { title: text(head, 'h1'), lead: blocks(one(head, '.article-lead')) },
    sections: all(doc, 'section.article').map((s) => ({ id: attr(s, 'id'), title: text(s, '.heading h2'), body: blocks(one(s, '.article-body')) })),
  };
}

const PAGES = {
  home(doc) {
    const hero = section(doc, 'hero');
    const texts = all(hero, '.hero-text');
    const ctas = all(hero, '.hero-cta');
    const slides = all(hero, '.hero-slide').map((s, i) => ({
      title: text(texts[i], 'h1 > span, h2 > span'),
      text: text(texts[i], '.hero-desc p'),
      image: image(one(s, 'img')),
      button: button(one(ctas[i], '.btn')),
    }));
    const td = section(doc, 'test-drive');
    const about = section(doc, 'about');
    const offers = section(doc, 'offers');
    const reviews = section(doc, 'testimonials');
    return {
      hero: { slides },
      models: { title: text(section(doc, 'models'), 'h2') },
      testdrive: { title: text(td, '.heading h2'), image: image(one(td, '.booking-img')), steps: steps(td), form: form(td, '.booking-card') },
      about: { title: text(about, '.heading h2'), text: text(about, '.heading-desc p') },
      offers: {
        title: text(offers, '.heading h2'),
        image: image(one(offers, '.offers-car')),
        items: all(offers, 'article.offer').map((a) => ({ title: text(a, 'h3'), text: text(a, 'p'), button: button(one(a, '.btn')) })),
      },
      testimonials: {
        title: text(reviews, 'h2'),
        label: attr(one(reviews, '.carousel'), 'aria-label'),
        items: all(reviews, '.review').map((f) => ({ photo: image(one(f, '.review-photo')), name: text(f, 'figcaption'), text: text(f, 'blockquote') })),
      },
    };
  },

  models(doc) {
    const hero = section(doc, 'hero');
    const best = section(doc, 'bestsellers');
    const grid = section(doc, 'all-models');
    const c = section(doc, 'consultation');
    return {
      hero: { title: text(hero, 'h1'), text: text(hero, '.models-hero-desc'), button: button(one(hero, '.models-hero-copy .btn')), finder: text(hero, '.finder h2') },
      bestsellers: { title: text(best, 'h2'), models: shortcode(best, 'model-bestsellers').args },
      grid: { title: text(grid, 'h2'), text: text(grid, '.heading-desc p') },
      consultation: { image: image(one(c, '.inquiry-img')), title: text(c, 'h2'), subtitle: text(c, '.inquiry-sub'), button: text(c, '[data-form-submit] span') },
    };
  },

  '404'(doc) {
    const s = section(doc, 'not-found');
    return { notfound: { title: text(s, 'h1'), text: text(s, 'p'), button: rich(one(s, 'a.btn')) } };
  },

  promotions(doc) {
    const hero = section(doc, 'hero');
    const texts = all(hero, '.promo-hero-text');
    const slides = all(hero, '.promo-slide').map((s, i) => {
      const t = texts[i];
      const id = attr(t, 'data-promo').replace(/^promo-/, '');
      return {
        id,
        title: text(t, 'h1, h2'),
        text: text(t, '.promo-hero-desc'),
        image: image(one(s, 'img')),
        button: attr(t, 'data-cta'),
        details: details(one(doc, `div#promo-${id}`)),
      };
    });
    const deals = section(doc, 'deals');
    const fb = section(doc, 'feedback');
    return {
      hero: { label: attr(hero, 'aria-label'), slides },
      deals: {
        title: text(deals, '.heading h2'),
        text: text(deals, '.heading-desc p'),
        items: all(deals, 'article.design-viewer').map((a) => {
          const value = one(a, '.deal-value');
          const small = one(value, 'small', { optional: true });
          return {
            title: text(a, '.calc-step b'),
            photos: all(a, '.design-stage img').map(image),
            eyebrow: text(a, '.deal-eyebrow'),
            value: rich({ ...value, children: value.children.filter((n) => n !== small) }),
            ...(small ? { [value.children.find((n) => n.tag || n.text.trim()) === small ? 'prefix' : 'suffix']: rich(small) } : {}),
            note: text(a, '.deal-note'),
            checks: all(a, '.design-checks li span').map((s) => rich(s)),
            button: button(one(a, '.deal-text .btn'), { outline: true }),
          };
        }),
      },
      feedback: { title: text(fb, 'h2'), text: blocks(one(fb, '.feedback-quote .paragraph')), form: form(fb, '.feedback-card') },
    };
  },

  service(doc) {
    const hero = section(doc, 'hero');
    const sv = section(doc, 'services');
    const featured = one(sv, '.mosaic-card--featured');
    const w = section(doc, 'warranty');
    const parts = section(doc, 'parts');
    const cards = all(parts, 'article.lineup-card');
    const bk = section(doc, 'booking');
    return {
      hero: {
        image: image(one(hero, '.banner-img img')),
        title: text(hero, 'h1'),
        text: text(hero, '.national-desc'),
        links: all(one(hero, '.packed .highlights'), 'a').map((a) => ({ label: rich(a), link: attr(a, 'href') })),
        button: button(one(hero, '.banner-ctas .btn')),
        badge: image(one(hero, '.service-badge img')),
      },
      services: {
        title: text(sv, '.heading h2'),
        text: text(sv, '.heading-desc p'),
        featured: { image: image(one(featured, 'img')), tag: text(featured, '.mosaic-card-tag'), title: text(featured, 'h3'), button: button(one(featured, '.btn')) },
        items: all(sv, '.carousel article.mosaic-card').map((c) => ({ image: image(one(c, 'img')), title: text(c, 'h3'), text: text(c, '.mosaic-card-desc') })),
      },
      warranty: { image: image(one(w, '.reasons-img img')), title: text(w, 'h2'), steps: steps(w) },
      parts: {
        title: text(parts, '.heading h2'),
        text: text(parts, '.heading-desc p'),
        pricelabel: rich(all(cards[0], '.lineup-price span')[0]),
        items: cards.map((c) => ({
          image: image(one(c, 'img')),
          title: text(c, 'h3'),
          price: rich(all(c, '.lineup-price span')[1]),
          text: text(c, '.lineup-card-desc'),
          button: button(one(c, '.btn')),
        })),
      },
      booking: { title: text(bk, '.heading h2'), steps: steps(bk), form: form(bk, '.booking-card') },
    };
  },

  about(doc) {
    const hero = section(doc, 'hero');
    const h = section(doc, 'history');
    const photos = all(h, '.timeline-slide img');
    const j = section(doc, 'journey');
    const t = section(doc, 'team');
    const panels = all(t, '.faces');
    const w = section(doc, 'why');
    const journey = all(j, 'ol.journey > li').map((li) => {
      const [photo, badge] = all(li, '.journey-photo img');
      return {
        title: text(li, 'h3'),
        text: text(li, '.journey-text p'),
        button: button(one(li, '.journey-more'), { plain: true }),
        photo: image(photo),
        ...(badge ? { badge: image(badge) } : {}),
      };
    });
    const opens = journey.map((x) => x.button.open).filter(Boolean);
    const dialogs = all(doc, 'div.dialog').map((d) => attr(d, 'id').replace(/^promo-/, ''));
    if (JSON.stringify(dialogs) !== JSON.stringify(opens)) throw new ConvertError(`promotions ${dialogs} opened by ${opens}`);
    return {
      hero: { image: image(one(hero, '.banner-img img')), title: text(hero, 'h1'), text: text(hero, '.national-desc p'), ...pair(hero, '.national-ctas .btn') },
      history: {
        title: text(h, '.heading h2'),
        events: all(h, '.timeline-story').map((st, i) => ({
          year: +textContent(one(st, 'h3')).match(/\d{4}/)[0],
          title: text(st, 'h4'),
          text: blocks(one(st, '.paragraph')),
          image: image(photos[i]),
        })),
      },
      journey: { title: text(j, '.heading h2'), text: text(j, '.heading-desc p'), steps: journey },
      team: {
        title: text(t, 'h2'),
        text: text(t, '.life-lead p'),
        groups: all(t, '.face-tab').map((tab, i) => ({
          name: rich(tab),
          people: all(panels[i], 'article.face').map((f) => ({ photo: image(one(f, '.face-img')), name: text(f, '.face-name'), text: text(f, '.face-desc'), role: text(f, '.face-role') })),
        })),
      },
      why: {
        title: text(w, '.heading h2'),
        text: text(w, '.heading-desc p'),
        items: all(w, 'article.outset-card').map((c) => ({ image: image(one(c, 'img')), title: text(c, 'h3'), text: text(c, 'p') })),
      },
    };
  },

  contacts(doc) {
    const hero = section(doc, 'hero');
    const br = section(doc, 'branches');
    const f = section(doc, 'faq');
    const toggle = one(f, '.faq-toggle .btn');
    const s = section(doc, 'support-form');
    const [intro, note] = all(s, '.feedback-notes > .paragraph');
    return {
      hero: { image: image(one(hero, '.banner-img img')), title: text(hero, 'h1 > span'), text: text(hero, '.dual-hero-eyebrow'), ...pair(hero, '.packed.banner-ctas .btn') },
      branches: { title: text(br, '.heading h2'), text: text(br, '.heading-desc p') },
      faq: {
        title: text(f, '.heading h2'),
        items: all(f, 'ol.faq-list > li').map((li) => ({ question: text(li, 'h3'), answer: text(li, '.faq-row p') })),
        more: attr(toggle, 'data-more'),
        less: attr(toggle, 'data-less'),
      },
      support: {
        title: text(s, 'h2'),
        text: text(intro, 'p'),
        note: blocks(note),
        form: form(s, '.feedback-card'),
        options: { label: text(s, '.options-label'), buttons: all(s, '.options-buttons .btn').map((b) => button(b)) },
      },
    };
  },

  'legal-information': article,
  'privacy-policy': article,
};

const NAMES = { '_index': 'home', 'models/_index': 'models' };

// The page's name in the template: home, models, service, ...
export const pageName = (rel) => {
  const base = rel.replace(/\.[a-z]{2}\.(html|md)$/, '');
  return NAMES[base] ?? base;
};

function split(source) {
  const m = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) throw new ConvertError('no front matter');
  const meta = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (!kv) throw new ConvertError(`front matter line ${line}`);
    const v = kv[2];
    meta[kv[1]] = v.startsWith('"') ? JSON.parse(v) : v === 'true' ? true : v === 'false' ? false : v;
  }
  return { meta, body: source.slice(m[0].length) };
}

// Turns a page of the old repo into its data. Returns null for a page whose layout isn't written yet.
export function convert(rel, source) {
  const make = PAGES[pageName(rel)];
  if (!make) return null;
  const { meta, body } = split(source);
  try {
    return frontMatter({ ...meta, ...make(parse(body)) });
  } catch (e) {
    if (e instanceof ConvertError) throw new ConvertError(`${rel}: ${e.message}`);
    throw e;
  }
}
