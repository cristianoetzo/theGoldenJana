import type { TrialPlan } from './trials';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { fuse } from './fuse';
import { random } from './painter';
import * as paint from './scenery-paint';
import { ROOM, type Find } from './tuning';

/** Unità di mondo per pixel di disegno: tutti gli sprite hanno pixel della stessa misura. */
export const PIXEL = 0.5;
/** Dal terreno di gioco al mondo 3D: il centro del luogo è l'origine. */
export const worldX = (x: number) => x - ROOM.width / 2;
export const worldZ = (y: number) => y - ROOM.depth / 2;
export const BACK = -ROOM.depth / 2, SIDE = ROOM.width / 2;

export function pixelTexture(canvas: HTMLCanvasElement, repeat = false): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(canvas);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = 8;
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Un punto di luce dai bordi morbidi: i puntini netti più piccoli di un pixel si accendono e spengono quando la telecamera si muove. */
export function softDot(): THREE.CanvasTexture {
  const c = document.createElement('canvas'), g = c.getContext('2d')!, shade = (c.width = c.height = 32, g.createRadialGradient(16, 16, 0, 16, 16, 16));
  shade.addColorStop(0, '#ffffffff'); shade.addColorStop(0.35, '#ffffffb0'); shade.addColorStop(1, '#ffffff00');
  g.fillStyle = shade; g.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}

/** Illumina le figure piatte come il terreno su cui poggiano. */
function upright(g: THREE.PlaneGeometry): THREE.PlaneGeometry {
  const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
  return g;
}

const TALL = 1.1; // un po' più alte: la telecamera guarda dall'alto e schiaccia

/** Figura piatta in piedi rivolta alla telecamera, con i piedi nell'origine; sink sono i pixel sotto i piedi. */
export function billboard(texture: THREE.Texture, width: number, height: number, pixel = PIXEL, sink = 0): THREE.Mesh<THREE.PlaneGeometry, THREE.MeshLambertMaterial> {
  const geometry = new THREE.PlaneGeometry(width * pixel, height * pixel * TALL);
  geometry.translate(0, (height / 2 - sink) * pixel * TALL, 0);
  const mesh = new THREE.Mesh(upright(geometry), new THREE.MeshLambertMaterial({ map: texture, alphaTest: 0.5, shadowSide: THREE.DoubleSide }));
  mesh.castShadow = true;
  return mesh;
}

function tinted(g: THREE.BufferGeometry, color: string): THREE.BufferGeometry {
  const c = new THREE.Color(color), n = g.attributes.position.count, data = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) data.set([c.r, c.g, c.b], i * 3);
  return g.setAttribute('color', new THREE.BufferAttribute(data, 3));
}

const once = <T>(make: () => T) => { let value: T | undefined; return () => (value ??= make()); };
const lambert = (map: THREE.Texture, color = '#ffffff') => new THREE.MeshLambertMaterial({ map, color });

