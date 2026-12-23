import { Painter, random, type Pt } from './painter';
import { ROOM } from './tuning';

/** Texture di paesaggio, dipinte a pixel. */
type Rnd = ReturnType<typeof random>;

const GRASS = ['#6f8a3c', '#7f9b45', '#5f7a35', '#8fa94e', '#546c30'];
const EARTH = ['#8d7657', '#7d684c', '#9a8263', '#6e5b43'];

function speckle(p: Painter, r: Rnd, tones: string[], count: number, x0: number, y0: number, w: number, h: number): void {
  for (let i = 0; i < count; i++) { const x = r.between(x0, x0 + w), y = r.between(y0, y0 + h); p.px(r.pick(tones), [x, y], [x + 1, y]); }
}

/** Prato ripetibile per tutto ciò che sta fuori dalla stanza. */
export function grassTile(): HTMLCanvasElement {
  const p = new Painter(128, 128), r = random(5);
  p.rect('#6a8439', 0, 0, 128, 128);
  speckle(p, r, GRASS, 5200, 0, 0, 128, 128);
  for (let i = 0; i < 260; i++) { const x = r.between(0, 126), y = r.between(4, 127); p.line(r.pick(['#93ae52', '#7f9b45', '#50682d']), [x, y], [x + r.between(-1, 1), y - 3]); }
  return p.toCanvas();
}

/** Terreno della stanza, due pixel per unità, con un margine attorno. */
export const MARGIN = { x: 120, y: 40 };
export function roomGround(): HTMLCanvasElement {
  const M = MARGIN.y * 2, W = (ROOM.width + MARGIN.x * 2) * 2, H = ROOM.depth * 2 + M * 2;
  const p = new Painter(W, H), r = random(7);
  p.rect('#6a8439', 0, 0, W, H);
  speckle(p, r, GRASS, W * H / 4, 0, 0, W, H);

  // terra battuta: una fascia dal bordo mosso, dove passa il lastricato
  const mid = M + ROOM.depth, wave = (x: number, k: number) => Math.sin(x / 47 + k) * 7 + Math.sin(x / 17 + k * 2) * 4;
  for (let x = 0; x < W; x++) {
    const top = mid - 62 + wave(x, 1), low = mid + 60 + wave(x, 4);
    for (let y = Math.floor(top); y < low; y++) if (Math.min(y - top, low - y) > r.between(0, 9)) p.px(r.pick(EARTH), [x, y]);
  }
  for (let i = 0; i < 26; i++) { // chiazze di terra nel prato
    const cx = r.between(0, W), cy = r.between(0, H), size = r.between(10, 34);
    for (let j = 0; j < size * size; j++) { const a = r.between(0, 6.28), d = Math.sqrt(r.next()) * size; p.px(r.pick(EARTH), [cx + Math.cos(a) * d * 1.6, cy + Math.sin(a) * d * 0.7]); }
  }

  // lastricato: pietre a più lati, con la luce dall'alto a sinistra
  const paving = [['#8d8f7c', '#b4b59c', '#5f6254'], ['#7f8272', '#a5a78f', '#555849'], ['#9a9884', '#c0bda2', '#69695a']];
  for (let row = 0, y = mid - 44; row < 5; row++, y += 18) {
    for (let x = -r.between(0, 20); x < W;) {
      const w = r.between(20, 40), h = r.between(14, 18), edge = row === 0 || row === 4;
      const cx = x + w / 2, cy = y + 9 + r.between(-1.5, 1.5) + wave(x, 2) * 0.3;
      x += w;
      if (edge && r.next() < 0.5) continue;
      const [base, light, dark] = r.pick(paving);
      const shape: Pt[] = Array.from({ length: 8 }, (_, i) => {
        const a = (i + r.between(-0.25, 0.25)) / 8 * Math.PI * 2, k = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
        return [Math.cos(a) * (w / 2 - 1) * Math.min(k, 1.24), Math.sin(a) * (h / 2) * Math.min(k, 1.24)];
      });
      const put = (dx: number, dy: number, k: number): Pt[] => shape.map(([sx, sy]) => [cx + sx * k + dx, cy + sy * k + dy]);
      p.poly('#3d3626', put(1, 2, 1.04)).poly(dark, put(0.5, 0.8, 1)).poly(light, put(-0.5, -0.6, 0.97)).poly(base, put(0.5, 0.5, 0.86));
      for (let i = 0; i < w * h / 12; i++) p.px(r.pick([light, dark, base]), [cx + r.between(-w, w) * 0.36, cy + r.between(-h, h) * 0.34]);
      if (r.next() > 0.6) { const a: Pt = [cx + r.between(-6, 6), cy - h * 0.35]; p.line(dark, a, [a[0] + r.between(-4, 4), cy]).line(dark, [a[0], cy], [a[0] + r.between(-5, 5), cy + h * 0.35]); }
      if (r.next() > 0.55) speckle(p, r, ['#6f8a3c', '#5f7a35'], 14, cx - w / 2, cy + h / 3, w * 0.6, 4);
    }
  }
  return p.toCanvas();
}

