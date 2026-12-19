import * as THREE from 'three';
import { createLuminaMaterials } from '../luminaMaterials';
import {
  createRoomBoxMesh,
  createRoomLightingController,
  shouldShowWallForCamera,
} from './roomArchitectureUtils';
import type { BuiltRoom3D, CutawayWallEntry, Room3DDimensions } from './types';

export const LIVING_ROOM_3D_DIMENSIONS: Room3DDimensions = {
  lengthCm: 330,
  widthCm: 340,
  areaSqM: 11.22,
  clearHeightCm: 280,
  isProvisionalHeight: true,
};

function createAbstractWallArtTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#EAE2D4';
  ctx.fillRect(0, 0, 512, 384);

  // Warm organic modernist architectural shapes matching interior palette
  ctx.fillStyle = '#C9B39B';
  ctx.beginPath();
  ctx.arc(170, 210, 115, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#8F4E3E';
  ctx.beginPath();
  ctx.roundRect(245, 72, 165, 220, 18);
  ctx.fill();

  ctx.fillStyle = '#38302C';
  ctx.beginPath();
  ctx.arc(335, 165, 58, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#F5F0E6';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(95, 290);
  ctx.bezierCurveTo(190, 140, 290, 260, 420, 110);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTvScreenTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 288;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 288);
  grad.addColorStop(0, '#181A1E');
  grad.addColorStop(0.5, '#252930');
  grad.addColorStop(1, '#121316');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 288);

  // Subtle architectural glass reflection sheen
  ctx.fillStyle = 'rgba(255, 248, 236, 0.045)';
  ctx.beginPath();
  ctx.moveTo(40, 0);
  ctx.lineTo(195, 0);
  ctx.lineTo(80, 288);
  ctx.lineTo(0, 288);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStoneBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#909090';
  ctx.fillRect(0, 0, 256, 256);

  // Crisp subtle tile grout seams for bump relief
  ctx.strokeStyle = '#383838';
  ctx.lineWidth = 3;
  ctx.strokeRect(1, 1, 126, 126);
  ctx.strokeRect(129, 1, 126, 126);
  ctx.strokeRect(1, 129, 126, 126);
  ctx.strokeRect(129, 129, 126, 126);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function addWallRunWithSkirting(
  parent: THREE.Group,
  lengthM: number,
  heightM: number,
  thicknessM: number,
  skirtingMat: THREE.Material,
  wallMat: THREE.Material,
  capMat: THREE.Material,
  skirtingHeightM = 0.12
) {
  createRoomBoxMesh(parent, lengthM, heightM, thicknessM, 0, heightM / 2, 0, wallMat);
  createRoomBoxMesh(
    parent,
    lengthM,
    0.025,
    thicknessM + 0.008,
    0,
    heightM + 0.0125,
    0,
    capMat,
    false,
    false
  );
  // Interior-side baseboard skirting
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

function addFramedDoor(
  parent: THREE.Group,
  widthM: number,
  heightM: number,
  wallThicknessM: number,
  centerX: number,
  frameMat: THREE.Material,
  doorLeafMat: THREE.Material,
  brassMat: THREE.Material,
  swingAngleRad = 0.42
) {
  const g = new THREE.Group();
  g.position.set(centerX, 0, 0);

  const jambW = 0.055;
  const frameDepth = wallThicknessM + 0.026;
  // Left & right jambs + top header casing
  createRoomBoxMesh(g, jambW, heightM, frameDepth, -widthM / 2 + jambW / 2, heightM / 2, 0, frameMat);
  createRoomBoxMesh(g, jambW, heightM, frameDepth, widthM / 2 - jambW / 2, heightM / 2, 0, frameMat);
  createRoomBoxMesh(g, widthM + 0.04, jambW, frameDepth, 0, heightM - jambW / 2, 0, frameMat);

  // Door leaf pivoted on hinge edge
  const leafW = widthM - jambW * 2 - 0.01;
  const leafH = heightM - jambW - 0.01;
  const pivot = new THREE.Group();
  pivot.position.set(-widthM / 2 + jambW + 0.005, 0, -wallThicknessM * 0.15);
  pivot.rotation.y = swingAngleRad;

  createRoomBoxMesh(pivot, leafW, leafH, 0.045, leafW / 2, leafH / 2, 0, doorLeafMat);
  // Subtle recessed architectural groove trim on door face
  createRoomBoxMesh(pivot, 0.02, leafH - 0.18, 0.052, leafW * 0.24, leafH / 2, 0, frameMat, false);
  // Lever handle (both faces)
  createRoomBoxMesh(pivot, 0.11, 0.024, 0.085, leafW - 0.09, 1.02, 0, brassMat, false);

  g.add(pivot);
  parent.add(g);
}

function addArchitecturalWindow(
  parent: THREE.Group,
  widthM: number,
  sillM: number,
  topM: number,
  wallThicknessM: number,
  centerX: number,
  charcoalMat: THREE.Material,
  glassMat: THREE.Material,
  drapeMat: THREE.Material,
  sheerMat: THREE.Material,
  daylightBackdropMat: THREE.Material
) {
  const g = new THREE.Group();
  g.position.set(centerX, 0, 0);

  const winH = topM - sillM;
  const winMidY = sillM + winH / 2;
  const frameDepth = wallThicknessM * 0.72;

  // Outer perimeter frame
  createRoomBoxMesh(g, widthM, 0.055, frameDepth, 0, sillM + 0.0275, 0, charcoalMat);
  createRoomBoxMesh(g, widthM, 0.055, frameDepth, 0, topM - 0.0275, 0, charcoalMat);
  createRoomBoxMesh(g, 0.05, winH, frameDepth, -widthM / 2 + 0.025, winMidY, 0, charcoalMat);
  createRoomBoxMesh(g, 0.05, winH, frameDepth, widthM / 2 - 0.025, winMidY, 0, charcoalMat);

  // Two vertical sliding mullions (3-panel glazing)
  createRoomBoxMesh(g, 0.036, winH - 0.08, frameDepth * 0.8, -widthM / 6, winMidY, 0, charcoalMat);
  createRoomBoxMesh(g, 0.036, winH - 0.08, frameDepth * 0.8, widthM / 6, winMidY, 0, charcoalMat);

  // Tinted glazing pane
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

  // Soft sunlit exterior sky-glaze plane behind glass (outside face)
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

  // Curtain rod & pleated side drapes on interior (+Z in wall-local coords)
  const drapeZ = wallThicknessM / 2 + 0.065;
  createRoomBoxMesh(g, widthM + 0.36, 0.022, 0.022, 0, topM + 0.14, drapeZ, charcoalMat, false);

  const drapeH = topM + 0.12;
  for (const side of [-1, 1]) {
    const outerX = side * (widthM / 2 + 0.08);
    // 3 soft fabric folds per outer taupe drape
    for (let f = 0; f < 3; f++) {
      const fx = outerX - side * f * 0.06;
      const fold = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.038, drapeH, 10), drapeMat);
      fold.position.set(fx, drapeH / 2 + 0.01, drapeZ + (f % 2 === 0 ? 0.01 : -0.008));
      fold.castShadow = true;
      fold.receiveShadow = true;
      g.add(fold);
    }
    // Sheer inner ivory curtain panel
    const sheerX = side * (widthM / 2 - 0.14);
    createRoomBoxMesh(g, 0.22, drapeH - 0.02, 0.024, sheerX, drapeH / 2 + 0.01, drapeZ - 0.02, sheerMat, false);
  }

  parent.add(g);
}

