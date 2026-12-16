import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(ScrollTrigger, SplitText);

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let lenis: Lenis | null = null;

export function scrollToHash(hash: string) {
  const target = document.querySelector<HTMLElement>(hash);
  if (!target) return false;
  if (lenis) lenis.scrollTo(target, { offset: -72 });
  else target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  history.replaceState(null, '', hash);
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
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href*="#"]');
    if (!a || a.target === '_blank') return;
    const link = new URL(a.href, location.href);
    if (link.pathname.replace(/\/$/, '') !== location.pathname.replace(/\/$/, '') || !link.hash) return;
    if (scrollToHash(link.hash)) e.preventDefault();
  });

  // Datang dari halaman lain dengan #hash
  if (location.hash) requestAnimationFrame(() => scrollToHash(location.hash));

  if (reduced) return;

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
