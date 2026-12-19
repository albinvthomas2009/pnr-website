import { Sheet, door, win, slide, gap, variants, byLevel } from './plan';

function unit(i: number, title: string, note = '') {
  const v = variants[i];
  return new Sheet(v.id, title, v.planPdfUrl, 22.04, note, v.id);
}

function typeA() {
  const p = unit(0, 'Type A · 3 BHK');
  p.slab(
    220,
    84,
    446,
    84,
    446,
    185,
    467,
    185,
    467,
    220,
    472,
    220,
    472,
    271,
    485,
    271,
    485,
    310,
    257,
    310,
    257,
    357,
    220,
    357,
  );
  p.h(84, 220, 446, win(277, 303), win(340, 357), win(398, 424));
  p.v(220, 84, 160, win(105, 139));
  p.line('rail', 220, 160, 220, 234);
  p.v(220, 234, 357, win(260, 300), win(320, 337));
  p.h(357, 220, 257, win(220, 244));
  p.v(257, 310, 357);
  p.h(310, 220, 377, door(222, 238), door(354, 375));
  p.v(446, 84, 185, win(139, 151));
  p.h(185, 377, 467, win(430, 447));
  p.v(467, 185, 220);
  p.h(220, 467, 472);
  p.v(472, 220, 271, win(231, 269));
  p.h(271, 472, 485);
  p.v(485, 271, 310);
  p.h(310, 377, 485, win(411, 437), win(475, 485));
  p.h(160, 220, 377, door(283, 303));
  p.v(252, 160, 234, slide(170, 222));
  p.h(234, 220, 302, door(277, 296));
  p.v(302, 234, 310);
  p.v(320, 84, 160, door(105, 120), gap(121, 140));
  p.h(120, 320, 377);
  p.v(364, 120, 160);
  p.h(147, 320, 364);
  p.v(377, 84, 310, door(166, 185), door(222, 242));
  p.h(120, 377, 446, gap(378, 398), win(398, 444));
  p.v(411, 185, 221, door(204, 220));
  p.h(221, 377, 472, gap(389, 410));
  p.room('a-living', [303, 234, 375, 308], 'living', 3);
  p.room('a-dining', [254, 161, 375, 233], 'dining');
  p.room('a-kitchen', [378, 121, 444, 184], 'kitchen', 1);
  p.room('a-warea', [378, 86, 444, 119], 'wash');
  p.room('a-bed1', [222, 86, 319, 158], 'bed');
  p.room('a-bed2', [378, 223, 470, 294], 'bed');
  p.room('a-bed3', [222, 236, 301, 308], 'bed');
  p.room('a-balcony', [220, 161, 251, 233], 'deck');
  p.room('a-dress1', [321, 121, 363, 146], 'dress', 2);
  p.room('a-dress2', [378, 187, 410, 220], 'dress', 3);
  p.room('a-toilet1', [321, 86, 375, 119], 'bath');
  p.room('a-toilet2', [412, 187, 465, 220], 'bath');
  p.room('a-toilet3', [222, 311, 255, 355], 'bath', 1);
  return p.data;
}

