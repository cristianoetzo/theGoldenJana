import type { Bag, Stats } from './hero';
import { EDGE, GENTLE, BOOST, DAMAGE, FOE_GROWTH, FOES, FATE_ROUNDS, FREED, LOST_TURNS, HAZE_TURNS, FRIENDS, HERO, ITEMS, SKILLS, STONE_ROUNDS, type ItemId, type Element, type FoeKind, type FriendId, type SkillId, type SongId } from './tuning';

/** Chi agisce: Atzara, un compagno oppure il numero di un nemico. */
export type Ours = 'hero' | FriendId;
export type Who = Ours | number;
export interface Foe { kind: FoeKind; name: string; level: number; hp: number; maxHp: number; shield: number; maxShield: number; weak: Element[]; known: Set<Element>; tried: Set<Element>; broken: number; turns: number; charged: boolean; first: boolean; /** Un'illusione: i colpi la attraversano. */ fake: boolean; /** Se la prossima volta, invece di colpire, annoderà o farà dimenticare. */ whim: boolean }
/** Quello che un nemico sta per fare. */
export type Plan = 'colpo' | 'carica' | 'forte' | 'nodo' | 'oblio';

/** Quello che è successo, in ordine: la schermata lo racconta un passo alla volta. */
export type Event =
  | { type: 'round'; order: Who[]; next: Who[]; bp: number }
  | { type: 'turn'; who: Who; order: Who[]; next: Who[] }
  | { type: 'skill'; who: Ours; skill: SkillId; boost: number; targets: number[]; thread: number; bp: number }
  | { type: 'strike'; who: number; heavy: boolean }
  | { type: 'charge'; who: number }
  | { type: 'hit'; who: Who; amount: number; hp: number; weak: boolean; shield: number; element?: Element; hit: number }
  | { type: 'break'; who: number }
  /** Il colpo attraversa un'illusione. */
  | { type: 'miss'; who: number; hit: number }
  /** Gli Occhi della Verità hanno svelato i nemici rimasti; le illusioni cadono, e possono tornare. */
  | { type: 'reveal' }
  | { type: 'illusion'; who: number; hp: number; shield: number }
  /** Luce Gentile tocca un nemico: calmed ha perso il colpo caricato, freed è libero. */
  | { type: 'purify'; who: number; shield: number; calmed: boolean; freed: boolean }
  | { type: 'feed'; who: number; amount: number; hp: number }
  /** La canzone di Bastianu dà un punto Boost. */
  | { type: 'gift'; bp: number }
  | { type: 'recover'; who: number; shield: number }
  | { type: 'heal'; amount: number; hp: number }
  | { type: 'spin'; amount: number; thread: number }
  | { type: 'steal'; amount: number; thread: number }
  | { type: 'guard' }
  /** Giri di Cuore di Pietra che restano. */
  | { type: 'stone'; left: number }
  /** Turni di Atzara con la vista annebbiata che restano. */
  | { type: 'haze'; left: number }
  /** Giri di Filo del Destino che restano, e la prossima mossa di ogni nemico (null: nessuna). */
  | { type: 'fate'; left: number; plans: (Plan | null)[] }
  /** Il colpo previsto va a vuoto. */
  | { type: 'dodge'; who: number }
  /** Un nemico annoda Atzara: bp sono i punti Boost che le restano. */
  | { type: 'tangle'; who: number; amount: number; bp: number }
  /** Dono di Vita: quanta vita Atzara cede. */
  | { type: 'offer'; amount: number; hp: number }
  /** Uno scudo cade senza bisogno di un punto debole. */
  | { type: 'crack'; who: number; shield: number }
  /** Atzara non ricorda un'abilità; con left a zero le è tornata in mente. */
  | { type: 'forget'; who: number; skill: SkillId; left: number }
  /** Rinascita: vita e filo tornano pieni. */
  | { type: 'rebirth'; hp: number; thread: number }
  | { type: 'fall'; who: Who }
  | { type: 'end'; won: boolean };

