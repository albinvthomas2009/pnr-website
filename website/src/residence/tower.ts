import * as T from 'three';
import { mat, block, batch, solid } from './assets';
import { levels, type Level } from './plan';

function sign() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.beginPath();
  ctx.arc(128, 128, 127, 0, 2 * Math.PI);
  ctx.fillStyle = '#eee6d7';
  ctx.fill();
  ctx.fillStyle = '#c61522';
  ctx.fillRect(13, 85, 230, 84);
  ctx.font = 'bold 83px Arial';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.fillText('PNR', 128, 156);
  ctx.fillStyle = '#161310';
  ctx.font = 'bold 17px Arial';
  ctx.fillText('H O M E S', 128, 193);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshBasicMaterial({ map, alphaTest: 0.45 });
}

// Splayed leaflets on curved fronds, batched into the landscape draw call.
function palm(
  root: T.Group,
  x: number,
  y: number,
  z: number,
  size: number,
  bark: T.Material,
  green: T.Material,
) {
  const tree = new T.Group();
  tree.position.set(x, y, z);
  tree.scale.setScalar(size);
  root.add(tree);
  const trunk = new T.Mesh(new T.CylinderGeometry(0.082, 0.174, 4, 9), bark);
  trunk.position.y = 2;
  tree.add(trunk);
  const vertices: number[] = [];
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4,
      reach = 1.3 + 0.55 * Math.sin(i * 34.3),
      slope = 0.63 + Math.cos(i * 21.6) * 0.72;
    const sample = (t: number, edge: number) => {
      const span = edge * Math.sin(t * Math.PI) * 0.316;
      const along = t * reach + Math.abs(span) * 0.97;
      return [
        Math.cos(a) * along + Math.sin(a) * span,
        4 + Math.sin(t * Math.PI) * 0.678 + slope * t - 1.15 * t * t - Math.abs(span) * 0.712,
        Math.sin(a) * along - Math.cos(a) * span,
      ];
    };
    for (let j = 0; j < 13; j++)
      for (const edge of [-1, 1]) {
        const t = j / 13;
        vertices.push(
          ...sample(t, 0),
          ...sample(t + 0.067, 0),
          ...sample(t + 0.067, edge),
          ...sample(t, 0),
          ...sample(t + 0.067, edge),
          ...sample(t, edge),
        );
      }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  tree.add(new T.Mesh(geometry, green));
}
function drapery() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  const wash = ctx.createLinearGradient(0, 0, 0, c.height);
  wash.addColorStop(0, '#b99573');
  wash.addColorStop(0.16, '#fff8e0');
  wash.addColorStop(0.7, '#f7ebd4');
  wash.addColorStop(1, '#897773');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, 128, 192);
  for (let i = 0; i < 128; i++) {
    ctx.fillStyle = 'rgba(53,42,44,' + (1 + Math.cos(i * 0.35)) * 0.092 * (i < 42 || i > 95 ? 1 : 0.25) + ')';
    ctx.fillRect(i, 0, 1, 192);
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

// Exterior massing follows the project visualisations. Structural heights use
// the site's existing display scale only. No unit subdivision is implied.
export function buildTower() {
  const root = new T.Group(),
    targets: T.Mesh[] = [],
    storeys = new Map<Level, T.Group>();
  const limestone = mat('#d9c7ad'),
    clay = mat('#996b50'),
    ivory = mat('#e8dcc6'),
    shadow = mat('#4b3932'),
    frame = mat('#292524', 0.38, 0.38),
    stone = mat('#57534e'),
    dark = mat('#1f2c36', 0.39, 0.21),
    trees = mat('#344639'),
    plinth = mat('#34302e'),
    trim = mat('#a1855e', 0.63, 0.42),
    lit = solid('#ffdaa0'),
    panel = mat('#1b2637', 0.65, 0.2);
  const curtains = drapery();
  const windows = ['#ffdaa1', '#b87849', '#474651', '#8f6d59', '#f7ac62', '#665349'].map((c) => {
    const m = mat(c, 0.19, 0.32);
    m.emissive.set(c);
    m.emissiveMap = curtains;
    return m;
  });
  const glass = new T.MeshStandardMaterial({
    color: '#68818a',
    transparent: true,
    opacity: 0.51,
    metalness: 0.35,
    roughness: 0.2,
  });
  const mark = sign();
  const hitMaterial = new T.MeshBasicMaterial({ visible: false });
  const height = levels.at(-1)!.centerY + 1.2;
  const mid = height / 2;
  const y0 = -mid;
  const plaza = new T.Group();
  const leaves = mat('#42583d');
  leaves.side = T.DoubleSide;
  const bark = mat('#765749');
  for (const k of [-1, 1]) {
    palm(plaza, k * 6.79, y0 + 0.2, 9.37, 1.19, bark, leaves);
    palm(plaza, k * 8.96, y0 + 0.2, 9.73, 0.94, bark, leaves);
    for (let i = 0; i < 3; i++)
      palm(plaza, k * 11.11, y0 + 0.3, -7.4 + 6.25 * i, 0.88 + i * 0.157, bark, leaves);
  }
  // Road edge, second entrance and illuminated name panel from the exterior film.
  block(plaza, stone, 0, y0 - 0.025, 11.91, 27.8, 0.127, 1.15);
  block(plaza, frame, 0, y0 - 0.175, 13.75, 27.8, 0.175, 2.68);
  for (let i = -3; i <= 3; i++) block(plaza, limestone, i * 4.1, y0 - 0.071, 14.58, 2.52, 0.022, 0.086);
  for (const k of [-1, 1]) block(plaza, ivory, 7.2 + k * 2.51, y0 + 1.67, 11.23, 0.26, 3.35, 0.44);
  block(plaza, ivory, 7.2, y0 + 3.28, 11.23, 5.28, 0.255, 0.44);
  for (let i = 0; i < 13; i++) block(plaza, bark, 7.2, y0 + 0.224 + i * 0.132, 11.23, 4.76, 0.115, 0.083);
  for (let i = 0; i < 24; i++) block(plaza, trim, -2.34 + i * 0.202, y0 + 1.1, 10.04, 0.046, 2.1, 0.068);
  const plaque = document.createElement('canvas');
  plaque.width = 512;
  plaque.height = 140;
  const ctx = plaque.getContext('2d')!;
  ctx.fillStyle = '#352922';
  ctx.fillRect(0, 0, 512, 140);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffdfab';
  ctx.font = '29px Georgia';
  ctx.fillText('T H E', 256, 38);
  ctx.font = '82px Georgia';
  ctx.fillText('L U M I N A', 256, 112);
  const map = new T.CanvasTexture(plaque);
  map.colorSpace = T.SRGBColorSpace;
  block(plaza, new T.MeshBasicMaterial({ map }), -5.08, y0 + 0.979, 10.66, 4.489, 1.24, 0.269);
  block(plaza, lit, -5.08, y0 + 0.335, 10.66, 4.5, 0.032, 0.33);
  block(plaza, plinth, 0, y0 - 0.15, 0, 28, 0.3, 25);
  block(plaza, stone, 0, y0 + 0.03, 0, 24, 0.15, 22);
  for (const k of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      const z = -9 + i * 1.98;
      block(plaza, shadow, k * 11.23, y0 + 0.34, z, 1.3, 0.54, 1.91);
      const crown = new T.Mesh(new T.IcosahedronGeometry(0.824, 1), trees);
      crown.position.set(11.23 * k, y0 + 1.067, z);
      crown.scale.y = 0.74 + 0.37 * Math.sin(i * 51);
      plaza.add(crown);
    }
    for (let j = 0; j < 3; j++) {
      const x = k * (5.4 + j * 1.74);
      block(plaza, plinth, x, y0 + 0.5, 9, 1.68, 0.88, 1.02);
      block(plaza, lit, x, y0 + 0.92, 9, 1.61, 0.037, 1.054);
      for (let a = 0; a < 3; a++) {
        const shrub = new T.Mesh(new T.IcosahedronGeometry(0.55, 1), trees);
        shrub.position.set(x + (a - 1) * 0.49, y0 + 1.22, 9);
        plaza.add(shrub);
      }
    }
    block(plaza, ivory, k * 2.64, y0 + 2.8, 9.16, 0.4, 5.38, 1.75);
  }
  block(plaza, ivory, 0, y0 + 5.55, 9.16, 5.66, 0.41, 1.75);
  block(plaza, lit, 0, y0 + 5.337, 9.16, 5.13, 0.025, 1.75);
  root.add(batch(plaza));

  levels.forEach(({ id, heightM: h, centerY }, index) => {
    const shell = new T.Group();
    const base = centerY - h / 2 - mid;
    if (id !== 'terrace') block(shell, index < 2 ? plinth : shadow, 0, h / 2, 0, 17.92, h, 13.5);
    if (id === 'terrace') {
      block(shell, limestone, 0, 0.15, 0, 19, 0.3, 15);
      block(shell, ivory, -1, 1.25, -1.28, 7.55, 2.21, 4.2);
      block(shell, clay, -1, 2.39, -1.28, 7.75, 0.16, 4.36);
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 5; j++)
          block(shell, panel, -8.17 + i * 1.37, 0.98, -5.01 + j * 1.42, 1.316, 0.105, 1.376).rotation.x =
            0.072;
      for (const k of [-1, 1]) {
        block(shell, limestone, 0, 0.75, k * 7.425, 19, 1.12, 0.16);
        block(shell, limestone, k * 9.41, 0.75, 0, 0.18, 1.12, 15);
        block(shell, lit, 0, 1.32, k * 7.425, 19, 0.044, 0.125);
      }
    } else if (id === 'basement') {
      block(shell, stone, 0, 0.555, 0, 20.4, 0.91, 15.66);
      for (const k of [-1, 1]) block(shell, frame, 0, 0.57, k * 7.86, 19, 0.287, 0.12);
    } else {
      block(shell, limestone, 0, 0.08, 0, 19, 0.16, 15);
      for (let side = 0; side < 4; side++) {
        const a = new T.Group();
        a.rotation.y = (side * Math.PI) / 2;
        shell.add(a);
        const long = side % 2 === 0,
          depth = long ? 6.8 : 9,
          span = long ? 19 : 15;
        const wing = long ? 3.15 : 2.32;
        const bays = long ? 7 : 5;
        const step = (span - wing - 0.36) / bays;
        block(a, clay, -(span - wing) / 2, h / 2, depth + 0.312, wing, h, 0.96);
        block(a, shadow, -(span - wing) / 2, 0.09, depth + 0.8, wing, 0.043, 0.06);
        for (let j = 0; j < bays; j++) {
          const x = -span / 2 + wing + step * (j + 0.5);
          const balcony = j === bays - 1 || j === 2 || j === 3;
          const wall = j === 0 || j === bays - 1 ? clay : limestone;
          const thick = j === bays - 2 ? 0.51 : 0.27;
          const bottom = balcony ? 0.24 : 0.69;
          const top = h - 0.32,
            width = step - thick - 0.16;
          block(a, wall, x - step / 2 + thick / 2, h / 2, depth + 0.227, thick, h, 0.86);
          block(a, wall, x, h - 0.161, depth + 0.132, step, 0.329, 0.58);
          block(a, wall, x, bottom / 2, depth + 0.125, step, bottom, 0.59);
          block(
            a,
            frame,
            x + thick / 2,
            (bottom + top) / 2,
            depth + 0.046,
            width + 0.16,
            top - bottom,
            0.116,
          );
          const colour = windows[(index * 13 + j * 7 + side * 2 + j * index * 5) % windows.length];
          for (const k of [-1, 1]) {
            block(
              a,
              index < 2 ? dark : colour,
              x + thick / 2 + k * (width * 0.247),
              (top + bottom) / 2,
              depth + 0.113,
              width * 0.47,
              top - bottom - 0.085,
              0.045,
            );
          }
          if (balcony) {
            block(a, ivory, x + 0.077, 0.133, depth + 0.568, step - 0.08, 0.222, 1.054);
            block(a, glass, x + 0.055, 0.716, depth + 1.055, step - 0.137, 0.91, 0.046);
            block(a, frame, x + 0.055, 1.192, depth + 1.066, step - 0.127, 0.062, 0.064);
            block(a, frame, x + 0.055, 0.716, depth + 1.055, 0.029, 0.91, 0.053);
            block(a, lit, x + 0.077, h - 0.317, depth + 0.304, step * 0.43, 0.028, 0.117);
          } else block(a, trim, x + thick / 2, bottom, depth + 0.428, step - thick, 0.063, 0.17);
          if (j === bays - 2)
            for (let n = 0; n < 11; n++)
              block(a, frame, x - step / 2 + thick / 2, 0.36 + n * 0.182, depth + 0.678, 0.37, 0.045, 0.067);
        }
        block(a, clay, span / 2 - 0.18, h / 2, depth + 0.35, 0.36, h, 1.02);
        if (long && id === '04') {
          const logo = new T.Mesh(new T.PlaneGeometry(2.63, 2.63), mark);
          logo.position.set(-(span - wing) / 2, 1.321, depth + 0.824);
          a.add(logo);
        }
      }
    }
    const level = batch(shell);
    level.position.y = base;
    level.userData.base = base;
    const hit = new T.Mesh(new T.BoxGeometry(20.1, h, 15.8), hitMaterial);
    hit.position.y = h / 2;
    hit.userData.id = id;
    level.add(hit);
    targets.push(hit);
    storeys.set(id, level);
    root.add(level);
  });
  const focus = new T.Group();
  const glow = new T.MeshBasicMaterial({
    color: '#ffb458',
    transparent: true,
    opacity: 0.37,
    depthWrite: false,
  });
  block(focus, glow, 0, 0.5, 0, 20.5, 1, 16.06);
  for (const k of [0, 1]) block(focus, solid('#ffde9e'), 0, k, 0, 20.55, 0.027, 16.1);
  focus.visible = false;
  root.add(focus);
  return {
    model: root,
    targets,
    storeys,
    height,
    select(id?: Level) {
      const level = levels.find((l) => l.id === id);
      focus.visible = !!level;
      if (level) {
        focus.scale.y = level.heightM;
        focus.position.y = level.centerY - mid - level.heightM / 2;
      }
    },
    light(t: number) {
      windows.forEach((m) => {
        m.emissiveIntensity = 0.12 + t * 0.99;
      });
    },
  };
}
