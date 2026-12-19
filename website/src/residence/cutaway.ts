import * as T from 'three';
import { batch, block, mat, place, solid, type Objects, type Palette } from './assets';
import { centre, extent, type Drawing, type Space } from './plan';

// The camera and the overhead drawing use the same wall centre lines, opening
// spans, room bounds and model pivots. Only the section cut and ceiling change.
export function buildCutaway(p: Drawing, lib: Objects, m: Palette, room?: Space) {
  const root = new T.Group(),
    [l, t, r, b] = extent(p),
    [cx, cz] = centre([l, t, r, b]);
  const roof = p.id === 'terrace',
    full = !!room,
    wallH = full ? 2.82 : 1.18;
  const timber = m.walnutFurniture,
    brass = m.brassHardware,
    black = m.aluminumFrame;
  const lamp = solid('#fff0c6'),
    stone = m.floorLivingDiningMarble,
    edge = mat('#43372f');
  const ground = p.id === 'ground' || p.id === 'basement';
  const outside = roof || ground;
  const areaMaterial = roof ? m.floorKitchenTile : outside ? mat('#a99e90') : stone;
  const shadow = new T.MeshBasicMaterial({
    color: '#2a1308',
    transparent: true,
    opacity: 0.37,
    depthWrite: false,
  });
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d')!,
    fade = ctx.createRadialGradient(64, 64, 12, 64, 64, 64);
  fade.addColorStop(0, 'white');
  fade.addColorStop(0.65, 'rgba(255,255,255,.69)');
  fade.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 128, 128);
  shadow.map = new T.CanvasTexture(canvas);
  function contact(parent: T.Group, x: number, z: number, w: number, d: number) {
    const mesh = new T.Mesh(new T.PlaneGeometry(w, d), shadow);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.023, z);
    parent.add(mesh);
  }
  for (const loop of p.areas) {
    const path = new T.Shape(loop.map(([x, z]) => new T.Vector2(x, -z)));
    const base = new T.ExtrudeGeometry(path, { depth: 0.17, bevelEnabled: false });
    base.rotateX(-Math.PI / 2);
    base.translate(0, -0.174, 0);
    root.add(new T.Mesh(base, areaMaterial));
  }
  if (full && !roof && p.id !== 'ground') {
    for (const loop of p.areas) {
      const path = new T.Shape(loop.map(([x, z]) => new T.Vector2(x, -z)));
      const ceiling = new T.ExtrudeGeometry(path, { depth: 0.07, bevelEnabled: false });
      ceiling.rotateX(-Math.PI / 2);
      ceiling.translate(0, wallH + 0.013, 0);
      root.add(new T.Mesh(ceiling, m.ceilingPlaster));
    }
  }
  for (const {
    kind,
    line: [x, z, u, v],
  } of p.segments) {
    const d = Math.hypot(u - x, v - z),
      part = new T.Group();
    part.position.set((x + u) / 2, 0, (z + v) / 2);
    part.rotation.y = -Math.atan2(v - z, u - x);
    root.add(part);
    function run(material: T.Material, y: number, h: number, depth: number, width = d, at = 0) {
      block(part, material, at, y + h / 2, 0, width, h, depth);
    }
    if (kind === 'wall') {
      run(m.wallInteriorPlaster, 0, wallH, 0.12, d + 0.018);
      run(timber, 0.012, 0.095, 0.138);
      if (!full) run(edge, wallH, 0.024, 0.132, d + 0.016);
      else {
        run(timber, wallH - 0.115, 0.078, 0.15);
        run(lamp, wallH - 0.042, 0.014, 0.16);
      }
    } else if (kind === 'window' || kind === 'slide') {
      const sill = kind === 'slide' ? 0.045 : 0.82,
        top = full ? 2.36 : wallH;
      run(m.wallExteriorPlaster, 0, sill, 0.12);
      run(black, sill, 0.042, 0.148);
      run(m.windowGlass, sill, top - sill, 0.038);
      if (full) {
        run(m.wallInteriorPlaster, top, wallH - top, 0.12);
        run(black, top - 0.046, 0.046, 0.14);
      }
      const count = Math.max(2, Math.ceil(d / 0.82));
      for (let i = 0; i <= count; i++) run(black, sill, top - sill, 0.085, 0.037, d * (i / count - 0.5));
    } else if (kind === 'rail' || kind === 'edge' || kind === 'mesh') {
      const h = kind === 'mesh' ? 1.5 : kind === 'rail' ? 0.3 : 0.98;
      run(m.parapetCoping, 0, h, 0.1);
      run(black, Math.max(1.05, h), 0.04, 0.12);
      if (kind === 'rail') {
        run(m.windowGlass, 0.3, 0.75, 0.04);
        for (let a = 0.02; a < d; a += 1.1) run(black, 0.3, 0.76, 0.04, 0.03, a - d / 2);
      }
      if (kind === 'mesh' && full) {
        for (let a = 0; a < d; a += 0.11) run(black, h, 1, 0.008, 0.007, a - d / 2);
        for (let i = 0; i < 10; i++) run(black, h + i * 0.11, 0.007, 0.008);
      }
    } else if (kind === 'door') {
      const h = full ? 2.16 : wallH;
      for (const k of [-1, 1]) run(timber, 0, h, 0.135, 0.056, k * (d / 2 - 0.02));
      if (full) {
        run(m.wallInteriorPlaster, h, wallH - h, 0.12);
        run(timber, h - 0.065, 0.075, 0.154);
        run(m.doorLeafTeak, 0.02, h - 0.08, 0.053, d - 0.06);
        run(m.doorPanelRecess, 0.23, 1.65, 0.061, d - 0.24);
        run(brass, 0.96, 0.048, 0.186, 0.12, d * 0.3);
      } else run(m.doorLeafTeak, 0, 0.018, 0.14);
    }
  }
  for (const [index, [x, z, u, v]] of p.bays.entries()) {
    for (const a of [z, v]) block(root, m.ceramicWhite, (u + x) / 2, 0.011, a, u - x, 0.01, 0.056);
    for (const a of [x, u]) block(root, m.ceramicWhite, a, 0.011, (v + z) / 2, 0.056, 0.01, v - z);
    if (index % 3 === 0) {
      place(lib, 'car', root, (x + u) / 2, (z + v) / 2, u - x > v - z ? Math.PI / 2 : 0);
      contact(root, (x + u) / 2, (z + v) / 2, (u - x) * 1.3, (v - z) * 1.3);
    }
  }
  for (const [x, z, angle] of p.twoWheelers) {
    const g = new T.Group();
    root.add(g);
    g.position.set(x, 0.009, z);
    g.rotation.y = -angle;
    const paint = m.fabricTerracotta;
    for (const k of [-1, 1]) {
      block(g, paint, 0, 0, k * 0.708, 2, 0.014, 0.039);
      block(g, paint, k * 0.98, 0, 0, 0.039, 0.014, 1.44);
    }
    block(g, paint, 0, 0, 0, 2.4, 0.014, 0.035).rotation.y = 0.615;
  }
  for (const s of p.spaces) {
    const [x, z, u, v] = s.rect,
      [mx, mz] = centre(s.rect),
      w = u - x,
      d = v - z;
    const g = new T.Group();
    g.position.set(mx, 0, mz);
    g.rotation.y = (-s.side * Math.PI) / 2;
    root.add(g);
    const [W, D] = s.side % 2 ? [d, w] : [w, d],
      rear = -D / 2,
      left = -W / 2;

    const f = s.style;
    const surface =
      f === 'bed' || f === 'dress'
        ? m.floorBedroomOak
        : f === 'deck'
          ? m.floorBalconyDeck
          : f === 'bath'
            ? m.floorBathTile
            : f === 'kitchen' || f === 'wash'
              ? m.floorKitchenTile
              : f === 'gym'
                ? m.floorDressingOak
                : undefined;
    if (surface) block(g, surface, 0, 0.004, 0, W - 0.018, 0.018, D - 0.018);
    if (
      full &&
      f !== 'deck' &&
      !roof &&
      (!ground || p.id === 'basement' || ['bath', 'rec', 'lobby', 'service', 'hall'].includes(f))
    ) {
      block(g, m.ceilingPlaster, 0, wallH + 0.048, 0, W + 0.1, 0.084, D + 0.1);
      for (const k of [-1, 1]) block(g, lamp, 0, wallH - 0.004, k * D * 0.4, W * 0.79, 0.02, 0.023);
    }
    const item = (id: string, x: number, z: number, yaw = 0, sz = 1) => place(lib, id, g, x, z, yaw, sz);
    const furniture = (
      a: T.Material,
      x: number,
      y: number,
      z: number,
      width: number,
      height: number,
      depth: number,
    ) => block(g, a, x, y, z, width, height, depth);
    const rug = (width: number, depth: number) => {
      furniture(m.rugWovenWarm, 0, 0.018, 0, width, 0.008, depth);
      for (const k of [-1, 1])
        furniture(m.fabricTerracotta, 0, 0.022, k * (depth / 2 - 0.077), width - 0.06, 0.002, 0.025);
    };
    switch (f) {
      case 'bed': {
        const fit = Math.min(1, W / 2.94, D / 2.66);
        const shift =
          s.id === 'a-bed2' || s.id === 'low-bed2'
            ? 0.39
            : s.id === 'a-bed1' || s.id === 'low-bed1'
              ? -0.48
              : s.id.endsWith('bed3')
                ? -0.22
                : 0;
        rug(W * 0.74, D * 0.82);
        item('bed', shift, rear + 1.18 * fit, 0, fit);
        contact(g, shift, rear + 1.34, 2.9, 3.6);
        if (full && !s.id.endsWith('bed1') && s.side === 0) {
          for (let i = -1; i <= 1; i++) {
            furniture(timber, shift + i * 0.46, 1.966, rear + 0.041, 0.402, 0.586, 0.045);
            furniture(
              i === 0 ? m.artCanvasSage : m.artCanvasWarm,
              shift + i * 0.46,
              1.966,
              rear + 0.074,
              0.36,
              0.54,
              0.027,
            );
          }
          furniture(lamp, shift, 1.462, rear + 0.105, 1.9, 0.019, 0.049);
        }
        break;
      }
      case 'living': {
        const fit = Math.min(1, W / 2.45, D / 2.83);
        rug(W * 0.66, D * 0.69);
        const openPassage = s.id === 'b-living' || s.id === 'c1-hall' || s.id === 'c2-living';
        const axis = s.id === 'b-living' ? 0.85 : openPassage ? -0.34 : 0;
        item('sofa', axis, rear + 0.54 * fit, 0, fit);
        item('coffee-table', axis, -0.04, 0, 0.68 * fit);
        contact(g, 0, rear + 0.66, 2.92, 1.8);
        contact(g, 0, 0, 1.56, 1.49);
        if (W > 3.1 && !openPassage) item('armchair', left + 0.54, D * 0.14, 1.97, 0.84);
        if (!openPassage) {
          furniture(timber, 0, 0.296, D / 2 - 0.21, Math.min(W * 0.65, 1.94), 0.35, 0.37);
          furniture(m.tvScreenDark, 0, 1.06, D / 2 - 0.09, Math.min(W * 0.54, 1.46), 0.78, 0.055);
          item('plant', W / 2 - 0.38, rear + 0.43, 0, 0.78);
        }
        if (s.id === 'c2-living') {
          item('table', 0.61, 1.755, Math.PI / 2, 0.66);
          for (const k of [-1, 1]) item('chair', 0.61 + k * 0.58, 1.755, (-k * Math.PI) / 2, 0.8);
        }
        if (full && !openPassage) {
          furniture(m.artFrameDark, 0, 1.66, rear + 0.076, 1.47, 0.813, 0.048);
          furniture(m.artCanvasWarm, 0, 1.66, rear + 0.107, 1.415, 0.757, 0.029);
          furniture(m.artCanvasSage, 0.33, 1.62, rear + 0.124, 0.51, 0.64, 0.012);
        }
        break;
      }
      case 'dining': {
        const fit = Math.min(1, W / 2.92, D / 2.47);
        const pos = s.id.includes('a-dining') || s.id === 'low-dining' ? -0.38 : 0;
        item('table', pos, 0, 0, fit);
        contact(g, pos, 0, 3.11, 2.69);
        for (const sign of [-1, 1])
          for (const x of [-0.57, 0, 0.57])
            item('chair', pos + x * fit, sign * 0.723 * fit, sign < 0 ? 0 : Math.PI, fit);
        if (full)
          for (const x of [-0.41, 0, 0.41]) {
            furniture(brass, pos + x, 2.46, 0, 0.018, 0.72, 0.018);
            const shade = new T.Mesh(new T.SphereGeometry(0.105, 16, 10), lamp);
            shade.position.set(pos + x, 2.092, 0);
            g.add(shade);
          }
        break;
      }
      case 'kitchen': {
        const width = Math.min(3.55, W - 0.16),
          n = Math.ceil(width / 0.57);
        furniture(timber, 0, 0.398, rear + 0.33, width, 0.79, 0.56);
        furniture(m.calacattaMarble, 0, 0.872, rear + 0.34, width + 0.025, 0.084, 0.626);
        for (let j = 0; j < n; j++) {
          const a = ((j - (n - 1) / 2) * width) / n;
          furniture(m.kitchenCabinetOlive, a, 0.442, rear + 0.621, width / n - 0.018, 0.754, 0.035);
          furniture(brass, a, 0.718, rear + 0.652, 0.132, 0.021, 0.033);
          if (full && !['c3-kitchen', 'c4-kitchen'].includes(s.id)) {
            furniture(m.oakFurniture, a, 1.992, rear + 0.218, width / n - 0.013, 0.84, 0.36);
            furniture(lamp, a, 1.564, rear + 0.37, width / n - 0.015, 0.017, 0.02);
          }
        }
        furniture(m.darkGraniteCounter, -width * 0.235, 0.921, rear + 0.34, 0.566, 0.024, 0.458);
        for (const k of [-1, 1])
          for (const j of [-1, 1]) {
            const ring = new T.Mesh(new T.TorusGeometry(0.064, 0.006, 5, 18), m.applianceSteel);
            ring.rotation.x = Math.PI / 2;
            ring.position.set(-width * 0.235 + k * 0.125, 0.94, rear + 0.34 + j * 0.104);
            g.add(ring);
          }
        furniture(m.applianceSteel, width * 0.265, 0.92, rear + 0.332, 0.49, 0.045, 0.365);
        furniture(m.chromeMetal, width * 0.265, 1.055, rear + 0.173, 0.032, 0.27, 0.032);
        if (D > 2.42) furniture(m.applianceSteel, W / 2 - 0.37, 1.01, rear + 1.073, 0.635, 1.981, 0.661);
        break;
      }
      case 'bath':
        item('wc', -W * 0.212, rear + 0.378, 0, 0.91);
        if (W > 1.35) item('basin', W * 0.223, rear + 0.33, 0, Math.min(1, W / 1.9));
        if (D > 1.98) {
          furniture(m.showerGlass, 0, 1.015, D * 0.18, W * 0.68, 1.996, 0.018);
          furniture(m.chromeMetal, 0, 1.62, D / 2 - 0.107, 0.026, 0.94, 0.026);
          furniture(m.chromeMetal, 0, 2.09, D / 2 - 0.25, 0.21, 0.024, 0.277);
        }
        break;
      case 'wash':
        item('washer', left + 0.42, rear + 0.397);
        if (W > 1.3) furniture(m.utilityCabinetTaupe, 0.34, 0.44, rear + 0.35, W - 0.9, 0.87, 0.573);
        break;
      case 'dress':
        for (let i = 0; i < 3; i++) {
          furniture(
            timber,
            ((i - 1) * (W - 0.12)) / 3,
            1.12,
            rear + 0.269,
            (W - 0.12) / 3 - 0.012,
            2.216,
            0.436,
          );
          furniture(brass, ((i - 1) * (W - 0.12)) / 3 + 0.075, 1.083, rear + 0.486, 0.018, 0.29, 0.034);
        }
        break;
      case 'gym':
        for (let i = 0; i < 3; i++) item('bike', left + 1, rear + 0.76 + i * 1.19, 0, 0.96);
        for (let i = 0; i < 2; i++) {
          const x = W / 2 - 1 - i * 1.32;
          furniture(black, x, 0.158, 0.78, 0.748, 0.223, 1.804);
          furniture(m.applianceSteel, x, 0.811, 0.025, 0.055, 1.21, 0.085);
          furniture(m.tvScreenDark, x, 1.389, 0.025, 0.54, 0.37, 0.105);
        }
        break;
      case 'chess': {
        // Two chess tables and the table-tennis position above them on the level 12 sheet.
        const tx = -W * 0.109,
          tz = -D * 0.365;
        const top = mat('#315047');
        for (const k of [-1, 1]) {
          furniture(top, tx + 0.698 * k, 0.745, tz, 1.373, 0.056, 1.53);
          for (const j of [-1, 1])
            furniture(black, tx + 0.92 * k, 0.372, tz + 0.595 * j, 0.053, 0.724, 0.053);
          furniture(m.ceramicWhite, tx, 0.777, tz + 0.75 * k, 2.76, 0.006, 0.017);
          furniture(m.ceramicWhite, tx + 1.37 * k, 0.777, tz, 0.017, 0.006, 1.52);
          const paddle = new T.Mesh(
            new T.CylinderGeometry(0.089, 0.089, 0.022, 24),
            k === 1 ? m.fabricTerracotta : black,
          );
          paddle.position.set(tx + 0.995 * k, 0.79, tz - 0.285 * k);
          g.add(paddle);
          furniture(timber, tx + 1.117 * k, 0.784, tz - 0.285 * k, 0.133, 0.019, 0.043);
        }
        furniture(m.ceramicWhite, tx, 0.777, tz, 2.77, 0.004, 0.014);
        furniture(black, tx, 0.855, tz, 0.014, 0.154, 1.77);
        furniture(m.ceramicWhite, tx, 0.935, tz, 0.019, 0.015, 1.77);
        for (const x of [-W * 0.334, -W * 0.07]) {
          furniture(timber, x, 0.38, -D * 0.219, 0.37, 0.72, 0.37);
          furniture(timber, x, 0.757, -D * 0.219, 1.03, 0.08, 1.03);
          for (let i = 0; i < 8; i++)
            for (let j = 0; j < 8; j++)
              furniture(
                (i + j) % 2 ? black : m.ceramicWhite,
                x + (i - 3.5) * 0.102,
                0.803,
                -D * 0.219 + (j - 3.5) * 0.102,
                0.102,
                0.012,
                0.102,
              );
          for (const k of [-1, 1]) item('chair', x, -D * 0.219 + k * 0.811, k === 1 ? Math.PI : 0);
        }
        for (const k of [-1, 1])
          for (let i = 0; i < 6; i++)
            for (let j = 0; j < 5; j++)
              item('chair', k * (0.6 + j * 0.513), 0.456 + i * 0.841, Math.PI, 0.92);
        break;
      }
      case 'rec':
      case 'lobby':
      case 'hall':
        if (W > 1.7 && D > 1.6) {
          item('armchair', 0, rear + 0.51, 0, 0.87);
          item('coffee-table', 0, rear + 1.43, 0, 0.56);
          contact(g, 0, rear + 0.83, 1.77, 2.18);
        }
        item('plant', left + 0.323, rear + 0.36, 0, 0.64);
        break;
      case 'deck':
        if (roof) {
          for (let i = 0; i < 7; i++) item('plant', left + 0.61, rear + 0.74 + 1.42 * i, 0, 1.22);
          for (let i = 0; i < 5; i++) item('plant', left + 2 + i * 0.82, D / 2 - 0.32, 0, 0.82);
          for (let j = 0; j < 10; j++)
            for (let k = 0; k < 4; k++)
              furniture(
                m.rugWovenWarm,
                left + 1.96 + k * 0.995,
                0.019,
                rear + 1.39 + j * 0.971,
                0.88,
                0.014,
                0.89,
              );
          for (const k of [-1, 1]) {
            furniture(timber, 0, 0.248, k * (D * 0.5 - 0.795), W * 0.77, 0.11, 0.453);
            for (const x of [-1, 1])
              furniture(black, x * W * 0.31, 0.13, k * (D * 0.5 - 0.795), 0.062, 0.247, 0.405);
          }
        } else item('plant', left + 0.289, rear + 0.315, 0, 0.59);
        break;
      case 'lift':
        for (const k of [-1, 1])
          furniture(m.applianceSteel, k * W * 0.235, 1.08, rear + 0.11, W * 0.461, 2.14, 0.055);
        furniture(m.applianceSteel, 0, 1, D / 2 - 0.08, W * 0.9, 0.04, 0.07);
        furniture(black, W * 0.465, 1.28, -D * 0.22, 0.06, 0.55, 0.174);
        break;
      case 'stair':
        for (let i = 0; i < 9; i++)
          for (const k of [-1, 1])
            furniture(
              m.parapetCoping,
              left + ((i + 0.5) * W) / 9,
              0.078 * (k < 0 ? i + 1 : 9 - i),
              k * D * 0.242,
              W / 9 - 0.006,
              0.15 * (k < 0 ? i + 1 : 9 - i),
              D * 0.473,
            );
        break;
      case 'bins':
        for (const k of [-1, 1]) furniture(m.kitchenCabinetOlive, k * 0.714, 0.432, 0, 0.67, 0.87, 0.74);
        break;
      case 'service':
        if (s.id === 'dg') {
          furniture(m.applianceSteel, 0, 0.55, 0, W * 0.89, 1.1, D * 0.82);
          break;
        }
        if (s.id === 'pump' || s.id === 'electric' || s.id === 'fire-control') {
          for (let i = 0; i < 3; i++) {
            furniture(m.applianceSteel, (i - 1) * W * 0.265, 0.78, rear + 0.39, W * 0.224, 1.53, 0.62);
            furniture(black, (i - 1) * W * 0.265, 1.125, rear + 0.709, W * 0.137, 0.22, 0.035);
          }
        }
        break;
      case 'solar':
        for (let i = 0; i < 4; i++)
          furniture(
            m.tvScreenDark,
            0,
            0.4 + i * 0.095,
            rear + 0.6 + i * 0.685,
            W * 0.9,
            0.14,
            0.659,
          ).rotation.x = -0.15;
        break;
      case 'ev': {
        furniture(m.applianceWhite, 0, 0.79, rear + 0.218, 0.46, 1.54, 0.28);
        furniture(black, 0, 1.06, rear + 0.376, 0.29, 0.32, 0.042);
        const cable = new T.Mesh(new T.TorusGeometry(0.218, 0.018, 6, 20), black);
        cable.position.set(0.206, 0.62, rear + 0.417);
        g.add(cable);
        break;
      }
    }
  }
  const model = batch(root);
  model.position.set(-cx, 0, -cz);
  return { model, cx, cz, width: r - l, depth: b - t };
}

export function localEye({ rect, style, side }: Space, cx: number, cz: number) {
  const [x, z, u, v] = rect,
    [mx, mz] = centre(rect),
    depth = side % 2 ? u - x : v - z;
  const yaw = (-side * Math.PI) / 2;
  const away = [
    'bed',
    'living',
    'dining',
    'bath',
    'kitchen',
    'chess',
    'lobby',
    'gym',
    'rec',
    'hall',
    'wash',
    'dress',
  ].includes(style);
  const dist = away
    ? Math.max(0.12, depth * 0.5 - 0.36)
    : ['ev', 'solar', 'bins', 'service', 'stair', 'lift'].includes(style)
      ? Math.max(0.05, depth * 0.5 - 0.19)
      : 0;
  const eye = new T.Vector3(mx - cx + Math.sin(yaw) * dist, 1.54, mz - cz + Math.cos(yaw) * dist);
  return {
    eye,
    yaw,
    pitch: style === 'bed' || style === 'bath' || style === 'bins' || style === 'stair' ? -0.37 : -0.185,
  };
}
