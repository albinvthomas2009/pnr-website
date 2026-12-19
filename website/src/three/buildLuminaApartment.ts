import * as THREE from 'three';
import {
  cadPxToWorldMetres,
  DEFAULT_3D_HEIGHT_CONFIG,
  type HeightConfig3D,
  LUMINA_A1_SIMULATOR_ROOMS,
  LUMINA_A1_WALLS,
  type SimulatorRoomHotspot,
  type WallSegmentSpec,
} from '../data/lumina3DArchitecture';
import { createLuminaMaterials, type LuminaMaterialLibrary } from './luminaMaterials';

export interface BuiltLuminaApartment {
  root: THREE.Group;
  materials: LuminaMaterialLibrary;
  interiorPointLights: THREE.PointLight[];
  roomHighlightMeshes: Map<string, THREE.Mesh>;
  roomRaycastTargets: THREE.Mesh[];
  setHighlightedRoom: (hoveredId: string | null, selectedId: string | null) => void;
  dispose: () => void;
}

function rectPxToWorld(rect: { x1: number; y1: number; x2: number; y2: number }) {
  const tl = cadPxToWorldMetres(rect.x1, rect.y1, 0);
  const br = cadPxToWorldMetres(rect.x2, rect.y2, 0);
  return {
    cx: (tl.x + br.x) / 2,
    cz: (tl.z + br.z) / 2,
    width: Math.abs(br.x - tl.x),
    depth: Math.abs(br.z - tl.z),
  };
}

