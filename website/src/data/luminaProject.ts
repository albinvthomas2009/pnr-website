export type ApartmentTypeCode = 'A' | 'B' | 'C';

export type BedroomConfig = '2 BHK' | '3 BHK';

export interface RoomSpecification {
  id: string;
  name: string;
  dimensionsCm: string;
  widthCm?: number;
  heightCm?: number;
  isPlannable?: boolean;
  notes?: string;
  /** SVG polygon points in the 2105×1488 CAD drawing coordinate space. */
  hotspotPolygon?: string;
  /** Anchor coordinates for subtle room badge label inside the CAD polygon. */
  hotspotLabelPoint?: { x: number; y: number };
}

export interface ApartmentVariant {
  id: string;
  typeCode: ApartmentTypeCode;
  variantTitle: string;
  shortVariantLabel: string;
  drawingLabel: string;
  floorRangeLabel: string;
  bhk: BedroomConfig;
  reraCarpetSqFt: number;
  exclusiveBalconySqFt: number;
  plinthSqFt: number;
  superBuiltUpSqFt: number;
  planPdfUrl: string;
  planImageUrl: string;
  planSourceFile: string;
  isPrimaryListing: boolean;
  rooms: RoomSpecification[];
  drawingHighlights: string[];
}

export interface ApartmentTypeGroup {
  typeCode: ApartmentTypeCode;
  title: string;
  bhk: BedroomConfig;
  summary: string;
  floorCoverageNote: string;
  variants: ApartmentVariant[];
}

export interface FacilityHighlight {
  id: string;
  levelLabel: string;
  title: string;
  areaMetric?: string;
  drawingReference: string;
  planPdfUrl: string;
  planImageUrl: string;
  details: string[];
}

export interface BuildingLevelSummary {
  id: string;
  levelName: string;
  configurationsPresent: string;
  keySpaces: string;
  planPdfUrl: string;
  planImageUrl: string;
}

export interface PendingDisclosureItem {
  label: string;
  placeholderText: string;
}

export interface SampleBookingUnit {
  sampleId: string;
  sampleLabel: string;
  variantId: string;
  sampleFloorNote: string;
  simulatedStatus: 'Simulated Available' | 'Simulated On Hold';
}

export const LUMINA_BRAND = {
  companyName: 'PNR Homes Pvt. Ltd.',
  tagline: 'A wiseman makes his home...',
  logoUrl: `${import.meta.env.BASE_URL}assets/brand/pnr_logo.png`,
  projectName: 'THE LUMINA',
} as const;

export const LUMINA_MEDIA = {
  exteriorVideoUrl: `${import.meta.env.BASE_URL}assets/lumina/video/lumina_exterior.mp4`,
  aerialPosterUrl: `${import.meta.env.BASE_URL}assets/lumina/exterior/lumina_aerial_view.jpg`,
  facadeViewUrl: `${import.meta.env.BASE_URL}assets/lumina/exterior/lumina_facade_view.jpg`,
  modelGlbAvailable: false,
  modelGlbPath: `${import.meta.env.BASE_URL}assets/lumina/models/lumina.glb`,
} as const;

export const LUMINA_PROJECT_OVERVIEW = {
  headline: 'Thoughtfully planned residences by PNR Homes.',
  introduction:
    'THE LUMINA is a multi-storey residential project comprising a Basement, Ground Level, twelve residential floors, and an open recreation Terrace. Every residence configuration presented here reflects verified architectural drawings with documented RERA carpet, balcony, plinth, and super built-up areas.',
  buildingStructure: 'Basement + Ground + 12 Floors + Terrace',
  totalParkingDocumented: '34 Four-Wheeler & 33 Two-Wheeler Bays',
  verticalCirculation: 'Passenger Lift (200 × 190 cm) & Fire Lift (270 × 190 cm)',
  sustainabilityNote: '25,000 Ltrs Solar Water Heater System & Dual Bio Bins on Terrace',
  drawingSheetCount: 11,
} as const;

export const PROJECT_FACTS_HIGHLIGHTS: PendingDisclosureItem[] = [
  {
    label: 'Residence Showcase',
    placeholderText: 'THE LUMINA — A(1) · 3 BHK (Floors 4 to 12)',
  },
  {
    label: 'Building Structure',
    placeholderText: 'Basement + Ground + 12 Residential Floors + Terrace',
  },
  {
    label: 'Parking Capacity',
    placeholderText: 'The schedules list 34 cars and 33 two-wheelers. Bay numbers differ on the plans.',
  },
  {
    label: 'Vertical Circulation',
    placeholderText: 'Passenger Lift & Dedicated Fire Lift',
  },
];

export const PENDING_PROJECT_DISCLOSURES = PROJECT_FACTS_HIGHLIGHTS;

