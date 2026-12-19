/**
 * ============================================================================
 * THE LUMINA — TYPE A(1) 3-BHK APARTMENT COORDINATE LAYOUT DATA
 * ============================================================================
 * Architectural Source: /public/assets/lumina/plans/type_a_floors_4_to_12.pdf
 * Cad Reference Render: /public/assets/lumina/plans/renders/type_a_floors_4_to_12.png
 *
 * Certified RERA Statistics Printed on Drawing:
 *  - Carpet Area: 1,141 sq. ft. (106.00 sq. m)
 *  - Exclusive Balcony Area: 53 sq. ft. (4.92 sq. m — matches Balcony 1: 150 × 330 cm)
 *  - Plinth Area: 1,287 sq. ft. (119.57 sq. m)
 *  - Super Built-up Area: 1,610 sq. ft. (149.57 sq. m)
 *  - Floor Range: Typical Floors 04 to 12
 *
 * Classification Policy (Traceable & Honest):
 *  - 'verified-from-drawing': Explicitly printed numeric dimension or certified area on PDF.
 *  - 'verified-symbol-on-drawing': Wall/opening/feature symbol visible on CAD sheet (without printed numerals).
 *  - 'provisional-scaled-from-cad': X/Y coordinates scaled proportionally from CAD geometry (~1.48 cm/px) because global coordinates are not printed.
 *  - 'provisional-assumption': Modelling assumptions (280 cm ceiling height, 20 cm/12 cm wall thickness, opening widths/sills/headers) pending structural drawings.
 *  - 'provisional-requires-verification': Unlabelled exterior features (Balcony 2 & Balcony 3 dashed projections) requiring architectural verification.
 *
 * Coordinate System Specification:
 *  - Units: Centimetres (cm)
 *  - Origin (0, 0): Top-left margin outside North-West exterior corner
 *  - Positive X (+X): Left-to-right across the CAD sheet (Plan-East; True CAD Compass: South)
 *  - Positive Y (+Y): Top-to-bottom down the CAD sheet (Plan-South; True CAD Compass: West)
 * ============================================================================
 */

export type VerificationStatus =
  | 'verified-from-drawing'
  | 'verified-symbol-on-drawing'
  | 'provisional-scaled-from-cad'
  | 'provisional-assumption'
  | 'provisional-requires-verification';

export interface Point2D {
  x: number;
  y: number;
}

export interface Rect2D {
  x: number;
  y: number;
  width: number;
  length: number;
}

export interface DimensionSpec {
  /** Width in centimetres along horizontal plan axis. */
  widthCm: number;
  /** Length in centimetres along vertical plan axis. */
  lengthCm: number;
  /** Exact printed label appearing on the architectural CAD drawing, if present. */
  printedLabel?: string;
  /** Area in square metres calculated from width and length. */
  areaSqM: number;
  /** Area in square feet calculated from areaSqM (1 sq.m = 10.7639104 sq.ft). */
  areaSqFt: number;
  /** Verification status of the width/length numbers. */
  status: VerificationStatus;
  /** Notes explaining source or architectural verification requirements. */
  verificationNotes: string;
}

export type RoomCategory =
  | 'living'
  | 'dining'
  | 'bedroom'
  | 'kitchen'
  | 'utility'
  | 'toilet'
  | 'dressing'
  | 'balcony';

export type FeatureClassification =
  | 'confirmed-interior-space'
  | 'confirmed-balcony'
  | 'provisional-exterior-projection';

export interface RoomSpaceSpec {
  /** Canonical ID (e.g., 'room-01-living'). */
  id: string;
  /** Standard number string ('01' to '15'). */
  number: string;
  /** Human-readable room name as listed in the specification. */
  name: string;
  /** Functional category. */
  category: RoomCategory;
  /** Architectural distinction between confirmed spaces and provisional facade projections. */
  featureClassification: FeatureClassification;
  /** Architectural dimensions in centimetres. */
  dimensions: DimensionSpec;
  /** 2D axis-aligned bounding box in cm (scaled proportionally from CAD). */
  bounds: Rect2D;
  /** Polygon vertices defining the room boundary in cm. */
  polygon: Point2D[];
  /** Explicit status for X/Y coordinate placement (never claimed as printed coordinates). */
  coordinatePlacementStatus: 'provisional-scaled-from-cad';
  /** Recommended anchor point for blueprint text labels. */
  labelPosition: Point2D;
  /** Modelling assumption for clear floor-to-ceiling height in cm. */
  clearHeightCm: number;
  /** Explicit verification status for ceiling height (always provisional until section drawing supplied). */
  clearHeightStatus: 'provisional-assumption';
  clearHeightNotes: string;
  /** Reference image asset from /public/assets/lumina/rooms/a1/. */
  imageUrl: string;
  /** Overall room specification verification status. */
  status: VerificationStatus;
}

export type WallOpeningKind =
  | 'door'
  | 'window'
  | 'ventilator'
  | 'sliding-door'
  | 'archway'
  | 'parapet';

export interface WallOpeningSpec {
  id: string;
  kind: WallOpeningKind;
  wallId: string;
  /** Start coordinate along the wall centerline in cm. */
  start: Point2D;
  /** End coordinate along the wall centerline in cm. */
  end: Point2D;
  /** Provisional clear opening width in centimetres (not printed on PDF). */
  widthCm: number;
  /** Provisional window sill height above finished floor level in cm (0 for doors). */
  sillHeightCm: number;
  /** Provisional opening header height above finished floor level in cm. */
  openingTopCm: number;
  /** Door swing direction in plan-view directions. */
  swingDirection?:
    | 'north-hinge-west'
    | 'north-hinge-east'
    | 'south-hinge-west'
    | 'south-hinge-east'
    | 'east-hinge-north'
    | 'east-hinge-south'
    | 'west-hinge-north'
    | 'west-hinge-south'
    | 'sliding'
    | 'open';
  /** Status of opening existence and wall placement (from CAD symbol). */
  positionStatus: 'verified-symbol-on-drawing';
  /** Status of numeric width, sill height, and header height (never printed on PDF). */
  dimensionsStatus: 'provisional-assumption';
  verificationNotes: string;
}

export type WallKind = 'exterior' | 'interior-partition' | 'non-structural-alcove';

export interface WallSegmentSpec {
  id: string;
  name: string;
  start: Point2D;
  end: Point2D;
  thicknessCm: number;
  /** Wall thickness is a modelling assumption (not printed on floor plan PDF). */
  thicknessStatus: 'provisional-assumption';
  thicknessNotes: string;
  /** Wall placement/topology comes from visual CAD inspection. */
  placementStatus: 'provisional-scaled-from-cad';
  isExterior: boolean;
  wallKind?: WallKind;
  openings: WallOpeningSpec[];
}

export interface ArchitecturalDetailFeature {
  id: string;
  kind: 'counter-line' | 'shaft-nib';
  label: string;
  points: Point2D[];
  status: 'provisional-scaled-from-cad';
  notes: string;
}

export interface ApartmentBoundary {
  /** Provisional scaled exterior footprint polygon derived from CAD geometry (in cm). */
  polygon: Point2D[];
  /** Bounding box of the scaled coordinate canvas (NOT an architecturally measured overall dimension). */
  boundingBox: Rect2D;
  overallDimensionsStatus: 'provisional-scaled-from-cad';
  overallDimensionsNotes: string;
  /** Certified area values printed explicitly in the PDF title table. */
  reraCarpetSqFt: number;
  exclusiveBalconySqFt: number;
  plinthSqFt: number;
  superBuiltUpSqFt: number;
  certifiedAreasStatus: 'verified-from-drawing';
}

export interface TypeA1FloorPlanData {
  metadata: {
    projectName: string;
    unitType: string;
    variantCode: string;
    bhk: string;
    floorRange: string;
    architecturalDrawingPdf: string;
    architecturalDrawingPng: string;
    unitOfMeasure: 'centimetres';
    cadScaleNote: string;
    planViewOrientation: {
      top: string;
      right: string;
      bottom: string;
      left: string;
    };
    drawingCompassOrientation: {
      note: string;
      top: string;
      right: string;
      bottom: string;
      left: string;
    };
  };
  boundary: ApartmentBoundary;
  rooms: RoomSpaceSpec[];
  walls: WallSegmentSpec[];
  doors: WallOpeningSpec[];
  windows: WallOpeningSpec[];
  architecturalDetails?: ArchitecturalDetailFeature[];
  verificationChecklist: {
    item: string;
    category: 'room-dimension' | 'coordinate-placement' | 'architectural-assumption' | 'exterior-feature' | 'opening' | 'orientation';
    location: string;
    currentValue: string;
    notes: string;
    status: VerificationStatus;
  }[];
}

