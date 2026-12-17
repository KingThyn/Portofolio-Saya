"""
buat_video.py  -  Membuat video pendek kartun "Kenapa Charger Harus Dicabut?"
==============================================================================
Gaya: ruangan 3D + karakter 2D (kepala bulat, garis tebal), format vertikal 9:16.

Cara pakai (lihat CARA_RENDER.md untuk detail):
  1. Buka Blender (versi 4.2 ke atas, termasuk 5.x).
  2. Tab "Scripting" -> Open -> pilih file ini -> tombol Run Script (Alt+P).
  3. Adegan, karakter, kamera, dan animasi dibuat otomatis.
  4. Render -> Render Animation (Ctrl+F12).

Atau lewat terminal (tanpa membuka jendela Blender):
  blender -b -P buat_video.py -- --render            (render penuh 1080x1920)
  blender -b -P buat_video.py -- --render --preview  (render cepat 540x960)
  blender -b -P buat_video.py -- --render --cloud    (server tanpa GPU: 540x960, 15 fps,
                                                      PNG per frame, bisa dilanjutkan)

Semua isi cerita (adegan, dialog, waktu) ada di bagian "NASKAH" di bawah.
Ubah teks/waktunya di situ, jalankan ulang skrip, dan animasi mulut,
ekspresi, serta file subtitle (.srt) ikut menyesuaikan.
"""

import bpy
import bmesh
import json
import math
import os
import sys
from mathutils import Vector

# ============================================================================
# PENGATURAN UMUM
# ============================================================================
FPS = 30
RES_X, RES_Y = 1080, 1920      # vertikal 9:16 (TikTok / Shorts / Reels)
DURASI = 43.0                  # detik
HUJAN = True                   # efek hujan di luar jendela (matikan agar render lebih cepat)
SAMPLES = 32                   # kualitas Eevee (16 = cepat, 64 = halus)


def F(detik):
    """Ubah detik menjadi nomor frame (frame pertama = 1)."""
    return int(round(detik * FPS)) + 1


# ============================================================================
# NASKAH
# ----------------------------------------------------------------------------
# DIALOG: (mulai, selesai, pembicara, teks)
#   pembicara: "RAKA", "NIA", atau "NARASI" (narator, tidak menggerakkan mulut)
# EKSPRESI: (detik, karakter, ekspresi)  ekspresi: normal / marah / senang / bingung
# ============================================================================
DIALOG = [
    (0.3,  4.8,  "NARASI", "Raka selalu membiarkan charger tetap nyolok, walaupun HP-nya sudah tidak dicas."),
    (5.8,  9.6,  "NIA",    "Raka! Chargernya dicabut dong kalau nggak dipakai!"),
    (10.3, 14.6, "RAKA",   "Lho, kan nggak ngecas apa-apa, Kak. Nggak makan listrik, kan?"),
    (15.3, 23.5, "NARASI", "Ternyata salah. Charger yang tetap nyolok masih menyedot listrik sedikit-sedikit. Namanya daya siaga, atau standby power."),
    (24.3, 31.5, "NIA",    "Memang kecil, tapi kalau tiap hari ya jadi boros. Chargernya juga bisa cepat panas dan rusak."),
    (32.5, 37.5, "RAKA",   "Oke, oke... aku cabut sekarang!"),
    (38.3, 42.7, "NARASI", "Jadi, biasakan cabut charger setelah dipakai, ya!"),
]

EKSPRESI = [
    (0.0,  "RAKA", "normal"),
    (0.0,  "NIA",  "normal"),
    (5.0,  "NIA",  "marah"),
    (10.0, "RAKA", "bingung"),
    (15.0, "RAKA", "normal"),
    (24.0, "NIA",  "normal"),
    (32.0, "RAKA", "senang"),
    (38.0, "NIA",  "senang"),
]

# SHOT: (mulai, nama, posisi kamera awal, posisi kamera akhir, titik dilihat awal, akhir, lensa mm)
SHOTS = [
    (0.0,  "S1_ruang_tamu",  (-2.6, -3.3, 2.0), (-2.2, -3.0, 1.9), (1.2, 2.6, 0.8), (1.3, 2.6, 0.8), 22),
    (5.0,  "S2_nia_datang",  (-0.2, -2.2, 1.3), (-0.4, -1.8, 1.3), (-1.2, 2.0, 1.0), (-0.6, 2.0, 1.0), 26),
    (10.0, "S3_raka_close",  (1.4, 1.0, 1.05),  (1.4, 1.5, 1.0),   (1.4, 3.1, 0.95), (1.4, 3.1, 0.95), 32),
    (15.0, "S4_colokan",     (2.4, 0.2, 1.15),  (3.25, 0.65, 1.0), (3.97, 1.0, 0.95), (3.97, 1.0, 0.98), 30),
    (24.0, "S5_nia_jelaskan", (-0.5, -0.3, 1.25), (-0.4, 0.1, 1.2), (-0.4, 1.9, 1.05), (-0.4, 1.9, 1.05), 30),
    (32.0, "S6_raka_cabut",  (1.0, -1.6, 1.6),  (1.6, -1.2, 1.5),  (2.4, 2.0, 0.9),  (3.4, 0.9, 0.9),  24),
    (38.0, "S7_penutup",     (0.6, -3.6, 1.7),  (0.9, -3.2, 1.6),  (1.5, 1.8, 1.0),  (1.6, 1.8, 1.0),  24),
]

LATAR_BELAKANG = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


# ============================================================================
# UTILITAS
# ============================================================================
def bersihkan_scene():
    if bpy.context.object and bpy.context.object.mode != 'OBJECT':
        bpy.ops.object.mode_set(mode='OBJECT')
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for koleksi in (bpy.data.meshes, bpy.data.curves, bpy.data.materials,
                    bpy.data.lights, bpy.data.cameras, bpy.data.particles,
                    bpy.data.actions):
        for item in list(koleksi):
            koleksi.remove(item)
    bpy.context.scene.timeline_markers.clear()


def pakai_nodes(idblock):
    if bpy.app.version < (5, 0, 0):   # di Blender 5.x node selalu aktif
        idblock.use_nodes = True


