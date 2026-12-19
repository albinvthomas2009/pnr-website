import * as THREE from 'three';
import { createLuminaMaterials } from '../luminaMaterials';
import {
  addArchitecturalWindow,
  addFramedDoor,
  addSculptedPlant,
  addWallRunWithSkirting,
  buildStandardCoveCeiling,
  createRoomBoxMesh,
  createRoomCutawayEntry,
  createRoomLightingController,
  createStoneBumpTexture,
  shouldShowWallForCamera,
} from './roomArchitectureUtils';
import type { BuiltRoom3D, CutawayWallEntry, Room3DDimensions } from './types';

function buildBathroomVariant3D(
  roomId: 'sim-08-toilet-1' | 'sim-09-toilet-2' | 'sim-10-toilet-3',
  dimensions: Room3DDimensions,
  isSoftwareGl: boolean
): BuiltRoom3D {
  const maxAniso = isSoftwareGl ? 1 : 8;
  const mats = createLuminaMaterials(maxAniso);

  const lengthM = dimensions.lengthCm / 100;
  const widthM = dimensions.widthCm / 100;
  const heightM = dimensions.clearHeightCm / 100;
  const wallT = 0.13;
  const halfX = lengthM / 2;
  const halfZ = widthM / 2;

  const stoneBump = createStoneBumpTexture(3, 2);
  mats.bathTile.color.set('#E0D7C7');
  mats.bathTile.bumpMap = stoneBump;
  mats.bathTile.bumpScale = 0.012;
  mats.bathTile.roughness = 0.28;
  mats.bathTile.needsUpdate = true;

  const extraMaterials: THREE.Material[] = [];
  const track = <T extends THREE.Material>(m: T): T => {
    extraMaterials.push(m);
    return m;
  };

  const travertineWallMat = track(
    new THREE.MeshStandardMaterial({
      color: '#DDD3C2',
      bumpMap: stoneBump,
      bumpScale: 0.01,
      roughness: 0.34,
    })
  );
  const ceramicWhiteMat = track(new THREE.MeshStandardMaterial({ color: '#F9F9F7', roughness: 0.18, metalness: 0.04 }));
  const matteBlackMat = track(new THREE.MeshStandardMaterial({ color: '#222120', roughness: 0.38, metalness: 0.55 }));
  const mirrorMat = track(new THREE.MeshStandardMaterial({ color: '#DAE4EC', roughness: 0.08, metalness: 0.88 }));
  const showerGlassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: '#C7DFE8',
      transparent: true,
      opacity: 0.32,
      roughness: 0.08,
      side: THREE.DoubleSide,
    })
  );
  const daylightBackdropMat = track(new THREE.MeshBasicMaterial({ color: '#EEF5FB' }));
  const coveGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: '#FFF7E4',
      emissive: new THREE.Color('#FFD298'),
      emissiveIntensity: 1.5,
      roughness: 0.4,
    })
  );
  const soilMat = track(new THREE.MeshStandardMaterial({ color: '#46372C', roughness: 0.95 }));
  const foliageDarkMat = track(new THREE.MeshStandardMaterial({ color: '#3C613F', roughness: 0.78 }));

  const root = new THREE.Group();
  root.name = `${roomId}-root`;

  createRoomBoxMesh(root, lengthM + wallT * 2 + 0.4, 0.14, widthM + wallT * 2 + 0.4, 0, -0.085, 0, mats.slabBase, false, true);
  createRoomBoxMesh(root, lengthM + 0.36, 0.02, widthM + 0.36, 0, -0.01, 0, mats.bathTile, false, true);

  const cutawayWalls: CutawayWallEntry[] = [];

  // NORTH WALL: High frosted ventilator window in shower zone
  const northGroup = new THREE.Group();
  northGroup.position.set(0, 0, -halfZ - wallT / 2);
  {
    const winW = Math.min(0.85, lengthM * 0.44);
    const sillM = 1.48;
    const topM = 2.22;
    const winCx = halfX - winW / 2 - 0.18;
    const leftW = winCx - winW / 2 + halfX;
    const rightW = halfX - (winCx + winW / 2);
    const lp = new THREE.Group();
    lp.position.set(-halfX + leftW / 2, 0, 0);
    addWallRunWithSkirting(lp, leftW, heightM, wallT, travertineWallMat, travertineWallMat, mats.wallCutCap, 0);
    northGroup.add(lp);
    const rp = new THREE.Group();
    rp.position.set(halfX - rightW / 2, 0, 0);
    addWallRunWithSkirting(rp, rightW, heightM, wallT, travertineWallMat, travertineWallMat, mats.wallCutCap, 0);
    northGroup.add(rp);
    const sill = new THREE.Group();
    sill.position.set(winCx, 0, 0);
    addWallRunWithSkirting(sill, winW, sillM, wallT, travertineWallMat, travertineWallMat, mats.wallCutCap, 0);
    northGroup.add(sill);
    createRoomBoxMesh(northGroup, winW, heightM - topM, wallT, winCx, topM + (heightM - topM) / 2, 0, travertineWallMat);
    addArchitecturalWindow(northGroup, winW, sillM, topM, wallT, winCx, matteBlackMat, showerGlassMat, null, null, daylightBackdropMat, {
      isFrostedVent: true,
    });
  }
  root.add(northGroup);
  cutawayWalls.push(createRoomCutawayEntry('north', northGroup, halfX, halfZ, heightM));

  // SOUTH WALL: Bathroom Entry Door
  const southGroup = new THREE.Group();
  southGroup.position.set(0, 0, halfZ + wallT / 2);
  southGroup.rotation.y = Math.PI;
  {
    const doorW = 0.72;
    const doorCx = 0;
    const sideW = (lengthM - doorW) / 2;
    const lp = new THREE.Group();
    lp.position.set(-halfX + sideW / 2, 0, 0);
    addWallRunWithSkirting(lp, sideW, heightM, wallT, travertineWallMat, travertineWallMat, mats.wallCutCap, 0);
    southGroup.add(lp);
    const rp = new THREE.Group();
    rp.position.set(halfX - sideW / 2, 0, 0);
    addWallRunWithSkirting(rp, sideW, heightM, wallT, travertineWallMat, travertineWallMat, mats.wallCutCap, 0);
    southGroup.add(rp);
    createRoomBoxMesh(southGroup, doorW, heightM - 2.1, wallT, doorCx, 2.1 + (heightM - 2.1) / 2, 0, travertineWallMat);
    addFramedDoor(southGroup, doorW, 2.1, wallT, doorCx, mats.darkWalnut, mats.oakWood, matteBlackMat, 0.35);
  }
  root.add(southGroup);
  cutawayWalls.push(createRoomCutawayEntry('south', southGroup, halfX, halfZ, heightM));

  // WEST & EAST WALLS
  const westGroup = new THREE.Group();
  westGroup.position.set(-halfX - wallT / 2, 0, 0);
  westGroup.rotation.y = Math.PI / 2;
  addWallRunWithSkirting(westGroup, widthM, heightM, wallT, travertineWallMat, travertineWallMat, mats.wallCutCap, 0);
  root.add(westGroup);
  cutawayWalls.push(createRoomCutawayEntry('west', westGroup, halfX, halfZ, heightM));

  const eastGroup = new THREE.Group();
  eastGroup.position.set(halfX + wallT / 2, 0, 0);
  eastGroup.rotation.y = -Math.PI / 2;
  addWallRunWithSkirting(eastGroup, widthM, heightM, wallT, travertineWallMat, travertineWallMat, mats.wallCutCap, 0);
  root.add(eastGroup);
  cutawayWalls.push(createRoomCutawayEntry('east', eastGroup, halfX, halfZ, heightM));

  const ceilingGroup = buildStandardCoveCeiling(lengthM, widthM, heightM, wallT, travertineWallMat, coveGlowMat, matteBlackMat);
  root.add(ceilingGroup);

  // SANITARY FIXTURES (matching 08_toilet_1..10_toilet_3.jpg: Walnut Vanity + Vessel Sink + Backlit Mirror + Black-Framed Shower + WC)
  const fixtures = new THREE.Group();

  // 1. Floating Walnut Vanity + Rectangular Vessel Basin + Backlit Mirror on West-North span
  const vx = -halfX + 0.28;
  const vz = -halfZ + 0.56;
  const vanity = new THREE.Group();
  vanity.position.set(vx, 0, vz);
  createRoomBoxMesh(vanity, 0.46, 0.34, 0.88, 0, 0.64, 0, mats.darkWalnut);
  createRoomBoxMesh(vanity, 0.48, 0.03, 0.9, 0, 0.825, 0, mats.marbleTop);
  // White vessel basin + black deck mixer
  createRoomBoxMesh(vanity, 0.34, 0.13, 0.48, 0.02, 0.905, 0, ceramicWhiteMat);
  createRoomBoxMesh(vanity, 0.28, 0.04, 0.4, 0.02, 0.955, 0, travertineWallMat);
  const mixer = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.18, 10), matteBlackMat);
  mixer.position.set(-0.14, 0.93, 0.14);
  vanity.add(mixer);
  // Vertical backlit mirror
  createRoomBoxMesh(vanity, 0.024, 1.05, 0.72, -0.24, 1.56, 0, coveGlowMat, false);
  createRoomBoxMesh(vanity, 0.02, 0.96, 0.64, -0.225, 1.56, 0, mirrorMat, false);
  addSculptedPlant(vanity, 0.02, 0.84, -0.34, 0.22, ceramicWhiteMat, soilMat, mats.darkWalnut, mats.foliageGreen, foliageDarkMat);
  fixtures.add(vanity);

  // 2. Wall-Hung Ceramic WC + Concealed Dual-Flush Plate
  const wcx = -halfX + 0.34;
  const wcz = halfZ - 0.42;
  const wc = new THREE.Group();
  wc.position.set(wcx, 0, wcz);
  createRoomBoxMesh(wc, 0.14, 1.05, 0.64, -0.26, 0.525, 0, travertineWallMat);
  createRoomBoxMesh(wc, 0.16, 0.11, 0.02, -0.18, 0.92, 0, matteBlackMat, false);
  const bowlBody = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.13, 0.34, 18), ceramicWhiteMat);
  bowlBody.position.set(0.06, 0.34, 0);
  bowlBody.scale.set(1.25, 1, 0.92);
  bowlBody.castShadow = true;
  wc.add(bowlBody);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.035, 18), ceramicWhiteMat);
  lid.position.set(0.06, 0.52, 0);
  lid.scale.set(1.24, 1, 0.9);
  wc.add(lid);
  fixtures.add(wc);

  // 3. Walk-in Rain Shower Enclosure with Matte-Black Trim at East End
  const showerDepthX = Math.min(0.95, lengthM * 0.46);
  const shx = halfX - showerDepthX / 2;
  const shower = new THREE.Group();
  shower.position.set(shx, 0, 0);
  // Subtle recessed shower curb & glass partition screen
  createRoomBoxMesh(shower, 0.04, 0.04, widthM - 0.1, -showerDepthX / 2 + 0.04, 0.02, 0, mats.marbleTop);
  createRoomBoxMesh(shower, 0.02, 2.08, widthM * 0.62, -showerDepthX / 2 + 0.04, 1.06, -widthM * 0.16, showerGlassMat, false);
  // Matte-black shower frame verticals & header rail
  createRoomBoxMesh(shower, 0.035, 2.1, 0.035, -showerDepthX / 2 + 0.04, 1.07, -halfZ + 0.04, matteBlackMat);
  createRoomBoxMesh(shower, 0.035, 2.1, 0.035, -showerDepthX / 2 + 0.04, 1.07, widthM * 0.14, matteBlackMat);
  createRoomBoxMesh(shower, 0.035, 0.035, widthM * 0.62, -showerDepthX / 2 + 0.04, 2.11, -widthM * 0.16, matteBlackMat);
  // Overhead Rain Shower Head & Arm on East Wall
  createRoomBoxMesh(shower, 0.3, 0.025, 0.025, showerDepthX / 2 - 0.18, 2.14, -0.1, matteBlackMat);
  createRoomBoxMesh(shower, 0.22, 0.022, 0.22, showerDepthX / 2 - 0.31, 2.11, -0.1, matteBlackMat);
  createRoomBoxMesh(shower, 0.04, 0.26, 0.14, showerDepthX / 2 - 0.03, 1.05, -0.1, matteBlackMat);
  fixtures.add(shower);

  root.add(fixtures);

  const mainLight = new THREE.PointLight('#FFF0D8', 1.35, 6.0, 1.4);
  mainLight.position.set(0, 2.25, 0);
  root.add(mainLight);

  const applyLighting = createRoomLightingController({
    pointLights: [{ light: mainLight, baseIntensity: 1.35 }],
    emissiveMaterials: [{ mat: coveGlowMat, baseIntensity: 1.5 }],
    daylightBackdropMat,
  });

  return {
    roomId,
    dimensions,
    root,
    ceilingGroup,
    cutawayWalls,
    cameraDefaults: {
      position: [0.35, 2.15, 2.65],
      target: [0, 0.85, -0.1],
      fov: 48,
      minDistance: 0.75,
      maxDistance: 6.2,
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

export function buildToilet13D(isSoftwareGl: boolean): BuiltRoom3D {
  return buildBathroomVariant3D(
    'sim-08-toilet-1',
    { lengthCm: 250, widthCm: 150, areaSqM: 3.75, clearHeightCm: 280, isProvisionalHeight: true },
    isSoftwareGl
  );
}

export function buildToilet23D(isSoftwareGl: boolean): BuiltRoom3D {
  return buildBathroomVariant3D(
    'sim-09-toilet-2',
    { lengthCm: 240, widthCm: 150, areaSqM: 3.6, clearHeightCm: 280, isProvisionalHeight: true },
    isSoftwareGl
  );
}

export function buildToilet33D(isSoftwareGl: boolean): BuiltRoom3D {
  return buildBathroomVariant3D(
    'sim-10-toilet-3',
    { lengthCm: 150, widthCm: 205, areaSqM: 3.08, clearHeightCm: 280, isProvisionalHeight: true },
    isSoftwareGl
  );
}
