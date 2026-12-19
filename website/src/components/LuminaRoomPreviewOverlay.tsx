import { useEffect, useId, useRef, useState } from 'react';
import { CalendarCheck, ChevronLeft, ChevronRight, ImageOff, LayoutGrid, X } from 'lucide-react';
import type { LuminaA1FloorCode, SimulatorRoomHotspot } from '../data/lumina3DArchitecture';
import { CONCEPT_VISUALISATION_LABEL } from '../data/roomVisualisations';

interface LuminaRoomPreviewOverlayProps {
  room: SimulatorRoomHotspot;
  selectedFloor: LuminaA1FloorCode;
  totalRooms: number;
  onClose: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onBookViewing: (room: SimulatorRoomHotspot, floor: LuminaA1FloorCode) => void;
  onOpenIn2DPlanner?: (roomId: string) => void;
}

export function LuminaRoomPreviewOverlay({
  room,
  selectedFloor,
  totalRooms,
  onClose,
  onPrevious,
  onNext,
  onBookViewing,
  onOpenIn2DPlanner,
}: LuminaRoomPreviewOverlayProps) {
  const titleId = useId();
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [imgStatus, setImgStatus] = useState<'loading' | 'loaded' | 'error'>('loading');

  useEffect(() => {
    setImgStatus('loading');
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setImgStatus('loaded');
    }
  }, [room.imageUrl]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft') {
        onPrevious();
      } else if (e.key === 'ArrowRight') {
        onNext();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, onPrevious, onNext]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      data-testid="lumina-room-preview-overlay"
      onClick={onClose}
      className="absolute inset-0 z-30 flex items-center justify-center bg-[#181514]/88 p-3 sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-full w-full max-w-4xl flex-col overflow-hidden border border-[#C5A36A]/55 bg-[#1F1C1B] text-white shadow-2xl"
      >
        {/* Top Overlay Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/12 px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#ED1C2E] text-[14px] font-bold text-white tabular-nums">
              {room.number}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[13px] font-medium text-[#C5A36A]">
                <span>THE LUMINA — A(1)</span>
                <span aria-hidden="true">·</span>
                <span>Floor {selectedFloor}</span>
                <span aria-hidden="true">·</span>
                <span>{room.floorZoneLabel}</span>
              </div>
              <h3
                id={titleId}
                className="truncate font-serif text-xl font-bold text-white sm:text-2xl"
              >
                {room.name}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close room preview"
            className="inline-flex min-h-[40px] items-center gap-1.5 border border-white/20 bg-white/5 px-3 py-1.5 text-[14px] font-semibold text-white transition-colors hover:border-white/50 hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A36A]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            <span>Close</span>
          </button>
        </div>

        {/* Main Concept Image Presentation */}
        <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-[#141211] p-3 sm:p-5">
          <div className="relative flex aspect-[16/9] max-h-[52vh] w-full items-center justify-center overflow-hidden border border-white/10 bg-[#1B1817]">
            {imgStatus === 'loading' && (
              <div
                aria-hidden="true"
                className="absolute inset-0 animate-pulse bg-white/5"
              />
            )}

            {imgStatus === 'error' ? (
              <div className="flex flex-col items-center justify-center gap-2 px-4 text-center text-white/80">
                <ImageOff className="h-6 w-6 text-[#C5A36A]" aria-hidden="true" />
                <p className="text-[14px] font-semibold">Room preview unavailable</p>
              </div>
            ) : (
              <img
                ref={imgRef}
                key={room.imageUrl}
                src={room.imageUrl}
                alt={`THE LUMINA — A(1) ${room.name} — ${CONCEPT_VISUALISATION_LABEL}`}
                loading="lazy"
                decoding="async"
                onLoad={() => setImgStatus('loaded')}
                onError={() => setImgStatus('error')}
                className={`h-full w-full object-contain transition-opacity duration-200 ${
                  imgStatus === 'loaded' ? 'opacity-100' : 'opacity-0'
                }`}
              />
            )}

            {/* Minimal Interior Concept badge only */}
            <span className="pointer-events-none absolute top-3 left-3 border border-white/20 bg-[#181514]/90 px-2.5 py-1 text-[12px] font-semibold tracking-wide text-[#F2EFE9] uppercase">
              {CONCEPT_VISUALISATION_LABEL}
            </span>

            {/* Quick Prev/Next image-edge controls */}
            <button
              type="button"
              onClick={onPrevious}
              aria-label="Previous room"
              className="absolute top-1/2 left-2.5 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-[#181514]/85 text-white transition-colors hover:border-[#C5A36A] hover:bg-[#ED1C2E] focus-visible:outline-2 focus-visible:outline-white"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onNext}
              aria-label="Next room"
              className="absolute top-1/2 right-2.5 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-[#181514]/85 text-white transition-colors hover:border-[#C5A36A] hover:bg-[#ED1C2E] focus-visible:outline-2 focus-visible:outline-white"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Bottom Metadata & Primary BOOK A VIEWING Bar */}
        <div className="flex flex-col justify-between gap-4 border-t border-white/12 bg-[#231F20] px-4 py-4 sm:flex-row sm:items-center sm:px-6">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[14px]">
            <div>
              <p className="text-[12px] font-medium tracking-wider text-white/60 uppercase">
                Dimensions
              </p>
              <p className="font-semibold text-white tabular-nums">{room.dimensionsLabel}</p>
            </div>
            <div>
              <p className="text-[12px] font-medium tracking-wider text-white/60 uppercase">
                Area
              </p>
              <p className="font-semibold text-[#C5A36A] tabular-nums">{room.areaSqMLabel}</p>
            </div>
            <div>
              <p className="text-[12px] font-medium tracking-wider text-white/60 uppercase">
                Space
              </p>
              <p className="font-semibold text-white/90 tabular-nums">
                {room.number} / {String(totalRooms).padStart(2, '0')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {room.plannableRoomId && onOpenIn2DPlanner && (
              <button
                type="button"
                onClick={() => onOpenIn2DPlanner(room.plannableRoomId!)}
                className="inline-flex min-h-[44px] items-center gap-1.5 border border-white/20 bg-white/5 px-3.5 py-2 text-[14px] font-semibold text-white transition-colors hover:border-[#C5A36A] hover:text-[#C5A36A]"
              >
                <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                <span>2D Planner</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onBookViewing(room, selectedFloor)}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 bg-[#ED1C2E] px-5 py-2.5 text-[15px] font-bold tracking-wide text-white uppercase transition-colors hover:bg-[#C81424] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:flex-none"
            >
              <CalendarCheck className="h-4 w-4" aria-hidden="true" />
              <span>BOOK A VIEWING</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
