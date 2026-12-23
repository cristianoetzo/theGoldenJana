import { Painter, type Pt } from './painter';

const INK = '#140f16';
const C = {
  white: '#f8f6f0', fold: '#d3d4de', shade: '#a6a8ba',
  skin: '#d9a074', skinDark: '#b57850', hair: '#221512', lip: '#a5483f',
  red: '#dc2c1e', redLight: '#f2573f', redDark: '#9c1b18',
  black: '#221f2a', pleat: '#3b3745', pleatLight: '#514c5e',
  green: '#45a13a', greenLight: '#6cc455', greenDark: '#2b7030',
  gold: '#ffc94a', goldDark: '#c08a2a', purple: '#7463c6', blue: '#2f62c8', rose: '#e0456a', leaf: '#5fae4a',
};

/** Passo: 0 ferma, 1 e 3 un piede avanti, 2 e 4 passaggio. */
const STEPS = [0, 1, 2, 3, 4];
const sway = (step: number) => (step === 1 ? -1 : step === 3 ? 1 : 0);

function shoes(p: Painter, left: number, right: number, step: number): void {
  const lift = (on: boolean) => (on ? 2 : 0);
  for (const [x, up] of [[left, lift(step === 3)], [right, lift(step === 1)]]) {
    p.ellipse('#2e2326', x, 58 - up, 3.4, 2).px(C.gold, [x - 1, 57 - up], [x, 57 - up]);
  }
}

/** Gonna plissettata con l'orlo rosso, comune a tutte le viste. */
function skirt(p: Painter, x0: number, x1: number, h0: number, h1: number): void {
  p.poly(C.black, [[x0, 32], [x1, 32], [h1, 57], [h0, 57]]);
  const n = 9;
  for (let i = 1; i < n; i++) {
    const k = i / n;
    p.line(i % 3 === 0 ? C.pleatLight : C.pleat, [x0 + (x1 - x0) * k, 33], [h0 + (h1 - h0) * k, 55]);
  }
  p.line(C.red, [h0 + 1, 56], [h1 - 1, 56]);
}

const flower = (p: Painter, x: number, y: number) =>
  p.px(C.rose, [x, y], [x + 1, y], [x, y - 1]).px(C.gold, [x + 1, y - 1]).px(C.leaf, [x - 1, y], [x + 2, y - 1]);

function pouch(p: Painter, x: number, y: number): void {
  p.line(C.goldDark, [x + 2, y - 5], [x + 2, y]);
  p.ellipse(C.goldDark, x + 2.5, y + 3.5, 3.5, 4).ellipse(C.black, x + 2.5, y + 4, 2.3, 2.8).rect(C.gold, x, y, 5, 2).px(C.rose, [x + 2, y + 4], [x + 2, y + 5]).px(C.leaf, [x + 1, y + 5]);
}

/** Manica rossa ricamata con il gomito in fuori e la mano sul fianco. dir: -1 a sinistra, 1 a destra. */
function sleeve(p: Painter, cx: number, dir: number): void {
  const at = (x: number, y: number): Pt => [cx + dir * x, y];
  p.ellipse(C.white, cx + dir * 14.5, 33, 3.5, 3).ellipse(C.fold, cx + dir * 14.5, 34.5, 2.5, 1.4);
  p.poly(C.red, [at(6, 21), at(11, 21), at(18, 30), at(14, 33), at(8, 27)]);
  p.line(C.redLight, at(10, 22), at(16, 29));
  p.poly(C.black, [at(17, 30), at(14, 34), at(8, 34), at(8, 31), at(13, 30)]);
  p.px(C.white, at(14, 31), at(12, 32), at(10, 32)).px(C.purple, at(13, 32), at(11, 32));
  p.px(C.gold, at(13, 27), at(14, 28), at(12, 28), at(13, 29), at(11, 26)).px(C.blue, at(13, 28)).px(C.white, at(12, 27));
  p.ellipse(C.skin, cx + dir * 8, 32.5, 2, 1.8);
}

