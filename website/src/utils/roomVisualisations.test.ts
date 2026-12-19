import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { APARTMENT_VARIANTS } from '../data/luminaProject';
import {
  CONCEPT_VISUALISATION_DISCLAIMER,
  CONCEPT_VISUALISATION_LABEL,
  getAllRegisteredRoomVisualisations,
  getRoomVisualisations,
  ROOM_VISUALISATIONS_BY_VARIANT,
} from '../data/roomVisualisations';

const EXPECTED_A1_ASSETS: Array<{ roomId: string; filename: string }> = [
  { roomId: 'a-living', filename: '01_living_room.jpg' },
  { roomId: 'a-dining', filename: '02_dining_room.jpg' },
  { roomId: 'a-bed1', filename: '03_bedroom_1.jpg' },
  { roomId: 'a-bed2', filename: '04_bedroom_2.jpg' },
  { roomId: 'a-bed3', filename: '05_bedroom_3.jpg' },
  { roomId: 'a-kitchen', filename: '06_kitchen.jpg' },
  { roomId: 'a-warea', filename: '07_working_area.jpg' },
  { roomId: 'a-toilet1', filename: '08_toilet_1.jpg' },
  { roomId: 'a-toilet2', filename: '09_toilet_2.jpg' },
  { roomId: 'a-toilet3', filename: '10_toilet_3.jpg' },
  { roomId: 'a-dress1', filename: '11_dressing_room_1.jpg' },
  { roomId: 'a-dress2', filename: '12_dressing_room_2.jpg' },
  { roomId: 'a-balcony', filename: '13_balcony_1.jpg' },
  { roomId: 'a-balcony', filename: '14_balcony_2.jpg' },
  { roomId: 'a-balcony', filename: '15_balcony_3.jpg' },
];

test('all 15 Lumina A(1) room visualisations map cleanly with valid public assets', () => {
  const typeA = APARTMENT_VARIANTS.find((v) => v.id === 'type-a-floors-4-12');
  assert.ok(typeA, 'Type A variant must exist');
  assert.equal(typeA.rooms.length, 13);

  const registered = getAllRegisteredRoomVisualisations();
  assert.equal(registered.length, 15);

  const validRoomIds = new Set(typeA.rooms.map((r) => r.id));
  const typeAMap = ROOM_VISUALISATIONS_BY_VARIANT['type-a-floors-4-12'];
  assert.ok(typeAMap);

  for (const room of typeA.rooms) {
    const assets = getRoomVisualisations(typeA.id, room.id);
    assert.ok(assets.length >= 1, `Expected at least 1 concept image for ${room.id}`);
  }

  for (const [roomId, assets] of Object.entries(typeAMap)) {
    assert.ok(validRoomIds.has(roomId), `Unknown roomId in mapping: ${roomId}`);
    for (const asset of assets) {
      assert.ok(
        asset.imageUrl.startsWith('/assets/lumina/rooms/a1/'),
        `Path must start with /assets/lumina/rooms/a1/: ${asset.imageUrl}`
      );
      assert.ok(!asset.imageUrl.includes('/public'), `Path must not include /public: ${asset.imageUrl}`);
      const diskPath = path.join(process.cwd(), 'public', asset.imageUrl);
      assert.ok(fs.existsSync(diskPath), `Missing image asset on disk: ${diskPath}`);
    }
  }

  for (const expected of EXPECTED_A1_ASSETS) {
    const assets = getRoomVisualisations('type-a-floors-4-12', expected.roomId);
    assert.ok(
      assets.some((a) => a.imageUrl === `/assets/lumina/rooms/a1/${expected.filename}`),
      `Missing expected mapping ${expected.roomId} -> ${expected.filename}`
    );
  }
});

test('concept visualisation labelling and non-A(1) fallback behave cleanly', () => {
  assert.equal(CONCEPT_VISUALISATION_LABEL, 'Interior Concept');
  assert.equal(CONCEPT_VISUALISATION_DISCLAIMER, 'Interior Concept');
  assert.deepEqual(getRoomVisualisations('type-b-floors-1-12', 'b-living'), []);
});
