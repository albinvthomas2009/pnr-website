import { Sheet, byLevel, door, win, gap, type Drawing, type Level, type Rect } from './plan';
import { A, A13, B, C527, C575, C710, C840, firstUnits, lastUnits } from './apartments';

function floor(id: Level, scale: number, note = '') {
  const l = byLevel(id);
  return new Sheet(id, 'Full level', l.planPdfUrl, scale, note);
}
function circulation(p: Sheet, left: Rect, right: Rect, stair: Rect, stair2: Rect) {
  for (const [id, r, title, dim] of [
    ['lift', left, 'Passenger lift', '200 × 190 cm'],
    ['firelift', right, 'Fire lift', '270 × 190 cm'],
  ] as const) {
    const [x, z, u, v] = r;
    p.h(z, x, u);
    p.h(v, x, u);
    const open = id === 'lift' ? u : x;
    p.v(id === 'lift' ? x : u, z, v);
    p.v(open, z, v, door(z + (v - z) * 0.25, z + (v - z) * 0.75));
    p.room(id, r, 'lift', id === 'lift' ? 3 : 1, title, ['ground', 'terrace'].includes(p.data.id) ? '' : dim);
  }
  p.room('stairs', stair, 'stair', 0, 'Main stair', p.data.id === '01' ? '' : '120 cm wide');
  p.room('second-stair', stair2, 'stair', 2, 'Second stair', p.data.id === '01' ? '' : '120 cm wide');
}
function residential(first: boolean) {
  const p = floor(
    first ? '01' : '12',
    first ? 19 : 19.56,
    'Select a residence for individual rooms. Unit sheets are listed separately where dimensions differ.',
  );
  if (first) {
    p.attach(firstUnits[0], [70.5, 36, 330, 281]);
    p.attach(firstUnits[1], [224, 324, 433, 642]);
    p.attach(firstUnits[2], [71, 405, 223, 572]);
    p.slab(
      101,
      272,
      131,
      272,
      131,
      231,
      342,
      231,
      342,
      323,
      224,
      323,
      224,
      421,
      191,
      421,
      191,
      405,
      71,
      405,
      71,
      323,
      101,
      323,
    );
    p.h(324, 71, 192, win(87, 160));
    p.v(71, 324, 405);
    p.h(405, 71, 192);
    p.v(192, 324, 405, door(366, 383), door(384, 402));
    p.room('gym', [73, 326, 190, 403], 'gym', 0, 'Gym & recreation', '25.18 m²');
    p.room('landing', [193, 234, 263, 320], 'empty', 0, 'Lift lobby');
    circulation(p, [133, 232, 174, 271], [287, 285, 341, 323], [104, 275, 172, 322], [265, 233, 340, 283]);
  } else {
    p.attach(lastUnits[0], [87.8, 27.5, 321.7, 268]);
    p.attach(lastUnits[1], [214, 320, 427, 643]);
    p.slab(87, 269, 124, 269, 124, 226, 334, 226, 334, 319, 214, 319, 214, 560, 87, 560);
    p.v(87, 320, 560);
    p.h(320, 87, 214, win(88, 111), win(158, 181), door(185, 212));
    p.h(560, 87, 214);
    p.v(214, 320, 560);
    p.room('chess', [89, 323, 212, 544], 'chess', 0, 'Indoor recreation', '78 m²');
    p.room('landing', [166, 230, 254, 316], 'empty', 0, 'Lift lobby');
    circulation(p, [125, 229, 163, 266], [280, 282, 333, 318], [108, 271, 161, 317], [256, 230, 332, 278]);
  }
  return p.data;
}
function basement() {
  const p = floor(
    'basement',
    11.56,
    'Parking schedule · 18 cars and 26 two-wheelers. The drawing numbers 17 car bays and 30 two-wheeler positions.',
  );
  const site = [83, 34, 306, 34, 406, 433, 387, 541, 303, 541, 83, 462];
  p.slab(...site);
  for (let i = 0; i < site.length; i += 2)
    p.line('wall', site[i], site[i + 1], site[(i + 2) % site.length], site[(i + 3) % site.length]);
  p.h(99, 83, 248);
  p.v(139, 34, 143);
  p.v(164, 34, 99);
  p.v(191, 34, 99);
  p.v(205, 99, 143);
  p.h(143, 139, 205, door(179, 191));
  p.v(248, 34, 100);
  p.room('water', [84, 35, 138, 98], 'service', 0, 'Water storage', '50,217 litres');
  p.room('fire-tanks', [140, 35, 190, 97], 'service', 0, 'Fire tanks');
  p.room('pump', [141, 101, 204, 141], 'service', 0, 'Fire pump room', '535 × 380 cm');
  p.room('ramp', [84, 101, 137, 165], 'empty', 0, 'Basement ramp');
  p.room('parking', [266, 133, 328, 258], 'park', 0, 'Basement parking', '18 cars · 26 two-wheelers');
  p.room('parking2', [85, 269, 129, 439], 'empty', 0, 'Parking aisle');
  p.h(216, 159, 286, win(184, 207), door(210, 225));
  p.h(272, 139, 286, win(159, 183), door(215, 229));
  p.v(140, 241, 272, win(241, 267));
  p.v(286, 216, 272);
  circulation(p, [160, 217, 184, 239], [253, 248, 285, 270], [153, 241, 186, 269], [241, 217, 272, 246]);
  for (const bay of [
    [131, 346, 194, 377],
    [131, 310, 194, 341],
    [131, 275, 194, 305],
    [141, 184, 203, 214],
    [141, 145, 204, 176],
    [206, 101, 269, 131],
    [210, 136, 273, 166],
    [210, 171, 273, 202],
    [194, 275, 257, 305],
    [194, 307, 257, 337],
    [206, 355, 269, 386],
    [206, 391, 269, 421],
    [322, 321, 383, 352],
    [321, 355, 383, 386],
    [328, 393, 390, 423],
    [331, 447, 394, 478],
    [328, 479, 391, 509],
  ])
    p.bay(...(bay as Rect));
  // Bike spaces 1–30 are numbered around the perimeter and the central core.
  for (let i = 0; i < 10; i++) p.twoWheeler(97 + 21.45 * i, 457 + 7.7 * i, 0.345);
  for (let i = 0; i < 3; i++) p.twoWheeler(323 + i * 23, 531);
  p.twoWheeler(194, 423);
  for (let i = 0; i < 3; i++) p.twoWheeler(197 - i * 17, 390, Math.PI / 2);
  p.twoWheeler(143, 389);
  p.twoWheeler(149, 228, Math.PI / 2);
  for (let i = 0; i < 3; i++) p.twoWheeler(260 + i * 17, 46, Math.PI / 2);
  p.twoWheeler(300, 80);
  for (let i = 0; i < 3; i++) p.twoWheeler(344 + i * 6, 253 + i * 22, Math.PI / 2 - 0.285);
  for (const [x, z] of [
    [244, 346],
    [228, 430],
    [251, 430],
    [341, 434],
  ])
    p.twoWheeler(x, z);
  return p.data;
}
function ground() {
  const p = floor(
    'ground',
    14.55,
    'Ground-floor schedule · 16 cars and 7 two-wheelers. The car bay numbering skips 11.',
  );
  p.slab(
    47,
    23,
    263,
    23,
    263,
    100,
    285,
    100,
    285,
    145,
    291,
    145,
    291,
    247,
    317,
    247,
    317,
    321,
    339,
    321,
    339,
    365,
    350,
    365,
    350,
    423,
    366,
    423,
    366,
    465,
    379,
    465,
    379,
    534,
    386,
    534,
    386,
    573,
    304,
    573,
    304,
    570,
    282,
    570,
    282,
    553,
    243,
    553,
    243,
    534,
    210,
    534,
    210,
    529,
    170,
    529,
    170,
    503,
    154,
    503,
    154,
    491,
    118,
    491,
    118,
    502,
    93,
    502,
    93,
    450,
    90,
    450,
    90,
    318,
    118,
    318,
    118,
    152,
    47,
    152,
  );
  p.h(23, 47, 263);
  p.v(47, 23, 152);
  p.h(152, 47, 118);
  p.v(118, 86, 158, win(97, 121));
  p.h(86, 118, 204, win(151, 174));
  p.v(204, 86, 158);
  p.h(158, 118, 204, door(182, 199));
  p.room('ramp', [49, 25, 258, 84], 'empty', 0, 'Basement ramp', '20 m · 1:7 slope');
  p.room('electric', [120, 88, 203, 156], 'service', 0, 'Electrical / generator room', '580 × 385 cm');
  p.h(248, 144, 302, win(176, 197), door(202, 217));
  p.v(118, 279, 318, win(282, 307));
  p.h(318, 118, 202, win(138, 181));
  p.v(302, 248, 318, door(257, 279));
  p.h(318, 258, 302);
  circulation(p, [144, 250, 175, 278], [261, 289, 300, 316], [134, 280, 185, 316], [222, 252, 287, 286]);
  p.h(344, 170, 236);
  p.v(170, 318, 449, win(370, 397), door(433, 447));
  p.v(196, 318, 344, door(321, 336));
  p.v(236, 344, 425, door(399, 418));
  p.v(258, 318, 363);
  p.h(363, 258, 270);
  p.v(270, 363, 464);
  p.h(425, 170, 236);
  p.v(212, 425, 449);
  p.h(449, 170, 270, win(178, 198), win(218, 238), door(248, 268));
  p.room('wc', [172, 320, 194, 343], 'bath', 3, 'Accessible toilet', '150 × 170 cm');
  p.room('recreation', [172, 346, 233, 423], 'rec', 0, 'Recreation room', '34.66 m²');
  p.room('lobby', [237, 364, 269, 424], 'lobby', 0, 'Arrival lobby');
  p.room('fire-control', [172, 426, 211, 448], 'service', 3, 'Fire control', '270 × 150 cm');
  p.room('caretaker', [213, 426, 235, 448], 'hall', 1, 'Caretaker room');
  p.room('ev', [114, 453, 154, 489], 'ev', 3, 'EV charging');
  p.room('dg', [309, 509, 356, 527], 'service', 1, 'Generator set');
  p.room('parking', [120, 161, 195, 245], 'park', 0, 'Ground parking', '16 cars · 7 two-wheelers');
  p.room('accessible', [272, 363, 347, 420], 'empty', 0, 'Accessible parking');
  p.room('access', [214, 469, 241, 522], 'empty', 0, 'Accessible ramp', '1:12 slope');
  for (const r of [
    [90, 413, 169, 451],
    [90, 368, 169, 408],
    [90, 319, 169, 357],
    [118, 207, 197, 247],
    [118, 159, 197, 198],
    [205, 103, 284, 142],
    [211, 146, 290, 185],
    [211, 190, 290, 229],
    [259, 322, 339, 361],
    [271, 365, 350, 418],
    [287, 424, 366, 463],
    [299, 466, 378, 505],
    [306, 534, 385, 573],
    [244, 473, 282, 552],
    [171, 450, 210, 529],
  ])
    p.bay(...(r as Rect));
  for (const [x, z] of [
    [159, 467],
    [134, 467],
    [104, 487],
    [293, 555],
    [314, 306],
    [129, 264],
  ])
    p.twoWheeler(x, z, Math.PI / 2);
  p.twoWheeler(108, 461);
  return p.data;
}
function terrace() {
  const p = floor('terrace', 19.1, 'The open recreation area has a 150 cm brick parapet with mesh above.');
  const site = [
    101, 35, 291, 35, 291, 121, 309, 121, 309, 145, 313, 145, 313, 192, 325, 192, 325, 222, 337, 222, 337,
    311, 361, 311, 361, 389, 372, 389, 372, 403, 387, 403, 387, 450, 397, 450, 397, 504, 414, 504, 414, 553,
    424, 553, 424, 624, 344, 624, 344, 583, 222, 583, 222, 555, 150, 555, 150, 538, 101, 538,
  ];
  p.slab(...site);
  for (let i = 0; i < site.length; i += 2)
    p.line('edge', site[i], site[i + 1], site[(i + 2) % site.length], site[(i + 3) % site.length]);
  p.h(224, 132, 337, door(213, 232));
  p.h(315, 102, 337, door(221, 241));
  p.v(337, 224, 315);
  circulation(p, [132, 227, 172, 263], [285, 276, 334, 313], [119, 266, 175, 313], [262, 226, 334, 274]);
  p.room('open', [104, 103, 250, 204], 'empty', 0, 'Open terrace');
  p.room('solar', [256, 145, 305, 207], 'solar', 0, 'Solar water heating', '25,000 litres');
  p.room('bins', [109, 41, 172, 98], 'bins', 0, 'Two bio bins');
  p.room('recreation', [103, 318, 221, 538], 'deck', 0, 'Open recreation', '78 m²');
  p.line('mesh', 102, 316, 102, 538);
  p.line('mesh', 102, 538, 221, 538);
  p.line('mesh', 221, 339, 221, 538);
  p.room('south', [230, 337, 358, 550], 'empty', 0, 'Second open terrace');
  return p.data;
}

