import { useState } from 'react';
import { ArrowUpRight, FileDown } from 'lucide-react';
import type { ApartmentTypeGroup, ApartmentVariant } from '../data/luminaProject';
import { formatAreaSqFt, getDefaultVariantForGroup } from '../utils/apartmentFilters';

interface ApartmentGroupCardProps {
  group: ApartmentTypeGroup;
  onTour: (variant: ApartmentVariant) => void;
  onInspectVariant: (variant: ApartmentVariant) => void;
}

interface ApartmentSingleVariantCardProps {
  variant: ApartmentVariant;
  onTour: (variant: ApartmentVariant) => void;
  onInspectVariant: (variant: ApartmentVariant) => void;
}

function VariantMetricsGrid({ variant }: { variant: ApartmentVariant }) {
  return (
    <dl className="grid grid-cols-2 gap-px border border-[#231F20]/10 bg-[#231F20]/10">
      <div className="bg-[#F2EFE9]/65 p-3.5">
        <dt className="text-[14px] font-medium text-[#44403C]">RERA Carpet</dt>
        <dd className="mt-1 text-lg font-bold text-[#231F20] tabular-nums">
          {formatAreaSqFt(variant.reraCarpetSqFt)}
        </dd>
      </div>
      <div className="bg-[#F2EFE9]/65 p-3.5">
        <dt className="text-[14px] font-medium text-[#44403C]">Exclusive Balcony</dt>
        <dd className="mt-1 text-lg font-bold text-[#231F20] tabular-nums">
          {formatAreaSqFt(variant.exclusiveBalconySqFt)}
        </dd>
      </div>
      <div className="bg-white p-3.5">
        <dt className="text-[14px] font-medium text-[#44403C]">Plinth Area</dt>
        <dd className="mt-1 text-lg font-bold text-[#231F20] tabular-nums">
          {formatAreaSqFt(variant.plinthSqFt)}
        </dd>
      </div>
      <div className="bg-white p-3.5">
        <dt className="text-[14px] font-medium text-[#44403C]">Super Built-Up</dt>
        <dd className="mt-1 text-lg font-bold text-[#231F20] tabular-nums">
          {formatAreaSqFt(variant.superBuiltUpSqFt)}
        </dd>
      </div>
    </dl>
  );
}

