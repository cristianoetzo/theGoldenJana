import atzaraData from './assets/atzara.json';
import atzaraUrl from './assets/atzara.png?inline';
import janaData from './assets/jana.json';
import janaUrl from './assets/jana.png?inline';
import * as THREE from 'three';
import { pixelTexture } from './kit';
import { FACINGS, type Facing } from './world';

/**
 * Atzara a fotogrammi, in pixel grandi. Li prepara tools/atzara/build.py: cinque viste disegnate, più le
 * tre di sinistra allo specchio, e le mosse di battaglia. Qui si sceglie quale mostrare.
 */
const CENTER = 72, GROUND = 140;
/** Pixel vuoti sotto i piedi: servono a poggiarla a terra. */
export const PUPPET = { width: 144, height: 150, sink: 150 - GROUND };

export type Clip = 'slash' | 'thread' | 'cast' | 'hurt' | 'heal';
/** Dopo quanti ms arriva il colpo: le pose sono in tools/atzara/build.py. */
const HIT: Record<Clip, number> = { slash: 270, thread: 330, cast: 520, heal: 420, hurt: 0 };

/** Secondi per passare da una vista a quella accanto quando si gira, e passi completi al secondo. */
const TURN = 0.045, PACE = 1.9;
/** Da ferma: dopo quanti secondi rimette le mani sui fianchi. */
const PATIENCE = 1.1;

type Rect = [u: number, v: number, w: number, h: number, x: number, y: number];
interface Sheet { image: HTMLImageElement; beat: number; walk: number; frames: Record<string, Rect>; hands: Record<string, [x: number, y: number, angle: number]> }
interface Vec { x: number; y: number }

export class Puppet {
  readonly texture: THREE.Texture;
  ready = false;
  battle = false;
  private canvas = document.createElement('canvas');
  private brush: CanvasRenderingContext2D;
  private sheets: { human: Sheet; jana: Sheet };
  private sheet: Sheet;
  private time = 0;
  /** Punto della camminata, in giri; null da ferma. */
  private stride: number | null = null;
  private still = 0;
  /** Vista mostrata, come indice in FACINGS, e tempo che manca alla prossima mentre si gira. */
  private view = 0;
  private turning = 0;
  private clip: { name: Clip; at: number } | null = null;
  private shown = '';
  private pose = 'guard-0';

  constructor(loaded: () => void) {
    this.canvas.width = PUPPET.width; this.canvas.height = PUPPET.height;
    this.brush = this.canvas.getContext('2d')!;
    this.texture = pixelTexture(this.canvas);
    const open = (url: string, data: object) => { const image = new Image(); image.src = url; return { image, ...data } as Sheet; };
    this.sheets = { human: open(atzaraUrl, atzaraData), jana: open(janaUrl, janaData) };
    this.sheet = this.sheets.human;
    void Promise.all([this.sheets.human.image.decode(), this.sheets.jana.image.decode()]).then(() => { this.ready = true; this.draw(); loaded(); });
  }

  /** Rinata Jana: capelli d'argento, occhi d'ambra. */
  set reborn(on: boolean) { this.sheet = on ? this.sheets.jana : this.sheets.human; this.draw(); }
  get reborn(): boolean { return this.sheet === this.sheets.jana; }

  /** Fa partire un'animazione e dice dopo quanti ms arriva il colpo. */
  play(clip: Clip): number { this.clip = { name: clip, at: 0 }; return HIT[clip]; }

  update(dt: number, facing: Facing, moving: boolean): void {
    dt = Math.max(0, dt); // il primo fotogramma può arrivare con un tempo negativo
    this.time += dt;
    this.face(FACINGS.indexOf(facing), dt);
    this.walk(dt, moving);
    if (this.clip) {
      this.clip.at += dt * 1000;
      if (!this.sheet.frames[this.step(this.clip)]) this.clip = null;
    }
    this.draw();
  }

