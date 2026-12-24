import { FOES, GEAR, GIFTS, HERO, ITEMS, MEMORIES, SLOTS, type FoeKind, type FriendId, type TaleId, type MemoryId, type SongId, type GearId, type GiftId, type ItemId, type Slot } from './tuning';

/** Quanto vale Atzara adesso: livello, doni ed equipaggiamento insieme. */
export interface Stats { hp: number; thread: number; power: number; whip: number; armor: number; bp: number }
export type Bag = Record<ItemId, number>;
export interface Loot { items: ItemId[]; gear: GearId[] }

/** Quello che di Atzara va ricordato. */
export interface HeroData { level: number; xp: number; pending: number; gifts: Record<GiftId, number>; bag: Bag; owned: GearId[]; worn: Partial<Record<Slot, GearId>>; memories: MemoryId[]; songs: SongId[]; friends?: FriendId[]; tales?: TaleId[] }

/** Atzara tra uno scontro e l'altro: cresce, raccoglie e indossa. */
export class Hero implements HeroData {
  level = 1;
  /** Esperienza verso il prossimo livello. */
  xp = 0;
  /** Doni ancora da scegliere, uno per ogni livello salito. */
  pending = 0;
  readonly gifts: Record<GiftId, number> = { vita: 0, filo: 0, forza: 0 };
  readonly bag: Bag = { pane: 1, mirto: 0 };
  readonly owned: GearId[] = [];
  readonly worn: Partial<Record<Slot, GearId>> = {};
  memories: MemoryId[] = (Object.keys(MEMORIES) as MemoryId[]).filter((m) => MEMORIES[m].first);
  songs: SongId[] = [];
  friends: FriendId[] = [];
  /** Il quaderno: le storie raccolte per strada. */
  tales: TaleId[] = [];

  /** Atzara come arriva in media a un capitolo, per chi comincia da lì. */
  static seasoned(chapter = 2): Hero {
    const h = new Hero();
    h.level = 11;
    Object.assign(h.gifts, { vita: 4, filo: 3, forza: 3 }); Object.assign(h.bag, { pane: 5, mirto: 4 });
    h.take({ items: [], gear: ['votiva', 'corallo', 'mastruca', 'filigrana', 'scialle'] });
    h.remember('jana'); h.learn('memoria');
    if (chapter > 2) {
      h.level = 18;
      Object.assign(h.gifts, { vita: 6, filo: 5, forza: 5 }); Object.assign(h.bag, { pane: 7, mirto: 6 });
      h.take({ items: [], gear: ['orbace', 'argento', 'basalto', 'coccu', 'fede'] });
      for (const id of ['orbace', 'basalto'] as const) h.wear(id);
      h.remember('gorru'); h.learn('coraggio');
    }
    if (chapter > 3) {
      h.level = 24;
      Object.assign(h.gifts, { vita: 8, filo: 7, forza: 8 }); Object.assign(h.bag, { pane: 9, mirto: 8 });
      h.take({ items: [], gear: ['campanaccio', 'velluto', 'settecode'] });
      for (const id of ['campanaccio', 'velluto', 'settecode'] as const) h.wear(id);
      h.remember('volti'); h.learn('verita'); h.join('bastianu');
    }
    if (chapter > 4) {
      h.level = 30;
      Object.assign(h.gifts, { vita: 10, filo: 9, forza: 10 }); Object.assign(h.bag, { pane: 11, mirto: 10 });
      h.take({ items: [], gear: ['corniola', 'lutto', 'bronzo'] });
      for (const id of ['corniola', 'lutto', 'bronzo'] as const) h.wear(id);
      h.remember('madre'); h.learn('compassione');
    }
    if (chapter > 5) {
      h.level = 36;
      Object.assign(h.gifts, { vita: 12, filo: 11, forza: 12 }); Object.assign(h.bag, { pane: 13, mirto: 11 });
      h.take({ items: [], gear: ['lucia', 'bisso', 'arpione'] });
      for (const id of ['lucia', 'bisso', 'arpione'] as const) h.wear(id);
      h.remember('amico'); h.learn('liberta');
    }
    if (chapter > 6) {
      h.level = 45;
      Object.assign(h.gifts, { vita: 15, filo: 14, forza: 15 }); Object.assign(h.bag, { pane: 14, mirto: 12 });
      h.take({ items: [], gear: ['lasu', 'broccato', 'filidoro'] });
      for (const id of ['lasu', 'broccato', 'filidoro'] as const) h.wear(id);
      h.remember('promessa'); h.learn('sacrificio');
    }
    return h;
  }

