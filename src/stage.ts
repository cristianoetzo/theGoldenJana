import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { TexturePass } from 'three/examples/jsm/postprocessing/TexturePass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { Baker } from './bake';
import type { Foe, Who } from './battle';
import { buildCorte } from './corte';
import { CANDLES, devil, elder, filonzana, fly, ox, shepherd } from './figures';
import { billboard, pixelTexture, worldX, worldZ, type Scenery } from './kit';
import { Puppet, PUPPET, type Clip } from './puppet';
import { buildNuraghe } from './nuraghe';
import type { Actor, Extra, Shot, Step } from './story';
import { PLACES, type Element, type FoeKind, type Mood, type Place, type Point } from './tuning';
import { buildVigna } from './vigna';
import type { Band, World } from './world';

/** Inquadratura frontale dall'alto, come in Octopath Traveler; in battaglia si abbassa e si avvicina. */
const EXPLORE = { distance: 372, follow: 0.42 };
const FIGHT = { distance: 268, pitch: 0.34, aim: 6 };
/** Schieramento attorno al centro del campo: Atzara a sinistra, i nemici a destra. */
const HERO_SPOT = { x: -50, z: 3 };
const FOE_SPOTS: Record<number, [number, number][]> = { 1: [[44, 0]], 2: [[34, 8], [66, -10]], 3: [[30, 10], [56, -12], [80, 8]] };

export type Tint = 'gold' | 'blood' | 'bone' | 'wind' | 'leaf' | 'fire';
const TINTS: Record<Tint, string> = { gold: '#ffc94a', blood: '#ff3a26', bone: '#ece0c4', wind: '#a9e6e0', leaf: '#9fd45a', fire: '#ff7a2a' };

type Kind = FoeKind | Extra;
/** Come si modella ogni figura; step è il passo della camminata o il battito d'ali. */
const MODELS: Record<Kind, (step: number) => THREE.Group> = { fly: (s) => fly(s === 0), devil, boss: devil, erchitu: ox, grazia: elder, bore: shepherd, filonzana };
/** Formati delle figure: pixel per unità del modello e misura di un pixel nel mondo. */
const CAST: Record<Kind, { size: { width: number; height: number }; foot: number; sink: number; detail: number; pixel: number; top: number }> = {
  fly: { size: { width: 92, height: 80 }, foot: 13, sink: 8, detail: 1.7, pixel: 0.25, top: 26 },
  devil: { size: { width: 92, height: 138 }, foot: 14, sink: 8, detail: 1.7, pixel: 0.25, top: 33 },
  boss: { size: { width: 144, height: 216 }, foot: 20, sink: 11, detail: 2.7, pixel: 0.25, top: 52 },
  erchitu: { size: { width: 250, height: 230 }, foot: 42, sink: 30, detail: 2.6, pixel: 0.25, top: 50 },
  grazia: { size: { width: 116, height: 190 }, foot: 20, sink: 10, detail: 2.75, pixel: 0.25, top: 44 },
  bore: { size: { width: 112, height: 204 }, foot: 20, sink: 10, detail: 2.75, pixel: 0.25, top: 48 },
  filonzana: { size: { width: 152, height: 194 }, foot: 20, sink: 10, detail: 2.75, pixel: 0.25, top: 46 },
};
/** Luce di ogni ora: cielo, foschia, luce diffusa (alto e basso) e sole o luna. */
interface Air { sky: string; fog: string; near: number; up: string; down: string; soft: number; sun: string; power: number; from: [number, number, number] }
const AIRS: Record<Mood, Air> = {
  tramonto: { sky: '#e2a06a', fog: '#dc9c6c', near: 420, up: '#aeb2ee', down: '#7a5a44', soft: 1.45, sun: '#ffc27c', power: 4.3, from: [-215, 158, 150] },
  notte: { sky: '#1b2450', fog: '#2a3668', near: 340, up: '#7f8fff', down: '#383458', soft: 1.35, sun: '#a9c0ff', power: 2.1, from: [170, 190, 130] },
  alba: { sky: '#f3b9a0', fog: '#e9b09c', near: 420, up: '#cdc6f4', down: '#8a6a58', soft: 1.9, sun: '#ffdcb4', power: 3.2, from: [215, 120, 150] },
};
const mixAir = (a: Air, b: Air, k: number): Air => {
  const tint = (x: string, y: string) => `#${new THREE.Color(x).lerp(new THREE.Color(y), k).getHexString()}`, n = (x: number, y: number) => x + (y - x) * k;
  return { sky: tint(a.sky, b.sky), fog: tint(a.fog, b.fog), near: n(a.near, b.near), up: tint(a.up, b.up), down: tint(a.down, b.down), soft: n(a.soft, b.soft), sun: tint(a.sun, b.sun), power: n(a.power, b.power), from: a.from.map((v, i) => n(v, b.from[i])) as Air['from'] };
};
/** Ritaglio del volto: larghezza e inizio dall'alto in parti dell'immagine, direzione e spostamento dal centro. */
const FACES: Record<Kind, [wide: number, from: number, turn: number, aside?: number]> = { fly: [0.86, 0, 7], devil: [0.62, 0.3, 0], boss: [0.62, 0.3, 0], erchitu: [0.42, 0.2, 0, -0.11], grazia: [0.56, 0.06, 0], bore: [0.56, 0.03, 0], filonzana: [0.48, 0.08, 0] };
const DIRECTIONS = 8, FLIGHT = 9;
const HERO_PIXEL = 0.236;

