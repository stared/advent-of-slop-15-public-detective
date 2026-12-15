import { buildRoom } from '../src/world.ts';
import { writeFileSync } from 'node:fs';
const points = [],
  triangles = [];
for (const { geo, proxy, id, finish } of buildRoom()) {
  if (!['sky', 'city', 'strip', 'shade', 'pet'].includes(finish) && !['drawer', 'adapter', 'drive'].includes(id)) {
    const index = proxy.index.array;
    for (const i of index) triangles.push(...proxy.attributes.position.array.subarray(i * 3, i * 3 + 3));
  }
  // Sample moving contents where the player sees them, clear of the cabinet.
  if (id === 'drawer' || id === 'adapter') geo.translate(0, 0, 0.403);
  for (let i = 0; i < geo.attributes.position.count; i++) {
    for (const key of ['position', 'normal'])
      points.push(...geo.attributes[key].array.subarray(i * 3, i * 3 + 3));
  }
}
console.log(points.length / 6, 'vertices', triangles.length / 9, 'triangles');
writeFileSync(
  '/tmp/flat-mesh.bin',
  Buffer.concat([
    Buffer.from(new Uint32Array([triangles.length / 9, points.length / 6]).buffer),
    Buffer.from(new Float32Array(triangles).buffer),
    Buffer.from(new Float32Array(points).buffer),
  ]),
);
