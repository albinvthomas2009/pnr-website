import * as THREE from 'three';
import { createLuminaMaterials } from '../luminaMaterials';
import {
  addFramedDoor,
  addSculptedPlant,
  addWallRunWithSkirting,
  buildStandardCoveCeiling,
  createRoomBoxMesh,
  createRoomCutawayEntry,
  createRoomLightingController,
  shouldShowWallForCamera,
} from './roomArchitectureUtils';
import type { BuiltRoom3D, CutawayWallEntry, Room3DDimensions } from './types';

function addIlluminatedWardrobeBay(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  widthM: number,
  heightM: number,
  depthM: number,
  rotY: number,
  oakMat: THREE.Material,
  darkWalnutMat: THREE.Material,
  brassMat: THREE.Material,
  coveGlowMat: THREE.Material,
  garmentMats: THREE.Material[],
  foldedMat: THREE.Material
) {
  const bay = new THREE.Group();
  bay.position.set(x, y, z);
  bay.rotation.y = rotY;

  // Backboard & vertical dividers
  createRoomBoxMesh(bay, widthM, heightM, 0.024, 0, heightM / 2, -depthM / 2 + 0.012, darkWalnutMat);
  createRoomBoxMesh(bay, 0.028, heightM, depthM, -widthM / 2 + 0.014, heightM / 2, 0, oakMat);
  createRoomBoxMesh(bay, 0.028, heightM, depthM, widthM / 2 - 0.014, heightM / 2, 0, oakMat);
  createRoomBoxMesh(bay, 0.024, heightM, depthM - 0.02, 0, heightM / 2, 0, oakMat);

  // Horizontal shelves + lower drawer chest
  createRoomBoxMesh(bay, widthM, 0.03, depthM, 0, heightM - 0.015, 0, oakMat);
  createRoomBoxMesh(bay, widthM, 0.028, depthM, 0, 1.98, 0, oakMat);
  createRoomBoxMesh(bay, widthM, 0.028, depthM, 0, 0.72, 0, oakMat);
  // Two lower drawer tiers
  for (const dy of [0.18, 0.44]) {
    createRoomBoxMesh(bay, widthM - 0.06, 0.22, depthM - 0.04, 0, dy, 0.01, oakMat);
    createRoomBoxMesh(bay, 0.14, 0.018, 0.025, -widthM * 0.24, dy + 0.03, depthM / 2, brassMat, false);
    createRoomBoxMesh(bay, 0.14, 0.018, 0.025, widthM * 0.24, dy + 0.03, depthM / 2, brassMat, false);
  }

  // Warm illuminated LED under-shelf strips
  createRoomBoxMesh(bay, widthM - 0.08, 0.012, 0.024, 0, 1.955, depthM / 2 - 0.06, coveGlowMat, false);
  createRoomBoxMesh(bay, widthM - 0.08, 0.012, 0.024, 0, 2.34, depthM / 2 - 0.06, coveGlowMat, false);

  // Brass hanging rail & neatly hung shirt/coat silhouettes (left bay)
  const leftRailW = widthM / 2 - 0.06;
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, leftRailW, 10), brassMat);
  rail.rotation.z = Math.PI / 2;
  rail.position.set(-widthM / 4, 1.84, 0);
  bay.add(rail);

  const garmentCount = 6;
  for (let i = 0; i < garmentCount; i++) {
    const gx = -widthM / 2 + 0.1 + (i / (garmentCount - 1)) * (leftRailW - 0.08);
    const gMat = garmentMats[i % garmentMats.length];
    createRoomBoxMesh(bay, 0.042, 0.74, 0.38, gx, 1.42, 0, gMat);
  }

  // Folded garment stacks & storage boxes on right bay shelves
  for (const sy of [0.76, 1.18, 1.56]) {
    createRoomBoxMesh(bay, widthM / 2 - 0.08, 0.024, depthM - 0.05, widthM / 4, sy - 0.02, 0, oakMat);
    createRoomBoxMesh(bay, 0.26, 0.12, 0.3, widthM / 4 - 0.06, sy + 0.06, 0.04, foldedMat);
  }

  parent.add(bay);
}

