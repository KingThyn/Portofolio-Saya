---
title: "Ravenmoor"
category: game
status: dikembangkan
summary: "RPG 2D top-down bergaya Ultima. Terima quest dari warga kota, cari pedang di peti, lalu lawan bandit di Hutan Kelam. Bisa dimainkan di browser."
tech: ["Godot 4", "GDScript", "Pixel Art"]
engine: "Godot"
demo: "https://kingthyn.github.io/Portofolio-Saya/games/ravenmoor/"
cover: { file: "ravenmoor.webp", alt: "Pemain dan Suster Elin di dalam kuil Ravenmoor, di antara alun-alun batu dan sungai" }
order: 2
---

RPG 2D bergaya game klasik seperti Ultima, dibuat dengan Godot 4 dan diekspor ke HTML5.
Game masih dikembangkan, tetapi ceritanya sudah bisa ditamatkan. Yang sudah ada: kota awal, Hutan Kelam, dan dungeon Reruntuhan.

## Fitur

- Gerak per petak dengan animasi jalan 4 arah.
- Kota 50×36 petak: penginapan, toko, pandai besi, kuil, rumah warga, ladang, dan sungai.
- Atap tiap bangunan memudar saat pemain masuk, jadi isi rumah langsung terlihat.
- 12 NPC yang berkeliling dan bisa diajak bicara, termasuk dari seberang konter toko.
- Pertarungan dengan pedang. Tiap pedang punya damage, kecepatan, peluang kritis, dan daya tahan sendiri.
- Quest dari warga, toko ramuan, dan pandai besi untuk memperbaiki atau menempa pedang.
- Waktu berjalan dari siang ke malam. Di hutan yang gelap, obor menerangi jalan.
- Cerita utama sampai tamat: bebaskan Putri Elara, kalahkan Kepala Bandit Gorran, lalu lihat ringkasan permainanmu.
- Musik dan efek suara yang seluruhnya disintesis lewat kode, tanpa sampel luar.
- Bisa dimainkan dengan keyboard atau D-pad sentuh di HP.
- Peta ditulis sebagai teks ASCII, dan atap serta lantai bangunan dikenali otomatis.
- Semua sprite dan tile pixel art dibuat lewat skrip GDScript.

Mainkan di bagian **Main** pada halaman utama, atau buka versi layar penuhnya lewat tombol demo.