  /** Quando si ferma finisce il passo, finché i piedi non sono vicini. */
  private walk(dt: number, moving: boolean): void {
    if (moving) { this.stride = this.stride === null ? 0.2 : (this.stride + dt * PACE) % 1; this.still = 0; return; }
    this.still += dt;
    if (this.stride === null) return;
    const before = this.stride * 2 % 1;
    this.stride = (this.stride + dt * PACE) % 1;
    const now = this.stride * 2 % 1;
    if ((before <= 0.5 && now >= 0.5) || Math.abs(now - 0.5) < 0.09 || dt * PACE > 0.5) this.stride = null;
  }

  /** Si gira una vista alla volta, dalla parte più corta. */
  private face(goal: number, dt: number): void {
    if (this.view === goal) { this.turning = 0; return; }
    for (this.turning += dt; this.turning >= TURN && this.view !== goal; this.turning -= TURN) this.view = (this.view + ((goal - this.view + 8) % 8 <= 4 ? 1 : 7)) % 8;
  }

  private step({ name, at }: { name: Clip; at: number }): string { return `${name}-${Math.round(at / this.sheet.beat)}`; }

  /** Punti di Atzara in pixel dal centro dei piedi: x a destra, y in alto. */
  anchor(which: 'hand' | 'tip'): Vec {
    const [x, y, angle] = this.sheet.hands[this.pose] ?? this.sheet.hands['guard-0'], out = which === 'tip' ? 9 : 0, a = angle * Math.PI / 180;
    return { x: x + Math.sin(a) * out, y: y - Math.cos(a) * out };
  }

  // ---- disegno ----

  private draw(): void {
    if (this.clip) { this.pose = this.step(this.clip); this.show(this.pose); return; }
    const facing = FACINGS[this.view];
    if (this.battle && facing === 'right') { this.pose = `guard-${Math.floor(this.time * 4.4) % 12}`; this.show(this.pose); return; }
    if (this.stride !== null) { this.turned('walk', Math.floor(this.stride * this.sheet.walk) % this.sheet.walk); return; }
    const calm = this.still > PATIENCE, breath = Math.floor(this.time / 0.9) % 2;
    this.turned(calm ? (this.time % 3.9 > 3.77 && !facing.startsWith('up') ? 'blink' : 'hips') : 'stand', calm && this.time % 3.9 > 3.77 && !facing.startsWith('up') ? 0 : breath);
  }
  /** Le viste di sinistra sono quelle di destra allo specchio. */
  private turned(what: string, i: number): void {
    const facing = FACINGS[this.view];
    this.show(`${facing.replace('left', 'right')}-${what}-${i}`, facing.endsWith('left'));
  }
  private show(name: string, mirror = false): void {
    const { brush, sheet } = this, key = `${name}${mirror}${this.reborn}`;
    if (!this.ready || key === this.shown) return;
    this.shown = key;
    const [u, v, w, h, x, y] = sheet.frames[name];
    brush.setTransform(1, 0, 0, 1, 0, 0);
    brush.clearRect(0, 0, PUPPET.width, PUPPET.height);
    brush.setTransform(mirror ? -1 : 1, 0, 0, 1, CENTER, GROUND);
    brush.drawImage(sheet.image, u, v, w, h, x, y, w, h);
    this.texture.needsUpdate = true;
  }

  /** Un ritaglio fermo per i pannelli, ingrandito a pixel netti; x e y sono dal centro dei piedi, y verso il basso. */
  snapshot(name: string, x: number, y: number, width: number, height: number, zoom: number): HTMLCanvasElement {
    const c = document.createElement('canvas'), g = (c.width = width * zoom, c.height = height * zoom, c.getContext('2d')!), [u, v, w, h, left, top] = this.sheet.frames[name];
    g.imageSmoothingEnabled = false;
    g.drawImage(this.sheet.image, u, v, w, h, (left - x) * zoom, (top - y) * zoom, w * zoom, h * zoom);
    return c;
  }
}
