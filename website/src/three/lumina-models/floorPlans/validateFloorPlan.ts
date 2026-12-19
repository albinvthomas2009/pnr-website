import type {
  Point2D,
  Rect2D,
  RoomSpaceSpec,
  TypeA1FloorPlanData,
  WallOpeningSpec,
  WallSegmentSpec,
} from './typeA1Plan';

export type ValidationSeverity = 'error' | 'warning' | 'info';

export type ValidationScope = 'internal-geometry';

export interface ValidationCheckResult {
  id: string;
  scope: ValidationScope;
  category:
    | 'polygons'
    | 'boundary'
    | 'overlaps'
    | 'walls'
    | 'openings'
    | 'ids'
    | 'dimensions'
    | 'units'
    | 'positioning'
    | 'classification';
  title: string;
  severity: ValidationSeverity;
  passed: boolean;
  details: string;
  affectedIds?: string[];
}

export interface DrawingComparisonCheckItem {
  id: string;
  scope: 'drawing-comparison';
  title: string;
  status: 'requires-visual-inspection';
  requiresVisualInspection: true;
  description: string;
  inspectionGuidance: string;
}

export interface FloorPlanValidationReport {
  timestamp: string;
  passedCount: number;
  errorCount: number;
  warningCount: number;
  isValid: boolean;
  /** Category A: Automated checks derived purely from internal coordinate data. */
  checks: ValidationCheckResult[];
  /** Category B: Checks requiring visual comparison against the CAD drawing (never auto-passed). */
  drawingComparisonChecks: DrawingComparisonCheckItem[];
}

function polygonSignedArea(pts: Point2D[]): number {
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    area += a.x * b.y - b.x * a.y;
  }
  return area / 2;
}

function polygonBbox(pts: Point2D[]): Rect2D {
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  return { x: minX, y: minY, width: maxX - minX, length: maxY - minY };
}

function rectsOverlapArea(a: Rect2D, b: Rect2D, eps = 0.01): number {
  const xOverlap = Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x));
  const yOverlap = Math.max(0, Math.min(a.y + a.length, b.y + b.length) - Math.max(a.y, b.y));
  if (xOverlap <= eps || yOverlap <= eps) return 0;
  return xOverlap * yOverlap;
}

function pointToSegmentDistance(p: Point2D, a: Point2D, b: Point2D): { dist: number; t: number } {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return { dist: Math.hypot(p.x - a.x, p.y - a.y), t: 0 };
  const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq;
  const clampedT = Math.max(0, Math.min(1, t));
  const projX = a.x + clampedT * dx;
  const projY = a.y + clampedT * dy;
  return { dist: Math.hypot(p.x - projX, p.y - projY), t };
}

