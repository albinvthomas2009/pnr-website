export const SNAP_GRID_CM = 10;

export interface FurnitureCatalogItem {
  type: string;
  label: string;
  widthCm: number;
  depthCm: number;
  category: 'Seating' | 'Dining' | 'Bedroom' | 'Storage';
}

export interface PlacedFurnitureItem {
  instanceId: string;
  type: string;
  label: string;
  widthCm: number;
  depthCm: number;
  xCm: number;
  yCm: number;
  rotationDeg: number;
}

export interface RectCm {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const FURNITURE_CATALOG: FurnitureCatalogItem[] = [
  { type: 'sofa-3', label: '3-Seater Sofa', widthCm: 210, depthCm: 90, category: 'Seating' },
  { type: 'armchair', label: 'Lounge Armchair', widthCm: 85, depthCm: 85, category: 'Seating' },
  { type: 'coffee-table', label: 'Coffee Table', widthCm: 120, depthCm: 65, category: 'Seating' },
  { type: 'dining-6', label: '6-Seat Dining Set', widthCm: 180, depthCm: 95, category: 'Dining' },
  { type: 'dining-4', label: '4-Seat Dining Set', widthCm: 130, depthCm: 85, category: 'Dining' },
  { type: 'queen-bed', label: 'Queen Bed', widthCm: 160, depthCm: 205, category: 'Bedroom' },
  { type: 'wardrobe', label: 'Wardrobe Unit', widthCm: 150, depthCm: 60, category: 'Storage' },
  { type: 'study-desk', label: 'Study Desk', widthCm: 120, depthCm: 60, category: 'Storage' },
];

export function snapToGridCm(valueCm: number, gridCm = SNAP_GRID_CM): number {
  if (gridCm <= 1) return Math.round(valueCm);
  return Math.round(valueCm / gridCm) * gridCm;
}

export function getEffectiveFootprintCm(
  widthCm: number,
  depthCm: number,
  rotationDeg: number
): { width: number; height: number } {
  const normalized = ((rotationDeg % 180) + 180) % 180;
  if (normalized === 90) {
    return { width: depthCm, height: widthCm };
  }
  return { width: widthCm, height: depthCm };
}

export function canFitInRoom(
  widthCm: number,
  depthCm: number,
  rotationDeg: number,
  roomWidthCm: number,
  roomHeightCm: number
): boolean {
  const footprint = getEffectiveFootprintCm(widthCm, depthCm, rotationDeg);
  return footprint.width <= roomWidthCm && footprint.height <= roomHeightCm;
}

export function getPlacedItemRectCm(
  item: Pick<PlacedFurnitureItem, 'widthCm' | 'depthCm' | 'xCm' | 'yCm' | 'rotationDeg'>
): RectCm {
  const footprint = getEffectiveFootprintCm(item.widthCm, item.depthCm, item.rotationDeg);
  return {
    x: item.xCm,
    y: item.yCm,
    width: footprint.width,
    height: footprint.height,
  };
}

export function doRectanglesOverlapCm(a: RectCm, b: RectCm): boolean {
  return !(
    a.x + a.width <= b.x ||
    b.x + b.width <= a.x ||
    a.y + a.height <= b.y ||
    b.y + b.height <= a.y
  );
}

export function hasFurnitureCollision(
  candidateRect: RectCm,
  existingItems: PlacedFurnitureItem[],
  ignoreInstanceId?: string
): boolean {
  return existingItems.some((other) => {
    if (ignoreInstanceId && other.instanceId === ignoreInstanceId) return false;
    return doRectanglesOverlapCm(candidateRect, getPlacedItemRectCm(other));
  });
}

export function clampFurniturePosition(
  item: Pick<PlacedFurnitureItem, 'widthCm' | 'depthCm' | 'rotationDeg'>,
  xCm: number,
  yCm: number,
  roomWidthCm: number,
  roomHeightCm: number,
  snapToGrid = false
): { xCm: number; yCm: number } {
  const footprint = getEffectiveFootprintCm(item.widthCm, item.depthCm, item.rotationDeg);
  const maxX = Math.max(0, roomWidthCm - footprint.width);
  const maxY = Math.max(0, roomHeightCm - footprint.height);
  const candidateX = snapToGrid ? snapToGridCm(xCm) : Math.round(xCm);
  const candidateY = snapToGrid ? snapToGridCm(yCm) : Math.round(yCm);
  return {
    xCm: Math.round(Math.min(Math.max(0, candidateX), maxX)),
    yCm: Math.round(Math.min(Math.max(0, candidateY), maxY)),
  };
}

export function findNearestAvailableSpot(
  widthCm: number,
  depthCm: number,
  rotationDeg: number,
  preferredXCm: number,
  preferredYCm: number,
  roomWidthCm: number,
  roomHeightCm: number,
  existingItems: PlacedFurnitureItem[],
  ignoreInstanceId?: string,
  snapToGrid = true
): { xCm: number; yCm: number } | null {
  if (!canFitInRoom(widthCm, depthCm, rotationDeg, roomWidthCm, roomHeightCm)) {
    return null;
  }

  const footprint = getEffectiveFootprintCm(widthCm, depthCm, rotationDeg);
  const maxX = Math.max(0, roomWidthCm - footprint.width);
  const maxY = Math.max(0, roomHeightCm - footprint.height);
  const step = snapToGrid ? SNAP_GRID_CM : 5;

  const preferred = clampFurniturePosition(
    { widthCm, depthCm, rotationDeg },
    preferredXCm,
    preferredYCm,
    roomWidthCm,
    roomHeightCm,
    snapToGrid
  );

  const candidates: Array<{ xCm: number; yCm: number; distSq: number }> = [];
  const xs = new Set<number>([preferred.xCm, 0, maxX]);
  const ys = new Set<number>([preferred.yCm, 0, maxY]);

  for (let x = 0; x <= maxX; x += step) xs.add(x);
  for (let y = 0; y <= maxY; y += step) ys.add(y);

  for (const xCm of xs) {
    for (const yCm of ys) {
      const dx = xCm - preferred.xCm;
      const dy = yCm - preferred.yCm;
      candidates.push({ xCm, yCm, distSq: dx * dx + dy * dy });
    }
  }

  candidates.sort((a, b) => a.distSq - b.distSq);

  for (const candidate of candidates) {
    const rect: RectCm = {
      x: candidate.xCm,
      y: candidate.yCm,
      width: footprint.width,
      height: footprint.height,
    };
    if (!hasFurnitureCollision(rect, existingItems, ignoreInstanceId)) {
      return { xCm: candidate.xCm, yCm: candidate.yCm };
    }
  }

  return null;
}

export function createPlacedFurniture(
  catalogItem: FurnitureCatalogItem,
  roomWidthCm: number,
  roomHeightCm: number,
  indexOffset = 0
): PlacedFurnitureItem {
  const offset = (indexOffset % 5) * 20;
  const centerX = Math.max(0, Math.round((roomWidthCm - catalogItem.widthCm) / 2) + offset);
  const centerY = Math.max(0, Math.round((roomHeightCm - catalogItem.depthCm) / 2) + offset);
  const clamped = clampFurniturePosition(
    { widthCm: catalogItem.widthCm, depthCm: catalogItem.depthCm, rotationDeg: 0 },
    centerX,
    centerY,
    roomWidthCm,
    roomHeightCm,
    true
  );

  return {
    instanceId: `${catalogItem.type}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type: catalogItem.type,
    label: catalogItem.label,
    widthCm: catalogItem.widthCm,
    depthCm: catalogItem.depthCm,
    xCm: clamped.xCm,
    yCm: clamped.yCm,
    rotationDeg: 0,
  };
}

export function tryCreatePlacedFurniture(
  catalogItem: FurnitureCatalogItem,
  roomWidthCm: number,
  roomHeightCm: number,
  existingItems: PlacedFurnitureItem[],
  snapToGrid = true
):
  | { ok: true; item: PlacedFurnitureItem }
  | { ok: false; reason: string } {
  const fitsUnrotated = canFitInRoom(
    catalogItem.widthCm,
    catalogItem.depthCm,
    0,
    roomWidthCm,
    roomHeightCm
  );
  const fitsRotated = canFitInRoom(
    catalogItem.widthCm,
    catalogItem.depthCm,
    90,
    roomWidthCm,
    roomHeightCm
  );

  if (!fitsUnrotated && !fitsRotated) {
    return {
      ok: false,
      reason: `${catalogItem.label} (${catalogItem.widthCm} × ${catalogItem.depthCm} cm) exceeds this room's ${roomWidthCm} × ${roomHeightCm} cm walls.`,
    };
  }