function buildDressingBase(
  roomId: 'sim-11-dressing-1' | 'sim-12-dressing-2',
  dimensions: Room3DDimensions,
  hasMakeupVanity: boolean,
  isSoftwareGl: boolean
): BuiltRoom3D {
  const maxAniso = isSoftwareGl ? 1 : 8;
  const mats = createLuminaMaterials(maxAniso);

  const lengthM = dimensions.lengthCm / 100;
  const widthM = dimensions.widthCm / 100;
  const heightM = dimensions.clearHeightCm / 100;
  const wallT = 0.12;
  const halfX = lengthM / 2;
  const halfZ = widthM / 2;

  const extraMaterials: THREE.Material[] = [];
  const track = <T extends THREE.Material>(m: T): T => {
    extraMaterials.push(m);
    return m;
  };

  const wallMat = track(new THREE.MeshStandardMaterial({ color: '#F3EEE5', roughness: 0.85 }));
  const skirtingMat = track(new THREE.MeshStandardMaterial({ color: '#D3C9B8', roughness: 0.65 }));
  const mirrorMat = track(new THREE.MeshStandardMaterial({ color: '#DCE5ED', roughness: 0.08, metalness: 0.88 }));
  const shirtWhiteMat = track(new THREE.MeshStandardMaterial({ color: '#F2EFE9', roughness: 0.88 }));
  const coatCamelMat = track(new THREE.MeshStandardMaterial({ color: '#BA9B7B', roughness: 0.88 }));
  const suitCharcoalMat = track(new THREE.MeshStandardMaterial({ color: '#393B40', roughness: 0.86 }));
  const coveGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: '#FFF7E4',
      emissive: new THREE.Color('#FFD296'),
      emissiveIntensity: 1.55,
      roughness: 0.4,
    })
  );
  const ceramicMat = track(new THREE.MeshStandardMaterial({ color: '#EFECE3', roughness: 0.45 }));
  const soilMat = track(new THREE.MeshStandardMaterial({ color: '#46372C', roughness: 0.95 }));
  const foliageDarkMat = track(new THREE.MeshStandardMaterial({ color: '#3C613F', roughness: 0.78 }));

  const root = new THREE.Group();
  root.name = `${roomId}-root`;

  createRoomBoxMesh(root, lengthM + wallT * 2 + 0.4, 0.14, widthM + wallT * 2 + 0.4, 0, -0.085, 0, mats.slabBase, false, true);
  createRoomBoxMesh(root, lengthM + 0.36, 0.02, widthM + 0.36, 0, -0.01, 0, mats.oakFloor, false, true);
  createRoomBoxMesh(root, lengthM * 0.75, 0.012, widthM * 0.68, 0, 0.006, 0, mats.rugNeutral, false, true);

  const cutawayWalls: CutawayWallEntry[] = [];

  // WEST WALL: Entry Door from Bedroom
  const westGroup = new THREE.Group();
  westGroup.position.set(-halfX - wallT / 2, 0, 0);
  westGroup.rotation.y = Math.PI / 2;
  {
    const doorW = 0.76;
    const sideW = (widthM - doorW) / 2;
    const lp = new THREE.Group();
    lp.position.set(-halfZ + sideW / 2, 0, 0);
    addWallRunWithSkirting(lp, sideW, heightM, wallT, skirtingMat, wallMat, mats.wallCutCap);
    westGroup.add(lp);
    const rp = new THREE.Group();
    rp.position.set(halfZ - sideW / 2, 0, 0);
    addWallRunWithSkirting(rp, sideW, heightM, wallT, skirtingMat, wallMat, mats.wallCutCap);
    westGroup.add(rp);
    createRoomBoxMesh(westGroup, doorW, heightM - 2.12, wallT, 0, 2.12 + (heightM - 2.12) / 2, 0, wallMat);
    addFramedDoor(westGroup, doorW, 2.12, wallT, 0, mats.darkWalnut, mats.oakWood, mats.brassGold, -0.35);
  }
  root.add(westGroup);
  cutawayWalls.push(createRoomCutawayEntry('west', westGroup, halfX, halfZ, heightM));

  // NORTH WALL: Door to Toilet (or backlit wardrobe wall)
  const northGroup = new THREE.Group();
  northGroup.position.set(0, 0, -halfZ - wallT / 2);
  addWallRunWithSkirting(northGroup, lengthM, heightM, wallT, skirtingMat, wallMat, mats.wallCutCap);
  root.add(northGroup);
  cutawayWalls.push(createRoomCutawayEntry('north', northGroup, halfX, halfZ, heightM));

  // SOUTH & EAST WALLS
  const southGroup = new THREE.Group();
  southGroup.position.set(0, 0, halfZ + wallT / 2);
  southGroup.rotation.y = Math.PI;
  addWallRunWithSkirting(southGroup, lengthM, heightM, wallT, skirtingMat, wallMat, mats.wallCutCap);
  root.add(southGroup);
  cutawayWalls.push(createRoomCutawayEntry('south', southGroup, halfX, halfZ, heightM));

  const eastGroup = new THREE.Group();
  eastGroup.position.set(halfX + wallT / 2, 0, 0);
  eastGroup.rotation.y = -Math.PI / 2;
  addWallRunWithSkirting(eastGroup, widthM, heightM, wallT, skirtingMat, wallMat, mats.wallCutCap);
  root.add(eastGroup);
  cutawayWalls.push(createRoomCutawayEntry('east', eastGroup, halfX, halfZ, heightM));

  const ceilingGroup = buildStandardCoveCeiling(lengthM, widthM, heightM, wallT, wallMat, coveGlowMat, mats.charcoalFrame);
  root.add(ceilingGroup);

  const furniture = new THREE.Group();
  const garmentMats = [shirtWhiteMat, coatCamelMat, suitCharcoalMat];

  // Illuminated North Wall Wardrobe Bay
  addIlluminatedWardrobeBay(
    furniture,
    0.1,
    0,
    -halfZ + 0.28,
    Math.min(1.52, lengthM - 0.22),
    2.42,
    0.52,
    0,
    mats.oakWood,
    mats.darkWalnut,
    mats.brassGold,
    coveGlowMat,
    garmentMats,
    mats.linenIvory
  );

  if (hasMakeupVanity) {
    // Dressing Room 2: Oak Makeup Vanity Console + Circular Backlit Mirror + Twin Accent Plants (12_dressing_room_2.jpg)
    const van = new THREE.Group();
    van.position.set(0.08, 0, halfZ - 0.24);
    createRoomBoxMesh(van, 1.18, 0.18, 0.42, 0, 0.72, 0, mats.oakWood);
    createRoomBoxMesh(van, 1.2, 0.025, 0.44, 0, 0.822, 0, mats.marbleTop);
    for (const lx of [-0.52, 0.52]) {
      createRoomBoxMesh(van, 0.035, 0.64, 0.36, lx, 0.32, 0, mats.charcoalFrame);
    }
    // Backlit circular mirror
    const halo = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.02, 28), coveGlowMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 1.48, 0.19);
    van.add(halo);
    const mirror = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.022, 28), mirrorMat);
    mirror.rotation.x = Math.PI / 2;
    mirror.position.set(0, 1.48, 0.18);
    van.add(mirror);

    // Vanity stool tucked beneath console
    const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.44, 20), mats.fabricTaupe);
    stool.position.set(0, 0.22, -0.05);
    van.add(stool);

    addSculptedPlant(van, -0.44, 0.835, 0.04, 0.22, ceramicMat, soilMat, mats.darkWalnut, mats.foliageGreen, foliageDarkMat);
    addSculptedPlant(van, 0.44, 0.835, 0.04, 0.22, ceramicMat, soilMat, mats.darkWalnut, mats.foliageGreen, foliageDarkMat);
    furniture.add(van);
  } else {
    // Dressing Room 1: Second Facing Wardrobe Run along South Wall (11_dressing_room_1.jpg)
    addIlluminatedWardrobeBay(
      furniture,
      0.1,
      0,
      halfZ - 0.28,
      Math.min(1.52, lengthM - 0.22),
      2.42,
      0.52,
      Math.PI,
      mats.oakWood,
      mats.darkWalnut,
      mats.brassGold,
      coveGlowMat,
      garmentMats,
      mats.linenIvory
    );
  }

  root.add(furniture);

  const mainLight = new THREE.PointLight('#FFD7A4', 1.35, 5.5, 1.4);
  mainLight.position.set(0, 2.25, 0);
  root.add(mainLight);

  const applyLighting = createRoomLightingController({
    pointLights: [{ light: mainLight, baseIntensity: 1.35 }],
    emissiveMaterials: [{ mat: coveGlowMat, baseIntensity: 1.55 }],
  });

  return {
    roomId,
    dimensions,
    root,
    ceilingGroup,
    cutawayWalls,
    cameraDefaults: {
      position: [-1.45, 1.9, 1.95],
      target: [0.05, 1.05, 0],
      fov: 48,
      minDistance: 0.7,
      maxDistance: 5.5,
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
      mats.dispose();
    },
  };
}

export function buildDressingRoom13D(isSoftwareGl: boolean): BuiltRoom3D {
  return buildDressingBase(
    'sim-11-dressing-1',
    { lengthCm: 190, widthCm: 115, areaSqM: 2.19, clearHeightCm: 280, isProvisionalHeight: true },
    false,
    isSoftwareGl
  );
}

export function buildDressingRoom23D(isSoftwareGl: boolean): BuiltRoom3D {
  return buildDressingBase(
    'sim-12-dressing-2',
    { lengthCm: 145, widthCm: 150, areaSqM: 2.18, clearHeightCm: 280, isProvisionalHeight: true },
    true,
    isSoftwareGl
  );
}
