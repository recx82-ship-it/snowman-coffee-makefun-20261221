// One Image: A Snowman Waiting in Line for Hot Coffee.
// A single frame, drawn programmatically with no dependencies:
// inside a warm cafe, a snowman queues patiently behind two
// customers for the counter, coins ready in one twig hand, eyes
// fixed on the steaming cup the barista is holding out — while
// a small melt puddle spreads under him. He has been waiting a
// while, and the one drink that could finish him is nearly his.
//
// Writes a 1024x1024 PNG to /output/entry.png (gate: PNG/JPEG,
// at most 1024x1024 and 1 MiB). Rendered at 2x and downsampled
// for clean edges; PNG encoded by hand with node:zlib.
import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const W = 1024;
const SS = 2;
const SW = W * SS;
const buf = new Uint8Array(SW * SW * 3);

type RGB = [number, number, number];
const C = {
  ink: [43, 38, 48] as RGB,
  white: [255, 255, 255] as RGB,
  snowShade: [205, 228, 245] as RGB,
  carrot: [249, 115, 22] as RGB,
  scarf: [220, 38, 38] as RGB,
  scarfDark: [153, 27, 27] as RGB,
  twig: [101, 67, 33] as RGB,
  teal: [13, 92, 99] as RGB,
  tealDark: [8, 62, 70] as RGB,
  wood: [146, 90, 48] as RGB,
  woodDark: [110, 64, 32] as RGB,
  cream: [255, 243, 214] as RGB,
  gold: [250, 204, 21] as RGB,
  skin: [242, 194, 155] as RGB,
  skin2: [180, 120, 84] as RGB,
  hair: [74, 44, 32] as RGB,
  coatGreen: [22, 140, 90] as RGB,
  coatBlue: [37, 84, 180] as RGB,
  beanie: [124, 58, 190] as RGB,
  coffee: [92, 51, 28] as RGB,
  steel: [148, 163, 184] as RGB,
  steelDark: [71, 85, 105] as RGB,
  puddle: [147, 205, 240] as RGB,
  rope: [190, 30, 45] as RGB,
  blush: [251, 146, 160] as RGB,
};

function setPx(x: number, y: number, c: RGB, a = 1) {
  if (x < 0 || y < 0 || x >= SW || y >= SW) return;
  const i = (y * SW + x) * 3;
  if (a >= 1) {
    buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2];
  } else {
    buf[i] = Math.round(buf[i] * (1 - a) + c[0] * a);
    buf[i + 1] = Math.round(buf[i + 1] * (1 - a) + c[1] * a);
    buf[i + 2] = Math.round(buf[i + 2] * (1 - a) + c[2] * a);
  }
}
function rect(x: number, y: number, w: number, h: number, c: RGB, a = 1) {
  const x0 = Math.round(x * SS), y0 = Math.round(y * SS);
  const x1 = Math.round((x + w) * SS), y1 = Math.round((y + h) * SS);
  for (let yy = y0; yy < y1; yy++)
    for (let xx = x0; xx < x1; xx++) setPx(xx, yy, c, a);
}
function ellipse(cx: number, cy: number, rx: number, ry: number, c: RGB, a = 1) {
  const x0 = Math.floor((cx - rx) * SS), x1 = Math.ceil((cx + rx) * SS);
  const y0 = Math.floor((cy - ry) * SS), y1 = Math.ceil((cy + ry) * SS);
  for (let yy = y0; yy <= y1; yy++)
    for (let xx = x0; xx <= x1; xx++) {
      const dx = (xx / SS - cx) / rx, dy = (yy / SS - cy) / ry;
      if (dx * dx + dy * dy <= 1) setPx(xx, yy, c, a);
    }
}
const circle = (cx: number, cy: number, r: number, c: RGB, a = 1) =>
  ellipse(cx, cy, r, r, c, a);
