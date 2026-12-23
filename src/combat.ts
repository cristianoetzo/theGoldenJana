export interface Point { x: number; y: number }

export function angleGap(a: number, b: number): number {
  return Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
}

/** Vero se il bersaglio, un cerchio, tocca l'arco della frustata. */
export function inArc(from: Point, facing: number, target: Point, targetRadius: number, radius: number, halfAngle: number): boolean {
  const dx = target.x - from.x, dy = target.y - from.y;
  const dist = Math.hypot(dx, dy);
  if (dist > radius + targetRadius) return false;
  if (dist <= targetRadius + 6) return true; // addosso alla jana: colpisce sempre
  return angleGap(Math.atan2(dy, dx), facing) <= halfAngle + Math.asin(Math.min(1, targetRadius / dist));
}

/** Aiuto alla mira: il bersaglio più vicino dentro il cono, oppure null. */
export function pickTarget<T extends Point>(from: Point, facing: number, targets: readonly T[], range: number, cone: number): T | null {
  let best: T | null = null, bestDist = range;
  for (const t of targets) {
    const dist = Math.hypot(t.x - from.x, t.y - from.y);
    if (dist <= bestDist && angleGap(Math.atan2(t.y - from.y, t.x - from.x), facing) <= cone) { best = t; bestDist = dist; }
  }
  return best;
}

/** Il rocchetto: il lancio consuma filo, le frustate a segno lo ricaricano. */
export class Reel {
  amount: number;
  constructor(readonly max: number) { this.amount = max; }
  spend(cost: number): boolean {
    if (this.amount < cost) return false;
    this.amount -= cost;
    return true;
  }
  refill(gain: number): void { this.amount = Math.min(this.max, this.amount + gain); }
}
