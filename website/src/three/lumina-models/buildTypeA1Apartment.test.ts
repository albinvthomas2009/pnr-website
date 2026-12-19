import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import {
  CM_TO_M,
  FLOOR_FINISH_THICKNESS_M,
  SLAB_THICKNESS_M,
  buildTypeA1Apartment,
  computeDoorSwingSpec,
} from './buildTypeA1Apartment';
import { TYPE_A1_PLAN } from './floorPlans/typeA1Plan';

function toMetersCentered(ptCm: { x: number; y: number }, centerCm: { x: number; y: number }) {
  return {
    x: (ptCm.x - centerCm.x) * CM_TO_M,
    z: (ptCm.y - centerCm.y) * CM_TO_M,
  };
}

test('preserves all 15 named rooms, 26 walls, 20 openings, 2 details, and structural slab', () => {
  const built = buildTypeA1Apartment();
  try {
    assert.equal(built.scaleMetersPerCm, 0.01);
    assert.equal(built.clearHeightM, 2.8);
    assert.equal(built.finishedFloorY, SLAB_THICKNESS_M);

    assert.equal(built.geometryStats.roomCount, 15);
    assert.equal(built.geometryStats.wallCount, 26);
    assert.equal(built.geometryStats.openingCount, 20);
    assert.equal(built.geometryStats.detailCount, 2);
    assert.ok(built.geometryStats.meshCount > 80);

    // Structural floor slab exists
    const slabItem = built.registry.get('apartment_floor_slab');
    assert.ok(slabItem);
    assert.equal(slabItem.kind, 'slab');

    // All 15 canonical room IDs are separately identifiable objects
    assert.equal(built.roomsGroup.children.length, 15);
    for (const room of TYPE_A1_PLAN.rooms) {
      const obj = built.roomsGroup.getObjectByName(room.id);
      assert.ok(obj, `Missing room group for ${room.id}`);
      const item = built.registry.get(room.id);
      assert.ok(item, `Missing registry item for ${room.id}`);
      assert.equal(item.kind, 'room');
    }

    // All walls & openings are separately identifiable
    for (const wall of TYPE_A1_PLAN.walls) {
      assert.ok(built.wallsGroup.getObjectByName(wall.id), `Missing wall ${wall.id}`);
      for (const op of wall.openings) {
        assert.ok(built.openingsGroup.getObjectByName(op.id), `Missing opening ${op.id}`);
      }
    }

    // Documented details
    assert.ok(built.detailsGroup.getObjectByName('detail-kitchen-warea-counter'));
    assert.ok(built.detailsGroup.getObjectByName('detail-balcony1-ne-shaft-nib'));
  } finally {
    built.dispose();
  }
});

test('keeps Balcony 2 and Balcony 3 provisional and non-walkable while Balcony 1 is confirmed', () => {
  const built = buildTypeA1Apartment();
  try {
    const balcony1 = built.registry.get('room-13-balcony-1');
    const balcony2 = built.registry.get('room-14-balcony-2');
    const balcony3 = built.registry.get('room-15-balcony-3');

    assert.ok(balcony1 && balcony2 && balcony3);
    assert.equal(balcony1.provisional, false);
    assert.equal(balcony1.walkableConfirmed, true);
    assert.ok(balcony1.object.getObjectByName('room-13-balcony-1_floor'));

    assert.equal(balcony2.provisional, true);
    assert.equal(balcony2.walkableConfirmed, false);
    assert.equal(balcony2.object.getObjectByName('room-14-balcony-2_floor'), undefined);
    assert.ok(balcony2.object.getObjectByName('room-14-balcony-2_provisional_plate'));

    assert.equal(balcony3.provisional, true);
    assert.equal(balcony3.walkableConfirmed, false);
    assert.equal(balcony3.object.getObjectByName('room-15-balcony-3_floor'), undefined);
    assert.ok(balcony3.object.getObjectByName('room-15-balcony-3_provisional_plate'));
  } finally {
    built.dispose();
  }
});

