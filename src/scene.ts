import { make } from './dom';
import type { Input } from './input';
import { music, play } from './sfx';
import type { Stage } from './stage';
import { FACELESS, VOICES, type Actor, type Extra, type Option, type Scene, type Step, type Voice } from './story';
import { MEMORIES, type Point } from './tuning';
import { FACINGS, type World } from './world';

interface Walk { who: Actor; from: Point; to: Point; ms: number; at: number; done(): void }

const PACE = 26; // ms per lettera

/** Il regista: recita una scena un passo alla volta, tra le bande nere, e si può saltare. */
export class Director {
  /** Oltre 1 accelera le attese, per le prove automatiche. */
  speed = 1;
  /** Vero dopo "Salta": ogni passo si applica subito, così la scena finisce comunque nello stato giusto. */
  private skipped = false;
  private walks: Walk[] = [];
  private next: (() => void) | null = null;
  private typed = 0;
  private words = '';
  private options: HTMLButtonElement[] = [];
  private readonly veil = make('div', 'veil');
  private readonly line = make('div', 'line');
  private readonly face = make('span', 'face');
  private readonly name = make('b');
  private readonly shown = make('span');
  private readonly rest = make('span', 'rest');
  private readonly heading = make('div', 'heading');
  private readonly skipper = make('button', 'skip', 'Salta la scena');
  private readonly more = make('button', 'more', 'Avanti');

  constructor(private readonly box: HTMLElement, private readonly stage: Stage, private readonly world: World, private readonly input: Input) {
    const text = make('p');
    text.setAttribute('aria-live', 'polite');
    text.append(this.name, this.shown, this.rest);
    this.line.append(this.face, text, this.more);
    this.heading.append(make('strong'), make('span'));
    const frame = make('div', 'frame'); // bande, titoli e buio stanno sulla scena; il testo può scendere sotto
    frame.append(this.veil, make('i', 'bar'), make('i', 'bar low'), this.heading);
    box.append(frame, this.line, this.skipper);
    this.skipper.addEventListener('click', (e) => { e.stopPropagation(); this.skip(); });
    box.addEventListener('click', () => this.advance());
  }

  async run(scene: Scene): Promise<void> {
    const { stage, world } = this;
    this.skipped = false;
    this.line.hidden = this.heading.hidden = true;
    this.box.hidden = false;
    this.veil.style.transition = 'none'; this.veil.style.opacity = '0';
    this.input.clear();
    world.moving = false;
    music(null); // la scena sceglie da sé la sua musica, e il silenzio è una scelta
    for (const step of scene) await this.play(step);
    this.walks.forEach((w) => this.arrive(w));
    this.walks = [];
    this.box.hidden = true;
    world.moving = false;
    music(null);
    stage.endScene(world);
    this.input.clear();
  }

  skip(): void { if (this.options.length) return; this.skipped = true; this.walks.forEach((w) => this.arrive(w)); this.walks = []; this.next?.(); }

  /** Prima completa la battuta, poi passa alla prossima. */
  advance(): void {
    if (!this.next || this.line.hidden) return;
    if (this.typed < this.words.length) { this.typed = this.words.length; this.spell(); return; }
    play('pick');
    this.next();
  }

  /** Da chiamare a ogni fotogramma. */
  update(delta: number): void {
    const dt = Math.min(delta, 100) * this.speed;
    if (this.input.take('pause')) this.skip();
    if (this.options.length) this.pick();
    else if (this.input.take('confirm')) this.advance();
    if (this.typed < this.words.length) { this.typed = Math.min(this.words.length, this.typed + dt / PACE); this.spell(); }
    for (const w of this.walks) {
      w.at += dt;
      const k = Math.min(1, w.at / w.ms);
      this.put(w.who, { x: w.from.x + (w.to.x - w.from.x) * k, y: w.from.y + (w.to.y - w.from.y) * k }, true);
      if (k === 1) this.arrive(w);
    }
    this.walks = this.walks.filter((w) => w.at < w.ms);
  }

