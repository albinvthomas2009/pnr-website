import { FileDown } from 'lucide-react';
import { BUILDING_LEVEL_SUMMARIES } from '../data/luminaProject';

export function BuildingOverviewSection({ onEnterResidence }: { onEnterResidence: () => void }) {
  return (
    <section id="building" className="scroll-mt-20 border-b border-[#231F20]/10 bg-[#F2EFE9]">
      <div className="mx-auto max-w-[1280px] px-6 py-16 lg:px-10 lg:py-20">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="min-w-0 lg:col-span-5">
            <p className="text-[14px] font-semibold tracking-[0.14em] text-[#176D68] uppercase">
              Building Structure
            </p>
            <h2 className="mt-2 font-serif text-3xl font-bold tracking-tight text-[#231F20] sm:text-[40px] sm:leading-[1.12] text-balance">
              Floor-by-Floor Architectural Stack
            </h2>
            <p className="mt-4 text-base font-medium leading-[1.7] text-[#231F20]/85 sm:text-[17px]">
              THE LUMINA rises across twelve residential levels above the Ground and Basement parking floors,
              topped by an Open Terrace recreation deck.
            </p>

            <button type="button" className="building-return" onClick={onEnterResidence}>
              <img src={`${import.meta.env.BASE_URL}assets/lumina/tour/twilight.webp`} alt="" loading="lazy" />
              <span>Explore the tower in 3D</span>
            </button>
          </div>

          <div className="min-w-0 lg:col-span-7">
            <div className="divide-y divide-[#231F20]/10 border border-[#231F20]/12 bg-white">
              {BUILDING_LEVEL_SUMMARIES.map((level) => (
                <div
                  key={level.id}
                  className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <h3 className="font-serif text-[22px] font-bold text-[#231F20]">{level.levelName}</h3>
                      <span className="text-[14px] font-semibold text-[#176D68]">
                        {level.configurationsPresent}
                      </span>
                    </div>
                    <p className="mt-1 text-[14px] font-medium leading-relaxed text-[#44403C]">
                      {level.keySpaces}
                    </p>
                  </div>

                  <a
                    href={level.planPdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 self-start whitespace-nowrap border border-[#231F20]/20 px-3.5 py-1.5 text-[14px] font-semibold text-[#231F20] transition-colors hover:border-[#176D68] hover:text-[#176D68] sm:self-center"
                  >
                    <FileDown className="h-4 w-4" aria-hidden="true" />
                    <span>View PDF</span>
                  </a>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