  static from(data: HeroData): Hero {
    const h = new Hero();
    Object.assign(h, { level: data.level, xp: data.xp, pending: data.pending, memories: [...data.memories], songs: [...data.songs], friends: [...data.friends ?? []], tales: [...data.tales ?? []] });
    Object.assign(h.gifts, data.gifts); Object.assign(h.bag, data.bag); Object.assign(h.worn, data.worn);
    h.owned.push(...data.owned);
    return h;
  }

  /** Esperienza che serve per passare al livello successivo. */
  get goal(): number { return (this.level + 1) * HERO.xpStep; }

  get stats(): Stats {
    const up = this.level - 1, s: Stats = {
      hp: HERO.hp + up * HERO.growth.hp + this.gifts.vita * GIFTS.vita.amount,
      thread: HERO.thread + up * HERO.growth.thread + this.gifts.filo * GIFTS.filo.amount,
      power: 1 + up * HERO.growth.power + this.gifts.forza * GIFTS.forza.amount, whip: 1, armor: 0, bp: 0,
    };
    for (const { gives } of [...SLOTS.flatMap((slot) => { const worn = this.worn[slot]; return worn ? [GEAR[worn]] : []; }), ...this.memories.map((m) => MEMORIES[m])])
      for (const [k, v] of Object.entries(gives) as [keyof Stats, number][]) s[k] += v;
    return s;
  }

  /** Aggiunge esperienza e dice quanti livelli ha fatto salire. */
  gain(xp: number): number {
    const before = this.level;
    for (this.xp += xp; this.xp >= this.goal;) { this.xp -= this.goal; this.level++; this.pending++; }
    return this.level - before;
  }

  choose(gift: GiftId): void { if (this.pending > 0) { this.pending--; this.gifts[gift]++; } }

  /** Mette via il bottino; ciò che va in un posto ancora vuoto si indossa subito. */
  take(loot: Loot): void {
    for (const id of loot.items) this.bag[id]++;
    for (const id of loot.gear) {
      if (this.owned.includes(id)) continue;
      this.owned.push(id);
      this.worn[GEAR[id].slot] ??= id;
    }
  }

  remember(id: MemoryId): void { if (!this.memories.includes(id)) this.memories.push(id); }
  forget(id: MemoryId): void { this.memories = this.memories.filter((m) => m !== id); }
  note(id: TaleId): void { if (!this.tales.includes(id)) this.tales.push(id); }
  join(id: FriendId): void { if (!this.friends.includes(id)) this.friends.push(id); }
  learn(id: SongId): void { if (!this.songs.includes(id)) this.songs.push(id); }

  /** Indossa un pezzo, o lo toglie se è già addosso. */
  wear(id: GearId): void {
    const { slot } = GEAR[id];
    if (this.worn[slot] === id) delete this.worn[slot];
    else if (this.owned.includes(id)) this.worn[slot] = id;
  }

  /** Cosa lascia un gruppo battuto. I pezzi unici non si ripetono: finiti quelli, restano le provviste. */
  spoils(foes: readonly FoeKind[], random: () => number = Math.random): Loot & { xp: number } {
    const loot = { xp: 0, items: [] as ItemId[], gear: [] as GearId[] };
    for (const kind of foes) {
      const f = FOES[kind];
      loot.xp += f.xp;
      for (const id of Object.keys(ITEMS) as ItemId[]) if (random() < f.drops[id]) loot.items.push(id);
      if (random() >= f.drops.gear) continue;
      const left = (Object.keys(GEAR) as GearId[]).filter((g) => !GEAR[g].chest && !this.owned.includes(g) && !loot.gear.includes(g));
      if (left.length) loot.gear.push(left[Math.floor(random() * left.length)]); else loot.items.push('pane');
    }
    return loot;
  }
}