  private arrive(w: Walk): void { w.at = w.ms; this.put(w.who, w.to, false); w.done(); }

  private spell(): void {
    const n = Math.floor(this.typed);
    this.shown.textContent = this.words.slice(0, n); this.rest.textContent = this.words.slice(n);
  }

  private wait(ms: number): Promise<void> { return this.skipped ? Promise.resolve() : new Promise((r) => { const t = setTimeout(done, ms / this.speed), self = this; function done() { clearTimeout(t); self.next = null; r(); } this.next = done; }); }

  /** Mostra una battuta e aspetta il giocatore. */
  private async speak(text: string, who?: Voice, as?: string): Promise<void> {
    if (this.skipped) return;
    this.line.classList.toggle('narr', !who);
    this.name.textContent = who ? as ?? VOICES[who] : '';
    this.face.replaceChildren(...(who && who !== FACELESS ? [this.stage.likeness(who)] : []));
    this.words = text; this.typed = matchMedia('(prefers-reduced-motion: reduce)').matches ? text.length : 0;
    this.spell();
    this.line.hidden = false;
    await new Promise<void>((r) => { this.next = r; });
    this.next = null;
    this.line.hidden = true;
    this.words = ''; this.typed = 0;
  }

  /** Una scelta vera: non si salta, e la scena riprende da lì. */
  private async ask(question: string, options: Option[]): Promise<Option> {
    this.skipped = false;
    this.line.classList.remove('narr');
    this.line.classList.add('asking');
    this.line.classList.toggle('full', options.length > 4);
    this.name.textContent = question;
    this.shown.textContent = this.rest.textContent = '';
    this.veil.style.opacity = '0';
    this.skipper.hidden = true;
    const list = make('div', 'options');
    const chosen = await new Promise<Option>((resolve) => {
      this.options = options.map((o) => {
        const b = make('button');
        b.append(make('b', '', o.label), make('small', '', o.note));
        b.addEventListener('click', (e) => { e.stopPropagation(); play('pick'); resolve(o); });
        return b;
      });
      list.append(...this.options);
      this.face.replaceChildren(this.stage.likeness('atzara'));
      this.line.append(list);
      this.line.hidden = false;
      this.options[0].focus();
    });
    this.options = [];
    list.remove();
    this.line.classList.remove('asking', 'full');
    this.line.hidden = true;
    this.skipper.hidden = false;
    scrollTo({ top: 0 }); // sugli schermi bassi le risposte fanno scorrere la pagina
    return chosen;
  }
  /** Atzara dona un ricordo a scelta. L'ultimo non si può chiedere: allora dà qualcosa di sé. */
  private async give({ give, each, none }: Extract<Step, { give: string }>): Promise<void> {
    const { hero } = this.world;
    if (hero.memories.length < 2) { for (const step of none) await this.play(step); return; }
    const { then } = await this.ask(give, hero.memories.map((m) => ({ label: MEMORIES[m].name, note: `${MEMORIES[m].text} (${MEMORIES[m].bonus})`, then: [{ forget: m }, ...each[m]] })));
    for (const step of then) await this.play(step);
  }
  private pick(): void {
    const { input } = this, on = input.take('down') || input.take('right'), back = input.take('up') || input.take('left'), at = this.options.indexOf(document.activeElement as HTMLButtonElement);
    if (on || back) { this.options[(at + (on ? 1 : this.options.length - 1) + this.options.length) % this.options.length].focus(); play('pick'); }
    if (input.take('confirm') && at >= 0) this.options[at].click();
  }

