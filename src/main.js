import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { createScene } from './scene.js';
import { initGallery } from './gallery.js';

clearTimeout(window.batasMuat);
gsap.registerPlugin(ScrollTrigger, SplitText);
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);
// Token motion (skill cinematic-gsap-lenis-motion-system): halus, sedikit tertunda, tanpa pantulan
gsap.defaults({ ease: 'power4.out', duration: 0.95 });

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------- 3D ---------- */
const scene = createScene($('.webgl'), { reduced });
if (!scene) document.documentElement.classList.add('no-webgl');
const narrowMQ = window.matchMedia('(max-width: 900px)');

// Posisi bola per section, dihitung dari lebar layar saat ini
function buildPresets() {
  const narrow = narrowMQ.matches;
  const k = narrow ? 0.3 : 1; // geser horizontal lebih kecil di layar sempit
  const P = {
    hero:     { x: narrow ? 0.8 : 2.05, y: narrow ? 1.5 : 0.78, scale: narrow ? 0.36 : 0.64, rotY: 0, smoke: 1, particles: 1, amp: 0.22 },
    about:    { x: 2.5 * k, y: 0.1, scale: 0.72, rotY: 0.8, smoke: 0.55, particles: 0.8, amp: 0.3 },
    projects: { x: 3.35 * k, y: 1.85, scale: 0.3, rotY: 1.6, smoke: 0.35, particles: 0.6, amp: 0.18 },
    skills:   { x: 3.1 * k, y: -1.35, scale: 0.55, rotY: 2.4, smoke: 0.45, particles: 0.7, amp: 0.34 },
    exp:      { x: 3.5 * k, y: 1.5, scale: 0.36, rotY: 4.0, smoke: 0.45, particles: 0.7, amp: 0.3 },
    certs:    { x: 2.7 * k, y: -1.45, scale: 0.4, rotY: 4.3, smoke: 0.4, particles: 0.65, amp: 0.26 },
    contact:  { x: 3.0 * k, y: -1.05, scale: 0.8, rotY: 6.2, smoke: 1.15, particles: 1, amp: 0.28 },
  };
  // Layar sempit: teks memenuhi lebar, jadi bola dikecilkan dan diletakkan di tepi atas/bawah
  if (narrow) {
    let flip = 1;
    for (const [name, p] of Object.entries(P)) {
      if (name === 'hero') continue;
      p.scale *= 0.6; p.y = 1.75 * flip; flip *= -1;
    }
    // Kontak: deretan link ada di bawah, jadi bola diparkir di ruang kosong di atas judul
    P.contact.y = 1.85; P.contact.scale = 0.4;
  }
  return P;
}
let PRESETS = buildPresets();
let currentScene = 'hero';
function goTo(name, duration = 1.8) {
  currentScene = name;
  if (!scene) return;
  gsap.to(scene.state, {
    ...PRESETS[name], duration: reduced ? 0 : duration, ease: 'power3.inOut', overwrite: 'auto',
    onUpdate: scene.requestRender,
  });
}
// Ukuran jendela berubah: hitung ulang posisi dan pindahkan bola ke posisi barunya
let resizeT;
window.addEventListener('resize', () => {
  clearTimeout(resizeT);
  resizeT = setTimeout(() => {
    PRESETS = buildPresets();
    if (!document.body.classList.contains('is-loading')) goTo(currentScene, 0.9);
  }, 150);
});

