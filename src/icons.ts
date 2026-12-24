import type { GearId, SkillId } from './tuning';

/** Icone disegnate su una griglia di 64 e dipinte a 128×128: volume, luce dall'alto a sinistra e contorno scuro. */
export type IconName = SkillId | GearId | 'vita' | 'forza' | 'scudo' | 'rotto' | 'ignoto';
const SIZE = 64, DENSITY = 2, INK = '#120d14';
type P = [number, number];

const rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
/** k > 0 schiarisce, k < 0 scurisce. */
export const shade = (c: string, k: number) => `rgb(${rgb(c).map((v) => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))).join(' ')})`;

class Pen {
  readonly canvas = document.createElement('canvas');
  private readonly g: CanvasRenderingContext2D;
  constructor() { this.canvas.width = this.canvas.height = SIZE * DENSITY; this.g = this.canvas.getContext('2d')!; this.g.scale(DENSITY, DENSITY); this.g.lineCap = this.g.lineJoin = 'round'; }

  /** Una forma piena con il suo volume. */
  private solid(color: string, path: Path2D, bevel = 2): this {
    const { g } = this, light = g.createLinearGradient(8, 4, 54, 62);
    light.addColorStop(0, shade(color, 0.26)); light.addColorStop(0.45, color); light.addColorStop(1, shade(color, -0.36));
    g.fillStyle = light; g.fill(path);
    if (!bevel) return this;
    g.save(); g.clip(path); g.lineWidth = bevel;
    g.save(); g.translate(-bevel / 2, -bevel / 2); g.strokeStyle = shade(color, -0.5); g.globalAlpha = 0.75; g.stroke(path); g.restore();
    g.save(); g.translate(bevel / 2, bevel / 2); g.strokeStyle = shade(color, 0.6); g.globalAlpha = 0.8; g.stroke(path); g.restore();
    g.restore();
    return this;
  }
  oval(color: string, x: number, y: number, rx: number, ry = rx, turn = 0, bevel = 2): this { const p = new Path2D(); p.ellipse(x, y, rx, ry, turn, 0, 7); return this.solid(color, p, bevel); }
  poly(color: string, points: P[], bevel = 2): this { const p = new Path2D(); points.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return this.solid(color, p, bevel); }
  /** Forma dai bordi morbidi, che passa a metà fra un punto e l'altro. */
  blob(color: string, points: P[], bevel = 2): this {
    const p = new Path2D(), mid = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    p.moveTo(...mid(points.at(-1)!, points[0]));
    points.forEach((a, i) => p.quadraticCurveTo(...a, ...mid(a, points[(i + 1) % points.length])));
    return this.solid(color, p, bevel);
  }
  path(color: string, d: string, bevel = 2): this { return this.solid(color, new Path2D(d), bevel); }
  /** Un cordone: ombra, corpo e filo di luce. */
  cord(color: string, d: string, w: number): this {
    const { g } = this, p = new Path2D(d);
    for (const [c, k, off] of [[shade(color, -0.5), 1, 0], [color, 0.68, -0.05], [shade(color, 0.5), 0.24, -0.16]] as const) { g.save(); g.translate(off * w, off * w); g.strokeStyle = c; g.lineWidth = w * k; g.stroke(p); g.restore(); }
    return this;
  }
  line(color: string, d: string, w = 1.6): this { this.g.strokeStyle = color; this.g.lineWidth = w; this.g.stroke(new Path2D(d)); return this; }
  dots(color: string, r: number, ...at: P[]): this { this.g.fillStyle = color; for (const [x, y] of at) { this.g.beginPath(); this.g.arc(x, y, r, 0, 7); this.g.fill(); } return this; }
  glow(color: string, x: number, y: number, r: number): this {
    const { g } = this, c = g.createRadialGradient(x, y, 0, x, y, r), [a, b, d] = rgb(color);
    c.addColorStop(0, `rgba(${a},${b},${d},.95)`); c.addColorStop(0.4, `rgba(${a},${b},${d},.5)`); c.addColorStop(1, `rgba(${a},${b},${d},0)`);
    g.fillStyle = c; g.fillRect(x - r, y - r, r * 2, r * 2);
    return this;
  }
  /** Ripete un disegno attorno a un centro. */
  around(n: number, x: number, y: number, draw: (i: number) => void, from = 0): this {
    for (let i = 0; i < n; i++) { this.g.save(); this.g.translate(x, y); this.g.rotate(from + i / n * Math.PI * 2); draw(i); this.g.restore(); }
    return this;
  }
  /** Contorno d'inchiostro sotto a tutto. */
  inked(): HTMLCanvasElement {
    const out = document.createElement('canvas'), dark = document.createElement('canvas');
    out.width = out.height = dark.width = dark.height = SIZE * DENSITY;
    const d = dark.getContext('2d')!, g = out.getContext('2d')!;
    d.drawImage(this.canvas, 0, 0); d.globalCompositeOperation = 'source-in'; d.fillStyle = INK; d.fillRect(0, 0, dark.width, dark.height);
    for (let i = 0; i < 16; i++) g.drawImage(dark, Math.cos(i / 8 * Math.PI) * 1.9 * DENSITY, Math.sin(i / 8 * Math.PI) * 1.9 * DENSITY);
    g.drawImage(this.canvas, 0, 0);
    return out;
  }
}