function addBoxMesh(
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

function buildWallSegment(
  parent: THREE.Group,
  spec: WallSegmentSpec,
  wallHeightM: number,
  mats: LuminaMaterialLibrary
) {
  const start = cadPxToWorldMetres(spec.x1Px, spec.y1Px, 0);
  const end = cadPxToWorldMetres(spec.x2Px, spec.y2Px, 0);
  const dx = end.x - start.x;
  const dz = end.z - start.z;
  const totalLen = Math.hypot(dx, dz);
  if (totalLen < 0.05) return;

  const angle = Math.atan2(dz, dx);
  const thicknessM = spec.thicknessCm / 100;
  const hM = (spec.heightCm ?? wallHeightM * 100) / 100;
  const wallBodyMat = spec.isExterior ? mats.wallExterior : mats.wallPlaster;

  const wallGroup = new THREE.Group();
  wallGroup.position.set(start.x, 0, start.z);
  wallGroup.rotation.y = -angle;

  const openings = [...(spec.openings ?? [])].sort((a, b) => a.tStart - b.tStart);
  let cursor = 0;

  for (const op of openings) {
    if (op.tStart > cursor + 0.005) {
      const segLen = (op.tStart - cursor) * totalLen;
      const segCenter = (cursor + (op.tStart - cursor) / 2) * totalLen;
      addBoxMesh(wallGroup, segLen, hM, thicknessM, segCenter, hM / 2, 0, wallBodyMat);
      addBoxMesh(
        wallGroup,
        segLen,
        0.03,
        thicknessM + 0.008,
        segCenter,
        hM + 0.015,
        0,
        mats.wallCutCap,
        false
      );
    }

    const opLen = (op.tEnd - op.tStart) * totalLen;
    const opCenter = ((op.tStart + op.tEnd) / 2) * totalLen;
    const sillM = Math.max(0, (op.sillHeightCm ?? 0) / 100);
    const topM = Math.min(hM, (op.openingTopCm ?? 218) / 100);

    // Lower sill wall for windows
    if (op.kind === 'window' && sillM > 0.04) {
      addBoxMesh(wallGroup, opLen, sillM, thicknessM, opCenter, sillM / 2, 0, wallBodyMat);
    }

    // Lintel header above door/window up to cutaway wall height
    if (hM - topM > 0.04) {
      const lintelH = hM - topM;
      addBoxMesh(
        wallGroup,
        opLen,
        lintelH,
        thicknessM,
        opCenter,
        topM + lintelH / 2,
        0,
        wallBodyMat
      );
      addBoxMesh(
        wallGroup,
        opLen,
        0.03,
        thicknessM + 0.008,
        opCenter,
        hM + 0.015,
        0,
        mats.wallCutCap,
        false
      );
    }

    if (op.kind === 'window') {
      const glassH = Math.max(0.2, topM - sillM);
      const glassY = sillM + glassH / 2;
      // Charcoal perimeter mullions
      addBoxMesh(wallGroup, opLen, 0.04, thicknessM * 0.65, opCenter, sillM + 0.02, 0, mats.charcoalFrame);
      addBoxMesh(wallGroup, opLen, 0.04, thicknessM * 0.65, opCenter, topM - 0.02, 0, mats.charcoalFrame);
      addBoxMesh(wallGroup, 0.04, glassH, thicknessM * 0.65, opCenter - opLen / 2 + 0.02, glassY, 0, mats.charcoalFrame);
      addBoxMesh(wallGroup, 0.04, glassH, thicknessM * 0.65, opCenter + opLen / 2 - 0.02, glassY, 0, mats.charcoalFrame);
      addBoxMesh(wallGroup, 0.03, glassH, thicknessM * 0.55, opCenter, glassY, 0, mats.charcoalFrame);
      // Tinted glass pane
      addBoxMesh(wallGroup, Math.max(0.1, opLen - 0.06), Math.max(0.1, glassH - 0.06), 0.02, opCenter, glassY, 0, mats.glassPane, false, false);
    } else if (op.kind === 'door') {
      // Subtle timber door leaf slightly ajar for architectural realism
      const frameH = Math.min(hM, topM);
      addBoxMesh(wallGroup, 0.04, frameH, thicknessM + 0.02, opCenter - opLen / 2 + 0.02, frameH / 2, 0, mats.darkWalnut);
      addBoxMesh(wallGroup, 0.04, frameH, thicknessM + 0.02, opCenter + opLen / 2 - 0.02, frameH / 2, 0, mats.darkWalnut);
      const leafPivot = new THREE.Group();
      leafPivot.position.set(opCenter - opLen / 2 + 0.04, 0, 0);
      leafPivot.rotation.y = 0.55;
      addBoxMesh(
        leafPivot,
        Math.max(0.45, opLen - 0.08),
        frameH - 0.03,
        0.04,
        (opLen - 0.08) / 2,
        (frameH - 0.03) / 2,
        0,
        mats.oakWood
      );
      wallGroup.add(leafPivot);
    }

    cursor = op.tEnd;
  }

  if (cursor < 1 - 0.005) {
    const segLen = (1 - cursor) * totalLen;
    const segCenter = (cursor + (1 - cursor) / 2) * totalLen;
    addBoxMesh(wallGroup, segLen, hM, thicknessM, segCenter, hM / 2, 0, wallBodyMat);
    addBoxMesh(
      wallGroup,
      segLen,
      0.03,
      thicknessM + 0.008,
      segCenter,
      hM + 0.015,
      0,
      mats.wallCutCap,
      false
    );
  }

  parent.add(wallGroup);
}

function addPottedPlant(
  parent: THREE.Group,
  x: number,
  z: number,
  scale: number,
  mats: LuminaMaterialLibrary
) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14 * scale, 0.1 * scale, 0.28 * scale, 10),
    mats.terracottaPot
  );
  pot.position.y = 0.14 * scale;
  pot.castShadow = true;
  g.add(pot);

  const canopyPositions: Array<[number, number, number, number]> = [
    [0, 0.44, 0, 0.17],
    [-0.08, 0.38, 0.05, 0.12],
    [0.09, 0.41, -0.04, 0.13],
  ];
  for (const [cx, cy, cz, r] of canopyPositions) {
    const leaf = new THREE.Mesh(
      new THREE.IcosahedronGeometry(r * scale, 1),
      mats.foliageGreen
    );
    leaf.position.set(cx * scale, cy * scale, cz * scale);
    leaf.castShadow = true;
    g.add(leaf);
  }
  parent.add(g);
}

function addTableLamp(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  mats: LuminaMaterialLibrary
) {
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.04, 10), mats.brassGold);
  base.position.set(x, y + 0.02, z);
  parent.add(base);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.16, 8), mats.brassGold);
  stem.position.set(x, y + 0.11, z);
  parent.add(stem);

  const shade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.12, 0.14, 12),
    mats.lampShadeEmissive
  );
  shade.position.set(x, y + 0.22, z);
  parent.add(shade);
}