// First level A and the additional 1–3 drawing have a longer dressing wing.
// The small bedroom's label differs even though the fitted bed is in the same bay.
function lowA(first: boolean) {
  const p = new Sheet(
    first ? 'a-level-1' : 'a-early',
    'Type A · 3 BHK',
    first ? byLevel('01').planPdfUrl : `${import.meta.env.BASE_URL}assets/aistudio/THE_LUMINA_-A__1__63879f8e.pdf`,
    22.04,
    first
      ? 'First-floor drawing · Bedroom 3 reads 400 × 330 cm.'
      : 'Additional PNR drawing for levels 1–3 · Bedroom 3 reads 360 × 330 cm.',
  );
  p.slab(
    195,
    69,
    455,
    69,
    455,
    170,
    476,
    170,
    476,
    202,
    481,
    202,
    481,
    255,
    494,
    255,
    494,
    296,
    266,
    296,
    266,
    342,
    230,
    342,
    230,
    350,
    195,
    350,
  );
  p.h(69, 195, 455, win(285, 310), win(349, 365), win(406, 433));
  p.line('rail', 195, 69, 195, 295);
  p.v(195, 295, 350, win(313, 334));
  p.h(350, 195, 230);
  p.h(342, 230, 266, win(230, 253));
  p.v(234, 295, 342, door(296, 311));
  p.v(266, 295, 342);
  p.h(295, 195, 385, gap(235, 264), door(363, 384));
  p.v(455, 69, 170, win(108, 133));
  p.h(170, 385, 476, win(441, 459));
  p.v(476, 170, 202);
  p.h(202, 476, 481);
  p.v(481, 202, 255, win(215, 253));
  p.h(255, 481, 494);
  p.v(494, 255, 296);
  p.h(296, 385, 494);
  p.h(144, 195, 385, door(293, 311));
  p.v(228, 69, 219, slide(81, 130), slide(157, 207));
  p.h(219, 195, 310, door(286, 304));
  p.v(220, 219, 295, slide(230, 282));
  p.v(310, 219, 295);
  p.v(329, 69, 144, door(90, 105), gap(106, 125));
  p.h(105, 329, 385);
  p.v(373, 105, 144);
  p.h(132, 329, 373);
  p.v(385, 69, 296, door(151, 169), door(208, 227));
  p.h(105, 385, 455, gap(386, 405), win(406, 453));
  p.v(420, 170, 207, door(190, 206));
  p.h(207, 385, 481, gap(399, 419));
  p.room('low-living', [311, 220, 384, 294], 'living', 3, 'Living', '330 × 340 cm');
  p.room('low-dining', [230, 146, 383, 218], 'dining', 0, 'Dining', '555 × 330 cm');
  p.room('low-kitchen', [387, 106, 453, 169], 'kitchen', 1, 'Kitchen', '300 × 290 cm');
  p.room('low-wash', [387, 71, 453, 104], 'wash', 0, 'Work area', '300 × 150 cm');
  p.room('low-bed1', [230, 71, 328, 143], 'bed', 0, 'Bedroom 1', '440 × 330 cm');
  p.room('low-bed2', [387, 209, 479, 280], 'bed', 0, 'Bedroom 2', '420 × 330 cm');
  p.room('low-bed3', [222, 221, 309, 293], 'bed', 0, 'Bedroom 3', first ? '400 × 330 cm' : '360 × 330 cm');
  p.room('low-bal1', [196, 70, 226, 143], 'deck', 0, 'Bedroom 1 balcony', '150 × 330 cm');
  p.room('low-bal2', [196, 146, 226, 218], 'deck', 0, 'Dining balcony', '150 × 330 cm');
  p.room('low-bal3', [196, 220, 219, 294], 'deck', 0, 'Bedroom 3 balcony', '120 × 330 cm');
  p.room('low-dress1', [330, 107, 372, 131], 'dress', 2, 'Dressing 1', '190 × 115 cm');
  p.room('low-dress2', [387, 172, 419, 205], 'dress', 3, 'Dressing 2', '145 × 150 cm');
  p.room('low-dress3', [232, 297, 264, 341], 'dress', 2, 'Dressing 3', '');
  p.room('low-bath1', [330, 71, 384, 104], 'bath', 0, 'Toilet 1', '250 × 150 cm');
  p.room('low-bath2', [421, 172, 474, 205], 'bath', 0, 'Toilet 2', '240 × 150 cm');
  p.room('low-bath3', [197, 297, 229, 348], 'bath', 3, 'Toilet 3', '165 × 240 cm');
  return p.data;
}