export const APARTMENT_VARIANTS: ApartmentVariant[] = [
  {
    id: 'type-a-floors-4-12',
    typeCode: 'A',
    variantTitle: 'THE LUMINA — A(1) · Floors 4 to 12',
    shortVariantLabel: 'Floors 4 to 12',
    drawingLabel: 'THE LUMINA — A(1) (3 BHK)',
    floorRangeLabel: 'Typical Floor (4 to 12)',
    bhk: '3 BHK',
    reraCarpetSqFt: 1141,
    exclusiveBalconySqFt: 53,
    plinthSqFt: 1287,
    superBuiltUpSqFt: 1610,
    planPdfUrl: `${import.meta.env.BASE_URL}assets/lumina/plans/type_a_floors_4_to_12.pdf`,
    planImageUrl: `${import.meta.env.BASE_URL}assets/lumina/plans/renders/type_a_floors_4_to_12.png`,
    planSourceFile: 'THE_LUMINA_-A1__1__ff1718ca.pdf',
    isPrimaryListing: true,
    drawingHighlights: [
      'Separate Living (330 × 340 cm) and Dining (555 × 330 cm) zones',
      'Three bedrooms with dedicated Dress areas and attached Toilets (two dressing areas, three toilets)',
      'Kitchen (300 × 290 cm) paired with adjacent Wash Area (300 × 150 cm)',
    ],
    rooms: [
      {
        id: 'a-living',
        name: 'Living',
        dimensionsCm: '330 × 340',
        widthCm: 330,
        heightCm: 340,
        hotspotPolygon: '936,721 1161,721 1161,953 936,953',
        hotspotLabelPoint: { x: 1048, y: 835 },
      },
      {
        id: 'a-dining',
        name: 'Dining',
        dimensionsCm: '555 × 330',
        widthCm: 555,
        heightCm: 330,
        hotspotPolygon: '776,496 1161,496 1161,721 776,721',
        hotspotLabelPoint: { x: 968, y: 608 },
      },
      {
        id: 'a-kitchen',
        name: 'Kitchen',
        dimensionsCm: '300 × 290',
        widthCm: 300,
        heightCm: 290,
        hotspotPolygon: '1168,368 1373,368 1373,571 1220,571 1220,525 1168,525',
        hotspotLabelPoint: { x: 1272, y: 462 },
      },
      {
        id: 'a-warea',
        name: 'Wash Area (W/Area)',
        dimensionsCm: '300 × 150',
        widthCm: 300,
        heightCm: 150,
        hotspotPolygon: '1168,264 1373,264 1373,368 1168,368',
        hotspotLabelPoint: { x: 1270, y: 316 },
      },
      {
        id: 'a-bed1',
        name: 'Bedroom 1',
        dimensionsCm: '440 × 330',
        widthCm: 440,
        heightCm: 330,
        notes: 'Dress 190 × 115 · Toilet 250 × 150',
        hotspotPolygon: '684,264 984,264 984,489 684,489',
        hotspotLabelPoint: { x: 834, y: 376 },
      },
      {
        id: 'a-bed2',
        name: 'Bedroom 2',
        dimensionsCm: '420 × 330',
        widthCm: 420,
        heightCm: 330,
        notes: 'Dress 145 × 150 · Toilet 240 × 150',
        hotspotPolygon: '1168,687 1455,687 1455,909 1168,909',
        hotspotLabelPoint: { x: 1311, y: 798 },
      },
      {
        id: 'a-bed3',
        name: 'Bedroom 3',
        dimensionsCm: '360 × 330',
        widthCm: 360,
        heightCm: 330,
        notes: 'Toilet 150 × 205',
        hotspotPolygon: '684,727 930,727 930,953 684,953',
        hotspotLabelPoint: { x: 807, y: 840 },
      },
      {
        id: 'a-balcony',
        name: 'Balcony',
        dimensionsCm: '150 × 330',
        widthCm: 150,
        heightCm: 330,
        notes: 'Adjacent to Dining · 3 concept balcony views',
        hotspotPolygon: '684,496 776,496 776,721 684,721',
        hotspotLabelPoint: { x: 730, y: 608 },
      },
      {
        id: 'a-dress1',
        name: 'Dressing Room 1',
        dimensionsCm: '190 × 115',
        widthCm: 190,
        heightCm: 115,
        isPlannable: false,
        notes: 'Attached to Bedroom 1 & Toilet 1',
        hotspotPolygon: '991,375 1161,375 1161,490 991,490',
        hotspotLabelPoint: { x: 1076, y: 432 },
      },
      {
        id: 'a-dress2',
        name: 'Dressing Room 2',
        dimensionsCm: '145 × 150',
        widthCm: 145,
        heightCm: 150,
        isPlannable: false,
        notes: 'Attached to Bedroom 2 & Toilet 2',
        hotspotPolygon: '1168,578 1268,578 1268,681 1168,681',
        hotspotLabelPoint: { x: 1218, y: 630 },
      },
      {
        id: 'a-toilet1',
        name: 'Toilet 1 (Bedroom 1)',
        dimensionsCm: '250 × 150',
        widthCm: 250,
        heightCm: 150,
        isPlannable: false,
        notes: 'Attached to Bedroom 1 via Dress (190 × 115 cm)',
        hotspotPolygon: '991,264 1161,264 1161,368 991,368',
        hotspotLabelPoint: { x: 1076, y: 316 },
      },
      {
        id: 'a-toilet2',
        name: 'Toilet 2 (Bedroom 2)',
        dimensionsCm: '240 × 150',
        widthCm: 240,
        heightCm: 150,
        isPlannable: false,
        notes: 'Attached to Bedroom 2 via Dress (145 × 150 cm)',
        hotspotPolygon: '1274,578 1440,578 1440,681 1274,681',
        hotspotLabelPoint: { x: 1357, y: 630 },
      },
      {
        id: 'a-toilet3',
        name: 'Toilet 3 (Bedroom 3)',
        dimensionsCm: '150 × 205',
        widthCm: 150,
        heightCm: 205,
        isPlannable: false,
        notes: 'Attached to Bedroom 3',
        hotspotPolygon: '684,953 789,953 789,1094 684,1094',
        hotspotLabelPoint: { x: 736, y: 1024 },
      },
    ],
  },
  {
    id: 'type-b-floors-1-12',
    typeCode: 'B',
    variantTitle: 'Type B — Typical Floor (1 to 12)',
    shortVariantLabel: 'Floors 1 to 12',
    drawingLabel: 'TYPE - B (3BHK)',
    floorRangeLabel: 'Typical Floor (1 to 12)',
    bhk: '3 BHK',
    reraCarpetSqFt: 1257,
    exclusiveBalconySqFt: 197,
    plinthSqFt: 1539,
    superBuiltUpSqFt: 1925,
    planPdfUrl: `${import.meta.env.BASE_URL}assets/lumina/plans/type_b_floors_1_to_12.pdf`,
    planImageUrl: `${import.meta.env.BASE_URL}assets/lumina/plans/renders/type_b_floors_1_to_12.png`,
    planSourceFile: 'THE_LUMINA_-B1__1__15f9e9ef.pdf',
    isPrimaryListing: true,
    drawingHighlights: [
      'Dedicated entrance Foyer leading into Living (560 × 330 cm) & Dining (390 × 340 cm)',
      '197 sq. ft. Exclusive Balcony Area including three balconies plus Terrace space',
      'Largest residence footprint at 1,925 sq. ft. Super Built-Up Area',
    ],
    rooms: [
      {
        id: 'b-foyer',
        name: 'Foyer',
        dimensionsCm: 'Entry vestibule',
        notes: 'Dimension not printed separately',
        hotspotPolygon: '743,123 845,123 845,379 743,379',
        hotspotLabelPoint: { x: 794, y: 251 },
      },
      {
        id: 'b-living',
        name: 'Living',
        dimensionsCm: '560 × 330',
        widthCm: 560,
        heightCm: 330,
        hotspotPolygon: '743,379 1124,379 1124,611 743,611',
        hotspotLabelPoint: { x: 933, y: 495 },
      },
      {
        id: 'b-dining',
        name: 'Dining',
        dimensionsCm: '390 × 340',
        widthCm: 390,
        heightCm: 340,
        hotspotPolygon: '743,611 1009,611 1009,842 743,842',
        hotspotLabelPoint: { x: 876, y: 726 },
      },
      {
        id: 'b-kitchen',
        name: 'Kitchen',
        dimensionsCm: '360 × 280',
        widthCm: 360,
        heightCm: 280,
        hotspotPolygon: '1009,618 1254,618 1254,809 1009,809',
        hotspotLabelPoint: { x: 1131, y: 713 },
      },
      {
        id: 'b-warea',
        name: 'Wash Area (W/Area)',
        dimensionsCm: '165 × 280',
        widthCm: 165,
        heightCm: 280,
        hotspotPolygon: '1261,618 1380,618 1380,809 1261,809',
        hotspotLabelPoint: { x: 1320, y: 713 },
      },
      {
        id: 'b-bed1',
        name: 'Bedroom 1',
        dimensionsCm: '400 × 315',
        widthCm: 400,
        heightCm: 315,
        notes: 'Balcony 165 × 230 · Toilet 165 × 225',
        hotspotPolygon: '852,123 1124,123 1124,379 852,379',
        hotspotLabelPoint: { x: 988, y: 251 },
      },
      {
        id: 'b-bed2',
        name: 'Bedroom 2',
        dimensionsCm: '350 × 480',
        widthCm: 350,
        heightCm: 480,
        notes: 'Balcony 410 × 150 · Toilet 150 × 250',
        hotspotPolygon: '1196,816 1435,816 1435,1147 1196,1147',
        hotspotLabelPoint: { x: 1315, y: 981 },
      },
      {
        id: 'b-bed3',
        name: 'Bedroom 3',
        dimensionsCm: '330 × 360',
        widthCm: 330,
        heightCm: 360,
        notes: 'Toilet 155 × 250',
        hotspotPolygon: '743,849 968,849 968,1095 743,1095',
        hotspotLabelPoint: { x: 855, y: 972 },
      },
      {
        id: 'b-balcony',
        name: 'Living Balcony',
        dimensionsCm: '180 × 235',
        widthCm: 180,
        heightCm: 235,
        notes: 'Adjacent to Living & Terrace',
        hotspotPolygon: '1128,448 1254,448 1254,608 1128,608',
        hotspotLabelPoint: { x: 1191, y: 528 },
      },
      {
        id: 'b-terrace',
        name: 'Terrace Pocket',
        dimensionsCm: 'Adjacent to Balcony',
        notes: 'Open terrace adjoining Living Balcony',
        hotspotPolygon: '1254,448 1345,448 1345,608 1254,608',
        hotspotLabelPoint: { x: 1300, y: 528 },
      },
      {
        id: 'b-balcony-bed1',
        name: 'Bedroom 1 Balcony',
        dimensionsCm: '165 × 230',
        widthCm: 165,
        heightCm: 230,
        notes: 'Attached to Bedroom 1',
        hotspotPolygon: '1132,123 1249,123 1249,282 1132,282',
        hotspotLabelPoint: { x: 1190, y: 202 },
      },
      {
        id: 'b-balcony-bed2',
        name: 'Bedroom 2 Balcony',
        dimensionsCm: '410 × 150',
        widthCm: 410,
        heightCm: 150,
        notes: 'Attached to Bedroom 2',
        hotspotPolygon: '1196,1152 1478,1152 1478,1254 1196,1254',
        hotspotLabelPoint: { x: 1337, y: 1203 },
      },
      {
        id: 'b-toilet1',
        name: 'Toilet 1 (Bedroom 1)',
        dimensionsCm: '165 × 225',
        widthCm: 165,
        heightCm: 225,
        isPlannable: false,
        notes: 'Attached to Bedroom 1',
        hotspotPolygon: '1132,288 1246,288 1246,442 1132,442',
        hotspotLabelPoint: { x: 1189, y: 365 },
      },
      {
        id: 'b-toilet2',
        name: 'Toilet 2 (Bedroom 2)',
        dimensionsCm: '150 × 250',
        widthCm: 150,
        heightCm: 250,
        isPlannable: false,
        notes: 'Attached to Bedroom 2',
        hotspotPolygon: '1087,925 1191,925 1191,1096 1087,1096',
        hotspotLabelPoint: { x: 1139, y: 1010 },
      },
      {
        id: 'b-toilet3',
        name: 'Toilet 3 (Bedroom 3)',
        dimensionsCm: '155 × 250',
        widthCm: 155,
        heightCm: 250,
        isPlannable: false,
        notes: 'Common / Bedroom 3 Toilet',
        hotspotPolygon: '975,925 1082,925 1082,1096 975,1096',
        hotspotLabelPoint: { x: 1028, y: 1010 },
      },
    ],
  },
  {
    id: 'type-c-first-v1',
    typeCode: 'C',
    variantTitle: 'Type C — First Floor (Variant 1)',
    shortVariantLabel: 'First Floor · V1',
    drawingLabel: 'TYPE - C (2BHK)',
    floorRangeLabel: 'First Floor (Variant 1)',
    bhk: '2 BHK',
    reraCarpetSqFt: 527,
    exclusiveBalconySqFt: 133,
    plinthSqFt: 707,
    superBuiltUpSqFt: 884,
    planPdfUrl: `${import.meta.env.BASE_URL}assets/lumina/plans/type_c_first_floor_v1.pdf`,
    planImageUrl: `${import.meta.env.BASE_URL}assets/lumina/plans/renders/type_c_first_floor_v1.png`,
    planSourceFile: 'THE_LUMINA_-C2__5__a399eecd.pdf',
    isPrimaryListing: true,
    drawingHighlights: [
      'Hall (410 × 280 cm) and Kitchen (215 × 300 cm) layout',
      '133 sq. ft. Exclusive Balcony Area distributed across three balconies',
      'First-floor residence adjoining First Floor Gym & Recreation level',
    ],
    rooms: [
      {
        id: 'c1-hall',
        name: 'Hall',
        dimensionsCm: '410 × 280',
        widthCm: 410,
        heightCm: 280,
        hotspotPolygon: '1005,252 1285,252 1285,442 1005,442',
        hotspotLabelPoint: { x: 1145, y: 347 },
      },
      {
        id: 'c1-kitchen',
        name: 'Kitchen',
        dimensionsCm: '215 × 300',
        widthCm: 215,
        heightCm: 300,
        hotspotPolygon: '846,252 1005,252 1005,456 846,456',
        hotspotLabelPoint: { x: 925, y: 354 },
      },
      {
        id: 'c1-bed1',
        name: 'Bedroom 1',
        dimensionsCm: '315 × 300',
        widthCm: 315,
        heightCm: 300,
        notes: 'Toilet 225 × 150',
        hotspotPolygon: '846,463 1067,463 1067,674 846,674',
        hotspotLabelPoint: { x: 956, y: 568 },
      },
      {
        id: 'c1-bed2',
        name: 'Bedroom 2',
        dimensionsCm: '310 × 300',
        widthCm: 310,
        heightCm: 300,
        notes: 'Toilet 150 × 240',
        hotspotPolygon: '1067,490 1285,490 1285,739 1135,739 1135,674 1067,674',
        hotspotLabelPoint: { x: 1185, y: 600 },
      },
      {
        id: 'c1-balcony-k',
        name: 'Kitchen Balcony',
        dimensionsCm: '150 × 300',
        widthCm: 150,
        heightCm: 300,
        hotspotPolygon: '744,252 842,252 842,456 744,456',
        hotspotLabelPoint: { x: 793, y: 354 },
      },
      {
        id: 'c1-balcony-s',
        name: 'Side Balcony',
        dimensionsCm: '150 × 300',
        widthCm: 150,
        heightCm: 300,
        hotspotPolygon: '744,463 842,463 842,667 744,667',
        hotspotLabelPoint: { x: 793, y: 565 },
      },
      {
        id: 'c1-balcony-b2',
        name: 'Bedroom 2 Balcony',
        dimensionsCm: '215 × 150',
        widthCm: 215,
        heightCm: 150,
        hotspotPolygon: '1135,739 1285,739 1285,840 1135,840',
        hotspotLabelPoint: { x: 1210, y: 789 },
      },
      {
        id: 'c1-toilet1',
        name: 'Toilet 1 (Bedroom 1)',
        dimensionsCm: '225 × 150',
        widthCm: 225,
        heightCm: 150,
        isPlannable: false,
        notes: 'Attached to Bedroom 1',
        hotspotPolygon: '852,675 1016,675 1016,778 852,778',
        hotspotLabelPoint: { x: 934, y: 726 },
      },
      {
        id: 'c1-toilet2',
        name: 'Toilet 2 (Bedroom 2)',
        dimensionsCm: '150 × 240',
        widthCm: 150,
        heightCm: 240,
        isPlannable: false,
        notes: 'Common / Bedroom 2 Toilet',
        hotspotPolygon: '1027,675 1130,675 1130,840 1027,840',
        hotspotLabelPoint: { x: 1078, y: 758 },
      },
    ],
  },
  {
    id: 'type-c-first-v2',
    typeCode: 'C',
    variantTitle: 'Type C — First Floor (Variant 2)',
    shortVariantLabel: 'First Floor · V2',
    drawingLabel: 'TYPE - C (2BHK)',
    floorRangeLabel: 'First Floor (Variant 2)',
    bhk: '2 BHK',
    reraCarpetSqFt: 575,
    exclusiveBalconySqFt: 85,
    plinthSqFt: 707,
    superBuiltUpSqFt: 884,
    planPdfUrl: `${import.meta.env.BASE_URL}assets/lumina/plans/type_c_first_floor_v2.pdf`,
    planImageUrl: `${import.meta.env.BASE_URL}assets/lumina/plans/renders/type_c_first_floor_v2.png`,
    planSourceFile: 'THE_LUMINA_-C2__4__c1ede5ce.pdf',
    isPrimaryListing: false,
    drawingHighlights: [
      'Expanded Living/Dining (483 × 300 cm) increasing internal RERA carpet to 575 sq. ft.',
      'Same 707 sq. ft. Plinth and 884 sq. ft. Super Built-Up envelope as Variant 1',
      'Two bedrooms (315 × 300 cm & 310 × 300 cm) with two bathrooms',
    ],
    rooms: [
      {
        id: 'c2-living',
        name: 'Living / Dining',
        dimensionsCm: '483 × 300',
        widthCm: 483,
        heightCm: 300,
        hotspotPolygon: '954,252 1285,252 1285,456 954,456',
        hotspotLabelPoint: { x: 1120, y: 354 },
      },
      {
        id: 'c2-kitchen',
        name: 'Kitchen',
        dimensionsCm: '30 × 300 (per drawing label)',
        hotspotPolygon: '751,252 954,252 954,456 751,456',
        hotspotLabelPoint: { x: 852, y: 354 },
      },
      {
        id: 'c2-bed1',
        name: 'Bedroom 1',
        dimensionsCm: '315 × 300',
        widthCm: 315,
        heightCm: 300,
        notes: 'Toilet 225 × 150',
        hotspotPolygon: '846,463 1067,463 1067,674 846,674',
        hotspotLabelPoint: { x: 956, y: 568 },
      },
      {
        id: 'c2-bed2',
        name: 'Bedroom 2',
        dimensionsCm: '310 × 300',
        widthCm: 310,
        heightCm: 300,
        notes: 'Toilet 150 × 240',
        hotspotPolygon: '1067,490 1285,490 1285,739 1135,739 1135,674 1067,674',
        hotspotLabelPoint: { x: 1185, y: 600 },
      },
      {
        id: 'c2-balcony-w',
        name: 'Balcony (West)',
        dimensionsCm: '150 × 300',
        widthCm: 150,
        heightCm: 300,
        hotspotPolygon: '744,463 842,463 842,667 744,667',
        hotspotLabelPoint: { x: 793, y: 565 },
      },
      {
        id: 'c2-balcony-s',
        name: 'Balcony (South)',
        dimensionsCm: '215 × 150',
        widthCm: 215,
        heightCm: 150,
        hotspotPolygon: '1135,739 1285,739 1285,840 1135,840',
        hotspotLabelPoint: { x: 1210, y: 789 },
      },
      {
        id: 'c2-toilet1',
        name: 'Toilet 1 (Bedroom 1)',
        dimensionsCm: '225 × 150',
        widthCm: 225,
        heightCm: 150,
        isPlannable: false,
        notes: 'Attached to Bedroom 1',
        hotspotPolygon: '852,675 1016,675 1016,778 852,778',
        hotspotLabelPoint: { x: 934, y: 726 },
      },
      {
        id: 'c2-toilet2',
        name: 'Toilet 2 (Bedroom 2)',
        dimensionsCm: '150 × 240',
        widthCm: 150,
        heightCm: 240,
        isPlannable: false,
        notes: 'Common / Bedroom 2 Toilet',
        hotspotPolygon: '1027,675 1130,675 1130,840 1027,840',
        hotspotLabelPoint: { x: 1078, y: 758 },
      },
    ],
  },
  {
    id: 'type-c-typical-2-11',
    typeCode: 'C',
    variantTitle: 'Type C — Typical Floor (2 to 11)',
    shortVariantLabel: 'Floors 2 to 11',
    drawingLabel: 'TYPE - C (2BHK)',
    floorRangeLabel: 'Typical Floor (2 to 11)',
    bhk: '2 BHK',
    reraCarpetSqFt: 710,
    exclusiveBalconySqFt: 38.32,
    plinthSqFt: 807,
    superBuiltUpSqFt: 1009,
    planPdfUrl: `${import.meta.env.BASE_URL}assets/lumina/plans/type_c_typical_2_to_11.pdf`,
    planImageUrl: `${import.meta.env.BASE_URL}assets/lumina/plans/renders/type_c_typical_2_to_11.png`,
    planSourceFile: 'THE_LUMINA_-C1__1__e07a9d19.pdf',
    isPrimaryListing: true,
    drawingHighlights: [
      'Dedicated Living (325 × 330 cm) and Dining (470 × 300 cm) separation',
      'Kitchen (300 × 260 cm) with Wash Area (155 × 140 cm) and Balcony (170 × 220 cm)',
      'Generous 315 × 360 cm and 310 × 360 cm bedrooms across floors 2 to 11',
    ],
    rooms: [
      {
        id: 'c3-living',
        name: 'Living',
        dimensionsCm: '325 × 330',
        widthCm: 325,
        heightCm: 330,
        hotspotPolygon: '1059,152 1280,152 1280,379 1059,379',
        hotspotLabelPoint: { x: 1170, y: 265 },
      },
      {
        id: 'c3-dining',
        name: 'Dining',
        dimensionsCm: '470 × 300',
        widthCm: 470,
        heightCm: 300,
        hotspotPolygon: '957,379 1280,379 1280,581 957,581',
        hotspotLabelPoint: { x: 1118, y: 480 },
      },
      {
        id: 'c3-kitchen',
        name: 'Kitchen',
        dimensionsCm: '300 × 260',
        widthCm: 300,
        heightCm: 260,
        hotspotPolygon: '848,152 1052,152 1052,335 848,335',
        hotspotLabelPoint: { x: 950, y: 243 },
      },
      {
        id: 'c3-warea',
        name: 'Wash Area (W/Area)',
        dimensionsCm: '155 × 140',
        widthCm: 155,
        heightCm: 140,
        hotspotPolygon: '848,335 953,335 953,431 848,431',
        hotspotLabelPoint: { x: 900, y: 383 },
      },
      {
        id: 'c3-balcony',
        name: 'Balcony',
        dimensionsCm: '170 × 220',
        widthCm: 170,
        heightCm: 220,
        hotspotPolygon: '848,431 957,431 957,581 848,581',
        hotspotLabelPoint: { x: 902, y: 506 },
      },
      {
        id: 'c3-bed1',
        name: 'Bedroom 1',
        dimensionsCm: '315 × 360',
        widthCm: 315,
        heightCm: 360,
        notes: 'Toilet 225 × 135',
        hotspotPolygon: '848,581 1062,581 1062,827 848,827',
        hotspotLabelPoint: { x: 955, y: 704 },
      },
      {
        id: 'c3-bed2',
        name: 'Bedroom 2',
        dimensionsCm: '310 × 360',
        widthCm: 310,
        heightCm: 360,
        notes: 'Toilet 150 × 240',
        hotspotPolygon: '1062,588 1280,588 1280,827 1062,827',
        hotspotLabelPoint: { x: 1171, y: 707 },
      },
      {
        id: 'c3-toilet1',
        name: 'Toilet 1 (Bedroom 1)',
        dimensionsCm: '225 × 135',
        widthCm: 225,
        heightCm: 135,
        isPlannable: false,
        notes: 'Attached to Bedroom 1',
        hotspotPolygon: '849,828 1012,828 1012,931 849,931',
        hotspotLabelPoint: { x: 930, y: 880 },
      },
      {
        id: 'c3-toilet2',
        name: 'Toilet 2 (Bedroom 2)',
        dimensionsCm: '150 × 240',
        widthCm: 150,
        heightCm: 240,
        isPlannable: false,
        notes: 'Common / Bedroom 2 Toilet',
        hotspotPolygon: '1022,828 1125,828 1125,985 1022,985',
        hotspotLabelPoint: { x: 1074, y: 906 },
      },
    ],
  },
  {
    id: 'type-c-typical-2-3',
    typeCode: 'C',
    variantTitle: 'Type C — Typical Floor (2 & 3)',
    shortVariantLabel: 'Floors 2 & 3',
    drawingLabel: 'TYPE - C (2BHK)',
    floorRangeLabel: 'Typical Floor (2 & 3)',
    bhk: '2 BHK',
    reraCarpetSqFt: 840,
    exclusiveBalconySqFt: 168,
    plinthSqFt: 1074,
    superBuiltUpSqFt: 1343,
    planPdfUrl: `${import.meta.env.BASE_URL}assets/lumina/plans/type_c_typical_2_to_3.pdf`,
    planImageUrl: `${import.meta.env.BASE_URL}assets/lumina/plans/renders/type_c_typical_2_to_3.png`,
    planSourceFile: 'THE_LUMINA_-C__1__b85414f7.pdf',
    isPrimaryListing: false,
    drawingHighlights: [
      'Larger 2 BHK floorplate with 840 sq. ft. RERA Carpet and 1,343 sq. ft. Super Built-Up',
      '168 sq. ft. Exclusive Balcony Area including three balconies and a Terrace (150 × 220 cm)',
      'Spacious Kitchen (450 × 260 cm) with Wash Area (245 × 160 cm)',
    ],
    rooms: [
      {
        id: 'c4-living',
        name: 'Living',
        dimensionsCm: '325 × 330',
        widthCm: 325,
        heightCm: 330,
        hotspotPolygon: '1124,134 1346,134 1346,362 1124,362',
        hotspotLabelPoint: { x: 1235, y: 248 },
      },
      {
        id: 'c4-dining',
        name: 'Dining',
        dimensionsCm: '470 × 330',
        widthCm: 470,
        heightCm: 330,
        hotspotPolygon: '1022,362 1346,362 1346,584 1022,584',
        hotspotLabelPoint: { x: 1184, y: 473 },
      },
      {
        id: 'c4-kitchen',
        name: 'Kitchen',
        dimensionsCm: '450 × 260',
        widthCm: 450,
        heightCm: 260,
        hotspotPolygon: '812,134 1117,134 1117,314 812,314',
        hotspotLabelPoint: { x: 964, y: 224 },
      },
      {
        id: 'c4-warea',
        name: 'Wash Area (W/Area)',
        dimensionsCm: '245 × 160',
        widthCm: 245,
        heightCm: 160,
        hotspotPolygon: '812,314 977,314 977,427 812,427',
        hotspotLabelPoint: { x: 894, y: 370 },
      },
      {
        id: 'c4-balcony',
        name: 'Dining Balcony',
        dimensionsCm: '170 × 220',
        widthCm: 170,
        heightCm: 220,
        hotspotPolygon: '903,430 1022,430 1022,584 903,584',
        hotspotLabelPoint: { x: 962, y: 507 },
      },
      {
        id: 'c4-terrace',
        name: 'Terrace',
        dimensionsCm: '150 × 220',
        widthCm: 150,
        heightCm: 220,
        hotspotPolygon: '805,430 903,430 903,584 805,584',
        hotspotLabelPoint: { x: 854, y: 507 },
      },
      {
        id: 'c4-bed1',
        name: 'Bedroom 1',
        dimensionsCm: '315 × 360',
        widthCm: 315,
        heightCm: 360,
        notes: 'Balcony 150 × 360 · Toilet 225 × 150',
        hotspotPolygon: '905,591 1127,591 1127,843 905,843',
        hotspotLabelPoint: { x: 1016, y: 717 },
      },
      {
        id: 'c4-bed2',
        name: 'Bedroom 2',
        dimensionsCm: '310 × 360',
        widthCm: 310,
        heightCm: 360,
        notes: 'Balcony 215 × 150 · Toilet 150 × 240',
        hotspotPolygon: '1127,591 1346,591 1346,908 1189,908 1189,843 1127,843',
        hotspotLabelPoint: { x: 1236, y: 735 },
      },
      {
        id: 'c4-balcony-bed1',
        name: 'Bedroom 1 Balcony',
        dimensionsCm: '150 × 360',
        widthCm: 150,
        heightCm: 360,
        notes: 'Attached to Bedroom 1',
        hotspotPolygon: '805,591 903,591 903,835 805,835',
        hotspotLabelPoint: { x: 854, y: 713 },
      },
      {
        id: 'c4-balcony-bed2',
        name: 'Bedroom 2 Balcony',
        dimensionsCm: '215 × 150',
        widthCm: 215,
        heightCm: 150,
        notes: 'Attached to Bedroom 2',
        hotspotPolygon: '1190,909 1347,909 1347,1018 1190,1018',
        hotspotLabelPoint: { x: 1268, y: 963 },
      },
      {
        id: 'c4-toilet1',
        name: 'Toilet 1 (Bedroom 1)',
        dimensionsCm: '225 × 150',
        widthCm: 225,
        heightCm: 150,
        isPlannable: false,
        notes: 'Attached to Bedroom 1',
        hotspotPolygon: '923,844 1078,844 1078,947 923,947',
        hotspotLabelPoint: { x: 1000, y: 895 },
      },
      {
        id: 'c4-toilet2',
        name: 'Toilet 2 (Bedroom 2)',
        dimensionsCm: '150 × 240',
        widthCm: 150,
        heightCm: 240,
        isPlannable: false,
        notes: 'Common / Bedroom 2 Toilet',
        hotspotPolygon: '1087,844 1190,844 1190,1008 1087,1008',
        hotspotLabelPoint: { x: 1138, y: 926 },
      },
    ],
  },
];

