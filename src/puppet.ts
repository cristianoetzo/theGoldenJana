import * as THREE from 'three';
import atlasUrl from './assets/atzara.png?inline';
import rects from './assets/atzara.json';
import { silver } from './silver';
import { FACINGS, type Facing } from './world';

/**
 * Atzara nelle sue otto viste. Ogni vista è un disegno intero steso su una griglia fitta che si
 * piega a ogni fotogramma: respiro, gonna, velo, passi. In battaglia il braccio vicino si stacca.
 * Il risultato si fotografa a pixel netti.
 */
const FRAME = { x0: -52, y0: -56, width: 280, height: 288 };
const CENTER = 88, GROUND = 215, WAIST = 106, HEM = 204;
/** Pixel vuoti sotto i piedi: servono a poggiarla a terra. */
export const PUPPET = { width: FRAME.width, height: FRAME.height, sink: FRAME.y0 + FRAME.height - GROUND };

type View = keyof typeof rects.views;
type Boot = keyof typeof rects.boots;
/** Nell'ordine di FACINGS: si gira passando da una vista a quella accanto. */
const VIEWS: { view: View; boot: Boot; flip: boolean }[] = [
  { view: 'east', boot: 'side', flip: false }, { view: 'south-east', boot: 'half', flip: false },
  { view: 'south', boot: 'front', flip: false }, { view: 'south-west', boot: 'half', flip: true },
  { view: 'west', boot: 'side', flip: true }, { view: 'north-west', boot: 'halfBack', flip: true },
  { view: 'north', boot: 'back', flip: false }, { view: 'north-east', boot: 'halfBack', flip: false },
];
/** Secondi per passare da una vista a quella accanto quando si gira. */
const TURN = 0.045;

/** Una posa: angoli in gradi rispetto al disegno (in senso orario), spostamenti in pixel. */
const REST = { lean: 0, bob: 0, crouch: 0, head: 0, wind: 0, shoulder: 0, elbow: 0, wrist: 0 };
type Pose = typeof REST;
const pose = (p: Partial<Pose>): Pose => ({ ...REST, ...p });

export type Clip = 'slash' | 'thread' | 'cast' | 'hurt' | 'heal';
/** Fotogrammi chiave: istante in ms e posa; tra l'uno e l'altro si passa con dolcezza. hit è l'istante del colpo. */
const CLIPS: Record<Clip, { hit: number; keys: [number, Pose][] }> = {
  slash: { hit: 270, keys: [ // il braccio fa un giro intero: indietro, sopra la testa, avanti, di nuovo al fianco
    [0, REST],
    [180, pose({ lean: -9, crouch: 5, head: -3, wind: -0.6, shoulder: 91, elbow: 151, wrist: -27 })],
    [270, pose({ lean: 8, crouch: 2, head: 3, wind: 1, shoulder: 226, elbow: 101, wrist: 18 })],
    [340, pose({ lean: 13, crouch: 6, head: 3, wind: 1.6, shoulder: 262, elbow: 110, wrist: 45 })],
    [460, pose({ lean: 11, crouch: 5, head: 2, wind: 0.6, shoulder: 268, elbow: 108, wrist: 52 })],
    [720, pose({ shoulder: 360 })],
  ] },
  thread: { hit: 330, keys: [
    [0, REST],
    [190, pose({ lean: -9, crouch: 5, head: -3, wind: -0.6, shoulder: 14, elbow: -34 })],
    [330, pose({ lean: 10, crouch: 2, head: 2, wind: 1.4, shoulder: -122, elbow: 86 })],
    [620, pose({ lean: 8, crouch: 2, wind: 0.4, shoulder: -118, elbow: 84 })],
    [880, REST],
  ] },
  cast: { hit: 520, keys: [
    [0, REST],
    [260, pose({ lean: 3, crouch: 7, head: 5, shoulder: -20, elbow: -50 })],
    [520, pose({ lean: -4, bob: -5, head: -7, wind: 1.1, shoulder: -132, elbow: 32 })],
    [900, pose({ lean: -3, bob: -4, head: -7, wind: 0.8, shoulder: -135, elbow: 34 })],
    [1200, REST],
  ] },
  heal: { hit: 420, keys: [[0, REST], [420, pose({ crouch: 5, head: 6, shoulder: -26, elbow: -64 })], [820, pose({ crouch: 4, head: 5, shoulder: -26, elbow: -60 })], [1100, REST]] },
  hurt: { hit: 0, keys: [[0, REST], [80, pose({ lean: -14, crouch: 7, head: -9, wind: -1.8, shoulder: 16, elbow: 24 })], [440, REST]] },
};