test('matches 1 unit = 1 metre bounds and produces valid finite vertex buffers', () => {
  const built = buildTypeA1Apartment();
  try {
    const size = new THREE.Vector3();
    built.bounds.getSize(size);

    // CAD boundingBox is 1304 cm x 1271 cm -> ~13.04 m x 12.71 m; Y height = 0.16 slab + 2.80 wall + 0.03 shaft cap
    assert.ok(Math.abs(size.x - 13.04) < 0.08, `Expected X span ~13.04 m, got ${size.x}`);
    assert.ok(Math.abs(size.z - 12.71) < 0.08, `Expected Z span ~12.71 m, got ${size.z}`);
    assert.ok(size.y >= 2.95 && size.y <= 3.05, `Expected Y span ~2.96-2.99 m, got ${size.y}`);

    // Verify zero NaNs or empty meshes across all generated geometries
    built.group.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh) {
        const pos = mesh.geometry.getAttribute('position');
        assert.ok(pos && pos.count > 0, `Empty geometry on ${mesh.name}`);
        for (let i = 0; i < pos.count; i++) {
          assert.ok(Number.isFinite(pos.getX(i)), `Non-finite X in ${mesh.name}`);
          assert.ok(Number.isFinite(pos.getY(i)), `Non-finite Y in ${mesh.name}`);
          assert.ok(Number.isFinite(pos.getZ(i)), `Non-finite Z in ${mesh.name}`);
        }
      }
    });

    // Living room floor sits flush at SLAB_THICKNESS_M .. +FLOOR_FINISH_THICKNESS_M
    const livingFloor = built.roomsGroup.getObjectByName('room-01-living_floor');
    assert.ok(livingFloor);
    const livingBox = new THREE.Box3().setFromObject(livingFloor);
    assert.ok(Math.abs(livingBox.min.y - SLAB_THICKNESS_M) < 0.002);
    assert.ok(Math.abs(livingBox.max.y - (SLAB_THICKNESS_M + FLOOR_FINISH_THICKNESS_M)) < 0.002);
  } finally {
    built.dispose();
  }
});

test('constructs real 3D wall geometry cut around doors, windows, and Balcony 1 parapet', () => {
  const built = buildTypeA1Apartment();
  try {
    // South main wall split around main entrance door into 2 piers + lintel
    const southWall = built.wallsGroup.getObjectByName('w-ext-south-main');
    assert.ok(southWall);
    assert.ok(southWall.getObjectByName('w-ext-south-main_pier_1'));
    assert.ok(southWall.getObjectByName('w-ext-south-main_pier_2'));
    assert.ok(southWall.getObjectByName('w-ext-south-main_lintel_door-main-entrance'));

    // North main wall has sills + lintels for Bed 1 window, Toilet 1 ventilator, Working Area window
    const northWall = built.wallsGroup.getObjectByName('w-ext-north-main');
    assert.ok(northWall);
    assert.ok(northWall.getObjectByName('w-ext-north-main_sill_win-bed1-north'));
    assert.ok(northWall.getObjectByName('w-ext-north-main_lintel_win-bed1-north'));
    assert.ok(northWall.getObjectByName('w-ext-north-main_sill_vent-toilet1-north'));
    assert.ok(northWall.getObjectByName('w-ext-north-main_sill_win-warea-north'));

    // West exterior wall has Balcony 1 masonry parapet (~1.05 m) and NO lintel above it
    const westWall = built.wallsGroup.getObjectByName('w-ext-west-main');
    assert.ok(westWall);
    const parapetMasonry = westWall.getObjectByName('w-ext-west-main_parapet_masonry_railing-balcony1-west');
    assert.ok(parapetMasonry);
    assert.equal(westWall.getObjectByName('w-ext-west-main_lintel_railing-balcony1-west'), undefined);
    const parapetBox = new THREE.Box3().setFromObject(parapetMasonry);
    assert.ok(Math.abs((parapetBox.max.y - SLAB_THICKNESS_M) - 1.05) < 0.01);

    // Dining -> Balcony 1 sliding door has two glazed panels + track frame
    const sliding = built.openingsGroup.getObjectByName('door-dining-balcony1');
    assert.ok(sliding);
    assert.ok(sliding.getObjectByName('door-dining-balcony1_panel1_glass'));
    assert.ok(sliding.getObjectByName('door-dining-balcony1_panel2_glass'));

    // Bed 2 -> Dress 2 open passage has cased jambs/head with NO hinged door leaf
    const arch = built.openingsGroup.getObjectByName('arch-bed2-dress2');
    assert.ok(arch);
    assert.ok(arch.getObjectByName('arch-bed2-dress2_casing_head'));
    assert.equal(arch.getObjectByName('arch-bed2-dress2_leaf'), undefined);
  } finally {
    built.dispose();
  }
});

