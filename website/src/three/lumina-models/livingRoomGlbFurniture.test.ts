import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  CM_TO_M,
  FLOOR_FINISH_THICKNESS_M,
  SLAB_THICKNESS_M,
  buildTypeA1Apartment,
} from './buildTypeA1Apartment';
import { TYPE_A1_PLAN } from './floorPlans/typeA1Plan';
import { LIVING_ROOM_FURNITURE_MANIFEST } from './furnitureManifest';
import {
  loadLivingRoomGlbFurniture,
  mountLoadedFurnitureAsset,
} from './loadLivingRoomFurniture';

test('Living Room furniture manifest records valid CC0 Poly Haven metadata, exact sizes, and local GLB files', () => {
  assert.equal(LIVING_ROOM_FURNITURE_MANIFEST.assets.length, 3);
  assert.deepEqual(LIVING_ROOM_FURNITURE_MANIFEST.roomScope, ['room-01-living']);

  const roles = new Set(LIVING_ROOM_FURNITURE_MANIFEST.assets.map((a) => a.role));
  assert.ok(roles.has('sofa'));
  assert.ok(roles.has('armchair'));
  assert.ok(roles.has('coffee-table'));

  let sumBytes = 0;
  let sumTris = 0;

  for (const asset of LIVING_ROOM_FURNITURE_MANIFEST.assets) {
    assert.equal(asset.source, 'Poly Haven');
    assert.match(asset.licence, /CC0/i);
    assert.ok(asset.author.trim().length > 0);
    assert.ok(
      asset.localPath.startsWith('/assets/lumina/models/furniture/') &&
        asset.localPath.endsWith('.glb'),
      `Expected local GLB path, got ${asset.localPath}`
    );

    const diskPath = path.resolve(process.cwd(), 'public', asset.localPath.replace(/^\//, ''));
    assert.ok(fs.existsSync(diskPath), `Missing local GLB file ${diskPath}`);

    const buf = fs.readFileSync(diskPath);
    assert.equal(buf.byteLength, asset.fileSizeBytes);
    assert.equal(buf.toString('ascii', 0, 4), 'glTF');
    assert.equal(buf.readUInt32LE(4), 2);
    assert.equal(buf.readUInt32LE(8), buf.byteLength);

    sumBytes += asset.fileSizeBytes;
    sumTris += asset.triangleCount;
  }

  assert.equal(sumBytes, LIVING_ROOM_FURNITURE_MANIFEST.totalFileSizeBytes);
  assert.equal(sumTris, LIVING_ROOM_FURNITURE_MANIFEST.totalTriangleCount);
  assert.ok(sumTris < 20_000, 'Expected Intel HD 520 friendly Living Room GLB triangle count');
});

test('local Poly Haven GLBs mount into room-01-living, stay within room bounds, preserve decor, and remove duplicate primitives', async () => {
  const built = buildTypeA1Apartment({ includeFurnishings: true, includeCeiling: false });
  const hadSelf = 'self' in globalThis;
  const prevSelf = (globalThis as Record<string, unknown>).self;
  if (!hadSelf) {
    (globalThis as Record<string, unknown>).self = globalThis;
  }

  // Silence Node GLTFLoader ImageBitmap texture decode warnings when testing headless geometry
  const origWarn = console.warn;
  const origError = console.error;
  console.warn = (...args: unknown[]) => {
    const msg = String(args[0] ?? '');
    if (msg.includes('GLTFLoader') || msg.includes('THREE.GLTFLoader')) return;
    origWarn(...args);
  };
  console.error = (...args: unknown[]) => {
    const msg = String(args[0] ?? '');
    if (msg.includes('GLTFLoader') || msg.includes('THREE.GLTFLoader')) return;
    origError(...args);
  };

  try {
    const loader = new GLTFLoader();
    const yFloorM = SLAB_THICKNESS_M + FLOOR_FINISH_THICKNESS_M;
    const livingRoom = TYPE_A1_PLAN.rooms.find((r) => r.id === 'room-01-living')!;
    const roomMinX = (livingRoom.bounds.x - built.centerCm.x) * CM_TO_M;
    const roomMaxX = (livingRoom.bounds.x + livingRoom.bounds.width - built.centerCm.x) * CM_TO_M;
    const roomMinZ = (livingRoom.bounds.y - built.centerCm.y) * CM_TO_M;
    const roomMaxZ = (livingRoom.bounds.y + livingRoom.bounds.length - built.centerCm.y) * CM_TO_M;

    for (const asset of LIVING_ROOM_FURNITURE_MANIFEST.assets) {
      const diskPath = path.resolve(process.cwd(), 'public', asset.localPath.replace(/^\//, ''));
      const buf = fs.readFileSync(diskPath);
      const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
      const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
        loader.parse(ab, '', (res) => resolve(res), reject);
      });

      const info = mountLoadedFurnitureAsset(built, asset, gltf.scene, {
        castShadows: true,
        receiveShadows: true,
      });

      assert.equal(info.triangleCount, asset.triangleCount);
      assert.equal(info.meshCount, asset.meshCount);

      // Flush floor grounding
      const expectedMinY = yFloorM + asset.placement.floorOffsetM;
      assert.ok(
        Math.abs(info.worldBounds.min.y - expectedMinY) < 0.005,
        `${asset.id} expected min.y=${expectedMinY}, got ${info.worldBounds.min.y}`
      );

      // Strictly inside Living Room architectural interior boundaries
      assert.ok(info.worldBounds.min.x > roomMinX, `${asset.id} clips West wall`);
      assert.ok(info.worldBounds.max.x < roomMaxX, `${asset.id} clips East wall`);
      assert.ok(info.worldBounds.min.z > roomMinZ, `${asset.id} extends north of Living`);
      assert.ok(info.worldBounds.max.z < roomMaxZ, `${asset.id} clips South wall`);
    }

    const livingFurn = built.roomsGroup.getObjectByName('room-01-living_furnishings')!;
    assert.ok(livingFurn);

    // GLB objects exist cleanly
    assert.ok(livingFurn.getObjectByName('living_sofa_glb'));
    assert.ok(livingFurn.getObjectByName('living_armchair_glb'));
    assert.ok(livingFurn.getObjectByName('living_coffee_table_glb'));

    // Zero replaced primitives present anywhere in Living Room furnishings
    assert.equal(livingFurn.getObjectByName('living_sofa_base'), undefined);
    assert.equal(livingFurn.getObjectByName('living_sofa_seat_main'), undefined);
    assert.equal(livingFurn.getObjectByName('living_sofa_chaise'), undefined);
    assert.equal(livingFurn.getObjectByName('living_armchair'), undefined);
    assert.equal(livingFurn.getObjectByName('living_coffee_table_base'), undefined);
    assert.equal(livingFurn.getObjectByName('living_coffee_table_top'), undefined);

    // Preserved living-room elements remain intact & tabletop vase rests on the new marble coffee table
    assert.ok(livingFurn.getObjectByName('living_area_rug'));
    assert.ok(livingFurn.getObjectByName('living_tv_console_body'));
    assert.ok(livingFurn.getObjectByName('living_tv_screen'));
    assert.ok(livingFurn.getObjectByName('living_wall_art'));
    assert.ok(livingFurn.getObjectByName('living_corner_palm'));

    const tableGlb = livingFurn.getObjectByName('living_coffee_table_glb')!;
    const vaseObj = livingFurn.getObjectByName('living_coffee_table_vase')!;
    assert.ok(vaseObj);
    const tableBox = new THREE.Box3().setFromObject(tableGlb);
    const vaseBox = new THREE.Box3().setFromObject(vaseObj);
    assert.ok(Math.abs(vaseBox.min.y - tableBox.max.y) < 0.004);

    // Other 14 rooms remain completely untouched
    const bed1 = built.roomsGroup.getObjectByName('room-03-bedroom-1_furnishings');
    const kitchen = built.roomsGroup.getObjectByName('room-06-kitchen_furnishings');
    assert.ok(bed1?.getObjectByName('bed1_king_bed'));
    assert.ok(kitchen?.getObjectByName('kitchen_fridge_body'));
  } finally {
    console.warn = origWarn;
    console.error = origError;
    if (!hadSelf) {
      delete (globalThis as Record<string, unknown>).self;
    } else {
      (globalThis as Record<string, unknown>).self = prevSelf;
    }
    built.dispose();
  }
});

test('loadLivingRoomGlbFurniture rejects non-local remote asset paths cleanly without primitive fallback', async () => {
  const built = buildTypeA1Apartment({ includeFurnishings: true });
  try {
    // Even before GLB load, replaced primitive meshes must never be created
    assert.equal(built.roomsGroup.getObjectByName('living_sofa_seat_main'), undefined);
    assert.equal(built.roomsGroup.getObjectByName('living_armchair'), undefined);
    assert.equal(built.roomsGroup.getObjectByName('living_coffee_table_top'), undefined);

    const res = await loadLivingRoomGlbFurniture(built, {
      assets: [
        {
          ...LIVING_ROOM_FURNITURE_MANIFEST.assets[0],
          localPath: 'https://cdn.example.com/remote_sofa.glb',
        },
      ],
    });
    assert.equal(res.mounted.length, 0);
    assert.equal(res.errors.length, 1);
    assert.match(res.errors[0].message, /non-local/i);
    assert.equal(built.roomsGroup.getObjectByName('living_sofa_seat_main'), undefined);
  } finally {
    built.dispose();
  }
});
