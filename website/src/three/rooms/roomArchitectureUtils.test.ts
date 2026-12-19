import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeOrbitStep,
  formatRoomDimensionsLine,
  shouldShowWallForCamera,
  type RoomBoundingBox,
  type WallCutawayInput,
} from './roomArchitectureUtils';

const LIVING_BOUNDS: RoomBoundingBox = {
  halfX: 1.65,
  halfZ: 1.7,
  heightY: 2.8,
};

const NORTH_WALL: WallCutawayInput = {
  side: 'north',
  inwardNormal: [0, 0, 1],
  wallPoint: [0, 1.4, -1.7],
};

const SOUTH_WALL: WallCutawayInput = {
  side: 'south',
  inwardNormal: [0, 0, -1],
  wallPoint: [0, 1.4, 1.7],
};

test('shouldShowWallForCamera keeps all 4 walls visible when camera is inside room', () => {
  const insideCamera = { x: 0.2, y: 1.5, z: -0.6 };
  assert.equal(shouldShowWallForCamera(NORTH_WALL, insideCamera, LIVING_BOUNDS), true);
  assert.equal(shouldShowWallForCamera(SOUTH_WALL, insideCamera, LIVING_BOUNDS), true);
});

test('shouldShowWallForCamera hides only exterior walls between camera and interior', () => {
  // Camera looking from North outside (-Z) sees South, East, West walls while North wall cuts away
  const northExteriorCam = { x: 0, y: 1.9, z: -3.5 };
  assert.equal(shouldShowWallForCamera(NORTH_WALL, northExteriorCam, LIVING_BOUNDS), false);
  assert.equal(shouldShowWallForCamera(SOUTH_WALL, northExteriorCam, LIVING_BOUNDS), true);

  // Camera orbiting to South outside (+Z) restores North wall and hides South wall
  const southExteriorCam = { x: 0, y: 1.9, z: 3.5 };
  assert.equal(shouldShowWallForCamera(NORTH_WALL, southExteriorCam, LIVING_BOUNDS), true);
  assert.equal(shouldShowWallForCamera(SOUTH_WALL, southExteriorCam, LIVING_BOUNDS), false);
});

test('computeOrbitStep rotates around target and clamps zoom within room bounds', () => {
  const target = { x: 0, y: 1.0, z: 0 };
  const [nx, ny, nz] = computeOrbitStep({ x: 0, y: 1.0, z: -3.0 }, target, Math.PI / 2, 1.0, 0.9, 7.4);
  assert.ok(Math.abs(nx - -3.0) < 0.01);
  assert.ok(Math.abs(ny - 1.0) < 0.01);
  assert.ok(Math.abs(nz) < 0.01);

  // Clamp min distance
  const [zx, zy, zz] = computeOrbitStep({ x: 0, y: 1.0, z: -1.0 }, target, 0, 0.2, 0.9, 7.4);
  assert.ok(Math.hypot(zx - target.x, zy - target.y, zz - target.z) >= 0.899);
});

test('formatRoomDimensionsLine formats Living Room CAD specs accurately', () => {
  const label = formatRoomDimensionsLine({
    lengthCm: 330,
    widthCm: 340,
    areaSqM: 11.22,
    clearHeightCm: 280,
    isProvisionalHeight: true,
  });
  assert.equal(label, '330 × 340 cm · 11.22 m² · 280 cm Clear Height (Provisional)');
});
