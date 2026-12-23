import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { TexturePass } from 'three/examples/jsm/postprocessing/TexturePass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import type { Point } from './combat';
import { Baker } from './bake';
import { atzara, devil, fly, POSES, WALK } from './figures';
import { billboard, buildScenery, pixelTexture, worldX, worldZ, type Scenery } from './scenery';
import type { Enemy, Sim, Spark } from './sim';
import { DEVIL, ROOM, WHIP } from './tuning';

/** Inquadratura frontale dall'alto, come in Octopath Traveler. */
const CAMERA = { pitch: 0.6, distance: 372, follow: 0.45 };

const SPARKS: Record<Spark, string> = { gold: '#ffc94a', blood: '#ff3a26', bone: '#ece0c4', stone: '#a49b85' };
const FLIGHT = 9;
/** Lo scettro: quanto sporge davanti ad Atzara e a che altezza, quando attacca. */
const SCEPTRE = { reach: 14, height: 23 };

/** Formati delle figure: pixel per unità del modello e misura di un pixel nel mondo. */
const CAST = {
  atzara: { size: { width: 116, height: 156 }, foot: 14, sink: 8, detail: 1.25, pixel: 0.3 },
  devil: { size: { width: 70, height: 104 }, foot: 11, sink: 6, detail: 1.25, pixel: 0.3 },
  fly: { size: { width: 70, height: 62 }, foot: 10, sink: 6, detail: 1.25, pixel: 0.3 },
};
type Role = keyof typeof CAST;
const DIRECTIONS = 8;

