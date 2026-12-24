import * as THREE from 'three';

export interface FrameSize { width: number; height: number }

const OVERSAMPLE = 3;
/** Quanto deve essere staccato un pezzo da ciò che copre, in unità del modello, perché l'inchiostro lo segni. */
const STEP = 1.05, SPAN = 600;
/** Attorno a ogni pixel, dove guardare se qualcosa gli fa ombra. */
const RING = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => { const a = i * 2.4, r = 2 + (i % 4) * 1.5; return [Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r)]; });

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
      [r, g, b].forEach((c, i) => { rgb[at * 3 + i] = Math.min(1, c / used / 255) ** (1 / 2.2); });
    }
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext('2d')!, image = ctx.createImageData(width, height);
    const look = (x: number, y: number) => (x < 0 || y < 0 || x >= width || y >= height ? Infinity : far[y * width + x]);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const at = y * width + x, d = far[at];
      if (d === Infinity) { // contorno: una versione molto scura del colore vicino
        const by = [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].find(([i, j]) => look(i, j) < Infinity);
        if (!by) continue;
        const o = (by[1] * width + by[0]) * 3;
        image.data.set([rgb[o] * 40 + 12, rgb[o + 1] * 34 + 8, rgb[o + 2] * 40 + 12, 255], at * 4);
        continue;
      }
      let shut = 0;
      for (const [i, j] of RING) { const over = d - look(x + i, y + j); if (over > 0.8) shut += over > 14 ? 0.5 : Math.min(1, (over - 0.8) / 3.4); }
      let r = rgb[at * 3], g = rgb[at * 3 + 1], b = rgb[at * 3 + 2];
      const light = r * 0.3 + g * 0.55 + b * 0.15, curve = Math.max(0, (light * light * (3 - 2 * light)) * 0.55 + light * 0.45) * (1 - shut / RING.length * 0.62);
      const level = Math.max(0.045, Math.round(curve * 17) / 17), scale = Math.min(2.2, level / Math.max(light, 0.02)), dusk = (1 - level) ** 2;
      // più colore, ombre verso il viola, luci verso il giallo
      const rich = (c: number) => Math.max(0, light + (c - light) * (1.16 - Math.max(0, 0.16 - light) * 5)) * scale;
      r = rich(r) * (1 + level * 0.03) + dusk * 0.012; g = rich(g) * (1 - dusk * 0.06); b = rich(b) * (1 - level * 0.04) + dusk * 0.03;
      // inchiostro dove un pezzo passa davanti a un altro, ma non sulle superfici che scappano via
      const cut = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => { const jump = d - look(x + i, y + j), back = look(x - i, y - j); return jump > STEP && jump < 400 && jump > 2.5 * Math.abs((back === Infinity ? d : back) - d); });
      if (cut) { r = r * 0.36 + 0.02; g = g * 0.3 + 0.01; b = b * 0.36 + 0.03; }
      image.data.set([Math.min(255, r * 255), Math.min(255, g * 255), Math.min(255, b * 255), 255], at * 4);
    }
    ctx.putImageData(image, 0, 0);
    return canvas;
  }
}
