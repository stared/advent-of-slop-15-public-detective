import * as T from 'three';
import { sound } from './sound';

const items = {
  bottle: { label: 'Cisowianka · 1.5 L', center: [-1.505, 0.947, 0.158], pitch: 0, yaw: 0, distance: 0.72 },
  gamepad: { label: 'Spare controller', center: [1.846, 1.46, 0.32], pitch: 0.2, yaw: 0, distance: 0.32 },
  drive: { label: 'Backup drive', center: [-1.94, 0.936, 3.266], pitch: 1.04, yaw: -0.12, distance: 0.295 },
  adapter: { label: 'Laptop charger', center: [0.788, 0.618, 0.551], pitch: 0.76, yaw: -0.31, distance: 0.2 },
} as const;
type Item = keyof typeof items;
type Parts = T.Mesh<T.BufferGeometry, T.MeshLambertMaterial>[];

// Keep the room geometry and UVs, replacing its baked shadows with inspection lighting.
export function objects(targets: Record<string, Parts>) {
  const panel = document.createElement('dialog');
  panel.className = 'inspection controller';
  panel.innerHTML = `<button class="dismiss" aria-label="Put down" title="Put down (Esc)">×</button>
 <nav class="commands"><button class="turn">Turn over</button><button class="take">Take</button></nav>`;
  document.body.append(panel);
  const take = panel.querySelector<HTMLButtonElement>('.take')!;
  const scene = new T.Scene(),
    group = new T.Group();
  const key = new T.DirectionalLight(0xffe6bd, 3);
  key.position.set(-1, 2, 2);
  scene.add(group, key, new T.HemisphereLight(0xfffaff, 0x596378, 1.35));
  const camera = new T.PerspectiveCamera(33, 1.6, 0.01, 2);
  const models = new Map<Item, T.Group>();
  let renderer: T.WebGLRenderer | undefined,
    angle = 0,
    target = 0,
    previous = 0,
    tilt = 0,
    accept: (() => void) | undefined;
  function paint(now: number) {
    const dt = Math.min(0.06, (now - previous) / 1000);
    previous = now;
    angle = T.MathUtils.damp(angle, target, 10, dt);
    group.rotation.set(tilt, angle - 0.24, -0.08);
    renderer!.render(scene, camera);
    if (Math.abs(angle - target) < 0.001) renderer!.setAnimationLoop(null);
  }
  function turn() {
    sound?.click();
    target += Math.PI;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) angle = target;
    renderer!.setAnimationLoop(paint);
  }
  function collect() {
    if (!accept) return;
    const commit = accept;
    accept = undefined;
    panel.close();
    commit();
  }
  panel.querySelector<HTMLButtonElement>('.turn')!.onclick = turn;
  panel.querySelector<HTMLButtonElement>('.dismiss')!.onclick = () => panel.close();
  take.onclick = collect;
  panel.onclick = (e) => {
    if (e.target === panel) panel.close();
  };
  panel.onkeydown = (e) => {
    if (e.repeat) return;
    if (['r', 'ArrowLeft', 'ArrowRight'].includes(e.key === 'R' ? 'r' : e.key)) turn();
    if (e.key.toLowerCase() === 'e') collect();
  };
  panel.onclose = () => {
    if (panel.open) return;
    renderer?.setAnimationLoop(null);
    accept = undefined;
  };
  function setup() {
    const r = new T.WebGLRenderer({ antialias: true, alpha: true });
    const canvas = r.domElement;
    r.setSize(1280, 800, false);
    panel.prepend(canvas);
    canvas.tabIndex = -1;
    canvas.autofocus = true;
    let x = 0,
      y = 0,
      moved = false;
    canvas.onpointerdown = (e) => {
      x = e.clientX;
      y = e.clientY;
      moved = false;
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove = (e) => {
      if (!canvas.hasPointerCapture(e.pointerId)) return;
      const dx = e.clientX - x,
        dy = e.clientY - y;
      if (!moved && Math.hypot(dx, dy) < 5) return;
      moved = true;
      x = e.clientX;
      y = e.clientY;
      angle = target = target + dx * 0.012;
      tilt += dy * 0.012;
      r.setAnimationLoop(paint);
    };
    canvas.onpointerup = () => {
      if (!moved) turn();
    };
    return r;
  }
  return function inspect(id: Item, onTake?: () => void) {
    renderer ??= setup();
    const item = items[id];
    let model = models.get(id);
    if (!model) {
      model = new T.Group();
      for (const part of targets[id]!) {
        const material = part.material.userData.pet
          ? part.material
          : new T.MeshStandardMaterial({
              vertexColors: true,
              map: part.material.map,
              alphaTest: part.material.alphaTest,
              roughness: 0.56,
            });
        const mesh = new T.Mesh(part.geometry, material);
        mesh.position.fromArray(item.center).negate();
        model.add(mesh);
      }
      model.rotation.set(item.pitch, 0, item.yaw);
      models.set(id, model);
    }
    group.clear();
    group.add(model);
    camera.position.z = item.distance;
    angle = target = tilt = 0;
    accept = onTake;
    take.hidden = !accept;
    panel.setAttribute('aria-label', item.label);
    panel.showModal();
    renderer.setAnimationLoop(paint);
  };
}
