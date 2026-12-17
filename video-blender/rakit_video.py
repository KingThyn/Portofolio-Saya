"""
rakit_video.py  -  Menggabungkan hasil render Blender + voice over + subtitle
menjadi satu video siap upload (hasil/video_final.mp4).

Hanya butuh Python 3 dan ffmpeg (dengan libass untuk subtitle).

Sumber gambar (otomatis dipilih):
  1. render/frames/*.png        (hasil mode --cloud, 15 gambar/detik)
  2. render/video_charger_*.mp4 (hasil render biasa dari Blender desktop)

Voice over, taruh di folder suara/ (boleh mp3, wav, m4a, ogg, aac, flac):
  a. SATU file berisi seluruh narasi, beri nama "voiceover.*"
     -> diletakkan mulai detik 0 (sudah harus pas waktunya).
  b. File PER BARIS dialog, nama diawali nomor urut: 01*.mp3, 02*.mp3, ... 07*.mp3
     -> tiap file otomatis diletakkan di detik mulai baris itu (lihat dialog.json).
  c. Kosong -> video tetap dibuat tanpa suara orang (hanya suara hujan).
Opsional: suara/musik.*  (musik latar, volumenya dikecilkan otomatis)

Pemakaian:
  python3 rakit_video.py                   # subtitle dibakar ke video
  python3 rakit_video.py --tanpa-subtitle  # tanpa subtitle (mis. mau pakai auto-caption CapCut)
  python3 rakit_video.py --tanpa-hujan     # tanpa suara hujan latar
"""

import glob
import json
import os
import shutil
import subprocess
import sys

DIR = os.path.dirname(os.path.abspath(__file__))
EKSTENSI_AUDIO = (".mp3", ".wav", ".m4a", ".ogg", ".aac", ".flac", ".opus", ".webm")
LEBAR, TINGGI, FPS = 1080, 1920, 30


def jalankan(cmd):
    print("\n$ " + " ".join(f'"{c}"' if " " in c else c for c in cmd), flush=True)
    subprocess.run(cmd, check=True)


def durasi_audio(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                          "-of", "default=nw=1:nk=1", path], capture_output=True, text=True)
    try:
        return float(out.stdout.strip())
    except ValueError:
        return 0.0


def cari_audio(folder, awalan=""):
    hasil = []
    for f in sorted(os.listdir(folder)) if os.path.isdir(folder) else []:
        if f.lower().endswith(EKSTENSI_AUDIO) and f.lower().startswith(awalan):
            hasil.append(os.path.join(folder, f))
    return hasil


def srt_ke_ass(srt, ass):
    """Subtitle gaya video pendek: putih tebal, garis hitam, sedikit di bawah tengah layar."""
    kepala = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {LEBAR}
PlayResY: {TINGGI}
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,DejaVu Sans,74,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,6,0,2,60,60,620,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    def waktu(t):
        j, m, sisa = t.replace(",", ".").split(":")
        return f"{int(j)}:{m}:{float(sisa):05.2f}"

    baris = []
    with open(srt, encoding="utf-8") as fh:
        blok = fh.read().strip().split("\n\n")
    for b in blok:
        isi = b.strip().splitlines()
        if len(isi) < 3:
            continue
        a, z = [x.strip() for x in isi[1].split("-->")]
        teks = "\\N".join(isi[2:])
        baris.append(f"Dialogue: 0,{waktu(a)},{waktu(z)},Default,,0,0,0,,{teks}")
    with open(ass, "w", encoding="utf-8") as fh:
        fh.write(kepala + "\n".join(baris) + "\n")


