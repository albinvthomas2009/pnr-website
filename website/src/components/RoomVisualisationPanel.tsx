import { useEffect, useId, useRef, useState } from 'react';
import { Box, ChevronLeft, ChevronRight, ImageOff, Maximize2, X } from 'lucide-react';
import type { RoomSpecification } from '../data/luminaProject';

import { CONCEPT_VISUALISATION_LABEL, getRoomVisualisations } from '../data/roomVisualisations';

interface RoomVisualisationPanelProps {
  variantId: string;
  room: RoomSpecification;
  onOpenInteractiveRoom3D?: (roomId: string) => void;
}

export function RoomVisualisationPanel({
  variantId,
  room,
  onOpenInteractiveRoom3D,
}: RoomVisualisationPanelProps) {
  const canLaunchInteractive3D = Boolean(onOpenInteractiveRoom3D);
  const visualisations = getRoomVisualisations(variantId, room.id);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [statusByUrl, setStatusByUrl] = useState<Record<string, 'loaded' | 'error'>>({});

  const previewImgRef = useRef<HTMLImageElement | null>(null);
  const lightboxTitleId = useId();

  useEffect(() => {
    setActiveIndex(0);
    setIsLightboxOpen(false);
  }, [variantId, room.id]);

  const safeIndex = activeIndex < visualisations.length ? activeIndex : 0;
  const activeAsset = visualisations[safeIndex];

  useEffect(() => {
    if (!activeAsset) return;
    const imgEl = previewImgRef.current;
    if (imgEl && imgEl.complete && imgEl.naturalWidth > 0) {
      setStatusByUrl((prev) =>
        prev[activeAsset.imageUrl] === 'loaded' ? prev : { ...prev, [activeAsset.imageUrl]: 'loaded' },
      );
    }
  }, [activeAsset?.imageUrl]);

  useEffect(() => {
    if (!isLightboxOpen) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setIsLightboxOpen(false);
      } else if (e.key === 'ArrowRight' && visualisations.length > 1) {
        setActiveIndex((prev) => (prev + 1) % visualisations.length);
      } else if (e.key === 'ArrowLeft' && visualisations.length > 1) {
        setActiveIndex((prev) => (prev - 1 + visualisations.length) % visualisations.length);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isLightboxOpen, visualisations.length]);

  if (visualisations.length === 0 || !activeAsset) {
    return onOpenInteractiveRoom3D ? (
      <button
        type="button"
        className="mt-5 flex items-center gap-2 bg-[#231F20] p-3 text-sm text-white"
        onClick={() => onOpenInteractiveRoom3D(room.id)}
      >
        <Box size={17} /> Explore Interactive 3D Room
      </button>
    ) : null;
  }

  const activeStatus = statusByUrl[activeAsset.imageUrl];
  const isLoaded = activeStatus === 'loaded';
  const hasError = activeStatus === 'error';

  return (
    <div data-testid="room-visualisation-panel" className="mt-5 border-t border-[#231F20]/10 pt-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center border border-[#C5A36A]/70 bg-[#F2EFE9] px-2.5 py-1 text-[13px] font-semibold tracking-wide text-[#231F20]">
          {CONCEPT_VISUALISATION_LABEL}
        </span>

        <button
          type="button"
          onClick={() => setIsLightboxOpen(true)}
          aria-label={`Enlarge concept interior visualisation for ${room.name}`}
          className="inline-flex min-h-[34px] items-center gap-1.5 border border-[#231F20]/15 bg-white px-2.5 py-1 text-[13px] font-semibold text-[#231F20] transition-colors hover:border-[#176D68] hover:text-[#176D68]"
        >
          <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Enlarge</span>
        </button>
      </div>

      {canLaunchInteractive3D && onOpenInteractiveRoom3D && (
        <button
          type="button"
          data-testid="open-living-3d-viewer"
          onClick={() => onOpenInteractiveRoom3D(room.id)}
          className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-2 border border-[#176D68] bg-[#176D68] px-4 py-2 text-[14px] font-semibold text-white transition-colors hover:bg-[#125854]"
        >
          <Box className="h-4 w-4" aria-hidden="true" />
          <span>Explore Interactive 3D Room</span>
        </button>
      )}

      {/* Warm ivory architectural frame with fixed 16:9 aspect ratio to prevent layout shift */}
      <div className="relative mt-3 aspect-[16/9] w-full overflow-hidden border border-[#231F20]/12 bg-[#F2EFE9]">
        {!isLoaded && !hasError && (
          <div aria-hidden="true" className="absolute inset-0 animate-pulse bg-[#E8E2D6]" />
        )}

        {hasError ? (
          <div
            role="status"
            className="flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-center text-[#44403C]"
          >
            <ImageOff className="h-6 w-6 text-[#231F20]/45" aria-hidden="true" />
            <p className="text-[14px] font-semibold text-[#231F20]">Unable to load conceptual room preview</p>
            <p className="text-[13px] font-medium text-[#44403C]">
              Architectural CAD dimensions above remain verified.
            </p>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setIsLightboxOpen(true)}
            aria-label={`Open larger preview of ${activeAsset.title}`}
            className="group relative block h-full w-full cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-[#176D68]"
          >
            <img
              ref={previewImgRef}
              key={activeAsset.imageUrl}
              src={activeAsset.imageUrl}
              alt={activeAsset.alt}
              loading="lazy"
              decoding="async"
              onLoad={() =>
                setStatusByUrl((prev) => ({
                  ...prev,
                  [activeAsset.imageUrl]: 'loaded',
                }))
              }
              onError={() =>
                setStatusByUrl((prev) => ({
                  ...prev,
                  [activeAsset.imageUrl]: 'error',
                }))
              }
              className={`h-full w-full object-contain p-1 transition-opacity duration-200 ${
                isLoaded ? 'opacity-100' : 'opacity-0'
              }`}
            />
          </button>
        )}
      </div>

      {/* Multi-view selector (e.g., Balcony View 1 / View 2 / View 3) */}
      {visualisations.length > 1 && (
        <div
          role="group"
          aria-label={`Conceptual viewpoints for ${room.name}`}
          className="mt-2.5 flex flex-wrap items-center gap-1.5"
        >
          {visualisations.map((asset, index) => {
            const isActiveView = index === safeIndex;
            return (
              <button
                key={asset.id}
                type="button"
                aria-pressed={isActiveView}
                onClick={() => setActiveIndex(index)}
                className={`min-h-[34px] border px-3 py-1 text-[13px] font-semibold transition-colors ${
                  isActiveView
                    ? 'border-[#176D68] bg-[#176D68] text-white'
                    : 'border-[#231F20]/15 bg-[#F2EFE9]/60 text-[#231F20] hover:border-[#176D68]'
                }`}
              >
                View {index + 1}
              </button>
            );
          })}
        </div>
      )}

      <p className="mt-2.5 text-[14px] font-semibold text-[#231F20]">{activeAsset.title}</p>
      <p className="mt-0.5 text-[14px] font-medium leading-relaxed text-[#44403C]">{activeAsset.caption}</p>

      {/* Enlarged Conceptual Preview Lightbox Modal */}
      {isLightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={lightboxTitleId}
          data-testid="room-visualisation-lightbox"
          onClick={() => setIsLightboxOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#231F20]/85 p-4 sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl border border-[#C5A36A] bg-white shadow-2xl"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#231F20]/12 px-5 py-4">
              <div>
                <p className="text-[13px] font-semibold tracking-wide text-[#176D68] uppercase">
                  {CONCEPT_VISUALISATION_LABEL}
                </p>
                <h5
                  id={lightboxTitleId}
                  className="mt-0.5 font-serif text-xl font-bold text-[#231F20] sm:text-2xl"
                >
                  {room.name} ({room.dimensionsCm}
                  {room.widthCm ? ' cm' : ''}) · {activeAsset.title}
                </h5>
              </div>

              <button
                type="button"
                onClick={() => setIsLightboxOpen(false)}
                aria-label="Close conceptual interior preview"
                className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#231F20]/15 px-3 py-1.5 text-[14px] font-semibold text-[#231F20] transition-colors hover:bg-[#F2EFE9]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                <span>Close</span>
              </button>
            </div>

            <div className="relative bg-[#F2EFE9] p-3 sm:p-5">
              <div className="relative flex w-full items-center justify-center overflow-hidden border border-[#231F20]/10 bg-[#F2EFE9]">
                <img
                  src={activeAsset.imageUrl}
                  alt={activeAsset.alt}
                  className="max-h-[70vh] w-full object-contain"
                />
              </div>

              {visualisations.length > 1 && (
                <div className="mt-3 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setActiveIndex((prev) => (prev - 1 + visualisations.length) % visualisations.length)
                    }
                    className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#231F20]/15 bg-white px-3 py-1.5 text-[14px] font-semibold text-[#231F20] hover:border-[#176D68]"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Previous View</span>
                  </button>

                  <span className="text-[14px] font-semibold text-[#231F20] tabular-nums">
                    View {safeIndex + 1} of {visualisations.length}
                  </span>

                  <button
                    type="button"
                    onClick={() => setActiveIndex((prev) => (prev + 1) % visualisations.length)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#231F20]/15 bg-white px-3 py-1.5 text-[14px] font-semibold text-[#231F20] hover:border-[#176D68]"
                  >
                    <span>Next View</span>
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