function addBedEnsemble(
  parent: THREE.Group,
  cx: number,
  cz: number,
  widthM: number,
  depthM: number,
  orientation: 'north-head' | 'west-head' | 'east-head',
  accentMat: THREE.Material,
  mats: LuminaMaterialLibrary
) {
  const bed = new THREE.Group();
  bed.position.set(cx, 0, cz);
  if (orientation === 'west-head') bed.rotation.y = Math.PI / 2;
  if (orientation === 'east-head') bed.rotation.y = -Math.PI / 2;

  // Woven area rug under bed
  addBoxMesh(bed, widthM + 0.85, 0.015, depthM + 0.65, 0, 0.008, 0.1, mats.rugNeutral, false, true);
  // Timber plinth & mattress
  addBoxMesh(bed, widthM, 0.22, depthM, 0, 0.14, 0, mats.darkWalnut);
  addBoxMesh(bed, widthM - 0.08, 0.2, depthM - 0.08, 0, 0.34, 0.02, mats.linenIvory);
  // Duvet fold + accent runner
  addBoxMesh(bed, widthM - 0.04, 0.06, depthM * 0.56, 0, 0.45, depthM * 0.18, mats.fabricTaupe);
  addBoxMesh(bed, widthM - 0.02, 0.03, 0.34, 0, 0.48, depthM * 0.36, accentMat);
  // Upholstered headboard
  addBoxMesh(bed, widthM + 0.16, 0.92, 0.12, 0, 0.48, -depthM / 2 - 0.04, mats.fabricTaupe);
  // Twin pillows
  addBoxMesh(bed, widthM * 0.38, 0.12, 0.34, -widthM * 0.23, 0.49, -depthM / 2 + 0.24, mats.linenIvory);
  addBoxMesh(bed, widthM * 0.38, 0.12, 0.34, widthM * 0.23, 0.49, -depthM / 2 + 0.24, mats.linenIvory);

  // Twin nightstands + glowing lamps
  for (const side of [-1, 1]) {
    const nx = side * (widthM / 2 + 0.28);
    const nz = -depthM / 2 + 0.22;
    addBoxMesh(bed, 0.4, 0.42, 0.38, nx, 0.21, nz, mats.oakWood);
    addTableLamp(bed, nx, 0.42, nz, mats);
  }

  parent.add(bed);
}

