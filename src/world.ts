import { move, type Mover, type Solid } from './physics';
import { HERO, PLACES, ROAM, ROOM, WALK, type Encounter, type Place, type Point } from './tuning';

/** Otto direzioni in senso orario, a partire da destra. */
export const FACINGS = ['right', 'down-right', 'down', 'down-left', 'left', 'up-left', 'up', 'up-right'] as const;
export type Facing = typeof FACINGS[number];
export interface Band extends Mover { foes: Encounter['foes']; home: Point; phase: number; aim: number; chasing: boolean }
export interface WorldEvents { arrive(place: Place): void; open(): void; meet(band: Band): void; finish(): void }

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** L'esplorazione: Atzara cammina, i nemici si vedono e toccarli apre lo scontro. */
export class World {
  place = PLACES[0];
  player: Mover = { ...PLACES[0].start, vx: 0, vy: 0, half: 5 };
  bands: Band[] = [];
  facing: Facing = 'up';
  moving = false;
  open = false;
  started = false;
  hp = HERO.hp;
  thread = HERO.thread;
  private solids: Solid[] = [];

  constructor(private readonly on: WorldEvents) {}

  begin(): void { this.started = true; this.hp = HERO.hp; this.thread = HERO.thread; this.enter(PLACES[0]); }

  private enter(place: Place): void {
    this.place = place;
    this.solids = place.solids;
    this.open = this.moving = false;
    this.facing = 'up';
    Object.assign(this.player, place.start, { vx: 0, vy: 0 });
    this.bands = place.encounters.map((e, i) => ({ x: e.x, y: e.y, vx: 0, vy: 0, half: 5, foes: e.foes, home: { x: e.x, y: e.y }, phase: i * 2.3, aim: Math.PI / 2, chasing: false }));
    this.on.arrive(place);
  }

  update(delta: number, input: Point): void {
    const dt = Math.min(delta, 50), p = this.player;
    this.moving = input.x !== 0 || input.y !== 0;
    if (this.moving) { // vince la direzione più vicina; vicino al confine resta quella di prima
      const eighth = Math.atan2(input.y, input.x) / (Math.PI / 4), away = Math.abs((eighth - FACINGS.indexOf(this.facing) + 12) % 8 - 4);
      if (away > 0.65) this.facing = FACINGS[(Math.round(eighth) + 8) % 8];
    }
    p.vx = input.x * WALK.speed; p.vy = input.y * WALK.speed;
    move(p, dt, this.solids, ROOM);
    for (const b of this.bands) {
      this.roam(b, dt);
      if (distance(b, p) < WALK.touch) { this.moving = false; this.on.meet(b); return; }
    }
    const { exit } = this.place;
    if (this.open && exit && distance(p, exit) < WALK.exit) this.enter(PLACES[PLACES.indexOf(this.place) + 1]);
  }

  private roam(b: Band, dt: number): void {
    b.phase += dt / 1000;
    const near = distance(b, this.player);
    b.chasing = near < ROAM.sight * (b.chasing ? 1.3 : 1) && distance(b, b.home) < ROAM.leash;
    const goal = b.chasing ? this.player : { x: b.home.x + Math.cos(b.phase * 0.7) * 20, y: b.home.y + Math.sin(b.phase * 0.9) * 12 };
    const d = distance(b, goal), speed = b.chasing ? ROAM.chase : Math.min(ROAM.speed, d * 2);
    b.vx = d > 1 ? (goal.x - b.x) / d * speed : 0;
    b.vy = d > 1 ? (goal.y - b.y) / d * speed : 0;
    if (d > 1) b.aim = Math.atan2(b.vy, b.vx);
    move(b, dt, b.foes[0] === 'fly' ? [] : this.solids, ROOM);
  }

  /** Dopo una vittoria: il gruppo sparisce, Atzara riprende fiato e, se era l'ultimo, si apre il varco. */
  won(band: Band, hp: number, thread: number): void {
    this.hp = Math.min(HERO.hp, hp + HERO.restHp);
    this.thread = Math.min(HERO.thread, thread + HERO.restThread);
    this.bands = this.bands.filter((b) => b !== band);
    if (this.bands.length) return;
    if (!this.place.exit) this.on.finish();
    else { this.open = true; this.on.open(); }
  }

  /** Dopo una sconfitta: si riparte dall'ingresso con le forze intere, i nemici battuti restano battuti. */
  lost(): void {
    this.hp = HERO.hp;
    this.thread = HERO.thread;
    Object.assign(this.player, this.place.start, { vx: 0, vy: 0 });
    for (const b of this.bands) Object.assign(b, b.home);
  }
}
