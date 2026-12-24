import type { Solid } from './physics';
import { ROOM, WALK, type Point } from './tuning';

/**
 * Gli enigmi dei capitoli dal secondo al settimo: ognuno usa il Canto imparato in quello prima.
 * - lumi (Memoria): un'eco accende le lanterne in ordine, e Atzara la imita.
 * - massi (Coraggio): due massi da spingere sulle lastre incise.
 * - vero (Verità): tra tante fiamme una sola non trema mai.
 * - guida (Compassione): le voci perdute seguono chi le tocca, ma scappano se Atzara è inseguita.
 * - filo (Libertà): un filo solo tocca tutti i pali senza incrociarsi, dal primo all'ultimo.
 * - dono (Sacrificio): i cristalli si accendono con un po' di vita e si spengono presto.
 */
export type TrialPlan =
  | { kind: 'lumi'; spots: Point[]; order: number[] }
  | { kind: 'massi'; spots: Point[]; marks: Point[]; reset: Point }
  | { kind: 'vero'; spots: Point[]; rounds: number }
  | { kind: 'guida'; spots: Point[]; to: Point }
  | { kind: 'filo'; spots: Point[] }
  | { kind: 'dono'; spots: Point[]; time: number };
/** right: un passo giusto; wrong: si ricomincia; move: un masso scivola; done: risolto. */
export type TrialNews = 'right' | 'wrong' | 'move' | 'done';

export const BLOCK = 8;
const STEP = 16, PUSH = 0.22, SLIDE = 60, GHOST = 68, HELP = 3;
const far = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const side = (a: Point, b: Point, c: Point) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
/** Due tratti di filo si incrociano davvero, non solo ai capi. */
export const cross = (a: Point, b: Point, c: Point, d: Point) => side(a, b, c) * side(a, b, d) < -1e-6 && side(c, d, a) * side(c, d, b) < -1e-6;

export class Trial {
  /** Ostacoli che l'enigma mette nel luogo; i massi si muovono. */
  readonly solids: Solid[];
  /** Quali punti sono accesi, e quanto manca perché si spengano (solo per i cristalli). */
  readonly lit: number[];
  /** I pali già toccati dal filo, nell'ordine. */
  thread: number[] = [];
  /** L'eco che mostra la strada; le voci perdute, dove sono e chi segue Atzara. */
  ghost: Point | null = null;
  readonly souls: (Point & { mode: 'lost' | 'near' | 'safe' })[] = [];
  /** La fiamma vera, e se in questo momento le false tremano. */
  truth = 0;
  blink = false;
  slips = 0;
  done = false;
  private got = 0;
  private time = 0;
  private touching = -1;
  private walk = { leg: 0, wait: 2 };
  private push = 0;
  private slide: { block: number; to: Point } | null = null;
  private pressed: number[] = [];

  constructor(readonly plan: TrialPlan, private readonly room: readonly Solid[], private readonly start: Point, private readonly random: () => number = Math.random) {
    this.lit = plan.spots.map(() => 0);
    this.solids = plan.kind === 'massi' ? [...plan.spots.map((s) => ({ ...s, half: BLOCK })), { ...plan.reset, half: 4 }] : plan.kind === 'guida' ? [{ ...plan.to, half: 5 }] : plan.spots.map((s) => ({ ...s, half: 4 }));
    if (plan.kind === 'guida') this.souls = plan.spots.map((s) => ({ ...s, mode: 'lost' as const }));
    if (plan.kind === 'vero') this.truth = this.pick();
  }

  /** Quanto è fatto e quanto in tutto. */
  get progress(): [number, number] {
    const { plan } = this;
    if (plan.kind === 'vero') return [this.got, plan.rounds];
    if (plan.kind === 'filo') return [this.thread.length, plan.spots.length];
    if (plan.kind === 'guida') return [this.souls.filter((s) => s.mode === 'safe').length, plan.spots.length];
    if (plan.kind === 'massi') return [this.pressed.length, plan.marks.length];
    return [this.lit.filter((l) => l > 0).length, plan.spots.length];
  }
  /** Dopo qualche errore l'enigma fa vedere il passo seguente: nessuno resta bloccato. */
  get helped(): number {
    const { plan } = this;
    if (this.done || this.slips < HELP) return -1;
    if (plan.kind === 'lumi') return plan.order[this.got];
    if (plan.kind === 'vero') return this.truth;
    if (plan.kind === 'filo') return solveThread(plan.spots, this.thread)[this.thread.length] ?? -1;
    return -1;
  }
  /** Il filo tra l'ultimo palo e Atzara passa sopra un altro tratto. */
  tangled(to: Point): boolean {
    const { spots } = this.plan, t = this.thread;
    return t.length > 1 && t.slice(1, -1).some((_, i) => cross(spots[t[i]], spots[t[i + 1]], spots[t[t.length - 1]], to)) ;
  }

