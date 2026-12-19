import { LUMINA_BRAND } from '../data/luminaProject';

export function Footer() {
  return (
    <footer className="bg-[#231F20] text-white">
      <div className="mx-auto max-w-[1280px] px-6 py-12 lg:px-10">
        <div className="flex flex-col justify-between gap-8 border-b border-white/15 pb-8 md:flex-row md:items-center">
          <div className="flex flex-col gap-3">
            <div className="inline-flex w-fit bg-white px-3 py-2">
              <img
                src={LUMINA_BRAND.logoUrl}
                alt={LUMINA_BRAND.companyName}
                className="h-8 w-auto object-contain"
              />
            </div>
            <p className="text-[14px] font-medium text-white/80">
              {LUMINA_BRAND.projectName} · Interactive Architectural Showcase
            </p>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-6 text-[16px] font-medium text-white/90"
          >
            <a href="#simulator" className="hover:text-[#C5A36A] transition-colors">
              Residence
            </a>
            <a href="#configurations" className="hover:text-[#C5A36A] transition-colors">
              Configurations
            </a>
            <a href="#floor-plan-explorer" className="hover:text-[#C5A36A] transition-colors">
              Floor Plans
            </a>
            <a href="#space-planner" className="hover:text-[#C5A36A] transition-colors">
              Space Planner
            </a>
            <a href="#booking-demo" className="hover:text-[#C5A36A] transition-colors">
              Plan a viewing
            </a>
          </nav>
        </div>

        <div className="mt-6 flex flex-col justify-between gap-3 text-[14px] text-white/75 sm:flex-row sm:items-center">
          <p>
            THE LUMINA by {LUMINA_BRAND.companyName} — Architectural dimensions and residence layouts.
          </p>
          <p className="shrink-0 font-medium">&copy; {new Date().getFullYear()} {LUMINA_BRAND.companyName}</p>
        </div>
      </div>
    </footer>
  );
}
