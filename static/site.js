// The dealer sites' behaviour, the same file in every dealer's folder: menus, dialogs, carousels, the Toyota button's edge light, the Tickets forms, and each component below.

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
// The texts this file writes, in the page's language: i18n/<language>.toml, passed by all.html.
const texts = JSON.parse(document.body.dataset.texts || '{}');
const ICON = {
  left: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 19-7-7 7-7M19 12H5"/></svg>',
  right: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M12 5l7 7-7 7"/></svg>',
  x: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  spinner: '<svg class="spinner" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>',
};

// ---- Menus: a [data-drop] opens its panel from its trigger. Escape, a click elsewhere or scrolling 40px closes it.
function setDrop(drop, open) {
  if (open === drop.classList.contains('is-open')) return;
  drop.classList.toggle('is-open', open);
  const button = $('.drop-trigger', drop);
  button.setAttribute('aria-expanded', String(open));
  if (button.dataset.labelOpen) button.setAttribute('aria-label', open ? button.dataset.labelClose : button.dataset.labelOpen);
  if (open) drop.openedAt = scrollY;
  else $$('.tree.is-open', drop).forEach((tree) => setTree(tree, false));
}
const openDrops = () => $$('[data-drop].is-open');
$$('[data-drop]').forEach((drop) => {
  $('.drop-trigger', drop).addEventListener('click', () => {
    const open = !drop.classList.contains('is-open');
    openDrops().forEach((other) => other !== drop && setDrop(other, false));
    setDrop(drop, open);
  });
  // Tabbing out of an open menu closes it.
  drop.addEventListener('focusout', (e) => { if (e.relatedTarget && !drop.contains(e.relatedTarget)) setDrop(drop, false); });
  drop.addEventListener('click', (e) => { if (e.target.closest('a')) setDrop(drop, false); });
});
document.addEventListener('click', (e) => openDrops().forEach((drop) => !drop.contains(e.target) && setDrop(drop, false)));
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  openDrops().forEach((drop) => { const inside = drop.contains(document.activeElement); setDrop(drop, false); if (inside) $('.drop-trigger', drop).focus(); });
});
addEventListener('scroll', () => openDrops().forEach((drop) => Math.abs(scrollY - drop.openedAt) > 40 && setDrop(drop, false)), { passive: true });

// A branch of the burger menu: it opens to its own height, and everything under it closes with it.
function setTree(tree, open) {
  tree.classList.toggle('is-open', open);
  $('.tree-toggle', tree).setAttribute('aria-expanded', String(open));
  if (!open) $$('.tree.is-open', tree).forEach((inner) => setTree(inner, false));
}
$$('.tree-toggle').forEach((button) => button.addEventListener('click', () => { const tree = button.closest('.tree'); setTree(tree, !tree.classList.contains('is-open')); }));

// The models menu shows one category at a time.
$$('.mega-tabs [data-category]').forEach((tab) => tab.addEventListener('click', () => {
  const mega = tab.closest('.mega');
  $$('.mega-tabs [data-category]', mega).forEach((t) => t.setAttribute('aria-pressed', String(t === tab)));
  $$('.mega-model', mega).forEach((m) => { m.hidden = m.dataset.category !== tab.dataset.category; });
}));

// ---- Sticky header: past 300px it slides in while scrolling up and out while scrolling down.
const sticky = $('[data-sticky]');
if (sticky) {
  let last = scrollY;
  addEventListener('scroll', () => {
    const y = scrollY, diff = y - last;
    last = y;
    if (y >= 300 && Math.abs(diff) <= 6) return;
    const show = y >= 300 && diff < 0;
    if (show === sticky.classList.contains('is-shown')) return;
    sticky.classList.toggle('is-shown', show);
    sticky.inert = !show;
    if (!show) $$('[data-drop]', sticky).forEach((drop) => setDrop(drop, false));
  }, { passive: true });
}

// ---- Leaving for another page of the site covers the screen with the Toyota loader until that page arrives.
document.addEventListener('click', (e) => {
  const link = e.target.closest('a[href]');
  if (!link || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || link.target === '_blank' || link.hasAttribute('download')) return;
  if (link.origin !== location.origin || (link.pathname === location.pathname && link.search === location.search)) return;
  document.body.insertAdjacentHTML('beforeend', `<div class="page-loader" role="status"><div><img src="https://media.toyota-centralasia.com/dealer-websites/shared/site/toyota-icon.avif" alt="" width="150" height="105">${ICON.spinner}<span class="sr-only">${texts.loading}</span></div></div>`);
});
addEventListener('pageshow', (e) => { if (e.persisted) $$('.page-loader').forEach((l) => l.remove()); });
// The browser fetches a page as soon as a link to it is pointed at, so the loader is short.
if (HTMLScriptElement.supports?.('speculationrules')) {
  const rules = document.createElement('script');
  rules.type = 'speculationrules';
  rules.textContent = JSON.stringify({ prefetch: [{ where: { href_matches: '/*' }, eagerness: 'moderate' }] });
  document.head.append(rules);
}

// ---- The Toyota button: four edge lights that run round it on hover, and a spinner while it works.
const glow = (btn) => $('.btn-glow', btn) || btn.insertAdjacentHTML('beforeend', '<span class="btn-glow" aria-hidden="true"><i></i><i></i><i></i><i></i></span>');
$$('.btn').forEach(glow);
function setBusy(btn, busy) {
  if (busy && !$('.btn-spin', btn)) { btn.insertAdjacentHTML('beforeend', `<span class="btn-spin">${ICON.spinner}</span>`); void btn.offsetWidth; }
  btn.classList.toggle('is-busy', busy);
  btn.setAttribute('aria-busy', String(busy));
  btn.disabled = busy;
}

// ---- Dialogs: a .dialog[hidden] with a [data-close] overlay and a .dialog-panel. They fade and zoom in and out, hold
// the page still behind them, keep the keyboard inside, close on Escape and give the focus back. Not <dialog>:
// its top layer would cover Google reCAPTCHA's challenge, which the Tickets forms open on the page itself.
const dialogs = [];
let lockGap = 0;
function setPage(held) {
  const root = document.documentElement;
  if (held) lockGap = innerWidth - root.clientWidth;
  root.style.setProperty('--lock-gap', held ? `${lockGap}px` : '0px');
  root.classList.toggle('is-locked', held);
}
function coverPage() {
  const top = dialogs.at(-1);
  for (const el of document.body.children) {
    // The Tickets forms put their own answer dialog (a custom element) and reCAPTCHA's challenge on the page: both stay usable.
    if (/^(SCRIPT|STYLE|LINK)$|-/.test(el.tagName) || el.querySelector?.('iframe[src*="recaptcha"]') || el.matches('.grecaptcha-badge')) continue;
    if (el === sticky && !top) { el.inert = !el.classList.contains('is-shown'); continue; }
    el.inert = !!top && el !== top;
  }
}
function openDialog(dialog, { opener = document.activeElement, canClose = () => true, onClose } = {}) {
  if (dialogs.includes(dialog)) return;
  // A dialog inside a section would be held by that section's own stacking and transforms.
  if (dialog.parentElement !== document.body) document.body.append(dialog);
  Object.assign(dialog, { opener, canClose, onClose });
  dialogs.push(dialog);
  dialog.hidden = false;
  dialog.classList.remove('is-closing');
  if (dialogs.length === 1) setPage(true);
  coverPage();
  const panel = $('.dialog-panel', dialog);
  panel.scrollTop = 0;
  panel.focus({ preventScroll: true });
  document.dispatchEvent(new Event('dialogs'));
}
function closeDialog(dialog) {
  const at = dialogs.indexOf(dialog);
  if (at < 0 || !dialog.canClose()) return;
  dialogs.splice(at, 1);
  dialog.classList.add('is-closing');
  if (!dialogs.length) setPage(false);
  coverPage();
  document.dispatchEvent(new Event('dialogs'));
  dialog.opener?.focus?.({ preventScroll: true });
  const done = () => { if (dialogs.includes(dialog)) return; dialog.hidden = true; dialog.classList.remove('is-closing'); dialog.onClose?.(); };
  const panel = $('.dialog-panel', dialog);
  const running = panel.getAnimations();
  if (running.length) Promise.allSettled(running.map((a) => a.finished)).then(done); else done();
}
document.addEventListener('click', (e) => {
  const close = e.target.closest('.dialog [data-close]');
  if (close) return closeDialog(close.closest('.dialog'));
  const opener = e.target.closest('[data-open]');
  if (opener) { const dialog = document.getElementById(opener.dataset.open); if (dialog) openDialog(dialog, { opener }); }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && dialogs.length) closeDialog(dialogs.at(-1)); });
// Tab goes round inside the top dialog.
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Tab' || !dialogs.length) return;
  const panel = $('.dialog-panel', dialogs.at(-1));
  const stops = $$('a[href], button, input, select, textarea, iframe, [tabindex="0"]', panel).filter((el) => !el.disabled && el.tabIndex >= 0 && el.offsetWidth && getComputedStyle(el).visibility === 'visible');
  const at = document.activeElement, first = stops[0] || panel, last = stops.at(-1) || panel;
  if (at !== (e.shiftKey ? first : last) && !(e.shiftKey && at === panel)) return;
  e.preventDefault();
  (e.shiftKey ? last : first).focus();
});
// iOS scrolls the page behind unless the finger is on something in the dialog that scrolls.
document.addEventListener('touchmove', (e) => {
  if (!dialogs.length || e.touches.length > 1 || !e.cancelable) return;
  const top = dialogs.at(-1);
  for (let el = e.target; el instanceof Element && top.contains(el); el = el.parentElement) if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY)) return;
  e.preventDefault();
}, { passive: false });

