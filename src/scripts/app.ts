import { initMotion, scrollToHash } from './motion';
import { initPalette } from './palette';

const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ---------- Tema ---------- */
function syncSwitches(theme: 'light' | 'dark') {
  document.querySelectorAll<HTMLElement>('[data-theme-toggle]').forEach((b) => {
    b.setAttribute('aria-checked', String(theme === 'dark'));
  });
}
function setTheme(theme: 'light' | 'dark') {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem('theme', theme);
  const meta = document.querySelector<HTMLMetaElement>('meta[name=theme-color]');
  if (meta) meta.content = theme === 'light' ? '#f5f5f0' : '#07080d';
  syncSwitches(theme);
  document.dispatchEvent(new CustomEvent('themechange', { detail: theme }));
}

/* Percikan kecil: bintang saat ke gelap, sinar matahari saat ke terang */
function burst(x: number, y: number, toLight: boolean) {
  const colors = toLight ? ['#ffd447', '#ffb300', '#fff3b0'] : ['#ffffff', '#7fd0ff', '#3d8bff'];
  for (let i = 0; i < 14; i++) {
    const s = document.createElement('span');
    s.className = 'ts-spark';
    const a = (Math.PI * 2 * i) / 14 + Math.random() * 0.4;
    const r = 28 + Math.random() * 30;
    s.style.left = `${x - 3}px`;
    s.style.top = `${y - 3}px`;
    s.style.setProperty('--dx', `${Math.cos(a) * r}px`);
    s.style.setProperty('--dy', `${Math.sin(a) * r}px`);
    s.style.setProperty('--c', colors[i % colors.length]);
    document.body.append(s);
    s.addEventListener('animationend', () => s.remove());
  }
}

export function toggleTheme(origin?: { x: number; y: number }) {
  const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => { ready: Promise<void> };
  };
  const x = origin?.x ?? innerWidth / 2;
  const y = origin?.y ?? innerHeight / 2;
  if (!reduced) burst(x, y, next === 'light');

  if (!doc.startViewTransition || reduced) {
    setTheme(next);
    return;
  }
  const t = doc.startViewTransition(() => setTheme(next));
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  t.ready
    .then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 650, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', pseudoElement: '::view-transition-new(root)' },
      );
    })
    .catch(() => {});
}
syncSwitches(document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');
document.querySelectorAll<HTMLElement>('[data-theme-toggle]').forEach((b) =>
  b.addEventListener('click', (e) => {
    const knob = b.querySelector('.ts-knob') ?? b;
    const box = knob.getBoundingClientRect();
    const fromPointer = e.detail > 0 && (e.clientX || e.clientY);
    toggleTheme(fromPointer ? { x: e.clientX, y: e.clientY } : { x: box.left + box.width / 2, y: box.top + box.height / 2 });
  }),
);
/* Shortcut keyboard: tekan "T" untuk ganti tema */
document.addEventListener('keydown', (e) => {
  const el = e.target as HTMLElement;
  if (e.key.toLowerCase() !== 't' || e.metaKey || e.ctrlKey || e.altKey) return;
  if (el.closest('input, textarea, select, [contenteditable=true]')) return;
  if (document.querySelector('[data-palette][open], dialog[open]')) return;
  toggleTheme();
});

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
const sections = [...document.querySelectorAll<HTMLElement>('section[id]')];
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

/* ---------- Kursor kustom ---------- */
if (finePointer) {
  const ring = document.querySelector<HTMLElement>('.cursor-ring');
  if (ring) {
    let x = 0, y = 0, rx = 0, ry = 0;
    window.addEventListener('pointermove', (e) => {
      x = e.clientX;
      y = e.clientY;
      ring.classList.add('is-active');
      const t = e.target as HTMLElement;
      ring.classList.toggle('is-hover', !!t.closest('a, button, [data-tilt], input, textarea'));
    });
    document.addEventListener('pointerleave', () => ring.classList.remove('is-active'));
    const loop = () => {
      rx += (x - rx) * 0.2;
      ry += (y - ry) * 0.2;
      ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      requestAnimationFrame(loop);
    };
    loop();
  }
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
