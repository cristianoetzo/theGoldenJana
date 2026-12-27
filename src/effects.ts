import * as THREE from 'three';
import * as fx from './pixelfx';
import type { FoeKind } from './tuning';

/** Come si recita un effetto della galleria pixelfx: speed lo accelera, from salta l'attesa iniziale, until ferma quelli che girano in tondo. */
interface Cue { play: fx.Module; speed?: number; from?: number; until?: number; options?: fx.Options; /** Pixel a destra dell'origine da portare sul bersaglio. */ reach?: number; /** Tutto alle spalle del bersaglio, che resta visibile. */ behind?: boolean; /** Sta tutto a mezz'aria: niente da stendere a terra. */ flat?: boolean }

const GOLD = ['#3a2408', '#7a4c12', '#c8861e', '#ffb52e', '#ffd76a', '#ffeeb0', '#fffaf0', '#ffffff'];
const VIOLET = ['#1c1030', '#3a2160', '#6a3fa0', '#9a6ad0', '#c49af0', '#e6d0ff', '#f8f0ff', '#ffffff'];
const PALE = ['#1a2a3a', '#3a6078', '#6aa0b4', '#a9e6e0', '#d0f6f0', '#f2fffb', '#ffffff'];
/** Molti effetti si avvolgono al manichino della galleria: qui ne resta solo il posto, vuoto, perché la figura è quella del gioco. */
const NOBODY = (() => { const a = fx.stockActor(2); return { ...a, mask: { ...a.mask, data: new Uint8Array(a.mask.data.length) }, pixels: new Uint32Array(a.pixels.length) }; })();

export const CUES = {
  colpo: { play: fx.hitSpark },
  debole: { play: fx.critHit },
  rotto: { play: fx.parry, options: { palette: PALE } },
  raggio: { play: fx.smite, speed: 1.25, from: 0.22 },
  maestrale: { play: fx.tornado, speed: 1.3, until: 1.1, options: { height: 66, palette: ['#16282c', '#26484a', '#3c6c6a', '#5c9890', '#86c4ba', '#b4e6dc', '#dcfaf2', '#ffffff'] } },
  rosmarino: { play: fx.healingBloom, speed: 1.9, reach: -20 },
  cura: { play: fx.heal, speed: 1.2 },
  mirto: { play: fx.heal, speed: 1.2, options: { palette: VIOLET } },
  ballu: { play: fx.healAoe, speed: 1.5, options: { palette: GOLD } },
  gentile: { play: fx.healAoe, speed: 1.4 },
  difesa: { play: fx.shieldBlock },
  occhi: { play: fx.sunburst, speed: 1.4, until: 1, flat: true },
  destino: { play: fx.timeStop, speed: 2, options: { palette: GOLD } },
  rinascita: { play: fx.resurrection, speed: 1.9, from: 0.5 },
  dono: { play: fx.collectBurst, options: { palette: ['#2a0508', '#5c0a14', '#a31424', '#e0302c', '#ff6a4a', '#ffb09a', '#ffe4da', '#ffffff'] } },
  forziere: { play: fx.collectBurst, options: { palette: GOLD } },
  artiglio: { play: fx.clawSwipe, reach: 26 },
  tonfo: { play: fx.bluntHit },
  nodo: { play: fx.rootSnare, speed: 1.5, options: { glow: ['#4a2a08', '#a86a14', '#ffb52e', '#ffe9a0'] } },
  oblio: { play: fx.curse, speed: 1.6, from: 0.2 },
  svanisce: { play: fx.poof, options: { palette: ['#1a1230', '#3c2c60', '#5e4a90', '#8a72c0', '#c0aee6', '#ffffff'] } },
  libero: { play: fx.featherBurst, speed: 1.2, flat: true },
  fuoco: { play: fx.flamePillar, speed: 1.6, from: 0.6, behind: true },
  cristallo: { play: fx.iceSpikes, speed: 1.4, from: 0.1, reach: 120 },
  onda: { play: fx.waveCrash, speed: 1.6, from: 0.5 },
  buio: { play: fx.darkExplosion, speed: 1.5, from: 0.3, behind: true },
} satisfies Record<string, Cue>;
export type CueId = keyof typeof CUES;

/** Il colpo forte di ogni guardiano ha il suo elemento; gli altri portano il buio. */
const HEAVY: Partial<Record<FoeKind, CueId>> = { erchitu: 'fuoco', mere: 'cristallo', suta: 'cristallo', maimone: 'onda', abba: 'onda' };
const CLAWS = new Set<FoeKind>(['ombra', 'sirbone', 'mangiadora', 'pipistrello', 'argia', 'cavuru', 'macedda', 'stria', 'suta', 'ammutadori']);
export const blow = (kind: FoeKind, heavy: boolean): CueId => (heavy ? HEAVY[kind] ?? 'buio' : CLAWS.has(kind) ? 'artiglio' : 'tonfo');