// ---- Carousels: one engine for every swipeable row. The physics (a target the track springs to, its friction and its
// flick distances) are Embla's, which the Next.js site used, so a swipe feels the same.
// A .carousel view holds one .carousel-track of slides.
// align: center|start. loop: endless. contain: no empty space at the ends (not with loop). free: coasts, no snapping.
// when: only while this media query matches; otherwise the slides keep their own layout. fade: slides cross-fade in place. drift: pixels a frame it moves by itself, pausing while held.
function carousel(view, { align = 'center', loop = false, contain = true, duration = 25, free = false, fade = false, drift = 0, start = 0, keys = true, when = null } = {}) {
  const track = view.firstElementChild;
  const slides = [...track.children];
  const listeners = {};
  const on = (name, fn) => { (listeners[name] ||= []).push(fn); return api; };
  const emit = (name) => (listeners[name] || []).forEach((fn) => fn(api));
  let snaps = [], offsets = [], sizes = [], viewSize = 0, contentSize = 0, max = 0, min = 0, looping = loop, snapSlides = [];
  let loc = 0, prev = 0, target = 0, velocity = 0, dur = duration, friction = .68, index = 0, before = 0, frame = 0, clock = 0, lag = 0;
  let held = false, isMouse = false, lockedAxis = false, noClick = false, startX = 0, startY = 0, track0 = null, track1 = null, driftWait = 0, drifting = false, over = false;
  let opacity = [], fadeSpeed = 0, fadePair = false, dragged = 0;

  function measure() {
    viewSize = track.clientWidth;
    const origin = track.offsetLeft;
    const rects = slides.map((s) => ({ left: s.offsetLeft - origin, width: s.offsetWidth }));
    if (!rects.length) return;
    sizes = rects.map((r) => r.width);
    offsets = rects.map((r) => r.left);
    const endGap = parseFloat(getComputedStyle(slides.at(-1)).marginInlineEnd) || 0;
    contentSize = offsets.at(-1) + sizes.at(-1) + endGap;
    const ease = (n) => (align === 'start' ? 0 : align === 'end' ? viewSize - n : (viewSize - n) / 2);
    const aligned = rects.map((r) => -r.left + ease(r.width));
    looping = loop && contentSize - Math.max(...sizes) >= viewSize - .1;
    snapSlides = aligned.map((_, i) => [i]);
    if (!looping && contain) {
      const low = -contentSize + viewSize;
      if (contentSize <= viewSize + 2) { snaps = [0]; snapSlides = [slides.map((_, i) => i)]; } else {
        const bound = aligned.map((s, i) => (i === 0 ? 0 : i === aligned.length - 1 ? low : Math.abs(low - clamp(s, low, 0)) <= 1 ? low : Math.abs(clamp(s, low, 0)) <= 1 ? 0 : clamp(s, low, 0)));
        const from = bound.lastIndexOf(bound[0]), to = bound.indexOf(bound.at(-1)) + 1;
        snaps = bound.slice(from, to);
        snapSlides = snaps.map((_, i) => slides.map((__, k) => k).filter((k) => (i === 0 ? k <= from : i === snaps.length - 1 ? k >= from + i : k === from + i)));
      }
    } else snaps = aligned;
    max = snaps[0];
    min = looping ? max - contentSize : snaps.at(-1);
  }
  const wrap = (n) => (looping ? n - contentSize * Math.ceil((n - max) / contentSize) : n);
  const shortest = (d, dir = 0) => {
    if (!looping) return d;
    const all = [d, d + contentSize, d - contentSize];
    const fit = dir ? all.filter((v) => Math.sign(v) === dir) : all;
    return (fit.length ? fit : all).reduce((a, b) => (Math.abs(b) < Math.abs(a) ? b : a));
  };
  // The stop nearest to a place on the track, and how far it is to go there (or, unsnapped, to the place itself).
  const within = (at) => (looping ? wrap(at) : clamp(at, min, max));
  const nearest = (at) => { const p = within(at); let best = 0; snaps.forEach((s, i) => { if (Math.abs(shortest(s - p)) < Math.abs(shortest(snaps[best] - p))) best = i; }); return best; };
  const byDistance = (distance, snap) => {
    const at = target + distance, i = nearest(at);
    if (!snap || (!looping && (at > max || at < min))) return [distance, i];
    return [distance + shortest(snaps[i] - within(at)), i];
  };
  const step = (i) => (looping ? ((i % snaps.length) + snaps.length) % snaps.length : clamp(i, 0, snaps.length - 1));

  function go(i, dir, jump) {
    const distance = shortest(snaps[i] - target, dir);
    if (jump) { dur = 0; } else { dur = duration; friction = .68; }
    glide(distance, i);
  }
  function glide(distance, i) {
    target += distance;
    if (i !== index) { before = index; index = i; if (fade) { fadeSpeed = dur ? 0 : 1; fadePair = true; if (!dur) paintFade(index, 1); } emit('select'); }
    if (dur) run(); else { loc = prev = target; velocity = 0; paint(loc); emit('settle'); }
  }
  function run() { if (!frame) { clock = 0; lag = 0; frame = requestAnimationFrame(tick); } }
  function tick(now) {
    if (!clock) { clock = now; update(); update(); }
    lag = Math.min(lag + now - clock, 100);
    clock = now;
    const beat = 1000 / 60;
    while (lag >= beat) { update(); lag -= beat; }
    const t = lag / beat;
    const still = settled();
    paint(loc * t + prev * (1 - t));
    if (still && !held) { frame = 0; emit('settle'); return; }
    emit('scroll');
    frame = requestAnimationFrame(tick);
  }
  function update() {
    if (drifting && !held) {
      prev = loc;
      loc -= drift;
      target = loc;
      const i = nearest(target);
      if (i !== index) { before = index; index = i; emit('select'); }
      rewind();
      return;
    }
    if (!looping && (target > max || target < min) && (loc > max || loc < min)) {
      const edge = loc > max ? max : min;
      const pull = clamp(Math.abs(edge - loc) / (viewSize / 2), .1, .99);
      const diff = target - loc;
      target -= diff * pull;
      if (!held && Math.abs(diff) < viewSize / 10) { target = clamp(target, min, max); dur = 25; friction = .68; }
    }
    if (!dur) { velocity = 0; prev = loc = target; } else {
      prev = loc;
      velocity = (velocity + (target - loc) / dur) * friction;
      loc += velocity;
    }
    rewind();
    if (fade) fadeStep();
  }
  // An endless track jumps back by its own length when it runs past either end.
  function rewind() {
    if (!looping) return;
    const jump = loc > max + .1 ? -contentSize : loc < min + .1 ? contentSize : 0;
    if (jump && Math.sign(loc - prev) === -Math.sign(jump)) { loc += jump; prev += jump; target += jump; }
  }
  const settled = () => {
    if (drifting) return false;
    if (fade) { const i = fadeIndex(); return i !== null && Math.abs(target - loc) < 1 && opacity[i] > .999; }
    return Math.abs(target - loc) < .001 && (looping || (loc <= max + .01 && loc >= min - .01));
  };
  function paint(at) {
    if (fade) return;
    track.style.transform = `translate3d(${at.toFixed(2)}px,0,0)`;
    if (!looping) return;
    slides.forEach((s, i) => {
      const mid = offsets[i] + sizes[i] / 2 + at - viewSize / 2;
      const shift = -Math.round(mid / contentSize) * contentSize;
      if (s.shift !== shift) { s.shift = shift; s.style.transform = shift ? `translate3d(${shift}px,0,0)` : ''; }
    });
  }

  // Cross-fading: dragging fades towards the neighbour, letting go finishes the fade.
  const fadeIndex = () => {
    if (!held) return index;
    const dir = Math.sign(velocity), way = Math.sign(dragged);
    if (!dir || !way) return null;
    return way === dir ? step(index - dir) : index;
  };
  function fadeStep() {
    const i = fadeIndex();
    if (held) {
      if (!velocity) return;
      dragged += velocity;
      fadeSpeed = Math.abs(velocity / clamp(viewSize * .75, 200, 500));
      if (i !== null && opacity[i] >= .5) { loc = prev = target = snaps[i]; }
    } else {
      if (!dur || i === null) return;
      fadeSpeed = (fadeSpeed + (1 - opacity[i]) / dur) * .68;
    }
    if (i !== null) paintFade(i, fadeSpeed);
  }
  function paintFade(i, speed) {
    snaps.forEach((_, k) => { opacity[k] = clamp(opacity[k] + (k === i ? 1 : -1) * Math.abs(speed), 0, 1); if (k === i && fadePair && before !== i) opacity[before] = 1 - opacity[k]; });
    slides.forEach((s, k) => {
      const o = Math.round(opacity[k] * 100) / 100;
      s.style.opacity = o;
      s.style.pointerEvents = o > .5 ? 'auto' : 'none';
      s.style.transform = `translate3d(${o > 0 ? -offsets[k] : viewSize + 2}px,0,0)`;
    });
  }

  // Dragging by mouse or finger. A vertical swipe stays the page's.
  const point = (e, axis = 'clientX') => (e.touches ? e.touches[0] : e)[axis];
  function down(e) {
    isMouse = !e.touches;
    if (isMouse && (e.button !== 0 || e.target.closest('[data-selectable]'))) return;
    if (e.target.closest('input, select, textarea') || !snaps.length || (snaps.length < 2 && !free)) return;
    noClick = free && isMouse && Math.abs(target - loc) >= 2;
    held = true; lockedAxis = false; dragged = 0; fadeSpeed = 0; fadePair = false;
    stopDrift();
    track0 = track1 = e;
    friction = 0; dur = 0; target = loc;
    startX = point(e); startY = point(e, 'clientY');
    const opts = { passive: false };
    (isMouse ? document : view).addEventListener(isMouse ? 'mousemove' : 'touchmove', move, opts);
    (isMouse ? document : view).addEventListener(isMouse ? 'mouseup' : 'touchend', up);
    if (!isMouse) view.addEventListener('touchcancel', up);
    view.classList.add('is-held');
    emit('down');
  }
  function move(e) {
    if (e.touches && e.touches.length > 1) return up(e);
    if (isMouse && !e.buttons) return up(e);
    const dx = Math.abs(point(e) - startX), dy = Math.abs(point(e, 'clientY') - startY);
    if (!lockedAxis && !isMouse) { if (!e.cancelable || dx <= dy) return up(e); lockedAxis = true; }
    const diff = point(e) - point(track1);
    if (e.timeStamp - track0.timeStamp > 170) track0 = e;
    track1 = e;
    if (dx > 10) noClick = true;
    friction = .3; dur = .75;
    run();
    target += diff;
    e.preventDefault();
  }
  function up(e) {
    if (!held) return;
    document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up);
    view.removeEventListener('touchmove', move); view.removeEventListener('touchend', up); view.removeEventListener('touchcancel', up);
    const time = e.timeStamp - track0.timeStamp;
    const flick = (point(track1) - point(track0)) / time;
    const raw = time && e.timeStamp - track1.timeStamp <= 170 && Math.abs(flick) > .1 ? flick * (free ? (isMouse ? 500 : 600) : (isMouse ? 300 : 400)) : 0;
    let force = byDistance(raw, !free)[0];
    if (!free && Math.abs(raw) >= clamp(viewSize * .2, 50, 225)) force = shortest(snaps[step(index - Math.sign(raw))] - target);
    const spare = raw && force && Math.abs(raw) > Math.abs(force) ? Math.abs((Math.abs(raw) - Math.abs(force)) / raw) : 0;
    const [distance, i] = byDistance(force, !free);
    held = false; lockedAxis = false;
    dur = (free ? 43 : 25) - 10 * spare;
    friction = .68 + spare / 50;
    view.classList.remove('is-held');
    glide(distance, i);
    run();
    emit('up');
    if (drift) { driftWait = 1; on1('settle', () => { if (driftWait) startDrift(); }); }
  }
  const on1 = (name, fn) => { const once = () => { listeners[name] = listeners[name].filter((f) => f !== once); fn(); }; on(name, once); };
  function startDrift(delay = 1000) {
    if (!drift || calm.matches || over) return;
    clearTimeout(api.driftTimer);
    api.driftTimer = setTimeout(() => { if (held || over) return; drifting = true; run(); }, delay);
  }
  function stopDrift() { clearTimeout(api.driftTimer); driftWait = 0; if (drifting) { drifting = false; velocity = 0; target = loc; } }

  view.addEventListener('mousedown', down);
  view.addEventListener('touchstart', down, { passive: true });
  view.addEventListener('dragstart', (e) => e.preventDefault());
  view.addEventListener('click', (e) => { if (noClick) { e.preventDefault(); e.stopPropagation(); noClick = false; } }, true);
  if (keys) view.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); api[e.key === 'ArrowLeft' ? 'prev' : 'next'](); } });
  // Tabbing into a slide brings it into view.
  view.addEventListener('focusin', (e) => {
    const slide = slides.find((s) => s.contains(e.target));
    if (!slide || held || !snaps.length || !e.target.matches(':focus-visible')) return;
    view.scrollLeft = 0;
    const i = snapSlides.findIndex((list) => list.includes(slides.indexOf(slide)));
    if (i >= 0) go(i, 0, true);
  });
  if (drift) {
    view.addEventListener('mouseenter', () => { over = true; stopDrift(); });
    view.addEventListener('mouseleave', () => { over = false; startDrift(); });
    view.addEventListener('focusin', () => { over = true; stopDrift(); });
    view.addEventListener('focusout', () => { over = false; startDrift(); });
  }

  function layout() {
    slides.forEach((s) => { s.style.transform = ''; s.shift = 0; });
    track.style.transform = '';
    if (when && !when.matches) { snaps = []; index = 0; cancelAnimationFrame(frame); frame = 0; return emit('layout'); }
    measure();
    if (!snaps.length) return;
    index = clamp(index, 0, snaps.length - 1);
    loc = prev = target = snaps[index];
    velocity = 0;
    if (fade) { opacity = snaps.map((_, k) => Number(k === index)); paintFade(index, 1); } else paint(loc);
    emit('layout');
  }
  let width = 0;
  const refit = () => { const w = track.clientWidth + slides.reduce((sum, s) => sum + s.offsetWidth, 0); if (Math.abs(w - width) < .5) return; width = w; layout(); };
  new ResizeObserver(refit).observe(view);
  // Slides as wide as their text change when its font arrives.
  document.fonts.addEventListener('loadingdone', refit);

  const api = {
    view, track, slides, on,
    get index() { return index; },
    get count() { return snaps.length; },
    canPrev: () => looping || index > 0,
    canNext: () => looping || index < snaps.length - 1,
    prev: () => go(step(index - 1), looping ? 1 : 0),
    next: () => go(step(index + 1), looping ? -1 : 0),
    to: (i, jump = false) => go(step(i), 0, jump),
    // Slides at least this much inside the view.
    inView: (share = .01) => slides.map((_, i) => i).filter((i) => { const x = offsets[i] + loc + (slides[i].shift || 0); return (Math.min(x + sizes[i], viewSize) - Math.max(x, 0)) / sizes[i] >= share; }),
    layout, startDrift, stopDrift,
  };
  index = start;
  layout();
  width = track.clientWidth + slides.reduce((sum, s) => sum + s.offsetWidth, 0);
  when?.addEventListener('change', layout);
  if (drift) new IntersectionObserver((seen) => (seen.at(-1).isIntersecting ? startDrift() : stopDrift())).observe(view);
  return api;
}

