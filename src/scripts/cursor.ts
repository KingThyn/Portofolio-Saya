/* ---------- Kursor monster hijau (pixel art) ----------
 * Menggantikan kursor bawaan di perangkat dengan mouse/pen:
 * - titik bidik pixel kecil tepat di posisi mouse (supaya klik tetap presisi)
 * - monster pixel hijau yang mengikuti dengan gerak pegas, berjalan (kaki bergantian),
 *   menghadap arah gerak, matanya melirik ke kursor, dan sesekali berkedip
 * - di atas tautan/tombol mulutnya menganga lapar; saat klik ia "mengunyah" + percikan pixel
 * - di kolom teks titik bidik berganti jadi caret berkedip
 */

// Kode warna pixel: B tepi, G hijau, D hijau gelap, L kilap, W putih, M rongga mulut, R lidah
const BODY = [
  '.BB........BB.',
  '.BGB......BGB.',
  '..BGBBBBBBGB..',
  '.BLLGGGGGGGGB.',
  '.BLGGWWWGGGDB.',
  '.BLGWWWWWGGDB.',
  '.BGGWWWWWGGDB.',
  '.BGGWWWWWGGDB.',
  '.BGGGWWWGGGDB.',
];
const MOUTH_CLOSED = [
  '.BGGGGGGGGGDB.',
  '.BGBBBBBBBBDB.',
  '.BGGWGGGGWGDB.',
];
const MOUTH_OPEN = [
  '.BGBBBBBBBBDB.',
  '.BGBWMMMMWBDB.',
  '.BGBMRRRRMBDB.',
];
const BOTTOM = ['..BDDDDDDDDB..'];
const LEGS_A = ['..BGB....BGB..', '..BBB....BBB..'];
const LEGS_B = ['...BGB..BGB...', '...BBB..BBB...'];
// Kelopak mata saat berkedip (menutup area putih mata)
const LID = [
  '..............',
  '..............',
  '..............',
  '..............',
  '.....GGG......',
  '....GGGGG.....',
  '....BBBBB.....',
  '....GGGGG.....',
  '.....GGG......',
];

const W = 14;
const H = BODY.length + 3 + BOTTOM.length + 2; // 15
const SCALE = 3;

function rects(rows: string[], y0: number) {
  let out = '';
  rows.forEach((row, yy) =>
    [...row].forEach((c, xx) => {
      if (c !== '.') out += `<rect class="m-${c}" x="${xx}" y="${y0 + yy}" width="1" height="1"/>`;
    }),
  );
  return out;
}

const MONSTER_SVG = `
<svg viewBox="0 0 ${W} ${H}" width="${W * SCALE}" height="${H * SCALE}" shape-rendering="crispEdges" aria-hidden="true">
  ${rects(BODY, 0)}
  <g class="rm-mouth-closed">${rects(MOUTH_CLOSED, 9)}</g>
  <g class="rm-mouth-open">${rects(MOUTH_OPEN, 9)}</g>
  ${rects(BOTTOM, 12)}
  <g class="rm-legs-a">${rects(LEGS_A, 13)}</g>
  <g class="rm-legs-b">${rects(LEGS_B, 13)}</g>
  <rect class="rm-pupil m-B" x="5" y="5" width="2" height="2"/>
  <g class="rm-lid">${rects(LID, 0)}</g>
</svg>`;

const TEXT_FIELDS = [
  'textarea',
  '[contenteditable=""]',
  '[contenteditable=true]',
  ...['text', 'search', 'email', 'url', 'tel', 'password', 'number', 'date', 'datetime-local', 'month', 'week', 'time'].map(
    (t) => `input[type=${t}]`,
  ),
  'input:not([type])',
].join(', ');

const CLICKABLE = 'a, button, summary, label, select, [role=button], [data-tilt], input';

// Pusat monster relatif ke titik bidik: di bawah dan di belakang arah gerak,
// seperti hewan peliharaan yang mengejar
const OFFSET_X = 26;
const OFFSET_Y = 30;