/** Grana di pietra: tinta poi pietra per pietra. */
export function stoneTile(): HTMLCanvasElement {
  const p = new Painter(16, 16), r = random(3);
  p.rect('#cfc8b6', 0, 0, 16, 16);
  speckle(p, r, ['#e6dfcc', '#b5ad9a', '#c4bca9', '#a39b88'], 90, 0, 0, 16, 16);
  p.line('#f3ecd8', [0, 0], [15, 0]).line('#f3ecd8', [0, 1], [0, 14]).line('#8d8573', [0, 15], [15, 15]).line('#8d8573', [15, 2], [15, 15]);
  return p.toCanvas();
}

/** Intonaco con zoccolo di pietra, porta e finestre. */
export function houseFront(seed: number, doorTone: string, shutter: string): HTMLCanvasElement {
  const p = new Painter(112, 64), r = random(seed);
  p.rect('#e6d3a8', 0, 0, 112, 64);
  speckle(p, r, ['#f2e2bb', '#d8c394', '#cdb583', '#eddcb4'], 1300, 0, 0, 112, 64);
  for (let i = 0; i < 16; i++) { // pietre a vista
    const x = r.between(0, 100), y = r.between(4, 46), w = r.between(7, 12);
    p.rect('#7d6f56', x, y, w, 5).rect(r.pick(['#b09c78', '#a18e6c', '#bfab86']), x + 0.6, y + 0.4, w - 1.5, 4);
  }
  for (let row = 0; row < 3; row++) for (let x = -(row % 2) * 6; x < 112;) { const w = r.between(8, 14); p.rect('#5f5442', x, 49 + row * 5, w, 5).rect(r.pick(['#a08f70', '#8f7f62', '#b19f7d']), x, 49 + row * 5, w - 1, 4).rect('#c5b28d', x, 49 + row * 5, w - 2, 1); x += w; }
  p.rect('#6b5d47', 46, 24, 22, 40).ellipse('#6b5d47', 57, 24, 11, 9).rect('#bca985', 48, 25, 18, 39).ellipse('#bca985', 57, 25, 9, 7);
  p.rect(doorTone, 50, 27, 14, 37).ellipse(doorTone, 57, 27, 7, 6);
  for (const x of [53, 57, 61]) p.line('#2a2019', [x, 24], [x, 63]);
  p.rect('#2a2019', 50, 36, 14, 1).rect('#2a2019', 50, 52, 14, 1).px('#ffc94a', [61, 46], [62, 46], [61, 47]);
  for (const x of [14, 82]) {
    p.rect('#6b5d47', x, 20, 16, 20).rect('#ffd98a', x + 2, 22, 12, 16).rect('#fff1c0', x + 3, 23, 4, 6).rect('#5a4128', x + 7, 22, 2, 16).rect('#5a4128', x + 2, 29, 12, 2);
    for (const sx of [x - 6, x + 16]) { p.rect(shutter, sx, 20, 6, 20); for (let y = 22; y < 39; y += 3) p.rect('#1f3a3c', sx + 1, y, 4, 1); }
    for (let i = 0; i < 26; i++) p.px(r.pick(['#e0456a', '#f08aa8', '#5fae4a', '#3f7d35', '#d8304e']), [x + r.between(0, 16), 40 + r.between(0, 4)]);
  }
  return p.toCanvas();
}

/** Coppi sardi: file di tegole curve. */
export function roofTile(): HTMLCanvasElement {
  const p = new Painter(64, 64), r = random(9);
  p.rect('#7a3a22', 0, 0, 64, 64);
  for (let y = 0; y < 64; y += 8) for (let x = 0; x < 64; x += 8) {
    const base = r.pick(['#c56a3c', '#b65c34', '#d27b48', '#a9532f', '#cc8a52']);
    p.rect(base, x, y, 7, 7).rect('#e8a067', x + 1, y, 2, 6).rect('#8e4427', x + 5, y, 2, 7).rect('#5f2c1a', x, y + 7, 7, 1);
    if (r.next() > 0.86) p.rect('#8b8f55', x + 1, y + 2, 4, 3); // lichene
  }
  return p.toCanvas();
}

/** Massa di foglioline: scura in basso a destra, dorata dove batte il sole. */
function foliage(p: Painter, r: Rnd, cx: number, cy: number, rx: number, ry: number, tones: string[], count: number, leaf = 2): void {
  p.ellipse(tones[0], cx, cy, rx * 0.93, ry * 0.93);
  const leaves = Array.from({ length: count }, () => { const a = r.between(0, 6.283), d = Math.sqrt(r.next()); return { x: Math.cos(a) * d, y: Math.sin(a) * d }; });
  leaves.sort((a, b) => b.y - a.y);
  for (const l of leaves) {
    const lit = (-l.x * 0.55 - l.y * 0.8 + 1) / 2 + r.between(-0.2, 0.2);
    const tone = tones[Math.max(0, Math.min(tones.length - 1, Math.floor(lit * tones.length)))];
    const x = cx + l.x * rx, y = cy + l.y * ry;
    p.px(tone, [x, y]);
    for (let k = 1; k < leaf; k++) p.px(tone, [x + k, y], [x + k - 1, y + 1]);
  }
}

