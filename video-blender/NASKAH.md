# Naskah: "Kenapa Charger Harus Dicabut?"

Durasi: 43 detik · Format: vertikal 9:16 (1080x1920) · 30 fps

**Tokoh**
- **Raka**: anak laki-laki, kaos oranye, rambut pendek berponi. Santai dan agak cuek.
- **Kak Nia**: kakak perempuan Raka, kaos hijau, rambut dikuncir dengan ikat rambut pink. Tegas tapi perhatian.
- **Narator**: suara pencerita (tidak tampil di layar).

Suasana: ruang tamu sore hari, di luar sedang hujan.

---

| Waktu | Shot (kamera) | Visual | Suara |
|---|---|---|---|
| 00.0–05.0 | **S1** Wide ruang tamu, kamera pelan maju | Raka duduk di sofa main HP. Charger di meja samping menempel di colokan, lampu LED-nya hijau. | **NARATOR:** "Raka selalu membiarkan charger tetap nyolok, walaupun HP-nya sudah tidak dicas." |
| 05.0–10.0 | **S2** Medium, Nia masuk | Nia masuk dari pintu kiri, berjalan ke tengah, wajah marah, menunjuk ke arah Raka. | **NIA:** "Raka! Chargernya dicabut dong kalau nggak dipakai!" |
| 10.0–15.0 | **S3** Close-up Raka | Raka bingung, mengangkat sebelah tangan. | **RAKA:** "Lho, kan nggak ngecas apa-apa, Kak. Nggak makan listrik, kan?" |
| 15.0–24.0 | **S4** Close-up colokan, kamera mendekat | Charger di colokan, LED hijau menyala, kabel ke HP. | **NARATOR:** "Ternyata salah. Charger yang tetap nyolok masih menyedot listrik sedikit-sedikit. Namanya daya siaga, atau *standby power*." |
| 24.0–32.0 | **S5** Medium Nia | Nia menjelaskan sambil menggerakkan tangan bergantian. | **NIA:** "Memang kecil, tapi kalau tiap hari ya jadi boros. Chargernya juga bisa cepat panas dan rusak." |
| 32.0–38.0 | **S6** Raka berjalan ke colokan | Raka berdiri, tersenyum, berjalan ke meja samping, lalu menarik charger. Charger jatuh ke meja, LED mati. | **RAKA:** "Oke, oke... aku cabut sekarang!" |
| 38.0–43.0 | **S7** Wide penutup | Raka dan Nia berdiri berdampingan, tersenyum, tangan terbuka. | **NARATOR:** "Jadi, biasakan cabut charger setelah dipakai, ya!" |

---

## Teks untuk rekaman suara (voice over)

Rekam per baris. Usahakan durasinya pas dengan kolom waktu di atas.

1. (Narator, 4,5 dtk) Raka selalu membiarkan charger tetap nyolok, walaupun HP-nya sudah tidak dicas.
2. (Nia, kesal, 4 dtk) Raka! Chargernya dicabut dong kalau nggak dipakai!
3. (Raka, heran, 4 dtk) Lho, kan nggak ngecas apa-apa, Kak. Nggak makan listrik, kan?
4. (Narator, 8 dtk) Ternyata salah. Charger yang tetap nyolok masih menyedot listrik sedikit-sedikit. Namanya daya siaga, atau standby power.
5. (Nia, sabar menjelaskan, 7 dtk) Memang kecil, tapi kalau tiap hari ya jadi boros. Chargernya juga bisa cepat panas dan rusak.
6. (Raka, mengalah, 5 dtk) Oke, oke... aku cabut sekarang!
7. (Narator, ceria, 4,5 dtk) Jadi, biasakan cabut charger setelah dipakai, ya!

**Efek suara (opsional):** hujan di latar sepanjang video, langkah kaki (05–07 dtk dan 32–35 dtk), bunyi "klik" saat charger dicabut (36 dtk), musik latar ringan dengan volume pelan.

## Mengubah cerita

Semua dialog, ekspresi, dan kamera diatur di bagian `NASKAH` dalam `buat_video.py`:
- `DIALOG`: waktu bicara. Mulut tokoh bergerak otomatis selama waktu itu, dan `subtitle.srt` ikut dibuat ulang.
- `EKSPRESI`: ganti ekspresi (`normal`, `marah`, `senang`, `bingung`) pada detik tertentu.
- `SHOTS`: posisi dan arah kamera tiap adegan.
- Gerakan tubuh (jalan, menunjuk, duduk) diatur di fungsi `main()`, bagian `RAKA` dan `NIA`.
