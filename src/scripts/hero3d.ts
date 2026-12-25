import {
  BufferAttribute, BufferGeometry, CustomBlending, DataTexture, LinearFilter, Matrix3, Matrix4, Mesh,
  OneFactor, OneMinusSrcAlphaFactor, Euler, PerspectiveCamera, PlaneGeometry, Points, RepeatWrapping,
  RGBAFormat, Scene, ShaderMaterial, Vector2, WebGLRenderer,
} from 'three';

/* ---------- Hero: lubang hitam ----------
 * Cahayanya benar-benar dibelokkan per piksel di shader, jadi sisi belakang piringan terlihat
 * melengkung di atas bayangannya. Mode malam bercincin ungu, mode siang bercincin biru;
 * saat tema diganti lubang hitam menciut ke satu titik lalu mekar lagi dengan warna baru.
 * Satuan dunia: tinggi kanvas = 2 (dari -1 sampai 1). Satuan lubang hitam: radius horizon = 1.
 */

const TRANSITION = 1.8; // detik
const REACH = 11; // setengah lebar bidang gambar

const HOLE_VERT = /* glsl */ `
varying vec2 vP;
uniform float uReach;
void main() {
  vP = position.xy * uReach;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const HOLE_FRAG = /* glsl */ `
precision highp float;
varying vec2 vP;
uniform float uReach, uSpin, uHover, uDay, uTime;
uniform mat3 uOrient;
uniform sampler2D uNoise;

const float R_IN = 2.35;
const float R_OUT = 9.4;

float streaks(float ang, float r, float phase) {
  // Sudut berputar lebih cepat di dekat pusat, seperti orbit sungguhan
  float a = (ang + phase * 9.0 * pow(r, -1.5)) / 6.2831853;
  float n = texture2D(uNoise, vec2(a, r * 0.03)).r * 0.45;
  n += texture2D(uNoise, vec2(a * 2.0 + 0.3, r * 0.09)).g * 0.33;
  n += texture2D(uNoise, vec2(a * 3.0, r * 0.23)).b * 0.22;
  return n;
}

vec4 disk(vec3 hit, vec3 dir) {
  float r = length(hit.xz);
  if (r < R_IN || r > R_OUT) return vec4(0.0);
  float ang = atan(hit.z, hit.x);
  // Dua lapis pola bergantian supaya guratannya tidak terpilin tanpa batas
  float c = uSpin / 7.0;
  float f1 = fract(c), f2 = fract(c + 0.5);
  float n = mix(
    streaks(ang, r + floor(c) * 3.7, (f1 - 0.5) * 7.0),
    streaks(ang, r + floor(c + 0.5) * 3.7 + 11.0, (f2 - 0.5) * 7.0),
    abs(f1 * 2.0 - 1.0));
  float x = (r - R_IN) / (R_OUT - R_IN);
  float line = smoothstep(0.36, 0.64, n);
  float dens = mix(line, 1.0, exp(-x * 7.0) * 0.8);
  dens *= smoothstep(0.0, 0.03, x) * pow(1.0 - x, 1.35);

  vec3 hot = mix(vec3(1.0, 0.93, 1.0), vec3(0.62, 0.93, 1.0), uDay);
  vec3 c1 = mix(vec3(1.0, 0.49, 0.89), vec3(0.10, 0.68, 0.93), uDay);
  vec3 c2 = mix(vec3(0.78, 0.14, 0.69), vec3(0.01, 0.47, 0.71), uDay);
  vec3 c3 = mix(vec3(0.38, 0.19, 0.78), vec3(0.03, 0.13, 0.55), uDay);
  float t = x + (0.5 - n) * 0.55;
  vec3 col = mix(hot, c1, smoothstep(-0.05, 0.16, t));
  col = mix(col, c2, smoothstep(0.14, 0.42, t));
  col = mix(col, c3, smoothstep(0.4, 0.8, t));
  // Kilatan biru tipis ala cahaya prisma
  col = mix(col, vec3(0.42, 0.55, 1.0), smoothstep(0.6, 0.72, texture2D(uNoise, vec2(ang / 6.2831853 * 2.0, r * 0.07 + 0.5)).b) * 0.45 * (1.0 - uDay));

  // Sisi yang bergerak ke arah kita lebih terang (efek Doppler)
  vec3 vel = normalize(vec3(hit.z, 0.0, -hit.x));
  float beam = 1.0 + 0.2 * dot(vel, -dir);
  float gain = mix(0.95 + 1.5 * exp(-x * 5.0), 1.0 + 0.12 * exp(-x * 5.0), uDay) * beam * beam * (1.0 + mix(0.6, 0.25, uDay) * uHover);
  return vec4(col * gain, clamp(dens * 1.15, 0.0, 1.0));
}

