import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Grid3X3,
  Plus,
  RotateCcw,
  RotateCw,
  Trash2,
  Undo2,
} from 'lucide-react';
import { APARTMENT_VARIANTS } from '../data/luminaProject';
import {
  FURNITURE_CATALOG,
  getEffectiveFootprintCm,
  movePlacedFurnitureWithCollision,
  type PlacedFurnitureItem,
  SNAP_GRID_CM,
  tryCreatePlacedFurniture,
  tryRotatePlacedFurniture,
} from '../utils/plannerLogic';

interface SpacePlannerSectionProps {
  activeVariantId: string;
  activeRoomId: string;
  onChangeVariantId: (variantId: string) => void;
  onChangeRoomId: (roomId: string) => void;
}

const SESSION_STORAGE_KEY = 'lumina_space_planner_layouts_v1';

export function SpacePlannerSection({
  activeVariantId,
  activeRoomId,
  onChangeVariantId,
  onChangeRoomId,
}: SpacePlannerSectionProps) {
  const variant =
    APARTMENT_VARIANTS.find((v) => v.id === activeVariantId) ?? APARTMENT_VARIANTS[0];

  const plannableRooms = variant.rooms.filter(
    (r): r is typeof r & { widthCm: number; heightCm: number } =>
      r.isPlannable !== false &&
      typeof r.widthCm === 'number' &&
      typeof r.heightCm === 'number'
  );

  const selectedRoom =
    plannableRooms.find((r) => r.id === activeRoomId) ?? plannableRooms[0];

  const [layoutsByRoom, setLayoutsByRoom] = useState<
    Record<string, PlacedFurnitureItem[]>
  >(() => {
    try {
      const saved = sessionStorage.getItem(SESSION_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as Record<string, PlacedFurnitureItem[]>) : {};
    } catch {
      return {};
    }
  });

  const [undoStacksByRoom, setUndoStacksByRoom] = useState<
    Record<string, PlacedFurnitureItem[][]>
  >({});
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [collisionDragItemId, setCollisionDragItemId] = useState<string | null>(null);
  const [plannerNotice, setPlannerNotice] = useState<string | null>(null);

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const hadCollisionRef = useRef(false);
  const draggingRef = useRef<{
    instanceId: string;
    offsetXCm: number;
    offsetYCm: number;
    initialSnapshot: PlacedFurnitureItem[];
    moved: boolean;
  } | null>(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(layoutsByRoom));
    } catch {
      // Ignore storage quota errors in restricted browsers
    }
  }, [layoutsByRoom]);

  useEffect(() => {
    if (!plannableRooms.some((r) => r.id === activeRoomId) && plannableRooms[0]) {
      onChangeRoomId(plannableRooms[0].id);
    }
    setSelectedItemId(null);
    setCollisionDragItemId(null);
    setPlannerNotice(null);
  }, [variant.id]);

  if (!selectedRoom) return null;

  const roomKey = `${variant.id}::${selectedRoom.id}`;
  const items = layoutsByRoom[roomKey] ?? [];
  const undoStack = undoStacksByRoom[roomKey] ?? [];
  const selectedItem = items.find((item) => item.instanceId === selectedItemId) ?? null;

  function commitItems(nextItems: PlacedFurnitureItem[], previousSnapshot?: PlacedFurnitureItem[]) {
    const prevToSave = previousSnapshot ?? items;
    setUndoStacksByRoom((prev) => ({
      ...prev,
      [roomKey]: [...(prev[roomKey] ?? []).slice(-19), prevToSave],
    }));
    setLayoutsByRoom((prev) => ({
      ...prev,
      [roomKey]: nextItems,
    }));
  }

  function handleAddFurniture(catalogIndex: number) {
    const catalogItem = FURNITURE_CATALOG[catalogIndex];
    if (!catalogItem) return;

    const result = tryCreatePlacedFurniture(
      catalogItem,
      selectedRoom.widthCm,
      selectedRoom.heightCm,
      items,
      snapEnabled
    );

    if (!result.ok) {
      setPlannerNotice(result.reason);
      return;
    }

    setPlannerNotice(null);
    commitItems([...items, result.item]);
    setSelectedItemId(result.item.instanceId);
  }

  function handleRotateSelected(deltaDeg: number) {
    if (!selectedItem) return;
    const result = tryRotatePlacedFurniture(
      items,
      selectedItem.instanceId,
      deltaDeg,
      selectedRoom.widthCm,
      selectedRoom.heightCm,
      snapEnabled
    );

    if (!result.ok) {
      setPlannerNotice(result.reason);
      return;
    }

    setPlannerNotice(null);
    commitItems(result.items);
  }

  function handleRemoveSelected() {
    if (!selectedItem) return;
    setPlannerNotice(null);
    commitItems(items.filter((item) => item.instanceId !== selectedItem.instanceId));
    setSelectedItemId(null);
  }

  function handleUndo() {
    if (undoStack.length === 0) return;
    const previousState = undoStack[undoStack.length - 1];
    setUndoStacksByRoom((prev) => ({
      ...prev,
      [roomKey]: (prev[roomKey] ?? []).slice(0, -1),
    }));
    setLayoutsByRoom((prev) => ({
      ...prev,
      [roomKey]: previousState,
    }));
    setPlannerNotice(null);
    if (
      selectedItemId &&
      !previousState.some((item) => item.instanceId === selectedItemId)
    ) {
      setSelectedItemId(null);
    }
  }

  function handleResetRoom() {
    if (items.length === 0) return;
    setPlannerNotice(null);
    commitItems([]);
    setSelectedItemId(null);
  }

  function clientPointToCm(clientX: number, clientY: number): { xCm: number; yCm: number } | null {
    const el = canvasRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    return {
      xCm: ((clientX - rect.left) / rect.width) * selectedRoom.widthCm,
      yCm: ((clientY - rect.top) / rect.height) * selectedRoom.heightCm,
    };
  }

  function handleItemPointerDown(
    e: React.PointerEvent<HTMLButtonElement>,
    item: PlacedFurnitureItem
  ) {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setSelectedItemId(item.instanceId);
    setPlannerNotice(null);
    hadCollisionRef.current = false;
    const point = clientPointToCm(e.clientX, e.clientY);
    if (!point) return;
    draggingRef.current = {
      instanceId: item.instanceId,
      offsetXCm: point.xCm - item.xCm,
      offsetYCm: point.yCm - item.yCm,
      initialSnapshot: items,
      moved: false,
    };
  }

  function handleItemPointerMove(e: React.PointerEvent<HTMLButtonElement>) {
    const drag = draggingRef.current;
    if (!drag) return;
    const point = clientPointToCm(e.clientX, e.clientY);
    if (!point) return;

    const currentItems = layoutsByRoom[roomKey] ?? [];
    const result = movePlacedFurnitureWithCollision(
      currentItems,
      drag.instanceId,
      point.xCm - drag.offsetXCm,
      point.yCm - drag.offsetYCm,
      selectedRoom.widthCm,
      selectedRoom.heightCm,
      snapEnabled
    );

    if (result.blockedByCollision) {
      hadCollisionRef.current = true;
      setCollisionDragItemId(drag.instanceId);
    } else {
      setCollisionDragItemId(null);
    }

    if (result.moved) {
      drag.moved = true;
      setLayoutsByRoom((prev) => ({
        ...prev,
        [roomKey]: result.items,
      }));
    }
  }

  function handleItemPointerUp(e: React.PointerEvent<HTMLButtonElement>) {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const drag = draggingRef.current;
    if (drag?.moved) {
      setUndoStacksByRoom((prev) => ({
        ...prev,
        [roomKey]: [...(prev[roomKey] ?? []).slice(-19), drag.initialSnapshot],
      }));
    }
    if (hadCollisionRef.current) {
      setPlannerNotice(
        'Furniture items cannot overlap each other and remain constrained within the room walls.'
      );
    }
    hadCollisionRef.current = false;
    setCollisionDragItemId(null);
    draggingRef.current = null;
  }

  function handleNudgeSelected(dxCm: number, dyCm: number) {
    if (!selectedItem) return;
    const result = movePlacedFurnitureWithCollision(
      items,
      selectedItem.instanceId,
      selectedItem.xCm + dxCm,
      selectedItem.yCm + dyCm,
      selectedRoom.widthCm,
      selectedRoom.heightCm,
      snapEnabled
    );
    if (result.blockedByCollision) {
      setPlannerNotice(
        'Furniture items cannot overlap each other and remain constrained within the room walls.'
      );
    } else {
      setPlannerNotice(null);
    }
    if (result.moved) {
      commitItems(result.items);
    }
  }

  const aspectRatio = selectedRoom.widthCm / selectedRoom.heightCm;
  const gridXPct = (SNAP_GRID_CM / selectedRoom.widthCm) * 100;
  const gridYPct = (SNAP_GRID_CM / selectedRoom.heightCm) * 100;

  return (
    <section
      id="space-planner"
      onKeyDown={(e) => {
        const tag = (e.target as HTMLElement).tagName;
        if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
        if (!selectedItem) return;
        if (e.key === 'Delete' || e.key === 'Backspace') {
          e.preventDefault();
          handleRemoveSelected();
        } else if (e.key === 'r' || e.key === 'R') {
          e.preventDefault();
          handleRotateSelected(90);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          handleNudgeSelected(snapEnabled ? -SNAP_GRID_CM : -5, 0);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          handleNudgeSelected(snapEnabled ? SNAP_GRID_CM : 5, 0);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          handleNudgeSelected(0, snapEnabled ? -SNAP_GRID_CM : -5);
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          handleNudgeSelected(0, snapEnabled ? SNAP_GRID_CM : 5);
        }
      }}
      className="scroll-mt-20 border-b border-[#231F20]/10 bg-[#F2EFE9]"
    >
      <div className="mx-auto max-w-[1280px] px-6 py-16 lg:px-10 lg:py-20">
        <div className="border-b border-[#231F20]/10 pb-8">
          <div className="max-w-2xl">
            <p className="text-[14px] font-semibold tracking-[0.14em] text-[#176D68] uppercase">
              2D Space Planner
            </p>
            <h2 className="mt-2 font-serif text-3xl font-bold tracking-tight text-[#231F20] sm:text-[40px] sm:leading-[1.12] text-balance">
              Conceptual Room Furniture Layout
            </h2>
            <p className="mt-3 text-base font-medium leading-relaxed text-[#231F20]/85 sm:text-[17px]">
              Arrange furniture inside the documented room dimensions (in cm) with {SNAP_GRID_CM}{' '}
              cm grid snapping, collision prevention, and wall boundary constraints.
            </p>
          </div>
        </div>

        <div className="mt-8 grid items-start gap-8 lg:grid-cols-12">
          {/* Controls Column */}
          <div className="min-w-0 space-y-6 lg:col-span-4">
            <div className="space-y-4 border border-[#231F20]/12 bg-white p-5">
              <div>
                <label
                  htmlFor="planner-variant-select"
                  className="block text-[14px] font-semibold text-[#44403C]"
                >
                  Apartment Configuration
                </label>
                <select
                  id="planner-variant-select"
                  value={variant.id}
                  onChange={(e) => onChangeVariantId(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full border border-[#231F20]/20 bg-white px-3 py-2 text-[16px] font-semibold text-[#231F20] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176D68]"
                >
                  {APARTMENT_VARIANTS.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.variantTitle}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="planner-room-select"
                  className="block text-[14px] font-semibold text-[#44403C]"
                >
                  Select Room ({selectedRoom.dimensionsCm} cm)
                </label>
                <select
                  id="planner-room-select"
                  value={selectedRoom.id}
                  onChange={(e) => {
                    onChangeRoomId(e.target.value);
                    setSelectedItemId(null);
                    setPlannerNotice(null);
                  }}
                  className="mt-1.5 min-h-[44px] w-full border border-[#231F20]/20 bg-white px-3 py-2 text-[16px] font-semibold text-[#231F20] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176D68]"
                >
                  {plannableRooms.map((room) => (
                    <option key={room.id} value={room.id}>
                      {room.name} ({room.dimensionsCm} cm)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Furniture Palette */}
            <div className="border border-[#231F20]/12 bg-white p-5">
              <h3 className="text-[16px] font-semibold text-[#231F20]">Add Furniture</h3>
              <p className="mt-1 text-[14px] font-medium text-[#44403C]">
                Scaled proportionally to {selectedRoom.widthCm} × {selectedRoom.heightCm} cm.
              </p>

              <div className="mt-3 grid grid-cols-2 gap-2">
                {FURNITURE_CATALOG.map((item, idx) => (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => handleAddFurniture(idx)}
                    className="flex min-h-[46px] flex-col items-start justify-center border border-[#231F20]/15 bg-[#F2EFE9]/50 px-3 py-2 text-left transition-colors hover:border-[#176D68] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#176D68]"
                  >
                    <span className="flex w-full items-center justify-between text-[13px] font-semibold text-[#231F20]">
                      <span className="truncate">{item.label}</span>
                      <Plus className="h-3.5 w-3.5 shrink-0 text-[#176D68]" aria-hidden="true" />
                    </span>
                    <span className="mt-0.5 text-xs font-medium text-[#44403C] tabular-nums">
                      {item.widthCm} × {item.depthCm} cm
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Selected Furniture Controls + Undo/Reset */}
            <div className="border border-[#231F20]/12 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-[16px] font-semibold text-[#231F20]">
                  Layout & Item Controls
                </h3>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleUndo}
                    disabled={undoStack.length === 0}
                    className="inline-flex min-h-[36px] items-center gap-1.5 border border-[#231F20]/15 px-2.5 py-1 text-[14px] font-semibold text-[#231F20] transition-colors hover:border-[#176D68] hover:text-[#176D68] disabled:opacity-40"
                  >
                    <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Undo</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleResetRoom}
                    disabled={items.length === 0}
                    className="inline-flex min-h-[36px] items-center gap-1.5 border border-[#231F20]/15 px-2.5 py-1 text-[14px] font-semibold text-[#231F20] transition-colors hover:border-[#ED1C2E] hover:text-[#ED1C2E] disabled:opacity-40"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reset Room</span>
                  </button>
                </div>
              </div>

              {selectedItem ? (
                <div className="mt-3 space-y-3 border-t border-[#231F20]/10 pt-3">
                  <div className="flex items-center justify-between text-[14px]">
                    <span className="font-semibold text-[#176D68]">{selectedItem.label}</span>
                    <span className="font-medium text-[#44403C] tabular-nums">
                      ({selectedItem.xCm}, {selectedItem.yCm}) cm · {selectedItem.rotationDeg}°
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleRotateSelected(90)}
                      className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 border border-[#231F20]/20 bg-[#F2EFE9]/60 px-3 py-1.5 text-[14px] font-semibold text-[#231F20] transition-colors hover:border-[#176D68] hover:text-[#176D68]"
                    >
                      <RotateCw className="h-4 w-4" aria-hidden="true" />
                      <span>Rotate 90°</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleRemoveSelected}
                      aria-label={`Remove ${selectedItem.label}`}
                      className="inline-flex min-h-[40px] items-center justify-center gap-1.5 border border-[#ED1C2E]/35 bg-white px-3 py-1.5 text-[14px] font-semibold text-[#ED1C2E] transition-colors hover:bg-[#ED1C2E] hover:text-white"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              ) : (
                <p className="mt-3 text-[14px] font-medium text-[#44403C]">
                  {items.length === 0
                    ? 'Add a furniture piece above to start planning this room.'
                    : 'Click any placed piece on the floor grid to rotate or delete it.'}
                </p>
              )}
            </div>
          </div>

          {/* Interactive 2D Room Grid Canvas */}
          <div className="min-w-0 border border-[#231F20]/12 bg-white p-6 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#231F20]/10 pb-4">
              <div>
                <p className="text-[14px] font-semibold text-[#176D68]">
                  {variant.variantTitle} · {selectedRoom.name}
                </p>
                <p className="text-base font-semibold text-[#231F20] tabular-nums">
                  Room Enclosure: {selectedRoom.widthCm} cm (W) × {selectedRoom.heightCm} cm (L)
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSnapEnabled((prev) => !prev)}
                  aria-pressed={snapEnabled}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 border px-3 py-1 text-[14px] font-semibold transition-colors ${
                    snapEnabled
                      ? 'border-[#176D68] bg-[#176D68] text-white'
                      : 'border-[#231F20]/20 bg-white text-[#231F20] hover:border-[#176D68]'
                  }`}
                >
                  <Grid3X3 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{SNAP_GRID_CM} cm Grid Snap: {snapEnabled ? 'On' : 'Off'}</span>
                </button>

                <span className="text-[14px] font-medium text-[#44403C] tabular-nums">
                  {items.length} placed
                </span>
              </div>
            </div>

            {plannerNotice && (
              <div
                role="alert"
                data-testid="planner-notice"
                className="mt-4 flex items-center gap-2 border border-[#ED1C2E]/40 bg-[#ED1C2E]/6 px-4 py-2.5 text-[14px] font-semibold text-[#ED1C2E]"
              >
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{plannerNotice}</span>
              </div>
            )}

            <div className="mt-6 flex items-center justify-center bg-[#F2EFE9]/45 p-4 sm:p-8">
              <div
                ref={canvasRef}
                data-testid="space-planner-canvas"
                onClick={() => setSelectedItemId(null)}
                className="relative w-full max-w-[540px] border-2 border-[#231F20] bg-white select-none"
                style={{
                  aspectRatio: `${aspectRatio}`,
                  backgroundImage:
                    'linear-gradient(to right, rgba(35,31,32,0.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(35,31,32,0.07) 1px, transparent 1px)',
                  backgroundSize: `${gridXPct}% ${gridYPct}%`,
                  touchAction: 'none',
                }}
              >
                {items.length === 0 && (
                  <div className="pointer-events-none flex h-full w-full items-center justify-center p-6 text-center text-[14px] font-medium text-[#44403C]">
                    Select a furniture piece from the palette to place it inside{' '}
                    {selectedRoom.name}. Items snap to {SNAP_GRID_CM} cm increments and cannot
                    overlap or cross walls.
                  </div>
                )}

                {items.map((item) => {
                  const footprint = getEffectiveFootprintCm(
                    item.widthCm,
                    item.depthCm,
                    item.rotationDeg
                  );
                  const leftPct = (item.xCm / selectedRoom.widthCm) * 100;
                  const topPct = (item.yCm / selectedRoom.heightCm) * 100;
                  const widthPct = (footprint.width / selectedRoom.widthCm) * 100;
                  const heightPct = (footprint.height / selectedRoom.heightCm) * 100;
                  const isSelected = item.instanceId === selectedItemId;
                  const isBlocked = item.instanceId === collisionDragItemId;

                  return (
                    <button
                      key={item.instanceId}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedItemId(item.instanceId);
                      }}
                      onPointerDown={(e) => handleItemPointerDown(e, item)}
                      onPointerMove={handleItemPointerMove}
                      onPointerUp={handleItemPointerUp}
                      onPointerCancel={handleItemPointerUp}
                      aria-label={`${item.label}, ${footprint.width} by ${footprint.height} cm`}
                      className={`absolute flex cursor-grab flex-col items-center justify-center border p-1 text-center transition-colors active:cursor-grabbing ${
                        isBlocked
                          ? 'z-20 border-[#ED1C2E] bg-[#ED1C2E]/15 text-[#231F20] ring-2 ring-[#ED1C2E]'
                          : isSelected
                            ? 'z-10 border-[#176D68] bg-[#176D68]/22 text-[#231F20] ring-2 ring-[#176D68]'
                            : 'border-[#231F20]/50 bg-[#F2EFE9] text-[#231F20] hover:border-[#176D68]'
                      }`}
                      style={{
                        left: `${leftPct}%`,
                        top: `${topPct}%`,
                        width: `${widthPct}%`,
                        height: `${heightPct}%`,
                      }}
                    >
                      <span className="w-full truncate text-[11px] font-bold leading-tight">
                        {item.label}
                      </span>
                      <span className="text-[10px] font-semibold text-[#44403C] tabular-nums">
                        {footprint.width}×{footprint.height}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