  /** `chased` è vero se un nemico sta inseguendo Atzara. */
  update(dt: number, p: Point, input: Point, chased: boolean): TrialNews | null {
    if (this.done) return null;
    this.time += dt;
    const news = this.step(dt, p, input, chased);
    if (news === 'wrong') this.slips++;
    if (news === 'done') { this.done = true; this.ghost = null; this.blink = false; }
    return news;
  }

  /** Il punto appena toccato, una volta sola finché Atzara non se ne allontana. */
  private touch(p: Point): number {
    const near = this.plan.spots.findIndex((s, i) => far(s, p) < WALK.stone + (this.touching === i ? 5 : 0)), fresh = near !== this.touching;
    this.touching = near;
    return fresh ? near : -1;
  }
  private pick(): number { const n = this.plan.spots.length; return (this.truth + 1 + Math.floor(this.random() * (n - 1))) % n; }

  private step(dt: number, p: Point, input: Point, chased: boolean): TrialNews | null {
    const { plan } = this;
    if (plan.kind === 'massi') return this.shove(plan, dt, p, input);
    if (plan.kind === 'guida') return this.lead(plan, dt, p, chased);
    const at = this.touch(p);
    if (plan.kind === 'lumi') {
      if (at >= 0 && !this.lit[at]) {
        if (plan.order[this.got] !== at) { this.lit.fill(0); this.got = 0; this.walk = { leg: 0, wait: 1.2 }; return 'wrong'; }
        this.lit[at] = 1; this.ghost = null;
        return ++this.got === plan.order.length ? 'done' : 'right';
      }
      if (!this.got) this.haunt(plan, dt);
      return null;
    }
    if (plan.kind === 'vero') {
      this.blink = this.time % 1.9 > 1.5;
      if (at < 0) return null;
      const right = at === this.truth;
      this.got = right ? this.got + 1 : Math.max(0, this.got - 1);
      if (this.got === plan.rounds) return 'done';
      this.truth = this.pick(); this.time = 0;
      return right ? 'right' : 'wrong';
    }
    if (plan.kind === 'filo') {
      if (at === 0 && this.thread.length > 1) { this.thread = [0]; return 'move'; } // tornando al palo d'oro si riavvolge il filo
      if (at < 0 || this.thread.includes(at)) return null;
      const last = plan.spots.length - 1;
      if (!this.thread.length) { if (at) return null; this.thread = [0]; return 'right'; } // si parte dal palo d'oro
      if (this.tangled(plan.spots[at]) || (at === last && this.thread.length < last)) { this.thread = []; return 'wrong'; }
      this.thread.push(at);
      return this.thread.length > last ? 'done' : 'right';
    }
    // i cristalli: tutti accesi insieme
    let out = false;
    const long = plan.time * (this.slips >= HELP ? 1.6 : 1);
    this.lit.forEach((l, i) => { if (l > 0 && (this.lit[i] = Math.max(0, l - dt / long)) === 0) out = true; });
    if (at >= 0 && !this.lit[at]) { this.lit[at] = 1; return this.lit.every((l) => l > 0) ? 'done' : 'right'; }
    if (out && !this.lit.some((l) => l > 0)) return 'wrong';
    return null;
  }

  /** L'eco cammina da una lanterna all'altra, poi aspetta e ricomincia. */
  private haunt({ spots, order }: Extract<TrialPlan, { kind: 'lumi' }>, dt: number): void {
    const w = this.walk;
    if ((w.wait -= dt) > 0) return;
    if (w.leg >= order.length) { this.ghost = null; this.walk = { leg: 0, wait: 3 }; return; }
    this.ghost ??= { x: this.start.x, y: this.start.y - 14 };
    const goal = spots[order[w.leg]], d = far(this.ghost, goal), go = Math.min(d, GHOST * dt);
    if (d < 2) { w.leg++; w.wait = 0.7; return; }
    this.ghost = { x: this.ghost.x + (goal.x - this.ghost.x) / d * go, y: this.ghost.y + (goal.y - this.ghost.y) / d * go };
  }

