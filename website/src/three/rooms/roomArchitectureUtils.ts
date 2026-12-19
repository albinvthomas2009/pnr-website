import * as THREE from 'three';
import type { EvaluatedLightingState } from '../../data/lumina3DArchitecture';
import type { CutawayWallEntry, RoomWallSide } from './types';

export interface WallCutawayInput {
  side: RoomWallSide;
  inwardNormal: [number, number, number];
  wallPoint: [number, number, number];
}

export interface RoomBoundingBox {
  halfX: number;
  halfZ: number;
  heightY: number;
}

/**
 * Pure cutaway decision:
 * - When the camera is inside the room perimeter, ALL 4 walls stay visible so visitors can inspect 360° inside.
 * - When the camera orbits outside the room, any wall standing between the camera and the room center
 *   (i.e. camera is on the outer side of that wall plane) is hidden so the furniture and interior remain unobstructed.
 */
export function shouldShowWallForCamera(
  wall: WallCutawayInput,
  cameraPos: { x: number; y: number; z: number },
  roomBounds: RoomBoundingBox
): boolean {
  const insideMargin = 0.08;
  const isCameraInsideRoom =
    Math.abs(cameraPos.x) <= roomBounds.halfX - insideMargin &&
    Math.abs(cameraPos.z) <= roomBounds.halfZ - insideMargin &&
    cameraPos.y >= 0 &&
    cameraPos.y <= roomBounds.heightY + 0.15;

  if (isCameraInsideRoom) {
    return true;
  }

  const dx = cameraPos.x - wall.wallPoint[0];
  const dy = cameraPos.y - wall.wallPoint[1];
  const dz = cameraPos.z - wall.wallPoint[2];

  // Signed distance along inward normal: > 0 means camera is on the interior side of this wall plane.
  const signedDistInward =
    dx * wall.inwardNormal[0] + dy * wall.inwardNormal[1] + dz * wall.inwardNormal[2];

  return signedDistInward > -0.18;
}

export function formatRoomDimensionsLine(dims: {
  lengthCm: number;
  widthCm: number;
  areaSqM: number;
  clearHeightCm: number;
  isProvisionalHeight?: boolean;
}): string {
  const heightText = dims.isProvisionalHeight
    ? `${dims.clearHeightCm} cm Clear Height (Provisional)`
    : `${dims.clearHeightCm} cm Clear Height`;
  return `${dims.lengthCm} × ${dims.widthCm} cm · ${dims.areaSqM.toFixed(2)} m² · ${heightText}`;
}

/**
 * Compute camera orbit spherical offset rotated around Y by deltaYawRad and scaled by zoomFactor,
 * clamped to safe room-viewer distances.
 */
export function computeOrbitStep(
  cameraPos: { x: number; y: number; z: number },
  target: { x: number; y: number; z: number },
  deltaYawRad: number,
  zoomMultiplier: number,
  minDist: number,
  maxDist: number
): [number, number, number] {
  const ox = cameraPos.x - target.x;
  const oy = cameraPos.y - target.y;
  const oz = cameraPos.z - target.z;

  const currentDist = Math.max(0.01, Math.hypot(ox, oy, oz));
  const clampedDist = Math.min(maxDist, Math.max(minDist, currentDist * zoomMultiplier));
  const scale = clampedDist / currentDist;

  const cos = Math.cos(deltaYawRad);
  const sin = Math.sin(deltaYawRad);

  const rx = (ox * cos + oz * sin) * scale;
  const ry = oy * scale;
  const rz = (-ox * sin + oz * cos) * scale;

  return [target.x + rx, target.y + ry, target.z + rz];
}

export function createRoomBoxMesh(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  material: THREE.Material,
  castShadow = true,
  receiveShadow = true
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  parent.add(mesh);
  return mesh;
}

export function createStoneBumpTexture(repeatX = 3, repeatY = 3): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#909090';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#383838';
  ctx.lineWidth = 3;
  ctx.strokeRect(1, 1, 126, 126);
  ctx.strokeRect(129, 1, 126, 126);
  ctx.strokeRect(1, 129, 126, 126);
  ctx.strokeRect(129, 129, 126, 126);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

