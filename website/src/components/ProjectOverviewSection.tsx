import { FileCheck2, Info } from 'lucide-react';
import {
  LUMINA_MEDIA,
  LUMINA_PROJECT_OVERVIEW,
  PENDING_PROJECT_DISCLOSURES,
} from '../data/luminaProject';

export function ProjectOverviewSection() {
  return (
    <section id="overview" className="scroll-mt-20 border-b border-[#231F20]/10 bg-[#F2EFE9]">
      <div className="mx-auto max-w-[1280px] px-6 py-16 lg:px-10 lg:py-20">
        <div className="grid items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Entrance facade frame from supplied exterior video */}
          <div className="flex flex-col lg:col-span-6">
            <div className="flex-1 overflow-hidden border border-[#231F20]/12 bg-white">
              <img
                src={LUMINA_MEDIA.facadeViewUrl} loading="lazy"
                alt="THE LUMINA street-level entrance portal and tower elevation"
                referrerPolicy="no-referrer"
                className="aspect-[16/9] h-full w-full object-cover"
              />
            </div>
            <p className="mt-3 text-[14px] font-medium text-[#44403C]">
              Street-level concept from the PNR Homes project film.
            </p>
          </div>

          {/* Verified vs pending disclosures */}
          <div className="flex flex-col justify-between lg:col-span-6">
            <div>
              <p className="text-[14px] font-semibold tracking-[0.14em] text-[#176D68] uppercase">
                Architectural Overview
              </p>
              <h2 className="mt-2 font-serif text-3xl font-bold tracking-tight text-[#231F20] sm:text-[40px] sm:leading-[1.12] text-balance">
                Inside The Lumina
              </h2>
              <p className="mt-4 text-base font-medium leading-[1.7] text-[#231F20]/85 sm:text-[17px]">
                The PDF drawings include room dimensions and area schedules. For floors 2–11,
                explore the individual apartments. Combined plans for those levels are unavailable.
              </p>
            </div>

            <div className="mt-8 grid gap-6 sm:grid-cols-2">
              <div className="border border-[#231F20]/10 bg-white p-5">
                <div className="flex items-center gap-2 text-[14px] font-semibold text-[#176D68]">
                  <FileCheck2 className="h-4 w-4" aria-hidden="true" />
                  <span>Architectural Highlights</span>
                </div>
                <ul className="mt-3 space-y-2.5 text-[16px] font-medium leading-relaxed text-[#231F20]/85">
                  <li>· {LUMINA_PROJECT_OVERVIEW.buildingStructure}</li>
                  <li>· Two and three-bedroom layouts with private balconies</li>
                  <li>· {LUMINA_PROJECT_OVERVIEW.sustainabilityNote}</li>
                </ul>
              </div>

              <div className="border border-[#231F20]/10 bg-white p-5">
                <div className="flex items-center gap-2 text-[14px] font-semibold text-[#44403C]">
                  <Info className="h-4 w-4 text-[#C5A36A]" aria-hidden="true" />
                  <span>Key Specifications</span>
                </div>
                <dl className="mt-3 space-y-2 text-[14px]">
                  {PENDING_PROJECT_DISCLOSURES.map((item) => (
                    <div key={item.label} className="border-b border-[#231F20]/8 pb-2 last:border-none last:pb-0">
                      <dt className="font-semibold text-[#231F20]">{item.label}</dt>
                      <dd className="mt-0.5 font-medium text-[#44403C]">{item.placeholderText}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