/** Atzara come entra nello scontro. La bisaccia è la sua: quello che usa qui sparisce davvero. */
export interface Fighter { hp: number; thread: number; stats: Stats; bag: Bag; songs?: readonly SongId[]; haze?: number; friends?: readonly FriendId[]; /** I nemici sono stati presi alle spalle. */ edge?: boolean; /** Difficoltà "Storia": nemici più deboli. */ gentle?: boolean }

/** Le regole dello scontro a turni, senza grafica. */
export class Battle {
  hp: number;
  thread: number;
  readonly stats: Stats;
  readonly bag: Bag;
  bp = 0;
  foes: Foe[];
  over = false;
  private queue: Who[] = [];
  private guarding = false;
  private stone = 0;
  private fate = 0;
  private dodging = false;
  private haze: number;
  /** L'abilità che Atzara non ricorda, e per quanti suoi turni ancora. */
  lost: { skill: SkillId; left: number } | null = null;
  /** Le abilità da una volta sola già usate. */
  readonly spent = new Set<SkillId>();
  /** Di chi è il turno, tra i nostri. */
  actor: Ours = 'hero';
  readonly friends: readonly FriendId[];
  /** Vero fino al primo turno di Atzara, se ha colto i nemici alle spalle. */
  private edge: boolean;
  private readonly gentle: boolean;
  private readonly songs: readonly SongId[];
  private boosted = false;
  private events: Event[] = [];

  constructor(kinds: readonly FoeKind[], hero: Fighter, private readonly random: () => number = Math.random, known?: Map<FoeKind, Set<Element>>, tried?: Map<FoeKind, Set<Element>>, level = 1) {
    this.hp = hero.hp;
    this.thread = hero.thread;
    this.stats = hero.stats;
    this.bag = hero.bag;
    this.edge = !!hero.edge; this.gentle = !!hero.gentle;
    this.bp = hero.stats.bp + (this.edge ? EDGE.bp : 0);
    this.songs = hero.songs ?? [];
    this.haze = hero.haze ?? 0;
    this.friends = hero.friends ?? [];
    this.foes = kinds.map((kind) => {
      const s = FOES[kind], real = s.fakes ?? kind, hp = Math.round(s.hp * (1 + (level - 1) * FOE_GROWTH.hp) * (this.gentle ? GENTLE.hp : 1)), shield = Math.max(1, s.shield - (this.edge ? EDGE.shield : 0));
      const memory = (m?: Map<FoeKind, Set<Element>>) => { if (!m) return new Set<Element>(); if (!m.has(real)) m.set(real, new Set()); return m.get(real)!; };
      return { kind, name: s.name, level, hp, maxHp: hp, shield, maxShield: s.shield, weak: s.weak, known: memory(known), tried: memory(tried), broken: 0, turns: 0, charged: false, first: false, fake: !!s.fakes, whim: this.fancy(kind) };
    });
  }

  /** Fa scorrere i turni fino al primo di Atzara. */
  begin(): Event[] { return this.collect(() => { if (this.haze) this.events.push({ type: 'haze', left: this.haze }); this.advance(); }); }

  get alive(): number[] { return this.foes.flatMap((f, i) => (f.hp > 0 ? [i] : [])); }

  /** Quanto Boost si può spendere adesso su questa abilità. */
  maxBoost(id: SkillId): number { return SKILLS[id].boost === 'none' ? 0 : Math.min(BOOST.spend, this.bp); }

  /** Le abilità di chi è di turno; quelle dei canti non ancora risvegliati non ci sono. */
  knows(id: SkillId): boolean { const { song, by = 'hero' } = SKILLS[id]; return by === this.actor && (!song || this.songs.includes(song)); }

  /** Quanta vita costa un'abilità. */
  price(id: SkillId): number { return Math.round(this.stats.hp * (SKILLS[id].life ?? 0)); }

  canUse(id: SkillId): boolean { return this.knows(id) && this.lost?.skill !== id && !this.spent.has(id) && this.hp > this.price(id) && (id in ITEMS ? this.bag[id as ItemId] > 0 : this.thread >= SKILLS[id].cost); }