export type BushKind = 'rosemary' | 'myrtle' | 'broom';
export function bush(kind: BushKind, seed: number): HTMLCanvasElement {
  const p = new Painter(72, 56), r = random(seed);
  if (kind === 'rosemary') {
    p.ellipse('#2c3d20', 36, 42, 27, 12).ellipse('#33482a', 36, 34, 24, 15);
    for (let i = 0; i < 150; i++) {
      const depth = i / 150, a = r.between(-1, 1), y = 28 + depth * 25, tall = r.between(12, 21), x = 36 + a * 28 * Math.sqrt(1 - (depth * 1.7 - 1) ** 2 * 0.7);
      const c = r.pick(depth < 0.4 ? ['#3f5c31', '#4a6b39'] : ['#567c42', '#4a6b39', '#668f4c']), lean = a * 7 + r.between(-2, 2);
      for (let k = 0; k < tall; k++) { const cx = x + lean * (k / tall), cy = y - k, tone = k > tall * 0.55 ? '#93b765' : c; p.px(tone, [cx, cy]); if (k % 2) p.px(tone, [cx + 1, cy]).px(c, [cx - 1, cy]); }
      if (r.next() > 0.68) { const fy = y - tall * r.between(0.5, 0.95), fx = x + lean * 0.6; p.px('#f7f3ff', [fx, fy], [fx + 1, fy]).px('#b9aee8', [fx, fy + 1]); }
    }
  } else {
    const tones = kind === 'broom' ? ['#5d5a1c', '#8a7a1e', '#c79a1c', '#eebc2a', '#ffd84f', '#fff08c'] : ['#243a1c', '#33522a', '#47703a', '#5f8d47', '#86b05a', '#b5d17a'];
    foliage(p, r, 36, 36, 31, 17, tones, 1500);
    foliage(p, r, 24, 27, 17, 14, tones, 700);
    foliage(p, r, 48, 25, 18, 14, tones, 700);
    if (kind === 'myrtle') for (let i = 0; i < 16; i++) { const x = r.between(12, 60), y = r.between(16, 44); p.px('#fffaf0', [x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]).px('#f2c14e', [x, y]); }
  }
  return p.toCanvas();
}

/** Sughera: tronco nudo rossastro e chioma larga. */
export function corkOak(seed: number): HTMLCanvasElement {
  const p = new Painter(140, 150), r = random(seed);
  p.poly('#7a5340', [[60, 149], [64, 100], [58, 70], [66, 70], [72, 92], [82, 66], [90, 68], [80, 104], [82, 149]]);
  for (let i = 0; i < 260; i++) { const y = r.between(74, 148), x = r.between(61, 81); p.px(r.pick(['#96694f', '#553a2c', '#86604a']), [x, y], [x, y + 1]); }
  p.poly('#8c7b62', [[58, 70], [66, 70], [70, 90], [63, 96]]).line('#b08a6c', [65, 100], [62, 146]);
  const tones = ['#25381e', '#34512a', '#486b36', '#648a42', '#8cad52', '#c0cf6c'];
  for (const [x, y, rx, ry, n] of [[70, 62, 50, 26, 2600], [36, 50, 30, 24, 1700], [104, 48, 31, 24, 1700], [70, 30, 40, 26, 2300]]) foliage(p, r, x, y, rx, ry, tones, n, 3);
  return p.toCanvas();
}

export function tuft(seed: number): HTMLCanvasElement {
  const p = new Painter(22, 18), r = random(seed);
  for (let i = 0; i < 15; i++) {
    const x = 11 + r.between(-7, 7), tall = r.between(6, 17), lean = (x - 11) * 0.5 + r.between(-2, 2), tone = r.pick(['#8fb04c', '#a9c65e', '#6f913d', '#5b7a34']);
    for (let k = 0; k < tall; k++) p.px(k > tall * 0.7 ? '#c6da7c' : tone, [x + lean * (k / tall) ** 2, 17 - k]);
  }
  return p.toCanvas();
}

export function flowers(seed: number, petal: string, heart: string): HTMLCanvasElement {
  const p = new Painter(22, 18), r = random(seed);
  for (let i = 0; i < 5; i++) {
    const x = 3 + i * 4 + r.between(-1, 1), y = r.between(3, 10);
    p.line('#6f913d', [x, y], [x, 17]).px('#8fb04c', [x + 1, 13], [x - 1, 14]);
    p.px(petal, [x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1], [x - 1, y - 1], [x + 1, y - 1]).px(heart, [x, y]);
  }
  return p.toCanvas();
}

/** Vaso di terracotta e giare per dare vita al fondo. */
export function jar(): HTMLCanvasElement {
  const p = new Painter(24, 30);
  p.ellipse('#a9532f', 12, 18, 9, 10).ellipse('#cc7a48', 10, 16, 6, 8).rect('#a9532f', 7, 4, 10, 5).rect('#e09a62', 7, 4, 10, 2).line('#7a3a22', [4, 19], [20, 19]).line('#f0b880', [7, 12], [6, 18]);
  return p.outline('#4a2415').toCanvas();
}