/* ---------- Smooth scroll ---------- */
let lenis = null;
if (!reduced) {
  lenis = new Lenis({ lerp: 0.08, smoothWheel: true, wheelMultiplier: 0.9 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop();
}
function scrollToTarget(hash) {
  const target = document.getElementById(hash.slice(1));
  if (!target) return;
  const el = hash === '#top' ? 0 : target;
  // Fokus ikut pindah ke tujuan (skip link & navigasi keyboard), tanpa lompatan scroll
  if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
  lenis ? lenis.scrollTo(el, { duration: 1.6 }) : (el === 0 ? window.scrollTo(0, 0) : el.scrollIntoView());
}
$$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
  const h = a.getAttribute('href');
  if (h.length < 2) return;
  e.preventDefault();
  closeMenu();
  scrollToTarget(h);
  // URL ikut bagian yang dituju, supaya bisa dibagikan
  history.replaceState(null, '', h === '#top' ? location.pathname + location.search : h);
}));
// Dibuka dari link dengan hash (mis. /#proyek): gulir ke sana setelah halaman siap
const openInitialHash = () => { if (location.hash.length > 1) scrollToTarget(location.hash); };

/* ---------- Mobile menu ---------- */
const menuBtn = $('.nav__menu');
const menu = $('#mobile-menu');
const behindMenu = () => [$('main'), $('.footer')];
function closeMenu() {
  if (menu.hidden) return;
  menu.hidden = true; menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.textContent = 'Menu';
  behindMenu().forEach((el) => { el.inert = false; });
  lenis?.start();
  menuBtn.focus();
}
menuBtn.addEventListener('click', () => {
  const open = menu.hidden;
  menu.hidden = !open;
  menuBtn.setAttribute('aria-expanded', String(open));
  menuBtn.textContent = open ? 'Tutup' : 'Menu';
  open ? lenis?.stop() : lenis?.start();
  behindMenu().forEach((el) => { el.inert = open; });
  if (open) menu.querySelector('a')?.focus();
  else menuBtn.focus();
  if (open && !reduced) gsap.from($$('a', menu), { yPercent: 60, autoAlpha: 0, stagger: 0.06, duration: 0.9 });
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) closeMenu(); });

/* ---------- Jam WIB ---------- */
const clock = $('[data-clock]');
const fmt = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });
const tickClock = () => { clock.textContent = fmt.format(new Date()); };
tickClock(); setInterval(tickClock, 15000);