/** Materiali e texture condivisi dai luoghi: si dipingono una volta sola. */
export const mat = {
  stone: once(() => lambert(pixelTexture(paint.stoneTile()))),
  pale: once(() => lambert(pixelTexture(paint.stoneTile()), '#ddd2b8')),
  plaster: once(() => lambert(pixelTexture(paint.stoneTile(), true), '#dfcfac')),
  roof: once(() => lambert(pixelTexture(paint.roofTile(), true))),
  ribs: once((): THREE.MeshLambertMaterial => new THREE.MeshLambertMaterial({ map: mat.roof().map })),
  grass: once(() => lambert(pixelTexture(paint.grassTile(), true))),
  wood: once(() => lambert(pixelTexture(paint.woodTile(), true))),
  dark: once(() => new THREE.MeshLambertMaterial({ color: '#17100b' })),
  iron: once(() => new THREE.MeshLambertMaterial({ color: '#2f2b2b' })),
  glow: once(() => new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc978').multiplyScalar(1.7) })),
  barrel: once(() => lambert(pixelTexture(paint.barrelWrap(), true))),
  rock: once(() => new THREE.MeshLambertMaterial({ map: pixelTexture(paint.stoneTile()), vertexColors: true, flatShading: true })),
  basket: once(() => lambert(pixelTexture(paint.basketWrap(), true))),
  clay: once(() => lambert(pixelTexture(paint.terracotta(), true))),
};
/** Un coppo alto 1, da allungare quanto la falda. */
const rib = once(() => new THREE.CylinderGeometry(1.15, 1.15, 1, 6, 1));
export const tex = {
  myrtle: once(() => [5, 17].map((s) => pixelTexture(paint.bush('myrtle', s)))),
  broom: once(() => [7, 31].map((s) => pixelTexture(paint.bush('broom', s)))),
  oak: once(() => pixelTexture(paint.corkOak(2))),
  olive: once(() => [3, 19].map((s) => pixelTexture(paint.olive(s)))),
  cactus: once(() => [2, 9].map((s) => pixelTexture(paint.cactus(s)))),
  holm: once(() => [1, 8, 15].map((s) => pixelTexture(paint.holmOak(s)))),
  cypress: once(() => pixelTexture(paint.cypress())),
  vine: once(() => [1, 2, 3, 4].map((s) => pixelTexture(paint.vine(s, s > 2)))),
  oldVine: once(() => [1, 2, 3, 4].map((s) => pixelTexture(paint.oldVine(s)))),
  geranium: once(() => [1, 2].map((s) => pixelTexture(paint.geranium(s)))),
  sill: once(() => pixelTexture(paint.geranium(5, 34))),
};

export interface Scenery {
  group: THREE.Group;
  /** Ciò che in battaglia sta davanti alla telecamera. */
  near: THREE.Group;
  motes: THREE.Points;
  pitch: number;
  /** Quanto in alto guarda la telecamera: di più dove conta il panorama. */
  aim: number;
  /** Coperchio del forziere, che ruota sul retro. */
  lid: THREE.Object3D | null;
  /** Oggetti che le scene possono mostrare o nascondere. */
  props: Record<string, THREE.Object3D>;
  /** Dove arde un fuoco: x, altezza, z e grandezza. */
  fires: [number, number, number, number][];
  /** open va da 0 a 1 mentre il varco si apre. */
  animate(time: number, open: number): void;
}

interface Block { at: THREE.Vector3; size: THREE.Vector3; yaw: number; roll: number; tone: string }
const TONES = ['#b9ae96', '#a89d86', '#cabfa6', '#958b77', '#b0a58e', '#bfb198'], MOSS = ['#8c9656', '#9aa262'];

/** Il banco del falegname: pezzi con cui si costruiscono i luoghi. */
export class Kit {
  readonly group = new THREE.Group();
  /** Piante e pali da qui in avanti si nascondono in battaglia, per non coprire chi combatte. */
  nearFrom = Infinity;
  private readonly near = new THREE.Group();
  readonly r;
  readonly props: Scenery['props'] = {};
  readonly fires: Scenery['fires'] = [];
  private lid: THREE.Object3D | null = null;
  private blocks: Block[] = [];
  /** Massi e cristalli si raccolgono qui e si disegnano in un colpo solo. */
  private rocks: THREE.BufferGeometry[] = [];
  private shards = new Map<string, THREE.BufferGeometry[]>();
  private stands = new Map<string, { map: THREE.Texture; w: number; h: number; flip: boolean; near: boolean; at: THREE.Matrix4[] }>();
  private planted = 0;
  private dummy = new THREE.Object3D();

  constructor(seed: number) { this.r = random(seed); }

  add<T extends THREE.Object3D>(o: T, x: number, y: number, z: number, parent: THREE.Object3D = this.group): T {
    o.position.set(x, y, z);
    o.traverse((m) => { m.castShadow = m.receiveShadow = true; });
    parent.add(o);
    return o;
  }

  /** Parallelepipedo appoggiato su y; il legno ripete le assi secondo la misura. */
  box(material: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, parent: THREE.Object3D = this.group): THREE.Mesh {
    const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, n = g.attributes.normal;
    for (let i = 0; i < uv.count; i++) {
      const [su, sv] = Math.abs(n.getX(i)) > 0.5 ? [d, h] : Math.abs(n.getY(i)) > 0.5 ? [w, d] : [w, h];
      uv.setXY(i, uv.getX(i) * Math.max(su / 16, 0.15), uv.getY(i) * Math.max(sv / 16, 0.15));
    }
    return this.add(new THREE.Mesh(g, material), x, y + h / 2, z, parent);
  }

  /** Solido di rotazione da un profilo [raggio, altezza]. */
  lathe(material: THREE.Material, profile: [number, number][], x: number, y: number, z: number, sides = 14, parent: THREE.Object3D = this.group): THREE.Mesh {
    return this.add(new THREE.Mesh(new THREE.LatheGeometry(profile.map(([a, b]) => new THREE.Vector2(a, b)), sides), material), x, y, z, parent);
  }

  private inFront(x: number, z: number): boolean { return z > this.nearFrom && z < -BACK + 6 && Math.abs(x) < SIDE - 10; }

  // ---- pietra ----

  block(x: number, y: number, z: number, w: number, h: number, d: number, yaw = 0, roll = 0, tone = this.r.pick(TONES)): void {
    this.blocks.push({ at: new THREE.Vector3(x, y, z), size: new THREE.Vector3(w, h, d), yaw, roll, tone });
  }

  /** Muro a secco tra due punti: blocchi veri, che prendono luce e ombra. */
  wall(x0: number, z0: number, x1: number, z1: number, height: number, thick: number, base = 0): void {
    const { r } = this, length = Math.hypot(x1 - x0, z1 - z0), yaw = Math.atan2(-(z1 - z0), x1 - x0), rows = Math.max(1, Math.round(height / 4.6));
    for (let row = 0; row < rows; row++) for (let a = -r.between(0, 6); a < length;) {
      const w = r.between(6, 12), k = (a + w / 2) / length, top = row === rows - 1;
      a += w;
      if (k < 0 || k > 1) continue;
      this.block(x0 + (x1 - x0) * k + r.between(-0.4, 0.4), base + row * 4.6 + 2.3 + (top ? r.between(-0.4, 0.7) : 0), z0 + (z1 - z0) * k + r.between(-0.4, 0.4),
        w - 0.45, 4.4, thick + r.between(-0.8, 1), yaw + r.between(-0.04, 0.04), 0, r.pick(top && r.next() > 0.6 ? MOSS : TONES));
    }
  }

  /** Muro con un arco a tutto sesto, visto di fronte. */
  arch(x: number, z: number, half: number, spring: number, thick: number, width: number, height: number): void {
    const { r } = this;
    for (let y = 0; y < height; y += 5) for (let a = -width / 2; a < width / 2;) {
      const w = Math.min(r.between(5, 9), width / 2 - a), cx = a + w / 2, cy = y + 2.5;
      a += w;
      if (w < 1.5 || (cy < spring ? Math.abs(cx) < half + 3 : Math.hypot(cx, cy - spring) < half + 4.5)) continue;
      this.block(x + cx, cy, z, w - 0.4, 4.8, thick + r.between(-0.8, 0.6), 0, 0, r.pick(y > height - 6 && r.next() > 0.4 ? MOSS : TONES));
    }
    for (const s of [-1, 1]) for (let y = 0; y < spring; y += 5.5) this.block(x + s * (half + 2.6), y + 2.7, z, 6, 5.2, thick + 2, 0, 0, r.pick(['#cabfa6', '#d3c8ae']));
    for (let i = 0; i < 9; i++) { const a = Math.PI * (i + 0.5) / 9; this.block(x + Math.cos(a) * (half + 2.8), spring + Math.sin(a) * (half + 2.8), z, 6, half * Math.PI / 9 + 1.3, thick + 2, 0, a, r.pick(['#cabfa6', '#d3c8ae', '#beb399'])); }
  }

  /** Nuraghe: anelli di pietra che si stringono salendo, con la porta verso di noi. */
  nuraghe(x: number, y0: number, z: number, radius: number, height: number): void {
    const { r } = this;
    for (let y = 0; y < height; y += 5) {
      const rad = radius - y * 0.2, n = Math.round(rad * 0.7), shift = r.next();
      for (let i = 0; i < n; i++) {
        const a = (i + shift) / n * Math.PI * 2;
        if (y < 18 && Math.abs(Math.sin(a) - 1) < 0.045) continue;
        this.block(x + Math.cos(a) * rad, y0 + y + 2.5, z + Math.sin(a) * rad, rad * 2 * Math.PI / n - 0.4, 4.8, 8 + r.between(-1.2, 1.2), Math.PI / 2 - a, 0, r.pick(y > height - 8 && r.next() > 0.5 ? MOSS : TONES));
      }
    }
    this.add(new THREE.Mesh(new THREE.CylinderGeometry(radius - height * 0.2 - 2, radius - 5, height - 3, 20), mat.dark()), x, y0 + height / 2 - 2, z);
  }

  // ---- case ----

  /** Casa con il tetto a due falde parallele alla facciata; z è il filo della facciata. */
  house(o: { x0: number; x1: number; z: number; depth: number; height: number; rise: number; seed: number; openings: paint.Opening[]; y?: number }): void {
    const w = o.x1 - o.x0, home = new THREE.Group(), plain = mat.plaster(), d = o.depth;
    const front = lambert(pixelTexture(paint.facade(w, o.height, o.seed, o.openings)));
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, o.height, d), [plain, plain, plain, plain, front, plain]);
    body.position.y = o.height / 2;
    const gable = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, o.rise)]);
    const attic = new THREE.Mesh(new THREE.ExtrudeGeometry(gable, { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2).rotateY(Math.PI / 2), plain);
    attic.position.y = o.height;
    home.add(body, attic);
    this.gableRoof(home, w + 6, d / 2, o.height, o.rise);
    this.add(home, (o.x0 + o.x1) / 2, o.y ?? 0, o.z - d / 2);
  }

  private gableRoof(home: THREE.Group, w: number, run: number, height: number, rise: number): void {
    const out = 5, slope = Math.hypot(run + out, rise * (run + out) / run), tilt = Math.atan2(rise, run);
    for (const dir of [1, -1]) {
      const g = new THREE.BoxGeometry(w, 2, slope), uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 32, uv.getY(i) * slope / 32);
      const s = new THREE.Mesh(g, mat.roof());
      s.rotation.x = dir * tilt;
      s.position.set(0, height + rise - Math.sin(tilt) * slope / 2 + 1, dir * Math.cos(tilt) * slope / 2);
      home.add(s);
      // coppi in rilievo: rendono vivo il profilo della gronda
      const ribs = new THREE.InstancedMesh(rib(), mat.ribs(), Math.floor(w / 4));
      for (let i = 0; i < ribs.count; i++) {
        this.dummy.position.set(-w / 2 + 2 + i * 4, 1, 0); this.dummy.rotation.set(Math.PI / 2, 0, 0); this.dummy.scale.set(1, slope, 0.8); this.dummy.updateMatrix();
        ribs.setMatrixAt(i, this.dummy.matrix);
        ribs.setColorAt(i, new THREE.Color(this.r.pick(['#ffffff', '#e8d5c8', '#fff0e0', '#d9c4b4', '#d8d8a8'])));
      }
      s.add(ribs);
    }
    const ridge = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, w, 8), mat.roof());
    ridge.rotation.z = Math.PI / 2;
    ridge.position.y = height + rise + 1.6;
    home.add(ridge);
  }

  /** Persiane aperte e davanzale fiorito attorno a una finestra dipinta in facciata. */
  shutters(x: number, y: number, z: number, w: number, h: number, flowers = true): void {
    for (const s of [-1, 1]) {
      const m = this.box(mat.wood(), w * 0.52, h + 1, 0.9, x + s * (w * 0.79 + 0.4), y - 0.5, z + 0.9);
      m.rotation.y = s * -0.28;
      for (const k of [0.25, 0.7]) this.box(mat.iron(), w * 0.44, 0.7, 0.4, x + s * (w * 0.79 + 0.4), y + h * k, z + 1.8);
    }
    if (!flowers) return;
    this.box(mat.clay(), w + 3, 2.6, 3.4, x, y - 4, z + 2);
    this.plant(tex.sill(), 34, 18, x, y - 2.6, z + 4, (w + 5) / 17);
  }

  lantern(x: number, y: number, z: number, light = true): void {
    this.box(mat.iron(), 0.9, 0.9, 7, x, y + 6, z + 3.5);
    this.box(mat.iron(), 3.8, 1, 3.8, x, y + 4, z + 6.5);
    this.box(mat.glow(), 2.6, 3.8, 2.6, x, y, z + 6.5);
    this.box(mat.iron(), 3.4, 0.7, 3.4, x, y - 0.7, z + 6.5);
    if (light) this.lamp(x, y + 1, z + 11);
  }

  /** Ogni luogo ne ha lo stesso numero, così il passaggio non ricompila gli shader. */
  lamp(x: number, y: number, z: number, color = '#ffb45a'): void {
    const l = new THREE.PointLight(color, 750, 66, 1.8);
    l.position.set(x, y, z);
    this.group.add(l);
  }

  // ---- oggetti ----

  barrel(x: number, z: number, scale = 1, y = 0): void {
    const m = this.lathe(mat.barrel(), [[0, 0], [4, 0], [5.1, 4], [5.3, 6.5], [5.1, 9], [4, 13], [3.7, 12.2], [0, 12.2]], x, y, z);
    m.scale.setScalar(scale);
    m.rotation.y = this.r.between(0, 6);
  }

  jar(x: number, z: number, scale = 1, y = 0): void {
    this.lathe(mat.clay(), [[0, 0], [2.6, 0], [4.6, 5], [4.9, 8], [3.6, 12], [2, 13.6], [2.7, 15.4], [2, 15.4], [1.4, 13]], x, y, z).scale.setScalar(scale);
  }

  basket(x: number, z: number, scale = 1): void {
    this.lathe(mat.basket(), [[0, 0], [3.8, 0], [5, 5.6], [5.3, 6], [4.5, 6], [4, 2.4], [0, 2]], x, 0, z).scale.setScalar(scale);
  }

  pot(x: number, z: number, scale = 1, y = 0): void {
    this.lathe(mat.clay(), [[0, 0], [2.4, 0], [3.4, 5], [3.9, 5], [3.9, 6.2], [3, 6.2], [0, 5.4]], x, y, z).scale.setScalar(scale);
    this.plant(this.r.pick(tex.geranium()), 30, 18, x, y + 4.6 * scale, z + 0.6, scale);
  }

  table(x: number, z: number): void {
    const t = this.add(new THREE.Group(), x, 0, z);
    this.box(mat.wood(), 17, 1.6, 10, 0, 8, 0, t);
    for (const [a, b] of [[-7, -3.6], [7, -3.6], [-7, 3.6], [7, 3.6]]) this.box(mat.wood(), 1.5, 8, 1.5, a, 0, b, t);
    for (const [a, b] of [[-12.5, 1], [12.5, 2]]) {
      this.box(mat.wood(), 5, 1.2, 5, a, 5, b, t);
      for (const [c, d] of [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]]) this.box(mat.wood(), 0.9, 5, 0.9, a + c, 0, b + d, t);
    }
    this.lathe(mat.clay(), [[0, 0], [1.4, 0], [1.9, 2.4], [1, 4], [1.4, 5], [0, 4.6]], -2, 9.6, 1, 10, t);
  }

  cart(x: number, z: number, yaw: number): void {
    const c = this.add(new THREE.Group(), x, 0, z), wood = mat.wood();
    c.rotation.y = yaw;
    this.box(wood, 20, 1.5, 11, 0, 7, 0, c);
    for (const s of [-1, 1]) {
      this.box(wood, 20, 5, 1.1, 0, 8, s * 5.4, c).rotation.x = s * 0.18;
      this.box(wood, 14, 1.2, 1.2, 16, 5.6, s * 3.6, c).rotation.z = -0.2;
      const wheel = this.add(new THREE.Group(), -3, 5.6, s * 7.4, c);
      wheel.add(new THREE.Mesh(new THREE.TorusGeometry(5, 0.8, 6, 18), wood), new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 2, 10).rotateX(Math.PI / 2), mat.iron()));
      for (let i = 0; i < 4; i++) { const spoke = new THREE.Mesh(new THREE.BoxGeometry(10, 0.8, 0.8), wood); spoke.rotation.z = i * Math.PI / 4; wheel.add(spoke); }
      wheel.traverse((m) => { m.castShadow = m.receiveShadow = true; });
    }
    this.box(wood, 1.1, 5.5, 11, -10, 8, 0, c);
    this.box(wood, 1.1, 3.4, 11, 10, 8, 0, c);
  }

  /** Cassapanca sarda: legno scuro, rosone intagliato, coperchio che si apre. */
  /** Una pietra incisa con una spirale: dentro c'è una storia. */
  slab(x: number, z: number, w = 9, h = 15, tone = '#a9a698', mark = '#e9dcb4'): void {
    this.block(x, h / 2, z, w, h, 4.4, 0, 0, tone); this.block(x, h + 0.8, z, w * 0.72, 2.6, 4, 0, 0, tone); this.block(x, 1, z + 0.6, w + 3.4, 2.4, 7, 0, 0, '#8d8a7c');
    this.carve(x, h * 0.55, z + 2.4, w * 0.86, h * 0.8, mark);
  }
  /** Una spirale incisa; con glow brilla di luce propria. */
  carve(x: number, y: number, z: number, w: number, h: number, color: string, glow = 0): THREE.Mesh {
    const map = pixelTexture(paint.spiral()), tint = new THREE.Color(color);
    return this.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), glow ? new THREE.MeshBasicMaterial({ map, color: tint.multiplyScalar(glow), alphaTest: 0.5 }) : new THREE.MeshLambertMaterial({ map, color: tint, alphaTest: 0.5 })), x, y, z);
  }
  /** Le pietre incise di un luogo; al posto di una persona non ce n'è. */
  slabs(finds: readonly Find[] = []): void { for (const f of finds) if (!f.who) this.slab(worldX(f.x), worldZ(f.y)); }

  /** Ciò che serve all'enigma di un luogo; luci, fiamme e fili li disegna il palco. */
  trial(plan: TrialPlan): void {
    const at = (p: { x: number; y: number }) => [worldX(p.x), worldZ(p.y)] as const, { r } = this;
    if (plan.kind === 'massi') {
      plan.spots.forEach((p, i) => {
        const [x, z] = at(p), g = this.props[`masso${i}`] = this.add(new THREE.Group(), x, 0, z), stone = mat.stone();
        this.box(stone, 14.6, 13, 14.6, 0, 0, 0, g); this.box(mat.pale(), 12.4, 2, 12.4, 0, 13, 0, g);
        const sign = this.carve(0, 7, 7.5, 9.4, 9.4, '#ffb45a'); g.add(sign);
      });
      plan.marks.forEach((p, i) => {
        const [x, z] = at(p), tint = (color: string, glow: number) => { const m = this.carve(x, 0, z, 15, 15, color, glow); m.rotation.x = -Math.PI / 2; m.position.y = 1.7; m.castShadow = false; return m; };
        this.block(x, 0.6, z, 18, 1.6, 18, 0, 0, '#8a7352');
        tint('#ffc07a', 1.25); this.props[`lastra${i}`] = tint('#ffb84a', 2.6); this.props[`lastra${i}`].visible = false;
      });
      const [x, z] = at(plan.reset);
      this.block(x, 5, z, 6, 10, 4, 0, 0, '#7f8fa0'); this.block(x, 0.8, z, 9, 1.8, 7, 0, 0, '#5f6b78'); this.carve(x, 5.6, z + 2.3, 5, 6.6, '#7fd0ff', 2.2);
      return;
    }
    if (plan.kind === 'guida') {
      const [x, z] = at(plan.to);
      for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; this.block(x + Math.cos(a) * 6.4, 1.2, z + Math.sin(a) * 4.6, 3, 2.6, 2.8, -a, 0, r.pick(['#8f8a7e', '#a39d8f', '#77736a'])); }
      for (const a of [0.5, 2.1, 3.7]) this.box(mat.wood(), 9, 1.5, 1.5, x, 1, z).rotation.set(0, a, 0.2);
      return;
    }
    plan.spots.forEach((p, i) => {
      const [x, z] = at(p), end = plan.kind === 'filo' && (i === 0 ? '#ffc94a' : i === plan.spots.length - 1 ? '#dfeaff' : '');
      if (plan.kind === 'lumi') { // una lanterna da minatore su un palo
        this.box(mat.wood(), 1.8, 22, 1.8, x, 0, z); this.box(mat.wood(), 6, 1.4, 1.4, x + 2, 20, z); this.block(x, 1, z, 6, 2.2, 5, 0.3);
        this.box(mat.iron(), 4.4, 0.9, 4.4, x + 4, 11.4, z); this.box(mat.iron(), 4.4, 0.9, 4.4, x + 4, 17.4, z); this.box(mat.iron(), 0.6, 2, 0.6, x + 4, 18, z);
        for (const a of [-1.7, 1.7]) for (const b of [-1.7, 1.7]) this.box(mat.iron(), 0.5, 5.4, 0.5, x + 4 + a, 12, z + b);
      } else if (plan.kind === 'vero') { // un braciere di pietra
        this.lathe(mat.pale(), [[0, 0], [4.6, 0], [4.2, 1.6], [1.9, 3], [1.7, 9], [4.8, 11.4], [5.4, 14], [4.4, 14], [3.6, 12.6], [0, 12.4]], x, 0, z, 10);
      } else if (plan.kind === 'filo') { // un palo per tendere il filo
        this.box(mat.wood(), 2.4, 24, 2.4, x, 0, z); this.block(x, 0.9, z, 7, 2, 6, 0.2);
        const top = end ? new THREE.MeshPhongMaterial({ color: end, emissive: end, emissiveIntensity: 0.55 }) : mat.pale();
        this.box(top, 4.6, 3.4, 4.6, x, 23, z); if (end) this.box(top, 3.2, 1.8, 3.2, x, 8, z);
      } else this.crystals(x, 0, z, 6.6, ['#7a3a54', '#a8506e', '#d98aa0'], 6);
    });
  }

  chest(x: number, z: number): THREE.Object3D {
    const c = this.add(new THREE.Group(), x, 0, z), wood = new THREE.MeshLambertMaterial({ map: mat.wood().map, color: '#d79a63' }), gold = new THREE.MeshLambertMaterial({ color: '#e0a83c' });
    this.box(wood, 17, 8, 9, 0, 1.4, 0, c);
    this.box(mat.dark(), 15.4, 0.4, 7.4, 0, 9.2, 0, c);
    for (const s of [-1, 1]) for (const d of [-1, 1]) this.box(mat.wood(), 2, 2, 2, s * 7.2, 0, d * 3.4, c);
    for (const s of [-1, 1]) this.box(mat.iron(), 1.3, 8.2, 9.4, s * 6, 1.4, 0, c);
    for (const [w, h] of [[6, 1.2], [1.2, 6], [4, 4]]) this.box(gold, w, h, 0.5, 0, 5.4 - h / 2, 4.5, c);
    const lid = this.lid = this.add(new THREE.Group(), 0, 9.4, -4.5, c);
    this.box(wood, 18, 2.2, 10, 0, 0, 4.7, lid);
    for (const s of [-1, 1]) this.box(mat.iron(), 1.3, 2.5, 10.3, s * 6, 0, 4.7, lid);
    this.box(gold, 2.6, 3, 0.6, 0, -1.6, 9.8, lid);
    return lid;
  }

  rock(x: number, z: number, size: number, y = 0, tones = ['#c2beb2', '#b1aea4', '#cbc4b2'], parent: THREE.Object3D = this.group): void {
    const g = new THREE.DodecahedronGeometry(size, 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = 1 + Math.sin(p.getX(i) * 7 / size + p.getY(i) * 5 / size + size) * 0.09; p.setXYZ(i, p.getX(i) * k * 1.25, p.getY(i) * k * 0.8, p.getZ(i) * k); }
    g.computeVertexNormals();
    const { dummy } = this, tint = tinted(g, this.r.pick(tones));
    dummy.position.set(x, y + size * 0.3, z); dummy.rotation.set(0, this.r.between(0, 6), 0); dummy.scale.setScalar(1); dummy.updateMatrix();
    tint.applyMatrix4(dummy.matrix);
    if (parent === this.group) this.rocks.push(tint); else this.add(new THREE.Mesh(tint, mat.rock()), 0, 0, 0, parent);
  }

  // ---- miniera ----

  /** Un ciuffo di cristalli che spunta dalla roccia. */
  crystals(x: number, y: number, z: number, size: number, tones = ['#4fb0e4', '#8fe4ff', '#c8f4ff'], count = 6): void {
    const { r, dummy } = this, list = this.shards.get(tones[1]) ?? [];
    this.shards.set(tones[1], list);
    for (let i = 0; i < count; i++) {
      const color = r.pick(tones), h = size * (i ? r.between(0.5, 1.1) : 1.7), w = size * (i ? r.between(0.12, 0.2) : 0.26);
      dummy.position.set(x + r.between(-0.5, 0.5) * size, y - 1, z + r.between(-0.35, 0.35) * size); dummy.scale.set(w, h, w);
      dummy.rotation.set(r.between(-0.35, 0.35), r.between(0, 6), i ? r.between(-0.6, 0.6) : r.between(-0.1, 0.1)); dummy.updateMatrix();
      for (const g of [new THREE.CylinderGeometry(0.62, 1, 1, 6).translate(0, 0.5, 0), new THREE.ConeGeometry(0.62, 0.42, 6).translate(0, 1.21, 0)]) list.push(tinted(g, color).applyMatrix4(dummy.matrix));
    }
  }

  /** Puntello di galleria: due pali e una trave. */
  prop(x: number, z: number, w: number, h: number): void {
    for (const s of [-1, 1]) this.box(mat.wood(), 5, h, 5, x + s * w / 2, 0, z).rotation.z = s * 0.03;
    this.box(mat.wood(), w + 14, 5, 6, x, h, z);
    for (const s of [-1, 1]) this.box(mat.wood(), 3, 15, 3, x + s * (w / 2 - 6), h - 13, z).rotation.z = s * 0.8;
  }

  /** Binari lungo la profondità. */
  rails(x: number, z0: number, z1: number): void {
    for (let z = z0; z < z1; z += 9) this.box(mat.wood(), 19, 0.7, 3.4, x + this.r.between(-0.5, 0.5), 0, z).rotation.y = this.r.between(-0.05, 0.05);
    for (const s of [-1, 1]) this.box(mat.iron(), 1.2, 1.3, z1 - z0, x + s * 6, 0.6, (z0 + z1) / 2);
  }

  /** Vagoncino carico di minerale. */
  tub(x: number, z: number, yaw: number, tilt = 0): void {
    const c = this.add(new THREE.Group(), x, tilt ? 5 : 0, z);
    c.rotation.set(0, yaw, tilt);
    this.box(mat.iron(), 18, 1.6, 12, 0, 3.4, 0, c);
    for (const s of [-1, 1]) {
      this.box(mat.iron(), 19, 9, 1.2, 0, 5, s * 6.6, c).rotation.x = s * 0.16;
      this.box(mat.iron(), 1.2, 9, 13, s * 9.4, 5, 0, c).rotation.z = s * -0.12;
      for (const d of [-1, 1]) this.add(new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.7, 1.3, 12).rotateX(Math.PI / 2), mat.iron()), s * 5.6, 2.7, d * 6.4, c);
    }
    for (let i = 0; i < 7; i++) this.rock(this.r.between(-6, 6), this.r.between(-4, 4), this.r.between(2.4, 3.8), 10, ['#8f8698', '#a59a8c', '#7a8ea8'], c);
  }

  /** Catena tra due punti, con la pancia in mezzo. */
  chain(a: [number, number, number], b: [number, number, number], sag: number, link = 5): THREE.Group {
    const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b), n = Math.round(from.distanceTo(to) / (link * 1.25)), g = new THREE.TorusGeometry(link * 0.62, link * 0.17, 6, 12).scale(1.35, 1, 1);
    const at = (k: number) => from.clone().lerp(to, k).setY(a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * sag);
    const all = this.add(new THREE.Group(), 0, 0, 0), m = new THREE.InstancedMesh(g, new THREE.MeshPhongMaterial({ color: '#7a7068', specular: '#ffe0b0', shininess: 30 }), n);
    for (let i = 0; i < n; i++) {
      const p = at((i + 0.5) / n), d = at((i + 1) / n).sub(at(i / n)).normalize();
      this.dummy.position.copy(p); this.dummy.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), d); this.dummy.rotateX(i % 2 ? Math.PI / 2 : 0); this.dummy.scale.setScalar(1); this.dummy.updateMatrix();
      m.setMatrixAt(i, this.dummy.matrix);
    }
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    all.add(m);
    return all;
  }

  /** Parete di grotta: massi accatastati lungo una linea, sempre più scuri salendo. */
  cave(x0: number, z0: number, x1: number, z1: number, height: number, size: number, tones: string[], skip: (x: number, y: number) => boolean = () => false): void {
    const { r } = this, n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / (size * 1.25));
    for (let y = 0; y < height; y += size * 1.05) for (let i = 0; i <= n; i++) {
      const k = i / n, x = x0 + (x1 - x0) * k + r.between(-5, 5);
      if (skip(x, y)) continue;
      this.rock(x, z0 + (z1 - z0) * k - y * 0.16 + r.between(-5, 5), size * r.between(0.85, 1.25), y, tones);
    }
  }

  // ---- piante ----

  /** Sprite in piedi; quelli con la stessa texture si disegnano insieme. */
  plant(texture: THREE.Texture, w: number, h: number, x: number, y: number, z: number, scale = 1, flip = false): void {
    const near = h > 20 && this.inFront(x, z), key = `${texture.uuid}${flip}${near}`;
    let s = this.stands.get(key);
    if (!s) this.stands.set(key, s = { map: texture, w, h, flip, near, at: [] });
    // due figure piatte alla stessa identica profondità sfarfallano: ognuna sta un soffio più avanti o più indietro delle vicine
    this.dummy.position.set(x, y, z + (this.planted++ * 0.618 % 1 - 0.5) * 0.7); this.dummy.rotation.set(0, 0, 0); this.dummy.scale.setScalar(scale); this.dummy.updateMatrix();
    s.at.push(this.dummy.matrix.clone());
  }

  bush(x: number, y: number, z: number, scale: number, broom = 0.4): void {
    this.plant(this.r.pick(this.r.next() < broom ? tex.broom() : tex.myrtle()), 72, 56, x, y, z, scale, this.r.next() > 0.5);
  }

  tree(texture: THREE.Texture, x: number, y: number, z: number, scale: number): void { this.plant(texture, 140, 150, x, y, z, scale, this.r.next() > 0.5); }

  /** Filare: un palo di testa, viti fitte e un filo teso. */
  vines(from: [number, number], to: [number, number], step: number, height: (x: number, z: number) => number, scale = 1, leaves = tex.vine()): void {
    const n = Math.max(1, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / step));
    for (let i = 0; i <= n; i++) {
      const k = i / n, x = from[0] + (to[0] - from[0]) * k, z = from[1] + (to[1] - from[1]) * k, y = height(x, z);
      this.plant(this.r.pick(leaves), 60, 62, x + this.r.between(-0.6, 0.6) * scale, y - 0.6, z, scale * this.r.between(0.82, 0.96), this.r.next() > 0.5);
      if (i === 0 || i === n || i % 4 === 2) this.block(x, y + 13 * scale, z + (i === n ? 1.4 : -0.4) * scale, 2 * scale, 27 * scale, 2 * scale, 0, 0, '#7d5a38');
    }
  }

  // ---- terreno ----

  ground(canvas: HTMLCanvasElement, around?: string): void {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.width + paint.MARGIN.x * 2, ROOM.depth + paint.MARGIN.y * 2).rotateX(-Math.PI / 2), lambert(pixelTexture(canvas)));
    m.receiveShadow = true;
    this.group.add(m);
    const w = 900, d = 500, g = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 64, uv.getY(i) * d / 64);
    const field = new THREE.Mesh(g, around ? new THREE.MeshLambertMaterial({ color: around }) : mat.grass());
    field.position.set(0, -0.2, 0);
    field.receiveShadow = true;
    this.group.add(field);
  }

  /** Collina che sale dietro il luogo, da z0 verso il fondo. */
  hill(canvas: HTMLCanvasElement, w: number, z0: number, d: number, height: (x: number, z: number) => number): void {
    const g = new THREE.PlaneGeometry(w, d, 72, 44).rotateX(-Math.PI / 2).translate(0, 0, z0 - d / 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, lambert(pixelTexture(canvas)));
    m.receiveShadow = true;
    this.group.add(m);
  }

  /** Ciuffi d'erba e fiori dove free lo permette. */
  scatter(canvas: HTMLCanvasElement, count: number, free: (x: number, z: number) => boolean): void {
    const texture = pixelTexture(canvas), { r } = this;
    for (let i = 0; i < count;) {
      const x = r.between(-SIDE - 60, SIDE + 60), z = r.between(BACK + 2, -BACK + 34);
      if (!free(x, z)) { if (r.next() < 0.002) i++; continue; }
      this.plant(texture, 22, 18, x, 0, z, r.between(0.5, 1), r.next() > 0.5);
      i++;
    }
  }

  // ---- aria ----

  /** Raggi di sole e foschia, sfumati e senza pixel. */
  haze(kind: 'beam' | 'mist', spots: [x: number, y: number, z: number, w: number, h: number][], opacity: number, tint = '#ffffff'): void {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!, image = g.createImageData(64, 64);
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
      const a = kind === 'beam' ? Math.sin(x / 63 * Math.PI) ** 2 * (1 - y / 63) ** 1.2 : Math.max(0, 1 - Math.hypot(x / 31.5 - 1, y / 31.5 - 1)) ** 1.5;
      image.data.set(kind === 'beam' ? [255, 214, 150, 255 * a] : [240, 214, 186, 255 * a], (y * 64 + x) * 4);
    }
    g.putImageData(image, 0, 0);
    const m = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: tint, transparent: true, opacity, blending: kind === 'beam' ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    for (const [x, y, z, w, h] of spots) {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
      mesh.position.set(x, y, z);
      if (kind === 'beam') mesh.rotation.z = -0.62;
      this.group.add(mesh);
    }
  }

  /** Chiude il luogo: unisce i pezzi ripetuti e aggiunge il pulviscolo. */
  finish(view: { pitch: number; aim: number }, animate: Scenery['animate'] = () => {}): Scenery {
    const { r, dummy } = this;
    for (const near of [false, true]) {
      const blocks = this.blocks.filter((b) => this.inFront(b.at.x, b.at.z) === near);
      if (!blocks.length) continue;
      const walls = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat.stone(), blocks.length);
      blocks.forEach((b, i) => {
      dummy.position.copy(b.at); dummy.scale.copy(b.size); dummy.rotation.set(0, b.yaw, b.roll); dummy.updateMatrix();
        walls.setMatrixAt(i, dummy.matrix);
        walls.setColorAt(i, new THREE.Color(b.tone));
      });
      walls.castShadow = walls.receiveShadow = true;
      (near ? this.near : this.group).add(walls);
    }
    const solid = (g: THREE.BufferGeometry[], m: THREE.Material) => { const mesh = new THREE.Mesh(mergeGeometries(g), m); mesh.castShadow = mesh.receiveShadow = true; this.group.add(mesh); };
    if (this.rocks.length) solid(this.rocks, mat.rock());
    for (const [glow, g] of this.shards) solid(g, new THREE.MeshPhongMaterial({ vertexColors: true, emissive: glow, emissiveIntensity: 0.4, shininess: 90, specular: '#ffffff', flatShading: true }));
    this.group.add(this.near);
    for (const s of this.stands.values()) {
      const g = upright(new THREE.PlaneGeometry(s.w * PIXEL, s.h * PIXEL * TALL).translate(0, s.h * PIXEL * TALL / 2, 0) as THREE.PlaneGeometry), uv = g.attributes.uv;
      if (s.flip) for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
      const m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ map: s.map, alphaTest: 0.5, shadowSide: THREE.DoubleSide }), s.at.length);
      s.at.forEach((at, i) => m.setMatrixAt(i, at));
      m.castShadow = s.h > 20;
      m.receiveShadow = true;
      (s.near ? this.near : this.group).add(m);
    }
    const dust = new Float32Array(90 * 3);
    for (let i = 0; i < 90; i++) dust.set([r.between(-SIDE, SIDE), r.between(4, 60), r.between(BACK, -BACK)], i * 3);
    const motes = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(dust, 3)),
      new THREE.PointsMaterial({ color: '#ffe2a0', size: 1.1, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.group.add(motes);
    const apart = [...Object.values(this.props), ...(this.lid ? [this.lid] : [])];
    fuse(this.group, [this.near, ...apart], animate);
    fuse(this.near, apart, animate);
    for (const p of Object.values(this.props)) { // si guardano accesi: così si vede che cosa l'animazione vi muove
      const { visible } = p;
      p.visible = true;
      fuse(p, apart, animate);
      p.visible = visible;
    }
    return { group: this.group, near: this.near, lid: this.lid, props: this.props, fires: this.fires, motes, ...view, animate };
  }
}
