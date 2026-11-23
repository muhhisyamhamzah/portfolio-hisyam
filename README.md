# Portofolio Hisyam Hamzah

Website portofolio satu halaman dengan objek 3D (Three.js), asap shader, dan animasi scroll (GSAP + Lenis).
Gaya diambil dari video referensi lewat skill design-dna; profilnya ada di `design/design-dna.json`.

## Menjalankan

```bash
npm install
npm run dev       # buka http://localhost:5173
npm run build     # hasil siap hosting di folder dist/
npm run preview   # cek hasil build di http://localhost:4173
```

## Yang perlu kamu isi sendiri (cari di `index.html`)

| Bagian | Sekarang | Ganti dengan |
|---|---|---|
| Tombol email di bagian Kontak | `email@domainanda.com` (2 tempat: `href` dan teks) | email yang ingin dipakai untuk perekrut |
| GitHub | `https://github.com/username` | profil GitHub kamu |
| LinkedIn | `https://www.linkedin.com/in/username` | profil LinkedIn kamu |
| CV (PDF) | disembunyikan (komentar di bagian Kontak) | taruh file di `public/cv.pdf`, lalu ganti jadi `href="/cv.pdf"` |
| FAQ "Kapan bisa mulai bekerja?" | "selesai pertengahan Desember 2026" | sesuaikan kalau berbeda |

Periksa juga apakah boleh menyebut nama aplikasi magang (Sistem Monitoring Petugas, Contract Management) dan
nama Badan Bank Tanah di portofolio publik. Kalau ragu, tanyakan ke pembimbing magang dulu.

## Struktur

- `index.html` — semua isi halaman (teks Bahasa Indonesia)
- `src/style.css` — warna, huruf, tata letak (token dari design-dna)
- `src/scene.js` — 3D: asap shader, bola krom cair, partikel, bloom, kualitas adaptif
- `src/main.js` — loader, scroll halus, animasi teks, galeri proyek horizontal, kursor, posisi bola per section

## Aksesibilitas dan perangkat lemah

- `prefers-reduced-motion`: semua animasi dimatikan, 3D dirender diam.
- Tanpa WebGL: latar diganti gradien CSS.
- Perangkat lambat: resolusi 3D turun otomatis, lalu bloom dimatikan.

## Hosting gratis

Vercel atau Netlify: hubungkan repo GitHub, build command `npm run build`, output `dist`.