/* ---------- Cursor + magnet ---------- */
if (finePointer && !reduced) {
  document.documentElement.classList.add('has-cursor');
  const cur = $('.cursor');
  const label = $('.cursor__label');
  const dotX = gsap.quickTo('.cursor__dot', 'x', { duration: 0.12, ease: 'power3' });
  const dotY = gsap.quickTo('.cursor__dot', 'y', { duration: 0.12, ease: 'power3' });
  const ringX = gsap.quickTo('.cursor__ring', 'x', { duration: 0.35, ease: 'power3.out' });
  const ringY = gsap.quickTo('.cursor__ring', 'y', { duration: 0.35, ease: 'power3.out' });
  window.addEventListener('pointermove', (e) => {
    dotX(e.clientX); dotY(e.clientY); ringX(e.clientX); ringY(e.clientY);
    scene?.setMouse((e.clientX / innerWidth) * 2 - 1, -((e.clientY / innerHeight) * 2 - 1));
  });
  $$('a, button, summary, [data-cursor]').forEach((el) => {
    el.addEventListener('pointerenter', () => {
      const txt = el.dataset.cursor;
      cur.classList.add('is-hover');
      if (txt) { label.textContent = txt; cur.classList.add('has-label'); }
    });
    el.addEventListener('pointerleave', () => cur.classList.remove('is-hover', 'has-label'));
  });
  // Magnet: hanya x/y, kekuatan kecil, kembali dengan halus
  $$('.magnetic').forEach((el) => {
    const inner = el.querySelector('span');
    const strength = Number(el.dataset.magnetic || 0.18);
    const xTo = gsap.quickTo(el, 'x', { duration: 0.45, ease: 'power3.out' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.45, ease: 'power3.out' });
    const ixTo = gsap.quickTo(inner, 'x', { duration: 0.5, ease: 'power3.out' });
    const iyTo = gsap.quickTo(inner, 'y', { duration: 0.5, ease: 'power3.out' });
    let r;
    el.addEventListener('pointerenter', () => { r = el.getBoundingClientRect(); });
    el.addEventListener('pointermove', (e) => {
      if (!r) r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      xTo(dx * strength); yTo(dy * strength); ixTo(dx * 0.08); iyTo(dy * 0.08);
    });
    el.addEventListener('pointerleave', () => { r = null; xTo(0); yTo(0); ixTo(0); iyTo(0); });
  });
  // Keahlian: sorotan mengikuti kursor; garis antar kartu ikut menyala
  const grid = $('.skills__grid');
  if (grid) {
    const skills = $$('.skill', grid);
    let rects = null, raf = 0, ev = null;
    const measure = () => { rects = { g: grid.getBoundingClientRect(), s: skills.map((el) => el.getBoundingClientRect()) }; };
    const paint = () => {
      raf = 0;
      grid.style.setProperty('--gx', `${ev.clientX - rects.g.left}px`);
      grid.style.setProperty('--gy', `${ev.clientY - rects.g.top}px`);
      skills.forEach((el, i) => {
        el.style.setProperty('--mx', `${ev.clientX - rects.s[i].left}px`);
        el.style.setProperty('--my', `${ev.clientY - rects.s[i].top}px`);
      });
    };
    grid.addEventListener('pointerenter', measure);
    grid.addEventListener('pointermove', (e) => { if (!rects) measure(); ev = e; if (!raf) raf = requestAnimationFrame(paint); });
    grid.addEventListener('pointerleave', () => { rects = null; grid.style.removeProperty('--gx'); grid.style.removeProperty('--gy'); });
    window.addEventListener('scroll', () => { rects = null; }, { passive: true });
  }
  // Kartu: miring maksimal 4°
  $$('[data-tilt]').forEach((card) => {
    gsap.set(card, { transformPerspective: 1200 });
    const rxTo = gsap.quickTo(card, 'rotationX', { duration: 0.6, ease: 'power3.out' });
    const ryTo = gsap.quickTo(card, 'rotationY', { duration: 0.6, ease: 'power3.out' });
    let r;
    card.addEventListener('pointerenter', () => { r = card.getBoundingClientRect(); });
    card.addEventListener('pointermove', (e) => {
      if (!r) r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      card.style.setProperty('--mx', `${px * 100}%`);
      card.style.setProperty('--my', `${py * 100}%`);
      ryTo((px - 0.5) * 7); rxTo((0.5 - py) * 5);
    });
    card.addEventListener('pointerleave', () => { r = null; rxTo(0); ryTo(0); });
  });
} else if (scene) {
  window.addEventListener('pointermove', (e) => scene.setMouse((e.clientX / innerWidth) * 2 - 1, -((e.clientY / innerHeight) * 2 - 1)));
}

/* ---------- Jeda animasi dekoratif (marquee, 3D, grain) ---------- */
let marquee = null;
let motionPaused = false;
const motionBtn = $('.motion-toggle');
if (reduced) motionBtn.hidden = true; // sudah statis
motionBtn.addEventListener('click', () => {
  motionPaused = !motionPaused;
  motionBtn.setAttribute('aria-pressed', String(motionPaused));
  motionBtn.textContent = motionPaused ? 'Lanjutkan animasi' : 'Jeda animasi';
  document.documentElement.classList.toggle('motion-paused', motionPaused);
  if (marquee) motionPaused ? marquee.pause() : marquee.play();
  if (scene) motionPaused ? scene.stop() : scene.start();
});

/* ---------- Nav: sembunyi saat turun, aktif per section ---------- */
const nav = $('.nav');
ScrollTrigger.create({
  start: 120, end: 'max',
  onUpdate: (self) => nav.classList.toggle('is-hidden', self.direction === 1 && self.scroll() > 400 && menu.hidden),
});

/* ---------- Nomor section besar di belakang judul ---------- */
const ghosts = $$('.section__head').map((head) => {
  const n = head.querySelector('.overline')?.textContent.match(/^\s*(\d{2})/)?.[1];
  if (!n) return null;
  const g = document.createElement('span');
  g.className = 'ghost-num'; g.setAttribute('aria-hidden', 'true'); g.textContent = n;
  head.prepend(g);
  return g;
}).filter(Boolean);

