import { Painter, random, type Pt } from './painter';
import { DOMUS, FOUNTAIN, ROOM, STELE, VINES } from './tuning';

/** Texture di paesaggio, dipinte a pixel. */
type Rnd = ReturnType<typeof random>;

const GRASS = ['#6f8a3c', '#7f9b45', '#5f7a35', '#8fa94e', '#546c30'];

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

/** Grana di pietra: tinta poi pietra per pietra. */
export function stoneTile(): HTMLCanvasElement {
  const p = new Painter(16, 16), r = random(3);
  p.rect('#cfc8b6', 0, 0, 16, 16);
  speckle(p, r, ['#e6dfcc', '#b5ad9a', '#c4bca9', '#a39b88'], 90, 0, 0, 16, 16);
  p.line('#f3ecd8', [0, 0], [15, 0]).line('#f3ecd8', [0, 1], [0, 14]).line('#8d8573', [0, 15], [15, 15]).line('#8d8573', [15, 2], [15, 15]);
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

export type BushKind = 'myrtle' | 'broom';
export function bush(kind: BushKind, seed: number): HTMLCanvasElement {
  const p = new Painter(72, 56), r = random(seed);
  const tones = kind === 'broom' ? ['#5d5a1c', '#8a7a1e', '#c79a1c', '#eebc2a', '#ffd84f', '#fff08c'] : ['#243a1c', '#33522a', '#47703a', '#5f8d47', '#86b05a', '#b5d17a'];
  foliage(p, r, 36, 36, 31, 17, tones, 1500);
  foliage(p, r, 24, 27, 17, 14, tones, 700);
  foliage(p, r, 48, 25, 18, 14, tones, 700);
  if (kind === 'myrtle') for (let i = 0; i < 16; i++) { const x = r.between(12, 60), y = r.between(16, 44); p.px('#fffaf0', [x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]).px('#f2c14e', [x, y]); }
  return p.toCanvas();
}

/** Ulivo: tronco contorto e chioma d'argento. */
export function olive(seed: number): HTMLCanvasElement {
  const p = new Painter(140, 150), r = random(seed);
  p.poly('#5d4a38', [[54, 149], [62, 128], [58, 110], [66, 92], [50, 72], [56, 68], [72, 84], [88, 62], [94, 66], [80, 94], [84, 116], [80, 132], [90, 149]]);
  for (let i = 0; i < 420; i++) { const y = r.between(74, 149), x = 70 + Math.sin(y / 9) * 3 + r.between(-10, 11); p.px(r.pick(['#7d6850', '#41332a', '#927c60', '#6b5844']), [x, y], [x + 0.6, y + 1], [x + 1, y + 2]); }
  const tones = ['#2b3a2a', '#40533a', '#586d4a', '#75895c', '#98a878', '#c3cb9c'];
  for (const [x, y, rx, ry, n] of [[70, 58, 48, 24, 2300], [34, 52, 28, 20, 1300], [106, 50, 29, 21, 1300], [52, 28, 28, 18, 1200], [86, 26, 30, 19, 1300]]) foliage(p, r, x, y, rx, ry, tones, n, 2);
  return p.toCanvas();
}

/** Quercia da sughero: tronco nudo rossastro e chioma larga. */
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


// ---- pietra e case ----

const SLABS = [['#a79f88', '#c6bea5', '#756e5c'], ['#b3aa92', '#d2c9b0', '#7d7562'], ['#998f79', '#b9af97', '#6a6352'], ['#a89a80', '#c9ba9c', '#77694f']];

/** Una lastra dal contorno irregolare, con la luce dall'alto a sinistra. yaw segue l'anello di cui fa parte. */
function slab(p: Painter, r: Rnd, cx: number, cy: number, w: number, h: number, yaw: number): void {
  const [base, light, dark] = r.pick(SLABS), c = Math.cos(yaw), s = Math.sin(yaw);
  const shape: Pt[] = Array.from({ length: 8 }, (_, i) => {
    const a = (i + 0.5 + r.between(-0.22, 0.22)) / 8 * Math.PI * 2, k = Math.min(1.2, 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))));
    return [Math.cos(a) * (w / 2 - 0.6) * k, Math.sin(a) * (h / 2 - 0.4) * k];
  });
  const put = (dx: number, dy: number, k: number): Pt[] => shape.map(([x, y]) => [cx + (x * c - y * s) * k + dx, cy + (x * s + y * c) * k + dy]);
  p.poly(dark, put(0.6, 0.9, 1)).poly(light, put(-0.4, -0.5, 0.96)).poly(base, put(0.5, 0.5, 0.86));
  for (let i = 0; i < w * h / 11; i++) p.px(r.pick([light, dark, base, base]), [cx + r.between(-w, w) * 0.34, cy + r.between(-h, h) * 0.32]);
  if (r.next() > 0.7) p.line(dark, [cx - w * 0.2, cy - h * 0.3], [cx + r.between(-4, 4), cy + h * 0.3]);
}

/** Terreno di un luogo, due pixel per unità, con un margine attorno. */
export const MARGIN = { x: 90, y: 40 };
const GROUND = { w: (ROOM.width + MARGIN.x * 2) * 2, h: (ROOM.depth + MARGIN.y * 2) * 2 };
const gx = (x: number) => (x + MARGIN.x) * 2, gy = (y: number) => (y + MARGIN.y) * 2;

