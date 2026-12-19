import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  FileText,
  List,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import { byLevel, levels, variants, type Level, type Drawing, type Space } from './plan';
import { getRoomVisualisations } from '../data/roomVisualisations';
import { drawingLabel, facilities, plansFor } from './levels';
import type { Pin } from './Stage';
import './tour.css';

const Stage = lazy(() => import('./Stage'));
const number = (i: number) => String(i + 1).padStart(2, '0');
export type Visit = { level: Level; plan?: Drawing; room?: Space; arrival?: boolean };
export function visitSpace(level: Level, id: string, variant?: string): Visit {
  const plans = plansFor(level);
  const plan = (variant ? plans.find((d) => d.id === variant) : plans[0]) ?? plans[0];
  return { level, plan, room: plan.spaces.find((s) => s.id === id) };
}
export function art(i: number) {
  return `${import.meta.env.BASE_URL}assets/lumina/tour/facility-` + i + '.webp';
}
function preview(pin: Pin, plan?: Drawing) {
  const facility = facilities.findIndex((f) => f.id === pin.id && f.level === plan?.id);
  if (facility !== -1) return art(facility);
  const visual = plan?.variant && getRoomVisualisations(plan.variant, pin.id)[0];
  if (visual) return visual.imageUrl;
  return (
    variants.find((v) => v.id === plan?.variant)?.planImageUrl ??
    plan?.pdf.replace('/plans/', '/plans/renders/').replace('.pdf', '.png')
  );
}
interface Props {
  value: Visit;
  change: (v: Visit) => void;
  technical: (id: string) => void;
  planner: (variant: string, room: string) => void;
  booking: (v: Visit, number?: string) => void;
}
class GraphicsBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="tour-status" role="alert">
        The 3D viewer could not load.
        <button onClick={() => window.location.reload()}>Reload page</button>
        <a href="#floor-plan-explorer">View plans</a>
      </div>
    ) : (
      this.props.children
    );
  }
}