void main() {
  float b = length(vP);
  float ang = atan(vP.y, vP.x);
  vec3 col = vec3(0.0);
  float alpha = 0.0;

  if (b < 10.0) {
    vec3 pos = vec3(vP, 10.0) * uOrient; // kali transpose = ke ruang piringan
    vec3 dir = vec3(0.0, 0.0, -1.0) * uOrient;
    vec3 h = cross(pos, dir);
    float h2 = dot(h, h);
    for (int i = 0; i < 64; i++) {
      float r2 = dot(pos, pos);
      float r = sqrt(r2);
      if (r < 1.02) { alpha = 1.0; break; }
      if (r > 15.0 || (r > 9.6 && dot(pos, dir) > 0.0)) break;
      float dt = max(0.07, (r - 0.8) * 0.17);
      dir += -1.5 * h2 * pos / (r2 * r2 * r) * dt;
      vec3 next = pos + dir * dt;
      if (pos.y * next.y < 0.0) {
        vec3 hit = mix(pos, next, pos.y / (pos.y - next.y));
        vec4 d = disk(hit, normalize(dir));
        col += (1.0 - alpha) * d.rgb * d.a;
        alpha += (1.0 - alpha) * d.a;
        if (alpha > 0.985) break;
      }
      pos = next;
    }
  }
  float edge = smoothstep(10.0, 8.6, b);
  col *= edge;
  alpha *= edge;

  // Pendar di sekitar cincin: menambah cahaya di latar gelap, mewarnai di latar terang
  float night = 1.0 - uDay;
  float halo = exp(-abs(b - 3.0) * (b < 3.0 ? 3.0 : 0.7)) * 0.34 + exp(-b * 0.32) * 0.34 * smoothstep(2.4, 3.2, b);
  halo *= (1.0 + uHover * 0.9 + 0.12 * sin(uTime * 1.3)) * smoothstep(uReach, uReach * 0.55, b);
  col += vec3(0.62, 0.16, 0.78) * halo * night * (1.0 - alpha);

  float tint = clamp(halo * 1.15, 0.0, 0.85) * uDay * (1.0 - alpha);
  col += vec3(0.16, 0.66, 0.90) * tint;
  alpha += tint;

  gl_FragColor = vec4(min(col, vec3(1.0)), alpha);
}`;

const DUST_VERT = /* glsl */ `
attribute vec4 seed;
uniform float uSpin, uHover, uDay, uTime, uScale, uPx;
uniform vec2 uCenter;
uniform mat3 uOrient;
varying vec3 vColor;
varying float vAlpha;

