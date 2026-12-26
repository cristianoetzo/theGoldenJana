import { Hero, type Loot } from './hero';
import type { Save } from './save';
import { move, type Mover, type Solid } from './physics';
import { Trial, type TrialNews } from './trials';
import { HAZE_TURNS, HERO, ITEMS, PLACES, ROAM, ROOM, SKILLS, WALK, WATCH, type Find, type ItemId, type Encounter, type Place, type Point } from './tuning';

/** Otto direzioni in senso orario, a partire da destra. */
export const FACINGS = ['right', 'down-right', 'down', 'down-left', 'left', 'up-left', 'up', 'up-right'] as const;
export type Facing = typeof FACINGS[number];
export interface Band extends Mover { id: number; last: boolean; foes: Encounter['foes']; home: Point; phase: number; aim: number; chasing: boolean;
  /** Nei luoghi liberi: la ronda, a che tappa è, quanto si ferma ancora, quanto si è accorto di Atzara (da 0 a 1) e da quanto insegue. */
  guard: boolean; path: Point[]; leg: number; pause: number; aware: number; run: number }
export interface WorldEvents {
  /** fresh è falso quando si riprende una partita salvata. */
  arrive(place: Place, fresh: boolean): void;
  /** Restano solo i più forti e ne compare uno: n è il suo posto nell'ordine, da 0. */
  rise(n: number): void;
  open(): void;
  /** behind è vero se Atzara lo ha preso alle spalle. */
  meet(band: Band, behind: boolean): void;
  /** Trova un segreto. */
  find(find: Find): void;
  /** Una pietra suona: demo se è il bosco a cantare, wrong se la nota era sbagliata. */
  note(stone: number, how: 'demo' | 'right' | 'wrong'): void;
  /** L'enigma del luogo cambia; quando è risolto (done) il gioco chiama solved(). */
  trial(news: TrialNews): void;
  /** Finisce un capitolo; next() porta al luogo successivo, se c'è. */
  finish(): void;
  /** Atzara tocca un'eco del passato, o spezza la frana. */
  echo(): void;
  crack(): void;
  chest(loot: Loot): void;
}