export function initMonsterCursor() {
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!fine) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const root = document.createElement('div');
  root.className = 'monster-cursor';
  root.setAttribute('aria-hidden', 'true');
  root.dataset.mode = 'arrow';
  root.innerHTML = `
    <div class="rm-aim"><span class="rm-dot"></span><span class="rm-caret"></span></div>
    <div class="rm-monster"><div class="rm-body">${MONSTER_SVG}</div></div>`;
  document.body.appendChild(root);
  document.documentElement.classList.add('has-monster-cursor');

  const aim = root.querySelector<HTMLElement>('.rm-aim')!;
  const monster = root.querySelector<HTMLElement>('.rm-monster')!;
  const body = root.querySelector<HTMLElement>('.rm-body')!;
  const pupil = root.querySelector<SVGRectElement>('.rm-pupil')!;

  let x = -100, y = -100; // posisi mouse
  let mx = x, my = y; // posisi monster
  let vx = 0, vy = 0; // kecepatan monster (pegas)
  let face = 1; // 1 = menghadap kanan, -1 = kiri
  let lastX = x, mouseVx = 0; // kecepatan horizontal mouse (dihaluskan)
  let visible = false;
  let lastMove = performance.now();
  let walkClock = 0, walkFrame = 0;

  const show = (v: boolean) => {
    visible = v;
    root.classList.toggle('is-visible', v);
  };

  const track = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    x = e.clientX;
    y = e.clientY;
    lastMove = performance.now();
    if (!visible) {
      mx = x - OFFSET_X * face;
      my = y + OFFSET_Y;
      lastX = x;
      vx = vy = 0;
      show(true);
    }
    const t = e.target as Element | null;
    root.dataset.mode = t?.closest(TEXT_FIELDS) ? 'text' : t?.closest(CLICKABLE) ? 'hand' : 'arrow';
  };
  window.addEventListener('pointermove', track, { passive: true });
  window.addEventListener('pointerover', track, { passive: true });

  // Sembunyikan saat mouse keluar jendela atau masuk iframe (mis. game Godot)
  document.addEventListener('mouseout', (e) => {
    const rel = e.relatedTarget as Element | null;
    if (!rel || rel.tagName === 'IFRAME') show(false);
  });
  window.addEventListener('blur', () => show(false));

  // Klik: monster mengunyah + percikan pixel
  let chompTimer = 0;
  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') return;
    track(e);
    root.classList.add('is-down', 'is-chomp');
    clearTimeout(chompTimer);
    chompTimer = window.setTimeout(() => root.classList.remove('is-chomp'), 220);
    if (!reduced) burst(e.clientX, e.clientY);
  });
  window.addEventListener('pointerup', () => root.classList.remove('is-down'));

  function burst(cx: number, cy: number) {
    const n = 8;
    for (let i = 0; i < n; i++) {
      const p = document.createElement('span');
      p.className = 'rm-spark';
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
      const d = 18 + Math.random() * 16;
      p.style.left = `${cx}px`;
      p.style.top = `${cy}px`;
      p.style.setProperty('--dx', `${Math.round((Math.cos(a) * d) / 3) * 3}px`);
      p.style.setProperty('--dy', `${Math.round((Math.sin(a) * d) / 3) * 3}px`);
      root.appendChild(p);
      p.addEventListener('animationend', () => p.remove());
      setTimeout(() => p.remove(), 1000);
    }
  }

  // Kedipan acak
  const blink = () => {
    root.classList.add('is-blink');
    setTimeout(() => root.classList.remove('is-blink'), 140);
    setTimeout(blink, 2200 + Math.random() * 3500);
  };
  setTimeout(blink, 2500);

  let prev = performance.now();
  const loop = (now: number) => {
    const dt = Math.min(48, now - prev) / 16.67; // 1 = satu frame 60fps
    prev = now;

    aim.style.transform = `translate3d(${x}px, ${y}px, 0)`;

    // Monster mengejar titik bidik dengan pegas teredam (sedikit memantul)
    // Menghadap arah gerak mouse (dengan ambang supaya tidak bolak-balik)
    mouseVx += ((x - lastX) / dt - mouseVx) * 0.25;
    lastX = x;
    if (mouseVx > 1.5) face = 1;
    else if (mouseVx < -1.5) face = -1;

    const tx = x - OFFSET_X * face;
    const ty = y + OFFSET_Y;
    if (reduced) {
      mx = tx; my = ty; vx = vy = 0;
    } else {
      vx = (vx + (tx - mx) * 0.09 * dt) * Math.pow(0.72, dt);
      vy = (vy + (ty - my) * 0.09 * dt) * Math.pow(0.72, dt);
      mx += vx * dt;
      my += vy * dt;
    }

    const speed = Math.hypot(vx, vy);
    const walking = !reduced && speed > 0.6;
    if (walking) {
      walkClock += dt * 16.67;
      if (walkClock > 110) {
        walkClock = 0;
        walkFrame ^= 1;
      }
    } else {
      walkFrame = 0;
    }
    root.dataset.legs = walkFrame ? 'b' : 'a';
    root.classList.toggle('is-walking', walking);

    // Miring sedikit ke arah lari, ditambah lompatan kecil saat berjalan
    const lean = reduced ? 0 : Math.max(-14, Math.min(14, vx * 1.4));
    const hop = walking && walkFrame ? -3 : 0;
    monster.style.transform = `translate3d(${mx.toFixed(1)}px, ${(my + hop).toFixed(1)}px, 0) rotate(${lean.toFixed(1)}deg)`;
    body.style.setProperty('--face', String(face));

    // Pupil melirik ke titik bidik (dibulatkan ke grid pixel monster)
    const ex = (x - mx) * face;
    const ey = y - (my - 3);
    const len = Math.hypot(ex, ey) || 1;
    const px = Math.round((ex / len) * 1.2);
    const py = Math.round((ey / len) * 1.2);
    pupil.setAttribute('x', String(5 + Math.max(-1, Math.min(1, px))));
    pupil.setAttribute('y', String(5 + Math.max(-1, Math.min(1, py))));

    root.classList.toggle('is-idle', now - lastMove > 1500);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
