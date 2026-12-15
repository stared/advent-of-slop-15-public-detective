import * as T from 'three';
import { faceCanvas } from './surfaces';

// Rasterise the actual layout, including its line breaks. The resting page
// remains HTML so source links, scrolling and screen readers still work.
function capture(article: HTMLElement, face: string) {
  const width = article.offsetWidth,
    height = article.offsetHeight;
  const canvas = document.createElement('canvas');
  canvas.width = width * 2;
  canvas.height = height * 2;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);
  ctx.fillStyle = article.classList.contains('research') ? '#e9e3d6' : '#f4ecda';
  ctx.fillRect(0, 0, width, height);
  if (article.querySelector('img,.print')) {
    ctx.drawImage(faceCanvas(face), 0, 0, width, height);
  } else {
    const elements = [article, ...article.querySelectorAll<HTMLElement>('aside,p,a,i')];
    const transforms = elements.map((el) => getComputedStyle(el).transform);
    elements.forEach((el) => (el.style.transform = 'none'));
    const page = article.getBoundingClientRect();
    for (const [i, el] of elements.entries()) {
      if (!i) continue;
      const rect = el.getBoundingClientRect(),
        style = getComputedStyle(el);
      const text = el.firstChild;
      if (!text || text.nodeType !== Node.TEXT_NODE) continue;
      ctx.save();
      const cx = rect.left - page.left + rect.width / 2,
        cy = rect.top - page.top + rect.height / 2;
      ctx.translate(cx, cy);
      if (transforms[i] !== 'none') ctx.transform(...matrix2d(transforms[i]!));
      ctx.translate(-cx, -cy);
      ctx.font = [style.fontStyle, style.fontWeight, style.fontSize, style.fontFamily].join(' ');
      ctx.fillStyle = style.color;
      ctx.textBaseline = 'middle';
      const range = document.createRange();
      for (const token of text.textContent!.matchAll(/\S+/g)) {
        range.setStart(text, token.index);
        range.setEnd(text, token.index + token[0].length);
        const box = range.getBoundingClientRect();
        ctx.fillText(token[0], box.left - page.left, box.top - page.top + box.height / 2);
      }
      ctx.restore();
    }
    elements.forEach((el) => el.style.removeProperty('transform'));
  }
  if (face === 'calendar') {
    ctx.fillStyle = '#322e23';
    for (let i = 0; i < 24; i++) ctx.fillRect(width * (0.056 + i * 0.038), 0, width * 0.006, height * 0.024);
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
function matrix2d(transform: string): [number, number, number, number, number, number] {
  const { a, b, c, d, e, f } = new DOMMatrix(transform);
  return [a, b, c, d, e, f];
}

let renderer: T.WebGLRenderer | undefined;
export function turnSheet(
  hand: HTMLElement,
  article: HTMLElement,
  direction: number,
  face: string,
  reveal: () => void,
) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    reveal();
    return;
  }
  const width = article.offsetWidth,
    height = article.offsetHeight;
  const rest = new DOMMatrix(getComputedStyle(article).transform);
  const roll = Math.atan2(rest.b, rest.a);
  const front = capture(article, face);
  reveal();
  const back = capture(article, face),
    endHeight = article.offsetHeight;
  back.repeat.x = -1;
  back.offset.x = 1;
  const gl = (renderer ??= new T.WebGLRenderer({ alpha: true, antialias: true }));
  const layer = gl.domElement;
  layer.className = 'turning';
  const w = width + height * 0.55,
    h = Math.max(height, endHeight) + width * 0.6;
  gl.setPixelRatio(Math.min(2, devicePixelRatio));
  gl.setSize(w, h);
  const scene = new T.Scene();
  const distance = 2.6 * Math.max(width, height);
  const camera = new T.PerspectiveCamera(
    (2 * Math.atan(h / (2 * distance)) * 180) / Math.PI,
    w / h,
    1,
    4 * distance,
  );
  camera.position.z = distance;
  // Both materials share one continuous surface. A back-facing triangle
  // displays the reverse texture at exactly the same depth as its front.
  const surface = new T.PlaneGeometry(width, height, 64, 1);
  surface.setAttribute(
    'color',
    new T.BufferAttribute(new Float32Array(surface.attributes.position!.count * 3), 3),
  );
  const materials = [front, back].map(
    (map, i) => new T.MeshBasicMaterial({ map, side: i ? T.BackSide : T.FrontSide, vertexColors: true }),
  );
  const sheet = new T.Group();
  for (const mat of materials) sheet.add(new T.Mesh(surface, mat));
  scene.add(sheet);
  hand.append(layer);
  hand.classList.add('in-motion');
  let frame = 0,
    done = false;
  const start = performance.now();
  function draw(time: number) {
    const t = T.MathUtils.clamp((time - start) / 570, 0, 1);
    const progress = t * t * (3 - 2 * t);
    const lift = Math.sin(progress * Math.PI);
    const bend = Math.max(0.00001, lift * (article.dataset.paper === 'photo' ? 0.46 : 0.78));
    const yaw = direction * progress * Math.PI;
    const { position, uv, color } = surface.attributes;
    for (let i = 0; i < position!.count; i++) {
      const a = (uv!.getX(i) - 0.5) * 2 * bend;
      const radius = width / (2 * bend);
      position!.setXYZ(
        i,
        radius * Math.sin(a),
        (uv!.getY(i) - 0.5) * T.MathUtils.lerp(height, endHeight, progress),
        radius * (Math.cos(a) - 1),
      );
      const shade = 1 - lift * (0.08 + 0.48 * (1 - Math.abs(Math.cos(yaw + a))));
      color!.setXYZ(i, shade, shade, shade);
    }
    position!.needsUpdate = color!.needsUpdate = true;
    sheet.rotation.set(lift * 0.23, yaw, -roll - direction * lift * 0.17, 'ZXY');
    sheet.scale.setScalar(1 - 0.15 * lift);
    gl.render(scene, camera);
    if (t < 1 && hand.closest('dialog[open]')) frame = requestAnimationFrame(draw);
    else finish();
  }
  function finish() {
    if (done) return;
    done = true;
    cancelAnimationFrame(frame);
    hand.classList.remove('in-motion');
    layer.remove();
    surface.dispose();
    front.dispose();
    back.dispose();
    materials.forEach((m) => m.dispose());
  }
  draw(start);
  return finish;
}