const KEYS = Object.keys(REST) as (keyof Pose)[];
const mix = (a: Pose, b: Pose, k: number): Pose => { const o = { ...a }; for (const n of KEYS) o[n] = a[n] + (b[n] - a[n]) * k; return o; };
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (k: number) => k * k * (3 - 2 * k);
interface Vec { x: number; y: number }
const turn = (p: Vec, c: Vec, degrees: number): Vec => {
  const a = degrees * Math.PI / 180, s = Math.sin(a), k = Math.cos(a), dx = p.x - c.x, dy = p.y - c.y;
  return { x: c.x + dx * k - dy * s, y: c.y + dx * s + dy * k };
};

/** Giunture del braccio, nella vista di lato. */
const SHOULDER = { x: 70, y: 63 }, ELBOW = { x: 46, y: 88 }, HAND = { x: 88, y: 109 };
/** Punta del manico della zirogna, quando il polso è fermo. */
const HANDLE = { x: HAND.x + 17, y: HAND.y };

type Part = 'whole' | 'bare' | 'fore' | 'upper' | 'boot';
interface Layer { mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; part: Part; base: Float32Array; view: number }

export class Puppet {
  readonly texture: THREE.Texture;
  ready = false;
  battle = false;
  private scene = new THREE.Scene();
  private camera = new THREE.OrthographicCamera(FRAME.x0, FRAME.x0 + FRAME.width, -FRAME.y0, -(FRAME.y0 + FRAME.height), -10, 10);
  private target = new THREE.WebGLRenderTarget(FRAME.width, FRAME.height, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.NearestFilter, colorSpace: THREE.SRGBColorSpace, depthBuffer: false });
  private layers: Layer[] = [];
  private now: Pose = REST;
  private time = 0;
  private stride = 0;
  private walk = 0;
  /** Vista mostrata, come indice in VIEWS, e tempo che manca alla prossima mentre si gira. */
  private view = 0;
  private turning = 0;
  private clip: { keys: [number, Pose][]; at: number } | null = null;

  private material: THREE.MeshBasicMaterial;
  private atlases: [human: THREE.Texture, jana: THREE.Texture | null];

  /** Rinata Jana: capelli d'argento, occhi d'ambra. */
  set reborn(on: boolean) {
    const [human, jana] = this.atlases;
    if (!this.ready) return;
    this.material.map = on ? jana ?? (this.atlases[1] = this.sharp(new THREE.CanvasTexture(silver(human.image as HTMLImageElement, 512, 1024)))) : human;
  }
  get reborn(): boolean { return this.material.map !== this.atlases[0]; }
  private sharp(t: THREE.Texture): THREE.Texture { t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; return t; }

  constructor(private readonly renderer: THREE.WebGLRenderer, loaded: () => void) {
    this.texture = this.target.texture;
    const atlas = this.sharp(new THREE.TextureLoader().load(atlasUrl, () => { this.ready = true; loaded(); }));
    this.atlases = [atlas, null];
    const material = this.material = new THREE.MeshBasicMaterial({ map: atlas, alphaTest: 0.5, side: THREE.DoubleSide, depthTest: false, depthWrite: false, toneMapped: false });
    const add = (part: Part, view: number, order: number, [x, y, w, h, u, v]: number[]) => {
      const nx = Math.ceil(w / 5), ny = Math.ceil(h / 5), base = new Float32Array((nx + 1) * (ny + 1) * 2), uv = new Float32Array(base.length), index: number[] = [];
      for (let j = 0, n = 0; j <= ny; j++) for (let k = 0; k <= nx; k++, n++) {
        base.set([x + k / nx * w, y + j / ny * h], n * 2);
        uv.set([(u + k / nx * w) / 512, 1 - (v + j / ny * h) / 1024], n * 2);
        if (k < nx && j < ny) index.push(n, n + nx + 1, n + 1, n + 1, n + nx + 1, n + nx + 2);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(base.length / 2 * 3), 3));
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      g.setIndex(index);
      const mesh = new THREE.Mesh(g, material);
      mesh.frustumCulled = false;
      mesh.renderOrder = order;
      this.scene.add(mesh);
      this.layers.push({ mesh, part, base, view });
    };
    VIEWS.forEach(({ view, boot }, i) => {
      const [w, h, u, v] = rects.boots[boot];
      for (let k = 0; k < 2; k++) add('boot', i, k, [-8, -h, w, h, u, v]); // attorno alla caviglia
      add('whole', i, 2, rects.views[view]);
    });
    (['bare', 'fore', 'upper'] as const).forEach((part, i) => add(part, 0, 2 + i, rects[part]));
  }

  /** Fa partire un'animazione e dice dopo quanti ms arriva il colpo. */
  play(clip: Clip): number { this.clip = { keys: CLIPS[clip].keys, at: 0 }; return CLIPS[clip].hit; }

  update(dt: number, facing: Facing, moving: boolean): void {
    this.time += dt;
    this.face(FACINGS.indexOf(facing), dt);
    this.walk += ((moving ? 1 : 0) - this.walk) * (1 - Math.exp(-dt * 12));
    this.stride = this.walk < 0.02 ? 0 : this.stride + dt * 9.6;
    if (this.clip) {
      const c = this.clip, k = c.keys;
      c.at += dt * 1000;
      const i = k.findIndex(([t]) => t > c.at);
      if (i < 0) { this.clip = null; this.now = REST; }
      else this.now = mix(k[i - 1][1], k[i][1], smooth((c.at - k[i - 1][0]) / (k[i][0] - k[i - 1][0])));
    }
    this.deform();
    this.render();
  }

  /** Si gira una vista alla volta, dalla parte più corta. */
  private face(goal: number, dt: number): void {
    if (this.view === goal) { this.turning = 0; return; }
    for (this.turning += dt; this.turning >= TURN && this.view !== goal; this.turning -= TURN) this.view = (this.view + ((goal - this.view + 8) % 8 <= 4 ? 1 : 7)) % 8;
  }

  /** Punti della marionetta in pixel dal centro dei piedi: x a destra, y in alto. */
  anchor(which: 'hand' | 'tip'): Vec {
    const p = which === 'hand' ? this.arm(HAND, 'fore') : this.arm(HANDLE, 'handle');
    return { x: p.x - CENTER, y: GROUND - p.y };
  }

  // ---- come si piega ----

  private get drop(): number { return this.now.bob + this.now.crouch + (1.5 - Math.abs(Math.cos(this.stride)) * 3.5) * this.walk; }

  /** Tutto il corpo: sopra la vita si inclina e respira, sotto ondeggia la gonna. */
  private body(p: Vec): Vec {
    const n = this.now, w = this.walk, middle = rects.views[VIEWS[this.view].view][6], sideways = Math.cos(this.view * Math.PI / 4);
    let x = p.x, y = p.y;
    if (y < WAIST) {
      const up = clamp((WAIST - y) / 55), head = smooth(clamp((60 - y) / 12)), out = x - middle;
      // gomiti: seguono i passi, in controtempo tra loro
      const elbow = smooth(clamp((Math.abs(out) - 20) / 22)) * smooth(clamp((y - 56) / 18)), swing = Math.sin(this.stride) * Math.sign(out) * w;
      x += elbow * swing * 2.6 * (Math.abs(sideways) + 0.3);
      y += elbow * (swing * 2.2 + Math.sin(this.time * 2.3 - 0.7) * 0.7);
      if (head > 0) { // la testa resta morbida e i lembi del velo arrivano in ritardo
        const cloth = clamp((Math.abs(out) - 12) / 24) * head, wave = Math.sin(this.time * (2.6 + w * 5) - Math.abs(out) * 0.12);
        const q = turn({ x, y }, { x: middle, y: 56 }, head * (n.head + Math.sin(this.time * 1.15) * 0.9 + Math.sin(this.stride) * 1.2 * w));
        x = q.x - cloth * (n.wind * 3 + sideways * w * 2);
        y = q.y + cloth * (wave * (0.9 + w * 0.7) - Math.abs(n.wind) * 2);
      }
      x += Math.sin(this.stride) * (1 - Math.abs(sideways)) * 1.6 * w * up;
      const q = turn({ x, y: y - Math.sin(this.time * 2.3) * 1.2 * up * (1 - w) }, { x: middle, y: WAIST }, n.lean + sideways * 2.5 * w);
      return { x: q.x + CENTER - middle, y: q.y + this.drop };
    }
    const t = clamp((y - WAIST) / (HEM - WAIST)), soft = t ** 1.6, out = (x - middle) / 42;
    const swing = Math.sin(this.stride - t * 1.2) * (2.5 + 2 * (1 - Math.abs(sideways))) * w + Math.sin(this.time * 1.7 - t * 1.5 + out) * 0.9;
    // il ginocchio spinge la stoffa in avanti a ogni passo
    const knee = Math.abs(Math.sin(this.stride)) * w * Math.sin(Math.min(1, t) * Math.PI * 0.75) * clamp(out * sideways) * 5;
    x += soft * (swing - sideways * 4 * w - n.wind * 6) + knee * sideways;
    y += this.drop * (1 - t * 0.8) - soft * (3.4 * w + Math.sin(this.stride * 2 + out * 2.4) * 1.4 * w + Math.abs(n.wind) * 1.5);
    return { x: x + CENTER - middle, y };
  }

  private arm(p: Vec, part: 'upper' | 'fore' | 'handle'): Vec {
    const n = this.now;
    let q = p;
    if (part === 'handle') q = turn(p, HAND, n.wrist);
    if (part !== 'upper') q = turn(q, ELBOW, n.elbow);
    q = turn(q, SHOULDER, n.shoulder);
    // il braccio segue la spalla, non la piega della stoffa sotto di sé
    const moved = this.body(SHOULDER);
    return turn({ x: q.x + moved.x - SHOULDER.x, y: q.y + moved.y - SHOULDER.y }, moved, n.lean);
  }

  /** I piedi si alternano lungo la direzione del cammino. */
  private boot(p: Vec, right: boolean): Vec {
    const a = this.view * Math.PI / 4, side = right ? 1 : -1, phase = this.stride + (right ? 0 : Math.PI);
    const reach = Math.sin(phase) * this.walk * 15 + side * 6 * Math.abs(Math.cos(a)) * (1 - this.walk), lift = Math.max(0, Math.cos(phase)) * this.walk;
    const flip = VIEWS[this.view].flip ? -1 : 1, q = turn({ x: p.x * flip, y: p.y }, { x: 0, y: 0 }, flip * Math.abs(Math.cos(a)) * (lift * 10 - Math.sin(phase) * this.walk * 6));
    return { x: q.x + CENTER + Math.cos(a) * reach - Math.sin(a) * side * 15 - Math.cos(a) * 4, y: q.y + GROUND - 1 + Math.sin(a) * reach * 0.25 + Math.cos(a) * side * 1.5 - lift * 6 };
  }

  private deform(): void {
    const armed = this.battle && this.view === 0;
    let boots = 0;
    for (const { mesh, part, base, view } of this.layers) {
      mesh.visible = view === this.view && (part === 'boot' || (part === 'whole') !== armed);
      if (!mesh.visible) continue;
      const out = mesh.geometry.attributes.position, right = part === 'boot' && boots++ > 0, p = { x: 0, y: 0 };
      for (let i = 0; i < out.count; i++) {
        p.x = base[i * 2]; p.y = base[i * 2 + 1];
        const q = part === 'boot' ? this.boot(p, right) : part === 'whole' || part === 'bare' ? this.body(p) : this.arm(p, part);
        out.setXY(i, q.x, -q.y);
      }
      out.needsUpdate = true;
    }
  }

  private render(): void {
    const { renderer } = this, alpha = renderer.getClearAlpha();
    renderer.setClearAlpha(0);
    renderer.setRenderTarget(this.target);
    renderer.clear();
    renderer.render(this.scene, this.camera);
    renderer.setRenderTarget(null);
    renderer.setClearAlpha(alpha);
  }

  /** Un ritaglio fermo, per i pannelli. */
  snapshot(x: number, y: number, width: number, height: number): HTMLCanvasElement {
    const raw = new Uint8Array(width * height * 4), canvas = document.createElement('canvas');
    this.renderer.readRenderTargetPixels(this.target, x - FRAME.x0, FRAME.y0 + FRAME.height - y - height, width, height, raw);
    canvas.width = width; canvas.height = height;
    const g = canvas.getContext('2d')!, image = g.createImageData(width, height);
    for (let j = 0; j < height; j++) image.data.set(raw.subarray((height - 1 - j) * width * 4, (height - j) * width * 4), j * width * 4);
    g.putImageData(image, 0, 0);
    return canvas;
  }
}