export const APARTMENT_TYPE_GROUPS: ApartmentTypeGroup[] = [
  {
    typeCode: 'A',
    title: 'THE LUMINA — A(1)',
    bhk: '3 BHK',
    summary:
      'Signature three-bedroom corner residence with separate living and dining rooms, dedicated dress enclosures, and utility wash area.',
    floorCoverageNote: 'Typical Floor (4 to 12)',
    variants: APARTMENT_VARIANTS.filter((v) => v.typeCode === 'A'),
  },
  {
    typeCode: 'B',
    title: 'Type B Residences',
    bhk: '3 BHK',
    summary:
      'Expansive three-bedroom residence featuring an entry foyer, 560 × 330 cm living hall, terrace pocket, and multiple private balconies.',
    floorCoverageNote: 'Typical Floor (1 to 12)',
    variants: APARTMENT_VARIANTS.filter((v) => v.typeCode === 'B'),
  },
  {
    typeCode: 'C',
    title: 'Type C Residences',
    bhk: '2 BHK',
    summary:
      'Four distinct two-bedroom configurations across the First Floor and Typical Floors 2 to 11, each with verified floor-specific dimensions.',
    floorCoverageNote: 'Floor-specific layouts: First Floor (V1 & V2), Typical (2–11), Typical (2 & 3)',
    variants: APARTMENT_VARIANTS.filter((v) => v.typeCode === 'C'),
  },
];

