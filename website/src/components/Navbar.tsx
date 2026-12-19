import { useEffect, useState } from 'react';
import { ArrowUpRight, Menu, X, ChevronDown } from 'lucide-react';
import { LUMINA_BRAND } from '../data/luminaProject';

const links = [
  ['Residence', 'simulator'],
  ['Floor plans', 'floor-plan-explorer'],
  ['Facilities', 'facilities'],
];
const extra = [
  ['Configurations', 'configurations'],
  ['Compare homes', 'compare'],
  ['Space planner', 'space-planner'],
  ['Building details', 'building'],
];

export function Navbar({ onNavigateResidence }: { onNavigateResidence: () => void }) {
  const [open, setOpen] = useState(false),
    [past, setPast] = useState(false);
  useEffect(() => {
    const scrolled = () => setPast(window.scrollY > 40);
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const outside = (e: PointerEvent) => {
      if (!(e.target as Element).closest('.pnr-nav')) setOpen(false);
    };
    scrolled();
    window.addEventListener('scroll', scrolled);
    window.addEventListener('keydown', key);
    window.addEventListener('pointerdown', outside);
    return () => {
      window.removeEventListener('scroll', scrolled);
      window.removeEventListener('keydown', key);
      window.removeEventListener('pointerdown', outside);
    };
  }, []);
  function navLink([name, id]: string[]) {
    return (
      <a
        key={id}
        href={'#' + id}
        onClick={(e) => {
          setOpen(false);
          if (id === 'simulator') {
            e.preventDefault();
            onNavigateResidence();
          }
        }}
      >
        {name}
      </a>
    );
  }
  return (
    <header className={'pnr-nav ' + (past || open ? 'is-solid' : '')}>
      <a
        href="#top"
        className="pnr-brand"
        aria-label="PNR Homes — THE LUMINA Home"
        onClick={() => setOpen(false)}
      >
        <span>
          <img src={LUMINA_BRAND.logoUrl} alt="PNR" />
        </span>{' '}
        Homes
      </a>
      <nav aria-label="Primary navigation">
        <a href="#top">Overview</a>
        {links.map(navLink)}
        <button aria-expanded={open} onClick={() => setOpen(!open)}>
          More <ChevronDown size={14} />
        </button>
      </nav>
      <a className="pearl" href="#booking-demo" onClick={() => setOpen(false)}>
        Plan a viewing <ArrowUpRight size={17} />
      </a>
      <button
        className="nav-mobile"
        aria-label={open ? 'Close navigation' : 'Open navigation'}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? <X /> : <Menu />}
      </button>
      {open && (
        <div className="nav-more">
          {links.map(navLink)}
          {extra.map(navLink)}
        </div>
      )}
    </header>
  );
}