/* ---------- Animasi yang butuh font sudah siap ---------- */
function setupScrollAnimations() {
  // Judul section: baris naik dari balik masker
  // Koreografi section: label (overline) dulu, lalu judul per baris
  $$('.section__head, .projects__head').forEach((head) => {
    const over = head.querySelector('.overline');
    if (over) gsap.from(over, { y: 14, autoAlpha: 0, duration: 0.8, scrollTrigger: { trigger: head, start: 'top 82%', once: true } });
  });
  $$('[data-split]').forEach((el) => {
    if (el.closest('.hero')) return;
    const afterLabel = el.closest('.section__head, .projects__head') ? 0.15 : 0;
    SplitText.create(el, {
      type: 'lines', mask: 'lines', autoSplit: true,
      onSplit: (self) => gsap.from(self.lines, {
        yPercent: 110, stagger: 0.11, duration: 1, delay: afterLabel,
        scrollTrigger: { trigger: el, start: 'top 84%', once: true },
      }),
    });
  });

  // Paragraf tentang: kata menyala bertahap
  const st = $('[data-words]');
  SplitText.create(st, {
    type: 'words', wordsClass: 'w', autoSplit: true,
    onSplit: (self) => gsap.to(self.words, {
      opacity: 1, stagger: 0.1, ease: 'none',
      scrollTrigger: { trigger: st, start: 'top 78%', end: 'bottom 50%', scrub: 1 },
    }),
  });

  // Elemen umum muncul dari bawah. Tanpa blur: filter memaksa repaint tiap frame dan
  // membuat lonjakan saat banyak elemen muncul bersamaan. Hanya transform + opacity.
  const revealEls = $$('.reveal-up');
  gsap.set(revealEls, { y: 36, autoAlpha: 0 });
  ScrollTrigger.batch(revealEls, {
    start: 'top 82%', once: true,
    onEnter: (b) => gsap.to(b, { y: 0, autoAlpha: 1, stagger: 0.075, duration: 0.95, overwrite: true }),
  });

  // Angka berjalan
  $$('[data-counter]').forEach((el) => {
    const obj = { v: 0 };
    gsap.to(obj, {
      v: Number(el.dataset.counter), duration: 2, ease: 'power2.out',
      scrollTrigger: { trigger: el, start: 'top 85%', once: true },
      onUpdate: () => { el.textContent = String(Math.round(obj.v)).padStart(2, '0'); },
    });
  });

  // Marquee: kecepatan ikut kecepatan scroll
  marquee = gsap.to('[data-marquee]', { xPercent: -50, repeat: -1, duration: 38, ease: 'none', paused: motionPaused });
  const easeBack = gsap.to(marquee, { timeScale: 1, duration: 1.4, ease: 'power3.out', paused: true });
  ScrollTrigger.create({
    trigger: '.marquee', start: 'top bottom', end: 'bottom top',
    onUpdate: (self) => {
      const v = self.getVelocity();
      if (motionPaused) return;
      marquee.timeScale(gsap.utils.clamp(-3, 3, 1 + v / 600));
      easeBack.invalidate().restart(); // satu tween dipakai ulang, bukan tween baru tiap update
      if (scene) scene.state.spin = Math.min(Math.abs(v) / 2500, 1.2);
    },
  });

  // Proyek: geser horizontal sambil dipin (desktop)
  const mm = gsap.matchMedia();
  mm.add('(min-width: 901px)', () => {
    const root = document.documentElement;
    root.classList.add('geser');
    const track = $('.projects__track');
    const pin = $('.projects__pin');
    const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
    const cards = $$('.projects__track > .card:not(.card--end)');
    const countEl = $('.projects__count b');
    const barTo = gsap.quickSetter('.projects__bar span', 'scaleX');
    let lefts = [], shown = 0, idle = null;
    const slide = gsap.to(track, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: {
        trigger: '.projects', pin: '.projects__pin', start: 'top top', end: () => `+=${dist()}`,
        scrub: 1, invalidateOnRefresh: true, anticipatePin: 1,
        onRefresh: () => { lefts = cards.map((c) => c.offsetLeft + c.offsetWidth / 2); },
        // Penghitung hanya berjalan saat section proyek aktif (+ sisa waktu scrub)
        onToggle: (self) => {
          if (self.isActive) { idle?.kill(); gsap.ticker.add(onTick); }
          else idle = gsap.delayedCall(1.3, () => { gsap.ticker.remove(onTick); onTick(); });
        },
      },
    });
    // Ikut posisi track yang sebenarnya (sudah dihaluskan scrub), bukan posisi scroll mentah
    const onTick = () => {
      const x = -gsap.getProperty(track, 'x');
      const d = dist();
      barTo(d ? x / d : 0);
      let i = 0;
      // Kartu dianggap aktif saat titik tengahnya melewati tengah layar
      lefts.forEach((c, n) => { if (c <= x + innerWidth / 2) i = n; });
      if (i !== shown) { shown = i; countEl.textContent = String(i + 1).padStart(2, '0'); }
    };
    // Navigasi Tab: gulir halaman sampai kartu yang difokus ada di tengah layar.
    // Browser juga menggeser isi .projects__pin sendiri; itu dikembalikan supaya deretan kartu tidak rusak.
    const resetPin = () => { if (pin.scrollLeft) pin.scrollLeft = 0; };
    const onFocus = (e) => {
      if (!e.target.matches(':focus-visible')) return;
      resetPin();
      const card = e.target.closest('.card');
      const x = gsap.utils.clamp(0, dist(), card.offsetLeft + card.offsetWidth / 2 - innerWidth / 2);
      const y = slide.scrollTrigger.start + x;
      lenis ? lenis.scrollTo(y, { duration: 0.6, force: true }) : window.scrollTo(0, y);
    };
    pin.addEventListener('scroll', resetPin);
    track.addEventListener('focusin', onFocus);
    // Isi visual tiap kartu bergeser sedikit lebih lambat dari kartunya: kesan kedalaman
    $$('.card__visual > *').forEach((layer) => {
      gsap.fromTo(layer, { xPercent: 5 }, {
        xPercent: -5, ease: 'none',
        scrollTrigger: { trigger: layer.closest('.card'), containerAnimation: slide, start: 'left right', end: 'right left', scrub: 1.2 },
      });
    });
    return () => {
      idle?.kill(); gsap.ticker.remove(onTick);
      pin.removeEventListener('scroll', resetPin); track.removeEventListener('focusin', onFocus);
      root.classList.remove('geser');
    };
  });
  // Kartu proyek masuk bertahap
  // batch: di desktop semua kartu masuk bersamaan bertahap; di HP (bertumpuk) tiap kartu saat terlihat
  const cards = $$('.projects__track > .card');
  gsap.set(cards, { y: 48, autoAlpha: 0 });
  ScrollTrigger.batch(cards, {
    start: 'top 85%', once: true,
    onEnter: (b) => gsap.to(b, { y: 0, autoAlpha: 1, stagger: 0.08, duration: 1.05, overwrite: true }),
  });

  // Garis timeline
  gsap.to('.timeline__line span', {
    scaleY: 1, ease: 'none',
    scrollTrigger: { trigger: '.timeline', start: 'top 70%', end: 'bottom 60%', scrub: 1.2 },
  });

  // Garis progres scroll di atas layar
  gsap.to('.progress span', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } });

  // Nomor section besar bergerak lebih lambat dari isi
  ghosts.forEach((g) => gsap.fromTo(g, { yPercent: 25 }, {
    yPercent: -25, ease: 'none',
    scrollTrigger: { trigger: g.parentElement, start: 'top bottom', end: 'bottom top', scrub: 1 },
  }));

  // Titik timeline menyala saat garisnya lewat
  $$('.tl').forEach((tl) => ScrollTrigger.create({
    trigger: tl, start: 'top 62%',
    onEnter: () => tl.classList.add('is-on'), onLeaveBack: () => tl.classList.remove('is-on'),
  }));

  // Chip keahlian muncul berurutan
  $$('.skill').forEach((sk) => gsap.from($$('.chips li', sk), {
    y: 12, autoAlpha: 0, stagger: 0.035, duration: 0.7,
    scrollTrigger: { trigger: sk, start: 'top 78%', once: true },
  }));

  // Hero: saat discroll keluar, judul bergerak lebih lambat dan isi bawah memudar
  gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 1.2 } })
    .to('.hero__title', { yPercent: 18, ease: 'none' }, 0)
    .to('.hero__over', { y: -40, autoAlpha: 0, ease: 'none' }, 0)
    .to('.hero__bottom', { y: -70, autoAlpha: 0, ease: 'none' }, 0)
    .fromTo('.hero__meta', { autoAlpha: 1 }, { autoAlpha: 0, ease: 'none', immediateRender: false }, 0);

  // Bola 3D berpindah per section
  $$('[data-scene]').forEach((sec) => {
    ScrollTrigger.create({
      trigger: sec, start: 'top 55%', end: 'bottom 55%',
      onToggle: (self) => self.isActive && goTo(sec.dataset.scene),
    });
  });

  // Nav aktif
  $$('.nav__links a').forEach((a) => {
    const sec = $(a.getAttribute('href'));
    if (!sec) return;
    ScrollTrigger.create({ trigger: sec, start: 'top 50%', end: 'bottom 50%', onToggle: (s) => a.classList.toggle('is-active', s.isActive) });
  });

  // Trigger dihitung ulang sesuai urutan di halaman, bukan urutan pembuatannya:
  // pin proyek kini ada di atas Tentang, jadi jarak pin harus dihitung lebih dulu
  ScrollTrigger.sort();
  ScrollTrigger.refresh();
}

