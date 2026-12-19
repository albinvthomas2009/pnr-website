import * as THREE from 'three';
import type { Point2D, RoomSpaceSpec } from './floorPlans/typeA1Plan';
import type { DollhouseMaterialPalette } from './proceduralMaterials';
export {
  loadLivingRoomGlbFurniture,
  mountLoadedFurnitureAsset,
  type LoadLivingRoomFurnitureOptions,
  type LoadLivingRoomFurnitureResult,
  type LoadedFurnitureMountInfo,
} from './loadLivingRoomFurniture';
export { LIVING_ROOM_FURNITURE_MANIFEST } from './furnitureManifest';

const CM_TO_M = 0.01;

export interface FurnishingBuildContext {
  centerCm: Point2D;
  yFloorM: number;
  clearHeightM: number;
  mats: DollhouseMaterialPalette;
  shadowOpts: { cast: boolean; receive: boolean };
  geometries: THREE.BufferGeometry[];
}

function planToWorld(xCm: number, yCm: number, centerCm: Point2D): [number, number] {
  return [(xCm - centerCm.x) * CM_TO_M, (yCm - centerCm.y) * CM_TO_M];
}

function addBox(
  parent: THREE.Object3D,
  name: string,
  w: number,
  h: number,
  d: number,
  x: number,
  yBottom: number,
  z: number,
  mat: THREE.Material,
  ctx: FurnishingBuildContext
): THREE.Mesh {
  const geo = new THREE.BoxGeometry(w, h, d);
  ctx.geometries.push(geo);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = name;
  mesh.position.set(x, yBottom + h / 2, z);
  mesh.castShadow = ctx.shadowOpts.cast;
  mesh.receiveShadow = ctx.shadowOpts.receive;
  parent.add(mesh);
  return mesh;
}

function addCylinder(
  parent: THREE.Object3D,
  name: string,
  rTop: number,
  rBot: number,
  h: number,
  radialSegments: number,
  x: number,
  yBottom: number,
  z: number,
  mat: THREE.Material,
  ctx: FurnishingBuildContext
): THREE.Mesh {
  const geo = new THREE.CylinderGeometry(rTop, rBot, h, radialSegments);
  ctx.geometries.push(geo);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = name;
  mesh.position.set(x, yBottom + h / 2, z);
  mesh.castShadow = ctx.shadowOpts.cast;
  mesh.receiveShadow = ctx.shadowOpts.receive;
  parent.add(mesh);
  return mesh;
}

function buildPottedPlant(
  name: string,
  x: number,
  yBottom: number,
  z: number,
  scale: number,
  ceramicPot: boolean,
  ctx: FurnishingBuildContext
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(x, yBottom, z);

  const potH = 0.28 * scale;
  const potR = 0.14 * scale;
  addCylinder(
    g,
    `${name}_pot`,
    potR,
    potR * 0.78,
    potH,
    12,
    0,
    0,
    0,
    ceramicPot ? ctx.mats.planterCreamCeramic : ctx.mats.planterTerracotta,
    ctx
  );

  const frondOffsets: Array<[number, number, number, number, boolean]> = [
    [0, potH + 0.18 * scale, 0, 0.22 * scale, false],
    [-0.08 * scale, potH + 0.12 * scale, 0.06 * scale, 0.16 * scale, true],
    [0.08 * scale, potH + 0.14 * scale, -0.05 * scale, 0.15 * scale, false],
    [0.03 * scale, potH + 0.24 * scale, 0.07 * scale, 0.14 * scale, true],
  ];
  frondOffsets.forEach(([fx, fy, fz, rad, deep], idx) => {
    const geo = new THREE.IcosahedronGeometry(rad, 1);
    ctx.geometries.push(geo);
    const leaf = new THREE.Mesh(geo, deep ? ctx.mats.foliageDeep : ctx.mats.foliageGreen);
    leaf.name = `${name}_foliage_${idx + 1}`;
    leaf.position.set(fx, fy, fz);
    leaf.scale.set(1.0, 1.25, 1.0);
    leaf.castShadow = ctx.shadowOpts.cast;
    g.add(leaf);
  });

  return g;
}

function buildFramedArt(
  name: string,
  w: number,
  h: number,
  sageTone: boolean,
  ctx: FurnishingBuildContext
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;
  addBox(g, `${name}_frame`, w, h, 0.025, 0, -h / 2, 0, ctx.mats.artFrameDark, ctx);
  addBox(
    g,
    `${name}_canvas`,
    w - 0.06,
    h - 0.06,
    0.012,
    0,
    -(h - 0.06) / 2,
    0.012,
    sageTone ? ctx.mats.artCanvasSage : ctx.mats.artCanvasWarm,
    ctx
  );
  return g;
}

