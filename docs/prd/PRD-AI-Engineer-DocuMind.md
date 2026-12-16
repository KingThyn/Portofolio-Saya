# PRD — DocuMind: Asisten Tanya-Jawab Dokumen Internal (RAG)

| | |
|---|---|
| **Peran** | AI Engineer |
| **Status** | Draft v1.0 |
| **Tanggal** | 2026-12-16 |
| **Tipe proyek** | Produk nyata (bisa dipakai UMKM / tim kecil, bukan sekadar demo) |

## 1. Latar Belakang & Masalah
Tim kecil (UMKM, kantor, kampus, komunitas) menyimpan pengetahuan di PDF, Word, dan spreadsheet yang tersebar. Karyawan baru dan pelanggan sering menanyakan hal yang sama (SOP, harga, kebijakan, garansi), sehingga staf senior terus menjawab ulang. Pencarian kata kunci biasa gagal untuk pertanyaan berbahasa natural, apalagi bahasa Indonesia campur istilah teknis.

**Masalah inti:** informasi ada, tetapi tidak bisa ditemukan cepat dan tidak bisa dipercaya jawabannya.

## 2. Tujuan & Non-Tujuan
**Tujuan**
1. Pengguna bertanya dalam bahasa Indonesia/Inggris dan mendapat jawaban akurat **dengan kutipan sumber** (halaman + cuplikan).
2. Mengurangi pertanyaan berulang ke staf minimal 40%.
3. Jawaban "tidak tahu" yang jujur bila dokumen tidak memuat jawabannya (tanpa halusinasi).

**Non-tujuan (v1):** fine-tuning model sendiri, voice, multi-tenant enterprise SSO, analisis gambar/diagram kompleks.

## 3. Pengguna & Persona
| Persona | Kebutuhan | Pain point |
|---|---|---|
| Admin (pemilik usaha/HR) | Unggah & kelola dokumen, lihat kualitas jawaban | Tidak mau repot teknis |
| Staf / karyawan baru | Cari SOP cepat | Bertanya terus ke senior |
| Pelanggan (opsional, widget publik) | Jawaban FAQ 24/7 | Respons lambat |

## 4. Ruang Lingkup Fitur
### MVP (Must have)
- **F1 Ingest dokumen:** unggah PDF/DOCX/TXT/MD (maks 20 MB/file); ekstraksi teks, OCR fallback untuk PDF scan.
- **F2 Chunking & indexing:** pemecahan semantik (±500 token, overlap 15%), simpan metadata (file, halaman, versi).
- **F3 Hybrid retrieval:** vektor + BM25, lalu reranker; top-k dapat dikonfigurasi.
- **F4 Chat berbasis konteks:** jawaban streaming, wajib sitasi `[1][2]`, klik sitasi membuka cuplikan asli.
- **F5 Guardrail:** bila skor relevansi < ambang → jawab "Tidak ditemukan di dokumen"; tolak prompt injection dasar.
- **F6 Autentikasi & ruang kerja:** login email, tiap workspace terisolasi.
- **F7 Umpan balik:** 👍/👎 + komentar pada tiap jawaban.

### Should have
- F8 Dashboard admin: pertanyaan teratas, pertanyaan tak terjawab, biaya per hari.
- F9 Widget embed (script tag) untuk situs.
- F10 Sinkronisasi ulang otomatis saat dokumen diperbarui (versioning).

### Could have
- F11 Integrasi WhatsApp/Telegram bot. F12 Mode multi-bahasa otomatis.

## 5. Alur Pengguna Utama
1. Admin login → buat workspace → unggah dokumen → status "Memproses" → "Siap".
2. Pengguna mengetik pertanyaan → sistem retrieve → rerank → LLM menyusun jawaban → tampil streaming + sitasi.
3. Pengguna menilai jawaban → data masuk ke set evaluasi.

## 6. Arsitektur Teknis (usulan)
```
Client (Next.js/Astro) ─► API (FastAPI)
                              ├─ Ingestion worker (Celery/RQ): parse → chunk → embed
                              ├─ Vector DB (pgvector / Qdrant) + BM25 (Postgres FTS)
                              ├─ Reranker (cross-encoder)
                              ├─ LLM gateway (Claude API; model dapat diganti)
                              └─ Observability (Langfuse/OpenTelemetry), Postgres, S3/R2
```
- **Embedding:** model multibahasa (mis. `bge-m3` / `multilingual-e5`).
- **LLM:** Claude via API dengan prompt caching untuk system prompt & konteks berulang; streaming SSE.
- **Deploy:** Docker Compose → VPS/Fly.io; CI GitHub Actions.

## 7. Evaluasi & Metrik Kualitas (kunci proyek AI nyata)
Bangun **golden set ≥ 100 pasangan tanya-jawab** dari dokumen nyata, dijalankan otomatis di CI.

| Metrik | Target MVP |
|---|---|
| Retrieval hit-rate@5 | ≥ 85% |
| Faithfulness (jawaban didukung konteks) | ≥ 90% (LLM-judge + audit manual 20 sampel) |
| Answer correctness | ≥ 80% |
| Tingkat halusinasi pada pertanyaan di luar dokumen | ≤ 5% |
| Latensi token pertama (p95) | < 2 dtk |
| Biaya per 1.000 pertanyaan | < US$ 1,5 |

## 8. Keamanan, Privasi & Etika
- Enkripsi saat transit & saat disimpan; isolasi data per workspace (row-level security).
- Tidak melatih model dengan data pengguna; retensi & hapus dokumen sesuai permintaan.
- Mitigasi prompt injection: pisahkan instruksi sistem dari konteks, sanitasi, jangan eksekusi instruksi dari dokumen.
- Rate limiting, audit log, deteksi PII (opsional masking).
- Sesuai UU PDP (Indonesia).

## 9. Metrik Keberhasilan Produk
- 3 pilot pengguna nyata dalam 6 minggu sejak rilis.
- ≥ 60% pertanyaan terjawab dengan 👍.
- Penurunan pertanyaan berulang ke staf ≥ 40% (survei pilot).

## 10. Rencana Rilis
| Fase | Durasi | Hasil |
|---|---|---|
| 0. Riset & dataset | Mgg 1 | Kumpulkan dokumen nyata, golden set awal |
| 1. Pipeline RAG | Mgg 2–3 | Ingest → retrieve → jawab via CLI + evaluasi |
| 2. Web app & auth | Mgg 4–5 | UI chat, workspace, sitasi |
| 3. Guardrail & observability | Mgg 6 | Dashboard, tracing, uji beban |
| 4. Pilot & iterasi | Mgg 7–8 | 3 pengguna nyata, perbaikan berdasar umpan balik |

## 11. Risiko & Mitigasi
| Risiko | Dampak | Mitigasi |
|---|---|---|
| Halusinasi | Kepercayaan hilang | Sitasi wajib, ambang relevansi, eval di CI |
| PDF berantakan/scan buruk | Retrieval jelek | OCR + pembersihan, laporan kualitas ekstraksi |
| Biaya API membengkak | Tidak berkelanjutan | Cache, model kecil untuk reranking/routing, batas harian |
| Kebocoran data | Fatal | Isolasi workspace, audit, tes penetrasi dasar |

## 12. Deliverable Portofolio
Repo publik + README arsitektur, demo live, video 3 menit, laporan evaluasi (tabel metrik sebelum/sesudah optimasi), studi kasus "apa yang gagal dan bagaimana diperbaiki".

## 13. Pertanyaan Terbuka
- Dokumen pilot apa yang boleh dipakai (izin data)?
- Self-host model embedding atau API?
- Perlu mode offline untuk data sangat sensitif?
