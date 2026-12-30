import Lenis from 'lenis';
import { particleField } from './particles.js';
import PHOTOS from './photos.json';
import RING from './ring.json';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const span = (p, a, b) => clamp((p - a) / (b - a));
const soft = (t) => t * t * (3 - 2 * t);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = matchMedia('(max-width: 800px)');
const S = Object.assign({ name: 'Studio Name', city: '', whatsapp: '', phone: '', email: '', instagram: '', formKey: '' }, window.STUDIO);

const FUNCTIONS = [
  ['prewedding', 'Pre-wedding', '#24503f', '#fff'],
  ['engagement', 'Engagement', '#c4989a', '#1c1214'],
  ['mehndi', 'Mehndi', '#5d6038', '#fff'],
  ['haldi', 'Haldi', '#bd9145', '#1c1214'],
  ['bride', 'Bride and groom', '#6d1525', '#fff'],
  ['wedding', 'Wedding', '#8c4356', '#fff'],
  ['reception', 'Reception', '#1f2d4d', '#fff'],
  ['birthday', 'Birthday', '#8a9fae', '#1c1214'],
  ['anniversary', 'Anniversary', '#a5694f', '#1c1214'],
];

/* ---------- studio details ---------- */
$$('[data-studio=name]').forEach((el) => { el.textContent = S.name; });
document.title = `${S.name}: wedding and family photography${S.city ? ` in ${S.city}` : ''}`;
$('[data-foot-city]').textContent = `Wedding and family photography${S.city ? `, ${S.city}` : ''}`;
const digits = String(S.whatsapp).replace(/\D/g, '');
const wa = (text) => `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
[
  ['WhatsApp', wa('Hello! I would like to ask about photography.')],
  S.phone && [S.phone, `tel:${S.phone.replace(/[^\d+]/g, '')}`],
  S.email && [S.email, `mailto:${S.email}`],
  S.instagram && ['Instagram', `https://instagram.com/${encodeURIComponent(S.instagram)}`],
].filter(Boolean).forEach(([label, href]) => {
  const a = document.createElement('a');
  a.textContent = label; a.href = href;
  if (href.startsWith('https')) { a.target = '_blank'; a.rel = 'noopener'; }
  if (label === 'WhatsApp') a.prepend($('.dock__wa .ic').cloneNode(true));
  $('[data-foot-links]').append(a);
});
$$('[data-wa]').forEach((a) => { a.href = wa('Hello! I would like to ask about photography.'); a.target = '_blank'; a.rel = 'noopener'; });
if (S.phone) {
  $$('[data-call]').forEach((a) => { a.href = `tel:${S.phone.replace(/[^\d+]/g, '')}`; a.textContent = `Call ${S.phone}`; a.hidden = false; });
  $('[data-call-row]').hidden = false;
}
function fitName() {
  const el = $('[data-fit]');
  el.style.fontSize = '100px';
  const size = (100 * (el.parentElement.clientWidth - 2 * parseFloat(getComputedStyle(el.parentElement).paddingLeft))) / el.offsetWidth;
  el.style.fontSize = `${Math.min(size, innerWidth * 0.3)}px`;
}
fitName();
document.fonts?.ready.then(fitName);

