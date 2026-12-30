import { initMotion, scrollToHash } from './motion';
import { initPalette } from './palette';

const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ---------- Tema ---------- */
function setTheme(theme: 'light' | 'dark') {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem('theme', theme);
  } catch {
    // Penyimpanan diblokir browser: tema tetap berganti, hanya tidak diingat
  }
  const meta = document.querySelector<HTMLMetaElement>('meta[name=theme-color]');
  if (meta) meta.content = theme === 'light' ? '#f0fafd' : '#08061c';
  document.dispatchEvent(new CustomEvent('themechange', { detail: theme }));
}
export function toggleTheme() {
  const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };
  if (doc.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    doc.startViewTransition(() => setTheme(next)).ready.catch(() => {});
  } else {
    setTheme(next);
  }
}
document.querySelectorAll('[data-theme-toggle]').forEach((b) => b.addEventListener('click', toggleTheme));

/* ---------- Notifikasi kecil ---------- */
export function toast(message: string) {
  let el = document.getElementById('toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast';
    el.setAttribute('role', 'status');
    el.className =
      'fixed left-1/2 z-[150] -translate-x-1/2 rounded-full border border-line bg-surface px-4 py-2 text-sm shadow-xl transition-all duration-300 opacity-0 translate-y-2';
    el.style.bottom = 'calc(6.5rem + env(safe-area-inset-bottom))';
    document.body.append(el);
  }
  el.textContent = message;
  requestAnimationFrame(() => el!.classList.remove('opacity-0', 'translate-y-2'));
  clearTimeout(Number(el.dataset.t));
  el.dataset.t = String(window.setTimeout(() => el!.classList.add('opacity-0', 'translate-y-2'), 2200));
}

export async function copyText(text: string, label = 'Disalin') {
  try {
    await navigator.clipboard.writeText(text);
    toast(`${label} ✓`);
  } catch {
    toast(`Salin manual: ${text}`);
  }
}
document.querySelectorAll<HTMLElement>('[data-copy]').forEach((b) =>
  b.addEventListener('click', () => copyText(b.dataset.copy!, b.dataset.copyLabel)),
);

/* ---------- Header berubah saat di-scroll ---------- */
const header = document.querySelector('[data-header]');
const onScroll = () => header?.classList.toggle('is-scrolled', window.scrollY > 12);
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

/* ---------- Menu aktif sesuai bagian yang terlihat ---------- */
// Bagian tanpa menu sendiri (Skill) diabaikan, jadi menu sebelumnya tetap menyala
const sections = [...document.querySelectorAll<HTMLElement>('section[id]')].filter((s) =>
  document.querySelector(`[data-nav="${s.id}"]`),
);
if (sections.length) {
  const links = [...document.querySelectorAll<HTMLElement>('[data-nav]')];
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        links.forEach((l) => (l.dataset.active = String(l.dataset.nav === e.target.id)));
      }
    },
    { rootMargin: '-45% 0px -50% 0px' },
  );
  sections.forEach((s) => io.observe(s));
}

/* ---------- Kartu miring (tilt) mengikuti mouse ---------- */
if (finePointer) {
  document.querySelectorAll<HTMLElement>('[data-tilt]').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = `perspective(900px) rotateX(${(-py * 6).toFixed(2)}deg) rotateY(${(px * 8).toFixed(2)}deg)`;
      card.style.setProperty('--mx', `${(px + 0.5) * 100}%`);
      card.style.setProperty('--my', `${(py + 0.5) * 100}%`);
    });
    card.addEventListener('pointerleave', () => (card.style.transform = ''));
  });
}

initMotion();
initPalette({ toggleTheme, copyText, scrollToHash });

/* ---------- PWA: service worker (hanya versi produksi) ---------- */
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL.replace(/\/$/, '')}/sw.js`).catch((err) => {
      console.error('Service worker gagal didaftarkan:', err);
    });
  });
}