const quadVertex = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
/** Sfoca ciò che è lontano dal piano a fuoco. Due passate, orizzontale e verticale. */
const blurFragment = `
  uniform sampler2D tColor; uniform sampler2D tDepth; uniform vec2 dir; uniform float near, far, focus, sharp, falloff, radius, tilt;
  varying vec2 vUv;
  float amount(vec2 uv) {
    float z = texture2D(tDepth, uv).x * 2.0 - 1.0;
    float d = 2.0 * near * far / (far + near - z * (far - near));
    float band = smoothstep(0.3, 0.52, abs(uv.y - 0.46)) * tilt; // tilt-shift: bordo alto e basso sempre morbidi
    return clamp(max((abs(d - focus) - sharp) / falloff, band), 0.0, 1.0);
  }
  void main() {
    float here = amount(vUv);
    vec4 sum = texture2D(tColor, vUv); float total = 1.0;
    for (int i = -7; i <= 7; i++) {
      if (i == 0) continue;
      vec2 uv = vUv + dir * float(i) / 7.0 * radius * max(here, 0.35);
      float w = exp(-float(i * i) / 22.0) * min(1.0, max(here, amount(uv) - abs(float(i)) / 7.0 * 0.35));
      sum += texture2D(tColor, uv) * w; total += w;
    }
    gl_FragColor = sum / total;
  }`;