export const FACILITY_HIGHLIGHTS: FacilityHighlight[] = [
  {
    id: 'ground-parking-lobby',
    levelLabel: 'Ground Floor',
    title: 'Arrival Lobby, Recreation & EV Parking',
    areaMetric: '34.66 sq.m Recreation',
    drawingReference: 'GROUND FLOOR PLAN',
    planPdfUrl: `${import.meta.env.BASE_URL}assets/lumina/plans/ground_floor.pdf`,
    planImageUrl: `${import.meta.env.BASE_URL}assets/lumina/plans/renders/ground_floor.png`,
    details: [
      'The schedule lists 16 cars and 7 two-wheelers, with accessible parking shown separately on the drawing',
      'EV Charger bay, 1:12 slope accessible ramp, and accessible toilet (150 × 170 cm)',
      'Caretaker Room, Fire Control Room (270 × 150 cm), and Electrical/Generator Room',
    ],
  },
  {
    id: 'first-floor-gym',
    levelLabel: 'First Floor',
    title: 'Dedicated Gymnasium & Recreation',
    areaMetric: '25.18 sq.m',
    drawingReference: 'FIRST FLOOR (SCALE 1:100)',
    planPdfUrl: `${import.meta.env.BASE_URL}assets/lumina/plans/first_floor_recreation.pdf`,
    planImageUrl: `${import.meta.env.BASE_URL}assets/lumina/plans/renders/first_floor_recreation.png`,
    details: [
      'Enclosed fitness and recreation room integrated at the first-floor podium core',
      'Direct access via Passenger Lift (200 × 190 cm) and Fire Lift (270 × 190 cm)',
      'Co-located on First Floor alongside Type A, B and C residences',
    ],
  },
  {
    id: 'twelfth-floor-recreation',
    levelLabel: '12th Floor',
    title: 'Sky-Level Indoor Recreation Lounge',
    areaMetric: '78 sq.m',
    drawingReference: '12 TH FLOOR (SCALE 1:100)',
    planPdfUrl: `${import.meta.env.BASE_URL}assets/lumina/plans/twelfth_floor_recreation.pdf`,
    planImageUrl: `${import.meta.env.BASE_URL}assets/lumina/plans/renders/twelfth_floor_recreation.png`,
    details: [
      'Documented indoor recreation hall featuring chess tables and group seating',
      'Co-located with 12th-floor THE LUMINA — A(1) and Type B 3 BHK residences',
      'Accessible by dual lift shafts and main/fire staircases',
    ],
  },
  {
    id: 'terrace-recreation-solar',
    levelLabel: 'Terrace Floor',
    title: 'Open Terrace Recreation & Solar Infrastructure',
    areaMetric: '78 sq.m Open Recreation · 25,000 Ltrs Solar',
    drawingReference: 'TERRACE FLOOR PLAN (SCALE 1:100)',
    planPdfUrl: `${import.meta.env.BASE_URL}assets/lumina/plans/terrace_floor.pdf`,
    planImageUrl: `${import.meta.env.BASE_URL}assets/lumina/plans/renders/terrace_floor.png`,
    details: [
      'Landscaped Open Recreation zone with 150 cm brick parapet and safety grill mesh',
      '25,000 Ltrs capacity Solar Water Heater System and dual Open Terrace decks',
      'Two bio bins in a dedicated enclosure',
    ],
  },
];