/** Chi vola non si ferma contro gli ostacoli. */
const FLYING = new Set<string>(['ombra', 'pipistrello', 'pupia', 'ammutadori', 'macedda', 'stria', 're', 'ismentigadu']);
/** Il passo più lungo della simulazione e il tempo più lungo tra due fotogrammi che si recupera, in ms. */
const STEP = 50, LONGEST = 250;
/** La parte di vita che costa accendere un cristallo. */
const GIVEN = 0.03;
/** Di quanto bisogna girarsi per andare da un angolo all'altro, tra -π e π. */
const turn = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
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
  /** Nei luoghi liberi: il più forte è comparso. */
  risen = false;
  /** I segreti trovati in questo luogo, come posizioni nel suo elenco. */
  found: number[] = [];
  /** Difficoltà "Storia". */
  gentle = false;
  /** L'enigma delle pietre: quale brilla, per quanto, e le note indovinate finora. */
  readonly tune = { lit: -1, left: 0, got: 0, idle: 0, step: 0, touching: -1, slips: 0 };
  /** L'enigma dei capitoli dopo il primo. */
  trial: Trial | null = null;
  /** L'ultimo punto tranquillo, dove rialzarsi nella difficoltà "Storia". */
  private haven: Point = { x: 0, y: 0 };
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
    this.risen = !!s.risen;
    this.found = [...s.found ?? []];
    this.gentle = !!s.gentle;
    for (const b of this.bands) Object.assign(b, { pause: 1.5 });
    if (s.broken) this.clearRubble();
    this.open = s.open ?? !this.bands.length;
    this.hp = s.hp; this.thread = s.thread;
    this.settle();
  }

  snapshot(): Omit<Save, 'known' | 'seconds'> {
    const { place, player, bands, opened, echoed, broken, risen, open, found, gentle, hp, thread, hero } = this;
    return { place: PLACES.indexOf(place), player: { x: player.x, y: player.y }, bands: bands.map((b) => b.id), opened, echoed, broken, risen, open, found: [...found], gentle, hp, thread, hero };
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
  get seen(): Band[] { if (this.place.free) return this.risen ? this.bands.filter((b) => b.last).slice(0, 1) : this.bands.filter((b) => !b.last); const first = this.bands.filter((b) => !b.last); return first.length ? first : this.bands.slice(0, 1); }

  /** Ciò che chiude il varco cede solo al suo canto. */
  get breakable(): boolean { const { rubble } = this.place; return !!rubble && !this.broken && this.open && this.hero.songs.includes(rubble.needs); }
  get echoing(): boolean { return !!this.place.echo && !this.echoed && this.hero.songs.includes('memoria'); }
  private clearRubble(): void { this.broken = true; this.solids = this.solids.filter((s) => s !== this.place.rubble); }

  private enter(place: Place, fresh = true): void {
    this.place = place;
    this.solids = [...place.solids, { ...place.chest, half: 7 }, ...(place.finds ?? []).map((f) => ({ x: f.x, y: f.y, half: 4 })), ...(place.puzzle?.stones ?? []).map((s) => ({ ...s, half: 5 })), ...(place.rubble ? [place.rubble] : [])];
    this.trial = place.trial ? new Trial(place.trial, [...this.solids, { ...place.exit, half: 14 }], place.start) : null;
    if (this.trial) this.solids.push(...this.trial.solids);
    this.open = this.moving = this.opened = this.echoed = this.broken = this.risen = false;
    this.found = [];
    Object.assign(this.tune, { lit: -1, left: 0, got: 0, idle: 0, step: 0, touching: -1, slips: 0 });
    this.haven = { ...place.start };
    this.facing = 'up';
    Object.assign(this.player, place.start, { vx: 0, vy: 0 });
    this.bands = place.encounters.map((e, i) => ({ id: i, last: !!e.last, x: e.x, y: e.y, vx: 0, vy: 0, half: 5, foes: e.foes, home: { x: e.x, y: e.y }, phase: i * 2.3, aim: Math.PI / 2, chasing: false, guard: !!e.guard, path: [{ x: e.x, y: e.y }, ...e.route ?? []], leg: 0, pause: i * 0.8, aware: 0, run: 0 }));
    this.on.arrive(place, fresh);
  }

  /**
   * Fa passare il tempo a passi di al più 50 ms, così nessuno attraversa un muro. Il tempo passa tutto, anche se
   * i fotogrammi sono pochi: su un telefono lento Atzara va a scatti, ma non al rallentatore.
   */
  update(delta: number, input: Point): void {
    let stopped = false;
    const steps = Math.ceil(Math.min(delta, LONGEST) / STEP) || 1, dt = Math.min(delta, LONGEST) / steps;
    for (let i = 0; i < steps && !stopped; i++) stopped = this.step(dt, input);
  }

  /** Un passo. Vero se è successo qualcosa che ferma il cammino: uno scontro, una scena, un luogo nuovo. */
  private step(dt: number, input: Point): boolean {
    const p = this.player;
    this.moving = input.x !== 0 || input.y !== 0;
    if (this.moving) { // vince la direzione più vicina; vicino al confine resta quella di prima
      const eighth = Math.atan2(input.y, input.x) / (Math.PI / 4), away = Math.abs((eighth - FACINGS.indexOf(this.facing) + 12) % 8 - 4);
      if (away > 0.65) this.facing = FACINGS[(Math.round(eighth) + 8) % 8];
    }
    p.vx = input.x * WALK.speed; p.vy = input.y * WALK.speed;
    move(p, dt, this.solids, ROOM);
    for (const b of this.seen) {
      if (this.place.free) this.watch(b, dt / 1000); else this.roam(b, dt);
      if (distance(b, p) < WALK.touch) { this.moving = false; this.on.meet(b, this.behind(b)); return true; }
    }
    if (this.seen.every((b) => distance(b, p) > 48)) this.haven = { x: p.x, y: p.y };
    if (this.explore(dt / 1000)) return true;
    if (this.trial && !this.open) {
      const news = this.trial.update(dt / 1000, p, input, this.bands.some((b) => b.chasing));
      if (news === 'right' && this.trial.plan.kind === 'dono') this.hp = Math.max(1, this.hp - Math.ceil(this.hero.stats.hp * GIVEN));
      if (news) this.on.trial(news);
      if (news === 'done') { this.moving = false; return true; }
    }
    const { exit, chest } = this.place;
    if (!this.opened && distance(p, chest) < WALK.chest) {
      this.opened = true;
      this.moving = false;
      const loot: Loot = { items: [...chest.items], gear: [chest.gear] };
      this.hero.take(loot);
      this.on.chest(loot);
      return true;
    }
    const { echo, rubble } = this.place;
    if (echo && this.echoing && distance(p, echo) < WALK.exit) { this.echoed = true; this.moving = false; this.on.echo(); return true; }
    if (rubble && this.breakable && Math.max(Math.abs(p.x - rubble.x), Math.abs(p.y - rubble.y)) < rubble.half + p.half + 3) { this.clearRubble(); this.moving = false; this.on.crack(); return true; }
    if (!this.open && this.place.free && distance(p, exit) < WALK.exit && !this.trial && !this.bands.some((b) => b.last || b.guard)) { this.unlock(); return true; }
    if (!this.open || (rubble && !this.broken) || distance(p, exit) >= WALK.exit) return false;
    if (this.place.closes) { this.moving = false; this.on.finish(); } else this.next();
    return true;
  }

  /** Segreti e pietre che suonano. Vero se è successo qualcosa che ferma il cammino. */
  private explore(dt: number): boolean {
    const p = this.player, { finds = [], puzzle } = this.place;
    const i = finds.findIndex((f, n) => !this.found.includes(n) && distance(f, p) < WALK.find);
    if (i >= 0) {
      this.found.push(i);
      this.moving = false;
      this.hero.note(finds[i].tale);
      this.hero.take({ items: [...finds[i].items], gear: [] });
      this.on.find(finds[i]);
      return true;
    }
    // chi chiude la strada compare quando Atzara si avvicina, oppure quando la ninna nanna è intera
    const boss = this.bands.find((b) => b.last);
    if (!boss || this.risen || this.bands.some((b) => b.guard)) return false;
    if (!puzzle) { if (distance(boss.home, p) < WALK.rise) { this.rouse(); return true; } return false; }
    return this.sing(puzzle, dt);
  }
  private rouse(): void { this.risen = true; this.moving = false; this.on.rise(0); }

  private sing({ stones, order }: NonNullable<Place['puzzle']>, dt: number): boolean {
    const { tune: t, player: p } = this;
    if (t.left > 0 && (t.left -= dt) <= 0) t.lit = -1;
    const near = stones.findIndex((s, i) => distance(s, p) < (t.touching === i ? WALK.stone + 5 : WALK.stone));
    if (near !== t.touching) {
      t.touching = near;
      if (near >= 0) {
        const right = order[t.got] === near;
        Object.assign(t, { lit: near, left: 0.8, idle: right ? -3 : 0, step: 0, got: right ? t.got + 1 : Number(order[0] === near), slips: t.slips + Number(!right) });
        this.on.note(near, right ? 'right' : 'wrong');
        if (t.got === order.length) { this.rouse(); return true; }
      }
    }
    // se nessuno tocca le pietre, il bosco canta la ninna nanna: tre note, poi il buio
    t.idle += dt;
    const beat = Math.floor((t.idle - 3) / 0.75);
    if (t.idle < 3) t.step = 0;
    else if (beat >= t.step && t.step < order.length) { t.got = 0; t.lit = order[t.step]; t.left = 0.62; this.on.note(order[t.step], 'demo'); t.step++; }
    else if (beat > order.length + 5) { t.idle = 3; t.step = 0; }
    return false;
  }

  /** Atzara arriva dalla parte opposta a quella che il nemico guarda, e lui non se n'è accorto. */
  private behind(b: Band): boolean {
    if (!this.place.free || b.last || b.chasing) return false;
    return Math.abs(turn(b.aim, Math.atan2(this.player.y - b.y, this.player.x - b.x))) > WATCH.behind;
  }

  /** La ronda dei luoghi liberi: cammina, guarda davanti a sé, si accorge di Atzara, la insegue e poi si stanca. */
  private watch(b: Band, dt: number): void {
    b.phase += dt;
    const p = this.player, near = distance(b, p), toward = Math.atan2(p.y - b.y, p.x - b.x);
    const calm = b.pause < 0; // si è stancato: per un poco non guarda
    const sees = !calm && distance(p, b.home) < WATCH.leash && (b.last || near < WATCH.sight && (b.chasing || Math.abs(turn(b.aim, toward)) < WATCH.cone));
    if (b.chasing) {
      b.run += dt;
      if (!b.last && (!sees || b.run > WATCH.tired)) Object.assign(b, { chasing: false, aware: 0, run: 0, pause: -WATCH.rest });
    } else {
      b.aware = Math.max(0, Math.min(1, b.aware + (sees ? dt / WATCH.notice : -dt)));
      if (b.aware === 1) Object.assign(b, { chasing: true, run: 0, pause: 0 });
    }
    b.vx = b.vy = 0;
    if (b.aware > 0 && !b.chasing) { b.aim = toward; return; }
    if (b.pause < 0) b.pause = Math.min(0, b.pause + dt);
    if (b.pause > 0) { b.pause -= dt; return; }
    const goal = b.chasing ? p : b.path[b.leg], d = distance(b, goal);
    if (!b.chasing && (d < 2 || (b.run += dt) > 9)) { b.leg = (b.leg + 1) % b.path.length; b.run = 0; if (!calm) b.pause = WATCH.rest; return; }
    const speed = b.chasing ? WATCH.chase : WATCH.speed;
    b.aim = Math.atan2(goal.y - b.y, goal.x - b.x);
    b.vx = Math.cos(b.aim) * speed; b.vy = Math.sin(b.aim) * speed;
    move(b, dt * 1000, FLYING.has(b.foes[0]) ? [] : this.solids, ROOM);
  }

  /** L'enigma è risolto: la strada si apre. */
  solved(): void { this.unlock(); }

  private unlock(): void {
    this.bands = []; // caduto chi chiudeva la strada, gli altri si disperdono
    this.open = true;
    this.moving = false;
    this.on.open();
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
    move(b, dt, FLYING.has(b.foes[0]) ? [] : this.solids, ROOM);
  }

  /** Dopo una vittoria: il gruppo sparisce, Atzara riprende fiato e, se era l'ultimo, si apre il varco. */
  won(band: Band, hp: number, thread: number): void {
    this.hp = hp + HERO.restHp;
    this.thread = thread + HERO.restThread;
    this.settle();
    this.bands = this.bands.filter((b) => b !== band);
    if (this.place.free) {
      const lasts = this.bands.filter((b) => b.last).length;
      if (band.last && lasts) this.on.rise(this.place.encounters.filter((e) => e.last).length - lasts); // caduto il primo, si alza il secondo
      else if (band.last || (band.guard && !lasts)) this.unlock();
      return;
    }
    if (this.bands.length) { if (this.seen[0].last) this.on.rise(this.place.encounters.filter((e) => e.last).length - this.bands.length); return; }
    this.open = true;
    this.on.open();
  }

  /** Dopo una sconfitta: si riparte con le forze intere, i nemici battuti restano battuti. In "Avventura" dall'ingresso, in "Storia" da dove si era al sicuro. */
  lost(): void {
    this.restore();
    Object.assign(this.player, this.gentle ? this.haven : this.place.start, { vx: 0, vy: 0 });
    for (const b of this.bands) Object.assign(b, b.home, { chasing: false, aware: 0, run: 0, leg: 0, pause: -WATCH.calm });
  }
}