/** La corte: lastre ad anelli attorno alla fontana, erba oltre i muretti. */
export function courtGround(): HTMLCanvasElement {
  const p = new Painter(GROUND.w, GROUND.h), r = random(7);
  p.rect('#748440', 0, 0, GROUND.w, GROUND.h);
  speckle(p, r, GRASS, GROUND.w * GROUND.h / 5, 0, 0, GROUND.w, GROUND.h);
  const x0 = gx(-8), x1 = gx(ROOM.width + 8), y0 = gy(-14), y1 = gy(ROOM.depth + 8);
  p.rect('#5d553f', x0, y0, x1 - x0, y1 - y0);
  speckle(p, r, ['#6d644b', '#4d4634', '#6f7a3c', '#7b7055'], 16000, x0, y0, x1 - x0 - 1, y1 - y0 - 1);
  const cx = gx(FOUNTAIN.x), cy = gy(FOUNTAIN.y);
  for (let radius = 44; radius < 380; radius += 16) {
    const n = Math.round(radius * Math.PI * 2 / r.between(23, 27)), shift = r.next();
    for (let i = 0; i < n; i++) {
      const a = (i + shift + r.between(-0.08, 0.08)) / n * Math.PI * 2, x = cx + Math.cos(a) * radius, y = cy + Math.sin(a) * radius;
      if (x < x0 + 6 || x > x1 - 6 || y < y0 + 5 || y > y1 - 5) continue;
      slab(p, r, x, y, 14.5, radius * Math.PI * 2 / n * r.between(0.86, 0.95), a);
      if (r.next() > 0.8) speckle(p, r, ['#7f9b45', '#5f7a35', '#8fa94e'], 9, x - 6, y + 4, 12, 4); // muschio nelle fughe
    }
  }
  return p.toCanvas();
}

/** La vigna: terra arata sotto i filari e un sentiero chiaro che si biforca. */
export function vineGround(): HTMLCanvasElement {
  const { w: W, h: H } = GROUND, p = new Painter(W, H), r = random(17);
  p.rect('#75863f', 0, 0, W, H);
  speckle(p, r, GRASS, W * H / 5, 0, 0, W, H);
  const wobble = (t: number, k: number) => Math.sin(t / 41 + k) * 6 + Math.sin(t / 15 + k * 2) * 3;
  const rows = [...new Set(VINES.map((v) => v.x))], all = [...rows, -44, -6 + 0, ROOM.width + 6, ROOM.width + 44];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const soil = Math.min(...all.map((v) => Math.abs(x - gx(v)))) + r.between(-5, 5);
    const across = Math.abs(y - gy(86) - wobble(x, 1)), up = Math.abs(x - gx(144) - wobble(y, 3)), path = Math.min(across - 25, up - 23) + r.between(-4, 4);
    if (path < 0) p.px(r.pick(path < -13 ? ['#cdb183', '#d8be90', '#c2a577', '#bfa172'] : ['#b89a6b', '#a98c60', '#c2a577', '#9c8258']), [x, y]);
    else if (soil < 19) p.px(r.pick(['#94714a', '#a27d53', '#85643f', '#b08a5c']), [x, y]);
  }
  for (const side of [-9, 10]) for (let x = 0; x < W; x += 1) if (r.next() > 0.25) p.px('#a5875b', [x, gy(86) + wobble(x, 1) + side], [x, gy(86) + wobble(x, 1) + side + 1]); // solchi del carro
  for (let i = 0; i < 260; i++) { const x = r.between(0, W), y = r.between(0, H); p.px('#e6d3a8', [x, y], [x + 1, y]).px('#7a6242', [x, y + 1], [x + 1, y + 1]); }
  return p.toCanvas();
}

/** Colline dietro i luoghi, un pixel per unità: prato, sentiero che sale, terra tra i filari. */
export function hillGround(w: number, d: number, path: (z: number) => number, soil: (x: number, z: number) => boolean): HTMLCanvasElement {
  const p = new Painter(w, d), r = random(29);
  for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) {
    const off = Math.abs(x - path(z)) + r.between(-1.5, 1.5);
    p.px(r.pick(off < 11 ? ['#cdb183', '#c2a577', '#d8be90'] : off < 13 ? ['#8d7a4c', '#7f9b45'] : soil(x, z) ? ['#9a784f', '#a8845a', '#8b6a45', '#7f8a45'] : GRASS), [x, z]);
  }
  return p.toCanvas();
}

export interface Opening { kind: 'door' | 'cellar' | 'window' | 'hole'; x: number; y: number; w: number; h: number }