function populateFurniture(
  root: THREE.Group,
  rooms: SimulatorRoomHotspot[],
  mats: LuminaMaterialLibrary
) {
  const furnitureGroup = new THREE.Group();
  furnitureGroup.name = 'lumina-furniture';
  const roomMap = new Map(rooms.map((r) => [r.number, rectPxToWorld(r.cadRectPx)]));

  // 01 Living Room — L-sectional sofa, woven rug, marble coffee table, media console, planter
  const living = roomMap.get('01');
  if (living) {
    const g = new THREE.Group();
    g.position.set(living.cx, 0, living.cz);
    addBoxMesh(g, 2.2, 0.015, 1.8, -0.1, 0.01, -0.05, mats.rugNeutral, false, true);
    // Main sofa spine (west side facing east media wall)
    addBoxMesh(g, 0.88, 0.36, 2.35, -0.82, 0.2, 0.12, mats.linenIvory);
    addBoxMesh(g, 0.2, 0.72, 2.35, -1.16, 0.38, 0.12, mats.linenIvory);
    // Chaise L-wing on south side
    addBoxMesh(g, 1.15, 0.36, 0.85, -0.25, 0.2, 0.88, mats.linenIvory);
    addBoxMesh(g, 1.15, 0.62, 0.18, -0.25, 0.34, 1.22, mats.linenIvory);
    // Accent cushions
    addBoxMesh(g, 0.16, 0.28, 0.34, -0.95, 0.5, -0.5, mats.accentBurgundy);
    addBoxMesh(g, 0.16, 0.28, 0.34, -0.95, 0.5, 0.25, mats.accentTeal);
    // Marble coffee table + brass legs
    addBoxMesh(g, 0.85, 0.06, 1.05, 0.08, 0.38, -0.05, mats.marbleTop);
    addBoxMesh(g, 0.72, 0.34, 0.88, 0.08, 0.18, -0.05, mats.brassGold);
    // East media console & screen
    addBoxMesh(g, 0.42, 0.46, 1.95, 1.22, 0.24, 0.1, mats.darkWalnut);
    addBoxMesh(g, 0.06, 0.68, 1.35, 1.34, 0.92, 0.1, mats.charcoalFrame);
    addPottedPlant(g, 1.18, -1.18, 1.0, mats);
    furnitureGroup.add(g);
  }

  // 02 Dining Room — 6-seat dining table, sculptural chairs, sideboard, lounge accent
  const dining = roomMap.get('02');
  if (dining) {
    const g = new THREE.Group();
    g.position.set(dining.cx, 0, dining.cz);
    addBoxMesh(g, 2.4, 0.015, 1.6, 0.1, 0.01, 0, mats.rugNeutral, false, true);
    // Marble dining tabletop + twin dark walnut pedestals
    addBoxMesh(g, 2.05, 0.07, 1.02, 0.1, 0.74, 0, mats.marbleTop);
    addBoxMesh(g, 0.24, 0.7, 0.58, -0.5, 0.35, 0, mats.darkWalnut);
    addBoxMesh(g, 0.24, 0.7, 0.58, 0.7, 0.35, 0, mats.darkWalnut);
    // 6 chairs (3 north, 3 south)
    for (const cx of [-0.52, 0.1, 0.72]) {
      for (const side of [-1, 1]) {
        const cz = side * 0.66;
        addBoxMesh(g, 0.44, 0.42, 0.44, cx, 0.22, cz, mats.fabricTaupe);
        addBoxMesh(g, 0.44, 0.44, 0.08, cx, 0.64, cz + side * 0.18, mats.oakWood);
      }
    }
    // Sideboard against north partition + indoor olive/palm planter near balcony
    addBoxMesh(g, 1.5, 0.78, 0.42, 1.3, 0.39, -1.25, mats.oakWood);
    addTableLamp(g, 1.75, 0.78, -1.25, mats);
    addPottedPlant(g, -2.2, -1.15, 1.1, mats);
    furnitureGroup.add(g);
  }

  // 03 Bedroom 1 — Primary suite bed + built-in south wardrobe
  const bed1 = roomMap.get('03');
  if (bed1) {
    addBedEnsemble(furnitureGroup, bed1.cx - 0.35, bed1.cz - 0.18, 1.78, 2.02, 'north-head', mats.accentBurgundy, mats);
    // Built-in wardrobe along south partition
    addBoxMesh(furnitureGroup, 2.45, 2.1, 0.54, bed1.cx + 0.55, 1.05, bed1.cz + bed1.depth / 2 - 0.34, mats.oakWood);
    addPottedPlant(furnitureGroup, bed1.cx - bed1.width / 2 + 0.35, bed1.cz + bed1.depth / 2 - 0.4, 0.85, mats);
  }

  // 04 Bedroom 2 — Double bed + study desk + south bay wardrobe
  const bed2 = roomMap.get('04');
  if (bed2) {
    addBedEnsemble(furnitureGroup, bed2.cx + 0.12, bed2.cz - 0.08, 1.68, 1.98, 'east-head', mats.accentTeal, mats);
    // Study desk & chair along north-east corner
    addBoxMesh(furnitureGroup, 1.15, 0.05, 0.52, bed2.cx + 0.45, 0.74, bed2.cz - bed2.depth / 2 + 0.34, mats.oakWood);
    addBoxMesh(furnitureGroup, 0.44, 0.44, 0.44, bed2.cx + 0.45, 0.24, bed2.cz - bed2.depth / 2 + 0.74, mats.fabricTaupe);
    // Wardrobe along south wall step
    addBoxMesh(furnitureGroup, 1.75, 2.1, 0.55, bed2.cx - 0.75, 1.05, bed2.cz + bed2.depth / 2 + 0.12, mats.oakWood);
  }

  // 05 Bedroom 3 — Guest / family suite bed + wardrobe
  const bed3 = roomMap.get('05');
  if (bed3) {
    addBedEnsemble(furnitureGroup, bed3.cx - 0.18, bed3.cz - 0.1, 1.56, 1.94, 'north-head', mats.accentBurgundy, mats);
    addBoxMesh(furnitureGroup, 0.54, 2.1, 1.7, bed3.cx + bed3.width / 2 - 0.34, 1.05, bed3.cz + 0.4, mats.oakWood);
  }

  // 06 Kitchen — L-shaped countertop, cooktop, sink, tall refrigerator in alcove
  const kitchen = roomMap.get('06');
  if (kitchen) {
    const g = new THREE.Group();
    g.position.set(kitchen.cx, 0, kitchen.cz);
    // East counter run + upper cabinets
    addBoxMesh(g, 0.64, 0.88, 2.35, kitchen.width / 2 - 0.38, 0.44, 0.05, mats.linenIvory);
    addBoxMesh(g, 0.66, 0.05, 2.37, kitchen.width / 2 - 0.38, 0.9, 0.05, mats.marbleTop);
    addBoxMesh(g, 0.38, 0.68, 2.1, kitchen.width / 2 - 0.25, 1.78, 0.05, mats.oakWood);
    // Cooktop glass & sink basin
    addBoxMesh(g, 0.48, 0.03, 0.68, kitchen.width / 2 - 0.38, 0.93, -0.35, mats.charcoalFrame);
    addBoxMesh(g, 0.42, 0.04, 0.56, kitchen.width / 2 - 0.38, 0.92, 0.55, mats.stainlessMetal);
    // South return + fridge
    addBoxMesh(g, 1.45, 0.88, 0.62, 0.15, 0.44, kitchen.depth / 2 - 0.36, mats.linenIvory);
    addBoxMesh(g, 0.72, 1.95, 0.68, -0.82, 0.98, kitchen.depth / 2 - 0.36, mats.stainlessMetal);
    furnitureGroup.add(g);
  }

  // 07 Working Area — Utility counter + washing appliance
  const wash = roomMap.get('07');
  if (wash) {
    const g = new THREE.Group();
    g.position.set(wash.cx, 0, wash.cz);
    addBoxMesh(g, 1.95, 0.85, 0.58, 0.25, 0.425, -wash.depth / 2 + 0.34, mats.linenIvory);
    addBoxMesh(g, 1.97, 0.05, 0.6, 0.25, 0.87, -wash.depth / 2 + 0.34, mats.marbleTop);
    addBoxMesh(g, 0.62, 0.84, 0.6, -0.95, 0.42, -wash.depth / 2 + 0.34, mats.stainlessMetal);
    furnitureGroup.add(g);
  }

  // 08, 09, 10 Toilets — Floating vanity, mirror, WC, glass shower screen
  for (const num of ['08', '09', '10']) {
    const bath = roomMap.get(num);
    if (!bath) continue;
    const g = new THREE.Group();
    g.position.set(bath.cx, 0, bath.cz);
    const isPortrait = bath.depth > bath.width;
    if (isPortrait) {
      addBoxMesh(g, 0.52, 0.5, 0.85, -bath.width / 2 + 0.32, 0.52, -0.35, mats.oakWood);
      addBoxMesh(g, 0.54, 0.05, 0.87, -bath.width / 2 + 0.32, 0.78, -0.35, mats.marbleTop);
      addBoxMesh(g, 0.42, 0.42, 0.54, 0.25, 0.22, -0.45, mats.marbleTop);
      addBoxMesh(g, bath.width - 0.16, 1.95, 0.03, 0, 1.0, 0.22, mats.balconyGlass, false, false);
    } else {
      addBoxMesh(g, 0.88, 0.5, 0.48, -0.4, 0.52, -bath.depth / 2 + 0.28, mats.oakWood);
      addBoxMesh(g, 0.9, 0.05, 0.5, -0.4, 0.78, -bath.depth / 2 + 0.28, mats.marbleTop);
      addBoxMesh(g, 0.44, 0.42, 0.52, 0.18, 0.22, -bath.depth / 2 + 0.32, mats.marbleTop);
      addBoxMesh(g, 0.03, 1.95, bath.depth - 0.18, bath.width / 2 - 0.85, 1.0, 0, mats.balconyGlass, false, false);
    }
    furnitureGroup.add(g);
  }

  // 11 & 12 Dressing Rooms — Slatted oak cabinetry + vanity counter
  const dress1 = roomMap.get('11');
  if (dress1) {
    addBoxMesh(furnitureGroup, 1.65, 2.08, 0.48, dress1.cx + 0.2, 1.04, dress1.cz - dress1.depth / 2 + 0.28, mats.oakWood);
    addBoxMesh(furnitureGroup, 1.1, 0.78, 0.42, dress1.cx + 0.35, 0.39, dress1.cz + dress1.depth / 2 - 0.25, mats.darkWalnut);
  }
  const dress2 = roomMap.get('12');
  if (dress2) {
    addBoxMesh(furnitureGroup, 0.48, 2.08, 1.25, dress2.cx - dress2.width / 2 + 0.28, 1.04, dress2.cz, mats.oakWood);
  }

  // 13, 14, 15 Balconies — Glass balustrades + outdoor lounge chairs + potted palms
  for (const num of ['13', '14', '15']) {
    const bal = roomMap.get(num);
    if (!bal) continue;
    const g = new THREE.Group();
    g.position.set(bal.cx, 0, bal.cz);

    // Exterior frosted glass balustrade with charcoal top rail
    const isWestSide = num === '13' || num === '15';
    const railX = isWestSide ? -bal.width / 2 + 0.05 : bal.width / 2 - 0.05;
    addBoxMesh(g, 0.04, 1.05, bal.depth - 0.08, railX, 0.54, 0, mats.balconyGlass, false, false);
    addBoxMesh(g, 0.06, 0.05, bal.depth, railX, 1.08, 0, mats.charcoalFrame);
    // North & south cap rails
    addBoxMesh(g, bal.width, 1.05, 0.04, 0, 0.54, -bal.depth / 2 + 0.04, mats.balconyGlass, false, false);
    addBoxMesh(g, bal.width, 0.05, 0.06, 0, 1.08, -bal.depth / 2 + 0.04, mats.charcoalFrame);
    addBoxMesh(g, bal.width, 1.05, 0.04, 0, 0.54, bal.depth / 2 - 0.04, mats.balconyGlass, false, false);
    addBoxMesh(g, bal.width, 0.05, 0.06, 0, 1.08, bal.depth / 2 - 0.04, mats.charcoalFrame);

    // Woven outdoor lounge chairs & café table
    addBoxMesh(g, 0.56, 0.36, 0.56, 0.05, 0.2, -0.45, mats.fabricTaupe);
    addBoxMesh(g, 0.42, 0.46, 0.42, 0.05, 0.24, 0.15, mats.oakWood);
    if (bal.depth > 2.2) {
      addBoxMesh(g, 0.56, 0.36, 0.56, 0.05, 0.2, 0.78, mats.fabricTaupe);
    }
    addPottedPlant(g, 0.02, -bal.depth / 2 + 0.32, 0.85, mats);
    furnitureGroup.add(g);
  }

  root.add(furnitureGroup);
}