  /** Il turno di Atzara, poi quelli dei nemici fino al suo prossimo. */
  act(id: SkillId, boost: number, target: number): Event[] {
    if (this.over || !this.canUse(id)) return [];
    return this.collect(() => {
      const skill = SKILLS[id], spent = Math.max(0, Math.min(boost, this.maxBoost(id)));
      const mine = this.actor === 'hero', targets = !skill.hits ? [] : skill.all ? this.alive : [this.foes[target]?.hp > 0 ? target : this.alive[0]];
      this.thread -= skill.cost;
      this.bp -= spent;
      if (mine) { this.boosted = spent > 0; this.guarding = false; }
      this.events.push({ type: 'skill', who: this.actor, skill: id, boost: spent, targets, thread: this.thread, bp: this.bp });
      if (skill.once) this.spent.add(id);
      if (id === 'rinascita') {
        this.hp = this.stats.hp; this.thread = this.stats.thread; this.haze = Math.min(1, this.haze); // la vista si schiarisce a fine turno
        this.events.push({ type: 'rebirth', hp: this.hp, thread: this.thread });
        if (this.lost) { this.events.push({ type: 'forget', who: -1, skill: this.lost.skill, left: 0 }); this.lost = null; }
        for (const i of this.alive) { this.crack(i); this.crack(i); }
      }
      if (skill.life) {
        const amount = this.price(id);
        this.hp -= amount;
        this.events.push({ type: 'offer', amount, hp: this.hp });
        for (const i of targets) this.crack(i);
      }
      const force = skill.boost === 'power' ? 1 + spent * BOOST.power : 1, might = this.stats.power * (id === 'zirogna' ? this.stats.whip : 1), hits = skill.hits + (skill.boost === 'hits' ? spent : 0);
      if (id === 'difesa') { this.guarding = true; this.events.push({ type: 'guard' }); }
      if (id === 'pietra') { this.stone = STONE_ROUNDS; this.events.push({ type: 'stone', left: this.stone }); }
      if (id === 'destino') { this.fate = FATE_ROUNDS; this.dodging = true; this.foretell(); }
      if (id === 'occhi') {
        this.events.push({ type: 'reveal' });
        for (const i of this.alive) { const f = this.foes[i]; if (f.fake) { f.hp = 0; this.events.push({ type: 'fall', who: i }); } else for (const e of f.weak) f.known.add(e); }
      }
      if (id === 'canzone') { this.bp = Math.min(BOOST.max, this.bp + 1); this.events.push({ type: 'gift', bp: this.bp }); }
      if (id in ITEMS) this.bag[id as ItemId]--;
      if (id === 'erbe' || id === 'pane' || id === 'ballu' || id === 'gentile') {
        const amount = Math.min(this.stats.hp - this.hp, Math.round(skill.power * force));
        this.hp += amount;
        this.events.push({ type: 'heal', amount, hp: this.hp });
      }
      if (id === 'gentile') for (const i of this.alive) this.purify(i);
      if (id === 'mirto') {
        const amount = Math.min(this.stats.thread - this.thread, skill.power);
        this.thread += amount;
        this.events.push({ type: 'spin', amount, thread: this.thread });
      }
      for (let n = 0; n < hits; n++) for (const i of targets) if (this.foes[i].hp > 0) this.strikeFoe(i, skill.power * force * might, skill.element, n);
      if (this.foes.every((f) => f.fake || f.hp <= 0)) return this.finish(true);
      const haze = id === 'mirto' ? HAZE_TURNS : Math.max(0, this.haze - Number(mine));
      if (haze !== this.haze || id === 'mirto') this.events.push({ type: 'haze', left: this.haze = haze });
      if (mine && this.lost) { this.lost.left--; this.events.push({ type: 'forget', who: -1, ...this.lost }); if (!this.lost.left) this.lost = null; }
      this.advance();
    });
  }

  // ---- turni ----

  private collect(run: () => void): Event[] { this.events = []; run(); return this.events; }

