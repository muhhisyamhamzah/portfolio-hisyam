# Portofolio Hisyam Hamzah

Situs portofolio satu halaman dengan latar 3D (Three.js) dan animasi scroll (GSAP dan Lenis).

**Lihat situsnya: https://hisyamhamzah.vercel.app**

## Isi

- Galeri alur dan layar tiap proyek: Sistem Monitoring Petugas, Contract Management, otomasi token meteran di PLN, dan desain kaos Nararumi
- Pengalaman, keahlian, sertifikat, dan CV

Nama, kontrak, dan akun di tangkapan layar aplikasi adalah data contoh.

## Teknologi

Vite, Three.js, GSAP, Lenis, HTML, CSS, dan JavaScript tanpa framework. Tayang di Vercel.

## Menjalankan

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # hasil di folder dist/
npm run preview   # cek hasil build
```

## Struktur

| Berkas | Isi |
|---|---|
| `index.html` | Semua isi halaman |
| `src/style.css` | Warna, huruf, dan tata letak |
| `src/scene.js` | Latar 3D |
| `src/main.js` | Animasi teks, scroll, dan interaksi |
| `src/gallery.js`, `src/galleries.json` | Galeri proyek |

## Aksesibilitas dan perangkat lemah

- Animasi dimatikan kalau perangkat memakai `prefers-reduced-motion`.
- Tanpa WebGL, latar 3D diganti gradien CSS.
- Di perangkat lambat, resolusi 3D turun otomatis.