function atzaraDown(step: number): Painter {
  const p = new Painter(48, 62), s = sway(step);
  shoes(p, 20, 28, step);
  skirt(p, 17, 31, 9 + s, 39 + s);
  // grembiule: bordo verde, filetto d'oro e fiori ricamati
  p.poly(C.green, [[16, 33], [19, 33], [16 + s, 52], [11 + s, 52]]).poly(C.green, [[29, 33], [32, 33], [37 + s, 52], [32 + s, 52]]);
  p.poly(C.green, [[13 + s, 49], [35 + s, 49], [37 + s, 54], [11 + s, 54]]);
  p.line(C.greenLight, [16, 34], [12 + s, 52]).line(C.greenDark, [12 + s, 53], [36 + s, 53]).line(C.greenDark, [31, 34], [35 + s, 51]);
  p.line(C.gold, [19, 34], [16 + s, 48]).line(C.gold, [28, 34], [31 + s, 48]).line(C.gold, [16 + s, 48], [31 + s, 48]);
  for (const x of [18, 22, 26]) flower(p, x + s, 46);
  flower(p, 18 + s, 42); flower(p, 28 + s, 42);
  // camicia, corpetto viola, risvolti neri
  p.poly(C.white, [[18, 21], [30, 21], [30, 30], [18, 30]]);
  p.line(C.fold, [21, 24], [21, 29]).line(C.fold, [27, 24], [27, 29]).line(C.shade, [24, 23], [24, 29]).px(C.fold, [23, 24], [25, 25], [23, 26], [25, 27], [23, 28]);
  p.line(C.purple, [18, 22], [20, 30]).line(C.purple, [29, 22], [27, 30]);
  sleeve(p, 24, -1); sleeve(p, 24, 1);
  p.poly(C.black, [[15, 21], [18, 21], [19, 30], [16, 30]]).poly(C.black, [[30, 21], [33, 21], [32, 30], [29, 30]]);
  p.px(C.gold, [17, 24]).px(C.rose, [17, 25], [30, 24]).px(C.leaf, [16, 24], [31, 25]).px(C.gold, [30, 25]);
  p.rect(C.blue, 40, 28, 3, 2).px(C.blue, [40, 30], [42, 30]).px('#5f8ff0', [41, 28]);
  // fascia verde e le due falde ricamate
  for (const x of [20.5, 27.5]) p.ellipse(C.red, x, 34, 4, 4).ellipse(C.gold, x, 34, 3, 3).ellipse(C.rose, x, 34.5, 1.5, 1.5);
  p.rect(C.green, 17, 29, 14, 5).line(C.greenLight, [18, 30], [28, 30]).line(C.greenDark, [18, 32], [30, 32]);
  p.px(C.skin, [16, 31], [17, 31], [17, 32], [31, 31], [30, 31], [30, 32]).px(C.gold, [30, 31]);
  pouch(p, 32, 37);
  // copricapo bianco: la falda grande a sinistra, la punta a destra
  p.poly(C.white, [[8, 2], [16, 5], [22, 1], [29, 1], [41, 7], [38, 18], [32, 23], [17, 23], [10, 21]]);
  p.poly(C.fold, [[10, 5], [15, 7], [15, 20], [11, 20]]).line(C.shade, [16, 6], [16, 18]).line(C.shade, [10, 20], [15, 18]);
  p.poly(C.fold, [[40, 8], [33, 11], [32, 20], [37, 17]]).line(C.shade, [40, 7], [32, 10]).line(C.shade, [32, 11], [32, 18]);
  p.line(C.fold, [23, 2], [18, 7]);
  p.ellipse(C.hair, 24, 12, 7, 7.5).ellipse(C.skin, 24, 13.5, 6, 7);
  p.line(C.skinDark, [28, 10], [28, 16]).px(C.skinDark, [27, 17], [24, 15], [24, 14]);
  p.line(C.hair, [20, 10], [22, 10]).line(C.hair, [25, 10], [27, 10]); // sopracciglia
  p.px(C.white, [20, 12], [25, 12]).rect(C.hair, 21, 12, 1, 2).rect(C.hair, 26, 12, 1, 2).px(C.hair, [22, 12], [27, 12]);
  p.px(C.lip, [22, 17], [23, 17], [24, 17], [25, 17], [23, 18], [24, 18]);
  p.poly(C.white, [[16, 17], [20, 19], [24, 20], [28, 19], [32, 17], [31, 23], [17, 23]]).line(C.fold, [19, 21], [29, 21]).line(C.shade, [21, 22], [28, 22]);
  p.px(C.gold, [21, 23], [22, 24], [23, 24], [24, 24], [25, 24], [26, 23], [23, 25], [24, 25]);
  return p.outline(INK);
}

