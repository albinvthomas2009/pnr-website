import * as THREE from 'three';
import { createLuminaMaterials } from '../luminaMaterials';
import {
  addArchitecturalWindow,
  addSculptedPlant,
  addWallRunWithSkirting,
  createRoomBoxMesh,
  createRoomCutawayEntry,
  createRoomLightingController,
  createStoneBumpTexture,
  shouldShowWallForCamera,
} from './roomArchitectureUtils';
import type { BuiltRoom3D, CutawayWallEntry, Room3DDimensions } from './types';

function addRattanLoungeChair(
  parent: THREE.Group,
  x: number,
  z: number,
  rotY: number,
  woodMat: THREE.Material,
  cushionMat: THREE.Material,
  frameMat: THREE.Material
) {
  const chair = new THREE.Group();
  chair.position.set(x, 0, z);
  chair.rotation.y = rotY;

  for (const [lx, lz] of [
    [-0.26, -0.24],
    [0.26, -0.24],
    [-0.26, 0.24],
    [0.26, 0.24],
  ]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.014, 0.38, 10), woodMat);
    leg.position.set(lx, 0.19, lz);
    leg.castShadow = true;
    chair.add(leg);
  }
  createRoomBoxMesh(chair, 0.62, 0.06, 0.58, 0, 0.36, 0, woodMat);
  createRoomBoxMesh(chair, 0.56, 0.11, 0.52, 0, 0.44, 0.02, cushionMat);
  const back = createRoomBoxMesh(chair, 0.56, 0.38, 0.09, 0, 0.62, -0.23, cushionMat);
  back.rotation.x = -0.14;
  // Curved woven armrest rail
  createRoomBoxMesh(chair, 0.055, 0.24, 0.52, -0.29, 0.52, 0, frameMat);
  createRoomBoxMesh(chair, 0.055, 0.24, 0.52, 0.29, 0.52, 0, frameMat);

  parent.add(chair);
}

