import type { Battle, Event, Plan, Who } from './battle';
import { make } from './dom';
import { frame } from './hud';
import { icon } from './icons';
import type { Input } from './input';
import { play } from './sfx';
import type { Stage } from './stage';
import { BOOST, FOES, FRIENDS, HERO, ITEMS, SKILLS, type FriendId, type ItemId, type SkillId } from './tuning';

const IDS = Object.keys(SKILLS) as SkillId[];

/** Come il Filo del Destino racconta la prossima mossa di un nemico. */
const PLANS: Record<Plan, string> = { colpo: 'Colpirà', carica: 'Si prepara', forte: 'Colpo forte!', nodo: 'Ti annoderà', oblio: 'Farà dimenticare' };

interface Tag { box: HTMLButtonElement; plan: HTMLElement; shield: HTMLElement; badge: HTMLElement; weak: HTMLElement; bar: HTMLElement; shieldNow: number; brokenNow: boolean }

/** La schermata di battaglia: comandi, ordine dei turni, scudi e punti deboli. Racconta gli eventi delle regole uno alla volta. */
export class BattleView {
  /** Oltre 1 accelera il racconto, per le prove automatiche. */
  speed = 1;
  choosing = false;
  private battle!: Battle;
  private skill = 0;
  private boost = 0;
  private target = 0;
  private bp = 0;
  /** Quello che si vede: le regole sono già avanti di qualche evento. */
  private shownHp = 0;
  private shownThread = 0;
  private tags: Tag[] = [];
  private faces = new Map<string, HTMLCanvasElement>();
  private done: (won: boolean) => void = () => {};
  private readonly order = make('ol', 'order');
  private readonly menu = make('div', 'menu');
  private readonly text = make('p', 'about');
  private readonly pips = make('div', 'pips');
  private readonly less = make('button', 'step', '−');
  private readonly more = make('button', 'step', '+');
  private readonly go = make('button', 'go', 'Agisci');
  private readonly status = make('div', 'status');
  private readonly call = make('p', 'call');
  private readonly floats = make('div', 'floats');
  private rows: HTMLButtonElement[] = [];
  private stone = false;
  /** Di chi era l'ultimo turno, e la mossa che Atzara aveva scelto: la ritrova al turno dopo. */
  private last: 'hero' | FriendId = 'hero';
  private heroSkill = 0;
  /** I nemici liberati da Luce Gentile: se ne vanno in un volo di piume. */
  private freed = new Set<number>();
  private haze = 0;
  private fate = 0;
  private level = 1;
  /** L'abilità che Atzara non ricorda. */
  private lost: SkillId | null = null;

  constructor(private readonly over: HTMLElement, private readonly deck: HTMLElement, private readonly stage: Stage, private readonly input: Input) {
    this.order.setAttribute('aria-label', 'Ordine dei turni');
    this.call.setAttribute('aria-live', 'polite');
    this.less.setAttribute('aria-label', 'Meno Boost'); this.more.setAttribute('aria-label', 'Più Boost');
    IDS.forEach((id, i) => {
      const s = SKILLS[id], row = make('button', id in ITEMS ? 'skill item' : 'skill');
      row.append(icon(id), make('span', 'name', s.name), make('span', 'cost', s.life ? 'vita' : s.once ? '×1' : s.cost ? String(s.cost) : ''));
      row.addEventListener('click', () => { if (!this.choosing) return; if (this.skill === i && matchMedia('(hover: hover)').matches) this.confirm(); else { this.skill = i; this.refresh(); } });
      row.addEventListener('mousedown', (e) => e.preventDefault()); // il fuoco resta alla tastiera
      this.rows.push(row);
      this.menu.append(row);
    });
    const boost = make('div', 'boost');
    boost.append(this.less, this.pips, this.more);
    const action = make('div', 'action');
    action.append(boost, this.go);
    this.deck.append(this.text, this.status, this.menu, action);
    this.deck.style.setProperty('--frame', `url(${frame()})`);
    this.less.addEventListener('click', () => this.addBoost(-1));
    this.more.addEventListener('click', () => this.addBoost(1));
    this.go.addEventListener('click', () => this.confirm());
    for (const b of [this.less, this.more, this.go]) b.addEventListener('mousedown', (e) => e.preventDefault());
    this.over.append(this.order, this.floats, this.call);
  }

