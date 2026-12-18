/**
 * Bug Catcher: tangkap data (bulat), hindari bug (berduri).
 * Kontrol: geser jari/mouse di area game, atau panah kiri/kanan / A-D. Spasi = jeda.
 */
type Kind = 'data' | 'bug' | 'boost';
interface Drop { x: number; y: number; r: number; vy: number; kind: Kind; spin: number }
interface Spark { x: number; y: number; vx: number; vy: number; life: number; color: string }

export function mountGame(root: HTMLElement) {
  const canvas = root.querySelector<HTMLCanvasElement>('canvas')!;
  const ctx = canvas.getContext('2d')!;
  const overlay = root.querySelector<HTMLElement>('[data-game-overlay]')!;
  const overlayTitle = root.querySelector<HTMLElement>('[data-game-title]')!;
  const overlayText = root.querySelector<HTMLElement>('[data-game-text]')!;
  const startBtn = root.querySelector<HTMLButtonElement>('[data-game-start]')!;
  const pauseBtn = root.querySelector<HTMLButtonElement>('[data-game-pause]')!;
  const scoreEl = root.querySelector<HTMLElement>('[data-game-score]')!;
  const bestEl = root.querySelector<HTMLElement>('[data-game-best]')!;
  const livesEl = root.querySelector<HTMLElement>('[data-game-lives]')!;

  let W = 0, H = 0, dpr = 1;
  let colors = { ai: '#3d8bff', game: '#ffffff', web: '#7fd0ff', text: '#e9ebf3', muted: '#8d92a8' };
  const readColors = () => {
    const cs = getComputedStyle(document.documentElement);
    const v = (n: string) => cs.getPropertyValue(n).trim();
    colors = { ai: v('--ai'), game: v('--game'), web: v('--web'), text: v('--text'), muted: v('--muted') };
  };
  readColors();
  document.addEventListener('themechange', readColors);

  const player = { x: 0, w: 70, h: 14, target: 0 };
  let drops: Drop[] = [];
  let sparks: Spark[] = [];
  let state: 'idle' | 'playing' | 'paused' | 'over' = 'idle';
  let score = 0, lives = 3, spawnTimer = 0, elapsed = 0, slow = 0, shake = 0;
  let best = Number(localStorage.getItem('bugcatcher-best') || 0);
  bestEl.textContent = String(best);
  const keys = new Set<string>();

  const resize = () => {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width;
    H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    player.w = Math.max(56, Math.min(96, W * 0.16));
    if (!player.x) player.x = player.target = W / 2;
    if (state !== 'playing') draw();
  };
  new ResizeObserver(resize).observe(canvas);

  const hud = () => {
    scoreEl.textContent = String(score);
    livesEl.textContent = '♥'.repeat(lives) + '♡'.repeat(Math.max(0, 3 - lives));
  };

  const showOverlay = (title: string, text: string, btn: string) => {
    overlayTitle.textContent = title;
    overlayText.textContent = text;
    startBtn.textContent = btn;
    overlay.hidden = false;
  };

  const start = () => {
    drops = [];
    sparks = [];
    score = 0;
    lives = 3;
    elapsed = 0;
    spawnTimer = 0;
    slow = 0;
    state = 'playing';
    overlay.hidden = true;
    pauseBtn.disabled = false;
    hud();
    last = performance.now();
    canvas.focus({ preventScroll: true });
  };

  const togglePause = () => {
    if (state === 'playing') {
      state = 'paused';
      showOverlay('Jeda', 'Tekan lanjut atau spasi untuk bermain lagi.', 'Lanjut');
    } else if (state === 'paused') {
      state = 'playing';
      overlay.hidden = true;
      last = performance.now();
    }
  };

  const gameOver = () => {
    state = 'over';
    pauseBtn.disabled = true;
    if (score > best) {
      best = score;
      localStorage.setItem('bugcatcher-best', String(best));
      bestEl.textContent = String(best);
      showOverlay('Rekor baru! 🎉', `Skor kamu ${score}. Bisa lebih tinggi lagi?`, 'Main lagi');
    } else {
      showOverlay('Game over', `Skor kamu ${score}. Rekor: ${best}.`, 'Main lagi');
    }
  };

  const burst = (x: number, y: number, color: string, n = 14) => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 60 + Math.random() * 180;
      sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, color });
    }
  };

  const spawn = () => {
    const level = 1 + elapsed / 25;
    const roll = Math.random();
    const kind: Kind = roll < 0.06 ? 'boost' : roll < 0.06 + Math.min(0.45, 0.22 + elapsed / 200) ? 'bug' : 'data';
    const r = kind === 'bug' ? 12 : 9;
    drops.push({
      x: r + Math.random() * (W - r * 2),
      y: -r,
      r,
      vy: (90 + Math.random() * 60) * level,
      kind,
      spin: Math.random() * Math.PI,
    });
  };

  const update = (dt: number) => {
    elapsed += dt;
    if (slow > 0) slow -= dt;
    const speed = slow > 0 ? 0.45 : 1;
    const dir = (keys.has('ArrowRight') || keys.has('d') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('a') ? 1 : 0);
    if (dir) player.target += dir * 520 * dt;
    player.target = Math.max(player.w / 2, Math.min(W - player.w / 2, player.target));
    player.x += (player.target - player.x) * Math.min(1, dt * 18);

    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawn();
      spawnTimer = Math.max(0.28, 0.9 - elapsed / 60);
    }

    const py = H - 28;
    for (const d of drops) {
      d.y += d.vy * dt * speed;
      d.spin += dt * 3;
      const hit = d.y + d.r >= py && d.y - d.r <= py + player.h && Math.abs(d.x - player.x) <= player.w / 2 + d.r;
      if (hit) {
        d.y = H * 3;
        if (d.kind === 'data') { score += 1; burst(d.x, py, colors.ai); }
        else if (d.kind === 'boost') { score += 5; slow = 4; burst(d.x, py, colors.web, 24); }
        else { lives -= 1; shake = 0.3; burst(d.x, py, colors.game, 22); navigator.vibrate?.(60); }
        hud();
      }
    }
    drops = drops.filter((d) => d.y - d.r < H + 10);

    for (const s of sparks) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 300 * dt;
      s.life -= dt * 1.8;
    }
    sparks = sparks.filter((s) => s.life > 0);
    if (shake > 0) shake -= dt;
    if (lives <= 0) gameOver();
  };

  const drawBug = (d: Drop) => {
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.rotate(d.spin);
    ctx.fillStyle = colors.game;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const rr = i % 2 ? d.r * 0.55 : d.r;
      const a = (i / 16) * Math.PI * 2;
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  const draw = () => {
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);

    // garis latar
    ctx.strokeStyle = colors.muted;
    ctx.globalAlpha = 0.12;
    for (let x = 0; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    ctx.globalAlpha = 1;

    for (const d of drops) {
      if (d.kind === 'bug') drawBug(d);
      else {
        const c = d.kind === 'boost' ? colors.web : colors.ai;
        ctx.fillStyle = c;
        ctx.shadowColor = c;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        if (d.kind === 'boost') {
          ctx.save();
          ctx.translate(d.x, d.y);
          ctx.rotate(d.spin);
          ctx.rect(-d.r, -d.r, d.r * 2, d.r * 2);
          ctx.fill();
          ctx.restore();
        } else {
          ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.shadowBlur = 0;
      }
    }

    for (const s of sparks) {
      ctx.globalAlpha = Math.max(0, s.life);
      ctx.fillStyle = s.color;
      ctx.fillRect(s.x - 2, s.y - 2, 4, 4);
    }
    ctx.globalAlpha = 1;

    // pemain
    const py = H - 28;
    ctx.fillStyle = slow > 0 ? colors.web : colors.text;
    ctx.shadowColor = colors.ai;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.roundRect(player.x - player.w / 2, py, player.w, player.h, 7);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.restore();
  };

  let last = performance.now();
  let visible = false;
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (!visible && state === 'playing') togglePause();
  }).observe(root);

  const loop = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (state === 'playing' && visible && !document.hidden) {
      update(dt);
      draw();
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  // Kontrol sentuh / mouse
  const moveTo = (clientX: number) => {
    const r = canvas.getBoundingClientRect();
    player.target = clientX - r.left;
  };
  canvas.addEventListener('pointermove', (e) => moveTo(e.clientX));
  canvas.addEventListener('pointerdown', (e) => {
    moveTo(e.clientX);
    canvas.setPointerCapture(e.pointerId);
  });

  // Keyboard hanya saat area game sedang fokus, supaya tidak mengganggu scroll halaman
  canvas.addEventListener('keydown', (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (['ArrowLeft', 'ArrowRight', 'a', 'd'].includes(k)) { keys.add(k); e.preventDefault(); }
    if (k === ' ') {
      e.preventDefault();
      if (state === 'playing' || state === 'paused') togglePause();
      else start();
    }
  });
  canvas.addEventListener('keyup', (e) => keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key));
  canvas.addEventListener('blur', () => keys.clear());

  startBtn.addEventListener('click', () => (state === 'paused' ? togglePause() : start()));
  pauseBtn.addEventListener('click', togglePause);
  hud();
}