test('door swing angles open into the exact CAD-specified room and quadrant for all 8 doors', () => {
  const bbox = TYPE_A1_PLAN.boundary.boundingBox;
  const centerCm = { x: bbox.x + bbox.width / 2, y: bbox.y + bbox.length / 2 };
  const openRad = THREE.MathUtils.degToRad(48);

  const byId = new Map(TYPE_A1_PLAN.doors.map((d) => [d.id, d]));

  const assertions: Array<{
    id: string;
    expectedDirXSign: 1 | -1;
    expectedDirZSign: 1 | -1;
  }> = [
    // Main entrance on South wall (north-hinge-east -> swings West -X, North -Z into Living)
    { id: 'door-main-entrance', expectedDirXSign: -1, expectedDirZSign: -1 },
    // Dining -> Kitchen on Spine wall (east-hinge-south -> swings East +X, North -Z into Kitchen)
    { id: 'door-dining-kitchen', expectedDirXSign: 1, expectedDirZSign: -1 },
    // Spine -> Bed 2 (east-hinge-north -> swings East +X, South +Z into Bed 2)
    { id: 'door-bed2-entry', expectedDirXSign: 1, expectedDirZSign: 1 },
    // Bed 1 / Toilet 1 divider (east-hinge-south -> swings East +X, North -Z into Toilet 1)
    { id: 'door-dress1-toilet1', expectedDirXSign: 1, expectedDirZSign: -1 },
    // Dining -> Bed 1 (north-hinge-east -> swings West -X, North -Z into Bed 1)
    { id: 'door-bed1-entry', expectedDirXSign: -1, expectedDirZSign: -1 },
    // Dining -> Bed 3 (south-hinge-east -> swings West -X, South +Z into Bed 3)
    { id: 'door-bed3-entry', expectedDirXSign: -1, expectedDirZSign: 1 },
    // Bed 3 -> Toilet 3 (south-hinge-west -> swings East +X, South +Z into Toilet 3)
    { id: 'door-bed3-toilet3', expectedDirXSign: 1, expectedDirZSign: 1 },
    // Dress 2 -> Toilet 2 (east-hinge-north -> swings East +X, South +Z into Toilet 2)
    { id: 'door-dress2-toilet2', expectedDirXSign: 1, expectedDirZSign: 1 },
  ];

  for (const check of assertions) {
    const op = byId.get(check.id);
    assert.ok(op, `Missing door ${check.id}`);
    const swing = computeDoorSwingSpec(op, centerCm, openRad, op.widthCm * CM_TO_M);
    assert.equal(Math.sign(swing.leafDirX), check.expectedDirXSign, `${check.id} X dir mismatch`);
    assert.equal(Math.sign(swing.leafDirZ), check.expectedDirZSign, `${check.id} Z dir mismatch`);

    // Verify Toilet 1 door tip lands strictly inside Toilet 1 bounds (x: 552..802, y: 80..230)
    if (check.id === 'door-dress1-toilet1') {
      const t1 = TYPE_A1_PLAN.rooms.find((r) => r.id === 'room-08-toilet-1')!.bounds;
      const min = toMetersCentered({ x: t1.x, y: t1.y }, centerCm);
      const max = toMetersCentered({ x: t1.x + t1.width, y: t1.y + t1.length }, centerCm);
      assert.ok(swing.openTipX > min.x && swing.openTipX < max.x);
      assert.ok(swing.openTipZ > min.z && swing.openTipZ < max.z);
    }

    // Verify Toilet 2 door tip lands strictly inside Toilet 2 bounds (x: 971..1211, y: 544..694)
    if (check.id === 'door-dress2-toilet2') {
      const t2 = TYPE_A1_PLAN.rooms.find((r) => r.id === 'room-09-toilet-2')!.bounds;
      const min = toMetersCentered({ x: t2.x, y: t2.y }, centerCm);
      const max = toMetersCentered({ x: t2.x + t2.width, y: t2.y + t2.length }, centerCm);
      assert.ok(swing.openTipX > min.x && swing.openTipX < max.x);
      assert.ok(swing.openTipZ > min.z && swing.openTipZ < max.z);
    }
  }
});

