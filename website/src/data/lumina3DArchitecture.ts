export interface HeightConfig3D {
  /** Interior ceiling clear height in centimetres (configurable parameter). */
  clearHeightCm: number;
  /** Floor-to-floor structural height in centimetres (configurable parameter). */
  floorToFloorHeightCm: number;
  /** Cutaway dollhouse wall display height in centimetres for unobstructed interior visibility. */
  cutawayWallHeightCm: number;
}

export const DEFAULT_3D_HEIGHT_CONFIG: HeightConfig3D = {
  clearHeightCm: 280,
  floorToFloorHeightCm: 300,
  cutawayWallHeightCm: 235,
};

export interface SimulatorRoomHotspot {
  number: string; // '01' .. '15'
  id: string;
  name: string;
  /** Dimensions string in metric cm; conceptual wings explain context cleanly. */
  dimensionsLabel: string;
  areaSqMLabel: string;
  widthCm?: number;
  lengthCm?: number;
  floorZoneLabel: string;
  imageUrl: string;
  /** Matching 2D Space Planner room ID in APARTMENT_VARIANTS[0].rooms when plannable. */
  plannableRoomId?: string;
  /** 3D world anchor (metres, centered at apartment origin) for marker + camera focus. */
  markerWorld: { x: number; y: number; z: number };
  /** 2D floor footprint rectangle in CAD pixel space (2105x1488) for floor inlay & highlight. */
  cadRectPx: { x1: number; y1: number; x2: number; y2: number };
  floorMaterial: 'stone' | 'wood' | 'bath' | 'utility' | 'balcony';
  isConceptualDeck?: boolean;
}

export interface WallSegmentSpec {
  id: string;
  /** Coordinates in CAD pixels (2105x1488). */
  x1Px: number;
  y1Px: number;
  x2Px: number;
  y2Px: number;
  thicknessCm: number;
  heightCm?: number;
  /** Optional wall openings along the segment in [0..1] normalized parameter along the wall. */
  openings?: Array<{
    tStart: number;
    tEnd: number;
    kind: 'door' | 'window' | 'archway';
    sillHeightCm?: number;
    openingTopCm?: number;
  }>;
  isExterior?: boolean;
}

export interface LightingPresetStop {
  id: 'morning' | 'daylight' | 'sunset' | 'night';
  label: string;
  t: number; // 0 .. 1
  backgroundHex: string;
  fogHex: string;
  hemiSkyHex: string;
  hemiGroundHex: string;
  hemiIntensity: number;
  sunHex: string;
  sunIntensity: number;
  sunPosition: [number, number, number];
  interiorLightIntensity: number;
  lampEmissiveIntensity: number;
  windowGlowHex: string;
  windowGlowIntensity: number;
  environmentIntensity: number;
}

export const LIGHTING_PRESET_STOPS: LightingPresetStop[] = [
  {
    id: 'morning',
    label: 'Morning',
    t: 0,
    backgroundHex: '#ECE6DC',
    fogHex: '#ECE6DC',
    hemiSkyHex: '#FFF6E8',
    hemiGroundHex: '#C8B9A6',
    hemiIntensity: 0.95,
    sunHex: '#FFE2B8',
    sunIntensity: 2.05,
    sunPosition: [14, 16, 10],
    interiorLightIntensity: 0.25,
    lampEmissiveIntensity: 0.2,
    windowGlowHex: '#FFF1DC',
    windowGlowIntensity: 0.25,
    environmentIntensity: 0.95,
  },
  {
    id: 'daylight',
    label: 'Daylight',
    t: 0.33,
    backgroundHex: '#EAE7E1',
    fogHex: '#EAE7E1',
    hemiSkyHex: '#F7FAFF',
    hemiGroundHex: '#CFC7BA',
    hemiIntensity: 1.05,
    sunHex: '#FFFDF7',
    sunIntensity: 2.35,
    sunPosition: [9, 24, 12],
    interiorLightIntensity: 0.12,
    lampEmissiveIntensity: 0.1,
    windowGlowHex: '#EEF5FB',
    windowGlowIntensity: 0.15,
    environmentIntensity: 1.0,
  },
  {
    id: 'sunset',
    label: 'Sunset',
    t: 0.67,
    backgroundHex: '#DCD1C6',
    fogHex: '#DCD1C6',
    hemiSkyHex: '#FFD1AE',
    hemiGroundHex: '#8E7767',
    hemiIntensity: 0.85,
    sunHex: '#FF9E5E',
    sunIntensity: 1.9,
    sunPosition: [-15, 9, 13],
    interiorLightIntensity: 1.35,
    lampEmissiveIntensity: 1.1,
    windowGlowHex: '#FFB578',
    windowGlowIntensity: 0.55,
    environmentIntensity: 0.62,
  },
  {
    id: 'night',
    label: 'Night',
    t: 1,
    backgroundHex: '#1C1E24',
    fogHex: '#1C1E24',
    hemiSkyHex: '#4F6486',
    hemiGroundHex: '#25211E',
    hemiIntensity: 0.48,
    sunHex: '#8EAEE0',
    sunIntensity: 0.68,
    sunPosition: [-11, 18, -10],
    interiorLightIntensity: 2.55,
    lampEmissiveIntensity: 2.2,
    windowGlowHex: '#2A3950',
    windowGlowIntensity: 0.35,
    environmentIntensity: 0.22,
  },
];

