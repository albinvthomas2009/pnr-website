import * as THREE from 'three';

/**
 * Deterministic 2D value-noise helper for lightweight procedural PBR textures.
 * Runs cleanly in both Browser WebGL and Node.js unit-test environments.
 */
function hash2(ix: number, iy: number, seed: number): number {
  let n = (ix * 374761393 + iy * 668265263 + seed * 1442695041) | 0;
  n = (n ^ (n >>> 13)) * 1274126177;
  n = n ^ (n >>> 16);
  return (n >>> 0) / 4294967295;
}

function smoothNoise(x: number, y: number, period: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);

  const x0 = ((xi % period) + period) % period;
  const x1 = (x0 + 1) % period;
  const y0 = ((yi % period) + period) % period;
  const y1 = (y0 + 1) % period;

  const a = hash2(x0, y0, seed);
  const b = hash2(x1, y0, seed);
  const c = hash2(x0, y1, seed);
  const d = hash2(x1, y1, seed);

  return a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v;
}

function fbmTile(u: number, v: number, baseFreq: number, octaves: number, seed: number): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let freq = baseFreq;
  for (let o = 0; o < octaves; o++) {
    sum += smoothNoise(u * freq, v * freq, freq, seed + o * 31) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
}

function makeDataTexture(
  size: number,
  fillPixel: (x: number, y: number, u: number, v: number) => [number, number, number, number],
  options: { isColor: boolean; repeatX: number; repeatY: number }
): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const [r, g, b, a] = fillPixel(x, y, u, v);
      const idx = (y * size + x) * 4;
      data[idx] = Math.max(0, Math.min(255, Math.round(r)));
      data[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
      data[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
      data[idx + 3] = Math.max(0, Math.min(255, Math.round(a)));
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(options.repeatX, options.repeatY);
  if (options.isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, n));
}

export interface DollhouseMaterialPalette {
  // Architectural structure
  slabConcrete: THREE.MeshStandardMaterial;
  wallExteriorPlaster: THREE.MeshStandardMaterial;
  wallInteriorPlaster: THREE.MeshStandardMaterial;
  wallAlcovePartition: THREE.MeshStandardMaterial;
  wallCutCap: THREE.MeshStandardMaterial;
  skirtingWalnut: THREE.MeshStandardMaterial;
  parapetCoping: THREE.MeshStandardMaterial;

  // Room flooring & wall wainscot
  floorLivingDiningMarble: THREE.MeshStandardMaterial;
  floorBedroomOak: THREE.MeshStandardMaterial;
  floorDressingOak: THREE.MeshStandardMaterial;
  floorKitchenTile: THREE.MeshStandardMaterial;
  floorUtilityTile: THREE.MeshStandardMaterial;
  floorBathTile: THREE.MeshStandardMaterial;
  floorBalconyDeck: THREE.MeshStandardMaterial;
  bathWainscotTile: THREE.MeshStandardMaterial;
  provisionalProjectionFill: THREE.MeshStandardMaterial;
  provisionalProjectionFrame: THREE.MeshStandardMaterial;
  ceilingPlaster: THREE.MeshStandardMaterial;

  // Doors, windows & hardware
  doorFrameWalnut: THREE.MeshStandardMaterial;
  doorLeafTeak: THREE.MeshStandardMaterial;
  doorPanelRecess: THREE.MeshStandardMaterial;
  brassHardware: THREE.MeshStandardMaterial;
  chromeMetal: THREE.MeshStandardMaterial;
  aluminumFrame: THREE.MeshStandardMaterial;
  windowGlass: THREE.MeshStandardMaterial;
  showerGlass: THREE.MeshStandardMaterial;
  mirrorGlass: THREE.MeshStandardMaterial;
  louverMetal: THREE.MeshStandardMaterial;