/** Facciata in calce e pietra; x e y delle aperture partono dall'angolo in basso a sinistra, in unità di mondo. */
export function facade(w: number, h: number, seed: number, openings: Opening[]): HTMLCanvasElement {
  const W = w * 2, H = h * 2, p = new Painter(W, H), r = random(seed);
  const lime = ['#ded2b6', '#e8dec5', '#cfc2a4', '#d6c9ac', '#c6b899'], stones = [['#a89a80', '#c6b99c'], ['#b5a88c', '#d0c4a8'], ['#998b72', '#b8aa8e'], ['#bcae94', '#d8ccb2']];
  p.rect('#d9ccaf', 0, 0, W, H);
  speckle(p, r, lime, W * H / 3, 0, 0, W, H);
  const rock = (x: number, y: number, rw: number, rh: number) => { const [base, light] = r.pick(stones); p.rect('#7f735c', x, y, rw, rh).rect(base, x, y, rw - 1, rh - 1).rect(light, x, y, rw - 2, 1).rect(light, x, y, 1, rh - 2); speckle(p, r, [light, '#8d806a'], rw * rh / 14, x + 1, y + 1, rw - 3, rh - 3); };
  // la calce si è staccata a chiazze: sotto c'è la pietra
  const bare = Array.from({ length: Math.round(w / 9) }, () => ({ x: r.between(0, W), y: r.between(H * 0.2, H), size: r.between(10, 26) }));
  for (let y = 2, row = 0; y < H; y += 8, row++) for (let x = -(row % 2) * 7; x < W;) {
    const rw = Math.round(r.between(10, 18));
    if (y > H - 20 || bare.some((b) => Math.hypot(x + rw / 2 - b.x, (y - b.y) * 1.3) < b.size)) rock(x, y, rw, 8);
    x += rw;
  }
  for (let y = 0, row = 0; y < H; y += 9, row++) { const a = row % 2 ? 15 : 10; rock(0, y, a, 9); rock(W - a, y, a, 9); } // cantonali
  for (let i = 0; i < W * 0.8; i++) p.px('#a4967a', [r.between(0, W), r.between(0, 5) ** 1.3]); // ombra della gronda
  for (const o of openings) {
    const x = Math.round(o.x * 2), y = Math.round(H - (o.y + o.h) * 2), ow = Math.round(o.w * 2), oh = Math.round(o.h * 2), arched = o.kind !== 'window' && o.kind !== 'hole', rise = arched ? ow * 0.32 : 0;
    for (let k = y; k < y + oh; k += 8) { rock(x - 7, k, 8, 8); rock(x + ow - 1, k, 8, 8); }
    if (arched) for (let i = 0; i < 7; i++) { const a = Math.PI * (i + 0.5) / 7; rock(x + ow / 2 - Math.cos(a) * (ow / 2 + 3) - 4, y - Math.sin(a) * (rise + 4) - 3, 9, 8); } else rock(x - 8, y - 8, ow + 16, 8);
    if (o.kind === 'window') rock(x - 8, y + oh, ow + 16, 6);
    const fill = (tone: string, m: number) => { p.rect(tone, x + m, y, ow - m * 2, oh); if (arched) p.ellipse(tone, x + ow / 2, y, ow / 2 - m, rise - m); };
    if (o.kind === 'cellar') { fill('#1d140e', 0); for (let i = 0; i < ow * 3; i++) p.px(r.pick(['#2c1f15', '#3a291a']), [x + r.between(1, ow - 2), y + oh * r.between(0.4, 1)]); }
    else if (o.kind === 'hole') fill('#241a13', 0);
    else if (o.kind === 'door') {
      fill('#2b1b10', 0); fill('#7d5230', 1.5);
      for (let k = x + 2; k < x + ow - 2; k += 5) { p.line('#4a2e19', [k, y - rise + 3], [k, y + oh - 1]).line('#9a6a40', [k + 1, y - rise * 0.5], [k + 1, y + oh - 1]); }
      for (const k of [0.15, 0.75]) p.rect('#3a2414', x + 2, y + oh * k, ow - 4, 2);
      p.rect('#d9a640', x + ow - 7, y + oh * 0.45, 2, 3);
    } else {
      fill('#38281b', 0);
      p.rect('#e0a653', x + 2, y + 2, ow - 4, oh - 4).rect('#f6cf82', x + 3, y + 3, ow / 2 - 4, oh / 2 - 4).rect('#5a3c22', x + ow / 2 - 1, y, 2, oh).rect('#5a3c22', x, y + oh * 0.45, ow, 2);
    }
  }
  return p.toCanvas();
}

/** Assi di legno con venature. */
export function woodTile(): HTMLCanvasElement {
  const p = new Painter(32, 32), r = random(12);
  for (let y = 0; y < 32; y += 8) {
    p.rect(r.pick(['#94673c', '#875c34', '#a07243']), 0, y, 32, 8);
    for (let i = 0; i < 26; i++) { const x = r.between(0, 30), k = y + r.between(1, 7); p.line(r.pick(['#b4854f', '#6f4a28', '#7d5530']), [x, k], [x + r.between(2, 8), k]); }
    p.rect('#4f331b', 0, y + 7, 32, 1);
  }
  return p.toCanvas();
}

/** Doghe e cerchi di una botte, da avvolgere. */
export function barrelWrap(): HTMLCanvasElement {
  const p = new Painter(64, 24), r = random(14);
  for (let x = 0; x < 64; x += 4) { p.rect(r.pick(['#94673c', '#a3753f', '#835a34']), x, 0, 4, 24).rect('#4f331b', x, 0, 1, 24); }
  for (const y of [2, 7, 15, 20]) p.rect('#3b3a3c', 0, y, 64, 2).rect('#6d6c70', 0, y, 64, 1);
  return p.toCanvas();
}

export function basketWrap(): HTMLCanvasElement {
  const p = new Painter(64, 16);
  for (let y = 0; y < 16; y += 2) for (let x = 0; x < 64; x += 4) p.rect((x / 4 + y / 2) % 2 ? '#c99a56' : '#94683a', x, y, 4, 2).px('#e6bf7c', [x, y]);
  return p.toCanvas();
}

export function terracotta(): HTMLCanvasElement {
  const p = new Painter(32, 32), r = random(16);
  p.rect('#c47547', 0, 0, 32, 32);
  speckle(p, r, ['#d68a59', '#ae6239', '#cc7f50', '#b86c40'], 420, 0, 0, 31, 32);
  p.rect('#8e4a29', 0, 8, 32, 1).rect('#8e4a29', 0, 11, 32, 1);
  return p.toCanvas();
}

export function waterTile(): HTMLCanvasElement {
  const p = new Painter(64, 64), r = random(18);
  p.rect('#3c8f9c', 0, 0, 64, 64);
  for (let i = 0; i < 90; i++) { const x = r.between(0, 60), y = r.between(0, 63), w = r.between(3, 10); p.line(r.pick(['#57adb6', '#2f7c8b', '#8fd6d8', '#48a0ab']), [x, y], [x + w, y]); }
  return p.toCanvas();
}

// ---- piante ----

const VINE = ['#2c3d1a', '#3f5a22', '#567a2b', '#71993a', '#97b94c', '#c9d66c'];