def bahan(nama, warna, kasar=0.6, logam=0.0, pancar=None, kuat=1.0):
    """Material biasa (terkena cahaya) untuk ruangan & perabot."""
    m = bpy.data.materials.new(nama)
    pakai_nodes(m)
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*warna, 1)
    bsdf.inputs["Roughness"].default_value = kasar
    bsdf.inputs["Metallic"].default_value = logam
    if pancar:
        nama_in = "Emission Color" if "Emission Color" in bsdf.inputs else "Emission"
        bsdf.inputs[nama_in].default_value = (*pancar, 1)
        bsdf.inputs["Emission Strength"].default_value = kuat
    return m


def bahan_datar(nama, warna):
    """Material kartun datar (tidak terpengaruh cahaya) untuk karakter 2D."""
    m = bpy.data.materials.new(nama)
    pakai_nodes(m)
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = (*warna, 1)
    em.inputs["Strength"].default_value = 1.0
    nt.links.new(em.outputs[0], out.inputs["Surface"])
    return m


def bahan_tembok(nama, warna1, warna2):
    """Tembok bertekstur plester (noise + bump)."""
    m = bpy.data.materials.new(nama)
    pakai_nodes(m)
    nt = m.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 6.0
    noise.inputs["Detail"].default_value = 8.0
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (*warna1, 1)
    ramp.color_ramp.elements[1].color = (*warna2, 1)
    ramp.color_ramp.elements[0].position = 0.35
    ramp.color_ramp.elements[1].position = 0.65
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.15
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    bsdf.inputs["Roughness"].default_value = 0.85
    return m


