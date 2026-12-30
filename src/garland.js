// The hero: a jaimala (flower garland) in 3D, with the studio's photographs strung on it.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Fog, Group, Mesh, InstancedMesh, Object3D, Color,
  PlaneGeometry, MeshBasicMaterial, MeshStandardMaterial, HemisphereLight, DirectionalLight,
  Texture, SRGBColorSpace, FrontSide, BackSide, DoubleSide, Vector3, BufferAttribute, MathUtils,
  SphereGeometry, PMREMGenerator, Points, PointsMaterial, BufferGeometry, AdditiveBlending,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const R = 5, PW = 1.72, PH = 2.58, TOP = 1.35;
const FLOWER_COLOURS = ['#fbf3ea', '#f3dfd2', '#fbf3ea', '#dcb98c', '#fbf3ea', '#8f1a30'];

function petalGeometry(w, h, seg = 2) {
  const g = new PlaneGeometry(w, h, seg, seg);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / h + 0.5;                       // 0 at the base, 1 at the tip
    const width = 0.35 + 1.0 * Math.sin(Math.min(1, t * 0.95 + 0.05) * Math.PI * 0.72);
    const x = p.getX(i) * width;
    p.setXYZ(i, x, t * h, 0.22 * h * t * t - (x * x) / w * 0.5);
  }
  g.computeVertexNormals();
  return g;
}

function flowerGeometry() {
  const parts = [];
  const rings = [[5, 0.30, 0.25], [8, 0.52, 0.62], [11, 0.76, 1.02], [13, 0.95, 1.42]];
  for (const [n, len, tilt] of rings) {
    for (let i = 0; i < n; i++) {
      const g = petalGeometry(0.4, len);
      g.rotateX(tilt);                                   // open outwards from the centre
      g.rotateZ(((i + tilt) / n) * Math.PI * 2);
      const shade = 0.62 + 0.38 * (tilt / 1.42);
      const c = new Float32Array(g.attributes.position.count * 3).fill(shade);
      g.setAttribute('color', new BufferAttribute(c, 3));
      parts.push(g);
    }
  }
  const m = mergeGeometries(parts);
  // Point the normals outwards from the middle, so the flower is lit like a soft pompom.
  const p = m.attributes.position, n = m.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i) + 0.35, l = Math.hypot(x, y, z) || 1;
    n.setXYZ(i, x / l, y / l, z / l);
  }
  return m;
}

function photoGeometry(flip) {
  const g = new PlaneGeometry(PW, PH, 14, 1);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i) / R;
    p.setXYZ(i, Math.sin(a) * R, p.getY(i) - PH / 2, Math.cos(a) * R - R);
    if (flip) uv.setX(i, 1 - uv.getX(i));                // so the inside of the ring is not mirrored
  }
  return g;
}

// A slim gold frame around each photograph.
function frameGeometry(b = 0.045) {
  const strips = [[PW + b * 2, b, 0, PH / 2 + b / 2], [PW + b * 2, b, 0, -PH / 2 - b / 2], [b, PH, PW / 2 + b / 2, 0], [b, PH, -PW / 2 - b / 2, 0]];
  return mergeGeometries(strips.map(([w, h, x, y]) => {
    const g = new PlaneGeometry(w, h, 14, 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = (p.getX(i) + x) / R;
      p.setXYZ(i, Math.sin(a) * R, p.getY(i) + y - PH / 2, Math.cos(a) * R - R);
    }
    g.computeVertexNormals();
    return g;
  }));
}

const smooth = (t) => { t = MathUtils.clamp(t, 0, 1); return t * t * (3 - 2 * t); };