/* ---------- Kedalaman mouse di hero (sangat tipis) ---------- */
function initHeroMouseDepth() {
  if (!finePointer || reduced) return;
  const hero = $('.hero');
  // .hero__over tidak ikut: sumbu y-nya sudah dipakai parallax scroll
  const layers = [['.hero__title .line:first-child', 0.022], ['.hero__title .line--right', 0.032], ['.hero__lead', 0.014]]
    .map(([sel, depth]) => ({ el: $(sel), depth }))
    .filter((l) => l.el)
    .map((l) => ({ ...l, xTo: gsap.quickTo(l.el, 'x', { duration: 0.8, ease: 'power3.out' }), yTo: gsap.quickTo(l.el, 'y', { duration: 0.8, ease: 'power3.out' }) }));
  let r = null;
  hero.addEventListener('pointerenter', () => { r = hero.getBoundingClientRect(); });
  window.addEventListener('resize', () => { r = null; });
  hero.addEventListener('pointermove', (e) => {
    if (!r) r = hero.getBoundingClientRect();
    const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
    layers.forEach(({ depth, xTo, yTo }) => { xTo(x * depth); yTo(y * depth); });
  });
  hero.addEventListener('pointerleave', () => layers.forEach(({ xTo, yTo }) => { xTo(0); yTo(0); }));
}