/** Un pixel della galleria nel mondo: due di quelli di Atzara, così le proporzioni con le figure sono quelle pensate per l'effetto. */
const PIXEL = 0.944, TALL = 1.1;
/** Gli effetti scattano a questo ritmo, come disegni animati a mano. */
const BEAT = 1 / 30, SLOW_BEAT = 1 / 16, HEAVY_MS = 5;

/**
 * Colore e luce in una sola texture già moltiplicata per l'opacità: il colore copre, la luce si somma a ciò che c'è dietro.
 * three.js capovolge le righe da sé solo per le immagini, quindi qui si capovolge a mano.
 */
export function blendFrame({ w, h, color, light }: fx.Frame, out: Uint8Array): void {
  for (let y = 0; y < h; y++) for (let x = 0, i = y * w, j = (h - 1 - y) * w * 4; x < w; x++, i++, j += 4) {
    const c = color[i], l = light[i], a = c >>> 24;
    if (!a && !l) { out[j] = out[j + 1] = out[j + 2] = out[j + 3] = 0; continue; }
    out[j] = Math.min(255, (c & 255) * a / 255 + (l & 255));
    out[j + 1] = Math.min(255, (c >>> 8 & 255) * a / 255 + (l >>> 8 & 255));
    out[j + 2] = Math.min(255, (c >>> 16 & 255) * a / 255 + (l >>> 16 & 255));
    out[j + 3] = a;
  }
}

/** Un foglio rivolto alla telecamera, piegato all'altezza dei piedi se c'è un pitch: ciò che l'effetto disegna più in basso sta steso a terra, verso chi guarda. */
function sheet(w: number, h: number, ox: number, oy: number, pitch: number | null): THREE.BufferGeometry {
  const left = -ox * PIXEL, right = (w - ox) * PIXEL, top = oy * PIXEL * TALL, rest = (h - oy) * PIXEL * TALL, fold = 1 - oy / h, g = new THREE.BufferGeometry();
  const [foot, end, low] = pitch === null ? [0, -rest, 0] : [0.4, 0.4, rest / Math.tan(pitch)];
  g.setAttribute('position', new THREE.Float32BufferAttribute([left, top, 0, right, top, 0, left, foot, 0, right, foot, 0, left, end, low, right, end, low], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 0, fold, 1, fold, 0, 0, 1, 0], 2));
  g.setIndex([0, 2, 1, 1, 2, 3, 2, 4, 3, 3, 4, 5]);
  return g;
}