const SQM_TO_SQFT = 10.7639104;
function calcAreaSqM(wCm: number, lCm: number): number {
  return Number(((wCm * lCm) / 10000).toFixed(4));
}
function calcAreaSqFt(areaSqM: number): number {
  return Number((areaSqM * SQM_TO_SQFT).toFixed(2));
}

/**
 * Provisional wall thickness modelling assumptions (cm).
 * NOTE: The supplied 2D marketing floor plan PDF does not print wall thicknesses.
 * On the CAD render, exterior walls scale to ~15 cm (10 px) and interior walls to ~10–12 cm (7 px).
 * Retaining 20 cm exterior and 12 cm interior as provisional assumptions pending structural drawings.
 */
export const WALL_THICKNESS = {
  EXTERIOR: 20,
  INTERIOR: 12,
  CHASE: 15,
  STATUS: 'provisional-assumption' as const,
  NOTES:
    'Provisional modelling assumption: wall thicknesses are not printed on type_a_floors_4_to_12.pdf. Pending structural/masonry schedule.',
};

export const CLEAR_CEILING_HEIGHT = {
  VALUE_CM: 280,
  STATUS: 'provisional-assumption' as const,
  NOTES:
    'Provisional modelling assumption (280 cm / 2.80 m): floor-to-ceiling height is not supplied in the 2D floor plan PDF.',
};

/**
 * Central Structural / Partition Spine X-Coordinates (cm):
 * - West main exterior wall centerline: x = 90 (outer face x = 80, inner face x = 100)
 * - Central West-East spine wall centerline: x = 808 (left inner face x = 802, right inner face x = 814)
 *   - Bed 1 (100..540) + wall (540..552) + Toilet 1 (552..802) = 802
 *   - Balcony 1 (85..235) + sliding wall (235..247) + Dining (247..802) = 802
 *   - Bed 3 (100..460) + wall (460..472) + Living (472..802) = 802
 */