  /** Ordine del prossimo giro: prima chi si è difeso o si è appena ripreso, poi per velocità. */
  private lineup(upcoming: boolean): Who[] {
    const wait = upcoming ? 1 : 0;
    const list = this.foes.flatMap((f, i) => (f.hp > 0 && f.broken <= wait ? [{ who: i as Who, first: f.first || (upcoming && f.broken === 1), speed: FOES[f.kind].speed }] : []));
    list.push({ who: 'hero', first: this.guarding || (this.edge && !upcoming), speed: this.edge && !upcoming ? Infinity : HERO.speed }, ...this.friends.map((f) => ({ who: f, first: false, speed: FRIENDS[f].speed })));
    return list.sort((a, b) => Number(b.first) - Number(a.first) || b.speed - a.speed).map((e) => e.who);
  }

  private startRound(): void {
    this.foes.forEach((f, i) => {
      f.first = false;
      if (f.hp <= 0 || f.broken === 0 || --f.broken > 0) return;
      f.shield = f.maxShield;
      f.first = true;
      this.events.push({ type: 'recover', who: i, shield: f.shield });
    });
    if (this.stone) this.events.push({ type: 'stone', left: --this.stone });
    if (this.fate && !--this.fate) { this.dodging = false; this.foretell(); }
    if (!this.boosted) this.bp = Math.min(BOOST.max, this.bp + 1);
    this.boosted = false;
    this.queue = this.lineup(false);
    this.events.push({ type: 'round', order: [...this.queue], next: this.lineup(true), bp: this.bp });
    this.edge = false;
  }

  private advance(): void {
    for (;;) {
      if (!this.queue.length) this.startRound();
      const who = this.queue.shift()!;
      const foe = typeof who === 'number';
      if (foe && (this.foes[who].hp <= 0 || this.foes[who].broken > 0)) continue;
      this.events.push({ type: 'turn', who, order: [who, ...this.queue.filter((w) => typeof w !== 'number' || (this.foes[w].hp > 0 && !this.foes[w].broken))], next: this.lineup(true) });
      if (!foe) { this.actor = who; if (this.fate) this.foretell(); return; }
      this.foeTurn(who);
      if (this.hp <= 0) return this.finish(false);
    }
  }

  private foeTurn(i: number): void {
    const f = this.foes[i], { attack, heavy } = FOES[f.kind], plan = this.plan(i);
    f.turns++;
    f.whim = this.fancy(f.kind);
    if (plan === 'nodo') {
      const amount = Math.min(this.bp, 2);
      this.bp -= amount;
      this.events.push({ type: 'tangle', who: i, amount, bp: this.bp });
      return;
    }
    if (plan === 'oblio') {
      const pool = this.memory;
      this.lost = { skill: pool[Math.floor(this.random() * pool.length)], left: LOST_TURNS };
      this.events.push({ type: 'forget', who: i, ...this.lost });
      return;
    }
    if (plan === 'carica') {
      f.charged = true;
      this.events.push({ type: 'charge', who: i });
      this.foes.forEach((o, n) => { if (FOES[o.kind].fakes !== f.kind || o.hp > 0) return; o.hp = f.hp; o.shield = f.shield; this.events.push({ type: 'illusion', who: n, hp: o.hp, shield: o.shield }); });
      return;
    }
    const strong = heavy !== undefined && plan === 'forte';
    f.charged = false;
    this.events.push({ type: 'strike', who: i, heavy: strong });
    if (this.dodging) { this.dodging = false; this.events.push({ type: 'dodge', who: i }); return; }
    const amount = this.roll((strong ? heavy.power : attack) * (1 + (f.level - 1) * FOE_GROWTH.attack) * (this.gentle ? GENTLE.attack : 1) * (1 - this.stats.armor) * this.cover);
    this.hp = Math.max(0, this.hp - amount);
    this.events.push({ type: 'hit', who: 'hero', amount, hp: this.hp, weak: false, shield: 0, hit: 0 });
    const fed = strong ? Math.min(f.maxHp - f.hp, Math.round((heavy.drains ?? 0) * this.cover)) : 0;
    if (fed) { f.hp += fed; this.events.push({ type: 'feed', who: i, amount: fed, hp: f.hp }); }
    const lost = strong ? Math.min(this.thread, Math.round((heavy.steals ?? 0) * this.cover)) : 0;
    if (lost) { this.thread -= lost; this.events.push({ type: 'steal', amount: lost, thread: this.thread }); }
  }

