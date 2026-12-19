import { useState } from 'react';
import { ArrowUpRight, FileDown } from 'lucide-react';
import { APARTMENT_VARIANTS } from '../data/luminaProject';
import {
  computeComparisonBarWidths,
  formatAreaSqFt,
  formatSignedSqFtDelta,
} from '../utils/apartmentFilters';

interface ApartmentComparisonSectionProps {
  onSelectForExplorer: (variantId: string) => void;
}

export function ApartmentComparisonSection({
  onSelectForExplorer,
}: ApartmentComparisonSectionProps) {
  const [leftId, setLeftId] = useState<string>(APARTMENT_VARIANTS[0].id);
  const [rightId, setRightId] = useState<string>(
    APARTMENT_VARIANTS[1]?.id ?? APARTMENT_VARIANTS[0].id
  );

  const leftVariant =
    APARTMENT_VARIANTS.find((v) => v.id === leftId) ?? APARTMENT_VARIANTS[0];
  const rightVariant =
    APARTMENT_VARIANTS.find((v) => v.id === rightId) ?? APARTMENT_VARIANTS[1];

  const visualAreaBars = [
    {
      label: 'RERA Carpet Area',
      leftVal: leftVariant.reraCarpetSqFt,
      rightVal: rightVariant.reraCarpetSqFt,
    },
    {
      label: 'Exclusive Balcony Area',
      leftVal: leftVariant.exclusiveBalconySqFt,
      rightVal: rightVariant.exclusiveBalconySqFt,
    },
    {
      label: 'Plinth Area',
      leftVal: leftVariant.plinthSqFt,
      rightVal: rightVariant.plinthSqFt,
    },
    {
      label: 'Super Built-Up Area',
      leftVal: leftVariant.superBuiltUpSqFt,
      rightVal: rightVariant.superBuiltUpSqFt,
    },
  ];

  const comparisonRows = [
    {
      label: 'Bedroom Configuration',
      leftValue: leftVariant.bhk,
      rightValue: rightVariant.bhk,
      delta: leftVariant.bhk === rightVariant.bhk ? 'Same' : '2 BHK vs 3 BHK',
    },
    {
      label: 'Documented Floor Range',
      leftValue: leftVariant.floorRangeLabel,
      rightValue: rightVariant.floorRangeLabel,
      delta: 'Drawing specific',
    },
    ...visualAreaBars.map((bar) => ({
      label: bar.label,
      leftValue: formatAreaSqFt(bar.leftVal),
      rightValue: formatAreaSqFt(bar.rightVal),
      delta: formatSignedSqFtDelta(bar.rightVal - bar.leftVal),
    })),
  ];

  return (
    <section
      id="compare"
      className="scroll-mt-20 border-b border-[#231F20]/10 bg-white"
    >
      <div className="mx-auto max-w-[1280px] px-6 py-16 lg:px-10 lg:py-20">
        <div className="max-w-2xl">
          <p className="text-[14px] font-semibold tracking-[0.14em] text-[#176D68] uppercase">
            Side-by-Side Comparison
          </p>
          <h2 className="mt-2 font-serif text-3xl font-bold tracking-tight text-[#231F20] sm:text-[40px] sm:leading-[1.12] text-balance">
            Compare Any Two Apartment Configurations
          </h2>
          <p className="mt-3 text-base font-medium leading-relaxed text-[#231F20]/85 sm:text-[17px]">
            Contrast bedroom layouts, verified area bars, floor ranges, and original floor-plan
            drawings across THE LUMINA — A(1), Type B, and Type C.
          </p>
        </div>

        {/* Selector Controls */}
        <div className="mt-8 grid gap-6 sm:grid-cols-2">
          <div className="min-w-0 border border-[#231F20]/12 bg-[#F2EFE9]/55 p-5">
            <label
              htmlFor="compare-left-select"
              className="block text-[14px] font-semibold text-[#44403C]"
            >
              Configuration A (Baseline)
            </label>
            <select
              id="compare-left-select"
              value={leftVariant.id}
              onChange={(e) => setLeftId(e.target.value)}
              className="mt-2 min-h-[44px] w-full max-w-full border border-[#231F20]/20 bg-white px-3.5 py-2 text-[16px] font-semibold text-[#231F20] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176D68]"
            >
              {APARTMENT_VARIANTS.map((variant) => (
                <option key={variant.id} value={variant.id}>
                  {variant.variantTitle} ({variant.bhk} · {formatAreaSqFt(variant.superBuiltUpSqFt)})
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0 border border-[#231F20]/12 bg-[#F2EFE9]/55 p-5">
            <label
              htmlFor="compare-right-select"
              className="block text-[14px] font-semibold text-[#44403C]"
            >
              Configuration B (Comparison)
            </label>
            <select
              id="compare-right-select"
              value={rightVariant.id}
              onChange={(e) => setRightId(e.target.value)}
              className="mt-2 min-h-[44px] w-full max-w-full border border-[#231F20]/20 bg-white px-3.5 py-2 text-[16px] font-semibold text-[#231F20] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176D68]"
            >
              {APARTMENT_VARIANTS.map((variant) => (
                <option key={variant.id} value={variant.id}>
                  {variant.variantTitle} ({variant.bhk} · {formatAreaSqFt(variant.superBuiltUpSqFt)})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Visual Area Comparison Bars */}
        <div
          data-testid="area-comparison-bars"
          className="mt-8 border border-[#231F20]/12 bg-[#F2EFE9]/35 p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#231F20]/10 pb-4">
            <h3 className="font-serif text-2xl font-bold text-[#231F20]">
              Visual Area Comparison
            </h3>
            <div className="flex flex-wrap items-center gap-5 text-[14px] font-semibold">
              <span className="inline-flex items-center gap-2 text-[#231F20]">
                <span className="h-3 w-3 bg-[#231F20]" aria-hidden="true" />
                <span>A: {leftVariant.variantTitle}</span>
              </span>
              <span className="inline-flex items-center gap-2 text-[#176D68]">
                <span className="h-3 w-3 bg-[#176D68]" aria-hidden="true" />
                <span>B: {rightVariant.variantTitle}</span>
              </span>
            </div>
          </div>

          <div className="mt-5 grid gap-6 md:grid-cols-2">
            {visualAreaBars.map((metric) => {
              const { leftPct, rightPct } = computeComparisonBarWidths(
                metric.leftVal,
                metric.rightVal
              );
              const delta = formatSignedSqFtDelta(metric.rightVal - metric.leftVal);

              return (
                <div
                  key={metric.label}
                  className="border border-[#231F20]/10 bg-white p-4"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[15px] font-semibold text-[#231F20]">{metric.label}</span>
                    <span className="text-[14px] font-semibold text-[#176D68] tabular-nums">
                      {delta}
                    </span>
                  </div>

                  <div className="mt-3 space-y-2.5">
                    <div>
                      <div className="mb-1 flex justify-between text-[14px] font-medium tabular-nums">
                        <span className="text-[#44403C]">Config A</span>
                        <span className="font-semibold text-[#231F20]">{formatAreaSqFt(metric.leftVal)}</span>
                      </div>
                      <div className="h-2.5 w-full bg-[#F2EFE9]">
                        <div
                          className="h-full bg-[#231F20] transition-all duration-300"
                          style={{ width: `${leftPct}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="mb-1 flex justify-between text-[14px] font-medium tabular-nums">
                        <span className="text-[#176D68]">Config B</span>
                        <span className="font-semibold text-[#176D68]">{formatAreaSqFt(metric.rightVal)}</span>
                      </div>
                      <div className="h-2.5 w-full bg-[#F2EFE9]">
                        <div
                          className="h-full bg-[#176D68] transition-all duration-300"
                          style={{ width: `${rightPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Comparison Table */}
        <div className="mt-8 overflow-x-auto border border-[#231F20]/12">
          <table className="w-full min-w-[640px] border-collapse text-left text-[16px]">
            <thead>
              <tr className="border-b border-[#231F20]/12 bg-[#F2EFE9]">
                <th className="px-5 py-4 text-[14px] font-semibold text-[#44403C]">
                  Verified Metric
                </th>
                <th className="px-5 py-4 font-serif text-xl font-bold text-[#231F20]">
                  {leftVariant.variantTitle}
                </th>
                <th className="px-5 py-4 font-serif text-xl font-bold text-[#231F20]">
                  {rightVariant.variantTitle}
                </th>
                <th className="px-5 py-4 text-[14px] font-semibold text-[#176D68]">
                  Difference (B vs A)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#231F20]/10">
              {comparisonRows.map((row) => (
                <tr key={row.label} className="bg-white">
                  <td className="px-5 py-3.5 text-[14px] font-medium text-[#44403C]">
                    {row.label}
                  </td>
                  <td className="px-5 py-3.5 text-base font-semibold text-[#231F20] tabular-nums">
                    {row.leftValue}
                  </td>
                  <td className="px-5 py-3.5 text-base font-semibold text-[#231F20] tabular-nums">
                    {row.rightValue}
                  </td>
                  <td className="px-5 py-3.5 text-[14px] font-semibold text-[#176D68] tabular-nums">
                    {row.delta}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Floor Plan Previews with Direct Explorer Inspection */}
        <div className="mt-8 grid gap-8 md:grid-cols-2">
          {[leftVariant, rightVariant].map((variant, idx) => (
            <div
              key={`${variant.id}-${idx}`}
              className="flex min-w-0 flex-col border border-[#231F20]/12 bg-white"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#231F20]/10 px-5 py-3.5">
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-[#176D68]">
                    {idx === 0 ? 'Configuration A Preview' : 'Configuration B Preview'}
                  </p>
                  <h3 className="font-serif text-[22px] font-bold text-[#231F20]">
                    {variant.variantTitle}
                  </h3>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectForExplorer(variant.id)}
                    className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap border border-[#231F20]/20 px-3.5 py-1.5 text-[14px] font-semibold text-[#231F20] transition-colors hover:border-[#176D68] hover:text-[#176D68]"
                  >
                    <span>Inspect Floor Plan</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <a
                    href={variant.planPdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open original PDF drawing for ${variant.variantTitle}`}
                    className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap border border-[#231F20]/20 px-3 py-1.5 text-[14px] font-semibold text-[#231F20] transition-colors hover:border-[#176D68] hover:text-[#176D68]"
                  >
                    <FileDown className="h-4 w-4" aria-hidden="true" />
                    <span>PDF</span>
                  </a>
                </div>
              </div>
              <div className="flex h-[320px] items-center justify-center bg-white p-4">
                <img
                  src={variant.planImageUrl}
                  alt={`Floor plan preview for ${variant.variantTitle}`}
                  referrerPolicy="no-referrer"
                  className="max-h-full max-w-full object-contain"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