function buildTableLamp(name: string, x: number, yBottom: number, z: number, ctx: FurnishingBuildContext): THREE.Group {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(x, yBottom, z);
  addCylinder(g, `${name}_base`, 0.065, 0.08, 0.18, 10, 0, 0, 0, ctx.mats.planterCreamCeramic, ctx);
  addCylinder(g, `${name}_stem`, 0.012, 0.012, 0.08, 8, 0, 0.18, 0, ctx.mats.brassHardware, ctx);
  addCylinder(g, `${name}_shade`, 0.11, 0.145, 0.18, 12, 0, 0.24, 0, ctx.mats.lampShadeWarm, ctx);
  return g;
}

function buildWardrobe(
  name: string,
  w: number,
  h: number,
  d: number,
  doors: number,
  ctx: FurnishingBuildContext
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;
  addBox(g, `${name}_plinth`, w - 0.02, 0.06, d - 0.03, 0, 0, 0, ctx.mats.aluminumFrame, ctx);
  addBox(g, `${name}_carcass`, w, h - 0.06, d, 0, 0.06, 0, ctx.mats.walnutFurniture, ctx);
  const doorW = (w - 0.04) / doors;
  for (let i = 0; i < doors; i++) {
    const dx = -w / 2 + 0.02 + doorW * (i + 0.5);
    addBox(g, `${name}_panel_${i + 1}`, doorW - 0.015, h - 0.12, 0.02, dx, 0.08, d / 2 + 0.005, ctx.mats.oakFurniture, ctx);
    addBox(g, `${name}_pull_${i + 1}`, 0.015, 0.34, 0.02, dx + doorW * 0.35, 0.92, d / 2 + 0.018, ctx.mats.brassHardware, ctx);
  }
  return g;
}

function buildBedAssembly(
  name: string,
  bedWidth: number,
  bedLength: number,
  headboardMat: THREE.Material,
  runnerMat: THREE.Material,
  artSage: boolean,
  ctx: FurnishingBuildContext
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  // Woven area rug under bed
  addBox(
    g,
    `${name}_rug`,
    bedWidth + 0.95,
    0.01,
    bedLength + 0.38,
    0,
    0,
    0.16,
    ctx.mats.rugWovenWarm,
    ctx
  );

  // Upholstered platform base
  addBox(
    g,
    `${name}_base`,
    bedWidth + 0.06,
    0.24,
    bedLength,
    0,
    0.01,
    0,
    ctx.mats.walnutFurniture,
    ctx
  );

  // Fluted headboard panel against -Z local back
  const hbZ = -bedLength / 2 + 0.05;
  addBox(
    g,
    `${name}_headboard`,
    bedWidth + 0.65,
    1.18,
    0.1,
    0,
    0.02,
    hbZ,
    headboardMat,
    ctx
  );

  // Mattress & crisp duvet
  addBox(
    g,
    `${name}_mattress`,
    bedWidth - 0.04,
    0.24,
    bedLength - 0.14,
    0,
    0.24,
    0.04,
    ctx.mats.fabricDuvetCrisp,
    ctx
  );

  // Accent bed runner throw
  addBox(
    g,
    `${name}_runner`,
    bedWidth + 0.02,
    0.03,
    0.62,
    0,
    0.465,
    bedLength * 0.24,
    runnerMat,
    ctx
  );

  // Pillows (2 white main pillows + 2 accent throw cushions)
  addBox(g, `${name}_pillow_l`, bedWidth * 0.38, 0.14, 0.38, -bedWidth * 0.24, 0.48, hbZ + 0.28, ctx.mats.fabricDuvetCrisp, ctx);
  addBox(g, `${name}_pillow_r`, bedWidth * 0.38, 0.14, 0.38, bedWidth * 0.24, 0.48, hbZ + 0.28, ctx.mats.fabricDuvetCrisp, ctx);
  addBox(g, `${name}_cushion_l`, bedWidth * 0.24, 0.15, 0.14, -bedWidth * 0.22, 0.5, hbZ + 0.44, runnerMat, ctx);
  addBox(g, `${name}_cushion_r`, bedWidth * 0.24, 0.15, 0.14, bedWidth * 0.22, 0.5, hbZ + 0.44, runnerMat, ctx);

  // Twin nightstands + glowing ceramic lamps
  const nsOffset = bedWidth / 2 + 0.28;
  [-1, 1].forEach((side, idx) => {
    const nx = side * nsOffset;
    const nz = hbZ + 0.18;
    addBox(g, `${name}_nightstand_${idx + 1}`, 0.44, 0.48, 0.38, nx, 0.01, nz, ctx.mats.walnutFurniture, ctx);
    g.add(buildTableLamp(`${name}_lamp_${idx + 1}`, nx, 0.49, nz, ctx));
  });

  // Twin framed artworks above headboard
  [-0.36, 0.36].forEach((ax, idx) => {
    const art = buildFramedArt(`${name}_art_${idx + 1}`, 0.58, 0.64, artSage, ctx);
    art.position.set(ax, 1.66, hbZ - 0.03);
    g.add(art);
  });

  return g;
}