function addIndoorPottedPlant(
  parent: THREE.Group,
  x: number,
  z: number,
  scale: number,
  potMat: THREE.Material,
  soilMat: THREE.Material,
  stemMat: THREE.Material,
  leafMat: THREE.Material,
  leafAltMat: THREE.Material
) {
  const plant = new THREE.Group();
  plant.position.set(x, 0, z);

  // Lathe ceramic planter profile grounded at y = 0
  const potPoints = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.11 * scale, 0),
    new THREE.Vector2(0.145 * scale, 0.16 * scale),
    new THREE.Vector2(0.155 * scale, 0.34 * scale),
    new THREE.Vector2(0.14 * scale, 0.34 * scale),
    new THREE.Vector2(0.13 * scale, 0.29 * scale),
    new THREE.Vector2(0.001, 0.29 * scale),
  ];
  const potMesh = new THREE.Mesh(new THREE.LatheGeometry(potPoints, 20), potMat);
  potMesh.castShadow = true;
  potMesh.receiveShadow = true;
  plant.add(potMesh);

  const soilDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.132 * scale, 0.132 * scale, 0.02, 16), soilMat);
  soilDisc.position.y = 0.29 * scale;
  plant.add(soilDisc);

  // Multi-stem branching sculptural indoor tree with layered angled leaf blades
  const stems: Array<{
    topX: number;
    topY: number;
    topZ: number;
    leafCount: number;
    leafScale: number;
  }> = [
    { topX: 0, topY: 1.06, topZ: 0, leafCount: 6, leafScale: 1.05 },
    { topX: -0.14, topY: 0.92, topZ: 0.09, leafCount: 5, leafScale: 0.95 },
    { topX: 0.14, topY: 0.88, topZ: -0.09, leafCount: 5, leafScale: 0.92 },
    { topX: -0.08, topY: 0.72, topZ: -0.14, leafCount: 4, leafScale: 0.85 },
    { topX: 0.11, topY: 0.76, topZ: 0.13, leafCount: 4, leafScale: 0.88 },
  ];

  const leafGeo = new THREE.SphereGeometry(0.085, 8, 6);
  stems.forEach((s, idx) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.28 * scale, 0),
      new THREE.Vector3(s.topX * 0.45 * scale, s.topY * 0.65 * scale, s.topZ * 0.45 * scale),
      new THREE.Vector3(s.topX * scale, s.topY * scale, s.topZ * scale),
    ]);
    const stemGeo = new THREE.TubeGeometry(curve, 8, 0.011 * scale, 6, false);
    const stemMesh = new THREE.Mesh(stemGeo, stemMat);
    stemMesh.castShadow = true;
    plant.add(stemMesh);

    const nodeX = s.topX * scale;
    const nodeY = s.topY * scale;
    const nodeZ = s.topZ * scale;

    for (let k = 0; k < s.leafCount; k++) {
      const yaw = ((k + idx * 0.6) * Math.PI * 2) / s.leafCount;
      const pitch = 0.28 + (k % 2) * 0.22;
      const bladeHolder = new THREE.Group();
      bladeHolder.position.set(nodeX, nodeY, nodeZ);
      bladeHolder.rotation.set(0, yaw, 0);

      const blade = new THREE.Mesh(leafGeo, (idx + k) % 2 === 0 ? leafMat : leafAltMat);
      blade.scale.set(0.68 * scale * s.leafScale, 0.11 * scale * s.leafScale, 1.35 * scale * s.leafScale);
      blade.position.set(0, 0.03 * scale, 0.085 * scale * s.leafScale);
      blade.rotation.x = -pitch;
      blade.castShadow = true;
      bladeHolder.add(blade);
      plant.add(bladeHolder);
    }
  });

  parent.add(plant);
}