export function createAbstractArtTexture(
  variant: 'ochre' | 'landscape' | 'olive' | 'rose' | 'minimal'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;

  if (variant === 'ochre') {
    ctx.fillStyle = '#EFE9DD';
    ctx.fillRect(0, 0, 512, 384);
    ctx.fillStyle = '#B87B4B';
    ctx.beginPath();
    ctx.arc(170, 210, 120, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#73422B';
    ctx.beginPath();
    ctx.roundRect(245, 70, 170, 230, 14);
    ctx.fill();
    ctx.strokeStyle = '#F7F2E8';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(80, 290);
    ctx.bezierCurveTo(185, 130, 300, 270, 430, 110);
    ctx.stroke();
  } else if (variant === 'landscape') {
    ctx.fillStyle = '#ECE6DC';
    ctx.fillRect(0, 0, 512, 384);
    ctx.fillStyle = '#B9A996';
    ctx.beginPath();
    ctx.moveTo(0, 280);
    ctx.quadraticCurveTo(170, 160, 330, 235);
    ctx.quadraticCurveTo(430, 275, 512, 220);
    ctx.lineTo(512, 384);
    ctx.lineTo(0, 384);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7C5D49';
    ctx.beginPath();
    ctx.arc(365, 120, 44, 0, Math.PI * 2);
    ctx.fill();
  } else if (variant === 'olive') {
    ctx.fillStyle = '#ECE9E1';
    ctx.fillRect(0, 0, 512, 384);
    ctx.fillStyle = '#6B7D5C';
    ctx.beginPath();
    ctx.roundRect(75, 65, 180, 250, 88);
    ctx.fill();
    ctx.fillStyle = '#A6957E';
    ctx.beginPath();
    ctx.arc(340, 200, 95, 0, Math.PI * 2);
    ctx.fill();
  } else if (variant === 'rose') {
    ctx.fillStyle = '#F3EDE6';
    ctx.fillRect(0, 0, 512, 384);
    ctx.fillStyle = '#B87C78';
    ctx.beginPath();
    ctx.arc(210, 195, 112, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#785D5A';
    ctx.beginPath();
    ctx.roundRect(275, 85, 145, 210, 16);
    ctx.fill();
  } else {
    ctx.fillStyle = '#F2EDE3';
    ctx.fillRect(0, 0, 512, 384);
    ctx.strokeStyle = '#6A5B4D';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(256, 192, 105, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function addWallRunWithSkirting(
  parent: THREE.Group,
  lengthM: number,
  heightM: number,
  thicknessM: number,
  skirtingMat: THREE.Material,
  wallMat: THREE.Material,
  capMat: THREE.Material,
  skirtingHeightM = 0.11
) {
  createRoomBoxMesh(parent, lengthM, heightM, thicknessM, 0, heightM / 2, 0, wallMat);
  createRoomBoxMesh(
    parent,
    lengthM,
    0.024,
    thicknessM + 0.008,
    0,
    heightM + 0.012,
    0,
    capMat,
    false,
    false
  );
  if (skirtingHeightM > 0) {
    createRoomBoxMesh(
      parent,
      lengthM,
      skirtingHeightM,
      0.018,
      0,
      skirtingHeightM / 2,
      thicknessM / 2 + 0.009,
      skirtingMat,
      false,
      true
    );
  }
}

export function addFramedDoor(
  parent: THREE.Group,
  widthM: number,
  heightM: number,
  wallThicknessM: number,
  centerX: number,
  frameMat: THREE.Material,
  doorLeafMat: THREE.Material,
  brassMat: THREE.Material,
  swingAngleRad = 0.4
) {
  const g = new THREE.Group();
  g.position.set(centerX, 0, 0);

  const jambW = 0.055;
  const frameDepth = wallThicknessM + 0.026;
  createRoomBoxMesh(g, jambW, heightM, frameDepth, -widthM / 2 + jambW / 2, heightM / 2, 0, frameMat);
  createRoomBoxMesh(g, jambW, heightM, frameDepth, widthM / 2 - jambW / 2, heightM / 2, 0, frameMat);
  createRoomBoxMesh(g, widthM + 0.04, jambW, frameDepth, 0, heightM - jambW / 2, 0, frameMat);

  const leafW = widthM - jambW * 2 - 0.01;
  const leafH = heightM - jambW - 0.01;
  const pivot = new THREE.Group();
  pivot.position.set(-widthM / 2 + jambW + 0.005, 0, -wallThicknessM * 0.14);
  pivot.rotation.y = swingAngleRad;

  createRoomBoxMesh(pivot, leafW, leafH, 0.045, leafW / 2, leafH / 2, 0, doorLeafMat);
  createRoomBoxMesh(pivot, 0.02, leafH - 0.18, 0.052, leafW * 0.24, leafH / 2, 0, frameMat, false);
  createRoomBoxMesh(pivot, 0.11, 0.024, 0.085, leafW - 0.09, 1.02, 0, brassMat, false);

  g.add(pivot);
  parent.add(g);
}

export function addArchitecturalWindow(
  parent: THREE.Group,
  widthM: number,
  sillM: number,
  topM: number,
  wallThicknessM: number,
  centerX: number,
  charcoalMat: THREE.Material,
  glassMat: THREE.Material,
  drapeMat: THREE.Material | null,
  sheerMat: THREE.Material | null,
  daylightBackdropMat: THREE.Material,
  options?: { isSlidingDoor?: boolean; isFrostedVent?: boolean; includeVenetianBlind?: boolean }
) {
  const g = new THREE.Group();
  g.position.set(centerX, 0, 0);

  const winH = topM - sillM;
  const winMidY = sillM + winH / 2;
  const frameDepth = wallThicknessM * 0.72;

  createRoomBoxMesh(g, widthM, 0.05, frameDepth, 0, sillM + 0.025, 0, charcoalMat);
  createRoomBoxMesh(g, widthM, 0.05, frameDepth, 0, topM - 0.025, 0, charcoalMat);
  createRoomBoxMesh(g, 0.048, winH, frameDepth, -widthM / 2 + 0.024, winMidY, 0, charcoalMat);
  createRoomBoxMesh(g, 0.048, winH, frameDepth, widthM / 2 - 0.024, winMidY, 0, charcoalMat);

  if (options?.isSlidingDoor) {
    createRoomBoxMesh(g, 0.036, winH - 0.08, frameDepth * 0.85, 0, winMidY, 0.012, charcoalMat);
  } else {
    createRoomBoxMesh(g, 0.034, winH - 0.08, frameDepth * 0.8, -widthM / 6, winMidY, 0, charcoalMat);
    createRoomBoxMesh(g, 0.034, winH - 0.08, frameDepth * 0.8, widthM / 6, winMidY, 0, charcoalMat);
  }

  createRoomBoxMesh(
    g,
    widthM - 0.08,
    winH - 0.08,
    0.016,
    0,
    winMidY,
    0,
    glassMat,
    false,
    false
  );

  // Exterior daylight backdrop outside glass
  createRoomBoxMesh(
    g,
    widthM - 0.04,
    winH - 0.04,
    0.01,
    0,
    winMidY,
    -wallThicknessM / 2 - 0.018,
    daylightBackdropMat,
    false,
    false
  );

  if (options?.includeVenetianBlind) {
    const slatCount = 7;
    for (let s = 0; s < slatCount; s++) {
      const sy = topM - 0.08 - s * 0.065;
      if (sy <= sillM + 0.08) break;
      const slat = createRoomBoxMesh(
        g,
        widthM - 0.1,
        0.008,
        0.032,
        0,
        sy,
        wallThicknessM / 2 - 0.02,
        sheerMat ?? charcoalMat,
        false
      );
      slat.rotation.x = 0.25;
    }
  }

  if (drapeMat && sheerMat) {
    const drapeZ = wallThicknessM / 2 + 0.062;
    createRoomBoxMesh(g, widthM + 0.34, 0.022, 0.022, 0, topM + 0.14, drapeZ, charcoalMat, false);
    const drapeH = topM + 0.12;
    for (const side of [-1, 1]) {
      const outerX = side * (widthM / 2 + 0.08);
      for (let f = 0; f < 3; f++) {
        const fx = outerX - side * f * 0.056;
        const fold = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, drapeH, 10), drapeMat);
        fold.position.set(fx, drapeH / 2 + 0.01, drapeZ + (f % 2 === 0 ? 0.01 : -0.008));
        fold.castShadow = true;
        g.add(fold);
      }
      const sheerX = side * (widthM / 2 - 0.12);
      createRoomBoxMesh(g, 0.2, drapeH - 0.02, 0.022, sheerX, drapeH / 2 + 0.01, drapeZ - 0.018, sheerMat, false);
    }
  }

  parent.add(g);
}

export function addCasedArchwayWall(
  parent: THREE.Group,
  wallLenM: number,
  heightM: number,
  thicknessM: number,
  archStartX: number,
  archEndX: number,
  archHeightM: number,
  wallMat: THREE.Material,
  skirtingMat: THREE.Material,
  capMat: THREE.Material,
  trimMat: THREE.Material,
  skirtingHeightM = 0.11
) {
  const halfLen = wallLenM / 2;
  const leftW = archStartX + halfLen;
  const rightW = halfLen - archEndX;
  const archW = archEndX - archStartX;
  const archCenter = (archStartX + archEndX) / 2;

  if (leftW > 0.02) {
    const lp = new THREE.Group();
    lp.position.set(-halfLen + leftW / 2, 0, 0);
    addWallRunWithSkirting(lp, leftW, heightM, thicknessM, skirtingMat, wallMat, capMat, skirtingHeightM);
    parent.add(lp);
  }
  if (rightW > 0.02) {
    const rp = new THREE.Group();
    rp.position.set(halfLen - rightW / 2, 0, 0);
    addWallRunWithSkirting(rp, rightW, heightM, thicknessM, skirtingMat, wallMat, capMat, skirtingHeightM);
    parent.add(rp);
  }

  // Header
  createRoomBoxMesh(
    parent,
    archW,
    heightM - archHeightM,
    thicknessM,
    archCenter,
    archHeightM + (heightM - archHeightM) / 2,
    0,
    wallMat
  );
  createRoomBoxMesh(parent, archW, 0.024, thicknessM + 0.008, archCenter, heightM + 0.012, 0, capMat, false);
  // Trim casing
  createRoomBoxMesh(parent, 0.04, archHeightM, thicknessM + 0.02, archStartX + 0.02, archHeightM / 2, 0, trimMat);
  createRoomBoxMesh(parent, 0.04, archHeightM, thicknessM + 0.02, archEndX - 0.02, archHeightM / 2, 0, trimMat);
  createRoomBoxMesh(parent, archW, 0.04, thicknessM + 0.02, archCenter, archHeightM - 0.02, 0, trimMat);
}

export function addSculptedPlant(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  scale: number,
  potMat: THREE.Material,
  soilMat: THREE.Material,
  stemMat: THREE.Material,
  leafMat: THREE.Material,
  leafAltMat: THREE.Material
) {
  const plant = new THREE.Group();
  plant.position.set(x, y, z);

  const potPoints = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.11 * scale, 0),
    new THREE.Vector2(0.14 * scale, 0.16 * scale),
    new THREE.Vector2(0.15 * scale, 0.34 * scale),
    new THREE.Vector2(0.135 * scale, 0.34 * scale),
    new THREE.Vector2(0.125 * scale, 0.29 * scale),
    new THREE.Vector2(0.001, 0.29 * scale),
  ];
  const potMesh = new THREE.Mesh(new THREE.LatheGeometry(potPoints, 18), potMat);
  potMesh.castShadow = true;
  potMesh.receiveShadow = true;
  plant.add(potMesh);

  const soilDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.125 * scale, 0.125 * scale, 0.02, 14), soilMat);
  soilDisc.position.y = 0.29 * scale;
  plant.add(soilDisc);

  const stems = [
    { topX: 0, topY: 1.0, topZ: 0, leafCount: 6, leafScale: 1.0 },
    { topX: -0.13, topY: 0.86, topZ: 0.08, leafCount: 5, leafScale: 0.9 },
    { topX: 0.13, topY: 0.82, topZ: -0.08, leafCount: 5, leafScale: 0.9 },
    { topX: 0.08, topY: 0.68, topZ: 0.12, leafCount: 4, leafScale: 0.82 },
  ];

  const leafGeo = new THREE.SphereGeometry(0.08, 8, 6);
  stems.forEach((s, idx) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.28 * scale, 0),
      new THREE.Vector3(s.topX * 0.45 * scale, s.topY * 0.62 * scale, s.topZ * 0.45 * scale),
      new THREE.Vector3(s.topX * scale, s.topY * scale, s.topZ * scale),
    ]);
    const stemMesh = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 6, 0.01 * scale, 6, false),
      stemMat
    );
    stemMesh.castShadow = true;
    plant.add(stemMesh);

    for (let k = 0; k < s.leafCount; k++) {
      const yaw = ((k + idx * 0.6) * Math.PI * 2) / s.leafCount;
      const bladeHolder = new THREE.Group();
      bladeHolder.position.set(s.topX * scale, s.topY * scale, s.topZ * scale);
      bladeHolder.rotation.set(0, yaw, 0);

      const blade = new THREE.Mesh(leafGeo, (idx + k) % 2 === 0 ? leafMat : leafAltMat);
      blade.scale.set(0.68 * scale * s.leafScale, 0.11 * scale * s.leafScale, 1.32 * scale * s.leafScale);
      blade.position.set(0, 0.025 * scale, 0.08 * scale * s.leafScale);
      blade.rotation.x = -(0.26 + (k % 2) * 0.22);
      blade.castShadow = true;
      bladeHolder.add(blade);
      plant.add(bladeHolder);
    }
  });

  parent.add(plant);
}