  /** Mostra lo scontro e si risolve quando finisce: vero se vinto. */
  async fight(battle: Battle, level: number): Promise<boolean> {
    this.battle = battle;
    this.level = level;
    this.skill = this.boost = this.heroSkill = 0;
    this.last = 'hero';
    this.target = 0;
    this.stone = false;
    this.haze = this.fate = 0;
    this.lost = null;
    this.freed.clear();
    this.faces.delete('hero'); // può essere cambiata dall'ultimo scontro
    this.stage.enterFight(battle.foes);
    for (const t of this.tags) t.box.remove();
    this.tags = battle.foes.map((f, i) => {
      const box = make('button', 'foe'), badge = make('span', 'badge'), shield = make('b'), weak = make('span', 'weak'), bar = make('i'), plan = make('span', 'plan');
      plan.hidden = true;
      const life = make('span', 'life');
      life.append(bar);
      badge.append(icon('scudo'), shield);
      box.append(badge, make('span', 'name', `${f.name}, liv. ${f.level}`), life, weak, plan);
      box.addEventListener('mousedown', (e) => e.preventDefault());
      box.addEventListener('click', () => { if (this.choosing && f.hp > 0) { this.target = i; this.refresh(); } });
      this.over.append(box);
      return { box, plan, shield, badge, weak, bar, shieldNow: f.shield, brokenNow: false };
    });
    this.over.hidden = this.deck.hidden = false;
    battle.foes.forEach((_, i) => this.refreshTag(i));
    this.shownHp = battle.hp; this.shownThread = battle.thread;
    this.bp = battle.bp;
    this.setStatus(battle.hp, battle.thread);
    this.refresh();
    const finished = new Promise<boolean>((resolve) => { this.done = resolve; });
    const opening = battle.begin();
    await this.wait(650);
    void this.tell(opening);
    return finished;
  }

  close(): void {
    this.over.hidden = this.deck.hidden = true;
    this.choosing = false;
    this.floats.replaceChildren();
  }

  private wait(ms: number): Promise<void> { return new Promise((r) => setTimeout(r, ms / this.speed)); }

  // ---- comandi ----

  /** Da chiamare a ogni fotogramma. */
  update(): void {
    const wide = this.over.clientWidth, high = this.over.clientHeight;
    const spots = this.tags.map((t, i) => {
      const p = this.stage.project(i, 'foot');
      return { box: t.box, x: p.x * wide, y: p.y * high, w: t.box.offsetWidth / 2, h: t.box.offsetHeight };
    }).filter((t) => t.w);
    // le targhette non si coprono fra loro, non escono e non finiscono sotto i comandi
    const floor = getComputedStyle(this.deck).position === 'absolute' ? this.deck.offsetTop + this.text.offsetTop : high;
    for (const t of spots) t.y = Math.min(t.y, floor - t.h - 4);
    spots.sort((a, b) => a.x - b.x);
    const apart = (list: typeof spots, way: 1 | -1) => list.forEach((t, i) => {
      for (const o of list.slice(0, i)) if (Math.abs(o.y - t.y) < Math.max(o.h, t.h)) t.x = way * Math.max(way * t.x, way * o.x + o.w + t.w + 3);
      t.x = Math.max(t.w + 2, Math.min(wide - t.w - 2, t.x));
    });
    apart(spots, 1); apart([...spots].reverse(), -1);
    for (const t of spots) { t.box.style.left = `${t.x}px`; t.box.style.top = `${t.y}px`; }
    const step = (key: 'up' | 'down' | 'left' | 'right') => this.input.take(key);
    const up = step('up'), down = step('down'), left = step('left'), right = step('right'), more = this.input.take('more'), less = this.input.take('less'), confirm = this.input.take('confirm');
    if (!this.choosing) return;
    if (up || down) {
      do this.skill = (this.skill + (down ? 1 : IDS.length - 1)) % IDS.length; while (!this.battle.knows(IDS[this.skill]));
      this.boost = Math.min(this.boost, this.battle.maxBoost(IDS[this.skill])); play('pick'); this.refresh(); }
    if (left || right) {
      const alive = this.battle.alive, at = alive.indexOf(this.target);
      this.target = alive[(at + (right ? 1 : alive.length - 1)) % alive.length];
      play('pick'); this.refresh();
    }
    if (more || less) this.addBoost(more ? 1 : -1);
    if (confirm) this.confirm();
  }