  // Kitchen / Bath / Details
  kitchenCabinetOlive: THREE.MeshStandardMaterial;
  utilityCabinetTaupe: THREE.MeshStandardMaterial;
  darkGraniteCounter: THREE.MeshStandardMaterial;
  calacattaMarble: THREE.MeshStandardMaterial;
  ceramicWhite: THREE.MeshStandardMaterial;
  applianceSteel: THREE.MeshStandardMaterial;
  applianceWhite: THREE.MeshStandardMaterial;
  shaftPlaster: THREE.MeshStandardMaterial;
  shaftCap: THREE.MeshStandardMaterial;

  // Furniture, upholstery, textiles & foliage
  walnutFurniture: THREE.MeshStandardMaterial;
  oakFurniture: THREE.MeshStandardMaterial;
  rattanWoven: THREE.MeshStandardMaterial;
  fabricCreamBoucle: THREE.MeshStandardMaterial;
  fabricWarmTaupe: THREE.MeshStandardMaterial;
  fabricTerracotta: THREE.MeshStandardMaterial;
  fabricMossOlive: THREE.MeshStandardMaterial;
  fabricDuvetCrisp: THREE.MeshStandardMaterial;
  rugWovenWarm: THREE.MeshStandardMaterial;
  tvScreenDark: THREE.MeshStandardMaterial;
  artFrameDark: THREE.MeshStandardMaterial;
  artCanvasWarm: THREE.MeshStandardMaterial;
  artCanvasSage: THREE.MeshStandardMaterial;
  lampShadeWarm: THREE.MeshStandardMaterial;
  foliageGreen: THREE.MeshStandardMaterial;
  foliageDeep: THREE.MeshStandardMaterial;
  planterTerracotta: THREE.MeshStandardMaterial;
  planterCreamCeramic: THREE.MeshStandardMaterial;

  allMaterials: THREE.Material[];
  allTextures: THREE.Texture[];
}