export function buildStandardCoveCeiling(
  lengthM: number,
  widthM: number,
  heightM: number,
  wallThicknessM: number,
  ceilingMat: THREE.Material,
  coveGlowMat: THREE.Material,
  trimMat: THREE.Material
): THREE.Group {
  const ceilingGroup = new THREE.Group();
  const halfX = lengthM / 2;
  const halfZ = widthM / 2;
  const trayHalfX = Math.max(0.45, halfX - 0.38);
  const trayHalfZ = Math.max(0.42, halfZ - 0.36);
  const outerDrop = 0.12;

  createRoomBoxMesh(
    ceilingGroup,
    lengthM + wallThicknessM * 2,
    0.055,
    widthM + wallThicknessM * 2,
    0,
    heightM + 0.0275,
    0,
    ceilingMat,
    false,
    true
  );

  const northBulkD = halfZ - trayHalfZ;
  if (northBulkD > 0.05) {
    createRoomBoxMesh(ceilingGroup, lengthM, outerDrop, northBulkD, 0, heightM - outerDrop / 2, -halfZ + northBulkD / 2, ceilingMat);
    createRoomBoxMesh(ceilingGroup, lengthM, outerDrop, northBulkD, 0, heightM - outerDrop / 2, halfZ - northBulkD / 2, ceilingMat);
  }
  const sideBulkW = halfX - trayHalfX;
  if (sideBulkW > 0.05) {
    createRoomBoxMesh(ceilingGroup, sideBulkW, outerDrop, trayHalfZ * 2, -halfX + sideBulkW / 2, heightM - outerDrop / 2, 0, ceilingMat);
    createRoomBoxMesh(ceilingGroup, sideBulkW, outerDrop, trayHalfZ * 2, halfX - sideBulkW / 2, heightM - outerDrop / 2, 0, ceilingMat);
  }

  // Indirect warm cove strips
  createRoomBoxMesh(ceilingGroup, trayHalfX * 2, 0.018, 0.026, 0, heightM - 0.02, -trayHalfZ + 0.013, coveGlowMat, false);
  createRoomBoxMesh(ceilingGroup, trayHalfX * 2, 0.018, 0.026, 0, heightM - 0.02, trayHalfZ - 0.013, coveGlowMat, false);
  createRoomBoxMesh(ceilingGroup, 0.026, 0.018, trayHalfZ * 2, -trayHalfX + 0.013, heightM - 0.02, 0, coveGlowMat, false);
  createRoomBoxMesh(ceilingGroup, 0.026, 0.018, trayHalfZ * 2, trayHalfX - 0.013, heightM - 0.02, 0, coveGlowMat, false);

  // Corner recessed spotlights
  const sx = Math.max(0.35, halfX - 0.25);
  const sz = Math.max(0.35, halfZ - 0.25);
  for (const [lx, lz] of [
    [-sx, -sz],
    [sx, -sz],
    [-sx, sz],
    [sx, sz],
  ]) {
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.01, 12), trimMat);
    rim.position.set(lx, heightM - outerDrop - 0.002, lz);
    ceilingGroup.add(rim);
    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.012, 10), coveGlowMat);
    bulb.position.set(lx, heightM - outerDrop - 0.004, lz);
    ceilingGroup.add(bulb);
  }

  return ceilingGroup;
}