/**
 * CAD drawing calibration from /public/assets/lumina/plans/renders/type_a_floors_4_to_12.png (2105x1488 px).
 * Verified scale: Dining width 555 cm spans x: 776..1161 (385 px) -> 0.6937 px/cm;
 * Living height 340 cm spans y: 721..953 (232 px) -> 0.6824 px/cm.
 * Overall calibrated pixel-to-cm ratio = 1.462 cm/px, centered around apartment midpoint (1070, 676).
 */
export const CAD_SCALE_CM_PER_PX = 1.462;
export const CAD_ORIGIN_PX = { x: 1070, y: 676 };

export function cadPxToWorldMetres(xPx: number, yPx: number, yMetres = 0): {
  x: number;
  y: number;
  z: number;
} {
  return {
    x: Number((((xPx - CAD_ORIGIN_PX.x) * CAD_SCALE_CM_PER_PX) / 100).toFixed(3)),
    y: Number(yMetres.toFixed(3)),
    z: Number((((yPx - CAD_ORIGIN_PX.y) * CAD_SCALE_CM_PER_PX) / 100).toFixed(3)),
  };
}

function areaSqMLabelFromCm(widthCm?: number, lengthCm?: number): string {
  if (!widthCm || !lengthCm) return 'Conceptual Deck';
  const sqM = (widthCm * lengthCm) / 10000;
  return `${sqM.toFixed(2)} sq.m`;
}

export const LUMINA_A1_FLOORS = ['04', '05', '06', '07', '08', '09', '10', '11', '12'] as const;
export type LuminaA1FloorCode = (typeof LUMINA_A1_FLOORS)[number];

/**
 * All 15 numbered interior & balcony rooms for THE LUMINA — A(1),
 * mapped 1-to-1 with /assets/lumina/rooms/a1/01_... .. 15_...
 */