  private lead({ spots, to }: Extract<TrialPlan, { kind: 'guida' }>, dt: number, p: Point, chased: boolean): TrialNews | null {
    let news: TrialNews | null = null, before = p;
    this.souls.forEach((s, i) => {
      if (s.mode === 'lost') {
        const d = far(s, spots[i]);
        if (d > 1) { const go = Math.min(d, 90 * dt); s.x += (spots[i].x - s.x) / d * go; s.y += (spots[i].y - s.y) / d * go; } // torna dove si era persa
        else if (!chased && far(s, p) < WALK.stone + 2) { s.mode = 'near'; news ??= 'right'; }
      } else if (s.mode === 'near') {
        if (chased) { s.mode = 'lost'; news = 'wrong'; return; }
        const d = far(s, before), go = Math.max(0, d - 15) * Math.min(1, dt * 7);
        if (d > 0) { s.x += (before.x - s.x) / d * go; s.y += (before.y - s.y) / d * go; }
        before = s;
        if (far(p, to) < WALK.exit + 6) { const a = i * Math.PI * 2 / spots.length; Object.assign(s, { mode: 'safe', x: to.x + Math.cos(a) * 11, y: to.y + Math.sin(a) * 7 }); news = 'right'; }
      }
    });
    return this.souls.every((s) => s.mode === 'safe') ? 'done' : news;
  }

  private shove({ spots, marks, reset }: Extract<TrialPlan, { kind: 'massi' }>, dt: number, p: Point, input: Point): TrialNews | null {
    const blocks = this.solids.slice(0, spots.length);
    if (this.slide) {
      const b = blocks[this.slide.block], { to } = this.slide, d = far(b, to), go = Math.min(d, SLIDE * dt);
      if (d > 0.01) Object.assign(b, { x: b.x + (to.x - b.x) / d * go, y: b.y + (to.y - b.y) / d * go });
      if (d - go > 0.01) return null;
      Object.assign(b, to); this.slide = null;
      const before = this.pressed.length;
      this.pressed = marks.flatMap((m, i) => (blocks.some((k) => far(k, m) < 1) ? [i] : []));
      return this.pressed.length === marks.length ? 'done' : this.pressed.length > before ? 'right' : null;
    }
    if (far(p, reset) < WALK.stone && blocks.some((b, i) => far(b, spots[i]) > 1)) { blocks.forEach((b, i) => Object.assign(b, { x: spots[i].x, y: spots[i].y })); this.pressed = []; return 'wrong'; }
    const flat = Math.abs(input.x) >= Math.abs(input.y), dir = flat ? { x: Math.sign(input.x), y: 0 } : { x: 0, y: Math.sign(input.y) };
    const i = input.x || input.y ? blocks.findIndex((b) => { const dx = b.x - p.x, dy = b.y - p.y; return flat ? Math.abs(dy) < BLOCK + 2 && dx * dir.x > 0 && Math.abs(dx) < BLOCK + 7 : Math.abs(dx) < BLOCK + 2 && dy * dir.y > 0 && Math.abs(dy) < BLOCK + 7; }) : -1;
    if (i < 0) { this.push = 0; return null; }
    if ((this.push += dt) < PUSH) return null;
    this.push = 0;
    const to = { x: blocks[i].x + dir.x * STEP, y: blocks[i].y + dir.y * STEP };
    if (!this.fits(to, i)) return null;
    this.slide = { block: i, to };
    return 'move';
  }
  /** Un masso ci sta: né muri, né altri massi, né il bordo, dove poi non si potrebbe più spingere. */
  fits(to: Point, i: number): boolean {
    return to.x >= BLOCK + 12 && to.y >= BLOCK + 12 && to.x <= ROOM.width - BLOCK - 12 && to.y <= ROOM.depth - BLOCK - 12
      && ![...this.room, ...this.solids.filter((_, n) => n !== i)].some((s) => Math.abs(s.x - to.x) < s.half + BLOCK - 0.5 && Math.abs(s.y - to.y) < s.half + BLOCK - 0.5);
  }
}

/** Un ordine che tocca tutti i pali, dal primo all'ultimo, senza incrociare il filo. Vuoto se da qui non si può più. */
export function solveThread(spots: readonly Point[], from: readonly number[] = [0]): number[] {
  const last = spots.length - 1, path = from.length ? [...from] : [0];
  const go = (): boolean => {
    if (path.length > last) return true;
    for (let n = 1; n <= last; n++) {
      if (path.includes(n) || (n === last && path.length < last)) continue;
      const a = spots[path[path.length - 1]];
      if (path.slice(1, -1).some((_, i) => cross(spots[path[i]], spots[path[i + 1]], a, spots[n]))) continue;
      path.push(n);
      if (go()) return true;
      path.pop();
    }
    return false;
  };
  return go() ? path : [];
}