def bahan_keramik(nama):
    """Lantai keramik kotak 60x60 cm."""
    m = bpy.data.materials.new(nama)
    pakai_nodes(m)
    nt = m.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    koord = nt.nodes.new("ShaderNodeTexCoord")
    bata = nt.nodes.new("ShaderNodeTexBrick")
    bata.offset = 0.0
    bata.inputs["Color1"].default_value = (0.93, 0.87, 0.76, 1)
    bata.inputs["Color2"].default_value = (0.90, 0.84, 0.72, 1)
    bata.inputs["Mortar"].default_value = (0.70, 0.66, 0.60, 1)
    bata.inputs["Scale"].default_value = 1.0
    bata.inputs["Mortar Size"].default_value = 0.008
    bata.inputs["Brick Width"].default_value = 0.6
    bata.inputs["Row Height"].default_value = 0.6
    nt.links.new(koord.outputs["Object"], bata.inputs["Vector"])
    nt.links.new(bata.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.25
    return m


def kotak(nama, ukuran, posisi, mat, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=posisi, rotation=rot)
    o = bpy.context.active_object
    o.name = nama
    o.scale = ukuran
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(mat)
    return o


def silinder(nama, r, tinggi, posisi, mat, rot=(0, 0, 0), sisi=32):
    bpy.ops.mesh.primitive_cylinder_add(vertices=sisi, radius=r, depth=tinggi,
                                        location=posisi, rotation=rot)
    o = bpy.context.active_object
    o.name = nama
    o.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    return o


def kosong(nama, posisi=(0, 0, 0), induk=None):
    o = bpy.data.objects.new(nama, None)
    o.empty_display_size = 0.1
    o.location = posisi
    bpy.context.scene.collection.objects.link(o)
    if induk:
        o.parent = induk
    return o


def kunci(obj, path, frame, interp='LINEAR'):
    """Sisipkan keyframe dengan jenis interpolasi tertentu (aman untuk 4.x & 5.x)."""
    pref = bpy.context.preferences.edit
    lama = pref.keyframe_new_interpolation_type
    pref.keyframe_new_interpolation_type = interp
    obj.keyframe_insert(data_path=path, frame=frame)
    pref.keyframe_new_interpolation_type = lama


def tampil(obj, frame, terlihat):
    obj.hide_render = not terlihat
    obj.hide_viewport = not terlihat
    kunci(obj, "hide_render", frame, 'CONSTANT')
    kunci(obj, "hide_viewport", frame, 'CONSTANT')


# ============================================================================
# RUANGAN
# ============================================================================
def buat_ruangan():
    m_tembok = bahan_tembok("Tembok", (0.80, 0.74, 0.62), (0.88, 0.83, 0.72))
    m_tembok_samping = bahan_tembok("TembokSamping", (0.70, 0.72, 0.72), (0.80, 0.82, 0.82))
    m_plafon = bahan_tembok("Plafon", (0.55, 0.53, 0.50), (0.65, 0.63, 0.60))
    m_lantai = bahan_keramik("Lantai")
    m_kayu = bahan("Kayu", (0.42, 0.20, 0.07), 0.5)
    m_kayu_muda = bahan("KayuMuda", (0.62, 0.33, 0.12), 0.45)
    m_list = bahan("ListTembok", (0.30, 0.15, 0.06), 0.5)
    m_putih = bahan("Putih", (0.92, 0.92, 0.90), 0.4)
    m_hitam = bahan("HitamMengkilap", (0.01, 0.01, 0.012), 0.15)
    m_gorden = bahan("Gorden", (0.95, 0.62, 0.05), 0.8)
    m_sofa = bahan("Sofa", (0.03, 0.22, 0.32), 0.8)
    m_bantal = bahan("Bantal", (0.85, 0.65, 0.10), 0.8)
    m_pintu = bahan("Pintu", (0.35, 0.18, 0.08), 0.5)

    # Lantai, plafon
    kotak("Lantai", (8, 8, 0.1), (0, 0, -0.05), m_lantai)
    kotak("Plafon", (8, 8, 0.1), (0, 0, 3.05), m_plafon)

    # Tembok belakang dengan lubang jendela (x -2.8..-0.8, z 1.0..2.4)
    y = 4.05
    kotak("TembokB_kiri", (1.2, 0.1, 3), (-3.4, y, 1.5), m_tembok)
    kotak("TembokB_kanan", (4.8, 0.1, 3), (1.6, y, 1.5), m_tembok)
    kotak("TembokB_bawah", (2.0, 0.1, 1.0), (-1.8, y, 0.5), m_tembok)
    kotak("TembokB_atas", (2.0, 0.1, 0.6), (-1.8, y, 2.7), m_tembok)
    kotak("TembokKiri", (0.1, 8, 3), (-4.05, 0, 1.5), m_tembok_samping)
    kotak("TembokKanan", (0.1, 8, 3), (4.05, 0, 1.5), m_tembok_samping)

    # List bawah tembok
    kotak("List_B", (8, 0.03, 0.1), (0, 3.99, 0.05), m_list)
    kotak("List_Ki", (0.03, 8, 0.1), (-3.99, 0, 0.05), m_list)
    kotak("List_Ka", (0.03, 8, 0.1), (3.99, 0, 0.05), m_list)

    # Kusen & teralis jendela
    for i, x in enumerate((-2.8, -1.8, -0.8)):
        kotak(f"Kusen_V{i}", (0.06, 0.12, 1.4), (x, 4.0, 1.7), m_putih)
    kotak("Kusen_H1", (2.06, 0.12, 0.06), (-1.8, 4.0, 1.0), m_putih)
    kotak("Kusen_H2", (2.06, 0.12, 0.06), (-1.8, 4.0, 2.4), m_putih)
    kotak("Ambang", (2.2, 0.25, 0.04), (-1.8, 3.92, 0.98), m_putih)

    # Gorden kiri & kanan jendela
    kotak("Gorden_Ki", (0.25, 0.06, 1.9), (-3.05, 3.9, 1.75), m_gorden)
    kotak("Gorden_Ka", (0.25, 0.06, 1.9), (-0.55, 3.9, 1.75), m_gorden)
    silinder("RelGorden", 0.015, 2.9, (-1.8, 3.9, 2.72), m_list, rot=(0, math.pi / 2, 0))

    # Pintu di tembok kiri (jalan masuk Nia)
    kotak("Pintu", (0.04, 0.9, 2.0), (-3.98, 2.6, 1.0), m_pintu)
    kotak("GagangPintu", (0.05, 0.05, 0.05), (-3.94, 2.25, 1.0), m_putih)

    # Sofa (belakang kanan)
    sx, sy = 1.4, 3.35
    kotak("Sofa_Dudukan", (2.4, 0.9, 0.4), (sx, sy, 0.25), m_sofa)
    kotak("Sofa_Sandaran", (2.4, 0.25, 0.6), (sx, sy + 0.4, 0.75), m_sofa)
    kotak("Sofa_LenganKi", (0.2, 0.9, 0.35), (sx - 1.25, sy, 0.6), m_sofa)
    kotak("Sofa_LenganKa", (0.2, 0.9, 0.35), (sx + 1.25, sy, 0.6), m_sofa)
    kotak("Bantal", (0.35, 0.12, 0.35), (sx - 0.9, sy + 0.2, 0.65), m_bantal, rot=(0.2, 0, 0.2))

    # Karpet merah bermotif
    m_karpet_tepi = bahan("KarpetTepi", (0.95, 0.55, 0.08), 0.9)
    m_karpet = bahan("Karpet", (0.85, 0.12, 0.04), 0.9)
    m_motif1 = bahan("Motif1", (0.05, 0.40, 0.42), 0.9)
    m_motif2 = bahan("Motif2", (0.95, 0.80, 0.35), 0.9)
    kotak("KarpetTepi", (3.2, 2.4, 0.01), (0.2, 1.6, 0.005), m_karpet_tepi)
    kotak("Karpet", (2.9, 2.1, 0.012), (0.2, 1.6, 0.007), m_karpet)
    for ix in range(5):
        for iy in range(4):
            mat = m_motif1 if (ix + iy) % 2 == 0 else m_motif2
            kotak(f"Motif_{ix}_{iy}", (0.22, 0.14, 0.014),
                  (-0.85 + ix * 0.52, 0.85 + iy * 0.5, 0.008), mat, rot=(0, 0, 0.0))

    # Meja kecil di depan sofa
    kotak("MejaKecil_Atas", (1.0, 0.55, 0.05), (1.3, 2.0, 0.42), m_kayu_muda)
    for i, (dx, dy) in enumerate(((-0.45, -0.22), (0.45, -0.22), (-0.45, 0.22), (0.45, 0.22))):
        kotak(f"MejaKecil_Kaki{i}", (0.05, 0.05, 0.4), (1.3 + dx, 2.0 + dy, 0.2), m_kayu_muda)
    m_gelas = bahan("Toples", (0.9, 0.5, 0.2), 0.3)
    silinder("Toples", 0.06, 0.15, (1.2, 2.0, 0.52), m_gelas)

    # Bufet + TV (tembok kiri, menghadap kanan)
    kotak("Bufet", (0.5, 1.8, 0.55), (-3.7, 0.9, 0.28), m_kayu_muda)
    kotak("Laci_garis", (0.01, 0.02, 0.45), (-3.44, 0.9, 0.3), m_kayu)
    kotak("TV_Layar", (0.06, 1.4, 0.8), (-3.75, 0.9, 1.05), m_hitam)
    kotak("TV_Kaki", (0.2, 0.4, 0.05), (-3.72, 0.9, 0.58), m_hitam)

    # Tanaman pot
    m_pot = bahan("Pot", (0.75, 0.35, 0.10), 0.7)
    m_daun = bahan("Daun", (0.10, 0.50, 0.12), 0.6)
    silinder("Pot", 0.15, 0.3, (-3.6, -0.4, 0.15), m_pot)
    for i in range(7):
        a = i / 7 * math.tau
        bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=0.04, depth=0.6,
                                        location=(-3.6 + 0.05 * math.cos(a), -0.4 + 0.05 * math.sin(a), 0.55),
                                        rotation=(0.25 * math.sin(a), 0.25 * math.cos(a), 0))
        bpy.context.active_object.data.materials.append(m_daun)
        bpy.context.active_object.name = f"Daun{i}"

    # Jam dinding & bingkai foto di tembok belakang
    m_jam = bahan("MukaJam", (0.95, 0.95, 0.95), 0.3)
    silinder("Jam", 0.2, 0.04, (0.5, 3.98, 2.3), m_jam, rot=(math.pi / 2, 0, 0))
    silinder("JamTepi", 0.22, 0.03, (0.5, 3.99, 2.3), bahan("TepiJam", (0.05, 0.1, 0.3)), rot=(math.pi / 2, 0, 0))
    kotak("JarumJam", (0.015, 0.01, 0.12), (0.5, 3.955, 2.34), m_hitam)
    kotak("JarumMenit", (0.012, 0.01, 0.16), (0.55, 3.955, 2.27), m_hitam, rot=(0, -0.9, 0))
    kotak("Bingkai", (0.4, 0.03, 0.5), (2.2, 3.98, 1.7), m_kayu)
    kotak("Foto", (0.32, 0.03, 0.42), (2.2, 3.97, 1.7), bahan("Foto", (0.55, 0.70, 0.85)))

    # Lampu gantung (kap + bohlam menyala)
    m_kap = bahan("KapLampu", (0.95, 0.95, 0.92), 0.4)
    m_bohlam = bahan("Bohlam", (1, 0.95, 0.8), 0.2, pancar=(1, 0.9, 0.7), kuat=15)
    silinder("KabelLampu", 0.008, 0.4, (0.3, 1.5, 2.8), m_hitam)
    bpy.ops.mesh.primitive_cone_add(vertices=32, radius1=0.35, radius2=0.08, depth=0.25,
                                    location=(0.3, 1.5, 2.5))
    kap = bpy.context.active_object
    kap.name = "KapLampu"
    kap.data.materials.append(m_kap)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.08, location=(0.3, 1.5, 2.38))
    bpy.context.active_object.name = "Bohlam"
    bpy.context.active_object.data.materials.append(m_bohlam)

    # Meja samping (tembok kanan) + colokan + charger + HP
    tx, ty = 3.55, 1.0
    kotak("MejaSamping_Atas", (0.7, 0.9, 0.05), (tx, ty, 0.72), m_kayu_muda)
    kotak("MejaSamping_Rak", (0.65, 0.85, 0.03), (tx, ty, 0.25), m_kayu_muda)
    for i, (dx, dy) in enumerate(((-0.3, -0.4), (0.3, -0.4), (-0.3, 0.4), (0.3, 0.4))):
        kotak(f"MejaSamping_Kaki{i}", (0.05, 0.05, 0.72), (tx + dx, ty + dy, 0.36), m_kayu_muda)
    kotak("Colokan", (0.02, 0.18, 0.12), (3.99, 1.0, 1.0), m_putih)
    kotak("LubangColokan1", (0.01, 0.015, 0.03), (3.978, 0.97, 1.0), m_hitam)
    kotak("LubangColokan2", (0.01, 0.015, 0.03), (3.978, 1.03, 1.0), m_hitam)
    kotak("HP_dimeja", (0.15, 0.28, 0.015), (3.45, 0.85, 0.755), m_hitam)

    # Charger (diikat ke "RigCharger" supaya bisa dianimasikan saat dicabut)
    rig = kosong("RigCharger", (3.95, 1.0, 1.0))
    ch = kotak("Charger", (0.07, 0.07, 0.07), (3.93, 1.0, 1.0), m_putih)
    ch.parent = rig
    ch.matrix_parent_inverse = rig.matrix_world.inverted()
    kurva = bpy.data.curves.new("KabelCharger", 'CURVE')
    kurva.dimensions = '3D'
    kurva.bevel_depth = 0.006
    sp = kurva.splines.new('BEZIER')
    sp.bezier_points.add(2)
    titik = [(3.90, 1.0, 0.98), (3.75, 0.95, 0.78), (3.45, 0.70, 0.755)]
    for bp, co in zip(sp.bezier_points, titik):
        bp.co = co
        bp.handle_left_type = bp.handle_right_type = 'AUTO'
    kabel = bpy.data.objects.new("KabelCharger", kurva)
    kabel.data.materials.append(m_putih)
    bpy.context.scene.collection.objects.link(kabel)
    kabel.parent = rig
    kabel.matrix_parent_inverse = rig.matrix_world.inverted()

    # Lampu indikator kecil di charger (biar terlihat "masih nyala")
    m_led = bahan("LED", (0.1, 1, 0.2), pancar=(0.1, 1, 0.2), kuat=8)
    led = kotak("LEDCharger", (0.005, 0.015, 0.015), (3.895, 1.0, 1.02), m_led)
    led.parent = rig
    led.matrix_parent_inverse = rig.matrix_world.inverted()
    return rig, led


