/**
 * ============================================================================
 * THE LUMINA — 2D BLUEPRINT SVG GENERATOR
 * ============================================================================
 * Generates an architectural SVG blueprint directly from TypeA1FloorPlanData.
 * Coordinates are 1:1 with physical centimetres (1 unit = 1 cm).
 * ============================================================================
 */

import type { TypeA1FloorPlanData, WallOpeningSpec } from './typeA1Plan';

export interface BlueprintSvgOptions {
  width?: number | string;
  height?: number | string;
  showGrid?: boolean;
  showDimensions?: boolean;
  showLabels?: boolean;
  showDoorSwings?: boolean;
  showTitleBlock?: boolean;
  transparentBg?: boolean;
  theme?: 'blueprint-dark' | 'overlay-vector';
}

const CATEGORY_COLORS_DARK: Record<string, { fill: string; stroke: string; text: string }> = {
  living: { fill: 'rgba(245, 158, 11, 0.10)', stroke: '#F59E0B', text: '#FDE68A' },
  dining: { fill: 'rgba(217, 119, 6, 0.10)', stroke: '#D97706', text: '#FCD34D' },
  bedroom: { fill: 'rgba(59, 130, 246, 0.10)', stroke: '#3B82F6', text: '#93C5FD' },
  kitchen: { fill: 'rgba(16, 185, 129, 0.10)', stroke: '#10B981', text: '#6EE7B7' },
  utility: { fill: 'rgba(20, 184, 166, 0.10)', stroke: '#14B8A6', text: '#5EEAD4' },
  toilet: { fill: 'rgba(99, 102, 241, 0.10)', stroke: '#6366F1', text: '#A5B4FC' },
  dressing: { fill: 'rgba(168, 85, 247, 0.10)', stroke: '#A855F7', text: '#D8B4FE' },
  balcony: { fill: 'rgba(34, 197, 94, 0.12)', stroke: '#22C55E', text: '#86EFAC' },
};