/** La zirogna arrotolata: nervo, manico e quello che ha in punta. */
const whip = (p: Pen, sinew: string, handle: string, ring = '#e0ac48') => p
  .cord(sinew, 'M24 36C14 24 24 7 40 8S60 26 51 37 26 38 27 25 42 15 45 25 38 31 37 27', 6.4)
  .cord(sinew, 'M51 37C56 42 52 48 58 56', 4.4)
  .cord(handle, 'M7 58L25 38', 9.6).line(ring, 'M20.5 38.5L27 44.5', 3.4).line(ring, 'M6 55L11 60', 3.4)
  .line(shade(handle, -0.45), 'M13 47L18.5 52M16.5 43L22 48', 1.5);

const DRAW: Record<IconName, (p: Pen) => void> = {
  zirogna: (p) => whip(p, '#b98250', '#7a4a28'),
  pattada: (p) => { whip(p, '#a87848', '#efe2c0'); p.dots('#5a4a34', 1.3, [14, 52], [21, 44]); },
  ossidiana: (p) => { whip(p, '#a87848', '#7a4a28'); p.poly('#2a2840', [[54, 40], [62, 50], [56, 62], [48, 51]]).line('#b8c4f0', 'M55 43L53 51L57 58', 1.6); },
  votiva: (p) => { whip(p, '#d2a468', '#4f9a80', '#ffd86a'); p.dots('#ffd86a', 2.1, [30, 12], [46, 9], [55, 20], [54, 33]); },
  basalto: (p) => { whip(p, '#a87848', '#4a5058', '#ffb45a'); for (const [x, y] of [[19, 22], [39, 8], [55, 24], [39, 38]] as P[]) p.poly('#5c646c', [[x - 5, y - 2], [x, y - 6], [x + 5, y - 2], [x + 4, y + 4], [x - 3, y + 5]]); },
  settecode: (p) => { for (let i = 0; i < 7; i++) { const x = 10 + i * 7.6, y = 9 + Math.abs(i - 2) * 3.6; p.cord(i % 2 ? '#c89660' : '#96653c', `M25 38Q${18 + i * 4} ${26 - i} ${x} ${y}`, 4).dots('#ffd05a', 2.6, [x, y]); } p.cord('#a03038', 'M7 58L25 38', 9.6).line('#ffd86a', 'M20.5 38.5L27 44.5', 3.4).line('#ffd86a', 'M6 55L11 60', 3.4); },
  bronzo: (p) => p.cord('#7a4a28', 'M6 59L29 35', 8).poly('#cf9444', [[59, 5], [49, 34], [36, 40], [24, 28], [30, 15]]).line('#fff0b8', 'M55 9L31 33', 2).line('#7a4a1c', 'M57 9L36 38', 1.6).dots('#6ac0a0', 1.8, [44, 29], [48, 24], [33, 21]).line('#e0ac48', 'M23 34L31 42', 4),
  filo: (p) => { p.cord('#ffcf4a', 'M46 42C58 44 48 54 60 58', 3).poly('#9a6434', [[12, 7], [52, 7], [48, 16], [16, 16]]).poly('#9a6434', [[16, 48], [48, 48], [52, 57], [12, 57]]).poly('#e0a02c', [[17, 16], [47, 16], [50, 32], [47, 48], [17, 48], [14, 32]]); for (let y = 19; y < 48; y += 4.2) p.line('#ffe48a', `M${17 - Math.sin((y - 16) / 10) * 1.6} ${y + 2}Q32 ${y - 2} 48 ${y}`, 1.8); },
  luce: (p) => { p.glow('#ffd86a', 32, 32, 32).around(8, 32, 32, (i) => p.poly('#ffc940', [[-3.6, -18], [0, i % 2 ? -26 : -31], [3.6, -18]], 1)).oval('#ffd45a', 32, 32, 15).line('#fff8dc', 'M32 32C34 29 38 32 36 36S26 38 26 31 34 22 41 27', 2.6); },
  vento: (p) => p.cord('#8fdcd6', 'M5 22H38C49 22 49 7 39 8C33 8 32 15 37 16', 5.6).cord('#c8f4ee', 'M9 33H50C61 33 60 48 50 47C44 46 45 39 50 40', 5.6).cord('#6fc0c4', 'M5 44H29C39 44 38 58 29 57C24 56 24 50 28 50', 5),
  erbe: (p) => { p.cord('#7a9a48', 'M32 61C30 42 34 24 31 7', 3.6); for (const [i, y] of [52, 43, 34, 25, 16].entries()) { const w = 17 - i * 1.6; p.oval('#7fb05a', 31 - w * 0.62, y - 5, w * 0.62, 3.6, 0.5, 1.6).oval('#98cc62', 32 + w * 0.62, y - 7, w * 0.62, 3.6, -0.5, 1.6); } p.dots('#cfc0ff', 3, [31, 6], [26, 10], [36, 10]).dots('#ffffff', 1.1, [30, 5], [25, 9], [35, 9]); },
  difesa: (p) => p.path('#8a5a30', 'M32 4L56 11V32C56 47 44 56 32 61C20 56 8 47 8 32V11Z', 3).path('#5f8fc8', 'M32 10L50 15V32C50 43 41 50 32 54C23 50 14 43 14 32V15Z', 3).path('#e0ac48', 'M32 20L41 31L32 43L23 31Z').dots('#c9261a', 3.4, [32, 31]).dots('#ffe9a0', 1.8, [20, 20], [44, 20], [32, 50]),
  pietra: (p) => p.poly('#868e96', [[14, 10], [31, 5], [49, 10], [59, 30], [47, 54], [30, 60], [12, 49], [5, 27]], 3).line('#5a6068', 'M14 10L26 22L49 10M26 22L20 42L5 27M20 42L30 60M20 42L43 38L59 30M43 38L47 54', 1.4).line('#ff8a2a', 'M34 14L28 26L38 34L30 46L34 54', 4.6).line('#ffe9a0', 'M34 14L28 26L38 34L30 46L34 54', 1.8),
  occhi: (p) => p.path('#fff2d6', 'M3 33Q32 4 61 33Q32 60 3 33Z', 2).oval('#3fa89a', 32, 32, 13.5).around(12, 32, 32, () => p.line('#1f6a64', 'M0 -7.5V-12', 1.3)).oval('#101a1c', 32, 32, 6.4, 6.4, 0, 0).dots('#ffffff', 3, [27.5, 27.5]).line('#d9a640', 'M3 33Q32 4 61 33', 3.4).line('#a8742a', 'M3 33Q32 60 61 33', 2.6).line('#d9a640', 'M18 12L15 6M32 9V2M46 12L49 6', 2.4),
  nota: (p) => p.path('#5fd8bc', 'M22 46V12L52 6V40H46V18L28 22V46Z').oval('#a8fbe4', 19, 48, 9.4, 7, -0.35).oval('#a8fbe4', 43, 42, 9.4, 7, -0.35).line('#ff6a5a', 'M8 10L13 17L8 22L13 30M56 48L52 53L57 57', 2.6),
  ballu: (p) => { for (const [x, c, y] of [[13, '#d8402e', 3], [51, '#4fa67e', 3], [32, '#ffcf52', 0]] as const) p.line('#2c2430', `M${x - 4} ${44 + y}V${59}M${x + 4} ${44 + y}V${59}`, 4.4).path(c, `M${x - 7} ${24 + y}H${x + 7}L${x + 9} ${47 + y}H${x - 9}Z`).oval('#e0a878', x, 15 + y, 6.4).path('#2c2430', `M${x - 6.6} ${14 + y}Q${x} ${2 + y} ${x + 6.6} ${14 + y}Z`, 1); p.cord('#f3e6cf', 'M3 38Q13 27 22 34T42 34T61 38', 5); },
  canzone: (p) => { p.poly('#ecdcb4', [[10, 9], [50, 4], [55, 54], [14, 60]], 3); for (const y of [17, 25, 33, 41]) p.line('#9a835c', `M16 ${y + 2}L48 ${y - 2}`, 1.3); p.dots('#2a1a14', 3, [21, 24], [30, 30], [38, 18], [44, 32]).line('#2a1a14', 'M23.6 24V13M32.6 30V19M40.6 18V9M46.6 32V21', 1.6).cord('#d0301f', 'M13 52L53 13', 6); },
  gentile: (p) => p.glow('#ffe48a', 32, 20, 24).around(8, 32, 20, () => p.line('#ffd86a', 'M0 -14V-19', 2.4)).oval('#fff0b8', 32, 20, 9.4).path('#e2aa7c', 'M3 36C12 35 20 41 28 47H36C44 41 52 35 61 36C60 48 50 59 38 61H26C14 59 4 48 3 36Z', 3).line('#a8704a', 'M12 42Q22 47 28 54M52 42Q42 47 36 54M32 48V60', 1.6),
  pane: (p) => { p.oval('#dba75a', 32, 33, 28, 25, -0.1, 3).oval('#f0d08c', 30, 31, 23, 19.6, -0.1, 0); for (const [x, y, r] of [[20, 24, 4.6], [35, 19, 3.6], [42, 32, 5.2], [25, 39, 4], [36, 43, 3.2], [14, 34, 2.8]]) p.oval('#c98840', x, y, r, r * 0.8, 0.3, 1.2); p.dots('#fff0c4', 1.5, [28, 29], [19, 31], [33, 34], [45, 24], [30, 14]).line('#a86a2a', 'M55 22L46 27M50 48L42 41', 1.6); },
  mirto: (p) => p.path('#6a3278', 'M25 12H39V22C39 26 50 28 50 36V55Q50 61 44 61H20Q14 61 14 55V36C14 28 25 26 25 22Z', 3).poly('#b98450', [[25, 3], [39, 3], [38, 12], [26, 12]]).poly('#f0e2c2', [[14, 36], [50, 36], [50, 53], [14, 53]], 1.4).dots('#4a2458', 4, [28, 45], [36, 47], [33, 40.5]).dots('#c8a4dc', 1.2, [27, 44], [35, 46], [32, 39.5]).oval('#5f9a4a', 42, 41.5, 5, 2.4, -0.5, 1).line('#d9b0e8', 'M20 34V37', 2.6),
  vita: (p) => p.path('#d83a34', 'M32 60C8 42 3 30 5 19C8 6 25 4 32 17C39 4 56 6 59 19C61 30 56 42 32 60Z', 3.4).oval('#ffb8a8', 17, 19, 5.4, 3.6, -0.7, 0),
  forza: (p) => p.poly('#ffb52e', [[32, 3], [58, 31], [43, 31], [43, 60], [21, 60], [21, 31], [6, 31]], 3.4).line('#fff0b8', 'M32 11V54', 2.4),
  scudo: (p) => p.path('#c9a04a', 'M5 5H59V31C59 47 46 56 32 63C18 56 5 47 5 31Z', 2.4).path('#3f70b0', 'M10 10H54V31C54 43 43 51 32 57C21 51 10 43 10 31Z', 3.2),
  rotto: (p) => p.path('#7a4a34', 'M5 5H59V31C59 47 46 56 32 63C18 56 5 47 5 31Z', 2.4).path('#b8382e', 'M10 10H54V31C54 43 43 51 32 57C21 51 10 43 10 31Z', 3.2).line('#120d14', 'M36 4L27 21L39 31L28 44L33 62', 5.6).line('#ffd8b0', 'M34 7L25 21L37 31L26 44L31 58', 1.6),
  ignoto: (p) => p.path('#5a4c4a', 'M14 5H50Q59 5 59 14V50Q59 59 50 59H14Q5 59 5 50V14Q5 5 14 5Z', 2.6).line('#120d14', 'M23 25C23 13 43 13 42 26C41 34 32 33 32 42', 8.6).line('#f3e6cf', 'M23 25C23 13 43 13 42 26C41 34 32 33 32 42', 5).dots('#120d14', 4.8, [32, 51]).dots('#f3e6cf', 3.1, [32, 51]),
  filigrana: (p) => p.oval('#d8982e', 32, 32, 28, 28, 0, 3).around(14, 32, 32, () => p.dots('#fff0b0', 2.3, [0, -23.6])).around(7, 32, 32, () => p.oval('#ffd86a', 0, -14, 4.6, 6, 0, 1.6).dots('#8a5414', 1.7, [0, -14])).oval('#c9261a', 32, 32, 6.4).dots('#ffc0b0', 1.8, [30, 30]),
  coccu: (p) => p.cord('#c9cfda', 'M32 13V4', 4).oval('#d4dae6', 32, 37, 24, 24, 0, 3).around(18, 32, 37, () => p.dots('#7a8294', 1.4, [0, -21.4])).oval('#1c1a28', 32, 37, 18.4, 18.4, 0, 3).oval('#5a5678', 25, 30, 6, 4.2, -0.7, 0).dots('#ffffff', 1.8, [23, 28]),
  fede: (p) => p.cord('#e0a43a', 'M32 16A20 20 0 1 0 32.1 16Z', 10).around(16, 32, 36, () => p.dots('#fff0b0', 1.6, [0, -20])).path('#ffd24a', 'M20 7H44L48 16L32 26L16 16Z').dots('#fff6d0', 2, [32, 12], [25, 14], [39, 14]),
  corallo: (p) => p.line('#d9b25c', 'M4 6Q32 26 60 6', 2.6).cord('#e0482e', 'M32 17V59M32 34L17 25M17 25L15 17M17 25L10 28M32 44L48 32M48 32L49 23M48 32L56 34M32 51L22 45', 7).dots('#ffc8b8', 1.5, [30, 22], [30, 32], [46, 31], [18, 24]),
  argento: (p) => p.line('#aab2c4', 'M6 4Q14 22 30 24M58 4Q50 22 34 24', 2.8).path('#bac2d2', 'M32 21L48 32L44 52L32 61L18 53L15 34Z', 3.2).path('#5fc8f0', 'M32 31L40 38L37 49L31 53L24 47L24 38Z').dots('#ffffff', 1.9, [28, 39]),
  campanaccio: (p) => p.path('#7a4c2c', 'M21 12C21 1 43 1 43 12H37C37 7 27 7 27 12Z').path('#c8923a', 'M18 11H46L56 49H8Z', 3.4).poly('#a8742a', [[6, 48], [58, 48], [58, 54], [6, 54]]).oval('#4a3018', 32, 57, 5.4, 5).line('#fff0b0', 'M21 17L15 42', 2.6).line('#7a4c1c', 'M17 31H50', 1.6),
  corniola: (p) => { p.line('#c9a04a', 'M5 7Q8 42 32 45Q56 42 59 7', 1.8); for (let i = 0; i < 11; i++) { const a = Math.PI * (0.02 + i / 10 * 0.96), big = 3.6 + Math.sin(a) * 2; p.oval(i % 2 ? '#e8b45a' : '#c8402a', 32 + Math.cos(a) * 26, 9 + Math.sin(a) * 34, big, big, 0, 1.6); } p.path('#d04a2c', 'M32 42L40 51L32 63L24 51Z').dots('#ffc8a8', 1.5, [30, 50]); },
  destino: (p) => { p.glow('#ffd86a', 27, 32, 22); for (const y of [8, 24, 40, 56]) p.cord('#e0ac48', `M4 ${y}Q16 ${y} 27 32`, 3.4).dots('#fff2c0', 2.2, [5, y]); p.cord('#ffd86a', 'M27 32C36 26 44 38 58 30', 5.6).oval('#7af0d0', 57, 30, 6).oval('#fff2c0', 27, 32, 7).dots('#1f6a64', 2.2, [57, 30]).dots('#c98a24', 2.4, [27, 32]); },
  dono: (p) => p.glow('#ffd86a', 32, 26, 26).around(10, 32, 26, () => p.line('#ffe48a', 'M0 -21V-26', 2.6)).path('#d83a34', 'M32 47C15 35 11 26 13 18C15 9 27 8 32 17C37 8 49 9 51 18C53 26 49 35 32 47Z', 3).line('#fff2c0', 'M32 17L28 25L36 30L31 38', 3).cord('#ffcf4a', 'M31 46C24 54 42 54 33 62', 3.4).dots('#ffd0c0', 2.2, [21, 19]),
  lasu: (p) => p.line('#e0ac48', 'M8 3Q10 14 20 18M56 3Q54 14 44 18', 2.6).path('#f0b840', 'M32 24C20 4 4 10 8 22C11 32 24 30 32 24C40 30 53 32 56 22C60 10 44 4 32 24Z', 3).oval('#c9261a', 32, 23, 5.4).line('#e0ac48', 'M32 29V36', 2.6).path('#f0b840', 'M32 34L45 45L32 62L19 45Z', 3).oval('#3fa89a', 32, 46, 5.4).dots('#fff6d0', 1.6, [16, 18], [48, 18], [32, 57], [24, 45], [40, 45]),
  broccato: (p) => { p.path('#8a1f34', 'M14 6L25 9Q32 24 39 9L50 6L56 22L49 30L51 58H13L15 30L8 22Z', 3.4).path('#f3e6cf', 'M25 9Q32 24 39 9L36 24H28Z', 1); p.line('#ffd86a', 'M27 26V57M37 26V57', 2).line('#ffd86a', 'M27 32L37 39M37 32L27 39M27 44L37 51M37 44L27 51', 1.8); for (const [x, y] of [[20, 38], [44, 38], [20, 50], [44, 50], [17, 18], [47, 18]] as P[]) p.around(5, x, y, () => p.dots('#ffd86a', 1.7, [0, -2.8])).dots('#5fae8a', 1.4, [x, y]); },
  filidoro: (p) => { whip(p, '#f0b840', '#f3e6cf', '#c9261a'); p.dots('#fff6d0', 1.7, [24, 14], [40, 7], [55, 18], [53, 32], [36, 38]).glow('#ffe48a', 57, 55, 8); },
  rinascita: (p) => p.glow('#ffd86a', 32, 30, 30).path('#ffcf4a', 'M32 50C14 48 4 34 6 18C18 20 28 28 32 40C36 28 46 20 58 18C60 34 50 48 32 50Z', 3).path('#fff2c0', 'M32 46C22 36 22 18 32 6C42 18 42 36 32 46Z', 3).line('#e08a24', 'M32 14V42', 1.8).around(7, 32, 30, () => p.dots('#ffffff', 1.8, [0, -27])).cord('#e4e8f4', 'M18 57Q32 63 46 57', 3.4),
  stella: (p) => p.glow('#ffe48a', 32, 34, 28).line('#e0ac48', 'M10 3Q14 16 26 18M54 3Q50 16 38 18', 2.2).poly('#f4c64a', [[32, 12], [38, 27], [54, 25], [43, 37], [52, 51], [36, 46], [32, 62], [28, 46], [12, 51], [21, 37], [10, 25], [26, 27]], 3).oval('#e8ecf8', 32, 36, 7).dots('#6a78b8', 2.4, [32, 36]).dots('#ffffff', 1.6, [32, 18], [48, 28], [16, 28], [47, 47], [17, 47]),
  lionzu: (p) => { p.path('#e8a81c', 'M8 12Q32 0 56 12L60 40Q48 58 32 60Q16 58 4 40Z', 3.4).path('#c4541c', 'M20 26Q32 14 44 26L42 50Q32 58 22 50Z', 1.6).path('#2a1c1a', 'M24 30Q32 20 40 30L38 48Q32 53 26 48Z', 0); for (let i = 0; i < 6; i++) p.line(i % 2 ? '#fff0a8' : '#b8700c', `M${9 + i * 2.2} ${15 + i * 3}Q${6 + i * 2} 34 ${15 + i * 2.6} 50`, 1.5).line(i % 2 ? '#fff0a8' : '#b8700c', `M${55 - i * 2.2} ${15 + i * 3}Q${58 - i * 2} 34 ${49 - i * 2.6} 50`, 1.5); p.line('#fff6cc', 'M10 13Q32 3 54 13', 2.2); },
  nerbo: (p) => { whip(p, '#f6eee0', '#a8242c', '#ffcf4a'); p.path('#e8dcc4', 'M8 44C2 34 6 24 14 22C10 30 12 36 18 40Z', 2).glow('#ff9a3a', 12, 20, 9).dots('#fff2c0', 2, [13, 20]); },
  lucia: (p) => p.oval('#d4dae6', 32, 32, 28, 26, 0, 3).around(16, 32, 32, () => p.dots('#7a8294', 1.5, [0, -24.4])).oval('#e8915a', 32, 32, 21, 19, 0, 3).oval('#ffd2a4', 28, 27, 12, 9, -0.5, 0).line('#a04a24', 'M14 36C18 48 42 50 47 34S34 14 27 23S30 40 37 34', 3.2).dots('#ffffff', 2, [22, 22]),
  bisso: (p) => { p.poly('#d9a030', [[3, 8], [61, 8], [54, 50], [10, 50]], 3.4); for (let i = 0; i < 7; i++) p.line(i % 2 ? '#fff0b0' : '#a8701c', `M${8 + i * 8} 11Q${11 + i * 7} 30 ${13 + i * 6.3} 48`, 1.8); for (let i = 0; i < 9; i++) p.line('#ffdc78', `M${12 + i * 5} 50V${57 + (i % 2) * 3}`, 2); p.line('#fff6d0', 'M4 12H60', 2.4); },
  arpione: (p) => p.cord('#7a4a28', 'M6 59L34 30', 7.4).path('#b4bec8', 'M60 4L52 30L45 26L42 36L36 34L30 28L28 22L38 19L34 12Z', 2.6).line('#ffffff', 'M56 8L38 28', 1.8).cord('#d8c89a', 'M24 40C34 48 22 58 40 60', 3).line('#d8c89a', 'M22 36L29 43M25 33L32 40', 3),
  scialle: (p) => cloth(p, '#2c2638', '#e0ac48', ['#e8543a', '#5fae4a', '#ffd05a']),
  lutto: (p) => cloth(p, '#1c1a26', '#8a82a0', ['#c8442a', '#5fae8a', '#b8b0cc']),
  mastruca: (p) => { fleece(p, '#d0b488'); p.line('#5a3c22', 'M32 14V60', 3).dots('#e0ac48', 2, [32, 26], [32, 38], [32, 50]); },
  orbace: (p) => p.path('#3a3444', 'M20 6H44L50 16L58 60H6L14 16Z', 3.4).path('#28232f', 'M20 6H44L40 19H24Z').line('#a03038', 'M32 19V60', 3.4).dots('#e0ac48', 2.2, [26, 28], [26, 40], [26, 52]).line('#544c62', 'M15 30L11 56M49 30L53 56', 1.6),
  velluto: (p) => p.path('#5a3478', 'M20 6H44L60 18L53 33L47 29V59H17V29L11 33L4 18Z', 3.4).path('#f0e6d2', 'M25 6H39L32 22Z').line('#e0ac48', 'M32 22V59M25 6L32 22L39 6', 2.4).dots('#ffe08a', 2.1, [25, 32], [25, 41], [25, 50], [39, 32], [39, 41], [39, 50]),
};
function cloth(p: Pen, color: string, trim: string, flowers: string[]): void {
  p.poly(color, [[3, 10], [61, 10], [33, 54], [31, 54]], 3.4);
  for (let i = 0; i < 9; i++) { const t = i / 8, x = t < 0.5 ? 5 + t * 52 : 33 + (t - 0.5) * 52, y = t < 0.5 ? 14 + t * 80 : 54 - (t - 0.5) * 80; p.line(trim, `M${x} ${y}L${x + (t < 0.5 ? -1.4 : 1.4)} ${y + 8}`, 1.8); }
  p.line(trim, 'M3 10H61', 2.6);
  [[19, 20], [32, 19], [45, 20], [26, 30], [38, 30], [32, 41]].forEach(([x, y], i) => p.around(5, x, y, () => p.dots(flowers[i % 3], 2.1, [0, -2.9])).dots('#fff0b8', 1.4, [x, y]));
}
function fleece(p: Pen, color: string): void {
  p.path(color, 'M19 6H45L56 20L60 60H4L8 20Z', 3.4);
  for (let y = 14; y < 58; y += 7) for (let x = 12 + (y % 2) * 4; x < 56; x += 8) p.line(shade(color, y % 2 ? 0.5 : -0.35), `M${x} ${y}q3 1 1 5`, 1.5);
}

const cache = new Map<IconName, string>();
export function icon(name: IconName, label = ''): HTMLImageElement {
  let url = cache.get(name);
  if (!url) { const p = new Pen(); DRAW[name](p); cache.set(name, url = p.inked().toDataURL()); }
  const img = new Image();
  img.src = url; img.alt = label; img.className = 'icon';
  return img;
}