void main() {
  float turn = 6.2831853;
  // Debu yang mengorbit, sebagian lagi bintang di sekeliling
  float star = step(0.72, seed.x);
  float r = mix(3.4 + 11.0 * pow(seed.y, 1.5), 8.0 + 16.0 * seed.y, star);
  r *= 1.0 - 0.16 * uHover * (1.0 - star);
  float a = seed.z * turn + uSpin * 1.6 * pow(r, -1.5) * mix(1.0, 0.35, star);
  float tall = mix((seed.w - 0.5) * 0.14 * r, (seed.w - 0.5) * 1.7 * r, star);
  vec3 o = uOrient * vec3(cos(a) * r, tall, -sin(a) * r);
  // Yang lewat di belakang ikut terbelokkan mengitari bayangan
  float b = length(o.xy);
  float bend = 0.5 * (b + sqrt(b * b + 4.0 * 1.7 * clamp(-o.z, 0.0, 5.0)));
  o.xy *= bend / max(b, 0.001);
  vec3 pos = vec3(uCenter, 0.0) + o * uScale;

  float twinkle = 0.65 + 0.35 * sin(uTime * (1.0 + seed.y * 2.0) + seed.z * 40.0);
  vec3 dark = mix(vec3(0.62, 0.33, 0.95), vec3(1.0, 0.49, 0.89), seed.w);
  dark = mix(dark, vec3(1.0, 0.95, 1.0), step(0.86, seed.z));
  vec3 ink = mix(vec3(0.01, 0.40, 0.68), vec3(0.03, 0.62, 0.85), seed.w);
  ink = mix(ink, vec3(0.012, 0.016, 0.37), step(0.7, seed.z));
  vColor = mix(dark, ink, uDay);
  vAlpha = mix(0.75 * smoothstep(15.0, 6.0, r), 0.8 * step(0.80, seed.z), star) * twinkle * step(seed.w, 0.6 + 0.4 * star);

  gl_Position = projectionMatrix * viewMatrix * vec4(pos, 1.0);
  float size = 0.8 + 1.5 * seed.x * seed.x + star * seed.w;
  gl_PointSize = max(1.0, size * uPx * 5.0 / gl_Position.w);
}`;

const DUST_FRAG = /* glsl */ `
precision mediump float;
varying vec3 vColor;
varying float vAlpha;
void main() {
  float a = vAlpha * smoothstep(0.5, 0.3, length(gl_PointCoord - 0.5));
  gl_FragColor = vec4(vColor * a, a);
}`;

/** Tekstur derau halus yang bisa diulang tanpa sambungan. */
function noiseTexture() {
  const w = 32, h = 64; // jarang ke arah sudut supaya guratannya memanjang
  const data = new Uint8Array(w * h * 4).map(() => Math.random() * 256);
  const tex = new DataTexture(data, w, h, RGBAFormat);
  tex.wrapS = tex.wrapT = RepeatWrapping;
  tex.minFilter = tex.magFilter = LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

const smooth = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};

export function mountHero3D(host: HTMLElement): boolean {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ alpha: true, antialias: false, powerPreference: 'high-performance' });
  } catch (err) {
    console.error('Efek 3D dilewati:', err);
    return false;
  }
  const mobile = matchMedia('(max-width: 767px)').matches;
  let ratio = Math.min(window.devicePixelRatio, 1.25);
  renderer.setPixelRatio(ratio);
  host.append(renderer.domElement);
  renderer.domElement.style.cssText = 'display:block;width:100%;height:100%';

  const scene = new Scene();
  const camera = new PerspectiveCamera((Math.atan(1 / 5) * 360) / Math.PI, 1, 0.1, 50);
  camera.position.z = 5;

  const shared = {
    uSpin: { value: 0 },
    uHover: { value: 0 },
    uDay: { value: 0 },
    uTime: { value: 0 },
    uOrient: { value: new Matrix3() },
  };
  const blend = {
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
  } as const;

  // Debu dan bintang; posisi dihitung di shader dari angka acak
  const count = mobile ? 20000 : 42000;
  const dustGeo = new BufferGeometry();
  dustGeo.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3));
  dustGeo.setAttribute('seed', new BufferAttribute(new Float32Array(count * 4).map(() => Math.random()), 4));
  const dustMat = new ShaderMaterial({
    ...blend,
    vertexShader: DUST_VERT,
    fragmentShader: DUST_FRAG,
    uniforms: {
      ...shared,
      uScale: { value: 0.1 },
      uPx: { value: ratio },
      uCenter: { value: new Vector2() },
    },
  });
  const dust = new Points(dustGeo, dustMat);
  dust.frustumCulled = false;
  scene.add(dust);

  // Lubang hitam
  const holeMat = new ShaderMaterial({
    ...blend,
    vertexShader: HOLE_VERT,
    fragmentShader: HOLE_FRAG,
    uniforms: { ...shared, uReach: { value: REACH }, uNoise: { value: noiseTexture() } },
  });
  const hole = new Mesh(new PlaneGeometry(2, 2), holeMat);
  hole.renderOrder = 1;
  scene.add(hole);

  // Tata letak: di kanan pada layar lebar, di ruang kosong atas teks pada HP
  const place = { x: 0, y: 0, scale: 0.1 };
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    const aspect = (camera.aspect = w / h);
    camera.updateProjectionMatrix();
    const wide = aspect > 1.15;
    if (wide) {
      Object.assign(place, { x: Math.min(aspect - 0.86, 1), y: -0.03, scale: 0.1 });
      host.style.opacity = '';
      return;
    }
    const text = document.querySelector('[data-hero-text]');
    const top = text ? text.getBoundingClientRect().top - host.getBoundingClientRect().top : h * 0.35;
    const room = top - 56; // di bawah bar atas
    const size = Math.max(room, 220) / (h / 2);
    const middle = 1 - (56 + Math.max(room, 220) / 2) / (h / 2);
    Object.assign(place, { x: 0, y: middle, scale: Math.min(size * 0.1, aspect * 0.135) });
    host.style.opacity = room < 170 ? '0.4' : ''; // layar pendek: redupkan supaya teks terbaca
  };
  resize();
  new ResizeObserver(resize).observe(host);

  // Mouse dalam satuan dunia
  const pointer = new Vector2(9, 9);
  const near = new Vector2(9, 9);
  const tilt = new Vector2();
  window.addEventListener(
    'pointermove',
    (e) => {
      const r = host.getBoundingClientRect();
      pointer.set(((e.clientX - r.left) / r.width * 2 - 1) * camera.aspect, 1 - ((e.clientY - r.top) / r.height) * 2);
      if (near.x > 8) near.copy(pointer);
    },
    { passive: true },
  );
  const leave = () => {
    pointer.set(9, 9);
    near.set(9, 9);
  };
  document.documentElement.addEventListener('pointerleave', leave);
  window.addEventListener('pointerup', (e) => e.pointerType === 'touch' && leave());
  window.addEventListener('pointercancel', leave);

  const isDay = () => (document.documentElement.dataset.theme === 'light' ? 1 : 0);
  let day = isDay(); // 0 = malam, 1 = siang; tema pertama tampil tanpa transisi

  let visible = true;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(host);

  const euler = new Euler();
  const matrix = new Matrix4();
  let hover = 0;
  let last = performance.now();
  let slow = 0, frames = 0;

  renderer.setAnimationLoop(() => {
    const now = performance.now();
    const raw = (now - last) / 1000;
    last = now;
    if (!visible || document.hidden) return;
    const dt = Math.min(raw, 0.05);
    const time = (shared.uTime.value += dt);

    // Turunkan resolusi bila perangkat tidak sanggup menjaga ~45 fps
    if (raw < 0.5) {
      slow += raw;
      if (++frames === 45) {
        if (slow / frames > 0.022 && ratio > 0.6) {
          ratio = Math.max(0.6, ratio * 0.8);
          renderer.setPixelRatio(ratio);
          dustMat.uniforms.uPx.value = ratio;
        }
        slow = frames = 0;
      }
    }

    const goal = isDay();
    day += Math.sign(goal - day) * Math.min(Math.abs(goal - day), dt / TRANSITION);
    shared.uDay.value = smooth((day - 0.35) / 0.3);
    // 0 di kedua ujung, 1 di tengah pergantian: menciut lalu mekar lagi
    const shrink = 1 - smooth(Math.abs(day * 2 - 1));

    const ease = 1 - Math.exp(-dt * 5);
    if (pointer.x < 8) near.lerp(pointer, 1 - Math.exp(-dt * 12));
    let cx = place.x + Math.sin(time * 0.31) * 0.018;
    let cy = place.y + Math.sin(time * 0.47) * 0.022;

    // Kedekatan mouse: piringan berputar lebih cepat, lebih terang, dan condong ke arah mouse
    const dx = near.x - cx, dy = near.y - cy;
    const dist2 = dx * dx + dy * dy;
    const wanted = pointer.x > 8 ? 0 : Math.exp(-dist2 / 0.42);
    hover += (wanted - hover) * ease;
    shared.uHover.value = hover;
    shared.uSpin.value += dt * (1 + hover * 2.6 + Math.sin(day * Math.PI) * 5);
    const active = pointer.x > 8 ? 0 : 1;
    tilt.x += (active * Math.max(-1, Math.min(1, dx)) - tilt.x) * ease;
    tilt.y += (active * Math.max(-1, Math.min(1, dy)) - tilt.y) * ease;
    cx += dx * hover * 0.07;
    cy += dy * hover * 0.07;

    euler.set(
      0.2 + Math.sin(time * 0.23) * 0.045 - tilt.y * 0.28,
      0,
      0.5 + Math.sin(time * 0.17) * 0.05 + tilt.x * 0.16,
      'ZXY',
    );
    shared.uOrient.value.setFromMatrix4(matrix.makeRotationFromEuler(euler));

    const scale = place.scale * Math.pow(0.06, shrink); // eksponensial supaya terasa runtuh
    hole.position.set(cx, cy, 0);
    hole.scale.setScalar(scale * REACH);

    const u = dustMat.uniforms;
    u.uScale.value = scale;
    u.uCenter.value.set(cx, cy);
    renderer.render(scene, camera);
  });
  return true;
}
