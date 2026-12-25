import { describe, expect, it } from 'vitest';
import { lean } from './input';

describe('il pad sullo schermo', () => {
  it('sta fermo se il pollice è quasi al centro', () => expect(lean(0.1, -0.1)).toEqual({ x: 0, y: 0 }));
  it('va dritto se il pollice è quasi su una croce', () => {
    expect(lean(0.8, 0.1)).toEqual({ x: 1, y: 0 });
    expect(lean(-0.1, -0.9)).toMatchObject({ y: -1 });
    expect(lean(-0.9, -0.05).x).toBe(-1);
  });
  it('va in diagonale, con la stessa velocità vicino e lontano dal centro', () => {
    for (const far of [0.3, 3]) { const d = lean(far, far); expect(d.x).toBeCloseTo(Math.SQRT1_2, 4); expect(d.y).toBeCloseTo(Math.SQRT1_2, 4); }
  });
});
