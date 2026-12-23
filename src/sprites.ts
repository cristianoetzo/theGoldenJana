import { Painter } from './painter';

/** Icone dipinte a pixel. Le figure del gioco stanno in figures.ts. */
const INK = '#140f16', RED = '#dc2c1e', RED_DARK = '#9c1b18';

function heart(full: boolean): Painter {
  const p = new Painter(15, 14), main = full ? RED : '#4b463c', dark = full ? RED_DARK : '#37332b';
  p.ellipse(main, 4.7, 4.5, 3.4, 3.4).ellipse(main, 10.3, 4.5, 3.4, 3.4).poly(main, [[1.4, 5.5], [13.6, 5.5], [7.5, 13]]);
  p.line(dark, [12, 6], [8, 11]).line(dark, [13, 4], [12, 7]);
  if (full) p.px('#ffb3a4', [3, 3], [4, 3], [3, 4]);
  return p.outline(INK);
}

export const paintIcons = () => ({ heart: heart(true).toCanvas(), heartEmpty: heart(false).toCanvas() });
export type Icons = ReturnType<typeof paintIcons>;