  const initialRotation = fitsUnrotated ? 0 : 90;
  const footprint = getEffectiveFootprintCm(
    catalogItem.widthCm,
    catalogItem.depthCm,
    initialRotation
  );
  const preferredX = Math.max(0, Math.round((roomWidthCm - footprint.width) / 2));
  const preferredY = Math.max(0, Math.round((roomHeightCm - footprint.height) / 2));

  const spot = findNearestAvailableSpot(
    catalogItem.widthCm,
    catalogItem.depthCm,
    initialRotation,
    preferredX,
    preferredY,
    roomWidthCm,
    roomHeightCm,
    existingItems,
    undefined,
    snapToGrid
  );

  if (!spot) {
    return {
      ok: false,
      reason: `No unobstructed ${footprint.width} × ${footprint.height} cm space left for ${catalogItem.label}. Remove or reposition existing items first.`,
    };
  }

  return {
    ok: true,
    item: {
      instanceId: `${catalogItem.type}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type: catalogItem.type,
      label: catalogItem.label,
      widthCm: catalogItem.widthCm,
      depthCm: catalogItem.depthCm,
      xCm: spot.xCm,
      yCm: spot.yCm,
      rotationDeg: initialRotation,
    },
  };
}

export function movePlacedFurnitureWithCollision(
  items: PlacedFurnitureItem[],
  instanceId: string,
  targetXCm: number,
  targetYCm: number,
  roomWidthCm: number,
  roomHeightCm: number,
  snapToGrid = true
): { items: PlacedFurnitureItem[]; moved: boolean; blockedByCollision: boolean } {
  const current = items.find((item) => item.instanceId === instanceId);
  if (!current) {
    return { items, moved: false, blockedByCollision: false };
  }

  const clamped = clampFurniturePosition(
    current,
    targetXCm,
    targetYCm,
    roomWidthCm,
    roomHeightCm,
    snapToGrid
  );

  const footprint = getEffectiveFootprintCm(
    current.widthCm,
    current.depthCm,
    current.rotationDeg
  );

  const fullCandidate: RectCm = {
    x: clamped.xCm,
    y: clamped.yCm,
    width: footprint.width,
    height: footprint.height,
  };

  if (!hasFurnitureCollision(fullCandidate, items, instanceId)) {
    const changed = clamped.xCm !== current.xCm || clamped.yCm !== current.yCm;
    return {
      items: changed
        ? items.map((item) =>
            item.instanceId === instanceId
              ? { ...item, xCm: clamped.xCm, yCm: clamped.yCm }
              : item
          )
        : items,
      moved: changed,
      blockedByCollision: false,
    };
  }

  // Try sliding cleanly along X or Y axis if diagonal motion hits another piece
  const slideXCandidate: RectCm = {
    x: clamped.xCm,
    y: current.yCm,
    width: footprint.width,
    height: footprint.height,
  };
  if (
    clamped.xCm !== current.xCm &&
    !hasFurnitureCollision(slideXCandidate, items, instanceId)
  ) {
    return {
      items: items.map((item) =>
        item.instanceId === instanceId ? { ...item, xCm: clamped.xCm } : item
      ),
      moved: true,
      blockedByCollision: true,
    };
  }

  const slideYCandidate: RectCm = {
    x: current.xCm,
    y: clamped.yCm,
    width: footprint.width,
    height: footprint.height,
  };
  if (
    clamped.yCm !== current.yCm &&
    !hasFurnitureCollision(slideYCandidate, items, instanceId)
  ) {
    return {
      items: items.map((item) =>
        item.instanceId === instanceId ? { ...item, yCm: clamped.yCm } : item
      ),
      moved: true,
      blockedByCollision: true,
    };
  }

  return { items, moved: false, blockedByCollision: true };
}

export function rotatePlacedFurniture(
  item: PlacedFurnitureItem,
  deltaDeg: number,
  roomWidthCm: number,
  roomHeightCm: number
): PlacedFurnitureItem {
  const nextRotation = ((item.rotationDeg + deltaDeg) % 360 + 360) % 360;
  const clamped = clampFurniturePosition(
    { widthCm: item.widthCm, depthCm: item.depthCm, rotationDeg: nextRotation },
    item.xCm,
    item.yCm,
    roomWidthCm,
    roomHeightCm,
    true
  );
  return {
    ...item,
    rotationDeg: nextRotation,
    xCm: clamped.xCm,
    yCm: clamped.yCm,
  };
}

export function tryRotatePlacedFurniture(
  items: PlacedFurnitureItem[],
  instanceId: string,
  deltaDeg: number,
  roomWidthCm: number,
  roomHeightCm: number,
  snapToGrid = true
):
  | { ok: true; items: PlacedFurnitureItem[] }
  | { ok: false; items: PlacedFurnitureItem[]; reason: string } {
  const current = items.find((item) => item.instanceId === instanceId);
  if (!current) {
    return { ok: false, items, reason: 'No item selected.' };
  }

  const nextRotation = ((current.rotationDeg + deltaDeg) % 360 + 360) % 360;
  if (!canFitInRoom(current.widthCm, current.depthCm, nextRotation, roomWidthCm, roomHeightCm)) {
    const rotated = getEffectiveFootprintCm(current.widthCm, current.depthCm, nextRotation);
    return {
      ok: false,
      items,
      reason: `Cannot rotate ${current.label}: ${rotated.width} × ${rotated.height} cm exceeds the ${roomWidthCm} × ${roomHeightCm} cm room enclosure.`,
    };
  }

  const spot = findNearestAvailableSpot(
    current.widthCm,
    current.depthCm,
    nextRotation,
    current.xCm,
    current.yCm,
    roomWidthCm,
    roomHeightCm,
    items,
    instanceId,
    snapToGrid
  );

  if (!spot) {
    return {
      ok: false,
      items,
      reason: `Cannot rotate ${current.label} here without overlapping adjacent furniture.`,
    };
  }

  return {
    ok: true,
    items: items.map((item) =>
      item.instanceId === instanceId
        ? { ...item, rotationDeg: nextRotation, xCm: spot.xCm, yCm: spot.yCm }
        : item
    ),
  };
}