  private addBoost(n: number): void {
    if (!this.choosing) return;
    const next = Math.max(0, Math.min(this.battle.maxBoost(IDS[this.skill]), this.boost + n));
    if (next === this.boost) { play('empty'); return; }
    this.boost = next;
    play(n > 0 ? 'boost' : 'pick');
    if (n > 0) this.stage.effect('boost', 'hero');
    this.refresh();
  }

  private confirm(): void {
    if (!this.choosing) return;
    const id = IDS[this.skill];
    if (!this.battle.canUse(id)) { play('empty'); this.say(id in ITEMS ? 'La bisaccia ne è vuota' : this.battle.lost?.skill === id ? 'Atzara non se la ricorda più' : this.battle.spent.has(id) ? 'Rinascere è possibile una volta sola' : SKILLS[id].life ? 'Non le resta abbastanza vita' : 'Non c\'è abbastanza filo'); return; }
    this.choosing = false;
    const events = this.battle.act(id, this.boost, this.target);
    this.refresh();
    void this.tell(events);
  }

  private refresh(): void {
    this.rows.forEach((r, i) => { r.hidden = !this.battle.knows(IDS[i]); });
    const shown = this.rows.filter((r) => !r.hidden).length;
    this.menu.classList.toggle('few', shown <= 6);
    this.menu.classList.toggle('many', shown > 12);
    const id = IDS[this.skill], s = SKILLS[id];
    this.rows.forEach((r, i) => { r.classList.toggle('on', i === this.skill); r.classList.toggle('poor', !this.battle.canUse(IDS[i])); r.classList.toggle('lost', IDS[i] === this.lost); r.querySelector('.name')!.textContent = IDS[i] === this.lost ? '? ? ?' : SKILLS[IDS[i]].name; r.setAttribute('aria-pressed', String(i === this.skill)); if (IDS[i] in ITEMS) r.querySelector('.cost')!.textContent = `×${this.battle.bag[IDS[i] as ItemId]}`; });
    this.text.replaceChildren(make('b', '', id === this.lost ? '? ? ?' : s.name), id === this.lost ? 'Atzara non ricorda questa abilità. Le tornerà in mente tra poco.' : s.text);
    this.pips.replaceChildren(...Array.from({ length: BOOST.max }, (_, i) => make('i', i < this.bp ? (i >= this.bp - this.boost ? 'spent' : 'full') : '')));
    this.pips.setAttribute('aria-label', `${this.bp} punti Boost, ${this.boost} da spendere`);
    this.deck.classList.toggle('waiting', !this.choosing);
    for (const b of [...this.rows, this.less, this.more, this.go]) b.disabled = !this.choosing;
    this.stage.setAura(this.choosing ? this.boost : 0);
    const aimed = (i: number) => this.choosing && !!s.element && (s.all || i === this.target);
    this.tags.forEach((t, i) => t.box.classList.toggle('aimed', aimed(i) && this.battle.foes[i].hp > 0));
  }

  private refreshTag(i: number): void {
    const f = this.battle.foes[i], t = this.tags[i];
    t.shield.textContent = t.brokenNow ? '' : String(t.shieldNow);
    t.badge.replaceChildren(icon(t.brokenNow ? 'rotto' : 'scudo', t.brokenNow ? 'Scudo rotto' : 'Scudo'), t.shield);
    t.box.classList.toggle('broken', t.brokenNow);
    t.weak.replaceChildren(...f.weak.map((w) => (f.known.has(w) ? icon(w, `Debole a ${SKILLS[w].name}`) : icon('ignoto', 'Punto debole da scoprire'))));
  }

