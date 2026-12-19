import type { BuildingLevelId } from './luminaBuildingFloors';

export const BUILDING_CONCEPT_IMAGE_PATH = `${import.meta.env.BASE_URL}assets/lumina/exterior/lumina_3d_building_concept.png`;
export const BUILDING_CONCEPT_IMAGE_WIDTH_PX = 1672;
export const BUILDING_CONCEPT_IMAGE_HEIGHT_PX = 941;
export const BUILDING_CONCEPT_ASPECT =
  BUILDING_CONCEPT_IMAGE_WIDTH_PX / BUILDING_CONCEPT_IMAGE_HEIGHT_PX;

export const BUILDING_PLANE_HEIGHT = 10;
export const BUILDING_PLANE_WIDTH = BUILDING_PLANE_HEIGHT * BUILDING_CONCEPT_ASPECT;
export const BUILDING_DUSK_BACKGROUND_HEX = '#1B2336';

export interface FloorChevronRegionPx {
  id: BuildingLevelId;
  xLeft: number;
  xSpine: number;
  xRight: number;
  yTopLeft: number;
  yTopSpine: number;
  yTopRight: number;
  yBotLeft: number;
  yBotSpine: number;
  yBotRight: number;
}

export interface FloorChevronRegionWorld {
  id: BuildingLevelId;
  leftX: number;
  spineX: number;
  rightX: number;
  topLeftY: number;
  topSpineY: number;
  topRightY: number;
  botLeftY: number;
  botSpineY: number;
  botRightY: number;
  centerWorld: [number, number, number];
  badgeAnchorWorld: [number, number, number];
}

const TOWER_X_LEFT = 652;
const TOWER_X_SPINE = 896;
const TOWER_X_RIGHT = 1070;

const PODIUM_X_LEFT = 564;
const PODIUM_X_SPINE = 896;
const PODIUM_X_RIGHT = 1170;

/**
 * Calibrated floor hit & highlight chevron regions in native pixel coordinates
 * (1672 x 941) matching /public/assets/lumina/exterior/lumina_3d_building_concept.png.
 * Listed in ascending vertical order from Basement through Terrace.
 */