  /** La mossa di un nemico è già decisa prima del suo turno: il Filo del Destino la legge. */
  plan(i: number): Plan | null {
    const f = this.foes[i], { heavy } = FOES[f.kind];
    if (f.hp <= 0 || f.broken) return null;
    if (heavy && f.charged) return 'forte';
    if (heavy && (f.turns + 1) % 3 === 0) return 'carica';
    return !f.whim ? 'colpo' : FOES[f.kind].tangles ? 'nodo' : 'oblio';
  }
  /** Le abilità che l'oblio può rubare: quelle che costano filo o vita. */
  private get memory(): SkillId[] { return (Object.keys(SKILLS) as SkillId[]).filter((id) => { const { cost, life, song, by } = SKILLS[id]; return !by && (cost > 0 || life) && (!song || this.songs.includes(song)); }); }
  private fancy(kind: FoeKind): boolean { const { tangles, forgets } = FOES[kind], odds = tangles ?? forgets; return !!odds && this.random() < odds; }
  private foretell(): void { this.events.push({ type: 'fate', left: this.fate, plans: this.foes.map((_, i) => (this.fate ? this.plan(i) : null)) }); }

  /** Quanto passa di un colpo tra difesa e Cuore di Pietra. */
  private get cover(): number { return (this.guarding ? DAMAGE.guard : 1) * (this.stone ? DAMAGE.stone : 1); }

  private roll(power: number): number { return Math.max(1, Math.round(power * (1 + (this.random() * 2 - 1) * DAMAGE.spread))); }

  private strikeFoe(i: number, power: number, element: Element | undefined, hit: number): void {
    const f = this.foes[i], weak = !!element && f.weak.includes(element);
    if (f.fake) { this.events.push({ type: 'miss', who: i, hit }); return; }
    if (element) f.tried.add(element);
    if (weak) f.known.add(element!);
    const amount = this.roll(power * (weak ? DAMAGE.weak : 1) * (f.broken ? DAMAGE.broken : 1));
    f.hp = Math.max(0, f.hp - amount);
    const cracks = (weak || !element) && !f.broken && f.shield > 0;
    if (cracks) f.shield--;
    this.events.push({ type: 'hit', who: i, amount, hp: f.hp, weak, shield: f.shield, element, hit });
    if (f.hp <= 0) { this.events.push({ type: 'fall', who: i }); return; }
    if (cracks && f.shield === 0) { // Break: perde il resto di questo giro e tutto il prossimo
      f.broken = 2;
      f.charged = false;
      this.events.push({ type: 'break', who: i });
    }
  }

  /** Toglie uno scudo a chiunque, punto debole o no. */
  private crack(i: number): void {
    const f = this.foes[i];
    if (f.fake || f.broken || f.shield < 1) return;
    f.shield--;
    this.events.push({ type: 'crack', who: i, shield: f.shield });
    if (!f.shield) { f.broken = 2; f.charged = false; this.events.push({ type: 'break', who: i }); }
  }

  private purify(i: number): void {
    const f = this.foes[i], calmed = f.charged, freed = !FOES[f.kind].heavy && f.hp <= f.maxHp * FREED, cracks = !freed && !f.fake && !f.broken && f.shield > 0;
    if (f.fake) return;
    f.charged = false;
    if (freed) f.hp = 0;
    if (cracks) f.shield--;
    this.events.push({ type: 'purify', who: i, shield: f.shield, calmed, freed });
    if (freed) this.events.push({ type: 'fall', who: i });
    else if (cracks && f.shield === 0) { f.broken = 2; this.events.push({ type: 'break', who: i }); }
  }

  private finish(won: boolean): void {
    this.over = true;
    if (!won) this.events.push({ type: 'fall', who: 'hero' });
    this.events.push({ type: 'end', won });
  }
}
