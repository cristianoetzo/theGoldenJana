import { Hero, type Loot } from './hero';
import type { Save } from './save';
import { move, type Mover, type Solid } from './physics';
import { HERO, ITEMS, PLACES, ROAM, ROOM, SKILLS, WALK, type ItemId, type Encounter, type Place, type Point } from './tuning';

/** Otto direzioni in senso orario, a partire da destra. */
export const FACINGS = ['right', 'down-right', 'down', 'down-left', 'left', 'up-left', 'up', 'up-right'] as const;
export type Facing = typeof FACINGS[number];
export interface Band extends Mover { id: number; last: boolean; foes: Encounter['foes']; home: Point; phase: number; aim: number; chasing: boolean }
export interface WorldEvents {
  /** fresh è falso quando si riprende una partita salvata. */
  arrive(place: Place, fresh: boolean): void;
  /** Resta solo il gruppo più forte, che adesso compare. */
  rise(): void;
  open(): void;
  meet(band: Band): void;
  finish(): void;
  chest(loot: Loot): void;
}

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
  hero = new Hero();
  hp = HERO.hp;
  thread = HERO.thread;
  /** Il forziere di questo luogo è già stato aperto. */
  opened = false;
  private solids: Solid[] = [];

  constructor(private readonly on: WorldEvents) {}

  begin(): void { this.started = true; this.hero = new Hero(); this.restore(); this.enter(PLACES[0]); }

  /** Riprende da una partita salvata. */
  resume(s: Save): void {
    this.started = true;
    this.hero = Hero.from(s.hero);
    this.enter(PLACES[s.place], false);
    Object.assign(this.player, { x: s.player.x, y: s.player.y });
    this.bands = this.bands.filter((b) => s.bands.includes(b.id));
    this.opened = s.opened;
    this.open = !this.bands.length;
    this.hp = s.hp; this.thread = s.thread;
    this.settle();
  }

  snapshot(): Omit<Save, 'known' | 'seconds'> {
    const { place, player, bands, opened, hp, thread, hero } = this;
    return { place: PLACES.indexOf(place), player: { x: player.x, y: player.y }, bands: bands.map((b) => b.id), opened, hp, thread, hero };
  }

  private restore(): void { const { hp, thread } = this.hero.stats; this.hp = hp; this.thread = thread; }

  /** Dopo un cambio di equipaggiamento vita e filo non superano il nuovo massimo. */
  settle(): void { const { hp, thread } = this.hero.stats; this.hp = Math.min(this.hp, hp); this.thread = Math.min(this.thread, thread); }

  /** Usa una provvista fuori dagli scontri. Falso se non serve o non ce n'è. */
  use(id: ItemId): boolean {
    const key = ITEMS[id].heals, max = this.hero.stats[key];
    if (this.hero.bag[id] < 1 || this[key] >= max) return false;
    this.hero.bag[id]--;
    this[key] = Math.min(max, this[key] + SKILLS[id].power);
    return true;
  }

  /** I gruppi in vista: il più forte aspetta che gli altri siano battuti. */
  get seen(): Band[] { return this.bands.length > 1 ? this.bands.filter((b) => !b.last) : this.bands; }

  private enter(place: Place, fresh = true): void {
    this.place = place;
    this.solids = [...place.solids, { ...place.chest, half: 7 }];
    this.open = this.moving = this.opened = false;
    this.facing = 'up';
    Object.assign(this.player, place.start, { vx: 0, vy: 0 });
    this.bands = place.encounters.map((e, i) => ({ id: i, last: !!e.last, x: e.x, y: e.y, vx: 0, vy: 0, half: 5, foes: e.foes, home: { x: e.x, y: e.y }, phase: i * 2.3, aim: Math.PI / 2, chasing: false }));
    this.on.arrive(place, fresh);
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
    for (const b of this.seen) {
      this.roam(b, dt);
      if (distance(b, p) < WALK.touch) { this.moving = false; this.on.meet(b); return; }
    }
    const { exit, chest } = this.place;
    if (!this.opened && distance(p, chest) < WALK.chest) {
      this.opened = true;
      this.moving = false;
      const loot: Loot = { items: [...chest.items], gear: [chest.gear] };
      this.hero.take(loot);
      this.on.chest(loot);
      return;
    }
    if (!this.open || distance(p, exit) >= WALK.exit) return;
    const next = PLACES[PLACES.indexOf(this.place) + 1];
    if (next) this.enter(next); else { this.moving = false; this.on.finish(); }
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
    move(b, dt, b.foes[0] === 'ombra' ? [] : this.solids, ROOM);
  }

  /** Dopo una vittoria: il gruppo sparisce, Atzara riprende fiato e, se era l'ultimo, si apre il varco. */
  won(band: Band, hp: number, thread: number): void {
    this.hp = hp + HERO.restHp;
    this.thread = thread + HERO.restThread;
    this.settle();
    this.bands = this.bands.filter((b) => b !== band);
    if (this.bands.length) { if (this.seen[0].last) this.on.rise(); return; }
    this.open = true;
    this.on.open();
  }

  /** Dopo una sconfitta: si riparte dall'ingresso con le forze intere, i nemici battuti restano battuti. */
  lost(): void {
    this.restore();
    Object.assign(this.player, this.place.start, { vx: 0, vy: 0 });
    for (const b of this.bands) Object.assign(b, b.home);
  }
}