export function Residence({ value, change, technical, planner, booking }: Props) {
  const { level, plan, room, arrival } = value;
  const choices = plansFor(level),
    spec = byLevel(level);
  const [mounted, setMounted] = useState(false),
    [light, setLight] = useState(0.887);
  const [menu, setMenu] = useState<'levels' | 'rooms' | null>(null),
    [markers, setMarkers] = useState(true);
  const [over, setOver] = useState<Level>(),
    [hover, setHover] = useState<Pin>();
  const section = useRef<HTMLElement>(null),
    dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const watch = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setMounted(true);
          watch.disconnect();
        }
      },
      { rootMargin: '200px' },
    );
    watch.observe(section.current!);
    return () => watch.disconnect();
  }, []);
  useEffect(() => {
    setMenu(null);
    setHover(undefined);
    setOver(undefined);
    setMarkers(true);
    if (room) {
      if (!dialog.current?.open) dialog.current?.showModal();
      const prev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prev;
      };
    }
  }, [value]);
  useEffect(() => {
    if (!menu) return;
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenu(null);
    };
    const dismiss = (e: PointerEvent) => {
      if (!(e.target as Element).closest('.tour-menu')) setMenu(null);
    };
    window.addEventListener('keydown', escape);
    document.addEventListener('pointerdown', dismiss);
    return () => {
      window.removeEventListener('keydown', escape);
      document.removeEventListener('pointerdown', dismiss);
    };
  }, [menu]);
  const unitSpaces = new Set(plan?.units.flatMap((u) => u.drawing.spaces.map((s) => s.id)));
  const directRooms = plan?.spaces.filter((s) => !unitSpaces.has(s.id)) ?? [];
  const roomIndex = room ? directRooms.indexOf(room) : -1;
  const roomNo = room ? number(roomIndex) : '';
  function stepRoom(offset: number) {
    change({
      level,
      plan,
      room: directRooms[(roomIndex + offset + directRooms.length) % directRooms.length],
    });
  }
  const variant = variants.find((v) => v.id === plan?.variant);
  const plannable = variant?.rooms.find(
    (s) => s.id === room?.id && s.widthCm && s.heightCm && s.isPlannable !== false,
  );
  const pins: Pin[] = plan
    ? [
        ...plan.units.map(({ drawing, rect }, i) => ({
          id: drawing.id,
          name: drawingLabel(drawing),
          code: 'ABC'[i],
          rect,
        })),
        ...directRooms.map((s, i) => ({ id: s.id, name: s.name, rect: s.rect, code: number(i) })),
      ]
    : arrival
      ? facilities.map((f, i) => ({ id: f.id, name: f.title, code: number(i), level: f.level }))
      : [];
  function pick(pin: Pin) {
    if (arrival && pin.level) {
      change(visitSpace(pin.level, pin.id));
      return;
    }
    const unit = plan?.units.find((u) => u.drawing.id === pin.id);
    change(
      unit ? { level, plan: unit.drawing } : { level, plan, room: plan?.spaces.find((s) => s.id === pin.id) },
    );
  }
  const stage = {
    light,
    level,
    plan,
    pins: markers ? pins : [],
    hover: setHover,
    pick,
    active: hover?.id,
    highlighted: hover?.level ?? over,
    hoverLevel: setOver,
    chooseLevel: (id: Level) => change({ level: id, plan: plansFor(id)[0] }),
  };
  const time = Math.round((9 * 60 + light * 11 * 60) / 15) * 15;
  const hoveredLevel = over && byLevel(over);
  const currentImage = hover && preview(hover, plan);
  const close = () => change({ level, plan });
  return (
    <section id="simulator" ref={section} aria-label="Interactive residence" className="tour">
      <div className="tour-frame">
        <GraphicsBoundary>
          <Suspense fallback={<div className="tour-status">Preparing the 3D viewer</div>}>
            {(mounted || plan || arrival) && <Stage {...stage} />}
          </Suspense>
        </GraphicsBoundary>
        <div className="tour-top">
          <div className="tour-identity">
            <span className="eyebrow">PNR Homes</span>
            <b>The Lumina</b>
          </div>
          <div className="tour-tabs" aria-label="Tour views">
            <button aria-pressed={!plan && !arrival} onClick={() => change({ level })}>
              Tower
            </button>
            <button aria-pressed={!!plan} onClick={() => change({ level, plan: plan ?? choices[0] })}>
              Floor
            </button>
            <button aria-pressed={!!arrival} onClick={() => change({ level, arrival: true })}>
              Facilities
            </button>
          </div>
          <div className="tour-menu">
            <button
              className="tour-select"
              aria-expanded={menu === 'levels'}
              onClick={() => setMenu(menu === 'levels' ? null : 'levels')}
            >
              {plan ? spec.label : 'Choose a floor'} <ChevronDown size={16} />
            </button>
            {menu === 'levels' && (
              <div className="tour-dropdown" aria-label="Floors">
                {[...levels].reverse().map((l) => (
                  <button
                    key={l.id}
                    onPointerEnter={() => setOver(l.id)}
                    onPointerLeave={() => setOver(undefined)}
                    aria-pressed={l.id === level && !!plan}
                    onClick={() => stage.chooseLevel(l.id)}
                  >
                    <b>{l.shortCode}</b> {l.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
        {plan && (
          <div className="tour-plan-bar">
            <button title="Back to tower" aria-label="Back to tower" onClick={() => change({ level })}>
              <ChevronLeft size={19} />
            </button>
            {choices.length > 1 && (
              <label>
                <select
                  aria-label="Choose residence or full level"
                  value={plan.id}
                  onChange={(e) => change({ level, plan: choices.find((p) => p.id === e.target.value) })}
                >
                  {choices.map((d) => (
                    <option key={d.id} value={d.id}>
                      {drawingLabel(d)}
                    </option>
                  ))}
                </select>
                <ChevronDown size={15} />
              </label>
            )}
            <div className="tour-menu">
              <button
                aria-expanded={menu === 'rooms'}
                onClick={() => setMenu(menu === 'rooms' ? null : 'rooms')}
              >
                <List size={16} /> Rooms
              </button>
              {menu === 'rooms' && (
                <div className="tour-dropdown">
                  {pins.map((p) => (
                    <button
                      key={p.id}
                      onPointerEnter={() => setHover(p)}
                      onPointerLeave={() => setHover(undefined)}
                      onClick={() => pick(p)}
                    >
                      <b>{p.code}</b>
                      {p.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button
              title={markers ? 'Hide markers' : 'Show markers'}
              aria-label={markers ? 'Hide markers' : 'Show markers'}
              onClick={() => setMarkers(!markers)}
            >
              {markers ? <Eye size={17} /> : <EyeOff size={17} />}
            </button>
          </div>
        )}
        {hoveredLevel && !plan && !arrival && (
          <div className="tour-float">
            <img
              alt=""
              src={hoveredLevel.planPdfUrl.replace('/plans/', '/plans/renders/').replace('.pdf', '.png')}
            />
            <span>
              <strong>{hoveredLevel.label}</strong>
              {hoveredLevel.id === '01'
                ? 'A · B · C · Gym'
                : hoveredLevel.id === '12'
                  ? 'A · B · Indoor recreation'
                  : Number(hoveredLevel.id) >= 2
                    ? 'Type A · B · C'
                    : hoveredLevel.configurationsSummary}
            </span>
            <ArrowUpRight size={18} />
          </div>
        )}
        {hover && plan && (
          <div className="tour-float">
            {currentImage && !currentImage.includes('/aistudio/') && <img alt="" src={currentImage} />}
            <span>
              <strong>{hover.name}</strong>
              {plan.spaces.find((s) => s.id === hover.id)?.print || 'Explore in 3D'}
            </span>
            <ArrowUpRight size={18} />
          </div>
        )}
        {!plan && !arrival && <div className="tour-hint">Select a floor on the tower</div>}
        <a href="#facilities" aria-label="Continue to shared spaces" className="tour-continue">
          <ChevronDown size={17} />
        </a>
        {arrival ? (
          <div className="tour-card-row">
            {facilities.map((f, i) => (
              <button
                key={f.id}
                aria-pressed={hover?.id === f.id}
                onPointerEnter={() => setHover(pins[i])}
                onPointerLeave={() => setHover(undefined)}
                onFocus={() => setHover(pins[i])}
                onBlur={() => setHover(undefined)}
                onClick={() => pick(pins[i])}
              >
                <img src={art(i)} alt="" />
                <span>
                  {f.title}
                  <small>{byLevel(f.level).label}</small>
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="tour-base">
            <div className="tour-caption">
              <span>{plan ? spec.label + '  /  ' + drawingLabel(plan) : 'Exterior concept'}</span>
              <small>
                {plan
                  ? plan.note ||
                    (Number(level) >= 2 && Number(level) <= 11
                      ? 'Unit drawing only. Other layouts are in the selector.'
                      : 'Select a numbered space to look inside.')
                  : 'Drag to orbit · Scroll or pinch to zoom'}
              </small>
            </div>
            <label className="tour-light">
              <Sun size={16} />
              <input
                type="range"
                aria-label="Time of day"
                min="0"
                max="1"
                step=".01"
                value={light}
                onChange={(e) => setLight(Number(e.target.value))}
              />
              <Moon size={16} />
              <output>
                {Math.floor(time / 60) % 12 || 12}:{String(time % 60).padStart(2, '0')}{' '}
                {time >= 720 ? 'PM' : 'AM'}
              </output>
            </label>
            <div className="tour-links">
              {plan && (
                <a href={plan.pdf} target="_blank" rel="noreferrer">
                  <FileText size={15} /> PDF
                </a>
              )}
              {variant && plan?.id === variant.id ? (
                <button onClick={() => technical(variant.id)}>
                  Inspect plan <ArrowUpRight size={15} />
                </button>
              ) : (
                <button onClick={() => booking(value)}>
                  Plan a viewing <ArrowUpRight size={15} />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
      <p className="tour-key">
        Heights, finishes, furnishings, lighting and surroundings are illustrative. Measurements follow the
        selected drawing.{' '}
        {plan && Number(level) >= 2 && Number(level) <= 11
          ? 'Floors 2–11 have separate apartment drawings. A combined floor plan is unavailable.'
          : ''}
      </p>
      {room && plan && (
        <dialog
          ref={dialog}
          className="tour-room"
          aria-labelledby="tour-room-title"
          onCancel={(e) => {
            e.preventDefault();
            close();
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          <div className="tour-room-content">
            <button aria-label="Close room" className="tour-dismiss" onClick={close}>
              <X size={19} />
            </button>
            <div className="tour-room-view">
              <GraphicsBoundary>
                <Suspense fallback={<div className="tour-status">Preparing interior</div>}>
                  <Stage {...stage} pins={[]} room={room} />
                </Suspense>
              </GraphicsBoundary>
              {directRooms.length > 1 && (
                <div className="room-step">
                  <button type="button" aria-label="Previous room" onClick={() => stepRoom(-1)}>
                    <ChevronLeft size={17} />
                  </button>
                  <span>
                    {roomNo} / {number(directRooms.length - 1)}
                  </span>
                  <button type="button" aria-label="Next room" onClick={() => stepRoom(1)}>
                    <ChevronRight size={17} />
                  </button>
                </div>
              )}
            </div>
            <div className="tour-room-info">
              <div>
                <span className="eyebrow">
                  {spec.label} · {plan.title} · {roomNo}
                </span>
                <h3 id="tour-room-title" aria-live="polite">
                  {room.name}
                </h3>
                <div className="room-measure">
                  {room.print && <span>{room.print} · </span>}Illustrative interior · Drag to look around
                </div>
              </div>
              <div className="room-actions">
                <a href={plan.pdf} target="_blank" rel="noreferrer">
                  Drawing <FileText size={15} />
                </a>
                {plannable && variant && plan.id === variant.id && (
                  <button onClick={() => planner(variant.id, room.id)}>2D planner</button>
                )}
                <button className="pearl" onClick={() => booking(value, roomNo)}>
                  Plan a viewing <ArrowUpRight size={15} />
                </button>
              </div>
            </div>
          </div>
        </dialog>
      )}
    </section>
  );
}