export function generateBlueprintSvg(
  data: TypeA1FloorPlanData,
  options: BlueprintSvgOptions = {}
): string {
  const {
    showGrid = true,
    showDimensions = true,
    showLabels = true,
    showDoorSwings = true,
    showTitleBlock = true,
    transparentBg = false,
    theme = 'blueprint-dark',
  } = options;

  const isOverlay = theme === 'overlay-vector' || transparentBg;
  const bbox = data.boundary.boundingBox;
  const padLeft = 110;
  const padRight = 110;
  const padTop = 130;
  const padBottom = showTitleBlock ? 235 : 90;

  const minX = bbox.x - padLeft;
  const minY = bbox.y - padTop;
  const totalW = bbox.width + padLeft + padRight;
  const totalH = bbox.length + padTop + padBottom;
  const bgFill = isOverlay ? 'none' : '#090E17';
  const openingMaskColor = isOverlay ? 'rgba(9, 14, 23, 0.0)' : '#090E17';

  const svgParts: string[] = [];

  svgParts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${minX} ${minY} ${totalW} ${totalH}" width="100%" height="100%" style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">`
  );

  svgParts.push(`
  <defs>
    <pattern id="grid-minor" width="50" height="50" patternUnits="userSpaceOnUse">
      <path d="M 50 0 L 0 0 0 50" fill="none" stroke="#1E293B" stroke-width="0.75" stroke-opacity="0.5"/>
    </pattern>
    <pattern id="grid-major" width="100" height="100" patternUnits="userSpaceOnUse">
      <rect width="100" height="100" fill="url(#grid-minor)" />
      <path d="M 100 0 L 0 0 0 100" fill="none" stroke="#334155" stroke-width="1.2" stroke-opacity="0.6"/>
    </pattern>
    <filter id="shadow" x="-5%" y="-5%" width="110%" height="110%">
      <feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="#000000" flood-opacity="0.5"/>
    </filter>
  </defs>
`);

  if (!isOverlay) {
    svgParts.push(
      `  <rect x="${minX}" y="${minY}" width="${totalW}" height="${totalH}" fill="${bgFill}"/>`
    );
    if (showGrid) {
      svgParts.push(
        `  <rect x="${minX}" y="${minY}" width="${totalW}" height="${totalH}" fill="url(#grid-major)"/>`
      );
    }
  }

  // Outer Apartment Footprint Boundary (Scaled CAD guide)
  const boundaryPoints = data.boundary.polygon.map((p) => `${p.x},${p.y}`).join(' ');
  svgParts.push(`
  <!-- Scaled CAD Apartment Footprint Envelope (Provisional Placement) -->
  <polygon points="${boundaryPoints}" fill="none" stroke="#38BDF8" stroke-width="1.5" stroke-dasharray="8 4" stroke-opacity="0.45"/>
`);

  // Rooms Layer
  svgParts.push(`  <!-- 15 Individual Spaces -->\n  <g id="rooms-layer">`);
  for (const room of data.rooms) {
    const pts = room.polygon.map((p) => `${p.x},${p.y}`).join(' ');
    const isProvisionalProj =
      room.featureClassification === 'provisional-exterior-projection' ||
      room.status === 'provisional-requires-verification';

    const baseColors = CATEGORY_COLORS_DARK[room.category] || {
      fill: 'rgba(148, 163, 184, 0.10)',
      stroke: '#94A3B8',
      text: '#E2E8F0',
    };

    const colors = isProvisionalProj
      ? {
          fill: isOverlay ? 'rgba(234, 179, 8, 0.18)' : 'rgba(234, 179, 8, 0.10)',
          stroke: '#EAB308',
          text: '#FDE047',
        }
      : isOverlay
        ? {
            fill: 'rgba(14, 165, 233, 0.14)',
            stroke: '#38BDF8',
            text: '#0284C7',
          }
        : baseColors;

    const strokeDash = isProvisionalProj ? 'stroke-dasharray="6 4"' : '';

    svgParts.push(`    <g id="${room.id}" class="room-group">
      <polygon points="${pts}" fill="${colors.fill}" stroke="${colors.stroke}" stroke-width="${isProvisionalProj ? '2' : '1'}" stroke-opacity="0.85" ${strokeDash}/>`);

    if (showLabels) {
      const isNarrow = room.bounds.width < 180 || room.bounds.length < 180;
      const titleSize = isNarrow ? 11 : 14;
      const pillW = 24;
      const pillH = 16;

      svgParts.push(`      <g transform="translate(${room.labelPosition.x}, ${room.labelPosition.y - (isNarrow ? 6 : 12)})">
        <rect x="${-pillW / 2}" y="-20" width="${pillW}" height="${pillH}" rx="3" fill="${colors.stroke}" fill-opacity="0.28" stroke="${colors.stroke}" stroke-width="1"/>
        <text x="0" y="-8" text-anchor="middle" fill="${isOverlay ? '#FFFFFF' : colors.text}" font-size="10" font-weight="700">${room.number}</text>
        <text x="0" y="3" text-anchor="middle" fill="${isOverlay ? '#0F172A' : '#F8FAFC'}" font-size="${titleSize}" font-weight="700" letter-spacing="0.3">${room.name.toUpperCase()}</text>
      </g>`);
    }

    if (isProvisionalProj) {
      svgParts.push(`      <g transform="translate(${room.labelPosition.x}, ${room.labelPosition.y - 36})">
        <rect x="-52" y="-12" width="104" height="14" rx="3" fill="#EAB308" fill-opacity="0.25" stroke="#EAB308" stroke-width="0.9"/>
        <text x="0" y="-2" text-anchor="middle" fill="${isOverlay ? '#854D0E' : '#FDE047'}" font-size="7.5" font-weight="700" letter-spacing="0.3">PROVISIONAL PROJECTION</text>
      </g>`);
    }

    if (showDimensions && room.dimensions.printedLabel) {
      const isNarrow = room.bounds.width < 180 || room.bounds.length < 180;
      const dimY = room.labelPosition.y + (isNarrow ? 16 : 20);
      const areaY = room.labelPosition.y + (isNarrow ? 30 : 36);
      const dimSize = isNarrow ? 10 : 12.5;
      const areaSize = isNarrow ? 9.5 : 10.5;

      svgParts.push(`      <text x="${room.labelPosition.x}" y="${dimY}" text-anchor="middle" fill="${isOverlay ? '#1E293B' : '#CBD5E1'}" font-size="${dimSize}" font-weight="600">${room.dimensions.printedLabel}</text>
      <text x="${room.labelPosition.x}" y="${areaY}" text-anchor="middle" fill="${isOverlay ? '#334155' : '#64748B'}" font-size="${areaSize}" font-weight="500">${room.dimensions.areaSqM.toFixed(2)} sq.m (${room.dimensions.areaSqFt.toFixed(1)} sq.ft)</text>`);
    }

    svgParts.push(`    </g>`);
  }
  svgParts.push(`  </g>`);

  // Walls Layer
  svgParts.push(`\n  <!-- Wall Segments Layer (Provisional Thickness Assumptions: 20cm Ext / 12cm Int; Thinner Non-Structural Alcoves) -->\n  <g id="walls-layer">`);
  for (const wall of data.walls) {
    const isAlcove = wall.wallKind === 'non-structural-alcove';
    const strokeWidth = isAlcove ? Math.min(wall.thicknessCm, 6) : wall.thicknessCm;
    const strokeColor = isOverlay
      ? wall.isExterior
        ? 'rgba(220, 38, 38, 0.72)'
        : isAlcove
          ? 'rgba(245, 158, 11, 0.85)'
          : 'rgba(234, 88, 12, 0.72)'
      : wall.isExterior
        ? '#0284C7'
        : isAlcove
          ? '#94A3B8'
          : '#475569';
    const dashAttr = isAlcove ? ' stroke-dasharray="8 4"' : '';
    svgParts.push(
      `    <line id="${wall.id}" x1="${wall.start.x}" y1="${wall.start.y}" x2="${wall.end.x}" y2="${wall.end.y}" stroke="${strokeColor}" stroke-width="${strokeWidth}" stroke-linecap="square" stroke-opacity="0.92"${dashAttr}/>`
    );
  }
  svgParts.push(`  </g>`);

  // Wall Openings Layer
  svgParts.push(`\n  <!-- Wall Openings, Windows & Parapet Layer -->\n  <g id="openings-layer">`);
  for (const wall of data.walls) {
    for (const op of wall.openings) {
      renderOpening(op, svgParts, showDoorSwings, openingMaskColor, isOverlay);
    }
  }
  svgParts.push(`  </g>`);

  // Architectural Details Layer (counters, service shaft nibs)
  if (data.architecturalDetails && data.architecturalDetails.length > 0) {
    svgParts.push(`\n  <!-- Non-Wall Architectural Details (CAD Counters & Shaft Nibs) -->\n  <g id="architectural-details-layer">`);
    for (const detail of data.architecturalDetails) {
      const ptsAttr = detail.points.map((p) => `${p.x},${p.y}`).join(' ');
      if (detail.kind === 'counter-line') {
        const stroke = isOverlay ? '#0D9488' : '#2DD4BF';
        svgParts.push(
          `    <polyline id="${detail.id}" points="${ptsAttr}" fill="none" stroke="${stroke}" stroke-width="3" stroke-dasharray="10 5" stroke-opacity="0.9"/>`
        );
      } else if (detail.kind === 'shaft-nib') {
        const xs = detail.points.map((p) => p.x);
        const ys = detail.points.map((p) => p.y);
        const minDx = Math.min(...xs);
        const maxDx = Math.max(...xs);
        const minDy = Math.min(...ys);
        const maxDy = Math.max(...ys);
        const fill = isOverlay ? 'rgba(15, 23, 42, 0.28)' : '#0F172A';
        const stroke = isOverlay ? '#0F172A' : '#94A3B8';
        svgParts.push(`    <g id="${detail.id}">
      <polygon points="${ptsAttr}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
      <line x1="${minDx}" y1="${minDy}" x2="${maxDx}" y2="${maxDy}" stroke="${stroke}" stroke-width="1.4"/>
      <line x1="${maxDx}" y1="${minDy}" x2="${minDx}" y2="${maxDy}" stroke="${stroke}" stroke-width="1.4"/>
    </g>`);
      }
    }
    svgParts.push(`  </g>`);
  }

  if (!isOverlay) {
    // Compass Rose reflecting BOTH Plan-View & Actual CAD Drawing Compass
    const compassX = minX + totalW - 105;
    const compassY = minY + 75;
    svgParts.push(`
  <!-- Compass Rose (Note: Original CAD Compass is rotated 90° CW: Sheet Top = True East) -->
  <g id="compass" transform="translate(${compassX}, ${compassY})">
    <circle cx="0" cy="0" r="32" fill="#0B132B" stroke="#38BDF8" stroke-width="1.5" stroke-opacity="0.6"/>
    <!-- CAD True North points LEFT (-X) -->
    <polygon points="-26,0 -4,-7 0,0" fill="#EF4444"/>
    <polygon points="-26,0 -4,7 0,0" fill="#DC2626"/>
    <!-- CAD True South points RIGHT (+X) -->
    <polygon points="26,0 4,-7 0,0" fill="#94A3B8"/>
    <polygon points="26,0 4,7 0,0" fill="#64748B"/>
    <text x="-38" y="4" text-anchor="end" fill="#EF4444" font-size="11" font-weight="800">N</text>
    <text x="38" y="4" text-anchor="start" fill="#94A3B8" font-size="10" font-weight="600">S</text>
    <text x="0" y="-36" text-anchor="middle" fill="#94A3B8" font-size="10" font-weight="600">E</text>
    <text x="0" y="44" text-anchor="middle" fill="#94A3B8" font-size="10" font-weight="600">W</text>
    <text x="0" y="59" text-anchor="middle" fill="#64748B" font-size="8.5" font-weight="600">CAD COMPASS</text>
  </g>
`);

    // Metric Scale Bar
    const scaleX = minX + 55;
    const scaleY = minY + 75;
    svgParts.push(`
  <g id="scale-bar" transform="translate(${scaleX}, ${scaleY})">
    <text x="0" y="-12" fill="#94A3B8" font-size="11" font-weight="600" letter-spacing="0.5">METRIC SCALE (1 SVG unit = 1 cm · Proportional CAD Grid)</text>
    <rect x="0" y="0" width="500" height="6" fill="#1E293B" stroke="#38BDF8" stroke-width="1"/>
    <rect x="0" y="0" width="100" height="6" fill="#38BDF8"/>
    <rect x="200" y="0" width="100" height="6" fill="#38BDF8"/>
    <rect x="400" y="0" width="100" height="6" fill="#38BDF8"/>
    <line x1="0" y1="0" x2="0" y2="12" stroke="#38BDF8" stroke-width="1"/>
    <line x1="100" y1="0" x2="100" y2="12" stroke="#38BDF8" stroke-width="1"/>
    <line x1="200" y1="0" x2="200" y2="12" stroke="#38BDF8" stroke-width="1"/>
    <line x1="300" y1="0" x2="300" y2="12" stroke="#38BDF8" stroke-width="1"/>
    <line x1="400" y1="0" x2="400" y2="12" stroke="#38BDF8" stroke-width="1"/>
    <line x1="500" y1="0" x2="500" y2="12" stroke="#38BDF8" stroke-width="1"/>
    <text x="0" y="24" text-anchor="middle" fill="#94A3B8" font-size="10">0</text>
    <text x="100" y="24" text-anchor="middle" fill="#94A3B8" font-size="10">1m</text>
    <text x="200" y="24" text-anchor="middle" fill="#94A3B8" font-size="10">2m</text>
    <text x="300" y="24" text-anchor="middle" fill="#94A3B8" font-size="10">3m</text>
    <text x="400" y="24" text-anchor="middle" fill="#94A3B8" font-size="10">4m</text>
    <text x="500" y="24" text-anchor="middle" fill="#94A3B8" font-size="10">5m</text>
  </g>
`);
  }

  if (showTitleBlock && !isOverlay) {
    const titleX = minX + 45;
    const titleY = minY + totalH - 190;
    const titleW = totalW - 90;
    const titleH = 160;

    svgParts.push(`
  <g id="title-block" transform="translate(${titleX}, ${titleY})" filter="url(#shadow)">
    <rect x="0" y="0" width="${titleW}" height="${titleH}" rx="8" fill="#0B132B" stroke="#1E3A8A" stroke-width="1.5"/>
    <rect x="0" y="0" width="${titleW}" height="4" fill="#38BDF8"/>

    <text x="28" y="34" fill="#38BDF8" font-size="11" font-weight="700" letter-spacing="1.5">PNR HOMES PVT. LTD. · TYPE A(1) VALIDATED COORDINATE BLUEPRINT</text>
    <text x="28" y="62" fill="#F8FAFC" font-size="21" font-weight="700" letter-spacing="0.5">THE LUMINA — TYPE A(1) 3-BHK APARTMENT</text>
    <text x="28" y="86" fill="#94A3B8" font-size="12.5" font-weight="400">13 Verified Room Dimensions · 2 Provisional Exterior Projections (Balcony 2 &amp; 3 excluded from RERA Balcony)</text>
    <text x="28" y="108" fill="#FDE047" font-size="11.5" font-weight="600">PROVISIONAL ASSUMPTIONS: Clear Ceiling 280 cm · Walls 20 cm Ext / 12 cm Int · Opening Widths/Sills · Global X/Y Envelope</text>
    <text x="28" y="130" fill="#64748B" font-size="11" font-weight="500">Dashed yellow boxes indicate unlabelled exterior CAD projections requiring architectural verification.</text>

    <line x1="${titleW - 460}" y1="18" x2="${titleW - 460}" y2="${titleH - 18}" stroke="#1E293B" stroke-width="1.5"/>

    <text x="${titleW - 435}" y="34" fill="#38BDF8" font-size="11" font-weight="700" letter-spacing="1">CERTIFIED RERA STATS (FROM PDF):</text>
    <text x="${titleW - 435}" y="58" fill="#E2E8F0" font-size="13" font-weight="500">RERA Carpet Area:</text>
    <text x="${titleW - 265}" y="58" fill="#38BDF8" font-size="13" font-weight="700">${data.boundary.reraCarpetSqFt.toLocaleString()} sq. ft.</text>
    <text x="${titleW - 180}" y="58" fill="#64748B" font-size="11">(106.00 sq.m)</text>

    <text x="${titleW - 435}" y="80" fill="#E2E8F0" font-size="13" font-weight="500">Exclusive Balcony Area:</text>
    <text x="${titleW - 265}" y="80" fill="#38BDF8" font-size="13" font-weight="700">${data.boundary.exclusiveBalconySqFt} sq. ft.</text>
    <text x="${titleW - 180}" y="80" fill="#64748B" font-size="11">(Balcony 1 only)</text>

    <text x="${titleW - 435}" y="102" fill="#E2E8F0" font-size="13" font-weight="500">Plinth Area:</text>
    <text x="${titleW - 265}" y="102" fill="#E2E8F0" font-size="13" font-weight="700">${data.boundary.plinthSqFt.toLocaleString()} sq. ft.</text>
    <text x="${titleW - 180}" y="102" fill="#64748B" font-size="11">(119.57 sq.m)</text>

    <text x="${titleW - 435}" y="124" fill="#E2E8F0" font-size="13" font-weight="500">Super Built-Up Area:</text>
    <text x="${titleW - 265}" y="124" fill="#FCD34D" font-size="13" font-weight="700">${data.boundary.superBuiltUpSqFt.toLocaleString()} sq. ft.</text>
    <text x="${titleW - 180}" y="124" fill="#64748B" font-size="11">(149.57 sq.m)</text>
  </g>
`);
  }

  svgParts.push(`</svg>`);
  return svgParts.join('\n');
}

function renderOpening(
  op: WallOpeningSpec,
  svgParts: string[],
  showDoorSwings: boolean,
  maskColor: string,
  isOverlay: boolean
) {
  const dx = op.end.x - op.start.x;
  const dy = op.end.y - op.start.y;
  const len = Math.hypot(dx, dy);
  if (len < 1) return;

  const isHorizontal = Math.abs(dx) >= Math.abs(dy);

  if (op.kind === 'window' || op.kind === 'ventilator') {
    const isVent = op.kind === 'ventilator';
    const glassColor = isVent ? '#A5B4FC' : '#38BDF8';
    const frameColor = isOverlay ? '#0F172A' : '#E2E8F0';

    if (isHorizontal) {
      const x1 = Math.min(op.start.x, op.end.x);
      const x2 = Math.max(op.start.x, op.end.x);
      const y = op.start.y;
      svgParts.push(`    <!-- ${op.id} (provisional width ${op.widthCm} cm) -->
      ${!isOverlay ? `<rect x="${x1}" y="${y - 9}" width="${x2 - x1}" height="18" fill="${maskColor}" stroke="none"/>` : ''}
      <line x1="${x1}" y1="${y - 4}" x2="${x2}" y2="${y - 4}" stroke="${glassColor}" stroke-width="2.5"/>
      <line x1="${x1}" y1="${y + 4}" x2="${x2}" y2="${y + 4}" stroke="${glassColor}" stroke-width="2.5"/>
      <line x1="${x1}" y1="${y - 9}" x2="${x1}" y2="${y + 9}" stroke="${frameColor}" stroke-width="2"/>
      <line x1="${x2}" y1="${y - 9}" x2="${x2}" y2="${y + 9}" stroke="${frameColor}" stroke-width="2"/>`);
    } else {
      const y1 = Math.min(op.start.y, op.end.y);
      const y2 = Math.max(op.start.y, op.end.y);
      const x = op.start.x;
      svgParts.push(`    <!-- ${op.id} (provisional width ${op.widthCm} cm) -->
      ${!isOverlay ? `<rect x="${x - 9}" y="${y1}" width="18" height="${y2 - y1}" fill="${maskColor}" stroke="none"/>` : ''}
      <line x1="${x - 4}" y1="${y1}" x2="${x - 4}" y2="${y2}" stroke="${glassColor}" stroke-width="2.5"/>
      <line x1="${x + 4}" y1="${y1}" x2="${x + 4}" y2="${y2}" stroke="${glassColor}" stroke-width="2.5"/>
      <line x1="${x - 9}" y1="${y1}" x2="${x + 9}" y2="${y1}" stroke="${frameColor}" stroke-width="2"/>
      <line x1="${x - 9}" y1="${y2}" x2="${x + 9}" y2="${y2}" stroke="${frameColor}" stroke-width="2"/>`);
    }
  } else if (op.kind === 'parapet') {
    const capFill = isOverlay ? 'rgba(15, 23, 42, 0.55)' : '#1E293B';
    const capEdge = isOverlay ? '#0F172A' : '#94A3B8';
    if (isHorizontal) {
      const x1 = Math.min(op.start.x, op.end.x);
      const x2 = Math.max(op.start.x, op.end.x);
      const y = op.start.y;
      svgParts.push(`    <!-- Solid Parapet ${op.id} (provisional height ${op.sillHeightCm} cm) -->
      <rect x="${x1}" y="${y - 9}" width="${x2 - x1}" height="18" fill="${capFill}" stroke="${capEdge}" stroke-width="1.8"/>`);
    } else {
      const y1 = Math.min(op.start.y, op.end.y);
      const y2 = Math.max(op.start.y, op.end.y);
      const x = op.start.x;
      svgParts.push(`    <!-- Solid Parapet ${op.id} (provisional height ${op.sillHeightCm} cm) -->
      <rect x="${x - 9}" y="${y1}" width="18" height="${y2 - y1}" fill="${capFill}" stroke="${capEdge}" stroke-width="1.8"/>`);
    }
  } else if (op.kind === 'sliding-door') {
    const y1 = Math.min(op.start.y, op.end.y);
    const y2 = Math.max(op.start.y, op.end.y);
    const x = op.start.x;
    const hHalf = (y2 - y1) / 2;
    svgParts.push(`    <!-- Sliding Door ${op.id} -->
      ${!isOverlay ? `<rect x="${x - 7}" y="${y1}" width="14" height="${y2 - y1}" fill="${maskColor}" stroke="none"/>` : ''}
      <line x1="${x - 3}" y1="${y1}" x2="${x - 3}" y2="${y1 + hHalf + 10}" stroke="#38BDF8" stroke-width="3"/>
      <line x1="${x + 3}" y1="${y1 + hHalf - 10}" x2="${x + 3}" y2="${y2}" stroke="#38BDF8" stroke-width="3"/>`);
  } else if (op.kind === 'archway') {
    if (isHorizontal) {
      const x1 = Math.min(op.start.x, op.end.x);
      const x2 = Math.max(op.start.x, op.end.x);
      const y = op.start.y;
      svgParts.push(`    <!-- Archway ${op.id} -->
      ${!isOverlay ? `<rect x="${x1}" y="${y - 7}" width="${x2 - x1}" height="14" fill="${maskColor}" stroke="none"/>` : ''}
      <line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="#64748B" stroke-width="1.5" stroke-dasharray="3 3"/>`);
    } else {
      const y1 = Math.min(op.start.y, op.end.y);
      const y2 = Math.max(op.start.y, op.end.y);
      const x = op.start.x;
      svgParts.push(`    <!-- Archway ${op.id} -->
      ${!isOverlay ? `<rect x="${x - 7}" y="${y1}" width="14" height="${y2 - y1}" fill="${maskColor}" stroke="none"/>` : ''}
      <line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="#64748B" stroke-width="1.5" stroke-dasharray="3 3"/>`);
    }
  } else if (op.kind === 'door') {
    const r = op.widthCm;
    const leafColor = isOverlay ? '#0F172A' : '#E2E8F0';
    const arcColor = isOverlay ? '#DC2626' : '#64748B';

    if (isHorizontal) {
      const x1 = Math.min(op.start.x, op.end.x);
      const x2 = Math.max(op.start.x, op.end.x);
      const y = op.start.y;
      const hingeAtWest = op.swingDirection?.includes('hinge-west') ?? true;
      const swingNorth = op.swingDirection?.startsWith('north') ?? true;
      const hx = hingeAtWest ? x1 : x2;
      const latchX = hingeAtWest ? x2 : x1;
      const tipY = swingNorth ? y - r : y + r;
      // SVG (+X right, +Y down) sweep flag via 2D cross product (latch - hinge) x (tip - hinge)
      const sweep = (latchX - hx) * (tipY - y) > 0 ? 1 : 0;

      svgParts.push(`    <!-- Door ${op.id} -->
      ${!isOverlay ? `<rect x="${x1}" y="${y - 7}" width="${x2 - x1}" height="14" fill="${maskColor}" stroke="none"/>` : ''}
      <line x1="${hx}" y1="${y}" x2="${hx}" y2="${tipY}" stroke="${leafColor}" stroke-width="2.5"/>
      ${showDoorSwings ? `<path d="M ${latchX} ${y} A ${r} ${r} 0 0 ${sweep} ${hx} ${tipY}" fill="none" stroke="${arcColor}" stroke-width="1.2" stroke-dasharray="3 3"/>` : ''}`);
    } else {
      const y1 = Math.min(op.start.y, op.end.y);
      const y2 = Math.max(op.start.y, op.end.y);
      const x = op.start.x;
      const hingeAtNorth = op.swingDirection?.includes('hinge-north') ?? true;
      const swingEast = op.swingDirection?.startsWith('east') ?? true;
      const hy = hingeAtNorth ? y1 : y2;
      const latchY = hingeAtNorth ? y2 : y1;
      const tipX = swingEast ? x + r : x - r;
      // SVG (+X right, +Y down) sweep flag via 2D cross product (latch - hinge) x (tip - hinge)
      const sweep = -(latchY - hy) * (tipX - x) > 0 ? 1 : 0;

      svgParts.push(`    <!-- Door ${op.id} -->
      ${!isOverlay ? `<rect x="${x - 7}" y="${y1}" width="14" height="${y2 - y1}" fill="${maskColor}" stroke="none"/>` : ''}
      <line x1="${x}" y1="${hy}" x2="${tipX}" y2="${hy}" stroke="${leafColor}" stroke-width="2.5"/>
      ${showDoorSwings ? `<path d="M ${x} ${latchY} A ${r} ${r} 0 0 ${sweep} ${tipX} ${hy}" fill="none" stroke="${arcColor}" stroke-width="1.2" stroke-dasharray="3 3"/>` : ''}`);
    }
  }
}
