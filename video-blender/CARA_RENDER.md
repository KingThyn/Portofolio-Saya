# Cara Membuat & Merender Video di Blender

Isi folder:
- `buat_video.py`: skrip yang membuat seluruh adegan (ruangan, karakter, kamera, animasi, pengaturan render).
- `NASKAH.md`: naskah dan teks voice over.
- `subtitle.srt`: subtitle per 3 kata, siap diimpor ke CapCut.
- `pratinjau.png`: contoh tampilan tiap adegan.
- `PROMPT_CLOUD.md`, `jalankan_cloud.sh`, `rakit_video.py`: render otomatis di cloud + gabung voice over.
- `suara/`: tempat file voice over (lihat `suara/BACA.md`).

Butuh **Blender 4.2 atau lebih baru** (sudah diuji di Blender 5.3). Unduh gratis di blender.org.

---

## Langkah 1: Jalankan skrip

1. Simpan `buat_video.py` di sebuah folder, misalnya `Documents/VideoCharger/`.
2. Buka Blender, pilih **General** di layar awal.
3. Klik tab **Scripting** di bagian atas layar.
4. Di panel Text Editor (tengah), klik **Open** dan pilih `buat_video.py`.
5. Klik tombol **▶ Run Script**, atau tekan `Alt + P` dengan kursor di atas Text Editor.
6. Tunggu beberapa detik. Skrip akan:
   - membuat ruang tamu, rumah tetangga, hujan, lampu, dan kedua karakter;
   - membuat 7 kamera, berpindah otomatis lewat marker di timeline;
   - mengatur animasi jalan, gestur, ekspresi, mulut bicara, dan kedipan mata;
   - menyimpan `video_charger.blend` dan `subtitle.srt` di folder yang sama.

> Menjalankan skrip lagi akan **menghapus seluruh isi scene** lalu membuatnya ulang. Kalau Anda sudah mengedit sesuatu secara manual, simpan dulu dengan nama lain.

## Langkah 2: Cek hasilnya

1. Kembali ke tab **Layout**.
2. Arahkan kursor ke viewport 3D, tekan `Numpad 0` untuk melihat dari kamera.
3. Tekan `Z` lalu pilih **Material Preview** atau **Rendered** untuk melihat warna dan cahaya.
4. Tekan `Spasi` untuk memutar animasi. Kamera akan berganti di detik 5, 10, 15, 24, 32, dan 38.
   (Kalau terasa lambat, matikan hujan: ubah `HUJAN = False` di skrip lalu jalankan ulang.)

## Langkah 3: Render

Pengaturan render sudah diatur oleh skrip:

| Pengaturan | Nilai |
|---|---|
| Mesin | Eevee (cepat, cocok untuk kartun) |
| Resolusi | 1080 x 1920 (9:16) |
| Frame | 1 – 1291 (43 detik, 30 fps) |
| Output | MP4 (H.264) di folder `render/` di sebelah file .blend |

Cara render:
1. Simpan file (`Ctrl + S`).
2. Menu **Render → Render Animation** (`Ctrl + F12`).
3. Sebuah jendela menampilkan frame demi frame. Setelah selesai, videonya ada di `render/video_charger_0001-1291.mp4`.

**Perkiraan waktu:** dengan GPU biasa (GTX 1650 / RX 6500 ke atas) sekitar 0,5–2 detik per frame, jadi 10–40 menit untuk video penuh.

**Render percobaan dulu (disarankan):**
- Panel kanan → ikon printer (**Output Properties**) → **Resolution %** ubah ke `50%`.
- Panel kanan → ikon kamera belakang (**Render Properties**) → **Samples** ubah ke `16`.
- Atau render sebagian saja: ubah **Frame Start/End** (misalnya 1–300 untuk 10 detik pertama).
- Setelah hasilnya cocok, kembalikan ke 100% dan 32 samples.

**Kalau komputer sering crash di tengah render:** di Output Properties, ubah **File Format** dari FFmpeg Video ke **PNG**. Blender akan menyimpan gambar per frame. Kalau render berhenti, render ulang hanya dari frame terakhir. Setelah selesai, gabungkan urutan PNG di CapCut atau di Video Sequencer Blender.

### Render lewat terminal (tanpa membuka Blender, lebih ringan)

```bash
blender -b -P buat_video.py -- --render
```

Versi cepat setengah resolusi untuk percobaan:

```bash
blender -b -P buat_video.py -- --render --preview
```

Di Windows, ganti `blender` dengan path lengkapnya, misalnya `"C:\Program Files\Blender Foundation\Blender 4.2\blender.exe"`.

### Render di cloud (tanpa komputer sendiri)

Lihat **`PROMPT_CLOUD.md`**: satu prompt untuk sesi Claude Code di cloud. Prompt itu merender video, memasang voice over (upload file Anda, atau dibuat otomatis), menambah subtitle, lalu mengirim MP4 jadinya. Langkah 4 di bawah tidak perlu lagi kalau memakai cara ini.

## Langkah 4: Suara & subtitle (CapCut)

Blender hanya merender gambar. Suara dan subtitle ditambahkan setelahnya:
1. Buka CapCut (desktop), impor `video_charger_0001-1291.mp4`.
2. **Suara:** rekam voice over sesuai `NASKAH.md` (Audio → Record), atau pakai **Text to speech** CapCut dengan suara Bahasa Indonesia. Geser tiap rekaman ke detik yang tertera di naskah.
3. **Subtitle:** Text → **Import captions / Local captions** → pilih `subtitle.srt`. Atau pakai **Auto captions** dari voice over Anda.
4. Gaya subtitle mirip video contoh: font tebal (misalnya Montserrat Bold atau Poppins Bold), warna putih, **stroke hitam**, posisi tengah layar.
5. Tambahkan efek suara hujan, langkah kaki, bunyi "klik", dan musik latar pelan.
6. Ekspor 1080p, 30 fps.

---

## Kustomisasi cepat

| Ingin mengubah | Ubah di `buat_video.py` |
|---|---|
| Teks dialog / waktu bicara | `DIALOG` |
| Ekspresi wajah | `EKSPRESI` (`normal`, `marah`, `senang`, `bingung`) |
| Posisi & gerak kamera | `SHOTS` |
| Warna baju karakter | `Karakter("RAKA", (0.95, 0.45, 0.05), ...)` → nilai RGB 0–1 |
| Gaya rambut | `"pendek"` atau `"kuncir"` |
| Kualitas render | `SAMPLES` (16 cepat, 32 normal, 64 halus) |
| Hujan | `HUJAN = True / False` |
| Gerakan (jalan, menunjuk) | fungsi `main()`: `raka.jalan(...)`, `nia.pose(...)` |

Contoh menambah gerakan: `nia.pose(26.0, lengan_ki=130)` membuat lengan kiri Nia terangkat ke atas di detik 26.
Sudut lengan: `0` = lurus ke bawah. Lengan kiri bernilai positif dan lengan kanan bernilai negatif untuk mengarah ke luar; makin besar nilainya, makin tinggi lengannya (90 = mendatar).

## Masalah umum

- **Karakter terlihat tipis atau hilang dari samping:** karakter dibuat 2D dan selalu menghadap kamera lewat objek `TargetBillboard`. Kalau Anda menambah kamera sendiri, pindahkan `TargetBillboard` ke dekat kamera tersebut.
- **Warna kusam:** pastikan **Color Management → View Transform = Standard** (diatur otomatis oleh skrip).
- **Error saat Run Script:** buka **Window → Toggle System Console** (Windows) untuk melihat pesan error, lalu kirimkan pesannya ke saya.
