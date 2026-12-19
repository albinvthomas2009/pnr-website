import { byLevel, type Level } from '../residence/plan';
import { useRef, useState } from 'react';
import { ArrowUpRight, Play, X, ArrowDown } from 'lucide-react';
import { LUMINA_MEDIA } from '../data/luminaProject';

// Perspective guides on the illustration. These are interactive regions only.
// All geometry used by the tour comes from the floor and apartment drawings.
const left = [156, 181, 205, 228, 253, 277, 302, 325, 349, 373, 397, 421, 444];
const right = [145, 172, 198, 224, 250, 277, 301, 326, 351, 375, 398, 421, 444];
const bands = Array.from({ length: 12 }, (_, i) => {
  const id = String(12 - i).padStart(2, '0') as Level;
  const j = i + 1;
  const side = (k: number) => right[k] + 31 * (1 - k / 12);
  return {
    id,
    points: [588, left[i], 811, right[i], 848, side(i), 848, side(j), 811, right[j], 588, left[j]].join(' '),
  };
});
export function HeroSection({
  onEnterResidence,
  enterFloor,
}: {
  onEnterResidence: () => void;
  enterFloor: (level: Level) => void;
}) {
  const [hover, setHover] = useState<Level>();
  const film = useRef<HTMLDialogElement>(null),
    video = useRef<HTMLVideoElement>(null);
  return (
    <section id="top" className="pnr-hero">
      <div className="hero-media">
        <img
          className="hero-exterior"
          src={`${import.meta.env.BASE_URL}assets/lumina/tour/twilight.webp`}
          fetchPriority="high"
          alt="Twilight concept of The Lumina by PNR Homes"
        />
        <svg viewBox="0 0 960 540" preserveAspectRatio="none" aria-label="Select a residential floor">
          {bands.map(({ id, points }) => (
            <polygon
              key={id}
              role="button"
              tabIndex={0}
              points={points}
              aria-label={'Explore ' + byLevel(id).label}
              data-floor={id}
              onFocus={() => setHover(id)}
              onBlur={() => setHover(undefined)}
              onPointerEnter={() => setHover(id)}
              onPointerLeave={() => setHover(undefined)}
              onClick={() => {
                setHover(undefined);
                enterFloor(id);
              }}
              onKeyDown={(e) => {
                if (['Enter', ' '].includes(e.key)) {
                  e.preventDefault();
                  setHover(undefined);
                  enterFloor(id);
                }
              }}
            />
          ))}
        </svg>
      </div>
      {hover && (
        <div className="hero-floor-preview">
          <img
            alt=""
            src={byLevel(hover).planPdfUrl.replace('/plans/', '/plans/renders/').replace('.pdf', '.png')}
          />
          <span>
            {byLevel(hover).label} <small>View in 3D</small>
          </span>
          <ArrowUpRight size={16} />
        </div>
      )}
      <div className="hero-copy">
        <div className="eyebrow">
          <i /> PNR Homes presents
        </div>
        <h1>The Lumina</h1>
        <p>Two and three-bedroom residences</p>
        <div className="hero-ctas">
          <button className="pearl" onClick={onEnterResidence}>
            Explore in 3D <ArrowUpRight size={20} />
          </button>
          <button
            className="watch"
            onClick={() => {
              film.current?.showModal();
              void video.current?.play().catch(() => {});
            }}
          >
            <span>
              <Play size={15} fill="currentColor" />
            </span>{' '}
            Watch film
          </button>
        </div>
      </div>
      <div className="hero-foot">
        <a href="#configurations">
          <strong>06</strong> Apartment plans
        </a>
        <a href="#building">
          <strong>12</strong> Residential floors
        </a>
        <a href="#facilities">
          <strong>04</strong> Recreation levels
        </a>
        <small>Architectural illustration</small>
        <button onClick={onEnterResidence} title="Enter residence" aria-label="Enter residence">
          <ArrowDown size={19} />
        </button>
      </div>
      <dialog
        className="pnr-film"
        ref={film}
        onClose={() => video.current?.pause()}
        aria-label="Exterior walkthrough"
        onClick={(e) => {
          if (e.target === e.currentTarget) film.current?.close();
        }}
      >
        <div>
          <button aria-label="Close film" onClick={() => film.current?.close()}>
            <X />
          </button>
          <video
            controls
            playsInline
            muted
            preload="none"
            ref={video}
            src={LUMINA_MEDIA.exteriorVideoUrl}
            poster={LUMINA_MEDIA.aerialPosterUrl}
            aria-label="Architectural exterior video of THE LUMINA residential tower"
          />
        </div>
      </dialog>
    </section>
  );
}