export const LUMINA_CONCEPT_FLOOR_REGIONS_PX: FloorChevronRegionPx[] = [
  {
    id: 'basement',
    xLeft: 582,
    xSpine: PODIUM_X_SPINE,
    xRight: 1158,
    yTopLeft: 852,
    yTopSpine: 878,
    yTopRight: 864,
    yBotLeft: 884,
    yBotSpine: 914,
    yBotRight: 894,
  },
  {
    id: 'ground',
    xLeft: PODIUM_X_LEFT,
    xSpine: PODIUM_X_SPINE,
    xRight: PODIUM_X_RIGHT,
    yTopLeft: 714,
    yTopSpine: 724,
    yTopRight: 738,
    yBotLeft: 852,
    yBotSpine: 878,
    yBotRight: 864,
  },
  {
    id: '01',
    xLeft: TOWER_X_LEFT,
    xSpine: TOWER_X_SPINE,
    xRight: TOWER_X_RIGHT,
    yTopLeft: 670,
    yTopSpine: 677,
    yTopRight: 691,
    yBotLeft: 714,
    yBotSpine: 724,
    yBotRight: 738,
  },
  {
    id: '02',
    xLeft: TOWER_X_LEFT,
    xSpine: TOWER_X_SPINE,
    xRight: TOWER_X_RIGHT,
    yTopLeft: 625,
    yTopSpine: 631,
    yTopRight: 643,
    yBotLeft: 670,
    yBotSpine: 677,
    yBotRight: 691,
  },
  {
    id: '03',
    xLeft: TOWER_X_LEFT,
    xSpine: TOWER_X_SPINE,
    xRight: TOWER_X_RIGHT,
    yTopLeft: 581,
    yTopSpine: 584,
    yTopRight: 596,
    yBotLeft: 625,
    yBotSpine: 631,
    yBotRight: 643,
  },
  {
    id: '04',
    xLeft: TOWER_X_LEFT,
    xSpine: TOWER_X_SPINE,
    xRight: TOWER_X_RIGHT,
    yTopLeft: 537,
    yTopSpine: 538,
    yTopRight: 549,
    yBotLeft: 581,
    yBotSpine: 584,
    yBotRight: 596,
  },
  {
    id: '05',
    xLeft: TOWER_X_LEFT,
    xSpine: TOWER_X_SPINE,
    xRight: TOWER_X_RIGHT,
    yTopLeft: 493,
    yTopSpine: 491,
    yTopRight: 502,
    yBotLeft: 537,
    yBotSpine: 538,
    yBotRight: 549,
  },
  {
    id: '06',
    xLeft: TOWER_X_LEFT,
    xSpine: TOWER_X_SPINE,
    xRight: TOWER_X_RIGHT,
    yTopLeft: 448,
    yTopSpine: 445,
    yTopRight: 454,
    yBotLeft: 493,
    yBotSpine: 491,
    yBotRight: 502,
  },
  {
    id: '07',
    xLeft: TOWER_X_LEFT,
    xSpine: TOWER_X_SPINE,
    xRight: TOWER_X_RIGHT,
    yTopLeft: 404,
    yTopSpine: 398,
    yTopRight: 407,
    yBotLeft: 448,
    yBotSpine: 445,
    yBotRight: 454,
  },
  {
    id: '08',
    xLeft: TOWER_X_LEFT,
    xSpine: TOWER_X_SPINE,
    xRight: TOWER_X_RIGHT,
    yTopLeft: 366,
    yTopSpine: 353,
    yTopRight: 370,
    yBotLeft: 404,
    yBotSpine: 398,
    yBotRight: 407,
  },
  {
    id: '09',
    xLeft: TOWER_X_LEFT,
    xSpine: TOWER_X_SPINE,
    xRight: TOWER_X_RIGHT,
    yTopLeft: 318,
    yTopSpine: 301,
    yTopRight: 320,
    yBotLeft: 366,
    yBotSpine: 353,
    yBotRight: 370,
  },
  {
    id: '10',
    xLeft: TOWER_X_LEFT,
    xSpine: TOWER_X_SPINE,
    xRight: TOWER_X_RIGHT,
    yTopLeft: 268,
    yTopSpine: 247,
    yTopRight: 268,
    yBotLeft: 318,
    yBotSpine: 301,
    yBotRight: 320,
  },
  {
    id: '11',
    xLeft: TOWER_X_LEFT,
    xSpine: TOWER_X_SPINE,
    xRight: TOWER_X_RIGHT,
    yTopLeft: 216,
    yTopSpine: 191,
    yTopRight: 214,
    yBotLeft: 268,
    yBotSpine: 247,
    yBotRight: 268,
  },
  {
    id: '12',
    xLeft: TOWER_X_LEFT,
    xSpine: TOWER_X_SPINE,
    xRight: TOWER_X_RIGHT,
    yTopLeft: 162,
    yTopSpine: 132,
    yTopRight: 158,
    yBotLeft: 216,
    yBotSpine: 191,
    yBotRight: 214,
  },
  {
    id: 'terrace',
    xLeft: TOWER_X_LEFT,
    xSpine: TOWER_X_SPINE,
    xRight: TOWER_X_RIGHT,
    yTopLeft: 48,
    yTopSpine: 52,
    yTopRight: 162,
    yBotLeft: 162,
    yBotSpine: 132,
    yBotRight: 158,
  },
];

export function conceptPixelToWorldXY(px: number, py: number): [number, number] {
  const u = px / BUILDING_CONCEPT_IMAGE_WIDTH_PX;
  const v = py / BUILDING_CONCEPT_IMAGE_HEIGHT_PX;
  return [(u - 0.5) * BUILDING_PLANE_WIDTH, (0.5 - v) * BUILDING_PLANE_HEIGHT];
}