  private setStatus(hp: number, thread: number): void {
    const bar = (name: string, now: number, max: number, kind: string) => {
      const row = make('div', `gauge ${kind}`), track = make('span', 'track'), fill = make('i');
      fill.style.width = `${now / max * 100}%`;
      track.append(fill);
      row.append(make('span', 'label', name), make('b', '', `${now}/${max}`), track);
      return row;
    };
    const name = make('strong', '', `${HERO.name} `);
    name.append(make('small', '', this.haze ? `annebbiata (${this.haze})` : this.fate ? `vede il futuro (${this.fate})` : this.stone ? 'cuore di pietra' : `liv. ${this.level}`));
    this.status.replaceChildren(this.portrait('hero', 'mine'), name, bar('Vita', hp, this.battle.stats.hp, 'hp'), bar('Filo', thread, this.battle.stats.thread, 'thread'));
  }

  private portrait(kind: 'hero' | Parameters<Stage['face']>[0], className = ''): HTMLCanvasElement {
    let face = this.faces.get(kind);
    if (!face) this.faces.set(kind, face = this.stage.face(kind));
    const c = make('canvas', className);
    c.width = face.width; c.height = face.height;
    c.getContext('2d')!.drawImage(face, 0, 0);
    return c;
  }

  private setOrder(now: Who[], next: Who[]): void {
    const chip = (who: Who, first: boolean) => {
      const kind = typeof who === 'number' ? this.battle.foes[who].kind : who;
      const li = make('li', `${typeof who === 'number' ? '' : 'ours'} ${first ? 'now' : ''}`);
      li.append(this.portrait(kind));
      li.setAttribute('aria-label', who === 'hero' ? HERO.name : typeof who === 'number' ? this.battle.foes[who].name : FRIENDS[who].name);
      return li;
    };
    this.order.replaceChildren(...now.map((w, i) => chip(w, i === 0)), make('li', 'gap', 'poi'), ...next.map((w) => chip(w, false)));
  }