const parking = basement(),
  arrival = ground(),
  first = residential(true),
  last = residential(false),
  roof = terrace();
export function plansFor(id: Level): Drawing[] {
  switch (id) {
    case 'basement':
      return [parking];
    case 'ground':
      return [arrival];
    case 'terrace':
      return [roof];
    case '01':
      return [first, ...firstUnits, C527, C575, B];
    case '12':
      return [last, ...lastUnits, B];
    case '02':
    case '03':
      return [B, C710, C840, A13];
    default:
      return [A, B, C710];
  }
}
export function drawingLabel(d: Drawing) {
  if (d.id === 'b-level-01' || d.id === 'b-level-12') return 'Type B · Level sheet';
  if (d.id === 'c-level-1') return 'Type C · Level sheet';
  if (d.id === 'a-level-1') return 'Type A · Level sheet';
  if (d === B) return 'Type B · Typical';
  return d.title;
}
export const facilities = [
  {
    id: 'lobby',
    level: 'ground',
    title: 'Arrival lobby',
    detail: 'The lobby connects the accessible entrance, lifts and a separate 34.66 m² recreation room.',
  },
  {
    id: 'gym',
    level: '01',
    title: 'Gym & recreation',
    detail: 'A 25.18 m² fitness room sits beside the main stair on the first floor.',
  },
  {
    id: 'chess',
    level: '12',
    title: 'Indoor recreation',
    detail: 'The 78 m² hall brings chess tables and group seating together on the twelfth floor.',
  },
  {
    id: 'recreation',
    level: 'terrace',
    title: 'Open terrace',
    detail: 'An open-air recreation area of 78 m² sits beside the roof access and terrace.',
  },
] as const;
