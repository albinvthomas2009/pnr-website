import type { LuminaA1FloorCode } from './lumina3DArchitecture';

export type BuildingLevelId =
  | 'basement'
  | 'ground'
  | '01'
  | '02'
  | '03'
  | '04'
  | '05'
  | '06'
  | '07'
  | '08'
  | '09'
  | '10'
  | '11'
  | '12'
  | 'terrace';

export interface BuildingFloorSpec {
  id: BuildingLevelId;
  shortCode: string;
  label: string;
  configurationsSummary: string;
  keySpacesSummary: string;
  hasLuminaA1Cutaway: boolean;
  a1FloorCode?: LuminaA1FloorCode;
  planPdfUrl: string;
  /** Structural center Y in metres inside the 3D tower model. */
  centerY: number;
  /** Structural slab-to-slab height in metres. */
  heightM: number;
  /** World anchor on the tower corner for 3D-projected hover/selection labels. */
  labelAnchorWorld: [number, number, number];
}

export const FLOOR_HEIGHT_M = 2.65;
export const GROUND_HEIGHT_M = 3.2;
export const BASEMENT_HEIGHT_M = 1.1;

function createBuildingFloors(): BuildingFloorSpec[] {
  const levels: BuildingFloorSpec[] = [];

  // Basement plinth (semi-submerged podium base at y = 0..1.1m)
  levels.push({
    id: 'basement',
    shortCode: 'B1',
    label: 'Basement',
    configurationsSummary: 'Sub-surface Parking & Utilities',
    keySpacesSummary: '18 Four-Wheeler, 26 Two-Wheeler, 50,217 Ltr Water Tank & Fire Pump',
    hasLuminaA1Cutaway: false,
    planPdfUrl: `${import.meta.env.BASE_URL}assets/lumina/plans/basement_floor.pdf`,
    centerY: BASEMENT_HEIGHT_M / 2,
    heightM: BASEMENT_HEIGHT_M,
    labelAnchorWorld: [6.8, BASEMENT_HEIGHT_M * 0.65, 6.2],
  });

  // Ground Floor arrival & parking podium
  const groundBottom = BASEMENT_HEIGHT_M;
  levels.push({
    id: 'ground',
    shortCode: 'G',
    label: 'Ground Floor',
    configurationsSummary: 'Arrival Lobby, Recreation & Parking',
    keySpacesSummary: '34.66 sq.m Recreation, 16 Four-Wheeler, 7 Two-Wheeler & EV Charger Bay',
    hasLuminaA1Cutaway: false,
    planPdfUrl: `${import.meta.env.BASE_URL}assets/lumina/plans/ground_floor.pdf`,
    centerY: groundBottom + GROUND_HEIGHT_M / 2,
    heightM: GROUND_HEIGHT_M,
    labelAnchorWorld: [6.8, groundBottom + GROUND_HEIGHT_M * 0.55, 6.2],
  });

  // 12 Residential Floors (01 .. 12)
  const residentialBaseY = groundBottom + GROUND_HEIGHT_M;
  const floorCodes: Array<{
    id: BuildingLevelId;
    code: string;
    a1Floor?: LuminaA1FloorCode;
    config: string;
    spaces: string;
    pdf: string;
  }> = [
    {
      id: '01',
      code: '01',
      config: 'Gymnasium · Type B (3 BHK) · Type C (First Floor V1 & V2)',
      spaces: '25.18 sq.m Gym & Recreation + Documented Type B & Type C Plans',
      pdf: `${import.meta.env.BASE_URL}assets/lumina/plans/first_floor_recreation.pdf`,
    },
    {
      id: '02',
      code: '02',
      config: 'Type B (3 BHK) · Type C (Floors 2–11 & 2–3)',
      spaces: 'Documented Type B (1,925 sq.ft) & Type C (1,009 / 1,343 sq.ft) Layouts',
      pdf: `${import.meta.env.BASE_URL}assets/lumina/plans/type_c_typical_2_to_3.pdf`,
    },
    {
      id: '03',
      code: '03',
      config: 'Type B (3 BHK) · Type C (Floors 2–11 & 2–3)',
      spaces: 'Documented Type B (1,925 sq.ft) & Type C (1,009 / 1,343 sq.ft) Layouts',
      pdf: `${import.meta.env.BASE_URL}assets/lumina/plans/type_c_typical_2_to_3.pdf`,
    },
  ];

  const a1Floors: LuminaA1FloorCode[] = ['04', '05', '06', '07', '08', '09', '10', '11', '12'];
  for (const fc of a1Floors) {
    const isTop = fc === '12';
    floorCodes.push({
      id: fc,
      code: fc,
      a1Floor: fc,
      config: isTop
        ? 'THE LUMINA — A(1) · Type B · 78 sq.m Sky Recreation'
        : 'THE LUMINA — A(1) (3 BHK) · Type B · Type C',
      spaces: isTop
        ? 'THE LUMINA — A(1) 3D Interior + 78 sq.m Indoor Recreation Hall'
        : '1,141 sq.ft Carpet · 1,610 sq.ft Super Built-Up · 3D Cutaway Ready',
      pdf: isTop
        ? `${import.meta.env.BASE_URL}assets/lumina/plans/twelfth_floor_recreation.pdf`
        : `${import.meta.env.BASE_URL}assets/lumina/plans/type_a_floors_4_to_12.pdf`,
    });
  }

  floorCodes.forEach((item, index) => {
    const bottomY = residentialBaseY + index * FLOOR_HEIGHT_M;
    levels.push({
      id: item.id,
      shortCode: item.code,
      label: `Floor ${item.code}`,
      configurationsSummary: item.config,
      keySpacesSummary: item.spaces,
      hasLuminaA1Cutaway: Boolean(item.a1Floor),
      a1FloorCode: item.a1Floor,
      planPdfUrl: item.pdf,
      centerY: bottomY + FLOOR_HEIGHT_M / 2,
      heightM: FLOOR_HEIGHT_M,
      labelAnchorWorld: [6.8, bottomY + FLOOR_HEIGHT_M * 0.52, 6.2],
    });
  });

  // Terrace Floor (open recreation deck + 25,000 Ltrs Solar Water Heater)
  const terraceBottomY = residentialBaseY + floorCodes.length * FLOOR_HEIGHT_M;
  levels.push({
    id: 'terrace',
    shortCode: 'T',
    label: 'Terrace Level',
    configurationsSummary: 'Open Terrace Recreation & Solar Deck',
    keySpacesSummary: '78 sq.m Open Recreation, 25,000 Ltrs Solar Water Heater & Bio Bins',
    hasLuminaA1Cutaway: false,
    planPdfUrl: `${import.meta.env.BASE_URL}assets/lumina/plans/terrace_floor.pdf`,
    centerY: terraceBottomY + 1.2,
    heightM: 2.4,
    labelAnchorWorld: [6.8, terraceBottomY + 1.1, 6.2],
  });

  return levels;
}

export const LUMINA_BUILDING_LEVELS: BuildingFloorSpec[] = createBuildingFloors();

export const LUMINA_RESIDENTIAL_FLOORS: BuildingFloorSpec[] = LUMINA_BUILDING_LEVELS.filter(
  (level) => level.id !== 'basement' && level.id !== 'ground' && level.id !== 'terrace'
);

export function findBuildingLevelById(id: string | null | undefined): BuildingFloorSpec | undefined {
  if (!id) return undefined;
  return LUMINA_BUILDING_LEVELS.find((l) => l.id === id);
}

export function isLuminaA1EligibleFloor(levelId: string | null | undefined): boolean {
  return Boolean(findBuildingLevelById(levelId)?.hasLuminaA1Cutaway);
}