/* ---------- one-tap questions ---------- */
const TOPIC = { prewedding: 'a pre-wedding shoot', engagement: 'our engagement', mehndi: 'our mehndi', haldi: 'our haldi', bride: 'bridal portraits', wedding: 'our wedding', reception: 'our reception', birthday: 'a birthday', anniversary: 'an anniversary' };
const longDate = (d) => new Date(`${d}T00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
const isoToday = (() => { const t = new Date(); return new Date(t - t.getTimezoneOffset() * 60000).toISOString().slice(0, 10); })();
$$('[data-ask]').forEach((a) => { a.href = wa(`Hello ${S.name}! I would like to ask about photographs for ${TOPIC[a.dataset.ask]}. Are you free, and what would it cost?`); a.target = '_blank'; a.rel = 'noopener'; });
$('[data-when]').elements.date.min = isoToday;
$('[data-when]').addEventListener('submit', (e) => {
  e.preventDefault();
  const d = e.target.elements.date.value;
  if (!d) { lenis ? lenis.scrollTo('#book') : $('#book').scrollIntoView(); return; }
  const f = $('[data-form]');
  f.elements.date.value = d; f.dispatchEvent(new Event('input'));
  window.open(wa(`Hello ${S.name}! Are you free on ${longDate(d)}? I would like to ask about photography.`), '_blank', 'noopener');
});

/* ---------- slow, weighted scrolling ---------- */
const lenis = reduced ? null : new Lenis({ autoRaf: true, lerp: 0.085, anchors: true });

/* ---------- entrances ---------- */
const io = new IntersectionObserver((entries) => {
  let n = 0;
  for (const e of entries) if (e.isIntersecting) {
    e.target.style.setProperty('--d', `${n++ * 140}ms`);
    e.target.classList.add('is-in');
    io.unobserve(e.target);
  }
}, { rootMargin: '0px 0px -8% 0px', threshold: 0 });
$$('.lead[data-r]').forEach((p) => {
  const words = p.textContent.trim().split(/\s+/);
  p.textContent = '';
  words.forEach((w, k) => { const s = document.createElement('span'); s.className = 'w'; s.style.setProperty('--k', k); s.textContent = w; p.append(s, ' '); });
});
{
  const el = $('[data-fit]'), whole = document.createElement('span');
  whole.className = 'sr'; whole.textContent = S.name;
  el.textContent = ''; el.append(whole);
  [...S.name].forEach((c, k) => { const i = document.createElement('i'); i.setAttribute('aria-hidden', 'true'); i.style.setProperty('--k', k); i.textContent = c === ' ' ? '\u00a0' : c; el.append(i); });
  io.observe(el);
}
$$('h2[data-r], .hal h2').forEach((h) => { const s = document.createElement('span'); s.append(...h.childNodes); h.append(s); });
$$('[data-r], .hal h2').forEach((el) => io.observe(el));

/* ---------- hero garland ---------- */
let garland = null;
const load = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
async function startGarland() {
  // On data saver or a very slow line the still garland stays, and nothing more is downloaded.
  const net = navigator.connection;
  if (net?.saveData || /2g/.test(net?.effectiveType || '')) return;
  const canvas = $('[data-garland]'), lite = phone.matches || matchMedia('(pointer: coarse)').matches;
  let from = (id) => `tex/${lite ? 's/' : ''}${id}.webp`;
  await load('garland.js?v=5');
  if (location.protocol === 'file:') {
    // Opened by double click: browsers block WebGL from reading files, so use the embedded copies.
    await load('tex/inline.js');
    from = (id) => window.RING_TEX[id];
  }
  garland = window.createGarland(canvas, { sources: RING.map(from), reduced, lite, ground: '#120c0d', onReady: () => document.documentElement.classList.add('gl'), head: () => $('[data-bar]').offsetHeight - 6, free: () => (heroCopy.offsetTop + Math.min($('h1').offsetTop, $('.hero__side').offsetTop)) / canvas.clientHeight });
  new IntersectionObserver(([e]) => garland.run(e.isIntersecting)).observe(canvas);
  update();
}
addEventListener('resize', () => { window.placeStill?.(); sizeHal(); });
document.fonts?.ready.then(() => { window.placeStill?.(); sizeHal(); queue(); garland?.refit(); });

/* ---------- photographs that move sideways load when their section is near ---------- */
$$('.flow, .strip').forEach((el) => new IntersectionObserver(([e]) => {
  if (e.isIntersecting) $$('img', el).forEach((i) => { i.loading = 'eager'; });
  el.classList.toggle('is-near', e.isIntersecting);
}, { rootMargin: '900px 0px' }).observe(el));

/* ---------- scroll scenes ---------- */
const heroCopy = $('[data-hero-copy]'), heroInside = $('[data-hero-inside]');
const halText = $('[data-hal-text]'), halPhoto = $('[data-hal-photo]'), halCap = $('[data-hal-cap]');
// Phones: the round photograph takes exactly the room left under the words, with the bride's face in its middle.
const hal = { r: 0, y: 70, shift: 0 };
function sizeHal() {
  const vh = innerHeight, top = halText.offsetTop + halText.offsetHeight + 24;
  hal.r = Math.max(60, Math.min(0.38 * innerWidth, (vh - top - 20) / 2));
  const mid = top + Math.max(hal.r, (vh - top - 20) * 0.45);
  hal.y = (mid / vh) * 100;
  hal.shift = mid - 0.5 * halPhoto.firstElementChild.offsetHeight;
}
sizeHal();
const gateArch = $('[data-gate-arch]'), gatePhoto = $('[data-gate-photo]'), gateA = $('[data-gate-a]'), gateB = $('[data-gate-b]');
const ringLine = $('[data-ring]');
const petals = particleField($('[data-petals]'), 'petals');
let rained = false;

// The haldi photograph is pinned while it opens; the row after it scrolls normally.
const halStage = $('.hal__stage'), halPin = document.createElement('div');
halPin.className = 'hal__pin';
halStage.before(halPin);
halPin.append(halStage);

const scenes = {
  hero(el, r, vh) {
    const p = clamp(-r.top / (r.height - vh || 1));
    garland?.setProgress(p);
    const out = soft(span(p, 0.04, 0.3)), into = soft(span(p, 0.55, 0.75));
    heroCopy.style.opacity = 1 - out;
    heroCopy.style.transform = `translateY(${-out * 60}px)`;
    heroCopy.style.visibility = out === 1 ? 'hidden' : '';
    heroInside.style.opacity = into;
    heroInside.style.transform = `translateY(${(1 - into) * 30}px)`;
  },
  hinge(el, r, vh) {
    const p = soft(span(vh - r.top, vh * 0.02, vh * 0.72));
    el.firstElementChild.style.transform = `rotateY(${(1 - p) * el.dataset.from}deg) translateY(${(1 - p) * 60}px)`;
  },
  rise(el, r, vh) {
    const p = soft(span(vh - r.top, 0, vh * 0.8));
    el.firstElementChild.style.transform = `rotateX(${(1 - p) * 38}deg) scale(${0.82 + 0.18 * p})`;
  },
  page(el, c, _vh, n) {
    if (!n) return;
    const p = clamp((c.bottom - n.top) / c.height);
    el.firstElementChild.style.transform = p ? `rotateX(${p * 16}deg) scale(${1 - p * 0.1})` : '';
  },
  gate(el, r, vh) {
    const p = clamp(-r.top / (r.height - vh || 1)), near = span(vh - r.top, vh * 0.35, vh * 1.15);
    const go = span(p, 0.1, 0.84), away = soft(span(p, 0.06, 0.34));
    gateArch.style.setProperty('--draw', 1 - soft(near));
    gateArch.style.transform = `translate(-50%,-50%) scale(${1 + 11 * go * go * go})`;
    gateArch.style.visibility = go === 1 ? 'hidden' : '';
    gatePhoto.style.transform = `scale(${1.12 - 0.12 * soft(go)})`;
    const small = phone.matches;
    gateA.style.opacity = gateB.style.opacity = (1 - away) * soft(near);
    gateA.style.transform = small ? `translateY(${-away * 60}px)` : `translate(${-away * 90}px,-50%)`;
    gateB.style.transform = small ? `translateY(${away * 60}px)` : `translate(${away * 90}px,-50%)`;
  },
  haldi(el, _r, vh, r) {
    const p = clamp(-r.top / (r.height - vh || 1));
    const out = soft(span(p, 0.03, 0.17)), open = soft(span(p, 0.15, 0.74)), move = soft(span(open, 0, 0.55));
    halText.style.opacity = 1 - out;
    halText.style.visibility = out === 1 ? 'hidden' : '';
    const w = innerWidth, small = phone.matches;
    const from = small ? hal.r : Math.min(0.24 * w, 0.38 * vh), to = Math.hypot(w, vh);
    const x = (small ? 50 : 74) + ((small ? 0 : -24) * move), y = small ? hal.y + (50 - hal.y) * move : 50;
    halPhoto.style.clipPath = open === 1 ? 'none' : `circle(${from + (to - from) * open * open}px at ${x}% ${y}%)`;
    // Keep the bride's face inside the small circle, then settle to the full picture.
    const k = 1 - move;
    halPhoto.firstElementChild.style.transform = small ? `translateY(${hal.shift * k}px)` : `translateX(${24 * k}%)`;
    halCap.style.opacity = soft(span(open, 0.45, 0.8));            // its words stay out of the small circle
    if (p > 0.86 && !rained) { rained = true; throwPetals(); }
    if (p < 0.4) rained = false;
  },
};

let ticking = false, lastY = scrollY;
const live = $$('[data-scene]'), shifts = $$('[data-shift]'), drifts = $$('[data-drift]'), depths = $$('[data-depth]');
const bar = $('[data-bar]'), dock = $('[data-dock]'), book = $('#book');
let mx = 0, my = 0;

// Everything is measured first and moved afterwards, so the browser lays the page out once per frame.
function update() {
  ticking = false;
  const vh = innerHeight, y = scrollY, small = phone.matches;
  const bookTop = book.getBoundingClientRect().top, full = document.documentElement.scrollHeight - vh || 1;
  const seen = (r) => r.bottom > -200 && r.top < vh + 200;
  const moves = [];
  if (!reduced) {
    const amount = small ? 0.4 : 1;
    for (const el of live) {
      const r = el.getBoundingClientRect(), scene = el.dataset.scene;
      if (!seen(r)) continue;
      const other = scene === 'page' ? el.nextElementSibling?.getBoundingClientRect() : scene === 'haldi' ? halPin.getBoundingClientRect() : null;
      moves.push(() => scenes[scene](el, r, vh, other));
    }
    const middle = (r) => (r.top + r.height / 2) / vh - 0.5;
    for (const el of shifts) {
      const r = el.parentElement.getBoundingClientRect();
      if (seen(r)) moves.push(() => { el.style.transform = `translateY(${middle(r) * el.dataset.shift * amount}px)`; });
    }
    for (const el of drifts) {
      const r = el.parentElement.getBoundingClientRect();
      if (seen(r)) moves.push(() => { el.style.transform = `scale(1.14) translateY(${middle(r) * -el.dataset.drift}%)`; });
    }
    for (const el of depths) {
      const r = el.parentElement.getBoundingClientRect();
      if (!seen(r)) continue;
      const d = +el.dataset.depth, k = ((el.offsetTop + el.offsetHeight / 2 + r.top) / vh - 0.5) * amount;
      moves.push(() => { el.style.transform = `translate3d(${mx * d * 0.4}px,${clamp(k, -1.2, 1.2) * d * 1.5 + my * d * 0.3}px,${d}px) rotateY(${mx * 5}deg) rotateX(${-my * 4}deg)`; });
    }
  }
  bar.classList.toggle('is-solid', y > vh * 1.2);
  if (Math.abs(y - lastY) > 6) { bar.classList.toggle('is-away', y > lastY && y > vh * 0.4); lastY = y; }
  dock.classList.toggle('is-on', (!small || y > vh * 1.6) && bookTop > vh * 0.8);
  ringLine.style.strokeDashoffset = 1 - clamp(y / full);
  for (const move of moves) move();
}
const queue = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
addEventListener('scroll', queue, { passive: true });
addEventListener('resize', () => { queue(); fitName(); });
if (matchMedia('(hover: hover)').matches && !reduced) {
  $('[data-depth-stage]').addEventListener('pointermove', (e) => { mx = (e.clientX / innerWidth) * 2 - 1; my = (e.clientY / innerHeight) * 2 - 1; queue(); });
}

/* ---------- haldi: throw marigold ---------- */
function throwPetals(x, y) {
  if (reduced) return;
  const w = innerWidth, h = innerHeight;
  if (x === undefined) for (let i = 0; i < 9; i++) petals.burst(w * (0.08 + i * 0.105), h * (0.75 + (i % 3) * 0.08), 26);
  else petals.burst(x, y, 60);
}
$('[data-throw]').addEventListener('click', (e) => { e.stopPropagation(); throwPetals(); });
halPhoto.addEventListener('click', (e) => { const r = halPhoto.getBoundingClientRect(); throwPetals(e.clientX - r.left, e.clientY - r.top); });
if (reduced) { halPhoto.style.clipPath = 'none'; halText.style.display = 'none'; halPin.style.height = 'auto'; }

/* ---------- reception: sparklers ---------- */
if (!reduced) {
  const c = $('[data-sparks]'), sparks = particleField(c, 'sparks');
  new IntersectionObserver(([e]) => sparks.emit(e.isIntersecting ? { x: phone.matches ? 0.02 : 0.205, y: 0.98 } : null), { threshold: 0.25 }).observe(c);
}

/* ---------- engagement: 3D carousel ---------- */
{
  const flow = $('[data-flow]'), cards = $$('img', flow);
  let at = 0, to = 2, held = null, startTo = 0, raf = 0;
  cards.forEach((c) => { c.style.objectPosition = c.dataset.pos; c.draggable = false; });
  const draw = () => {
    at += (to - at) * (reduced ? 1 : 0.11);
    const w = cards[0].offsetWidth;
    cards.forEach((c, i) => {
      const d = i - at, s = clamp(d, -1, 1), a = Math.abs(d);
      c.style.transform = `translateX(-50%) translateX(${s * w * 0.72 + (d - s) * w * 0.4}px) translateZ(${-Math.min(a, 1) * w * 0.42 - Math.max(0, a - 1) * 60}px) rotateY(${-s * 46}deg)`;
      c.style.zIndex = 50 - Math.round(a * 5);
      c.style.visibility = a > 5 ? 'hidden' : '';
    });
    raf = Math.abs(to - at) > 0.001 ? requestAnimationFrame(draw) : 0;
  };
  let mine = false;
  const go = (n) => { to = clamp(n, 0, cards.length - 1); if (!raf) raf = requestAnimationFrame(draw); };
  flow.addEventListener('pointerdown', (e) => { mine = true; held = e.clientX; startTo = to; flow.setPointerCapture(e.pointerId); flow.classList.add('is-held'); });
  flow.addEventListener('pointermove', (e) => { if (held !== null) go(startTo - (e.clientX - held) / (cards[0].offsetWidth * 0.72)); });
  const drop = () => { if (held === null) return; held = null; flow.classList.remove('is-held'); go(Math.round(to)); };
  flow.addEventListener('pointerup', drop);
  flow.addEventListener('pointercancel', drop);
  flow.addEventListener('keydown', (e) => { mine = true; if (e.key === 'ArrowRight') go(Math.round(to) + 1); if (e.key === 'ArrowLeft') go(Math.round(to) - 1); });
  if (!reduced) {
    let inView = false, over = false, way = 1;
    new IntersectionObserver(([e]) => { inView = e.isIntersecting; }, { threshold: 0.5 }).observe(flow);
    flow.addEventListener('pointerenter', (e) => { over = e.pointerType === 'mouse'; });
    flow.addEventListener('pointerleave', () => { over = false; });
    setInterval(() => {
      if (mine || over || !inView || document.hidden) return;
      const n = Math.round(to);
      if (n + way < 0 || n + way >= cards.length) way = -way;
      go(n + way);
    }, 3800);
  }
  const step = (n) => go(Math.round(to) + n < 0 ? cards.length - 1 : (Math.round(to) + n) % cards.length);
  $('[data-flow-prev]').addEventListener('click', () => { mine = true; step(-1); });
  $('[data-flow-next]').addEventListener('click', () => { mine = true; step(1); });
  new IntersectionObserver(([e], ob) => { if (e.isIntersecting) { go(4); ob.disconnect(); } }, { threshold: 0.35 }).observe(flow);
  addEventListener('resize', () => { if (!raf) raf = requestAnimationFrame(draw); });
  draw();
}

/* ---------- birthday strip: second copy for a seamless loop ---------- */
{
  const run = $('.strip__run');
  if (!reduced) $$('img', run).forEach((i) => { const c = i.cloneNode(); c.alt = ''; c.setAttribute('aria-hidden', 'true'); run.append(c); });
  lenis?.on('scroll', ({ velocity }) => { const a = run.getAnimations()[0]; if (a) a.playbackRate += (1 + Math.min(7, Math.abs(velocity) * 0.22) - a.playbackRate) * 0.12; });
}

/* ---------- a gold cursor that says what a picture does ---------- */
if (matchMedia('(hover: hover) and (pointer: fine)').matches && !reduced) {
  const cur = document.createElement('div'), word = document.createElement('span');
  cur.className = 'cur'; cur.setAttribute('aria-hidden', 'true'); cur.append(word); document.body.append(cur);
  document.documentElement.classList.add('has-cur');
  let tx = 0, ty = 0, x = 0, y = 0, raf = 0, moved = false;
  const step = () => {
    x += (tx - x) * 0.2; y += (ty - y) * 0.2;
    cur.style.transform = `translate3d(${x}px,${y}px,0)`;
    raf = Math.hypot(tx - x, ty - y) > 0.2 ? requestAnimationFrame(step) : 0;
  };
  const sense = (el) => {
    const t = el?.closest?.('[data-cursor]');
    if (t && !cur.classList.contains('is-on')) { x = tx; y = ty; }
    if (t) word.textContent = t.dataset.cursor;
    cur.classList.toggle('is-on', !!t);
  };
  addEventListener('pointermove', (e) => { moved = true; tx = e.clientX; ty = e.clientY; sense(e.target); if (!raf) raf = requestAnimationFrame(step); }, { passive: true });
  addEventListener('scroll', () => moved && sense(document.elementFromPoint(tx, ty)), { passive: true });
  document.documentElement.addEventListener('pointerleave', () => cur.classList.remove('is-on'));
}

/* ---------- album ---------- */
const NAMES = Object.fromEntries(FUNCTIONS.map(([k, n]) => [k, n]));
const mixed = [];                                          // "All" deals one photo from each function in turn
{
  const piles = FUNCTIONS.map(([k]) => PHOTOS.filter((p) => p.cat === k));
  for (let i = 0; mixed.length < PHOTOS.length; i++) piles.forEach((q) => q[i] && mixed.push(q[i]));
}
const grid = $('[data-grid]'), more = $('[data-more]'), tabs = $('[data-tabs]');
let current = mixed, shown = 0;
const PAGE = 16;
let cols = [], heights = [];

function layout() {
  const n = phone.matches ? 2 : 4;
  grid.textContent = '';
  cols = Array.from({ length: n }, () => { const c = document.createElement('div'); c.className = 'alb__col'; grid.append(c); return c; });
  heights = cols.map(() => 0);
}
function deal(count) {
  current.slice(shown, shown + count).forEach((p, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'shot'; b.dataset.cursor = 'View';
    b.style.aspectRatio = `${p.w}/${p.h}`;
    b.style.setProperty('--n', i);
    const at = shown + i;
    b.setAttribute('aria-label', `Open ${NAMES[p.cat].toLowerCase()} photograph ${at + 1}`);
    const img = new Image(p.w, p.h);
    img.loading = 'lazy'; img.decoding = 'async'; img.alt = ''; img.src = `img/${p.id}-s.webp`;
    b.append(img);
    b.addEventListener('click', () => openBox(at));
    const k = heights.indexOf(Math.min(...heights));
    heights[k] += p.h / p.w;
    cols[k].append(b);
    io.observe(b);
  });
  shown = Math.min(current.length, shown + count);
  more.hidden = shown >= current.length;
}
function choose(cat) {
  $$('button', tabs).forEach((b) => b.setAttribute('aria-pressed', b.dataset.cat === cat));
  current = cat === 'all' ? mixed : PHOTOS.filter((p) => p.cat === cat);
  shown = 0; layout(); deal(PAGE);
}
[['all', 'All'], ...FUNCTIONS].forEach(([k, n]) => {
  const b = document.createElement('button');
  b.type = 'button'; b.dataset.cat = k; b.textContent = n;
  b.addEventListener('click', () => (document.startViewTransition && !reduced ? document.startViewTransition(() => choose(k)) : choose(k)));
  tabs.append(b);
});
choose('all');
more.addEventListener('click', () => deal(PAGE));
phone.addEventListener('change', () => { const n = shown; shown = 0; layout(); deal(n); });
if (matchMedia('(hover: hover)').matches && !reduced) {
  grid.addEventListener('pointermove', (e) => {
    const b = e.target.closest('.shot');
    if (!b) return;
    const r = b.getBoundingClientRect();
    b.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 12}deg`);
    b.style.setProperty('--rx', `${((e.clientY - r.top) / r.height - 0.5) * -10}deg`);
  });
  grid.addEventListener('pointerout', (e) => { const b = e.target.closest('.shot'); if (b && !b.contains(e.relatedTarget)) { b.style.removeProperty('--rx'); b.style.removeProperty('--ry'); } });
}