function poly(pts: [number, number][], c: RGB, a = 1) {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.floor(Math.min(...xs) * SS), x1 = Math.ceil(Math.max(...xs) * SS);
  const y0 = Math.floor(Math.min(...ys) * SS), y1 = Math.ceil(Math.max(...ys) * SS);
  for (let yy = y0; yy <= y1; yy++)
    for (let xx = x0; xx <= x1; xx++) {
      const px = xx / SS, py = yy / SS;
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i], [xj, yj] = pts[j];
        if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi)
          inside = !inside;
      }
      if (inside) setPx(xx, yy, c, a);
    }
}
function line(x1: number, y1: number, x2: number, y2: number, w: number, c: RGB, a = 1) {
  const r = w / 2;
  const bx0 = Math.floor((Math.min(x1, x2) - r) * SS), bx1 = Math.ceil((Math.max(x1, x2) + r) * SS);
  const by0 = Math.floor((Math.min(y1, y2) - r) * SS), by1 = Math.ceil((Math.max(y1, y2) + r) * SS);
  const dx = x2 - x1, dy = y2 - y1, len2 = dx * dx + dy * dy || 1;
  for (let yy = by0; yy <= by1; yy++)
    for (let xx = bx0; xx <= bx1; xx++) {
      const px = xx / SS, py = yy / SS;
      let t = ((px - x1) * dx + (py - y1) * dy) / len2;
      t = Math.max(0, Math.min(1, t));
      const ex = px - (x1 + t * dx), ey = py - (y1 + t * dy);
      if (ex * ex + ey * ey <= r * r) setPx(xx, yy, c, a);
    }
}
function strokePoly(pts: [number, number][], w: number, c: RGB, close = true) {
  const n = close ? pts.length : pts.length - 1;
  for (let i = 0; i < n; i++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
    line(x1, y1, x2, y2, w, c);
  }
}
function arc(cx: number, cy: number, r: number, a0: number, a1: number, w: number, c: RGB) {
  const steps = 44;
  let prev: [number, number] | null = null;
  for (let i = 0; i <= steps; i++) {
    const t = a0 + ((a1 - a0) * i) / steps;
    const p: [number, number] = [cx + r * Math.cos(t), cy + r * Math.sin(t)];
    if (prev) line(prev[0], prev[1], p[0], p[1], w, c);
    prev = p;
  }
}
const lerp = (a: number, b: number, t: number) => Math.round(a + (b - a) * t);
const lerpC = (a: RGB, b: RGB, t: number): RGB =>
  [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

// tiny 5x7 block letters, only the glyphs the sign needs
const GLYPH: Record<string, string[]> = {
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
};
function text(s: string, x: number, y: number, px: number, c: RGB) {
  let cx = x;
  for (const ch of s) {
    const g = GLYPH[ch];
    if (g)
      for (let r = 0; r < 7; r++)
        for (let col = 0; col < 5; col++)
          if (g[r][col] === "1") rect(cx + col * px, y + r * px, px + 0.6, px + 0.6, c);
    cx += 6.4 * px;
  }
}
function steam(x: number, y: number, s: number, c: RGB) {
  // two wavy wisps rising from a cup at (x, y)
  for (const off of [-0.45, 0.35]) {
    let prev: [number, number] | null = null;
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const p: [number, number] = [
        x + off * s + Math.sin(t * 5.2 + off * 4) * s * 0.22,
        y - t * s * 1.5,
      ];
      if (prev) line(prev[0], prev[1], p[0], p[1], s * 0.16, c, 0.85);
      prev = p;
    }
  }
}
function cup(x: number, y: number, s: number, body: RGB) {
  // takeaway cup centred at (x, y), s = half-width at the lid
  const pts: [number, number][] = [
    [x - s, y - s * 1.15], [x + s, y - s * 1.15],
    [x + s * 0.72, y + s * 1.25], [x - s * 0.72, y + s * 1.25],
  ];
  poly(pts, body); strokePoly(pts, Math.max(4, s * 0.14), C.ink);
  rect(x - s * 1.08, y - s * 1.42, s * 2.16, s * 0.34, C.ink); // lid
  // cardboard sleeve
  const sl: [number, number][] = [
    [x - s * 0.9, y - s * 0.25], [x + s * 0.9, y - s * 0.25],
    [x + s * 0.8, y + s * 0.62], [x - s * 0.8, y + s * 0.62],
  ];
  poly(sl, [196, 138, 86]);
  circle(x, y + s * 0.18, s * 0.3, C.coffee); // bean badge
  line(x, y - s * 0.08, x, y + s * 0.44, s * 0.09, C.cream);
}

// ---------- cafe wall + floor ----------
for (let y = 0; y < 772; y++) {
  const c = lerpC([255, 238, 205], [252, 205, 155], y / 772);
  rect(0, y, W, 1.6, c);
}
for (let y = 772; y < W; y++) {
  const c = lerpC([176, 116, 64], [128, 78, 40], (y - 772) / 252);
  rect(0, y, W, 1.6, c);
}
for (let y = 800; y < W; y += 56) rect(0, y, W, 5, C.woodDark, 0.55);
for (let x = 90; x < W; x += 230) rect(x, 772, 5, 252, C.woodDark, 0.35);
rect(0, 764, W, 10, C.woodDark);

