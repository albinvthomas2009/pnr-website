import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TYPE_A1_PLAN,
  TYPE_A1_ROOMS,
  TYPE_A1_WALLS,
  TYPE_A1_BOUNDARY,
  WALL_THICKNESS,
  CLEAR_CEILING_HEIGHT,
} from './typeA1Plan';
import { generateBlueprintSvg } from './generateBlueprintSvg';
import { validateFloorPlan } from './validateFloorPlan';

test('Type A(1) plan contains all 15 required apartment spaces', () => {
  assert.equal(TYPE_A1_ROOMS.length, 15, 'Must contain exactly 15 rooms');

  const expectedNames = [
    'Living Room',
    'Dining Room',
    'Bedroom 1',
    'Bedroom 2',
    'Bedroom 3',
    'Kitchen',
    'Working Area',
    'Toilet 1',
    'Toilet 2',
    'Toilet 3',
    'Dressing Room 1',
    'Dressing Room 2',
    'Balcony 1',
    'Balcony 2',
    'Balcony 3',
  ];

  for (let i = 0; i < 15; i++) {
    const num = (i + 1).toString().padStart(2, '0');
    const room = TYPE_A1_ROOMS.find((r) => r.number === num);
    assert.ok(room, `Room ${num} should exist in TYPE_A1_ROOMS`);
    assert.equal(room?.name, expectedNames[i], `Room ${num} name mismatch`);
    assert.ok(room?.bounds.width > 0, `Room ${num} must have positive width`);
    assert.ok(room?.bounds.length > 0, `Room ${num} must have positive length`);
    assert.equal(room?.clearHeightStatus, 'provisional-assumption');
    assert.equal(room?.coordinatePlacementStatus, 'provisional-scaled-from-cad');
  }
});

test('Drawing-printed dimensions match CAD plate type_a_floors_4_to_12 exactly', () => {
  const verifiedMap: Record<string, { w: number; l: number }> = {
    'room-01-living': { w: 330, l: 340 },
    'room-02-dining': { w: 555, l: 330 },
    'room-03-bedroom-1': { w: 440, l: 330 },
    'room-04-bedroom-2': { w: 420, l: 330 },
    'room-05-bedroom-3': { w: 360, l: 330 },
    'room-06-kitchen': { w: 300, l: 290 },
    'room-07-working-area': { w: 300, l: 150 },
    'room-08-toilet-1': { w: 250, l: 150 },
    'room-09-toilet-2': { w: 240, l: 150 },
    'room-10-toilet-3': { w: 150, l: 205 },
    'room-11-dressing-1': { w: 190, l: 115 },
    'room-12-dressing-2': { w: 145, l: 150 },
    'room-13-balcony-1': { w: 150, l: 330 },
  };

  for (const [id, expected] of Object.entries(verifiedMap)) {
    const room = TYPE_A1_ROOMS.find((r) => r.id === id);
    assert.ok(room, `Room ${id} should exist`);
    assert.equal(room?.dimensions.widthCm, expected.w, `${id} widthCm mismatch`);
    assert.equal(room?.dimensions.lengthCm, expected.l, `${id} lengthCm mismatch`);
    assert.equal(room?.dimensions.status, 'verified-from-drawing');
  }
});

test('Provisional balconies 2 & 3, ceiling height, wall thickness & opening dimensions are strictly provisional', () => {
  const balcony2 = TYPE_A1_ROOMS.find((r) => r.id === 'room-14-balcony-2');
  const balcony3 = TYPE_A1_ROOMS.find((r) => r.id === 'room-15-balcony-3');

  assert.equal(balcony2?.status, 'provisional-requires-verification');
  assert.equal(balcony3?.status, 'provisional-requires-verification');
  assert.equal(balcony2?.featureClassification, 'provisional-exterior-projection');
  assert.equal(balcony3?.featureClassification, 'provisional-exterior-projection');
  assert.equal(WALL_THICKNESS.STATUS, 'provisional-assumption');
  assert.equal(CLEAR_CEILING_HEIGHT.STATUS, 'provisional-assumption');
  assert.equal(TYPE_A1_BOUNDARY.overallDimensionsStatus, 'provisional-scaled-from-cad');

  for (const wall of TYPE_A1_WALLS) {
    assert.equal(wall.thicknessStatus, 'provisional-assumption');
    for (const op of wall.openings) {
      assert.equal(op.positionStatus, 'verified-symbol-on-drawing');
      assert.equal(op.dimensionsStatus, 'provisional-assumption');
    }
  }
});

test('Certified RERA statistics align with architectural drawing schedule and exclude provisional projections', () => {
  assert.equal(TYPE_A1_BOUNDARY.reraCarpetSqFt, 1141);
  assert.equal(TYPE_A1_BOUNDARY.exclusiveBalconySqFt, 53);
  assert.equal(TYPE_A1_BOUNDARY.plinthSqFt, 1287);
  assert.equal(TYPE_A1_BOUNDARY.superBuiltUpSqFt, 1610);
  assert.equal(TYPE_A1_BOUNDARY.certifiedAreasStatus, 'verified-from-drawing');
});