function atzaraUp(step: number): Painter {
  const p = new Painter(48, 62), s = sway(step);
  shoes(p, 20, 28, step);
  skirt(p, 17, 31, 9 + s, 39 + s);
  p.line(C.goldDark, [12 + s, 51], [36 + s, 51]).line(C.gold, [13 + s, 50], [35 + s, 50]);
  p.poly(C.red, [[15, 21], [33, 21], [31, 31], [17, 31]]).line(C.redDark, [24, 22], [24, 30]).line(C.redLight, [18, 22], [19, 28]);
  sleeve(p, 24, -1); sleeve(p, 24, 1);
  p.rect(C.blue, 5, 28, 3, 2).px(C.blue, [5, 30], [7, 30]);
  p.line(C.black, [17, 28], [31, 28]).px(C.gold, [21, 26], [23, 25], [25, 25], [27, 26]).px(C.blue, [22, 26], [26, 26]);
  p.rect(C.green, 17, 29, 14, 5).line(C.greenLight, [18, 30], [28, 30]).line(C.greenDark, [18, 32], [30, 32]);
  pouch(p, 11, 37);
  p.poly(C.white, [[7, 7], [19, 1], [26, 1], [32, 5], [40, 2], [38, 21], [30, 24], [24, 27], [18, 24], [10, 18]]);
  p.poly(C.fold, [[33, 7], [38, 5], [37, 20], [33, 21]]).poly(C.fold, [[20, 15], [28, 15], [24, 25]]);
  p.line(C.shade, [32, 6], [32, 20]).line(C.shade, [19, 13], [23, 25]).line(C.shade, [29, 13], [25, 25]).line(C.fold, [9, 8], [18, 14]).line(C.fold, [22, 3], [22, 10]);
  return p.outline(INK);
}

function atzaraSide(step: number): Painter {
  const p = new Painter(48, 62), s = sway(step);
  shoes(p, 22 - s * 2, 28 + s * 2, step);
  skirt(p, 18, 30, 11 + s, 37 + s);
  p.poly(C.green, [[27, 33], [31, 33], [37 + s, 54], [30 + s, 54]]).poly(C.green, [[24 + s, 49], [35 + s, 49], [36 + s, 54], [24 + s, 54]]);
  p.line(C.greenLight, [30, 34], [35 + s, 52]).line(C.gold, [27, 34], [30 + s, 48]).line(C.gold, [24 + s, 48], [30 + s, 48]).line(C.goldDark, [13 + s, 51], [23 + s, 51]);
  flower(p, 26 + s, 46); flower(p, 27 + s, 42);
  p.poly(C.white, [[25, 21], [31, 23], [32, 30], [25, 30]]).line(C.fold, [30, 24], [30, 29]);
  p.poly(C.red, [[17, 21], [26, 21], [27, 31], [17, 31]]).line(C.black, [26, 21], [28, 30]).line(C.black, [27, 21], [29, 30]).line(C.purple, [28, 22], [30, 30]);
  p.ellipse(C.red, 28.5, 34, 3.5, 4).ellipse(C.gold, 28.5, 34, 2.5, 3).px(C.rose, [28, 35], [29, 35]);
  p.rect(C.green, 17, 29, 15, 5).line(C.greenLight, [18, 30], [30, 30]).line(C.greenDark, [18, 32], [31, 32]);
  // braccio: gomito indietro, mano sul fianco
  p.ellipse(C.white, 13, 33, 3.5, 3).ellipse(C.fold, 13, 34.5, 2.5, 1.4);
  p.poly(C.red, [[18, 21], [24, 22], [18, 32], [11, 30]]).line(C.redLight, [18, 22], [13, 29]).line(C.redDark, [23, 24], [18, 31]);
  p.poly(C.black, [[10, 30], [17, 30], [23, 31], [22, 34], [12, 34]]).px(C.white, [14, 31], [16, 32], [18, 32]).px(C.purple, [15, 32], [17, 32]);
  p.px(C.gold, [16, 26], [15, 27], [17, 27], [16, 28], [14, 28]).px(C.blue, [16, 27]).ellipse(C.skin, 24, 32.5, 2, 1.8);
  pouch(p, 19, 37);
  // viso di profilo, poi il copricapo che scende sulla nuca
  p.ellipse(C.skin, 28, 13.5, 6, 7).px(C.skin, [34, 14], [34, 15]).poly(C.hair, [[22, 5], [31, 6], [26, 10], [24, 16], [22, 16]]);
  p.line(C.hair, [29, 10], [31, 10]).rect(C.hair, 31, 12, 1, 2).px(C.white, [30, 12]).px(C.lip, [31, 17], [32, 17]).line(C.skinDark, [26, 12], [27, 17]);
  p.poly(C.white, [[7, 8], [18, 1], [28, 1], [38, 7], [31, 7], [25, 10], [24, 17], [31, 20], [29, 24], [19, 24], [9, 23]]);
  p.poly(C.fold, [[9, 11], [15, 9], [16, 22], [10, 21]]).line(C.shade, [16, 8], [17, 22]).line(C.shade, [36, 7], [27, 5]).line(C.fold, [20, 4], [21, 18]).line(C.shade, [21, 22], [29, 22]).line(C.fold, [23, 20], [30, 21]);
  p.px(C.gold, [29, 24], [30, 24], [30, 25]);
  return p.outline(INK);
}