export const LUMINA_A1_SIMULATOR_ROOMS: SimulatorRoomHotspot[] = [
  {
    number: '01',
    id: 'sim-01-living',
    name: 'Living Room',
    dimensionsLabel: '330 × 340 cm',
    areaSqMLabel: areaSqMLabelFromCm(330, 340),
    widthCm: 330,
    lengthCm: 340,
    floorZoneLabel: 'Main Reception',
    imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/01_living_room.jpg`,
    plannableRoomId: 'a-living',
    markerWorld: cadPxToWorldMetres(1048, 837, 1.35),
    cadRectPx: { x1: 936, y1: 721, x2: 1161, y2: 953 },
    floorMaterial: 'stone',
  },
  {
    number: '02',
    id: 'sim-02-dining',
    name: 'Dining Room',
    dimensionsLabel: '555 × 330 cm',
    areaSqMLabel: areaSqMLabelFromCm(555, 330),
    widthCm: 555,
    lengthCm: 330,
    floorZoneLabel: 'Central Social Core',
    imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/02_dining_room.jpg`,
    plannableRoomId: 'a-dining',
    markerWorld: cadPxToWorldMetres(968, 608, 1.35),
    cadRectPx: { x1: 776, y1: 496, x2: 1161, y2: 721 },
    floorMaterial: 'stone',
  },
  {
    number: '03',
    id: 'sim-03-bedroom-1',
    name: 'Bedroom 1',
    dimensionsLabel: '440 × 330 cm',
    areaSqMLabel: areaSqMLabelFromCm(440, 330),
    widthCm: 440,
    lengthCm: 330,
    floorZoneLabel: 'North-West Suite',
    imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/03_bedroom_1.jpg`,
    plannableRoomId: 'a-bed1',
    markerWorld: cadPxToWorldMetres(834, 376, 1.35),
    cadRectPx: { x1: 684, y1: 264, x2: 984, y2: 489 },
    floorMaterial: 'wood',
  },
  {
    number: '04',
    id: 'sim-04-bedroom-2',
    name: 'Bedroom 2',
    dimensionsLabel: '420 × 330 cm',
    areaSqMLabel: areaSqMLabelFromCm(420, 330),
    widthCm: 420,
    lengthCm: 330,
    floorZoneLabel: 'South-East Suite',
    imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/04_bedroom_2.jpg`,
    plannableRoomId: 'a-bed2',
    markerWorld: cadPxToWorldMetres(1311, 798, 1.35),
    cadRectPx: { x1: 1168, y1: 687, x2: 1455, y2: 909 },
    floorMaterial: 'wood',
  },
  {
    number: '05',
    id: 'sim-05-bedroom-3',
    name: 'Bedroom 3',
    dimensionsLabel: '360 × 330 cm',
    areaSqMLabel: areaSqMLabelFromCm(360, 330),
    widthCm: 360,
    lengthCm: 330,
    floorZoneLabel: 'South-West Suite',
    imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/05_bedroom_3.jpg`,
    plannableRoomId: 'a-bed3',
    markerWorld: cadPxToWorldMetres(807, 840, 1.35),
    cadRectPx: { x1: 684, y1: 727, x2: 930, y2: 953 },
    floorMaterial: 'wood',
  },
  {
    number: '06',
    id: 'sim-06-kitchen',
    name: 'Kitchen',
    dimensionsLabel: '300 × 290 cm',
    areaSqMLabel: areaSqMLabelFromCm(300, 290),
    widthCm: 300,
    lengthCm: 290,
    floorZoneLabel: 'Culinary Zone',
    imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/06_kitchen.jpg`,
    plannableRoomId: 'a-kitchen',
    markerWorld: cadPxToWorldMetres(1272, 466, 1.35),
    cadRectPx: { x1: 1168, y1: 368, x2: 1373, y2: 571 },
    floorMaterial: 'stone',
  },
  {
    number: '07',
    id: 'sim-07-working-area',
    name: 'Working Area',
    dimensionsLabel: '300 × 150 cm',
    areaSqMLabel: areaSqMLabelFromCm(300, 150),
    widthCm: 300,
    lengthCm: 150,
    floorZoneLabel: 'Utility & Laundry',
    imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/07_working_area.jpg`,
    plannableRoomId: 'a-warea',
    markerWorld: cadPxToWorldMetres(1270, 316, 1.35),
    cadRectPx: { x1: 1168, y1: 264, x2: 1373, y2: 368 },
    floorMaterial: 'utility',
  },
  {
    number: '08',
    id: 'sim-08-toilet-1',
    name: 'Toilet 1',
    dimensionsLabel: '250 × 150 cm',
    areaSqMLabel: areaSqMLabelFromCm(250, 150),
    widthCm: 250,
    lengthCm: 150,
    floorZoneLabel: 'Ensuite · Bedroom 1',
    imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/08_toilet_1.jpg`,
    markerWorld: cadPxToWorldMetres(1076, 316, 1.35),
    cadRectPx: { x1: 991, y1: 264, x2: 1161, y2: 368 },
    floorMaterial: 'bath',
  },
  {
    number: '09',
    id: 'sim-09-toilet-2',
    name: 'Toilet 2',
    dimensionsLabel: '240 × 150 cm',
    areaSqMLabel: areaSqMLabelFromCm(240, 150),
    widthCm: 240,
    lengthCm: 150,
    floorZoneLabel: 'Ensuite · Bedroom 2',
    imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/09_toilet_2.jpg`,
    markerWorld: cadPxToWorldMetres(1357, 630, 1.35),
    cadRectPx: { x1: 1274, y1: 578, x2: 1440, y2: 681 },
    floorMaterial: 'bath',
  },
  {
    number: '10',
    id: 'sim-10-toilet-3',
    name: 'Toilet 3',
    dimensionsLabel: '150 × 205 cm',
    areaSqMLabel: areaSqMLabelFromCm(150, 205),
    widthCm: 150,
    lengthCm: 205,
    floorZoneLabel: 'Ensuite · Bedroom 3',
    imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/10_toilet_3.jpg`,
    markerWorld: cadPxToWorldMetres(736, 1024, 1.35),
    cadRectPx: { x1: 684, y1: 953, x2: 789, y2: 1094 },
    floorMaterial: 'bath',
  },
  {
    number: '11',
    id: 'sim-11-dressing-1',
    name: 'Dressing Room 1',
    dimensionsLabel: '190 × 115 cm',
    areaSqMLabel: areaSqMLabelFromCm(190, 115),
    widthCm: 190,
    lengthCm: 115,
    floorZoneLabel: 'Walk-In Wardrobe · Bed 1',
    imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/11_dressing_room_1.jpg`,
    markerWorld: cadPxToWorldMetres(1076, 432, 1.35),
    cadRectPx: { x1: 991, y1: 375, x2: 1161, y2: 490 },
    floorMaterial: 'wood',
  },
  {
    number: '12',
    id: 'sim-12-dressing-2',
    name: 'Dressing Room 2',
    dimensionsLabel: '145 × 150 cm',
    areaSqMLabel: areaSqMLabelFromCm(145, 150),
    widthCm: 145,
    lengthCm: 150,
    floorZoneLabel: 'Walk-In Wardrobe · Bed 2',
    imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/12_dressing_room_2.jpg`,
    markerWorld: cadPxToWorldMetres(1218, 630, 1.35),
    cadRectPx: { x1: 1168, y1: 578, x2: 1268, y2: 681 },
    floorMaterial: 'wood',
  },
  {
    number: '13',
    id: 'sim-13-balcony-1',
    name: 'Balcony 1',
    dimensionsLabel: '150 × 330 cm',
    areaSqMLabel: areaSqMLabelFromCm(150, 330),
    widthCm: 150,
    lengthCm: 330,
    floorZoneLabel: 'Dining Terrace Balcony',
    imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/13_balcony_1.jpg`,
    plannableRoomId: 'a-balcony',
    markerWorld: cadPxToWorldMetres(730, 608, 1.25),
    cadRectPx: { x1: 684, y1: 496, x2: 776, y2: 721 },
    floorMaterial: 'balcony',
  },
  {
    number: '14',
    id: 'sim-14-balcony-2',
    name: 'Balcony 2',
    dimensionsLabel: 'Glazed East Outlook · Conceptual View',
    areaSqMLabel: 'Conceptual Balcony View',
    floorZoneLabel: 'Bedroom 2 Outlook',
    imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/14_balcony_2.jpg`,
    markerWorld: cadPxToWorldMetres(1505, 810, 1.25),
    cadRectPx: { x1: 1465, y1: 710, x2: 1545, y2: 905 },
    floorMaterial: 'balcony',
    isConceptualDeck: true,
  },
  {
    number: '15',
    id: 'sim-15-balcony-3',
    name: 'Balcony 3',
    dimensionsLabel: 'Glazed West Outlook · Conceptual View',
    areaSqMLabel: 'Conceptual Balcony View',
    floorZoneLabel: 'Bedroom 1 Outlook',
    imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/15_balcony_3.jpg`,
    markerWorld: cadPxToWorldMetres(638, 376, 1.25),
    cadRectPx: { x1: 605, y1: 310, x2: 675, y2: 448 },
    floorMaterial: 'balcony',
    isConceptualDeck: true,
  },
];

/**
 * Exterior perimeter & interior partition walls mapped directly from CAD plate type_a_floors_4_to_12.png.
 * Doorways, archways, and cyan window spans are placed at exact CAD ratios.
 */
export const LUMINA_A1_WALLS: WallSegmentSpec[] = [
  // North Exterior Perimeter (Bed 1, Toilet 1, Wash Area)
  {
    id: 'ext-north',
    x1Px: 678,
    y1Px: 260,
    x2Px: 1378,
    y2Px: 260,
    thicknessCm: 18,
    isExterior: true,
    openings: [
      { tStart: 0.25, tEnd: 0.37, kind: 'window', sillHeightCm: 85, openingTopCm: 225 },
      { tStart: 0.53, tEnd: 0.61, kind: 'window', sillHeightCm: 135, openingTopCm: 225 },
      { tStart: 0.79, tEnd: 0.91, kind: 'window', sillHeightCm: 100, openingTopCm: 225 },
    ],
  },
  // West Exterior Perimeter (Bed 1, Balcony 1, Bed 3, Toilet 3)
  {
    id: 'ext-west-top',
    x1Px: 680,
    y1Px: 260,
    x2Px: 680,
    y2Px: 496,
    thicknessCm: 18,
    isExterior: true,
    openings: [
      { tStart: 0.27, tEnd: 0.72, kind: 'window', sillHeightCm: 15, openingTopCm: 225 },
    ],
  },
  {
    id: 'ext-west-bottom',
    x1Px: 680,
    y1Px: 721,
    x2Px: 680,
    y2Px: 1098,
    thicknessCm: 18,
    isExterior: true,
    openings: [
      { tStart: 0.22, tEnd: 0.55, kind: 'window', sillHeightCm: 85, openingTopCm: 225 },
    ],
  },
  // Toilet 3 South + East walls
  {
    id: 'ext-t3-south',
    x1Px: 678,
    y1Px: 1098,
    x2Px: 792,
    y2Px: 1098,
    thicknessCm: 18,
    isExterior: true,
    openings: [
      { tStart: 0.2, tEnd: 0.72, kind: 'window', sillHeightCm: 135, openingTopCm: 225 },
    ],
  },
  {
    id: 'ext-t3-east',
    x1Px: 792,
    y1Px: 953,
    x2Px: 792,
    y2Px: 1098,
    thicknessCm: 16,
    isExterior: true,
  },
  // South Perimeter across Bed 3 & Living (Main Entry Door at x~1110)
  {
    id: 'ext-south-main',
    x1Px: 678,
    y1Px: 953,
    x2Px: 1164,
    y2Px: 953,
    thicknessCm: 18,
    isExterior: true,
    openings: [
      { tStart: 0.82, tEnd: 0.95, kind: 'door', sillHeightCm: 0, openingTopCm: 215 },
    ],
  },
  // Bed 2 South-West Step & Bay Window South
  {
    id: 'ext-bed2-step-vert',
    x1Px: 1164,
    y1Px: 909,
    x2Px: 1164,
    y2Px: 966,
    thicknessCm: 16,
    isExterior: true,
  },
  {
    id: 'ext-bed2-south',
    x1Px: 1164,
    y1Px: 966,
    x2Px: 1460,
    y2Px: 966,
    thicknessCm: 18,
    isExterior: true,
    openings: [
      { tStart: 0.36, tEnd: 0.88, kind: 'window', sillHeightCm: 80, openingTopCm: 225 },
    ],
  },
  // East Exterior Perimeter (Wash Area + Kitchen + Toilet 2 + Bed 2)
  {
    id: 'ext-east-kitchen',
    x1Px: 1376,
    y1Px: 260,
    x2Px: 1376,
    y2Px: 578,
    thicknessCm: 18,
    isExterior: true,
    openings: [
      { tStart: 0.36, tEnd: 0.94, kind: 'window', sillHeightCm: 95, openingTopCm: 225 },
    ],
  },
  {
    id: 'ext-t2-north',
    x1Px: 1376,
    y1Px: 576,
    x2Px: 1445,
    y2Px: 576,
    thicknessCm: 16,
    isExterior: true,
  },
  {
    id: 'ext-t2-east',
    x1Px: 1445,
    y1Px: 576,
    x2Px: 1445,
    y2Px: 687,
    thicknessCm: 16,
    isExterior: true,
    openings: [
      { tStart: 0.25, tEnd: 0.72, kind: 'window', sillHeightCm: 135, openingTopCm: 225 },
    ],
  },
  {
    id: 'ext-bed2-east',
    x1Px: 1458,
    y1Px: 685,
    x2Px: 1458,
    y2Px: 966,
    thicknessCm: 18,
    isExterior: true,
    openings: [
      { tStart: 0.12, tEnd: 0.65, kind: 'window', sillHeightCm: 15, openingTopCm: 225 },
    ],
  },

  // --- Interior Partitions ---
  // Dining West Sliding Door Wall to Balcony 1
  {
    id: 'int-dining-balcony',
    x1Px: 776,
    y1Px: 492,
    x2Px: 776,
    y2Px: 724,
    thicknessCm: 14,
    openings: [
      { tStart: 0.16, tEnd: 0.84, kind: 'window', sillHeightCm: 10, openingTopCm: 225 },
    ],
  },
  // Bed 1 South Partition (with archway to Dining)
  {
    id: 'int-bed1-south',
    x1Px: 680,
    y1Px: 492,
    x2Px: 1164,
    y2Px: 492,
    thicknessCm: 12,
    openings: [
      { tStart: 0.37, tEnd: 0.54, kind: 'archway', sillHeightCm: 0, openingTopCm: 220 },
    ],
  },
  // Bed 1 East Partition to Dressing 1 & Toilet 1
  {
    id: 'int-bed1-east',
    x1Px: 988,
    y1Px: 260,
    x2Px: 988,
    y2Px: 492,
    thicknessCm: 12,
    openings: [
      { tStart: 0.54, tEnd: 0.88, kind: 'door', sillHeightCm: 0, openingTopCm: 215 },
    ],
  },
  // Dressing 1 / Toilet 1 Divider
  {
    id: 'int-t1-dress1',
    x1Px: 988,
    y1Px: 372,
    x2Px: 1164,
    y2Px: 372,
    thicknessCm: 12,
    openings: [
      { tStart: 0.25, tEnd: 0.62, kind: 'door', sillHeightCm: 0, openingTopCm: 215 },
    ],
  },
  // Central Spine Wall (Toilet 1 / Dress 1 / Dining / Living vs Wash Area / Kitchen / Dress 2 / Bed 2)
  {
    id: 'int-center-spine',
    x1Px: 1164,
    y1Px: 260,
    x2Px: 1164,
    y2Px: 912,
    thicknessCm: 14,
    openings: [
      // Kitchen archway from Dining (y 498..568 -> t ~ 0.36..0.48)
      { tStart: 0.36, tEnd: 0.48, kind: 'archway', sillHeightCm: 0, openingTopCm: 220 },
      // Bed 2 passage from Living/Dining (y 712..785 -> t ~ 0.69..0.81)
      { tStart: 0.69, tEnd: 0.81, kind: 'door', sillHeightCm: 0, openingTopCm: 215 },
    ],
  },
  // Kitchen / Wash Area Half-Arch Divider
  {
    id: 'int-kitchen-warea',
    x1Px: 1164,
    y1Px: 368,
    x2Px: 1376,
    y2Px: 368,
    thicknessCm: 11,
    openings: [
      { tStart: 0.14, tEnd: 0.72, kind: 'archway', sillHeightCm: 0, openingTopCm: 220 },
    ],
  },
  // Kitchen South / Dress 2 & Toilet 2 North Divider
  {
    id: 'int-kitchen-south',
    x1Px: 1164,
    y1Px: 575,
    x2Px: 1376,
    y2Px: 575,
    thicknessCm: 12,
  },
  // Dress 2 / Toilet 2 Divider
  {
    id: 'int-dress2-t2',
    x1Px: 1271,
    y1Px: 575,
    x2Px: 1271,
    y2Px: 684,
    thicknessCm: 11,
    openings: [
      { tStart: 0.22, tEnd: 0.78, kind: 'door', sillHeightCm: 0, openingTopCm: 215 },
    ],
  },
  // Dress 2 & Toilet 2 South Wall to Bed 2
  {
    id: 'int-bed2-north',
    x1Px: 1164,
    y1Px: 684,
    x2Px: 1458,
    y2Px: 684,
    thicknessCm: 12,
    openings: [
      { tStart: 0.08, tEnd: 0.3, kind: 'door', sillHeightCm: 0, openingTopCm: 215 },
    ],
  },
  // Dining / Bed 3 Divider
  {
    id: 'int-dining-bed3',
    x1Px: 680,
    y1Px: 724,
    x2Px: 933,
    y2Px: 724,
    thicknessCm: 12,
  },
  // Living / Bed 3 Divider (with doorway)
  {
    id: 'int-living-bed3',
    x1Px: 933,
    y1Px: 724,
    x2Px: 933,
    y2Px: 953,
    thicknessCm: 12,
    openings: [
      { tStart: 0.06, tEnd: 0.34, kind: 'door', sillHeightCm: 0, openingTopCm: 215 },
    ],
  },
];

function lerpNumber(a: number, b: number, f: number): number {
  return a + (b - a) * f;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerpHex(hexA: string, hexB: string, f: number): string {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const r = Math.round(lerpNumber(r1, r2, f));
  const g = Math.round(lerpNumber(g1, g2, f));
  const b = Math.round(lerpNumber(b1, b2, f));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase()}`;
}

export interface EvaluatedLightingState {
  t: number;
  nearestPresetId: LightingPresetStop['id'];
  nearestPresetLabel: string;
  backgroundHex: string;
  fogHex: string;
  hemiSkyHex: string;
  hemiGroundHex: string;
  hemiIntensity: number;
  sunHex: string;
  sunIntensity: number;
  sunPosition: [number, number, number];
  interiorLightIntensity: number;
  lampEmissiveIntensity: number;
  windowGlowHex: string;
  windowGlowIntensity: number;
  environmentIntensity: number;
  isDarkTheme: boolean;
}

export function evaluateDayNightLighting(rawT: number): EvaluatedLightingState {
  const t = Math.min(1, Math.max(0, rawT));
  let lower = LIGHTING_PRESET_STOPS[0];
  let upper = LIGHTING_PRESET_STOPS[LIGHTING_PRESET_STOPS.length - 1];

  for (let i = 0; i < LIGHTING_PRESET_STOPS.length - 1; i++) {
    const a = LIGHTING_PRESET_STOPS[i];
    const b = LIGHTING_PRESET_STOPS[i + 1];
    if (t >= a.t && t <= b.t) {
      lower = a;
      upper = b;
      break;
    }
  }

  const span = Math.max(0.0001, upper.t - lower.t);
  const f = Math.min(1, Math.max(0, (t - lower.t) / span));

  let nearest = LIGHTING_PRESET_STOPS[0];
  let bestDist = Infinity;
  for (const stop of LIGHTING_PRESET_STOPS) {
    const d = Math.abs(t - stop.t);
    if (d < bestDist) {
      bestDist = d;
      nearest = stop;
    }
  }

  return {
    t,
    nearestPresetId: nearest.id,
    nearestPresetLabel: nearest.label,
    backgroundHex: lerpHex(lower.backgroundHex, upper.backgroundHex, f),
    fogHex: lerpHex(lower.fogHex, upper.fogHex, f),
    hemiSkyHex: lerpHex(lower.hemiSkyHex, upper.hemiSkyHex, f),
    hemiGroundHex: lerpHex(lower.hemiGroundHex, upper.hemiGroundHex, f),
    hemiIntensity: lerpNumber(lower.hemiIntensity, upper.hemiIntensity, f),
    sunHex: lerpHex(lower.sunHex, upper.sunHex, f),
    sunIntensity: lerpNumber(lower.sunIntensity, upper.sunIntensity, f),
    sunPosition: [
      lerpNumber(lower.sunPosition[0], upper.sunPosition[0], f),
      lerpNumber(lower.sunPosition[1], upper.sunPosition[1], f),
      lerpNumber(lower.sunPosition[2], upper.sunPosition[2], f),
    ],
    interiorLightIntensity: lerpNumber(lower.interiorLightIntensity, upper.interiorLightIntensity, f),
    lampEmissiveIntensity: lerpNumber(lower.lampEmissiveIntensity, upper.lampEmissiveIntensity, f),
    windowGlowHex: lerpHex(lower.windowGlowHex, upper.windowGlowHex, f),
    windowGlowIntensity: lerpNumber(lower.windowGlowIntensity, upper.windowGlowIntensity, f),
    environmentIntensity: lerpNumber(lower.environmentIntensity, upper.environmentIntensity, f),
    isDarkTheme: t >= 0.78,
  };
}