/* ---------- phone menu ---------- */
{
  const menu = $('[data-menu]'), shut = () => menu.close();
  $('[data-menu-open]').addEventListener('click', () => { lenis?.stop(); menu.showModal(); });
  $('[data-menu-close]').addEventListener('click', shut);
  $$('a', menu).forEach((a) => a.addEventListener('click', () => { shut(); lenis?.start(); }));
  menu.addEventListener('close', () => lenis?.start());
  matchMedia('(min-width: 901px) and (min-height: 521px)').addEventListener('change', (e) => { if (e.matches && menu.open) shut(); });
}

/* ---------- buttons lean towards the pointer ---------- */
if (matchMedia('(hover: hover) and (pointer: fine)').matches && !reduced) {
  $$('.button').forEach((b) => {
    b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); b.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.16}px ${(e.clientY - r.top - r.height / 2) * 0.24}px`; });
    b.addEventListener('pointerleave', () => { b.style.translate = ''; });
  });
}

/* ---------- lightbox ---------- */
const box = $('[data-box]'), boxImg = $('[data-box-img]'), boxCap = $('[data-box-cap]');
let open = 0;
function show(i) {
  open = (i + current.length) % current.length;
  const p = current[open];
  const img = boxImg.cloneNode();
  img.src = `img/${p.id}-l.webp`; img.alt = `${NAMES[p.cat]} photograph`;
  $('img', box).replaceWith(img);
  $('[data-box-ask]').href = wa(`Hello ${S.name}! I saw your ${NAMES[p.cat].toLowerCase()} photographs and would like some like them. Are you free, and what would it cost?`);
  boxCap.textContent = `${NAMES[p.cat]}, ${open + 1} of ${current.length}`;
  new Image().src = `img/${current[(open + 1) % current.length].id}-l.webp`;
}
function openBox(i) { show(i); lenis?.stop(); box.showModal(); document.documentElement.style.overflow = 'hidden'; }
$('[data-box-prev]').addEventListener('click', () => show(open - 1));
$('[data-box-next]').addEventListener('click', () => show(open + 1));
$('[data-box-ask]').target = '_blank'; $('[data-box-ask]').rel = 'noopener';
$('[data-box-close]').addEventListener('click', () => box.close());
box.addEventListener('close', () => { lenis?.start(); document.documentElement.style.overflow = ''; });
box.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') show(open - 1); if (e.key === 'ArrowRight') show(open + 1); });
{
  let x = null;
  box.addEventListener('pointerdown', (e) => { x = e.target.closest('button') ? null : e.clientX; });
  box.addEventListener('pointerup', (e) => { if (x !== null && Math.abs(e.clientX - x) > 45) show(open + (e.clientX < x ? 1 : -1)); x = null; });
}

/* ---------- booking: the garland that fills up ---------- */
{
  const NS = 'http://www.w3.org/2000/svg';
  const svg = $('[data-mala]'), picks = $('[data-picks]'), form = $('[data-form]'), msg = $('[data-msg]');
  const chosen = new Set();
  const make = (t, a, to) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); to.append(e); return e; };
  const string = make('path', { d: 'M-20 -10 C 190 650, 1250 650, 1460 -10' }, svg);
  const total = string.getTotalLength(), COUNT = 45;
  let beads = null;
  const plait = () => beads ??= Array.from({ length: COUNT }, (_, i) => {   // over a thousand petals, made only when needed
    const q = string.getPointAtLength(((i + 0.5) / COUNT) * total);
    const g = make('g', { transform: `translate(${q.x} ${q.y}) rotate(${(i * 47) % 360})` }, svg);
    const f = make('g', { class: 'fl' }, g);
    f.style.setProperty('--k', i % 12); f.style.setProperty('--i', i);
    const petals = [];
    [[11, 21, 9], [8, 13, 8], [5, 6, 6]].forEach(([n, d, r], layer) => {
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + layer * 0.4;
        petals.push([layer, make('circle', { cx: Math.cos(a) * d, cy: Math.sin(a) * d, r }, f)]);
      }
    });
    return { f, petals };
  });
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); return `rgb(${[16, 8, 0].map((s) => Math.round(k > 0 ? ((n >> s) & 255) + (255 - ((n >> s) & 255)) * k : ((n >> s) & 255) * (1 + k))).join()})`; };

  function text() {
    const d = new FormData(form), name = d.get('name').trim(), place = d.get('place').trim(), date = d.get('date'), note = d.get('note').trim();
    const list = FUNCTIONS.filter(([k]) => chosen.has(k)).map(([, n]) => n.toLowerCase());
    const joined = list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : list[0];
    let t = `Hello${S.name !== 'Studio Name' ? ` ${S.name}` : ''}! `;
    if (name) t += `This is ${name}. `;
    t += joined ? `We are planning: ${joined}` : 'We are planning a function';
    if (date) t += `, starting ${longDate(date)}`;
    if (place) t += `, at ${place}`;
    return `${t}. ${note ? `${note.replace(/[.\s]+$/, '')}. ` : ''}Are you free, and what would it cost?`;
  }
  function paint() {
    const list = FUNCTIONS.filter(([k]) => chosen.has(k));
    plait().forEach((b, i) => {
      const f = list[Math.floor((i / COUNT) * list.length)];
      b.f.classList.toggle('on', !!f);
      if (f) b.petals.forEach(([layer, c]) => c.setAttribute('fill', shade(f[2], [-0.14, 0.08, 0.3][layer])));
    });
    msg.textContent = text();
  }
  FUNCTIONS.forEach(([k, n, c, ci]) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'pick'; b.textContent = n;
    b.style.setProperty('--c', c); b.style.setProperty('--ci', ci);
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => {
      if (!chosen.delete(k)) chosen.add(k);
      b.setAttribute('aria-pressed', chosen.has(k));
      paint();
    });
    picks.append(b);
  });
  form.addEventListener('input', paint);
  $('[data-send-wa]').addEventListener('click', () => { bloom(); window.open(wa(text()), '_blank', 'noopener'); });

  /* The enquiry goes to the studio's inbox through Web3Forms (config: formKey). */
  const status = $('[data-status]'), send = $('[data-send]');
  const say = (t, bad) => { status.textContent = t; status.classList.toggle('is-bad', !!bad); };
  form.elements.date.min = isoToday;
  const bloom = () => { svg.classList.remove('is-bloom'); svg.getBoundingClientRect(); svg.classList.add('is-bloom'); };
  svg.addEventListener('animationend', (e) => { if (e.target === beads.at(-1).f) svg.classList.remove('is-bloom'); });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const v = (k) => form.elements[k].value.trim();
    const details = {
      Name: v('name'), Phone: v('phone'), Email: v('email'),
      Functions: FUNCTIONS.filter(([k]) => chosen.has(k)).map(([, n]) => n).join(', '),
      'First function date': v('date') && v('date').split('-').reverse().join('-'),
      'City or venue': v('place'), Message: v('note'),
    };
    for (const k in details) if (!details[k]) delete details[k];
    const subject = `Photography enquiry from ${details.Name}`;
    if (!S.formKey) {
      if (!S.email) { window.open(wa(text()), '_blank', 'noopener'); return; }
      const body = Object.entries(details).map(([k, x]) => `${k}: ${x}`).join('\n');
      location.href = `mailto:${S.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      say('Your email app should open with everything filled in. Press send there, or use WhatsApp instead.');
      return;
    }
    if (send.disabled) return;
    send.disabled = true; send.textContent = 'Sending…'; say('');
    try {
      const { Email, ...rest } = details;
      const r = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ access_key: S.formKey, subject, from_name: `${S.name} website`, ...(Email && { email: Email }), ...rest, botcheck: form.elements.botcheck.checked }),
        signal: AbortSignal.timeout(20000),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.success) throw new Error(j.message || j.body?.message || r.status);
      form.reset(); paint(); bloom();
      say(`Thank you, ${details.Name}. Your enquiry has been sent.`);
    } catch (err) {
      console.warn('Enquiry not sent:', err);
      say('That did not go through. Your details are still here, so please try again or send them on WhatsApp.', true);
    } finally {
      send.disabled = false; send.textContent = 'Send enquiry';
    }
  });
  // Start with a common wedding set so the garland is never bare.
  ['haldi', 'mehndi', 'wedding', 'reception'].forEach((k) => { chosen.add(k); picks.children[FUNCTIONS.findIndex((f) => f[0] === k)].setAttribute('aria-pressed', 'true'); });
  msg.textContent = text();
  new IntersectionObserver(([e], ob) => { if (e.isIntersecting) { plait(); ob.disconnect(); } }, { rootMargin: '1200px 0px' }).observe(svg);
  new IntersectionObserver(([e], ob) => { if (e.isIntersecting) { paint(); ob.disconnect(); } }, { threshold: 0.2 }).observe(svg);
}

update();
// The 3D code waits until the page itself has loaded and the phone has a free moment.
{
  const begin = () => startGarland().catch((err) => { console.warn('3D garland unavailable:', err); document.documentElement.classList.remove('gl'); });
  const soon = () => ('requestIdleCallback' in window ? requestIdleCallback(begin, { timeout: 1500 }) : setTimeout(begin, 300));
  if (document.readyState === 'complete') soon(); else addEventListener('load', soon);
}
