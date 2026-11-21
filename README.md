# Cakra Labs
Proyek Next.js App Router dengan tema awan, galeri, dan animasi scroll The Draw.

Gunakan Node.js 22 atau lebih baru. Jalankan dari folder yang berisi package.json.

```sh
npm ci
npm run dev
```

Buka http://localhost:3000. Untuk produksi jalankan `npm run build`, lalu `npm start`.

- Beranda, layanan, proses, contoh tampilan, dan FAQ tersedia di `app/`.
- Edit bagian beranda di `components/home/`, pilihan galeri di `components/Gallery.jsx`, dan navigasi di `components/Navigation.jsx`.
- Edit tema di `styles/sky.css`. Foto awan ada di `public/theme/clouds.jpg`.
- Modul di `motion/` mempertahankan efek scroll dari versi replika. GSAP dan Lenis dimuat di browser.
- Pratinjau galeri digunakan sebagai contoh tampilan dan kreditnya tersedia di footer.