/** Una vite: ceppo contorto, pampini e grappoli; ogni tanto una foglia d'autunno. */
export function vine(seed: number, autumn: boolean, leaves = VINE): HTMLCanvasElement {
  const p = new Painter(60, 62), r = random(seed);
  p.poly('#4a3525', [[27, 61], [29, 44], [25, 34], [31, 28], [34, 40], [32, 50], [34, 61]]).line('#7a5c40', [28, 60], [30, 42]).line('#7a5c40', [30, 42], [28, 34]);
  foliage(p, r, 30, 27, 25, 17, leaves, 760, 3);
  foliage(p, r, 18, 20, 15, 12, leaves, 330, 3);
  foliage(p, r, 42, 20, 15, 12, leaves, 330, 3);
  foliage(p, r, 30, 12, 13, 8, leaves, 210, 3);
  for (let i = 0; i < 12; i++) { const x = r.between(6, 52), y = r.between(8, 40), c = r.pick(autumn ? ['#c4572a', '#d98a35', '#a8391f'] : ['#dbe388', '#a9c653']); p.px(c, [x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1], [x + 2, y + 1]); }
  for (let i = 0; i < 4; i++) { // grappoli
    const x = r.between(9, 48), y = r.between(28, 38);
    for (let k = 0; k < 7; k++) for (let j = 0; j < 4 - k / 2; j++) p.px((j + k) % 3 ? '#4b2c63' : '#8d67a8', [x + j + k / 4, y + k]);
  }
  return p.toCanvas();
}

/** Tralci che scendono lungo un muro. */
export function ivy(w: number, h: number, seed: number): HTMLCanvasElement {
  const p = new Painter(w, h), r = random(seed);
  for (let i = 0; i < w / 9; i++) {
    let x = r.between(4, w - 4), y = 2;
    const end = h * r.between(0.35, 1);
    while (y < end) {
      p.px('#4d3a26', [x, y]);
      if (r.next() > 0.25) { const lx = x + r.between(-4, 4), c = r.pick(VINE.slice(1)); p.px(c, [lx, y], [lx + 1, y], [lx, y + 1], [lx + 1, y + 1], [lx - 1, y]).px('#c9d66c', [lx, y - 1]); }
      x += r.between(-0.9, 0.9); y += 1;
    }
  }
  for (let i = 0; i < w * 3; i++) { const x = r.between(1, w - 3), y = r.between(0, 9), c = r.pick(VINE.slice(1)); p.px(c, [x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]); }
  return p.toCanvas();
}

/** Gerani rossi, per i vasi e i davanzali. */
export function geranium(seed: number, w = 30): HTMLCanvasElement {
  const p = new Painter(w, 18), r = random(seed);
  foliage(p, r, w / 2, 11, w / 2 - 2, 6, VINE, w * 7, 2);
  for (let i = 0; i < w / 3.4; i++) { const x = r.between(3, w - 4), y = r.between(3, 11); p.px('#d6281f', [x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1], [x + 2, y]).px('#ff6a52', [x, y]).px('#8e1512', [x + 1, y + 2]); }
  return p.toCanvas();
}

/** Fico d'India: pale verdi una sull'altra, con i frutti. */
export function cactus(seed: number): HTMLCanvasElement {
  const p = new Painter(56, 60), r = random(seed);
  const pad = (x: number, y: number, a: number, size: number, level: number): void => {
    const tx = x + Math.sin(a) * size * 1.7, ty = y - Math.cos(a) * size * 1.7;
    for (const [tone, k, d] of [['#33502c', 1, 0.7], ['#5c8a45', 0.86, 0], ['#7fae58', 0.5, -1.6]] as const) for (let i = 0; i <= 12; i++) { const q = i / 12, w = Math.sin((0.12 + q * 0.8) * Math.PI) * size * 0.78 * k; p.ellipse(tone, x + (tx - x) * (0.5 + (q - 0.5) * k) + d, y + (ty - y) * (0.5 + (q - 0.5) * k) + d, w, w); }
    for (let i = 0; i < 9; i++) p.px('#dbe6a8', [x + (tx - x) * r.next() + r.between(-0.5, 0.5) * size, y + (ty - y) * r.next()]);
    if (level === 0) { for (const s of [-0.5, 0.1, 0.6]) p.ellipse('#a83224', tx + s * size, ty - size * 0.1, 1.8, 2.6).px('#ec7a4a', [tx + s * size, ty - size * 0.1 - 1]); return; }
    for (const s of [-1, 1]) if (r.next() > 0.12) pad(x + (tx - x) * 0.92, y + (ty - y) * 0.92, a + s * r.between(0.35, 0.8), size * 0.86, level - 1);
  };
  pad(28, 58, 0, 9.5, 2);
  pad(20, 58, -0.7, 8, 1);
  pad(37, 58, 0.75, 8, 1);
  return p.toCanvas();
}

/** Cipresso: una fiamma scura. */
export function cypress(): HTMLCanvasElement {
  const p = new Painter(20, 60), r = random(41);
  p.rect('#4a3525', 9, 52, 3, 8);
  for (let y = 54; y > 1; y--) { const w = Math.sin((y / 58) ** 0.8 * Math.PI * 0.86) * 8 + 1; for (let x = -w; x < w; x++) p.px(r.pick(x < -w * 0.2 ? ['#5f7f45', '#4a6838', '#78965a'] : ['#2f4527', '#3a5530', '#263a22']), [10 + x, y]); }
  return p.toCanvas();
}