test('saved type_a1.glb is a valid binary glTF 2.0 model containing all canonical nodes', () => {
  const glbPath = path.resolve(process.cwd(), 'public/assets/lumina/models/apartments/type_a1.glb');
  assert.ok(fs.existsSync(glbPath), `Missing exported GLB at ${glbPath}`);

  const buf = fs.readFileSync(glbPath);
  assert.ok(buf.byteLength > 100_000, 'Expected substantial GLB geometry payload');

  // Verify GLB header: magic 'glTF' (0x46546C67), version 2, total byte length
  assert.equal(buf.toString('ascii', 0, 4), 'glTF');
  assert.equal(buf.readUInt32LE(4), 2);
  assert.equal(buf.readUInt32LE(8), buf.byteLength);

  // Chunk 0 must be JSON (0x4E4F534A)
  const jsonLen = buf.readUInt32LE(12);
  assert.equal(buf.toString('ascii', 16, 20), 'JSON');
  const gltf = JSON.parse(buf.toString('utf8', 20, 20 + jsonLen)) as {
    nodes?: Array<{ name?: string }>;
    materials?: Array<{ name?: string }>;
    meshes?: unknown[];
    images?: unknown[];
    textures?: unknown[];
  };

  const nodeNames = new Set((gltf.nodes ?? []).map((n) => n.name).filter(Boolean));
  assert.ok(nodeNames.has('lumina_type_a1_apartment'));
  assert.ok(nodeNames.has('apartment_floor_slab'));
  assert.ok(nodeNames.has('detail-kitchen-warea-counter'));
  assert.ok(nodeNames.has('detail-balcony1-ne-shaft-nib'));

  for (const room of TYPE_A1_PLAN.rooms) {
    assert.ok(nodeNames.has(room.id), `GLB missing room node ${room.id}`);
  }
  for (const wall of TYPE_A1_PLAN.walls) {
    assert.ok(nodeNames.has(wall.id), `GLB missing wall node ${wall.id}`);
    for (const op of wall.openings) {
      assert.ok(nodeNames.has(op.id), `GLB missing opening node ${op.id}`);
    }
  }
  assert.ok((gltf.meshes?.length ?? 0) > 650, `Expected >650 furnished meshes, got ${gltf.meshes?.length}`);
  assert.ok((gltf.images?.length ?? 0) >= 8, `Expected embedded procedural PNG images, got ${gltf.images?.length}`);
  assert.ok((gltf.textures?.length ?? 0) >= 8, `Expected embedded glTF textures, got ${gltf.textures?.length}`);
});

test('GLTFLoader can reload the exported type_a1.glb into a live Three.js scene', async () => {
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  const glbPath = path.resolve(process.cwd(), 'public/assets/lumina/models/apartments/type_a1.glb');
  const buf = fs.readFileSync(glbPath);
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);

  const hadSelf = 'self' in globalThis;
  const prevSelf = (globalThis as Record<string, unknown>).self;
  if (!hadSelf) {
    (globalThis as Record<string, unknown>).self = globalThis;
  }

  try {
    const loader = new GLTFLoader();
    const loaded = await new Promise<{ scene: THREE.Group; meshCount: number }>((resolve, reject) => {
      loader.parse(
        ab,
        '',
        (gltf) => {
          let meshCount = 0;
          gltf.scene.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) meshCount += 1;
          });
          resolve({ scene: gltf.scene, meshCount });
        },
        (err) => reject(err)
      );
    });

    assert.ok(loaded.scene, 'GLTFLoader produced a valid scene');
    assert.ok(loaded.meshCount > 650, `Expected > 650 meshes reloaded, got ${loaded.meshCount}`);
    assert.ok(loaded.scene.getObjectByName('lumina_type_a1_apartment'));
    assert.ok(loaded.scene.getObjectByName('room-01-living'));
    assert.ok(loaded.scene.getObjectByName('room-01-living_furnishings'));
    assert.ok(loaded.scene.getObjectByName('room-14-balcony-2'));
    assert.ok(loaded.scene.getObjectByName('room-15-balcony-3'));
  } finally {
    if (!hadSelf) {
      delete (globalThis as Record<string, unknown>).self;
    } else {
      (globalThis as Record<string, unknown>).self = prevSelf;
    }
  }
});