export function createDollhouseMaterialPalette(): DollhouseMaterialPalette {
  const size = 128;

  // 1. Warm Calacatta / Cream Marble (color + bump)
  const marbleMap = makeDataTexture(
    size,
    (_x, _y, u, v) => {
      const n = fbmTile(u, v, 4, 3, 11);
      const veinRaw = Math.sin((u * 2 + v * 1.5 + n * 2.4) * Math.PI * 2);
      const vein = Math.pow(Math.max(0, 1 - Math.abs(veinRaw)), 7);
      // Subtle 2x2 tile grout lines (world repeat ~0.55 => ~1.8m repeat)
      const tileEdge = u < 0.015 || v < 0.015 || Math.abs(u - 0.5) < 0.01 || Math.abs(v - 0.5) < 0.01;
      const base = tileEdge ? 214 : 242 - vein * 28 + (n - 0.5) * 10;
      return [clampByte(base), clampByte(base - 6 - vein * 4), clampByte(base - 14 - vein * 6), 255];
    },
    { isColor: true, repeatX: 0.45, repeatY: 0.45 }
  );

  const marbleBump = makeDataTexture(
    size,
    (_x, _y, u, v) => {
      const tileEdge = u < 0.015 || v < 0.015 || Math.abs(u - 0.5) < 0.01 || Math.abs(v - 0.5) < 0.01;
      const n = fbmTile(u, v, 6, 2, 19);
      const h = tileEdge ? 75 : 210 + (n - 0.5) * 35;
      return [h, h, h, 255];
    },
    { isColor: false, repeatX: 0.45, repeatY: 0.45 }
  );

  // 2. Warm Engineered Oak Plank (color + bump)
  const oakPlankMap = makeDataTexture(
    size,
    (_x, y, u, v) => {
      const plankRow = Math.floor(v * 6);
      const rowFrac = (v * 6) % 1;
      const staggerU = (u + plankRow * 0.37) % 1;
      const seam = rowFrac < 0.045 || staggerU < 0.016;
      const grain = fbmTile(u * 2, v * 12, 4, 3, 43 + plankRow * 7);
      const variation = hash2(plankRow, Math.floor(staggerU * 2), 89) * 16 - 8;
      if (seam) return [126, 98, 70, 255];
      const base = 198 + variation + (grain - 0.5) * 24;
      return [clampByte(base), clampByte(base * 0.81), clampByte(base * 0.62), 255];
    },
    { isColor: true, repeatX: 0.65, repeatY: 0.65 }
  );

  const oakBump = makeDataTexture(
    size,
    (_x, _y, u, v) => {
      const plankRow = Math.floor(v * 6);
      const rowFrac = (v * 6) % 1;
      const staggerU = (u + plankRow * 0.37) % 1;
      const seam = rowFrac < 0.045 || staggerU < 0.016;
      const grain = fbmTile(u * 2, v * 12, 4, 2, 43);
      const h = seam ? 60 : 185 + (grain - 0.5) * 45;
      return [h, h, h, 255];
    },
    { isColor: false, repeatX: 0.65, repeatY: 0.65 }
  );

  // 3. Architectural Matte Plaster Micro-Stucco Bump & Albedo
  const plasterMap = makeDataTexture(
    size,
    (_x, _y, u, v) => {
      const n = fbmTile(u, v, 8, 3, 101);
      const val = 242 + (n - 0.5) * 12;
      return [clampByte(val), clampByte(val - 3), clampByte(val - 9), 255];
    },
    { isColor: true, repeatX: 1.0, repeatY: 1.0 }
  );

  const plasterBump = makeDataTexture(
    size,
    (_x, _y, u, v) => {
      const n = fbmTile(u, v, 10, 3, 131);
      const h = 150 + (n - 0.5) * 70;
      return [h, h, h, 255];
    },
    { isColor: false, repeatX: 1.0, repeatY: 1.0 }
  );

  // 4. Porcelain Stone Tile (Kitchen / Bath / Utility)
  const stoneTileMap = makeDataTexture(
    size,
    (_x, _y, u, v) => {
      const edge = (u * 3) % 1 < 0.035 || (v * 3) % 1 < 0.035;
      const n = fbmTile(u, v, 6, 3, 73);
      if (edge) return [182, 174, 162, 255];
      const val = 216 + (n - 0.5) * 18;
      return [clampByte(val), clampByte(val - 6), clampByte(val - 15), 255];
    },
    { isColor: true, repeatX: 0.75, repeatY: 0.75 }
  );

  // 5. Woven Boucle / Rug Textile Texture (shared across upholstered meshes)
  const weaveBump = makeDataTexture(
    size,
    (x, y) => {
      const cross = ((x + y) % 4 < 2 ? 1 : -1) * 18;
      const h = 160 + cross + (((x * 13 + y * 29) % 17) - 8);
      return [clampByte(h), clampByte(h), clampByte(h), 255];
    },
    { isColor: false, repeatX: 4, repeatY: 4 }
  );

  // 6. Outdoor Balcony Timber Deck Slats
  const deckMap = makeDataTexture(
    size,
    (_x, _y, u, v) => {
      const slatFrac = (u * 8) % 1;
      const gap = slatFrac < 0.08;
      const grain = fbmTile(u * 4, v * 2, 4, 2, 211);
      if (gap) return [92, 76, 62, 255];
      const base = 182 + (grain - 0.5) * 22;
      return [clampByte(base), clampByte(base * 0.82), clampByte(base * 0.65), 255];
    },
    { isColor: true, repeatX: 0.8, repeatY: 0.8 }
  );

  const allTextures: THREE.Texture[] = [
    marbleMap,
    marbleBump,
    oakPlankMap,
    oakBump,
    plasterMap,
    plasterBump,
    stoneTileMap,
    weaveBump,
    deckMap,
  ];

  // Instantiate curated MeshStandardMaterials
  const slabConcrete = new THREE.MeshStandardMaterial({
    name: 'mat_slab_concrete',
    color: '#34383E',
    roughness: 0.88,
    metalness: 0.05,
    bumpMap: plasterBump,
    bumpScale: 0.008,
  });

  const wallExteriorPlaster = new THREE.MeshStandardMaterial({
    name: 'mat_wall_exterior_plaster',
    color: '#F3ECE0',
    map: plasterMap,
    bumpMap: plasterBump,
    bumpScale: 0.006,
    roughness: 0.82,
    metalness: 0.0,
  });

  const wallInteriorPlaster = new THREE.MeshStandardMaterial({
    name: 'mat_wall_interior_plaster',
    color: '#FAF6EE',
    map: plasterMap,
    bumpMap: plasterBump,
    bumpScale: 0.005,
    roughness: 0.84,
    metalness: 0.0,
  });

  const wallAlcovePartition = new THREE.MeshStandardMaterial({
    name: 'mat_wall_alcove_partition',
    color: '#EBE2D3',
    map: plasterMap,
    roughness: 0.72,
    metalness: 0.02,
  });

  const wallCutCap = new THREE.MeshStandardMaterial({
    name: 'mat_wall_cut_cap',
    color: '#ACA395',
    roughness: 0.65,
    metalness: 0.04,
  });

  const skirtingWalnut = new THREE.MeshStandardMaterial({
    name: 'mat_skirting_walnut',
    color: '#694F3A',
    roughness: 0.48,
    metalness: 0.03,
  });

  const parapetCoping = new THREE.MeshStandardMaterial({
    name: 'mat_parapet_coping',
    color: '#ABA193',
    bumpMap: plasterBump,
    bumpScale: 0.006,
    roughness: 0.58,
    metalness: 0.05,
  });

  const floorLivingDiningMarble = new THREE.MeshStandardMaterial({
    name: 'mat_floor_living_dining_marble',
    color: '#FFFFFF',
    map: marbleMap,
    bumpMap: marbleBump,
    bumpScale: 0.004,
    roughness: 0.24,
    metalness: 0.03,
  });

  const floorBedroomOak = new THREE.MeshStandardMaterial({
    name: 'mat_floor_bedroom_oak',
    color: '#FFFFFF',
    map: oakPlankMap,
    bumpMap: oakBump,
    bumpScale: 0.006,
    roughness: 0.52,
    metalness: 0.02,
  });

  const floorDressingOak = new THREE.MeshStandardMaterial({
    name: 'mat_floor_dressing_oak',
    color: '#EADAC7',
    map: oakPlankMap,
    bumpMap: oakBump,
    bumpScale: 0.006,
    roughness: 0.56,
    metalness: 0.02,
  });

  const floorKitchenTile = new THREE.MeshStandardMaterial({
    name: 'mat_floor_kitchen_tile',
    color: '#FAF7F0',
    map: stoneTileMap,
    bumpMap: marbleBump,
    bumpScale: 0.004,
    roughness: 0.34,
    metalness: 0.04,
  });

  const floorUtilityTile = new THREE.MeshStandardMaterial({
    name: 'mat_floor_utility_tile',
    color: '#ECE9E1',
    map: stoneTileMap,
    roughness: 0.45,
    metalness: 0.03,
  });

  const floorBathTile = new THREE.MeshStandardMaterial({
    name: 'mat_floor_bath_tile',
    color: '#F5ECE0',
    map: stoneTileMap,
    bumpMap: marbleBump,
    bumpScale: 0.005,
    roughness: 0.28,
    metalness: 0.04,
  });

  const floorBalconyDeck = new THREE.MeshStandardMaterial({
    name: 'mat_floor_balcony_deck',
    color: '#FFFFFF',
    map: deckMap,
    bumpMap: oakBump,
    bumpScale: 0.008,
    roughness: 0.72,
    metalness: 0.02,
  });

  const bathWainscotTile = new THREE.MeshStandardMaterial({
    name: 'mat_bath_wainscot_tile',
    color: '#E7D8C5',
    map: marbleMap,
    roughness: 0.26,
    metalness: 0.04,
  });

  const provisionalProjectionFill = new THREE.MeshStandardMaterial({
    name: 'mat_provisional_projection_fill',
    color: '#EAB308',
    transparent: true,
    opacity: 0.22,
    roughness: 0.65,
    metalness: 0.0,
    depthWrite: false,
  });

  const provisionalProjectionFrame = new THREE.MeshStandardMaterial({
    name: 'mat_provisional_projection_frame',
    color: '#CA8A04',
    roughness: 0.48,
    metalness: 0.12,
  });

  const ceilingPlaster = new THREE.MeshStandardMaterial({
    name: 'mat_ceiling_plaster',
    color: '#F9F6F0',
    roughness: 0.85,
    metalness: 0.0,
    transparent: true,
    opacity: 0.88,
  });

  const doorFrameWalnut = new THREE.MeshStandardMaterial({
    name: 'mat_door_frame_walnut',
    color: '#4F3928',
    roughness: 0.46,
    metalness: 0.04,
  });

  const doorLeafTeak = new THREE.MeshStandardMaterial({
    name: 'mat_door_leaf_teak',
    color: '#A67A51',
    bumpMap: oakBump,
    bumpScale: 0.004,
    roughness: 0.42,
    metalness: 0.04,
  });

  const doorPanelRecess = new THREE.MeshStandardMaterial({
    name: 'mat_door_panel_recess',
    color: '#8D6542',
    roughness: 0.48,
    metalness: 0.03,
  });

  const brassHardware = new THREE.MeshStandardMaterial({
    name: 'mat_brass_hardware',
    color: '#D4B06E',
    roughness: 0.24,
    metalness: 0.85,
  });

  const chromeMetal = new THREE.MeshStandardMaterial({
    name: 'mat_chrome_metal',
    color: '#D6DBE0',
    roughness: 0.18,
    metalness: 0.9,
  });

  const aluminumFrame = new THREE.MeshStandardMaterial({
    name: 'mat_aluminum_frame',
    color: '#2A2E33',
    roughness: 0.36,
    metalness: 0.58,
  });

  const windowGlass = new THREE.MeshStandardMaterial({
    name: 'mat_window_glazing',
    color: '#B3D9EA',
    transparent: true,
    opacity: 0.34,
    roughness: 0.06,
    metalness: 0.18,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const showerGlass = new THREE.MeshStandardMaterial({
    name: 'mat_shower_tempered_glass',
    color: '#CCE6EF',
    transparent: true,
    opacity: 0.28,
    roughness: 0.05,
    metalness: 0.12,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const mirrorGlass = new THREE.MeshStandardMaterial({
    name: 'mat_mirror_silver',
    color: '#DCE6EC',
    roughness: 0.06,
    metalness: 0.92,
  });

  const louverMetal = new THREE.MeshStandardMaterial({
    name: 'mat_ventilator_louver',
    color: '#64748B',
    roughness: 0.4,
    metalness: 0.48,
  });

  const kitchenCabinetOlive = new THREE.MeshStandardMaterial({
    name: 'mat_kitchen_cabinet_sage_olive',
    color: '#737B5A',
    roughness: 0.44,
    metalness: 0.05,
  });

  const utilityCabinetTaupe = new THREE.MeshStandardMaterial({
    name: 'mat_utility_cabinet_taupe',
    color: '#9C9488',
    roughness: 0.48,
    metalness: 0.04,
  });

  const darkGraniteCounter = new THREE.MeshStandardMaterial({
    name: 'mat_dark_granite_counter',
    color: '#27292C',
    bumpMap: plasterBump,
    bumpScale: 0.003,
    roughness: 0.24,
    metalness: 0.1,
  });

  const calacattaMarble = new THREE.MeshStandardMaterial({
    name: 'mat_calacatta_marble_top',
    color: '#FFFFFF',
    map: marbleMap,
    roughness: 0.2,
    metalness: 0.05,
  });

  const ceramicWhite = new THREE.MeshStandardMaterial({
    name: 'mat_ceramic_white',
    color: '#F8F9FA',
    roughness: 0.18,
    metalness: 0.04,
  });

  const applianceSteel = new THREE.MeshStandardMaterial({
    name: 'mat_appliance_brushed_steel',
    color: '#AEB4BA',
    roughness: 0.28,
    metalness: 0.78,
  });

  const applianceWhite = new THREE.MeshStandardMaterial({
    name: 'mat_appliance_white_enamel',
    color: '#F1F3F5',
    roughness: 0.26,
    metalness: 0.1,
  });

  const shaftPlaster = new THREE.MeshStandardMaterial({
    name: 'mat_shaft_nib_plaster',
    color: '#CAC4B9',
    roughness: 0.82,
    metalness: 0.02,
  });

  const shaftCap = new THREE.MeshStandardMaterial({
    name: 'mat_shaft_nib_cap',
    color: '#475569',
    roughness: 0.62,
    metalness: 0.15,
  });

  const walnutFurniture = new THREE.MeshStandardMaterial({
    name: 'mat_furniture_walnut',
    color: '#6E4E34',
    bumpMap: oakBump,
    bumpScale: 0.004,
    roughness: 0.44,
    metalness: 0.03,
  });

  const oakFurniture = new THREE.MeshStandardMaterial({
    name: 'mat_furniture_oak',
    color: '#BC9368',
    bumpMap: oakBump,
    bumpScale: 0.004,
    roughness: 0.48,
    metalness: 0.02,
  });

  const rattanWoven = new THREE.MeshStandardMaterial({
    name: 'mat_balcony_rattan_weave',
    color: '#C29A6C',
    bumpMap: weaveBump,
    bumpScale: 0.008,
    roughness: 0.76,
    metalness: 0.0,
  });

  const fabricCreamBoucle = new THREE.MeshStandardMaterial({
    name: 'mat_fabric_cream_boucle',
    color: '#F2ECE1',
    bumpMap: weaveBump,
    bumpScale: 0.006,
    roughness: 0.88,
    metalness: 0.0,
  });

  const fabricWarmTaupe = new THREE.MeshStandardMaterial({
    name: 'mat_fabric_warm_taupe',
    color: '#A99684',
    bumpMap: weaveBump,
    bumpScale: 0.006,
    roughness: 0.84,
    metalness: 0.0,
  });

  const fabricTerracotta = new THREE.MeshStandardMaterial({
    name: 'mat_fabric_terracotta',
    color: '#A85542',
    bumpMap: weaveBump,
    bumpScale: 0.005,
    roughness: 0.82,
    metalness: 0.0,
  });

  const fabricMossOlive = new THREE.MeshStandardMaterial({
    name: 'mat_fabric_moss_olive',
    color: '#5B6E4E',
    bumpMap: weaveBump,
    bumpScale: 0.005,
    roughness: 0.82,
    metalness: 0.0,
  });

  const fabricDuvetCrisp = new THREE.MeshStandardMaterial({
    name: 'mat_fabric_duvet_crisp',
    color: '#FAF8F4',
    bumpMap: weaveBump,
    bumpScale: 0.004,
    roughness: 0.84,
    metalness: 0.0,
  });

  const rugWovenWarm = new THREE.MeshStandardMaterial({
    name: 'mat_rug_woven_warm',
    color: '#DED6C8',
    bumpMap: weaveBump,
    bumpScale: 0.01,
    roughness: 0.94,
    metalness: 0.0,
  });

  const tvScreenDark = new THREE.MeshStandardMaterial({
    name: 'mat_tv_screen_gloss',
    color: '#111418',
    roughness: 0.12,
    metalness: 0.35,
  });

  const artFrameDark = new THREE.MeshStandardMaterial({
    name: 'mat_art_frame_dark',
    color: '#232325',
    roughness: 0.45,
    metalness: 0.2,
  });

  const artCanvasWarm = new THREE.MeshStandardMaterial({
    name: 'mat_art_canvas_warm',
    color: '#D5B293',
    roughness: 0.78,
    metalness: 0.0,
  });

  const artCanvasSage = new THREE.MeshStandardMaterial({
    name: 'mat_art_canvas_sage',
    color: '#8EA288',
    roughness: 0.78,
    metalness: 0.0,
  });

  const lampShadeWarm = new THREE.MeshStandardMaterial({
    name: 'mat_lamp_shade_warm',
    color: '#FFF3DC',
    emissive: '#F59E0B',
    emissiveIntensity: 0.38,
    roughness: 0.55,
    metalness: 0.0,
  });

  const foliageGreen = new THREE.MeshStandardMaterial({
    name: 'mat_foliage_green',
    color: '#4F7738',
    roughness: 0.68,
    metalness: 0.0,
  });

  const foliageDeep = new THREE.MeshStandardMaterial({
    name: 'mat_foliage_deep',
    color: '#3B5E2B',
    roughness: 0.7,
    metalness: 0.0,
  });

  const planterTerracotta = new THREE.MeshStandardMaterial({
    name: 'mat_planter_terracotta',
    color: '#B86E51',
    roughness: 0.78,
    metalness: 0.02,
  });

  const planterCreamCeramic = new THREE.MeshStandardMaterial({
    name: 'mat_planter_cream_ceramic',
    color: '#EDE7DC',
    roughness: 0.42,
    metalness: 0.04,
  });

  const allMaterials: THREE.Material[] = [
    slabConcrete,
    wallExteriorPlaster,
    wallInteriorPlaster,
    wallAlcovePartition,
    wallCutCap,
    skirtingWalnut,
    parapetCoping,
    floorLivingDiningMarble,
    floorBedroomOak,
    floorDressingOak,
    floorKitchenTile,
    floorUtilityTile,
    floorBathTile,
    floorBalconyDeck,
    bathWainscotTile,
    provisionalProjectionFill,
    provisionalProjectionFrame,
    ceilingPlaster,
    doorFrameWalnut,
    doorLeafTeak,
    doorPanelRecess,
    brassHardware,
    chromeMetal,
    aluminumFrame,
    windowGlass,
    showerGlass,
    mirrorGlass,
    louverMetal,
    kitchenCabinetOlive,
    utilityCabinetTaupe,
    darkGraniteCounter,
    calacattaMarble,
    ceramicWhite,
    applianceSteel,
    applianceWhite,
    shaftPlaster,
    shaftCap,
    walnutFurniture,
    oakFurniture,
    rattanWoven,
    fabricCreamBoucle,
    fabricWarmTaupe,
    fabricTerracotta,
    fabricMossOlive,
    fabricDuvetCrisp,
    rugWovenWarm,
    tvScreenDark,
    artFrameDark,
    artCanvasWarm,
    artCanvasSage,
    lampShadeWarm,
    foliageGreen,
    foliageDeep,
    planterTerracotta,
    planterCreamCeramic,
  ];

  return {
    slabConcrete,
    wallExteriorPlaster,
    wallInteriorPlaster,
    wallAlcovePartition,
    wallCutCap,
    skirtingWalnut,
    parapetCoping,
    floorLivingDiningMarble,
    floorBedroomOak,
    floorDressingOak,
    floorKitchenTile,
    floorUtilityTile,
    floorBathTile,
    floorBalconyDeck,
    bathWainscotTile,
    provisionalProjectionFill,
    provisionalProjectionFrame,
    ceilingPlaster,
    doorFrameWalnut,
    doorLeafTeak,
    doorPanelRecess,
    brassHardware,
    chromeMetal,
    aluminumFrame,
    windowGlass,
    showerGlass,
    mirrorGlass,
    louverMetal,
    kitchenCabinetOlive,
    utilityCabinetTaupe,
    darkGraniteCounter,
    calacattaMarble,
    ceramicWhite,
    applianceSteel,
    applianceWhite,
    shaftPlaster,
    shaftCap,
    walnutFurniture,
    oakFurniture,
    rattanWoven,
    fabricCreamBoucle,
    fabricWarmTaupe,
    fabricTerracotta,
    fabricMossOlive,
    fabricDuvetCrisp,
    rugWovenWarm,
    tvScreenDark,
    artFrameDark,
    artCanvasWarm,
    artCanvasSage,
    lampShadeWarm,
    foliageGreen,
    foliageDeep,
    planterTerracotta,
    planterCreamCeramic,
    allMaterials,
    allTextures,
  };
}