// Round dots under a carousel, one per stop: <div class="dots"> gets its buttons here. slides: how many there are without their copies.
function dotsFor(api, box, slides = 0) {
  const draw = () => {
    const count = slides || api.count;
    box.hidden = count < 2;
    if (box.children.length !== count) box.innerHTML = Array.from({ length: count }, (_, i) => `<button type="button" aria-label="${texts.slide} ${i + 1} / ${count}"></button>`).join('');
    [...box.children].forEach((b, i) => { if (i === api.index % count) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  };
  box.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) api.to(api.index - api.index % box.children.length + [...box.children].indexOf(b)); });
  api.on('select', draw).on('layout', draw);
  draw();
}

// ---- What moves by itself waits while out of sight, behind a dialog, focused or paused: tells whether it may move, and calls changed when that may have changed.
function playing(el, changed) {
  let visible = true, paused = calm.matches, focused = false;
  const inDialog = el.closest('.dialog'), region = el.closest('[data-story]') || el.parentElement;
  new IntersectionObserver((seen) => { visible = seen.at(-1).isIntersecting; changed(); }).observe(el);
  document.addEventListener('dialogs', changed);
  region.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible') && !focused) { focused = true; changed(); } });
  region.addEventListener('focusout', (e) => { if (focused && !region.contains(e.relatedTarget)) { focused = false; changed(); } });
  // Moving content needs a way to stop it (WCAG 2.2.2): a button that shows itself to the keyboard.
  const pause = document.createElement('button');
  pause.type = 'button';
  pause.className = 'story-pause';
  const name = () => { pause.textContent = paused ? texts.play : texts.pause; };
  pause.addEventListener('click', () => { paused = !paused; name(); if (!paused) focused = false; changed(); });
  name();
  el.after(pause);
  return () => visible && !paused && !focused && !(dialogs.length && dialogs.at(-1) !== inDialog);
}

// ---- Story bar: a segment per slide; the active one fills over the slide's time and then moves the carousel on.
// It starts half a second after a slide arrives.
function storyBar(bar, api, { duration = 5000 } = {}) {
  bar.innerHTML = api.slides.map((_, i) => `<button type="button" aria-label="${texts.slide} ${i + 1} / ${api.slides.length}"><span></span></button>`).join('');
  const segments = [...bar.children];
  let timer = 0;
  const draw = (active) => segments.forEach((s, i) => {
    s.classList.toggle('is-past', i < api.index);
    s.classList.toggle('is-active', i === active);
    if (i === api.index) s.setAttribute('aria-current', 'true'); else s.removeAttribute('aria-current');
  });
  const restart = () => {
    clearTimeout(timer);
    draw(-1);
    if (running()) timer = setTimeout(() => draw(api.index), 500);
  };
  bar.style.setProperty('--story', `${duration}ms`);
  segments.forEach((s, i) => {
    s.addEventListener('click', () => api.to(i));
    s.firstElementChild.addEventListener('transitionend', () => { if (s.classList.contains('is-active')) api.next(); });
  });
  api.on('select', restart);
  const running = playing(bar, restart);
  restart();
}

// ---- Tickets forms: the ADP web components post every request to Tickets, with the site and the page it came from.
const ADP = 'https://cdn.jsdelivr.net/npm/adp-web-components@latest/dist/components/';
let adpReady;
// The forms' own requests. Identity's short list of dealer centres comes unsorted, so it is put in Identity's order, as on the contacts page.
async function formFetch(url, init) {
  const response = await fetch(url, init);
  if (!response.ok || !String(url).includes('/company-branch?')) return response;
  const list = await response.clone().json().catch(() => null);
  if (!Array.isArray(list)) return response;
  const order = (b) => b.DisplayOrder ?? Infinity;
  return Response.json(list.sort((a, b) => (order(a) === order(b) ? 0 : order(a) - order(b))));
}
function loadForms() {
  adpReady ||= fetch('/forms/adp-language-pack.json').then((r) => r.json()).catch(() => null).then((languagePacks) => {
    globalThis[Symbol.for('shiftsoftware.adp-web-components.host-config')] = { fetch: formFetch, ...(languagePacks && { languagePacks }) };
    for (const name of ['general-inquiry-form', 'test-drive-form', 'service-booking-form']) {
      const s = document.createElement('script');
      s.type = 'module'; s.async = true; s.src = `${ADP}${name}.js`;
      document.head.append(s);
    }
  });
  return adpReady;
}

// A form structure whose dealer list only offers one company's branches, and whose list of models is in the page's language.
const scopeToCompany = (node, id) => (Array.isArray(node) ? node.map((n) => scopeToCompany(n, id)) : node && typeof node === 'object'
  ? Object.fromEntries(Object.entries(node).map(([k, v]) => [k, k === 'branchApi' && typeof v === 'string' ? `${v}${v.includes('?') ? '&' : '?'}companyId=${id}`
    : k === 'vehicleApi' && typeof v === 'string' ? v.replace('{lang}', document.documentElement.lang) : scopeToCompany(v, id)])) : node);

// A button about one model opens the test drive form with that model chosen. What the visitor picks in the form is what is sent, so the
// button's own vehicle is left out, and its model details go along only while the pick is still that model.
async function chosenVehicle(structure, { vehicle, additionalData: about, ...payload }) {
  let api;
  const find = (node) => { if (node?.name === 'vehicle') api = node; else (node?.children || []).forEach(find); };
  find(structure);
  if (!api) return { payload: { vehicle, additionalData: about, ...payload } };
  if (!about?.modelId) return { payload: { ...payload, ...(about && { additionalData: about }) } };
  const list = await fetch(api.vehicleApi).then((r) => r.json()).catch(() => []);
  const own = list.filter((o) => (about.variantId ? String(o.ID) === String(about.variantId) : o.ModelID === String(about.modelId))).map((o) => o.Title);
  if (own.length === 1) [api.defaultValue] = own;
  return { payload, details: (picked) => (own.includes(picked) ? { additionalData: about } : {}) };
}

// Puts a form in slot and ties it to its submit button. `on` receives ready/loading/success events.
const FORM_TAGS = { inquiry: 'general-inquiry-form', testDrive: 'test-drive-form', serviceBooking: 'service-booking-form' };
async function mountForm(slot, button, { structure, sourceForm, subject, payload = {}, modal = false, type = 'inquiry', company = document.body.dataset.company, on = () => {} }) {
  const turn = slot.turn = (slot.turn || 0) + 1;
  button.disabled = true;
  slot.replaceChildren();
  slot.classList.remove('is-ready');
  const [, scoped] = await Promise.all([loadForms(), company ? fetch(`/forms/${structure}`).then((r) => r.json()).then((s) => scopeToCompany(s, company)).catch(() => null) : null]);
  const asks = type === 'testDrive' && scoped ? await chosenVehicle(scoped, payload) : { payload };
  if (turn !== slot.turn) return;
  const form = document.createElement(FORM_TAGS[type] || FORM_TAGS.inquiry);
  form.className = `shift-form${modal ? ' modal-form' : ''}`;
  form.setAttribute('structure-url', `/forms/${structure}`);
  form.setAttribute('language', document.documentElement.lang);
  form.setAttribute('disable-scroll-to-top', 'true');
  if (scoped) form.structure = scoped;
  const website = document.body.dataset.site, asked = payload.subject || subject;
  form.extraPayload = { website, sourceForm, sourcePage: location.pathname, ...asks.payload };
  // The subject is all that staff see of a request in the CRM's list, so it also says which website and page.
  if (asked && type === 'inquiry') form.extraPayload.subject = `${asked} (${website}${location.pathname})`;
  form.formReadyCallback = () => { slot.classList.add('is-ready'); button.disabled = false; on('ready'); };
  form.loadingChanges = (loading) => { setBusy(button, loading); on('loading', loading); };
  form.successCallback = (response) => { on('success', response); return true; };
  const sent = form.extraPayload;
  button.onclick = async () => {
    if (asks.details) form.extraPayload = { ...sent, ...asks.details((await form.getForm()).getValue('vehicle')) };
    form.submit();
  };
  slot.append(form);
}

// Forms written into a page: <div class="form-embed" data-form="test-drive.json" data-form-type="testDrive" data-source-form="...">
// <div class="form-slot"></div><button class="btn" type="button" data-form-submit disabled><span>...</span></button></div>
function mountEmbed(embed) {
  const d = embed.dataset;
  return mountForm($('.form-slot', embed), $('[data-form-submit]', embed), { structure: d.form, type: d.formType, sourceForm: d.sourceForm, subject: d.subject, payload: d.payload ? JSON.parse(d.payload) : {} });
}
const embeds = $$('[data-form]');
if (embeds.length) {
  // Built as they come near the screen, so a page doesn't wait for forms nobody has scrolled to.
  const near = new IntersectionObserver((seen) => seen.forEach((e) => { if (e.isIntersecting) { near.unobserve(e.target); mountEmbed(e.target); } }), { rootMargin: '1200px' });
  embeds.forEach((embed) => near.observe(embed));
}

// The form dialog: any [data-dialog] button opens it with that Tickets form.
const FORM_DIALOGS = {
  'contact-us': { structure: 'contact-us.json', title: texts.contact_title, submit: texts.contact_submit, source: 'modal.contact-us' },
  consultation: { structure: 'consultation.json', title: texts.consultation_title, submit: texts.submit, source: 'modal.consultation' },
  'test-drive': { structure: 'partial-test-drive.json', title: texts.test_drive_title, submit: texts.book_now, source: 'modal.test-drive', type: 'testDrive' },
  'service-booking': { structure: 'partial-service-booking.json', title: texts.service_title, submit: texts.submit, source: 'modal.service-booking', icon: 'toyota' },
};
const formDialog = $('#form-dialog');
if (formDialog) {
  const button = $('[data-form-submit]', formDialog), slot = $('.form-dialog-slot', formDialog);
  let busy = false;
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-dialog]');
    if (!trigger) return;
    e.preventDefault();
    const d = trigger.dataset, name = FORM_DIALOGS[d.dialog] ? d.dialog : 'contact-us', kind = FORM_DIALOGS[name];
    const payload = d.payload ? JSON.parse(d.payload) : {};
    const oneBranch = name === 'consultation' && payload.companyBranchId;
    $('h2', formDialog).innerHTML = d.title || kind.title;
    button.firstElementChild.textContent = d.submit || kind.submit;
    $$('[data-icon]', formDialog).forEach((img) => { img.hidden = img.dataset.icon !== (kind.icon || 'phone'); });
    slot.dataset.size = oneBranch ? 'contact-us' : name;
    openDialog(formDialog, { opener: trigger, canClose: () => !busy, onClose: () => { slot.turn++; slot.replaceChildren(); setBusy(button, false); button.disabled = true; } });
    mountForm(slot, button, {
      structure: d.structure || (oneBranch ? 'partial-consultation.json' : kind.structure),
      sourceForm: d.sourceForm || kind.source, subject: d.subject || $('h2', formDialog).textContent, payload, modal: true, type: kind.type,
      on: (event, value) => { if (event === 'loading') busy = value; },
    });
  });
}

