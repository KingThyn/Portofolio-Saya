# PRD — Rimba Nusa: Game Survival-Craft 2D Bertema Nusantara

| | |
|---|---|
| **Peran** | Game Developer |
| **Status** | Draft v1.0 |
| **Tanggal** | 2026-12-16 |
| **Tipe proyek** | Game nyata yang dirilis (itch.io → Steam/Android) |
| **Engine** | Godot 4 (GDScript) — alternatif: Unity 6 (C#) |

## 1. Visi & Konsep
Game survival-craft 2D top-down bergaya pixel art, berlatar hutan hujan tropis Nusantara. Pemain adalah penjaga hutan yang harus bertahan hidup, meracik ramuan dari tanaman lokal, dan memulihkan hutan dari makhluk yang terinspirasi cerita rakyat. Satu sesi 20–40 menit, mudah dipelajari, kaya eksplorasi.

**Pitch satu kalimat:** *"Bertahan, meramu, dan pulihkan hutan Nusantara dari ancaman makhluk legenda."*

**Pilar desain**
1. **Eksplorasi bermakna** — setiap sudut peta punya sumber daya/cerita.
2. **Meracik dan membangun** — loop crafting yang memuaskan.
3. **Budaya sebagai kekuatan** — mekanik, musuh, dan item diambil dari budaya lokal secara menghormati.

## 2. Target Pemain & Platform
- Pemain 13–35 tahun, penggemar Stardew Valley, Don't Starve, Terraria-lite.
- Platform: **PC (Windows/Linux) via itch.io & Steam**, **Android** (fase 2). Kontrol: keyboard/mouse, gamepad, sentuh.
- Bahasa: Indonesia & Inggris.

## 3. Core Gameplay Loop
```
Jelajah → Kumpulkan bahan → Racik/Bangun → Hadapi ancaman malam → Pulihkan area → Buka area baru
```
- **Siang:** menjelajah, memanen, berburu, bicara dengan NPC.
- **Malam:** makhluk hutan menyerang; pertahanan base & ramuan menentukan.
- **Meta:** memulihkan "titik hutan" membuka resep, area, dan cerita baru.

## 4. Fitur
### MVP / Vertical Slice (Must have)
- **G1 Pergerakan & kamera** 8 arah, animasi, collision halus.
- **G2 Inventori & hotbar** drag-and-drop, stacking, penyimpanan.
- **G3 Crafting** 25 resep, meja kerja, tanaman → ramuan.
- **G4 Survival stats** lapar, stamina, kesehatan; siklus siang-malam dinamis.
- **G5 Peta prosedural** generasi seed (hutan, sungai, gua) dengan chunk streaming.
- **G6 Combat dasar** melee + proyektil, 4 jenis musuh, 1 boss.
- **G7 Save/Load** slot ganda, versi format save.
- **G8 UI/HUD & menu** pause, setelan audio/kontrol, lokalisasi.
- **G9 Audio** musik adaptif siang/malam, SFX, gamelan-ambient.

### Should have
- G10 Membangun base (dinding, api unggun, perangkap).
- G11 Quest NPC & dialog bercabang (5 quest).
- G12 Pencapaian & statistik.

### Could have
- G13 Co-op lokal 2 pemain. G14 Mod/loader resep via JSON. G15 Mode tantangan harian.

## 5. Konten (Scope Terkontrol)
| Konten | MVP | Rilis 1.0 |
|---|---|---|
| Biome | 2 | 4 |
| Musuh | 4 + 1 boss | 10 + 3 boss |
| Item/resep | 25 | 80 |
| NPC/quest | 2 / 3 | 6 / 15 |
| Durasi main | 30 mnt | 4–6 jam |

## 6. Arsitektur Teknis
- **Pola:** Scene-composition Godot; sistem data-driven (`Resource`/JSON) untuk item, resep, musuh.
- **Sistem inti:** `GameState` (autoload), `EventBus` (signal), `SaveManager`, `ChunkManager`, `AIController` (state machine / behavior tree), `AudioManager`.
- **Prosedural:** noise (FastNoiseLite) + aturan biome; seed deterministik untuk reproduksi bug.
- **Performa:** object pooling (proyektil, partikel), chunk streaming, target stabil 60 FPS di laptop menengah dan 30 FPS di Android entry-level.
- **Pipeline:** Git + Git LFS, CI build otomatis (GitHub Actions → itch.io via butler), unit test logika (GUT).

## 7. Seni, Audio & Pengalaman
- Pixel art 16×16 / 32×32 tile, palet terbatas hangat-hijau; sprite sheet via Aseprite.
- Musik: instrumen tradisional (gamelan, suling, kolintang) digabung ambient modern.
- Penelitian budaya & konsultasi untuk representasi yang akurat dan hormat (nama, makhluk, motif).
- Aksesibilitas: remap tombol, ukuran teks, mode buta warna, opsi kurangi layar berkedip.

## 8. Metrik Keberhasilan
| Metrik | Target |
|---|---|
| FPS (PC menengah / Android entry) | 60 / 30 stabil |
| Crash-free sessions | ≥ 99% |
| Waktu muat (new game) | < 5 dtk |
| Playtest: pemain paham loop tanpa tutorial tertulis | ≥ 70% |
| Retensi D1 dari playtest publik | ≥ 35% |
| Rating itch.io awal | ≥ 4.0 dari ≥ 30 ulasan |
| Unduhan dalam 3 bulan | ≥ 2.000 |

## 9. Rencana Produksi (± 16 minggu, solo)
| Fase | Mgg | Output |
|---|---|---|
| Pra-produksi | 1–2 | GDD ringkas, prototipe movement + crafting, art bible |
| Vertical slice | 3–6 | G1–G6 playable 1 biome, 10 menit konten |
| Alpha | 7–10 | Semua fitur MVP, 2 biome, save/load, UI lengkap |
| Beta + playtest | 11–14 | Balancing, bug fix, 20+ penguji, telemetri anonim opsional |
| Rilis 1.0 | 15–16 | itch.io, trailer, halaman Steam; post-mortem |

**Aturan ruang lingkup:** potong fitur "Could have" lebih dulu; fitur baru hanya masuk jika menggantikan fitur lain.

## 10. QA & Playtest
- Checklist regresi per build; unit test untuk crafting, save, drop-rate.
- Playtest berkala tiap akhir fase dengan form terstruktur (kejelasan, kesenangan, kesulitan).
- Pelacakan bug lewat GitHub Issues dengan label severity.

## 11. Monetisasi & Distribusi
- Harga premium rendah (≈ US$ 4,99) di Steam; itch.io "bayar sesukamu"; demo gratis 30 menit.
- Tanpa iklan paksa/pay-to-win. Rencana DLC biome tambahan bila respons baik.

## 12. Risiko & Mitigasi
| Risiko | Mitigasi |
|---|---|
| Scope creep (solo dev) | Vertical slice dulu, fitur terkunci per fase, buffer 20% |
| Burnout / jadwal molor | Milestone mingguan kecil, build selalu playable |
| Seni tidak konsisten | Art bible + palet tetap, aset pihak ketiga berlisensi jelas |
| Performa Android | Profil sejak dini, pooling, batasi partikel |
| Representasi budaya keliru | Riset sumber, minta masukan komunitas lokal |
| Sepi pemain saat rilis | Devlog rutin, komunitas Discord, ikut game jam & festival |

## 13. Deliverable Portofolio
Game yang bisa dimainkan (link itch.io), repo kode dengan README arsitektur, video gameplay + breakdown teknis (prosedural, AI musuh, optimasi), devlog mingguan, dan dokumen post-mortem.

## 14. Pertanyaan Terbuka
- Godot atau Unity (pertimbangkan kenyamanan, ukuran build, target Android)?
- Aset seni dibuat sendiri atau kolaborasi seniman?
- Apakah co-op masuk rilis 1.0?