test('Automated Category A checks pass while Category B drawing comparison remains requires-visual-inspection', () => {
  const report = validateFloorPlan(TYPE_A1_PLAN);
  for (const check of report.checks) {
    assert.equal(check.scope, 'internal-geometry');
    assert.equal(check.passed, true, `Validation check failed [${check.id}]: ${check.details}`);
  }
  assert.equal(report.isValid, true);
  assert.equal(report.errorCount, 0);

  const overlapCheck = report.checks.find((c) => c.id === 'chk-room-overlaps');
  assert.ok(overlapCheck?.details.includes('not exact arbitrary polygon intersection'));

  assert.equal(report.drawingComparisonChecks.length, 4);
  for (const item of report.drawingComparisonChecks) {
    assert.equal(item.scope, 'drawing-comparison');
    assert.equal(item.status, 'requires-visual-inspection');
    assert.equal(item.requiresVisualInspection, true);
  }
});

test('generateBlueprintSvg produces valid architectural and overlay SVGs from coordinate data', () => {
  const svg = generateBlueprintSvg(TYPE_A1_PLAN);
  assert.ok(svg.startsWith('<svg'));
  assert.ok(svg.endsWith('</svg>'));
  for (const room of TYPE_A1_ROOMS) {
    assert.ok(svg.includes(`id="${room.id}"`), `SVG missing ${room.id}`);
  }
  assert.ok(svg.includes('PROVISIONAL PROJECTION'));
  assert.ok(svg.includes('id="compass"'));
  assert.ok(svg.includes('id="scale-bar"'));
  assert.ok(svg.includes('id="title-block"'));

  const overlaySvg = generateBlueprintSvg(TYPE_A1_PLAN, {
    theme: 'overlay-vector',
    showTitleBlock: false,
    showGrid: false,
  });
  assert.ok(overlaySvg.startsWith('<svg'));
  assert.ok(!overlaySvg.includes('id="title-block"'));
  assert.ok(svg.includes('id="architectural-details-layer"'));
  assert.ok(svg.includes('id="detail-kitchen-warea-counter"'));
  assert.ok(svg.includes('id="detail-balcony1-ne-shaft-nib"'));
  assert.ok(svg.includes('Solid Parapet railing-balcony1-west'));
});

test('Confirmed CAD alignment corrections are reflected in walls, openings, and details', () => {
  const wallById = new Map(TYPE_A1_WALLS.map((w) => [w.id, w]));
  const allOpenings = TYPE_A1_WALLS.flatMap((w) => w.openings);
  const opById = new Map(allOpenings.map((o) => [o.id, o]));

  // 1. Toilet 1 door moved to Bed 1 / Toilet 1 divider swinging east into Toilet 1
  const t1Door = opById.get('door-dress1-toilet1');
  assert.equal(t1Door?.wallId, 'w-int-bed1-toilet1');
  assert.equal(t1Door?.swingDirection, 'east-hinge-south');
  assert.equal(wallById.get('w-int-toilet1-dress1')?.openings.length, 0);

  // 2. Dress 1 non-structural alcove partitions
  assert.equal(wallById.get('w-int-dress1-east')?.wallKind, 'non-structural-alcove');
  assert.equal(wallById.get('w-int-dress1-south')?.wallKind, 'non-structural-alcove');
  assert.equal(wallById.get('w-int-dress1-vanity-west')?.wallKind, 'non-structural-alcove');

  // 3. Kitchen / Working Area open circulation (no masonry divider) + counter detail
  assert.equal(wallById.get('w-int-kitchen-warea'), undefined);
  assert.equal(opById.get('arch-kitchen-warea'), undefined);
  assert.ok(
    TYPE_A1_PLAN.architecturalDetails?.some(
      (d) => d.id === 'detail-kitchen-warea-counter' && d.kind === 'counter-line'
    )
  );

  // 4, 7, 8, 9. Window positions shifted to CAD-scaled spans
  assert.equal(opById.get('win-kitchen-east')?.start.y, 277);
  assert.equal(opById.get('win-kitchen-east')?.end.y, 367);
  assert.equal(opById.get('win-bed1-north')?.start.x, 349);
  assert.equal(opById.get('win-bed1-north')?.end.x, 467);
  assert.equal(opById.get('win-bed1-west')?.start.y, 167);
  assert.equal(opById.get('win-bed1-west')?.end.y, 320);
  assert.equal(opById.get('win-bed3-west')?.start.y, 870);
  assert.equal(opById.get('win-bed3-west')?.end.y, 1052);

  // 5. Dress 2 / Toilet 2 door aligned & east-hinge-north swing
  const t2Door = opById.get('door-dress2-toilet2');
  assert.equal(t2Door?.start.y, 618);
  assert.equal(t2Door?.end.y, 688);
  assert.equal(t2Door?.swingDirection, 'east-hinge-north');

  // 6. Bedroom 2 SE eastward step to x=1298
  assert.equal(wallById.get('w-ext-east-bed2')?.end.y, 1025);
  assert.equal(wallById.get('w-ext-bed2-alcove-step')?.end.x, 1298);
  assert.equal(wallById.get('w-ext-east-bed2-south')?.end.y, 1104);

  // 10. Balcony 1 solid parapet & NE shaft nib
  assert.equal(opById.get('railing-balcony1-west')?.kind, 'parapet');
  assert.equal(opById.get('door-dining-balcony1')?.wallId, 'w-int-dining-balcony1');
  assert.ok(
    TYPE_A1_PLAN.architecturalDetails?.some(
      (d) => d.id === 'detail-balcony1-ne-shaft-nib' && d.kind === 'shaft-nib'
    )
  );
});

