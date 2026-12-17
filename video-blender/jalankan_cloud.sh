#!/usr/bin/env bash
# jalankan_cloud.sh - render video + gabung voice over di server tanpa GPU
# (mis. sesi Claude Code di cloud). Sekali jalan: siapkan alat -> render -> rakit.
#
#   bash jalankan_cloud.sh            # semua langkah
#   bash jalankan_cloud.sh rakit      # hanya gabung ulang audio/subtitle (tanpa render ulang)
#
# Render bisa dilanjutkan: kalau terputus, jalankan lagi perintah yang sama.
set -euo pipefail
cd "$(dirname "$0")"
DIR="$(pwd)"
VENV="$DIR/.venv-blender"

siapkan() {
  echo "== 1/3 Menyiapkan alat =="
  local paket="libegl1 libegl-mesa0 libgl1-mesa-dri libgles2 libxi6 libxxf86vm1 libxfixes3 libxrender1 libxkbcommon0 libsm6 ffmpeg"
  if command -v apt-get >/dev/null; then
    SUDO=""; [ "$(id -u)" -ne 0 ] && SUDO="sudo"
    $SUDO apt-get install -y -q $paket >/dev/null 2>&1 || {
      $SUDO apt-get update -q >/dev/null 2>&1; $SUDO apt-get install -y -q $paket >/dev/null; }
  fi
  if [ ! -x "$VENV/bin/python" ]; then
    python3 -m venv "$VENV"
    "$VENV/bin/pip" install -q --upgrade pip
    # bpy = Blender sebagai modul Python (versi mengikuti versi Python server)
    "$VENV/bin/pip" install -q bpy
  fi
  "$VENV/bin/python" -c "import bpy; print('Blender', bpy.app.version_string)"
}

render() {
  echo "== 2/3 Membuat adegan & merender (sekitar 1,5 jam di CPU 4 core) =="
  mkdir -p render/frames
  find render/frames -name '*.png' -size 0 -delete   # sisa frame yang terputus
  # Selalu membangun ulang adegan dari buat_video.py, lalu render frame yang belum ada.
  "$VENV/bin/python" - "$DIR/buat_video.py" <<'PY' 2>&1 | tee render/render.log | grep --line-buffered -E "^\[OK\]|Saved:|Error|Traceback" | grep --line-buffered -v "EGL Error" | awk '/Saved:/{n++; if (n%20==0) {print "  ..." n " frame baru selesai"; fflush()} next} {print; fflush()}'
import sys
p = sys.argv[1]
sys.argv = ["blender", "--", "--render", "--cloud"]
exec(compile(open(p).read(), p, "exec"), {"__file__": p, "__name__": "__main__"})
PY
  local total kosong
  total=$(ls render/frames/*.png 2>/dev/null | wc -l)
  kosong=$(find render/frames -name '*.png' -size 0 | wc -l)
  echo "Frame selesai: $total (belum lengkap: $kosong)"
  if [ "$kosong" -gt 0 ]; then
    echo "Ada frame yang terputus. Menghapusnya supaya bisa dirender ulang, lalu jalankan skrip ini lagi."
    find render/frames -name '*.png' -size 0 -delete
    exit 1
  fi
}

rakit() {
  echo "== 3/3 Menggabungkan gambar + voice over + subtitle =="
  python3 rakit_video.py "$@"
}

if [ "${1:-}" = "rakit" ]; then
  shift; rakit "$@"
else
  siapkan
  render
  rakit "$@"
fi
