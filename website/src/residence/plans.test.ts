import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { extent, levels, variants, variantFloors, type Point, type Drawing } from './plan';
import { facilities, plansFor } from './levels';
import { localEye } from './cutaway';
import { C527, C575, C710, C840, A, B, A13 } from './apartments';

const all = [...new Set(levels.flatMap((l) => plansFor(l.id)))];
test('Tower levels resolve only drawings covering the selected floor', () => {
  assert.deepEqual(
    levels.map((l) => l.id),
    ['basement', 'ground', '01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12', 'terrace'],
  );
  for (const { id } of levels) {
    const choices = plansFor(id);
    assert.equal(choices.length, new Set(choices.map((p) => p.id)).size);
    for (const v of variants)
      assert.equal(
        choices.some((p) => p.id === v.id),
        variantFloors(v.id).includes(id),
      );
    if (Number(id) >= 2 && Number(id) <= 11) assert.ok(choices.every((p) => p.units.length === 0));
  }
  assert.deepEqual(plansFor('03'), [B, C710, C840, A13]);
  assert.deepEqual(plansFor('04'), [A, B, C710]);
  assert.deepEqual(plansFor('11'), [A, B, C710]);
  assert.equal(plansFor('01')[0].units.length, 3);
  assert.equal(plansFor('12')[0].units.length, 2);
  assert.ok(plansFor('12').every((p) => !p.id.startsWith('type-c')));
});
test('All original selectable rooms resolve on a matching individual apartment drawing', () => {
  assert.equal(variants.length, 6);
  assert.equal(variants.flatMap((v) => v.rooms).length, 66);
  for (const v of variants) {
    const p = all.find((p) => p.id === v.id)!;
    assert.equal(p.pdf, v.planPdfUrl);
    assert.deepEqual(p.spaces.map((s) => s.id).sort(), v.rooms.map((r) => r.id).sort());
    for (const r of v.rooms) {
      const s = p.spaces.find((s) => s.id === r.id)!;
      assert.equal(s.name, r.name);
      assert.ok(s.print.includes(r.dimensionsCm));
    }
  }
});
test('Each floor-mounted amenity resolves a named space on its original sheet', () => {
  for (const f of facilities) {
    const d = plansFor(f.level)[0];
    assert.ok(d.spaces.some((s) => s.id === f.id));
    assert.equal(d.pdf, levels.find((l) => l.id === f.level)!.planPdfUrl);
  }
});
test('Printed differences between complete plates and individual units are retained', () => {
  const label = (d: Drawing, id: string) => d.spaces.find((s) => s.id === id)?.print;
  assert.equal(label(plansFor('01')[0], 'low-bed3'), '400 × 330 cm');
  assert.equal(label(A13, 'low-bed3'), '360 × 330 cm');
  assert.equal(label(plansFor('01')[0], 'c1-toilet1'), '225 × 135 cm');
  assert.equal(label(C527, 'c1-toilet1'), '225 × 150 cm');
  assert.match(label(C575, 'c2-kitchen')!, /^30 × 300/);
  for (const id of ['01', '12'] as const) {
    const whole = plansFor(id)[0];
    assert.equal(label(whole, 'b-bed3'), '315 × 360 cm');
    assert.equal(label(whole, 'b-toilet3'), '150 × 250 cm');
  }
  assert.equal(label(B, 'b-bed3'), '330 × 360 cm');
  assert.equal(label(B, 'b-toilet3'), '155 × 250 cm');
  assert.equal(label(plansFor('ground')[0], 'lift'), '');
  assert.equal(label(plansFor('terrace')[0], 'firelift'), '');
});
function inside([x, y]: Point, poly: Point[]) {
  let inPolygon = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [a, b] = poly[i],
      [c, d] = poly[j];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) inPolygon = !inPolygon;
  }
  return inPolygon;
}
test('All cameras start in their spaces and on a traced slab', () => {
  const invalid: string[] = [];
  for (const d of all) {
    const [l, t, r, b] = extent(d);
    assert.ok(l < r && t < b);
    assert.equal(new Set(d.spaces.map((s) => s.id)).size, d.spaces.length);
    for (const s of d.spaces) {
      const [x, y, u, v] = s.rect;
      const { eye } = localEye(s, 0, 0);
      if (!(
        x < eye.x &&
        eye.x < u &&
        y < eye.z &&
        eye.z < v &&
        d.areas.some((poly) => inside([eye.x, eye.z], poly))
      ))
        invalid.push(d.id + '/' + s.id);
    }
    for (const {
      line: [x, z, u, v],
    } of d.segments)
      assert.ok(Math.hypot(x - u, z - v) > 0.001, d.id);
    assert.ok(existsSync('public' + d.pdf));
  }
  assert.deepEqual(invalid, []);
});
test('All GLB objects and their embedded data are shipped locally', () => {
  const manifest = JSON.parse(readFileSync('public/assets/lumina/models/furniture/manifest.json', 'utf8'));
  const files = [
    '/assets/lumina/models/tour.glb',
    ...manifest.assets.map((a: { localPath: string }) => a.localPath),
  ];
  assert.equal(files.length, 4);
  for (const path of files) {
    const buf = readFileSync('public' + path);
    assert.equal(buf.toString('ascii', 0, 4), 'glTF');
    assert.equal(buf.readUInt32LE(4), 2);
    assert.equal(buf.readUInt32LE(8), buf.length);
    const gltf = JSON.parse(buf.toString('utf8', 20, 20 + buf.readUInt32LE(12)));
    assert.ok(gltf.meshes.length > 0);
    for (const obj of [...gltf.buffers, ...(gltf.images ?? [])]) assert.equal(obj.uri, undefined);
    if (path === files[0])
      for (const name of ['bed', 'chair', 'plant', 'car', 'table', 'wc', 'washer', 'bike', 'basin'])
        assert.ok(
          gltf.nodes.some((n: { name: string }) => n.name === name),
          name,
        );
  }
});