export function buildLivingRoom3D(isSoftwareGl: boolean): BuiltRoom3D {
  const maxAniso = isSoftwareGl ? 1 : 8;
  const mats = createLuminaMaterials(maxAniso);

  const lengthM = LIVING_ROOM_3D_DIMENSIONS.lengthCm / 100; // 3.30 m (X axis)
  const widthM = LIVING_ROOM_3D_DIMENSIONS.widthCm / 100; // 3.40 m (Z axis)
  const heightM = LIVING_ROOM_3D_DIMENSIONS.clearHeightCm / 100; // 2.80 m (Y axis)
  const wallThicknessM = 0.14;
  const halfX = lengthM / 2; // 1.65 m
  const halfZ = widthM / 2; // 1.70 m

  const artTex = createAbstractWallArtTexture();
  artTex.anisotropy = maxAniso;
  const tvTex = createTvScreenTexture();
  tvTex.anisotropy = maxAniso;
  const stoneBump = createStoneBumpTexture();

  // Bind crisp stone bump relief onto stoneFloor with richer warm cream travertine contrast
  mats.stoneFloor.color.set('#E2DACB');
  mats.stoneFloor.bumpMap = stoneBump;
  mats.stoneFloor.bumpScale = 0.014;
  mats.stoneFloor.roughness = 0.34;
  mats.stoneFloor.needsUpdate = true;

  mats.rugNeutral.color.set('#EAE3D5');
  mats.rugNeutral.roughness = 0.94;
  mats.rugNeutral.needsUpdate = true;

  const extraMaterials: THREE.Material[] = [];
  const trackMat = <T extends THREE.Material>(m: T): T => {
    extraMaterials.push(m);
    return m;
  };

  const warmIvoryWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#F3EEE4',
      roughness: 0.86,
      metalness: 0.0,
    })
  );
  const exteriorWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#DDD5C7',
      roughness: 0.84,
      metalness: 0.0,
    })
  );
  const skirtingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#D4CAB9',
      roughness: 0.65,
      metalness: 0.03,
    })
  );
  const sofaBeigeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#DDD2C1',
      roughness: 0.9,
      metalness: 0.0,
    })
  );
  const rugBorderMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#C7BAA5',
      roughness: 0.94,
      metalness: 0.0,
    })
  );
  const cushionRustMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#9C4B3B',
      roughness: 0.86,
      metalness: 0.0,
    })
  );
  const cushionCamelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#C39F7B',
      roughness: 0.86,
      metalness: 0.0,
    })
  );
  const drapeTaupeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#8E7D6A',
      roughness: 0.92,
      metalness: 0.0,
    })
  );
  const sheerCurtainMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#F6F2EA',
      roughness: 0.92,
      transparent: true,
      opacity: 0.82,
    })
  );
  const daylightBackdropMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#EFF5F8',
    })
  );
  const artCanvasMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: artTex,
      roughness: 0.72,
      metalness: 0.0,
    })
  );
  const tvScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: tvTex,
      roughness: 0.14,
      metalness: 0.3,
    })
  );
  const coveGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FFF7E4',
      emissive: new THREE.Color('#FFD194'),
      emissiveIntensity: 1.55,
      roughness: 0.4,
    })
  );
  const ceramicIvoryMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#EFEBE2',
      roughness: 0.45,
      metalness: 0.04,
    })
  );
  const soilMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#46372C',
      roughness: 0.95,
    })
  );
  const foliageDarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#3D6240',
      roughness: 0.76,
    })
  );

  const root = new THREE.Group();
  root.name = 'living-room-3d-root';

  // 1. Floor Geometry (330 x 340 cm Cream Stone Flooring + Threshold Aprons + Architectural Sub-Slab + Woven Rug)
  createRoomBoxMesh(
    root,
    lengthM + wallThicknessM * 2 + 0.72,
    0.14,
    widthM + wallThicknessM * 2 + 0.72,
    0,
    -0.085,
    0,
    mats.slabBase,
    false,
    true
  );
  createRoomBoxMesh(
    root,
    lengthM + 0.68,
    0.02,
    widthM + 0.68,
    0,
    -0.01,
    0,
    mats.stoneFloor,
    false,
    true
  );

  // Woven area rug with crisp warm border offset above stone floor (zero Z-fighting)
  createRoomBoxMesh(root, 2.12, 0.011, 1.66, 0.04, 0.0055, 0.28, rugBorderMat, false, true);
  createRoomBoxMesh(root, 2.02, 0.014, 1.56, 0.04, 0.009, 0.28, mats.rugNeutral, false, true);

  // 2. Four Architectural Walls (aligned to Lumina A(1) floor plan)
  // Helper: each wall group is positioned on its inner face plane & oriented so wall-local +Z points into room interior.
  const cutawayWalls: CutawayWallEntry[] = [];

  // --- WEST WALL (x = -1.65, length = 3.40m along Z, inward normal +X) ---
  const westGroup = new THREE.Group();
  westGroup.name = 'wall-west';
  westGroup.position.set(-halfX - wallThicknessM / 2, 0, 0);
  westGroup.rotation.y = Math.PI / 2; // local +X maps to -Z, local +Z maps to +X (into room)
  // In local X (running from z = +1.70 to z = -1.70):
  // Bedroom 3 doorway at NW corner (z = -1.52..-0.68 -> local x = +0.68..+1.52)
  {
    const doorStartX = 0.68;
    const doorEndX = 1.52;
    const doorW = doorEndX - doorStartX;
    const doorH = 2.15;
    // Solid south-west span (-1.70 .. +0.68 -> length 2.38, center -0.51)
    const southSpan = new THREE.Group();
    southSpan.position.set(-0.51, 0, 0);
    addWallRunWithSkirting(southSpan, 2.38, heightM, wallThicknessM, skirtingMat, warmIvoryWallMat, mats.wallCutCap);
    westGroup.add(southSpan);

    // Lintel above Bed 3 door
    createRoomBoxMesh(
      westGroup,
      doorW,
      heightM - doorH,
      wallThicknessM,
      (doorStartX + doorEndX) / 2,
      doorH + (heightM - doorH) / 2,
      0,
      warmIvoryWallMat
    );
    createRoomBoxMesh(
      westGroup,
      doorW,
      0.025,
      wallThicknessM + 0.008,
      (doorStartX + doorEndX) / 2,
      heightM + 0.0125,
      0,
      mats.wallCutCap,
      false
    );
    addFramedDoor(
      westGroup,
      doorW,
      doorH,
      wallThicknessM,
      (doorStartX + doorEndX) / 2,
      mats.darkWalnut,
      mats.oakWood,
      mats.brassGold,
      -0.45
    );

    // Corner pier north of Bed 3 door (local x = 1.52..1.70 -> length 0.18, center 1.61)
    const nwPier = new THREE.Group();
    nwPier.position.set(1.61, 0, 0);
    addWallRunWithSkirting(nwPier, 0.18, heightM, wallThicknessM, skirtingMat, warmIvoryWallMat, mats.wallCutCap);
    westGroup.add(nwPier);

    // Framed modern artwork above sofa on West Wall
    const artGroup = new THREE.Group();
    artGroup.position.set(-0.42, 1.66, wallThicknessM / 2 + 0.016);
    createRoomBoxMesh(artGroup, 1.18, 0.86, 0.03, 0, 0, 0, mats.charcoalFrame);
    createRoomBoxMesh(artGroup, 1.1, 0.78, 0.012, 0, 0, 0.016, artCanvasMat, false);
    westGroup.add(artGroup);
  }
  root.add(westGroup);
  cutawayWalls.push({
    side: 'west',
    group: westGroup,
    inwardNormal: [1, 0, 0],
    wallPoint: [-halfX, heightM / 2, 0],
  });

  // --- EAST WALL (x = +1.65, length = 3.40m along Z, inward normal -X) ---
  const eastGroup = new THREE.Group();
  eastGroup.name = 'wall-east';
  eastGroup.position.set(halfX + wallThicknessM / 2, 0, 0);
  eastGroup.rotation.y = -Math.PI / 2; // local +X maps to +Z, local +Z maps to -X (into room)
  // Bedroom 2 doorway at NE corner (z = -1.52..-0.68 -> local x = -1.52..-0.68)
  {
    const doorStartX = -1.52;
    const doorEndX = -0.68;
    const doorW = doorEndX - doorStartX;
    const doorH = 2.15;

    const nePier = new THREE.Group();
    nePier.position.set(-1.61, 0, 0);
    addWallRunWithSkirting(nePier, 0.18, heightM, wallThicknessM, skirtingMat, warmIvoryWallMat, mats.wallCutCap);
    eastGroup.add(nePier);

    createRoomBoxMesh(
      eastGroup,
      doorW,
      heightM - doorH,
      wallThicknessM,
      (doorStartX + doorEndX) / 2,
      doorH + (heightM - doorH) / 2,
      0,
      warmIvoryWallMat
    );
    createRoomBoxMesh(
      eastGroup,
      doorW,
      0.025,
      wallThicknessM + 0.008,
      (doorStartX + doorEndX) / 2,
      heightM + 0.0125,
      0,
      mats.wallCutCap,
      false
    );
    addFramedDoor(
      eastGroup,
      doorW,
      doorH,
      wallThicknessM,
      (doorStartX + doorEndX) / 2,
      mats.darkWalnut,
      mats.oakWood,
      mats.brassGold,
      0.42
    );

    // Solid TV Feature Wall Span (local x = -0.68..+1.70 -> length 2.38, center +0.51)
    const eastSolidSpan = new THREE.Group();
    eastSolidSpan.position.set(0.51, 0, 0);
    addWallRunWithSkirting(eastSolidSpan, 2.38, heightM, wallThicknessM, skirtingMat, warmIvoryWallMat, mats.wallCutCap);
    eastGroup.add(eastSolidSpan);

    // Marble TV backing feature panel + Fluted Natural Oak Slats + Floating Console + TV (centered at local x = 0.28)
    const tvCenterX = 0.28;
    const featureZ = wallThicknessM / 2;
    // Cream marble backing slab
    createRoomBoxMesh(eastGroup, 1.52, 2.66, 0.024, tvCenterX, 1.46, featureZ + 0.012, mats.marbleTop);
    // Warm recessed vertical glow strips beside marble panel
    createRoomBoxMesh(eastGroup, 0.014, 2.62, 0.012, tvCenterX - 0.77, 1.45, featureZ + 0.01, coveGlowMat, false);
    createRoomBoxMesh(eastGroup, 0.014, 2.62, 0.012, tvCenterX + 0.77, 1.45, featureZ + 0.01, coveGlowMat, false);

    // Natural oak fluted slats flanking marble TV wall
    for (let i = 0; i < 6; i++) {
      createRoomBoxMesh(eastGroup, 0.032, 2.68, 0.028, tvCenterX - 0.86 - i * 0.056, 1.46, featureZ + 0.014, mats.oakWood);
      createRoomBoxMesh(eastGroup, 0.032, 2.68, 0.028, tvCenterX + 0.86 + i * 0.056, 1.46, featureZ + 0.014, mats.oakWood);
    }

    // Wall-mounted slim Television
    createRoomBoxMesh(eastGroup, 1.28, 0.74, 0.038, tvCenterX, 1.38, featureZ + 0.044, mats.charcoalFrame);
    createRoomBoxMesh(eastGroup, 1.23, 0.69, 0.01, tvCenterX, 1.38, featureZ + 0.064, tvScreenMat, false);

    // Floating walnut & ivory media console + warm indirect LED underglow
    const consoleY = 0.38;
    createRoomBoxMesh(eastGroup, 1.84, 0.28, 0.36, tvCenterX, consoleY, featureZ + 0.18, mats.darkWalnut);
    // Two ivory drawer fronts
    createRoomBoxMesh(eastGroup, 0.56, 0.22, 0.02, tvCenterX - 0.58, consoleY, featureZ + 0.365, mats.linenIvory, false);
    createRoomBoxMesh(eastGroup, 0.56, 0.22, 0.02, tvCenterX + 0.58, consoleY, featureZ + 0.365, mats.linenIvory, false);
    // Warm under-cabinet indirect lighting strip
    createRoomBoxMesh(eastGroup, 1.76, 0.014, 0.04, tvCenterX, consoleY - 0.145, featureZ + 0.14, coveGlowMat, false);
    // Minimal console decor objects
    const consoleVase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.038, 0.055, 0.18, 12),
      mats.charcoalFrame
    );
    consoleVase.position.set(tvCenterX - 0.65, consoleY + 0.23, featureZ + 0.2);
    consoleVase.castShadow = true;
    eastGroup.add(consoleVase);
    createRoomBoxMesh(eastGroup, 0.34, 0.035, 0.16, tvCenterX, consoleY + 0.16, featureZ + 0.2, mats.charcoalFrame);
  }
  root.add(eastGroup);
  cutawayWalls.push({
    side: 'east',
    group: eastGroup,
    inwardNormal: [-1, 0, 0],
    wallPoint: [halfX, heightM / 2, 0],
  });

  // --- SOUTH WALL (z = +1.70, width = 3.30m along X, inward normal -Z) ---
  const southGroup = new THREE.Group();
  southGroup.name = 'wall-south';
  southGroup.position.set(0, 0, halfZ + wallThicknessM / 2);
  southGroup.rotation.y = Math.PI; // local +X maps to -X, local +Z maps to -Z (into room)
  // In wall-local X (running from x = +1.65 (East) to x = -1.65 (West)):
  // Main Entrance Door at SE (world x = +0.62..+1.50 -> local x = -1.50..-0.62)
  // Glazed Window at SW/Center (world x = -1.25..+0.35 -> local x = -0.35..+1.25)
  {
    const mdStart = -1.5;
    const mdEnd = -0.62;
    const mdW = mdEnd - mdStart;
    const mdH = 2.18;

    // East corner pier (-1.65..-1.50)
    const sePier = new THREE.Group();
    sePier.position.set(-1.575, 0, 0);
    addWallRunWithSkirting(sePier, 0.15, heightM, wallThicknessM, skirtingMat, warmIvoryWallMat, mats.wallCutCap);
    southGroup.add(sePier);

    // Main Door lintel + oak entrance door
    createRoomBoxMesh(
      southGroup,
      mdW,
      heightM - mdH,
      wallThicknessM,
      (mdStart + mdEnd) / 2,
      mdH + (heightM - mdH) / 2,
      0,
      warmIvoryWallMat
    );
    createRoomBoxMesh(
      southGroup,
      mdW,
      0.025,
      wallThicknessM + 0.008,
      (mdStart + mdEnd) / 2,
      heightM + 0.0125,
      0,
      mats.wallCutCap,
      false
    );
    addFramedDoor(
      southGroup,
      mdW,
      mdH,
      wallThicknessM,
      (mdStart + mdEnd) / 2,
      mats.darkWalnut,
      mats.darkWalnut,
      mats.brassGold,
      0.32
    );

    // Pier between Main Door & Window (-0.62..-0.35 -> length 0.27, center -0.485)
    const midPier = new THREE.Group();
    midPier.position.set(-0.485, 0, 0);
    addWallRunWithSkirting(midPier, 0.27, heightM, wallThicknessM, skirtingMat, warmIvoryWallMat, mats.wallCutCap);
    southGroup.add(midPier);

    // Glazed Window (-0.35..+1.25 -> width 1.60, center +0.45)
    const winStart = -0.35;
    const winEnd = 1.25;
    const winW = winEnd - winStart;
    const winCenter = (winStart + winEnd) / 2;
    const winSill = 0.2;
    const winTop = 2.34;
    // Low sill wall + skirting
    const sillWall = new THREE.Group();
    sillWall.position.set(winCenter, 0, 0);
    addWallRunWithSkirting(sillWall, winW, winSill, wallThicknessM, skirtingMat, warmIvoryWallMat, mats.wallCutCap);
    southGroup.add(sillWall);
    // Upper header above window
    createRoomBoxMesh(
      southGroup,
      winW,
      heightM - winTop,
      wallThicknessM,
      winCenter,
      winTop + (heightM - winTop) / 2,
      0,
      warmIvoryWallMat
    );
    createRoomBoxMesh(
      southGroup,
      winW,
      0.025,
      wallThicknessM + 0.008,
      winCenter,
      heightM + 0.0125,
      0,
      mats.wallCutCap,
      false
    );
    addArchitecturalWindow(
      southGroup,
      winW,
      winSill,
      winTop,
      wallThicknessM,
      winCenter,
      mats.charcoalFrame,
      mats.glassPane,
      drapeTaupeMat,
      sheerCurtainMat,
      daylightBackdropMat
    );

    // West corner pier (+1.25..+1.65 -> length 0.40, center +1.45)
    const swPier = new THREE.Group();
    swPier.position.set(1.45, 0, 0);
    addWallRunWithSkirting(swPier, 0.4, heightM, wallThicknessM, skirtingMat, warmIvoryWallMat, mats.wallCutCap);
    southGroup.add(swPier);
  }
  root.add(southGroup);
  cutawayWalls.push({
    side: 'south',
    group: southGroup,
    inwardNormal: [0, 0, -1],
    wallPoint: [0, heightM / 2, halfZ],
  });

  // --- NORTH WALL (z = -1.70, width = 3.30m along X, inward normal +Z) ---
  // Wide cased archway opening toward Dining Room (per CAD plan)
  const northGroup = new THREE.Group();
  northGroup.name = 'wall-north';
  northGroup.position.set(0, 0, -halfZ - wallThicknessM / 2);
  {
    const archW = 2.1;
    const archH = 2.34;
    const pierW = (lengthM - archW) / 2; // 0.60 m each side

    const nwPier = new THREE.Group();
    nwPier.position.set(-halfX + pierW / 2, 0, 0);
    addWallRunWithSkirting(nwPier, pierW, heightM, wallThicknessM, skirtingMat, exteriorWallMat, mats.wallCutCap);
    northGroup.add(nwPier);

    const nePier = new THREE.Group();
    nePier.position.set(halfX - pierW / 2, 0, 0);
    addWallRunWithSkirting(nePier, pierW, heightM, wallThicknessM, skirtingMat, exteriorWallMat, mats.wallCutCap);
    northGroup.add(nePier);

    // Archway header beam + cased timber portal trim
    createRoomBoxMesh(
      northGroup,
      archW,
      heightM - archH,
      wallThicknessM,
      0,
      archH + (heightM - archH) / 2,
      0,
      warmIvoryWallMat
    );
    createRoomBoxMesh(
      northGroup,
      archW,
      0.025,
      wallThicknessM + 0.008,
      0,
      heightM + 0.0125,
      0,
      mats.wallCutCap,
      false
    );
    // Portal casing trim
    createRoomBoxMesh(northGroup, 0.04, archH, wallThicknessM + 0.02, -archW / 2 + 0.02, archH / 2, 0, mats.oakWood);
    createRoomBoxMesh(northGroup, 0.04, archH, wallThicknessM + 0.02, archW / 2 - 0.02, archH / 2, 0, mats.oakWood);
    createRoomBoxMesh(northGroup, archW, 0.04, wallThicknessM + 0.02, 0, archH - 0.02, 0, mats.oakWood);
  }
  root.add(northGroup);
  cutawayWalls.push({
    side: 'north',
    group: northGroup,
    inwardNormal: [0, 0, 1],
    wallPoint: [0, heightM / 2, -halfZ],
  });

  // 3. Toggleable Ceiling Assembly (Recessed Cove Tray + Warm Indirect Lighting + Double-Ring Chandelier)
  const ceilingGroup = new THREE.Group();
  ceilingGroup.name = 'living-room-ceiling';
  {
    const trayHalfX = 1.05;
    const trayHalfZ = 1.12;
    const outerDrop = 0.14;
    const ceilY = heightM;

    // Upper recessed tray ceiling slab
    createRoomBoxMesh(ceilingGroup, lengthM + wallThicknessM * 2, 0.06, widthM + wallThicknessM * 2, 0, ceilY + 0.03, 0, warmIvoryWallMat, false, true);

    // Perimeter coffered false-ceiling bulkhead framing the recessed tray
    const northBulkD = halfZ - trayHalfZ;
    createRoomBoxMesh(ceilingGroup, lengthM, outerDrop, northBulkD, 0, ceilY - outerDrop / 2, -halfZ + northBulkD / 2, warmIvoryWallMat);
    createRoomBoxMesh(ceilingGroup, lengthM, outerDrop, northBulkD, 0, ceilY - outerDrop / 2, halfZ - northBulkD / 2, warmIvoryWallMat);
    const sideBulkW = halfX - trayHalfX;
    createRoomBoxMesh(ceilingGroup, sideBulkW, outerDrop, trayHalfZ * 2, -halfX + sideBulkW / 2, ceilY - outerDrop / 2, 0, warmIvoryWallMat);
    createRoomBoxMesh(ceilingGroup, sideBulkW, outerDrop, trayHalfZ * 2, halfX - sideBulkW / 2, ceilY - outerDrop / 2, 0, warmIvoryWallMat);

    // Warm indirect cove lighting strips tucked inside the tray rim
    createRoomBoxMesh(ceilingGroup, trayHalfX * 2, 0.02, 0.03, 0, ceilY - 0.02, -trayHalfZ + 0.015, coveGlowMat, false);
    createRoomBoxMesh(ceilingGroup, trayHalfX * 2, 0.02, 0.03, 0, ceilY - 0.02, trayHalfZ - 0.015, coveGlowMat, false);
    createRoomBoxMesh(ceilingGroup, 0.03, 0.02, trayHalfZ * 2, -trayHalfX + 0.015, ceilY - 0.02, 0, coveGlowMat, false);
    createRoomBoxMesh(ceilingGroup, 0.03, 0.02, trayHalfZ * 2, trayHalfX - 0.015, ceilY - 0.02, 0, coveGlowMat, false);

    // 4 recessed perimeter spotlights
    for (const [lx, lz] of [
      [-1.32, -1.36],
      [1.32, -1.36],
      [-1.32, 1.36],
      [1.32, 1.36],
    ]) {
      const spotTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.01, 14), mats.charcoalFrame);
      spotTrim.position.set(lx, ceilY - outerDrop - 0.002, lz);
      ceilingGroup.add(spotTrim);
      const spotBulb = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.012, 12), coveGlowMat);
      spotBulb.position.set(lx, ceilY - outerDrop - 0.004, lz);
      ceilingGroup.add(spotBulb);
    }

    // Modern Double-Ring Brass & Warm LED Chandelier (from 01_living_room.jpg reference)
    const chandelier = new THREE.Group();
    chandelier.position.set(0, ceilY, 0.22);

    const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 18), mats.brassGold);
    canopy.position.y = -0.015;
    chandelier.add(canopy);

    // Outer brass + diffuser ring
    const outerRingY = -0.34;
    const outerBrass = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.018, 12, 40), mats.brassGold);
    outerBrass.rotation.x = Math.PI / 2;
    outerBrass.position.y = outerRingY;
    chandelier.add(outerBrass);

    const outerLed = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.012, 10, 40), coveGlowMat);
    outerLed.rotation.x = Math.PI / 2;
    outerLed.position.y = outerRingY - 0.012;
    chandelier.add(outerLed);

    // Inner brass + diffuser ring
    const innerRingY = -0.45;
    const innerBrass = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.015, 12, 36), mats.brassGold);
    innerBrass.rotation.x = Math.PI / 2;
    innerBrass.position.y = innerRingY;
    chandelier.add(innerBrass);

    const innerLed = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.01, 10, 36), coveGlowMat);
    innerLed.rotation.x = Math.PI / 2;
    innerLed.position.y = innerRingY - 0.01;
    chandelier.add(innerLed);

    // 3 thin suspension wires
    for (let i = 0; i < 3; i++) {
      const ang = (i * Math.PI * 2) / 3;
      const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.45, 6), mats.brassGold);
      wire.position.set(Math.cos(ang) * 0.3, -0.225, Math.sin(ang) * 0.3);
      chandelier.add(wire);
    }

    ceilingGroup.add(chandelier);
  }
  root.add(ceilingGroup);

  // 4. Composite Multi-Part Furniture Ensemble (appropriately scaled to 330 x 340 cm)
  const furnitureGroup = new THREE.Group();
  furnitureGroup.name = 'living-room-furniture';

  // 4A. Beige Contemporary L-Shaped Sofa along West Wall (z = -0.38 .. +1.42)
  {
    const sofa = new THREE.Group();
    sofa.position.set(-1.18, 0, 0.48);

    // Dark walnut recessed plinth & feet
    createRoomBoxMesh(sofa, 0.78, 0.08, 1.82, -0.02, 0.04, 0, mats.darkWalnut);
    // Main 3-seat cushioned base & 3 individual seat cushions for crisp seam read
    createRoomBoxMesh(sofa, 0.82, 0.14, 1.84, 0, 0.15, 0, sofaBeigeMat);
    for (let i = -1; i <= 1; i++) {
      createRoomBoxMesh(sofa, 0.72, 0.12, 0.57, 0.04, 0.28, i * 0.6, sofaBeigeMat);
      // Backrest cushion
      const backCushion = createRoomBoxMesh(sofa, 0.18, 0.4, 0.56, -0.25, 0.52, i * 0.6, sofaBeigeMat);
      backCushion.rotation.z = -0.1;
    }
    // Upholstered spine backrest & armrests
    createRoomBoxMesh(sofa, 0.18, 0.68, 1.84, -0.35, 0.42, 0, sofaBeigeMat);
    createRoomBoxMesh(sofa, 0.82, 0.48, 0.14, 0, 0.34, -0.86, sofaBeigeMat);
    createRoomBoxMesh(sofa, 0.82, 0.48, 0.14, 0, 0.34, 0.86, sofaBeigeMat);

    // L-Chaise extension projecting east on South side of sofa
    createRoomBoxMesh(sofa, 0.66, 0.08, 0.72, 0.72, 0.04, 0.55, mats.darkWalnut);
    createRoomBoxMesh(sofa, 0.68, 0.24, 0.74, 0.72, 0.21, 0.55, sofaBeigeMat);

    // Rust-terracotta & camel accent throw pillows
    const p1 = createRoomBoxMesh(sofa, 0.1, 0.3, 0.32, -0.1, 0.48, -0.58, cushionRustMat);
    p1.rotation.set(0.12, 0.28, -0.22);
    const p2 = createRoomBoxMesh(sofa, 0.1, 0.28, 0.3, -0.1, 0.47, 0.02, cushionCamelMat);
    p2.rotation.set(-0.08, 0.18, -0.2);
    const p3 = createRoomBoxMesh(sofa, 0.1, 0.3, 0.32, -0.06, 0.48, 0.55, cushionRustMat);
    p3.rotation.set(0.15, -0.35, -0.2);

    furnitureGroup.add(sofa);

    // Compact oak round side table at north end of sofa
    const sideTable = new THREE.Group();
    sideTable.position.set(-1.32, 0, -0.56);
    const stTop = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 20), mats.oakWood);
    stTop.position.y = 0.48;
    stTop.castShadow = true;
    sideTable.add(stTop);
    const stLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 0.46, 14), mats.darkWalnut);
    stLeg.position.y = 0.23;
    stLeg.castShadow = true;
    sideTable.add(stLeg);
    const diffuser = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.12, 12), ceramicIvoryMat);
    diffuser.position.y = 0.56;
    sideTable.add(diffuser);
    furnitureGroup.add(sideTable);
  }

  // 4B. Circular Cream Marble & Fluted Oak Coffee Table + Centerpiece Decor
  {
    const table = new THREE.Group();
    table.position.set(0.14, 0, 0.22);

    const drumPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.33, 24), mats.oakWood);
    drumPedestal.position.y = 0.165;
    drumPedestal.castShadow = true;
    drumPedestal.receiveShadow = true;
    table.add(drumPedestal);

    const brassCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.235, 0.03, 24), mats.brassGold);
    brassCollar.position.y = 0.335;
    table.add(brassCollar);

    const marbleTop = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.45, 0.04, 32), mats.marbleTop);
    marbleTop.position.y = 0.365;
    marbleTop.castShadow = true;
    marbleTop.receiveShadow = true;
    table.add(marbleTop);

    // Sculptural ceramic tray + small botanical bowl on coffee table
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.06, 0.075, 16), ceramicIvoryMat);
    bowl.position.set(-0.08, 0.42, 0.04);
    bowl.castShadow = true;
    table.add(bowl);
    const miniPlant = new THREE.Mesh(new THREE.IcosahedronGeometry(0.085, 1), mats.foliageGreen);
    miniPlant.position.set(-0.08, 0.49, 0.04);
    table.add(miniPlant);
    createRoomBoxMesh(table, 0.2, 0.025, 0.14, 0.15, 0.398, -0.06, mats.linenIvory);

    furnitureGroup.add(table);
  }

  // 4C. Two Lush Composite Indoor Plants (non-overlapping with door swings)
  addIndoorPottedPlant(
    furnitureGroup,
    1.33,
    -0.46,
    1.18,
    ceramicIvoryMat,
    soilMat,
    mats.darkWalnut,
    mats.foliageGreen,
    foliageDarkMat
  );
  addIndoorPottedPlant(
    furnitureGroup,
    -0.55,
    1.36,
    0.88,
    ceramicIvoryMat,
    soilMat,
    mats.darkWalnut,
    mats.foliageGreen,
    foliageDarkMat
  );

  root.add(furnitureGroup);

  // 5. Warm Indirect Interior Lighting Rig inside Living Room
  const warmCoveLight = new THREE.PointLight('#FFD4A1', 1.45, 8.5, 1.4);
  warmCoveLight.position.set(0, 2.32, 0.15);
  warmCoveLight.castShadow = false;
  root.add(warmCoveLight);

  const tvGlowLight = new THREE.PointLight('#FFC788', 0.65, 4.5, 1.6);
  tvGlowLight.position.set(1.22, 0.55, 0.28);
  tvGlowLight.castShadow = false;
  root.add(tvGlowLight);

  const applyLighting = createRoomLightingController({
    pointLights: [
      { light: warmCoveLight, baseIntensity: 1.45 },
      { light: tvGlowLight, baseIntensity: 0.65 },
    ],
    emissiveMaterials: [{ mat: coveGlowMat, baseIntensity: 1.55 }],
    daylightBackdropMat,
  });

  function setCeilingVisible(visible: boolean) {
    ceilingGroup.visible = visible;
  }

  function updateCameraCutaway(cameraPosition: THREE.Vector3) {
    const bounds = { halfX, halfZ, heightY: heightM };
    for (const wall of cutawayWalls) {
      wall.group.visible = shouldShowWallForCamera(wall, cameraPosition, bounds);
    }
  }

  function dispose() {
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry?.dispose();
      }
    });
    extraMaterials.forEach((m) => m.dispose());
    artTex.dispose();
    tvTex.dispose();
    stoneBump.dispose();
    mats.dispose();
  }

  return {
    roomId: 'sim-01-living',
    dimensions: LIVING_ROOM_3D_DIMENSIONS,
    root,
    ceilingGroup,
    cutawayWalls,
    cameraDefaults: {
      position: [-0.24, 1.84, -3.15],
      target: [0.02, 1.08, 0.22],
      fov: 48,
      minDistance: 0.9,
      maxDistance: 7.4,
    },
    setCeilingVisible,
    updateCameraCutaway,
    applyLighting,
    dispose,
  };
}
