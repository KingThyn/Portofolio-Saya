# Portofolio Lutfi Muzaky Arif

Portofolio pembuat aplikasi Android & game. Live: https://kingthyn.github.io/Portofolio-Saya/

Dibangun dengan **Astro 7**, **Tailwind CSS 4**, **GSAP 3.15** + **Lenis**, dan **Three.js**.

## Menjalankan di komputer

```bash
npm install
npm run dev      # buka http://localhost:4321/Portofolio-Saya/
npm run build    # cek tipe + build ke folder dist/
```

## Mengubah isi

| Yang diubah | File |
| --- | --- |
| Nama, email, sosial media, tentang, timeline, skill | `src/data/site.ts` |
| Foto profil | taruh di `public/profile.jpg`, lalu isi `photo: '/profile.jpg'` di `src/data/site.ts` |
| Warna tema (malam: Tokyo Night, siang: Ocean Blue) | bagian atas `src/styles/global.css` |
| Project | satu file Markdown per project di `src/content/projects/` |
| Gambar project | `src/assets/covers/<nama file project>.svg`, atau gambar asli di `public/covers/` lewat `cover: { file, alt }` di file project |

File dengan `placeholder: true` tampil sebagai baris teks di daftar "Rencana", di bawah kartu project. Kalau project-nya
sudah dibuat, buka filenya, perbarui judul, ringkasan, teknologi, dan `repo`/`demo`, lalu set `placeholder: false` dan
`status: rilis` (atau `dikembangkan`). Project itu pindah ke kartu dan ikut dihitung di filter. Untuk project baru, salin salah satu file dan beri nama baru.

## Form kontak

Tanpa pengaturan, form membuka aplikasi email pengunjung dengan pesan yang sudah terisi.
Supaya pesan langsung masuk ke email tanpa membuka aplikasi:

1. Buat access key gratis di https://web3forms.com dengan email kamu.
2. Di GitHub: Settings → Secrets and variables → Actions → New repository secret,
   nama `WEB3FORMS_KEY`, isi dengan access key tadi.

## Deploy

Setiap push ke `main` otomatis di-build dan dipublikasikan oleh `.github/workflows/deploy.yml`.
Sekali saja: Settings → Pages → Build and deployment → Source: **GitHub Actions**.