// pendant lamps with a warm glow
for (const lx of [392]) {
  circle(lx, 128, 92, [255, 214, 110], 0.28);
  line(lx, 0, lx, 84, 6, C.ink);
  poly([[lx - 52, 128], [lx + 52, 128], [lx + 24, 80], [lx - 24, 80]], C.teal);
  strokePoly([[lx - 52, 128], [lx + 52, 128], [lx + 24, 80], [lx - 24, 80]], 5, C.ink);
  circle(lx, 134, 17, [255, 224, 130]);
}

// ---------- window: the cold he came in from ----------
rect(36, 64, 268, 348, C.woodDark);
rect(54, 82, 232, 312, [30, 58, 104]);
for (let i = 0; i < 46; i++) {
  const sx = 66 + ((i * 173) % 210), sy = 96 + ((i * 97) % 280);
  circle(sx, sy, 3 + (i % 3), C.white, 0.9);
}
circle(238, 138, 30, [255, 240, 190]); // moon
circle(226, 128, 26, [30, 58, 104]);
poly([[70, 394], [130, 268], [190, 394]], [18, 74, 58]); // pines
poly([[150, 394], [218, 244], [286, 394]], [22, 92, 70]);
ellipse(170, 402, 130, 26, C.white); // snowdrift on the sill
rect(162, 82, 10, 312, C.woodDark);
rect(54, 228, 232, 10, C.woodDark);

// ---------- COFFEE sign over the counter ----------
line(600, 0, 600, 52, 6, C.ink); line(940, 0, 940, 52, 6, C.ink);
rect(512, 52, 488, 138, C.tealDark);
strokePoly([[512, 52], [1000, 52], [1000, 190], [512, 190]], 7, C.ink);
cup(578, 128, 30, C.white);
steam(578, 84, 22, C.cream);
text("COFFEE", 634, 88, 9, C.cream);

// menu board (cup icon + chalk lines, no words to lean on)
rect(348, 206, 176, 218, C.ink);
rect(362, 220, 148, 190, [38, 52, 58]);
cup(436, 282, 26, C.white);
steam(436, 244, 18, C.cream);
for (let i = 0; i < 3; i++) {
  rect(384, 336 + i * 28, 104 - i * 22, 9, C.cream, 0.8);
  circle(498, 340 + i * 28, 7, C.gold);
}

// ---------- barista behind the counter ----------
circle(806, 356, 58, C.ink);
circle(806, 356, 52, C.skin2);
arc(806, 344, 52, Math.PI * 1.02, Math.PI * 1.98, 26, C.ink); // hair cap
circle(806, 292, 24, C.ink); // bun
circle(786, 356, 6, C.ink); circle(826, 356, 6, C.ink);
arc(806, 372, 22, 0.3, Math.PI - 0.3, 6, C.ink); // welcoming smile
circle(766, 380, 11, C.blush, 0.7); circle(846, 380, 11, C.blush, 0.7);
const apron: [number, number][] = [[738, 560], [876, 560], [852, 424], [760, 424]];
poly(apron, C.white); strokePoly(apron, 6, C.ink, false);
const bib: [number, number][] = [[772, 560], [842, 560], [834, 440], [780, 440]];
poly(bib, C.teal);
// her arm, holding the steaming cup out toward the queue
line(762, 452, 706, 436, 40, C.ink);
line(762, 452, 706, 436, 30, C.skin2);
cup(682, 412, 34, C.white);
steam(682, 358, 30, [120, 140, 160]);
circle(712, 440, 17, C.skin2);

// ---------- espresso machine + cups on the counter ----------
rect(884, 372, 122, 158, C.steel);
strokePoly([[884, 372], [1006, 372], [1006, 530], [884, 530]], 6, C.ink);
rect(884, 372, 122, 34, C.steelDark);
circle(912, 389, 8, C.gold); circle(946, 389, 8, C.scarf); circle(980, 389, 8, C.coatGreen);
rect(916, 446, 58, 20, C.ink); // group head
line(974, 456, 1002, 486, 11, C.ink); // portafilter handle
cup(945, 502, 17, C.white);
line(892, 430, 868, 492, 9, C.steelDark); // steam wand
for (let i = 0; i < 3; i++) cup(945 + i * 3, 348 - i * 24, 15, C.white); // stacked cups

// ---------- counter ----------
rect(700, 548, 324, 30, C.wood);
strokePoly([[700, 548], [1024, 548], [1024, 578], [700, 578]], 6, C.ink);
rect(716, 578, 308, 316, C.teal);
for (let i = 0; i < 3; i++)
  strokePoly(
    [[742 + i * 96, 612], [820 + i * 96, 612], [820 + i * 96, 856], [742 + i * 96, 856]],
    6, C.tealDark,
  );
