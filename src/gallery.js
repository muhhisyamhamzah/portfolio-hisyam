// Galeri alur proyek: sampul, flowchart, lalu setiap tampilan mengikuti urutan flowchart.
import data from './galleries.json';

const NAMES = {
  sismon: 'Sistem Monitoring Petugas',
  contract: 'Contract Management',
  pln: 'Otomasi Token PLN',
  etsy: 'Desain Kaos · Nararumi',
};

export function initGallery({ onOpen, onClose } = {}) {
  const dlg = document.getElementById('gallery');
  if (!dlg) return;
  const $ = (s) => dlg.querySelector(s);
  const img = $('.gallery__img');
  const stage = $('.gallery__stage');
  const thumbs = $('.gallery__thumbs');
  let items = [];
  let index = 0;
  let opener = null;

  const show = (i) => {
    index = (i + items.length) % items.length;
    const it = items[index];
    stage.classList.toggle('is-flow', it.kind === 'flow');
    stage.classList.toggle('is-tall', it.h > it.w * 1.25);
    img.src = it.src;
    img.width = it.w;
    img.height = it.h;
    img.alt = it.title;
    stage.scrollTop = 0;
    $('.gallery__title').textContent = it.title;
    $('.gallery__desc').textContent = it.desc;
    $('.gallery__desc').hidden = !it.desc;
    $('.gallery__count').textContent = `${String(index + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}`;
    thumbs.querySelectorAll('button').forEach((b, n) => {
      const on = n === index;
      b.setAttribute('aria-current', on ? 'step' : 'false');
      if (on) b.scrollIntoView({ block: 'nearest', inline: 'center' });
    });
    // Muat gambar berikutnya lebih dulu supaya pindah terasa instan
    const next = items[index + 1];
    if (next) new Image().src = next.src;
  };

  const open = (slug, from) => {
    items = data[slug] || [];
    if (!items.length) return;
    opener = from;
    $('#gallery-project').textContent = NAMES[slug] || '';
    thumbs.innerHTML = '';
    items.forEach((it, n) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'gallery__thumb';
      // Thumbnail kecil (240px, public/projects/<slug>/t/), bukan gambar penuh
      const thumb = it.src.replace(/\/([^/]+)\.\w+$/, '/t/$1.jpg');
      b.innerHTML = `<img src="${thumb}" alt="" loading="lazy" decoding="async" width="240" height="150"><span class="mono">${String(n + 1).padStart(2, '0')}</span>`;
      b.setAttribute('aria-label', `${n + 1}. ${it.title}`);
      b.addEventListener('click', () => show(n));
      li.append(b);
      thumbs.append(li);
    });
    dlg.showModal();
    document.documentElement.classList.add('gallery-open');
    onOpen?.();
    show(0);
  };

  const close = () => dlg.close();

  dlg.addEventListener('close', () => {
    document.documentElement.classList.remove('gallery-open');
    img.removeAttribute('src');
    onClose?.();
    opener?.focus();
  });
  $('.gallery__close').addEventListener('click', close);
  dlg.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => show(index + Number(b.dataset.step))));
  // Klik di latar (luar panel) menutup galeri
  dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
  dlg.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); show(index + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(index - 1); }
  });
  // Geser kiri/kanan di layar sentuh
  let x0 = null;
  stage.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener('touchend', (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
    x0 = null;
  });

  document.querySelectorAll('[data-gallery]').forEach((b) => b.addEventListener('click', () => open(b.dataset.gallery, b)));
}