export function ApartmentGroupCard({ group, onInspectVariant, onTour }: ApartmentGroupCardProps) {
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    () => getDefaultVariantForGroup(group).id,
  );

  const activeVariant = group.variants.find((v) => v.id === selectedVariantId) ?? group.variants[0];

  return (
    <article
      data-testid={`apartment-group-card-${group.typeCode}`}
      className="flex flex-col justify-between border border-[#231F20]/12 bg-white p-6 transition-colors duration-150 hover:border-[#C5A36A]"
    >
      <div>
        {/* Quiet unboxed metadata line */}
        <div className="flex items-center justify-between gap-2 text-[14px] font-medium text-[#44403C]">
          <span className="min-w-0 truncate">
            {activeVariant.drawingLabel}
            <span aria-hidden="true" className="mx-1.5 text-[#C5A36A]">
              ·
            </span>
            {activeVariant.floorRangeLabel}
          </span>
          <span className="shrink-0 font-semibold text-[#176D68]">{group.bhk}</span>
        </div>

        <h3 className="mt-2 font-serif text-[26px] font-bold tracking-tight text-[#231F20]">{group.title}</h3>

        <p className="mt-2 text-[16px] font-medium leading-relaxed text-[#231F20]/85">{group.summary}</p>

        {/* Floor-specific variant switcher when multiple drawings exist */}
        {group.variants.length > 1 ? (
          <div className="mt-5">
            <p className="mb-2 text-[14px] font-semibold text-[#44403C]">
              Select Floor Variant ({group.variants.length} documented plans)
            </p>
            <div
              role="group"
              aria-label={`${group.title} floor variants`}
              className="grid grid-cols-2 gap-1.5 bg-[#F2EFE9] p-1"
            >
              {group.variants.map((variant) => {
                const isActive = variant.id === activeVariant.id;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() => setSelectedVariantId(variant.id)}
                    aria-pressed={isActive}
                    className={`min-h-[38px] truncate px-2.5 py-1.5 text-[14px] font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#176D68] ${
                      isActive
                        ? 'bg-[#176D68] text-white'
                        : 'bg-transparent text-[#231F20]/85 hover:bg-white hover:text-[#231F20]'
                    }`}
                  >
                    {variant.shortVariantLabel}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="mt-5 border-t border-[#231F20]/10 pt-3 text-[14px] font-medium text-[#44403C]">
            Floor Placement:{' '}
            <span className="font-semibold text-[#231F20]">{activeVariant.floorRangeLabel}</span>
          </div>
        )}

        <div className="my-5 h-px w-full bg-[#C5A36A]/45" aria-hidden="true" />

        <VariantMetricsGrid variant={activeVariant} />

        <ul className="mt-5 space-y-2 text-[14px] font-medium leading-relaxed text-[#231F20]/85">
          {activeVariant.drawingHighlights.map((highlight) => (
            <li key={highlight} className="flex items-start gap-2">
              <span aria-hidden="true" className="text-[#C5A36A]">
                —
              </span>
              <span>{highlight}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-[#231F20]/10 pt-5">
        <button type="button" className="residence-cta" onClick={() => onTour(activeVariant)}>
          Explore in 3D <ArrowUpRight size={16} />
        </button>
        <button
          type="button"
          onClick={() => onInspectVariant(activeVariant)}
          className="inline-flex min-h-[44px] min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap bg-[#231F20] px-3 py-2 text-[15px] font-semibold text-white transition-colors duration-150 hover:bg-[#176D68] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176D68] sm:px-3.5"
        >
          <span>Floor plan</span>
          <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </button>

        <a
          href={activeVariant.planPdfUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open drawing PDF for ${activeVariant.variantTitle}`}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap border border-[#231F20]/20 px-3 py-2 text-[15px] font-semibold text-[#231F20] transition-colors duration-150 hover:border-[#176D68] hover:text-[#176D68] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176D68] sm:px-3.5"
        >
          <FileDown className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>PDF</span>
        </a>
      </div>
    </article>
  );
}

export function ApartmentSingleVariantCard({
  variant,
  onInspectVariant,
  onTour,
}: ApartmentSingleVariantCardProps) {
  return (
    <article
      data-testid={`apartment-variant-card-${variant.id}`}
      className="flex flex-col justify-between border border-[#231F20]/12 bg-white p-6 transition-colors duration-150 hover:border-[#C5A36A]"
    >
      <div>
        <div className="flex items-center justify-between gap-2 text-[14px] font-medium text-[#44403C]">
          <span className="min-w-0 truncate">
            {variant.drawingLabel}
            <span aria-hidden="true" className="mx-1.5 text-[#C5A36A]">
              ·
            </span>
            {variant.floorRangeLabel}
          </span>
          <span className="shrink-0 font-semibold text-[#176D68]">{variant.bhk}</span>
        </div>

        <h3 className="mt-2 font-serif text-[26px] font-bold tracking-tight text-[#231F20]">
          {variant.variantTitle}
        </h3>

        <div className="my-4 h-px w-full bg-[#C5A36A]/45" aria-hidden="true" />

        <VariantMetricsGrid variant={variant} />

        <ul className="mt-5 space-y-2 text-[14px] font-medium leading-relaxed text-[#231F20]/85">
          {variant.drawingHighlights.map((highlight) => (
            <li key={highlight} className="flex items-start gap-2">
              <span aria-hidden="true" className="text-[#C5A36A]">
                —
              </span>
              <span>{highlight}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-[#231F20]/10 pt-5">
        <button type="button" className="residence-cta" onClick={() => onTour(variant)}>
          Explore in 3D <ArrowUpRight size={16} />
        </button>
        <button
          type="button"
          onClick={() => onInspectVariant(variant)}
          className="inline-flex min-h-[44px] min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap bg-[#231F20] px-3 py-2 text-[15px] font-semibold text-white transition-colors duration-150 hover:bg-[#176D68] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176D68] sm:px-3.5"
        >
          <span>Floor plan</span>
          <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </button>

        <a
          href={variant.planPdfUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open drawing PDF for ${variant.variantTitle}`}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap border border-[#231F20]/20 px-3 py-2 text-[15px] font-semibold text-[#231F20] transition-colors duration-150 hover:border-[#176D68] hover:text-[#176D68] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176D68] sm:px-3.5"
        >
          <FileDown className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>PDF</span>
        </a>
      </div>
    </article>
  );
}