function typeB(full?: '01' | '12') {
  const p = unit(1, 'Type B · 3 BHK');
  if (full) {
    p.data.id = 'b-level-' + full;
    p.data.pdf = byLevel(full).planPdfUrl;
    p.data.note =
      'Level ' + full + ' sheet · Bedroom 3 and its toilet differ from the typical Type B drawing.';
  }
  p.slab(
    239,
    36,
    405,
    36,
    405,
    144,
    437,
    144,
    437,
    197,
    446,
    197,
    446,
    263,
    466,
    263,
    466,
    320,
    478,
    320,
    478,
    405,
    388,
    405,
    388,
    356,
    315,
    356,
    315,
    369,
    274,
    369,
    274,
    356,
    239,
    356,
  );
  p.h(36, 239, 405, door(241, 262));
  p.v(239, 36, 356, win(125, 158), win(207, 260));
  p.v(275, 36, 126);
  p.h(126, 275, 365, door(276, 295));
  p.v(365, 36, 198, slide(54, 91), door(94, 109), slide(146, 196));
  p.line('rail', 405, 36, 405, 92);
  p.h(93, 365, 405);
  p.v(405, 93, 144, win(108, 125));
  p.h(144, 365, 405);
  p.line('rail', 405, 144, 405, 197);
  p.line('rail', 405, 144, 437, 144);
  p.line('rail', 437, 144, 437, 197);
  p.h(198, 327, 446);
  p.v(327, 198, 263, door(240, 259));
  p.v(409, 198, 239);
  p.v(446, 198, 263, win(216, 259));
  p.h(263, 327, 466, door(340, 359));
  p.v(466, 263, 320, win(286, 318));
  p.h(320, 466, 478);
  p.v(478, 320, 372);
  p.line('rail', 478, 372, 478, 405);
  p.line('rail', 388, 405, 478, 405);
  p.line('rail', 388, 372, 388, 405);
  p.h(372, 388, 478, slide(389, 453));
  p.v(388, 286, 372, door(301, 318));
  const partition = full ? 312 : 315;
  p.h(274, 239, partition, door(294, partition));
  p.v(partition, 274, 369, door(307, 322));
  p.v(350, 286, 356);
  p.h(286, partition, 388);
  p.h(356, 239, 388, win(241, 273), win(317, 333), win(364, 382));
  p.v(274, 356, 369);
  p.h(369, 274, 315);
  p.room('b-foyer', [241, 38, 273, 125], 'hall');
  p.room('b-living', [241, 126, 363, 197], 'living', 0);
  p.room('b-dining', [241, 198, 326, 272], 'dining', 1);
  p.room('b-kitchen', [329, 200, 407, 261], 'kitchen', 0);
  p.room('b-warea', [411, 199, 445, 261], 'wash', 1);
  p.room('b-bed1', [276, 38, 363, 123], 'bed', 2);
  p.room('b-bed2', [390, 264, 464, 370], 'bed');
  p.room('b-bed3', [241, 275, partition - 1, 354], 'bed', 0, undefined, full ? '315 × 360 cm' : undefined);
  p.room('b-balcony', [366, 146, 404, 196], 'deck');
  p.room('b-terrace', [406, 146, 436, 196], 'deck');
  p.room('b-balcony-bed1', [367, 38, 404, 91], 'deck');
  p.room('b-balcony-bed2', [389, 373, 477, 404], 'deck');
  p.room('b-toilet1', [367, 95, 403, 142], 'bath', 1);
  p.room('b-toilet2', [352, 300, 386, 355], 'bath', 3);
  p.room(
    'b-toilet3',
    [partition + 1, 300, 349, 355],
    'bath',
    1,
    undefined,
    full ? '150 × 250 cm' : undefined,
  );
  return p.data;
}

function firstC(hall: boolean, full = false) {
  const p = unit(
    hall ? 2 : 3,
    hall ? 'Type C · 527 sq ft' : 'Type C · 575 sq ft',
    hall
      ? 'First floor · Three balconies.'
      : 'First floor · The kitchen label reads 30 × 300. Its outline follows the drawn walls.',
  );
  if (full) {
    p.data.id = 'c-level-1';
    p.data.pdf = byLevel('01').planPdfUrl;
    p.data.note = 'First-floor plate · Toilet 1 reads 225 × 135 cm here, and 225 × 150 cm on the unit sheet.';
  }
  const id = hall ? 'c1-' : 'c2-';
  const bathEnd = full ? 248 : 252;
  p.slab(240, 80, 417, 80, 417, 273, 330, 273, 330, bathEnd, 274, bathEnd, 274, 218, 240, 218);
  p.h(80, 240, 417, door(394, 416));
  p.v(417, 80, 241);
  p.h(149, 240, 417, door(326, 345), door(347, 366));
  if (hall) {
    p.line('rail', 240, 80, 240, 149);
    p.v(274, 80, 149, slide(82, 103), win(127, 140));
  } else p.v(240, 80, 149, win(88, 121));
  p.line('rail', 240, 149, 240, 218);
  p.v(274, 149, bathEnd, slide(161, 206), win(218, 232));
  p.h(218, 240, 330, door(312, 328));
  p.v(346, 149, 218);
  p.h(218, 330, 367);
  p.v(330, 218, 273);
  p.h(bathEnd, 274, 330);
  p.h(273, 330, 367, win(340, 358));
  p.v(367, 218, 273, door(218, 234));
  p.h(241, 367, 417, slide(370, 415));
  p.line('rail', 367, 273, 417, 273);
  p.line('rail', 417, 241, 417, 273);
  p.room(hall ? 'c1-hall' : 'c2-living', [326, 82, 415, 147], 'living', 1);
  p.room(id + 'kitchen', [hall ? 276 : 242, 82, 324, 147], 'kitchen', hall ? 2 : 0);
  p.room(id + 'bed1', [276, 151, 344, 216], 'bed');
  p.room(id + 'bed2', [348, 151, 415, 217], 'bed', 1);
  if (hall) p.room('c1-balcony-k', [241, 82, 273, 147], 'deck');
  p.room(hall ? 'c1-balcony-s' : 'c2-balcony-w', [241, 150, 273, 216], 'deck');
  p.room(hall ? 'c1-balcony-b2' : 'c2-balcony-s', [368, 242, 416, 272], 'deck');
  p.room(
    id + 'toilet1',
    [276, 220, 329, bathEnd - 1],
    'bath',
    2,
    undefined,
    full ? '225 × 135 cm' : undefined,
  );
  p.room(id + 'toilet2', [331, 220, 365, 272], 'bath', 3);
  return p.data;
}