export const BUILDING_LEVEL_SUMMARIES: BuildingLevelSummary[] = [
  {
    id: 'level-terrace',
    levelName: 'Terrace Level',
    configurationsPresent: 'Open Terrace & Services',
    keySpaces: 'Open Recreation (78 sq.m), 25,000 Ltrs Solar Water Heater System, Bio Bins',
    planPdfUrl: `${import.meta.env.BASE_URL}assets/lumina/plans/terrace_floor.pdf`,
    planImageUrl: `${import.meta.env.BASE_URL}assets/lumina/plans/renders/terrace_floor.png`,
  },
  {
    id: 'level-12',
    levelName: '12th Floor',
    configurationsPresent: 'THE LUMINA — A(1) (Floors 4–12) · Type B (Floors 1–12)',
    keySpaces: '78 sq.m Indoor Recreation Hall + THE LUMINA — A(1) & Type B layouts',
    planPdfUrl: `${import.meta.env.BASE_URL}assets/lumina/plans/twelfth_floor_recreation.pdf`,
    planImageUrl: `${import.meta.env.BASE_URL}assets/lumina/plans/renders/twelfth_floor_recreation.png`,
  },
  {
    id: 'level-4-11',
    levelName: 'Typical Floors 4 to 11',
    configurationsPresent: 'THE LUMINA — A(1) (3 BHK) · Type B (3 BHK) · Type C (2 BHK)',
    keySpaces: 'THE LUMINA — A(1) (1,610 sq.ft), Type B (1,925 sq.ft), Type C (1,009 sq.ft)',
    planPdfUrl: `${import.meta.env.BASE_URL}assets/lumina/plans/type_a_floors_4_to_12.pdf`,
    planImageUrl: `${import.meta.env.BASE_URL}assets/lumina/plans/renders/type_a_floors_4_to_12.png`,
  },
  {
    id: 'level-2-3',
    levelName: 'Typical Floors 2 & 3',
    configurationsPresent: 'Type A (additional PNR drawing) · Type B (3 BHK, Floors 1–12) · Type C (2 BHK, Floors 2–11 & 2–3)',
    keySpaces: 'Type B (1,925 sq.ft), Type C variants (1,009 / 1,343 sq.ft)',
    planPdfUrl: `${import.meta.env.BASE_URL}assets/lumina/plans/type_c_typical_2_to_3.pdf`,
    planImageUrl: `${import.meta.env.BASE_URL}assets/lumina/plans/renders/type_c_typical_2_to_3.png`,
  },
  {
    id: 'level-1',
    levelName: 'First Floor',
    configurationsPresent: 'Type A · Type B · Type C (two separate unit drawings)',
    keySpaces: 'Gym and recreation (25.18 sq.m) beside the three residences',
    planPdfUrl: `${import.meta.env.BASE_URL}assets/lumina/plans/first_floor_recreation.pdf`,
    planImageUrl: `${import.meta.env.BASE_URL}assets/lumina/plans/renders/first_floor_recreation.png`,
  },
  {
    id: 'level-ground',
    levelName: 'Ground Floor',
    configurationsPresent: 'Arrival, Lobby & Surface Parking',
    keySpaces: 'Recreation (34.66 sq.m), 16 Four-Wheeler, 7 Two-Wheeler, EV Charger, Caretaker',
    planPdfUrl: `${import.meta.env.BASE_URL}assets/lumina/plans/ground_floor.pdf`,
    planImageUrl: `${import.meta.env.BASE_URL}assets/lumina/plans/renders/ground_floor.png`,
  },
  {
    id: 'level-basement',
    levelName: 'Basement Floor',
    configurationsPresent: 'Sub-surface Parking & Utilities',
    keySpaces: '18 Four-Wheeler, 26 Two-Wheeler, 50,217 Ltr Water Tank, Fire Pump & Tanks',
    planPdfUrl: `${import.meta.env.BASE_URL}assets/lumina/plans/basement_floor.pdf`,
    planImageUrl: `${import.meta.env.BASE_URL}assets/lumina/plans/renders/basement_floor.png`,
  },
];

