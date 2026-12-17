# Folder voice over

Taruh file suara di sini (mp3 / wav / m4a / ogg / aac / flac). Pilih salah satu cara:

**A. Satu file utuh**: beri nama `voiceover.mp3`. File diputar mulai detik 0, jadi isinya harus sudah pas dengan waktu di NASKAH.md.

**B. Satu file per baris dialog (disarankan)**: awali nama file dengan nomor baris:

| File | Pembicara | Mulai | Panjang maks. |
|---|---|---|---|
| `01.mp3` | Narator | 0,3 dtk | 4,5 dtk |
| `02.mp3` | Nia | 5,8 dtk | 3,8 dtk |
| `03.mp3` | Raka | 10,3 dtk | 4,3 dtk |
| `04.mp3` | Narator | 15,3 dtk | 8,2 dtk |
| `05.mp3` | Nia | 24,3 dtk | 7,2 dtk |
| `06.mp3` | Raka | 32,5 dtk | 5,0 dtk |
| `07.mp3` | Narator | 38,3 dtk | 4,4 dtk |

Tiap file otomatis diletakkan di detik mulainya. Nama boleh lebih panjang asal diawali nomor, misalnya `01_narator.mp3`.

**Opsional:** `musik.mp3` sebagai musik latar (volumenya dikecilkan otomatis).

Folder ini tidak ikut di-commit ke git, karena file suara biasanya besar dan bersifat pribadi.
