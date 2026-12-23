import { make } from './dom';
import type { Input } from './input';
import { music, play } from './sfx';
import type { Stage } from './stage';
import { VOICES, type Actor, type Extra, type Scene, type Step } from './story';
import type { Point } from './tuning';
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
    for (const step of scene) await this.play(step);
    this.walks.forEach((w) => this.arrive(w));
    this.walks = [];
    this.box.hidden = true;
    world.moving = false;
    music(null);
    stage.endScene(world);
    this.input.clear();
  }

  skip(): void { this.skipped = true; this.walks.forEach((w) => this.arrive(w)); this.walks = []; this.next?.(); }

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
    if (this.input.take('confirm')) this.advance();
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
  private async speak(text: string, who?: Actor): Promise<void> {
    if (this.skipped) return;
    this.line.classList.toggle('narr', !who);
    this.name.textContent = who ? VOICES[who] : '';
    this.face.replaceChildren(...(who ? [this.stage.likeness(who)] : []));
    this.words = text; this.typed = matchMedia('(prefers-reduced-motion: reduce)').matches ? text.length : 0;
    this.spell();
    this.line.hidden = false;
    await new Promise<void>((r) => { this.next = r; });
    this.next = null;
    this.line.hidden = true;
    this.words = ''; this.typed = 0;
  }

  private put(who: Actor, at: Point, moving: boolean): void {
    if (who === 'atzara') { this.world.player.x = at.x; this.world.player.y = at.y; this.world.moving = moving; } else this.stage.move(who, at, moving);
  }
  private spot(who: Actor): Point { return who === 'atzara' ? this.world.player : this.stage.whereIs(who); }
  private look(who: Actor, at: Point): void {
    const from = this.spot(who), angle = Math.atan2(at.y - from.y, at.x - from.x);
    if (who === 'atzara') this.world.facing = FACINGS[(Math.round(angle / (Math.PI / 4)) + 8) % 8]; else this.stage.turn(who, angle);
  }

  private async play(s: Step): Promise<void> {
    const { stage, skipped } = this;
    if ('narr' in s) await this.speak(s.narr);
    else if ('say' in s) await this.speak(s.text, s.say);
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
      if (s.enter === 'atzara') { this.put('atzara', s.at, false); stage.heroShown = true; this.world.facing = 'up'; } else stage.enter(s.enter, s.at, s.dark);
      if (s.look) this.look(s.enter, s.look);
    }
    else if ('walk' in s) {
      this.look(s.walk, s.to);
      if (skipped) { this.put(s.walk, s.to, false); return; }
      const over = new Promise<void>((done) => { this.walks.push({ who: s.walk, from: { ...this.spot(s.walk) }, to: s.to, ms: s.ms, at: 0, done }); });
      if (!s.along) await over;
    }
    else if ('look' in s) this.look(s.look, s.at);
    else if ('leave' in s) { if (s.leave === 'atzara') stage.heroShown = false; else { this.walks = this.walks.filter((w) => w.who !== s.leave); stage.leave(s.leave as Extra); } }
    else if ('prop' in s) stage.prop(s.prop, s.on);
    else if ('lid' in s) stage.twin = s.lid;
    else if (skipped) return;
    else if ('fx' in s) stage.flash(s.fx, s.at);
    else if ('swarm' in s) stage.swarm(s.swarm, s.to, s.ms / this.speed);
    else if ('sound' in s) play(s.sound);
    else if ('shake' in s) stage.shake(s.shake);
    else music(s.music);
  }
}