/** Il profilo dei monti in lontananza, già velato dalla foschia. */
export function mountains(seed: number, w: number, h: number, tones: string[]): HTMLCanvasElement {
  const p = new Painter(w, h), r = random(seed), k = r.between(0, 9);
  for (let x = 0; x < w; x++) {
    const top = h * (0.42 - 0.2 * Math.sin(x / 61 + k) - 0.12 * Math.sin(x / 23 + k * 2) - 0.04 * Math.sin(x / 7 + k)) + r.between(-0.6, 0.6);
    for (let y = Math.floor(top); y < h; y++) {
      const ridge = Math.sin(x / 9 + y / 6 + Math.sin(y / 11 + k) * 2) + r.between(-0.4, 0.4);
      p.px(tones[Math.min(tones.length - 1, Math.floor((ridge + 1.4) / 2.8 * tones.length))], [x, y]);
    }
  }
  return p.toCanvas();
}

/** Lo spiazzo del nuraghe: terra battuta attorno alla porta, erba scura oltre le pietre. */
export function nuragheGround(): HTMLCanvasElement {
  const { w: W, h: H } = GROUND, p = new Painter(W, H), r = random(43), tones = ['#5c7a3a', '#6a8844', '#4e6a32', '#789650', '#476030'];
  p.rect('#5f7d3c', 0, 0, W, H);
  speckle(p, r, tones, W * H / 5, 0, 0, W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = (x - gx(144)) / 2, dy = (y - gy(66)) / 2, a = Math.atan2(dy, dx);
    const yard = Math.hypot(dx, dy * 1.25) - 88 - Math.sin(a * 5) * 7 - Math.sin(a * 9 + 1) * 4;
    const path = Math.abs(dx + Math.sin(y / 31) * 6) - 15, home = Math.hypot((x - gx(DOMUS.x + 4)) / 2, (y - gy(DOMUS.y + 8)) / 2) - 40;
    const off = Math.min(yard, y > gy(100) ? path : 99, home) + r.between(-4, 4);
    if (off < 0) p.px(r.pick(off < -9 ? ['#a08a68', '#ab9672', '#937d5d', '#b5a07c'] : ['#8a7752', '#7d7048', '#937d5d']), [x, y]);
  }
  for (let ring = 40; ring < 100; ring += 19) for (let a = 0; a < Math.PI * 2; a += 13 / ring) if (r.next() > 0.45) slab(p, r, gx(144 + Math.cos(a) * ring), gy(66 + Math.sin(a) * ring * 0.8), 15, 11, a + Math.PI / 2); // vecchio lastricato
  return p.toCanvas();
}

/** La luna piena, con i suoi mari. */
export function moon(): HTMLCanvasElement {
  const p = new Painter(48, 48), r = random(5);
  p.ellipse('#fff6dc', 24, 24, 22, 22).ellipse('#efe3c4', 26, 27, 18, 18).ellipse('#fff6dc', 22, 21, 17, 17);
  for (const [x, y, a, b] of [[17, 16, 6, 4], [29, 20, 5, 4], [22, 31, 7, 4], [34, 30, 3, 3], [12, 26, 3, 3]]) p.ellipse('#dccfae', x, y, a, b);
  speckle(p, r, ['#fff6dc', '#e8dbbb'], 60, 10, 10, 28, 28);
  return p.toCanvas();
}

/** Il bosco: foglie morte, radici, un sentiero appena visibile fino alla stele. */
export function woodGround(): HTMLCanvasElement {
  const { w: W, h: H } = GROUND, p = new Painter(W, H), r = random(71);
  p.rect('#36452f', 0, 0, W, H);
  speckle(p, r, ['#2c3a2a', '#435639', '#4f4a30', '#3a3324', '#5b5a38'], W * H / 4, 0, 0, W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = (x - gx(144)) / 2, dy = (y - gy(74)) / 2, a = Math.atan2(dy, dx), glade = Math.hypot(dx, dy * 1.3) - 74 - Math.sin(a * 6) * 6;
    const off = Math.min(glade, Math.abs(dx + Math.sin(y / 27) * 8) - 13) + r.between(-5, 5);
    if (off < 0) p.px(r.pick(off < -10 ? ['#6b5f45', '#76694c', '#5f5540', '#5c6442'] : ['#544d36', '#4b4a32', '#46502f']), [x, y]);
  }
  for (let i = 0; i < 2600; i++) { const x = r.between(0, W), y = r.between(0, H); p.px(r.pick(['#8a6a34', '#a3823f', '#6f4a2a', '#7d8a48']), [x, y], [x + 1, y], [x + 1, y + 1]); } // foglie
  for (let ring = 0; ring < 3; ring++) for (let a = 0; a < 6.28; a += 0.03) p.px('#9fb8a4', [gx(STELE.x) + Math.cos(a) * (60 + ring * 22), gy(STELE.y + 8) + Math.sin(a) * (30 + ring * 11)]);
  return p.toCanvas();
}

/** Leccio: tronco alto e chioma scura che si chiude in alto. */
export function holmOak(seed: number): HTMLCanvasElement {
  const p = new Painter(150, 230), r = random(seed), lean = r.between(-8, 8);
  p.poly('#4a4038', [[62, 229], [68, 150], [70 + lean, 80], [82 + lean, 80], [86, 150], [96, 229]]).poly('#4a4038', [[70 + lean, 110], [40, 74], [45, 70], [78 + lean, 98]]).poly('#4a4038', [[78 + lean, 112], [112, 76], [108, 70], [74 + lean, 98]]);
  for (let i = 0; i < 700; i++) { const y = r.between(84, 228), x = 76 + lean * (1 - (y - 80) / 150) + r.between(-9, 11); p.px(r.pick(['#6a5d50', '#332b26', '#7c7060', '#5b6b48']), [x, y], [x, y + 1], [x + 0.4, y + 2]); }
  const tones = ['#16241d', '#20342a', '#2d4736', '#3d5d42', '#557a50', '#7a9c62'];
  for (const [x, y, rx, ry, n] of [[75, 74, 62, 30, 3200], [36, 62, 34, 26, 1700], [114, 60, 34, 27, 1700], [75, 34, 52, 30, 3000]]) foliage(p, r, x, y, rx, ry, tones, n, 2);
  return p.toCanvas();
}

