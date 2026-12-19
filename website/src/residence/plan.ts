import { APARTMENT_VARIANTS } from '../data/luminaProject';
import { LUMINA_BUILDING_LEVELS, type BuildingLevelId } from '../data/luminaBuildingFloors';

export type Level = BuildingLevelId;
export type Point = [number, number];
export type Rect = [number, number, number, number];
type Opening = [number, number, 'window' | 'door' | 'slide' | 'gap'];
export type Segment = { line: Rect; kind: Opening[2] | 'wall' | 'rail' | 'edge' | 'mesh' };
export type Furnishing =
  | 'living'
  | 'dining'
  | 'bed'
  | 'kitchen'
  | 'wash'
  | 'bath'
  | 'dress'
  | 'deck'
  | 'hall'
  | 'lobby'
  | 'gym'
  | 'chess'
  | 'rec'
  | 'lift'
  | 'stair'
  | 'park'
  | 'ev'
  | 'service'
  | 'solar'
  | 'bins'
  | 'empty';
export interface Space {
  id: string;
  name: string;
  print: string;
  rect: Rect;
  style: Furnishing;
  /** Headboard / cabinetry wall. 0 top, 1 right, 2 bottom, 3 left in drawing coordinates. */
  side: number;
  variant?: string;
}
export interface Drawing {
  id: string;
  title: string;
  pdf: string;
  note: string;
  variant?: string;
  areas: Point[][];
  segments: Segment[];
  spaces: Space[];
  bays: Rect[];
  twoWheelers: [number, number, number][];
  /** Sections on a full plate open separately at their original sheet scale. */
  units: { drawing: Drawing; rect: Rect }[];
}
export const variants = APARTMENT_VARIANTS;
export const levels = LUMINA_BUILDING_LEVELS;
export const byLevel = (id: Level) => levels.find((l) => l.id === id)!;
export const variantFloors = (id: string) => {
  const ix = variants.findIndex((v) => v.id === id);
  const [from, to] = [
    [4, 12],
    [1, 12],
    [1, 1],
    [1, 1],
    [2, 11],
    [2, 3],
  ][ix] ?? [1, 0];
  return levels.filter((l) => Number(l.id) >= from && Number(l.id) <= to).map((l) => l.id);
};

// Coordinates trace the visible PDF page with its long edge normalised to 680 units.
// Convert at the drawing boundary, never infer a printed dimension from geometry.
export class Sheet {
  data: Drawing;
  constructor(
    id: string,
    title: string,
    pdf: string,
    public scale: number,
    note = '',
    variant?: string,
  ) {
    this.data = {
      id,
      title,
      pdf,
      note,
      variant,
      areas: [],
      segments: [],
      spaces: [],
      bays: [],
      twoWheelers: [],
      units: [],
    };
  }
  metres = (n: number) => n / this.scale;
  rect = (r: Rect) => r.map(this.metres) as Rect;
  slab(...coords: number[]) {
    const loop: Point[] = [];
    for (let i = 0; i < coords.length; i += 2)
      loop.push([this.metres(coords[i]), this.metres(coords[i + 1])]);
    this.data.areas.push(loop);
  }
  line(kind: Segment['kind'], ...line: Rect) {
    this.data.segments.push({ kind, line: this.rect(line) });
  }
  wall(horizontal: boolean, at: number, start: number, end: number, gaps: Opening[]) {
    const draw = (kind: Segment['kind'], a: number, b: number) => {
      if (b > a) this.line(kind, ...((horizontal ? [a, at, b, at] : [at, a, at, b]) as Rect));
    };
    let last = start;
    for (const [a, b, k] of gaps) {
      if (a < last || b > end || a >= b) throw Error('Invalid opening in ' + this.data.id);
      draw('wall', last, a);
      draw(k, a, b);
      last = b;
    }
    draw('wall', last, end);
  }
  h(z: number, x: number, end: number, ...gaps: Opening[]) {
    this.wall(true, z, x, end, gaps);
  }
  v(x: number, z: number, end: number, ...gaps: Opening[]) {
    this.wall(false, x, z, end, gaps);
  }
  box(x: number, z: number, r: number, b: number, kind: Segment['kind'] = 'wall') {
    this.line(kind, x, z, r, z);
    this.line(kind, r, z, r, b);
    this.line(kind, r, b, x, b);
    this.line(kind, x, b, x, z);
  }
  room(id: string, rect: Rect, style: Furnishing, side = 0, name?: string, printed?: string) {
    const v = variants.find((v) => v.id === this.data.variant);
    const source = v?.rooms.find((r) => r.id === id);
    if (!source && !name) throw Error('Missing room on ' + this.data.id + ': ' + id);
    this.data.spaces.push({
      id,
      rect: this.rect(rect),
      style,
      side,
      variant: v?.id,
      name: name ?? source!.name,
      print: printed ?? (source?.widthCm ? source.dimensionsCm + ' cm' : (source?.dimensionsCm ?? '')),
    });
  }
  twoWheeler(x: number, z: number, angle = 0) {
    this.data.twoWheelers.push([this.metres(x), this.metres(z), angle]);
  }
  bay(...rect: Rect) {
    this.data.bays.push(this.rect(rect));
  }
  /** Register an independently traced subplan to two full-sheet control points. */
  attach(drawing: Drawing, bounds: Rect) {
    const [x, y, r, b] = this.rect(bounds),
      [l, t, u, v] = extent(drawing);
    const transform = ([a, c]: Point): Point => [
      x + ((a - l) * (r - x)) / (u - l),
      y + ((c - t) * (b - y)) / (v - t),
    ];
    const rect = ([x, y, a, b]: Rect): Rect => [...transform([x, y]), ...transform([a, b])];
    this.data.areas.push(...drawing.areas.map((area) => area.map(transform)));
    this.data.segments.push(...drawing.segments.map((s) => ({ ...s, line: rect(s.line) })));
    this.data.spaces.push(...drawing.spaces.map((s) => ({ ...s, rect: rect(s.rect) })));
    this.data.units.push({ drawing, rect: [x, y, r, b] });
  }
}
export function extent(p: Drawing): Rect {
  const pts = p.areas.flat(),
    xs = pts.map((v) => v[0]),
    zs = pts.map((v) => v[1]);
  return [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)];
}
export function centre([x, z, r, b]: Rect): Point {
  return [(r + x) / 2, (b + z) / 2];
}
export const door = (a: number, b: number): Opening => [a, b, 'door'];
export const win = (a: number, b: number): Opening => [a, b, 'window'];
export const slide = (a: number, b: number): Opening => [a, b, 'slide'];
export const gap = (a: number, b: number): Opening => [a, b, 'gap'];
