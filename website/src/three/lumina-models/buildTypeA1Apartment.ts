/**
 * ============================================================================
 * THE LUMINA — PROCEDURAL 3D TYPE A(1) APARTMENT GENERATOR
 * ============================================================================
 * Generates genuine 3D Three.js architectural geometry directly from the
 * audited CAD coordinate data in `typeA1Plan.ts`.
 *
 * Scale & Coordinate Convention:
 *  - 1 Three.js unit = 1 metre (cm * 0.01)
 *  - +X = Plan-East (+X in typeA1Plan.ts)
 *  - +Z = Plan-South (+Y in typeA1Plan.ts)
 *  - +Y = Vertical height above structural slab soffit (Y=0)
 *  - Finished Floor Level (FFL) = 0.16 m (16 cm structural slab beneath)
 *  - Clear ceiling height = 2.80 m (provisional assumption from CLEAR_CEILING_HEIGHT)
 * ============================================================================
 */

import * as THREE from 'three';
import {
  CLEAR_CEILING_HEIGHT,
  TYPE_A1_PLAN,
  type ArchitecturalDetailFeature,
  type Point2D,
  type RoomSpaceSpec,
  type TypeA1FloorPlanData,
  type VerificationStatus,
  type WallOpeningSpec,
  type WallSegmentSpec,
} from './floorPlans/typeA1Plan';
import {
  createDollhouseMaterialPalette,
  type DollhouseMaterialPalette,
} from './proceduralMaterials';
import { buildRoomFurnishingsGroup } from './buildRoomFurnishings';

export const CM_TO_M = 0.01;
export const SLAB_THICKNESS_M = 0.16;
export const FLOOR_FINISH_THICKNESS_M = 0.012;
export const ALCOVE_PARTITION_THICKNESS_M = 0.06;

export interface BuildTypeA1ApartmentOptions {
  data?: TypeA1FloorPlanData;
  includeProvisionalProjections?: boolean;
  includeFurnishings?: boolean;
  includeCeiling?: boolean;
  doorOpenAngleDeg?: number;
  castShadows?: boolean;
  receiveShadows?: boolean;
}

export type ApartmentRegistryKind = 'slab' | 'room' | 'wall' | 'opening' | 'detail';

export interface TypeA1ApartmentRegistryItem {
  id: string;
  name: string;
  kind: ApartmentRegistryKind;
  category: string;
  verificationStatus: VerificationStatus;
  provisional: boolean;
  walkableConfirmed?: boolean;
  dimensionsLabel: string;
  notes: string;
  object: THREE.Object3D;
}

export interface BuiltTypeA1Apartment {
  group: THREE.Group;
  roomsGroup: THREE.Group;
  wallsGroup: THREE.Group;
  openingsGroup: THREE.Group;
  detailsGroup: THREE.Group;
  ceilingGroup: THREE.Group;
  furnishingGroups: THREE.Group[];
  registry: Map<string, TypeA1ApartmentRegistryItem>;
  items: TypeA1ApartmentRegistryItem[];
  bounds: THREE.Box3;
  centerCm: Point2D;
  scaleMetersPerCm: number;
  finishedFloorY: number;
  clearHeightM: number;
  geometryStats: {
    roomCount: number;
    wallCount: number;
    openingCount: number;
    detailCount: number;
    meshCount: number;
    unresolvedNotes: string[];
  };
  registerDisposable: (resource: { dispose: () => void }) => void;
  dispose: () => void;
}

export interface DoorSwingSpec {
  hingeX: number;
  hingeZ: number;
  leafDirX: number;
  leafDirZ: number;
  rotationY: number;
  openTipX: number;
  openTipZ: number;
}

/**
 * Pure helper computing exact 3D door hinge world XZ position and Y-rotation
 * matching the CAD `swingDirection` convention:
 *   +X = East, -X = West, +Z = South, -Z = North
 */
export function computeDoorSwingSpec(
  op: WallOpeningSpec,
  centerCm: Point2D,
  openAngleRad: number,
  leafLengthM: number
): DoorSwingSpec {
  const x1 = (Math.min(op.start.x, op.end.x) - centerCm.x) * CM_TO_M;
  const x2 = (Math.max(op.start.x, op.end.x) - centerCm.x) * CM_TO_M;
  const z1 = (Math.min(op.start.y, op.end.y) - centerCm.y) * CM_TO_M;
  const z2 = (Math.max(op.start.y, op.end.y) - centerCm.y) * CM_TO_M;

  const isHorizontal = Math.abs(op.end.x - op.start.x) >= Math.abs(op.end.y - op.start.y);
  const swing = op.swingDirection ?? 'north-hinge-west';

  if (isHorizontal) {
    const z = (z1 + z2) / 2;
    const hingeAtWest = swing.includes('hinge-west');
    const swingNorth = swing.startsWith('north');
    const hingeX = hingeAtWest ? x1 : x2;
    const closedDirX = hingeAtWest ? 1 : -1;
    // Standard Three.js rotateY(theta): (dx, 0, dz) -> (dx*cos(t) + dz*sin(t), 0, -dx*sin(t) + dz*cos(t))
    // For dz=0: z' = -closedDirX * sin(theta). North is -Z, South is +Z.
    const desiredZSign = swingNorth ? -1 : 1;
    const signTheta = closedDirX * desiredZSign < 0 ? 1 : -1;
    const rotationY = signTheta * openAngleRad;
    const cosT = Math.cos(rotationY);
    const sinT = Math.sin(rotationY);
    const leafDirX = closedDirX * cosT;
    const leafDirZ = -closedDirX * sinT;

    return {
      hingeX,
      hingeZ: z,
      leafDirX,
      leafDirZ,
      rotationY,
      openTipX: hingeX + leafDirX * leafLengthM,
      openTipZ: z + leafDirZ * leafLengthM,
    };
  }

  const x = (x1 + x2) / 2;
  const hingeAtNorth = swing.includes('hinge-north');
  const swingEast = swing.startsWith('east');
  const hingeZ = hingeAtNorth ? z1 : z2;
  const closedDirZ = hingeAtNorth ? 1 : -1;
  // For dx=0: x' = closedDirZ * sin(theta). East is +X, West is -X.
  const desiredXSign = swingEast ? 1 : -1;
  const signTheta = closedDirZ * desiredXSign > 0 ? 1 : -1;
  const rotationY = signTheta * openAngleRad;
  const cosT = Math.cos(rotationY);
  const sinT = Math.sin(rotationY);
  const leafDirX = closedDirZ * sinT;
  const leafDirZ = closedDirZ * cosT;

  return {
    hingeX: x,
    hingeZ,
    leafDirX,
    leafDirZ,
    rotationY,
    openTipX: x + leafDirX * leafLengthM,
    openTipZ: hingeZ + leafDirZ * leafLengthM,
  };
}

function createExtrudedPolygonY(
  polygonCm: Point2D[],
  centerCm: Point2D,
  yBottomM: number,
  heightM: number
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  polygonCm.forEach((pt, idx) => {
    const sx = (pt.x - centerCm.x) * CM_TO_M;
    // Shape uses -zM so rotateX(-PI/2) maps (sx, sy, sz) -> (sx, sz, -sy) = (xM, yM, +zM)
    const sy = -((pt.y - centerCm.y) * CM_TO_M);
    if (idx === 0) shape.moveTo(sx, sy);
    else shape.lineTo(sx, sy);
  });
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: heightM,
    bevelEnabled: false,
    curveSegments: 1,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, yBottomM, 0);
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