function fly(up: boolean): Painter {
  const p = new Painter(30, 22), wing = '#e9eef6', vein = '#a9b4cc';
  for (const d of [-1, 1]) {
    const x = (n: number) => 15 + d * n;
    if (up) p.poly(wing, [[x(2), 9], [x(6), 1], [x(12), 1], [x(13), 5], [x(5), 11]]).line(vein, [x(3), 9], [x(11), 3]);
    else p.poly(wing, [[x(2), 9], [x(13), 8], [x(14), 12], [x(10), 14], [x(4), 12]]).line(vein, [x(3), 10], [x(12), 11]);
  }
  p.ellipse('#4d3f74', 15, 13, 5, 6).ellipse('#6f5da0', 14, 12, 3.4, 4).line('#33284f', [11, 14], [18, 14]).line('#33284f', [12, 17], [17, 17]).px('#a895d8', [13, 10], [14, 10]);
  p.ellipse('#e23a2c', 12, 7.5, 2.4, 2.4).ellipse('#e23a2c', 18, 7.5, 2.4, 2.4).px('#ffb0a0', [11, 6], [17, 6]);
  p.line(INK, [15, 19], [15, 21]).line(INK, [10, 17], [8, 20]).line(INK, [20, 17], [22, 20]);
  return p.outline(INK);
}