def main():
    args = sys.argv[1:]
    if not shutil.which("ffmpeg"):
        sys.exit("ffmpeg tidak ditemukan. Pasang dulu: sudo apt-get install -y ffmpeg")

    with open(os.path.join(DIR, "dialog.json"), encoding="utf-8") as fh:
        info = json.load(fh)
    durasi = float(info["durasi"])
    dialog = info["dialog"]

    os.makedirs(os.path.join(DIR, "hasil"), exist_ok=True)
    keluaran = os.path.join(DIR, "hasil", "video_final.mp4")

    # ---------------- Gambar ----------------
    frames = sorted(glob.glob(os.path.join(DIR, "render", "frames", "*.png")))
    video_mp4 = sorted(glob.glob(os.path.join(DIR, "render", "video_charger_*.mp4")))
    masukan = []
    if frames:
        kosong = [f for f in frames if os.path.getsize(f) == 0]
        if kosong:
            sys.exit(f"{len(kosong)} frame belum selesai dirender (file 0 byte), mis. {kosong[0]}.\n"
                     "Jalankan render lagi untuk melanjutkan.")
        langkah = 2
        nomor = [int(os.path.splitext(os.path.basename(f))[0]) for f in frames]
        if len(nomor) > 1:
            langkah = max(1, nomor[1] - nomor[0])
        fps_masuk = info["fps"] / langkah
        print(f"Memakai {len(frames)} frame PNG ({fps_masuk:g} gambar/detik).")
        masukan = ["-thread_queue_size", "64", "-framerate", f"{fps_masuk:g}", "-pattern_type", "glob",
                   "-i", os.path.join(DIR, "render", "frames", "*.png")]
    elif video_mp4:
        print(f"Memakai video {video_mp4[-1]}")
        masukan = ["-i", video_mp4[-1]]
    else:
        sys.exit("Belum ada hasil render di folder render/. Render dulu dengan Blender.")

    # ---------------- Audio ----------------
    folder_suara = os.path.join(DIR, "suara")
    vo_tunggal = cari_audio(folder_suara, "voiceover")
    vo_baris = [f for f in cari_audio(folder_suara) if os.path.basename(f)[:2].isdigit()]
    musik = cari_audio(folder_suara, "musik")

    potongan = []        # (path, detik_mulai, volume)
    if vo_tunggal:
        print(f"Voice over: 1 file utuh -> {os.path.basename(vo_tunggal[0])}")
        potongan.append((vo_tunggal[0], 0.0, 1.0))
    elif vo_baris:
        print(f"Voice over: {len(vo_baris)} file per baris")
        for path in vo_baris:
            no = int(os.path.basename(path)[:2])
            if not 1 <= no <= len(dialog):
                print(f"  ! {os.path.basename(path)} dilewati (nomor di luar 1-{len(dialog)})")
                continue
            d = dialog[no - 1]
            slot = d["selesai"] - d["mulai"]
            panjang = durasi_audio(path)
            catatan = "" if panjang <= slot + 0.6 else f"  ! lebih panjang {panjang - slot:.1f} dtk dari slotnya"
            print(f"  {no:02d} @ {d['mulai']:5.1f} dtk  ({panjang:.1f}/{slot:.1f} dtk) {d['pembicara']}: {d['teks'][:40]}{catatan}")
            potongan.append((path, d["mulai"], 1.0))
    else:
        print("Voice over: TIDAK ADA (folder suara/ kosong) -> video tanpa suara orang.")
    for m in musik[:1]:
        print(f"Musik latar: {os.path.basename(m)}")
        potongan.append((m, 0.0, 0.12))

    cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "warning", "-stats"] + masukan
    for path, _, _ in potongan:
        cmd += ["-i", path]
    indeks_hujan = None
    if "--tanpa-hujan" not in args:
        indeks_hujan = 1 + len(potongan)
        cmd += ["-f", "lavfi", "-i", f"anoisesrc=color=pink:amplitude=0.6:duration={durasi}:sample_rate=48000"]

    # hqdn3d = penghalus noise ringan (render cloud memakai sampel sedikit)
    filter_video = f"hqdn3d=3:2:4:3,scale={LEBAR}:{TINGGI}:flags=lanczos,fps={FPS},format=yuv420p"
    srt = os.path.join(DIR, "subtitle.srt")
    if "--tanpa-subtitle" not in args and os.path.exists(srt):
        ass = os.path.join(DIR, "hasil", "subtitle.ass")
        srt_ke_ass(srt, ass)
        ass_esc = ass.replace("\\", "/").replace(":", r"\:").replace("'", r"\'")
        filter_video += f",ass='{ass_esc}'"
    bagian = [f"[0:v]{filter_video}[v]"]

    label_audio = []
    for i, (_, mulai, vol) in enumerate(potongan, start=1):
        ms = int(mulai * 1000)
        bagian.append(f"[{i}:a]aresample=48000,aformat=channel_layouts=stereo,"
                      f"adelay={ms}|{ms},volume={vol}[a{i}]")
        label_audio.append(f"[a{i}]")
    if indeks_hujan:
        bagian.append(f"[{indeks_hujan}:a]highpass=f=400,lowpass=f=2500,volume=0.05,"
                      f"aformat=channel_layouts=stereo,afade=t=in:d=1,afade=t=out:st={durasi - 1.5}:d=1.5[hujan]")
        label_audio.append("[hujan]")
    if label_audio:
        bagian.append("".join(label_audio) +
                      f"amix=inputs={len(label_audio)}:duration=longest:normalize=0,"
                      f"atrim=0:{durasi},alimiter=limit=0.95[a]")

    cmd += ["-filter_complex", ";".join(bagian), "-map", "[v]"]
    if label_audio:
        cmd += ["-map", "[a]", "-c:a", "aac", "-b:a", "192k"]
    cmd += ["-c:v", "libx264", "-preset", "medium", "-crf", "20", "-r", str(FPS),
            "-t", str(durasi), "-movflags", "+faststart", keluaran]
    jalankan(cmd)
    print(f"\n[OK] Video selesai: {keluaran}")


if __name__ == "__main__":
    main()