rect(716, 578, 308, 14, C.tealDark);

// ---------- the queue: two customers, then the snowman ----------
// customer 1, at the counter, reaching for a wallet
function customer(
  x: number, headY: number, r: number, coat: RGB, skin: RGB,
  draw: () => void,
) {
  const body: [number, number][] = [
    [x - r * 1.25, 894], [x + r * 1.25, 894],
    [x + r * 0.95, headY + r * 1.15], [x - r * 0.95, headY + r * 1.15],
  ];
  poly(body, coat); strokePoly(body, 6, C.ink, false);
  rect(x - r * 0.34, headY + r * 0.72, r * 0.68, r * 0.62, skin); // neck
  circle(x, headY, r + 5, C.ink);
  circle(x, headY, r, skin);
  draw();
}
customer(618, 452, 50, C.coatBlue, C.skin, () => {
  arc(618, 442, 50, Math.PI * 1.0, Math.PI * 2.0, 30, C.beanie); // beanie
  rect(566, 410, 104, 20, C.beanie);
  strokePoly([[566, 410], [670, 410], [670, 430], [566, 430]], 5, C.ink);
  circle(618, 396, 15, C.cream); // pompom
  circle(638, 456, 6, C.ink); // eye, looking at the counter
  arc(646, 470, 16, 0.2, Math.PI * 0.62, 5, C.ink);
  arc(618, 486, 34, 0.15, Math.PI - 0.15, 17, C.hair); // beard
});
line(660, 600, 716, 540, 44, C.ink); // arm up to the counter
line(660, 600, 716, 540, 33, C.coatBlue);
circle(720, 534, 18, C.skin);

// customer 2, mid-queue, checking the time on her phone
customer(452, 486, 54, C.coatGreen, C.skin2, () => {
  arc(452, 476, 54, Math.PI * 0.95, Math.PI * 2.05, 34, C.ink); // hair
  circle(404, 440, 22, C.ink); // bun
  circle(474, 490, 6, C.ink);
  arc(480, 504, 15, 0.2, Math.PI * 0.62, 5, C.ink);
  circle(486, 512, 10, C.blush, 0.65);
  rect(420, 540, 66, 26, C.gold); // scarf
  strokePoly([[420, 540], [486, 540], [486, 566], [420, 566]], 5, C.ink);
  rect(462, 566, 24, 74, C.gold);
});
line(492, 640, 548, 596, 42, C.ink); // arm holding phone up
line(492, 640, 548, 596, 31, C.coatGreen);
rect(540, 536, 34, 58, C.ink);
rect(546, 544, 22, 42, [165, 220, 250]);
circle(550, 600, 16, C.skin2);

// ---------- the snowman, patiently last in line ----------
// melt puddle + the wet footprints he shuffled in with
ellipse(258, 922, 196, 30, C.puddle, 0.85);
ellipse(258, 918, 150, 21, [186, 226, 250], 0.9);
for (let i = 0; i < 4; i++)
  ellipse(56 + i * 44, 946 - (i % 2) * 26, 17, 8, C.puddle, 0.75);