/** La stele: una spirale circondata da sette stelle, come sul pendente. */
export function spiral(): HTMLCanvasElement {
  const p = new Painter(40, 52);
  for (let t = 0; t < 15.6; t += 0.05) { const d = 1 + t * 0.72; p.px('#dffcf2', [20 + Math.cos(t) * d, 27 + Math.sin(t) * d]); }
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 - Math.PI / 2, x = 20 + Math.cos(a) * 17, y = 27 + Math.sin(a) * 20; p.px('#dffcf2', [x, y], [x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]); }
  return p.toCanvas();
}

/** Suolo di miniera: roccia, un piazzale battuto dove glade è negativo, e polvere di minerale. */
export function rockGround(seed: number, rock: string[], floor: string[], ore: string[], glade: (x: number, y: number) => number): HTMLCanvasElement {
  const { w: W, h: H } = GROUND, p = new Painter(W, H), r = random(seed);
  p.rect(rock[0], 0, 0, W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const a = x / 2 - MARGIN.x, b = y / 2 - MARGIN.y, off = glade(a, b) + r.between(-5, 5), crack = Math.sin(a / 9 + Math.sin(b / 7) * 1.8) * Math.sin(b / 8 + Math.sin(a / 13) * 2);
    p.px(off < 0 ? r.pick(off < -10 ? floor : [floor[0], rock[1]]) : Math.abs(crack) < 0.05 ? rock[2] : r.pick(rock), [x, y]);
  }
  for (let i = 0; i < 900; i++) { const x = r.between(0, W), y = r.between(0, H), n = r.next() > 0.85; p.px(n ? r.pick(ore) : r.pick(rock), [x, y], [x + 1, y], [x, y + 1]); if (n) p.px(rock[2], [x + 1, y + 1], [x, y + 2]); }
  return p.toCanvas();
}

/** Fianco di montagna scavato a gradoni. */
export function scree(w: number, d: number, seed: number, tones: string[], shrub: string[]): HTMLCanvasElement {
  const p = new Painter(w, d), r = random(seed);
  for (let y = 0; y < d; y++) for (let x = 0; x < w; x++) p.px(tones[Math.floor((Math.sin(y / 5 + Math.sin(x / 21) * 2) * 0.35 + 0.5 + r.between(-0.14, 0.14)) * tones.length) % tones.length] ?? tones[0], [x, y]);
  for (let i = 0; i < 160; i++) p.ellipse(r.pick(shrub), r.between(0, w), r.between(0, d), r.between(1, 4), r.between(1, 2.4));
  return p.toCanvas();
}

// ---- capitolo III ----

/** Acciottolato di città: file di pietre diseguali, con una guida più chiara dove path è negativo. */
export function cobbles(seed: number, size: number, stones: string[][], guide: string[][], gap: string[], path: (x: number, y: number) => number): HTMLCanvasElement {
  const { w: W, h: H } = GROUND, p = new Painter(W, H), r = random(seed);
  p.rect(gap[0], 0, 0, W, H);
  speckle(p, r, gap, W * H / 6, 0, 0, W, H);
  for (let y = 0, row = 0; y < H + size; y += size * 0.72, row++) for (let x = -(row % 2) * size * 0.5; x < W + size;) {
    const w = size * r.between(0.8, 1.35), cx = x + w / 2, cy = y + Math.sin(x / 60) * 3 + r.between(-0.6, 0.6), h = size * 0.7 - 1;
    const [base, light, dark] = r.pick(path(cx / 2 - MARGIN.x, cy / 2 - MARGIN.y) < 0 ? guide : stones), at = (k: number, dx: number, dy: number): Pt[] => Array.from({ length: 8 }, (_, i) => { const a = (i + 0.5) / 8 * Math.PI * 2; return [cx + dx + Math.sign(Math.cos(a)) * Math.min(1, Math.abs(Math.cos(a)) * 1.25) * (w / 2 - 1) * k, cy + dy + Math.sign(Math.sin(a)) * Math.min(1, Math.abs(Math.sin(a)) * 1.25) * (h / 2) * k]; });
    p.poly(dark, at(1, 0.5, 0.8)).poly(light, at(0.94, -0.3, -0.4)).poly(base, at(0.82, 0.5, 0.5));
    for (let i = 0; i < 4; i++) p.px(r.pick([light, dark, base]), [cx + r.between(-w, w) * 0.3, cy + r.between(-h, h) * 0.3]);
    x += w;
  }
  return p.toCanvas();
}