  private say(text: string): void {
    this.call.textContent = text;
    this.call.getAnimations().forEach((a) => a.cancel());
    this.call.animate([{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: 1500 / this.speed, fill: 'forwards' });
  }

  private float(who: Who, text: string, kind: string): void {
    const p = this.stage.project(who, 'chest'), f = make('span', kind, text);
    f.style.left = `${p.x * 100 + (Math.random() - 0.5) * 4}%`; f.style.top = `${p.y * 100 - 3}%`;
    this.floats.append(f);
    f.animate([{ transform: 'translate(-50%, 0) scale(1.7)', opacity: 1 }, { transform: 'translate(-50%, -30%) scale(1)', opacity: 1, offset: 0.18 }, { transform: 'translate(-50%, -70%) scale(1)', opacity: 1, offset: 0.7 }, { transform: 'translate(-50%, -140%) scale(1)', opacity: 0 }], { duration: 1000 })
      .finished.then(() => f.remove(), () => f.remove());
  }

  // ---- racconto ----

  private async tell(events: Event[]): Promise<void> {
    const { stage, battle } = this;
    let landed = 0, skill: SkillId = 'zirogna', boost = 0;
    for (const e of events) {
      if (e.type === 'round') { this.bp = e.bp; this.setOrder(e.order, e.next); this.refresh(); }
      else if (e.type === 'turn') {
        stage.heroHome(); stage.heroThread(null);
        this.setOrder(e.order, e.next);
        if (typeof e.who === 'number') { await this.wait(260); continue; }
        this.heroSkill = this.last === 'hero' ? this.skill : this.heroSkill;
        if (e.who !== this.last) this.skill = e.who === 'hero' ? this.heroSkill : IDS.findIndex((id) => SKILLS[id].by === e.who);
        this.last = e.who;
        if (e.who !== 'hero') this.say(`Tocca a ${FRIENDS[e.who].name}`);
        this.boost = 0;
        if (!(battle.foes[this.target]?.hp > 0)) this.target = battle.alive[0];
        this.choosing = true;
        this.input.clear();
        this.refresh();
      } else if (e.type === 'skill') {
        ({ skill, boost } = e);
        this.bp = e.bp;
        this.refresh();
        this.shownThread = e.thread;
        this.setStatus(this.shownHp, e.thread);
        this.say(SKILLS[skill].name + (boost ? ` · Boost ${boost}` : ''));
        if (boost) { stage.effect('boost', 'hero'); stage.setAura(boost); play('boost'); await this.wait(260); }
        landed = -1;
      } else if (e.type === 'miss') {
        if (landed !== e.hit) { landed = e.hit; await this.swing(skill, e.who, boost); }
        stage.show('svanisce', e.who);
        play('wind');
        this.float(e.who, 'Illusione', 'plain');
        await this.wait(260);
      } else if (e.type === 'reveal') {
        await this.wait(stage.heroPlay('cast'));
        play('song');
        stage.show('occhi', ...this.standing());
        battle.foes.forEach((f, i) => { if (!this.tags[i].box.classList.contains('gone')) { this.refreshTag(i); if (f.fake) this.float(i, 'Svelata', 'weak'); } });
        await this.wait(700);
      } else if (e.type === 'illusion') {
        stage.foeReturn(e.who);
        const t = this.tags[e.who];
        t.bar.style.width = `${e.hp / battle.foes[e.who].maxHp * 100}%`; t.shieldNow = e.shield; t.brokenNow = false;
        this.refreshTag(e.who);
        this.tags[e.who].box.classList.remove('gone');
        play('swarm');
        await this.wait(300);
      } else if (e.type === 'purify') {
        stage.show('cura', e.who);
        if (e.freed) this.freed.add(e.who);
        if (e.calmed) stage.setCharging(-1);
        this.tags[e.who].shieldNow = e.shield;
        this.refreshTag(e.who);
        if (e.freed || e.calmed) this.float(e.who, e.freed ? 'In pace' : 'Placato', 'cure');
        play('light');
        await this.wait(380);
      } else if (e.type === 'feed') {
        this.tags[e.who].bar.style.width = `${e.hp / battle.foes[e.who].maxHp * 100}%`;
        this.float(e.who, `+${e.amount}`, 'cure');
        await this.wait(350);
      } else if (e.type === 'fate') {
        const fresh = e.left > 0 && this.fate < e.left;
        this.fate = e.left;
        if (fresh) { await this.wait(stage.heroPlay('cast')); stage.show('destino', 'hero'); play('song'); }
        this.tags.forEach((t, i) => { const p = e.plans[i]; t.plan.hidden = !p; t.plan.textContent = p ? PLANS[p] : ''; t.plan.classList.toggle('danger', p === 'forte' || p === 'carica'); });
        this.setStatus(this.shownHp, this.shownThread);
        if (fresh) await this.wait(500);
      } else if (e.type === 'dodge') {
        stage.show('maestrale', 'hero');
        play('wind');
        this.float('hero', 'Schivato', 'cure');
        await this.wait(520);
      } else if (e.type === 'tangle') {
        this.say(e.amount ? 'I fili ti annodano le mani' : 'I fili ti sfiorano');
        stage.foeLunge(e.who);
        play('throw');
        await this.wait(260);
        stage.show('nodo', 'hero');
        this.bp = e.bp;
        this.float('hero', e.amount ? `-${e.amount} Boost` : 'Nessun effetto', e.amount ? 'pain' : 'plain');
        this.refresh();
        await this.wait(520);
      } else if (e.type === 'rebirth') {
        await this.wait(stage.heroPlay('cast'));
        play('song');
        stage.show('rinascita', 'hero'); stage.burst('hero', 'gold', 40);
        this.float('hero', 'Rinata', 'cure');
        this.shownHp = e.hp; this.shownThread = e.thread;
        this.setStatus(e.hp, e.thread);
        await this.wait(1500);
      } else if (e.type === 'offer') {
        await this.wait(stage.heroPlay('cast'));
        stage.show('dono', 'hero'); stage.burst('hero', 'blood', 20);
        play('heart');
        this.float('hero', `-${e.amount} vita`, 'pain');
        this.shownHp = e.hp;
        this.setStatus(e.hp, this.shownThread);
        await this.wait(520);
      } else if (e.type === 'crack') {
        this.tags[e.who].shieldNow = e.shield;
        this.refreshTag(e.who);
        stage.burst(e.who, 'bone', 12);
        play('parry');
        await this.wait(160);
      } else if (e.type === 'forget') {
        if (e.who < 0) {
          if (e.left) continue;
          this.lost = null;
          this.float('hero', 'Ricorda!', 'cure');
          this.refresh();
          await this.wait(300);
          continue;
        }
        stage.foeLunge(e.who);
        play('swarm');
        await this.wait(300);
        stage.show('oblio', 'hero');
        this.lost = e.skill;
        this.say(`Atzara dimentica: ${SKILLS[e.skill].name}`);
        this.refresh();
        await this.wait(1100);
      } else if (e.type === 'gift') {
        this.bp = e.bp;
        stage.friendPlay('hero');
        play('nota');
        await this.wait(560);
        stage.effect('boost', 'hero');
        this.float('hero', '+1 Boost', 'cure');
        this.refresh();
        await this.wait(350);
      } else if (e.type === 'hit' && e.who === 'hero') {
        stage.heroHurt();
        stage.shake(e.amount > 18 ? 5 : 2.6);
        play('hurt');
        this.float('hero', String(e.amount), 'pain');
        this.shownHp = e.hp;
        this.setStatus(e.hp, this.shownThread);
        await this.wait(430);
      } else if (e.type === 'hit') {
        const i = e.who as number;
        if (landed !== e.hit) { landed = e.hit; await this.swing(skill, i, boost); }
        stage.foeHurt(i, e.weak);
        if (skill !== 'vento' && skill !== 'luce' && skill !== 'dono') stage.show(e.weak ? 'debole' : 'colpo', i);
        stage.burst(i, skill === 'vento' ? 'wind' : 'gold', e.weak ? 12 : 5);
        stage.shake(e.weak ? 2 : 1);
        play('hit');
        this.float(i, String(e.amount), e.weak ? 'weak' : 'plain');
        const t = this.tags[i];
        t.shieldNow = e.shield;
        t.bar.style.width = `${e.hp / battle.foes[i].maxHp * 100}%`;
        this.refreshTag(i);
        await this.wait(e === events.at(-1) ? 300 : SKILLS[skill].all ? 60 : 230);
      } else if (e.type === 'break') {
        this.tags[e.who].brokenNow = true;
        this.refreshTag(e.who);
        stage.setCharging(-1);
        stage.show('rotto', e.who); stage.effect('break', e.who); stage.burst(e.who, 'bone', 26); stage.shake(5);
        play('break');
        this.float(e.who, 'BREAK', 'break');
        await this.wait(800);
      } else if (e.type === 'recover') {
        const t = this.tags[e.who];
        t.brokenNow = false; t.shieldNow = e.shield;
        this.refreshTag(e.who);
        await this.wait(200);
      } else if (e.type === 'strike') {
        if (e.heavy) { this.say(FOES[battle.foes[e.who].kind].heavy!.name); await this.wait(300); }
        stage.setCharging(-1);
        stage.foeLunge(e.who);
        play('dash');
        await this.wait(210);
        stage.struck(battle.foes[e.who].kind, e.heavy);
        if (e.heavy) await this.wait(220);
      } else if (e.type === 'charge') {
        stage.setCharging(e.who);
        this.say(FOES[battle.foes[e.who].kind].heavy!.warn);
        play('warn');
        await this.wait(1100);
      } else if (e.type === 'heal') {
        if (skill === 'ballu') { stage.friendPlay('hero'); play('ballu'); await this.wait(500); } else await this.wait(stage.heroPlay(skill === 'gentile' ? 'cast' : 'heal'));
        stage.show(skill === 'ballu' ? 'ballu' : skill === 'gentile' ? 'gentile' : skill === 'erbe' ? 'rosmarino' : 'cura', 'hero');
        if (skill === 'erbe') stage.burst('hero', 'leaf', 20);
        play('heal');
        this.float('hero', `+${e.amount}`, 'cure');
        this.shownHp = e.hp;
        this.setStatus(e.hp, this.shownThread);
        await this.wait(600);
      } else if (e.type === 'spin') {
        await this.wait(stage.heroPlay('heal'));
        stage.show('mirto', 'hero');
        play('heal');
        this.float('hero', `+${e.amount} filo`, 'cure');
        this.shownThread = e.thread;
        this.setStatus(this.shownHp, e.thread);
        await this.wait(600);
      } else if (e.type === 'steal') {
        this.float('hero', `-${e.amount} filo`, 'pain');
        this.shownThread = e.thread;
        this.setStatus(this.shownHp, e.thread);
        await this.wait(500);
      } else if (e.type === 'stone') {
        const fresh = !this.stone;
        this.stone = e.left > 0;
        stage.setStone(this.stone);
        this.setStatus(this.shownHp, this.shownThread);
        if (fresh && this.stone) { stage.effect('break', 'hero'); stage.burst('hero', 'bone', 34); stage.shake(3); play('break'); await this.wait(600); }
      } else if (e.type === 'haze') {
        const before = this.haze;
        this.haze = e.left;
        stage.setHaze(e.left > 0);
        this.setStatus(this.shownHp, this.shownThread);
        if (e.left && !before) { this.say('Il mirto dà alla testa'); await this.wait(700); }
      } else if (e.type === 'guard') { stage.show('difesa', 'hero'); play('parry'); await this.wait(420); }
      else if (e.type === 'fall') {
        if (typeof e.who !== 'number') { stage.heroFall(); await this.wait(900); } else { stage.foeFall(e.who, this.freed.has(e.who)); this.tags[e.who].box.classList.add('gone'); await this.wait(240); }
      } else {
        for (const [i, f] of battle.foes.entries()) if (f.fake && !this.tags[i].box.classList.contains('gone')) { stage.foeFall(i); this.tags[i].box.classList.add('gone'); }
        stage.heroThread(null); stage.heroHome(); stage.setAura(0);
        play(e.won ? 'win' : 'hurt');
        this.say(e.won ? 'Vittoria!' : 'Atzara è caduta');
        await this.wait(1300);
        this.done(e.won);
      }
    }
  }

  /** I nemici ancora in piedi in scena. */
  private standing(): number[] { return [...this.tags.keys()].filter((i) => !this.tags[i].box.classList.contains('gone')); }

  private async swing(skill: SkillId, i: number, boost: number): Promise<void> {
    const { stage } = this;
    stage.heroThread(null);
    if (skill === 'zirogna') { const t = stage.heroPlay('slash', i); await this.wait(t * 0.6); play('whip'); await this.wait(t * 0.4); stage.burst(i, 'bone', 8); }
    else if (skill === 'nota') { stage.friendPlay(i); play('nota'); await this.wait(600); }
    else if (skill === 'filo') { const t = stage.heroPlay('thread'); await this.wait(t * 0.85); play('throw'); stage.heroThread(i); await this.wait(t * 0.15); }
    else if (skill === 'luce' || skill === 'vento' || skill === 'dono') { await this.wait(stage.heroPlay('cast')); play(skill === 'vento' ? 'wind' : 'light'); stage.show(skill === 'vento' ? 'maestrale' : 'raggio', ...(SKILLS[skill].all ? this.standing() : [i])); if (boost) stage.effect(skill === 'vento' ? 'vento' : 'luce', i, boost); await this.wait(280); }
  }
}