// Clearly labelled demonstration-only sample identifiers (not actual unit-to-floor mappings or live availability).
export const SAMPLE_BOOKING_UNITS: SampleBookingUnit[] = [
  {
    sampleId: 'demo-a-01',
    sampleLabel: 'Sample Unit A-Demo-01',
    variantId: 'type-a-floors-4-12',
    sampleFloorNote: 'Illustrative floor within verified range (4–12)',
    simulatedStatus: 'Simulated Available',
  },
  {
    sampleId: 'demo-a-02',
    sampleLabel: 'Sample Unit A-Demo-02',
    variantId: 'type-a-floors-4-12',
    sampleFloorNote: 'Illustrative floor within verified range (4–12)',
    simulatedStatus: 'Simulated On Hold',
  },
  {
    sampleId: 'demo-b-01',
    sampleLabel: 'Sample Unit B-Demo-01',
    variantId: 'type-b-floors-1-12',
    sampleFloorNote: 'Illustrative floor within verified range (1–12)',
    simulatedStatus: 'Simulated Available',
  },
  {
    sampleId: 'demo-b-02',
    sampleLabel: 'Sample Unit B-Demo-02',
    variantId: 'type-b-floors-1-12',
    sampleFloorNote: 'Illustrative floor within verified range (1–12)',
    simulatedStatus: 'Simulated Available',
  },
  {
    sampleId: 'demo-c1-01',
    sampleLabel: 'Sample Unit C1-Demo-01',
    variantId: 'type-c-first-v1',
    sampleFloorNote: 'Illustrative First Floor Variant 1 sample',
    simulatedStatus: 'Simulated Available',
  },
  {
    sampleId: 'demo-c2-01',
    sampleLabel: 'Sample Unit C2-Demo-01',
    variantId: 'type-c-first-v2',
    sampleFloorNote: 'Illustrative First Floor Variant 2 sample',
    simulatedStatus: 'Simulated Available',
  },
  {
    sampleId: 'demo-c3-01',
    sampleLabel: 'Sample Unit C3-Demo-01',
    variantId: 'type-c-typical-2-11',
    sampleFloorNote: 'Illustrative Typical Floor (2–11) sample',
    simulatedStatus: 'Simulated Available',
  },
  {
    sampleId: 'demo-c3-02',
    sampleLabel: 'Sample Unit C3-Demo-02',
    variantId: 'type-c-typical-2-11',
    sampleFloorNote: 'Illustrative Typical Floor (2–11) sample',
    simulatedStatus: 'Simulated On Hold',
  },
  {
    sampleId: 'demo-c4-01',
    sampleLabel: 'Sample Unit C4-Demo-01',
    variantId: 'type-c-typical-2-3',
    sampleFloorNote: 'Illustrative Typical Floor (2 & 3) sample',
    simulatedStatus: 'Simulated Available',
  },
];
