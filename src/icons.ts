import { Painter } from './painter';
import type { SkillId } from './tuning';

/** Icone 15×15 dipinte a pixel. */
export type IconName = SkillId | 'scudo' | 'rotto' | 'ignoto';
const INK = '#140f16';

const DRAW: Record<IconName, (p: Painter) => void> = {
  spada: (p) => { for (const d of [0, 1]) p.line(d ? '#8f97a8' : '#eef2f8', [4 + d, 10], [11 + d, 3]); p.line('#c9cfda', [5, 11], [12, 4]).line('#d9a640', [2, 8], [6, 12]).line('#8a5a2c', [3, 11], [2, 12]).px('#ffd86a', [2, 13]); },
  filo: (p) => { p.rect('#8a5a2c', 3, 2, 9, 2).rect('#8a5a2c', 3, 11, 9, 2).rect('#c08a2a', 4, 4, 7, 7); for (const y of [4, 6, 8, 10]) p.line('#ffd86a', [4, y], [10, y]); p.line('#ffc94a', [11, 9], [13, 12]); },
  luce: (p) => { p.ellipse('#ffd86a', 7.5, 7.5, 3.4, 3.4).ellipse('#fff6c8', 7, 7, 1.8, 1.8); for (const [a, b] of [[7, 1], [7, 13], [1, 7], [13, 7], [3, 3], [11, 11], [11, 3], [3, 11]]) p.px('#ffc94a', [a, b], [a + (a > 7 ? -1 : a < 7 ? 1 : 0), b + (b > 7 ? -1 : b < 7 ? 1 : 0)]); },
  vento: (p) => { for (const [y, w] of [[4, 8], [7, 11], [10, 6]]) p.line('#a9e6e0', [1, y], [w, y]).line('#5fb3b8', [1, y + 1], [w - 2, y + 1]); p.px('#a9e6e0', [9, 3], [9, 2], [8, 1], [12, 6], [13, 5], [12, 4], [7, 11], [7, 12], [6, 13]); },
  erbe: (p) => { p.line('#6f913d', [7, 13], [7, 2]); for (const y of [3, 6, 9]) p.ellipse('#7fae58', 4.5, y + 1, 2.6, 1.5).ellipse('#9fd45a', 10.5, y, 2.6, 1.5); p.px('#d9ccff', [7, 1], [6, 2], [8, 2]); },
  difesa: (p) => { p.poly('#5f7fb0', [[2, 2], [13, 2], [13, 8], [7.5, 14], [2, 8]]).poly('#9cc0ea', [[3, 3], [7.5, 3], [7.5, 12], [3, 7.5]]); },
  scudo: (p) => { p.poly('#4f78ad', [[1, 1], [14, 1], [14, 8], [7.5, 15], [1, 8]]).poly('#7fb0e6', [[2, 2], [13, 2], [13, 7.6], [7.5, 13], [2, 7.6]]); },
  rotto: (p) => { p.poly('#7a2a22', [[1, 1], [14, 1], [14, 8], [7.5, 15], [1, 8]]).poly('#c4483a', [[2, 2], [13, 2], [13, 7.6], [7.5, 13], [2, 7.6]]).line('#ffe0c0', [8, 1], [6, 5]).line('#ffe0c0', [6, 5], [9, 8]).line('#ffe0c0', [9, 8], [7, 13]); },
  ignoto: (p) => { p.rect('#3a3230', 1, 1, 13, 13).rect('#5a4f49', 2, 2, 11, 11); p.line('#e9dcc0', [6, 4], [8, 4]).px('#e9dcc0', [5, 5], [9, 5], [9, 6], [8, 7], [7, 8], [7, 9], [7, 11]); },
};

const cache = new Map<IconName, string>();
export function icon(name: IconName, label = ''): HTMLImageElement {
  let url = cache.get(name);
  if (!url) { const p = new Painter(15, 15); DRAW[name](p); cache.set(name, url = p.outline(INK).toCanvas().toDataURL()); }
  const img = new Image();
  img.src = url; img.alt = label; img.className = 'icon';
  return img;
}
