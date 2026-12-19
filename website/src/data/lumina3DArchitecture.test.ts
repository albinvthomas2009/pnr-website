import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  cadPxToWorldMetres,
  DEFAULT_3D_HEIGHT_CONFIG,
  evaluateDayNightLighting,
  LIGHTING_PRESET_STOPS,
  LUMINA_A1_FLOORS,
  LUMINA_A1_SIMULATOR_ROOMS,
  LUMINA_A1_WALLS,
} from './lumina3DArchitecture';

test('all 15 numbered simulator rooms exist in sequential order 01..15 with valid image paths', () => {
  assert.equal(LUMINA_A1_SIMULATOR_ROOMS.length, 15);
  assert.deepEqual(
    LUMINA_A1_SIMULATOR_ROOMS.map((r) => r.number),
    ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12', '13', '14', '15']
  );

  for (const room of LUMINA_A1_SIMULATOR_ROOMS) {
    assert.ok(
      room.imageUrl.startsWith('/assets/lumina/rooms/a1/'),
      `Invalid image URL prefix for ${room.number}: ${room.imageUrl}`
    );
    const diskPath = path.join(process.cwd(), 'public', room.imageUrl);
    assert.ok(fs.existsSync(diskPath), `Missing image asset for ${room.number}: ${diskPath}`);
    assert.ok(!/type[\s-]*a\b/i.test(room.name), `Room name must not use Type A: ${room.name}`);
    assert.ok(
      room.cadRectPx.x2 > room.cadRectPx.x1 && room.cadRectPx.y2 > room.cadRectPx.y1,
      `Invalid CAD bounds for ${room.number}`
    );
  }
});

test('configurable 3D height parameters and floor selector range 04..12 are valid', () => {
  assert.equal(DEFAULT_3D_HEIGHT_CONFIG.clearHeightCm, 280);
  assert.equal(DEFAULT_3D_HEIGHT_CONFIG.floorToFloorHeightCm, 300);
  assert.ok(DEFAULT_3D_HEIGHT_CONFIG.cutawayWallHeightCm < DEFAULT_3D_HEIGHT_CONFIG.clearHeightCm);
  assert.deepEqual(LUMINA_A1_FLOORS, ['04', '05', '06', '07', '08', '09', '10', '11', '12']);
});

test('CAD to world conversion preserves real architectural aspect ratio and wall openings', () => {
  const diningTopLeft = cadPxToWorldMetres(776, 496);
  const diningBottomRight = cadPxToWorldMetres(1161, 721);
  const diningWidthM = diningBottomRight.x - diningTopLeft.x;
  const diningDepthM = diningBottomRight.z - diningTopLeft.z;

  // CAD Dining room is 555 x 330 cm -> 5.55m x 3.30m
  assert.ok(Math.abs(diningWidthM - 5.55) < 0.25, `Unexpected dining width ${diningWidthM}`);
  assert.ok(Math.abs(diningDepthM - 3.3) < 0.2, `Unexpected dining depth ${diningDepthM}`);

  assert.ok(LUMINA_A1_WALLS.length >= 16);
  for (const wall of LUMINA_A1_WALLS) {
    for (const op of wall.openings ?? []) {
      assert.ok(op.tStart >= 0 && op.tEnd <= 1 && op.tEnd > op.tStart, `Invalid opening on ${wall.id}`);
    }
  }
});

test('Day-to-Night lighting evaluator interpolates smoothly across Morning, Daylight, Sunset, Night', () => {
  assert.equal(LIGHTING_PRESET_STOPS.length, 4);

  const morning = evaluateDayNightLighting(0);
  assert.equal(morning.nearestPresetId, 'morning');
  assert.equal(morning.isDarkTheme, false);

  const daylight = evaluateDayNightLighting(0.33);
  assert.equal(daylight.nearestPresetId, 'daylight');
  assert.ok(daylight.sunIntensity > morning.sunIntensity);

  const sunset = evaluateDayNightLighting(0.67);
  assert.equal(sunset.nearestPresetId, 'sunset');
  assert.ok(sunset.interiorLightIntensity > daylight.interiorLightIntensity);

  const night = evaluateDayNightLighting(1);
  assert.equal(night.nearestPresetId, 'night');
  assert.equal(night.isDarkTheme, true);
  assert.ok(night.interiorLightIntensity > sunset.interiorLightIntensity);
  assert.ok(night.lampEmissiveIntensity > sunset.lampEmissiveIntensity);
  assert.ok(night.environmentIntensity < daylight.environmentIntensity);
  assert.ok(morning.environmentIntensity > night.environmentIntensity);
});