function typicalC(large: boolean) {
  const p = unit(large ? 5 : 4, large ? 'Type C · 840 sq ft' : 'Type C · 710 sq ft');
  const id = large ? 'c4-' : 'c3-';
  // Separate outlines from C (1) and C1 (1). The courts and balconies differ.
  const l = large ? 261 : 273,
    t = large ? 41 : 46,
    r = large ? 437 : 414;
  const x = large ? 294 : 272,
    mid = large ? 366 : 345,
    y = 190,
    end = large ? 272 : 266;
  const b = large ? 327 : 320,
    bath = large ? 350 : 328,
    w = large ? 386 : 366;
  if (large) p.slab(261, 41, 437, 41, 437, 327, 350, 327, 350, 306, 294, 306, 294, 272, 261, 272);
  else p.slab(273, 46, 414, 46, 414, 266, 366, 266, 366, 320, 328, 320, 328, 302, 272, 302);
  p.h(t, l, r, win(l + 32, l + 58), win(r - 62, r - 35), door(r - 23, r - 1));
  p.v(r, t, end);
  p.v(l, t, 140, win(t + 15, t + 51), win(large ? 105 : 107, large ? 125 : 126));
  p.v(mid - 5, t, large ? 117 : 121);
  if (large) {
    p.h(103, 261, 316, gap(281, 305));
    p.h(117, 316, 361, door(344, 361));
    p.v(316, 103, 140);
  } else {
    p.h(121, 308, 340, door(320, 340));
    p.v(308, 107, 140);
  }
  p.h(140, l, large ? 331 : 310);
  p.v(large ? 331 : 310, 140, 190, slide(142, 187));
  if (large) {
    p.line('rail', 261, 140, 261, 272);
    p.h(190, 261, 366, door(345, 364));
    p.v(294, 140, 306, slide(196, 255), win(273, 287));
    p.line('rail', 261, 272, 294, 272);
    p.h(294, 386, 437, slide(389, 435));
    p.line('rail', 437, 272, 437, 327);
    p.line('rail', 386, 327, 437, 327);
  } else {
    p.line('rail', 272, 140, 272, 190);
    p.v(272, 190, 302, win(211, 245), win(276, 293));
    p.h(190, x, mid, door(325, 343));
    p.h(266, 366, 414, win(372, 408));
  }
  p.h(y, mid, r, door(mid + 2, mid + 20));
  p.v(mid, y, end);
  if (large) {
    p.h(end, x, w, door(314, 330));
    p.v(w, end, b, door(end + 1, end + 18));
  } else {
    p.h(end, x, w, door(312, 327), door(347, 363));
    p.v(w, end, b);
  }
  p.v(bath, end, b);
  p.h(b, bath, w, win(w - 25, w - 8));
  p.h(large ? 306 : 302, x, bath);
  p.room(id + 'living', [mid - 3, t + 1, r - 2, t + 73], 'living', 3);
  p.room(id + 'dining', [large ? 333 : 312, t + 76, r - 2, 188], 'dining');
  p.room(id + 'kitchen', [l + 2, t + 2, mid - 7, 101], 'kitchen', 0);
  p.room(id + 'warea', [l + 1, 103, large ? 315 : 307, 139], 'wash', 3);
  p.room(id + 'balcony', [large ? 295 : 274, 141, large ? 330 : 309, 188], 'deck');
  p.room(id + 'bed1', [x + 2, 192, mid - 1, end - 1], 'bed', 1);
  p.room(id + 'bed2', [mid + 2, 192, r - 1, end - 1], 'bed', 1);
  p.room(id + 'toilet1', [x + 2, end + 1, bath - 1, large ? 305 : 301], 'bath', 1);
  p.room(id + 'toilet2', [bath + 1, end + 1, w - 1, b - 1], 'bath', 3);
  if (large) {
    p.room('c4-terrace', [262, 141, 293, 188], 'deck');
    p.room('c4-balcony-bed1', [262, 192, 293, 270], 'deck');
    p.room('c4-balcony-bed2', [388, 295, 436, 326], 'deck');
  }
  return p.data;
}

export const A = typeA(),
  A13 = lowA(false),
  B = typeB(),
  C527 = firstC(true),
  C575 = firstC(false),
  C710 = typicalC(false),
  C840 = typicalC(true);
export const firstUnits = [lowA(true), typeB('01'), firstC(true, true)];
export const lastUnits = [A, typeB('12')];
