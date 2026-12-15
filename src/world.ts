import { shelfBooks, folders } from './collection.ts';
import * as T from 'three';

export type V = [number, number, number];
export type Part = {
  geo: T.BufferGeometry;
  proxy: T.BufferGeometry;
  finish: string;
  id: string;
};
export function buildRoom() {
  const parts: Part[] = [];
  let id = '',
    seed = 8917;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = (a: string[]) => a[Math.floor(rand() * a.length)]!;
  const add = (geo: T.BufferGeometry, finish: string, proxy = geo) => {
    parts.push({ geo, proxy, finish, id });
    return geo;
  };
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    finish: string,
    yaw = 0,
    tilt = 0,
    roll = 0,
  ) {
    const s = z < 1 && y < 2.1 && y > 0.55 ? 0.018 : 0.055;
    const transform = (g: T.BufferGeometry) => g.rotateZ(roll).rotateX(tilt).rotateY(yaw).translate(x, y, z);
    const soft = finish === 'tweed' || finish === 'leather' || finish === 'cushion';
    const radius = soft
      ? Math.min(0.052, w * 0.26, h * 0.26, d * 0.26)
      : Math.min(0.006, w * 0.14, h * 0.14, d * 0.14);
    const bevel = radius >= 0.0013 && Math.max(w, h, d) < 2.3 && finish !== 'peg';
    const edge = soft ? 3 : 1;
    const steps = (size: number) => Math.ceil(size / s) + (bevel ? edge * 2 : 0);
    const counts = [steps(w), steps(h), steps(d)] as const;
    const g = new T.BoxGeometry(w, h, d, ...counts);
    if (bevel) {
      const half = [w / 2, h / 2, d / 2] as const;
      const pos = g.attributes.position!,
        normal = g.attributes.normal!;
      const center = new T.Vector3(),
        v = new T.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        for (let axis = 0; axis < 3; axis++) {
          const extent = half[axis]!,
            n = counts[axis]!;
          const val = v.getComponent(axis);
          const step = Math.round(((extent - Math.abs(val)) * n) / (2 * extent));
          const inner = extent - radius;
          const mag =
            step < edge
              ? extent - (radius * step) / edge
              : inner * (1 - (2 * (step - edge)) / (n - edge * 2));
          v.setComponent(axis, Math.sign(val) * mag);
          center.setComponent(axis, Math.sign(val) * Math.min(inner, mag));
        }
        v.sub(center).normalize();
        normal.setXYZ(i, v.x, v.y, v.z);
        // Soft upholstery bows out between seams.
        const bulge = soft
          ? radius *
            0.39 *
            (1 - (center.x / half[0]) ** 2) *
            (1 - (center.y / half[1]) ** 2) *
            (1 - (center.z / half[2]) ** 2)
          : 0;
        v.multiplyScalar(radius + bulge).add(center);
        pos.setXYZ(i, v.x, v.y, v.z);
      }
    }
    if (soft) {
      // A square shadow proxy would enclose the rolled edges in black.
      return add(transform(g), finish);
    }
    const inset = bevel ? radius * 0.72 : 0;
    return add(transform(g), finish, transform(new T.BoxGeometry(w - inset, h - inset, d - inset)));
  }
  function card(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    finish: string,
    yaw = 0,
    tilt = 0,
    roll = 0,
  ) {
    return add(
      new T.PlaneGeometry(w, h, Math.ceil(w / 0.015), Math.ceil(h / 0.015))
        .rotateZ(roll)
        .rotateX(tilt)
        .rotateY(yaw)
        .translate(x, y, z),
      finish,
    );
  }
  const up = -Math.PI / 2;
  function cyl(x: number, y: number, z: number, r: number, h: number, f: string, b = r) {
    return add(new T.CylinderGeometry(r, b, h, 24, Math.ceil(h / 0.04)).translate(x, y, z), f);
  }
  function ball(x: number, y: number, z: number, r: number, f: string, sy = 1, sz = 1) {
    return add(new T.SphereGeometry(r, 14, 9).scale(1, sy, sz).translate(x, y, z), f);
  }
  function rod(a: V, b: V, r: number, f: string) {
    const p = new T.Vector3(...a),
      q = new T.Vector3(...b),
      v = q.clone().sub(p);
    const g = new T.CylinderGeometry(r, r, v.length(), 8);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize()));
    add(g.translate(...p.lerp(q, 0.5).toArray()), f);
  }
  const iron = '#292829',
    brass = '#b18852',
    trim = '#b4a991',
    ink = '#1c2026',
    white = '#e9dfc9';
  const colors = ['#994734', '#513b30', '#294956', '#989285', '#443632', '#4f554a', '#6e2631', '#af8852'];
  // World units are metres. The desk wall is z = 0.
  box(0, -0.045, 2.2, 4.4, 0.09, 4.5, 'floor');
  box(0.1, 0.005, 2.35, 2.5, 0.009, 2.99, 'rug', 0.045);
  box(0, 2.9, 2.2, 4.5, 0.1, 4.6, 'plaster');
  box(0.55, 1.425, -0.06, 3.3, 2.85, 0.12, 'wall');
  box(0, 1.425, 4.46, 4.4, 2.85, 0.12, 'wall');
  box(2.26, 1.425, 2.2, 0.12, 2.85, 4.4, 'wall');
  box(-2.26, 1.425, 3.18, 0.12, 2.85, 2.44, 'wall');
  for (const yy of [0.36, 2.665]) {
    box(-1.65, yy, -0.05, 1.1, yy < 1 ? 0.72 : 0.37, 0.1, 'wall');
    box(-2.25, yy, 0.98, 0.1, yy < 1 ? 0.72 : 0.37, 1.96, 'wall');
  }
  for (const y of [0.73, 2.47]) {
    box(-1.65, y, 0.02, 1.12, 0.08, 0.14, trim);
    box(-2.18, y, 0.98, 0.14, 0.08, 2, trim);
  }
  for (const x of [-2.17, -1.13]) box(x, 1.6, 0.02, 0.08, 1.78, 0.14, trim);
  for (const z of [0.99, 1.94]) box(-2.18, 1.6, z, 0.14, 1.78, 0.07, trim);
  box(-1.65, 2.07, 0.03, 1.03, 0.04, 0.09, trim);
  box(-2.19, 2.07, 0.98, 0.09, 0.04, 2, trim);
  box(-1.65, 0.755, 0.12, 1.11, 0.05, 0.33, 'oak');
  box(-2.1, 0.755, 1.15, 0.28, 0.05, 1.78, 'oak');
  box(-1.65, 0.752, -0.169, 1.14, 0.043, 0.245, '#aabbcb');
  box(-2.342, 0.752, 0.891, 0.245, 0.043, 2.35, '#aabbcb');
  // Window seals, handles and the brass latch.
  for (const x of [-2.108, -1.192]) box(x, 1.598, 0.07, 0.012, 1.698, 0.018, iron);
  for (const y of [0.8, 2.035, 2.104, 2.411]) box(-1.65, y, 0.064, 0.94, 0.011, 0.014, iron);
  box(-1.144, 1.42, 0.105, 0.041, 0.092, 0.032, trim);
  rod([-1.144, 1.42, 0.114], [-1.144, 1.42, 0.181], 0.012, iron);
  rod([-1.144, 1.42, 0.18], [-1.144, 1.29, 0.18], 0.014, trim);
  for (const x of [-2.098, -1.19]) for (const y of [0.831, 2.38]) box(x, y, 0.083, 0.01, 0.031, 0.026, brass);
  for (let i = 0; i < 26; i++) {
    box(-2.07 + i * 0.036, 0.375, 0.104, 0.029, 0.55, 0.125, trim);
    box(-2.09, 0.375, 0.42 + i * 0.052, 0.12, 0.55, 0.042, trim);
  }
  for (const y of [0.15, 0.59]) box(-1.62, y, 0.07, 1, 0.045, 0.07, trim);
  for (const x of [-2.18, 2.18]) box(x, 0.063, 2.2, 0.045, 0.126, 4.4, 'oak');
  box(0, 0.063, 0.025, 4.4, 0.126, 0.05, 'oak');
  box(-1.89, 0.063, 4.37, 0.62, 0.126, 0.05, 'oak');
  box(0.89, 0.063, 4.37, 2.62, 0.126, 0.05, 'oak');
  // Desk and cabinet.
  box(0.015, 0.75, 0.41, 2.14, 0.06, 0.82, 'oak');
  for (const z of [0.1, 0.73]) box(-0.965, 0.36, z, 0.052, 0.72, 0.052, iron);
  box(-0.965, 0.035, 0.42, 0.05, 0.06, 0.68, iron);
  box(0.812, 0.37, 0.398, 0.48, 0.7, 0.664, 'oak');
  for (let i = 0; i < 3; i++) {
    box(0.812, 0.14 + i * 0.193, 0.741, 0.462, 0.18, 0.025, 'oak');
    box(0.812, 0.19 + i * 0.193, 0.765, 0.115, 0.014, 0.025, iron);
  }
  // Upper drawer extends in front of the cabinet. Its contents travel with it.
  id = 'drawer';
  box(0.812, 0.646, 0.742, 0.464, 0.119, 0.026, 'oak');
  box(0.812, 0.65, 0.768, 0.14, 0.021, 0.04, brass);
  box(0.812, 0.59, 0.46, 0.437, 0.015, 0.554, iron);
  for (const x of [0.6, 1.024]) box(x, 0.641, 0.46, 0.014, 0.112, 0.55, 'oak');
  // Two loose cells at the side of the drawer.
  for (let i = 0; i < 2; i++) {
    const x = 0.68 + 0.017 * i,
      z = 0.56 + i * 0.006;
    rod([x, 0.605, z], [x, 0.605, z + 0.049], 0.007, '#242527');
    rod([x, 0.605, z + 0.04], [x, 0.605, z + 0.049], 0.0072, '#ac6634');
    rod([x, 0.605, z + 0.049], [x, 0.605, z + 0.05], 0.0026, '#adaca4');
  }
  id = 'adapter';
  const ax = 0.8,
    ay = 0.618,
    az = 0.551;
  box(ax, ay, az, 0.078, 0.04, 0.06, '#d7d4ca');
  box(ax + 0.0389, ay, az, 0.00045, 0.0358, 0.0548, '#736d65');
  box(ax + 0.0391, ay, az, 0.0007, 0.035, 0.054, '#d2d1ca');
  for (const z of [-0.01, 0.01]) {
    box(ax + 0.0396, ay, az + z, 0.0005, 0.005, 0.011, '#1c1b19');
    box(ax + 0.04, ay, az + z, 0.0003, 0.0009, 0.007, '#9b948a');
  }
  box(ax - 0.041, ay, az, 0.015, 0.029, 0.041, '#dedcd4');
  for (const sign of [-1, 1]) {
    const z = az + sign * 0.0095;
    rod([ax - 0.048, ay, z], [ax - 0.058, ay, z], 0.0021, '#e0dbcc');
    rod([ax - 0.058, ay, z], [ax - 0.067, ay, z], 0.0021, '#8e9193');
    ball(ax - 0.067, ay, z, 0.002, '#b1b2b1', 1, 1);
  }
  card(ax - 0.004, ay + 0.0201, az, 0.062, 0.047, 'usb', 0, up);
  card(ax - 0.004, ay - 0.0201, az, 0.062, 0.047, 'powerSpec', Math.PI, -up);
  id = '';
  // Pegboard and shelf.
  box(0.012, 1.507, 0.05, 1.72, 0.922, 0.045, 'peg');
  box(0.008, 2.03, 0.147, 1.95, 0.056, 0.294, 'oak');
  box(0.01, 1.995, 0.222, 1.73, 0.014, 0.025, 'strip');
  function pin(x: number, y: number, w: number, h: number, f: string, angle = 0) {
    const page = new T.PlaneGeometry(w, h, 26, 32);
    const pos = page.attributes.position!,
      uv = page.attributes.uv!;
    for (let i = 0; i < pos.count; i++) {
      const u = uv.getX(i),
        v = uv.getY(i);
      const curl = (u ** 5 + (1 - u) ** 6) * 0.024 * ((1 - v) ** 6 + 0.17 * v ** 5);
      pos.setZ(i, curl + 0.002 * Math.sin(13 * u + 5 * v) + 0.008 * (1 - v) ** 5);
    }
    page.computeVertexNormals();
    add(page.rotateZ(angle).translate(x, y, 0.083), f);
    ball(x, y + h / 2 - 0.012, 0.091, 0.009, brass);
  }
  box(0.09, 1.54, 0.076, 0.373, 0.55, 0.006, white);
  for (let i = 0; i < 22; i++)
    add(
      new T.TorusGeometry(0.009, 0.0014, 6, 12)
        .rotateY(Math.PI / 2)
        .translate(-0.078 + i * 0.016, 1.816, 0.085),
      iron,
    );
  id = 'paper0';
  pin(0.09, 1.543, 0.376, 0.55, 'calendar');
  id = '';
  id = 'paper1';
  pin(-0.538, 1.46, 0.394, 0.263, 'class', -0.035);
  id = '';
  id = 'plot';
  pin(-0.56, 1.76, 0.39, 0.244, 'plot', 0.045);
  id = 'hist';
  pin(-0.526, 1.18, 0.325, 0.217, 'hist', 0.04);
  id = 'reading';
  pin(-0.23, 1.743, 0.222, 0.15, 'reading', -0.067);
  id = 'trend';
  pin(0.563, 1.746, 0.39, 0.263, 'trend', -0.033);
  id = 'exam';
  pin(0.51, 1.453, 0.397, 0.268, 'exam', 0.035);
  id = 'pisa';
  pin(0.466, 1.182, 0.299, 0.202, 'pisa', -0.07);
  id = 'warming';
  pin(0.09, 1.155, 0.275, 0.186, 'warming', 0.027);
  id = 'network';
  pin(-0.226, 1.216, 0.201, 0.136, 'network', -0.05);
  id = '';
  for (const x of [0.724, 0.816]) rod([x, 1.598, 0.096], [0.78, 1.308, 0.115], 0.006, '#233753');
  card(0.779, 1.233, 0.12, 0.126, 0.164, 'pass', 0, 0, -0.04);
  // Adjustable task light.
  cyl(-0.798, 0.795, 0.32, 0.115, 0.03, iron);
  for (const q of [-0.018, 0.018]) {
    rod([-0.795 + q, 0.82, 0.32], [-0.93 + q, 1.133, 0.203], 0.009, iron);
    rod([-0.93 + q, 1.133, 0.203], [-0.635 + q, 1.341, 0.42], 0.009, iron);
  }
  ball(-0.93, 1.133, 0.203, 0.027, brass);
  for (const a of [
    [-0.797, 0.838, 0.32],
    [-0.93, 1.133, 0.203],
    [-0.635, 1.341, 0.42],
  ] as V[]) {
    const [x, y, z] = a;
    rod([x - 0.039, y, z], [x + 0.039, y, z], 0.015, brass);
    ball(x + 0.044, y, z, 0.013, iron);
    ball(x - 0.044, y, z, 0.013, iron);
  }
  for (const u of [-0.013, 0.013]) {
    const coil: T.Vector3[] = [];
    for (let i = 0; i < 130; i++) {
      const a = i / 129;
      coil.push(
        new T.Vector3(
          -0.777 + u - 0.067 * a + 0.005 * Math.cos(i),
          0.833 + 0.147 * a,
          0.338 - 0.044 * a + 0.005 * Math.sin(i),
        ),
      );
    }
    add(new T.TubeGeometry(new T.CatmullRomCurve3(coil), 130, 0.0012, 4), '#a2967c');
  }
  cyl(-0.635, 1.306, 0.42, 0.042, 0.092, iron, 0.125);
  cyl(-0.635, 1.256, 0.42, 0.115, 0.008, 'strip');
  cyl(-0.635, 1.26, 0.42, 0.128, 0.012, brass);
  // Lamp joints, rubber feet and a braided flex.
  for (const a of [
    [-0.795, 0.838, 0.32],
    [-0.642, 1.334, 0.42],
  ] as V[])
    ball(...a, 0.026, brass);
  for (const x of [-0.835, -0.766]) rod([x, 0.807, 0.32], [x, 0.838, 0.32], 0.009, iron);
  rod([-0.865, 0.799, 0.313], [-0.951, 0.788, 0.208], 0.004, ink);
  rod([-0.951, 0.788, 0.208], [-0.944, 0.783, 0.036], 0.004, ink);
  // Ceramic, pencils, papers, work computer.
  cyl(-0.445, 0.842, 0.235, 0.047, 0.124, '#938571', 0.041);
  for (let i = 0; i < 12; i++) {
    const x = -0.444 + rand() * 0.05 - 0.025;
    rod(
      [x, 0.87, 0.23],
      [x + rand() * 0.09 - 0.045, 0.957 + rand() * 0.09, 0.2 + rand() * 0.073],
      0.005,
      pick(colors),
    );
  }
  // Hollow mug, with a stain where the last portion evaporated.
  add(new T.CylinderGeometry(0.05, 0.043, 0.116, 32, 5, true).translate(-0.264, 0.838, 0.397), 'mug');
  const inside = new T.CylinderGeometry(0.044, 0.037, 0.106, 32, 7, true);
  const corners = inside.index!.array;
  for (let i = 0; i < corners.length; i += 3) {
    const first = corners[i]!;
    corners[i] = corners[i + 1]!;
    corners[i + 1] = first;
  }
  const normals = inside.attributes.normal!;
  for (let i = 0; i < normals.count; i++)
    normals.setXYZ(i, -normals.getX(i), -normals.getY(i), -normals.getZ(i));
  add(inside.translate(-0.264, 0.844, 0.397), '#d0bfa1');
  cyl(-0.264, 0.79, 0.397, 0.038, 0.003, '#856342');
  add(
    new T.TorusGeometry(0.04, 0.0012, 6, 36).rotateX(Math.PI / 2 + 0.033).translate(-0.264, 0.837, 0.397),
    '#76553a',
  );
  add(new T.TorusGeometry(0.046, 0.004, 8, 36).rotateX(Math.PI / 2).translate(-0.264, 0.897, 0.397), white);

  add(
    new T.TorusGeometry(0.046, 0.0014, 6, 36).rotateX(Math.PI / 2).translate(-0.326, 0.7814, 0.474),
    '#49291b',
  );
  add(new T.TorusGeometry(0.033, 0.008, 8, 24).translate(-0.21, 0.84, 0.397), white);
  function printout(name: string, x: number, z: number, w: number, d: number, angle: number) {
    id = name;
    box(x, 0.781, z, w, 0.001, d, white, angle);
    card(x, 0.782, z, w, d, name, angle, up);
  }
  printout('paper4', -0.852, 0.602, 0.196, 0.133, -0.11);
  id = '';
  rod([-0.725, 0.787, 0.718], [-0.655, 0.787, 0.486], 0.005, '#82432e');
  rod([-0.737, 0.787, 0.71], [-0.697, 0.787, 0.512], 0.005, '#af8151');
  id = 'paper2';
  box(-0.115, 0.802, 0.614, 0.234, 0.035, 0.296, '#c9b698', -0.1);
  for (const y of [0.784, 0.822]) box(-0.115, y, 0.614, 0.241, 0.006, 0.304, '#77291b', -0.1);
  box(-0.232, 0.803, 0.603, 0.012, 0.042, 0.301, '#611f19', -0.1);
  card(-0.115, 0.8252, 0.614, 0.23, 0.297, 'notebook', -0.1, up);
  id = 'phone';
  box(-0.515, 0.789, 0.63, 0.084, 0.016, 0.166, ink, 0.18);
  card(-0.515, 0.798, 0.63, 0.078, 0.157, 'phoneScreen', 0.18, up);
  box(-0.515, 0.799, 0.56, 0.018, 0.002, 0.003, iron, 0.18);
  id = 'laptop';
  box(0.332, 0.791, 0.341, 0.425, 0.022, 0.283, '#747679');
  card(0.332, 0.803, 0.304, 0.403, 0.164, 'keys', 0, up);
  for (let i = 0; i < 14; i++) {
    box(0.134, 0.795, 0.216 + i * 0.008, 0.009, 0.004, 0.004, iron);
  }
  box(0.332, 0.804, 0.421, 0.13, 0.002, 0.083, '#565458');
  box(0.332, 0.936, 0.19, 0.425, 0.275, 0.015, ink, 0, -0.13);
  card(0.332, 0.936, 0.2, 0.4, 0.244, 'computer', 0, -0.13);
  id = '';
  ball(0.651, 0.803, 0.337, 0.043, iron, 0.54, 1.43);
  printout('paper3', 0.659, 0.602, 0.301, 0.204, -0.095);
  id = 'bottle';
  // Blow-moulded PET, dimensions in millimetres. Shallow grooves catch the window.
  const profile = [
    [0, 0],
    [11, 8],
    [23, 1],
    [32, 0],
    [38, 4],
    [42, 14],
    [43, 28],
    [43, 34],
    [41, 37],
    [43, 39],
    [43, 47],
    [42, 50],
    [42, 127],
    [43, 130],
  ];
  function ribs(start: number, end: number, radius: (y: number) => number) {
    for (let y = start; y <= end; y += 5) {
      const r = radius(y);
      profile.push([r, y], [r + 0.22, y + 1.6], [r - 0.68, y + 3.4]);
    }
  }
  ribs(133, 188, (y) => 43 - 12 * Math.exp(-(((y - 188) / 16) ** 2)));
  ribs(193, 273, (y) => 42 - 11 * Math.exp(-(((y - 193) / 13) ** 2)) - 0.11 * (y - 205));
  profile.push([35, 278], [32, 281], [15, 301], [13, 305], [17, 307], [17, 309], [13, 310], [13, 317]);
  const pet = new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r! * 0.001, y! * 0.001)),
    70,
  );
  const points = pet.attributes.position!;
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i),
      z = points.getZ(i),
      y = points.getY(i);
    const a = Math.atan2(x, z);
    const foot = (1 + Math.cos(5 * a)) * 0.5 * Math.max(0, 1 - y / 0.032);
    const scale = 1 - 0.19 * foot + 0.005 * Math.sin(a * 6 + y * 76);
    points.setXYZ(i, x * scale, y + 0.012 * foot, z * scale);
  }
  pet.computeVertexNormals();
  add(pet.translate(-1.505, 0.78, 0.158), 'pet');
  add(
    new T.CylinderGeometry(0.043, 0.043, 0.077, 72, 3, true)
      .rotateY(Math.PI + 0.24)
      .translate(-1.505, 0.8685, 0.158),
    'label',
  );
  add(
    new T.CylinderGeometry(0.0367, 0.0417, 0.039, 28, 4, true, -0.48, 1.44).translate(-1.505, 1.029, 0.158),
    'crest',
  );
  cyl(-1.505, 1.101, 0.158, 0.0148, 0.017, '#fafbf5');
  cyl(-1.505, 1.091, 0.158, 0.015, 0.002, '#dae9e8');
  const capGrip = new T.CylinderGeometry(0.015, 0.015, 0.014, 144, 1, true);
  const rim = capGrip.attributes.position!;
  for (let i = 0; i < rim.count; i++)
    if ((i % 145) % 2) rim.setXYZ(i, rim.getX(i) * 1.045, rim.getY(i), rim.getZ(i) * 1.045);
  capGrip.computeVertexNormals();
  add(capGrip.translate(-1.505, 1.101, 0.158), '#f4f4e9');
  printout('weather', -1.758, 0.16, 0.25, 0.169, 0.053);
  id = '';
  // Bookcase. The framed photo rests on the board above the gamepad.
  for (const x of [1.144, 2.1]) box(x, 1.26, 0.224, 0.042, 2.52, 0.438, 'oak');
  box(1.62, 1.25, 0.04, 0.96, 2.5, 0.04, 'oak');
  for (let i = 0; i < 7; i++) box(1.62, 0.075 + i * 0.402, 0.226, 0.92, 0.032, 0.42, 'oak');
  // Archive boxes with inset card holders, stitched lids and finger pulls.
  function carton(x: number, y: number, w: number, h: number, finish: string) {
    box(x, y + h / 2, 0.22, w, h, 0.32, finish);
    box(x, y + h - 0.018, 0.22, w + 0.008, 0.038, 0.332, finish);
    box(x, y + h * 0.54, 0.382, 0.112, 0.05, 0.004, iron);
    box(x, y + h * 0.54, 0.385, 0.103, 0.041, 0.002, '#bdb59f');
    box(x, y + h * 0.54, 0.387, 0.063, 0.012, 0.002, ink);
  }
  function stack(x: number, y: number, w: number, d: number, n: number) {
    for (let i = 0; i < n; i++) {
      const tilt = 0.095 * Math.sin(i * 17 + x);
      const h = 0.009 + (i % 3) * 0.005;
      box(x, y + h / 2, 0.247, w, h, d, '#ccbea1', tilt);
      box(x, y + h, 0.247, w + 0.002, 0.0016, d + 0.004, colors[i % colors.length]!, tilt);
      y += h + 0.001;
    }
  }
  carton(1.397, 0.091, 0.427, 0.25, 'tweed');
  carton(1.855, 0.091, 0.376, 0.204, 'leather');
  stack(1.396, 0.493, 0.364, 0.26, 8);
  // A pair of padded headphones hung over a small speaker.
  box(1.957, 0.6, 0.246, 0.157, 0.211, 0.191, '#2d2925');
  for (const [y, r] of [
    [0.562, 0.054],
    [0.65, 0.026],
  ] as const) {
    add(new T.TorusGeometry(r, 0.004, 8, 36).translate(1.957, y, 0.345), '#57534e');
    ball(1.957, y, 0.344, r - 0.004, ink, 1, 0.16);
    ball(1.957, y, 0.351, r * 0.38, '#353435', 1, 0.38);
  }
  add(new T.TorusGeometry(0.098, 0.011, 10, 48, Math.PI).translate(1.957, 0.678, 0.27), iron);
  for (const side of [-1, 1]) ball(1.957 + side * 0.099, 0.65, 0.27, 0.026, 'leather', 2.2, 1.65);
  stack(1.859, 0.895, 0.32, 0.232, 5);
  carton(1.41, 2.101, 0.385, 0.241, 'leather');
  stack(1.872, 2.101, 0.318, 0.24, 10);
  stack(1.38, 1.699, 0.318, 0.22, 6);
  for (const [i, f] of folders.entries()) {
    id = 'file' + i;
    const { x, y, z, w, color } = f;
    box(x, y + 0.156, z - 0.14, w - 0.011, 0.298, 0.257, '#aa9f83');
    for (const side of [-1, 1])
      box(x + side * (w / 2 - 0.002), y + 0.16, z - 0.139, 0.004, 0.32, 0.278, color);
    box(x, y + 0.16, z - 0.004, w, 0.32, 0.008, color);
    card(x, y + 0.192, z + 0.001, w - 0.009, 0.202, 'binder' + i);
    add(new T.TorusGeometry(0.013, 0.0019, 8, 36).translate(x, y + 0.043, z + 0.002), '#9c978a');
    add(new T.CircleGeometry(0.012, 36).translate(x, y + 0.043, z + 0.001), ink);
    box(x, y + 0.005, z + 0.001, w, 0.006, 0.003, '#8e8879');
  }
  id = '';
  // Radio with woven grille, tuning dial, volume and antenna.
  box(1.324, 1.365, 0.254, 0.258, 0.135, 0.122, 'oak');
  box(1.324, 1.365, 0.318, 0.249, 0.126, 0.008, '#292927');
  card(1.297, 1.365, 0.323, 0.179, 0.113, 'grille');
  for (const y of [1.341, 1.397]) {
    add(
      new T.CylinderGeometry(0.021, 0.022, 0.021, 36).rotateX(Math.PI / 2).translate(1.416, y, 0.331),
      '#918379',
    );
    box(1.421, y + 0.009, 0.342, 0.002, 0.009, 0.001, ink, 0, 0, -0.45);
  }
  rod([1.23, 1.43, 0.22], [1.379, 1.636, 0.18], 0.002, '#aaa596');
  ball(1.379, 1.636, 0.18, 0.004, iron);
  let edgeX = 1.458;
  for (const [i, [width, height, depth, cloth]] of shelfBooks.entries()) {
    if (i === 4) edgeX = 1.372;
    id = 'volume' + i;
    const x = edgeX + width / 2,
      y = (i < 4 ? 1.297 : 0.895) + height / 2,
      z = 0.399 - [0.008, 0, 0.005, 0.014, 0.025, 0.02, 0.004, 0.01, 0, 0.024][i]!;
    box(x, y, z - depth / 2, width - 0.004, height - 0.005, depth - 0.006, '#bcac8c');
    for (const side of [-1, 1])
      box(x + side * (width / 2 - 0.0009), y, z - depth / 2, 0.0018, height, depth, cloth);
    box(x, y, z - 0.002, width, height, 0.004, cloth);
    card(x, y, z + 0.00045, width - 0.0004, height - 0.0005, 'spine' + i);
    edgeX += width + 0.0017;
  }
  id = '';
  for (const [x, y] of [
    [edgeX, 0.895],
    [1.555, 1.297],
    [1.203, 0.895],
    [1.675, 0.493],
    [1.843, 0.493],
  ] as const) {
    const support = new T.CatmullRomCurve3([
      new T.Vector3(x, y + 0.004, 0.225),
      new T.Vector3(x, y + 0.143, 0.235),
      new T.Vector3(x, y + 0.165, 0.259),
      new T.Vector3(x, y + 0.165, 0.314),
      new T.Vector3(x, y + 0.143, 0.339),
      new T.Vector3(x, y + 0.004, 0.359),
    ]);
    add(new T.TubeGeometry(support, 32, 0.0025, 8), '#a49e8c');
    box(x + 0.015, y + 0.003, 0.294, 0.034, 0.006, 0.166, iron);
  }
  box(1.851, 1.348, 0.243, 0.337, 0.102, 0.282, '#685341');
  id = 'gamepad';
  const cx = 1.846;
  function cap(x: number, y: number, z: number, r: number, d: number, f: string) {
    add(new T.CylinderGeometry(r * 0.96, r, d, 32).rotateX(Math.PI / 2).translate(cx + x, y, z), f);
  }
  // Tapered grips share the same shell in the room and in hand.
  for (const sign of [-1, 1]) {
    const x = cx + sign * 0.061;
    const shell = new T.SphereGeometry(1, 40, 28);
    const pos = shell.attributes.position!;
    for (let i = 0; i < pos.count; i++) {
      const v = pos.getY(i),
        w = pos.getX(i);
      pos.setXYZ(
        i,
        w * (0.034 + 0.009 * v) - sign * 0.017 * v,
        v * 0.056,
        pos.getZ(i) * 0.029 - 0.009 * v * v,
      );
    }
    shell.computeVertexNormals();
    add(shell.translate(x, 1.456, 0.32), white);
    box(x - sign * 0.01, 1.509, 0.309, 0.039, 0.013, 0.028, ink, 0, 0, -0.12 * sign);
    box(x - sign * 0.01, 1.499, 0.294, 0.035, 0.014, 0.026, iron, 0, 0, -0.12 * sign);
    cap(sign * 0.053, 1.475, 0.345, 0.024, 0.009, '#d7cfc0');
    cap(sign * 0.028, 1.449, 0.348, 0.017, 0.007, ink);
    cap(sign * 0.028, 1.449, 0.354, 0.009, 0.012, '#393839');
    cap(sign * 0.028, 1.449, 0.361, 0.013, 0.006, iron);
    add(new T.TorusGeometry(0.011, 0.001, 8, 32).translate(cx + sign * 0.028, 1.449, 0.364), '#4a4645');
    cap(sign * 0.029, 1.489, 0.347, 0.0035, 0.004, iron);
  }
  ball(cx, 1.473, 0.319, 0.082, white, 0.41, 0.337);
  for (const sign of [-1, 1]) {
    for (const y of [1.435, 1.482]) {
      const x = sign * (y < 1.46 ? 0.067 : 0.049);
      cap(x, y, 0.291, 0.0032, 0.002, '#574f48');
      cap(x, y, 0.2897, 0.002, 0.001, '#191818');
    }
  }
  ball(cx, 1.448, 0.328, 0.05, ink, 0.31, 0.39);
  box(cx, 1.483, 0.346, 0.044, 0.026, 0.004, '#38383a');
  box(cx, 1.496, 0.347, 0.037, 0.001, 0.005, '#7aa1bc');
  cap(0, 1.459, 0.348, 0.005, 0.004, iron);
  box(cx - 0.053, 1.475, 0.352, 0.032, 0.01, 0.006, ink);
  box(cx - 0.053, 1.475, 0.352, 0.01, 0.032, 0.006, ink);
  for (let i = 0; i < 4; i++) {
    const angle = (Math.PI * i) / 2,
      x = 0.053 + 0.013 * Math.cos(angle),
      y = 1.475 + 0.013 * Math.sin(angle);
    cap(x, y, 0.352, 0.0056, 0.006, ink);
    cap(x, y, 0.355, 0.002, 0.001, ['#b5664f', '#b6a95f', '#608aaa', '#629a7f'][i]!);
  }
  box(cx, 1.466, 0.293, 0.059, 0.03, 0.004, '#38383a');
  card(cx, 1.465, 0.2907, 0.054, 0.023, 'tape', Math.PI, 0, 0.045);
  id = '';
  for (const x of [1.817, 1.901, 1.978]) {
    const y = x === 1.901 ? 1.622 : 1.55;
    ball(x, y, 0.161, 0.029, x === 1.901 ? iron : '#8f4129');
    if (x !== 1.901) rod([x, y, 0.161], [1.901, 1.622, 0.161], 0.005, trim);
  }
  id = 'paper5';
  box(1.839, 1.836, 0.312, 0.384, 0.273, 0.041, 'oak');
  card(1.839, 1.836, 0.334, 0.347, 0.236, 'family');
  id = '';
  function plant(x: number, y: number, z: number, size: number) {
    cyl(x, y + 0.094 * size, z, 0.111 * size, 0.188 * size, '#824632', 0.081 * size);
    cyl(x, y + 0.186 * size, z, 0.12 * size, 0.036 * size, '#9b5535');
    cyl(x, y + 0.205 * size, z, 0.107 * size, 0.005, '#322314');
    for (let i = 0; i < 10; i++) {
      let a: V = [x, y + 0.2 * size, z];
      const phi = rand() * 6.28,
        h = 0.05 + 0.12 * rand();
      for (let j = 0; j < 5; j++) {
        const b: V = [
          a[0] + Math.cos(phi) * size * 0.046,
          a[1] + (h - j * 0.066) * size,
          a[2] + Math.sin(phi) * size * 0.043,
        ];
        rod(a, b, 0.0025 * size, '#604027');
        if (j > 1)
          ball(
            b[0],
            b[1] - 0.041 * size,
            b[2],
            0.013 * size,
            pick(['#594329', '#865a31', '#382518']),
            3.4,
            0.51,
          );
        a = b;
      }
    }
  }
  plant(-0.76, 2.058, 0.159, 0.84);
  plant(0.749, 2.058, 0.164, 0.77);
  plant(-2.01, 0.78, 0.524, 1.14);
  for (let i = 0; i < 5; i++)
    box(-0.407, 2.074 + i * 0.033, 0.132, 0.284, 0.032, 0.21, pick(colors), rand() * 0.16);
  box(0.291, 2.161, 0.136, 0.384, 0.205, 0.241, '#786049');
  box(0.291, 2.257, 0.136, 0.392, 0.035, 0.25, '#927152');
  box(0.291, 2.173, 0.261, 0.11, 0.026, 0.004, iron);

  // Pushed-aside desk chair.
  cyl(-0.988, 0.266, 1.363, 0.035, 0.425, iron);
  for (let i = 0; i < 5; i++) {
    const a = (6.28 * i) / 5;
    const x = -0.988 + Math.cos(a) * 0.281,
      z = 1.363 + Math.sin(a) * 0.281;
    rod([-0.988, 0.136, 1.363], [x, 0.073, z], 0.024, iron);
    ball(x, 0.044, z, 0.042, ink);
  }
  box(-0.988, 0.477, 1.363, 0.486, 0.086, 0.467, 'tweed', 0.4);
  box(-0.903, 0.776, 1.584, 0.492, 0.531, 0.067, 'tweed', 0.4, 0.1);
  box(-0.994, 0.91, 1.613, 0.216, 0.335, 0.092, 'rug', 0.4, 0.1);
  for (let i = 0; i < 23; i++) {
    const x = -1.074 + i * 0.0085;
    rod(
      [x, 0.767, 1.682 - i * 0.0037],
      [x + 0.009, 0.698 + 0.022 * Math.sin(i), 1.69 - i * 0.0037],
      0.0025,
      '#c5ac83',
    );
  }
  for (const x of [-1.238, -0.771]) {
    rod([x, 0.48, 1.351], [x, 0.659, 1.351], 0.018, iron);
    box(x, 0.669, 1.351, 0.061, 0.041, 0.269, iron, 0.4);
  }
  // Opposite wall, sofa and entrance.
  id = 'door';
  box(-1.007, 1.069, 4.355, 1.108, 2.102, 0.071, 'oak');
  for (const x of [-1.554, -0.46]) box(x, 1.08, 4.282, 0.072, 2.16, 0.11, trim);
  box(-1.007, 2.145, 4.278, 1.16, 0.078, 0.115, trim);
  for (const y of [0.57, 1.548]) box(-1.01, y, 4.309, 0.815, 0.817, 0.032, 'oak');
  box(-0.62, 1.008, 4.277, 0.062, 0.212, 0.025, iron);
  box(-0.62, 1.011, 4.259, 0.053, 0.197, 0.016, brass);
  ball(-0.619, 0.973, 4.249, 0.011, iron, 1.5, 0.4);
  rod([-0.619, 1.049, 4.265], [-0.619, 1.049, 4.201], 0.021, brass);
  rod([-0.619, 1.049, 4.2], [-0.765, 1.049, 4.2], 0.013, brass);
  for (const y of [0.22, 1.08, 1.92]) cyl(-1.505, y, 4.283, 0.017, 0.115, iron);
  id = '';
  box(1.795, 0.256, 2.797, 0.794, 0.46, 2.174, 'tweed');
  box(2.086, 0.675, 2.797, 0.211, 0.778, 2.18, 'tweed');
  for (let i = 0; i < 3; i++) {
    box(1.713, 0.51, 2.149 + i * 0.65, 0.671, 0.15, 0.633, 'tweed');
    box(1.933, 0.81, 2.149 + i * 0.65, 0.176, 0.498, 0.634, 'tweed', 0, 0, -0.15);
  }
  for (const z of [1.788, 3.83]) box(1.78, 0.566, z, 0.814, 0.397, 0.169, 'tweed');
  for (const z of [2.26, 3.272]) {
    box(2.149, 1.788, z, 0.052, 0.802, 0.81, 'oak');
    card(2.119, 1.788, z, 0.715, 0.703, z < 3 ? 'trip' : 'peaks', -Math.PI / 2);
  }
  box(-2.005, 0.452, 3.21, 0.379, 0.899, 1.56, 'oak');
  for (let i = 0; i < 4; i++) box(-1.799, 0.46, 2.63 + i * 0.38, 0.026, 0.789, 0.36, 'oak');
  plant(-1.996, 0.901, 3.62, 1.3);
  box(-2.16, 1.714, 3.117, 0.043, 0.909, 0.79, iron);
  card(-2.132, 1.714, 3.117, 0.697, 0.826, 'poster', Math.PI / 2);
  // The drive and the family album occupy the low cabinet by the entrance.
  id = 'album';
  box(-1.986, 0.93, 2.911, 0.282, 0.054, 0.352, 'leather');
  card(-1.983, 0.958, 2.911, 0.166, 0.134, 'family', -Math.PI / 2, up);
  id = '';
  for (let i = 0; i < 4; i++) {
    box(-1.96, 0.911 + 0.005 * i, 3.223, 0.281, 0.005, 0.19, white, 0.05 * i);
  }
  id = 'drive';
  // Portable SSD and short USB-C lead travel together. The loose connector
  // ends at the laptop's right port when the assembly is put down there.
  const dx = -1.922,
    dy = 0.936,
    dz = 3.238;
  const dark = '#191b20',
    metal = '#a2abb2';
  box(dx, dy, dz, 0.107, 0.013, 0.072, '#506478');
  box(dx, dy, dz + 0.0357, 0.102, 0.0105, 0.002, dark);
  box(dx, dy, dz - 0.0357, 0.102, 0.0105, 0.002, dark);
  card(dx, dy + 0.00656, dz, 0.102, 0.066, 'disk', 0, up);
  card(dx, dy - 0.00656, dz, 0.087, 0.055, 'serial', Math.PI, -up);
  for (const sign of [-1, 1]) {
    box(dx + 0.045 * sign, dy - 0.007, dz, 0.006, 0.0014, 0.058, dark);
    for (const z of [-0.025, 0.025]) cyl(dx + sign * 0.037, dy - 0.0067, dz + z, 0.0016, 0.00045, '#1c2026');
  }
  for (let i = 0; i < 12; i++)
    box(dx + 0.026 + i * 0.0018, dy + 0.00665, dz, 0.00065, 0.00038, 0.066, '#354658');
  // Tangible cable, strain relief rings and a hollow metal plug.
  box(dx - 0.012, dy, dz + 0.037, 0.014, 0.006, 0.001, metal);
  box(dx - 0.012, dy, dz + 0.046, 0.012, 0.006, 0.018, dark);
  box(dx + 0.012, dy, dz + 0.0368, 0.0032, 0.0014, 0.0005, '#72878e');
  for (let i = 0; i < 5; i++)
    rod([dx - 0.012, dy, dz + 0.054 + i * 0.0015], [dx - 0.012, dy, dz + 0.055 + i * 0.0015], 0.00265, dark);
  const lead = new T.CatmullRomCurve3(
    [
      [-0.012, 0, 0.054],
      [-0.012, 0, 0.073],
      [0.004, -0.003, 0.094],
      [0.031, -0.004, 0.088],
      [0.029, -0.004, 0.064],
      [0.001, 0.005, 0.058],
      [-0.026, 0.006, 0.066],
      [-0.045, 0.004, 0.073],
      [-0.064, 0.004, 0.068],
      [-0.081, 0.004, 0.065],
    ].map(([x, y, z]) => new T.Vector3(dx + x!, dy + y!, dz + z!)),
  );
  add(new T.TubeGeometry(lead, 80, 0.0021, 10), '#232529');
  box(dx - 0.088, dy + 0.004, dz + 0.065, 0.018, 0.006, 0.012, dark);
  for (let i = 0; i < 5; i++)
    rod(
      [dx - 0.08 + i * 0.0014, dy + 0.004, dz + 0.065],
      [dx - 0.079 + i * 0.0014, dy + 0.004, dz + 0.065],
      0.0026,
      dark,
    );
  box(dx - 0.1, dy + 0.004, dz + 0.065, 0.0067, 0.0027, 0.0086, metal);
  box(dx - 0.1034, dy + 0.004, dz + 0.065, 0.0003, 0.00195, 0.0076, '#141920');
  box(dx - 0.1036, dy + 0.004, dz + 0.065, 0.0003, 0.0005, 0.0067, '#6d7170');
  id = '';
  // Coat rail, satchel and reading light by the door.
  box(0.453, 1.81, 4.35, 1.175, 0.088, 0.08, 'oak');
  for (let i = 0; i < 5; i++) {
    const x = -0.032 + i * 0.246;
    rod([x, 1.81, 4.325], [x, 1.84, 4.21], 0.011, brass);
    ball(x, 1.841, 4.209, 0.018, brass);
  }
  id = 'satchel';
  for (const x of [0.264, 0.665]) rod([x, 1.287, 4.234], [0.46, 1.844, 4.2], 0.013, '#784a36');
  box(0.465, 1.145, 4.22, 0.441, 0.326, 0.124, 'leather');
  box(0.465, 1.215, 4.148, 0.45, 0.171, 0.025, 'leather');
  for (const x of [0.316, 0.614]) box(x, 1.133, 4.122, 0.023, 0.174, 0.02, brass);
  id = 'switch';
  box(-0.263, 1.286, 4.308, 0.115, 0.115, 0.045, trim);
  box(-0.263, 1.286, 4.267, 0.083, 0.086, 0.041, white, 0, -0.17);
  id = '';
  cyl(1.217, 0.032, 4.06, 0.213, 0.049, iron);
  cyl(1.217, 0.845, 4.06, 0.016, 1.632, brass);
  cyl(1.217, 1.673, 4.06, 0.153, 0.326, 'shade', 0.225);
  // Wrinkles and cushions along the sofa.
  for (const [z, yaw] of [
    [2.1, 0.28],
    [3.49, -0.18],
  ] as const)
    box(1.712, 0.796, z, 0.203, 0.423, 0.451, 'cushion', yaw, 0, -0.29);
  for (const [y, r] of [
    [1.51, 0.224],
    [1.835, 0.154],
  ] as const)
    add(new T.TorusGeometry(r, 0.004, 6, 40).rotateX(Math.PI / 2).translate(1.217, y, 4.06), brass);
  id = '';
  for (let i = 0; i < 4; i++) {
    const a = i * 0.133,
      y = 0.618 + i * 0.034;
    const cover = pick(colors);
    box(1.706, y, 2.789, 0.262, 0.029, 0.198, '#cab597', a);
    for (const dy of [-0.015, 0.015]) box(1.706, y + dy, 2.789, 0.27, 0.003, 0.203, cover, a);
    box(1.706 - 0.134 * Math.cos(a), y, 2.789 + 0.134 * Math.sin(a), 0.006, 0.032, 0.203, cover, a);
  }
  id = '';
  // Folded wool blanket running over the arm and hanging down to the floor.
  const path = new T.CatmullRomCurve3(
    [
      [1.737, 0.631],
      [1.484, 0.639],
      [1.341, 0.594],
      [1.302, 0.426],
      [1.287, 0.223],
      [1.275, 0.097],
    ].map(([x, y]) => new T.Vector3(x, y, 0)),
  );
  const throwGeo = new T.PlaneGeometry(1, 1, 44, 40);
  const pts = throwGeo.attributes.position!;
  for (let j = 0; j <= 40; j++)
    for (let i = 0; i <= 44; i++) {
      const u = i / 44,
        v = j / 40;
      const p = path.getPoint(v),
        t = path.getTangent(v);
      const fold =
        0.017 * Math.cos(21 * u + v * 1.6) +
        0.006 * Math.sin(u * 48 - v * 3) +
        0.011 * Math.sin(u * 10 + 2 * v);
      pts.setXYZ(
        j * 45 + i,
        p.x + t.y * fold,
        p.y - t.x * fold + 0.022 * Math.sin(u * 9) * v ** 6,
        2.298 + u * 0.36 + 0.052 * v,
      );
    }
  throwGeo.computeVertexNormals();
  add(throwGeo, 'wool');
  for (const z of [2.767, 2.877, 3.527, 3.637]) {
    box(-1.776, 0.57, z, 0.043, 0.114, 0.015, brass);
    box(-1.793, 0.57, z, 0.017, 0.133, 0.029, iron);
  }
  // Old radiator circuit, brass valves, sill and winter debris.
  for (const y of [0.161, 0.572]) {
    rod([-2.062, y, 0.119], [-2.062, y, 1.792], 0.019, trim);
    rod([-2.062, y, 0.12], [-1.126, y, 0.12], 0.02, trim);
    cyl(-1.118, y, 0.12, 0.028, 0.064, brass);
  }
  cyl(-1.116, 0.28, 0.118, 0.016, 0.543, trim);
  rod([-1.116, 0.567, 0.125], [-1.116, 0.567, 0.23], 0.021, iron);
  rod([-1.116, 0.567, 0.202], [-1.116, 0.567, 0.269], 0.034, white);
  for (let i = 0; i < 48; i++) {
    const x = -1.248 - 0.79 * rand(),
      z = 0.06 + 0.208 * rand();
    if (x > -1.9 && x < -1.6) continue;
    add(
      new T.SphereGeometry(0.012, 6, 4)
        .scale(0.53, 0.095, 1.27)
        .rotateY(i * 1.7)
        .translate(x, 0.782, z),
      pick(['#7b542c', '#514333', '#633516']),
    );
  }
  // Ceiling perimeter and brass pendant.
  for (const x of [-2.156, 2.156]) box(x, 2.791, 2.22, 0.09, 0.079, 4.39, trim);
  for (const z of [0.041, 4.357]) box(0.52, 2.791, z, 3.362, 0.079, 0.084, trim);
  cyl(0, 2.8, 2.4, 0.093, 0.062, iron);
  cyl(0, 2.599, 2.4, 0.006, 0.405, iron);
  cyl(0, 2.35, 2.4, 0.057, 0.12, brass, 0.237);
  ball(0, 2.286, 2.4, 0.06, trim);
  // A pair of envelope corners protruding from the notebook.
  id = 'paper2';
  for (let i = 0; i < 2; i++) {
    box(-0.066, 0.804 + i * 0.009, 0.605, 0.21, 0.003, 0.138, white, 0.13 + i * 0.08);
  }
  id = '';
  // Window-side trim and patina.
  for (const x of [-2.114, -1.194]) box(x, 1.428, 0.079, 0.011, 1.198, 0.011, trim);
  return parts;
}
