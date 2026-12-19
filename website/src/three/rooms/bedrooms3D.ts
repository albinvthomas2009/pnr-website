import * as THREE from 'three';
import { createLuminaMaterials } from '../luminaMaterials';
import {
  addArchitecturalWindow,
  addFramedDoor,
  addSculptedPlant,
  addWallRunWithSkirting,
  buildStandardCoveCeiling,
  createAbstractArtTexture,
  createRoomBoxMesh,
  createRoomCutawayEntry,
  createRoomLightingController,
  shouldShowWallForCamera,
} from './roomArchitectureUtils';
import type { BuiltRoom3D, CutawayWallEntry, Room3DDimensions } from './types';

interface BedroomPresetConfig {
  roomId: 'sim-03-bedroom-1' | 'sim-04-bedroom-2' | 'sim-05-bedroom-3';
  dimensions: Room3DDimensions;
  accentHex: string;
  throwHex: string;
  artVariant: 'landscape' | 'olive' | 'rose';
  headboardOnWall: 'north' | 'south';
  windowWall: 'west' | 'east';
  hasStudyDesk: boolean;
  cameraPosition: [number, number, number];
}

function buildBedroomVariant3D(config: BedroomPresetConfig, isSoftwareGl: boolean): BuiltRoom3D {
  const maxAniso = isSoftwareGl ? 1 : 8;
  const mats = createLuminaMaterials(maxAniso);

  const lengthM = config.dimensions.lengthCm / 100;
  const widthM = config.dimensions.widthCm / 100;
  const heightM = config.dimensions.clearHeightCm / 100;
  const wallT = 0.14;
  const halfX = lengthM / 2;
  const halfZ = widthM / 2;

  const artTex = createAbstractArtTexture(config.artVariant);
  artTex.anisotropy = maxAniso;

  const extraMaterials: THREE.Material[] = [];
  const track = <T extends THREE.Material>(m: T): T => {
    extraMaterials.push(m);
    return m;
  };

  const wallMat = track(new THREE.MeshStandardMaterial({ color: '#F3EEE5', roughness: 0.86 }));
  const skirtingMat = track(new THREE.MeshStandardMaterial({ color: '#D3C9B8', roughness: 0.65 }));
  const headboardMat = track(new THREE.MeshStandardMaterial({ color: '#C6BAAC', roughness: 0.9 }));
  const beddingIvoryMat = track(new THREE.MeshStandardMaterial({ color: '#F4F0E8', roughness: 0.9 }));
  const throwMat = track(new THREE.MeshStandardMaterial({ color: config.throwHex, roughness: 0.86 }));
  const accentPillowMat = track(new THREE.MeshStandardMaterial({ color: config.accentHex, roughness: 0.85 }));
  const rugMat = track(new THREE.MeshStandardMaterial({ color: '#E3DDD2', roughness: 0.94 }));
  const drapeMat = track(new THREE.MeshStandardMaterial({ color: '#8A7B6A', roughness: 0.92 }));
  const sheerMat = track(
    new THREE.MeshStandardMaterial({ color: '#F6F2EA', roughness: 0.92, transparent: true, opacity: 0.82 })
  );
  const daylightBackdropMat = track(new THREE.MeshBasicMaterial({ color: '#EEF5FB' }));
  const artMat = track(new THREE.MeshStandardMaterial({ map: artTex, roughness: 0.72 }));
  const coveGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: '#FFF7E4',
      emissive: new THREE.Color('#FFD194'),
      emissiveIntensity: 1.45,
      roughness: 0.4,
    })
  );
  const lampShadeMat = track(
    new THREE.MeshStandardMaterial({
      color: '#F5EFE4',
      emissive: new THREE.Color('#FFBE75'),
      emissiveIntensity: 0.85,
      roughness: 0.7,
    })
  );
  const ceramicMat = track(new THREE.MeshStandardMaterial({ color: '#EFECE3', roughness: 0.45 }));
  const soilMat = track(new THREE.MeshStandardMaterial({ color: '#46372C', roughness: 0.95 }));
  const foliageDarkMat = track(new THREE.MeshStandardMaterial({ color: '#3C613F', roughness: 0.78 }));

  const root = new THREE.Group();
  root.name = `${config.roomId}-root`;

  // Oak parquet floor + architectural sub-slab + plush woven rug under bed
  createRoomBoxMesh(root, lengthM + wallT * 2 + 0.56, 0.14, widthM + wallT * 2 + 0.56, 0, -0.085, 0, mats.slabBase, false, true);
  createRoomBoxMesh(root, lengthM + 0.52, 0.02, widthM + 0.52, 0, -0.01, 0, mats.oakFloor, false, true);

  const bedZDir = config.headboardOnWall === 'north' ? -1 : 1;
  createRoomBoxMesh(root, 2.35, 0.012, 2.25, -0.12, 0.006, bedZDir * 0.25, rugMat, false, true);

  const cutawayWalls: CutawayWallEntry[] = [];

  // Helper to build a full wall with an optional centered window or corner door
  const buildSolidWall = (side: 'north' | 'south', len: number) => {
    const g = new THREE.Group();
    const zPos = side === 'north' ? -halfZ - wallT / 2 : halfZ + wallT / 2;
    g.position.set(0, 0, zPos);
    if (side === 'south') g.rotation.y = Math.PI;
    addWallRunWithSkirting(g, len, heightM, wallT, skirtingMat, wallMat, mats.wallCutCap);
    return g;
  };

  // NORTH & SOUTH WALLS
  const northGroup = new THREE.Group();
  northGroup.position.set(0, 0, -halfZ - wallT / 2);
  if (config.roomId === 'sim-03-bedroom-1') {
    // North bay window offset to west side + solid pier east
    const winW = 1.45;
    const winCx = -halfX + 1.1;
    const leftLen = winCx - winW / 2 + halfX;
    const rightLen = halfX - (winCx + winW / 2);
    const lp = new THREE.Group();
    lp.position.set(-halfX + leftLen / 2, 0, 0);
    addWallRunWithSkirting(lp, leftLen, heightM, wallT, skirtingMat, wallMat, mats.wallCutCap);
    northGroup.add(lp);
    const rp = new THREE.Group();
    rp.position.set(halfX - rightLen / 2, 0, 0);
    addWallRunWithSkirting(rp, rightLen, heightM, wallT, skirtingMat, wallMat, mats.wallCutCap);
    northGroup.add(rp);
    const sill = new THREE.Group();
    sill.position.set(winCx, 0, 0);
    addWallRunWithSkirting(sill, winW, 0.85, wallT, skirtingMat, wallMat, mats.wallCutCap);
    northGroup.add(sill);
    createRoomBoxMesh(northGroup, winW, heightM - 2.25, wallT, winCx, 2.25 + (heightM - 2.25) / 2, 0, wallMat);
    addArchitecturalWindow(northGroup, winW, 0.85, 2.25, wallT, winCx, mats.charcoalFrame, mats.glassPane, drapeMat, sheerMat, daylightBackdropMat);
  } else {
    addWallRunWithSkirting(northGroup, lengthM, heightM, wallT, skirtingMat, wallMat, mats.wallCutCap);
  }
  root.add(northGroup);
  cutawayWalls.push(createRoomCutawayEntry('north', northGroup, halfX, halfZ, heightM));

  // SOUTH WALL: Doorway for Bed 1 (to Dining) / Bed 2 (window) / Bed 3 (solid + Toilet 3 door)
  const southGroup =
    config.roomId === 'sim-04-bedroom-2'
      ? buildSolidWall('south', lengthM)
      : (() => {
          const g = new THREE.Group();
          g.position.set(0, 0, halfZ + wallT / 2);
          g.rotation.y = Math.PI;
          const doorCx = -halfX + 0.72;
          const doorW = 0.84;
          const leftW = doorCx - doorW / 2 + halfX;
          const rightW = halfX - (doorCx + doorW / 2);
          const lp = new THREE.Group();
          lp.position.set(-halfX + leftW / 2, 0, 0);
          addWallRunWithSkirting(lp, leftW, heightM, wallT, skirtingMat, wallMat, mats.wallCutCap);
          g.add(lp);
          const rp = new THREE.Group();
          rp.position.set(halfX - rightW / 2, 0, 0);
          addWallRunWithSkirting(rp, rightW, heightM, wallT, skirtingMat, wallMat, mats.wallCutCap);
          g.add(rp);
          createRoomBoxMesh(g, doorW, heightM - 2.15, wallT, doorCx, 2.15 + (heightM - 2.15) / 2, 0, wallMat);
          addFramedDoor(g, doorW, 2.15, wallT, doorCx, mats.darkWalnut, mats.oakWood, mats.brassGold, 0.36);
          return g;
        })();
  root.add(southGroup);
  cutawayWalls.push(createRoomCutawayEntry('south', southGroup, halfX, halfZ, heightM));

  // WEST & EAST WALLS (one gets balcony/window, opposite gets Dressing/Entry door + Wardrobe)
  const buildSideWall = (side: 'west' | 'east', hasWindow: boolean) => {
    const g = new THREE.Group();
    g.position.set(side === 'west' ? -halfX - wallT / 2 : halfX + wallT / 2, 0, 0);
    g.rotation.y = side === 'west' ? Math.PI / 2 : -Math.PI / 2;

    if (hasWindow) {
      const winW = 1.78;
      const sillM = config.roomId === 'sim-05-bedroom-3' ? 0.78 : 0.14;
      const topM = 2.28;
      const pierW = (widthM - winW) / 2;
      const p1 = new THREE.Group();
      p1.position.set(-halfZ + pierW / 2, 0, 0);
      addWallRunWithSkirting(p1, pierW, heightM, wallT, skirtingMat, wallMat, mats.wallCutCap);
      g.add(p1);
      const p2 = new THREE.Group();
      p2.position.set(halfZ - pierW / 2, 0, 0);
      addWallRunWithSkirting(p2, pierW, heightM, wallT, skirtingMat, wallMat, mats.wallCutCap);
      g.add(p2);
      const sill = new THREE.Group();
      addWallRunWithSkirting(sill, winW, sillM, wallT, skirtingMat, wallMat, mats.wallCutCap, 0.08);
      g.add(sill);
      createRoomBoxMesh(g, winW, heightM - topM, wallT, 0, topM + (heightM - topM) / 2, 0, wallMat);
      addArchitecturalWindow(g, winW, sillM, topM, wallT, 0, mats.charcoalFrame, mats.glassPane, drapeMat, sheerMat, daylightBackdropMat, {
        isSlidingDoor: sillM < 0.25,
      });
    } else {
      // Corner door + solid wall span
      const doorCx = -halfZ + 0.62;
      const doorW = 0.84;
      const pLeft = new THREE.Group();
      const lLen = doorCx - doorW / 2 + halfZ;
      pLeft.position.set(-halfZ + lLen / 2, 0, 0);
      addWallRunWithSkirting(pLeft, lLen, heightM, wallT, skirtingMat, wallMat, mats.wallCutCap);
      g.add(pLeft);
      const rLen = halfZ - (doorCx + doorW / 2);
      const pRight = new THREE.Group();
      pRight.position.set(halfZ - rLen / 2, 0, 0);
      addWallRunWithSkirting(pRight, rLen, heightM, wallT, skirtingMat, wallMat, mats.wallCutCap);
      g.add(pRight);
      createRoomBoxMesh(g, doorW, heightM - 2.15, wallT, doorCx, 2.15 + (heightM - 2.15) / 2, 0, wallMat);
      addFramedDoor(g, doorW, 2.15, wallT, doorCx, mats.darkWalnut, mats.oakWood, mats.brassGold, -0.35);
    }
    return g;
  };

  const westGroup = buildSideWall('west', config.windowWall === 'west');
  root.add(westGroup);
  cutawayWalls.push(createRoomCutawayEntry('west', westGroup, halfX, halfZ, heightM));

  const eastGroup = buildSideWall('east', config.windowWall === 'east');
  root.add(eastGroup);
  cutawayWalls.push(createRoomCutawayEntry('east', eastGroup, halfX, halfZ, heightM));

  // Headboard wall panelling & framed twin artworks
  const headWallGroup = config.headboardOnWall === 'north' ? northGroup : southGroup;
  {
    const hz = wallT / 2;
    const bx = config.hasStudyDesk ? 0.35 : -0.12;
    // Vertical slatted oak backdrop flanking headboard
    for (let i = -3; i <= 3; i++) {
      if (Math.abs(i) >= 2) {
        createRoomBoxMesh(headWallGroup, 0.04, 2.48, 0.02, bx + i * 0.34, 1.32, hz + 0.01, mats.oakWood, false);
      }
    }
    // Two framed landscape/abstract art prints above bed
    for (const ax of [bx - 0.36, bx + 0.36]) {
      createRoomBoxMesh(headWallGroup, 0.56, 0.7, 0.025, ax, 1.82, hz + 0.014, mats.charcoalFrame);
      createRoomBoxMesh(headWallGroup, 0.5, 0.64, 0.01, ax, 1.82, hz + 0.028, artMat, false);
    }
  }

  // CEILING
  const ceilingGroup = buildStandardCoveCeiling(lengthM, widthM, heightM, wallT, wallMat, coveGlowMat, mats.charcoalFrame);
  {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.014, 10, 32), mats.brassGold);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, heightM - 0.25, 0);
    ceilingGroup.add(ring);
    const ringLed = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.01, 8, 32), coveGlowMat);
    ringLed.rotation.x = Math.PI / 2;
    ringLed.position.set(0, heightM - 0.262, 0);
    ceilingGroup.add(ringLed);
  }
  root.add(ceilingGroup);

  // FURNITURE: King Bed, Nightstands + Table Lamps, Wardrobe (+ Optional Floating Study Desk for Bed 2)
  const furniture = new THREE.Group();
  const bedX = config.hasStudyDesk ? 0.35 : -0.12;
  const bedZ = bedZDir * (halfZ - 1.08);
  const bedYaw = config.headboardOnWall === 'north' ? 0 : Math.PI;

  {
    const bed = new THREE.Group();
    bed.position.set(bedX, 0, bedZ);
    bed.rotation.y = bedYaw;

    // Platform walnut base
    createRoomBoxMesh(bed, 1.86, 0.14, 2.1, 0, 0.13, 0, mats.darkWalnut);
    // Upholstered frame legs
    for (const [lx, lz] of [
      [-0.86, -0.98],
      [0.86, -0.98],
      [-0.86, 0.98],
      [0.86, 0.98],
    ]) {
      createRoomBoxMesh(bed, 0.05, 0.08, 0.05, lx, 0.04, lz, mats.darkWalnut);
    }

    // Channel-tufted headboard
    createRoomBoxMesh(bed, 1.98, 1.18, 0.11, 0, 0.65, -1.01, headboardMat);
    for (let c = -3; c <= 3; c++) {
      createRoomBoxMesh(bed, 0.22, 1.06, 0.03, c * 0.26, 0.67, -0.95, headboardMat, false);
    }

    // Mattress + Ivory Duvet + Colored Runner Throw
    createRoomBoxMesh(bed, 1.76, 0.22, 1.98, 0, 0.31, 0.03, beddingIvoryMat);
    createRoomBoxMesh(bed, 1.8, 0.12, 1.48, 0, 0.39, 0.26, beddingIvoryMat);
    createRoomBoxMesh(bed, 1.84, 0.045, 0.64, 0, 0.455, 0.64, throwMat);

    // 4 Pillows (2 rear ivory + 2 accent)
    for (const px of [-0.42, 0.42]) {
      const rearP = createRoomBoxMesh(bed, 0.66, 0.14, 0.38, px, 0.48, -0.74, beddingIvoryMat);
      rearP.rotation.x = 0.22;
      const accentP = createRoomBoxMesh(bed, 0.46, 0.12, 0.26, px, 0.51, -0.56, accentPillowMat);
      accentP.rotation.x = 0.36;
    }

    // Twin Oak Nightstands & Warm Bedside Lamps
    for (const side of [-1, 1]) {
      const nx = side * 1.24;
      createRoomBoxMesh(bed, 0.48, 0.42, 0.42, nx, 0.26, -0.82, mats.oakWood);
      createRoomBoxMesh(bed, 0.42, 0.02, 0.38, nx, 0.48, -0.82, mats.marbleTop);
      createRoomBoxMesh(bed, 0.42, 0.05, 0.05, nx, 0.025, -0.82, mats.charcoalFrame);

      const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.075, 0.19, 14), ceramicMat);
      lampBase.position.set(nx, 0.585, -0.82);
      bed.add(lampBase);
      const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.18, 16), lampShadeMat);
      lampShade.position.set(nx, 0.74, -0.82);
      bed.add(lampShade);
    }

    furniture.add(bed);
  }

  // Built-in Full-Height Oak & Brass Wardrobe on interior side
  {
    const ward = new THREE.Group();
    const wx = config.windowWall === 'west' ? halfX - 0.34 : -halfX + 0.34;
    const wz = bedZDir === -1 ? 0.85 : -0.78;
    ward.position.set(wx, 0, wz);
    createRoomBoxMesh(ward, 0.56, 2.38, 1.38, 0, 1.19, 0, mats.oakWood);
    for (let i = -1; i <= 1; i++) {
      createRoomBoxMesh(ward, 0.02, 2.28, 0.42, config.windowWall === 'west' ? -0.29 : 0.29, 1.19, i * 0.44, mats.linenIvory, false);
      createRoomBoxMesh(ward, 0.025, 0.35, 0.02, config.windowWall === 'west' ? -0.305 : 0.305, 1.15, i * 0.44 + 0.12, mats.brassGold, false);
    }
    furniture.add(ward);
  }

  // Study Desk & Shelving in Bedroom 2 (matching 04_bedroom_2.jpg)
  if (config.hasStudyDesk) {
    const desk = new THREE.Group();
    desk.position.set(-halfX + 0.68, 0, halfZ - 0.34);
    createRoomBoxMesh(desk, 1.18, 0.05, 0.54, 0, 0.74, 0, mats.oakWood);
    createRoomBoxMesh(desk, 0.05, 0.72, 0.5, -0.54, 0.36, 0, mats.charcoalFrame);
    createRoomBoxMesh(desk, 0.34, 0.72, 0.5, 0.4, 0.36, 0, mats.oakWood);
    // Open backlit wall shelves above desk
    for (const sy of [1.38, 1.76]) {
      createRoomBoxMesh(desk, 1.14, 0.035, 0.24, 0, sy, -0.14, mats.oakWood);
      createRoomBoxMesh(desk, 1.06, 0.012, 0.02, 0, sy - 0.022, -0.22, coveGlowMat, false);
    }
    // Upholstered study chair
    const sc = new THREE.Group();
    sc.position.set(-0.15, 0, -0.52);
    createRoomBoxMesh(sc, 0.44, 0.07, 0.44, 0, 0.45, 0, throwMat);
    createRoomBoxMesh(sc, 0.44, 0.34, 0.07, 0, 0.65, -0.19, throwMat);
    createRoomBoxMesh(sc, 0.04, 0.42, 0.04, 0, 0.21, 0, mats.charcoalFrame);
    createRoomBoxMesh(sc, 0.42, 0.03, 0.42, 0, 0.025, 0, mats.charcoalFrame);
    desk.add(sc);
    furniture.add(desk);
  }

  // Potted Palm Plant near window corner
  addSculptedPlant(
    furniture,
    config.windowWall === 'west' ? -halfX + 0.46 : halfX - 0.46,
    0,
    bedZDir === -1 ? halfZ - 0.52 : -halfZ + 0.52,
    1.0,
    ceramicMat,
    soilMat,
    mats.darkWalnut,
    mats.foliageGreen,
    foliageDarkMat
  );

  root.add(furniture);

  // Warm interior lights
  const mainCeilingLight = new THREE.PointLight('#FFD7A4', 1.4, 8.5, 1.4);
  mainCeilingLight.position.set(0, 2.24, 0);
  root.add(mainCeilingLight);

  const bedsideGlow = new THREE.PointLight('#FFC384', 0.65, 4.2, 1.5);
  bedsideGlow.position.set(bedX, 0.95, bedZ - bedZDir * 0.4);
  root.add(bedsideGlow);

  const applyLighting = createRoomLightingController({
    pointLights: [
      { light: mainCeilingLight, baseIntensity: 1.4 },
      { light: bedsideGlow, baseIntensity: 0.65 },
    ],
    emissiveMaterials: [
      { mat: coveGlowMat, baseIntensity: 1.45 },
      { mat: lampShadeMat, baseIntensity: 0.85 },
    ],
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
      if (obj instanceof THREE.Mesh) obj.geometry?.dispose();
    });
    extraMaterials.forEach((m) => m.dispose());
    artTex.dispose();
    mats.dispose();
  }

  return {
    roomId: config.roomId,
    dimensions: config.dimensions,
    root,
    ceilingGroup,
    cutawayWalls,
    cameraDefaults: {
      position: config.cameraPosition,
      target: [bedX * 0.35, 0.92, bedZ * 0.25],
      fov: 48,
      minDistance: 0.85,
      maxDistance: 7.8,
    },
    setCeilingVisible,
    updateCameraCutaway,
    applyLighting,
    dispose,
  };
}