/* ---------- Loader → intro ---------- */
function intro() {
  const heroSplit = SplitText.create('.hero__title [data-split]', { type: 'lines,chars', mask: 'lines' });
  const tl = gsap.timeline();
  tl.to('.loader', { yPercent: -100, duration: 1.3, ease: 'expo.inOut' })
    .from(heroSplit.chars, { yPercent: 120, stagger: 0.035, duration: 1.5 }, '-=0.55')
    .from('.hero .reveal-fade', { y: 24, autoAlpha: 0, filter: 'blur(6px)', stagger: 0.14, duration: 1, clearProps: 'filter' }, '-=1.1')
    .from('.nav', { yPercent: -160, duration: 1.2 }, '<')
    .from('.hero__meta', { autoAlpha: 0, duration: 1 }, '<0.2')
    .add(() => {
      document.body.classList.remove('is-loading');
      $('.loader').style.display = 'none';
      lenis?.start();
      openInitialHash();
    }, '-=0.9')
    .add(initHeroMouseDepth);
  if (scene) {
    tl.to(scene.state, { scale: PRESETS.hero.scale, smoke: 1, particles: 1, duration: 2.4, ease: 'expo.out' }, 0.6);
    scene.state.x = PRESETS.hero.x; scene.state.y = PRESETS.hero.y;
  }
}

