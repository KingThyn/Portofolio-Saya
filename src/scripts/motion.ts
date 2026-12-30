import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(ScrollTrigger, SplitText);

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let lenis: Lenis | null = null;

export function scrollToHash(hash: string) {
  let id = hash.slice(1);
  try {
    id = decodeURIComponent(id);
  } catch {
    // hash rusak (mis. "#%"): pakai apa adanya
  }
  const target = document.getElementById(id);
  if (!target) return false;
  if (lenis) lenis.scrollTo(target) /* jarak header diambil dari scroll-padding-top */;
  else target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  history.replaceState(null, '', hash);
  // Tautan "Lewati ke isi" harus ikut memindahkan fokus keyboard
  if (target.hasAttribute('tabindex')) target.focus({ preventScroll: true });
  return true;
}

export function initMotion() {
  if (!reduced) {
    lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis!.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
    window.addEventListener('lenis:stop', () => lenis?.stop());
    window.addEventListener('lenis:start', () => lenis?.start());
  }

  // Link ke bagian di halaman yang sama: scroll halus
  document.addEventListener('click', (e) => {
    // Ctrl/Cmd+klik dan sejenisnya tetap membuka tab baru
    if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href*="#"]');
    if (!a || a.target === '_blank') return;
    const link = new URL(a.href, location.href);
    if (link.pathname.replace(/\/$/, '') !== location.pathname.replace(/\/$/, '') || !link.hash) return;
    if (scrollToHash(link.hash)) e.preventDefault();
  });

  // Datang dari halaman lain dengan #hash
  // (bukan saat back/reload: browser memulihkan posisi scroll sendiri)
  const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  if (location.hash && nav?.type === 'navigate') requestAnimationFrame(() => scrollToHash(location.hash));

  if (reduced) return;

  // Tinggi halaman berubah (mis. filter project): hitung ulang posisi animasi scroll
  window.addEventListener('layoutchange', () => ScrollTrigger.refresh());

  // Judul utama muncul per huruf
  const title = document.querySelector<HTMLElement>('[data-split]');
  if (title) {
    const split = SplitText.create(title, { type: 'chars, words', aria: 'auto' });
    gsap.from(split.chars, {
      yPercent: 110,
      opacity: 0,
      rotate: 6,
      duration: 0.9,
      ease: 'expo.out',
      stagger: 0.025,
      delay: 0.1,
    });
  }
  if (document.querySelector('[data-hero-fade]')) gsap.from('[data-hero-fade]', { y: 24, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.1, delay: 0.45 });

  // Elemen muncul saat di-scroll
  gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((el) => {
    gsap.from(el, {
      y: 40,
      opacity: 0,
      duration: 0.9,
      ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 88%', once: true },
    });
  });
  gsap.utils.toArray<HTMLElement>('[data-stagger]').forEach((group) => {
    if (!group.children.length) return;
    gsap.from(group.children, {
      y: 30,
      opacity: 0,
      duration: 0.7,
      ease: 'power3.out',
      stagger: 0.08,
      scrollTrigger: { trigger: group, start: 'top 85%', once: true },
    });
  });

  // Garis timeline terisi mengikuti scroll
  const line = document.querySelector('[data-timeline-line]');
  if (line) {
    gsap.fromTo(
      line,
      { scaleY: 0 },
      {
        scaleY: 1,
        ease: 'none',
        scrollTrigger: { trigger: line.parentElement, start: 'top 70%', end: 'bottom 60%', scrub: true },
      },
    );
  }
}
