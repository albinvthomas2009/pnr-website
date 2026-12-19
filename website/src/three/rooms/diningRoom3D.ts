import * as THREE from 'three';
import { createLuminaMaterials } from '../luminaMaterials';
import {
  addArchitecturalWindow,
  addCasedArchwayWall,
  addSculptedPlant,
  addWallRunWithSkirting,
  buildStandardCoveCeiling,
  createAbstractArtTexture,
  createRoomBoxMesh,
  createRoomCutawayEntry,
  createRoomLightingController,
  createStoneBumpTexture,
  shouldShowWallForCamera,
} from './roomArchitectureUtils';
import type { BuiltRoom3D, CutawayWallEntry, Room3DDimensions } from './types';

export const DINING_ROOM_3D_DIMENSIONS: Room3DDimensions = {
  lengthCm: 555,
  widthCm: 330,
  areaSqM: 18.32,
  clearHeightCm: 280,
  isProvisionalHeight: true,
};

export function buildDiningRoom3D(isSoftwareGl: boolean): BuiltRoom3D {
  const maxAniso = isSoftwareGl ? 1 : 8;
  const mats = createLuminaMaterials(maxAniso);

  const lengthM = DINING_ROOM_3D_DIMENSIONS.lengthCm / 100; // 5.55 m
  const widthM = DINING_ROOM_3D_DIMENSIONS.widthCm / 100; // 3.30 m
  const heightM = DINING_ROOM_3D_DIMENSIONS.clearHeightCm / 100; // 2.80 m
  const wallT = 0.14;
  const halfX = lengthM / 2; // 2.775
  const halfZ = widthM / 2; // 1.65

  const stoneBump = createStoneBumpTexture(5, 3);
  mats.stoneFloor.color.set('#EAE3D5');
  mats.stoneFloor.bumpMap = stoneBump;
  mats.stoneFloor.bumpScale = 0.012;
  mats.stoneFloor.roughness = 0.32;
  mats.stoneFloor.needsUpdate = true;

  const artTex = createAbstractArtTexture('ochre');
  artTex.anisotropy = maxAniso;

  const extraMaterials: THREE.Material[] = [];
  const track = <T extends THREE.Material>(m: T): T => {
    extraMaterials.push(m);
    return m;
  };

  const wallMat = track(new THREE.MeshStandardMaterial({ color: '#F4EFE6', roughness: 0.86 }));
  const skirtingMat = track(new THREE.MeshStandardMaterial({ color: '#D4CAB9', roughness: 0.65 }));
  const chairFabricMat = track(new THREE.MeshStandardMaterial({ color: '#DED4C4', roughness: 0.9 }));
  const rugMat = track(new THREE.MeshStandardMaterial({ color: '#DED6C8', roughness: 0.94 }));
  const rugBorderMat = track(new THREE.MeshStandardMaterial({ color: '#BFB39F', roughness: 0.94 }));
  const drapeMat = track(new THREE.MeshStandardMaterial({ color: '#8E7D6A', roughness: 0.92 }));
  const sheerMat = track(
    new THREE.MeshStandardMaterial({ color: '#F6F2EA', roughness: 0.92, transparent: true, opacity: 0.8 })
  );
  const daylightBackdropMat = track(new THREE.MeshBasicMaterial({ color: '#EEF5FB' }));
  const artMat = track(new THREE.MeshStandardMaterial({ map: artTex, roughness: 0.72 }));
  const coveGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: '#FFF7E4',
      emissive: new THREE.Color('#FFD194'),
      emissiveIntensity: 1.5,
      roughness: 0.4,
    })
  );
  const ceramicMat = track(new THREE.MeshStandardMaterial({ color: '#F0ECE2', roughness: 0.45 }));
  const soilMat = track(new THREE.MeshStandardMaterial({ color: '#46372C', roughness: 0.95 }));
  const foliageDarkMat = track(new THREE.MeshStandardMaterial({ color: '#3B603E', roughness: 0.78 }));

  const root = new THREE.Group();
  root.name = 'dining-room-3d-root';

  // Floor slab + cream marble tile flooring
  createRoomBoxMesh(root, lengthM + wallT * 2 + 0.6, 0.14, widthM + wallT * 2 + 0.6, 0, -0.085, 0, mats.slabBase, false, true);
  createRoomBoxMesh(root, lengthM + 0.56, 0.02, widthM + 0.56, 0, -0.01, 0, mats.stoneFloor, false, true);

  // Woven dining area rug centered under table
  createRoomBoxMesh(root, 3.05, 0.01, 2.08, -0.1, 0.005, 0.05, rugBorderMat, false, true);
  createRoomBoxMesh(root, 2.94, 0.014, 1.97, -0.1, 0.009, 0.05, rugMat, false, true);

  const cutawayWalls: CutawayWallEntry[] = [];

  // WEST WALL: Sliding balcony glass door to Balcony 1
  const westGroup = new THREE.Group();
  westGroup.position.set(-halfX - wallT / 2, 0, 0);
  westGroup.rotation.y = Math.PI / 2;
  {
    const winW = 2.24;
    const sillM = 0.08;
    const topM = 2.34;
    const pierW = (widthM - winW) / 2;
    const p1 = new THREE.Group();
    p1.position.set(-halfZ + pierW / 2, 0, 0);
    addWallRunWithSkirting(p1, pierW, heightM, wallT, skirtingMat, wallMat, mats.wallCutCap);
    westGroup.add(p1);
    const p2 = new THREE.Group();
    p2.position.set(halfZ - pierW / 2, 0, 0);
    addWallRunWithSkirting(p2, pierW, heightM, wallT, skirtingMat, wallMat, mats.wallCutCap);
    westGroup.add(p2);

    const sill = new THREE.Group();
    addWallRunWithSkirting(sill, winW, sillM, wallT, skirtingMat, wallMat, mats.wallCutCap, 0.06);
    westGroup.add(sill);
    createRoomBoxMesh(westGroup, winW, heightM - topM, wallT, 0, topM + (heightM - topM) / 2, 0, wallMat);
    createRoomBoxMesh(westGroup, winW, 0.024, wallT + 0.008, 0, heightM + 0.012, 0, mats.wallCutCap, false);

    addArchitecturalWindow(
      westGroup,
      winW,
      sillM,
      topM,
      wallT,
      0,
      mats.charcoalFrame,
      mats.glassPane,
      drapeMat,
      sheerMat,
      daylightBackdropMat,
      { isSlidingDoor: true }
    );
  }
  root.add(westGroup);
  cutawayWalls.push(createRoomCutawayEntry('west', westGroup, halfX, halfZ, heightM));

  // NORTH WALL: Cased archway to Bedroom 1 (west-center) + long oak sideboard & large art wall
  const northGroup = new THREE.Group();
  northGroup.position.set(0, 0, -halfZ - wallT / 2);
  addCasedArchwayWall(
    northGroup,
    lengthM,
    heightM,
    wallT,
    -1.95,
    -0.85,
    2.24,
    wallMat,
    skirtingMat,
    mats.wallCutCap,
    mats.oakWood
  );
  // Warm oak wall panelling & large abstract ochre canvas artwork on East-North span (x = +0.58)
  {
    const artX = 0.68;
    const zFace = wallT / 2;
    createRoomBoxMesh(northGroup, 2.25, 2.55, 0.018, artX, 1.38, zFace + 0.009, mats.oakWood, false, true);
    createRoomBoxMesh(northGroup, 1.48, 1.02, 0.032, artX, 1.72, zFace + 0.026, mats.darkWalnut);
    createRoomBoxMesh(northGroup, 1.38, 0.92, 0.012, artX, 1.72, zFace + 0.044, artMat, false);
  }
  root.add(northGroup);
  cutawayWalls.push(createRoomCutawayEntry('north', northGroup, halfX, halfZ, heightM));

  // SOUTH WALL: Wide cased archway opening into Living Room (center-east)
  const southGroup = new THREE.Group();
  southGroup.position.set(0, 0, halfZ + wallT / 2);
  southGroup.rotation.y = Math.PI;
  addCasedArchwayWall(
    southGroup,
    lengthM,
    heightM,
    wallT,
    -1.85,
    0.25,
    2.32,
    wallMat,
    skirtingMat,
    mats.wallCutCap,
    mats.oakWood
  );
  root.add(southGroup);
  cutawayWalls.push(createRoomCutawayEntry('south', southGroup, halfX, halfZ, heightM));

  // EAST WALL: Kitchen cased archway
  const eastGroup = new THREE.Group();
  eastGroup.position.set(halfX + wallT / 2, 0, 0);
  eastGroup.rotation.y = -Math.PI / 2;
  addCasedArchwayWall(
    eastGroup,
    widthM,
    heightM,
    wallT,
    -0.92,
    0.18,
    2.24,
    wallMat,
    skirtingMat,
    mats.wallCutCap,
    mats.oakWood
  );
  root.add(eastGroup);
  cutawayWalls.push(createRoomCutawayEntry('east', eastGroup, halfX, halfZ, heightM));

  // CEILING + Oval Sculptural Brass Chandelier over Dining Table
  const ceilingGroup = buildStandardCoveCeiling(lengthM, widthM, heightM, wallT, wallMat, coveGlowMat, mats.charcoalFrame);
  {
    const chand = new THREE.Group();
    chand.position.set(-0.1, heightM, 0.05);
    const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.03, 18), mats.brassGold);
    canopy.position.y = -0.015;
    chand.add(canopy);

    // Oval chandelier rings (scaled Torus)
    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.018, 12, 42), mats.brassGold);
    outerRing.rotation.x = Math.PI / 2;
    outerRing.scale.set(1.45, 0.72, 1);
    outerRing.position.y = -0.44;
    chand.add(outerRing);

    const ledRing = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.012, 10, 42), coveGlowMat);
    ledRing.rotation.x = Math.PI / 2;
    ledRing.scale.set(1.45, 0.72, 1);
    ledRing.position.y = -0.454;
    chand.add(ledRing);

    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2 + Math.PI / 4;
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.44, 6), mats.brassGold);
      rod.position.set(Math.cos(ang) * 0.56, -0.22, Math.sin(ang) * 0.28);
      chand.add(rod);
    }
    ceilingGroup.add(chand);
  }
  root.add(ceilingGroup);

  // FURNITURE
  const furniture = new THREE.Group();

  // 1. 6-Seat Veined Marble Dining Table & Sculptural Oak Pedestals (matching 02_dining_room.jpg)
  {
    const tableGroup = new THREE.Group();
    tableGroup.position.set(-0.1, 0, 0.05);

    // Rounded marble tabletop slab + chamfered sub-apron
    createRoomBoxMesh(tableGroup, 2.04, 0.048, 1.04, 0, 0.75, 0, mats.marbleTop);
    createRoomBoxMesh(tableGroup, 1.92, 0.032, 0.94, 0, 0.712, 0, mats.brassGold);

    // Twin fluted wood drum pedestals
    for (const px of [-0.56, 0.56]) {
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.7, 22), mats.oakWood);
      ped.position.set(px, 0.35, 0);
      ped.castShadow = true;
      ped.receiveShadow = true;
      tableGroup.add(ped);
    }

    // Centerpiece ceramic vase & marble bowl
    const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 0.22, 16), ceramicMat);
    vase.position.set(-0.14, 0.88, 0);
    vase.castShadow = true;
    tableGroup.add(vase);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.075, 0.07, 16), mats.darkWalnut);
    bowl.position.set(0.16, 0.81, 0.03);
    tableGroup.add(bowl);

    // 6 Upholstered Dining Chairs (3 North + 3 South)
    const addChair = (cx: number, cz: number, rotY: number) => {
      const chair = new THREE.Group();
      chair.position.set(cx, 0, cz);
      chair.rotation.y = rotY;
      // 4 tapered walnut legs
      for (const [lx, lz] of [
        [-0.19, -0.19],
        [0.19, -0.19],
        [-0.19, 0.19],
        [0.19, 0.19],
      ]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.012, 0.44, 8), mats.darkWalnut);
        leg.position.set(lx, 0.22, lz);
        leg.castShadow = true;
        chair.add(leg);
      }
      // Seat cushion
      createRoomBoxMesh(chair, 0.44, 0.075, 0.44, 0, 0.46, 0, chairFabricMat);
      // Curved-feel upholstered backrest + side wraps
      createRoomBoxMesh(chair, 0.44, 0.36, 0.075, 0, 0.67, -0.19, chairFabricMat);
      createRoomBoxMesh(chair, 0.06, 0.22, 0.28, -0.2, 0.6, -0.06, chairFabricMat);
      createRoomBoxMesh(chair, 0.06, 0.22, 0.28, 0.2, 0.6, -0.06, chairFabricMat);
      tableGroup.add(chair);
    };

    for (const xOff of [-0.62, 0, 0.62]) {
      addChair(xOff, -0.66, 0);
      addChair(xOff, 0.66, Math.PI);
    }

    furniture.add(tableGroup);
  }

  // 2. Long Warm Oak Credenza / Sideboard along North Wall (x = +0.68, z = -1.36)
  {
    const sb = new THREE.Group();
    sb.position.set(0.68, 0, -1.36);
    createRoomBoxMesh(sb, 1.92, 0.54, 0.42, 0, 0.44, 0, mats.oakWood);
    createRoomBoxMesh(sb, 1.94, 0.03, 0.44, 0, 0.725, 0, mats.marbleTop);
    // 4 recessed door panels & brass pulls
    for (let i = 0; i < 4; i++) {
      const dx = -0.69 + i * 0.46;
      createRoomBoxMesh(sb, 0.42, 0.46, 0.018, dx, 0.44, 0.215, mats.oakWood, false);
      createRoomBoxMesh(sb, 0.025, 0.14, 0.02, dx + 0.14, 0.5, 0.23, mats.brassGold, false);
    }
    // Steel legs
    for (const [lx, lz] of [
      [-0.86, -0.15],
      [0.86, -0.15],
      [-0.86, 0.15],
      [0.86, 0.15],
    ]) {
      createRoomBoxMesh(sb, 0.035, 0.17, 0.035, lx, 0.085, lz, mats.charcoalFrame);
    }
    // Ceramic table vases on sideboard
    const sv1 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, 0.24, 14), ceramicMat);
    sv1.position.set(-0.52, 0.86, 0);
    sb.add(sv1);
    const sv2 = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.055, 0.17, 14), mats.terracottaPot);
    sv2.position.set(-0.39, 0.82, 0.05);
    sb.add(sv2);

    furniture.add(sb);
  }

  // 3. Sculpted Indoor Plants framing balcony & archway corners
  addSculptedPlant(furniture, -2.35, 0, -1.25, 1.12, ceramicMat, soilMat, mats.darkWalnut, mats.foliageGreen, foliageDarkMat);
  addSculptedPlant(furniture, 2.28, 0, 1.24, 0.96, ceramicMat, soilMat, mats.darkWalnut, mats.foliageGreen, foliageDarkMat);

  root.add(furniture);

  // Lighting
  const mainChandelierLight = new THREE.PointLight('#FFD7A3', 1.55, 9.5, 1.35);
  mainChandelierLight.position.set(-0.1, 2.25, 0.05);
  root.add(mainChandelierLight);

  const sideboardFillLight = new THREE.PointLight('#FFC98E', 0.6, 5.5, 1.5);
  sideboardFillLight.position.set(0.68, 2.15, -1.05);
  root.add(sideboardFillLight);

  const applyLighting = createRoomLightingController({
    pointLights: [
      { light: mainChandelierLight, baseIntensity: 1.55 },
      { light: sideboardFillLight, baseIntensity: 0.6 },
    ],
    emissiveMaterials: [{ mat: coveGlowMat, baseIntensity: 1.5 }],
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
    stoneBump.dispose();
    mats.dispose();
  }

  return {
    roomId: 'sim-02-dining',
    dimensions: DINING_ROOM_3D_DIMENSIONS,
    root,
    ceilingGroup,
    cutawayWalls,
    cameraDefaults: {
      position: [2.85, 2.15, 3.85],
      target: [-0.15, 0.95, -0.05],
      fov: 48,
      minDistance: 0.9,
      maxDistance: 8.5,
    },
    setCeilingVisible,
    updateCameraCutaway,
    applyLighting,
    dispose,
  };
}