function roomMaterialFor(room: RoomSpaceSpec, mats: DollhouseMaterialPalette): THREE.MeshStandardMaterial {
  switch (room.category) {
    case 'living':
    case 'dining':
      return mats.floorLivingDiningMarble;
    case 'bedroom':
      return mats.floorBedroomOak;
    case 'dressing':
      return mats.floorDressingOak;
    case 'kitchen':
      return mats.floorKitchenTile;
    case 'utility':
      return mats.floorUtilityTile;
    case 'toilet':
      return mats.floorBathTile;
    case 'balcony':
      return room.featureClassification === 'provisional-exterior-projection'
        ? mats.provisionalProjectionFill
        : mats.floorBalconyDeck;
    default:
      return mats.floorLivingDiningMarble;
  }
}

interface WallTrimInfo {
  trimStartM: number;
  trimEndM: number;
}

/**
 * Resolves exact endpoint trimming for orthogonal walls so L-corners and T-junctions
 * meet cleanly without missing corner notches or overlapping coplanar wall tops.
 */
function computeWallCornerTrims(walls: WallSegmentSpec[]): Map<string, WallTrimInfo> {
  const trims = new Map<string, WallTrimInfo>();
  const isHoriz = (w: WallSegmentSpec) => Math.abs(w.end.x - w.start.x) >= Math.abs(w.end.y - w.start.y);
  const effectiveThickM = (w: WallSegmentSpec) =>
    w.wallKind === 'non-structural-alcove' ? ALCOVE_PARTITION_THICKNESS_M : w.thicknessCm * CM_TO_M;

  for (const wall of walls) {
    const horiz = isHoriz(wall);
    const tSelfHalf = effectiveThickM(wall) / 2;

    if (horiz) {
      // Horizontal walls square off L-corners at their endpoints if a vertical wall starts/ends there.
      // Exception: if a T-junction perpendicular vertical wall runs THROUGH that endpoint (Interior -> Spine/Exterior),
      // butt flush against the through-wall inner face (-perpHalf) to avoid overlapping!
      const y = wall.start.y;
      const xStart = Math.min(wall.start.x, wall.end.x);
      const xEnd = Math.max(wall.start.x, wall.end.x);

      const endpointAdjust = (px: number, dirToWallSign: 1 | -1): number => {
        let extendCm = 0;
        for (const other of walls) {
          if (other.id === wall.id || isHoriz(other)) continue;
          const ox = other.start.x;
          const oy1 = Math.min(other.start.y, other.end.y);
          const oy2 = Math.max(other.start.y, other.end.y);
          if (Math.abs(ox - px) > 1.5) continue;

          const otherHalfM = effectiveThickM(other) / 2;
          const otherHalfCm = otherHalfM / CM_TO_M;
          const strictInsideOther = y > oy1 + 1.5 && y < oy2 - 1.5;
          if (strictInsideOther) {
            // Other vertical wall passes continuously through this X -> butt flush against it (shorten by otherHalf)
            return -otherHalfM;
          }
          // Check if vertical ends at this corner AND we are exterior/continuing corner
          if (Math.abs(oy1 - y) <= 1.5 || Math.abs(oy2 - y) <= 1.5) {
            // Square off L-corner outward only if there is no horizontal extension further past px
            const hasHorizontalContinuation = walls.some((h2) => {
              if (h2.id === wall.id || !isHoriz(h2)) return false;
              if (Math.abs(h2.start.y - y) > 1.5) return false;
              const hx1 = Math.min(h2.start.x, h2.end.x);
              const hx2 = Math.max(h2.start.x, h2.end.x);
              return dirToWallSign === 1 ? hx1 < px - 1.5 && hx2 >= px - 1.5 : hx2 > px + 1.5 && hx1 <= px + 1.5;
            });
            if (!hasHorizontalContinuation) {
              // Special case: w-int-toilet1-dress1 starts at (546, 236) where w-int-bed1-toilet1 ends from above:
              // let w-int-bed1-toilet1 extend through the corner so door-dress1-toilet1 (y=161..233) keeps bottom clearance!
              if (wall.id === 'w-int-toilet1-dress1' && px === 546) {
                return -otherHalfM;
              }
              extendCm = Math.max(extendCm, otherHalfCm);
            }
          }
        }
        void tSelfHalf;
        return extendCm * CM_TO_M;
      };

      const extLeft = endpointAdjust(xStart, 1);
      const extRight = endpointAdjust(xEnd, -1);
      trims.set(wall.id, { trimStartM: -extLeft, trimEndM: -extRight });
    } else {
      // Vertical walls butt flush against perpendicular horizontal walls at their start/end
      const x = wall.start.x;
      const yStart = Math.min(wall.start.y, wall.end.y);
      const yEnd = Math.max(wall.start.y, wall.end.y);

      const buttTrim = (py: number, atTop: boolean): number => {
        for (const other of walls) {
          if (other.id === wall.id || !isHoriz(other)) continue;
          const oy = other.start.y;
          const ox1 = Math.min(other.start.x, other.end.x);
          const ox2 = Math.max(other.start.x, other.end.x);
          if (Math.abs(oy - py) > 5.0) continue; // handles minor (1100 vs 1104) offset
          if (x < ox1 - 1.5 || x > ox2 + 1.5) continue;

          // Keep w-int-bed1-toilet1 ending cleanly at y=236 so door-dress1-toilet1 (161..233) is never clipped
          if (wall.id === 'w-int-bed1-toilet1' && !atTop) {
            return -(effectiveThickM(other) / 2);
          }

          const otherHalfM = effectiveThickM(other) / 2;
          // At y=1100 vs y=1104 for w-ext-east-toilet3: step down past w-ext-south-main bottom face (1114)
          if (atTop && Math.abs(py - 1100) <= 1.5 && Math.abs(oy - 1104) <= 1.5) {
            return 0.04 + otherHalfM;
          }
          return otherHalfM;
        }
        return 0;
      };

      const topTrim = buttTrim(yStart, true);
      const botTrim = buttTrim(yEnd, false);
      trims.set(wall.id, { trimStartM: topTrim, trimEndM: botTrim });
    }
  }

  return trims;
}

function addBoxMesh(
  parent: THREE.Object3D,
  name: string,
  w: number,
  h: number,
  d: number,
  x: number,
  yCenter: number,
  z: number,
  material: THREE.Material,
  shadowOpts: { cast: boolean; receive: boolean },
  geometriesToDispose: THREE.BufferGeometry[],
  userData?: Record<string, unknown>
): THREE.Mesh {
  const geo = new THREE.BoxGeometry(w, h, d);
  geometriesToDispose.push(geo);
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = name;
  mesh.position.set(x, yCenter, z);
  mesh.castShadow = shadowOpts.cast;
  mesh.receiveShadow = shadowOpts.receive;
  if (userData) Object.assign(mesh.userData, userData);
  parent.add(mesh);
  return mesh;
}