/** Una texture riscritta a ogni scatto, con i due materiali che la mostrano. */
class Film {
  readonly data: Uint8Array<ArrayBuffer>;
  readonly map: THREE.DataTexture;
  private readonly paint: THREE.MeshBasicMaterial;
  /** Scrive solo la profondità dei pixel pieni: senza, la sfocatura li crederebbe lontani come lo sfondo. */
  private readonly solid: THREE.MeshBasicMaterial;
  constructor(readonly w: number, readonly h: number) {
    this.data = new Uint8Array(w * h * 4);
    this.map = new THREE.DataTexture(this.data, w, h);
    this.map.colorSpace = THREE.SRGBColorSpace;
    this.map.magFilter = this.map.minFilter = THREE.NearestFilter;
    const both = { map: this.map, fog: false, toneMapped: false, side: THREE.DoubleSide };
    this.paint = new THREE.MeshBasicMaterial({ ...both, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
    this.paint.color.setScalar(0.92); // solo i pixel più chiari sfiorano la soglia del bagliore
    this.solid = new THREE.MeshBasicMaterial({ ...both, alphaTest: 0.5, transparent: true, colorWrite: false });
  }
  show(geometry: THREE.BufferGeometry, order: number): THREE.Group {
    const g = new THREE.Group(), a = new THREE.Mesh(geometry, this.paint), b = new THREE.Mesh(geometry, this.solid);
    a.renderOrder = order; b.renderOrder = order + 1;
    g.add(a, b);
    return g;
  }
  dispose(): void { this.map.dispose(); this.paint.dispose(); this.solid.dispose(); }
}

interface Running { fx: fx.Fx; cue: Cue; age: number; late: number; frame: fx.Frame; layers: { side: 'back' | 'front'; film: Film }[]; groups: THREE.Group[]; shape: THREE.BufferGeometry }

/** Gli effetti di battaglia ed esplorazione: disegnati pixel per pixel dalla galleria e messi in piedi nella scena. */
export class Effects {
  private running: Running[] = [];
  private frames = new Map<string, fx.Frame>();
  /** Quanti ms costa in media uno scatto: sui telefoni lenti si scatta più di rado. */
  private cost = 0;
  constructor(private readonly scene: THREE.Scene) {}

  /** Lo stesso effetto su più bersagli si disegna una volta sola. I punti sono i piedi; toLeft lo specchia. */
  play(id: CueId, at: THREE.Vector3[], pitch: number, { toLeft = false, dim = false, options = {} }: { toLeft?: boolean; dim?: boolean; options?: fx.Options } = {}): void {
    if (!at.length) return;
    const cue: Cue = CUES[id], { size: [w, h], origin: [ox, oy] } = cue.play.meta, x = toLeft ? w - ox : ox, away = (toLeft ? 1 : -1) * (cue.reach ?? 0) * PIXEL;
    const live = fx.createFx(cue.play, { actor: NOBODY, seed: 1 + Math.floor(Math.random() * 999), light: dim ? 0.25 : 0.6, ...cue.options, ...options, x, y: oy, flip: toLeft });
    const shape = sheet(w, h, x, oy, cue.flat ? null : pitch), key = `${w}x${h}`;
    let frame = this.frames.get(key);
    if (!frame) this.frames.set(key, frame = fx.createFrame(w, h));
    const layers = (['back', 'front'] as const).map((side) => ({ side, film: new Film(w, h) }));
    const groups = at.flatMap((p) => layers.map(({ side, film }) => {
      const g = film.show(shape, side === 'back' ? 10 : 20);
      g.position.set(p.x + away, p.y, p.z + (side === 'back' || cue.behind ? -3 : 4));
      this.scene.add(g);
      return g;
    }));
    if (cue.from) live.update(cue.from);
    const r = { fx: live, cue, age: 0, late: 0, frame, layers, groups, shape };
    this.draw(r);
    this.running.push(r);
  }

  update(dt: number): void {
    const from = performance.now(), beat = this.cost > HEAVY_MS ? SLOW_BEAT : BEAT;
    let drawn = false;
    this.running = this.running.filter((r) => {
      r.age += dt; r.late += dt;
      if (r.late < beat * 0.9) return true;
      r.fx.update(r.late * (r.cue.speed ?? 1));
      r.late = 0;
      if (r.cue.until && r.age > r.cue.until) r.fx.stop();
      if (r.fx.done()) { this.drop(r); return false; }
      this.draw(r);
      drawn = true;
      return true;
    });
    if (drawn) this.cost += (performance.now() - from - this.cost) * 0.1;
  }

  clear(): void { for (const r of this.running) this.drop(r); this.running = []; }

  private draw(r: Running): void {
    for (const { side, film } of r.layers) {
      r.fx.draw(fx.clearFrame(r.frame), side);
      blendFrame(r.frame, film.data);
      film.map.needsUpdate = true;
    }
  }
  private drop(r: Running): void {
    this.scene.remove(...r.groups);
    r.shape.dispose();
    for (const l of r.layers) l.film.dispose();
  }
}

/** Le fiamme di un luogo. Il giro intero si disegna una volta, un fotogramma alla volta, e poi si ripete: bruciano senza pesare. */
export class Fires {
  private readonly reels = new Map<number, { film: Film; shape: THREE.BufferGeometry; shots: Uint8Array[]; now: number }>();
  private groups: THREE.Group[] = [];
  private spare = new Map<number, THREE.Group[]>();
  private time = 0;
  constructor(private readonly scene: THREE.Scene, private readonly pitch: number) {}

  /** Da chiamare a ogni fotogramma con tutti i fuochi accesi: posizione e grandezza (1 è un falò). */
  update(dt: number, fires: [number, number, number, number][]): void {
    this.time += dt;
    for (const g of this.groups) g.visible = false;
    this.groups = [];
    const used = new Map<number, number>();
    for (const [x, y, z, size] of fires) {
      const n = used.get(size) ?? 0, list = this.spare.get(size) ?? [];
      used.set(size, n + 1);
      this.spare.set(size, list);
      if (!list[n]) { const { film, shape } = this.reel(size); list[n] = film.show(shape, 12); this.scene.add(list[n]); }
      list[n].visible = true;
      list[n].position.set(x, y, z + 1.5);
      this.groups.push(list[n]);
    }
    for (const size of used.keys()) this.turn(size);
  }

  private reel(size: number) {
    let r = this.reels.get(size);
    if (!r) {
      const { size: [w, h], origin: [ox, oy] } = fx.flame.meta, k = Math.max(1, size);
      const W = Math.round(w * k), H = Math.round(h * k);
      this.reels.set(size, r = { film: new Film(W, H), shape: sheet(W, H, Math.round(ox * k), Math.round(oy * k), this.pitch), shots: [], now: -1 });
    }
    return r;
  }

  private turn(size: number): void {
    const RATE = 15, r = this.reel(size), { film } = r, { duration, origin: [ox, oy] } = fx.flame.meta, count = duration * RATE, k = Math.max(1, size);
    // finché il giro non è completo si disegna un fotogramma alla volta, in ordine
    const next = r.shots.length < count ? Math.min(r.shots.length, Math.floor(this.time * RATE) % count) : Math.floor(this.time * RATE) % count;
    if (next === r.now) return;
    if (!r.shots[next]) {
      const live = fx.createFx(fx.flame, { x: Math.round(ox * k), y: Math.round(oy * k), height: 20 * size, light: 0.6 }), frame = fx.createFrame(film.w, film.h);
      live.update(next / RATE);
      live.draw(frame);
      blendFrame(frame, r.shots[next] = new Uint8Array(film.data.length));
    }
    r.now = next;
    film.data.set(r.shots[next]);
    film.map.needsUpdate = true;
  }
}
