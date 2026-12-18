/* ---------- Kursor retro hijau (pixel art) ----------
 * Menggantikan kursor bawaan di perangkat dengan mouse:
 * - panah pixel yang mengikuti mouse tanpa jeda, sedikit miring sesuai kecepatan
 * - jejak kotak pixel yang menyusul seperti ekor ular
 * - berubah jadi tangan pixel di atas tautan/tombol dan caret berkedip di kolom teks
 * - ledakan pixel saat klik
 */

// Gambar pixel: B = garis tepi, G = hijau, L = kilap
const ARROW_PX = [
  'B...........',
  'BB..........',
  'BLB.........',
  'BLGB........',
  'BLGGB.......',
  'BLGGGB......',
  'BLGGGGB.....',
  'BLGGGGGB....',
  'BLGGGGGGB...',
  'BLGGGGGGGB..',
  'BLGGGGGGGGB.',
  'BLGGGGGGBBBB',
  'BLGGBGGB....',
  'BLGB.BGGB...',
  'BLB..BGGB...',
  'BB....BGGB..',
  'B.....BGGB..',
  '.......BB...',
];

const HAND_PX = [
  '.....BB.........',
  '....BLGB........',
  '....BLGB........',
  '....BLGB........',
  '....BLGBBB......',
  '....BLGBGGBBB...',
  '....BLGBGGBGGBB.',
  '.BB.BLGBGGBGGBGB',
  'BLGBBLGGGGGGGGGB',
  'BLGGBLGGGGGGGGGB',
  '.BGGGLGGGGGGGGGB',
  '..BGGGGGGGGGGGGB',
  '..BGGGGGGGGGGGB.',
  '...BGGGGGGGGGGB.',
  '...BGGGGGGGGGB..',
  '....BGGGGGGGGB..',
  '....BGGGGGGGGB..',
  '....BBBBBBBBBB..',
];

const CLS: Record<string, string> = { B: 'rc-edge', G: 'rc-fill', L: 'rc-shine' };

function pixelSvg(rows: string[], scale = 2) {
  const w = rows[0].length;
  const h = rows.length;
  let rects = '';
  rows.forEach((row, yy) =>
    [...row].forEach((c, xx) => {
      if (CLS[c]) rects += `<rect class="${CLS[c]}" x="${xx}" y="${yy}" width="1" height="1"/>`;
    }),
  );
  return `<svg viewBox="0 0 ${w} ${h}" width="${w * scale}" height="${h * scale}" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
}

const ARROW = pixelSvg(ARROW_PX);
const HAND = pixelSvg(HAND_PX);

const TRAIL_LEN = 10;

const TEXT_FIELDS = [
  'textarea',
  '[contenteditable=""]',
  '[contenteditable=true]',
  ...['text', 'search', 'email', 'url', 'tel', 'password', 'number', 'date', 'datetime-local', 'month', 'week', 'time'].map(
    (t) => `input[type=${t}]`,
  ),
  'input:not([type])',
].join(', ');

export function initRetroCursor() {
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!fine) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const root = document.createElement('div');
  root.className = 'retro-cursor';
  root.setAttribute('aria-hidden', 'true');
  root.innerHTML = `
    <div class="rc-pointer">
      <div class="rc-arrow">${ARROW}</div>
      <div class="rc-hand">${HAND}</div>
      <div class="rc-caret"></div>
    </div>`;
  document.body.appendChild(root);
  document.documentElement.classList.add('has-retro-cursor');

  const pointer = root.querySelector<HTMLElement>('.rc-pointer')!;

  // Jejak pixel
  const trail: { el: HTMLElement; x: number; y: number }[] = [];
  if (!reduced) {
    for (let i = 0; i < TRAIL_LEN; i++) {
      const el = document.createElement('span');
      el.className = 'rc-trail';
      const k = 1 - i / TRAIL_LEN;
      el.style.setProperty('--s', `${Math.max(2, Math.round(7 * k))}px`);
      el.style.setProperty('--o', (0.75 * k).toFixed(2));
      root.appendChild(el);
      trail.push({ el, x: -100, y: -100 });
    }
  }

  let x = -100, y = -100, px = x, py = y, tilt = 0, visible = false;
  let lastMove = performance.now();

  const show = (v: boolean) => {
    visible = v;
    root.classList.toggle('is-visible', v);
  };

  // Dipanggil dari pointermove, pointerover dan pointerdown, supaya kursor langsung
  // muncul walau mouse belum bergerak sejak halaman dimuat
  const track = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    x = e.clientX;
    y = e.clientY;
    lastMove = performance.now();
    if (!visible) {
      px = x; py = y;
      trail.forEach((t) => { t.x = x; t.y = y; });
      show(true);
    }
    const t = e.target as Element | null;
    let mode = 'arrow';
    if (t?.closest(TEXT_FIELDS)) mode = 'text';
    else if (t?.closest('a, button, summary, label, select, [role=button], [data-tilt], input')) mode = 'hand';
    root.dataset.mode = mode;
  };
  window.addEventListener('pointermove', track, { passive: true });
  window.addEventListener('pointerover', track, { passive: true });

  // Sembunyikan saat mouse keluar jendela atau masuk iframe (mis. game Godot)
  document.addEventListener('mouseout', (e) => {
    const rel = e.relatedTarget as Element | null;
    if (!rel || rel.tagName === 'IFRAME') show(false);
  });
  window.addEventListener('blur', () => show(false));

  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') return;
    track(e);
    root.classList.remove('is-idle');
    root.classList.add('is-down');
    if (!reduced) burst(e.clientX, e.clientY);
  });
  window.addEventListener('pointerup', () => root.classList.remove('is-down'));

  function burst(cx: number, cy: number) {
    const n = 8;
    for (let i = 0; i < n; i++) {
      const p = document.createElement('span');
      p.className = 'rc-spark';
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
      const d = 18 + Math.random() * 16;
      p.style.left = `${cx}px`;
      p.style.top = `${cy}px`;
      p.style.setProperty('--dx', `${Math.round(Math.cos(a) * d / 3) * 3}px`);
      p.style.setProperty('--dy', `${Math.round(Math.sin(a) * d / 3) * 3}px`);
      root.appendChild(p);
      p.addEventListener('animationend', () => p.remove());
      setTimeout(() => p.remove(), 1000);
    }
  }

  const loop = () => {
    // Kemiringan mengikuti kecepatan horizontal, kembali tegak saat diam
    const vx = x - px;
    px = x; py = y;
    const target = reduced ? 0 : Math.max(-18, Math.min(18, vx * 1.2));
    tilt += (target - tilt) * 0.18;
    pointer.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${tilt.toFixed(2)}deg)`;

    // Jejak: tiap kotak menyusul kotak di depannya, posisinya dibulatkan ke grid 3px
    let lx = x, ly = y;
    for (const t of trail) {
      t.x += (lx - t.x) * 0.45;
      t.y += (ly - t.y) * 0.45;
      t.el.style.transform = `translate3d(${Math.round(t.x / 3) * 3}px, ${Math.round(t.y / 3) * 3}px, 0)`;
      lx = t.x; ly = t.y;
    }

    root.classList.toggle('is-idle', performance.now() - lastMove > 1200);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
