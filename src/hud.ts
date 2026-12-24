import { shade } from './icons';

/** Cornice della battaglia: filo d'oro ritorto e una rosetta di filigrana agli angoli. 96×96, bordo di 24. */
export function frame(): string {
  const c = document.createElement('canvas'), g = c.getContext('2d')!, N = 96, gold = '#d9a040';
  c.width = c.height = N;
  const box = (inset: number, width: number, color: string, dash: number[] = []) => { g.strokeStyle = color; g.lineWidth = width; g.setLineDash(dash); g.strokeRect(inset, inset, N - inset * 2, N - inset * 2); };
  box(9, 10, '#120d14'); box(9, 5, shade(gold, -0.35)); box(9, 3, gold); box(8.4, 1.4, '#fff0b8', [4, 4]);
  box(18, 1.6, '#8f2a30', [6, 6]);
  g.setLineDash([]);
  const disc = (color: string, x: number, y: number, r: number) => { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  for (const x of [11, N - 11]) for (const y of [11, N - 11]) {
    disc('#120d14', x, y, 11); disc(shade(gold, -0.35), x, y, 9.4); disc(gold, x - 0.5, y - 0.5, 8.2);
    for (let i = 0; i < 8; i++) { const a = i / 4 * Math.PI; disc('#fff0b8', x + Math.cos(a) * 6.2, y + Math.sin(a) * 6.2, 1.3); }
    disc('#6a1418', x, y, 3.8); disc('#d8382c', x - 0.4, y - 0.4, 2.8);
  }
  return c.toDataURL();
}
