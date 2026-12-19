import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampFurniturePosition,
  createPlacedFurniture,
  doRectanglesOverlapCm,
  FURNITURE_CATALOG,
  getEffectiveFootprintCm,
  movePlacedFurnitureWithCollision,
  rotatePlacedFurniture,
  snapToGridCm,
  tryCreatePlacedFurniture,
  tryRotatePlacedFurniture,
} from './plannerLogic';

test('getEffectiveFootprintCm swaps width and depth at 90 and 270 degrees', () => {
  assert.deepEqual(getEffectiveFootprintCm(210, 90, 0), { width: 210, height: 90 });
  assert.deepEqual(getEffectiveFootprintCm(210, 90, 90), { width: 90, height: 210 });
  assert.deepEqual(getEffectiveFootprintCm(210, 90, 180), { width: 210, height: 90 });
  assert.deepEqual(getEffectiveFootprintCm(210, 90, 270), { width: 90, height: 210 });
});

test('snapToGridCm rounds to nearest 10 cm increment', () => {
  assert.equal(snapToGridCm(14), 10);
  assert.equal(snapToGridCm(16), 20);
  assert.equal(snapToGridCm(105), 110);
});

test('clampFurniturePosition keeps items inside room boundaries with optional grid snap', () => {
  const clamped = clampFurniturePosition(
    { widthCm: 210, depthCm: 90, rotationDeg: 0 },
    500,
    400,
    330,
    340,
    true
  );
  assert.deepEqual(clamped, { xCm: 120, yCm: 250 });

  const clampedNegative = clampFurniturePosition(
    { widthCm: 120, depthCm: 65, rotationDeg: 0 },
    -45,
    -10,
    330,
    340,
    true
  );
  assert.deepEqual(clampedNegative, { xCm: 0, yCm: 0 });
});

test('tryCreatePlacedFurniture avoids overlapping existing furniture and enforces room dimensions', () => {
  const sofa = FURNITURE_CATALOG[0]; // 210 x 90
  const armchair = FURNITURE_CATALOG[1]; // 85 x 85

  const first = tryCreatePlacedFurniture(sofa, 330, 340, [], true);
  assert.equal(first.ok, true);
  if (!first.ok) return;

  const second = tryCreatePlacedFurniture(armchair, 330, 340, [first.item], true);
  assert.equal(second.ok, true);
  if (!second.ok) return;

  assert.equal(
    doRectanglesOverlapCm(
      { x: first.item.xCm, y: first.item.yCm, width: 210, height: 90 },
      { x: second.item.xCm, y: second.item.yCm, width: 85, height: 85 }
    ),
    false
  );

  // Too large for narrow balcony (150 x 300): Queen Bed (160 x 205) does not fit in any orientation
  const queenBed = FURNITURE_CATALOG.find((item) => item.type === 'queen-bed')!;
  const narrowFail = tryCreatePlacedFurniture(queenBed, 150, 300, [], true);
  assert.equal(narrowFail.ok, false);
});

test('movePlacedFurnitureWithCollision blocks overlapping movement and allows wall sliding', () => {
  const itemA = {
    instanceId: 'a',
    type: 'coffee-table',
    label: 'Coffee Table',
    widthCm: 120,
    depthCm: 65,
    xCm: 100,
    yCm: 100,
    rotationDeg: 0,
  };
  const itemB = {
    instanceId: 'b',
    type: 'armchair',
    label: 'Lounge Armchair',
    widthCm: 85,
    depthCm: 85,
    xCm: 0,
    yCm: 100,
    rotationDeg: 0,
  };

  // Attempt to drag B directly onto A at x=100, y=100 -> blocked
  const blocked = movePlacedFurnitureWithCollision(
    [itemA, itemB],
    'b',
    100,
    100,
    330,
    340,
    true
  );
  assert.equal(blocked.blockedByCollision, true);
  assert.equal(blocked.moved, false);
  assert.equal(blocked.items[1].xCm, 0);

  // Attempt diagonal drag onto (100, 200) -> X collides if stayed at 100? At y=200 it clears A (100..165), so moves cleanly!
  const clear = movePlacedFurnitureWithCollision(
    [itemA, itemB],
    'b',
    100,
    200,
    330,
    340,
    true
  );
  assert.equal(clear.blockedByCollision, false);
  assert.equal(clear.items[1].xCm, 100);
  assert.equal(clear.items[1].yCm, 200);
});

test('tryRotatePlacedFurniture respects bounds and avoids furniture collisions', () => {
  const sofa = createPlacedFurniture(FURNITURE_CATALOG[0], 330, 340, 0);
  const rotated = tryRotatePlacedFurniture(
    [{ ...sofa, xCm: 250, yCm: 250 }],
    sofa.instanceId,
    90,
    330,
    340,
    true
  );
  assert.equal(rotated.ok, true);
  if (rotated.ok) {
    assert.equal(rotated.items[0].rotationDeg, 90);
    assert.ok(rotated.items[0].xCm + 90 <= 330);
    assert.ok(rotated.items[0].yCm + 210 <= 340);
  }

  // Legacy rotate helper remains compatible
  const legacyRotated = rotatePlacedFurniture(
    { ...sofa, xCm: 250, yCm: 250 },
    90,
    330,
    340
  );
  assert.equal(legacyRotated.rotationDeg, 90);
});