def buat_luar_rumah():
    """Langit mendung, tanah, dan rumah tetangga di balik jendela."""
    m_langit = bahan("Langit", (0.4, 0.45, 0.5), pancar=(0.45, 0.5, 0.58), kuat=1.2)
    kotak("Langit", (30, 0.1, 15), (0, 14, 5), m_langit)
    kotak("TanahLuar", (30, 12, 0.1), (0, 9, -0.1), bahan("Tanah", (0.25, 0.28, 0.25), 0.9))
    m_rumah = bahan("RumahTetangga", (0.85, 0.80, 0.72))
    m_atap = bahan("Atap", (0.55, 0.15, 0.10))
    for i, x in enumerate((-4.5, -1.5, 1.8)):
        kotak(f"Rumah{i}", (2.6, 2.0, 2.4), (x, 9.0, 1.2), m_rumah)
        kotak(f"Atap{i}", (2.8, 2.2, 0.3), (x, 9.0, 2.5), m_atap)
        kotak(f"JendelaRumah{i}", (0.6, 0.02, 0.5), (x, 7.99, 1.4),
              bahan(f"JendelaNyala{i}", (1, 0.8, 0.4), pancar=(1, 0.75, 0.35), kuat=3))
    m_pagar = bahan("Pagar", (0.08, 0.08, 0.08), 0.4, logam=0.5)
    kotak("PagarAtas", (5, 0.04, 0.04), (-1.8, 5.5, 1.0), m_pagar)
    for i in range(20):
        kotak(f"PagarJeruji{i}", (0.02, 0.02, 1.0), (-4.3 + i * 0.26, 5.5, 0.5), m_pagar)

    if HUJAN:
        m_hujan = bahan("AirHujan", (0.8, 0.85, 0.95), 0.1, pancar=(0.7, 0.75, 0.85), kuat=0.6)
        tetes = silinder("TetesHujan", 0.006, 0.3, (0, 0, -20), m_hujan, sisi=6)
        bpy.ops.mesh.primitive_plane_add(size=1, location=(-1.8, 6.0, 4.0), rotation=(math.pi, 0, 0))
        emit = bpy.context.active_object
        emit.name = "PemancarHujan"
        emit.scale = (8, 3.5, 1)
        emit.hide_render = True
        emit.modifiers.new("Hujan", 'PARTICLE_SYSTEM')
        ps = emit.particle_systems[0].settings
        ps.count = 2500
        ps.frame_start = -60
        ps.frame_end = F(DURASI) + 10
        ps.lifetime = 40
        ps.normal_factor = 4.0
        ps.render_type = 'OBJECT'
        ps.instance_object = tetes
        ps.particle_size = 1.0
        ps.use_rotations = True
        ps.rotation_mode = 'VEL'
        ps.emit_from = 'FACE'
        emit.show_instancer_for_render = False


