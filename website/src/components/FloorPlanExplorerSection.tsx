import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  FileDown,
  LayoutGrid,
  Move,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  APARTMENT_TYPE_GROUPS,
  APARTMENT_VARIANTS,
  type ApartmentTypeCode,
  type ApartmentVariant,
  type RoomSpecification,
} from '../data/luminaProject';
import { formatAreaSqFt } from '../utils/apartmentFilters';
import { RoomVisualisationPanel } from './RoomVisualisationPanel';

interface FloorPlanExplorerSectionProps {
  selectedVariantId: string;
  onSelectVariantId: (variantId: string) => void;
  onOpenRoomInPlanner: (variantId: string, roomId: string) => void;
  onOpenInteractiveRoom3D?: (roomId: string) => void;
}

const CAD_VIEWBOX_WIDTH = 2105;
const CAD_VIEWBOX_HEIGHT = 1488;

export function FloorPlanExplorerSection({
  selectedVariantId,
  onSelectVariantId,
  onOpenRoomInPlanner,
  onOpenInteractiveRoom3D,
}: FloorPlanExplorerSectionProps) {
  const activeVariant: ApartmentVariant =
    APARTMENT_VARIANTS.find((v) => v.id === selectedVariantId) ?? APARTMENT_VARIANTS[0];

  const [selectedRoomId, setSelectedRoomId] = useState<string>(
    activeVariant.rooms[0]?.id ?? ''
  );
  const [hoveredRoomId, setHoveredRoomId] = useState<string | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const dragStartRef = useRef<{
    pointerId: number;
    x: number;
    y: number;
    startPanX: number;
    startPanY: number;
    moved: boolean;
  } | null>(null);
  const justDraggedRef = useRef(false);

  useEffect(() => {
    setSelectedRoomId(activeVariant.rooms[0]?.id ?? '');
    setHoveredRoomId(null);
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, [activeVariant.id]);

  const selectedRoom: RoomSpecification | undefined =
    activeVariant.rooms.find((r) => r.id === selectedRoomId) ?? activeVariant.rooms[0];

  function handleSelectType(typeCode: ApartmentTypeCode) {
    const group = APARTMENT_TYPE_GROUPS.find((g) => g.typeCode === typeCode);
    if (!group) return;
    const primary = group.variants.find((v) => v.isPrimaryListing) ?? group.variants[0];
    onSelectVariantId(primary.id);
  }

  function handleZoomDelta(delta: number) {
    setZoom((prev) => {
      const next = Math.min(3, Math.max(1, Number((prev + delta).toFixed(2))));
      if (next === 1) {
        setPan({ x: 0, y: 0 });
      }
      return next;
    });
  }

  function handleResetView() {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    dragStartRef.current = {
      pointerId: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      startPanX: pan.x,
      startPanY: pan.y,
      moved: false,
    };
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const start = dragStartRef.current;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;

    if (!start.moved && Math.hypot(dx, dy) > 5) {
      start.moved = true;
      justDraggedRef.current = true;
      setIsDragging(true);
      if (!e.currentTarget.hasPointerCapture(start.pointerId)) {
        e.currentTarget.setPointerCapture(start.pointerId);
      }
    }

    if (start.moved) {
      setPan({
        x: start.startPanX + dx,
        y: start.startPanY + dy,
      });
    }
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const hadMoved = dragStartRef.current?.moved ?? false;
    setIsDragging(false);
    dragStartRef.current = null;
    if (hadMoved) {
      window.setTimeout(() => {
        justDraggedRef.current = false;
      }, 0);
    } else {
      justDraggedRef.current = false;
    }
  }

  const typeCVariants = APARTMENT_VARIANTS.filter((v) => v.typeCode === 'C');
  const mappedHotspotCount = activeVariant.rooms.filter((r) => Boolean(r.hotspotPolygon)).length;

  return (
    <section
      id="floor-plan-explorer"
      className="scroll-mt-20 border-b border-[#231F20]/10 bg-[#F2EFE9]"
    >
      <div className="mx-auto max-w-[1280px] px-6 py-16 lg:px-10 lg:py-20">
        {/* Section Header + Type Switcher */}
        <div className="flex flex-col justify-between gap-6 border-b border-[#231F20]/10 pb-8 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-[14px] font-semibold tracking-[0.14em] text-[#176D68] uppercase">
              Interactive Floor Plan Viewer
            </p>
            <h2 className="mt-2 font-serif text-3xl font-bold tracking-tight text-[#231F20] sm:text-[40px] sm:leading-[1.12] text-balance">
              Inspect Original Architectural Plans & Room Dimensions
            </h2>
            <p className="mt-3 text-base font-medium leading-relaxed text-[#231F20]/85 sm:text-[17px]">
              Click directly on any room inside the supplied architectural CAD drawing or choose
              from the documented room schedule to inspect verified room dimensions.
            </p>
          </div>

          <div
            role="group"
            aria-label="Select apartment type in floor plan viewer"
            className="flex flex-wrap items-center gap-1 border border-[#231F20]/12 bg-white p-1"
          >
            {(['A', 'B', 'C'] as ApartmentTypeCode[]).map((code) => {
              const isActive = activeVariant.typeCode === code;
              const label =
                code === 'A'
                  ? 'THE LUMINA — A(1) · 3 BHK'
                  : code === 'B'
                    ? 'Type B · 3 BHK'
                    : 'Type C · 2 BHK';
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => handleSelectType(code)}
                  aria-pressed={isActive}
                  className={`min-h-[40px] shrink-0 whitespace-nowrap px-4 py-1.5 text-[14px] font-semibold transition-colors ${
                    isActive
                      ? 'bg-[#176D68] text-white'
                      : 'text-[#231F20]/85 hover:bg-[#F2EFE9] hover:text-[#231F20]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Type C Variant Switcher when Type C is selected */}
        {activeVariant.typeCode === 'C' && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border border-[#231F20]/10 bg-white p-4">
            <div>
              <p className="text-[14px] font-semibold text-[#231F20]">
                Type C Floor-Specific Variants
              </p>
              <p className="text-[14px] font-medium text-[#44403C]">
                Switch between the 4 verified Type C architectural plates.
              </p>
            </div>
            <div
              role="group"
              aria-label="Switch Type C floor variant"
              className="flex flex-wrap items-center gap-1.5"
            >
              {typeCVariants.map((variant) => {
                const isSelected = variant.id === activeVariant.id;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() => onSelectVariantId(variant.id)}
                    aria-pressed={isSelected}
                    className={`min-h-[38px] shrink-0 whitespace-nowrap border px-3.5 py-1.5 text-[14px] font-semibold transition-colors ${
                      isSelected
                        ? 'border-[#176D68] bg-[#176D68] text-white'
                        : 'border-[#231F20]/15 bg-[#F2EFE9]/50 text-[#231F20] hover:border-[#176D68]'
                    }`}
                  >
                    {variant.floorRangeLabel}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Main Viewer Grid */}
        <div className="mt-8 grid items-start gap-8 lg:grid-cols-12">
          {/* Actual Floor Plan Canvas with Interactive SVG Polygons, Zoom & Pan */}
          <div className="min-w-0 border border-[#231F20]/12 bg-white lg:sticky lg:top-24 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#231F20]/10 px-5 py-3.5">
              <div>
                <p className="text-[14px] font-semibold text-[#176D68]">
                  {activeVariant.drawingLabel} · {activeVariant.floorRangeLabel}
                </p>
                <p className="text-[14px] font-medium text-[#44403C]">
                  Source: {activeVariant.planSourceFile} · {mappedHotspotCount} interactive room boundaries
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleZoomDelta(-0.35)}
                  disabled={zoom <= 1}
                  aria-label="Zoom out floor plan"
                  className="inline-flex h-9 w-9 items-center justify-center border border-[#231F20]/15 text-[#231F20] transition-colors hover:bg-[#F2EFE9] disabled:opacity-40"
                >
                  <ZoomOut className="h-4 w-4" aria-hidden="true" />
                </button>
                <span className="min-w-[52px] text-center text-[14px] font-semibold text-[#231F20] tabular-nums">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => handleZoomDelta(0.35)}
                  disabled={zoom >= 3}
                  aria-label="Zoom in floor plan"
                  className="inline-flex h-9 w-9 items-center justify-center border border-[#231F20]/15 text-[#231F20] transition-colors hover:bg-[#F2EFE9] disabled:opacity-40"
                >
                  <ZoomIn className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={handleResetView}
                  aria-label="Reset floor plan zoom and pan"
                  className="inline-flex h-9 items-center gap-1.5 border border-[#231F20]/15 px-3 text-[14px] font-semibold text-[#231F20] transition-colors hover:bg-[#F2EFE9]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              </div>
            </div>

            {/* Selected-room active indicator banner */}
            {selectedRoom && (
              <div
                data-testid="active-room-indicator"
                className="flex flex-wrap items-center justify-between gap-2 border-b border-[#176D68]/20 bg-[#176D68]/6 px-5 py-2.5 text-[14px]"
              >
                <div className="flex items-center gap-2 font-semibold text-[#176D68]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Selected on Drawing: {selectedRoom.name}</span>
                </div>
                <span className="font-semibold text-[#231F20] tabular-nums">
                  {selectedRoom.dimensionsCm}
                  {selectedRoom.widthCm ? ' cm' : ''}
                </span>
              </div>
            )}

            {/* Interactive Zoom/Pan Surface with SVG Polygon Hotspots */}
            <div
              data-testid="floor-plan-viewport"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className={`relative h-[440px] w-full overflow-hidden bg-white select-none sm:h-[540px] ${
                isDragging ? 'cursor-grabbing' : 'cursor-grab'
              }`}
              style={{ touchAction: 'none' }}
            >
              <div
                className="flex h-full w-full items-center justify-center p-3 transition-transform duration-75"
                style={{
                  transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                  transformOrigin: 'center center',
                }}
              >
                <svg
                  viewBox={`0 0 ${CAD_VIEWBOX_WIDTH} ${CAD_VIEWBOX_HEIGHT}`}
                  className="h-full w-full select-none"
                  role="img"
                  aria-label={`Interactive architectural floor plan drawing for ${activeVariant.variantTitle}`}
                >
                  <image
                    href={activeVariant.planImageUrl}
                    x="0"
                    y="0"
                    width={CAD_VIEWBOX_WIDTH}
                    height={CAD_VIEWBOX_HEIGHT}
                    preserveAspectRatio="xMidYMid meet"
                  />

                  {activeVariant.rooms.map((room) => {
                    if (!room.hotspotPolygon) return null;
                    const isSelected = room.id === selectedRoom?.id;
                    const isHovered = room.id === hoveredRoomId;

                    return (
                      <polygon
                        key={room.id}
                        points={room.hotspotPolygon}
                        role="button"
                        tabIndex={0}
                        aria-pressed={isSelected}
                        aria-label={`Select ${room.name} (${room.dimensionsCm}${room.widthCm ? ' cm' : ''})`}
                        data-testid={`room-hotspot-${room.id}`}
                        onMouseEnter={() => setHoveredRoomId(room.id)}
                        onMouseLeave={() =>
                          setHoveredRoomId((prev) => (prev === room.id ? null : prev))
                        }
                        onClick={(e) => {
                          e.stopPropagation();
                          if (justDraggedRef.current) return;
                          setSelectedRoomId(room.id);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedRoomId(room.id);
                          }
                        }}
                        className="cursor-pointer transition-colors duration-150 focus:outline-none"
                        fill={
                          isSelected
                            ? 'rgba(23, 109, 104, 0.24)'
                            : isHovered
                              ? 'rgba(23, 109, 104, 0.14)'
                              : 'rgba(197, 163, 106, 0.06)'
                        }
                        stroke={
                          isSelected
                            ? '#176D68'
                            : isHovered
                              ? '#176D68'
                              : 'rgba(23, 109, 104, 0.5)'
                        }
                        strokeWidth={isSelected ? 9 : isHovered ? 6 : 3}
                        strokeLinejoin="round"
                      />
                    );
                  })}

                  {/* Selected / hovered room badge centered within its CAD region */}
                  {activeVariant.rooms.map((room) => {
                    if (!room.hotspotLabelPoint) return null;
                    const isSelected = room.id === selectedRoom?.id;
                    const isHovered = room.id === hoveredRoomId;
                    if (!isSelected && !isHovered) return null;

                    const labelText = room.name;
                    const boxWidth = Math.max(124, Math.min(260, labelText.length * 11 + 28));
                    const boxHeight = 36;
                    const x = room.hotspotLabelPoint.x - boxWidth / 2;
                    const y = room.hotspotLabelPoint.y - boxHeight / 2;

                    return (
                      <g
                        key={`${room.id}-label`}
                        className="pointer-events-none select-none"
                        data-testid={`room-label-${room.id}`}
                      >
                        <rect
                          x={x}
                          y={y}
                          width={boxWidth}
                          height={boxHeight}
                          rx={2}
                          fill={isSelected ? '#176D68' : '#231F20'}
                          fillOpacity={0.94}
                          stroke="#FFFFFF"
                          strokeWidth={2.5}
                        />
                        <text
                          x={room.hotspotLabelPoint.x}
                          y={room.hotspotLabelPoint.y + 6}
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontSize="19"
                          fontWeight="700"
                          fontFamily="Plus Jakarta Sans, Inter, sans-serif"
                        >
                          {labelText}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-1.5 border border-[#231F20]/15 bg-white/95 px-2.5 py-1 text-xs font-medium text-[#44403C]">
                <Move className="h-3.5 w-3.5 text-[#176D68]" aria-hidden="true" />
                <span>Click a room boundary to inspect · Drag to pan</span>
              </div>
            </div>

            {/* Verified Area Strip & PDF Download */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#231F20]/10 bg-[#F2EFE9]/60 px-5 py-3.5">
              <div className="flex flex-wrap gap-x-5 gap-y-1 text-[14px] font-semibold text-[#231F20] tabular-nums">
                <span>
                  <strong className="font-medium text-[#44403C]">Carpet:</strong>{' '}
                  {formatAreaSqFt(activeVariant.reraCarpetSqFt)}
                </span>
                <span>
                  <strong className="font-medium text-[#44403C]">Balcony:</strong>{' '}
                  {formatAreaSqFt(activeVariant.exclusiveBalconySqFt)}
                </span>
                <span>
                  <strong className="font-medium text-[#44403C]">Plinth:</strong>{' '}
                  {formatAreaSqFt(activeVariant.plinthSqFt)}
                </span>
                <span>
                  <strong className="font-medium text-[#44403C]">Super Built-Up:</strong>{' '}
                  {formatAreaSqFt(activeVariant.superBuiltUpSqFt)}
                </span>
              </div>

              <a
                href={activeVariant.planPdfUrl}
                download
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap bg-[#231F20] px-3.5 py-1.5 text-[14px] font-semibold text-white transition-colors hover:bg-[#176D68]"
              >
                <FileDown className="h-4 w-4" aria-hidden="true" />
                <span>Download PDF</span>
              </a>
            </div>
          </div>

          {/* Selected Room Details (with Concept Visualisation) & Selectable Room List */}
          <div className="flex min-w-0 flex-col gap-6 lg:col-span-5">
            {/* Selected Room Details Card */}
            {selectedRoom && (
              <div
                data-testid="selected-room-details"
                className="border border-[#C5A36A] bg-white p-6"
              >
                <p className="text-[14px] font-semibold text-[#176D68]">
                  Selected Room Details
                </p>
                <h4 className="mt-1 font-serif text-[26px] font-bold text-[#231F20]">
                  {selectedRoom.name}
                </h4>

                <dl className="mt-4 grid grid-cols-1 gap-3 border-y border-[#231F20]/10 py-4 text-[16px] sm:grid-cols-2 sm:gap-4">
                  <div>
                    <dt className="text-[14px] font-medium text-[#44403C]">
                      Printed Dimensions
                    </dt>
                    <dd className="mt-0.5 text-lg font-bold text-[#231F20] tabular-nums">
                      {selectedRoom.dimensionsCm}
                      {selectedRoom.widthCm ? ' cm' : ''}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[14px] font-medium text-[#44403C]">
                      Attached / Notes
                    </dt>
                    <dd className="mt-0.5 text-[14px] font-medium leading-relaxed text-[#231F20]">
                      {selectedRoom.notes ?? 'As shown on floor drawing'}
                    </dd>
                  </div>
                </dl>

                <RoomVisualisationPanel
                  variantId={activeVariant.id}
                  room={selectedRoom}
                  onOpenInteractiveRoom3D={onOpenInteractiveRoom3D}
                />

                {selectedRoom.isPlannable !== false &&
                selectedRoom.widthCm &&
                selectedRoom.heightCm ? (
                  <button
                    type="button"
                    onClick={() => onOpenRoomInPlanner(activeVariant.id, selectedRoom.id)}
                    className="mt-4 inline-flex min-h-[46px] w-full items-center justify-center gap-2 bg-[#ED1C2E] px-4 py-2.5 text-[15px] font-semibold text-white transition-colors hover:bg-[#C81424] sm:text-[16px]"
                  >
                    <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                    <span>Open {selectedRoom.name} in 2D Furniture Planner</span>
                  </button>
                ) : (
                  <p className="mt-4 text-[14px] font-medium text-[#44403C]">
                    2D furniture planning is available for living rooms, dining areas, kitchens,
                    bedrooms, and balconies with printed width and length dimensions.
                  </p>
                )}
              </div>
            )}

            <div className="border border-[#231F20]/12 bg-white p-6">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-serif text-[26px] font-bold text-[#231F20]">
                  Documented Rooms
                </h3>
                <span className="text-[14px] font-medium text-[#44403C]">
                  {activeVariant.rooms.length} listed spaces
                </span>
              </div>
              <p className="mt-1.5 text-[14px] font-medium leading-relaxed text-[#44403C]">
                Select any highlighted CAD polygon on the floor plan or choose a room below to
                inspect its verified drawing dimensions.
              </p>

              <div
                role="listbox"
                aria-label={`Rooms in ${activeVariant.variantTitle}`}
                className="mt-4 divide-y divide-[#231F20]/8 border border-[#231F20]/10"
              >
                {activeVariant.rooms.map((room) => {
                  const isSelected = room.id === selectedRoom?.id;
                  return (
                    <button
                      key={room.id}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => setSelectedRoomId(room.id)}
                      className={`flex min-h-[42px] w-full items-center justify-between gap-3 px-4 py-2 text-left transition-colors ${
                        isSelected
                          ? 'bg-[#176D68] text-white'
                          : 'bg-white text-[#231F20] hover:bg-[#F2EFE9]/70'
                      }`}
                    >
                      <span className="text-[15px] font-semibold">{room.name}</span>
                      <span
                        className={`text-[14px] font-semibold tabular-nums ${
                          isSelected ? 'text-white/95' : 'text-[#44403C]'
                        }`}
                      >
                        {room.dimensionsCm}
                        {room.widthCm ? ' cm' : ''}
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
