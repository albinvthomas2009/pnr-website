import * as THREE from 'three';
import { createLuminaMaterials } from '../luminaMaterials';
import {
  addArchitecturalWindow,
  addCasedArchwayWall,
  addSculptedPlant,
  addWallRunWithSkirting,
  buildStandardCoveCeiling,
  createRoomBoxMesh,
  createRoomCutawayEntry,
  createRoomLightingController,
  createStoneBumpTexture,
  shouldShowWallForCamera,
} from './roomArchitectureUtils';
import type { BuiltRoom3D, CutawayWallEntry } from './types';

export function buildKitchen3D(isSoftwareGl: boolean): BuiltRoom3D {
  const maxAniso = isSoftwareGl ? 1 : 8;
  const mats = createLuminaMaterials(maxAniso);

  const lengthM = 3.0;
  const widthM = 2.9;
  const heightM = 2.8;
  const wallT = 0.14;
  const halfX = lengthM / 2;
  const halfZ = widthM / 2;

  const stoneBump = createStoneBumpTexture(3, 3);
  mats.stoneFloor.color.set('#E2DCD0');
  mats.stoneFloor.bumpMap = stoneBump;
  mats.stoneFloor.bumpScale = 0.012;
  mats.stoneFloor.needsUpdate = true;

  const extraMaterials: THREE.Material[] = [];
  const track = <T extends THREE.Material>(m: T): T => {
    extraMaterials.push(m);
    return m;
  };

  const wallMat = track(new THREE.MeshStandardMaterial({ color: '#F3EEE5', roughness: 0.85 }));
  const backsplashMat = track(new THREE.MeshStandardMaterial({ color: '#E8E0D1', roughness: 0.3, metalness: 0.04 }));
  const oliveCabMat = track(new THREE.MeshStandardMaterial({ color: '#69725B', roughness: 0.62, metalness: 0.04 }));
  const graniteMat = track(new THREE.MeshStandardMaterial({ color: '#262524', roughness: 0.25, metalness: 0.12 }));
  const applianceBlackMat = track(new THREE.MeshStandardMaterial({ color: '#1A1B1D', roughness: 0.22, metalness: 0.35 }));
  const daylightBackdropMat = track(new THREE.MeshBasicMaterial({ color: '#EEF5FB' }));
  const coveGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: '#FFF7E4',
      emissive: new THREE.Color('#FFD194'),
      emissiveIntensity: 1.55,
      roughness: 0.4,
    })
  );
  const ceramicMat = track(new THREE.MeshStandardMaterial({ color: '#EFECE3', roughness: 0.45 }));
  const soilMat = track(new THREE.MeshStandardMaterial({ color: '#46372C', roughness: 0.95 }));
  const foliageDarkMat = track(new THREE.MeshStandardMaterial({ color: '#3C613F', roughness: 0.78 }));

  const root = new THREE.Group();
  root.name = 'kitchen-3d-root';

  createRoomBoxMesh(root, lengthM + wallT * 2 + 0.5, 0.14, widthM + wallT * 2 + 0.5, 0, -0.085, 0, mats.slabBase, false, true);
  createRoomBoxMesh(root, lengthM + 0.46, 0.02, widthM + 0.46, 0, -0.01, 0, mats.stoneFloor, false, true);

  const cutawayWalls: CutawayWallEntry[] = [];

  // WEST WALL: Archway to Dining Room
  const westGroup = new THREE.Group();
  westGroup.position.set(-halfX - wallT / 2, 0, 0);
  westGroup.rotation.y = Math.PI / 2;
  addCasedArchwayWall(westGroup, widthM, heightM, wallT, -0.55, 0.55, 2.24, wallMat, mats.wallCutCap, mats.wallCutCap, mats.oakWood, 0.08);
  root.add(westGroup);
  cutawayWalls.push(createRoomCutawayEntry('west', westGroup, halfX, halfZ, heightM));

  // NORTH WALL: Archway to Working Area + Refrigerator alcove
  const northGroup = new THREE.Group();
  northGroup.position.set(0, 0, -halfZ - wallT / 2);
  addCasedArchwayWall(northGroup, lengthM, heightM, wallT, -0.95, 0.25, 2.22, wallMat, mats.wallCutCap, mats.wallCutCap, mats.oakWood, 0.08);
  root.add(northGroup);
  cutawayWalls.push(createRoomCutawayEntry('north', northGroup, halfX, halfZ, heightM));

  // SOUTH WALL: Solid tiled wall behind olive cooktop cabinetry
  const southGroup = new THREE.Group();
  southGroup.position.set(0, 0, halfZ + wallT / 2);
  southGroup.rotation.y = Math.PI;
  addWallRunWithSkirting(southGroup, lengthM, heightM, wallT, graniteMat, wallMat, mats.wallCutCap, 0.09);
  createRoomBoxMesh(southGroup, lengthM - 0.1, 0.65, 0.014, 0, 1.18, wallT / 2 + 0.007, backsplashMat, false);
  root.add(southGroup);
  cutawayWalls.push(createRoomCutawayEntry('south', southGroup, halfX, halfZ, heightM));

  // EAST WALL: East Kitchen Window above Sink Counter
  const eastGroup = new THREE.Group();
  eastGroup.position.set(halfX + wallT / 2, 0, 0);
  eastGroup.rotation.y = -Math.PI / 2;
  {
    const winW = 1.48;
    const sillM = 0.96;
    const topM = 2.24;
    const pierW = (widthM - winW) / 2;
    const p1 = new THREE.Group();
    p1.position.set(-halfZ + pierW / 2, 0, 0);
    addWallRunWithSkirting(p1, pierW, heightM, wallT, graniteMat, wallMat, mats.wallCutCap, 0.09);
    eastGroup.add(p1);
    const p2 = new THREE.Group();
    p2.position.set(halfZ - pierW / 2, 0, 0);
    addWallRunWithSkirting(p2, pierW, heightM, wallT, graniteMat, wallMat, mats.wallCutCap, 0.09);
    eastGroup.add(p2);
    const sill = new THREE.Group();
    addWallRunWithSkirting(sill, winW, sillM, wallT, graniteMat, wallMat, mats.wallCutCap, 0.09);
    eastGroup.add(sill);
    createRoomBoxMesh(eastGroup, winW, heightM - topM, wallT, 0, topM + (heightM - topM) / 2, 0, wallMat);
    addArchitecturalWindow(eastGroup, winW, sillM, topM, wallT, 0, mats.charcoalFrame, mats.glassPane, null, null, daylightBackdropMat, {
      includeVenetianBlind: true,
    });
    createRoomBoxMesh(eastGroup, widthM - 0.1, 0.56, 0.014, 0, 1.12, wallT / 2 + 0.007, backsplashMat, false);
  }
  root.add(eastGroup);
  cutawayWalls.push(createRoomCutawayEntry('east', eastGroup, halfX, halfZ, heightM));

  // CEILING
  const ceilingGroup = buildStandardCoveCeiling(lengthM, widthM, heightM, wallT, wallMat, coveGlowMat, mats.charcoalFrame);
  root.add(ceilingGroup);

  // KITCHEN CABINETRY & APPLIANCES (matching 06_kitchen.jpg olive-sage cabinetry + black granite + under-cabinet LEDs)
  const furniture = new THREE.Group();

  // South Counter Run (Cooktop + Chimeny Hood)
  {
    const southCab = new THREE.Group();
    southCab.position.set(0.18, 0, halfZ - 0.34);
    createRoomBoxMesh(southCab, 2.52, 0.84, 0.64, 0, 0.42, 0, oliveCabMat);
    createRoomBoxMesh(southCab, 2.56, 0.04, 0.66, 0, 0.86, 0, graniteMat);
    // Vertical door/drawer grooves + brass handles
    for (let i = -2; i <= 2; i++) {
      createRoomBoxMesh(southCab, 0.46, 0.72, 0.016, i * 0.49, 0.42, -0.325, oliveCabMat, false);
      createRoomBoxMesh(southCab, 0.14, 0.016, 0.024, i * 0.49, 0.7, -0.34, mats.brassGold, false);
    }

    // 4-Burner Glass Gas Hob + Pan Grates
    createRoomBoxMesh(southCab, 0.74, 0.025, 0.48, -0.15, 0.892, 0, applianceBlackMat);
    for (const [bx, bz] of [
      [-0.33, -0.11],
      [0.03, -0.11],
      [-0.33, 0.11],
      [0.03, 0.11],
    ]) {
      const burner = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.065, 0.018, 14), mats.charcoalFrame);
      burner.position.set(bx, 0.91, bz);
      southCab.add(burner);
    }

    // Upper Olive Cabinetry flanking Stainless & Black Chimney Range Hood
    createRoomBoxMesh(southCab, 0.78, 0.76, 0.36, -0.92, 1.92, 0.14, oliveCabMat);
    createRoomBoxMesh(southCab, 0.78, 0.76, 0.36, 0.88, 1.92, 0.14, oliveCabMat);
    // Warm under-cabinet LED glow strips
    createRoomBoxMesh(southCab, 0.74, 0.012, 0.03, -0.92, 1.535, 0.12, coveGlowMat, false);
    createRoomBoxMesh(southCab, 0.74, 0.012, 0.03, 0.88, 1.535, 0.12, coveGlowMat, false);

    // Chimney Range Hood above cooktop
    createRoomBoxMesh(southCab, 0.86, 0.08, 0.48, -0.15, 1.62, 0.06, mats.stainlessMetal);
    createRoomBoxMesh(southCab, 0.32, 0.86, 0.28, -0.15, 2.09, 0.16, mats.stainlessMetal);

    furniture.add(southCab);
  }

  // East Counter Run (Sink under East Window)
  {
    const eastCab = new THREE.Group();
    eastCab.position.set(halfX - 0.34, 0, -0.26);
    createRoomBoxMesh(eastCab, 0.64, 0.84, 1.72, 0, 0.42, 0, oliveCabMat);
    createRoomBoxMesh(eastCab, 0.66, 0.04, 1.74, 0, 0.86, 0, graniteMat);

    // Stainless sink basin & gooseneck mixer faucet
    createRoomBoxMesh(eastCab, 0.44, 0.02, 0.68, -0.02, 0.885, 0.05, mats.stainlessMetal);
    createRoomBoxMesh(eastCab, 0.38, 0.015, 0.58, -0.02, 0.892, 0.05, applianceBlackMat);
    const faucetStem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.26, 10), mats.stainlessMetal);
    faucetStem.position.set(0.18, 1.01, 0.05);
    eastCab.add(faucetStem);
    const faucetSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.15, 10), mats.stainlessMetal);
    faucetSpout.rotation.z = Math.PI / 2;
    faucetSpout.position.set(0.11, 1.13, 0.05);
    eastCab.add(faucetSpout);

    // Mini counter herb pot
    addSculptedPlant(eastCab, -0.08, 0.88, -0.62, 0.26, ceramicMat, soilMat, mats.darkWalnut, mats.foliageGreen, foliageDarkMat);
    furniture.add(eastCab);
  }

  // Double-Door Brushed Stainless Refrigerator in North-East Alcove
  {
    const fridge = new THREE.Group();
    fridge.position.set(halfX - 0.44, 0, -halfZ + 0.42);
    createRoomBoxMesh(fridge, 0.82, 1.92, 0.72, 0, 0.96, 0, mats.stainlessMetal);
    createRoomBoxMesh(fridge, 0.02, 1.88, 0.02, 0, 0.96, 0.365, mats.charcoalFrame, false);
    createRoomBoxMesh(fridge, 0.025, 0.55, 0.03, -0.06, 1.08, 0.385, mats.charcoalFrame, false);
    createRoomBoxMesh(fridge, 0.025, 0.55, 0.03, 0.06, 1.08, 0.385, mats.charcoalFrame, false);
    furniture.add(fridge);
  }

  root.add(furniture);

  const ceilingLight = new THREE.PointLight('#FFF1DC', 1.45, 7.5, 1.4);
  ceilingLight.position.set(0, 2.28, 0);
  root.add(ceilingLight);

  const underCabLight = new THREE.PointLight('#FFCD8C', 0.55, 4.0, 1.5);
  underCabLight.position.set(0.15, 1.42, 0.9);
  root.add(underCabLight);

  const applyLighting = createRoomLightingController({
    pointLights: [
      { light: ceilingLight, baseIntensity: 1.45 },
      { light: underCabLight, baseIntensity: 0.55 },
    ],
    emissiveMaterials: [{ mat: coveGlowMat, baseIntensity: 1.55 }],
    daylightBackdropMat,
  });

  return {
    roomId: 'sim-06-kitchen',
    dimensions: { lengthCm: 300, widthCm: 290, areaSqM: 8.7, clearHeightCm: 280, isProvisionalHeight: true },
    root,
    ceilingGroup,
    cutawayWalls,
    cameraDefaults: {
      position: [-2.35, 2.05, -2.15],
      target: [0.3, 0.95, 0.25],
      fov: 48,
      minDistance: 0.8,
      maxDistance: 6.8,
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

export function buildWorkingArea3D(isSoftwareGl: boolean): BuiltRoom3D {
  const maxAniso = isSoftwareGl ? 1 : 8;
  const mats = createLuminaMaterials(maxAniso);

  const lengthM = 3.0;
  const widthM = 1.5;
  const heightM = 2.8;
  const wallT = 0.14;
  const halfX = lengthM / 2;
  const halfZ = widthM / 2;

  const stoneBump = createStoneBumpTexture(3, 2);
  mats.utilityTile.bumpMap = stoneBump;
  mats.utilityTile.bumpScale = 0.012;
  mats.utilityTile.needsUpdate = true;

  const extraMaterials: THREE.Material[] = [];
  const track = <T extends THREE.Material>(m: T): T => {
    extraMaterials.push(m);
    return m;
  };

  const wallMat = track(new THREE.MeshStandardMaterial({ color: '#EAE5DB', roughness: 0.82 }));
  const graniteMat = track(new THREE.MeshStandardMaterial({ color: '#292827', roughness: 0.26, metalness: 0.1 }));
  const washerWhiteMat = track(new THREE.MeshStandardMaterial({ color: '#F5F6F7', roughness: 0.35, metalness: 0.06 }));
  const daylightBackdropMat = track(new THREE.MeshBasicMaterial({ color: '#EEF5FB' }));
  const coveGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: '#FFF7E4',
      emissive: new THREE.Color('#FFD194'),
      emissiveIntensity: 1.45,
      roughness: 0.4,
    })
  );
  const ceramicMat = track(new THREE.MeshStandardMaterial({ color: '#EFECE3', roughness: 0.45 }));
  const soilMat = track(new THREE.MeshStandardMaterial({ color: '#46372C', roughness: 0.95 }));
  const foliageDarkMat = track(new THREE.MeshStandardMaterial({ color: '#3C613F', roughness: 0.78 }));

  const root = new THREE.Group();
  root.name = 'working-area-3d-root';

  createRoomBoxMesh(root, lengthM + wallT * 2 + 0.42, 0.14, widthM + wallT * 2 + 0.42, 0, -0.085, 0, mats.slabBase, false, true);
  createRoomBoxMesh(root, lengthM + 0.38, 0.02, widthM + 0.38, 0, -0.01, 0, mats.utilityTile, false, true);

  const cutawayWalls: CutawayWallEntry[] = [];

  // NORTH WALL: Window with horizontal blinds over utility sink & washing machine
  const northGroup = new THREE.Group();
  northGroup.position.set(0, 0, -halfZ - wallT / 2);
  {
    const winW = 1.46;
    const sillM = 1.04;
    const topM = 2.24;
    const winCx = 0.46;
    const leftW = winCx - winW / 2 + halfX;
    const rightW = halfX - (winCx + winW / 2);
    const lp = new THREE.Group();
    lp.position.set(-halfX + leftW / 2, 0, 0);
    addWallRunWithSkirting(lp, leftW, heightM, wallT, graniteMat, wallMat, mats.wallCutCap, 0.08);
    northGroup.add(lp);
    const rp = new THREE.Group();
    rp.position.set(halfX - rightW / 2, 0, 0);
    addWallRunWithSkirting(rp, rightW, heightM, wallT, graniteMat, wallMat, mats.wallCutCap, 0.08);
    northGroup.add(rp);
    const sill = new THREE.Group();
    sill.position.set(winCx, 0, 0);
    addWallRunWithSkirting(sill, winW, sillM, wallT, graniteMat, wallMat, mats.wallCutCap, 0.08);
    northGroup.add(sill);
    createRoomBoxMesh(northGroup, winW, heightM - topM, wallT, winCx, topM + (heightM - topM) / 2, 0, wallMat);
    addArchitecturalWindow(northGroup, winW, sillM, topM, wallT, winCx, mats.charcoalFrame, mats.glassPane, null, mats.linenIvory, daylightBackdropMat, {
      includeVenetianBlind: true,
    });
  }
  root.add(northGroup);
  cutawayWalls.push(createRoomCutawayEntry('north', northGroup, halfX, halfZ, heightM));

  // SOUTH WALL: Archway to Kitchen
  const southGroup = new THREE.Group();
  southGroup.position.set(0, 0, halfZ + wallT / 2);
  southGroup.rotation.y = Math.PI;
  addCasedArchwayWall(southGroup, lengthM, heightM, wallT, -0.5, 0.72, 2.22, wallMat, graniteMat, mats.wallCutCap, mats.oakWood, 0.08);
  root.add(southGroup);
  cutawayWalls.push(createRoomCutawayEntry('south', southGroup, halfX, halfZ, heightM));

  // WEST & EAST WALLS
  const westGroup = new THREE.Group();
  westGroup.position.set(-halfX - wallT / 2, 0, 0);
  westGroup.rotation.y = Math.PI / 2;
  addWallRunWithSkirting(westGroup, widthM, heightM, wallT, graniteMat, wallMat, mats.wallCutCap, 0.08);
  root.add(westGroup);
  cutawayWalls.push(createRoomCutawayEntry('west', westGroup, halfX, halfZ, heightM));

  const eastGroup = new THREE.Group();
  eastGroup.position.set(halfX + wallT / 2, 0, 0);
  eastGroup.rotation.y = -Math.PI / 2;
  addWallRunWithSkirting(eastGroup, widthM, heightM, wallT, graniteMat, wallMat, mats.wallCutCap, 0.08);
  root.add(eastGroup);
  cutawayWalls.push(createRoomCutawayEntry('east', eastGroup, halfX, halfZ, heightM));

  const ceilingGroup = buildStandardCoveCeiling(lengthM, widthM, heightM, wallT, wallMat, coveGlowMat, mats.charcoalFrame);
  root.add(ceilingGroup);

  // UTILITY COUNTER, FRONT-LOAD WASHING MACHINE, DOUBLE SINK, BACKLIT HERB SHELF (matching 07_working_area.jpg)
  const furniture = new THREE.Group();
  const counter = new THREE.Group();
  counter.position.set(0, 0, -halfZ + 0.34);

  // Granite worktop spanning North wall
  createRoomBoxMesh(counter, 2.86, 0.04, 0.64, 0, 0.88, 0, graniteMat);
  // Oak base cabinets on center & right
  createRoomBoxMesh(counter, 1.96, 0.84, 0.6, 0.42, 0.42, 0, mats.oakWood);
  for (let i = 0; i < 3; i++) {
    createRoomBoxMesh(counter, 0.6, 0.72, 0.02, -0.2 + i * 0.64, 0.42, 0.31, mats.linenIvory, false);
  }

  // Front-loading Washing Machine tucked left (-0.98)
  createRoomBoxMesh(counter, 0.62, 0.84, 0.58, -1.02, 0.42, 0.02, washerWhiteMat);
  const drumRing = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 10, 24), mats.charcoalFrame);
  drumRing.position.set(-1.02, 0.42, 0.32);
  counter.add(drumRing);
  const drumGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 20), mats.glassPane);
  drumGlass.rotation.x = Math.PI / 2;
  drumGlass.position.set(-1.02, 0.42, 0.31);
  counter.add(drumGlass);

  // Double Stainless Utility Sink + Gooseneck Faucet
  createRoomBoxMesh(counter, 0.92, 0.02, 0.46, 0.46, 0.905, 0, mats.stainlessMetal);
  createRoomBoxMesh(counter, 0.38, 0.015, 0.38, 0.25, 0.912, 0, mats.charcoalFrame);
  createRoomBoxMesh(counter, 0.38, 0.015, 0.38, 0.67, 0.912, 0, mats.charcoalFrame);
  const tap = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.24, 10), mats.stainlessMetal);
  tap.position.set(0.46, 1.02, -0.18);
  counter.add(tap);

  // Backlit Floating Oak Shelf (left of window) with Herb Pots & Detergent Bottles
  createRoomBoxMesh(counter, 0.92, 0.035, 0.24, -0.94, 1.56, -0.18, mats.oakWood);
  createRoomBoxMesh(counter, 0.86, 0.012, 0.02, -0.94, 1.535, -0.27, coveGlowMat, false);
  addSculptedPlant(counter, -1.16, 1.58, -0.16, 0.28, ceramicMat, soilMat, mats.darkWalnut, mats.foliageGreen, foliageDarkMat);
  addSculptedPlant(counter, -0.78, 1.58, -0.16, 0.24, mats.terracottaPot, soilMat, mats.darkWalnut, mats.foliageGreen, foliageDarkMat);

  furniture.add(counter);
  root.add(furniture);

  const mainLight = new THREE.PointLight('#FFF3E0', 1.35, 6.5, 1.4);
  mainLight.position.set(0, 2.25, 0);
  root.add(mainLight);

  const applyLighting = createRoomLightingController({
    pointLights: [{ light: mainLight, baseIntensity: 1.35 }],
    emissiveMaterials: [{ mat: coveGlowMat, baseIntensity: 1.45 }],
    daylightBackdropMat,
  });

  return {
    roomId: 'sim-07-working-area',
    dimensions: { lengthCm: 300, widthCm: 150, areaSqM: 4.5, clearHeightCm: 280, isProvisionalHeight: true },
    root,
    ceilingGroup,
    cutawayWalls,
    cameraDefaults: {
      position: [-1.85, 1.9, 2.45],
      target: [0, 0.9, -0.25],
      fov: 48,
      minDistance: 0.75,
      maxDistance: 6.0,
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