export const TYPE_A1_ROOMS: RoomSpaceSpec[] = [
  // 01. Living Room
  {
    id: 'room-01-living',
    number: '01',
    name: 'Living Room',
    category: 'living',
    featureClassification: 'confirmed-interior-space',
    dimensions: {
      widthCm: 330,
      lengthCm: 340,
      printedLabel: '330 × 340 cm',
      areaSqM: calcAreaSqM(330, 340),
      areaSqFt: calcAreaSqFt(calcAreaSqM(330, 340)),
      status: 'verified-from-drawing',
      verificationNotes: 'Explicitly printed on CAD drawing: LIVING 330x340',
    },
    bounds: { x: 472, y: 754, width: 330, length: 340 },
    polygon: [
      { x: 472, y: 754 },
      { x: 802, y: 754 },
      { x: 802, y: 1094 },
      { x: 472, y: 1094 },
    ],
    coordinatePlacementStatus: 'provisional-scaled-from-cad',
    labelPosition: { x: 637, y: 924 },
    clearHeightCm: CLEAR_CEILING_HEIGHT.VALUE_CM,
    clearHeightStatus: CLEAR_CEILING_HEIGHT.STATUS,
    clearHeightNotes: CLEAR_CEILING_HEIGHT.NOTES,
    imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/01_living_room.jpg`,
    status: 'verified-from-drawing',
  },

  // 02. Dining Room
  {
    id: 'room-02-dining',
    number: '02',
    name: 'Dining Room',
    category: 'dining',
    featureClassification: 'confirmed-interior-space',
    dimensions: {
      widthCm: 555,
      lengthCm: 330,
      printedLabel: '555 × 330 cm',
      areaSqM: calcAreaSqM(555, 330),
      areaSqFt: calcAreaSqFt(calcAreaSqM(555, 330)),
      status: 'verified-from-drawing',
      verificationNotes: 'Explicitly printed on CAD drawing: DINING 555x330',
    },
    bounds: { x: 247, y: 422, width: 555, length: 330 },
    polygon: [
      { x: 247, y: 422 },
      { x: 802, y: 422 },
      { x: 802, y: 752 },
      { x: 247, y: 752 },
    ],
    coordinatePlacementStatus: 'provisional-scaled-from-cad',
    labelPosition: { x: 525, y: 587 },
    clearHeightCm: CLEAR_CEILING_HEIGHT.VALUE_CM,
    clearHeightStatus: CLEAR_CEILING_HEIGHT.STATUS,
    clearHeightNotes: CLEAR_CEILING_HEIGHT.NOTES,
    imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/02_dining_room.jpg`,
    status: 'verified-from-drawing',
  },

  // 03. Bedroom 1 (Plan North-West)
  {
    id: 'room-03-bedroom-1',
    number: '03',
    name: 'Bedroom 1',
    category: 'bedroom',
    featureClassification: 'confirmed-interior-space',
    dimensions: {
      widthCm: 440,
      lengthCm: 330,
      printedLabel: '440 × 330 cm',
      areaSqM: calcAreaSqM(440, 330),
      areaSqFt: calcAreaSqFt(calcAreaSqM(440, 330)),
      status: 'verified-from-drawing',
      verificationNotes: 'Explicitly printed on CAD drawing: BED 440x330',
    },
    bounds: { x: 100, y: 80, width: 440, length: 330 },
    polygon: [
      { x: 100, y: 80 },
      { x: 540, y: 80 },
      { x: 540, y: 410 },
      { x: 100, y: 410 },
    ],
    coordinatePlacementStatus: 'provisional-scaled-from-cad',
    labelPosition: { x: 320, y: 245 },
    clearHeightCm: CLEAR_CEILING_HEIGHT.VALUE_CM,
    clearHeightStatus: CLEAR_CEILING_HEIGHT.STATUS,
    clearHeightNotes: CLEAR_CEILING_HEIGHT.NOTES,
    imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/03_bedroom_1.jpg`,
    status: 'verified-from-drawing',
  },

  // 04. Bedroom 2 (Plan South-East)
  {
    id: 'room-04-bedroom-2',
    number: '04',
    name: 'Bedroom 2',
    category: 'bedroom',
    featureClassification: 'confirmed-interior-space',
    dimensions: {
      widthCm: 420,
      lengthCm: 330,
      printedLabel: '420 × 330 cm',
      areaSqM: calcAreaSqM(420, 330),
      areaSqFt: calcAreaSqFt(calcAreaSqM(420, 330)),
      status: 'verified-from-drawing',
      verificationNotes:
        'Explicitly printed on CAD drawing: BED 420x330. South side features an unlabelled wardrobe recess (~58 cm deep) aligning with Living south wall.',
    },
    bounds: { x: 814, y: 706, width: 420, length: 330 },
    polygon: [
      { x: 814, y: 706 },
      { x: 1234, y: 706 },
      { x: 1234, y: 1036 },
      { x: 814, y: 1036 },
    ],
    coordinatePlacementStatus: 'provisional-scaled-from-cad',
    labelPosition: { x: 1024, y: 871 },
    clearHeightCm: CLEAR_CEILING_HEIGHT.VALUE_CM,
    clearHeightStatus: CLEAR_CEILING_HEIGHT.STATUS,
    clearHeightNotes: CLEAR_CEILING_HEIGHT.NOTES,
    imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/04_bedroom_2.jpg`,
    status: 'verified-from-drawing',
  },

  // 05. Bedroom 3 (Plan South-West)
  {
    id: 'room-05-bedroom-3',
    number: '05',
    name: 'Bedroom 3',
    category: 'bedroom',
    featureClassification: 'confirmed-interior-space',
    dimensions: {
      widthCm: 360,
      lengthCm: 330,
      printedLabel: '360 × 330 cm',
      areaSqM: calcAreaSqM(360, 330),
      areaSqFt: calcAreaSqFt(calcAreaSqM(360, 330)),
      status: 'verified-from-drawing',
      verificationNotes: 'Explicitly printed on CAD drawing: BED 360x330',
    },
    bounds: { x: 100, y: 764, width: 360, length: 330 },
    polygon: [
      { x: 100, y: 764 },
      { x: 460, y: 764 },
      { x: 460, y: 1094 },
      { x: 100, y: 1094 },
    ],
    coordinatePlacementStatus: 'provisional-scaled-from-cad',
    labelPosition: { x: 280, y: 929 },
    clearHeightCm: CLEAR_CEILING_HEIGHT.VALUE_CM,
    clearHeightStatus: CLEAR_CEILING_HEIGHT.STATUS,
    clearHeightNotes: CLEAR_CEILING_HEIGHT.NOTES,
    imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/05_bedroom_3.jpg`,
    status: 'verified-from-drawing',
  },

  // 06. Kitchen (Plan North-East)
  {
    id: 'room-06-kitchen',
    number: '06',
    name: 'Kitchen',
    category: 'kitchen',
    featureClassification: 'confirmed-interior-space',
    dimensions: {
      widthCm: 300,
      lengthCm: 290,
      printedLabel: '300 × 290 cm',
      areaSqM: calcAreaSqM(300, 290),
      areaSqFt: calcAreaSqFt(calcAreaSqM(300, 290)),
      status: 'verified-from-drawing',
      verificationNotes: 'Explicitly printed on CAD drawing: KITCHEN 300x290',
    },
    bounds: { x: 814, y: 242, width: 300, length: 290 },
    polygon: [
      { x: 814, y: 242 },
      { x: 1114, y: 242 },
      { x: 1114, y: 532 },
      { x: 814, y: 532 },
    ],
    coordinatePlacementStatus: 'provisional-scaled-from-cad',
    labelPosition: { x: 964, y: 387 },
    clearHeightCm: CLEAR_CEILING_HEIGHT.VALUE_CM,
    clearHeightStatus: CLEAR_CEILING_HEIGHT.STATUS,
    clearHeightNotes: CLEAR_CEILING_HEIGHT.NOTES,
    imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/06_kitchen.jpg`,
    status: 'verified-from-drawing',
  },

  // 07. Working Area (Plan North-East Utility)
  {
    id: 'room-07-working-area',
    number: '07',
    name: 'Working Area',
    category: 'utility',
    featureClassification: 'confirmed-interior-space',
    dimensions: {
      widthCm: 300,
      lengthCm: 150,
      printedLabel: '300 × 150 cm',
      areaSqM: calcAreaSqM(300, 150),
      areaSqFt: calcAreaSqFt(calcAreaSqM(300, 150)),
      status: 'verified-from-drawing',
      verificationNotes: 'Explicitly printed on CAD drawing: W/AREA 300x150',
    },
    bounds: { x: 814, y: 80, width: 300, length: 150 },
    polygon: [
      { x: 814, y: 80 },
      { x: 1114, y: 80 },
      { x: 1114, y: 230 },
      { x: 814, y: 230 },
    ],
    coordinatePlacementStatus: 'provisional-scaled-from-cad',
    labelPosition: { x: 964, y: 155 },
    clearHeightCm: CLEAR_CEILING_HEIGHT.VALUE_CM,
    clearHeightStatus: CLEAR_CEILING_HEIGHT.STATUS,
    clearHeightNotes: CLEAR_CEILING_HEIGHT.NOTES,
    imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/07_working_area.jpg`,
    status: 'verified-from-drawing',
  },

  // 08. Toilet 1 (Ensuite · Bedroom 1)
  {
    id: 'room-08-toilet-1',
    number: '08',
    name: 'Toilet 1',
    category: 'toilet',
    featureClassification: 'confirmed-interior-space',
    dimensions: {
      widthCm: 250,
      lengthCm: 150,
      printedLabel: '250 × 150 cm',
      areaSqM: calcAreaSqM(250, 150),
      areaSqFt: calcAreaSqFt(calcAreaSqM(250, 150)),
      status: 'verified-from-drawing',
      verificationNotes: 'Explicitly printed on CAD drawing: TOILET 250x150',
    },
    bounds: { x: 552, y: 80, width: 250, length: 150 },
    polygon: [
      { x: 552, y: 80 },
      { x: 802, y: 80 },
      { x: 802, y: 230 },
      { x: 552, y: 230 },
    ],
    coordinatePlacementStatus: 'provisional-scaled-from-cad',
    labelPosition: { x: 677, y: 155 },
    clearHeightCm: CLEAR_CEILING_HEIGHT.VALUE_CM,
    clearHeightStatus: CLEAR_CEILING_HEIGHT.STATUS,
    clearHeightNotes: CLEAR_CEILING_HEIGHT.NOTES,
    imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/08_toilet_1.jpg`,
    status: 'verified-from-drawing',
  },

  // 09. Toilet 2 (Ensuite · Bedroom 2)
  {
    id: 'room-09-toilet-2',
    number: '09',
    name: 'Toilet 2',
    category: 'toilet',
    featureClassification: 'confirmed-interior-space',
    dimensions: {
      widthCm: 240,
      lengthCm: 150,
      printedLabel: '240 × 150 cm',
      areaSqM: calcAreaSqM(240, 150),
      areaSqFt: calcAreaSqFt(calcAreaSqM(240, 150)),
      status: 'verified-from-drawing',
      verificationNotes: 'Explicitly printed on CAD drawing: TOILET 240x150',
    },
    bounds: { x: 971, y: 544, width: 240, length: 150 },
    polygon: [
      { x: 971, y: 544 },
      { x: 1211, y: 544 },
      { x: 1211, y: 694 },
      { x: 971, y: 694 },
    ],
    coordinatePlacementStatus: 'provisional-scaled-from-cad',
    labelPosition: { x: 1091, y: 619 },
    clearHeightCm: CLEAR_CEILING_HEIGHT.VALUE_CM,
    clearHeightStatus: CLEAR_CEILING_HEIGHT.STATUS,
    clearHeightNotes: CLEAR_CEILING_HEIGHT.NOTES,
    imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/09_toilet_2.jpg`,
    status: 'verified-from-drawing',
  },

  // 10. Toilet 3 (Ensuite · Bedroom 3)
  {
    id: 'room-10-toilet-3',
    number: '10',
    name: 'Toilet 3',
    category: 'toilet',
    featureClassification: 'confirmed-interior-space',
    dimensions: {
      widthCm: 150,
      lengthCm: 205,
      printedLabel: '150 × 205 cm',
      areaSqM: calcAreaSqM(150, 205),
      areaSqFt: calcAreaSqFt(calcAreaSqM(150, 205)),
      status: 'verified-from-drawing',
      verificationNotes: 'Explicitly printed on CAD drawing: TOILET 150x205',
    },
    bounds: { x: 100, y: 1106, width: 150, length: 205 },
    polygon: [
      { x: 100, y: 1106 },
      { x: 250, y: 1106 },
      { x: 250, y: 1311 },
      { x: 100, y: 1311 },
    ],
    coordinatePlacementStatus: 'provisional-scaled-from-cad',
    labelPosition: { x: 175, y: 1208 },
    clearHeightCm: CLEAR_CEILING_HEIGHT.VALUE_CM,
    clearHeightStatus: CLEAR_CEILING_HEIGHT.STATUS,
    clearHeightNotes: CLEAR_CEILING_HEIGHT.NOTES,
    imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/10_toilet_3.jpg`,
    status: 'verified-from-drawing',
  },

  // 11. Dressing Room 1 (Ensuite · Bedroom 1)
  {
    id: 'room-11-dressing-1',
    number: '11',
    name: 'Dressing Room 1',
    category: 'dressing',
    featureClassification: 'confirmed-interior-space',
    dimensions: {
      widthCm: 190,
      lengthCm: 115,
      printedLabel: '190 × 115 cm',
      areaSqM: calcAreaSqM(190, 115),
      areaSqFt: calcAreaSqFt(calcAreaSqM(190, 115)),
      status: 'verified-from-drawing',
      verificationNotes:
        'Explicitly printed on CAD drawing: DRESS 190x115. Opens directly from Bedroom 1 east passage; flanked by built-in wardrobe & Dining wash-basin alcove to the south.',
    },
    bounds: { x: 552, y: 242, width: 190, length: 115 },
    polygon: [
      { x: 552, y: 242 },
      { x: 742, y: 242 },
      { x: 742, y: 357 },
      { x: 552, y: 357 },
    ],
    coordinatePlacementStatus: 'provisional-scaled-from-cad',
    labelPosition: { x: 647, y: 299 },
    clearHeightCm: CLEAR_CEILING_HEIGHT.VALUE_CM,
    clearHeightStatus: CLEAR_CEILING_HEIGHT.STATUS,
    clearHeightNotes: CLEAR_CEILING_HEIGHT.NOTES,
    imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/11_dressing_room_1.jpg`,
    status: 'verified-from-drawing',
  },

  // 12. Dressing Room 2 (Ensuite · Bedroom 2)
  {
    id: 'room-12-dressing-2',
    number: '12',
    name: 'Dressing Room 2',
    category: 'dressing',
    featureClassification: 'confirmed-interior-space',
    dimensions: {
      widthCm: 145,
      lengthCm: 150,
      printedLabel: '145 × 150 cm',
      areaSqM: calcAreaSqM(145, 150),
      areaSqFt: calcAreaSqFt(calcAreaSqM(145, 150)),
      status: 'verified-from-drawing',
      verificationNotes: 'Explicitly printed on CAD drawing: DRESS 145x150',
    },
    bounds: { x: 814, y: 544, width: 145, length: 150 },
    polygon: [
      { x: 814, y: 544 },
      { x: 959, y: 544 },
      { x: 959, y: 694 },
      { x: 814, y: 694 },
    ],
    coordinatePlacementStatus: 'provisional-scaled-from-cad',
    labelPosition: { x: 886, y: 619 },
    clearHeightCm: CLEAR_CEILING_HEIGHT.VALUE_CM,
    clearHeightStatus: CLEAR_CEILING_HEIGHT.STATUS,
    clearHeightNotes: CLEAR_CEILING_HEIGHT.NOTES,
    imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/12_dressing_room_2.jpg`,
    status: 'verified-from-drawing',
  },

  // 13. Balcony 1 (Dining Terrace Balcony — Confirmed Exclusive Balcony)
  {
    id: 'room-13-balcony-1',
    number: '13',
    name: 'Balcony 1',
    category: 'balcony',
    featureClassification: 'confirmed-balcony',
    dimensions: {
      widthCm: 150,
      lengthCm: 330,
      printedLabel: '150 × 330 cm',
      areaSqM: calcAreaSqM(150, 330),
      areaSqFt: calcAreaSqFt(calcAreaSqM(150, 330)),
      status: 'verified-from-drawing',
      verificationNotes:
        'Explicitly printed on CAD drawing: BALCONY 150x330 (4.95 sq.m / 53.28 sq.ft). Matches the certified 53 sq. ft. Exclusive Balcony Area printed on the PDF.',
    },
    bounds: { x: 85, y: 422, width: 150, length: 330 },
    polygon: [
      { x: 85, y: 422 },
      { x: 235, y: 422 },
      { x: 235, y: 752 },
      { x: 85, y: 752 },
    ],
    coordinatePlacementStatus: 'provisional-scaled-from-cad',
    labelPosition: { x: 160, y: 587 },
    clearHeightCm: CLEAR_CEILING_HEIGHT.VALUE_CM,
    clearHeightStatus: CLEAR_CEILING_HEIGHT.STATUS,
    clearHeightNotes: CLEAR_CEILING_HEIGHT.NOTES,
    imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/13_balcony_1.jpg`,
    status: 'verified-from-drawing',
  },

  // 14. Balcony 2 (Provisional Exterior Projection outside Bed 2 East Window)
  {
    id: 'room-14-balcony-2',
    number: '14',
    name: 'Balcony 2',
    category: 'balcony',
    featureClassification: 'provisional-exterior-projection',
    dimensions: {
      widthCm: 70,
      lengthCm: 285,
      printedLabel: 'Provisional ~70 × 285 cm*',
      areaSqM: calcAreaSqM(70, 285),
      areaSqFt: calcAreaSqFt(calcAreaSqM(70, 285)),
      status: 'provisional-requires-verification',
      verificationNotes:
        'Requires architectural verification: shown on the CAD sheet only as an unlabelled dashed exterior facade projection / window sunshade outside Bedroom 2 (Plan-East). Not included in the certified 53 sq. ft. Exclusive Balcony Area.',
    },
    bounds: { x: 1254, y: 716, width: 70, length: 285 },
    polygon: [
      { x: 1254, y: 716 },
      { x: 1324, y: 716 },
      { x: 1324, y: 1001 },
      { x: 1254, y: 1001 },
    ],
    coordinatePlacementStatus: 'provisional-scaled-from-cad',
    labelPosition: { x: 1289, y: 858 },
    clearHeightCm: CLEAR_CEILING_HEIGHT.VALUE_CM,
    clearHeightStatus: CLEAR_CEILING_HEIGHT.STATUS,
    clearHeightNotes: CLEAR_CEILING_HEIGHT.NOTES,
    imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/14_balcony_2.jpg`,
    status: 'provisional-requires-verification',
  },

  // 15. Balcony 3 (Provisional Exterior Projection outside Bed 1 West Window)
  {
    id: 'room-15-balcony-3',
    number: '15',
    name: 'Balcony 3',
    category: 'balcony',
    featureClassification: 'provisional-exterior-projection',
    dimensions: {
      widthCm: 60,
      lengthCm: 200,
      printedLabel: 'Provisional ~60 × 200 cm*',
      areaSqM: calcAreaSqM(60, 200),
      areaSqFt: calcAreaSqFt(calcAreaSqM(60, 200)),
      status: 'provisional-requires-verification',
      verificationNotes:
        'Requires architectural verification: shown on the CAD sheet only as an unlabelled dashed exterior facade projection / window sunshade outside Bedroom 1 (Plan-West). Not included in the certified 53 sq. ft. Exclusive Balcony Area.',
    },
    bounds: { x: 20, y: 120, width: 60, length: 200 },
    polygon: [
      { x: 20, y: 120 },
      { x: 80, y: 120 },
      { x: 80, y: 320 },
      { x: 20, y: 320 },
    ],
    coordinatePlacementStatus: 'provisional-scaled-from-cad',
    labelPosition: { x: 50, y: 220 },
    clearHeightCm: CLEAR_CEILING_HEIGHT.VALUE_CM,
    clearHeightStatus: CLEAR_CEILING_HEIGHT.STATUS,
    clearHeightNotes: CLEAR_CEILING_HEIGHT.NOTES,
    imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/15_balcony_3.jpg`,
    status: 'provisional-requires-verification',
  },
];

/**
 * Exterior & interior wall segments traced from CAD drawing centerline topology.
 * All wall thicknesses (20 cm exterior, 12 cm interior) and numerical opening widths/heights
 * are explicitly flagged as provisional-assumption pending structural/joinery schedules.
 */
export const TYPE_A1_WALLS: WallSegmentSpec[] = [
  // --- North Exterior Wall (continuous across Bed 1, Toilet 1, W/Area) ---
  {
    id: 'w-ext-north-main',
    name: 'Plan-North Exterior Wall (Bed 1, Toilet 1 & W/Area)',
    start: { x: 90, y: 70 },
    end: { x: 1124, y: 70 },
    thicknessCm: WALL_THICKNESS.EXTERIOR,
    thicknessStatus: WALL_THICKNESS.STATUS,
    thicknessNotes: WALL_THICKNESS.NOTES,
    placementStatus: 'provisional-scaled-from-cad',
    isExterior: true,
    openings: [
      {
        id: 'win-bed1-north',
        kind: 'window',
        wallId: 'w-ext-north-main',
        start: { x: 349, y: 70 },
        end: { x: 467, y: 70 },
        widthCm: 118,
        sillHeightCm: 85,
        openingTopCm: 225,
        positionStatus: 'verified-symbol-on-drawing',
        dimensionsStatus: 'provisional-assumption',
        verificationNotes:
          'Cyan window symbol visible on Bed 1 Plan-North wall (CAD-scaled ~349–467 cm); numeric width/sill/header are provisional assumptions.',
      },
      {
        id: 'vent-toilet1-north',
        kind: 'ventilator',
        wallId: 'w-ext-north-main',
        start: { x: 645, y: 70 },
        end: { x: 705, y: 70 },
        widthCm: 60,
        sillHeightCm: 135,
        openingTopCm: 225,
        positionStatus: 'verified-symbol-on-drawing',
        dimensionsStatus: 'provisional-assumption',
        verificationNotes:
          'Cyan ventilator symbol visible on Toilet 1 Plan-North wall; 60 cm width and 135/225 cm sill/header are provisional assumptions.',
      },
      {
        id: 'win-warea-north',
        kind: 'window',
        wallId: 'w-ext-north-main',
        start: { x: 910, y: 70 },
        end: { x: 1030, y: 70 },
        widthCm: 120,
        sillHeightCm: 100,
        openingTopCm: 225,
        positionStatus: 'verified-symbol-on-drawing',
        dimensionsStatus: 'provisional-assumption',
        verificationNotes:
          'Cyan window symbol visible on Working Area Plan-North wall; 120 cm width and 100/225 cm sill/header are provisional assumptions.',
      },
    ],
  },

  // --- Plan-East Exterior Walls ---
  {
    id: 'w-ext-east-kitchen',
    name: 'Plan-East Exterior Wall (W/Area & Kitchen)',
    start: { x: 1124, y: 70 },
    end: { x: 1124, y: 538 },
    thicknessCm: WALL_THICKNESS.EXTERIOR,
    thicknessStatus: WALL_THICKNESS.STATUS,
    thicknessNotes: WALL_THICKNESS.NOTES,
    placementStatus: 'provisional-scaled-from-cad',
    isExterior: true,
    openings: [
      {
        id: 'win-kitchen-east',
        kind: 'window',
        wallId: 'w-ext-east-kitchen',
        start: { x: 1124, y: 277 },
        end: { x: 1124, y: 367 },
        widthCm: 90,
        sillHeightCm: 95,
        openingTopCm: 225,
        positionStatus: 'verified-symbol-on-drawing',
        dimensionsStatus: 'provisional-assumption',
        verificationNotes:
          'Cyan window symbol visible on Kitchen Plan-East wall above the RCC column (CAD-scaled ~277–367 cm); numeric dimensions are provisional assumptions.',
      },
    ],
  },
  {
    id: 'w-ext-t2-north-step',
    name: 'Toilet 2 Plan-North Exterior Step (into Service Duct)',
    start: { x: 1124, y: 538 },
    end: { x: 1221, y: 538 },
    thicknessCm: WALL_THICKNESS.INTERIOR,
    thicknessStatus: WALL_THICKNESS.STATUS,
    thicknessNotes: WALL_THICKNESS.NOTES,
    placementStatus: 'provisional-scaled-from-cad',
    isExterior: true,
    openings: [
      {
        id: 'vent-toilet2-north',
        kind: 'ventilator',
        wallId: 'w-ext-t2-north-step',
        start: { x: 1140, y: 538 },
        end: { x: 1200, y: 538 },
        widthCm: 60,
        sillHeightCm: 135,
        openingTopCm: 225,
        positionStatus: 'verified-symbol-on-drawing',
        dimensionsStatus: 'provisional-assumption',
        verificationNotes:
          'Cyan ventilator symbol verified on Toilet 2 Plan-North wall opening to service duct; dimensions are provisional assumptions.',
      },
    ],
  },
  {
    id: 'w-ext-east-toilet2',
    name: 'Plan-East Exterior Wall (Toilet 2)',
    start: { x: 1221, y: 538 },
    end: { x: 1221, y: 700 },
    thicknessCm: WALL_THICKNESS.EXTERIOR,
    thicknessStatus: WALL_THICKNESS.STATUS,
    thicknessNotes: WALL_THICKNESS.NOTES,
    placementStatus: 'provisional-scaled-from-cad',
    isExterior: true,
    openings: [],
  },
  {
    id: 'w-ext-bed2-north-step',
    name: 'Bedroom 2 Plan-North-East Exterior Step',
    start: { x: 1221, y: 700 },
    end: { x: 1244, y: 700 },
    thicknessCm: WALL_THICKNESS.INTERIOR,
    thicknessStatus: WALL_THICKNESS.STATUS,
    thicknessNotes: WALL_THICKNESS.NOTES,
    placementStatus: 'provisional-scaled-from-cad',
    isExterior: true,
    openings: [],
  },
  {
    id: 'w-ext-east-bed2',
    name: 'Plan-East Exterior Wall (Bedroom 2 Upper & Window Bay)',
    start: { x: 1244, y: 700 },
    end: { x: 1244, y: 1025 },
    thicknessCm: WALL_THICKNESS.EXTERIOR,
    thicknessStatus: WALL_THICKNESS.STATUS,
    thicknessNotes: WALL_THICKNESS.NOTES,
    placementStatus: 'provisional-scaled-from-cad',
    isExterior: true,
    openings: [
      {
        id: 'win-bed2-east',
        kind: 'window',
        wallId: 'w-ext-east-bed2',
        start: { x: 1244, y: 745 },
        end: { x: 1244, y: 925 },
        widthCm: 180,
        sillHeightCm: 15,
        openingTopCm: 225,
        positionStatus: 'verified-symbol-on-drawing',
        dimensionsStatus: 'provisional-assumption',
        verificationNotes:
          'Long cyan glazed opening visible on Bedroom 2 Plan-East wall adjacent to dashed projection; width/sill/header are provisional assumptions.',
      },
    ],
  },
  {
    id: 'w-ext-bed2-alcove-step',
    name: 'Bedroom 2 South-East Wardrobe Alcove Step',
    start: { x: 1244, y: 1025 },
    end: { x: 1298, y: 1025 },
    thicknessCm: WALL_THICKNESS.EXTERIOR,
    thicknessStatus: WALL_THICKNESS.STATUS,
    thicknessNotes: WALL_THICKNESS.NOTES,
    placementStatus: 'provisional-scaled-from-cad',
    isExterior: true,
    openings: [],
  },
  {
    id: 'w-ext-east-bed2-south',
    name: 'Plan-East Exterior Wall (Bedroom 2 South-East Stepped Bay)',
    start: { x: 1298, y: 1025 },
    end: { x: 1298, y: 1104 },
    thicknessCm: WALL_THICKNESS.EXTERIOR,
    thicknessStatus: WALL_THICKNESS.STATUS,
    thicknessNotes: WALL_THICKNESS.NOTES,
    placementStatus: 'provisional-scaled-from-cad',
    isExterior: true,
    openings: [],
  },

  // --- Plan-South Exterior Walls ---
  {
    id: 'w-ext-south-main',
    name: 'Plan-South Exterior Wall (Bed 3, Living & Bed 2 Wardrobe Envelope)',
    start: { x: 256, y: 1104 },
    end: { x: 1298, y: 1104 },
    thicknessCm: WALL_THICKNESS.EXTERIOR,
    thicknessStatus: WALL_THICKNESS.STATUS,
    thicknessNotes: WALL_THICKNESS.NOTES,
    placementStatus: 'provisional-scaled-from-cad',
    isExterior: true,
    openings: [
      {
        id: 'door-main-entrance',
        kind: 'door',
        wallId: 'w-ext-south-main',
        start: { x: 695, y: 1104 },
        end: { x: 795, y: 1104 },
        widthCm: 100,
        sillHeightCm: 0,
        openingTopCm: 215,
        swingDirection: 'north-hinge-east',
        positionStatus: 'verified-symbol-on-drawing',
        dimensionsStatus: 'provisional-assumption',
        verificationNotes:
          'Main apartment entrance door shown on Plan-South wall of Living, hinged on right (east) jamb swinging inward into Living. 100 cm width & 215 cm height are provisional.',
      },
    ],
  },
  {
    id: 'w-ext-east-toilet3',
    name: 'Plan-East Exterior Wall (Toilet 3 Projection)',
    start: { x: 256, y: 1100 },
    end: { x: 256, y: 1321 },
    thicknessCm: WALL_THICKNESS.EXTERIOR,
    thicknessStatus: WALL_THICKNESS.STATUS,
    thicknessNotes: WALL_THICKNESS.NOTES,
    placementStatus: 'provisional-scaled-from-cad',
    isExterior: true,
    openings: [],
  },
  {
    id: 'w-ext-south-toilet3',
    name: 'Plan-South Exterior Wall (Toilet 3)',
    start: { x: 90, y: 1321 },
    end: { x: 256, y: 1321 },
    thicknessCm: WALL_THICKNESS.EXTERIOR,
    thicknessStatus: WALL_THICKNESS.STATUS,
    thicknessNotes: WALL_THICKNESS.NOTES,
    placementStatus: 'provisional-scaled-from-cad',
    isExterior: true,
    openings: [],
  },

  // --- Plan-West Exterior Walls ---
  {
    id: 'w-ext-west-main',
    name: 'Plan-West Exterior Wall (Bed 1, Balcony 1 Parapet, Bed 3 & Toilet 3)',
    start: { x: 90, y: 70 },
    end: { x: 90, y: 1321 },
    thicknessCm: WALL_THICKNESS.EXTERIOR,
    thicknessStatus: WALL_THICKNESS.STATUS,
    thicknessNotes: WALL_THICKNESS.NOTES,
    placementStatus: 'provisional-scaled-from-cad',
    isExterior: true,
    openings: [
      {
        id: 'win-bed1-west',
        kind: 'window',
        wallId: 'w-ext-west-main',
        start: { x: 90, y: 167 },
        end: { x: 90, y: 320 },
        widthCm: 153,
        sillHeightCm: 85,
        openingTopCm: 225,
        positionStatus: 'verified-symbol-on-drawing',
        dimensionsStatus: 'provisional-assumption',
        verificationNotes:
          'Cyan window symbol visible on Bedroom 1 Plan-West wall (CAD-scaled ~167–320 cm) adjacent to dashed projection; numeric dimensions are provisional.',
      },
      {
        id: 'railing-balcony1-west',
        kind: 'parapet',
        wallId: 'w-ext-west-main',
        start: { x: 90, y: 422 },
        end: { x: 90, y: 752 },
        widthCm: 330,
        sillHeightCm: 105,
        openingTopCm: 240,
        positionStatus: 'verified-symbol-on-drawing',
        dimensionsStatus: 'provisional-assumption',
        verificationNotes:
          'Solid black masonry parapet wall shown along Balcony 1 Plan-West edge (not glazed window); 105 cm parapet height is a provisional assumption.',
      },
      {
        id: 'win-bed3-west',
        kind: 'window',
        wallId: 'w-ext-west-main',
        start: { x: 90, y: 870 },
        end: { x: 90, y: 1052 },
        widthCm: 182,
        sillHeightCm: 85,
        openingTopCm: 225,
        positionStatus: 'verified-symbol-on-drawing',
        dimensionsStatus: 'provisional-assumption',
        verificationNotes:
          'Cyan window symbol visible on Bedroom 3 Plan-West wall (CAD-scaled ~870–1052 cm); width/sill/header are provisional assumptions.',
      },
      {
        id: 'vent-toilet3-west',
        kind: 'ventilator',
        wallId: 'w-ext-west-main',
        start: { x: 90, y: 1150 },
        end: { x: 90, y: 1210 },
        widthCm: 60,
        sillHeightCm: 135,
        openingTopCm: 225,
        positionStatus: 'verified-symbol-on-drawing',
        dimensionsStatus: 'provisional-assumption',
        verificationNotes:
          'Cyan ventilator symbol verified on Toilet 3 Plan-West wall (adjacent to shaft [X]); dimensions are provisional assumptions.',
      },
    ],
  },

  // --- Central Spine Partition Wall (separates Bed 1/T1/Dining/Living from W/Area/Kitchen/Dress2/Bed2) ---
  {
    id: 'w-int-center-spine',
    name: 'Central North-South Structural Spine Wall',
    start: { x: 808, y: 70 },
    end: { x: 808, y: 1104 },
    thicknessCm: WALL_THICKNESS.INTERIOR,
    thicknessStatus: WALL_THICKNESS.STATUS,
    thicknessNotes: WALL_THICKNESS.NOTES,
    placementStatus: 'provisional-scaled-from-cad',
    isExterior: false,
    openings: [
      {
        id: 'door-dining-kitchen',
        kind: 'door',
        wallId: 'w-int-center-spine',
        start: { x: 808, y: 440 },
        end: { x: 808, y: 525 },
        widthCm: 85,
        sillHeightCm: 0,
        openingTopCm: 215,
        swingDirection: 'east-hinge-south',
        positionStatus: 'verified-symbol-on-drawing',
        dimensionsStatus: 'provisional-assumption',
        verificationNotes:
          'Hinged door symbol visible on CAD sheet opening from Dining into Kitchen, hinged on bottom (south) jamb; width/height are provisional.',
      },
      {
        id: 'door-bed2-entry',
        kind: 'door',
        wallId: 'w-int-center-spine',
        start: { x: 808, y: 716 },
        end: { x: 808, y: 806 },
        widthCm: 90,
        sillHeightCm: 0,
        openingTopCm: 215,
        swingDirection: 'east-hinge-north',
        positionStatus: 'verified-symbol-on-drawing',
        dimensionsStatus: 'provisional-assumption',
        verificationNotes:
          'Door symbol verified on Plan-West spine wall of Bedroom 2 (just below Dress 2), hinged on top (north) jamb swinging into Bed 2; width/height are provisional.',
      },
    ],
  },

  // --- Interior Partition Walls (Left / West Block) ---
  {
    id: 'w-int-bed1-toilet1',
    name: 'Bedroom 1 / Toilet 1 Divider (with Toilet 1 door)',
    start: { x: 546, y: 70 },
    end: { x: 546, y: 236 },
    thicknessCm: WALL_THICKNESS.INTERIOR,
    thicknessStatus: WALL_THICKNESS.STATUS,
    thicknessNotes: WALL_THICKNESS.NOTES,
    placementStatus: 'provisional-scaled-from-cad',
    isExterior: false,
    openings: [
      {
        id: 'door-dress1-toilet1',
        kind: 'door',
        wallId: 'w-int-bed1-toilet1',
        start: { x: 546, y: 161 },
        end: { x: 546, y: 233 },
        widthCm: 72,
        sillHeightCm: 0,
        openingTopCm: 215,
        swingDirection: 'east-hinge-south',
        positionStatus: 'verified-symbol-on-drawing',
        dimensionsStatus: 'provisional-assumption',
        verificationNotes:
          'Toilet 1 door symbol verified on vertical wall w-int-bed1-toilet1 (~y=161–233 cm), hinged on bottom (south) jamb swinging east into Toilet 1; 72 cm width is provisional.',
      },
    ],
  },
  {
    id: 'w-int-toilet1-dress1',
    name: 'Toilet 1 / Dress 1 Solid Divider',
    start: { x: 546, y: 236 },
    end: { x: 808, y: 236 },
    thicknessCm: WALL_THICKNESS.INTERIOR,
    thicknessStatus: WALL_THICKNESS.STATUS,
    thicknessNotes: WALL_THICKNESS.NOTES,
    placementStatus: 'provisional-scaled-from-cad',
    isExterior: false,
    openings: [],
  },
  {
    id: 'w-int-dress1-east',
    name: 'Dress 1 / East Utility Niche Non-Structural Partition',
    start: { x: 742, y: 236 },
    end: { x: 742, y: 416 },
    thicknessCm: WALL_THICKNESS.INTERIOR,
    thicknessStatus: WALL_THICKNESS.STATUS,
    thicknessNotes: WALL_THICKNESS.NOTES,
    placementStatus: 'provisional-scaled-from-cad',
    isExterior: false,
    wallKind: 'non-structural-alcove',
    openings: [],
  },
  {
    id: 'w-int-dress1-south',
    name: 'Dress 1 / Dining Vanity Alcove Non-Structural Partition',
    start: { x: 546, y: 357 },
    end: { x: 742, y: 357 },
    thicknessCm: WALL_THICKNESS.INTERIOR,
    thicknessStatus: WALL_THICKNESS.STATUS,
    thicknessNotes: WALL_THICKNESS.NOTES,
    placementStatus: 'provisional-scaled-from-cad',
    isExterior: false,
    wallKind: 'non-structural-alcove',
    openings: [],
  },
  {
    id: 'w-int-dress1-vanity-west',
    name: 'Dining Vanity Alcove West Partition Return',
    start: { x: 546, y: 357 },
    end: { x: 546, y: 416 },
    thicknessCm: WALL_THICKNESS.INTERIOR,
    thicknessStatus: WALL_THICKNESS.STATUS,
    thicknessNotes: WALL_THICKNESS.NOTES,
    placementStatus: 'provisional-scaled-from-cad',
    isExterior: false,
    wallKind: 'non-structural-alcove',
    openings: [],
  },
  {
    id: 'w-int-bed1-dining',
    name: 'Bedroom 1 & Vanity Alcove / Dining Divider',
    start: { x: 90, y: 416 },
    end: { x: 808, y: 416 },
    thicknessCm: WALL_THICKNESS.INTERIOR,
    thicknessStatus: WALL_THICKNESS.STATUS,
    thicknessNotes: WALL_THICKNESS.NOTES,
    placementStatus: 'provisional-scaled-from-cad',
    isExterior: false,
    openings: [
      {
        id: 'door-bed1-entry',
        kind: 'door',
        wallId: 'w-int-bed1-dining',
        start: { x: 400, y: 416 },
        end: { x: 490, y: 416 },
        widthCm: 90,
        sillHeightCm: 0,
        openingTopCm: 215,
        swingDirection: 'north-hinge-east',
        positionStatus: 'verified-symbol-on-drawing',
        dimensionsStatus: 'provisional-assumption',
        verificationNotes:
          'Bedroom 1 entry door symbol shown on Plan-South wall opening from Dining, hinged on right (east) jamb; 90 cm width is provisional.',
      },
    ],
  },
  {
    id: 'w-int-dining-balcony1',
    name: 'Dining / Balcony 1 Glazed Sliding Divider',
    start: { x: 241, y: 416 },
    end: { x: 241, y: 758 },
    thicknessCm: WALL_THICKNESS.INTERIOR,
    thicknessStatus: WALL_THICKNESS.STATUS,
    thicknessNotes: WALL_THICKNESS.NOTES,
    placementStatus: 'provisional-scaled-from-cad',
    isExterior: false,
    openings: [
      {
        id: 'door-dining-balcony1',
        kind: 'sliding-door',
        wallId: 'w-int-dining-balcony1',
        start: { x: 241, y: 467 },
        end: { x: 241, y: 707 },
        widthCm: 240,
        sillHeightCm: 0,
        openingTopCm: 225,
        swingDirection: 'sliding',
        positionStatus: 'verified-symbol-on-drawing',
        dimensionsStatus: 'provisional-assumption',
        verificationNotes:
          'Cyan sliding glazed door symbol visible between Dining and Balcony 1; width/height are provisional assumptions.',
      },
    ],
  },
  {
    id: 'w-int-dining-bed3',
    name: 'Dining / Bedroom 3 Divider (with Bed 3 entry door)',
    start: { x: 90, y: 758 },
    end: { x: 466, y: 758 },
    thicknessCm: WALL_THICKNESS.INTERIOR,
    thicknessStatus: WALL_THICKNESS.STATUS,
    thicknessNotes: WALL_THICKNESS.NOTES,
    placementStatus: 'provisional-scaled-from-cad',
    isExterior: false,
    openings: [
      {
        id: 'door-bed3-entry',
        kind: 'door',
        wallId: 'w-int-dining-bed3',
        start: { x: 350, y: 758 },
        end: { x: 440, y: 758 },
        widthCm: 90,
        sillHeightCm: 0,
        openingTopCm: 215,
        swingDirection: 'south-hinge-east',
        positionStatus: 'verified-symbol-on-drawing',
        dimensionsStatus: 'provisional-assumption',
        verificationNotes:
          'Bedroom 3 entry door verified on Plan-North wall (from Dining), hinged on right (east) jamb swinging inward into Bed 3; 90 cm width is provisional.',
      },
    ],
  },
  {
    id: 'w-int-living-bed3',
    name: 'Bedroom 3 / Living Solid Partition Wall',
    start: { x: 466, y: 758 },
    end: { x: 466, y: 1104 },
    thicknessCm: WALL_THICKNESS.INTERIOR,
    thicknessStatus: WALL_THICKNESS.STATUS,
    thicknessNotes: WALL_THICKNESS.NOTES,
    placementStatus: 'provisional-scaled-from-cad',
    isExterior: false,
    openings: [],
  },
  {
    id: 'w-int-bed3-toilet3',
    name: 'Bedroom 3 / Toilet 3 Divider',
    start: { x: 90, y: 1100 },
    end: { x: 256, y: 1100 },
    thicknessCm: WALL_THICKNESS.INTERIOR,
    thicknessStatus: WALL_THICKNESS.STATUS,
    thicknessNotes: WALL_THICKNESS.NOTES,
    placementStatus: 'provisional-scaled-from-cad',
    isExterior: false,
    openings: [
      {
        id: 'door-bed3-toilet3',
        kind: 'door',
        wallId: 'w-int-bed3-toilet3',
        start: { x: 105, y: 1100 },
        end: { x: 180, y: 1100 },
        widthCm: 75,
        sillHeightCm: 0,
        openingTopCm: 215,
        swingDirection: 'south-hinge-west',
        positionStatus: 'verified-symbol-on-drawing',
        dimensionsStatus: 'provisional-assumption',
        verificationNotes:
          'Door symbol shown on Plan-North wall of Toilet 3, hinged on left (west) jamb swinging into Toilet 3; 75 cm width is provisional.',
      },
    ],
  },

  // --- Interior Partition Walls (Right / East Block) ---
  // NOTE: Kitchen / Working Area has NO masonry divider wall on CAD (open circulation + counter boundary in architecturalDetails).
  {
    id: 'w-int-kitchen-south',
    name: 'Kitchen / Dress 2 & Toilet 2 Divider',
    start: { x: 808, y: 538 },
    end: { x: 1124, y: 538 },
    thicknessCm: WALL_THICKNESS.INTERIOR,
    thicknessStatus: WALL_THICKNESS.STATUS,
    thicknessNotes: WALL_THICKNESS.NOTES,
    placementStatus: 'provisional-scaled-from-cad',
    isExterior: false,
    openings: [],
  },
  {
    id: 'w-int-dress2-toilet2',
    name: 'Dress 2 / Toilet 2 Divider',
    start: { x: 965, y: 538 },
    end: { x: 965, y: 700 },
    thicknessCm: WALL_THICKNESS.INTERIOR,
    thicknessStatus: WALL_THICKNESS.STATUS,
    thicknessNotes: WALL_THICKNESS.NOTES,
    placementStatus: 'provisional-scaled-from-cad',
    isExterior: false,
    openings: [
      {
        id: 'door-dress2-toilet2',
        kind: 'door',
        wallId: 'w-int-dress2-toilet2',
        start: { x: 965, y: 618 },
        end: { x: 965, y: 688 },
        widthCm: 70,
        sillHeightCm: 0,
        openingTopCm: 215,
        swingDirection: 'east-hinge-north',
        positionStatus: 'verified-symbol-on-drawing',
        dimensionsStatus: 'provisional-assumption',
        verificationNotes:
          'Door symbol verified between Dress 2 and Toilet 2 (~y=618–688 cm), hinged on top (north) jamb swinging south-east into Toilet 2; 70 cm width is provisional.',
      },
    ],
  },
  {
    id: 'w-int-bed2-north',
    name: 'Dress 2 & Toilet 2 / Bedroom 2 Divider (with open Dress 2 passage)',
    start: { x: 808, y: 700 },
    end: { x: 1221, y: 700 },
    thicknessCm: WALL_THICKNESS.INTERIOR,
    thicknessStatus: WALL_THICKNESS.STATUS,
    thicknessNotes: WALL_THICKNESS.NOTES,
    placementStatus: 'provisional-scaled-from-cad',
    isExterior: false,
    openings: [
      {
        id: 'arch-bed2-dress2',
        kind: 'archway',
        wallId: 'w-int-bed2-north',
        start: { x: 880, y: 700 },
        end: { x: 955, y: 700 },
        widthCm: 75,
        sillHeightCm: 0,
        openingTopCm: 215,
        swingDirection: 'open',
        positionStatus: 'verified-symbol-on-drawing',
        dimensionsStatus: 'provisional-assumption',
        verificationNotes:
          'Open passage verified on CAD from Bedroom 2 into Dressing Room 2 (no door leaf); width is provisional.',
      },
    ],
  },
];

export const TYPE_A1_DOORS: WallOpeningSpec[] = TYPE_A1_WALLS.flatMap((w) =>
  w.openings.filter((o) => o.kind === 'door' || o.kind === 'sliding-door' || o.kind === 'archway')
);

export const TYPE_A1_WINDOWS: WallOpeningSpec[] = TYPE_A1_WALLS.flatMap((w) =>
  w.openings.filter((o) => o.kind === 'window' || o.kind === 'ventilator')
);

export const TYPE_A1_ARCHITECTURAL_DETAILS: ArchitecturalDetailFeature[] = [
  {
    id: 'detail-kitchen-warea-counter',
    kind: 'counter-line',
    label: 'Kitchen / Working Area Open Counter Edge',
    points: [
      { x: 880, y: 236 },
      { x: 1114, y: 236 },
    ],
    status: 'provisional-scaled-from-cad',
    notes:
      'Open circulation on the west (~x=814–880 cm) connects Working Area and Kitchen; counter/overhead line spans x=880–1114 cm.',
  },
  {
    id: 'detail-balcony1-ne-shaft-nib',
    kind: 'shaft-nib',
    label: 'Balcony 1 NE Corner Shaft Nib [X]',
    points: [
      { x: 196, y: 422 },
      { x: 235, y: 422 },
      { x: 235, y: 464 },
      { x: 196, y: 464 },
    ],
    status: 'provisional-scaled-from-cad',
    notes:
      'Protruding service duct/shaft symbol visible inside the NE corner of Balcony 1 above door-dining-balcony1; exact duct dimensions unprinted.',
  },
];

/**
 * Exterior footprint boundary polygon (provisional scaled CAD envelope) + verified RERA schedule.
 */
export const TYPE_A1_BOUNDARY: ApartmentBoundary = {
  polygon: [
    { x: 80, y: 60 },
    { x: 1134, y: 60 },
    { x: 1134, y: 532 },
    { x: 1231, y: 532 },
    { x: 1231, y: 690 },
    { x: 1254, y: 690 },
    { x: 1254, y: 1015 },
    { x: 1308, y: 1015 },
    { x: 1308, y: 1114 },
    { x: 266, y: 1114 },
    { x: 266, y: 1331 },
    { x: 80, y: 1331 },
  ],
  boundingBox: {
    x: 20,
    y: 60,
    width: 1304,
    length: 1271,
  },
  overallDimensionsStatus: 'provisional-scaled-from-cad',
  overallDimensionsNotes:
    'Overall apartment exterior bounding dimensions are NOT printed on the PDF; boundary coordinates are scaled proportionally from the CAD plate (~1.47 cm/px).',
  reraCarpetSqFt: 1141,
  exclusiveBalconySqFt: 53,
  plinthSqFt: 1287,
  superBuiltUpSqFt: 1610,
  certifiedAreasStatus: 'verified-from-drawing',
};

export const TYPE_A1_VERIFICATION_CHECKLIST: TypeA1FloorPlanData['verificationChecklist'] = [
  {
    item: 'Living Room dimensions',
    category: 'room-dimension',
    location: 'Plan Central-South',
    currentValue: '330 × 340 cm',
    notes: 'Explicitly printed on drawing: LIVING 330x340.',
    status: 'verified-from-drawing',
  },
  {
    item: 'Dining Room dimensions',
    category: 'room-dimension',
    location: 'Plan Central Core',
    currentValue: '555 × 330 cm',
    notes: 'Explicitly printed on drawing: DINING 555x330.',
    status: 'verified-from-drawing',
  },
  {
    item: 'Bedroom 1 dimensions',
    category: 'room-dimension',
    location: 'Plan North-West',
    currentValue: '440 × 330 cm',
    notes: 'Explicitly printed on drawing: BED 440x330.',
    status: 'verified-from-drawing',
  },
  {
    item: 'Bedroom 2 dimensions',
    category: 'room-dimension',
    location: 'Plan South-East',
    currentValue: '420 × 330 cm',
    notes: 'Explicitly printed on drawing: BED 420x330 (excludes unlabelled south wardrobe alcove).',
    status: 'verified-from-drawing',
  },
  {
    item: 'Bedroom 3 dimensions',
    category: 'room-dimension',
    location: 'Plan South-West',
    currentValue: '360 × 330 cm',
    notes: 'Explicitly printed on drawing: BED 360x330.',
    status: 'verified-from-drawing',
  },
  {
    item: 'Kitchen dimensions',
    category: 'room-dimension',
    location: 'Plan North-East',
    currentValue: '300 × 290 cm',
    notes: 'Explicitly printed on drawing: KITCHEN 300x290.',
    status: 'verified-from-drawing',
  },
  {
    item: 'Working Area dimensions',
    category: 'room-dimension',
    location: 'Plan North-East',
    currentValue: '300 × 150 cm',
    notes: 'Explicitly printed on drawing: W/AREA 300x150.',
    status: 'verified-from-drawing',
  },
  {
    item: 'Toilet 1 dimensions',
    category: 'room-dimension',
    location: 'Plan North-Center (Bed 1)',
    currentValue: '250 × 150 cm',
    notes: 'Explicitly printed on drawing: TOILET 250x150.',
    status: 'verified-from-drawing',
  },
  {
    item: 'Toilet 2 dimensions',
    category: 'room-dimension',
    location: 'Plan East (Bed 2)',
    currentValue: '240 × 150 cm',
    notes: 'Explicitly printed on drawing: TOILET 240x150.',
    status: 'verified-from-drawing',
  },
  {
    item: 'Toilet 3 dimensions',
    category: 'room-dimension',
    location: 'Plan South-West projection (Bed 3)',
    currentValue: '150 × 205 cm',
    notes: 'Explicitly printed on drawing: TOILET 150x205.',
    status: 'verified-from-drawing',
  },
  {
    item: 'Dressing Room 1 dimensions',
    category: 'room-dimension',
    location: 'Plan North-Center (Bed 1)',
    currentValue: '190 × 115 cm',
    notes: 'Explicitly printed on drawing: DRESS 190x115.',
    status: 'verified-from-drawing',
  },
  {
    item: 'Dressing Room 2 dimensions',
    category: 'room-dimension',
    location: 'Plan East-Center (Bed 2)',
    currentValue: '145 × 150 cm',
    notes: 'Explicitly printed on drawing: DRESS 145x150.',
    status: 'verified-from-drawing',
  },
  {
    item: 'Balcony 1 dimensions & Exclusive Area',
    category: 'room-dimension',
    location: 'Plan-West of Dining',
    currentValue: '150 × 330 cm (4.95 sq.m / 53.28 sq.ft)',
    notes:
      'Explicitly printed on drawing: BALCONY 150x330. Matches the certified 53 sq. ft. Exclusive Balcony Area.',
    status: 'verified-from-drawing',
  },
  {
    item: 'Balcony 2 (Bed 2 Plan-East Projection)',
    category: 'exterior-feature',
    location: 'Outside Bedroom 2 Plan-East window',
    currentValue: 'Provisional ~70 × 285 cm (Excluded from 53 sq.ft balcony area)',
    notes:
      'CAD drawing shows an unlabelled dashed exterior projection / window ledge outside Bedroom 2. Not a confirmed balcony; requires architectural verification.',
    status: 'provisional-requires-verification',
  },
  {
    item: 'Balcony 3 (Bed 1 Plan-West Projection)',
    category: 'exterior-feature',
    location: 'Outside Bedroom 1 Plan-West window',
    currentValue: 'Provisional ~60 × 200 cm (Excluded from 53 sq.ft balcony area)',
    notes:
      'CAD drawing shows an unlabelled dashed exterior projection / window ledge outside Bedroom 1. Not a confirmed balcony; requires architectural verification.',
    status: 'provisional-requires-verification',
  },
  {
    item: 'Clear Ceiling Height',
    category: 'architectural-assumption',
    location: 'All 15 spaces',
    currentValue: '280 cm (2.80 m)',
    notes:
      'Modelling assumption only; floor-to-ceiling and slab-to-slab heights are not provided on the supplied 2D PDF.',
    status: 'provisional-assumption',
  },
  {
    item: 'Wall Thicknesses (Exterior 20 cm / Interior 12 cm)',
    category: 'architectural-assumption',
    location: 'All wall segments',
    currentValue: '20 cm Ext / 12 cm Int',
    notes:
      'Modelling assumptions (CAD drawing lines scale to ~15 cm exterior / ~10-12 cm interior). Pending structural & masonry drawings.',
    status: 'provisional-assumption',
  },
  {
    item: 'Door, Window & Parapet Numeric Dimensions (Widths, Sills, Headers)',
    category: 'opening',
    location: 'All 20 wall openings & parapet',
    currentValue: 'Doors 70-100 cm · Windows 60-182 cm · Parapet 330 cm · Height 215-225 cm',
    notes:
      'Opening existence, wall assignment, parapet classification, and swing directions are traced from CAD symbols; numeric widths, sill/parapet heights, and lintel heights are provisional assumptions.',
    status: 'provisional-assumption',
  },
  {
    item: 'Global X/Y Coordinates & Overall Apartment Envelope',
    category: 'coordinate-placement',
    location: 'TYPE_A1_PLAN coordinate grid',
    currentValue: 'Scaled at ~1.48 cm/px from CAD',
    notes:
      'Overall apartment outer width/length is not printed on the PDF; X/Y placements are derived proportionally from the CAD drawing.',
    status: 'provisional-scaled-from-cad',
  },
  {
    item: 'Drawing Compass Orientation vs Sheet Orientation',
    category: 'orientation',
    location: 'Bottom-right title compass on PDF',
    currentValue: 'Sheet Top = True East · Left = True North · Right = True South · Bottom = True West',
    notes:
      'Important architectural discrepancy: the printed compass rose on the PDF rotates true cardinal directions by 90° relative to standard screen plan-up (Top=E, Left=N, Right=S, Bottom=W).',
    status: 'verified-from-drawing',
  },
];

export const TYPE_A1_PLAN: TypeA1FloorPlanData = {
  metadata: {
    projectName: 'THE LUMINA',
    unitType: 'Type A(1)',
    variantCode: 'A1-TYPICAL',
    bhk: '3 BHK',
    floorRange: 'Floors 04 to 12',
    architecturalDrawingPdf: `${import.meta.env.BASE_URL}assets/lumina/plans/type_a_floors_4_to_12.pdf`,
    architecturalDrawingPng: `${import.meta.env.BASE_URL}assets/lumina/plans/renders/type_a_floors_4_to_12.png`,
    unitOfMeasure: 'centimetres',
    cadScaleNote:
      'Proportional coordinate grid scaled at ~1.48 cm/px from CAD render (2105×1488 px). Global envelope is not printed on PDF.',
    planViewOrientation: {
      top: 'Plan-North (Bedroom 1 / Toilet 1 / Working Area)',
      right: 'Plan-East (Kitchen / Toilet 2 / Bedroom 2)',
      bottom: 'Plan-South (Living / Main Entry / Toilet 3)',
      left: 'Plan-West (Balcony 1 / Bed 1 / Bed 3)',
    },
    drawingCompassOrientation: {
      note: 'Printed compass rose on original PNR drawing is rotated 90° clockwise from Plan-North:',
      top: 'True East (E)',
      right: 'True South (S)',
      bottom: 'True West (W)',
      left: 'True North (N)',
    },
  },
  boundary: TYPE_A1_BOUNDARY,
  rooms: TYPE_A1_ROOMS,
  walls: TYPE_A1_WALLS,
  doors: TYPE_A1_DOORS,
  windows: TYPE_A1_WINDOWS,
  architecturalDetails: TYPE_A1_ARCHITECTURAL_DETAILS,
  verificationChecklist: TYPE_A1_VERIFICATION_CHECKLIST,
};