// body: two snowballs, ink outline, cool shading on the warm side
circle(258, 742, 162, C.ink);
circle(258, 742, 154, C.white);
ellipse(330, 790, 82, 104, C.snowShade, 0.55);
ellipse(196, 668, 62, 46, C.white, 0.9);
circle(258, 472, 116, C.ink);
circle(258, 472, 108, C.white);
ellipse(316, 516, 48, 62, C.snowShade, 0.5);
// twig arms: one down, one out with the coins ready
line(150, 700, 62, 792, 15, C.twig);
line(62, 792, 34, 768, 10, C.twig);
line(62, 792, 44, 824, 10, C.twig);
line(368, 684, 446, 630, 15, C.twig);
line(446, 630, 478, 606, 10, C.twig);
line(446, 630, 484, 642, 10, C.twig);
circle(462, 612, 20, C.gold); // coins, ready
arc(462, 612, 20, 0, Math.PI * 2, 4, [180, 130, 10]);
circle(430, 640, 16, C.gold);
arc(462, 612, 11, 0, Math.PI * 2, 4, [180, 130, 10]);
// scarf
const scarfBand: [number, number][] = [
  [168, 556], [348, 556], [338, 612], [178, 612],
];
poly(scarfBand, C.scarf); strokePoly(scarfBand, 6, C.ink);
for (let i = 0; i < 4; i++) rect(196 + i * 40, 558, 15, 52, C.scarfDark, 0.8);
const scarfTail: [number, number][] = [
  [322, 604], [372, 618], [356, 742], [308, 724],
];
poly(scarfTail, C.scarf); strokePoly(scarfTail, 6, C.ink);
for (let i = 0; i < 4; i++) line(314 + i * 11, 728 - i * 2, 312 + i * 11, 756 - i * 2, 6, C.scarfDark);
// coal buttons
circle(258, 668, 13, C.ink);
circle(258, 726, 13, C.ink);
circle(258, 784, 13, C.ink);
// face: patient, eyes on the steaming cup
circle(222, 448, 13, C.ink);
circle(296, 448, 13, C.ink);
circle(227, 443, 4.5, C.white);
circle(301, 443, 4.5, C.white);
arc(222, 436, 22, Math.PI * 1.12, Math.PI * 1.78, 7, C.ink); // calm brows
arc(296, 436, 22, Math.PI * 1.12, Math.PI * 1.78, 7, C.ink);
// carrot nose, pointing hopefully at the counter
poly([[262, 472], [392, 492], [264, 502]], C.carrot);
strokePoly([[262, 472], [392, 492], [264, 502]], 5, C.ink);
line(300, 478, 302, 494, 5, C.scarfDark, 0.7);
line(336, 484, 337, 497, 5, C.scarfDark, 0.7);
// coal smile
for (let i = 0; i < 5; i++) {
  const t = i / 4;
  const a = 0.45 + t * (Math.PI - 0.9);
  circle(258 + 46 * Math.cos(a), 492 + 40 * Math.sin(a), 6.5, C.ink);
}
circle(182, 500, 17, C.blush, 0.75);
circle(328, 524, 15, C.blush, 0.75);
// one melt drip off his chin — the wait is costing him
poly([[322, 560], [312, 588], [332, 588]], C.puddle);
ellipse(322, 592, 11, 13, C.puddle);
circle(318, 588, 3.5, C.white, 0.9);

// ---------- queue rope in front of the line ----------
for (const px of [96, 428, 688]) {
  rect(px - 7, 902, 14, 92, C.gold);
  strokePoly([[px - 7, 902], [px + 7, 902], [px + 7, 994], [px - 7, 994]], 4, C.ink);
  circle(px, 894, 15, C.gold);
  ellipse(px, 998, 34, 9, C.ink);
}
for (const [x1, x2] of [[96, 428], [428, 688]] as [number, number][]) {
  let prev: [number, number] | null = null;
  for (let i = 0; i <= 28; i++) {
    const t = i / 28;
    const p: [number, number] = [x1 + (x2 - x1) * t, 902 + Math.sin(t * Math.PI) * 44];
    if (prev) line(prev[0], prev[1], p[0], p[1], 15, C.rope);
    prev = p;
  }
}

// ---------- downsample 2x -> 1024 ----------
const out = new Uint8Array(W * W * 3);
for (let y = 0; y < W; y++)
  for (let x = 0; x < W; x++) {
    const o = (y * W + x) * 3;
    for (let ch = 0; ch < 3; ch++) {
      let sum = 0;
      for (let dy = 0; dy < SS; dy++)
        for (let dx = 0; dx < SS; dx++)
          sum += buf[((y * SS + dy) * SW + (x * SS + dx)) * 3 + ch];
      out[o + ch] = Math.round(sum / (SS * SS));
    }
  }

// ---------- PNG encode (RGB, filter 0) ----------
const crcTable = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c;
}
function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++)
    c = crcTable[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Uint8Array): Uint8Array {
  const len = new Uint8Array(4);
  new DataView(len.buffer).setUint32(0, data.length);
  const body = new Uint8Array(4 + data.length);
  for (let i = 0; i < 4; i++) body[i] = type.charCodeAt(i);
  body.set(data, 4);
  const crc = new Uint8Array(4);
  new DataView(crc.buffer).setUint32(0, crc32(body));
  const all = new Uint8Array(4 + body.length + 4);
  all.set(len, 0); all.set(body, 4); all.set(crc, 4 + body.length);
  return all;
}
const ihdr = new Uint8Array(13);
const dv = new DataView(ihdr.buffer);
dv.setUint32(0, W); dv.setUint32(4, W);
ihdr[8] = 8;
ihdr[9] = 2;
const raw = new Uint8Array(W * (1 + W * 3));
for (let y = 0; y < W; y++) {
  raw[y * (1 + W * 3)] = 0;
  raw.set(out.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
}
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", new Uint8Array(0)),
]);

mkdirSync("/output", { recursive: true });
writeFileSync("/output/entry.png", png);
console.log(`Wrote /output/entry.png (${W}x${W}, ${png.length} bytes)`);
