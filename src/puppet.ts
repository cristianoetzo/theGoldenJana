import * as THREE from 'three';
import atlasUrl from './assets/atzara.png?inline';
import rects from './assets/atzara.json';
import type { Facing } from './world';

/**
 * Atzara come una marionetta: le parti del disegno si piegano su una griglia fitta,
 * a ogni fotogramma, e il risultato si fotografa a pixel netti.
 */
const FRAME = { x0: -60, y0: -50, width: 360, height: 376 };
const CENTER = 120, GROUND = 313, WAIST = 165;
/** Pixel vuoti sotto i piedi: servono a poggiarla a terra. */
export const PUPPET = { width: FRAME.width, height: FRAME.height, sink: FRAME.y0 + FRAME.height - GROUND };

type Part = 'ribbonB' | 'bootL' | 'bootR' | 'skirt' | 'ribbonL' | 'ribbonR' | 'torso' | 'sword' | 'foreL' | 'upperL' | 'armR' | 'head';
type Rect = [x: number, y: number, w: number, h: number, u: number, v: number];
const FRONT: Part[] = ['ribbonB', 'bootL', 'bootR', 'skirt', 'ribbonL', 'ribbonR', 'torso', 'armR', 'head', 'sword', 'foreL', 'upperL'];
const BACK: Part[] = ['sword', 'foreL', 'upperL', 'armR', 'ribbonB', 'bootL', 'bootR', 'skirt', 'ribbonL', 'ribbonR', 'torso', 'head'];

/** Una posa: angoli in radianti rispetto al disegno, spostamenti in pixel. */
const REST = {
  lean: 0, bob: 0, head: 0, narrow: 0, step: 0, crouch: 0, wind: 0,
  shoulderL: 0, elbowL: 0, wristL: 0, shoulderR: 0, elbowR: 0,
};
type Pose = typeof REST;
const pose = (p: Partial<Pose>): Pose => ({ ...REST, ...p });
const rad = (d: number) => d * Math.PI / 180;

const SIDE_WALK = pose({ narrow: 0.4, step: 1, lean: 0.07, shoulderR: rad(46), elbowR: rad(52), shoulderL: rad(-14), elbowL: rad(20) });
const FRONT_WALK = pose({ narrow: 0.36, step: 1, lean: 0.01, shoulderR: rad(52), elbowR: rad(50), shoulderL: rad(-12), elbowL: rad(16) });
const STAND = pose({ narrow: 0.22, shoulderR: rad(54), elbowR: rad(56), shoulderL: rad(-10), elbowL: rad(12) });
const READY = pose({});

export type Clip = 'slash' | 'thread' | 'cast' | 'hurt' | 'heal';
/** Fotogrammi chiave: istante in ms e posa; tra l'uno e l'altro si passa con dolcezza. hit è l'istante del colpo. */
const CLIPS: Record<Clip, { hit: number; keys: [number, Pose][] }> = {
  slash: { hit: 250, keys: [
    [0, READY],
    [170, pose({ lean: -0.13, crouch: 5, shoulderL: rad(72), elbowL: rad(150), wristL: rad(-160), shoulderR: rad(28), elbowR: rad(-20), head: -0.05, wind: -0.5 })],
    [250, pose({ lean: 0.12, shoulderL: rad(176), elbowL: rad(112), wristL: rad(-92), shoulderR: rad(60), elbowR: rad(30), head: 0.05, wind: 1 })],
    [320, pose({ lean: 0.2, crouch: 7, shoulderL: rad(250), elbowL: rad(62), wristL: rad(-84), shoulderR: rad(84), elbowR: rad(20), head: 0.02, wind: 1.6 })],
    [430, pose({ lean: 0.17, crouch: 5, shoulderL: rad(256), elbowL: rad(60), wristL: rad(-76), shoulderR: rad(80), elbowR: rad(20), wind: 0.6 })],
    [680, READY],
  ] },
  thread: { hit: 330, keys: [
    [0, READY],
    [190, pose({ lean: -0.15, crouch: 6, shoulderR: rad(44), elbowR: rad(-96), head: -0.06, wind: -0.6 })],
    [330, pose({ lean: 0.17, shoulderR: rad(-34), elbowR: rad(32), shoulderL: rad(24), head: 0.04, wind: 1.5 })],
    [620, pose({ lean: 0.13, shoulderR: rad(-28), elbowR: rad(30), shoulderL: rad(16), wind: 0.4 })],
    [860, READY],
  ] },
  cast: { hit: 520, keys: [
    [0, READY],
    [260, pose({ lean: -0.03, crouch: 8, shoulderR: rad(40), elbowR: rad(-60), shoulderL: rad(20), head: 0.09 })],
    [520, pose({ lean: -0.07, bob: -7, shoulderR: rad(-66), elbowR: rad(-20), shoulderL: rad(84), elbowL: rad(118), wristL: rad(-90), head: -0.12, wind: 1.2 })],
    [900, pose({ lean: -0.06, bob: -6, shoulderR: rad(-70), elbowR: rad(-16), shoulderL: rad(88), elbowL: rad(120), wristL: rad(-90), head: -0.12, wind: 0.8 })],
    [1180, READY],
  ] },
  heal: { hit: 420, keys: [[0, READY], [420, pose({ crouch: 6, shoulderR: rad(36), elbowR: rad(-112), head: 0.1 })], [820, pose({ crouch: 5, shoulderR: rad(34), elbowR: rad(-108), head: 0.08 })], [1080, READY]] },
  hurt: { hit: 0, keys: [[0, READY], [80, pose({ lean: -0.27, crouch: 8, shoulderR: rad(-40), elbowR: rad(-30), shoulderL: rad(30), head: -0.2, wind: -2 })], [420, READY]] },
};

