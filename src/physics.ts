import type { Point } from './tuning';

/** Corpo quadrato sul terreno: x e y sono il centro, half è mezzo lato. */
export interface Mover extends Point { vx: number; vy: number; half: number }
export interface Solid extends Point { half: number }

const overlaps = (m: Mover, s: Solid) => Math.abs(m.x - s.x) < m.half + s.half && Math.abs(m.y - s.y) < m.half + s.half;

/** Muove il corpo un asse alla volta, così scivola lungo gli ostacoli. Restituisce true se ha urtato qualcosa. */
export function move(m: Mover, dt: number, solids: readonly Solid[], room: { width: number; depth: number }): boolean {
  let hit = false;
  const inside = solids.filter((s) => overlaps(m, s)); // chi parte già dentro un ostacolo può uscirne
  const axis = (pos: 'x' | 'y', vel: 'vx' | 'vy', size: number) => {
    m[pos] += m[vel] * dt / 1000;
    for (const s of solids) {
      if (inside.includes(s) || !overlaps(m, s)) continue;
      m[pos] = s[pos] - Math.sign(m[vel]) * (m.half + s.half);
      hit = true;
    }
    const clamped = Math.min(size - m.half, Math.max(m.half, m[pos]));
    if (clamped !== m[pos]) { m[pos] = clamped; hit = true; }
  };
  axis('x', 'vx', room.width);
  axis('y', 'vy', room.depth);
  return hit;
}