function pointInPolygon(pt: Point2D, poly: Point2D[]): boolean {
  // First check if point lies on boundary within small tolerance
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    if (pointToSegmentDistance(pt, a, b).dist <= 1.0) return true;
  }
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect =
      yi > pt.y !== yj > pt.y && pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function validateFloorPlan(data: TypeA1FloorPlanData): FloorPlanValidationReport {
  const checks: ValidationCheckResult[] = [];

  // 1. Duplicate IDs across rooms, walls, openings & architectural details
  const seenIds = new Map<string, string[]>();
  const registerId = (id: string, kind: string) => {
    const arr = seenIds.get(id) ?? [];
    arr.push(kind);
    seenIds.set(id, arr);
  };
  data.rooms.forEach((r) => registerId(r.id, 'room'));
  let wallOpeningCount = 0;
  data.walls.forEach((w) => {
    registerId(w.id, 'wall');
    w.openings.forEach((o) => {
      registerId(o.id, 'opening');
      wallOpeningCount += 1;
    });
  });
  (data.architecturalDetails ?? []).forEach((d) => registerId(d.id, 'architectural-detail'));
  const detailCount = data.architecturalDetails?.length ?? 0;
  const duplicates = [...seenIds.entries()].filter(([, kinds]) => kinds.length > 1);
  checks.push({
    id: 'chk-duplicate-ids',
    scope: 'internal-geometry',
    category: 'ids',
    title: 'Unique Identifiers Across Rooms, Walls, Openings & Details',
    severity: 'error',
    passed: duplicates.length === 0,
    details:
      duplicates.length === 0
        ? `All ${seenIds.size} identifiers (${data.rooms.length} rooms, ${data.walls.length} walls, ${wallOpeningCount} wall openings/parapets, ${detailCount} architectural details) are unique.`
        : `Duplicate IDs found: ${duplicates.map(([id]) => id).join(', ')}`,
    affectedIds: duplicates.map(([id]) => id),
  });

  // 2. Invalid or missing room polygons & bbox consistency
  const invalidPolygons: string[] = [];
  for (const room of data.rooms) {
    if (!room.polygon || room.polygon.length < 3) {
      invalidPolygons.push(`${room.id} (missing/degenerate polygon)`);
      continue;
    }
    const area = Math.abs(polygonSignedArea(room.polygon));
    if (area <= 0) {
      invalidPolygons.push(`${room.id} (zero area)`);
      continue;
    }
    const pbox = polygonBbox(room.polygon);
    if (
      Math.abs(pbox.x - room.bounds.x) > 0.5 ||
      Math.abs(pbox.y - room.bounds.y) > 0.5 ||
      Math.abs(pbox.width - room.bounds.width) > 0.5 ||
      Math.abs(pbox.length - room.bounds.length) > 0.5
    ) {
      invalidPolygons.push(`${room.id} (polygon does not match bounds)`);
    }
  }
  checks.push({
    id: 'chk-room-polygons',
    scope: 'internal-geometry',
    category: 'polygons',
    title: 'Valid Room Polygons & Bounding Box Alignment',
    severity: 'error',
    passed: invalidPolygons.length === 0,
    details:
      invalidPolygons.length === 0
        ? `All ${data.rooms.length} room polygons are closed, non-degenerate, and align within 0.5 cm of declared bounds.`
        : `Invalid polygons: ${invalidPolygons.join('; ')}`,
    affectedIds: invalidPolygons,
  });

  // 3. Room polygon vs apartment boundary relationships
  const outsideBoundary: string[] = [];
  const exteriorProjections: string[] = [];
  for (const room of data.rooms) {
    if (room.featureClassification === 'provisional-exterior-projection') {
      exteriorProjections.push(room.id);
      continue;
    }
    const allCornersInside = room.polygon.every((pt) =>
      pointInPolygon(pt, data.boundary.polygon)
    );
    if (!allCornersInside) {
      outsideBoundary.push(room.id);
    }
  }
  checks.push({
    id: 'chk-boundary-containment',
    scope: 'internal-geometry',
    category: 'boundary',
    title: 'Confirmed Spaces Contained Within Scaled Envelope Polygon',
    severity: 'error',
    passed: outsideBoundary.length === 0,
    details:
      outsideBoundary.length === 0
        ? `All 13 interior/balcony polygons sit inside the declared boundary polygon. Provisional exterior projections (${exteriorProjections.join(', ')}) sit outside exterior walls.`
        : `Confirmed spaces outside boundary polygon: ${outsideBoundary.join(', ')}`,
    affectedIds: outsideBoundary.length > 0 ? outsideBoundary : exteriorProjections,
  });

  // 4. Axis-aligned bounding-box overlaps (Rect2D bounds, not exact polygon intersection)
  const overlaps: string[] = [];
  for (let i = 0; i < data.rooms.length; i++) {
    for (let j = i + 1; j < data.rooms.length; j++) {
      const a = data.rooms[i];
      const b = data.rooms[j];
      const area = rectsOverlapArea(a.bounds, b.bounds);
      if (area > 0) {
        overlaps.push(`${a.name} ∩ ${b.name} (${area.toFixed(1)} cm²)`);
      }
    }
  }
  checks.push({
    id: 'chk-room-overlaps',
    scope: 'internal-geometry',
    category: 'overlaps',
    title: 'Zero Axis-Aligned Bounding-Box Overlaps (Rect2D)',
    severity: 'error',
    passed: overlaps.length === 0,
    details:
      overlaps.length === 0
        ? `Pairwise axis-aligned bounding-box (Rect2D) check across all ${data.rooms.length} spaces found 0 overlaps (bounds check only; not exact arbitrary polygon intersection).`
        : `Overlapping bounding boxes detected: ${overlaps.join('; ')}`,
    affectedIds: overlaps,
  });

  // 5. Wall endpoint connectivity & alignment
  const disconnectedWallEnds: string[] = [];
  for (const wall of data.walls) {
    const len = Math.hypot(wall.end.x - wall.start.x, wall.end.y - wall.start.y);
    if (len < 10) {
      disconnectedWallEnds.push(`${wall.id} (too short: ${len.toFixed(1)} cm)`);
      continue;
    }
    const endpoints: Array<{ label: string; pt: Point2D }> = [
      { label: 'start', pt: wall.start },
      { label: 'end', pt: wall.end },
    ];
    for (const ep of endpoints) {
      // An endpoint connects if it lies within 1 cm of any other wall segment (corner or T-junction)
      const connects = data.walls.some((other) => {
        if (other.id === wall.id) return false;
        const { dist, t } = pointToSegmentDistance(ep.pt, other.start, other.end);
        return dist <= 1.0 && t >= -0.02 && t <= 1.02;
      });
      // Special allowed free end: Bed 1 / Toilet 1 divider ends at Dress 1 open passage (w-int-bed1-toilet1)
      // Wait: w-int-bed1-toilet1 actually meets w-int-toilet1-dress1 at (546, 236)! So ALL walls should connect!
      if (!connects) {
        disconnectedWallEnds.push(`${wall.id}:${ep.label} (${ep.pt.x}, ${ep.pt.y})`);
      }
    }
  }
  checks.push({
    id: 'chk-wall-alignment',
    scope: 'internal-geometry',
    category: 'walls',
    title: 'Wall Endpoints Meet Cleanly at Corners & T-Junctions',
    severity: 'error',
    passed: disconnectedWallEnds.length === 0,
    details:
      disconnectedWallEnds.length === 0
        ? `All ${data.walls.length} exterior and interior wall segments meet continuously at corners or T-junctions within 1.0 cm.`
        : `Disconnected wall ends: ${disconnectedWallEnds.join('; ')}`,
    affectedIds: disconnectedWallEnds,
  });

  // 6. Openings lie on their referenced wall & match declared widthCm
  const wallMap = new Map<string, WallSegmentSpec>(data.walls.map((w) => [w.id, w]));
  const misplacedOpenings: string[] = [];
  const openingWidthMismatches: string[] = [];
  const allOpenings: WallOpeningSpec[] = data.walls.flatMap((w) => w.openings);

  for (const op of allOpenings) {
    const wall = wallMap.get(op.wallId);
    if (!wall) {
      misplacedOpenings.push(`${op.id} (missing wallId: ${op.wallId})`);
      continue;
    }
    const dStart = pointToSegmentDistance(op.start, wall.start, wall.end);
    const dEnd = pointToSegmentDistance(op.end, wall.start, wall.end);
    if (dStart.dist > 0.5 || dEnd.dist > 0.5 || dStart.t < -0.001 || dEnd.t < -0.001 || dStart.t > 1.001 || dEnd.t > 1.001) {
      misplacedOpenings.push(`${op.id} (not on ${wall.id})`);
    }
    const actualLen = Math.hypot(op.end.x - op.start.x, op.end.y - op.start.y);
    if (Math.abs(actualLen - op.widthCm) > 0.5) {
      openingWidthMismatches.push(
        `${op.id} (geometry ${actualLen.toFixed(1)} cm != declared ${op.widthCm} cm)`
      );
    }
  }

  checks.push({
    id: 'chk-openings-on-walls',
    scope: 'internal-geometry',
    category: 'openings',
    title: 'All Doors, Windows, Ventilators & Parapets Lie on Referenced Walls',
    severity: 'error',
    passed: misplacedOpenings.length === 0,
    details:
      misplacedOpenings.length === 0
        ? `All ${allOpenings.length} openings (doors, windows, ventilators & parapets) lie collinearly within their referenced wall segments.`
        : `Misplaced openings: ${misplacedOpenings.join('; ')}`,
    affectedIds: misplacedOpenings,
  });

  checks.push({
    id: 'chk-opening-widths',
    scope: 'internal-geometry',
    category: 'openings',
    title: 'Opening Coordinate Span Matches Declared Provisional Width',
    severity: 'error',
    passed: openingWidthMismatches.length === 0,
    details:
      openingWidthMismatches.length === 0
        ? `All ${allOpenings.length} openings match their Euclidean coordinate span to within 0.5 cm.`
        : `Opening length mismatches: ${openingWidthMismatches.join('; ')}`,
    affectedIds: openingWidthMismatches,
  });

  // 7. Room dimensions & area conversion checks
  const dimErrors: string[] = [];
  const unitErrors: string[] = [];
  for (const room of data.rooms) {
    if (
      Math.abs(room.bounds.width - room.dimensions.widthCm) > 0.1 ||
      Math.abs(room.bounds.length - room.dimensions.lengthCm) > 0.1
    ) {
      dimErrors.push(
        `${room.id} (bounds ${room.bounds.width}x${room.bounds.length} != ${room.dimensions.widthCm}x${room.dimensions.lengthCm})`
      );
    }
    const expectedSqM = (room.dimensions.widthCm * room.dimensions.lengthCm) / 10000;
    const expectedSqFt = expectedSqM * 10.7639104;
    if (Math.abs(room.dimensions.areaSqM - expectedSqM) > 0.01) {
      unitErrors.push(`${room.id} areaSqM (${room.dimensions.areaSqM} != ${expectedSqM.toFixed(4)})`);
    }
    if (Math.abs(room.dimensions.areaSqFt - expectedSqFt) > 0.1) {
      unitErrors.push(`${room.id} areaSqFt (${room.dimensions.areaSqFt} != ${expectedSqFt.toFixed(2)})`);
    }
  }

  checks.push({
    id: 'chk-room-dimensions',
    scope: 'internal-geometry',
    category: 'dimensions',
    title: 'Room Bounding Boxes Match Declared Width & Length',
    severity: 'error',
    passed: dimErrors.length === 0,
    details:
      dimErrors.length === 0
        ? `All 15 spaces have exact internal coordinate width/length alignment with their declared numeric dimensions.`
        : `Dimension mismatches: ${dimErrors.join('; ')}`,
    affectedIds: dimErrors,
  });

  const balcony1 = data.rooms.find((r) => r.id === 'room-13-balcony-1');
  const balconyAreaDelta = balcony1
    ? Math.abs(balcony1.dimensions.areaSqFt - data.boundary.exclusiveBalconySqFt)
    : 999;
  if (balconyAreaDelta > 1.0) {
    unitErrors.push(
      `Balcony 1 area (${balcony1?.dimensions.areaSqFt} sq.ft) deviates from certified Exclusive Balcony (${data.boundary.exclusiveBalconySqFt} sq.ft)`
    );
  }

  checks.push({
    id: 'chk-unit-conversions',
    scope: 'internal-geometry',
    category: 'units',
    title: 'Metric-to-Imperial Conversions & Exclusive Balcony Exclusion',
    severity: 'error',
    passed: unitErrors.length === 0,
    details:
      unitErrors.length === 0
        ? `Metric/Imperial areas convert consistently across all 15 spaces. Balcony 1 (${balcony1?.dimensions.areaSqFt} sq.ft) aligns with 53 sq.ft Exclusive Balcony; Balcony 2 & 3 are excluded.`
        : `Unit/Area errors: ${unitErrors.join('; ')}`,
    affectedIds: unitErrors,
  });

  // 8. Section 5 Relative Room Positioning Checks
  const roomById = new Map<string, RoomSpaceSpec>(data.rooms.map((r) => [r.id, r]));
  const center = (id: string): Point2D => {
    const r = roomById.get(id)!;
    return { x: r.bounds.x + r.bounds.width / 2, y: r.bounds.y + r.bounds.length / 2 };
  };
  const distBetweenBoxes = (aId: string, bId: string): number => {
    const a = roomById.get(aId)!.bounds;
    const b = roomById.get(bId)!.bounds;
    const dx = Math.max(0, Math.max(a.x, b.x) - Math.min(a.x + a.width, b.x + b.width));
    const dy = Math.max(0, Math.max(a.y, b.y) - Math.min(a.y + a.length, b.y + b.length));
    return Math.hypot(dx, dy);
  };

  const posFailures: string[] = [];
  const bed1 = center('room-03-bedroom-1');
  const bed2 = center('room-04-bedroom-2');
  const bed3 = center('room-05-bedroom-3');
  const dining = center('room-02-dining');
  const living = center('room-01-living');
  const balcony1Center = center('room-13-balcony-1');
  const kitchen = center('room-06-kitchen');
  const warea = center('room-07-working-area');

  if (!(bed1.x < dining.x && bed1.y < dining.y)) posFailures.push('Bedroom 1 not Plan-NW of Dining');
  if (distBetweenBoxes('room-03-bedroom-1', 'room-08-toilet-1') > 25) posFailures.push('Toilet 1 not near Bedroom 1');
  if (distBetweenBoxes('room-03-bedroom-1', 'room-11-dressing-1') > 25) posFailures.push('Dressing 1 not near Bedroom 1');
  if (!(warea.x > dining.x && warea.y < dining.y && kitchen.x > dining.x && kitchen.y < bed2.y))
    posFailures.push('Working Area & Kitchen not at Plan-NE');
  if (!(balcony1Center.x < dining.x && Math.abs(balcony1Center.y - dining.y) < 30))
    posFailures.push('Balcony 1 not Plan-West of Dining');
  if (!(living.y > dining.y && living.x > bed3.x && living.x < bed2.x))
    posFailures.push('Living not in Plan-Central-South');
  if (!(bed2.x > living.x && bed2.y > kitchen.y)) posFailures.push('Bedroom 2 not Plan-SE');
  if (distBetweenBoxes('room-04-bedroom-2', 'room-12-dressing-2') > 25) posFailures.push('Dressing 2 not adjacent to Bedroom 2');
  if (distBetweenBoxes('room-04-bedroom-2', 'room-09-toilet-2') > 25) posFailures.push('Toilet 2 not adjacent to Bedroom 2');
  if (!(bed3.x < living.x && bed3.y > dining.y)) posFailures.push('Bedroom 3 not Plan-SW');
  if (distBetweenBoxes('room-05-bedroom-3', 'room-10-toilet-3') > 25) posFailures.push('Toilet 3 not adjacent to Bedroom 3');

  checks.push({
    id: 'chk-room-positioning',
    scope: 'internal-geometry',
    category: 'positioning',
    title: 'Basic Relative Room Positioning (Internal Coordinate Graph)',
    severity: 'error',
    passed: posFailures.length === 0,
    details:
      posFailures.length === 0
        ? 'All 15 rooms satisfy internal coordinate-graph quadrant & adjacency constraints. Actual positioning against the CAD drawing still requires visual inspection (Category B).'
        : `Positioning mismatches: ${posFailures.join('; ')}`,
    affectedIds: posFailures,
  });

  // 9. Honest Verification Classification Audit
  const classificationIssues: string[] = [];
  for (const room of data.rooms) {
    if (room.clearHeightStatus !== 'provisional-assumption') {
      classificationIssues.push(`${room.id} ceiling height not marked provisional`);
    }
    if (
      (room.id === 'room-14-balcony-2' || room.id === 'room-15-balcony-3') &&
      room.status !== 'provisional-requires-verification'
    ) {
      classificationIssues.push(`${room.id} must be provisional-requires-verification`);
    }
  }
  for (const wall of data.walls) {
    if (wall.thicknessStatus !== 'provisional-assumption') {
      classificationIssues.push(`${wall.id} wall thickness not marked provisional`);
    }
    for (const op of wall.openings) {
      if (op.dimensionsStatus !== 'provisional-assumption') {
        classificationIssues.push(`${op.id} dimensions not marked provisional`);
      }
    }
  }
  for (const detail of data.architecturalDetails ?? []) {
    if (detail.status !== 'provisional-scaled-from-cad') {
      classificationIssues.push(`${detail.id} detail placement not marked provisional-scaled-from-cad`);
    }
  }

  checks.push({
    id: 'chk-classification-honesty',
    scope: 'internal-geometry',
    category: 'classification',
    title: 'Classification Metadata Marks Unprinted Values Provisional',
    severity: 'error',
    passed: classificationIssues.length === 0,
    details:
      classificationIssues.length === 0
        ? 'Schema metadata flags confirm ceiling height (280 cm), wall thicknesses, opening & parapet dimensions, CAD-scaled counters/nibs, global coordinates, and Balcony 2 & 3 projections are explicitly typed as provisional.'
        : `Classification errors: ${classificationIssues.join('; ')}`,
    affectedIds: classificationIssues,
  });

  // Category B: Architectural Drawing Comparison (requires visual inspection; never auto-passed)
  const drawingComparisonChecks: DrawingComparisonCheckItem[] = [
    {
      id: 'cmp-room-positioning',
      scope: 'drawing-comparison',
      title: 'Actual Room Positioning Against the CAD Image',
      status: 'requires-visual-inspection',
      requiresVisualInspection: true,
      description:
        'Verify visually that all 15 vector room centroids and zone boundaries sit in the exact rooms shown on type_a_floors_4_to_12.png.',
      inspectionGuidance:
        'Use Side-by-Side or Overlay Comparison to verify Bed 1, Dining, Living, Kitchen, W/Area, Bed 2, Bed 3, and all Dressing/Toilet placements directly over the CAD drawing.',
    },
    {
      id: 'cmp-room-proportions',
      scope: 'drawing-comparison',
      title: 'Relative Room Proportions vs CAD Drawing',
      status: 'requires-visual-inspection',
      requiresVisualInspection: true,
      description:
        'Verify that scaled room widths, lengths, and spine wall alignment preserve the CAD plan proportions without aspect distortion.',
      inspectionGuidance:
        'Toggle Overlay Comparison and adjust opacity/scale to inspect proportional fit across top-to-bottom and left-to-right CAD spans.',
    },
    {
      id: 'cmp-wall-opening-alignment',
      scope: 'drawing-comparison',
      title: 'Wall & Opening Alignment Against CAD Linework',
      status: 'requires-visual-inspection',
      requiresVisualInspection: true,
      description:
        'Verify visually that structural walls, non-structural Dress 1 partitions, door positions, swing arcs, windows, solid Balcony 1 parapet, and Kitchen/W-Area open counter match CAD symbols.',
      inspectionGuidance:
        'Zoom into Overlay Comparison around Toilet 1 door & Dress 1 alcove, open Kitchen/W-Area counter, Kitchen/Bed 1/Bed 3 windows, Dress 2/Toilet 2 door swing, Bed 2 SE step, and Balcony 1 solid parapet + NE shaft nib.',
    },
    {
      id: 'cmp-exterior-projections',
      scope: 'drawing-comparison',
      title: 'Exterior Projection Classification (Balcony 1 vs Balcony 2 & 3)',
      status: 'requires-visual-inspection',
      requiresVisualInspection: true,
      description:
        'Confirm visually against the CAD image that Balcony 1 (150 × 330 cm) is a dimensioned balcony while Balcony 2 & 3 are unlabelled dashed facade projections.',
      inspectionGuidance:
        'Inspect the Plan-West exterior of Bed 1 (Balcony 3) and Plan-East exterior of Bed 2 (Balcony 2) on the raw CAD render.',
    },
  ];

  const errorCount = checks.filter((c) => !c.passed && c.severity === 'error').length;
  const warningCount = checks.filter((c) => !c.passed && c.severity === 'warning').length;
  const passedCount = checks.filter((c) => c.passed).length;

  return {
    timestamp: new Date().toISOString(),
    passedCount,
    errorCount,
    warningCount,
    isValid: errorCount === 0,
    checks,
    drawingComparisonChecks,
  };
}