function pointInPolygonCm(px: number, py: number, polygon: Point2D[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x;
    const yi = polygon[i].y;
    const xj = polygon[j].x;
    const yj = polygon[j].y;
    const intersect = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function buildWallWithOpenings(
  wall: WallSegmentSpec,
  trim: WallTrimInfo,
  centerCm: Point2D,
  boundaryPolygonCm: Point2D[],
  clearHeightM: number,
  mats: DollhouseMaterialPalette,
  shadowOpts: { cast: boolean; receive: boolean },
  geometries: THREE.BufferGeometry[]
): THREE.Group {
  const wallGroup = new THREE.Group();
  wallGroup.name = wall.id;
  wallGroup.userData = {
    id: wall.id,
    name: wall.name,
    kind: 'wall',
    isExterior: wall.isExterior,
    wallKind: wall.wallKind ?? (wall.isExterior ? 'exterior' : 'interior-partition'),
    thicknessCm:
      wall.wallKind === 'non-structural-alcove'
        ? ALCOVE_PARTITION_THICKNESS_M / CM_TO_M
        : wall.thicknessCm,
    thicknessStatus: wall.thicknessStatus,
    placementStatus: wall.placementStatus,
  };

  const isHoriz = Math.abs(wall.end.x - wall.start.x) >= Math.abs(wall.end.y - wall.start.y);
  const thickM =
    wall.wallKind === 'non-structural-alcove'
      ? ALCOVE_PARTITION_THICKNESS_M
      : wall.thicknessCm * CM_TO_M;

  const mat = wall.isExterior
    ? mats.wallExteriorPlaster
    : wall.wallKind === 'non-structural-alcove'
      ? mats.wallAlcovePartition
      : mats.wallInteriorPlaster;

  const uMinRaw = isHoriz
    ? (Math.min(wall.start.x, wall.end.x) - centerCm.x) * CM_TO_M
    : (Math.min(wall.start.y, wall.end.y) - centerCm.y) * CM_TO_M;
  const uMaxRaw = isHoriz
    ? (Math.max(wall.start.x, wall.end.x) - centerCm.x) * CM_TO_M
    : (Math.max(wall.start.y, wall.end.y) - centerCm.y) * CM_TO_M;

  const vFixed = isHoriz
    ? (wall.start.y - centerCm.y) * CM_TO_M
    : (wall.start.x - centerCm.x) * CM_TO_M;

  const uStart = uMinRaw + trim.trimStartM;
  const uEnd = uMaxRaw - trim.trimEndM;

  const wallHeight =
    wall.wallKind === 'non-structural-alcove' ? clearHeightM * 0.92 : clearHeightM;

  const sortedOpenings = [...wall.openings]
    .map((op) => {
      const a = isHoriz
        ? (Math.min(op.start.x, op.end.x) - centerCm.x) * CM_TO_M
        : (Math.min(op.start.y, op.end.y) - centerCm.y) * CM_TO_M;
      const b = isHoriz
        ? (Math.max(op.start.x, op.end.x) - centerCm.x) * CM_TO_M
        : (Math.max(op.start.y, op.end.y) - centerCm.y) * CM_TO_M;
      return { op, u0: Math.max(uStart, a), u1: Math.min(uEnd, b) };
    })
    .filter((entry) => entry.u1 - entry.u0 > 0.01)
    .sort((a, b) => a.u0 - b.u0);

  const ySkirtBase = SLAB_THICKNESS_M + FLOOR_FINISH_THICKNESS_M;
  const skirtHeight = 0.075;
  const skirtDepth = 0.012;

  const addWallSpan = (
    segName: string,
    segU0: number,
    segU1: number,
    yLow: number,
    yHigh: number,
    options: { addCap?: boolean; addSkirting?: boolean } = {}
  ) => {
    const len = segU1 - segU0;
    const h = yHigh - yLow;
    if (len <= 0.002 || h <= 0.002) return;
    const uMid = (segU0 + segU1) / 2;
    const yMid = (yLow + yHigh) / 2;
    const w = isHoriz ? len : thickM;
    const d = isHoriz ? thickM : len;
    const x = isHoriz ? uMid : vFixed;
    const z = isHoriz ? vFixed : uMid;
    addBoxMesh(wallGroup, segName, w, h, d, x, yMid, z, mat, shadowOpts, geometries, {
      parentWallId: wall.id,
    });

    // Clean architectural dollhouse cut-section wall cap
    if (options.addCap) {
      addBoxMesh(
        wallGroup,
        `${segName}_cap`,
        w + 0.004,
        0.014,
        d + 0.004,
        x,
        yHigh + 0.007,
        z,
        mats.wallCutCap,
        { cast: false, receive: shadowOpts.receive },
        geometries
      );
    }

    // Subtle walnut floor skirting trim exclusively on interior-facing wall sides
    if (options.addSkirting && len > 0.24 && wall.wallKind !== 'non-structural-alcove') {
      const skirtLen = Math.max(0.04, len - 0.16);
      const uMidCm = uMid / CM_TO_M + (isHoriz ? centerCm.x : centerCm.y);
      const vCm = vFixed / CM_TO_M + (isHoriz ? centerCm.y : centerCm.x);
      const probeCm = 24;
      const negInside = isHoriz
        ? pointInPolygonCm(uMidCm, vCm - probeCm, boundaryPolygonCm)
        : pointInPolygonCm(vCm - probeCm, uMidCm, boundaryPolygonCm);
      const posInside = isHoriz
        ? pointInPolygonCm(uMidCm, vCm + probeCm, boundaryPolygonCm)
        : pointInPolygonCm(vCm + probeCm, uMidCm, boundaryPolygonCm);

      const addFaceSkirt = (suffix: string, sign: 1 | -1) => {
        const offset = sign * (thickM / 2 + skirtDepth / 2);
        const sx = isHoriz ? uMid : vFixed + offset;
        const sz = isHoriz ? vFixed + offset : uMid;
        const sw = isHoriz ? skirtLen : skirtDepth;
        const sd = isHoriz ? skirtDepth : skirtLen;
        addBoxMesh(
          wallGroup,
          `${segName}_skirting_${suffix}`,
          sw,
          skirtHeight,
          sd,
          sx,
          ySkirtBase + skirtHeight / 2,
          sz,
          mats.skirtingWalnut,
          { cast: false, receive: shadowOpts.receive },
          geometries
        );
      };

      if (negInside) addFaceSkirt('neg', -1);
      if (posInside) addFaceSkirt('pos', 1);
    }
  };

  let cursor = uStart;
  let pierIdx = 0;

  for (const { op, u0, u1 } of sortedOpenings) {
    if (u0 - cursor > 0.002) {
      pierIdx += 1;
      addWallSpan(
        `${wall.id}_pier_${pierIdx}`,
        cursor,
        u0,
        SLAB_THICKNESS_M,
        SLAB_THICKNESS_M + wallHeight,
        { addCap: true, addSkirting: true }
      );
    }

    const sillM = op.sillHeightCm * CM_TO_M;
    const topM = Math.min(wallHeight, op.openingTopCm * CM_TO_M);

    // Lower solid masonry (sill wall below windows/ventilators or Balcony 1 solid parapet)
    if (sillM > 0.005) {
      addWallSpan(
        op.kind === 'parapet' ? `${wall.id}_parapet_masonry_${op.id}` : `${wall.id}_sill_${op.id}`,
        u0,
        u1,
        SLAB_THICKNESS_M,
        SLAB_THICKNESS_M + sillM,
        { addCap: false, addSkirting: op.kind !== 'parapet' }
      );
    }

    // Upper header lintel masonry above doors, windows, ventilators, sliding doors & archways
    if (op.kind !== 'parapet' && wallHeight - topM > 0.005) {
      addWallSpan(
        `${wall.id}_lintel_${op.id}`,
        u0,
        u1,
        SLAB_THICKNESS_M + topM,
        SLAB_THICKNESS_M + wallHeight,
        { addCap: true, addSkirting: false }
      );
    }

    cursor = Math.max(cursor, u1);
  }

  if (uEnd - cursor > 0.002) {
    pierIdx += 1;
    addWallSpan(
      `${wall.id}_pier_${pierIdx}`,
      cursor,
      uEnd,
      SLAB_THICKNESS_M,
      SLAB_THICKNESS_M + wallHeight,
      { addCap: true, addSkirting: true }
    );
  }

  return wallGroup;
}

function buildOpeningAssembly(
  op: WallOpeningSpec,
  wall: WallSegmentSpec,
  centerCm: Point2D,
  doorOpenAngleDeg: number,
  mats: DollhouseMaterialPalette,
  shadowOpts: { cast: boolean; receive: boolean },
  geometries: THREE.BufferGeometry[]
): THREE.Group {
  const opGroup = new THREE.Group();
  opGroup.name = op.id;
  opGroup.userData = {
    id: op.id,
    name: op.id,
    kind: 'opening',
    openingKind: op.kind,
    wallId: op.wallId,
    widthCm: op.widthCm,
    sillHeightCm: op.sillHeightCm,
    openingTopCm: op.openingTopCm,
    swingDirection: op.swingDirection,
    positionStatus: op.positionStatus,
    dimensionsStatus: op.dimensionsStatus,
    verificationNotes: op.verificationNotes,
  };

  const isHoriz = Math.abs(op.end.x - op.start.x) >= Math.abs(op.end.y - op.start.y);
  const wallThickM =
    wall.wallKind === 'non-structural-alcove'
      ? ALCOVE_PARTITION_THICKNESS_M
      : wall.thicknessCm * CM_TO_M;

  const x1 = (Math.min(op.start.x, op.end.x) - centerCm.x) * CM_TO_M;
  const x2 = (Math.max(op.start.x, op.end.x) - centerCm.x) * CM_TO_M;
  const z1 = (Math.min(op.start.y, op.end.y) - centerCm.y) * CM_TO_M;
  const z2 = (Math.max(op.start.y, op.end.y) - centerCm.y) * CM_TO_M;

  const cx = (x1 + x2) / 2;
  const cz = (z1 + z2) / 2;
  const spanM = isHoriz ? x2 - x1 : z2 - z1;

  const yFloorBase = SLAB_THICKNESS_M + FLOOR_FINISH_THICKNESS_M;
  const sillY = SLAB_THICKNESS_M + op.sillHeightCm * CM_TO_M;
  const topY = SLAB_THICKNESS_M + op.openingTopCm * CM_TO_M;

  if (op.kind === 'door') {
    const frameThick = 0.048;
    const frameDepth = wallThickM + 0.028;
    const doorHeight = topY - yFloorBase;
    const clearWidth = Math.max(0.2, spanM - frameThick * 2);

    // Threshold sill & door frame jambs + protruding architrave trim
    if (isHoriz) {
      addBoxMesh(opGroup, `${op.id}_threshold`, spanM, 0.008, wallThickM + 0.012, cx, yFloorBase + 0.004, cz, mats.parapetCoping, { cast: false, receive: shadowOpts.receive }, geometries);
      addBoxMesh(opGroup, `${op.id}_jamb_west`, frameThick, doorHeight, frameDepth, x1 + frameThick / 2, yFloorBase + doorHeight / 2, cz, mats.doorFrameWalnut, shadowOpts, geometries);
      addBoxMesh(opGroup, `${op.id}_jamb_east`, frameThick, doorHeight, frameDepth, x2 - frameThick / 2, yFloorBase + doorHeight / 2, cz, mats.doorFrameWalnut, shadowOpts, geometries);
      addBoxMesh(opGroup, `${op.id}_jamb_head`, spanM + 0.03, frameThick, frameDepth + 0.006, cx, topY - frameThick / 2, cz, mats.doorFrameWalnut, shadowOpts, geometries);
    } else {
      addBoxMesh(opGroup, `${op.id}_threshold`, wallThickM + 0.012, 0.008, spanM, cx, yFloorBase + 0.004, cz, mats.parapetCoping, { cast: false, receive: shadowOpts.receive }, geometries);
      addBoxMesh(opGroup, `${op.id}_jamb_north`, frameDepth, doorHeight, frameThick, cx, yFloorBase + doorHeight / 2, z1 + frameThick / 2, mats.doorFrameWalnut, shadowOpts, geometries);
      addBoxMesh(opGroup, `${op.id}_jamb_south`, frameDepth, doorHeight, frameThick, cx, yFloorBase + doorHeight / 2, z2 - frameThick / 2, mats.doorFrameWalnut, shadowOpts, geometries);
      addBoxMesh(opGroup, `${op.id}_jamb_head`, frameDepth + 0.006, frameThick, spanM + 0.03, cx, topY - frameThick / 2, cz, mats.doorFrameWalnut, shadowOpts, geometries);
    }

    // Hinged door leaf pivoted accurately at CAD hinge side & swing quadrant
    const openAngleRad = THREE.MathUtils.degToRad(doorOpenAngleDeg);
    const swingSpec = computeDoorSwingSpec(op, centerCm, openAngleRad, clearWidth);
    const leafPivot = new THREE.Group();
    leafPivot.name = `${op.id}_hinge_pivot`;
    leafPivot.position.set(swingSpec.hingeX, yFloorBase, swingSpec.hingeZ);
    leafPivot.rotation.y = swingSpec.rotationY;

    const leafH = doorHeight - frameThick - 0.008;
    const leafThick = 0.04;

    if (isHoriz) {
      const hingeAtWest = (op.swingDirection ?? '').includes('hinge-west');
      const dirSign = hingeAtWest ? 1 : -1;
      const offsetX = dirSign * (frameThick + clearWidth / 2);
      addBoxMesh(leafPivot, `${op.id}_leaf`, clearWidth, leafH, leafThick, offsetX, leafH / 2 + 0.004, 0, mats.doorLeafTeak, shadowOpts, geometries);
      // Recessed stile/rail trim insets
      addBoxMesh(leafPivot, `${op.id}_panel_upper`, clearWidth * 0.68, leafH * 0.42, leafThick + 0.008, offsetX, leafH * 0.72, 0, mats.doorPanelRecess, { cast: false, receive: false }, geometries);
      addBoxMesh(leafPivot, `${op.id}_panel_lower`, clearWidth * 0.68, leafH * 0.34, leafThick + 0.008, offsetX, leafH * 0.28, 0, mats.doorPanelRecess, { cast: false, receive: false }, geometries);
      const handleX = dirSign * (frameThick + clearWidth - 0.09);
      addBoxMesh(leafPivot, `${op.id}_handle`, 0.11, 0.022, leafThick + 0.065, handleX, 1.0, 0, mats.brassHardware, shadowOpts, geometries);
    } else {
      const hingeAtNorth = (op.swingDirection ?? '').includes('hinge-north');
      const dirSign = hingeAtNorth ? 1 : -1;
      const offsetZ = dirSign * (frameThick + clearWidth / 2);
      addBoxMesh(leafPivot, `${op.id}_leaf`, leafThick, leafH, clearWidth, 0, leafH / 2 + 0.004, offsetZ, mats.doorLeafTeak, shadowOpts, geometries);
      addBoxMesh(leafPivot, `${op.id}_panel_upper`, leafThick + 0.008, leafH * 0.42, clearWidth * 0.68, 0, leafH * 0.72, offsetZ, mats.doorPanelRecess, { cast: false, receive: false }, geometries);
      addBoxMesh(leafPivot, `${op.id}_panel_lower`, leafThick + 0.008, leafH * 0.34, clearWidth * 0.68, 0, leafH * 0.28, offsetZ, mats.doorPanelRecess, { cast: false, receive: false }, geometries);
      const handleZ = dirSign * (frameThick + clearWidth - 0.09);
      addBoxMesh(leafPivot, `${op.id}_handle`, leafThick + 0.065, 0.022, 0.11, 0, 1.0, handleZ, mats.brassHardware, shadowOpts, geometries);
    }

    opGroup.add(leafPivot);
  } else if (op.kind === 'archway') {
    const trimThick = 0.036;
    const trimDepth = wallThickM + 0.024;
    const h = topY - yFloorBase;
    if (isHoriz) {
      addBoxMesh(opGroup, `${op.id}_casing_west`, trimThick, h, trimDepth, x1 + trimThick / 2, yFloorBase + h / 2, cz, mats.doorFrameWalnut, shadowOpts, geometries);
      addBoxMesh(opGroup, `${op.id}_casing_east`, trimThick, h, trimDepth, x2 - trimThick / 2, yFloorBase + h / 2, cz, mats.doorFrameWalnut, shadowOpts, geometries);
      addBoxMesh(opGroup, `${op.id}_casing_head`, spanM + 0.02, trimThick, trimDepth + 0.006, cx, topY - trimThick / 2, cz, mats.doorFrameWalnut, shadowOpts, geometries);
    } else {
      addBoxMesh(opGroup, `${op.id}_casing_north`, trimDepth, h, trimThick, cx, yFloorBase + h / 2, z1 + trimThick / 2, mats.doorFrameWalnut, shadowOpts, geometries);
      addBoxMesh(opGroup, `${op.id}_casing_south`, trimDepth, h, trimThick, cx, yFloorBase + h / 2, z2 - trimThick / 2, mats.doorFrameWalnut, shadowOpts, geometries);
      addBoxMesh(opGroup, `${op.id}_casing_head`, trimDepth + 0.006, trimThick, spanM + 0.02, cx, topY - trimThick / 2, cz, mats.doorFrameWalnut, shadowOpts, geometries);
    }
  } else if (op.kind === 'sliding-door') {
    const frameThick = 0.052;
    const frameDepth = wallThickM + 0.02;
    const doorH = topY - yFloorBase;
    addBoxMesh(opGroup, `${op.id}_track_north`, frameDepth, doorH, frameThick, cx, yFloorBase + doorH / 2, z1 + frameThick / 2, mats.aluminumFrame, shadowOpts, geometries);
    addBoxMesh(opGroup, `${op.id}_track_south`, frameDepth, doorH, frameThick, cx, yFloorBase + doorH / 2, z2 - frameThick / 2, mats.aluminumFrame, shadowOpts, geometries);
    addBoxMesh(opGroup, `${op.id}_track_head`, frameDepth, frameThick, spanM, cx, topY - frameThick / 2, cz, mats.aluminumFrame, shadowOpts, geometries);
    addBoxMesh(opGroup, `${op.id}_track_sill`, frameDepth + 0.02, 0.026, spanM, cx, yFloorBase + 0.013, cz, mats.aluminumFrame, shadowOpts, geometries);

    const panelSpan = (spanM - frameThick * 2) * 0.54;
    const glassH = doorH - frameThick - 0.06;
    const yPanelMid = yFloorBase + 0.026 + glassH / 2;
    const offsetZ1 = z1 + frameThick + panelSpan / 2;
    const offsetZ2 = z2 - frameThick - panelSpan / 2;

    addBoxMesh(opGroup, `${op.id}_panel1_glass`, 0.014, glassH, panelSpan, cx - 0.024, yPanelMid, offsetZ1, mats.windowGlass, { cast: false, receive: false }, geometries);
    addBoxMesh(opGroup, `${op.id}_panel1_stile`, 0.036, glassH, 0.042, cx - 0.024, yPanelMid, offsetZ1 + panelSpan / 2, mats.aluminumFrame, shadowOpts, geometries);
    addBoxMesh(opGroup, `${op.id}_panel1_stile_b`, 0.036, glassH, 0.042, cx - 0.024, yPanelMid, offsetZ1 - panelSpan / 2, mats.aluminumFrame, shadowOpts, geometries);

    addBoxMesh(opGroup, `${op.id}_panel2_glass`, 0.014, glassH, panelSpan, cx + 0.024, yPanelMid, offsetZ2, mats.windowGlass, { cast: false, receive: false }, geometries);
    addBoxMesh(opGroup, `${op.id}_panel2_stile`, 0.036, glassH, 0.042, cx + 0.024, yPanelMid, offsetZ2 - panelSpan / 2, mats.aluminumFrame, shadowOpts, geometries);
    addBoxMesh(opGroup, `${op.id}_panel2_stile_b`, 0.036, glassH, 0.042, cx + 0.024, yPanelMid, offsetZ2 + panelSpan / 2, mats.aluminumFrame, shadowOpts, geometries);
  } else if (op.kind === 'window' || op.kind === 'ventilator') {
    const frameThick = 0.045;
    const frameDepth = wallThickM + 0.018;
    const openH = Math.max(0.25, topY - sillY);
    const yMid = sillY + openH / 2;

    if (isHoriz) {
      // Chamfered stone outer window sill + dark aluminum casing
      addBoxMesh(opGroup, `${op.id}_stone_sill`, spanM + 0.06, 0.028, wallThickM + 0.055, cx, sillY - 0.008, cz, mats.parapetCoping, shadowOpts, geometries);
      addBoxMesh(opGroup, `${op.id}_frame_sill`, spanM, frameThick, frameDepth, cx, sillY + frameThick / 2, cz, mats.aluminumFrame, shadowOpts, geometries);
      addBoxMesh(opGroup, `${op.id}_frame_head`, spanM, frameThick, frameDepth, cx, topY - frameThick / 2, cz, mats.aluminumFrame, shadowOpts, geometries);
      addBoxMesh(opGroup, `${op.id}_frame_west`, frameThick, openH, frameDepth, x1 + frameThick / 2, yMid, cz, mats.aluminumFrame, shadowOpts, geometries);
      addBoxMesh(opGroup, `${op.id}_frame_east`, frameThick, openH, frameDepth, x2 - frameThick / 2, yMid, cz, mats.aluminumFrame, shadowOpts, geometries);

      const glassW = Math.max(0.1, spanM - frameThick * 2);
      const glassH = Math.max(0.1, openH - frameThick * 2);
      addBoxMesh(opGroup, `${op.id}_glazing`, glassW, glassH, 0.016, cx, yMid, cz, mats.windowGlass, { cast: false, receive: false }, geometries);

      if (op.kind === 'window') {
        const bays = spanM >= 1.5 ? 3 : 2;
        for (let b = 1; b < bays; b++) {
          const mx = x1 + (spanM * b) / bays;
          addBoxMesh(opGroup, `${op.id}_mullion_${b}`, 0.032, glassH, 0.05, mx, yMid, cz, mats.aluminumFrame, shadowOpts, geometries);
        }
      } else {
        const bladeCount = 5;
        for (let l = 1; l <= bladeCount; l++) {
          const ly = sillY + (openH * l) / (bladeCount + 1);
          const blade = addBoxMesh(opGroup, `${op.id}_louver_${l}`, glassW, 0.012, 0.06, cx, ly, cz, mats.louverMetal, shadowOpts, geometries);
          blade.rotation.x = Math.PI / 6;
        }
      }
    } else {
      addBoxMesh(opGroup, `${op.id}_stone_sill`, wallThickM + 0.055, 0.028, spanM + 0.06, cx, sillY - 0.008, cz, mats.parapetCoping, shadowOpts, geometries);
      addBoxMesh(opGroup, `${op.id}_frame_sill`, frameDepth, frameThick, spanM, cx, sillY + frameThick / 2, cz, mats.aluminumFrame, shadowOpts, geometries);
      addBoxMesh(opGroup, `${op.id}_frame_head`, frameDepth, frameThick, spanM, cx, topY - frameThick / 2, cz, mats.aluminumFrame, shadowOpts, geometries);
      addBoxMesh(opGroup, `${op.id}_frame_north`, frameDepth, openH, frameThick, cx, yMid, z1 + frameThick / 2, mats.aluminumFrame, shadowOpts, geometries);
      addBoxMesh(opGroup, `${op.id}_frame_south`, frameDepth, openH, frameThick, cx, yMid, z2 - frameThick / 2, mats.aluminumFrame, shadowOpts, geometries);

      const glassL = Math.max(0.1, spanM - frameThick * 2);
      const glassH = Math.max(0.1, openH - frameThick * 2);
      addBoxMesh(opGroup, `${op.id}_glazing`, 0.016, glassH, glassL, cx, yMid, cz, mats.windowGlass, { cast: false, receive: false }, geometries);

      if (op.kind === 'window') {
        const bays = spanM >= 1.5 ? 3 : 2;
        for (let b = 1; b < bays; b++) {
          const mz = z1 + (spanM * b) / bays;
          addBoxMesh(opGroup, `${op.id}_mullion_${b}`, 0.05, glassH, 0.032, cx, yMid, mz, mats.aluminumFrame, shadowOpts, geometries);
        }
      } else {
        const bladeCount = 5;
        for (let l = 1; l <= bladeCount; l++) {
          const ly = sillY + (openH * l) / (bladeCount + 1);
          const blade = addBoxMesh(opGroup, `${op.id}_louver_${l}`, 0.06, 0.012, glassL, cx, ly, cz, mats.louverMetal, shadowOpts, geometries);
          blade.rotation.z = Math.PI / 6;
        }
      }
    }
  } else if (op.kind === 'parapet') {
    // Stone coping cap + dark charcoal metallic handrail atop Balcony 1 solid parapet
    const copingH = 0.048;
    const copingWidth = wallThickM + 0.05;
    if (isHoriz) {
      addBoxMesh(opGroup, `${op.id}_coping`, spanM, copingH, copingWidth, cx, sillY + copingH / 2, cz, mats.parapetCoping, shadowOpts, geometries);
      addBoxMesh(opGroup, `${op.id}_handrail`, spanM, 0.03, 0.04, cx, sillY + copingH + 0.08, cz, mats.aluminumFrame, shadowOpts, geometries);
    } else {
      addBoxMesh(opGroup, `${op.id}_coping`, copingWidth, copingH, spanM, cx, sillY + copingH / 2, cz, mats.parapetCoping, shadowOpts, geometries);
      addBoxMesh(opGroup, `${op.id}_handrail`, 0.04, 0.03, spanM, cx, sillY + copingH + 0.08, cz, mats.aluminumFrame, shadowOpts, geometries);
      for (let i = 0; i <= 4; i++) {
        const pz = z1 + 0.15 + ((spanM - 0.3) * i) / 4;
        addBoxMesh(opGroup, `${op.id}_post_${i + 1}`, 0.024, 0.075, 0.024, cx, sillY + copingH + 0.037, pz, mats.aluminumFrame, shadowOpts, geometries);
      }
    }
  }

  return opGroup;
}

function buildArchitecturalDetail(
  detail: ArchitecturalDetailFeature,
  centerCm: Point2D,
  clearHeightM: number,
  mats: DollhouseMaterialPalette,
  shadowOpts: { cast: boolean; receive: boolean },
  geometries: THREE.BufferGeometry[]
): THREE.Group {
  const detailGroup = new THREE.Group();
  detailGroup.name = detail.id;
  detailGroup.userData = {
    id: detail.id,
    name: detail.label,
    kind: 'detail',
    detailKind: detail.kind,
    status: detail.status,
    notes: detail.notes,
  };

  if (detail.kind === 'counter-line' && detail.points.length >= 2) {
    const xs = detail.points.map((p) => (p.x - centerCm.x) * CM_TO_M);
    const zs = detail.points.map((p) => (p.y - centerCm.y) * CM_TO_M);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const midX = (minX + maxX) / 2;
    const midZ = zs.reduce((acc, z) => acc + z, 0) / zs.length;
    const counterLen = Math.max(0.4, maxX - minX);
    const counterDepth = 0.58;
    const kickH = 0.1;
    const carcassH = 0.72;
    const topH = 0.04;

    addBoxMesh(detailGroup, `${detail.id}_toe_kick`, counterLen - 0.04, kickH, counterDepth - 0.08, midX, SLAB_THICKNESS_M + kickH / 2, midZ, mats.aluminumFrame, shadowOpts, geometries);
    addBoxMesh(detailGroup, `${detail.id}_carcass`, counterLen, carcassH, counterDepth, midX, SLAB_THICKNESS_M + kickH + carcassH / 2, midZ, mats.kitchenCabinetOlive, shadowOpts, geometries);
    addBoxMesh(detailGroup, `${detail.id}_countertop`, counterLen + 0.04, topH, counterDepth + 0.05, midX, SLAB_THICKNESS_M + kickH + carcassH + topH / 2, midZ, mats.darkGraniteCounter, shadowOpts, geometries);
  } else if (detail.kind === 'shaft-nib' && detail.points.length >= 3) {
    const xs = detail.points.map((p) => (p.x - centerCm.x) * CM_TO_M);
    const zs = detail.points.map((p) => (p.y - centerCm.y) * CM_TO_M);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minZ = Math.min(...zs);
    const maxZ = Math.max(...zs);
    const w = Math.max(0.15, maxX - minX);
    const d = Math.max(0.15, maxZ - minZ);
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;
    const shaftH = clearHeightM;

    addBoxMesh(detailGroup, `${detail.id}_duct_body`, w, shaftH, d, cx, SLAB_THICKNESS_M + shaftH / 2, cz, mats.shaftPlaster, shadowOpts, geometries);
    addBoxMesh(detailGroup, `${detail.id}_duct_cap`, w + 0.02, 0.03, d + 0.02, cx, SLAB_THICKNESS_M + shaftH + 0.015, cz, mats.shaftCap, shadowOpts, geometries);
  }

  return detailGroup;
}

export function buildTypeA1Apartment(options: BuildTypeA1ApartmentOptions = {}): BuiltTypeA1Apartment {
  const data = options.data ?? TYPE_A1_PLAN;
  const includeProvisionalProjections = options.includeProvisionalProjections ?? true;
  const includeFurnishings = options.includeFurnishings ?? true;
  const includeCeiling = options.includeCeiling ?? false;
  const doorOpenAngleDeg = options.doorOpenAngleDeg ?? 48;
  const shadowOpts = {
    cast: options.castShadows ?? true,
    receive: options.receiveShadows ?? true,
  };

  const bbox = data.boundary.boundingBox;
  const centerCm: Point2D = {
    x: bbox.x + bbox.width / 2,
    y: bbox.y + bbox.length / 2,
  };
  const clearHeightM = Number((CLEAR_CEILING_HEIGHT.VALUE_CM * CM_TO_M).toFixed(4));

  const mats = createDollhouseMaterialPalette();
  const geometries: THREE.BufferGeometry[] = [];
  const extraDisposables: Array<{ dispose: () => void }> = [];

  const group = new THREE.Group();
  group.name = 'lumina_type_a1_apartment';
  group.userData = {
    project: data.metadata.projectName,
    unitType: data.metadata.unitType,
    variantCode: data.metadata.variantCode,
    scale: '1 Three.js unit = 1 metre',
    clearHeightCm: CLEAR_CEILING_HEIGHT.VALUE_CM,
    clearHeightStatus: CLEAR_CEILING_HEIGHT.STATUS,
    finishedFloorY: SLAB_THICKNESS_M,
  };

  const registry = new Map<string, TypeA1ApartmentRegistryItem>();
  const items: TypeA1ApartmentRegistryItem[] = [];
  const register = (item: TypeA1ApartmentRegistryItem) => {
    registry.set(item.id, item);
    items.push(item);
  };

  // 1. Structural Apartment Floor Slab
  const slabGeo = createExtrudedPolygonY(data.boundary.polygon, centerCm, 0, SLAB_THICKNESS_M);
  geometries.push(slabGeo);
  const slabMesh = new THREE.Mesh(slabGeo, mats.slabConcrete);
  slabMesh.name = 'apartment_floor_slab';
  slabMesh.castShadow = shadowOpts.cast;
  slabMesh.receiveShadow = shadowOpts.receive;
  slabMesh.userData = {
    id: 'apartment_floor_slab',
    name: 'Apartment Structural Floor Slab',
    kind: 'slab',
    reraCarpetSqFt: data.boundary.reraCarpetSqFt,
    plinthSqFt: data.boundary.plinthSqFt,
    overallDimensionsStatus: data.boundary.overallDimensionsStatus,
  };
  group.add(slabMesh);
  register({
    id: 'apartment_floor_slab',
    name: 'Apartment Structural Floor Slab',
    kind: 'slab',
    category: 'structure',
    verificationStatus: data.boundary.overallDimensionsStatus,
    provisional: true,
    dimensionsLabel: `${data.boundary.plinthSqFt} sq.ft plinth (16 cm provisional slab)`,
    notes: data.boundary.overallDimensionsNotes,
    object: slabMesh,
  });

  // 2. All 15 Individual Spaces + Styled Composite 3D Furnishings
  const roomsGroup = new THREE.Group();
  roomsGroup.name = 'rooms';
  group.add(roomsGroup);

  const furnishingGroups: THREE.Group[] = [];
  const furnishingCtx = {
    centerCm,
    yFloorM: SLAB_THICKNESS_M + FLOOR_FINISH_THICKNESS_M,
    clearHeightM,
    mats,
    shadowOpts,
    geometries,
  };

  for (const room of data.rooms) {
    const isProvisionalProj =
      room.featureClassification === 'provisional-exterior-projection' ||
      room.status === 'provisional-requires-verification';

    const roomGroup = new THREE.Group();
    roomGroup.name = room.id;
    roomGroup.userData = {
      id: room.id,
      number: room.number,
      name: room.name,
      kind: 'room',
      category: room.category,
      featureClassification: room.featureClassification,
      dimensionsCm: `${room.dimensions.widthCm} × ${room.dimensions.lengthCm} cm`,
      areaSqFt: room.dimensions.areaSqFt,
      verificationStatus: room.status,
      provisional: isProvisionalProj,
      walkableConfirmed: !isProvisionalProj,
      clearHeightCm: room.clearHeightCm,
      clearHeightStatus: room.clearHeightStatus,
    };

    if (isProvisionalProj) {
      if (includeProvisionalProjections) {
        const plateGeo = createExtrudedPolygonY(
          room.polygon,
          centerCm,
          SLAB_THICKNESS_M - 0.025,
          0.025
        );
        geometries.push(plateGeo);
        const plateMesh = new THREE.Mesh(plateGeo, mats.provisionalProjectionFill);
        plateMesh.name = `${room.id}_provisional_plate`;
        plateMesh.castShadow = false;
        plateMesh.receiveShadow = false;
        roomGroup.add(plateMesh);

        const xs = room.polygon.map((p) => (p.x - centerCm.x) * CM_TO_M);
        const zs = room.polygon.map((p) => (p.y - centerCm.y) * CM_TO_M);
        const minX = Math.min(...xs);
        const maxX = Math.max(...xs);
        const minZ = Math.min(...zs);
        const maxZ = Math.max(...zs);
        const yBar = SLAB_THICKNESS_M - 0.012;
        const barT = 0.03;

        addBoxMesh(roomGroup, `${room.id}_border_north`, maxX - minX, barT, barT, (minX + maxX) / 2, yBar, minZ, mats.provisionalProjectionFrame, { cast: false, receive: false }, geometries);
        addBoxMesh(roomGroup, `${room.id}_border_south`, maxX - minX, barT, barT, (minX + maxX) / 2, yBar, maxZ, mats.provisionalProjectionFrame, { cast: false, receive: false }, geometries);
        addBoxMesh(roomGroup, `${room.id}_border_outer`, barT, barT, maxZ - minZ, room.id === 'room-14-balcony-2' ? maxX : minX, yBar, (minZ + maxZ) / 2, mats.provisionalProjectionFrame, { cast: false, receive: false }, geometries);
      }
    } else {
      const floorPolygon =
        room.id === 'room-13-balcony-1'
          ? room.polygon.map((pt) => ({
              ...pt,
              x: pt.x < 100 ? 100 : pt.x,
            }))
          : room.polygon;
      const floorGeo = createExtrudedPolygonY(
        floorPolygon,
        centerCm,
        SLAB_THICKNESS_M,
        FLOOR_FINISH_THICKNESS_M
      );
      geometries.push(floorGeo);
      const floorMesh = new THREE.Mesh(floorGeo, roomMaterialFor(room, mats));
      floorMesh.name = `${room.id}_floor`;
      floorMesh.castShadow = false;
      floorMesh.receiveShadow = shadowOpts.receive;
      roomGroup.add(floorMesh);

      if (includeFurnishings) {
        const furnGroup = buildRoomFurnishingsGroup(room, furnishingCtx);
        if (furnGroup) {
          roomGroup.add(furnGroup);
          furnishingGroups.push(furnGroup);
        }
      }
    }

    roomsGroup.add(roomGroup);
    register({
      id: room.id,
      name: `${room.number} · ${room.name}`,
      kind: 'room',
      category: room.category,
      verificationStatus: room.status,
      provisional: isProvisionalProj,
      walkableConfirmed: !isProvisionalProj,
      dimensionsLabel: `${room.dimensions.widthCm} × ${room.dimensions.lengthCm} cm (${room.dimensions.areaSqFt.toFixed(1)} sq.ft)`,
      notes: room.dimensions.verificationNotes,
      object: roomGroup,
    });
  }

  // 3. Exterior & Interior Walls (with cut openings, wall caps & skirting boards)
  const wallsGroup = new THREE.Group();
  wallsGroup.name = 'walls';
  group.add(wallsGroup);

  const cornerTrims = computeWallCornerTrims(data.walls);
  const wallMap = new Map<string, WallSegmentSpec>(data.walls.map((w) => [w.id, w]));

  for (const wall of data.walls) {
    const trim = cornerTrims.get(wall.id) ?? { trimStartM: 0, trimEndM: 0 };
    const wallObj = buildWallWithOpenings(
      wall,
      trim,
      centerCm,
      data.boundary.polygon,
      clearHeightM,
      mats,
      shadowOpts,
      geometries
    );
    wallsGroup.add(wallObj);

    const lenCm = Math.round(Math.hypot(wall.end.x - wall.start.x, wall.end.y - wall.start.y));
    const thickCm =
      wall.wallKind === 'non-structural-alcove'
        ? ALCOVE_PARTITION_THICKNESS_M / CM_TO_M
        : wall.thicknessCm;
    register({
      id: wall.id,
      name: wall.name,
      kind: 'wall',
      category: wall.wallKind ?? (wall.isExterior ? 'exterior' : 'interior-partition'),
      verificationStatus: wall.thicknessStatus,
      provisional: true,
      dimensionsLabel: `Span ${lenCm} cm · ${thickCm} cm thick · ${CLEAR_CEILING_HEIGHT.VALUE_CM} cm high`,
      notes: wall.thicknessNotes,
      object: wallObj,
    });
  }

  // 4. Doors, Frames, Sliding Glazed Panels, Windows, Ventilators & Balcony 1 Parapet
  const openingsGroup = new THREE.Group();
  openingsGroup.name = 'openings';
  group.add(openingsGroup);

  let openingCount = 0;
  for (const wall of data.walls) {
    for (const op of wall.openings) {
      openingCount += 1;
      const parentWall = wallMap.get(op.wallId) ?? wall;
      const opObj = buildOpeningAssembly(
        op,
        parentWall,
        centerCm,
        doorOpenAngleDeg,
        mats,
        shadowOpts,
        geometries
      );
      openingsGroup.add(opObj);

      const swingLabel = op.swingDirection ? ` · swing: ${op.swingDirection}` : '';
      register({
        id: op.id,
        name: `${op.id} (${op.kind})`,
        kind: 'opening',
        category: op.kind,
        verificationStatus: op.dimensionsStatus,
        provisional: true,
        dimensionsLabel: `${op.widthCm} cm wide · sill ${op.sillHeightCm} cm · head ${op.openingTopCm} cm${swingLabel}`,
        notes: op.verificationNotes,
        object: opObj,
      });
    }
  }

  // 5. Documented Architectural Details
  const detailsGroup = new THREE.Group();
  detailsGroup.name = 'architectural_details';
  group.add(detailsGroup);

  const details = data.architecturalDetails ?? [];
  for (const detail of details) {
    const detailObj = buildArchitecturalDetail(
      detail,
      centerCm,
      clearHeightM,
      mats,
      shadowOpts,
      geometries
    );
    detailsGroup.add(detailObj);

    register({
      id: detail.id,
      name: detail.label,
      kind: 'detail',
      category: detail.kind,
      verificationStatus: detail.status,
      provisional: true,
      dimensionsLabel:
        detail.kind === 'counter-line'
          ? 'Open-plan counter (234 × 56 × 86 cm)'
          : 'Balcony 1 NE shaft nib (39 × 42 × 280 cm)',
      notes: detail.notes,
      object: detailObj,
    });
  }

  // 6. Removable Provisional Ceiling Slab (hidden by default for dollhouse cutaway)
  const ceilingGroup = new THREE.Group();
  ceilingGroup.name = 'ceiling_cutaway';
  ceilingGroup.visible = includeCeiling;
  const ceilingGeo = createExtrudedPolygonY(
    data.boundary.polygon,
    centerCm,
    SLAB_THICKNESS_M + clearHeightM + 0.014,
    0.05
  );
  geometries.push(ceilingGeo);
  const ceilingMesh = new THREE.Mesh(ceilingGeo, mats.ceilingPlaster);
  ceilingMesh.name = 'apartment_ceiling_slab';
  ceilingMesh.castShadow = false;
  ceilingMesh.receiveShadow = false;
  ceilingGroup.add(ceilingMesh);
  group.add(ceilingGroup);

  group.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(group);

  let meshCount = 0;
  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) meshCount += 1;
  });

  const unresolvedNotes = [
    'Clear floor-to-ceiling height (280 cm) and 16 cm floor slab thickness are provisional modelling assumptions (ceiling removable via toggle).',
    'Wall thicknesses (20 cm exterior / 12 cm masonry interior / 6 cm non-structural Dress 1 alcove) are unprinted on the marketing PDF.',
    'Door widths, sill heights, lintel headers, and global CAD pixel-scaled X/Y positions are provisional pending structural & joinery schedules.',
    'All furniture and sanitary/kitchen fixture dimensions are visual staging assumptions styled from /assets/lumina/rooms/a1/ renders.',
    'Balcony 2 and Balcony 3 remain un-furnished non-walkable provisional exterior projection plates (excluded from RERA 53 sq.ft balcony area).',
  ];

  return {
    group,
    roomsGroup,
    wallsGroup,
    openingsGroup,
    detailsGroup,
    ceilingGroup,
    furnishingGroups,
    registry,
    items,
    bounds,
    centerCm,
    scaleMetersPerCm: CM_TO_M,
    finishedFloorY: SLAB_THICKNESS_M,
    clearHeightM,
    geometryStats: {
      roomCount: data.rooms.length,
      wallCount: data.walls.length,
      openingCount,
      detailCount: details.length,
      meshCount,
      unresolvedNotes,
    },
    registerDisposable: (resource: { dispose: () => void }) => {
      extraDisposables.push(resource);
    },
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      mats.allMaterials.forEach((m) => m.dispose());
      mats.allTextures.forEach((t) => t.dispose());
      extraDisposables.forEach((d) => d.dispose());
    },
  };
}