def buat_cahaya():
    sc = bpy.context.scene
    dunia = sc.world or bpy.data.worlds.new("Dunia")
    sc.world = dunia
    pakai_nodes(dunia)
    bg = dunia.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.35, 0.38, 0.42, 1)
    bg.inputs["Strength"].default_value = 0.35

    def lampu(nama, tipe, energi, posisi, warna=(1, 1, 1), ukuran=1.0, arah=None):
        data = bpy.data.lights.new(nama, type=tipe)
        data.energy = energi
        data.color = warna
        if tipe == 'AREA':
            data.size = ukuran
        elif tipe in ('POINT', 'SPOT'):
            data.shadow_soft_size = ukuran
        o = bpy.data.objects.new(nama, data)
        o.location = posisi
        sc.collection.objects.link(o)
        if arah:
            o.rotation_euler = (Vector(arah) - Vector(posisi)).to_track_quat('-Z', 'Y').to_euler()
        return o

    lampu("CahayaLampuGantung", 'POINT', 110, (0.3, 1.5, 2.3), (1.0, 0.85, 0.65), 0.15)
    lampu("CahayaJendela", 'AREA', 250, (-1.8, 4.4, 1.7), (0.75, 0.82, 1.0), 2.0, arah=(-1.0, 0, 0.5))
    lampu("CahayaIsi", 'AREA', 45, (0, -3.0, 2.6), (1.0, 0.95, 0.9), 4.0, arah=(0.5, 2, 0.8))
    lampu("CahayaMejaSamping", 'POINT', 12, (3.5, 1.0, 1.4), (0.85, 0.9, 1.0), 0.2)


# ============================================================================
# KARAKTER 2D
# ----------------------------------------------------------------------------
# Karakter dibuat datar di bidang X-Z, menghadap ke -Y, lalu diberi constraint
# "Locked Track" supaya selalu menghadap kamera (billboard), seperti potongan
# kertas yang ditaruh di dalam ruangan 3D.
# ============================================================================
TEBAL_GARIS = 0.022


def cakram(nama, induk, cx, cz, rx, rz, mat, y=0.0, bagian=None, titik=48):
    """Elips datar terisi. bagian=(sudut_awal, sudut_akhir) untuk potongan (mis. rambut)."""
    bm = bmesh.new()
    a0, a1 = bagian if bagian else (0, math.tau)
    n = titik
    verts = []
    for i in range(n + (1 if bagian else 0)):
        a = a0 + (a1 - a0) * i / n
        verts.append(bm.verts.new((cx + rx * math.cos(a), y, cz + rz * math.sin(a))))
    bm.faces.new(verts)
    me = bpy.data.meshes.new(nama)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(nama, me)
    o.data.materials.append(mat)
    bpy.context.scene.collection.objects.link(o)
    o.parent = induk
    return o


def garis(nama, induk, titik, mat, tebal=TEBAL_GARIS, halus=False):
    """Garis hitam (kurva ber-bevel) melalui titik-titik (x, y, z)."""
    c = bpy.data.curves.new(nama, 'CURVE')
    c.dimensions = '3D'
    c.bevel_depth = tebal
    c.bevel_resolution = 3
    c.use_fill_caps = True
    if halus:
        sp = c.splines.new('BEZIER')
        sp.bezier_points.add(len(titik) - 1)
        for bp, co in zip(sp.bezier_points, titik):
            bp.co = co
            bp.handle_left_type = bp.handle_right_type = 'AUTO'
    else:
        sp = c.splines.new('POLY')
        sp.points.add(len(titik) - 1)
        for p, co in zip(sp.points, titik):
            p.co = (*co, 1)
    o = bpy.data.objects.new(nama, c)
    o.data.materials.append(mat)
    bpy.context.scene.collection.objects.link(o)
    o.parent = induk
    return o