const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
window.addEventListener('load', () => ScrollTrigger.refresh());

if (reduced) {
  $('.loader').style.display = 'none';
  document.body.classList.remove('is-loading');
  $$('.about__statement .w').forEach((w) => (w.style.opacity = 1));
  $$('.tl').forEach((tl) => tl.classList.add('is-on'));
  if (scene) { Object.assign(scene.state, PRESETS.hero); scene.requestRender(); }
  fontsReady.then(() => {
    $$('[data-scene]').forEach((sec) => ScrollTrigger.create({
      trigger: sec, start: 'top 55%', end: 'bottom 55%', onToggle: (s) => s.isActive && goTo(sec.dataset.scene),
    }));
    $$('[data-counter]').forEach((el) => { el.textContent = String(el.dataset.counter).padStart(2, '0'); });
    ScrollTrigger.refresh();
    openInitialHash();
  });
} else {
  const sceneReady = scene ? scene.ready.then(() => scene.start()) : Promise.resolve();
  const count = { v: 0 };
  const countEl = $('[data-count]');
  // Kunjungan pertama dapat intro penuh; kunjungan ulang atau link ke bagian tertentu langsung masuk
  let seen = false;
  try { seen = sessionStorage.getItem('hh-seen') === '1'; sessionStorage.setItem('hh-seen', '1'); } catch (e) { /* storage diblokir */ }
  const quick = seen || location.hash.length > 1;
  const loadTime = quick ? 0.4 : 1.7;
  const minTime = new Promise((r) => setTimeout(r, loadTime * 1000));
  gsap.to(count, {
    v: 100, duration: loadTime, ease: 'power2.inOut',
    onUpdate: () => {
      countEl.textContent = String(Math.round(count.v)).padStart(3, '0');
      gsap.set('.loader__bar span', { scaleX: count.v / 100 });
    },
  });
  Promise.all([fontsReady, minTime, sceneReady]).then(() => {
    window.scrollTo(0, 0);
    lenis?.scrollTo(0, { immediate: true, force: true });
    setupScrollAnimations();
    intro();
  });
}

/* ---------- Salin email (mailto tidak jalan tanpa aplikasi email) ---------- */
$$('[data-copy]').forEach((btn) => {
  const label = btn.textContent;
  const status = $('[data-copy-status]');
  let reset;
  btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(btn.dataset.copy);
      btn.textContent = 'Email tersalin ✓';
      status.textContent = 'Email tersalin';
    } catch (e) {
      btn.textContent = btn.dataset.copy; // clipboard diblokir: tampilkan alamatnya agar bisa disalin manual
    }
    clearTimeout(reset);
    reset = setTimeout(() => { btn.textContent = label; status.textContent = ''; }, 2400);
  });
});

/* ---------- Daftar sertifikat lengkap: tinggi halaman berubah, hitung ulang posisi scroll ---------- */
$$('.certs__more').forEach((d) => d.addEventListener('toggle', () => ScrollTrigger.refresh()));

/* ---------- Galeri alur proyek ---------- */
initGallery({
  onOpen: () => { lenis?.stop(); if (!motionPaused) scene?.stop(); },
  onClose: () => { lenis?.start(); if (!motionPaused) scene?.start(); },
});