function buildDiningChair(name: string, x: number, yBottom: number, z: number, rotY: number, ctx: FurnishingBuildContext): THREE.Group {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(x, yBottom, z);
  g.rotation.y = rotY;

  const legCoords: Array<[number, number]> = [
    [-0.18, -0.18],
    [0.18, -0.18],
    [-0.18, 0.18],
    [0.18, 0.18],
  ];
  legCoords.forEach(([lx, lz], i) => {
    addCylinder(g, `${name}_leg_${i + 1}`, 0.018, 0.012, 0.43, 8, lx, 0, lz, ctx.mats.walnutFurniture, ctx);
  });
  addBox(g, `${name}_seat`, 0.44, 0.07, 0.44, 0, 0.43, 0, ctx.mats.fabricCreamBoucle, ctx);
  addBox(g, `${name}_back`, 0.44, 0.4, 0.06, 0, 0.48, -0.19, ctx.mats.fabricCreamBoucle, ctx);
  return g;
}

function buildBathroomSuite(
  roomId: string,
  roomName: string,
  config: {
    showerBox: [number, number, number, number]; // minXCm, minYCm, maxXCm, maxYCm
    wcPosCm: [number, number, number]; // xCm, yCm, rotY
    vanityPosCm: [number, number, number, number]; // xCm, yCm, widthCm, rotY
  },
  ctx: FurnishingBuildContext
): THREE.Group {
  const g = new THREE.Group();
  g.name = `${roomId}_furnishings`;
  const y0 = ctx.yFloorM;

  // 1. Frameless black-trimmed shower enclosure
  const [sx1, sy1, sx2, sy2] = config.showerBox;
  const [wx1, wz1] = planToWorld(sx1, sy1, ctx.centerCm);
  const [wx2, wz2] = planToWorld(sx2, sy2, ctx.centerCm);
  const sw = Math.abs(wx2 - wx1);
  const sd = Math.abs(wz2 - wz1);
  const scx = (wx1 + wx2) / 2;
  const scz = (wz1 + wz2) / 2;
  const showerH = 2.05;

  // Stone shower curb threshold + glass partition screen + overhead matte-black head bar
  addBox(g, `${roomName}_shower_tray`, sw, 0.025, sd, scx, y0, scz, ctx.mats.bathWainscotTile, ctx);
  // Glass partition on the inner side facing vanity/WC
  const glassSideX = sw < sd ? wx1 : scx;
  const glassSideZ = sw < sd ? scz : wz1;
  if (sw < sd) {
    addBox(g, `${roomName}_shower_glass`, 0.014, showerH, sd, glassSideX, y0 + 0.02, glassSideZ, ctx.mats.showerGlass, ctx);
    addBox(g, `${roomName}_shower_frame`, 0.03, showerH, 0.03, glassSideX, y0 + 0.02, wz2 - 0.02, ctx.mats.aluminumFrame, ctx);
    addBox(g, `${roomName}_shower_top_rail`, 0.025, 0.025, sd, glassSideX, y0 + showerH + 0.01, glassSideZ, ctx.mats.aluminumFrame, ctx);
  } else {
    addBox(g, `${roomName}_shower_glass`, sw, showerH, 0.014, glassSideX, y0 + 0.02, glassSideZ, ctx.mats.showerGlass, ctx);
    addBox(g, `${roomName}_shower_top_rail`, sw, 0.025, 0.025, glassSideX, y0 + showerH + 0.01, glassSideZ, ctx.mats.aluminumFrame, ctx);
  }
  // Rain showerhead
  addCylinder(g, `${roomName}_rain_head`, 0.11, 0.11, 0.018, 12, scx, y0 + 2.0, scz, ctx.mats.chromeMetal, ctx);

  // 2. Ceramic WC + concealed cistern tank
  const [wcX, wcZ] = planToWorld(config.wcPosCm[0], config.wcPosCm[1], ctx.centerCm);
  const wcGroup = new THREE.Group();
  wcGroup.name = `${roomName}_wc`;
  wcGroup.position.set(wcX, y0, wcZ);
  wcGroup.rotation.y = config.wcPosCm[2];
  addBox(wcGroup, `${roomName}_wc_tank`, 0.38, 0.74, 0.16, 0, 0.02, -0.2, ctx.mats.ceramicWhite, ctx);
  addCylinder(wcGroup, `${roomName}_wc_pedestal`, 0.16, 0.13, 0.38, 12, 0, 0, 0.04, ctx.mats.ceramicWhite, ctx);
  addBox(wcGroup, `${roomName}_wc_bowl`, 0.36, 0.08, 0.44, 0, 0.36, 0.06, ctx.mats.ceramicWhite, ctx);
  addBox(wcGroup, `${roomName}_wc_lid`, 0.34, 0.025, 0.4, 0, 0.44, 0.05, ctx.mats.ceramicWhite, ctx);
  g.add(wcGroup);

  // 3. Floating Walnut Vanity + Vessel Basin + Chrome Faucet + LED Backlit Mirror
  const [vx, vz] = planToWorld(config.vanityPosCm[0], config.vanityPosCm[1], ctx.centerCm);
  const vw = config.vanityPosCm[2] * CM_TO_M;
  const vanGroup = new THREE.Group();
  vanGroup.name = `${roomName}_vanity`;
  vanGroup.position.set(vx, y0, vz);
  vanGroup.rotation.y = config.vanityPosCm[3];

  addBox(vanGroup, `${roomName}_vanity_cab`, vw, 0.46, 0.42, 0, 0.3, 0, ctx.mats.walnutFurniture, ctx);
  addBox(vanGroup, `${roomName}_vanity_top`, vw + 0.02, 0.03, 0.44, 0, 0.76, 0, ctx.mats.calacattaMarble, ctx);
  addBox(vanGroup, `${roomName}_vessel_basin`, 0.44, 0.13, 0.34, 0, 0.79, 0.02, ctx.mats.ceramicWhite, ctx);
  addCylinder(vanGroup, `${roomName}_faucet_stem`, 0.015, 0.018, 0.18, 8, 0, 0.79, -0.15, ctx.mats.chromeMetal, ctx);
  addBox(vanGroup, `${roomName}_faucet_spout`, 0.022, 0.02, 0.1, 0, 0.95, -0.11, ctx.mats.chromeMetal, ctx);
  // LED Backlit mirror
  addBox(vanGroup, `${roomName}_mirror_glow`, vw - 0.04, 0.86, 0.015, 0, 1.08, -0.2, ctx.mats.lampShadeWarm, ctx);
  addBox(vanGroup, `${roomName}_mirror_glass`, vw - 0.08, 0.82, 0.016, 0, 1.1, -0.188, ctx.mats.mirrorGlass, ctx);
  vanGroup.add(buildPottedPlant(`${roomName}_vanity_plant`, vw * 0.36, 0.79, -0.05, 0.38, true, ctx));
  g.add(vanGroup);

  return g;
}