// ---- Fading banner: [data-hero] cross-fades its .hero-slide pictures, the .hero-text of each, and its .hero-cta.
$$('[data-hero]').forEach((hero) => {
  const api = carousel($('.carousel', hero), { fade: true, loop: true, duration: 50 });
  const groups = [$$('.hero-text', hero), $$('.hero-cta', hero), api.slides];
  const show = () => groups.forEach((group, g) => group.forEach((el, i) => {
    el.classList.toggle('is-active', i === api.index);
    el.inert = i !== api.index;
    if (g === 2) el.setAttribute('aria-hidden', String(i !== api.index));
  }));
  api.on('select', show);
  show();
  const bar = $('.story', hero);
  if (bar && api.slides.length > 1) storyBar(bar, api, { duration: Number(hero.dataset.hero) || 5000 });
});

// ---- Swipe rows: below its breakpoint a [data-swipe] carousel is an endless row, one item at a time, with dots under it.
$$('[data-swipe]').forEach((view) => {
  const api = carousel(view, { loop: true, when: matchMedia(view.dataset.swipe === 'lg' ? '(max-width: 1023px)' : '(max-width: 767px)') });
  const dots = document.createElement('div');
  dots.className = 'dots';
  view.after(dots);
  dotsFor(api, dots);
});

// ---- Paged rows: a [data-paged] carousel stops at its ends; arrows and a dot per stop under it.
$$('[data-paged]').forEach((view) => {
  const labels = JSON.parse(view.dataset.paged || '{}');
  const api = carousel(view, { align: 'start', duration: 35 });
  view.insertAdjacentHTML('afterend', `<div class="paged-nav"><button class="paged-prev" type="button" aria-label="${labels.prev || texts.back}">${ICON.left}</button><div class="dots"></div><button class="paged-next" type="button" aria-label="${labels.next || texts.forward}">${ICON.right}</button></div>`);
  const nav = view.nextElementSibling, [prev, dots, next] = nav.children;
  prev.addEventListener('click', api.prev);
  next.addEventListener('click', api.next);
  dotsFor(api, dots);
  const draw = () => {
    nav.hidden = api.count < 2;
    prev.disabled = !api.canPrev();
    next.disabled = !api.canNext();
    const seen = api.inView(.95);
    api.slides.forEach((s, i) => { s.inert = !seen.includes(i) && !view.classList.contains('is-held'); });
  };
  api.on('select', draw).on('layout', draw).on('scroll', draw).on('settle', draw);
  draw();
});

