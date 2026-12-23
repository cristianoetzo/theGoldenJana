import { describe, expect, it } from 'vitest';
import { Reel, angleGap, inArc, pickTarget } from './combat';

const o = { x: 0, y: 0 };

describe('inArc', () => {
  it('colpisce davanti e non dietro', () => {
    expect(inArc(o, 0, { x: 30, y: 0 }, 5, 36, 1)).toBe(true);
    expect(inArc(o, 0, { x: -30, y: 0 }, 5, 36, 1)).toBe(false);
  });
  it('conta il raggio del bersaglio al limite della portata', () => {
    expect(inArc(o, 0, { x: 40, y: 0 }, 5, 36, 1)).toBe(true);
    expect(inArc(o, 0, { x: 42, y: 0 }, 5, 36, 1)).toBe(false);
  });
  it('funziona a cavallo di 180 gradi', () => {
    expect(inArc(o, Math.PI, { x: -30, y: -4 }, 5, 36, 0.5)).toBe(true);
  });
  it('colpisce chi è addosso, anche alle spalle', () => {
    expect(inArc(o, 0, { x: -8, y: 0 }, 5, 36, 1)).toBe(true);
  });
});

describe('pickTarget', () => {
  it('sceglie il più vicino dentro il cono', () => {
    const near = { x: 40, y: 5 }, far = { x: 90, y: 0 }, side = { x: 0, y: 20 };
    expect(pickTarget(o, 0, [far, side, near], 112, 0.5)).toBe(near);
  });
  it('restituisce null se nessuno è a portata', () => {
    expect(pickTarget(o, 0, [{ x: 200, y: 0 }], 112, 0.5)).toBeNull();
  });
});

describe('Reel', () => {
  it('non spende filo che non ha', () => {
    const r = new Reel(100);
    expect([r.spend(35), r.spend(35), r.spend(35)]).toEqual([true, true, false]);
    expect(r.amount).toBe(30);
  });
  it('non supera il massimo', () => {
    const r = new Reel(100);
    r.refill(50);
    expect(r.amount).toBe(100);
  });
});

it('angleGap prende la via più breve', () => {
  expect(angleGap(3.1, -3.1)).toBeCloseTo(2 * Math.PI - 6.2);
});