export function getFloorConceptWorldRegion(
  region: FloorChevronRegionPx
): FloorChevronRegionWorld {
  const [leftX, topLeftY] = conceptPixelToWorldXY(region.xLeft, region.yTopLeft);
  const [spineX, topSpineY] = conceptPixelToWorldXY(region.xSpine, region.yTopSpine);
  const [rightX, topRightY] = conceptPixelToWorldXY(region.xRight, region.yTopRight);
  const [, botLeftY] = conceptPixelToWorldXY(region.xLeft, region.yBotLeft);
  const [, botSpineY] = conceptPixelToWorldXY(region.xSpine, region.yBotSpine);
  const [, botRightY] = conceptPixelToWorldXY(region.xRight, region.yBotRight);

  const midRightY = (topRightY + botRightY) / 2;
  const midSpineY = (topSpineY + botSpineY) / 2;

  return {
    id: region.id,
    leftX,
    spineX,
    rightX,
    topLeftY,
    topSpineY,
    topRightY,
    botLeftY,
    botSpineY,
    botRightY,
    centerWorld: [spineX, midSpineY, 0.04],
    badgeAnchorWorld: [rightX + 1.25, midRightY, 0.05],
  };
}

export const LUMINA_CONCEPT_FLOOR_REGIONS_WORLD: FloorChevronRegionWorld[] =
  LUMINA_CONCEPT_FLOOR_REGIONS_PX.map(getFloorConceptWorldRegion);

const WORLD_REGION_MAP = new Map<BuildingLevelId, FloorChevronRegionWorld>(
  LUMINA_CONCEPT_FLOOR_REGIONS_WORLD.map((r) => [r.id, r])
);

export function findConceptFloorWorldRegion(
  levelId: BuildingLevelId | null | undefined
): FloorChevronRegionWorld | undefined {
  if (!levelId) return undefined;
  return WORLD_REGION_MAP.get(levelId);
}

/**
 * Computes maximum camera distance for Building mode so the exterior plane
 * completely covers the viewport with no background visible on sides or top/bottom.
 */
export function getBuildingMaxDistance(aspect: number, fov: number): number {
  const halfFovRad = (fov * Math.PI) / 360;
  const tanHalfFov = Math.tan(halfFovRad);
  const limitingDim = Math.min(BUILDING_PLANE_HEIGHT, BUILDING_PLANE_WIDTH / Math.max(0.1, aspect));
  return Math.max(5.5, (limitingDim - 0.02) / (2 * tanHalfFov));
}

/**
 * Clamp camera pan target inside the building exterior plane bounds.
 * When distance, aspect, and fov are supplied, it dynamically ensures the frustum
 * edges never exceed the plane boundaries at any zoom level.
 */
export function clampBuildingPanTarget(
  targetX: number,
  targetY: number,
  zOrMaxOffsetX?: number,
  aspectOrMaxOffsetY?: number,
  fov?: number
): [number, number] {
  if (fov !== undefined && zOrMaxOffsetX !== undefined && aspectOrMaxOffsetY !== undefined) {
    const z = zOrMaxOffsetX;
    const aspect = aspectOrMaxOffsetY;
    const halfFovRad = (fov * Math.PI) / 360;
    const visibleH = 2 * z * Math.tan(halfFovRad);
    const visibleW = visibleH * aspect;
    const maxOffsetX = Math.max(0, (BUILDING_PLANE_WIDTH - visibleW) / 2);
    const maxOffsetY = Math.max(0, (BUILDING_PLANE_HEIGHT - visibleH) / 2);
    return [
      Math.min(maxOffsetX, Math.max(-maxOffsetX, targetX)),
      Math.min(maxOffsetY, Math.max(-maxOffsetY, targetY)),
    ];
  }

  const maxOffsetX = zOrMaxOffsetX ?? 2.2;
  const maxOffsetY = aspectOrMaxOffsetY ?? 1.4;
  return [
    Math.min(maxOffsetX, Math.max(-maxOffsetX, targetX)),
    Math.min(maxOffsetY, Math.max(-maxOffsetY, targetY)),
  ];
}