// ========== Financing page ==========
// ---- Finance calculator (component): pick a model, trim and programme; the monthly payment follows the bank's rate sheet.
$$('[data-calculator]').forEach((box, boxIndex) => {
  const c = JSON.parse(box.dataset.calculator);
  // Money is rounded down, so the page never quotes more than the bank charges.
  const money = (v) => Math.floor(v).toLocaleString('en-US').replaceAll(',', c.thousandsSeparator);
  // A trim without a price (VOLTS has none for some markets) says so instead of a figure.
  const priced = (v, unit = c.currency.metric) => (v == null ? c.unavailableLabel : `${money(v)}${c.currency.gap}${unit}`);
  const annuity = (p, rate, n) => { if (n <= 0) return 0; const i = rate / 12 / 100; if (i <= 0) return p / n; const g = (1 + i) ** n; return (p * i * g) / (g - 1); };
  const nearest = (list, target) => list.reduce((best, v, i) => (Math.abs(v - target) < Math.abs(list[best] - target) ? i : best), 0);
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

  // Each programme remembers its own down payment and term.
  const state = { model: c.initialModelIndex, variant: c.initialTrimIndex, programme: c.programmes[0].id, bank: '', condition: '', wanted: Object.fromEntries(c.programmes.map((p) => [p.id, { ...p.defaults }])) };

  // What the state means on the current model's sheets: a pick the model doesn't offer falls back to the nearest one it does.
  function compute() {
    const model = c.models[state.model], variant = model.variants[state.variant];
    const banks = (c.banks || []).filter((b) => model.rateSheets.some((s) => s.bankId === b.id));
    const bank = banks.find((b) => b.id === state.bank) || banks[0];
    const conditions = (c.conditions || []).filter((o) => model.rateSheets.some((s) => (!bank || s.bankId === bank.id) && s.conditionId === o.id));
    const condition = conditions.find((o) => o.id === state.condition) || conditions[0];
    const sheetFor = (id) => model.rateSheets.find((s) => s.programmeId === id && (!bank || s.bankId === bank.id) && (!condition || s.conditionId === condition.id));
    const programme = (sheetFor(state.programme) && c.programmes.find((p) => p.id === state.programme)) || c.programmes.find((p) => sheetFor(p.id)) || c.programmes[0];
    const sheet = sheetFor(programme.id), downs = sheet?.downPayments || [], want = state.wanted[programme.id];
    const downAt = nearest(downs, want.downPaymentPercent), row = sheet?.rates[downAt] || [];
    // The term slider offers only the terms the bank gives at this down payment.
    const allTerms = sheet?.terms || [], open = allTerms.map((t, i) => i).filter((i) => row[i] !== null && row[i] !== undefined);
    const cols = open.length ? open : allTerms.map((t, i) => i), terms = cols.map((i) => allTerms[i]);
    const termAt = nearest(terms, want.termMonths);
    const down = downs[downAt] ?? 0, term = terms[termAt] ?? 0, rate = row[cols[termAt]] ?? null;
    const price = variant.price ?? null, downPayment = price === null ? null : (price * down) / 100, loan = price === null ? null : price - downPayment;
    return { model, variant, banks, bank, conditions, condition, sheetFor, programme, downs, terms, downAt, termAt, down, term, rate, price, downPayment, loan, monthly: rate === null || price === null ? null : annuity(loan, rate, term) };
  }

  // Pictures stacked in one place: the new one fades in over the old one, which stays under it until it is covered.
  const stack = (el) => {
    const images = $$('img', el);
    let shown = $('.is-active', el), under = shown, timer;
    return (src) => {
      const next = images.find((i) => i.getAttribute('src') === src);
      if (next === shown) return;
      shown = next;
      images.forEach((i) => {
        i.classList.toggle('is-active', i === next);
        i.classList.toggle('is-under', i === under && i !== next);
        if (i === next) i.removeAttribute('aria-hidden'); else i.setAttribute('aria-hidden', 'true');
      });
      clearTimeout(timer);
      timer = setTimeout(() => { under = next; images.forEach((i) => i.classList.remove('is-under')); }, 500);
    };
  };

  // A select: touch screens get the system's own picker, the rest a glass list; a single choice is a locked field.
  const CHEVRON = '<svg class="calc-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
  function picker(el, onPick) {
    const name = esc(el.dataset.label), id = `calc-${boxIndex}-${el.dataset.select}`;
    let options = [], chosen = 0, at = -1, typed = '', typing, trigger, list, items = [];
    const isOpen = () => el.classList.contains('is-open');
    const point = (i) => {
      at = i;
      items.forEach((o, k) => o.classList.toggle('is-at', k === i));
      if (i < 0) trigger.removeAttribute('aria-activedescendant');
      else { trigger.setAttribute('aria-activedescendant', items[i].id); items[i].scrollIntoView({ block: 'nearest' }); }
    };
    const open = () => {
      if (isOpen()) return;
      list.hidden = false;
      list.classList.remove('is-closing');
      el.classList.add('is-open');
      trigger.setAttribute('aria-expanded', 'true');
      const r = trigger.getBoundingClientRect(), below = innerHeight - r.bottom - 16, above = r.top - 16;
      const up = list.scrollHeight > below && above > below;
      list.classList.toggle('is-above', up);
      list.style.maxHeight = `${up ? above : below}px`;
      setPage(true);
      point(chosen);
    };
    const close = () => {
      if (!isOpen()) return;
      el.classList.remove('is-open');
      trigger.setAttribute('aria-expanded', 'false');
      point(-1);
      setPage(false);
      list.classList.add('is-closing');
      Promise.allSettled(list.getAnimations().map((a) => a.finished)).then(() => { if (!isOpen()) list.hidden = true; });
    };
    const pick = (i) => { close(); if (i >= 0 && i !== chosen) onPick(options[i].id); };
    // Typing finds the next name that starts with it; the same letter again goes on to the one after.
    const find = (key) => {
      clearTimeout(typing);
      typing = setTimeout(() => { typed = ''; }, 1000);
      typed += key.toLowerCase();
      const term = [...typed].every((ch) => ch === typed[0]) ? typed[0] : typed;
      const from = (isOpen() ? at : chosen) + (term.length === 1 ? 1 : 0);
      return options.map((_, i) => (from + i + options.length) % options.length).find((i) => options[i].name.toLowerCase().startsWith(term)) ?? -1;
    };
    const onKey = (e) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.key.length === 1 && (e.key !== ' ' || typed)) {
        e.preventDefault();
        const i = find(e.key);
        if (i >= 0) { if (isOpen()) point(i); else pick(i); }
      } else if (!isOpen()) {
        if ([' ', 'Enter', 'ArrowUp', 'ArrowDown'].includes(e.key)) { e.preventDefault(); open(); }
      } else if (e.key === 'Tab') pick(at);
      else if ([' ', 'Enter'].includes(e.key)) { e.preventDefault(); pick(at); }
      else if (e.key === 'Escape') { e.preventDefault(); close(); }
      else {
        const to = { ArrowDown: Math.min(at + 1, items.length - 1), ArrowUp: Math.max(at - 1, 0), Home: 0, End: items.length - 1 }[e.key];
        if (to !== undefined) { e.preventDefault(); point(to); }
      }
    };
    const draw = () => {
      el.hidden = !options.length;
      if (options.length < 2) { el.innerHTML = `<select class="calc-field" aria-label="${name}" disabled>${options.map((o) => `<option>${esc(o.name)}</option>`).join('')}</select>`; return; }
      el.innerHTML = `<select class="calc-field calc-native" aria-label="${name}">${options.map((o) => `<option value="${o.id}">${esc(o.name)}</option>`).join('')}</select>
        <button class="calc-field calc-trigger" type="button" role="combobox" aria-label="${name}" aria-haspopup="listbox" aria-expanded="false" aria-controls="${id}"></button>${CHEVRON}
        <div class="calc-list" id="${id}" role="listbox" aria-label="${name}" hidden>${options.map((o, i) => `<div id="${id}-${i}" role="option">${esc(o.name)}${CHECK}</div>`).join('')}</div>`;
      [trigger, list] = [$('.calc-trigger', el), $('.calc-list', el)];
      items = [...list.children];
      trigger.addEventListener('mousedown', (e) => { if (e.button || e.ctrlKey) return; e.preventDefault(); trigger.focus({ preventScroll: true }); open(); });
      trigger.addEventListener('click', open);
      trigger.addEventListener('keydown', onKey);
      trigger.addEventListener('blur', close);
      list.addEventListener('mousedown', (e) => e.preventDefault());
      items.forEach((o, i) => {
        o.addEventListener('mouseenter', () => point(i));
        o.addEventListener('mouseleave', () => point(-1));
        o.addEventListener('mouseup', (e) => { if (!e.button) pick(i); });
      });
      $('.calc-native', el).addEventListener('change', (e) => onPick(e.target.value));
    };
    // The open list covers the page with a clear sheet (el's own ::before): a press on it only closes the list.
    el.addEventListener('mousedown', (e) => { if (isOpen() && e.target === el) { e.preventDefault(); close(); } });
    addEventListener('resize', close);
    return (now, value) => {
      const same = now.length === options.length && now.every((o, i) => o.id === options[i].id);
      options = now;
      chosen = Math.max(0, now.findIndex((o) => o.id === value));
      if (!same) draw();
      if (now.length < 2) return;
      trigger.textContent = now[chosen].name;
      $('.calc-native', el).selectedIndex = chosen;
      items.forEach((o, i) => o.setAttribute('aria-selected', String(i === chosen)));
    };
  }

  const modelButtons = $$('.calc-model', box), lists = $$('.calc-variants > div', box), names = $$('.calc-name', box), programmes = $$('[data-programme]', box), ctas = $$('.calc-ctas .btn', box);
  const showHero = stack($('.calc-hero .calc-stack', box)), showRenders = $$('.calc-renders .calc-stack', box).map(stack);
  const pickers = Object.fromEntries($$('.calc-select', box).map((el) => [el.dataset.select, picker(el, (id) => { state[el.dataset.select] = id; update(); })]));
  const sliders = Object.fromEntries($$('.calc-slider', box).map((el) => [el.dataset.slider, el]));
  const price = $('.calc-price', box), monthly = $('.calc-monthly', box), legalNote = $('[data-legal-note]', box);
  const press = (button, on) => button.setAttribute('aria-pressed', String(on));
  // On phones the trims' place is as tall as the open list; from 768px as the longest, so step 03 stays put.
  const trims = $('.calc-variants', box), phone = matchMedia('(max-width: 767px)');
  const fit = () => { trims.style.height = phone.matches ? `${lists[state.model].getBoundingClientRect().height}px` : ''; };
  const watch = new ResizeObserver(fit);
  lists.forEach((list) => { watch.observe(list); $$('.calc-variant', list).forEach((b, k) => b.style.setProperty('--i', k)); });

  // The red stops under the thumb's centre, which travels half a thumb in from either end.
  function fill(input) {
    const percent = ((Number(input.value) - Number(input.min)) / ((Number(input.max) - Number(input.min)) || 1)) * 100;
    input.style.setProperty('--fill', `calc(${percent}% + ${(0.5 - percent / 100).toFixed(4)} * var(--thumb))`);
  }

  // The marks under a slider sit under the thumb's centre at each stop, each on a whole screen pixel: one between two would show blurred and thicker.
  function placeTicks(ticks) {
    const n = ticks.children.length; if (!n) return;
    const box = ticks.getBoundingClientRect(), pad = parseFloat(getComputedStyle(ticks).paddingInlineStart) || 0, dpr = devicePixelRatio || 1;
    const step = n > 1 ? (box.width - 2 * pad) / (n - 1) : 0;
    [...ticks.children].forEach((t, k) => { const x = box.left + pad + k * step - 0.5; t.style.left = `${Math.round(x * dpr) / dpr - box.left}px`; t.style.width = `${Math.max(1, Math.floor(dpr * 0.75)) / dpr}px`; });
  }
  const tickWatch = new ResizeObserver((entries) => entries.forEach((e) => placeTicks(e.target)));
  $$('.calc-ticks', box).forEach((t) => tickWatch.observe(t));

  function drawSlider(el, at, stops, value, rest, caption) {
    const input = $('input', el), scale = $('.calc-scale', el);
    el.hidden = !stops.length;
    $('.calc-slider-value', el).innerHTML = `<b>${value}</b>${rest}`;
    input.max = Math.max(1, stops.length - 1);
    input.step = 'any';
    input.disabled = stops.length < 2;
    input.setAttribute('aria-valuetext', `${value}${rest}`);
    // While it is held, the thumb stays where the pointer has it; otherwise it sits on the stop.
    if (!el.held) { el.glide?.(); input.value = stops.length < 2 ? 1 : at; fill(input); }
    const ticks = $('.calc-ticks', el), marks = stops.length > 1 ? stops.length : 0;
    if (ticks.children.length !== marks) ticks.replaceChildren(...Array.from({ length: marks }, () => document.createElement('span')));
    [...ticks.children].forEach((t, k) => t.classList.toggle('on', k <= at));
    placeTicks(ticks);
    scale.hidden = !stops.length;
    scale.children[0].textContent = stops.length > 1 ? `${c.minLabel} ${caption(stops[0])}` : '';
    scale.children[1].textContent = stops.length ? `${c.maxLabel} ${caption(stops.at(-1))}` : '';
  }

  function update() {
    const r = compute();
    modelButtons.forEach((b, i) => press(b, i === state.model));
    lists.forEach((list, i) => {
      list.inert = i !== state.model;
      $$('.calc-variant', list).forEach((b, k) => press(b, i === state.model && k === state.variant));
    });
    fit();
    names.forEach((n, i) => {
      n.hidden = i !== state.model;
      $$('.calc-badge', n).forEach((b) => { b.hidden = Number(b.dataset.variant) !== state.variant; });
      // The trim's own name picture when it has one (Land Cruiser 300 Hybrid), else the model's.
      const own = $(`[data-lockup="${state.variant}"]`, n);
      $$('[data-lockup]', n).forEach((img) => { img.hidden = own ? img !== own : img.dataset.lockup !== ''; });
    });
    showHero(r.variant.hero);
    showRenders.forEach((show, i) => show(r.variant.images[i]));
    price.innerHTML = r.price === null ? esc(c.unavailableLabel) : `${money(r.price)}${c.currency.gap}<span>${c.currency.metric}</span>`;
    programmes.forEach((b) => { press(b, b.dataset.programme === r.programme.id); b.disabled = !r.sheetFor(b.dataset.programme); });
    pickers.bank(r.banks, r.bank?.id);
    pickers.condition(r.conditions, r.condition?.id);
    const legal = r.condition?.id === 'legal';
    if (legalNote.hidden === legal) { legalNote.hidden = !legal; legalNote.textContent = legal ? legalNote.dataset.text : ''; }
    drawSlider(sliders.down, r.downAt, r.downs, `${r.down}%`, ` · ${priced(r.downPayment)}`, (v) => `${v}%`);
    drawSlider(sliders.term, r.termAt, r.terms, r.term, ` ${c.monthsSuffix}`, (v) => `${v} ${c.monthsSuffix}`);
    // A rate the bank doesn't lend at is said so, instead of a figure.
    const rate = r.rate === null ? c.unavailableLabel : `${Number(r.rate.toFixed(2))}%`;
    const payment = r.monthly === null ? c.unavailableLabel : priced(r.monthly);
    const headline = r.monthly === null ? `<span>${c.unavailableLabel}</span>` : `<span>${money(r.monthly)}</span><span class="calc-unit">${c.currency.headline}</span>`;
    if (monthly.innerHTML !== headline) monthly.innerHTML = headline;
    const metrics = { price: priced(r.price), rate, loan: priced(r.loan) };
    for (const key in metrics) $(`[data-metric="${key}"]`, box).textContent = metrics[key];

    // What the request tells the dealer: the chosen car and the quote as the visitor saw it.
    const downPayment = `${r.down}% · ${priced(r.downPayment)}`, term = `${r.term} ${c.monthsSuffix}`;
    const message = [r.programme.label, `${c.downPaymentLabel} ${downPayment}`, `${c.loanTermLabel} ${term}`, `${c.vehiclePriceLabel}: ${metrics.price}`, `${c.rateLabel}: ${rate}`, `${c.loanAmountLabel}: ${metrics.loan}`,
      `${c.monthlyPaymentLabel}: ${payment}`, [r.bank?.name, r.condition?.name].filter(Boolean).join(' — ')].filter(Boolean).join('\n');
    const payload = JSON.stringify({
      generalTicketType: 'SalesInquiry', vehicle: `Toyota ${r.model.name} ${r.variant.name}`, subject: `${r.programme.label} — ${r.model.name} ${r.variant.name}`, message,
      additionalData: { programme: r.programme.id, ...(r.bank ? { bank: r.bank.name } : {}), ...(r.condition ? { lendingConditions: r.condition.name, lendingConditionsId: r.condition.id } : {}), price: metrics.price, downPayment, term, rate, monthlyPayment: payment },
    });
    ctas.forEach((b) => { b.dataset.payload = payload; });
  }

  modelButtons.forEach((b, i) => b.addEventListener('click', () => { state.model = i; state.variant = 0; update(); }));
  lists.forEach((list) => $$('.calc-variant', list).forEach((b, k) => b.addEventListener('click', () => { state.variant = k; update(); })));
  programmes.forEach((b) => b.addEventListener('click', () => { state.programme = b.dataset.programme; update(); }));
  // A slider follows the pointer smoothly along its line. Moved even a little, it is headed for the next stop that way, and the figures show
  // that stop at once; let go, and the thumb glides on to it by itself. The arrow keys, Page Up/Down, Home and End move it one stop at a time.
  const slide = (el, key, stops) => {
    const input = $('input', el);
    const choose = (at) => { const r = compute(), list = r[stops], k = Math.max(0, Math.min(list.length - 1, at)); if (list[k] !== undefined && state.wanted[r.programme.id][key] !== list[k]) { state.wanted[r.programme.id][key] = list[k]; update(); } return k; };
    const headed = (raw) => (raw > el.from + 0.03 ? Math.ceil(raw - 1e-6) : raw < el.from - 0.03 ? Math.floor(raw + 1e-6) : el.from);
    const glide = (from, to) => {
      el.glide?.();
      if (matchMedia('(prefers-reduced-motion: reduce)').matches || Math.abs(to - from) < 0.001) { input.value = to; fill(input); return; }
      const start = performance.now(), duration = Math.min(560, 300 + 200 * Math.abs(to - from)); let stop = false;
      el.glide = () => { stop = true; el.glide = null; };
      const ease = (t) => 1 - (1 - t) ** 4;
      const step = (now) => { if (stop) return; const t = Math.min(1, (now - start) / duration); input.value = from + (to - from) * ease(t); fill(input); if (t < 1) requestAnimationFrame(step); else el.glide = null; };
      input.value = from; fill(input);
      requestAnimationFrame(step);
      // Where the page cannot draw frames (a tab in the background), it still arrives.
      setTimeout(() => { if (!stop) { el.glide?.(); input.value = to; fill(input); } }, duration + 200);
    };
    const grab = () => { el.from = el.glide ? el.to : Math.round(Number(input.value)); el.glide?.(); el.held = true; el.to = el.from; };
    const settle = () => { if (!el.held) return; el.held = false; glide(Number(input.value), el.to); };
    input.addEventListener('pointerdown', grab);
    input.addEventListener('input', () => { if (!el.held) grab(); fill(input); el.to = choose(headed(Number(input.value))); });
    input.addEventListener('change', settle);
    input.addEventListener('pointerup', settle);
    input.addEventListener('pointercancel', settle);
    input.addEventListener('keydown', (e) => {
      const n = Number(input.max), at = Math.round(Number(input.value));
      const to = { ArrowRight: at + 1, ArrowUp: at + 1, PageUp: at + 1, ArrowLeft: at - 1, ArrowDown: at - 1, PageDown: at - 1, Home: 0, End: n }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      const from = Number(input.value);
      el.held = true; const k = choose(Math.max(0, Math.min(n, to))); el.held = false;
      glide(from, k);
    });
  };
  slide(sliders.down, 'downPaymentPercent', 'downs');
  slide(sliders.term, 'termMonths', 'terms');
  $$('.calc-lockup', box).forEach((img) => { img.style.width = img.dataset.width; });
  update();
});

// ========== Promotions page ==========
// ---- Promotions banner: the pictures slide, the texts cross-fade, and one button opens the promotion on screen.
$$('[data-promo-hero]').forEach((hero) => {
  const api = carousel($('.carousel', hero), { loop: true, duration: 50 });
  const copies = $$('.promo-hero-text', hero), button = $('.promo-hero-cta', hero);
  const show = () => {
    copies.forEach((el, i) => { el.classList.toggle('is-active', i === api.index); el.inert = i !== api.index; });
    api.slides.forEach((s, i) => s.setAttribute('aria-hidden', String(i !== api.index)));
    const { promo, cta } = copies[api.index].dataset;
    button.dataset.open = promo;
    button.firstElementChild.textContent = cta;
    button.setAttribute('aria-label', `${cta}: ${$('h1, h2', copies[api.index]).textContent}`);
  };
  api.on('select', show);
  show();
  if (api.slides.length > 1) storyBar($('.story', hero), api, { duration: Number(hero.dataset.promoHero) });
});

