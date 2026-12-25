import * as THREE from 'three';

export interface FrameSize { width: number; height: number }

const OVERSAMPLE = 3;
/** Quanto deve essere staccato un pezzo da ciò che copre, in unità del modello, perché l'inchiostro lo segni. */
const STEP = 1.05, SPAN = 600;
/** Attorno a ogni pixel, dove guardare se qualcosa gli fa ombra. */
const RING = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => { const a = i * 2.4, r = 2 + (i % 4) * 1.5; return [Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r)]; });

const GAMMA = Float32Array.from({ length: 256 }, (_, i) => (i / 255) ** (1 / 2.2));
/** Il vicino passa davanti, e non perché la superficie sta scappando via. */
const behind = (d: number, near: number, back: number) => { const jump = d - near; return jump > STEP && jump < 400 && jump > 2.5 * Math.abs((back === Infinity ? d : back) - d); };

/** Scrive la distanza dalla macchina fotografica in due byte. */
const distance = new THREE.ShaderMaterial({
  side: THREE.DoubleSide,
  vertexShader: 'varying float far; void main() { vec4 p = modelViewMatrix * vec4(position, 1.); far = -p.z; gl_Position = projectionMatrix * p; }',
  fragmentShader: `varying float far; void main() { float d = clamp(far / ${SPAN.toFixed(1)}, 0., 1.) * 255.; gl_FragColor = vec4(floor(d) / 255., fract(d), 0., 1.); }`,
});

/**
 * Fotografa le statuine e le dipinge a pixel come il disegno di Atzara: ombre fredde e luci calde a
 * gradini, buio nelle pieghe, inchiostro attorno alla figura e tra un pezzo e l'altro.
 */
export class Baker {
  private scene = new THREE.Scene();
  private camera = new THREE.OrthographicCamera();

  constructor(private readonly renderer: THREE.WebGLRenderer) {
    this.scene.add(new THREE.HemisphereLight('#dfe2ff', '#4a3a3c', 1.15));
    const key = new THREE.DirectionalLight('#fff0d4', 3), rim = new THREE.DirectionalLight('#ffb978', 1.3), fill = new THREE.DirectionalLight('#8fa6ff', 0.3);
    key.position.set(-5, 6, 7); rim.position.set(6, 5, -5); fill.position.set(6, 1, 5);
    this.scene.add(key, rim, fill);
  }

