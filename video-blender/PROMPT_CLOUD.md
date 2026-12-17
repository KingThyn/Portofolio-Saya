# Prompt sekali jadi: render video di Claude Code (cloud)

## Cara pakai
1. Buka claude.ai/code dan mulai **sesi baru** dengan repo `KingThyn/Portofolio-Saya`.
2. **Kalau sudah punya voice over**, lampirkan file suaranya ke pesan pertama (klik ikon 📎). Boleh satu file utuh atau satu file per baris dialog (lihat `suara/BACA.md`). Kalau belum punya, tidak perlu melampirkan apa-apa.
3. Salin seluruh teks di dalam kotak di bawah, tempel, lalu kirim.
4. Tunggu sekitar 1,5–2 jam. Video jadi (`video_final.mp4`) akan dikirim ke percakapan.

---

```text
Render video kartun saya dari folder video-blender/ di repo ini sampai jadi file MP4 final, lalu kirimkan filenya ke saya.

1. Ambil branch claude/youthful-ramanujan-qgh5t3 (git fetch origin claude/youthful-ramanujan-qgh5t3 && git checkout claude/youthful-ramanujan-qgh5t3), lalu masuk ke folder video-blender/. Baca suara/BACA.md dan NASKAH.md.

2. Voice over:
   - Kalau saya melampirkan file audio di pesan ini, salin ke video-blender/suara/.
     * Satu file utuh -> beri nama voiceover.<ekstensi>
     * Beberapa file per baris -> beri nama 01.<ekst> sampai 07.<ekst> sesuai urutan baris di NASKAH.md. Kalau nama filenya tidak jelas urutannya, tanyakan saya dulu.
   - Kalau saya TIDAK melampirkan audio dan konektor ElevenLabs tersedia: buat suara Bahasa Indonesia untuk 7 baris di NASKAH.md (3 suara berbeda: narator dewasa yang hangat, Nia perempuan remaja, Raka laki-laki remaja; pilih voice_id dari creative_list_voices). Unduh hasilnya ke suara/01.mp3 ... suara/07.mp3. Kalau unduhan diblokir jaringan, minta saya mengizinkan host-nya.
   - Kalau tidak ada audio dan tidak ada ElevenLabs, lanjutkan tanpa voice over dan beri tahu saya.

3. Render: jalankan `bash jalankan_cloud.sh` di background (run_in_background, timeout 7200000). Skrip ini memasang bpy (Blender) dan OpenGL software, membangun adegan dari buat_video.py, merender 646 frame Eevee 540x960 (sekitar 1,5 jam di 4 core), lalu menggabungkan gambar, voice over, suara hujan, dan subtitle menjadi hasil/video_final.mp4 (1080x1920, 30 fps, 43 detik).
   - Jangan polling dengan sleep; tunggu notifikasi selesainya.
   - Render bisa dilanjutkan: kalau terhenti, jalankan lagi perintah yang sama dan frame yang sudah ada akan dilewati.
   - Kalau error, baca render/render.log, perbaiki penyebabnya, lalu jalankan ulang.

4. Setelah selesai, periksa hasil/video_final.mp4 dengan ffprobe (durasi sekitar 43 dtk, 1080x1920, ada audio). Ambil 3 frame (detik 3, 20, 40) dan lihat sendiri: pastikan gambar tidak hitam dan subtitle terbaca. Laporkan juga peringatan "lebih panjang ... dari slotnya" kalau ada.

5. Kirim hasil/video_final.mp4 ke saya dengan SendUserFile. Jangan commit file render, hasil, .venv, atau suara (sudah ada di .gitignore). Jangan ubah naskah atau animasi tanpa bertanya.

Kalau voice over saya perlu diganti nanti, cukup timpa file di suara/ lalu jalankan `bash jalankan_cloud.sh rakit`. Langkah ini hanya menggabungkan ulang (sekitar 1 menit), tanpa render ulang.
```

---

## Catatan
- **Kalau voice over sudah ada:** cukup upload filenya bersama prompt di atas. Claude akan menaruhnya di `suara/` dan menempatkan tiap baris di detik yang tepat.
- **Mengganti suara setelah video jadi:** kirim file baru ke sesi yang sama dan minta "ganti voice over lalu rakit ulang". Prosesnya sekitar 1 menit.
- **Kualitas:** render cloud memakai 540x960 lalu di-upscale ke 1080x1920, dengan animasi 15 gambar per detik (gaya "on twos" yang umum di kartun). Untuk kualitas penuh 1080p/30 fps, render di komputer sendiri dengan GPU (lihat `CARA_RENDER.md`).
- **Tanpa subtitle** (misalnya mau pakai auto-caption CapCut): tambahkan ke prompt "jalankan `bash jalankan_cloud.sh rakit --tanpa-subtitle` setelah render".