const quadVertex = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
/** Sfoca ciò che è lontano dal piano a fuoco. Due passate, orizzontale e verticale. */
const blurFragment = `
  uniform sampler2D tColor; uniform sampler2D tDepth; uniform vec2 dir; uniform float near, far, focus, sharp, falloff, radius;
  varying vec2 vUv;
  float amount(vec2 uv) {
    float z = texture2D(tDepth, uv).x * 2.0 - 1.0;
    float d = 2.0 * near * far / (far + near - z * (far - near));
    return clamp((abs(d - focus) - sharp) / falloff, 0.0, 1.0);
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
interface Bit { at: THREE.Vector3; speed: THREE.Vector3; life: number; color: THREE.Color; size: number }

/** Disegna la simulazione: figure in pixel dentro un piccolo mondo 3D. */
export class Stage {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(28, 16 / 9, 60, 1100);
  private scenery: Scenery;
  private baker: Baker;
  private models = new Map<string, THREE.Group>();
  private frames = new Map<string, THREE.Texture>();
  private toBake: [Role, string, number][] = [];
  private player: Board;
  private foes = new Map<Enemy, Board>();
  private thread: THREE.InstancedMesh;
  private bits: THREE.InstancedMesh;
  private marks: THREE.InstancedMesh;
  private sparks: Bit[] = [];
  private counts = { thread: 0, bits: 0, marks: 0 };
  private dummy = new THREE.Object3D();
  private color = new THREE.Color();
  private target: THREE.WebGLRenderTarget;
  private blurA: THREE.WebGLRenderTarget;
  private blurB: THREE.WebGLRenderTarget;
  private blur: THREE.ShaderMaterial;
  private quad: FullScreenQuad;
  private composer: EffectComposer;
  private look = new THREE.Vector3();
  private shakeTime = 0;
  private shakeSize = 0;
  private time = 0;
  private quality = 1;
  private slow = 0;

  constructor(private readonly box: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    box.append(this.renderer.domElement);
    this.baker = new Baker(this.renderer);
    for (let d = 0; d < DIRECTIONS; d++) {
      for (const pose of Object.keys(POSES)) this.toBake.push(['atzara', pose, d]);
      for (const step of ['0', '1', '2', '3', '4']) this.toBake.push(['devil', step, d]);
      for (const wing of ['0', '1']) this.toBake.push(['fly', wing, d]);
    }

    this.scene.background = new THREE.Color('#d9a877');
    this.scene.fog = new THREE.Fog('#d3a27a', 430, 900);
    this.scene.add(new THREE.HemisphereLight('#b6c4f2', '#6f6350', 1.7));
    const sun = new THREE.DirectionalLight('#ffdcae', 3.9); // il sole basso del tramonto
    sun.position.set(-190, 190, 150);
    sun.target.position.set(0, 0, -40);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.6;
    Object.assign(sun.shadow.camera, { left: -270, right: 270, top: 210, bottom: -210, near: 20, far: 700 });
    this.scene.add(sun, sun.target);

    this.scenery = buildScenery();
    this.scene.add(this.scenery.group);
    this.player = this.board('atzara', 'idle');
    this.player.visible = false;
    this.scene.add(this.player);

    const cube = new THREE.BoxGeometry(1, 1, 1);
    const pool = (count: number, material: THREE.Material) => {
      const m = new THREE.InstancedMesh(cube, material, count);
      m.setColorAt(0, this.color); // crea il buffer dei colori prima della prima compilazione
      m.frustumCulled = false;
      m.count = 0;
      this.scene.add(m);
      return m;
    };
    this.thread = pool(420, new THREE.MeshBasicMaterial({ toneMapped: false }));
    this.bits = pool(260, new THREE.MeshBasicMaterial({ toneMapped: false }));
    this.marks = pool(80, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.85, depthWrite: false }));

    const half = { type: THREE.HalfFloatType };
    this.target = new THREE.WebGLRenderTarget(1, 1, { ...half, samples: 4, depthTexture: new THREE.DepthTexture(1, 1) });
    this.blurA = new THREE.WebGLRenderTarget(1, 1, half);
    this.blurB = new THREE.WebGLRenderTarget(1, 1, half);
    this.blur = new THREE.ShaderMaterial({
      vertexShader: quadVertex, fragmentShader: blurFragment, depthTest: false, depthWrite: false, toneMapped: false,
      uniforms: { tColor: { value: null }, tDepth: { value: this.target.depthTexture }, dir: { value: new THREE.Vector2() }, near: { value: this.camera.near }, far: { value: this.camera.far }, focus: { value: 370 }, sharp: { value: 66 }, falloff: { value: 85 }, radius: { value: 0.014 } },
    });
    this.quad = new FullScreenQuad(this.blur);
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new TexturePass(this.blurB.texture));
    this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(640, 360), 0.24, 0.5, 1));
    this.composer.addPass(new OutputPass());
    this.composer.addPass(new ShaderPass(Grade));

    new ResizeObserver(() => this.resize()).observe(box);
    this.resize();
  }

  // ---- figure: modellate in 3D, poi fotografate in pixel ----

  private model(role: Role, pose: string): THREE.Group {
    const key = `${role}-${pose}`;
    let m = this.models.get(key);
    if (!m) {
      m = role === 'atzara' ? atzara(POSES[pose]) : role === 'devil' ? devil(Number(pose)) : fly(pose === '0');
      this.models.set(key, m);
    }
    return m;
  }

  /** Direzione 0 di fronte, poi in senso antiorario. Di fronte si gira appena, per dare volume. */
  private frame(role: Role, pose: string, direction: number): THREE.Texture {
    const key = `${role}-${pose}-${direction}`;
    let t = this.frames.get(key);
    if (!t) {
      const { size, foot, detail } = CAST[role];
      t = pixelTexture(this.baker.shoot(this.model(role, pose), direction ? direction / DIRECTIONS * Math.PI * 2 : -0.35, size, foot, detail));
      this.frames.set(key, t);
    }
    return t;
  }

  private board(role: Role, pose: string): Board {
    const { size, pixel, sink } = CAST[role];
    const board = billboard(this.frame(role, pose, 0), size.width, size.height, pixel, sink);
    board.material.color.setScalar(1.2); // le ombre sono già dipinte: compensa la seconda illuminazione
    return board;
  }

  portrait(): HTMLCanvasElement {
    return this.baker.shoot(this.model('atzara', 'idle'), -0.35, { width: 190, height: 236 }, 14, 2);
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

  burst(at: Point, spark: Spark, count: number): void {
    for (let i = 0; i < count && this.sparks.length < 240; i++) {
      const a = Math.random() * Math.PI * 2, v = 20 + Math.random() * 55;
      this.sparks.push({
        at: new THREE.Vector3(worldX(at.x), 10, worldZ(at.y)), speed: new THREE.Vector3(Math.cos(a) * v, 20 + Math.random() * 60, Math.sin(a) * v),
        life: 0.35 + Math.random() * 0.35, color: new THREE.Color(SPARKS[spark]).multiplyScalar(spark === 'gold' ? 2.6 : 1.2), size: 1 + Math.random() * 0.8,
      });
    }
  }

  // ---- cubetti: filo, scintille, segni a terra ----

  private cube(pool: 'thread' | 'bits' | 'marks', x: number, y: number, z: number, size: number, color: THREE.ColorRepresentation, boost = 1, flat = false): void {
    const mesh = this[pool], i = this.counts[pool];
    if (i >= mesh.instanceMatrix.count) return;
    this.counts[pool]++;
    this.dummy.position.set(x, y, z);
    this.dummy.scale.set(size, flat ? 0.15 : size, size);
    this.dummy.rotation.set(0, 0, 0);
    this.dummy.updateMatrix();
    mesh.setMatrixAt(i, this.dummy.matrix);
    mesh.setColorAt(i, this.color.set(color).multiplyScalar(boost));
  }

  private rope(a: THREE.Vector3, b: THREE.Vector3, bend: number): void {
    const n = Math.max(4, Math.min(120, Math.round(a.distanceTo(b) / 0.9)));
    for (let i = 0; i <= n; i++) {
      const k = i / n;
      this.cube('thread', a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k + Math.sin(k * Math.PI) * bend, a.z + (b.z - a.z) * k, 1, i % 5 ? '#ffb52e' : '#ffe9a0', 2.4);
    }
  }

  private spot(p: Point, y: number): THREE.Vector3 { return new THREE.Vector3(worldX(p.x), y, worldZ(p.y)); }

  // ---- fotogramma ----

  private place(board: Board, role: Role, pose: string, angle: number, p: Point, lift: number, flash: boolean): void {
    const turn = Math.atan2(Math.cos(angle), Math.sin(angle)) / (Math.PI * 2) * DIRECTIONS;
    board.position.set(worldX(p.x), lift, worldZ(p.y));
    board.rotation.z = 0;
    board.material.map = this.frame(role, pose, (Math.round(turn) + DIRECTIONS) % DIRECTIONS);
    board.material.emissive.set(flash ? '#ffffff' : '#000000');
  }

  private playerPose(sim: Sim): string {
    if (sim.dash.time > 0) return 'dash';
    if (sim.whip.time > 0) { const k = 1 - sim.whip.time / WHIP.duration; return k < 0.2 ? 'whip0' : k < 0.65 ? 'whip1' : 'whip2'; }
    if (sim.thread) return 'whip1';
    return sim.walk > 0 ? `walk${Math.floor(sim.walk / 80) % WALK}` : 'idle';
  }

  private drawPlayer(sim: Sim): void {
    const p = sim.player, facing = sim.whip.time > 0 ? sim.whip.dir : sim.facing;
    const lift = sim.thread?.state === 'pull' ? 6 : 0;
    this.place(this.player, 'atzara', this.playerPose(sim), facing, p, lift, false);
    this.player.visible = sim.started && !(sim.running && sim.safe > 0 && sim.dash.time <= 0 && Math.floor(sim.safe / 70) % 2);
    if (sim.dash.time > 0) for (let i = 0; i < 5; i++) this.cube('bits', worldX(p.x) - sim.dash.x * (6 + i * 4), 5 + Math.random() * 18, worldZ(p.y) - sim.dash.y * (6 + i * 4), 1.4, i % 2 ? '#ff4a30' : '#f8f6f0', 1.1);

    const h = this.spot({ x: p.x + Math.cos(facing) * SCEPTRE.reach, y: p.y + Math.sin(facing) * SCEPTRE.reach }, SCEPTRE.height + lift);
    if (sim.whip.time > 0) {
      const k = 1 - sim.whip.time / WHIP.duration, head = sim.whip.dir + sim.whip.side * WHIP.halfAngle * (k * 2 - 1);
      const reach = (a: number, r: number) => this.spot({ x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r }, 10);
      this.rope(h, reach(head, WHIP.radius), 4);
      for (let i = 0; i < 22; i++) {
        const a = head - sim.whip.side * i * 0.05;
        if (Math.abs(a - sim.whip.dir) > WHIP.halfAngle) continue;
        const at = reach(a, WHIP.radius - i * 0.3);
        this.cube('thread', at.x, at.y, at.z, 2 - i * 0.07, i < 7 ? '#fff2c0' : '#ffb52e', 2.6);
      }
    }
    if (sim.thread) {
      const tip = this.spot(sim.thread.tip, 11);
      this.rope(h, tip, sim.thread.state === 'pull' ? 0 : sim.thread.state === 'back' ? -5 : -2);
      this.cube('thread', tip.x, tip.y, tip.z, 2.6, '#fff2c0', 3);
    }
  }

  private drawEnemy(e: Enemy, board: Board, sim: Sim): void {
    const flying = e.kind === 'fly', loose = e.bound <= 0;
    const lift = flying && loose ? FLIGHT + Math.sin(e.phase * 5) * 1.6 : 0;
    const moving = Math.hypot(e.vx, e.vy) > 5;
    if (flying) this.place(board, 'fly', loose && Math.floor(e.phase * 18) % 2 ? '0' : '1', Math.atan2(sim.player.y - e.y, sim.player.x - e.x), e, lift, e.flash > 0);
    else this.place(board, 'devil', moving ? String(1 + Math.floor(e.phase * (e.state === 'attack' ? 14 : 7)) % 4) : '0', e.aim, e, lift, e.flash > 0);
    board.visible = e.state !== 'spawn' || Math.floor(e.phase * 12) % 2 === 0;
    if (e.state === 'spawn') return;
    const x = worldX(e.x), z = worldZ(e.y), top = lift + (flying ? 15 : 24);
    if (!loose) {
      const w = flying ? 5 : 7.5, tone = e.bound < 500 && Math.floor(e.bound / 70) % 2 === 0 ? '#ffffff' : '#ffb52e';
      for (let row = -1; row <= 1; row++) for (let i = -w; i <= w; i += 0.9) this.cube('thread', x + i, (flying ? 6 : 9) + row * (flying ? 2 : 3.6) + i * 0.14, z + 2, 0.8, tone, 1.3);
    }
    if (flying && e.state === 'windup' && loose) for (const y of [0, 2.4, 3.4, 4.4]) this.cube('bits', x, top + y, z + 2, 1.2, '#ff3a26', 2.2);
    if (flying) return;
    if (e.state === 'rest' && loose) for (let i = 0; i < 3; i++) { const a = e.phase * 6 + i * 2.1; this.cube('bits', x + Math.cos(a) * 7, top, z + Math.sin(a) * 7, 1.5, '#ffe98a', 1.8); }
    const aiming = e.state === 'windup' && loose, down = !loose || e.state === 'rest', back = aiming ? 5 : 0;
    for (let i = 0; i <= 24; i++) {
      const last = i > 22, tone = last ? (aiming ? '#ff3a26' : '#ffffff') : '#d8c9a4', boost = last && aiming ? 2.6 : 1;
      if (down) this.cube('bits', x + 6 + i * 0.3, 11 - i * 0.45, z + 2, 0.9, tone);
      else this.cube('bits', x + Math.cos(e.aim) * (i - 6 - back), 8, z + Math.sin(e.aim) * (i - 6 - back) + 2, last ? 1.7 : 0.9, tone, boost);
    }
    if (aiming) for (let d = 14; d < DEVIL.aimRange; d += 6) {
      const px = e.x + Math.cos(e.aim) * d, py = e.y + Math.sin(e.aim) * d;
      if (px < 0 || py < 0 || px > ROOM.width || py > ROOM.depth) break;
      this.cube('marks', worldX(px), 0.5, worldZ(py), 3, e.timer < 200 ? '#ff2a14' : '#e2603c', e.timer < 200 ? 2 : 1, true);
    }
  }

  render(sim: Sim, delta: number): void {
    const dt = Math.min(delta, 100) / 1000;
    this.time += dt;
    this.adapt(delta);
    this.counts.thread = this.counts.bits = this.counts.marks = 0;

    this.drawPlayer(sim);
    if (!sim.running && sim.hearts === 0) this.player.rotation.z = -0.35;
    for (const [e, board] of this.foes) if (!sim.enemies.includes(e)) { this.scene.remove(board); board.geometry.dispose(); board.material.dispose(); this.foes.delete(e); }
    for (const e of sim.enemies) {
      let board = this.foes.get(e);
      if (!board) {
        board = this.board(e.kind, '0');
        this.foes.set(e, board);
        this.scene.add(board);
      }
      this.drawEnemy(e, board, sim);
    }

    this.sparks = this.sparks.filter((s) => (s.life -= dt) > 0);
    for (const s of this.sparks) {
      s.speed.y -= 190 * dt;
      s.at.addScaledVector(s.speed, dt);
      if (s.at.y < 0.6) { s.at.y = 0.6; s.speed.multiplyScalar(0.4); s.speed.y *= -0.5; }
      this.cube('bits', s.at.x, s.at.y, s.at.z, s.size * Math.min(1, s.life * 5), s.color);
    }
    for (const pool of ['thread', 'bits', 'marks'] as const) {
      const m = this[pool];
      m.count = this.counts[pool];
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
    const dust = this.scenery.motes.geometry.attributes.position;
    for (let i = 0; i < dust.count; i++) dust.setXY(i, dust.getX(i) + Math.sin(this.time * 0.5 + i) * 0.04, 4 + (dust.getY(i) - 4 + dt * 2.2) % 58);
    dust.needsUpdate = true;

    for (let n = 0; n < 2 && this.toBake.length; n++) this.frame(...this.toBake.shift()!); // le pose si preparano poche per volta
    this.moveCamera(sim, dt);
    this.draw();
  }

  private moveCamera(sim: Sim, dt: number): void {
    const { pitch, distance, follow } = CAMERA;
    const goal = new THREE.Vector3(worldX(sim.player.x) * follow, 12, worldZ(sim.player.y) * follow * 0.8 - 4);
    this.look.lerp(goal, 1 - Math.exp(-dt * 4)); // la telecamera segue con dolcezza
    this.shakeTime = Math.max(0, this.shakeTime - dt * 1000);
    const wobble = () => (this.shakeTime > 0 ? (Math.random() - 0.5) * this.shakeSize * 2 : 0);
    this.camera.position.set(this.look.x + wobble(), this.look.y + Math.sin(pitch) * distance + wobble(), this.look.z + Math.cos(pitch) * distance);
    this.camera.lookAt(this.look);
    const ahead = new THREE.Vector3().subVectors(this.look, this.camera.position).normalize();
    this.blur.uniforms.focus.value = this.spot(sim.player, 10).sub(this.camera.position).dot(ahead);
  }

  private draw(): void {
    const { renderer, blur, quad } = this;
    renderer.setRenderTarget(this.target);
    renderer.render(this.scene, this.camera);
    const { tColor, dir, radius } = blur.uniforms;
    tColor.value = this.target.texture; dir.value.set(1 / this.camera.aspect, 0); radius.value = 0.014;
    renderer.setRenderTarget(this.blurA);
    quad.render(renderer);
    tColor.value = this.blurA.texture; dir.value.set(0, 1);
    renderer.setRenderTarget(this.blurB);
    quad.render(renderer);
    renderer.setRenderTarget(null);
    this.composer.render();
  }
}