export function buildLuminaApartmentScene(
  isSoftwareGl: boolean,
  heightConfig: HeightConfig3D = DEFAULT_3D_HEIGHT_CONFIG
): BuiltLuminaApartment {
  const maxAniso = isSoftwareGl ? 1 : 8;
  const mats = createLuminaMaterials(maxAniso);
  const root = new THREE.Group();
  root.name = 'the-lumina-a1-dollhouse';

  const wallHeightM = heightConfig.cutawayWallHeightCm / 100;

  // 1. Structural Dark Architectural Base Plinth matching stepped CAD perimeter
  const northEnvelope = rectPxToWorld({ x1: 668, y1: 248, x2: 1384, y2: 582 });
  addBoxMesh(root, northEnvelope.width, 0.24, northEnvelope.depth, northEnvelope.cx, -0.14, northEnvelope.cz, mats.slabBase, false, true);

  const southEastEnvelope = rectPxToWorld({ x1: 668, y1: 572, x2: 1466, y2: 974 });
  addBoxMesh(root, southEastEnvelope.width, 0.24, southEastEnvelope.depth, southEastEnvelope.cx, -0.14, southEastEnvelope.cz, mats.slabBase, false, true);

  // Toilet 3 south bay slab extension
  const t3Envelope = rectPxToWorld({ x1: 668, y1: 950, x2: 804, y2: 1110 });
  addBoxMesh(root, t3Envelope.width, 0.24, t3Envelope.depth, t3Envelope.cx, -0.14, t3Envelope.cz, mats.slabBase, false, true);

  // 2. Room-by-Room Floor Plates + Interactive Highlight / Raycast Targets
  const roomHighlightMeshes = new Map<string, THREE.Mesh>();
  const roomRaycastTargets: THREE.Mesh[] = [];

  for (const room of LUMINA_A1_SIMULATOR_ROOMS) {
    const r = rectPxToWorld(room.cadRectPx);
    const floorMat =
      room.floorMaterial === 'wood'
        ? mats.oakFloor
        : room.floorMaterial === 'bath'
          ? mats.bathTile
          : room.floorMaterial === 'utility'
            ? mats.utilityTile
            : room.floorMaterial === 'balcony'
              ? mats.balconyDeck
              : mats.stoneFloor;

    // Balcony structural slab under conceptual/verified balconies
    if (room.floorMaterial === 'balcony') {
      addBoxMesh(root, r.width + 0.08, 0.2, r.depth + 0.08, r.cx, -0.12, r.cz, mats.slabBase, false, true);
    }

    // Room surface floor tile/plank slab
    const floorMesh = addBoxMesh(
      root,
      r.width,
      0.03,
      r.depth,
      r.cx,
      -0.005,
      r.cz,
      floorMat,
      false,
      true
    );
    floorMesh.userData = { roomId: room.id, roomNumber: room.number };
    roomRaycastTargets.push(floorMesh);

    // Subtle interactive highlight overlay (invisible by default; teal on hover, PNR red/gold tint on select)
    const highlightMat = new THREE.MeshBasicMaterial({
      color: '#176D68',
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const highlightMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.max(0.4, r.width - 0.08), Math.max(0.4, r.depth - 0.08)),
      highlightMat
    );
    highlightMesh.rotation.x = -Math.PI / 2;
    highlightMesh.position.set(r.cx, 0.014, r.cz);
    highlightMesh.userData = { roomId: room.id };
    root.add(highlightMesh);
    roomHighlightMeshes.set(room.id, highlightMesh);
  }

  // Vestibule bridge floor connecting Living, Dining, Bedroom 2, and Toilet 1/Dress 1 corridor
  const corridor = rectPxToWorld({ x1: 930, y1: 680, x2: 1170, y2: 730 });
  addBoxMesh(root, corridor.width, 0.03, corridor.depth, corridor.cx, -0.005, corridor.cz, mats.stoneFloor, false, true);

  // 3. Exterior & Partition Cutaway Walls with Doors, Archways & Windows
  const wallsGroup = new THREE.Group();
  wallsGroup.name = 'lumina-walls';
  for (const wall of LUMINA_A1_WALLS) {
    buildWallSegment(wallsGroup, wall, wallHeightM, mats);
  }
  root.add(wallsGroup);

  // 4. Multi-Part Composite Luxury Furniture
  populateFurniture(root, LUMINA_A1_SIMULATOR_ROOMS, mats);

  // 5. Warm Interior Point Lights (controlled smoothly by Day-to-Night slider)
  const interiorPointLights: THREE.PointLight[] = [];
  const lightAnchors: Array<{ xPx: number; yPx: number; yM: number }> = [
    { xPx: 1030, yPx: 720, yM: 2.25 }, // Living / Dining central glow
    { xPx: 834, yPx: 376, yM: 2.15 },  // Bedroom 1
    { xPx: 1311, yPx: 798, yM: 2.15 }, // Bedroom 2
    { xPx: 807, yPx: 840, yM: 2.15 },  // Bedroom 3
    { xPx: 1272, yPx: 466, yM: 2.15 }, // Kitchen
  ];
  for (const anchor of lightAnchors) {
    const pos = cadPxToWorldMetres(anchor.xPx, anchor.yPx, anchor.yM);
    const pt = new THREE.PointLight('#FFC98A', 0.25, 7.5, 1.6);
    pt.position.set(pos.x, pos.y, pos.z);
    pt.castShadow = false; // Strictly keep 0 extra shadow casters for crisp 60fps & software WebGL speed
    root.add(pt);
    interiorPointLights.push(pt);
  }

  function setHighlightedRoom(hoveredId: string | null, selectedId: string | null) {
    for (const [roomId, mesh] of roomHighlightMeshes.entries()) {
      const mat = mesh.material as THREE.MeshBasicMaterial;
      if (roomId === selectedId) {
        mat.color.set('#ED1C2E');
        mat.opacity = 0.22;
      } else if (roomId === hoveredId) {
        mat.color.set('#176D68');
        mat.opacity = 0.16;
      } else {
        mat.opacity = 0;
      }
    }
  }

  function dispose() {
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry?.dispose();
        if (obj.material && roomHighlightMeshes.get(obj.userData?.roomId) === obj) {
          (obj.material as THREE.Material).dispose();
        }
      }
    });
    mats.dispose();
  }

  return {
    root,
    materials: mats,
    interiorPointLights,
    roomHighlightMeshes,
    roomRaycastTargets,
    setHighlightedRoom,
    dispose,
  };
}