/** Una maschera appesa: ogni seme ha legno, cipiglio e segni suoi. */
export function wallMask(seed: number): HTMLCanvasElement {
  const p = new Painter(22, 28), r = random(seed * 7919), [wood, light, dark] = [['#6a4630', '#8f6344', '#2e1c14'], ['#e8dcc4', '#fff6e2', '#b09a7c'], ['#3a2a26', '#5e463c', '#120c0c'], ['#9a3a30', '#c4584a', '#5a1c1c'], ['#c09a4a', '#e6c878', '#7a5c26']][seed % 5];
  if (r.next() > 0.45) for (const s of [-1, 1]) p.poly('#d8c8a4', [[11 + s * 5, 6], [11 + s * 10, 0], [11 + s * 8, 7]]);
  p.ellipse(dark, 11, 15, 8.6, 11.6).ellipse(wood, 11, 14.6, 7.8, 10.8).ellipse(light, 8.6, 11, 3.6, 5).ellipse(wood, 9.6, 12, 3.6, 5);
  const slant = r.pick([-1, 0, 1]);
  for (const s of [-1, 1]) p.rect('#0c080a', s < 0 ? 5 : 13, 11, 4, 3).line(dark, [11 + s * 6, 9 + slant], [11 + s * 2, 9 - slant]);
  p.line(dark, [11, 12], [12, 17]).line(light, [10, 12], [10, 17]);
  if (r.next() > 0.5) p.ellipse('#0c080a', 11, 21, 3, 1.6); else p.line('#0c080a', [8, 21], [14, 21]);
  if (r.next() > 0.5) for (const s of [-1, 1]) p.line(r.pick(['#d8402e', '#ffd06a', '#5fae8a']), [11 + s * 5, 15], [11 + s * 4, 20]);
  return p.toCanvas();
}

/** Ocra rossa sulla roccia: spirali e corna di toro, come nelle domus de janas. */
export function ochre(seed: number, w: number, h: number): HTMLCanvasElement {
  const p = new Painter(w, h), r = random(seed), red = () => r.pick(['#c8503a', '#b8402e', '#d8674a']);
  for (let c = 0; c * 34 + 17 < w; c++) {
    const x = c * 34 + 17, y = h / 2;
    if (c % 2) for (let t = 0; t < 14; t += 0.05) { if (r.next() > 0.12) p.px(red(), [x + Math.cos(t) * (1 + t * 0.8), y + Math.sin(t) * (1 + t * 0.8)], [x + Math.cos(t) * (1.8 + t * 0.8), y + Math.sin(t) * (1.8 + t * 0.8)]); }
    else for (let i = 0; i < 3; i++) for (let t = 0; t <= 1; t += 0.02) for (const s of [-1, 1]) if (r.next() > 0.12) p.px(red(), [x + s * Math.sin(t * 1.9) * (13 - i * 3), y + 11 - t * 20 + i * 5], [x + s * Math.sin(t * 1.9) * (13 - i * 3), y + 12 - t * 20 + i * 5]);
  }
  return p.toCanvas();
}

/** L'avviso di ricerca: un volto riccio, tre canne e una riga rossa. */
export function wantedBill(): HTMLCanvasElement {
  const p = new Painter(18, 24);
  p.rect('#d8c69c', 0, 0, 18, 24).rect('#efe0bc', 1, 1, 16, 22).rect('#3a2418', 3, 3, 12, 2);
  for (const [x, y] of [[6, 9], [9, 8], [12, 9], [5, 12], [13, 12]]) p.ellipse('#2a1a14', x, y, 2.2, 2.2);
  p.ellipse('#c98f68', 9, 12, 3, 3.6).px('#2a1a14', [8, 12], [10, 12]).line('#8a5a2a', [4, 18], [14, 16]).line('#8a5a2a', [4, 19], [14, 18]).line('#c9261a', [3, 21], [14, 21]);
  return p.toCanvas();
}

// ---- capitolo IV ----

/** Vigna abbandonata: foglie rosse e oro. */
export const oldVine = (seed: number) => vine(seed, true, seed % 2 ? ['#3a1a12', '#6a2a1a', '#96401f', '#bf6326', '#dc9038', '#f2c45e'] : ['#33260f', '#5f4a1a', '#8a6e24', '#b8912f', '#dab64a', '#f2dc84']);

/** Prato d'autunno con la terra dei filari e i sentieri; soil, path e bank sono distanze, negative dentro. */
export function fieldGround(seed: number, soil: (x: number, y: number) => number, path: (x: number, y: number) => number, bank: (x: number, y: number) => number = () => 99): HTMLCanvasElement {
  const { w: W, h: H } = GROUND, p = new Painter(W, H), r = random(seed), DRY = ['#8a8a42', '#9c974a', '#76803c', '#b0a254', '#66703a', '#a88a48'];
  p.rect('#838440', 0, 0, W, H);
  speckle(p, r, DRY, W * H / 5, 0, 0, W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const a = x / 2 - MARGIN.x, b = y / 2 - MARGIN.y, edge = bank(a, b) + r.between(-1.4, 1.4), way = path(a, b) + r.between(-2, 2);
    if (edge < 9) p.px(r.pick(edge < 4 ? ['#5a4a38', '#66543f', '#4c3f32'] : ['#7a6a48', '#8a7a4e', '#6f7a40', '#5f7038']), [x, y]);
    else if (way < 0) p.px(r.pick(way < -5 ? ['#c4a67c', '#d0b48a', '#b89a70'] : ['#ac8e64', '#9c8058', '#b89a70']), [x, y]);
    else if (soil(a, b) + r.between(-2.5, 2.5) < 0) p.px(r.pick(['#84603e', '#926c46', '#765436', '#a07a50']), [x, y]);
  }
  for (let i = 0; i < 900; i++) { const x = r.between(0, W), y = r.between(0, H); p.px(r.pick(['#c4572a', '#d98a35', '#a8391f', '#e6b84a']), [x, y], [x + 1, y], [x, y + 1]); } // foglie cadute
  return p.toCanvas();
}

