import { BufferAttribute, BufferGeometry, Color, Group, IcosahedronGeometry, LineBasicMaterial, LineSegments, PerspectiveCamera, Points, PointsMaterial, Scene, WebGLRenderer, WireframeGeometry } from 'three';

function cssColor(name: string) {
  return new Color(getComputedStyle(document.documentElement).getPropertyValue(name).trim());
}

/** Bola partikel + jaring ikosahedron yang bereaksi ke kursor/sentuhan. */
export function mountHero3D(host: HTMLElement): boolean {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch (err) {
    console.error('WebGL tidak tersedia, efek 3D dilewati:', err);
    return false;
  }
  const mobile = matchMedia('(max-width: 767px)').matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile ? 1.25 : 1.75));
  host.append(renderer.domElement);
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';

  const scene = new Scene();
  const camera = new PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.z = mobile ? 7.5 : 7;

  const group = new Group();
  scene.add(group);

  // Partikel pada permukaan bola (spiral Fibonacci)
  const count = mobile ? 1400 : 2600;
  const base = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const t = i * 2.399963;
    base.set([Math.cos(t) * r * 2, y * 2, Math.sin(t) * r * 2], i * 3);
  }
  const positions = base.slice();
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(positions, 3));
  const dots = new PointsMaterial({ size: mobile ? 0.035 : 0.028, transparent: true, opacity: 0.9 });
  group.add(new Points(geo, dots));

  const wire = new LineBasicMaterial({ transparent: true, opacity: 0.35 });
  const ico = new LineSegments(new WireframeGeometry(new IcosahedronGeometry(1.15, 1)), wire);
  group.add(ico);

  const applyTheme = () => {
    dots.color = cssColor('--ai');
    wire.color = cssColor('--game');
  };
  applyTheme();
  document.addEventListener('themechange', applyTheme);

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  resize();
  new ResizeObserver(resize).observe(host);

  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  window.addEventListener(
    'pointermove',
    (e) => {
      pointer.tx = (e.clientX / innerWidth) * 2 - 1;
      pointer.ty = (e.clientY / innerHeight) * 2 - 1;
    },
    { passive: true },
  );

  // Berhenti menggambar saat hero tidak terlihat atau tab disembunyikan
  let visible = true;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(host);

  const t0 = performance.now();
  renderer.setAnimationLoop(() => {
    if (!visible || document.hidden) return;
    const t = (performance.now() - t0) / 1000;
    pointer.x += (pointer.tx - pointer.x) * 0.05;
    pointer.y += (pointer.ty - pointer.y) * 0.05;

    // Permukaan bola "bernapas" seperti gelombang
    for (let i = 0; i < count; i++) {
      const ix = i * 3;
      const bx = base[ix], by = base[ix + 1], bz = base[ix + 2];
      const k = 1 + 0.08 * Math.sin(t * 1.4 + by * 2.5 + bx * 1.5) + 0.05 * pointer.x * Math.sin(bz * 3 + t);
      positions[ix] = bx * k;
      positions[ix + 1] = by * k;
      positions[ix + 2] = bz * k;
    }
    geo.attributes.position.needsUpdate = true;

    group.rotation.y = t * 0.12 + pointer.x * 0.5;
    group.rotation.x = pointer.y * 0.35;
    ico.rotation.x = t * 0.25;
    ico.rotation.z = t * 0.18;
    renderer.render(scene, camera);
  });
  return true;
}