export function buildBedroom13D(isSoftwareGl: boolean): BuiltRoom3D {
  return buildBedroomVariant3D(
    {
      roomId: 'sim-03-bedroom-1',
      dimensions: { lengthCm: 440, widthCm: 330, areaSqM: 14.52, clearHeightCm: 280, isProvisionalHeight: true },
      accentHex: '#8E2D36',
      throwHex: '#963A3A',
      artVariant: 'landscape',
      headboardOnWall: 'north',
      windowWall: 'west',
      hasStudyDesk: false,
      cameraPosition: [2.45, 2.05, 3.25],
    },
    isSoftwareGl
  );
}

export function buildBedroom23D(isSoftwareGl: boolean): BuiltRoom3D {
  return buildBedroomVariant3D(
    {
      roomId: 'sim-04-bedroom-2',
      dimensions: { lengthCm: 420, widthCm: 330, areaSqM: 13.86, clearHeightCm: 280, isProvisionalHeight: true },
      accentHex: '#5F7151',
      throwHex: '#586A4A',
      artVariant: 'olive',
      headboardOnWall: 'south',
      windowWall: 'east',
      hasStudyDesk: true,
      cameraPosition: [-2.35, 2.05, -3.15],
    },
    isSoftwareGl
  );
}

export function buildBedroom33D(isSoftwareGl: boolean): BuiltRoom3D {
  return buildBedroomVariant3D(
    {
      roomId: 'sim-05-bedroom-3',
      dimensions: { lengthCm: 360, widthCm: 330, areaSqM: 11.88, clearHeightCm: 280, isProvisionalHeight: true },
      accentHex: '#B67874',
      throwHex: '#A86E6B',
      artVariant: 'rose',
      headboardOnWall: 'north',
      windowWall: 'west',
      hasStudyDesk: false,
      cameraPosition: [2.15, 2.0, 2.95],
    },
    isSoftwareGl
  );
}