const KEYS = Object.keys(REST) as (keyof Pose)[];
const mix = (a: Pose, b: Pose, k: number): Pose => { const o = { ...a }; for (const n of KEYS) o[n] = a[n] + (b[n] - a[n]) * k; return o; };
const smooth = (k: number) => k * k * (3 - 2 * k);
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
interface Vec { x: number; y: number }
const turn = (p: Vec, c: Vec, a: number): Vec => { const s = Math.sin(a), k = Math.cos(a), dx = p.x - c.x, dy = p.y - c.y; return { x: c.x + dx * k - dy * s, y: c.y + dx * s + dy * k }; };

const SHOULDER_L = { x: 90, y: 110 }, ELBOW_L = { x: 62, y: 145 }, HAND_L = { x: 84, y: 167 }, TIP = { x: 18, y: 206 };
const SHOULDER_R = { x: 143, y: 113 }, ELBOW_R = { x: 173, y: 134 }, HAND_R = { x: 206, y: 110 }, HIP = { x: 118, y: 168 }, NECK = { x: 116, y: 103 };

interface Layer { mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; part: Part; base: Float32Array; view: 'front' | 'back' }

export class Puppet {
  readonly texture: THREE.Texture;
  ready = false;
  private scene = new THREE.Scene();
  private camera = new THREE.OrthographicCamera(FRAME.x0, FRAME.x0 + FRAME.width, -FRAME.y0, -(FRAME.y0 + FRAME.height), -10, 10);
  private target = new THREE.WebGLRenderTarget(FRAME.width, FRAME.height, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.NearestFilter, colorSpace: THREE.SRGBColorSpace, depthBuffer: false });
  private layers: Layer[] = [];
  private now: Pose = STAND;
  private time = 0;
  private stride = 0;
  private walk = 0;
  private side = 1;
  /** Da -1 (verso sinistra) a 1 (verso destra): passa per il profilo sottile quando si gira. */
  private flip = 1;
  private clip: { keys: [number, Pose][]; at: number } | null = null;
  back = false;
  battle = false;

  constructor(private readonly renderer: THREE.WebGLRenderer, loaded: () => void) {
    this.texture = this.target.texture;
    const atlas = new THREE.TextureLoader().load(atlasUrl, () => { this.ready = true; loaded(); });
    atlas.magFilter = atlas.minFilter = THREE.NearestFilter;
    atlas.generateMipmaps = false;
    atlas.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.MeshBasicMaterial({ map: atlas, alphaTest: 0.5, side: THREE.DoubleSide, depthTest: false, depthWrite: false, toneMapped: false });
    for (const view of ['front', 'back'] as const) (view === 'front' ? FRONT : BACK).forEach((part, i) => {
      const rect = ((rects[view] as Partial<Record<Part, number[]>>)[part] ?? rects.front[part]) as Rect;
      const [x, y, w, h, u, v] = rect, nx = Math.max(2, Math.ceil(w / 6)), ny = Math.max(2, Math.ceil(h / 6));
      const base = new Float32Array((nx + 1) * (ny + 1) * 2), uv = new Float32Array(base.length), index: number[] = [];
      for (let j = 0, n = 0; j <= ny; j++) for (let k = 0; k <= nx; k++, n++) {
        base.set([x + k / nx * w, y + j / ny * h], n * 2);
        uv.set([(u + k / nx * w) / 512, 1 - (v + j / ny * h) / 512], n * 2);
        if (k < nx && j < ny) index.push(n, n + nx + 1, n + 1, n + 1, n + nx + 1, n + nx + 2);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(base.length / 2 * 3), 3));
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      g.setIndex(index);
      const mesh = new THREE.Mesh(g, material);
      mesh.frustumCulled = false;
      mesh.renderOrder = i;
      this.scene.add(mesh);
      this.layers.push({ mesh, part, base, view });
    });
  }

  /** Fa partire un'animazione e dice dopo quanti ms arriva il colpo. */
  play(clip: Clip): number { this.clip = { keys: CLIPS[clip].keys, at: 0 }; return CLIPS[clip].hit; }

  update(dt: number, facing: Facing, moving: boolean): void {
    this.time += dt;
    const sideways = facing === 'left' || facing === 'right';
    if (sideways) this.side = facing === 'right' ? 1 : -1;
    this.back = facing === 'up';
    this.flip += clamp(this.side - this.flip, -dt * 14, dt * 14);
    let goal = moving ? (sideways ? SIDE_WALK : FRONT_WALK) : this.battle ? READY : STAND;
    this.walk += ((moving ? 1 : 0) - this.walk) * (1 - Math.exp(-dt * 12));
    this.stride = this.walk < 0.02 ? 0 : this.stride + dt * 9.2;
    if (this.clip) {
      const c = this.clip, k = c.keys;
      c.at += dt * 1000;
      const i = k.findIndex(([t]) => t > c.at);
      if (i < 0) this.clip = null;
      else { goal = mix(k[i - 1][1], k[i][1], smooth((c.at - k[i - 1][0]) / (k[i][0] - k[i - 1][0]))); this.now = goal; }
    }
    if (!this.clip) this.now = mix(this.now, goal, 1 - Math.exp(-dt * 11));
    this.deform(sideways);
    this.render();
  }

  /** Punti della marionetta in pixel dal centro dei piedi: x a destra, y in alto. */
  anchor(which: 'hand' | 'tip'): Vec {
    const p = which === 'hand' ? this.armR(HAND_R, 1) : this.armL(TIP, 'sword');
    return { x: (p.x - CENTER) * this.flip, y: GROUND - p.y };
  }

  get mirror(): number { return Math.abs(this.flip) < 0.12 ? 0.12 * this.side : this.flip; }

  // ---- ossa ----

  private body(p: Vec): Vec {
    const n = this.now, up = clamp((WAIST - p.y) / 60), breath = Math.sin(this.time * 2.3) * 1.3 * up * (1 - this.walk);
    const q = turn(p, HIP, n.lean);
    return { x: q.x, y: q.y - breath + this.drop() };
  }

  private drop(): number { return this.now.bob + this.now.crouch - Math.abs(Math.cos(this.stride)) * 4.5 * this.walk + 2 * this.walk; }

  private armL(p: Vec, part: 'upperL' | 'foreL' | 'sword'): Vec {
    const n = this.now, sway = Math.sin(this.stride) * 0.16 * this.walk + Math.sin(this.time * 2.3 - 0.5) * 0.02;
    const a = n.shoulderL + sway;
    let q = p;
    if (part === 'sword') q = turn(q, HAND_L, n.wristL);
    if (part !== 'upperL') q = turn(q, ELBOW_L, n.elbowL);
    return this.body(turn(q, SHOULDER_L, a));
  }

  /** Il braccio destro è un pezzo solo: si piega morbido attorno al gomito. */
  private armR(p: Vec, bend = clamp((p.x - 162) / 22)): Vec {
    const n = this.now, sway = -Math.sin(this.stride) * 0.24 * this.walk + Math.sin(this.time * 2.3 - 0.9) * 0.035;
    return this.body(turn(turn(p, ELBOW_R, (n.elbowR + sway * 0.6) * smooth(bend)), SHOULDER_R, (n.shoulderR + sway) * clamp((p.x - 138) / 10)));
  }

  private head(p: Vec): Vec {
    const n = this.now, tail = clamp((98 - p.x) / 28), edge = clamp((p.x - 138) / 14);
    const q = turn(p, NECK, n.head + Math.sin(this.time * 1.15) * 0.018 + Math.sin(this.stride * 2) * 0.012 * this.walk);
    const wave = Math.sin(this.time * (3 + this.walk * 5) - tail * 2.4);
    q.y += tail * (wave * 2.6 - (n.wind * 4 + this.walk * 5)) + edge * wave * 0.8;
    q.x -= tail * (n.wind * 5 + this.walk * 3);
    return this.body(q);
  }

  private skirt(p: Vec, sideways: boolean): Vec {
    const n = this.now, t = clamp((p.y - WAIST) / 118), soft = t ** 1.5;
    const swing = Math.sin(this.stride - t * 1.1) * 7 * this.walk + Math.sin(this.time * 1.7 - t * 1.4 + p.x * 0.012) * 1.7;
    const wide = 1 - n.narrow * t ** 0.8 + (sideways ? Math.abs(Math.sin(this.stride)) * 0.1 * this.walk * t : 0);
    return {
      x: 118 + (p.x - 118) * wide + soft * (swing - (sideways ? 9 * this.walk : 0) - n.wind * 9) + n.lean * 24 * (1 - t),
      y: p.y + this.drop() * (1 - t * 0.75) + soft * Math.sin(this.stride * 2 + p.x * 0.05) * 1.8 * this.walk + n.crouch * 0.2 * t,
    };
  }

  private ribbon(p: Vec, root: Vec, sideways: boolean, phase: number): Vec {
    const n = this.now, away = Math.hypot(p.x - root.x, p.y - root.y) / 80, trail = this.walk * (sideways ? 1 : 0.4);
    const down = Math.sign(p.x - root.x || 1) * (0.42 * trail + 0.3 * n.narrow) * clamp(away * 2);
    const q = turn(p, root, down), speed = 3.4 + this.walk * 5 + Math.abs(n.wind) * 2;
    const wave = Math.sin(this.time * speed - away * 4.2 + phase) * (4 + this.walk * 4 + Math.abs(n.wind) * 4) * away;
    const base = this.skirt(root, sideways);
    return { x: q.x - root.x + base.x - away * (trail * 16 + n.wind * 12), y: q.y - root.y + base.y + wave - away * Math.abs(n.wind) * 8 };
  }

  /** Stivali: di lato si alternano avanti e indietro, di fronte si alzano uno alla volta. */
  private boot(p: Vec, left: boolean, sideways: boolean): Vec {
    const w = smooth(clamp(Math.max(this.walk, this.now.narrow * 3))), phase = this.stride + (left ? 0 : Math.PI), home = left ? { x: 64, y: 307 } : { x: 184, y: 318 };
    const reach = Math.sin(phase) * this.walk, lift = Math.max(0, Math.cos(phase)) * this.walk;
    let q = { x: p.x, y: p.y };
    const profile = sideways && this.walk > 0.35;
    if (profile) q = left ? { x: home.x * 2 - p.x, y: p.y } : { x: p.x, y: p.y }; // la punta segue il cammino
    else if (left && w > 0.5) q.x = p.x;
    const goal = profile ? { x: CENTER + 2 + reach * 27, y: GROUND - lift * 9 } : { x: CENTER + (left ? -19 : 19), y: GROUND - lift * 10 + reach * 3 };
    q = turn(q, home, profile ? -reach * 0.3 + lift * 0.25 : 0);
    return { x: q.x + (goal.x - home.x) * w, y: q.y + (goal.y - home.y) * w };
  }

  private deform(sideways: boolean): void {
    const p = { x: 0, y: 0 };
    for (const { mesh, part, base, view } of this.layers) {
      mesh.visible = (view === 'back') === this.back;
      if (!mesh.visible) continue;
      const out = mesh.geometry.attributes.position;
      for (let i = 0; i < out.count; i++) {
        p.x = base[i * 2]; p.y = base[i * 2 + 1];
        const q = part === 'torso' ? this.body(p) : part === 'head' ? this.head(p) : part === 'skirt' ? this.skirt(p, sideways)
          : part === 'armR' ? this.armR(p) : part === 'ribbonL' ? this.ribbon(p, { x: 84, y: 182 }, sideways, 0) : part === 'ribbonR' ? this.ribbon(p, { x: 138, y: 167 }, sideways, 2) : part === 'ribbonB' ? this.ribbon(p, { x: 149, y: 169 }, sideways, 4)
          : part === 'bootL' || part === 'bootR' ? this.boot(p, part === 'bootL', sideways) : this.armL(p, part);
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
