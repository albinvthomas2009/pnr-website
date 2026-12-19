import test from 'node:test';
import assert from 'node:assert/strict';
import {
  findBuildingLevelById,
  isLuminaA1EligibleFloor,
  LUMINA_BUILDING_LEVELS,
  LUMINA_RESIDENTIAL_FLOORS,
} from './luminaBuildingFloors';
import {
  BUILDING_CONCEPT_ASPECT,
  BUILDING_PLANE_HEIGHT,
  BUILDING_PLANE_WIDTH,
  clampBuildingPanTarget,
  findConceptFloorWorldRegion,
  LUMINA_CONCEPT_FLOOR_REGIONS_PX,
} from './luminaBuildingConceptMap';

test('building hierarchy models Basement, Ground, Floors 01..12, and Terrace in ascending vertical order', () => {
  assert.equal(LUMINA_BUILDING_LEVELS.length, 15);
  assert.equal(LUMINA_RESIDENTIAL_FLOORS.length, 12);

  assert.equal(LUMINA_BUILDING_LEVELS[0].id, 'basement');
  assert.equal(LUMINA_BUILDING_LEVELS[1].id, 'ground');
  assert.equal(LUMINA_BUILDING_LEVELS[LUMINA_BUILDING_LEVELS.length - 1].id, 'terrace');

  // Every ascending level must sit strictly higher than the previous level
  for (let i = 1; i < LUMINA_BUILDING_LEVELS.length; i++) {
    assert.ok(
      LUMINA_BUILDING_LEVELS[i].centerY > LUMINA_BUILDING_LEVELS[i - 1].centerY,
      `Level ${LUMINA_BUILDING_LEVELS[i].id} must sit above ${LUMINA_BUILDING_LEVELS[i - 1].id}`
    );
  }
});

test('only Floors 04 through 12 unlock the Lumina A(1) 3D apartment cutaway', () => {
  for (const ineligible of ['basement', 'ground', '01', '02', '03', 'terrace']) {
    assert.equal(
      isLuminaA1EligibleFloor(ineligible),
      false,
      `Floor ${ineligible} must not expose Lumina A(1)`
    );
  }

  for (const eligible of ['04', '05', '06', '07', '08', '09', '10', '11', '12']) {
    assert.equal(
      isLuminaA1EligibleFloor(eligible),
      true,
      `Floor ${eligible} must unlock Lumina A(1)`
    );
    const level = findBuildingLevelById(eligible);
    assert.equal(level?.a1FloorCode, eligible);
  }
});

test('calibrated exterior concept regions cover all 15 levels in non-overlapping ascending order', () => {
  assert.equal(LUMINA_CONCEPT_FLOOR_REGIONS_PX.length, 15);
  assert.ok(Math.abs(BUILDING_PLANE_WIDTH / BUILDING_PLANE_HEIGHT - BUILDING_CONCEPT_ASPECT) < 1e-6);

  for (let i = 0; i < LUMINA_BUILDING_LEVELS.length; i++) {
    const level = LUMINA_BUILDING_LEVELS[i];
    const px = LUMINA_CONCEPT_FLOOR_REGIONS_PX[i];
    assert.equal(px.id, level.id);
    assert.ok(px.xLeft < px.xSpine && px.xSpine < px.xRight);
    assert.ok(px.yBotSpine > px.yTopSpine);

    if (i > 0) {
      const below = LUMINA_CONCEPT_FLOOR_REGIONS_PX[i - 1];
      assert.ok(
        px.yBotSpine <= below.yTopSpine,
        `Concept floor ${px.id} must sit cleanly above ${below.id}`
      );
    }

    const world = findConceptFloorWorldRegion(level.id);
    assert.ok(world, `Expected world concept region for ${level.id}`);
    assert.ok(
      Math.abs(world.badgeAnchorWorld[0]) <= BUILDING_PLANE_WIDTH / 2 &&
        Math.abs(world.badgeAnchorWorld[1]) <= BUILDING_PLANE_HEIGHT / 2
    );
  }

  // Floor 08 matches the highlighted reference story band on lumina_3d_building_concept.png
  const floor08 = LUMINA_CONCEPT_FLOOR_REGIONS_PX.find((r) => r.id === '08');
  assert.ok(floor08);
  assert.ok(floor08.yTopSpine <= 360 && floor08.yBotSpine >= 390);

  const [cx, cy] = clampBuildingPanTarget(12, -10);
  assert.equal(cx, 2.2);
  assert.equal(cy, -1.4);
});
