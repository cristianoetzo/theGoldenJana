/** Atzara quando rinasce: lo stesso disegno, con i capelli d'argento, gli occhi d'ambra e la veste color notte e oro. */
const TOPS = [[0, 0], [128, 0], [256, 0], [384, 0], [0, 216], [128, 216], [256, 216], [384, 216], [0, 432]];
/** Le ciocche di ogni vista: da dove scendono (x0, x1, y), dove arrivano, e quante sono. */
const LOCKS = [[35, 45, 50, 28, 41, 112, 10], [70, 81, 52, 72, 88, 112, 12], [170, 182, 48, 162, 176, 112, 11], [199, 206, 53, 204, 214, 110, 8], [292, 313, 48, 284, 306, 114, 16], [424, 458, 46, 418, 452, 116, 24], [32, 82, 260, 26, 86, 332, 36], [160, 212, 260, 156, 214, 332, 38], [300, 340, 260, 298, 342, 332, 30], [438, 468, 262, 444, 474, 330, 20], [36, 57, 480, 28, 50, 542, 16]];
const EYES = [[50, 35], [60, 35], [191, 36], [203, 36], [328, 34], [427, 250], [73, 467]];
const SILVER = [[236, 240, 255], [198, 206, 232], [164, 172, 206]];

export function silver(from: CanvasImageSource, width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const g = canvas.getContext('2d')!;
  g.drawImage(from, 0, 0);
  const image = g.getImageData(0, 0, width, height), d = image.data;
  const put = (x: number, y: number, c: number[], k = 1) => { if (x >= 0 && x < width) d.set([c[0] * k, c[1] * k, c[2] * k, 255], (y * width + x) * 4); };
  /** row è l'altezza nel disegno: la testa sta in alto. */
  const dye = (x: number, y: number, row: number) => {
    const at = (y * width + x) * 4, [r, gr, b, a] = d.subarray(at, at + 4);
    if (a < 128) return;
    const light = (r * 0.3 + gr * 0.59 + b * 0.11) / 255, high = Math.max(r, gr, b), mix = (c: number[], k: number) => [r, gr, b].map((v, i) => v + (c[i] - v) * k);
    put(x, y, row < 48 && light < 0.24 && r < gr * 1.5 + 14 ? mix([150, 158, 190], 0.8)
      : high < 78 && row > 56 ? [r * 0.6 + 34, gr * 0.6 + 30, b * 0.9 + 66]
      : r > 120 && gr < 70 && b < 60 ? mix([255, 190, 90], 0.28)
      : gr > r * 1.12 && gr > b * 1.15 ? [light < 0.35 ? 70 + light * 520 : 252, light < 0.38 ? 44 + light * 430 : 214, 40 + light * 150]
      : mix([255, 240, 205], 0.16));
  };
  for (const [tx, ty] of TOPS) for (let y = 0; y < 216; y++) for (let x = 0; x < 128; x++) dye(tx + x, ty + y, y);
  for (let y = 522; y < 560; y++) for (let x = 130; x < 280; x++) dye(x, y, 100);
  for (let y = 432; y < 470; y++) for (let x = 140; x < 262; x++) dye(x, y, 100);
  for (const [a, b, y0, c, e, y1, n] of LOCKS) for (let i = 0; i < n; i++) {
    const k = i / (n - 1), x0 = a + (b - a) * k, x1 = c + (e - c) * k, top = y0 + (i * 5) % 6, low = Math.floor(y1 - (i * 7) % 17 + Math.abs(k - 0.5) * 10);
    for (let y = top; y <= low; y++) {
      const t = (y - top) / (low - top), x = Math.round(x0 + (x1 - x0) * t ** 0.8 + Math.sin(t * 4 + x0 * 0.12) * 2.2), tint = t > 0.93 ? [255, 224, 150] : SILVER[i % 3];
      put(x, y, tint);
      if (t < 0.8) put(x + 1, y, tint, 0.88);
    }
  }
  for (const [x, y] of EYES) for (const i of [0, 1]) for (const j of [0, 1]) put(x + i, y + j, [255, 176, 46]);
  g.putImageData(image, 0, 0);
  return canvas;
}