/** Ritocco finale: contrasto, toni caldi nelle luci, bordi più scuri. */
const Grade = {
  uniforms: { tDiffuse: { value: null } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; varying vec2 vUv;
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      float l = dot(c, vec3(0.299, 0.587, 0.114));
      c = mix(vec3(l), c, 1.06);
      c = mix(c, c * c * (3.0 - 2.0 * c), 0.3);
      c *= mix(vec3(0.93, 0.97, 1.08), vec3(1.03, 1.0, 0.95), smoothstep(0.1, 0.75, l));
      vec2 p = vUv - 0.5;
      gl_FragColor = vec4(c * (1.0 - dot(p, p) * 0.95), 1.0);
    }`,
};

type Board = ReturnType<typeof billboard>;
interface Bit { at: THREE.Vector3; speed: THREE.Vector3; life: number; color: THREE.Color; size: number; fall: number }
interface Effect { kind: Element | 'break' | 'boost' | 'erbe'; at: THREE.Vector3; time: number; span: number; power: number }
interface Fighter { board: Board; kind: FoeKind; home: THREE.Vector3; lunge: number; shake: number; flash: number; fade: number; state: Foe; phase: number }

interface Player { board: Board; at: Point; angle: number; moving: boolean; phase: number; dark: boolean }
interface View { look: THREE.Vector3; pitch: number; distance: number }

/** Disegna esplorazione, scene e battaglie: figure in pixel dentro un piccolo mondo 3D. */
export class Stage {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(28, 16 / 9, 60, 1100);
  private places: Record<Place['id'], Scenery>;
  private scenery: Scenery;
  private place = PLACES[0];
  private open = 0;
  private baker: Baker;
  private models = new Map<string, THREE.Group>();
  private faces = new Map<string, HTMLCanvasElement>();
  private frames = new Map<string, THREE.Texture>();
  /** Attori delle scene, oltre ad Atzara. */
  private actors = new Map<Extra, Player>();
  heroShown = true;
  /** Il coperchio della cassapanca delle mosche: 0 chiuso, 1 aperto. */
  twin = 1;
  private flight: { from: THREE.Vector3; to: THREE.Vector3; at: number; ms: number } | null = null;
  private reel: { from: View; to: View; at: number; ms: number } | null = null;
  private sun = new THREE.DirectionalLight();
  private soft = new THREE.HemisphereLight();
  private air = AIRS.tramonto;
  private change: { from: Air; to: Air; at: number; ms: number } | null = null;
  private toBake: [FoeKind, string, number][] = [];
  readonly puppet: Puppet;
  private hero: Board;
  private bands = new Map<Band, Board>();
  private fighters: Fighter[] = [];
  private fight = false;
  private heroAt = new THREE.Vector3();
  private heroGoal: THREE.Vector3 | null = null;
  private heroFlash = 0;
  private heroDown = 0;
  private aura = 0;
  private charging = -1;
  private rope: THREE.Vector3 | null = null;
  private trail: THREE.Vector3[] = [];
  private slashing = 0;
  private effects: Effect[] = [];
  private cubes: THREE.InstancedMesh;
  private count = 0;
  private sparks: Bit[] = [];
  private dummy = new THREE.Object3D();
  private color = new THREE.Color();
  private target: THREE.WebGLRenderTarget;
  private blurA: THREE.WebGLRenderTarget;
  private blurB: THREE.WebGLRenderTarget;
  private blur: THREE.ShaderMaterial;
  private quad: FullScreenQuad;
  private composer: EffectComposer;
  private look = new THREE.Vector3();
  private view = { pitch: 0.5, distance: EXPLORE.distance };
  private shakeTime = 0;
  private shakeSize = 0;
  private time = 0;
  private quality = 1;
  private slow = 0;

  constructor(private readonly box: HTMLElement, loaded: () => void) {
    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    box.append(this.renderer.domElement);
    this.baker = new Baker(this.renderer);
    for (let d = 0; d < DIRECTIONS; d++) {
      for (const step of ['0', '1', '2', '3', '4']) this.toBake.push(['devil', step, d]);
      for (const wing of ['0', '1']) this.toBake.push(['fly', wing, d]);
      this.toBake.push(['boss', '0', d]);
    }

    this.scene.background = new THREE.Color();
    this.scene.fog = new THREE.Fog('#dc9c6c', 420, 900);
    const { sun } = this;
    sun.target.position.set(0, 0, -40);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.6;
    Object.assign(sun.shadow.camera, { left: -270, right: 270, top: 210, bottom: -210, near: 20, far: 700 });
    this.scene.add(sun, sun.target, this.soft);
    this.breathe(this.air);

    this.places = { corte: buildCorte(), vigna: buildVigna(), nuraghe: buildNuraghe() };
    this.scenery = this.places.corte;
    for (const p of Object.values(this.places)) this.scene.add(p.group);

    this.puppet = new Puppet(this.renderer, loaded);
    this.hero = billboard(this.puppet.texture, PUPPET.width, PUPPET.height, HERO_PIXEL, PUPPET.sink);
    this.hero.material.color.setScalar(1.12);
    this.hero.material.emissiveMap = this.puppet.texture; // un filo di luce propria: il disegno ha già le sue ombre
    this.hero.material.side = THREE.DoubleSide;
    this.scene.add(this.hero);

    this.cubes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ toneMapped: false }), 1400);
    this.cubes.setColorAt(0, this.color); // crea il buffer dei colori prima della prima compilazione
    this.cubes.frustumCulled = false;
    this.cubes.count = 0;
    this.scene.add(this.cubes);

    const half = { type: THREE.HalfFloatType };
    this.target = new THREE.WebGLRenderTarget(1, 1, { ...half, samples: 4, depthTexture: new THREE.DepthTexture(1, 1) });
    this.blurA = new THREE.WebGLRenderTarget(1, 1, half);
    this.blurB = new THREE.WebGLRenderTarget(1, 1, half);
    this.blur = new THREE.ShaderMaterial({
      vertexShader: quadVertex, fragmentShader: blurFragment, depthTest: false, depthWrite: false, toneMapped: false,
      uniforms: { tColor: { value: null }, tDepth: { value: this.target.depthTexture }, dir: { value: new THREE.Vector2() }, near: { value: this.camera.near }, far: { value: this.camera.far }, focus: { value: 370 }, sharp: { value: 84 }, falloff: { value: 170 }, radius: { value: 0.013 }, tilt: { value: 0.55 } },
    });
    this.quad = new FullScreenQuad(this.blur);
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new TexturePass(this.blurB.texture));
    this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(640, 360), 0.38, 0.6, 0.92));
    this.composer.addPass(new OutputPass());
    this.composer.addPass(new ShaderPass(Grade));

    new ResizeObserver(() => this.resize()).observe(box);
    this.resize();
    this.renderer.compile(this.scene, this.camera);
    this.arrive(PLACES[0]);
  }

  /** Cambia luogo: la telecamera ci arriva di colpo, il sipario nasconde il salto. */
  arrive(place: Place): void {
    this.place = place;
    this.scenery = this.places[place.id];
    for (const p of Object.values(this.places)) p.group.visible = p === this.scenery;
    this.open = 0;
    this.sparks = [];
    this.light(place.mood, 0);
    this.cut(place.start);
  }

  // ---- scene ----

  /** Cambia sfondo durante una scena; il gioco resta dov'è. */
  dress(id: Place['id'], mood?: Mood): void {
    const place = PLACES.find((p) => p.id === id)!;
    this.arrive(place);
    if (mood) this.light(mood, 0);
  }
  /** Porta la telecamera su un'inquadratura, di colpo o con un movimento lungo ms. */
  film(shot: Shot, ms: number): void {
    const to = { look: new THREE.Vector3(worldX(shot.at.x), shot.high - 3, worldZ(shot.at.y)), pitch: shot.pitch, distance: shot.far * (shot.far < 260 ? 1.08 : 1) };
    this.reel = { from: ms ? { look: this.look.clone(), ...this.view } : to, to, at: 0, ms };
  }
  /** Passa alla luce di un'altra ora. */
  light(mood: Mood, ms: number): void { this.change = { from: this.air, to: AIRS[mood], at: 0, ms }; if (!ms) this.turnLight(0); }
  private turnLight(dt: number): void {
    const c = this.change;
    if (!c) return;
    c.at += dt * 1000;
    const k = c.ms ? Math.min(1, c.at / c.ms) : 1;
    this.breathe(this.air = k === 1 ? c.to : mixAir(c.from, c.to, k));
    if (k === 1) this.change = null;
  }
  private breathe(a: Air): void {
    (this.scene.background as THREE.Color).set(a.sky);
    const fog = this.scene.fog as THREE.Fog;
    fog.color.set(a.fog); fog.near = a.near;
    this.soft.color.set(a.up); this.soft.groundColor.set(a.down); this.soft.intensity = a.soft;
    this.sun.color.set(a.sun); this.sun.intensity = a.power; this.sun.position.set(...a.from);
    const stars = this.scenery?.props.stelle as THREE.Points | undefined;
    if (stars) (stars.material as THREE.PointsMaterial).opacity = Math.max(0, 1 - (this.scene.background as THREE.Color).r * 2.5);
  }
  enter(who: Extra, at: Point, dark = false): void {
    this.leave(who);
    this.actors.set(who, { board: this.board(who), at: { ...at }, angle: Math.PI / 2, moving: false, phase: 0, dark });
  }
  leave(who: Extra): void { const a = this.actors.get(who); if (a) this.drop(a.board); this.actors.delete(who); }
  move(who: Extra, at: Point, moving: boolean): void { const a = this.actors.get(who); if (a) { a.at = { ...at }; a.moving = moving; } }
  turn(who: Extra, angle: number): void { const a = this.actors.get(who); if (a) a.angle = angle; }
  whereIs(who: Extra): Point { return this.actors.get(who)?.at ?? { x: 0, y: 0 }; }
  prop(name: string, on: boolean): void { const p = this.scenery.props[name]; if (p) p.visible = on; }
  flash(kind: Extract<Step, { fx: unknown }>['fx'], at: Point): void {
    const p = new THREE.Vector3(worldX(at.x), 0, worldZ(at.y));
    if (kind === 'fuoco') { this.sparkle(p.setY(14), 'fire', 70); return; }
    this.effects.push({ kind, at: kind === 'break' ? p.setY(18) : p, time: 0, span: kind === 'break' ? 0.6 : 0.9, power: 1 });
  }
  /** Uno sciame di mosche e fili d'oro da un punto all'altro. */
  swarm(from: Point, to: Point, ms: number): void {
    this.flight = { from: new THREE.Vector3(worldX(from.x), 12, worldZ(from.y)), to: new THREE.Vector3(worldX(to.x), 22, worldZ(to.y)), at: 0, ms };
  }
  /** Il volto di chi parla. */
  likeness(who: Actor): HTMLCanvasElement {
    const face = this.face(who === 'atzara' ? 'hero' : who), copy = document.createElement('canvas');
    copy.width = face.width; copy.height = face.height;
    copy.getContext('2d')!.drawImage(face, 0, 0);
    return copy;
  }
  /** Torna al gioco: via gli attori, luogo e luce di prima; la telecamera rientra con dolcezza. */
  endScene(world: World): void {
    for (const who of [...this.actors.keys()]) this.leave(who);
    this.heroShown = true;
    this.reel = this.flight = null;
    this.twin = 1;
    if (this.place !== world.place) { this.arrive(world.place); this.cut(world.player); }
  }
  private drawActors(dt: number): void {
    for (const [who, a] of this.actors) {
      a.phase += dt;
      this.pose(a.board, who, a.angle, a.phase, a.moving);
      const breath = Math.sin(a.phase * 2.4);
      a.board.position.set(worldX(a.at.x), 0, worldZ(a.at.y));
      a.board.scale.set(1 - breath * 0.004, 1 + breath * 0.008, 1);
      if (who === 'erchitu' && !a.dark) this.candles(a.board, 1);
    }
    const f = this.flight;
    if (!f) return;
    f.at += dt * 1000;
    if (f.at > f.ms) { this.flight = null; return; }
    for (let i = 0; i < 130; i++) {
      const k = Math.max(0, Math.min(1, f.at / f.ms * 1.5 - (i % 26) / 52)), wide = Math.sin(k * Math.PI) * 26 + 3, a = i * 2.4 + this.time * 7;
      if (k <= 0 || k >= 1) continue;
      this.cube(f.from.x + (f.to.x - f.from.x) * k + Math.cos(a) * wide, f.from.y + (f.to.y - f.from.y) * k + Math.sin(a * 1.3) * wide * 0.6 + Math.sin(k * Math.PI) * 14, f.from.z + (f.to.z - f.from.z) * k + Math.sin(a) * wide * 0.6, 1.9, i % 7 ? '#1d1430' : '#ffb52e', i % 7 ? 1 : 2.4);
    }
  }
  /** Le due fiammelle sulle corna, seguendo la direzione della figura. */
  private candles(board: Board, size: number): void {
    const { detail, pixel } = CAST.erchitu, unit = detail * pixel, { foot, sink } = CAST.erchitu, a = board.userData.yaw as number;
    for (const [x, y, z] of CANDLES) {
      const side = (x * Math.cos(a) + z * Math.sin(a)) * unit * board.scale.x, deep = -x * Math.sin(a) + z * Math.cos(a);
      const up = ((y * Math.cos(0.3) - deep * Math.sin(0.3)) * unit + (foot - sink) * pixel) * 1.1 * board.scale.y;
      this.flame(board.position.x + side, board.position.y + up, board.position.z + 1.5, size);
    }
  }
  private flame(x: number, y: number, z: number, size: number, count = 9): void {
    for (let i = 0; i < count; i++) {
      const k = (i / count + this.time * 1.7) % 1, w = Math.sin(this.time * 9 + i * 2 + x) * k * size;
      this.cube(x + w + Math.sin(i * 7.1) * size * 0.35 * (1 - k), y + k * 5.4 * size, z + Math.cos(i * 5.3) * size * 0.3, 1.7 * size * (1 - k * 0.8), k < 0.35 ? '#fff0b0' : k < 0.7 ? '#ffb040' : '#ff6a20', 2.6);
    }
  }

  private cut(p: Point): void {
    const v = this.goal(p);
    this.look.copy(v.look);
    Object.assign(this.view, { pitch: v.pitch, distance: v.distance });
  }

  private goal(p: Point): { look: THREE.Vector3; pitch: number; distance: number } {
    const f = this.place.field;
    if (this.fight) return { look: new THREE.Vector3(worldX(f.x) + 10, FIGHT.aim, worldZ(f.y)), pitch: FIGHT.pitch, distance: FIGHT.distance };
    return { look: new THREE.Vector3(worldX(p.x) * EXPLORE.follow, this.scenery.aim, worldZ(p.y) * 0.2 - 2), pitch: this.scenery.pitch, distance: EXPLORE.distance };
  }

  // ---- nemici: modellati in 3D, poi fotografati in pixel ----

  /** Direzione 0 di fronte, poi in senso antiorario. Di fronte si gira appena, per dare volume. */
  private frame(kind: Kind, step: string, direction: number): THREE.Texture {
    const key = `${kind}-${step}-${direction}`;
    let t = this.frames.get(key);
    if (!t) {
      const model = `${kind === 'boss' ? 'devil' : kind}-${step}`;
      let m = this.models.get(model);
      if (!m) this.models.set(model, m = MODELS[kind](Number(step)));
      const { size, foot, detail } = CAST[kind];
      t = pixelTexture(this.baker.shoot(m, direction ? direction / DIRECTIONS * Math.PI * 2 : -0.35, size, foot, detail));
      this.frames.set(key, t);
    }
    return t;
  }

  private board(kind: Kind): Board {
    const { size, pixel, sink } = CAST[kind], board = billboard(this.frame(kind, '0', 0), size.width, size.height, pixel, sink);
    board.material.color.setScalar(1.2); // le ombre sono già dipinte: compensa la seconda illuminazione
    this.scene.add(board);
    return board;
  }

  private drop(board: Board): void { this.scene.remove(board); board.geometry.dispose(); board.material.dispose(); }

  private pose(board: Board, kind: Kind, angle: number, phase: number, moving: boolean): void {
    const turn = Math.round(Math.atan2(Math.cos(angle), Math.sin(angle)) / (Math.PI * 2) * DIRECTIONS);
    const step = kind === 'fly' ? (Math.floor(phase * 18) % 2 ? '0' : '1') : moving ? String(1 + Math.floor(phase * 7) % 4) : '0';
    const d = (turn + DIRECTIONS) % DIRECTIONS;
    board.userData.yaw = d ? d / DIRECTIONS * Math.PI * 2 : -0.35;
    board.material.map = this.frame(kind, step, d);
  }

  /** Icona quadrata per l'ordine dei turni. */
  face(who: 'hero' | Kind): HTMLCanvasElement {
    let f = this.faces.get(who);
    if (!f) this.faces.set(who, f = this.crop(who));
    return f;
  }
  private crop(who: 'hero' | Kind): HTMLCanvasElement {
    if (who === 'hero') { // di profilo, anche se un attimo prima dava le spalle
      for (let i = 0; i < 10; i++) this.puppet.update(0.05, 'right', false);
      return this.puppet.snapshot(60, 12, 54, 54);
    }
    const [wide, from, turn, aside = 0] = FACES[who];
    const { size } = CAST[who], c = document.createElement('canvas'), image = this.frame(who, '0', turn).image as HTMLCanvasElement;
    const side = Math.round(size.width * wide), top = size.height * from;
    c.width = c.height = side;
    c.getContext('2d')!.drawImage(image, (size.width - side) / 2 + size.width * aside, top, side, side, 0, 0, side, side);
    return c;
  }

  portrait(): HTMLCanvasElement {
    this.face('hero'); // si prepara subito: più tardi si vedrebbe girarsi
    const { puppet } = this;
    for (let i = 0; i < 10; i++) puppet.update(0.05, 'down', false); // di fronte
    return puppet.snapshot(34, 8, 110, 212);
  }

  private resize(): void {
    const w = Math.max(1, this.box.clientWidth), h = Math.max(1, this.box.clientHeight);
    const ratio = Math.min(devicePixelRatio, 1080 / h, 2) * this.quality;
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w, h);
    this.composer.setPixelRatio(ratio);
    this.composer.setSize(w, h);
    for (const t of [this.target, this.blurA, this.blurB]) t.setSize(Math.round(w * ratio), Math.round(h * ratio));
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  /** Se il computer fatica, abbassa la risoluzione invece di rallentare il gioco. */
  private adapt(dt: number): void {
    this.slow = dt > 24 ? this.slow + 1 : Math.max(0, this.slow - 2);
    if (this.slow < 45 || this.quality <= 0.5) return;
    this.quality -= 0.25;
    this.slow = 0;
    this.resize();
  }

  shake(size: number): void { this.shakeTime = 130; this.shakeSize = size; }

  // ---- battaglia ----

  enterFight(foes: Foe[]): void {
    this.fight = this.puppet.battle = true;
    this.scenery.near.visible = false;
    const f = this.place.field, cx = worldX(f.x), cz = worldZ(f.y);
    this.heroAt.set(cx + HERO_SPOT.x, 0, cz + HERO_SPOT.z);
    this.heroGoal = null;
    this.heroDown = this.heroFlash = this.aura = 0;
    this.charging = -1;
    for (const b of this.bands.values()) b.visible = false;
    this.fighters = foes.map((state, i) => {
      const [x, z] = FOE_SPOTS[foes.length][i];
      return { board: this.board(state.kind), kind: state.kind, home: new THREE.Vector3(cx + x, 0, cz + z), lunge: 0, shake: 0, flash: 0, fade: 1, state, phase: i * 1.7 };
    });
    this.cut(f);
    this.look.x += 30; // un breve carrello all'inizio
  }

  leaveFight(player: Point): void {
    this.fight = this.puppet.battle = false;
    this.scenery.near.visible = true;
    for (const f of this.fighters) this.drop(f.board);
    for (const b of this.bands.values()) b.visible = true;
    this.fighters = [];
    this.effects = [];
    this.rope = null;
    this.heroDown = this.aura = 0;
    this.cut(player);
  }

  /** Punto del corpo di chi combatte: i piedi, il petto o sopra la testa. */
  private point(who: Who, where: 'foot' | 'chest' | 'top'): THREE.Vector3 {
    const k = { foot: 0, chest: 0.5, top: 1.08 }[where];
    if (who === 'hero') return this.heroAt.clone().setY(48 * k);
    const f = this.fighters[who];
    return f.home.clone().setY(CAST[f.kind].top * k + (f.kind === 'fly' && where !== 'foot' ? FLIGHT * 0.6 : 0));
  }

  /** Posizione sullo schermo, da 0 a 1, per i riquadri disegnati sopra la scena. */
  project(who: Who, where: 'foot' | 'chest' | 'top'): Point {
    const v = this.point(who, where).project(this.camera);
    return { x: v.x / 2 + 0.5, y: 0.5 - v.y / 2 };
  }

  /** Atzara esegue una mossa; restituisce i ms fino al colpo. */
  heroPlay(clip: Clip, near?: number): number {
    if (near === undefined) this.heroGoal = null;
    else this.heroGoal = this.fighters[near].home.clone().add(new THREE.Vector3(-(20 + CAST[this.fighters[near].kind].size.width * 0.07), 0, 1.5));
    if (clip === 'slash') this.slashing = 0.42;
    return this.puppet.play(clip);
  }
  heroHome(): void { this.heroGoal = null; }
  heroThread(target: number | null): void { this.rope = target === null ? null : this.point(target, 'chest'); }
  heroHurt(): void { this.heroFlash = 0.14; this.puppet.play('hurt'); this.burst('hero', 'blood', 16); }
  heroFall(): void { this.heroDown = 0.001; }
  setAura(level: number): void { this.aura = level; }
  setCharging(who: number): void { this.charging = who; }
  foeLunge(i: number): void { this.fighters[i].lunge = 1; }
  foeHurt(i: number, strong: boolean): void { const f = this.fighters[i]; f.shake = strong ? 0.45 : 0.28; f.flash = 0.1; }
  effect(kind: Effect['kind'], who: Who, power = 0): void {
    this.effects.push({ kind, at: this.point(who, kind === 'luce' || kind === 'vento' || kind === 'boost' || kind === 'erbe' ? 'foot' : 'chest'), time: 0, span: kind === 'break' ? 0.6 : 0.9, power });
  }

  burst(who: Who, tint: Tint, count: number): void { this.sparkle(this.point(who, 'chest'), tint, count); }
  private sparkle(at: THREE.Vector3, tint: Tint, count: number): void {
    for (let i = 0; i < count && this.sparks.length < 260; i++) {
      const a = Math.random() * Math.PI * 2, v = 14 + Math.random() * 46;
      this.sparks.push({
        at: at.clone(), speed: new THREE.Vector3(Math.cos(a) * v, 8 + Math.random() * 60, Math.sin(a) * v * 0.6),
        life: 0.35 + Math.random() * 0.4, color: new THREE.Color(TINTS[tint]).multiplyScalar(tint === 'gold' || tint === 'fire' ? 2.6 : 1.3), size: 0.8 + Math.random() * 0.9, fall: tint === 'leaf' ? -20 : 170,
      });
    }
  }

  // ---- cubetti di luce: filo, scie, scintille ----

  private cube(x: number, y: number, z: number, size: number, color: THREE.ColorRepresentation, boost = 1): void {
    if (this.count >= this.cubes.instanceMatrix.count || size <= 0) return;
    this.dummy.position.set(x, y, z);
    this.dummy.scale.setScalar(size);
    this.dummy.updateMatrix();
    this.cubes.setMatrixAt(this.count, this.dummy.matrix);
    this.cubes.setColorAt(this.count++, this.color.set(color).multiplyScalar(boost));
  }

  private line(a: THREE.Vector3, b: THREE.Vector3, bend: number): void {
    const n = Math.max(4, Math.min(160, Math.round(a.distanceTo(b) / 0.8)));
    for (let i = 0; i <= n; i++) {
      const k = i / n;
      this.cube(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k + Math.sin(k * Math.PI) * bend + Math.sin(k * 14 - this.time * 30) * Math.sin(k * Math.PI) * 1.4, a.z + (b.z - a.z) * k + 1, 0.95, i % 5 ? '#ffb52e' : '#ffe9a0', 2.4);
    }
  }

  private drawEffect(e: Effect): void {
    const k = e.time / e.span, { x, y, z } = e.at, more = 1 + e.power * 0.4;
    if (e.kind === 'luce') for (let i = 0; i < 90 * more; i++) { // colonna di luce che scende
      const a = i * 2.4, r = (1 - k) * 9 * more * Math.sqrt((i * 0.618) % 1), h = (i * 1.7 + e.time * 160) % 90;
      this.cube(x + Math.cos(a) * r, 90 - h, z + Math.sin(a) * r * 0.6, 1.8 * (1 - k * 0.7), i % 3 ? '#ffe9a0' : '#ffffff', 2.6);
    } else if (e.kind === 'vento') for (let i = 0; i < 60 * more; i++) { // mulinello
      const t = i / (60 * more), a = t * 16 + e.time * 13, r = (5 + t * 11) * more * Math.min(1, k * 4);
      this.cube(x + Math.cos(a) * r, 2 + t * 38, z + Math.sin(a) * r * 0.55, (1.5 - t * 0.5) * Math.sin(k * Math.PI), i % 4 ? '#a9e6e0' : '#f2fffb', 1.5);
    } else if (e.kind === 'erbe') for (let i = 0; i < 34; i++) {
      const t = (i / 34 + k) % 1, a = i * 2.4 + e.time * 3;
      this.cube(x + Math.cos(a) * 13, 3 + t * 50, z + Math.sin(a) * 6 + 2, 1.5 * Math.sin(k * Math.PI), i % 3 ? '#9fd45a' : '#fff6c0', 1.7);
    } else if (e.kind === 'boost') for (let i = 0; i < 46; i++) {
      const a = i / 46 * Math.PI * 2, r = 6 + k * 26;
      this.cube(x + Math.cos(a) * r, 1 + k * 5, z + Math.sin(a) * r * 0.6, 1.9 * (1 - k), i % 2 ? '#ffc94a' : '#ff8a3a', 2.4);
    } else if (e.kind === 'break') for (let i = 0; i < 56; i++) {
      const a = i / 14 * Math.PI, r = (4 + (i % 4) * 3) + k * 34;
      this.cube(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8, z + 3, 2.6 * (1 - k), i % 2 ? '#bfe6ff' : '#ffffff', 2);
    }
  }

  // ---- fotogramma ----

  private drawHero(world: World, dt: number): void {
    const { hero, puppet } = this, p = world.player;
    if (this.fight) {
      const f = this.place.field, goal = this.heroGoal ?? new THREE.Vector3(worldX(f.x) + HERO_SPOT.x, 0, worldZ(f.y) + HERO_SPOT.z);
      this.heroAt.lerp(goal, 1 - Math.exp(-dt * 13));
      puppet.update(dt, 'right', false);
    } else {
      this.heroAt.set(worldX(p.x), 0, worldZ(p.y));
      puppet.update(dt, world.facing, world.moving);
    }
    hero.visible = puppet.ready && world.started && this.heroShown;
    hero.position.copy(this.heroAt);
    if (this.heroDown > 0) this.heroDown = Math.min(1, this.heroDown + dt * 2.6);
    hero.rotation.z = this.heroDown ** 2 * 1.35;
    this.heroFlash -= dt;
    hero.material.emissive.setScalar(this.heroFlash > 0 ? 1.6 : 0.16);

    const spot = (which: 'hand' | 'tip') => { const a = puppet.anchor(which); return new THREE.Vector3(hero.position.x + a.x * HERO_PIXEL, a.y * HERO_PIXEL * 1.1, hero.position.z + 1.5); };
    this.slashing -= dt;
    if (this.slashing > 0) { // la punta della spada lascia una scia d'oro
      const tip = spot('tip'), last = this.trail.at(-1);
      for (let i = 1; last && i <= 8; i++) this.trail.push(last.clone().lerp(tip, i / 8));
      if (!last) this.trail.push(tip);
      this.trail = this.trail.slice(-70);
    } else this.trail.splice(0, 9);
    this.trail.forEach((t, i) => { const k = (i + 1) / this.trail.length; this.cube(t.x, t.y, t.z, 2.4 * k, k > 0.75 ? '#fff6d0' : '#ffb52e', 2.6); });
    if (this.rope) this.line(spot('hand'), this.rope, -3);
    for (let i = 0; i < this.aura * 16; i++) {
      const t = (i * 0.137 + this.time * 0.9) % 1, a = i * 2.4 + this.time * 2;
      this.cube(this.heroAt.x + Math.cos(a) * 12, t * 46, this.heroAt.z + Math.sin(a) * 5, 1.5 * (1 - t), i % 3 ? '#ffb52e' : '#ff7a2a', 2.4);
    }
  }

  private drawFighter(f: Fighter, i: number, dt: number): void {
    const { board, state } = f, fallen = state.hp <= 0 && f.fade < 1;
    f.phase += dt; f.shake -= dt; f.flash -= dt;
    f.lunge = Math.max(0, f.lunge - dt * 2.1);
    const down = state.broken > 0, reach = Math.sin(Math.min(1, (1 - f.lunge) * 1.25) * Math.PI) * (f.lunge > 0 ? 1 : 0);
    const flying = f.kind === 'fly' && !down && !fallen, breath = Math.sin(f.phase * (down ? 1.6 : 3.1));
    this.pose(board, f.kind, Math.PI * 0.72, f.phase, f.lunge > 0);
    board.position.set(f.home.x + (this.heroAt.x + 18 - f.home.x) * reach + (f.shake > 0 ? Math.sin(f.shake * 90) * 2.6 : 0), flying ? FLIGHT + Math.sin(f.phase * 4) * 2 : reach * 6, f.home.z + (this.heroAt.z + 2 - f.home.z) * reach);
    board.rotation.z = down ? 0.3 + breath * 0.03 : reach * 0.25 + breath * 0.012;
    board.scale.set(1 - breath * 0.012, (1 + breath * 0.022) * (down ? 0.9 : 1), 1);
    if (fallen) { board.scale.multiplyScalar(Math.max(0.01, f.fade)); f.fade -= dt * 2.4; }
    board.visible = f.fade > 0.02;
    board.material.emissive.set(f.flash > 0 ? '#ffffff' : this.charging === i ? '#7a2400' : '#000000');
    if (f.kind === 'erchitu' && !down && !fallen) this.candles(board, this.charging === i ? 2.2 : 1);
    if (f.flash <= 0 && this.charging === i) for (let n = 0; n < 40; n++) {
      const t = (n * 0.137 + this.time * 1.1) % 1, a = n * 2.4 - this.time * 3;
      this.cube(f.home.x + Math.cos(a) * 17 * (1 - t), t * 58, f.home.z + Math.sin(a) * 8 * (1 - t) + 2, 1.9 * (1 - t), n % 3 ? '#ff7a2a' : '#ffd05a', 2.4);
    }
    if (down && !fallen) for (let n = 0; n < 5; n++) { const a = f.phase * 3.4 + n * 1.26; this.cube(f.home.x + Math.cos(a) * 9, CAST[f.kind].top + 3, f.home.z + Math.sin(a) * 5, 1.7, '#ffe98a', 1.8); }
  }

  /** Il nemico battuto svanisce. */
  foeFall(i: number): void { this.fighters[i].fade = 0.99; this.burst(i, 'gold', 26); }

  render(world: World, delta: number): void {
    const dt = Math.min(delta, 100) / 1000;
    this.time += dt;
    this.turnLight(dt);
    this.adapt(delta);
    this.count = 0;

    this.drawHero(world, dt);
    for (const [b, board] of this.bands) if (!world.bands.includes(b)) { this.drop(board); this.bands.delete(b); }
    for (const b of world.bands) {
      const kind = b.foes[0];
      let board = this.bands.get(b);
      if (!board) { this.bands.set(b, board = this.board(kind)); board.visible = !this.fight; }
      if (this.fight) continue;
      board.visible = this.place === world.place && world.seen.includes(b) && !this.actors.has(kind as Extra) && !(this.reel && (b.last || this.reel.to.distance < 225)); // nei primi piani i nemici si fanno da parte
      if (!board.visible) continue;
      this.pose(board, kind, b.aim, b.phase, Math.hypot(b.vx, b.vy) > 4);
      board.position.set(worldX(b.x), kind === 'fly' ? FLIGHT + Math.sin(b.phase * 5) * 1.6 : 0, worldZ(b.y));
      if (kind === 'erchitu') this.candles(board, 1);
      if (b.chasing) for (const y of [0, 2.4, 3.4, 4.4]) this.cube(board.position.x, board.position.y + CAST[kind].top + 3 + y, board.position.z, 1.2, '#ff3a26', 2.2);
    }
    this.drawActors(dt);
    for (const [x, y, z, s] of this.scenery.fires) this.flame(x, y, z, s * 3.2, 26);
    const twin = this.scenery.props.coperchio;
    if (twin) twin.rotation.x += (this.twin * -1.75 - twin.rotation.x) * (1 - Math.exp(-dt * 9));
    this.fighters.forEach((f, i) => this.drawFighter(f, i, dt));
    this.effects = this.effects.filter((e) => (e.time += dt) < e.span);
    for (const e of this.effects) this.drawEffect(e);

    const exit = world.place.exit;
    const here = this.place === world.place && !this.fight;
    if (world.open && exit && here) for (let i = 0; i < 34; i++) { // lucciole d'oro che indicano il varco
      const k = (i / 34 + this.time * 0.35) % 1, a = i * 2.4 + this.time * 0.8;
      this.cube(worldX(exit.x) + Math.cos(a) * 11, 1 + k * 26, worldZ(exit.y) + Math.sin(a) * 5, 1.5 * (1 - k), '#ffc94a', 2.4);
    }
    const { lid } = this.scenery, { chest } = this.place;
    if (lid) lid.rotation.x += ((world.opened && here ? -1.75 : 0) - lid.rotation.x) * (1 - Math.exp(-dt * 7));
    if (!world.opened && world.started && here) for (let i = 0; i < 9; i++) { // luccichio del forziere chiuso
      const k = (i / 9 + this.time * 0.4) % 1, a = i * 2.4;
      this.cube(worldX(chest.x) + Math.cos(a) * 8, 10 + k * 12, worldZ(chest.y) + Math.sin(a) * 4, 1.1 * Math.sin(k * Math.PI), '#ffd86a', 2.4);
    }
    this.sparks = this.sparks.filter((s) => (s.life -= dt) > 0);
    for (const s of this.sparks) {
      s.speed.y -= s.fall * dt;
      s.at.addScaledVector(s.speed, dt);
      if (s.at.y < 0.6) { s.at.y = 0.6; s.speed.multiplyScalar(0.4); s.speed.y *= -0.5; }
      this.cube(s.at.x, s.at.y, s.at.z, s.size * Math.min(1, s.life * 5), s.color);
    }
    this.cubes.count = this.count;
    this.cubes.instanceMatrix.needsUpdate = true;
    if (this.cubes.instanceColor) this.cubes.instanceColor.needsUpdate = true;
    const dust = this.scenery.motes.geometry.attributes.position;
    for (let i = 0; i < dust.count; i++) dust.setXY(i, dust.getX(i) + Math.sin(this.time * 0.5 + i) * 0.04, 4 + (dust.getY(i) - 4 + dt * 2.2) % 58);
    dust.needsUpdate = true;

    for (let n = 0; n < 2 && this.toBake.length; n++) this.frame(...this.toBake.shift()!); // le pose si preparano poche per volta
    this.open = world.open || this.place !== world.place ? Math.min(1, this.open + dt * 1.6) : 0;
    this.scenery.animate(this.time, this.open);
    this.moveCamera(world.player, dt);
    this.draw();
  }

  private moveCamera(player: Point, dt: number): void {
    const shot = this.reel;
    if (shot) { // nelle scene la telecamera ha un inizio e una fine precisi
      shot.at += dt * 1000;
      const k = THREE.MathUtils.smoothstep(shot.ms ? shot.at / shot.ms : 1, 0, 1), { from, to } = shot;
      this.look.lerpVectors(from.look, to.look, k);
      this.view.pitch = from.pitch + (to.pitch - from.pitch) * k;
      this.view.distance = from.distance + (to.distance - from.distance) * k;
    } else {
      const goal = this.goal(player), ease = 1 - Math.exp(-dt * 4); // la telecamera segue con dolcezza
      this.look.lerp(goal.look, ease);
      this.view.pitch += (goal.pitch - this.view.pitch) * ease;
      this.view.distance += (goal.distance - this.view.distance) * ease;
    }
    const { pitch, distance } = this.view;
    this.shakeTime = Math.max(0, this.shakeTime - dt * 1000);
    const wobble = () => (this.shakeTime > 0 ? (Math.random() - 0.5) * this.shakeSize * 2 : 0);
    this.camera.position.set(this.look.x + wobble(), this.look.y + Math.sin(pitch) * distance + wobble(), this.look.z + Math.cos(pitch) * distance);
    this.camera.lookAt(this.look);
    this.camera.updateMatrixWorld();
    const ahead = new THREE.Vector3().subVectors(this.look, this.camera.position).normalize();
    this.blur.uniforms.focus.value = (shot ? this.look : this.heroAt).clone().setY(10).sub(this.camera.position).dot(ahead);
    this.blur.uniforms.sharp.value = this.fight || (shot && distance < 260) ? 34 : 84;
    this.blur.uniforms.falloff.value = this.fight ? 130 : 170;
  }

  private draw(): void {
    const { renderer, blur, quad } = this;
    renderer.setRenderTarget(this.target);
    renderer.render(this.scene, this.camera);
    const { tColor, dir, radius } = blur.uniforms;
    tColor.value = this.target.texture; dir.value.set(1 / this.camera.aspect, 0); radius.value = 0.013;
    renderer.setRenderTarget(this.blurA);
    quad.render(renderer);
    tColor.value = this.blurA.texture; dir.value.set(0, 1);
    renderer.setRenderTarget(this.blurB);
    quad.render(renderer);
    renderer.setRenderTarget(null);
    this.composer.render();
  }
}