// ========== About page ==========
// ---- History timeline: an endless carousel; arrows and dots move it, and the centred photo's story shows below.
$$('[data-timeline]').forEach((box) => {
  const api = carousel($('.carousel', box), { loop: true, duration: 50 });
  const stories = $$('.timeline-story', box), dots = $$('.timeline-dot', box);
  const show = () => {
    stories.forEach((s, i) => s.classList.toggle('is-active', i === api.index));
    api.slides.forEach((s, i) => s.setAttribute('aria-hidden', String(i !== api.index)));
    dots.forEach((d, i) => { if (i === api.index) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
  };
  $('.timeline-prev', box).addEventListener('click', api.prev);
  $('.timeline-next', box).addEventListener('click', api.next);
  dots.forEach((d, i) => d.addEventListener('click', () => api.to(i)));
  api.on('select', show);
  show();
});

// ========== Support and text pages ==========
// ---- FAQ: "show more" opens the questions past the third.
$$('[data-faq]').forEach((faq) => {
  const button = $('.faq-toggle .btn', faq);
  button.addEventListener('click', () => {
    const open = faq.classList.toggle('is-open');
    button.setAttribute('aria-expanded', String(open));
    button.firstElementChild.textContent = open ? button.dataset.less : button.dataset.more;
  });
});

// ========== Branches ==========
// ---- Branch tabs: another branch's photo, details and button take the place of the one shown, and the map flies to its pin.
// Every branch's pin and card join the first branch's map before it starts; a click on a pin picks its tab.
$$('[data-branches]').forEach((box) => {
  const map = $('[data-map]', box), tabs = $$('.dealer-tabs button', box), photos = $$('.dealer-photo', box), about = $('.dealer-about', box);
  if (map) {
    $$('template', box).forEach((t) => {
      const other = t.content.firstElementChild, pin = $('.map-pin', other), popup = $('.map-popup', other);
      Object.assign(pin.dataset, { branch: t.dataset.branch, lat: other.dataset.lat, lng: other.dataset.lng, region: other.getAttribute('aria-label') });
      $$('.btn', popup).forEach(glow);
      map.append(pin, popup);
    });
    map.addEventListener('pick', (e) => tabs[e.detail]?.click());
  }
  tabs.forEach((tab, to) => tab.addEventListener('click', () => {
    map?.dispatchEvent(new CustomEvent('branch', { detail: to }));
    if (tab.hasAttribute('aria-current')) return;
    tabs.forEach((t) => { if (t === tab) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current'); });
    photos.forEach((p, i) => { p.hidden = i !== to; });
    [...about.children].forEach((el, i) => el.classList.toggle('is-active', i === to));
  }));
});

// ---- Map (component): CARTO tiles with every branch's pin, and the chosen branch's card. Drag (it coasts on), wheel, double
// click, pinch, arrow keys and + / − move it; the chosen pin opens its card on hover or click, another pin picks its branch,
// and a click elsewhere or Escape closes the card. It starts with every pin in view, and the card open where the map has room.
// The numbers are Leaflet's, which the Next.js site used.
$$('[data-map]').forEach((map) => {
  const TILE = 256, LAST = 18, PAD = 24, roomy = matchMedia('(min-width: 768px)');
  // Places are kept as they lie on the one-tile world map of zoom 0.
  const world = ({ lat, lng }) => { const sin = Math.sin(Number(lat) * Math.PI / 180); return { x: (Number(lng) + 180) / 360 * TILE, y: (.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * TILE }; };
  const places = $$('.map-pin', map).map((p) => ({ pin: p, popup: p.nextElementSibling, at: world(p.dataset.lat ? p.dataset : map.dataset), branch: Number(p.dataset.branch || 0), region: p.dataset.region || map.getAttribute('aria-label') }));
  let here = places[0], { pin, popup } = here, shown = places;
  const retina = devicePixelRatio > 1 ? '@2x' : '';
  map.insertAdjacentHTML('afterbegin', '<div class="map-tiles"></div>');
  map.insertAdjacentHTML('beforeend', `<div class="map-zoom"><button type="button" aria-label="${texts.zoom_in}">+</button><button type="button" aria-label="${texts.zoom_out}">−</button></div><div class="map-credit">© <a href="https://carto.com/attributions" target="_blank" rel="noopener">CARTO</a> | Map data © OpenStreetMap contributors</div>`);
  const tiles = map.firstElementChild, [plus, minus] = $$('.map-zoom button', map);
  const levels = [];
  let zoom = Number(map.dataset.zoom), center = { ...here.at }, open = roomy.matches, zooming = false, flying = false, frame = 0;

  const corner = () => [Math.round(center.x * 2 ** zoom - map.clientWidth / 2), Math.round(center.y * 2 ** zoom - map.clientHeight / 2)];
  function place() {
    const [left, top] = corner();
    levels.forEach((l) => {
      const f = 2 ** (zoom - l.zoom);
      l.el.style.transform = `translate3d(${l.x * f - left}px, ${l.y * f - top}px, 0) scale(${f})`;
      l.el.style.zIndex = LAST - Math.round(Math.abs(zoom - l.zoom));
    });
    places.forEach((p) => {
      const at = `translate3d(${Math.round(p.at.x * 2 ** zoom) - left}px, ${Math.round(p.at.y * 2 ** zoom) - top}px, 0)`;
      p.pin.style.transform = at;
      p.popup.style.transform = `${at} translateY(calc(-100% - 53px))`;
    });
    plus.disabled = zoom >= LAST;
    minus.disabled = zoom <= 0;
  }
  function levelAt(z, left, top) {
    let level = levels.find((l) => l.zoom === z);
    if (!level) {
      level = { zoom: z, x: Math.floor(left / TILE) * TILE, y: Math.floor(top / TILE) * TILE, tiles: new Map(), el: document.createElement('div') };
      level.el.className = 'map-level';
      tiles.append(level.el);
      levels.push(level);
    }
    return level;
  }
  function load() {
    if (!map.clientWidth) return;
    const z = clamp(Math.round(zoom), 0, LAST), n = 2 ** z, share = 2 ** (z - zoom);
    const width = map.clientWidth * share, height = map.clientHeight * share, left = center.x * n - width / 2, top = center.y * n - height / 2;
    const level = levelAt(z, left, top);
    levels.forEach((l) => { if (l !== level) l.tiles.forEach((img, key) => { if (!img.done) { img.onload = img.onerror = null; img.removeAttribute('src'); img.remove(); l.tiles.delete(key); } }); });
    const [x0, x1, y0, y1] = [left, left + width, top, top + height].map((v) => Math.floor(v / TILE));
    for (let x = x0; x <= x1; x++) for (let y = Math.max(y0, 0); y <= Math.min(y1, n - 1); y++) {
      if (level.tiles.has(`${x}/${y}`)) continue;
      const img = new Image(), column = ((x % n) + n) % n;
      img.alt = '';
      img.draggable = false;
      img.style.left = `${x * TILE - level.x}px`;
      img.style.top = `${y * TILE - level.y}px`;
      img.onload = img.onerror = () => { img.classList.add('is-loaded'); img.done = true; tidy(level); };
      img.src = `https://${'abc'[(column + y) % 3]}.basemaps.cartocdn.com/rastertiles/voyager/${z}/${column}/${y}${retina}.png?key=${map.dataset.key}`;
      level.tiles.set(`${x}/${y}`, img);
      level.el.append(img);
    }
    for (const [key, img] of level.tiles) {
      const [x, y] = key.split('/').map(Number);
      if (x < x0 - 2 || x > x1 + 2 || y < y0 - 2 || y > y1 + 2) { img.remove(); level.tiles.delete(key); }
    }
    tidy(level);
  }
  // Another zoom's tiles stay under the new ones until those are all in.
  function tidy(level) {
    const busy = () => zooming || flying || level.zoom !== Math.round(zoom);
    if (busy() || levels.length < 2 || [...level.tiles.values()].some((img) => !img.done)) return;
    setTimeout(() => { if (!busy()) levels.filter((l) => l !== level).forEach((l) => { l.el.remove(); levels.splice(levels.indexOf(l), 1); }); }, 250);
  }
  const draw = () => { load(); place(); };
  function move(dx, dy) { center.x += dx / 2 ** zoom; center.y += dy / 2 ** zoom; draw(); }
  // A flight cut short (a drag, the wheel, the map resizing) still does what it was flying for, where the map stops.
  let landing = null;
  function land(cut) { const then = landing; landing = null; then?.(cut); }
  function halt() { cancelAnimationFrame(frame); frame = 0; if (flying) { flying = false; land(true); } }
  function glide(dx, dy, seconds = .25, power = 2) {
    halt();
    if (calm.matches) return move(dx, dy);
    const from = { ...center }, scale = 2 ** zoom, start = performance.now();
    const step = (now) => {
      const t = clamp((now - start) / (seconds * 1000), 0, 1), done = 1 - (1 - t) ** power;
      center = { x: from.x + dx * done / scale, y: from.y + dy * done / scale };
      draw();
      frame = t < 1 ? requestAnimationFrame(step) : 0;
    };
    frame = requestAnimationFrame(step);
  }
  // Zooms with the place under (px, py) staying there.
  function zoomTo(to, px = map.clientWidth / 2, py = map.clientHeight / 2) {
    to = clamp(Math.round(to), 0, LAST);
    if (zooming || to === zoom) return;
    halt();
    const [left, top] = corner();
    levelAt(to, left * 2 ** (to - zoom), top * 2 ** (to - zoom));
    place();
    void map.offsetWidth;
    zooming = !calm.matches;
    map.classList.toggle('is-zooming', zooming);
    const shift = 1 / 2 ** zoom - 1 / 2 ** to;
    center = { x: center.x + (px - map.clientWidth / 2) * shift, y: center.y + (py - map.clientHeight / 2) * shift };
    zoom = to;
    draw();
    if (zooming) setTimeout(() => { zooming = false; map.classList.remove('is-zooming'); load(); }, 250);
  }

  // Flies to a place: out and in again, along the smoothest path there (van Wijk and Nuij's).
  function flyTo(to, z, seconds, then) {
    halt();
    landing = then;
    if (calm.matches || !map.clientWidth) { center = { ...to }; zoom = z; draw(); return land(false); }
    const from = { ...center }, z0 = zoom, rho = 1.42, rho2 = rho ** 2;
    const w0 = Math.max(map.clientWidth, map.clientHeight), w1 = w0 * 2 ** (z0 - z), u1 = Math.hypot(to.x - from.x, to.y - from.y) * 2 ** z0 || 1;
    const r = (sign, w) => { const b = (w1 ** 2 - w0 ** 2 + sign * rho2 ** 2 * u1 ** 2) / (2 * w * rho2 * u1), root = Math.sqrt(b * b + 1) - b; return root < 1e-9 ? -18 : Math.log(root); };
    const r0 = r(1, w0), S = (r(-1, w1) - r0) / rho, start = performance.now();
    let loaded = -1, level = NaN;
    flying = true;
    const step = (now) => {
      const t = (now - start) / (seconds * 1000);
      if (t > 1) { flying = false; frame = 0; center = { ...to }; zoom = z; draw(); return land(false); }
      const s = (1 - (1 - Math.max(t, 0)) ** 1.5) * S;
      const done = w0 * (Math.cosh(r0) * Math.tanh(r0 + rho * s) - Math.sinh(r0)) / rho2 / u1;
      center = { x: from.x + (to.x - from.x) * done, y: from.y + (to.y - from.y) * done };
      zoom = z0 + Math.log2(Math.cosh(r0 + rho * s) / Math.cosh(r0));
      if (now - loaded > 200 || Math.round(zoom) !== level) { loaded = now; level = Math.round(zoom); load(); }
      place();
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  }

  // How far the map must move for the card to lie inside it.
  function cardGap() {
    const m = map.getBoundingClientRect(), p = popup.getBoundingClientRect();
    const left = p.left - m.left, top = p.top - m.top, right = left + p.width, bottom = top + p.height + 20;
    let dx = right + PAD > m.width ? right - m.width + PAD : 0, dy = bottom + PAD > m.height ? bottom - m.height + PAD : 0;
    if (left - dx < PAD) dx = left - PAD;
    if (top - dy < PAD) dy = top - PAD;
    return [Math.round(dx), Math.round(dy)];
  }
  function setOpen(to, follow = true) {
    if (to === open) return;
    open = to;
    popup.classList.toggle('is-open', to);
    pin.setAttribute('aria-expanded', String(to));
    if (!to || !follow) return;
    const [dx, dy] = cardGap();
    if (dx || dy) glide(dx, dy);
  }
  let pressed = null, dragged = false;
  places.forEach((p) => {
    p.pin.addEventListener('pointerenter', (e) => { if (p === here && e.pointerType === 'mouse' && !pressed && !flying) setOpen(true); });
    p.pin.addEventListener('click', (e) => {
      if (e.detail && dragged) return;
      if (p === here) setOpen(!open); else map.dispatchEvent(new CustomEvent('pick', { detail: p.branch }));
    });
  });
  document.addEventListener('pointerdown', (e) => { if (!e.target.closest?.('.map-pin, .map-popup')) setOpen(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || dialogs.length) return;
    const inside = popup.contains(document.activeElement);
    setOpen(false);
    if (inside) pin.focus();
  });

  // Dragging by mouse or finger, and pinching with two.
  const still = '.map-popup, .map-zoom, .map-credit';
  const points = new Map();
  let trail = [], pinch = null;
  const inMap = ([x, y]) => { const r = map.getBoundingClientRect(); return [x - r.left, y - r.top]; };
  const pair = () => { const [a, b] = [...points.values()].map(inMap); return { size: Math.hypot(a[0] - b[0], a[1] - b[1]), mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; };
  map.addEventListener('pointerdown', (e) => {
    if (e.button || e.target.closest(still) || zooming) return;
    halt();
    points.set(e.pointerId, [e.clientX, e.clientY]);
    if (points.size === 1) { pressed = { x: e.clientX, y: e.clientY, moved: false }; dragged = false; trail = []; }
    if (points.size === 2) { const p = pair(); pinch = { ...p, zoom, at: { x: center.x + (p.mid[0] - map.clientWidth / 2) / 2 ** zoom, y: center.y + (p.mid[1] - map.clientHeight / 2) / 2 ** zoom } }; }
  });
  map.addEventListener('pointermove', (e) => {
    const last = points.get(e.pointerId);
    if (!last) return;
    if (!pressed.moved) {
      if (Math.abs(e.clientX - pressed.x) + Math.abs(e.clientY - pressed.y) < 3 && !pinch) return;
      pressed.moved = dragged = true;
      map.setPointerCapture(e.pointerId);
      map.classList.add('is-held');
    }
    points.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinch && points.size === 2) {
      const p = pair();
      zoom = clamp(pinch.zoom + Math.log2(p.size / pinch.size), 0, LAST);
      center = { x: pinch.at.x - (p.mid[0] - map.clientWidth / 2) / 2 ** zoom, y: pinch.at.y - (p.mid[1] - map.clientHeight / 2) / 2 ** zoom };
      return place();
    }
    move(last[0] - e.clientX, last[1] - e.clientY);
    trail.push([performance.now(), e.clientX, e.clientY]);
  });
  function release(e) {
    if (!points.delete(e.pointerId)) return;
    if (pinch) { pinch = null; trail = []; if (zoom % 1) zoomTo(Math.round(zoom)); else draw(); if (points.size) return; }
    if (points.size) return;
    const now = performance.now();
    trail = trail.filter(([t]) => now - t <= 50);
    const [first, last] = [trail[0], trail.at(-1)];
    map.classList.remove('is-held');
    pressed = null;
    if (trail.length < 2 || last[0] === first[0]) return;
    const pull = .2 / ((last[0] - first[0]) / 1000), vx = (last[1] - first[1]) * pull, vy = (last[2] - first[2]) * pull;
    const seconds = Math.hypot(vx, vy) / (3400 * .2);
    glide(-Math.round(vx * seconds / 2), -Math.round(vy * seconds / 2), seconds, 5);
  }
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);

  let wheel = 0, wheelStart = 0, wheelTimer = 0;
  map.addEventListener('wheel', (e) => {
    if (e.target.closest('.map-popup')) return;
    e.preventDefault();
    const per = /Mac/.test(navigator.platform) ? 3 : 2;
    wheel -= e.deltaMode === 1 ? e.deltaY * 20 : e.deltaMode === 2 ? e.deltaY * 60 : e.deltaY / (per * devicePixelRatio);
    wheelStart ||= performance.now();
    const at = inMap([e.clientX, e.clientY]);
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(() => {
      const steps = Math.ceil(4 * Math.log(2 / (1 + Math.exp(-Math.abs(wheel / 240)))) / Math.LN2);
      const to = zoom + Math.sign(wheel) * steps;
      wheel = wheelStart = 0;
      zoomTo(to, ...at);
    }, Math.max(40 - (performance.now() - wheelStart), 0));
  }, { passive: false });
  map.addEventListener('dblclick', (e) => { if (!e.target.closest(`${still}, .map-pin`)) zoomTo(zoom + (e.shiftKey ? -1 : 1), ...inMap([e.clientX, e.clientY])); });
  plus.addEventListener('click', (e) => zoomTo(zoom + (e.shiftKey ? 3 : 1)));
  minus.addEventListener('click', (e) => zoomTo(zoom - (e.shiftKey ? 3 : 1)));
  map.addEventListener('keydown', (e) => {
    if (e.target !== map || e.ctrlKey || e.metaKey || e.altKey) return;
    const far = e.shiftKey ? 240 : 80, by = e.shiftKey ? 3 : 1;
    const pan = { ArrowLeft: [-far, 0], ArrowRight: [far, 0], ArrowUp: [0, -far], ArrowDown: [0, far] }[e.key];
    if (pan) glide(...pan); else if (e.key === '+' || e.key === '=') zoomTo(zoom + by); else if (e.key === '-' || e.key === '_') zoomTo(zoom - by); else return;
    e.preventDefault();
  });

  // The centre and zoom that show these pins whole, with the chosen one's card when it is open: as close as the map's own
  // zoom allows, in the middle. A card too big for the map is left out.
  function view(list, card) {
    const box = (p) => (card && p === here ? [popup.offsetLeft, -popup.offsetHeight - 53, popup.offsetLeft + popup.offsetWidth, 0] : [-20, -40, 20, 0]);
    const bounds = (z) => list.reduce((b, p) => {
      const [l, t, r, d] = box(p), x = p.at.x * 2 ** z, y = p.at.y * 2 ** z;
      return [Math.min(b[0], x + l), Math.min(b[1], y + t), Math.max(b[2], x + r), Math.max(b[3], y + d)];
    }, [Infinity, Infinity, -Infinity, -Infinity]);
    const fits = (b) => b[2] - b[0] <= map.clientWidth - 2 * PAD && b[3] - b[1] <= map.clientHeight - 2 * PAD;
    let z = Number(map.dataset.zoom), b = bounds(z);
    while (z > 0 && !fits(b)) b = bounds(--z);
    if (card && !fits(b)) return view(list, false);
    return [{ x: (b[0] + b[2]) / 2 / 2 ** z, y: (b[1] + b[3]) / 2 / 2 ** z }, z];
  }
  function fit() {
    if (!map.clientWidth) return;
    halt();
    [center, zoom] = view(shown, open);
    draw();
  }
  places.forEach((p) => { if (p !== here) p.pin.removeAttribute('aria-expanded'); });
  popup.classList.toggle('is-open', open);
  pin.setAttribute('aria-expanded', String(open));
  new ResizeObserver(fit).observe(map);

  // A branch picked: the other card closes, the map flies to its pin and its card opens.
  map.addEventListener('branch', (e) => {
    const next = places.find((p) => p.branch === e.detail);
    if (!next) return;
    landing = null;
    if (next !== here) {
      setOpen(false);
      pin.removeAttribute('aria-expanded');
      here = next;
      ({ pin, popup } = here);
      pin.setAttribute('aria-expanded', 'false');
      map.setAttribute('aria-label', here.region);
    }
    shown = [here];
    flyTo(...view(shown, roomy.matches), 1.4, (cut) => setOpen(roomy.matches, !cut));
  });
});

// ---- Lineup: cards in a row, with a dot per stop and arrows.
$$('[data-lineup]').forEach((box) => {
  const api = carousel($('.carousel', box), { align: 'start', duration: 35 });
  const prev = $('.lineup-prev', box), next = $('.lineup-next', box);
  prev.addEventListener('click', api.prev);
  next.addEventListener('click', api.next);
  dotsFor(api, $('.dots', box));
  const draw = () => {
    prev.disabled = !api.canPrev();
    next.disabled = !api.canNext();
  };
  api.on('select', draw).on('layout', draw).on('scroll', draw).on('settle', draw);
  draw();
});

// ---- Interior viewer: the arrows cross-fade the photos.
$$('[data-viewer]').forEach((box) => {
  const imgs = $$('.design-stage > img', box), prev = $('.design-prev', box), next = $('.design-next', box);
  if (!prev) return;
  let at = 0;
  const show = (to) => {
    at = (to + imgs.length) % imgs.length;
    imgs.forEach((img, i) => { img.classList.toggle('is-on', i === at); img.setAttribute('aria-hidden', String(i !== at)); });
    $('[data-said]', box).textContent = `${at + 1} / ${imgs.length}`;
  };
  prev.addEventListener('click', () => show(at - 1));
  next.addEventListener('click', () => show(at + 1));
});

// ========== From the main site ==========
// ---- Album (component): a [data-photo] button opens the photos of its [data-album] at that one, in a dialog moved on every seven
// seconds by the bar under them.
const albums = new Map();
document.addEventListener('click', (e) => {
  const opener = e.target.closest('[data-photo]');
  if (!opener) return;
  const box = opener.closest('[data-album]'), name = box.dataset.albumName, at = Number(opener.dataset.photo);
  let album = albums.get(box);
  if (!album) {
    const photos = JSON.parse(box.dataset.album), dialog = document.createElement('div');
    Object.assign(dialog, { className: 'dialog', hidden: true, role: 'dialog', ariaModal: 'true', ariaLabel: name });
    dialog.innerHTML = `<div class="dialog-overlay" data-close></div><div class="dialog-panel album" tabindex="-1"><button class="dialog-round" type="button" aria-label="${texts.close}" data-close>${ICON.x}</button><div class="carousel"><div class="carousel-track">${photos.map((src) => `<div><img src="${src}" alt=""></div>`).join('')}</div></div><div class="dialog-bar"></div></div>`;
    $$('img', dialog).forEach((img, i) => { img.alt = `${name} — ${i + 1} / ${photos.length}`; });
    dialog.addEventListener('keydown', (ev) => {
      if (ev.defaultPrevented || (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight')) return;
      ev.preventDefault();
      album.api[ev.key === 'ArrowLeft' ? 'prev' : 'next']();
    });
    albums.set(box, album = { dialog });
  }
  openDialog(album.dialog, { opener });
  if (album.api) { album.api.layout(); album.api.to(at, true); return; }
  const api = album.api = carousel($('.carousel', album.dialog), { loop: true, duration: 50, start: at });
  const show = () => api.slides.forEach((s, i) => s.setAttribute('aria-hidden', String(i !== api.index)));
  api.on('select', show);
  show();
  storyBar($('.dialog-bar', album.dialog), api, { duration: 7000 });
});
// ---- Faces: choosing a tab sends its cards away one after another, 0.1s apart; then the new tab's arrive the same way.
// They move on the spring framer-motion gave them (stiffness 500, damping 25), drawn here frame by frame.
const SPRING = [...Array.from({ length: 18 }, (_, i) => { const t = i / 60; return 1 - Math.exp(-12.5 * t) * ((12.5 / 18.54) * Math.sin(18.54 * t) + Math.cos(18.54 * t)); }), 1];
$$('[data-faces]').forEach((box) => {
  const tabs = $$('[role="tab"]', box), panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')));
  let shown = 0, wanted = 0, leaving = 0;
  const move = (panel, here, fresh) => Promise.allSettled([...panel.children].map((card, i) => {
    const now = getComputedStyle(card), opacity = fresh ? 0 : Number(now.opacity), y = fresh ? 10 : new DOMMatrixReadOnly(now.transform).m42;
    const old = card.getAnimations(), options = { delay: i * 100, duration: 300, fill: 'both' }, goal = here ? 0 : 10;
    const run = [card.animate({ opacity: [opacity, Number(here)] }, { ...options, easing: 'cubic-bezier(.25,.1,.35,1)' }), card.animate({ transform: SPRING.map((p) => `translateY(${y + (goal - y) * p}px)`) }, options)];
    old.forEach((a) => a.cancel());
    return run[0].finished.then(() => { if (here) run.forEach((a) => a.cancel()); });
  }));
  const settle = () => {
    [...panels[shown].children].forEach((card) => card.getAnimations().forEach((a) => a.cancel()));
    panels[shown].hidden = true;
    shown = wanted;
    panels[shown].hidden = false;
    if (!calm.matches) move(panels[shown], true, true);
  };
  const select = (i) => {
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
    if (i === wanted) return;
    wanted = i;
    const turn = ++leaving;
    if (calm.matches) return settle();
    if (wanted === shown) move(panels[shown], true);
    else move(panels[shown], false).then(() => { if (turn === leaving) settle(); });
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(i));
    tab.addEventListener('keydown', (e) => {
      const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      const next = (to + tabs.length) % tabs.length;
      tabs[next].focus();
      select(next);
    });
  });
});

// ========== Dealer sections ==========
// ---- Reviews: an endless row with the middle one larger, and a dot per review. It moves on every five seconds, but not under the mouse or while held.
$$('[data-reviews]').forEach((box) => {
  const view = $('.carousel', box), track = view.firstElementChild, reviews = [...track.children], count = reviews.length;
  // Copies, so that the row has no end on the widest screens either.
  while (count > 1 && track.children.length < 16) track.append(...reviews.map((r) => r.cloneNode(true)));
  const api = carousel(view, { loop: true, contain: false, start: Math.floor(count / 2) });
  const show = () => api.slides.forEach((s, i) => { s.classList.toggle('is-active', i === api.index); s.setAttribute('aria-hidden', String(i !== api.index)); });
  api.on('select', show);
  show();
  dotsFor(api, $('.dots', box), count);
  if (count < 2) return;
  let timer = 0, over = false;
  const wait = () => { clearTimeout(timer); if (running() && !over && !document.hidden && !view.classList.contains('is-held')) timer = setTimeout(api.next, 5000); };
  const running = playing(view, wait);
  api.on('select', wait).on('down', wait).on('up', wait);
  view.addEventListener('pointerenter', (e) => { over = e.pointerType === 'mouse'; wait(); });
  view.addEventListener('pointerleave', () => { over = false; wait(); });
  document.addEventListener('visibilitychange', wait);
});

// ---- Model finder: the options of one filter widen the match, the filters narrow it. The choice is in the address, so it can be
// shared, and the back button undoes it.
$$('[data-finder]').forEach((form) => {
  const grid = document.getElementById(form.dataset.finder), list = $('.model-grid', grid), cards = [...list.children];
  const reset = $('[data-reset]', grid), empty = $('.grid-empty', grid), sorts = $$('[data-sort]', grid), boxes = $$('input', form);
  const names = [...new Set(boxes.map((b) => b.name))];
  const price = (card) => Number(card.dataset.price) || Infinity;
  const filter = () => {
    const params = new URLSearchParams(location.search), wanted = names.map((n) => params.getAll(n).map((v) => `${n}:${v}`)).filter((g) => g.length);
    boxes.forEach((b) => { b.checked = params.getAll(b.name).includes(b.value); });
    let found = 0;
    cards.forEach((card) => {
      const tags = card.dataset.tags.split(' ');
      card.hidden = !wanted.every((group) => group.some((tag) => tags.includes(tag)));
      if (!card.hidden) found++;
    });
    empty.hidden = found > 0;
    reset.hidden = !wanted.length;
  };
  const choose = (params) => { history.pushState(null, '', `${location.pathname}${params.size ? `?${params}` : ''}`); filter(); };
  form.addEventListener('submit', (e) => { e.preventDefault(); choose(new URLSearchParams(new FormData(form))); grid.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }); });
  reset.addEventListener('click', () => choose(new URLSearchParams()));
  addEventListener('popstate', filter);
  sorts.forEach((button) => button.addEventListener('click', () => {
    const up = button.dataset.sort === 'asc' ? 1 : -1;
    sorts.forEach((b) => { b.setAttribute('aria-pressed', String(b === button)); b.classList.toggle('btn--outline', b !== button); });
    // A model without a price stays last either way.
    list.append(...cards.toSorted((a, b) => (price(a) === price(b) ? 0 : price(a) === Infinity ? 1 : price(b) === Infinity ? -1 : up * (price(a) - price(b)))));
  }));
  list.append(...cards.toSorted((a, b) => price(a) - price(b)));
  filter();
});

// ---- Key specs (model page): choosing a trim swaps its photos, colours, specs and button and goes into the address (?variant=);
// a colour shows its own photos, or says that the photo is in another colour; the arrows turn the car.
$$('[data-specs]').forEach((box) => {
  const parts = $$('[data-trim]', box), picks = $$('[data-select]', box);
  const show = (to) => {
    parts.forEach((el) => { el.hidden = el.dataset.trim !== String(to); });
    picks.forEach((a) => { if (a.dataset.select === String(to)) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  };
  picks.forEach((a) => a.addEventListener('click', (e) => {
    if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    history.replaceState(null, '', a.href);
    show(a.dataset.select);
  }));
  const asked = new URLSearchParams(location.search).get('variant');
  const at = picks.findIndex((a) => new URL(a.href).searchParams.get('variant') === asked);
  if (at > 0) show(at);

  $$('.ks-colors [data-trim]', box).forEach((panel) => {
    const stage = $(`.ks-stage [data-trim="${panel.dataset.trim}"]`, box), sets = $$('.xp-stage', stage), swatches = $$('[data-color]', panel);
    swatches.forEach((swatch) => swatch.addEventListener('click', () => {
      swatches.forEach((s) => s.setAttribute('aria-pressed', String(s === swatch)));
      $('[data-color-name]', panel).textContent = swatch.title;
      const own = 'photos' in swatch.dataset;
      sets.forEach((set) => { set.hidden = set.dataset.set !== (own ? swatch.dataset.color : 'trim'); });
      $('[data-other]', stage).hidden = own || swatch === swatches[0];
    }));
  });

  $$('.xp-stage', box).forEach((car) => {
    const frames = $$('.xp-stage > img', car), dots = $$('.xp-turns button', car);
    let frame = 0;
    const turn = (to) => {
      frame = (to + frames.length) % frames.length;
      frames.forEach((img, i) => { img.classList.toggle('is-on', i === frame); img.setAttribute('aria-hidden', String(i !== frame)); });
      dots.forEach((d, i) => { if (i === frame) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
    };
    $('.xp-prev', car)?.addEventListener('click', () => turn(frame - 1));
    $('.xp-next', car)?.addEventListener('click', () => turn(frame + 1));
    dots.forEach((d, i) => d.addEventListener('click', () => turn(i)));
    // A swipe turns it too.
    let from = null;
    car.addEventListener('pointerdown', (e) => { from = e.target.closest('button') ? null : e.clientX; });
    car.addEventListener('pointerup', (e) => { if (from !== null && Math.abs(e.clientX - from) > 40) turn(frame + (e.clientX < from ? 1 : -1)); from = null; });
  });

  // The comfort card: its photo, title and text change together.
  $$('[data-cards]', box).forEach((card) => {
    const groups = [$$('.ks-photo', card), $$('h4 span', card), $$('.ks-text', card)], count = groups[0].length, nav = $$('.ks-nav > button', card);
    let at = 0;
    const step = (by) => { at = (at + by + count) % count; groups.forEach((g) => g.forEach((el, i) => { el.hidden = i !== at; })); };
    nav[0].addEventListener('click', () => step(-1));
    nav[1].addEventListener('click', () => step(1));
    nav.forEach((b) => { b.hidden = count < 2; });
  });
});

// ---- Driving cars (component, {{< model-drive >}}): side photos of the models, facing left, drive right to left in an endless row. Each
// .drive-car may list its wheels in data-wheels as "x y r" in its photo's pixels, comma-separated: the photos are cropped to the same band,
// moved so every car stands on the same line, and each wheel, a round copy of the photo, turns as fast as the car goes. Pointing at the row
// stops it, so a car can be clicked; it stands still for people who ask for less motion (site.css).
$$('[data-drive]').forEach((box) => {
  const track = $('.drive-track', box), cars = $$('.drive-car', track);
  if (!cars.length) return;
  // The band of the photo that is shown, in photo pixels; the cars are moved within it so their wheels touch the same line.
  const TOP = 200, BAND = 660;
  const wheelsOf = (car) => (car.dataset.wheels || '').split(',').map((s) => s.trim().split(/\s+/).map(Number)).filter((n) => n.length === 3);
  // Where the tyres meet the shadow in the photo (data-ground); without it, the bottom of the turning circles.
  const groundOf = (car) => Number(car.dataset.ground) || Math.max(0, ...wheelsOf(car).map(([, y, r]) => y + r));
  const ground = Math.max(0, ...cars.map(groundOf));
  // To scale: a car with its real length (data-mm) and its length in the photo (data-span) is drawn at --k of the row's height, the
  // photo that shows the most millimetres per pixel at 1; the space under the wheels stays the same for every car (--gap).
  const mmPerPx = (car) => Number(car.dataset.mm) / Number(car.dataset.span) || 0;
  const most = Math.max(...cars.map(mmPerPx));
  cars.forEach((car) => { if (most && mmPerPx(car)) car.style.setProperty('--k', (mmPerPx(car) / most).toFixed(4)); });
  if (ground) box.style.setProperty('--gap', ((TOP + BAND - ground) / BAND).toFixed(4));
  const all = [...cars, ...cars.map((car) => {
    const copy = car.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    copy.tabIndex = -1;
    track.append(copy);
    return copy;
  })];
  const rolls = [];
  all.forEach((car) => {
    const img = $('img', car), W = Number(img.getAttribute('width')), list = wheelsOf(car);
    const top = TOP - (groundOf(car) ? ground - groundOf(car) : 0);
    car.style.aspectRatio = `${W} / ${BAND}`;
    img.style.top = `${(-top / BAND) * 100}%`;
    list.forEach(([x, y, r]) => {
      const el = document.createElement('span'), copy = document.createElement('img');
      el.className = 'drive-wheel';
      el.setAttribute('aria-hidden', 'true');
      Object.assign(el.style, { left: `${((x - r) / W) * 100}%`, top: `${((y - r - top) / BAND) * 100}%`, width: `${((2 * r) / W) * 100}%` });
      copy.src = img.getAttribute('src');
      copy.alt = '';
      Object.assign(copy.style, { width: `${(W / (2 * r)) * 100}%`, left: `${(-(x - r) / (2 * r)) * 100}%`, top: `${(-(y - r) / (2 * r)) * 100}%` });
      el.append(copy);
      car.append(el);
      rolls.push({ el, r: r / W, car });
    });
  });
  // Speeds follow the row's size: the cars cover half its height a second, and a wheel turns once per its own circumference.
  const pace = () => {
    const speed = box.offsetHeight * 0.5;
    if (!speed) return;
    track.style.animationDuration = `${track.scrollWidth / 2 / speed}s`;
    rolls.forEach((w) => { w.el.style.animationDuration = `${(2 * Math.PI * w.r * w.car.offsetWidth) / speed}s`; });
  };
  new ResizeObserver(pace).observe(box);
  box.classList.add('is-driving');
});