test('furnishes all 13 confirmed rooms while keeping Balcony 2/3 un-furnished and stays lightweight', () => {
  const built = buildTypeA1Apartment({ includeFurnishings: true, includeCeiling: false });
  try {
    assert.equal(built.furnishingGroups.length, 13);

    const confirmedIds = TYPE_A1_PLAN.rooms
      .filter((r) => r.featureClassification !== 'provisional-exterior-projection')
      .map((r) => r.id);
    assert.equal(confirmedIds.length, 13);

    for (const id of confirmedIds) {
      const furn = built.roomsGroup.getObjectByName(`${id}_furnishings`);
      assert.ok(furn, `Expected furnishing group for ${id}`);
      let childMeshes = 0;
      furn.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) childMeshes += 1;
      });
      assert.ok(childMeshes >= 3, `Expected >= 3 furniture/fixture meshes in ${id}, got ${childMeshes}`);
    }

    // Balcony 2 and 3 must stay strictly un-furnished provisional projections
    assert.equal(built.roomsGroup.getObjectByName('room-14-balcony-2_furnishings'), undefined);
    assert.equal(built.roomsGroup.getObjectByName('room-15-balcony-3_furnishings'), undefined);

    // Removable ceiling starts hidden for dollhouse cutaway and can be toggled on
    assert.ok(built.ceilingGroup);
    assert.equal(built.ceilingGroup.visible, false);
    assert.ok(built.ceilingGroup.getObjectByName('apartment_ceiling_slab'));

    // Architectural trim upgrades: wall cut caps, interior-only skirting, door panel recess, window stone sill
    assert.ok(built.wallsGroup.getObjectByName('w-ext-south-main_pier_1_cap'));
    assert.ok(built.wallsGroup.getObjectByName('w-ext-south-main_pier_1_skirting_neg'));
    assert.equal(built.wallsGroup.getObjectByName('w-ext-south-main_pier_1_skirting_pos'), undefined);
    assert.ok(built.openingsGroup.getObjectByName('door-main-entrance_panel_upper'));
    assert.ok(built.openingsGroup.getObjectByName('win-bed1-north_stone_sill'));

    // Living marble & Bedroom oak floors carry DataTexture PBR color + bump maps
    const livingFloor = built.roomsGroup.getObjectByName('room-01-living_floor') as THREE.Mesh;
    const bed1Floor = built.roomsGroup.getObjectByName('room-03-bedroom-1_floor') as THREE.Mesh;
    const livingMat = livingFloor.material as THREE.MeshStandardMaterial;
    const bed1Mat = bed1Floor.material as THREE.MeshStandardMaterial;
    assert.ok(livingMat.map instanceof THREE.DataTexture);
    assert.ok(livingMat.bumpMap instanceof THREE.DataTexture);
    assert.ok(bed1Mat.map instanceof THREE.DataTexture);
    assert.ok(bed1Mat.bumpMap instanceof THREE.DataTexture);

    // Lightweight Intel HD 520-friendly triangle budget check (< 30,000 triangles)
    let triangles = 0;
    built.group.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.isMesh && m.geometry) {
        triangles += m.geometry.index
          ? m.geometry.index.count / 3
          : m.geometry.attributes.position.count / 3;
      }
    });
    assert.ok(triangles > 4000 && triangles < 30000, `Unexpected triangle count: ${triangles}`);
  } finally {
    built.dispose();
  }
});