class Karakter:
    def __init__(self, nama, warna_baju, gaya_rambut, target_kamera):
        self.nama = nama
        hitam = bahan_datar(f"{nama}_Hitam", (0.01, 0.01, 0.01))
        kulit = bahan_datar(f"{nama}_Kulit", (0.80, 0.50, 0.25))
        baju = bahan_datar(f"{nama}_Baju", warna_baju)
        merah = bahan_datar(f"{nama}_Mulut", (0.45, 0.05, 0.05))
        putih = bahan_datar(f"{nama}_Putih", (1, 1, 1))

        self.akar = kosong(f"{nama}_Akar")
        c = self.akar.constraints.new('LOCKED_TRACK')
        c.target = target_kamera
        c.track_axis = 'TRACK_NEGATIVE_Y'
        c.lock_axis = 'LOCK_Z'

        # Tubuh (pivot di pinggul supaya bisa naik-turun saat jalan)
        self.tubuh = kosong(f"{nama}_Tubuh", (0, 0, 0), self.akar)

        # Kaki: pivot di pinggul, garis ke bawah + telapak
        self.kaki = []
        for sisi, x in (("Ki", -0.08), ("Ka", 0.08)):
            pv = kosong(f"{nama}_Kaki{sisi}", (x, 0, 0.62), self.tubuh)
            arah = -1 if x < 0 else 1
            garis(f"{nama}_GarisKaki{sisi}", pv, [(0, 0.02, 0), (0, 0.02, -0.6), (0.07 * arah, 0.02, -0.6)], hitam)
            self.kaki.append(pv)

        # Badan elips + garis tepi
        cakram(f"{nama}_BadanTepi", self.tubuh, 0, 0.92, 0.245, 0.345, hitam, y=0.01)
        cakram(f"{nama}_Badan", self.tubuh, 0, 0.92, 0.22, 0.32, baju, y=0.0)

        # Lengan: pivot di bahu
        self.lengan = []
        for sisi, x in (("Ki", -0.19), ("Ka", 0.19)):
            pv = kosong(f"{nama}_Lengan{sisi}", (x, 0, 1.08), self.tubuh)
            garis(f"{nama}_GarisLengan{sisi}", pv, [(0, -0.005, 0), (0, -0.005, -0.45)], hitam)
            pv.rotation_euler[1] = math.radians(12 if x < 0 else -12)
            self.lengan.append(pv)

        # Kepala
        self.kepala = kosong(f"{nama}_Kepala", (0, 0, 1.45), self.tubuh)
        k = self.kepala
        cakram(f"{nama}_KepalaTepi", k, 0, 0, 0.325, 0.325, hitam, y=-0.01)
        cakram(f"{nama}_KepalaIsi", k, 0, 0, 0.30, 0.30, kulit, y=-0.02)

        if gaya_rambut == "pendek":
            cakram(f"{nama}_Rambut", k, 0, 0.0, 0.33, 0.34, hitam, y=-0.03,
                   bagian=(math.radians(-5), math.radians(185)))
            cakram(f"{nama}_Poni", k, 0, 0.05, 0.31, 0.1, hitam, y=-0.031,
                   bagian=(math.pi, math.tau))
        else:  # "kuncir": rambut atas + kuncir kuda di samping
            cakram(f"{nama}_Rambut", k, 0, 0.0, 0.33, 0.34, hitam, y=-0.03,
                   bagian=(math.radians(10), math.radians(170)))
            cakram(f"{nama}_Kuncir", k, 0.34, 0.05, 0.1, 0.2, hitam, y=-0.005)
            cakram(f"{nama}_IkatRambut", k, 0.28, 0.17, 0.045, 0.045,
                   bahan_datar(f"{nama}_Ikat", (0.95, 0.3, 0.5)), y=-0.035)

        # Mata (bisa berkedip lewat skala Z)
        self.mata = kosong(f"{nama}_Mata", (0, 0, -0.02), k)
        for x in (-0.1, 0.1):
            cakram(f"{nama}_Mata{x}", self.mata, x, 0, 0.032, 0.045, hitam, y=-0.04)

        # Alis: tiga variasi
        self.alis = {
            "normal": [garis(f"{nama}_AlisN{x}", k, [(x - 0.06, -0.04, 0.12), (x + 0.06, -0.04, 0.12)], hitam, 0.014) for x in (-0.1, 0.1)],
            "marah": [garis(f"{nama}_AlisM{x}", k, [(x - 0.06, -0.04, 0.14 if x < 0 else 0.08), (x + 0.06, -0.04, 0.08 if x < 0 else 0.14)], hitam, 0.016) for x in (-0.1, 0.1)],
            "bingung": [garis(f"{nama}_AlisB{x}", k, [(x - 0.06, -0.04, 0.12 if x < 0 else 0.16), (x + 0.06, -0.04, 0.16 if x < 0 else 0.12)], hitam, 0.014) for x in (-0.1, 0.1)],
        }
        self.alis["senang"] = self.alis["normal"]

        # Mulut: datar, senyum, terbuka (untuk bicara), bergelombang (bingung)
        self.mulut = {
            "datar": garis(f"{nama}_MulutDatar", k, [(-0.07, -0.04, -0.14), (0.07, -0.04, -0.14)], hitam, 0.013),
            "senyum": garis(f"{nama}_MulutSenyum", k, [(-0.09, -0.04, -0.11), (0, -0.04, -0.17), (0.09, -0.04, -0.11)], hitam, 0.013, halus=True),
            "gelombang": garis(f"{nama}_MulutGelombang", k, [(-0.08, -0.04, -0.14), (-0.03, -0.04, -0.12), (0.03, -0.04, -0.16), (0.08, -0.04, -0.14)], hitam, 0.012, halus=True),
            "buka": cakram(f"{nama}_MulutBuka", k, 0, -0.15, 0.06, 0.045, merah, y=-0.04),
        }
        self.putih = putih

    # ---------------- animasi ----------------
    def posisi(self, detik, xyz, interp='LINEAR'):
        self.akar.location = xyz
        kunci(self.akar, "location", F(detik), interp)

    def pindah_langsung(self, detik, xyz):
        """Teleport (tanpa transisi), mis. dari luar layar ke depan pintu."""
        kunci(self.akar, "location", F(detik) - 1, 'CONSTANT')
        self.akar.location = xyz
        kunci(self.akar, "location", F(detik), 'LINEAR')

    def pose(self, detik, lengan_ki=12, lengan_ka=-12, kaki_ki=0, kaki_ka=0, tinggi=0.0, interp='BEZIER'):
        """Sudut dalam derajat. Lengan kiri (+) = ke luar; lengan kanan (-) = ke luar."""
        f = F(detik)
        for pv, sudut in ((self.lengan[0], lengan_ki), (self.lengan[1], lengan_ka),
                          (self.kaki[0], kaki_ki), (self.kaki[1], kaki_ka)):
            pv.rotation_euler[1] = math.radians(sudut)
            kunci(pv, "rotation_euler", f, interp)
        self.tubuh.location = (0, 0, tinggi)
        kunci(self.tubuh, "location", f, interp)

    def jalan(self, mulai, selesai, dari, ke, langkah=0.27):
        """Berjalan lurus dari titik 'dari' ke 'ke' dengan ayunan kaki & lengan."""
        self.posisi(mulai, dari)
        self.posisi(selesai, ke)
        t = mulai
        i = 0
        while t < selesai:
            s = 1 if i % 2 == 0 else -1
            self.pose(t, lengan_ki=12 + 18 * s, lengan_ka=-12 + 18 * s,
                      kaki_ki=22 * s, kaki_ka=-22 * s, tinggi=0.0)
            self.pose(t + langkah / 2, lengan_ki=12, lengan_ka=-12, kaki_ki=0, kaki_ka=0, tinggi=0.04)
            t += langkah
            i += 1
        self.pose(selesai, tinggi=0.0)

    def animasi_wajah(self, frame_akhir):
        """Ekspresi, gerak mulut saat bicara, dan kedipan mata."""
        ekspresi = sorted([(F(t), e) for t, n, e in EKSPRESI if n == self.nama])
        bicara = [(F(a), F(b)) for a, b, p, _ in DIALOG if p == self.nama]

        def ekspresi_pada(f):
            e = "normal"
            for fe, nilai in ekspresi:
                if f >= fe:
                    e = nilai
            return e

        mulut_diam = {"normal": "datar", "marah": "datar", "senang": "senyum", "bingung": "gelombang"}
        status_lama = {}
        for f in range(1, frame_akhir + 1):
            e = ekspresi_pada(f)
            m = mulut_diam[e]
            for a, b in bicara:
                if a <= f <= b and ((f - a) // 4) % 2 == 0:
                    m = "buka"
            status = {}
            for nama_alis, objs in self.alis.items():
                for o in objs:
                    status[o.name] = (o, status.get(o.name, (o, False))[1] or nama_alis == e)
            for nama_mulut, o in self.mulut.items():
                status[o.name] = (o, nama_mulut == m)
            for nama_obj, (o, terlihat) in status.items():
                if status_lama.get(nama_obj) != terlihat:
                    tampil(o, f, terlihat)
                    status_lama[nama_obj] = terlihat

        # Kedip setiap ~3 detik
        f = 40 + (7 if self.nama == "NIA" else 0)
        while f < frame_akhir:
            for df, sz in ((0, 1.0), (2, 0.1), (4, 1.0)):
                self.mata.scale = (1, 1, sz)
                kunci(self.mata, "scale", f + df, 'LINEAR')
            f += 85 + (f % 37)


def buat_hp_di_tangan(karakter, mat):
    """HP kecil yang dipegang (ikut lengan kanan)."""
    return cakram(f"{karakter.nama}_HP", karakter.lengan[1], 0, -0.45, 0.06, 0.09, mat, y=-0.05, titik=4)


# ============================================================================
# KAMERA & SHOT
# ============================================================================
def arah_ke(dari, ke):
    return (Vector(ke) - Vector(dari)).to_track_quat('-Z', 'Y').to_euler()


def buat_kamera(target_billboard):
    sc = bpy.context.scene
    frame_akhir = F(DURASI)
    for i, (mulai, nama, p0, p1, l0, l1, lensa) in enumerate(SHOTS):
        selesai = SHOTS[i + 1][0] if i + 1 < len(SHOTS) else DURASI
        cam_data = bpy.data.cameras.new(nama)
        cam_data.lens = lensa
        cam_data.clip_end = 60
        cam = bpy.data.objects.new(nama, cam_data)
        sc.collection.objects.link(cam)
        for t, p, l in ((mulai, p0, l0), (selesai, p1, l1)):
            cam.location = p
            cam.rotation_euler = arah_ke(p, l)
            kunci(cam, "location", F(t), 'BEZIER')
            kunci(cam, "rotation_euler", F(t), 'BEZIER')
        # Potongan shot: marker di timeline yang mengaktifkan kamera ini
        mk = sc.timeline_markers.new(nama, frame=F(mulai))
        mk.camera = cam
        if i == 0:
            sc.camera = cam
        # Karakter menghadap posisi kamera shot ini
        target_billboard.location = Vector(p0).lerp(Vector(p1), 0.5)
        kunci(target_billboard, "location", F(mulai), 'CONSTANT')
    return frame_akhir


# ============================================================================
# SUBTITLE (.srt) - dibuat dari DIALOG, dipotong 3 kata per baris seperti
# caption per-kata di video pendek. Bisa diimpor ke CapCut / Premiere / DaVinci.
# ============================================================================
def format_waktu(d):
    ms = int(round(d * 1000))
    j, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f"{j:02}:{m:02}:{s:02},{ms:03}"


def tulis_srt(path, kata_per_baris=3):
    baris = []
    for a, b, _, teks in DIALOG:
        kata = teks.split()
        potong = [" ".join(kata[i:i + kata_per_baris]) for i in range(0, len(kata), kata_per_baris)]
        total_huruf = sum(len(p) for p in potong)
        t = a
        for p in potong:
            durasi = (b - a) * len(p) / total_huruf
            baris.append((t, t + durasi, p))
            t += durasi
    with open(path, "w", encoding="utf-8") as fh:
        for i, (a, b, teks) in enumerate(baris, 1):
            fh.write(f"{i}\n{format_waktu(a)} --> {format_waktu(b)}\n{teks}\n\n")


# ============================================================================
# PENGATURAN RENDER
# ============================================================================
def atur_render(frame_akhir, preview=False, cloud=False):
    sc = bpy.context.scene
    r = sc.render
    mesin = [e.identifier for e in r.bl_rna.properties["engine"].enum_items]
    r.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in mesin else "BLENDER_EEVEE"
    try:
        sc.eevee.taa_render_samples = SAMPLES
    except Exception:
        pass
    r.resolution_x, r.resolution_y = RES_X, RES_Y
    r.resolution_percentage = 50 if preview else 100
    r.fps = FPS
    sc.frame_start = 1
    sc.frame_end = frame_akhir
    sc.view_settings.view_transform = "Standard"   # warna kartun cerah, tidak pucat
    sc.view_settings.look = "None"
    sc.view_settings.exposure = -0.5               # sedikit gelap: suasana mendung/hujan

    # Output video MP4 (H.264)
    try:
        r.image_settings.media_type = 'VIDEO'       # Blender 5.x
    except Exception:
        pass
    r.image_settings.file_format = 'FFMPEG'
    r.ffmpeg.format = 'MPEG4'
    r.ffmpeg.codec = 'H264'
    r.ffmpeg.constant_rate_factor = 'HIGH'
    r.ffmpeg.audio_codec = 'NONE'
    r.filepath = "//render/video_charger_"

    if cloud:
        # Mode server tanpa GPU (OpenGL software): dibuat ringan supaya selesai ~1,5 jam.
        # - 540x960, nanti di-upscale ke 1080x1920 oleh rakit_video.py
        # - frame_step 2 = animasi "on twos" (15 gambar/detik), gaya umum kartun
        # - PNG per frame + tanpa timpa: kalau render terputus, jalankan ulang
        #   dan Blender melanjutkan dari frame yang belum ada.
        r.resolution_percentage = 50
        sc.frame_step = 2
        try:
            sc.eevee.taa_render_samples = 8
            sc.eevee.use_raytracing = False
            sc.eevee.shadow_ray_count = 1
            sc.eevee.shadow_step_count = 1
        except Exception:
            pass
        try:
            r.image_settings.media_type = 'IMAGE'
        except Exception:
            pass
        r.image_settings.file_format = 'PNG'
        r.image_settings.color_mode = 'RGB'
        r.image_settings.compression = 15
        r.use_overwrite = False
        r.use_placeholder = True
        r.filepath = "//render/frames/"
        if os.environ.get("RENTANG_FRAME"):          # uji sebagian, mis. RENTANG_FRAME=150-300
            awal, akhir = os.environ["RENTANG_FRAME"].split("-")
            sc.frame_start, sc.frame_end = int(awal), int(akhir)


def folder_kerja():
    """Folder tujuan .blend, subtitle, dan render."""
    if bpy.data.filepath:                              # file .blend sudah disimpan
        return os.path.dirname(bpy.data.filepath)
    for teks in bpy.data.texts:                        # dijalankan dari Text Editor
        if teks.filepath and teks.name.startswith("buat_video"):
            return os.path.dirname(bpy.path.abspath(teks.filepath))
    f = globals().get("__file__", "")
    if f and os.path.exists(f):                        # blender -P buat_video.py
        return os.path.dirname(os.path.abspath(f))
    return os.getcwd()


# ============================================================================
# UTAMA
# ============================================================================
def main():
    preview = "--preview" in LATAR_BELAKANG
    bersihkan_scene()
    rig_charger, led = buat_ruangan()
    buat_luar_rumah()
    buat_cahaya()

    target = kosong("TargetBillboard")
    raka = Karakter("RAKA", (0.95, 0.45, 0.05), "pendek", target)   # kaos oranye
    nia = Karakter("NIA", (0.10, 0.55, 0.35), "kuncir", target)      # kaos hijau
    hp = buat_hp_di_tangan(raka, bahan_datar("HP_Pink", (0.9, 0.35, 0.55)))

    frame_akhir = buat_kamera(target)

    # ---------- RAKA ----------
    # 0-32 dtk: duduk di sofa main HP (pinggul turun, kaki terbuka, tangan pegang HP)
    duduk = (1.4, 3.15, 0.0)
    raka.posisi(0, duduk, 'CONSTANT')
    raka.pose(0, lengan_ki=15, lengan_ka=40, kaki_ki=-40, kaki_ka=40, tinggi=-0.1)
    raka.pose(10.0, lengan_ki=15, lengan_ka=40, kaki_ki=-40, kaki_ka=40, tinggi=-0.1)
    raka.pose(11.0, lengan_ki=130, lengan_ka=40, kaki_ki=-40, kaki_ka=40, tinggi=-0.1)   # angkat tangan "lho?"
    raka.pose(14.6, lengan_ki=130, lengan_ka=40, kaki_ki=-40, kaki_ka=40, tinggi=-0.1)
    raka.pose(15.5, lengan_ki=15, lengan_ka=40, kaki_ki=-40, kaki_ka=40, tinggi=-0.1)
    raka.pose(32.0, lengan_ki=15, lengan_ka=40, kaki_ki=-40, kaki_ka=40, tinggi=-0.1)
    raka.pose(32.4, tinggi=0.0)                                                      # berdiri
    tampil(hp, F(32.4), True)
    tampil(hp, F(32.5), False)                                                       # HP disimpan
    # 32.5-35.2 dtk: berjalan ke colokan
    raka.jalan(32.5, 35.2, duduk, (3.5, 0.3, 0.0))
    # 35.5-36.5 dtk: menarik charger
    raka.pose(35.6, lengan_ka=-75)
    raka.pose(36.0, lengan_ka=-80)
    raka.pose(36.6, lengan_ka=-30)
    raka.pose(37.5, lengan_ka=-12)
    # 38+ dtk: berdiri senang
    raka.posisi(38.0, (3.5, 0.3, 0.0))
    raka.posisi(39.0, (2.6, 1.6, 0.0))
    raka.pose(39.5, lengan_ki=60, lengan_ka=-60)   # tangan terbuka gembira

    # Charger tercabut di detik 36 lalu jatuh ke meja; LED mati
    rig_charger.location = (3.95, 1.0, 1.0)
    kunci(rig_charger, "location", F(36.0), 'BEZIER')
    rig_charger.location = (3.75, 0.95, 0.98)
    kunci(rig_charger, "location", F(36.4), 'BEZIER')
    rig_charger.location = (3.70, 0.95, 0.76)
    kunci(rig_charger, "location", F(36.8), 'BEZIER')
    tampil(led, 1, True)
    tampil(led, F(36.0), False)

    # ---------- NIA ----------
    nia.posisi(0, (-7.0, 2.6, 0.0), 'CONSTANT')                   # di luar ruangan (tak terlihat)
    nia.pindah_langsung(5.0, (-3.6, 2.6, 0.0))                     # muncul di pintu
    nia.jalan(5.0, 7.4, (-3.6, 2.6, 0.0), (-0.4, 1.9, 0.0))
    nia.pose(7.8, lengan_ki=12, lengan_ka=-100)                    # menunjuk ke arah Raka
    nia.pose(9.8, lengan_ki=12, lengan_ka=-100)
    nia.pose(10.4, lengan_ki=-30, lengan_ka=30)                    # tangan di pinggang
    nia.pose(24.0, lengan_ki=-30, lengan_ka=30)
    # 24-32 dtk: menjelaskan sambil menggerakkan tangan
    for i, t in enumerate((24.5, 26.0, 27.5, 29.0, 30.5)):
        if i % 2 == 0:
            nia.pose(t, lengan_ki=12, lengan_ka=-70)
        else:
            nia.pose(t, lengan_ki=70, lengan_ka=-12)
    nia.pose(32.0, lengan_ki=-30, lengan_ka=30)
    nia.posisi(38.0, (-0.4, 1.9, 0.0))
    nia.posisi(39.0, (0.6, 1.9, 0.0))
    nia.pose(39.5, lengan_ki=60, lengan_ka=-60)

    raka.animasi_wajah(frame_akhir)
    nia.animasi_wajah(frame_akhir)

    atur_render(frame_akhir, preview, cloud="--cloud" in LATAR_BELAKANG)
    sc = bpy.context.scene
    sc.frame_set(1)

    # Simpan file .blend dan subtitle di folder yang sama dengan skrip ini
    folder = folder_kerja()
    tulis_srt(os.path.join(folder, "subtitle.srt"))
    with open(os.path.join(folder, "dialog.json"), "w", encoding="utf-8") as fh:
        json.dump({"durasi": DURASI, "fps": FPS,
                   "dialog": [{"mulai": a, "selesai": b, "pembicara": p, "teks": t}
                              for a, b, p, t in DIALOG]}, fh, ensure_ascii=False, indent=2)
    if not bpy.data.filepath or "--render" in LATAR_BELAKANG:
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(folder, "video_charger.blend"))
    print(f"[OK] Adegan selesai dibuat: {frame_akhir} frame ({DURASI} detik @ {FPS} fps)")
    print(f"[OK] Subtitle ditulis ke {os.path.join(folder, 'subtitle.srt')}")

    if "--render" in LATAR_BELAKANG:
        bpy.ops.render.render(animation=True)
        print("[OK] Render selesai, lihat folder 'render'.")


main()