function devil(step: number): Painter {
  const p = new Painter(34, 38), skin = '#d4502c', light = '#f07a45', dark = '#97301f', bone = '#ece0c4', boneDark = '#b8a47c';
  const up = (on: boolean) => (on ? 2 : 0);
  p.poly(dark, [[12, 27], [16, 27], [15, 35 - up(step === 2)], [11, 35 - up(step === 2)]]).poly(dark, [[18, 27], [22, 27], [23, 35 - up(step === 1)], [19, 35 - up(step === 1)]]);
  p.rect('#3a2320', 10, 34 - up(step === 2), 5, 2).rect('#3a2320', 19, 34 - up(step === 1), 5, 2); // zoccoli
  p.line(dark, [23, 27], [29, 30]).line(dark, [29, 30], [30, 26]).px(light, [30, 25], [29, 25], [31, 25]); // coda
  p.ellipse(skin, 17, 24, 7, 6).ellipse(light, 16, 23, 3.5, 3.5).ellipse('#5b3426', 17, 28, 6.5, 2.6);
  for (let i = 0; i < 6; i++) p.px('#7d4a33', [12 + i * 2, 28 + i % 2]);
  p.poly(skin, [[10, 21], [5, 26], [7, 29], [12, 25]]).poly(skin, [[24, 21], [29, 24], [27, 28], [22, 25]]).px(light, [7, 26], [26, 25]);
  p.poly(bone, [[10, 11], [5, 8], [3, 2], [6, 3], [9, 6], [13, 8]]).poly(bone, [[24, 11], [29, 8], [31, 2], [28, 3], [25, 6], [21, 8]]);
  p.line(boneDark, [5, 7], [10, 10]).line(boneDark, [29, 7], [24, 10]);
  p.ellipse(skin, 17, 14, 8.5, 7).ellipse(light, 15, 11, 4, 2.5).poly(skin, [[9, 14], [5, 13], [9, 18]]).poly(skin, [[25, 14], [29, 13], [25, 18]]);
  p.poly('#ffe98a', [[11, 12], [15, 14], [15, 16], [12, 16]]).poly('#ffe98a', [[23, 12], [19, 14], [19, 16], [22, 16]]);
  p.rect(INK, 13, 14, 2, 2).rect(INK, 19, 14, 2, 2).line(dark, [10, 11], [15, 13]).line(dark, [24, 11], [19, 13]);
  p.rect('#4a1512', 12, 18, 10, 2).px(C.white, [12, 18], [14, 18], [16, 18], [18, 18], [20, 18], [21, 18]).px(dark, [16, 16], [18, 16]);
  p.poly('#3a2320', [[15, 20], [19, 20], [17, 24]]); // pizzetto
  return p.outline(INK);
}

function hook(): Painter {
  const p = new Painter(30, 36);
  p.poly('#77705f', [[4, 34], [6, 14], [10, 4], [17, 1], [23, 6], [26, 20], [27, 34]]);
  p.poly('#968d77', [[6, 30], [8, 14], [11, 6], [16, 3], [14, 12], [10, 30]]).poly('#575143', [[20, 6], [23, 8], [26, 22], [27, 34], [21, 34], [23, 20]]);
  p.line('#454034', [13, 25], [16, 29]).line('#454034', [16, 29], [15, 33]).px('#454034', [9, 20], [10, 21], [21, 12], [8, 27]);
  p.ellipse('#4d6b39', 8, 32, 4, 2.4).ellipse('#628548', 7, 31, 2, 1.4).ellipse('#4d6b39', 23, 33, 3, 1.8).px('#628548', [12, 4], [13, 3], [14, 3]);
  p.ellipse(C.goldDark, 15.5, 17, 6, 6).ellipse(C.gold, 15, 16.5, 5.4, 5.4).ellipse('#2c281f', 15.5, 17, 3, 3).px('#fff3c0', [12, 13], [13, 12], [11, 14]);
  return p.outline(INK);
}

function heart(full: boolean): Painter {
  const p = new Painter(15, 14), main = full ? C.red : '#4b463c', dark = full ? C.redDark : '#37332b';
  p.ellipse(main, 4.7, 4.5, 3.4, 3.4).ellipse(main, 10.3, 4.5, 3.4, 3.4).poly(main, [[1.4, 5.5], [13.6, 5.5], [7.5, 13]]);
  p.line(dark, [12, 6], [8, 11]).line(dark, [13, 4], [12, 7]);
  if (full) p.px('#ffb3a4', [3, 3], [4, 3], [3, 4]);
  return p.outline(INK);
}

export function paintSprites(): Record<string, HTMLCanvasElement> {
  const sprites: Record<string, Painter> = {
    fly0: fly(true), fly1: fly(false), devil0: devil(0), devil1: devil(1), devil2: devil(2), hook: hook(), heart: heart(true), heartEmpty: heart(false),
  };
  for (const step of STEPS) {
    sprites[`atzara-down${step}`] = atzaraDown(step);
    sprites[`atzara-up${step}`] = atzaraUp(step);
    sprites[`atzara-side${step}`] = atzaraSide(step);
  }
  return Object.fromEntries(Object.entries(sprites).map(([key, painter]) => [key, painter.toCanvas()]));
}