  private put(who: Actor, at: Point, moving: boolean): void {
    if (who === 'atzara') { this.world.player.x = at.x; this.world.player.y = at.y; this.world.moving = moving; } else this.stage.move(who, at, moving);
  }
  private spot(who: Actor): Point { return who === 'atzara' ? this.world.player : this.stage.whereIs(who); }
  /** Come a teatro: chi sta fermo di profilo si volta un poco verso il pubblico. */
  private look(who: Actor, at: Point, walking = false): void {
    const from = this.spot(who);
    let angle = Math.atan2(at.y - from.y, at.x - from.x);
    if (!walking && Math.abs(Math.sin(angle)) < 0.38) angle = Math.cos(angle) > 0 ? (who === 'atzara' ? angle : 0.5) : Math.PI - (who === 'atzara' ? Math.PI / 4 : 0.5);
    if (who === 'atzara') this.world.facing = FACINGS[(Math.round(angle / (Math.PI / 4)) + 8) % 8]; else this.stage.turn(who, angle);
  }

  private async play(s: Step): Promise<void> {
    const { stage, world, skipped } = this;
    if ('narr' in s) await this.speak(s.narr);
    else if ('say' in s) await this.speak(s.text, s.say, s.as);
    else if ('choose' in s) for (const step of (await this.ask(s.choose, s.options)).then) await this.play(step);
    else if ('give' in s) await this.give(s);
    else if ('wait' in s) await this.wait(s.wait);
    else if ('title' in s) {
      if (skipped) return;
      this.heading.children[0].textContent = s.title; this.heading.children[1].textContent = s.sub;
      this.heading.hidden = false;
      this.heading.animate([{ opacity: 0 }, { opacity: 1, offset: 0.25 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }], { duration: 4600 / this.speed, fill: 'both' });
      await this.wait(4600);
      this.heading.hidden = true;
    }
    else if ('shot' in s) stage.film(s.shot, skipped ? 0 : (s.ms ?? 1500) / this.speed);
    else if ('set' in s) stage.dress(s.set, s.mood);
    else if ('mood' in s) stage.light(s.mood, skipped ? 0 : s.ms / this.speed);
    else if ('fade' in s) {
      const ms = s.ms ?? 600;
      this.veil.style.transition = skipped ? 'none' : `opacity ${ms / this.speed}ms`;
      this.veil.style.opacity = s.fade === 'nero' ? '1' : '0';
      if (ms) await this.wait(ms);
    }
    else if ('enter' in s) {
      if (s.enter === 'atzara') { this.put('atzara', s.at, false); stage.heroShown = true; this.world.facing = 'up'; } else stage.enter(s.enter, s.at, s.as);
      if (s.look) this.look(s.enter, s.look);
    }
    else if ('walk' in s) {
      this.look(s.walk, s.to, true);
      if (skipped) { this.put(s.walk, s.to, false); return; }
      const over = new Promise<void>((done) => { this.walks.push({ who: s.walk, from: { ...this.spot(s.walk) }, to: s.to, ms: s.ms, at: 0, done }); });
      if (!s.along) await over;
    }
    else if ('look' in s) this.look(s.look, s.at);
    else if ('leave' in s) { if (s.leave === 'atzara') stage.heroShown = false; else { this.walks = this.walks.filter((w) => w.who !== s.leave); stage.leave(s.leave as Extra); } }
    else if ('foes' in s) stage.crowd = s.foes;
    else if ('prop' in s) stage.prop(s.prop, s.on);
    else if ('when' in s) { for (const step of world.hero.memories.includes(s.when) ? s.then : s.otherwise ?? []) await this.play(step); }
    else if ('glow' in s) stage.shine(s.glow, s.fire ? 'fuoco' : 'oro');
    else if ('remember' in s) world.hero.remember(s.remember);
    else if ('forget' in s) { world.hero.forget(s.forget); world.settle(); }
    else if ('learn' in s) world.hero.learn(s.learn);
    else if ('join' in s) world.hero.join(s.join);
    else if (skipped) return;
    else if ('fx' in s) stage.flash(s.fx, s.at);
    else if ('swarm' in s) stage.swarm(s.swarm, s.to, s.ms / this.speed, s.gold);
    else if ('sound' in s) play(s.sound);
    else if ('shake' in s) stage.shake(s.shake);
    else music(s.music);
  }
}
