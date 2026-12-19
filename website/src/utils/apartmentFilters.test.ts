import test from 'node:test';
import assert from 'node:assert/strict';
import {
  APARTMENT_TYPE_GROUPS,
  APARTMENT_VARIANTS,
  LUMINA_PROJECT_OVERVIEW,
} from '../data/luminaProject';
import {
  computeComparisonBarWidths,
  filterApartmentGroups,
  filterApartmentVariants,
  formatAreaSqFt,
  formatSignedSqFtDelta,
  getDefaultVariantForGroup,
} from './apartmentFilters';

test('verified architectural project data has 6 apartment variants and 11 drawing sheets', () => {
  assert.equal(LUMINA_PROJECT_OVERVIEW.drawingSheetCount, 11);
  assert.equal(APARTMENT_VARIANTS.length, 6);

  const typeAVariants = APARTMENT_VARIANTS.filter((v) => v.typeCode === 'A');
  assert.equal(typeAVariants.length, 1);
  const typeA = typeAVariants[0];
  assert.equal(typeA.floorRangeLabel, 'Typical Floor (4 to 12)');
  assert.equal(typeA.reraCarpetSqFt, 1141);
  assert.equal(typeA.exclusiveBalconySqFt, 53);
  assert.equal(typeA.plinthSqFt, 1287);
  assert.equal(typeA.superBuiltUpSqFt, 1610);

  const typeB = APARTMENT_VARIANTS.find((v) => v.typeCode === 'B');
  assert.ok(typeB);
  assert.equal(typeB.floorRangeLabel, 'Typical Floor (1 to 12)');
  assert.equal(typeB.reraCarpetSqFt, 1257);
  assert.equal(typeB.exclusiveBalconySqFt, 197);
  assert.equal(typeB.plinthSqFt, 1539);
  assert.equal(typeB.superBuiltUpSqFt, 1925);

  const typeCVariants = APARTMENT_VARIANTS.filter((v) => v.typeCode === 'C');
  assert.equal(typeCVariants.length, 4);
  assert.deepEqual(
    typeCVariants.map((v) => [
      v.reraCarpetSqFt,
      v.exclusiveBalconySqFt,
      v.plinthSqFt,
      v.superBuiltUpSqFt,
    ]),
    [
      [527, 133, 707, 884],
      [575, 85, 707, 884],
      [710, 38.32, 807, 1009],
      [840, 168, 1074, 1343],
    ]
  );
});

test('filterApartmentGroups and filterApartmentVariants filter cleanly', () => {
  assert.equal(filterApartmentGroups(APARTMENT_TYPE_GROUPS, 'ALL').length, 3);
  assert.equal(filterApartmentVariants(APARTMENT_VARIANTS, 'A').length, 1);
  assert.equal(filterApartmentVariants(APARTMENT_VARIANTS, 'B').length, 1);
  assert.equal(filterApartmentVariants(APARTMENT_VARIANTS, 'C').length, 4);
});

test('formatAreaSqFt and formatSignedSqFtDelta format values accurately', () => {
  assert.equal(formatAreaSqFt(1141), '1,141 sq. ft.');
  assert.equal(formatAreaSqFt(38.32), '38.32 sq. ft.');
  assert.equal(formatSignedSqFtDelta(0), 'Same');
  assert.equal(formatSignedSqFtDelta(315), '+315 sq. ft.');
  assert.equal(formatSignedSqFtDelta(-14.68), '−14.68 sq. ft.');
});

test('getDefaultVariantForGroup returns verified Type A Typical Floor 4 to 12', () => {
  const groupA = APARTMENT_TYPE_GROUPS.find((g) => g.typeCode === 'A');
  assert.ok(groupA);
  assert.equal(getDefaultVariantForGroup(groupA).id, 'type-a-floors-4-12');
});

test('computeComparisonBarWidths scales bars relative to larger area', () => {
  assert.deepEqual(computeComparisonBarWidths(1141, 1257), {
    leftPct: 90.8,
    rightPct: 100,
  });
  assert.deepEqual(computeComparisonBarWidths(0, 0), {
    leftPct: 0,
    rightPct: 0,
  });
});

test('Type A highlights reflect 3 bedrooms and all room hotspots have label anchors', () => {
  const typeA = APARTMENT_VARIANTS.find((v) => v.typeCode === 'A');
  assert.ok(typeA);
  assert.ok(
    typeA.drawingHighlights.some((h) =>
      h.includes('Three bedrooms with dedicated Dress areas and attached Toilets')
    )
  );
  for (const variant of APARTMENT_VARIANTS) {
    for (const room of variant.rooms) {
      if (room.hotspotPolygon) {
        assert.ok(room.hotspotLabelPoint, `${variant.id} ${room.id} missing hotspotLabelPoint`);
      }
    }
  }
});
