import { useState } from 'react';
import { APARTMENT_TYPE_GROUPS, APARTMENT_VARIANTS, type ApartmentVariant } from '../data/luminaProject';
import {
  type ConfigurationFilter,
  filterApartmentGroups,
  filterApartmentVariants,
} from '../utils/apartmentFilters';
import { ApartmentGroupCard, ApartmentSingleVariantCard } from './ApartmentConfigCard';

interface ApartmentConfigurationsSectionProps {
  onTour: (variant: ApartmentVariant) => void;
  onSelectVariant: (variant: ApartmentVariant) => void;
}

const FILTER_OPTIONS: { value: ConfigurationFilter; label: string }[] = [
  { value: 'ALL', label: 'All Residences' },
  { value: 'A', label: 'Type A · 3 BHK' },
  { value: 'B', label: 'Type B · 3 BHK' },
  { value: 'C', label: 'Type C · 2 BHK' },
];

export function ApartmentConfigurationsSection({
  onSelectVariant,
  onTour,
}: ApartmentConfigurationsSectionProps) {
  const [filter, setFilter] = useState<ConfigurationFilter>('ALL');
  const [viewMode, setViewMode] = useState<'grouped' | 'all-variants'>('grouped');

  const visibleGroups = filterApartmentGroups(APARTMENT_TYPE_GROUPS, filter);
  const visibleVariants = filterApartmentVariants(APARTMENT_VARIANTS, filter);

  return (
    <section id="configurations" className="scroll-mt-20 border-b border-[#231F20]/10 bg-white">
      <div className="mx-auto max-w-[1280px] px-6 py-16 lg:px-10 lg:py-20">
        {/* Section header and interactive filter controls */}
        <div className="flex flex-col justify-between gap-6 border-b border-[#231F20]/10 pb-8 xl:flex-row xl:items-end">
          <div className="max-w-xl">
            <p className="text-[14px] font-semibold tracking-[0.14em] text-[#176D68] uppercase">
              Apartment Configurations
            </p>
            <h2 className="mt-2 font-serif text-3xl font-bold tracking-tight text-[#231F20] sm:text-[40px] sm:leading-[1.12] text-balance">
              The residences
            </h2>
            <p className="mt-3 text-base font-medium leading-relaxed text-[#231F20]/85 sm:text-[17px]">
              Compare the six apartment drawings or step inside a furnished residence.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div
              role="group"
              aria-label="Filter apartment configurations"
              className="flex flex-wrap items-center gap-1 bg-[#F2EFE9] p-1"
            >
              {FILTER_OPTIONS.map((option) => {
                const isActive = filter === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setFilter(option.value)}
                    aria-pressed={isActive}
                    className={`min-h-[40px] shrink-0 whitespace-nowrap px-3 py-1.5 text-[14px] font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#176D68] ${
                      isActive
                        ? 'bg-[#176D68] text-white'
                        : 'text-[#231F20]/85 hover:bg-white hover:text-[#231F20]'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            <div
              role="group"
              aria-label="Card display mode"
              className="flex flex-wrap items-center gap-1 border border-[#231F20]/12 bg-white p-1"
            >
              <button
                type="button"
                onClick={() => setViewMode('grouped')}
                aria-pressed={viewMode === 'grouped'}
                className={`min-h-[38px] shrink-0 whitespace-nowrap px-3.5 py-1.5 text-[14px] font-semibold transition-colors ${
                  viewMode === 'grouped' ? 'bg-[#231F20] text-white' : 'text-[#44403C] hover:text-[#231F20]'
                }`}
              >
                By Type (3)
              </button>
              <button
                type="button"
                onClick={() => setViewMode('all-variants')}
                aria-pressed={viewMode === 'all-variants'}
                className={`min-h-[38px] shrink-0 whitespace-nowrap px-3.5 py-1.5 text-[14px] font-semibold transition-colors ${
                  viewMode === 'all-variants'
                    ? 'bg-[#231F20] text-white'
                    : 'text-[#44403C] hover:text-[#231F20]'
                }`}
              >
                All Variants ({APARTMENT_VARIANTS.length})
              </button>
            </div>
          </div>
        </div>

        {/* Cards grid */}
        {viewMode === 'grouped' ? (
          <div className="mt-10 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {visibleGroups.map((group) => (
              <ApartmentGroupCard
                key={group.typeCode}
                group={group}
                onTour={onTour}
                onInspectVariant={onSelectVariant}
              />
            ))}
          </div>
        ) : (
          <div className="mt-10 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {visibleVariants.map((variant) => (
              <ApartmentSingleVariantCard
                key={variant.id}
                variant={variant}
                onTour={onTour}
                onInspectVariant={onSelectVariant}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