  /** detail: pixel per unità. Il punto a terra della figura cade a "foot" pixel dal fondo. */
  shoot(figure: THREE.Object3D, yaw: number, size: FrameSize, foot: number, detail = 1): HTMLCanvasElement {
    const { renderer, camera, scene } = this, k = OVERSAMPLE, W = size.width * k, H = size.height * k, tilt = 0.3;
    const target = new THREE.WebGLRenderTarget(W, H, { samples: 0, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    camera.left = -size.width / 2 / detail; camera.right = -camera.left;
    camera.bottom = -foot / detail; camera.top = (size.height - foot) / detail;
    camera.near = 1; camera.far = SPAN;
    camera.position.set(0, Math.sin(tilt) * 300, Math.cos(tilt) * 300);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    figure.rotation.y = yaw;
    scene.add(figure);
    const tone = renderer.toneMapping, clear = renderer.getClearAlpha();
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setClearAlpha(0);
    renderer.setRenderTarget(target);
    const shot = (material: THREE.Material | null) => {
      const raw = new Uint8Array(W * H * 4);
      scene.overrideMaterial = material;
      renderer.clear();
      renderer.render(scene, camera);
      renderer.readRenderTargetPixels(target, 0, 0, W, H, raw);
      return raw;
    };
    const raw = shot(null), deep = shot(distance);
    scene.overrideMaterial = null;
    renderer.setRenderTarget(null);
    renderer.setClearAlpha(clear);
    renderer.toneMapping = tone;
    scene.remove(figure);
    target.dispose();
    return this.paint(raw, deep, size);
  }

  private paint(raw: Uint8Array, deep: Uint8Array, { width, height }: FrameSize): HTMLCanvasElement {
    const k = OVERSAMPLE, far = new Float32Array(width * height).fill(Infinity), rgb = new Float32Array(width * height * 3), near = new Float32Array(k * k);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      let n = 0, first = Infinity;
      const at = y * width + x, spot = (i: number, j: number) => (((height - 1 - y) * k + j) * width * k + x * k + i) * 4;
      for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) {
        const o = spot(i, j), d = near[j * k + i] = raw[o + 3] < 128 ? Infinity : (deep[o] + deep[o + 1] / 255) / 255 * SPAN;
        if (d < Infinity) { n++; first = Math.min(first, d); }
      }
      if (n * 2 < k * k) continue;
      // un pixel appartiene a un pezzo solo, quello davanti se ne copre abbastanza: i bordi restano netti
      let r = 0, g = 0, b = 0, front = 0, sum = 0;
      for (const d of near) if (d < first + STEP) front++;
      const ahead = front * 3 >= n;
      let used = 0;
      for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) {
        const d = near[j * k + i], o = spot(i, j);
        if (d === Infinity || (d < first + STEP) !== ahead) continue;
        r += raw[o]; g += raw[o + 1]; b += raw[o + 2]; sum += d; used++;
      }
      far[at] = sum / used;
      rgb[at * 3] = GAMMA[Math.round(r / used)]; rgb[at * 3 + 1] = GAMMA[Math.round(g / used)]; rgb[at * 3 + 2] = GAMMA[Math.round(b / used)];
    }
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext('2d')!, image = ctx.createImageData(width, height), data = image.data;
    const look = (x: number, y: number) => (x < 0 || y < 0 || x >= width || y >= height ? Infinity : far[y * width + x]);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const at = y * width + x, d = far[at];
      if (d === Infinity) { // contorno: una versione molto scura del colore vicino
        const by = look(x - 1, y) < Infinity ? at - 1 : look(x + 1, y) < Infinity ? at + 1 : look(x, y - 1) < Infinity ? at - width : look(x, y + 1) < Infinity ? at + width : -1;
        if (by < 0) continue;
        data[at * 4] = rgb[by * 3] * 40 + 12; data[at * 4 + 1] = rgb[by * 3 + 1] * 34 + 8; data[at * 4 + 2] = rgb[by * 3 + 2] * 40 + 12; data[at * 4 + 3] = 255;
        continue;
      }
      let shut = 0;
      for (let n = 0; n < RING.length; n++) { const over = d - look(x + RING[n][0], y + RING[n][1]); if (over > 0.8) shut += over > 14 ? 0.5 : Math.min(1, (over - 0.8) / 3.4); }
      let r = rgb[at * 3], g = rgb[at * 3 + 1], b = rgb[at * 3 + 2];
      const light = r * 0.3 + g * 0.55 + b * 0.15, curve = Math.max(0, (light * light * (3 - 2 * light)) * 0.42 + light * 0.6) * (1 - shut / RING.length * 0.62);
      const level = Math.max(0.045, Math.round(curve * 17) / 17), scale = Math.min(2.2, level / Math.max(light, 0.02)), dusk = (1 - level) ** 2;
      // più colore, ombre verso il viola, luci verso il giallo
      const rich = (c: number) => Math.max(0, light + (c - light) * (1.16 - Math.max(0, 0.16 - light) * 5)) * scale;
      r = rich(r) * (1 + level * 0.03) + dusk * 0.012; g = rich(g) * (1 - dusk * 0.06); b = rich(b) * (1 - level * 0.04) + dusk * 0.03;
      // inchiostro dove un pezzo passa davanti a un altro, ma non sulle superfici che scappano via
      const west = look(x - 1, y), east = look(x + 1, y), north = look(x, y - 1), south = look(x, y + 1);
      if (behind(d, east, west) || behind(d, west, east) || behind(d, south, north) || behind(d, north, south)) { r = r * 0.36 + 0.02; g = g * 0.3 + 0.01; b = b * 0.36 + 0.03; }
      data[at * 4] = r * 255; data[at * 4 + 1] = g * 255; data[at * 4 + 2] = b * 255; data[at * 4 + 3] = 255;
    }
    ctx.putImageData(image, 0, 0);
    return canvas;
  }
}

