import * as T from 'three';
import type { Controls } from './game';
import { voices, letters } from './inquiry';

// A second sheet on the calendar binding, folded back until the two lists
// have been recovered. Its ink persists if the player leaves halfway through.
export function makeRegister(state: Controls) {
  const page = document.createElement('canvas');
  page.width = 640;
  page.height = 928;
  const c = page.getContext('2d')!;
  const ink = new T.CanvasTexture(page);
  ink.colorSpace = T.SRGBColorSpace;
  ink.anisotropy = 4;
  const geo = new T.PlaneGeometry(0.356, 0.51, 12, 24).translate(0, -0.255, 0);
  const position = geo.attributes.position!;
  for (let i = 0; i < position.count; i++) {
    const u = geo.attributes.uv!.getX(i),
      v = geo.attributes.uv!.getY(i);
    position.setZ(
      i,
      0.014 * (1 - v) ** 3 + 0.009 * Math.sin(u * 6 + v * 5) * v * (1 - v) + 0.027 * (u * (1 - v)) ** 6,
    );
  }
  geo.computeVertexNormals();
  const mat = new T.MeshLambertMaterial({ map: ink });
  const sheet = new T.Mesh(geo, mat);
  sheet.name = 'paper0';
  sheet.position.set(0.09, 1.804, 0.101);
  sheet.rotation.z = -0.023;
  sheet.visible = false;
  sheet.receiveShadow = true;
  let age = 0;
  let last = '';
  function draw() {
    c.fillStyle = '#efe6c7';
    c.fillRect(0, 0, page.width, page.height);
    c.fillStyle = '#272e35';
    c.font = '600 64px Oswald';
    c.fillText('4B   /   Returns', 49, 109);
    c.font = '600 37px Oswald';
    c.fillText('Voice', 52, 191);
    c.fillText('Letters', 338, 191);
    c.fillStyle = '#37433788';
    for (let i = 0; i <= 7; i++) c.fillRect(48, 212 + i * 73, 550, 2);
    c.fillRect(310, 142, 2, 580);
    c.font = '600 44px Caveat';
    for (const [col, roster] of [voices, letters].entries()) {
      roster.forEach(([id, name], i) => {
        c.fillStyle = '#293859';
        c.fillText(id + '   ' + name, 52 + col * 281, 265 + i * 73, 244);
        if (col && state.crossed.has(id)) {
          c.strokeStyle = '#961812';
          c.lineWidth = 6;
          c.beginPath();
          c.moveTo(326, 257 + i * 73);
          c.lineTo(568, 242 + i * 73);
          c.stroke();
        }
      });
    }
    c.fillStyle = '#9c2118';
    c.font = '600 61px Caveat';
    c.fillText(state.signed ? '9   /   Marking unit 06' : 'Count each pupil once.', 63, 838, 505);
    ink.needsUpdate = true;
  }
  function update(dt: number, lamps: number, reduced: boolean) {
    if (!state.backup || !state.letters) return;
    const marks = [...state.crossed].join(',') + state.signed;
    if (last !== marks) {
      draw();
      last = marks;
    }
    sheet.visible = true;
    age += dt;
    // The pinned top edge stays put as the paper settles.
    sheet.rotation.x = reduced ? 0 : -0.78 * Math.cos(age * 7.8) * Math.exp(-age * 4.6);
    mat.color.setRGB(0.22 + lamps * 0.94, 0.29 + lamps * 0.62, 0.4 + lamps * 0.38);
  }
  return { sheet, update };
}
