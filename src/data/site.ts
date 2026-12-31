// Data pribadi dan isi situs. Ubah di sini, semua halaman ikut berubah.
export const site = {
  name: 'Lutfi Muzaky Arif',
  shortName: 'Lutfi',
  role: 'Pembuat aplikasi Android & game',
  tagline:
    'Tiga aplikasi saya sudah rilis. Sekarang saya mengerjakan RPG 2D dan belajar AI.',
  location: 'Tasikmalaya, Indonesia',
  email: 'lutfimuzaq980@gmail.com',
  // Foto profil: taruh file di public/profile.jpg lalu isi '/profile.jpg'. Kosong = tampil inisial.
  photo: '/profile.jpg',
  socials: [
    { label: 'GitHub', href: 'https://github.com/KingThyn', icon: 'github' },
    // Tambahkan LinkedIn, itch.io, Instagram di sini bila sudah ada:
    // { label: 'itch.io', href: 'https://namakamu.itch.io', icon: 'gamepad' },
  ],
};

export const about = [
  'Halo! Saya Lutfi, mahasiswa UBSI Kota Tasikmalaya. Tiga aplikasi Android saya sudah rilis: Umix, Muhasabah, dan MediaCrate.',
  'Untuk game, saya memakai Godot dan Unity. Yang sedang dikerjakan adalah Ravenmoor, RPG 2D dengan Godot. Versi sementaranya bisa dimainkan di situs ini.',
  'Untuk AI, saya masih belajar membuat aplikasi dengan model bahasa dan machine learning. Project AI di halaman ini masih berupa rencana.',
];

export const timeline = [
  { when: 'Sekarang', title: 'Mahasiswa UBSI Kota Tasikmalaya', text: 'Belajar dasar pemrograman, web, dan desain UI/UX.' },
  { when: 'Sekarang', title: 'Belajar game development', text: 'Membuat prototipe game dengan Unity (C#) dan Godot (GDScript).' },
  { when: 'Sekarang', title: 'Belajar AI', text: 'Mempelajari Python, machine learning, dan aplikasi berbasis LLM.' },
  { when: 'Des 2026', title: 'Portofolio ini dirilis', text: 'Dibangun ulang dengan Astro, Tailwind, GSAP, dan Three.js.' },
];

// Alat yang benar-benar dipakai. `projects` berisi nama file di src/content/projects (tanpa .md).
export const skills = [
  {
    group: 'Aplikasi Android',
    accent: 'app',
    icon: 'phone',
    items: [
      { tool: 'Android', projects: ['umix', 'muhasabah', 'mediacrate'] },
      { tool: 'Rust', projects: ['umix', 'mediacrate'] },
      { tool: 'WebAssembly', projects: ['umix'] },
      { tool: 'Tauri', projects: ['mediacrate'] },
    ],
  },
  {
    group: 'Game',
    accent: 'game',
    icon: 'gamepad',
    items: [
      { tool: 'Godot 4, GDScript', projects: ['ravenmoor'] },
    ],
  },
  {
    group: 'Web',
    accent: 'web',
    icon: 'code',
    items: [
      { tool: 'Astro', projects: ['fariz-kh', 'portofolio-ini'] },
      { tool: 'JavaScript, Cloudflare Workers', projects: ['fariz-kh'] },
      { tool: 'TypeScript, Tailwind CSS, GSAP, Three.js', projects: ['portofolio-ini'] },
    ],
  },
] as const;

export const categories = {
  app: { label: 'Aplikasi', long: 'Aplikasi Android' },
  ai: { label: 'AI', long: 'AI' },
  game: { label: 'Game', long: 'Game Development' },
  web: { label: 'Web', long: 'Web Development' },
} as const;

export const statuses = {
  rilis: 'Rilis',
  dikembangkan: 'Dikembangkan',
  segera: 'Direncanakan',
} as const;

export const rupiah = (n: number) => `Rp${n.toLocaleString('id-ID')}`;

/** Tautan tombol beli: checkout bila ada, kalau belum ada lewat email. */
export const buyLink = (title: string, buy?: string) =>
  buy ?? `mailto:${site.email}?subject=${encodeURIComponent(`Beli ${title}`)}`;

/** Gabungkan path dengan base URL situs (GitHub Pages ada di subfolder). */
export function url(path = '') {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const clean = path.replace(/^\//, '');
  return clean ? `${base}/${clean}` : `${base}/`;
}
