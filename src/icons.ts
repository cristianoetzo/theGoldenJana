import { Painter } from './painter';
import type { GearId, SkillId } from './tuning';

/** Icone 15×15 dipinte a pixel. */
export type IconName = SkillId | GearId | 'vita' | 'forza' | 'scudo' | 'rotto' | 'ignoto';
const INK = '#140f16';

const DRAW: Record<IconName, (p: Painter) => void> = {
  spada: (p) => { for (const d of [0, 1]) p.line(d ? '#8f97a8' : '#eef2f8', [4 + d, 10], [11 + d, 3]); p.line('#c9cfda', [5, 11], [12, 4]).line('#d9a640', [2, 8], [6, 12]).line('#8a5a2c', [3, 11], [2, 12]).px('#ffd86a', [2, 13]); },
  filo: (p) => { p.rect('#8a5a2c', 3, 2, 9, 2).rect('#8a5a2c', 3, 11, 9, 2).rect('#c08a2a', 4, 4, 7, 7); for (const y of [4, 6, 8, 10]) p.line('#ffd86a', [4, y], [10, y]); p.line('#ffc94a', [11, 9], [13, 12]); },
  luce: (p) => { p.ellipse('#ffd86a', 7.5, 7.5, 3.4, 3.4).ellipse('#fff6c8', 7, 7, 1.8, 1.8); for (const [a, b] of [[7, 1], [7, 13], [1, 7], [13, 7], [3, 3], [11, 11], [11, 3], [3, 11]]) p.px('#ffc94a', [a, b], [a + (a > 7 ? -1 : a < 7 ? 1 : 0), b + (b > 7 ? -1 : b < 7 ? 1 : 0)]); },
  vento: (p) => { for (const [y, w] of [[4, 8], [7, 11], [10, 6]]) p.line('#a9e6e0', [1, y], [w, y]).line('#5fb3b8', [1, y + 1], [w - 2, y + 1]); p.px('#a9e6e0', [9, 3], [9, 2], [8, 1], [12, 6], [13, 5], [12, 4], [7, 11], [7, 12], [6, 13]); },
  erbe: (p) => { p.line('#6f913d', [7, 13], [7, 2]); for (const y of [3, 6, 9]) p.ellipse('#7fae58', 4.5, y + 1, 2.6, 1.5).ellipse('#9fd45a', 10.5, y, 2.6, 1.5); p.px('#d9ccff', [7, 1], [6, 2], [8, 2]); },
  difesa: (p) => { p.poly('#5f7fb0', [[2, 2], [13, 2], [13, 8], [7.5, 14], [2, 8]]).poly('#9cc0ea', [[3, 3], [7.5, 3], [7.5, 12], [3, 7.5]]); },
  pane: (p) => { p.ellipse('#c98f3e', 7.5, 7.5, 6.4, 5.6).ellipse('#ecc77c', 7.2, 7, 5.6, 4.8); p.px('#a86a2a', [5, 5], [9, 4], [10, 8], [6, 9], [3, 7], [8, 7]).px('#fbe6b4', [6, 4], [4, 6], [8, 10], [11, 6]); },
  mirto: (p) => { p.rect('#8a5a2c', 6, 1, 3, 2).rect('#5a7a5a', 6, 3, 3, 3).rect('#3a1f44', 3, 6, 9, 8).rect('#6b2f74', 4, 7, 7, 6).rect('#e9dcc0', 4, 9, 7, 3).px('#4a2458', [6, 10], [8, 10], [7, 11]).px('#b98ac4', [4, 7], [4, 8]); },
  pattada: (p) => { p.poly('#dfe5ee', [[7, 8], [13, 1], [14, 3], [9, 9]]).line('#8f97a8', [8, 9], [14, 3]).line('#e9dcc0', [2, 13], [7, 8]).line('#c9b48a', [3, 13], [8, 9]).px('#d9a640', [7, 9], [2, 12]); },
  ossidiana: (p) => { p.poly('#1b1a26', [[7, 1], [12, 6], [10, 13], [5, 14], [3, 7]]).poly('#3f3d5a', [[7, 2], [8, 7], [5, 12], [4, 7]]).line('#a9b4e0', [7, 2], [8, 7]).px('#dfe6ff', [6, 5], [9, 9]); },
  votiva: (p) => { p.poly('#4f8f7a', [[4, 9], [11, 1], [13, 2], [6, 11]]).line('#8fd0b0', [5, 9], [12, 1]).line('#b87a34', [2, 8], [7, 13]).line('#e0a85a', [2, 7], [7, 12]).line('#8a5a2c', [4, 11], [2, 13]).px('#ffd86a', [1, 14]); },
  filigrana: (p) => { p.ellipse('#b87a20', 7.5, 7.5, 6, 6).ellipse('#ffd86a', 7.5, 7.5, 5, 5).ellipse('#a86a1c', 7.5, 7.5, 3.4, 3.4).ellipse('#ffe9a0', 7.5, 7.5, 1.8, 1.8); p.px('#fff6d0', [7, 2], [7, 12], [2, 7], [12, 7], [4, 4], [11, 11]).px('#c9261a', [7, 7]); },
  coccu: (p) => { p.line('#c9cfda', [7, 1], [7, 3]).ellipse('#c9cfda', 7.5, 8.5, 5.4, 5.4).ellipse('#15131c', 7.5, 8.5, 4.2, 4.2).ellipse('#4a4660', 6.2, 7, 1.4, 1.4); p.px('#ffffff', [6, 6]); },
  fede: (p) => { p.ellipse('#d9982e', 7.5, 8.5, 5.4, 5.2).ellipse('#ffe08a', 7.2, 8, 4.8, 4.6).ellipse('#7a4a14', 7.5, 8.5, 3.4, 3.2).ellipse('#2a1d16', 7.5, 8.7, 2.8, 2.6).rect('#ffd86a', 5, 2, 5, 3).px('#fff6d0', [6, 2], [8, 3]); },
  scialle: (p) => { p.poly('#1a1722', [[1, 3], [14, 3], [7.5, 13]]).poly('#2f2a3c', [[3, 4], [12, 4], [7.5, 11]]).px('#e8543a', [5, 5], [10, 5], [7, 8]).px('#ffd86a', [6, 5], [9, 5], [7, 7], [7, 9]).px('#5fae4a', [4, 6], [11, 6], [8, 8]).px('#d9b25c', [2, 5], [4, 8], [6, 12], [9, 11], [11, 8], [13, 5]); },
  mastruca: (p) => { p.poly('#8a6a44', [[3, 2], [12, 2], [14, 13], [1, 13]]).poly('#cbb084', [[4, 3], [11, 3], [12, 12], [3, 12]]).rect('#4a321e', 7, 3, 1, 10); p.px('#f0e0bc', [4, 5], [6, 7], [4, 9], [9, 5], [11, 8], [9, 10], [6, 11]).px('#94744a', [5, 6], [10, 6], [5, 10], [10, 11]); },
  vita: (p) => { p.ellipse('#d8483a', 4.8, 5.4, 3.4, 3.4).ellipse('#d8483a', 10.2, 5.4, 3.4, 3.4).poly('#d8483a', [[2, 7], [13, 7], [7.5, 14]]); p.px('#ffb0a0', [4, 4], [3, 5], [5, 4]); },
  forza: (p) => { p.poly('#ffb52e', [[7.5, 1], [13, 7], [10, 7], [10, 13], [5, 13], [5, 7], [2, 7]]).poly('#ffe08a', [[7.5, 3], [10, 6], [8, 6], [8, 12], [6, 12], [6, 6], [5, 6]]); },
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