export function createGarland(canvas, { sources, reduced, ground, lite = false, onReady = () => {}, free = () => 0.7, head = () => 78 }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  const scene = new Scene();
  scene.fog = new Fog(new Color(ground), 11, 28);
  const camera = new PerspectiveCamera(38, 1, 0.1, 60);
  scene.add(new HemisphereLight('#fff4ea', '#7a5553', 2.5));
  const sun = new DirectionalLight('#fff0d0', 2.6);
  sun.position.set(4, 8, 7);
  scene.add(sun);

  // Real reflections on the gold cost a lot at start-up, so phones get a simpler gold.
  let gold;
  if (lite) gold = new MeshStandardMaterial({ color: '#c9a25e', metalness: 0.15, roughness: 0.42, side: DoubleSide });
  else {
    const pmrem = new PMREMGenerator(renderer);
    gold = new MeshStandardMaterial({ color: '#d9b778', metalness: 1, roughness: 0.24, envMap: pmrem.fromScene(new RoomEnvironment(), 0.03).texture, envMapIntensity: 1.25, side: DoubleSide });
    pmrem.dispose();
  }

  const tilt = new Group(), ring = new Group();
  tilt.add(ring);
  scene.add(tilt);

  // Photographs, both faces printed.
  const N = sources.length;
  let waiting = N;
  const outside = photoGeometry(false), inside = photoGeometry(true), frame3d = frameGeometry();
  const photos = sources.map((src, i) => {
    const holder = new Group(), pivot = new Group();
    const angle = (i / N) * Math.PI * 2;
    holder.rotation.y = angle;
    pivot.position.set(0, TOP, R);
    holder.add(pivot);
    const tex = new Texture();
    tex.colorSpace = SRGBColorSpace;
    tex.anisotropy = 4;
    const front = new MeshBasicMaterial({ map: tex, side: FrontSide, toneMapped: false });
    const back = new MeshBasicMaterial({ map: tex, side: BackSide, toneMapped: false });
    pivot.add(new Mesh(outside, front), new Mesh(inside, back), new Mesh(frame3d, gold));
    pivot.visible = false;
    const img = new Image();
    const got = () => { if (--waiting === 0) ready(); };
    img.onload = () => { tex.image = img; tex.needsUpdate = true; renderer.initTexture(tex); pivot.visible = true; got(); };
    img.onerror = got;
    img.src = src;
    ring.add(holder);
    return pivot;
  });

  // The string of flowers: it sags between photographs, with short strands hanging down.
  const spots = [], beads = [];
  const PER = 15;
  for (let i = 0; i < N; i++) {
    for (let k = 0; k < PER; k++) {
      const f = k / PER, a = ((i + f) / N) * Math.PI * 2;
      const pin = Math.min(f, 1 - f) < 0.05;
      spots.push({ a, y: TOP + 0.16 - 0.34 * Math.sin(Math.PI * f), s: pin ? 0.27 : 0.165 + 0.03 * Math.sin(k * 2.4), c: pin ? 5 : k % 5 });
    }
    const drop = i % 2 ? 9 : 6;
    for (let k = 1; k <= drop; k++) {
      const a = ((i + 0.5) / N) * Math.PI * 2, y = TOP - 0.18 - k * 0.235;
      if (k === drop) spots.push({ a, y, s: 0.2, c: 5 });
      else if (k % 3 === 0) spots.push({ a, y, s: 0.12, c: 4 });
      else beads.push({ a, y });
    }
  }
  const flowers = new InstancedMesh(flowerGeometry(), new MeshStandardMaterial({ vertexColors: true, side: FrontSide, roughness: 0.75 }), spots.length);
  const o = new Object3D(), col = new Color();
  spots.forEach((s, i) => {
    o.position.set(Math.sin(s.a) * R, s.y, Math.cos(s.a) * R);
    o.rotation.set((i * 1.7) % 1 - 0.5, s.a + (((i * 2.3) % 1) - 0.5), (i * 2.1) % 6);
    o.scale.setScalar(s.s);
    o.updateMatrix();
    flowers.setMatrixAt(i, o.matrix);
    flowers.setColorAt(i, col.set(FLOWER_COLOURS[s.c]));
  });
  flowers.frustumCulled = false;
  ring.add(flowers);

  const pearls = new InstancedMesh(new SphereGeometry(0.055, 14, 10), gold, beads.length);
  o.rotation.set(0, 0, 0); o.scale.setScalar(1);
  beads.forEach((b, i) => { o.position.set(Math.sin(b.a) * R, b.y, Math.cos(b.a) * R); o.updateMatrix(); pearls.setMatrixAt(i, o.matrix); });
  pearls.frustumCulled = false;
  ring.add(pearls);

  // Gold dust, drifting slowly.
  const dust = new BufferGeometry();
  dust.setAttribute('position', new BufferAttribute(new Float32Array(Array.from({ length: 220 }, () => [(Math.random() - 0.5) * 18, (Math.random() - 0.5) * 11, (Math.random() - 0.5) * 14]).flat()), 3));
  const motes = new Points(dust, new PointsMaterial({ color: '#e2cba1', size: 0.028, transparent: true, opacity: 0.55, blending: AdditiveBlending, depthWrite: false }));
  scene.add(motes);

  // Loose petals in the air.
  const LOOSE = reduced ? 0 : lite ? 30 : 54;
  const petals = new InstancedMesh(petalGeometry(0.15, 0.2, 6), new MeshStandardMaterial({ side: DoubleSide, roughness: 0.8 }), Math.max(1, LOOSE));
  petals.count = LOOSE;
  petals.frustumCulled = false;
  const air = Array.from({ length: LOOSE }, (_, i) => {
    petals.setColorAt(i, col.set(FLOWER_COLOURS[i % 6]));
    return { x: (Math.random() - 0.5) * 16, y: Math.random() * 11 - 5, z: (Math.random() - 0.5) * 13, v: 0.16 + Math.random() * 0.26, r: Math.random() * 6, w: 0.35 + Math.random() * 0.8 };
  });
  scene.add(petals);

  let clock = 0, last = 0, raf = 0, running = false, wanted = false, isReady = false;
  let spin = 0, speed = reduced ? 0 : 0.075, drag = 0, progress = 0, eased = 0;
  let px = 0, py = 0, cx = 0, cy = 0, w = 1, h = 1;

  // Slower phones get a lighter picture instead of a slower one.
  let quality = 1, slow = 0, frames = 0;
  function pace(ms) {
    if (clock < 2 || ms > 250) return;
    slow += ms; frames++;
    if (frames < 50) return;
    if (slow / frames > 23 && quality > 0.5) {
      quality *= 0.78;
      if (quality < 0.7) { petals.count = LOOSE >> 1; motes.visible = false; }
      resize();
    }
    slow = 0; frames = 0;
  }

  function resize() {
    w = canvas.clientWidth || 1; h = canvas.clientHeight || 1;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, w < 800 ? 1.5 : 1.75) * quality);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    fit();
    place();
  }

  // Step back until the whole ring fits between the header and the headline, then centre it there.
  let far = 13, lift = 0.2;
  const v = new Vector3(), X = new Vector3(1, 0, 0);
  const at = (y, z) => (1 - v.set(0, y, z).applyAxisAngle(X, 0.1).project(camera).y) / 2;
  function fit() {
    const from = head() / h, to = free() - 0.025;
    camera.clearViewOffset();
    for (far = camera.aspect < 0.9 ? 14 : 12.4; far < 30; far += 0.3) {
      camera.position.set(0, 1.5, far);
      camera.lookAt(0, 0.1, 0);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      const top = Math.min(at(TOP + 0.4, R), at(TOP + 0.4, -R)), bottom = at(TOP - PH - 0.1, R);
      lift = (top + bottom) / 2 - (from + to) / 2;
      if (bottom - top <= to - from) break;
    }
  }

  function place() {
    const narrow = camera.aspect < 0.9;
    const t = smooth(eased);
    // Over the front of the ring, then down into the middle of it.
    camera.position.set(cx * 0.9 * (1 - t), 1.5 + Math.sin(t * Math.PI) * 3.1 - t * 1.35 + cy * 0.5, MathUtils.lerp(far, 0.6, t));
    camera.lookAt(0, MathUtils.lerp(0.1, 0.05, t), MathUtils.lerp(0, -5, t));
    camera.setViewOffset(w, h, 0, h * MathUtils.lerp(lift, narrow ? 0.03 : 0.1, t), w, h);
    camera.updateProjectionMatrix();
    scene.fog.near = MathUtils.lerp(far - 1.6, 11, t); scene.fog.far = scene.fog.near + 17;
  }

  function frame(now) {
    pace(now - last);
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now; clock += dt;
    eased += (progress - eased) * (reduced ? 1 : Math.min(1, dt * 5));
    cx += (px - cx) * Math.min(1, dt * 3);
    cy += (py - cy) * Math.min(1, dt * 3);
    drag *= Math.pow(0.12, dt);
    const wake = smooth(clock / 2.5);                      // it starts as a still picture, then begins to turn
    spin += (speed * wake + drag) * dt;
    ring.rotation.y = spin + eased * 1.5;
    tilt.rotation.x = 0.1 * (1 - eased);
    tilt.rotation.z = -0.045 * (1 - eased);

    photos.forEach((p, i) => {
      if (!p.visible) return;
      p.rotation.x = reduced ? 0 : wake * Math.sin(clock * 0.9 + i * 1.3) * 0.025;
      p.rotation.z = MathUtils.clamp(-drag * 0.12, -0.3, 0.3);
    });
    for (let i = 0; i < LOOSE; i++) {
      const a = air[i];
      a.y -= a.v * dt;
      if (a.y < -5.5) a.y = 6;
      o.position.set(a.x + Math.sin(clock * a.w + a.r) * 0.4, a.y, a.z);
      o.rotation.set(clock * a.w + a.r, a.r, clock * a.w * 0.7);
      // Fade out petals that drift right up to the lens.
      o.scale.setScalar(wake * MathUtils.clamp((o.position.distanceTo(camera.position) - 3) / 2, 0, 1) * MathUtils.lerp(MathUtils.clamp((a.y + 1.5) / 1.2, 0, 1), 1, smooth(eased * 2)));
      o.updateMatrix();
      petals.setMatrixAt(i, o.matrix);
    }
    petals.instanceMatrix.needsUpdate = true;
    motes.rotation.y = clock * 0.018; motes.position.y = Math.sin(clock * 0.16) * 0.5;
    place();
    renderer.render(scene, camera);
    if (running) raf = requestAnimationFrame(frame);
  }

  // Drag to spin.
  let held = null;
  canvas.addEventListener('pointerdown', (e) => { held = e.clientX; canvas.setPointerCapture(e.pointerId); canvas.classList.add('is-held'); });
  canvas.addEventListener('pointermove', (e) => {
    if (held === null) return;
    const d = (e.clientX - held) / Math.min(w, 900);
    held = e.clientX;
    spin += d * 2.4;
    drag = MathUtils.clamp(drag + d * 9, -5, 5);
  });
  const drop = () => { held = null; canvas.classList.remove('is-held'); };
  canvas.addEventListener('pointerup', drop);
  canvas.addEventListener('pointercancel', drop);
  if (!reduced) addEventListener('pointermove', (e) => { px = (e.clientX / innerWidth) * 2 - 1; py = 1 - (e.clientY / innerHeight) * 2; }, { passive: true });

  // Android phones: the garland leans as the phone is tilted (iPhones ask permission for this, so they are left alone).
  if (!reduced && matchMedia('(pointer: coarse)').matches && typeof DeviceOrientationEvent !== 'undefined' && !DeviceOrientationEvent.requestPermission) {
    addEventListener('deviceorientation', (e) => { if (e.gamma === null) return; px = MathUtils.clamp(e.gamma / 28, -1, 1); py = MathUtils.clamp((45 - e.beta) / 35, -1, 1); }, { passive: true });
  }

  new ResizeObserver(resize).observe(canvas);
  resize();
  function run(on) {
    wanted = on;
    if (!isReady) return;
    if (on === running) return;
    running = on;
    cancelAnimationFrame(raf);
    if (on) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }
  // Nothing is drawn until every photograph and shader is ready, so the first turn is smooth.
  async function ready() {
    try { await renderer.compileAsync(scene, camera); } catch { /* compiles on first draw instead */ }
    place();
    renderer.render(scene, camera);
    isReady = true;
    onReady();
    run(wanted);
  }
  return {
    setProgress(p) { progress = p; },
    refit: resize,
    run,
  };
}
