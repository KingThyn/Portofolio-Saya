// Data pribadi dan isi situs. Ubah di sini, semua halaman ikut berubah.
export const site = {
  name: 'Lutfi Muzaky Arif',
  shortName: 'Lutfi',
  roles: ['AI Engineer', 'Game Developer', 'Unity & Godot', 'Web Developer'],
  tagline:
    'Membangun aplikasi cerdas dan game yang seru dimainkan. Saat ini sedang belajar dan menyiapkan project pertama.',
  location: 'Tasikmalaya, Indonesia',
  email: 'lutfimuza980@gmail.com',
  // Foto profil: taruh file di public/profile.jpg lalu isi '/profile.jpg'. Kosong = tampil inisial.
  photo: '/profile.jpg',
  socials: [
    { label: 'GitHub', href: 'https://github.com/KingThyn', icon: 'github' },
    // Tambahkan LinkedIn, itch.io, Instagram di sini bila sudah ada:
    // { label: 'itch.io', href: 'https://namakamu.itch.io', icon: 'gamepad' },
  ],
};

export const about = [
  'Halo! Saya Lutfi, mahasiswa UBSI Kota Tasikmalaya yang tertarik pada dua dunia: kecerdasan buatan dan pembuatan game.',
  'Di sisi game, saya bereksperimen dengan Unity dan Godot. Di sisi AI, saya sedang mendalami cara membangun aplikasi yang memanfaatkan model bahasa dan machine learning.',
  'Portofolio ini akan terus bertambah seiring project yang saya selesaikan.',
];

export const timeline = [
  { when: 'Sekarang', title: 'Mahasiswa UBSI Kota Tasikmalaya', text: 'Belajar dasar pemrograman, web, dan desain UI/UX.' },
  { when: 'Sekarang', title: 'Belajar game development', text: 'Membuat prototipe game dengan Unity (C#) dan Godot (GDScript).' },
  { when: 'Sekarang', title: 'Mendalami AI engineering', text: 'Mempelajari Python, machine learning, dan aplikasi berbasis LLM.' },
  { when: 'Des 2026', title: 'Portofolio ini dirilis', text: 'Dibangun ulang dengan Astro, Tailwind, GSAP, dan Three.js.' },
];

export const skills = [
  {
    group: 'AI & Data',
    accent: 'ai',
    items: ['Python', 'Machine Learning', 'LLM & Prompt Engineering', 'RAG', 'Hugging Face', 'Jupyter'],
  },
  {
    group: 'Game Development',
    accent: 'game',
    items: ['Unity', 'C#', 'Godot', 'GDScript', 'Game Design', 'Level Design'],
  },
  {
    group: 'Web & Tools',
    accent: 'web',
    items: ['HTML & CSS', 'JavaScript', 'TypeScript', 'Tailwind CSS', 'Astro', 'Git & GitHub'],
  },
];

export const categories = {
  app: { label: 'Aplikasi', long: 'Aplikasi Android' },
  ai: { label: 'AI', long: 'AI Engineering' },
  game: { label: 'Game', long: 'Game Development' },
  web: { label: 'Web', long: 'Web Development' },
} as const;

export const statuses = {
  rilis: 'Rilis',
  dikembangkan: 'Dikembangkan',
  segera: 'Segera hadir',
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
