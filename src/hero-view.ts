import { make } from './dom';
import type { Hero, Loot } from './hero';
import { icon } from './icons';
import type { Input } from './input';
import { play } from './sfx';
import { GEAR, GIFTS, ITEMS, MEMORIES, SKILLS, SLOTS, SONGS, TALES, type Find, type GearId, type GiftId, type ItemId, type Slot } from './tuning';
import type { World } from './world';

const SLOT_NAMES: Record<Slot, string> = { lama: 'Zirogna', gioiello: 'Gioiello', veste: 'Veste' };
const GIFT_ICONS = { vita: 'vita', filo: 'filo', forza: 'forza' } as const;
const percent = (n: number) => `${Math.round(n * 100)}%`;
/** Chi tiene premuto Invio dalla battaglia non deve scegliere per sbaglio. */
const CALM = 350;

/** I fogli di Atzara: i premi dopo uno scontro o un forziere, e la bisaccia. */
export class HeroView {
  private openedAt = 0;
  private done: () => void = () => {};

  constructor(private readonly box: HTMLElement, private readonly input: Input) {}

  /** Frecce e levetta passano da un pulsante all'altro; conferma lo preme. */
  update(): void {
    const { input } = this, next = input.take('down') || input.take('right'), back = input.take('up') || input.take('left');
    if (!next && !back) return;
    const all = [...this.box.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')], at = all.indexOf(document.activeElement as HTMLButtonElement);
    all[(at + (next ? 1 : all.length - 1) + all.length) % all.length]?.focus();
    play('pick');
  }

  private open(...content: Node[]): Promise<void> {
    this.box.replaceChildren(...content);
    this.box.hidden = false;
    this.box.scrollTop = 0;
    this.openedAt = performance.now();
    return new Promise((resolve) => { this.done = resolve; });
  }

  close(): void { this.box.hidden = true; this.box.replaceChildren(); this.done(); }

  private button(className: string, content: (string | Node)[], act: () => void): HTMLButtonElement {
    const b = make('button', className);
    b.type = 'button';
    b.append(...content);
    b.addEventListener('click', () => { if (performance.now() - this.openedAt > CALM) act(); });
    return b;
  }

  // ---- premi ----

  /** Mostra i premi già messi via; before è com'era Atzara prima, se ha guadagnato esperienza. */
  spoils(title: string, hero: Hero, loot: Loot, before?: { level: number; xp: number; goal: number; gained: number }): Promise<void> {
    const list = make('ul', 'loot'), foot = make('div', 'foot'), head = make('h2', '', title);
    const count = new Map<ItemId, number>();
    for (const id of loot.items) count.set(id, (count.get(id) ?? 0) + 1);
    const line = (picture: Node, name: string, text: string, rare = false) => { const li = make('li', rare ? 'rare' : ''), words = make('span'); words.append(make('b', '', name), make('small', '', text)); li.append(picture, words); list.append(li); };
    for (const id of loot.gear) line(icon(id), GEAR[id].name, `${GEAR[id].text} · ${hero.worn[GEAR[id].slot] === id ? 'indossato' : 'nella bisaccia'}`, true);
    for (const [id, n] of count) line(icon(id), `${SKILLS[id].name}${n > 1 ? ` ×${n}` : ''}`, SKILLS[id].text.replace(' Consuma una provvista.', ''));
    const opened = this.open(head, ...(before ? [this.growth(hero, before)] : []), ...(list.childElementCount ? [list] : []), foot);
    this.finish(foot, hero);
    if (loot.gear.length) play('win');
    return opened;
  }

  /** Una storia trovata: si legge, e resta nel quaderno. */
  tale(hero: Hero, { tale, items }: Find, before: { level: number; xp: number; goal: number; gained: number }): Promise<void> {
    const page = make('blockquote', 'page'), list = make('ul', 'loot'), foot = make('div', 'foot');
    page.append(make('p', '', TALES[tale].text), make('small', '', `Tradizione sarda. Fonte: ${TALES[tale].source}`));
    for (const id of new Set(items)) { const li = make('li'), words = make('span'), n = items.filter((i) => i === id).length; words.append(make('b', '', `${SKILLS[id].name}${n > 1 ? ` ×${n}` : ''}`), make('small', '', 'Nella bisaccia')); li.append(icon(id), words); list.append(li); }
    const opened = this.open(make('h2', '', TALES[tale].name), page, this.growth(hero, before), list, foot);
    this.finish(foot, hero);
    return opened;
  }

  /** La barra dell'esperienza si riempie, passando per ogni livello salito. */
  private growth(hero: Hero, before: { level: number; xp: number; goal: number; gained: number }): HTMLElement {
    const row = make('div', 'gauge xp'), track = make('span', 'track'), fill = make('i'), name = make('span', 'label', `Livello ${before.level}`);
    track.append(fill);
    row.append(name, track, make('b', '', `+${before.gained} esperienza`));
    fill.style.width = percent(before.xp / before.goal);
    const step = async () => {
      const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
      await wait(250);
      for (let level = before.level; level < hero.level; level++) {
        fill.style.width = '100%';
        await wait(480);
        name.textContent = `Livello ${level + 1}`;
        play('boost');
        fill.style.transition = 'none'; fill.style.width = '0';
        await wait(30);
        fill.style.transition = '';
      }
      fill.style.width = percent(hero.xp / hero.goal);
    };
    void step();
    return row;
  }

  /** Prima i doni da scegliere, poi si può continuare. */
  private finish(foot: HTMLElement, hero: Hero): void {
    if (hero.pending) {
      const gifts = make('div', 'gifts'), level = hero.level - hero.pending + 1;
      for (const id of Object.keys(GIFTS) as GiftId[]) {
        const words = make('span');
        words.append(make('b', '', GIFTS[id].name), make('small', '', GIFTS[id].text));
        gifts.append(this.button('gift', [icon(GIFT_ICONS[id]), words], () => { hero.choose(id); play('heal'); this.finish(foot, hero); }));
      }
      foot.replaceChildren(make('p', 'level', `Livello ${level}! Scegli un dono`), gifts);
    } else foot.replaceChildren(this.button('main', ['Continua'], () => this.close()));
    foot.querySelector('button')!.focus();
  }

  // ---- bisaccia ----

  bag(world: World): Promise<void> {
    const opened = this.open();
    this.fill(world);
    return opened;
  }

  /** Memoria di Atzara: i ricordi che conserva e i canti risvegliati. */
  private mind(hero: Hero): HTMLElement {
    const part = make('section', 'mind'), list = make('ul');
    const line = (name: string, text: string, bonus: string) => { const li = make('li'), words = make('span'); words.append(make('b', '', name), make('small', '', text)); li.append(words, make('em', '', bonus)); list.append(li); };
    for (const s of hero.songs) line(SONGS[s].name, `${SONGS[s].skill}: ${SONGS[s].text}`, 'Canto');
    for (const m of hero.memories) line(MEMORIES[m].name, MEMORIES[m].text, MEMORIES[m].bonus);
    part.append(make('h3', '', 'Memoria di Atzara'), list);
    return part;
  }

  /** Il quaderno delle storie: ogni voce si apre con un clic. */
  private notebook(hero: Hero): HTMLElement {
    const part = make('section', 'notes'), all = Object.keys(TALES).length;
    part.append(make('h3', '', `Quaderno delle storie, ${hero.tales.length} di ${all}`));
    if (!hero.tales.length) part.append(make('p', 'none', 'Cerca le pietre incise e parla con chi incontri'));
    for (const id of hero.tales) {
      const text = make('p', '', TALES[id].text), name = this.button('tile', [make('b', '', TALES[id].name)], () => { text.hidden = !text.hidden; name.setAttribute('aria-expanded', String(!text.hidden)); play('pick'); });
      text.append(make('small', '', `Fonte: ${TALES[id].source}`)); text.hidden = true;
      name.setAttribute('aria-expanded', 'false');
      part.append(name, text);
    }
    return part;
  }

  private fill(world: World, focus?: string): void {
    const { hero } = world, s = hero.stats, facts = make('dl', 'facts');
    const fact = (name: string, value: string) => { const d = make('div'); d.append(make('dt', '', name), make('dd', '', value)); facts.append(d); };
    fact('Livello', `${hero.level}`); fact('Esperienza', `${hero.xp}/${hero.goal}`);
    fact('Vita', `${world.hp}/${s.hp}`); fact('Filo', `${world.thread}/${s.thread}`);
    fact('Danni', `+${percent(s.power - 1)}`);
    if (s.whip > 1) fact('Zirogna', `+${percent(s.whip - 1)}`);
    if (s.armor) fact('Danni subiti', `-${percent(s.armor)}`);
    if (s.bp) fact('Boost iniziale', `+${s.bp}`);

    const tile = (id: GearId | ItemId, name: string, text: string, note: string, on: boolean, act: () => void) => {
      const words = make('span');
      words.append(make('b', '', name), make('small', '', text));
      const b = this.button(`tile${on ? ' on' : ''}`, [icon(id), words, make('em', '', note)], () => { act(); this.fill(world, id); });
      b.dataset.id = id;
      return b;
    };
    const food = make('section');
    food.append(make('h3', '', 'Provviste'));
    for (const id of Object.keys(ITEMS) as ItemId[]) {
      const b = tile(id, `${SKILLS[id].name} ×${hero.bag[id]}`, SKILLS[id].text.replace(' Consuma una provvista.', ''), 'Usa', false, () => play(world.use(id) ? 'heal' : 'empty'));
      b.disabled = hero.bag[id] < 1 || world[ITEMS[id].heals] >= s[ITEMS[id].heals];
      food.append(b);
    }
    const gear = SLOTS.map((slot) => {
      const part = make('section'), mine = hero.owned.filter((g) => GEAR[g].slot === slot);
      part.append(make('h3', '', SLOT_NAMES[slot]));
      if (!mine.length) part.append(make('p', 'none', 'Ancora niente'));
      for (const id of mine) {
        const on = hero.worn[slot] === id, b = tile(id, GEAR[id].name, GEAR[id].text, on ? 'Togli' : 'Indossa', on, () => { hero.wear(id); world.settle(); play('parry'); });
        b.setAttribute('aria-pressed', String(on));
        part.append(b);
      }
      return part;
    });
    const shelves = make('div', 'shelves');
    shelves.append(food, ...gear, this.mind(hero), this.notebook(hero));
    const back = this.button('main', ['Chiudi'], () => this.close());
    this.box.replaceChildren(make('h2', '', 'Bisaccia'), facts, shelves, back);
    const again = this.box.querySelector<HTMLButtonElement>(`[data-id="${focus}"]:not(:disabled)`);
    (again ?? back).focus({ preventScroll: true });
  }
}
