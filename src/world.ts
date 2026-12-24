import { Hero, type Loot } from './hero';
import type { Save } from './save';
import { move, type Mover, type Solid } from './physics';
import { HAZE_TURNS, HERO, ITEMS, PLACES, ROAM, ROOM, SKILLS, WALK, type ItemId, type Encounter, type Place, type Point } from './tuning';

/** Otto direzioni in senso orario, a partire da destra. */
export const FACINGS = ['right', 'down-right', 'down', 'down-left', 'left', 'up-left', 'up', 'up-right'] as const;
export type Facing = typeof FACINGS[number];
export interface Band extends Mover { id: number; last: boolean; foes: Encounter['foes']; home: Point; phase: number; aim: number; chasing: boolean }
export interface WorldEvents {
  /** fresh è falso quando si riprende una partita salvata. */
  arrive(place: Place, fresh: boolean): void;
  /** Restano solo i più forti e ne compare uno: n è il suo posto nell'ordine, da 0. */
  rise(n: number): void;
  open(): void;
  meet(band: Band): void;
  /** Finisce un capitolo; next() porta al luogo successivo, se c'è. */
  finish(): void;
  /** Atzara tocca un'eco del passato, o spezza la frana. */
  echo(): void;
  crack(): void;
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
  echoed = false;
  broken = false;
  private solids: Solid[] = [];

  constructor(private readonly on: WorldEvents) {}

  /** Comincia dal prologo, oppure dal luogo indicato con un'Atzara già cresciuta. */
  begin(from = 0): void { this.started = true; this.hero = from ? Hero.seasoned(Math.max(2, 1 + PLACES.slice(0, from).filter((p) => p.closes).length)) : new Hero(); this.restore(); this.enter(PLACES[from]); }

  /** Il luogo dopo questo. Falso se la storia si ferma qui. */
  next(): boolean { const place = PLACES[PLACES.indexOf(this.place) + 1]; if (place) this.enter(place); return !!place; }

  /** Riprende da una partita salvata. */
  resume(s: Save): void {
    this.started = true;
    this.hero = Hero.from(s.hero);
    this.enter(PLACES[s.place], false);
    Object.assign(this.player, { x: s.player.x, y: s.player.y });
    this.bands = this.bands.filter((b) => s.bands.includes(b.id));
    this.opened = s.opened;
    this.echoed = !!s.echoed;
    if (s.broken) this.clearRubble();
    this.open = !this.bands.length;
    this.hp = s.hp; this.thread = s.thread;
    this.settle();
  }

  snapshot(): Omit<Save, 'known' | 'seconds'> {
    const { place, player, bands, opened, echoed, broken, hp, thread, hero } = this;
    return { place: PLACES.indexOf(place), player: { x: player.x, y: player.y }, bands: bands.map((b) => b.id), opened, echoed, broken, hp, thread, hero };
  }

  private restore(): void { const { hp, thread } = this.hero.stats; this.hp = hp; this.thread = thread; }

  /** Dopo un cambio di equipaggiamento vita e filo non superano il nuovo massimo. */
  settle(): void { const { hp, thread } = this.hero.stats; this.hp = Math.min(this.hp, hp); this.thread = Math.min(this.thread, thread); }

  private haze = 0;
  /** Usa una provvista fuori dagli scontri. Falso se non serve o non ce n'è. */
  use(id: ItemId): boolean {
    const key = ITEMS[id].heals, max = this.hero.stats[key];
    if (this.hero.bag[id] < 1 || this[key] >= max) return false;
    this.hero.bag[id]--;
    this[key] = Math.min(max, this[key] + SKILLS[id].power);
    if (id === 'mirto') this.haze = HAZE_TURNS;
    return true;
  }

  /** Turni di vista annebbiata da portare nello scontro che comincia: chi beve dalla bisaccia li sconta lì. */
  sober(): number { const { haze } = this; this.haze = 0; return haze; }

  /** I gruppi in vista: i più forti aspettano che gli altri siano battuti e compaiono uno alla volta. */
  get seen(): Band[] { const first = this.bands.filter((b) => !b.last); return first.length ? first : this.bands.slice(0, 1); }

  /** Ciò che chiude il varco cede solo al suo canto. */
  get breakable(): boolean { const { rubble } = this.place; return !!rubble && !this.broken && this.open && this.hero.songs.includes(rubble.needs); }
  get echoing(): boolean { return !!this.place.echo && !this.echoed && this.hero.songs.includes('memoria'); }
  private clearRubble(): void { this.broken = true; this.solids = this.solids.filter((s) => s !== this.place.rubble); }

  private enter(place: Place, fresh = true): void {
    this.place = place;
    this.solids = [...place.solids, { ...place.chest, half: 7 }, ...(place.rubble ? [place.rubble] : [])];
    this.open = this.moving = this.opened = this.echoed = this.broken = false;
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
    const { echo, rubble } = this.place;
    if (echo && this.echoing && distance(p, echo) < WALK.exit) { this.echoed = true; this.moving = false; this.on.echo(); return; }
    if (rubble && this.breakable && Math.max(Math.abs(p.x - rubble.x), Math.abs(p.y - rubble.y)) < rubble.half + p.half + 3) { this.clearRubble(); this.moving = false; this.on.crack(); return; }
    if (!this.open || (rubble && !this.broken) || distance(p, exit) >= WALK.exit) return;
    if (this.place.closes) { this.moving = false; this.on.finish(); } else this.next();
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
    move(b, dt, (['ombra', 'pipistrello', 'pupia', 'ammutadori', 'macedda', 'stria', 're', 'ismentigadu'] as string[]).includes(b.foes[0]) ? [] : this.solids, ROOM);
  }

  /** Dopo una vittoria: il gruppo sparisce, Atzara riprende fiato e, se era l'ultimo, si apre il varco. */
  won(band: Band, hp: number, thread: number): void {
    this.hp = hp + HERO.restHp;
    this.thread = thread + HERO.restThread;
    this.settle();
    this.bands = this.bands.filter((b) => b !== band);
    if (this.bands.length) { if (this.seen[0].last) this.on.rise(this.place.encounters.filter((e) => e.last).length - this.bands.length); return; }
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