const INK = [22, 14, 26];
/** Lo stile di Atzara: dimezza il disegno senza impastare i colori, ne tiene pochi e ripassa il contorno. */
export function chunky(from: HTMLCanvasElement): HTMLCanvasElement {
  const { width: W, height: H } = from, w = W >> 1, h = H >> 1, a = from.getContext('2d')!.getImageData(0, 0, W, H).data;
  const out = document.createElement('canvas');
  out.width = w; out.height = h;
  const g = out.getContext('2d')!, image = g.createImageData(w, h), d = image.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const four = [0, 4, W * 4, W * 4 + 4].map((o) => (y * 2 * W + x * 2) * 4 + o).filter((o) => a[o + 3] > 0), n = four.length;
    if (n < 2) continue;
    let r = 0, gr = 0, b = 0, best = four[0], least = Infinity;
    for (const o of four) { r += a[o] / n; gr += a[o + 1] / n; b += a[o + 2] / n; }
    for (const o of four) { const far = (a[o] - r) ** 2 + (a[o + 1] - gr) ** 2 + (a[o + 2] - b) ** 2; if (far < least) { least = far; best = o; } }
    // un pixel vero dei quattro, appena ammorbidito dagli altri
    d.set(nearest(a[best] * 0.6 + r * 0.4, a[best + 1] * 0.6 + gr * 0.4, a[best + 2] * 0.6 + b * 0.4), (y * w + x) * 4);
  }
  const full = Uint8Array.from({ length: w * h }, (_, i) => (d[i * 4 + 3] ? 1 : 0));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (!full[i] && ((x && full[i - 1]) || (x < w - 1 && full[i + 1]) || (y && full[i - w]) || (y < h - 1 && full[i + w]))) d.set([...INK, 255], i * 4);
  }
  g.putImageData(image, 0, 0);
  return out;
}

/** La tavolozza comune a tutte le figure: colori presi da Atzara e dagli altri personaggi. */
const PALETTE = '110b141b0f14140f1e23171a201b272f1a193213264111192118372c222743261e243037362b2c33263c6118204c1d31332250583424453838273758344b436b292e811d2442315871412664433256464253603a8b342ea2252850445b374c704e31778850277f50366b5546655555c22b28456c665e5071b145303a6985955f35727942613a957a6455505c926e6372ad6d2ae6382ca76e3f977053755691887463677a7f50a17c7343b8507fa1e15c35c47f2f8ca047807084b58240ba7a51c8625c9c836994817f8663ac748c97d78f327f9d7c8f7f95cd8e4db98f69f67a4aaa927f719fae50a1d0977eb2e29e479f8f9cf8a830de996792aaa3c3a17ba572d0b8a191f4ae55b09eaa84bac2d9b082c9b09afcc454b39ccaa7c0b7c0aeb5eebf87c58ae9dbc0a28ad0e7fed76fcfbebfaed8d1ebcfaffad999dfcecbe1b4eafae0b9caf2e8f0ddd7fef1c8fbf4e6'.match(/.{6}/g)!.map((c) => [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16)).concat(255));
const known = new Map<number, number[]>();
function nearest(r: number, g: number, b: number): number[] {
  const key = (r >> 2) << 12 | (g >> 2) << 6 | (b >> 2);
  let best = known.get(key);
  if (!best) {
    let least = Infinity;
    for (const c of PALETTE) { const m = (r + c[0]) / 2, far = (2 + m / 256) * (r - c[0]) ** 2 + 4 * (g - c[1]) ** 2 + (3 - m / 256) * (b - c[2]) ** 2; if (far < least) { least = far; best = c; } }
    known.set(key, best!);
  }
  return best!;
}