export function createRoomLightingController(options: {
  pointLights: Array<{ light: THREE.PointLight; baseIntensity: number }>;
  emissiveMaterials: Array<{ mat: THREE.MeshStandardMaterial; baseIntensity: number }>;
  daylightBackdropMat?: THREE.MeshBasicMaterial;
}) {
  const dayWindowColor = new THREE.Color('#EEF5FB');
  const sunsetWindowColor = new THREE.Color('#FFB87A');
  const nightWindowColor = new THREE.Color('#1B263B');
  const tmpColor = new THREE.Color();

  return (lighting: EvaluatedLightingState) => {
    const warmBoost = 0.55 + lighting.interiorLightIntensity * 0.65;
    for (const item of options.pointLights) {
      item.light.intensity = item.baseIntensity * warmBoost;
    }
    for (const item of options.emissiveMaterials) {
      item.mat.emissiveIntensity =
        item.baseIntensity * (0.45 + lighting.lampEmissiveIntensity * 0.72);
    }
    if (options.daylightBackdropMat) {
      if (lighting.t < 0.5) {
        tmpColor.copy(dayWindowColor).lerp(sunsetWindowColor, Math.max(0, (lighting.t - 0.25) / 0.42));
      } else if (lighting.t < 0.75) {
        tmpColor.copy(dayWindowColor).lerp(sunsetWindowColor, (lighting.t - 0.33) / 0.34);
      } else {
        tmpColor.copy(sunsetWindowColor).lerp(nightWindowColor, (lighting.t - 0.67) / 0.33);
      }
      options.daylightBackdropMat.color.copy(tmpColor);
    }
  };
}

export function createRoomCutawayEntry(
  side: RoomWallSide,
  group: THREE.Group,
  halfX: number,
  halfZ: number,
  heightM: number
): CutawayWallEntry {
  switch (side) {
    case 'west':
      return { side, group, inwardNormal: [1, 0, 0], wallPoint: [-halfX, heightM / 2, 0] };
    case 'east':
      return { side, group, inwardNormal: [-1, 0, 0], wallPoint: [halfX, heightM / 2, 0] };
    case 'north':
      return { side, group, inwardNormal: [0, 0, 1], wallPoint: [0, heightM / 2, -halfZ] };
    case 'south':
      return { side, group, inwardNormal: [0, 0, -1], wallPoint: [0, heightM / 2, halfZ] };
  }
}