function buildBalconyBase(
  roomId: 'sim-13-balcony-1' | 'sim-14-balcony-2' | 'sim-15-balcony-3',
  dimensions: Room3DDimensions,
  isSoftwareGl: boolean
): BuiltRoom3D {
  const maxAniso = isSoftwareGl ? 1 : 8;
  const mats = createLuminaMaterials(maxAniso);

  // Orient balcony so X is depth (lengthCm) and Z is span width (widthCm) along interior sliding glass wall
  const lengthM = dimensions.lengthCm / 100;
  const widthM = dimensions.widthCm / 100;
  const heightM = dimensions.clearHeightCm / 100;
  const wallT = 0.14;
  const halfX = lengthM / 2;
  const halfZ = widthM / 2;

  const stoneBump = createStoneBumpTexture(2, 4);
  mats.balconyDeck.color.set('#C9B9A5');
  mats.balconyDeck.bumpMap = stoneBump;
  mats.balconyDeck.bumpScale = 0.014;
  mats.balconyDeck.roughness = 0.72;
  mats.balconyDeck.needsUpdate = true;

  const extraMaterials: THREE.Material[] = [];
  const track = <T extends THREE.Material>(m: T): T => {
    extraMaterials.push(m);
    return m;
  };

  const facadeWallMat = track(new THREE.MeshStandardMaterial({ color: '#EAE2D5', roughness: 0.84 }));
  const soffitWoodMat = track(new THREE.MeshStandardMaterial({ color: '#B4885D', roughness: 0.65 }));
  const rattanMat = track(new THREE.MeshStandardMaterial({ color: '#9D7B57', roughness: 0.82 }));
  const cushionMat = track(new THREE.MeshStandardMaterial({ color: '#EFE8DC', roughness: 0.9 }));
  const drapeMat = track(new THREE.MeshStandardMaterial({ color: '#8E7D6A', roughness: 0.92 }));
  const sheerMat = track(
    new THREE.MeshStandardMaterial({ color: '#F6F2EA', roughness: 0.92, transparent: true, opacity: 0.75 })
  );
  const daylightBackdropMat = track(new THREE.MeshBasicMaterial({ color: '#DFE9EE' }));
  const wallWashMat = track(
    new THREE.MeshStandardMaterial({
      color: '#FFF7E4',
      emissive: new THREE.Color('#FFD296'),
      emissiveIntensity: 1.25,
      roughness: 0.4,
    })
  );
  const ceramicMat = track(new THREE.MeshStandardMaterial({ color: '#EFECE3', roughness: 0.45 }));
  const soilMat = track(new THREE.MeshStandardMaterial({ color: '#46372C', roughness: 0.95 }));
  const foliageDarkMat = track(new THREE.MeshStandardMaterial({ color: '#3B603E', roughness: 0.78 }));

  const root = new THREE.Group();
  root.name = `${roomId}-root`;

  // Architectural balcony concrete slab & tiled deck
  createRoomBoxMesh(root, lengthM + 0.34, 0.16, widthM + 0.34, 0, -0.095, 0, mats.slabBase, false, true);
  createRoomBoxMesh(root, lengthM + 0.24, 0.02, widthM + 0.24, 0, -0.01, 0, mats.balconyDeck, false, true);

  const cutawayWalls: CutawayWallEntry[] = [];

  // EAST WALL: Interior Sliding Glass Door into Dining / Bedroom (anchored flush along East face)
  const eastGroup = new THREE.Group();
  eastGroup.position.set(halfX + wallT / 2, 0, 0);
  eastGroup.rotation.y = -Math.PI / 2;
  {
    const winW = Math.min(widthM - 0.36, 2.2);
    const pierW = (widthM - winW) / 2;
    const p1 = new THREE.Group();
    p1.position.set(-halfZ + pierW / 2, 0, 0);
    addWallRunWithSkirting(p1, pierW, heightM, wallT, mats.charcoalFrame, facadeWallMat, mats.wallCutCap, 0.08);
    eastGroup.add(p1);
    const p2 = new THREE.Group();
    p2.position.set(halfZ - pierW / 2, 0, 0);
    addWallRunWithSkirting(p2, pierW, heightM, wallT, mats.charcoalFrame, facadeWallMat, mats.wallCutCap, 0.08);
    eastGroup.add(p2);
    createRoomBoxMesh(eastGroup, winW, heightM - 2.28, wallT, 0, 2.28 + (heightM - 2.28) / 2, 0, facadeWallMat);
    addArchitecturalWindow(eastGroup, winW, 0.04, 2.28, wallT, 0, mats.charcoalFrame, mats.glassPane, drapeMat, sheerMat, daylightBackdropMat, {
      isSlidingDoor: true,
    });
  }
  root.add(eastGroup);
  cutawayWalls.push(createRoomCutawayEntry('east', eastGroup, halfX, halfZ, heightM));

  // NORTH & SOUTH WING PARAPET WALLS
  const northGroup = new THREE.Group();
  northGroup.position.set(0, 0, -halfZ - wallT / 2);
  addWallRunWithSkirting(northGroup, lengthM, heightM, wallT, mats.charcoalFrame, facadeWallMat, mats.wallCutCap, 0.08);
  root.add(northGroup);
  cutawayWalls.push(createRoomCutawayEntry('north', northGroup, halfX, halfZ, heightM));

  const southGroup = new THREE.Group();
  southGroup.position.set(0, 0, halfZ + wallT / 2);
  southGroup.rotation.y = Math.PI;
  addWallRunWithSkirting(southGroup, lengthM, heightM, wallT, mats.charcoalFrame, facadeWallMat, mats.wallCutCap, 0.08);
  root.add(southGroup);
  cutawayWalls.push(createRoomCutawayEntry('south', southGroup, halfX, halfZ, heightM));

  // WEST EDGE: Frameless Glass Balustrade with Charcoal Handrail + Base Curb (never opaque solid wall!)
  const westBalustrade = new THREE.Group();
  westBalustrade.position.set(-halfX - 0.02, 0, 0);
  // Parapet stone curb + laminated glass panels + charcoal top handrail + vertical stanchions
  createRoomBoxMesh(westBalustrade, 0.14, 0.16, widthM + 0.14, 0, 0.08, 0, mats.slabBase);
  createRoomBoxMesh(westBalustrade, 0.02, 0.96, widthM - 0.04, 0, 0.64, 0, mats.balconyGlass, false);
  createRoomBoxMesh(westBalustrade, 0.055, 0.045, widthM + 0.04, 0, 1.13, 0, mats.charcoalFrame);
  for (const sz of [-halfZ + 0.06, 0, halfZ - 0.06]) {
    createRoomBoxMesh(westBalustrade, 0.04, 1.0, 0.04, 0, 0.64, sz, mats.charcoalFrame);
  }
  root.add(westBalustrade);

  // Subtle Exterior Horizon Ground Skirt outside balustrade (no ugly empty box!)
  const gardenBelt = new THREE.Group();
  for (let i = -3; i <= 3; i++) {
    const gz = i * 0.72;
    const shrub = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), i % 2 === 0 ? mats.foliageGreen : foliageDarkMat);
    shrub.position.set(-halfX - 1.35, -0.45, gz);
    shrub.scale.set(1.2, 0.75, 1.1);
    gardenBelt.add(shrub);
  }
  root.add(gardenBelt);

  // TOGGLEABLE UPPER OVERHANG BALCONY SOFFIT CEILING (wooden ceiling + warm recessed downlights)
  const ceilingGroup = new THREE.Group();
  ceilingGroup.name = `${roomId}-ceiling`;
  createRoomBoxMesh(ceilingGroup, lengthM + 0.28, 0.12, widthM + 0.28, 0, heightM + 0.06, 0, facadeWallMat);
  createRoomBoxMesh(ceilingGroup, lengthM + 0.12, 0.025, widthM + 0.12, 0, heightM - 0.012, 0, soffitWoodMat);
  for (const lz of [-widthM * 0.28, widthM * 0.28]) {
    const downlight = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.015, 12), wallWashMat);
    downlight.position.set(0, heightM - 0.028, lz);
    ceilingGroup.add(downlight);
  }
  root.add(ceilingGroup);

  // OUTDOOR LOUNGE FURNITURE & LUSH POTTED PALMS (matching 13_balcony_1..15_balcony_3.jpg)
  const furniture = new THREE.Group();
  const chairZOffset = Math.min(0.86, widthM * 0.3);
  addRattanLoungeChair(furniture, -0.02, -chairZOffset, 0.42, rattanMat, cushionMat, mats.darkWalnut);
  addRattanLoungeChair(furniture, -0.02, chairZOffset, Math.PI - 0.42, rattanMat, cushionMat, mats.darkWalnut);

  // Round café side table between chairs
  const cafeTable = new THREE.Group();
  cafeTable.position.set(-0.08, 0, 0);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.028, 20), mats.charcoalFrame);
  top.position.y = 0.46;
  top.castShadow = true;
  cafeTable.add(top);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.44, 12), mats.charcoalFrame);
  stem.position.y = 0.22;
  cafeTable.add(stem);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.024, 18), mats.charcoalFrame);
  base.position.y = 0.012;
  cafeTable.add(base);
  addSculptedPlant(cafeTable, 0, 0.475, 0, 0.22, ceramicMat, soilMat, mats.darkWalnut, mats.foliageGreen, foliageDarkMat);
  furniture.add(cafeTable);

  // Potted Palm Trees flanking balcony corners
  addSculptedPlant(furniture, halfX - 0.3, 0, -halfZ + 0.32, 0.85, ceramicMat, soilMat, mats.darkWalnut, mats.foliageGreen, foliageDarkMat);
  addSculptedPlant(furniture, halfX - 0.3, 0, halfZ - 0.32, 0.78, ceramicMat, soilMat, mats.darkWalnut, mats.foliageGreen, foliageDarkMat);

  root.add(furniture);

  const sconceLight = new THREE.PointLight('#FFD8A6', 1.15, 6.0, 1.4);
  sconceLight.position.set(0.1, 2.25, 0);
  root.add(sconceLight);

  const applyLighting = createRoomLightingController({
    pointLights: [{ light: sconceLight, baseIntensity: 1.15 }],
    emissiveMaterials: [{ mat: wallWashMat, baseIntensity: 1.25 }],
    daylightBackdropMat,
  });

  return {
    roomId,
    dimensions,
    root,
    ceilingGroup,
    cutawayWalls,
    cameraDefaults: {
      position: [-2.65, 1.95, 2.45],
      target: [0.1, 0.78, 0],
      fov: 48,
      minDistance: 0.85,
      maxDistance: 7.2,
    },
    setCeilingVisible: (v) => {
      ceilingGroup.visible = v;
    },
    updateCameraCutaway: (pos) => {
      const bounds = { halfX, halfZ, heightY: heightM };
      for (const w of cutawayWalls) w.group.visible = shouldShowWallForCamera(w, pos, bounds);
    },
    applyLighting,
    dispose: () => {
      root.traverse((o) => {
        if (o instanceof THREE.Mesh) o.geometry?.dispose();
      });
      extraMaterials.forEach((m) => m.dispose());
      stoneBump.dispose();
      mats.dispose();
    },
  };
}

export function buildBalcony13D(isSoftwareGl: boolean): BuiltRoom3D {
  return buildBalconyBase(
    'sim-13-balcony-1',
    { lengthCm: 150, widthCm: 330, areaSqM: 4.95, clearHeightCm: 280, isProvisionalHeight: true },
    isSoftwareGl
  );
}

export function buildBalcony23D(isSoftwareGl: boolean): BuiltRoom3D {
  return buildBalconyBase(
    'sim-14-balcony-2',
    { lengthCm: 120, widthCm: 280, areaSqM: 3.36, clearHeightCm: 280, isProvisionalHeight: true },
    isSoftwareGl
  );
}

export function buildBalcony33D(isSoftwareGl: boolean): BuiltRoom3D {
  return buildBalconyBase(
    'sim-15-balcony-3',
    { lengthCm: 110, widthCm: 210, areaSqM: 2.31, clearHeightCm: 280, isProvisionalHeight: true },
    isSoftwareGl
  );
}