/** Uno specchio d'acqua che tiene dentro il cielo di notte. */
export function starWater(w: number, h: number, seed: number): HTMLCanvasElement {
  const p = new Painter(w, h), r = random(seed), cx = w / 2, cy = h / 2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const d = Math.hypot((x - cx) / cx, (y - cy) / cy) + Math.sin(Math.atan2(y - cy, x - cx) * 5 + seed) * 0.03;
    if (d > 0.97) continue;
    const milky = Math.exp(-((((y - cy) - (x - cx) * 0.24 + Math.sin(x / 13) * 4) / (h * 0.13)) ** 2)) + r.between(-0.2, 0.2);
    p.px(d > 0.91 ? r.pick(['#5fa0b0', '#4a8aa0']) : milky > 0.75 ? r.pick(['#4a5aa0', '#5a68b0', '#3f4f92']) : milky > 0.35 ? '#26356c' : d > 0.7 ? '#1c3a5e' : '#141f48', [x, y]);
  }
  for (let i = 0; i < w * h / 110; i++) { const a = r.between(0, 6.283), d = Math.sqrt(r.next()) * 0.88, x = cx + Math.cos(a) * d * cx, y = cy + Math.sin(a) * d * cy; p.px(r.pick(['#ffffff', '#cfe4ff', '#ffe9b0']), [x, y]); if (r.next() > 0.86) p.px('#9ab0e8', [x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]); }
  return p.toCanvas();
}

/** Scala di un pozzo sacro vista dall'alto: gradini che si stringono scendendo. */
export function wellStair(): HTMLCanvasElement {
  const p = new Painter(44, 56);
  for (let i = 0; i < 9; i++) { const half = 21 - i * 1.7, y = 54 - i * 6; p.rect(['#d8d0bc', '#c0b8a6', '#a8a294', '#8e8c86', '#747a80', '#5a6e7c', '#3f6a80', '#3a8a98', '#7af0d0'][i], 22 - half, y - 6, half * 2, 6).rect('#1c2a38', 22 - half, y - 1, half * 2, 1); }
  return p.toCanvas();
}

/** Un'anima trattenuta: poco più di un velo con un viso. */
export function soul(seed: number): HTMLCanvasElement {
  const p = new Painter(26, 58), r = random(seed * 311);
  for (let y = 12; y < 57; y++) { const half = 4.5 + (y - 12) * 0.13 + Math.sin(y / 5 + seed) * 1.2; for (let x = Math.round(13 - half); x <= 13 + half; x++) if (y < 40 || r.next() > (y - 40) / 18) p.px(Math.abs(x - 13) > half - 1.6 ? '#7fd0d8' : r.pick(['#c8eef0', '#b4e2e6', '#dcf6f6']), [x, y]); }
  p.ellipse('#7fd0d8', 13, 9, 6, 7.4).ellipse('#e6fafa', 13, 9, 5, 6.4).rect('#2f6a80', 10, 8, 2, 2).rect('#2f6a80', 15, 8, 2, 2).rect('#2f6a80', 12, 12, 3, seed % 2 ? 2 : 1);
  return p.toCanvas();
}

// ---- capitolo V ----

/** Il mare fermo visto da lontano: strisce di luce e nessuna onda. */
export function stillSea(w: number, h: number, seed: number, tones: string[], glint: string[]): HTMLCanvasElement {
  const p = new Painter(w, h), r = random(seed);
  for (let y = 0; y < h; y++) { const k = y / h; for (let x = 0; x < w; x++) p.px(tones[Math.max(0, Math.min(tones.length - 1, Math.floor((k + Math.sin(x / 70 + y / 9 + seed) * 0.07 + r.between(-0.05, 0.05)) * tones.length)))], [x, y]); }
  for (let i = 0; i < w * h / 260; i++) { const y = r.between(0, h), x = r.between(0, w), n = r.between(3, 16); p.line(r.pick(glint), [x, y], [x + n, y]); }
  return p.toCanvas();
}

/** Sabbia chiara; wet è la distanza dall'acqua, negativa dentro. */
export function sand(seed: number, wet: (x: number, y: number) => number, track: (x: number, y: number) => number = () => 99): HTMLCanvasElement {
  const { w: W, h: H } = GROUND, p = new Painter(W, H), r = random(seed);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const a = x / 2 - MARGIN.x, b = y / 2 - MARGIN.y, d = wet(a, b) + r.between(-1, 1), ripple = Math.sin(b * 0.9 + Math.sin(a / 15 + seed) * 3 + Math.sin(a / 47) * 5);
    p.px(d < 0 ? r.pick(['#8fb8b4', '#9cc4bc', '#84aeac']) : d < 3 ? r.pick(['#f4eee0', '#fffaf0']) : d < 13 ? r.pick(['#b09674', '#a68c6c', '#ba9f7c']) : track(a, b) + r.between(-2, 2) < 0 ? r.pick(['#c8ae86', '#bfa47c', '#d0b68e']) : ripple > 0.82 ? r.pick(['#c9b08a', '#d2ba94']) : r.pick(['#e2cda6', '#dcc69e', '#e8d5b0', '#d8c098']), [x, y]);
  }
  for (let i = 0; i < 420; i++) { const x = r.between(0, W), y = r.between(0, H); p.px(r.pick(['#fff8ea', '#c88a74', '#a89274', '#8a9a9a']), [x, y], [x + 1, y]); } // conchiglie e sassolini
  return p.toCanvas();
}

/** Tela da vela a bande, con i rattoppi. */
export function sailCloth(seed: number, band: string): HTMLCanvasElement {
  const p = new Painter(64, 64), r = random(seed), plain = ['#efe6d2', '#e6dcc6', '#f6eedc'];
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) p.px(x % 16 === 0 ? '#c4b698' : Math.floor(x / 16) % 2 ? r.pick([band, band, r.pick(plain)]) : r.pick(plain), [x, y]);
  for (let i = 0; i < 3; i++) { const x = r.between(6, 48), y = r.between(10, 46); p.rect('#d2b98e', x, y, 9, 8).line('#8a7452', [x, y], [x + 8, y]).line('#8a7452', [x, y + 7], [x + 8, y + 7]); }
  return p.toCanvas();
}