/**
 * Generates composite 3D architectural furnishings & fixtures styled cleanly
 * after `/public/assets/lumina/rooms/a1/*` for every confirmed space.
 * Provisional Balcony 2 and Balcony 3 remain strictly un-furnished.
 */
export function buildRoomFurnishingsGroup(
  room: RoomSpaceSpec,
  ctx: FurnishingBuildContext
): THREE.Group | null {
  if (room.featureClassification === 'provisional-exterior-projection') {
    return null;
  }

  const y0 = ctx.yFloorM;
  const g = new THREE.Group();
  g.name = `${room.id}_furnishings`;

  switch (room.id) {
    case 'room-01-living': {
      // Woven rug aligned beneath seating zone (coffee table + armchair; just west of sofa apron)
      const [rugX, rugZ] = planToWorld(634, 922, ctx.centerCm);
      addBox(g, 'living_area_rug', 1.92, 0.012, 2.58, rugX, y0, rugZ, ctx.mats.rugWovenWarm, ctx);

      // Framed abstract art on East wall behind sofa (sofa_02.glb mounted via loadLivingRoomGlbFurniture)
      const [artX, artZ] = planToWorld(798, 905, ctx.centerCm);
      const art = buildFramedArt('living_wall_art', 1.25, 0.95, false, ctx);
      art.rotation.y = -Math.PI / 2;
      art.position.set(artX, y0 + 1.55, artZ);
      g.add(art);

      // Decorative terracotta tabletop bud vase (seated onto coffee_table_round_01.glb by loadLivingRoomGlbFurniture)
      const [ctX, ctZ] = planToWorld(615, 902, ctx.centerCm);
      addCylinder(g, 'living_coffee_table_vase', 0.06, 0.08, 0.14, 10, ctX + 0.09, y0 + 0.366, ctZ - 0.07, ctx.mats.planterTerracotta, ctx);

      // Sleek Walnut & Cream TV Console + Fluted Timber Feature Panel + Wide TV on West wall (x=472)
      const [tvX, tvZ] = planToWorld(494, 915, ctx.centerCm);
      addBox(g, 'living_tv_console_body', 0.42, 0.38, 1.98, tvX, y0 + 0.04, tvZ, ctx.mats.walnutFurniture, ctx);
      addBox(g, 'living_tv_console_top', 0.44, 0.03, 2.02, tvX, y0 + 0.42, tvZ, ctx.mats.calacattaMarble, ctx);
      addBox(g, 'living_tv_console_drawer_f', 0.02, 0.24, 0.65, tvX + 0.21, y0 + 0.12, tvZ - 0.55, ctx.mats.fabricCreamBoucle, ctx);
      addBox(g, 'living_tv_console_drawer_b', 0.02, 0.24, 0.65, tvX + 0.21, y0 + 0.12, tvZ + 0.55, ctx.mats.fabricCreamBoucle, ctx);
      addBox(g, 'living_tv_feature_backing', 0.03, 2.25, 2.1, tvX - 0.19, y0 + 0.02, tvZ, ctx.mats.calacattaMarble, ctx);
      addBox(g, 'living_tv_slat_panel', 0.04, 2.25, 0.32, tvX - 0.18, y0 + 0.02, tvZ - 1.08, ctx.mats.walnutFurniture, ctx);
      addBox(g, 'living_tv_screen', 0.045, 0.88, 1.56, tvX - 0.15, y0 + 0.82, tvZ, ctx.mats.tvScreenDark, ctx);

      // Potted Palm in South-West corner
      const [plX, plZ] = planToWorld(506, 1058, ctx.centerCm);
      g.add(buildPottedPlant('living_corner_palm', plX, y0, plZ, 1.15, true, ctx));
      return g;
    }

    case 'room-02-dining': {
      // Calacatta Marble Dining Table + Sculpted Pedestals
      const [dtX, dtZ] = planToWorld(492, 598, ctx.centerCm);
      addBox(g, 'dining_table_pedestal_w', 0.22, 0.72, 0.52, dtX - 0.48, y0, dtZ, ctx.mats.walnutFurniture, ctx);
      addBox(g, 'dining_table_pedestal_e', 0.22, 0.72, 0.52, dtX + 0.48, y0, dtZ, ctx.mats.walnutFurniture, ctx);
      addBox(g, 'dining_table_top', 1.78, 0.04, 0.94, dtX, y0 + 0.72, dtZ, ctx.mats.calacattaMarble, ctx);
      g.add(buildPottedPlant('dining_centerpiece', dtX, y0 + 0.76, dtZ, 0.45, false, ctx));

      // 6 Upholstered Dining Chairs (3 North, 3 South)
      [-0.56, 0, 0.56].forEach((ox, idx) => {
        g.add(buildDiningChair(`dining_chair_n_${idx + 1}`, dtX + ox, y0, dtZ - 0.56, 0, ctx));
        g.add(buildDiningChair(`dining_chair_s_${idx + 1}`, dtX + ox, y0, dtZ + 0.56, Math.PI, ctx));
      });

      // Long Fluted Walnut Sideboard Credenza against North-East Dining Wall (x=515..755, y=424..468)
      const [sbX, sbZ] = planToWorld(644, 445, ctx.centerCm);
      addBox(g, 'dining_sideboard_plinth', 2.02, 0.08, 0.36, sbX, y0, sbZ, ctx.mats.brassHardware, ctx);
      addBox(g, 'dining_sideboard_body', 2.1, 0.72, 0.42, sbX, y0 + 0.08, sbZ, ctx.mats.walnutFurniture, ctx);
      addBox(g, 'dining_sideboard_top', 2.12, 0.03, 0.44, sbX, y0 + 0.8, sbZ, ctx.mats.calacattaMarble, ctx);
      const art = buildFramedArt('dining_sideboard_art', 1.48, 0.92, false, ctx);
      art.position.set(sbX, y0 + 1.56, sbZ - 0.19);
      g.add(art);
      g.add(buildPottedPlant('dining_sideboard_plant', sbX - 0.84, y0 + 0.83, sbZ, 0.52, true, ctx));

      // Dining Hand-Wash Vanity inside Alcove (x=552..736, y=363..410)
      const [vaX, vaZ] = planToWorld(644, 384, ctx.centerCm);
      addBox(g, 'dining_vanity_counter', 1.24, 0.42, 0.38, vaX, y0 + 0.34, vaZ, ctx.mats.walnutFurniture, ctx);
      addBox(g, 'dining_vanity_top', 1.26, 0.03, 0.4, vaX, y0 + 0.76, vaZ, ctx.mats.calacattaMarble, ctx);
      addBox(g, 'dining_vanity_basin', 0.44, 0.12, 0.32, vaX, y0 + 0.79, vaZ + 0.02, ctx.mats.ceramicWhite, ctx);
      addBox(g, 'dining_vanity_mirror', 0.86, 0.86, 0.02, vaX, y0 + 1.1, vaZ - 0.17, ctx.mats.mirrorGlass, ctx);
      return g;
    }

    case 'room-03-bedroom-1': {
      // King Bed aligned cleanly along North wall (left of North window x=349)
      const [bedX, bedZ] = planToWorld(228, 192, ctx.centerCm);
      const bed = buildBedAssembly('bed1_king_bed', 1.82, 2.06, ctx.mats.fabricWarmTaupe, ctx.mats.fabricTerracotta, false, ctx);
      bed.position.set(bedX, y0, bedZ);
      g.add(bed);

      // Built-in Walnut Wardrobe along South-West wall (x=125..295, y=354..408)
      const [wrX, wrZ] = planToWorld(212, 380, ctx.centerCm);
      const wr = buildWardrobe('bed1_wardrobe', 1.68, 2.38, 0.54, 3, ctx);
      wr.rotation.y = Math.PI;
      wr.position.set(wrX, y0, wrZ);
      g.add(wr);

      // Corner Palm Plant near North-East corner right of win-bed1-north
      const [plX, plZ] = planToWorld(506, 114, ctx.centerCm);
      g.add(buildPottedPlant('bed1_corner_palm', plX, y0, plZ, 1.0, true, ctx));
      return g;
    }

    case 'room-04-bedroom-2': {
      // Queen Bed against North wall East of Dress 2 archway
      const [bedX, bedZ] = planToWorld(1088, 814, ctx.centerCm);
      const bed = buildBedAssembly('bed2_queen_bed', 1.64, 2.02, ctx.mats.fabricWarmTaupe, ctx.mats.fabricMossOlive, true, ctx);
      bed.position.set(bedX, y0, bedZ);
      g.add(bed);

      // Full-Width Built-In Wardrobe nested cleanly in Bedroom 2 South Wardrobe Alcove (x=865..1240, y=1036..1092)
      const [wrX, wrZ] = planToWorld(1055, 1064, ctx.centerCm);
      const wr = buildWardrobe('bed2_alcove_wardrobe', 3.7, 2.42, 0.54, 5, ctx);
      wr.rotation.y = Math.PI;
      wr.position.set(wrX, y0, wrZ);
      g.add(wr);

      // Study / Vanity Desk & Upholstered Chair along West Spine wall (x=816..870, y=855..985)
      const [dkX, dkZ] = planToWorld(842, 922, ctx.centerCm);
      addBox(g, 'bed2_desk_leg_n', 0.46, 0.72, 0.04, dkX, y0, dkZ - 0.56, ctx.mats.walnutFurniture, ctx);
      addBox(g, 'bed2_desk_leg_s', 0.46, 0.72, 0.04, dkX, y0, dkZ + 0.56, ctx.mats.walnutFurniture, ctx);
      addBox(g, 'bed2_desk_top', 0.48, 0.04, 1.18, dkX, y0 + 0.72, dkZ, ctx.mats.oakFurniture, ctx);
      addBox(g, 'bed2_desk_shelf', 0.22, 0.03, 1.14, dkX - 0.12, y0 + 1.48, dkZ, ctx.mats.walnutFurniture, ctx);
      g.add(buildDiningChair('bed2_desk_chair', dkX + 0.44, y0, dkZ, -Math.PI / 2, ctx));
      return g;
    }

    case 'room-05-bedroom-3': {
      // Queen Bed with headboard flush against East wall (x=456), facing West window
      const [bedX, bedZ] = planToWorld(354, 956, ctx.centerCm);
      const bed = buildBedAssembly('bed3_queen_bed', 1.62, 1.98, ctx.mats.fabricTerracotta, ctx.mats.fabricTerracotta, true, ctx);
      bed.rotation.y = -Math.PI / 2;
      bed.position.set(bedX, y0, bedZ);
      g.add(bed);

      // Compact Wardrobe in North-West corner (x=110..270, y=768..820)
      const [wrX, wrZ] = planToWorld(192, 794, ctx.centerCm);
      const wr = buildWardrobe('bed3_wardrobe', 1.56, 2.36, 0.52, 3, ctx);
      wr.position.set(wrX, y0, wrZ);
      g.add(wr);
      return g;
    }

    case 'room-06-kitchen': {
      // East Counter Run beneath win-kitchen-east (x=1052..1112, y=268..530)
      const [ecX, ecZ] = planToWorld(1082, 398, ctx.centerCm);
      addBox(g, 'kitchen_east_base_cab', 0.58, 0.84, 2.6, ecX, y0, ecZ, ctx.mats.kitchenCabinetOlive, ctx);
      addBox(g, 'kitchen_east_counter', 0.6, 0.04, 2.62, ecX, y0 + 0.84, ecZ, ctx.mats.darkGraniteCounter, ctx);
      // Inset stainless sink + curved chrome tap aligned with win-kitchen-east (y=322)
      const [skX, skZ] = planToWorld(1082, 322, ctx.centerCm);
      addBox(g, 'kitchen_sink_basin', 0.44, 0.02, 0.62, skX, y0 + 0.87, skZ, ctx.mats.applianceSteel, ctx);
      addCylinder(g, 'kitchen_faucet_stem', 0.016, 0.018, 0.24, 8, skX + 0.22, y0 + 0.88, skZ, ctx.mats.chromeMetal, ctx);
      addBox(g, 'kitchen_faucet_spout', 0.14, 0.02, 0.025, skX + 0.16, y0 + 1.11, skZ, ctx.mats.chromeMetal, ctx);
      // Upper Wall Cabinets on South-East wall
      const [ucX, ucZ] = planToWorld(1092, 456, ctx.centerCm);
      addBox(g, 'kitchen_east_upper_cab', 0.36, 0.72, 1.44, ucX, y0 + 1.56, ucZ, ctx.mats.kitchenCabinetOlive, ctx);

      // South Counter Run with 4-Burner Hob + Stainless Chimney Hood (x=942..1052, y=472..530)
      const [scX, scZ] = planToWorld(998, 501, ctx.centerCm);
      addBox(g, 'kitchen_south_base_cab', 1.12, 0.84, 0.58, scX, y0, scZ, ctx.mats.kitchenCabinetOlive, ctx);
      addBox(g, 'kitchen_south_counter', 1.14, 0.04, 0.6, scX, y0 + 0.84, scZ, ctx.mats.darkGraniteCounter, ctx);
      addBox(g, 'kitchen_hob_glass', 0.7, 0.025, 0.46, scX, y0 + 0.87, scZ, ctx.mats.tvScreenDark, ctx);
      addBox(g, 'kitchen_chimney_hood', 0.78, 0.14, 0.48, scX, y0 + 1.56, scZ + 0.04, ctx.mats.aluminumFrame, ctx);
      addBox(g, 'kitchen_chimney_duct', 0.28, 0.92, 0.26, scX, y0 + 1.7, scZ + 0.12, ctx.mats.applianceSteel, ctx);
      addBox(g, 'kitchen_south_upper_cab', 0.66, 0.72, 0.36, scX + 0.72, y0 + 1.56, scZ + 0.1, ctx.mats.kitchenCabinetOlive, ctx);

      // Tall Brushed-Steel Refrigerator on West Spine wall North of door-dining-kitchen (full 90° door swing clearance)
      const [frX, frZ] = planToWorld(848, 356, ctx.centerCm);
      addBox(g, 'kitchen_fridge_body', 0.64, 1.88, 0.68, frX, y0, frZ, ctx.mats.applianceSteel, ctx);
      addBox(g, 'kitchen_fridge_seam', 0.02, 0.02, 0.69, frX + 0.32, y0 + 0.74, frZ, ctx.mats.aluminumFrame, ctx);
      addBox(g, 'kitchen_fridge_handle', 0.03, 0.68, 0.02, frX + 0.33, y0 + 0.96, frZ + 0.24, ctx.mats.chromeMetal, ctx);
      g.add(buildPottedPlant('kitchen_herb_plant', scX + 0.56, y0 + 0.88, scZ, 0.36, true, ctx));
      return g;
    }

    case 'room-07-working-area': {
      // North Utility Counter & Cabinetry beneath win-warea-north
      const [ucX, ucZ] = planToWorld(998, 112, ctx.centerCm);
      addBox(g, 'warea_utility_cab', 2.22, 0.84, 0.58, ucX, y0, ucZ, ctx.mats.utilityCabinetTaupe, ctx);
      addBox(g, 'warea_utility_top', 2.24, 0.04, 0.6, ucX, y0 + 0.84, ucZ, ctx.mats.darkGraniteCounter, ctx);

      // Front-Load Washing Machine integrated on west end of run
      const [wmX, wmZ] = planToWorld(916, 114, ctx.centerCm);
      addBox(g, 'warea_washer_body', 0.6, 0.82, 0.58, wmX, y0, wmZ + 0.01, ctx.mats.applianceWhite, ctx);
      const drum = addCylinder(g, 'warea_washer_door', 0.19, 0.19, 0.03, 14, wmX, y0 + 0.44, wmZ + 0.3, ctx.mats.chromeMetal, ctx);
      drum.rotation.x = Math.PI / 2;

      // Utility Sink + Curved Faucet
      const [skX, skZ] = planToWorld(996, 112, ctx.centerCm);
      addBox(g, 'warea_sink', 0.54, 0.02, 0.42, skX, y0 + 0.87, skZ, ctx.mats.applianceSteel, ctx);
      addCylinder(g, 'warea_faucet', 0.015, 0.016, 0.24, 8, skX, y0 + 0.88, skZ - 0.2, ctx.mats.chromeMetal, ctx);

      // Floating Walnut Shelf + Potted Plant
      const [shX, shZ] = planToWorld(1078, 96, ctx.centerCm);
      addBox(g, 'warea_wall_shelf', 0.62, 0.035, 0.26, shX, y0 + 1.48, shZ, ctx.mats.walnutFurniture, ctx);
      g.add(buildPottedPlant('warea_shelf_plant', shX, y0 + 1.52, shZ, 0.42, true, ctx));
      return g;
    }

    case 'room-08-toilet-1':
      return buildBathroomSuite(
        room.id,
        'toilet1',
        {
          showerBox: [718, 84, 800, 226],
          wcPosCm: [676, 116, 0],
          vanityPosCm: [604, 104, 82, 0],
        },
        ctx
      );

    case 'room-09-toilet-2':
      return buildBathroomSuite(
        room.id,
        'toilet2',
        {
          showerBox: [1124, 548, 1208, 690],
          wcPosCm: [1082, 580, 0],
          vanityPosCm: [1016, 568, 76, 0],
        },
        ctx
      );

    case 'room-10-toilet-3':
      return buildBathroomSuite(
        room.id,
        'toilet3',
        {
          showerBox: [166, 1218, 248, 1306],
          wcPosCm: [130, 1255, Math.PI / 2],
          vanityPosCm: [224, 1164, 78, -Math.PI / 2],
        },
        ctx
      );

    case 'room-11-dressing-1': {
      // Open-front warm oak modular wardrobe bay along North wall
      const [wrX, wrZ] = planToWorld(648, 266, ctx.centerCm);
      addBox(g, 'dress1_wardrobe_back', 1.72, 2.38, 0.46, wrX, y0, wrZ, ctx.mats.oakFurniture, ctx);
      // Horizontal hanging rods & drawer bank
      addBox(g, 'dress1_drawers', 1.66, 0.64, 0.44, wrX, y0 + 0.04, wrZ + 0.02, ctx.mats.walnutFurniture, ctx);
      addBox(g, 'dress1_hanging_rail', 1.64, 0.02, 0.02, wrX, y0 + 1.82, wrZ + 0.08, ctx.mats.chromeMetal, ctx);
      // Folded linen accents inside shelves
      [-0.45, 0.45].forEach((ox, idx) => {
        addBox(g, `dress1_linen_${idx + 1}`, 0.36, 0.14, 0.28, wrX + ox, y0 + 0.72, wrZ + 0.05, ctx.mats.fabricDuvetCrisp, ctx);
      });
      // Compact upholstered dressing ottoman
      const [otX, otZ] = planToWorld(650, 326, ctx.centerCm);
      addBox(g, 'dress1_ottoman', 0.66, 0.42, 0.36, otX, y0, otZ, ctx.mats.fabricCreamBoucle, ctx);
      return g;
    }

    case 'room-12-dressing-2': {
      // Warm Oak Open Wardrobe along West spine wall
      const [wrX, wrZ] = planToWorld(838, 616, ctx.centerCm);
      addBox(g, 'dress2_wardrobe', 0.46, 2.38, 1.32, wrX, y0, wrZ, ctx.mats.oakFurniture, ctx);
      addBox(g, 'dress2_drawer_bank', 0.44, 0.58, 1.26, wrX + 0.02, y0 + 0.04, wrZ, ctx.mats.walnutFurniture, ctx);

      // Vanity Dressing Console + Circular Backlit Mirror along North wall
      const [vnX, vnZ] = planToWorld(914, 566, ctx.centerCm);
      addBox(g, 'dress2_vanity_table', 0.86, 0.18, 0.4, vnX, y0 + 0.58, vnZ, ctx.mats.oakFurniture, ctx);
      addBox(g, 'dress2_vanity_top', 0.88, 0.03, 0.42, vnX, y0 + 0.76, vnZ, ctx.mats.calacattaMarble, ctx);
      addCylinder(g, 'dress2_vanity_stool', 0.18, 0.18, 0.44, 12, vnX, y0, vnZ + 0.34, ctx.mats.fabricCreamBoucle, ctx);
      const mirror = addCylinder(g, 'dress2_round_mirror', 0.34, 0.34, 0.02, 18, vnX, y0 + 1.32, vnZ - 0.19, ctx.mats.mirrorGlass, ctx);
      mirror.rotation.x = Math.PI / 2;
      g.add(buildPottedPlant('dress2_plant', vnX + 0.32, y0 + 0.79, vnZ, 0.36, true, ctx));
      return g;
    }

    case 'room-13-balcony-1': {
      // Two Rattan Lounge Armchairs + Bistro Side Table (centered along Balcony 1 deck, clearing sliding door & NE shaft nib)
      const [ch1X, ch1Z] = planToWorld(154, 530, ctx.centerCm);
      const [ch2X, ch2Z] = planToWorld(154, 650, ctx.centerCm);
      const [tbX, tbZ] = planToWorld(154, 590, ctx.centerCm);

      [
        ['balcony1_chair_n', ch1X, ch1Z, -Math.PI * 0.25],
        ['balcony1_chair_s', ch2X, ch2Z, -Math.PI * 0.75],
      ].forEach(([cname, cx, cz, rotY]) => {
        const c = new THREE.Group();
        c.name = cname as string;
        c.position.set(cx as number, y0, cz as number);
        c.rotation.y = rotY as number;
        addCylinder(c, `${cname}_frame`, 0.31, 0.27, 0.38, 12, 0, 0.08, 0, ctx.mats.rattanWoven, ctx);
        addCylinder(c, `${cname}_cushion`, 0.27, 0.27, 0.1, 12, 0, 0.38, 0, ctx.mats.fabricCreamBoucle, ctx);
        addBox(c, `${cname}_back`, 0.52, 0.32, 0.14, 0, 0.44, -0.2, ctx.mats.rattanWoven, ctx);
        g.add(c);
      });

      addCylinder(g, 'balcony1_bistro_leg', 0.03, 0.14, 0.48, 10, tbX, y0, tbZ, ctx.mats.aluminumFrame, ctx);
      addCylinder(g, 'balcony1_bistro_top', 0.24, 0.24, 0.03, 14, tbX, y0 + 0.48, tbZ, ctx.mats.walnutFurniture, ctx);
      g.add(buildPottedPlant('balcony1_table_bowl', tbX, y0 + 0.51, tbZ, 0.3, false, ctx));

      // Two Potted Tropical Palms inside Balcony 1 (North below shaft nib, South corner)
      const [p1X, p1Z] = planToWorld(140, 480, ctx.centerCm);
      const [p2X, p2Z] = planToWorld(140, 718, ctx.centerCm);
      g.add(buildPottedPlant('balcony1_palm_n', p1X, y0, p1Z, 1.05, true, ctx));
      g.add(buildPottedPlant('balcony1_palm_s', p2X, y0, p2Z, 1.05, false, ctx));
      return g;
    }

    default:
      return null;
  }
}
