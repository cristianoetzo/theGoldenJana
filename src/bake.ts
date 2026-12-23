import * as THREE from 'three';

export interface FrameSize { width: number; height: number }

const OVERSAMPLE = 3;

/** Fotografa le statuine e le riduce a pixel art: colori a gradini, bordo netto, contorno scuro. */
export class Baker {
  private scene = new THREE.Scene();
  private camera = new THREE.OrthographicCamera();

  constructor(private readonly renderer: THREE.WebGLRenderer) {
    this.scene.add(new THREE.HemisphereLight('#dfe6ff', '#5a4636', 1.35));
    const key = new THREE.DirectionalLight('#fff0d4', 2.7), rim = new THREE.DirectionalLight('#ffb978', 1.1), fill = new THREE.DirectionalLight('#8fa6ff', 0.35);
    key.position.set(-4, 5.5, 8); rim.position.set(6, 5, -5); fill.position.set(6, 1, 5);
    this.scene.add(key, rim, fill);
  }

  /** detail: pixel per unità. Il punto a terra della figura cade a "foot" pixel dal fondo. */
  shoot(figure: THREE.Object3D, yaw: number, size: FrameSize, foot: number, detail = 1): HTMLCanvasElement {
    const { renderer, camera } = this, k = OVERSAMPLE, W = size.width * k, H = size.height * k, tilt = 0.3;
    const target = new THREE.WebGLRenderTarget(W, H, { samples: 0 });
    camera.left = -size.width / 2 / detail; camera.right = -camera.left;
    camera.bottom = -foot / detail; camera.top = (size.height - foot) / detail;
    camera.near = 1; camera.far = 600;
    camera.position.set(0, Math.sin(tilt) * 300, Math.cos(tilt) * 300);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    figure.rotation.y = yaw;
    this.scene.add(figure);
    const tone = renderer.toneMapping, clear = renderer.getClearAlpha();
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setClearAlpha(0);
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(this.scene, camera);
    const raw = new Uint8Array(W * H * 4);
    renderer.readRenderTargetPixels(target, 0, 0, W, H, raw);
    renderer.setRenderTarget(null);
    renderer.setClearAlpha(clear);
    renderer.toneMapping = tone;
    this.scene.remove(figure);
    target.dispose();
    return this.pixelate(raw, size);
  }

  private pixelate(raw: Uint8Array, { width, height }: FrameSize): HTMLCanvasElement {
    const k = OVERSAMPLE, solid = new Uint8Array(width * height), rgb = new Float32Array(width * height * 3);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      let r = 0, g = 0, b = 0, n = 0;
      for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) {
        const o = (((height - 1 - y) * k + j) * width * k + x * k + i) * 4;
        if (raw[o + 3] < 128) continue;
        r += raw[o]; g += raw[o + 1]; b += raw[o + 2]; n++;
      }
      const at = y * width + x;
      if (n * 2 < k * k) continue;
      solid[at] = 1;
      // da luce lineare a sRGB, poi colori a gradini
      [r, g, b].forEach((c, i) => { rgb[at * 3 + i] = Math.round(255 * Math.min(1, c / n / 255) ** (1 / 2.2) / 9) * 9; });
    }
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext('2d')!, image = ctx.createImageData(width, height);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const at = y * width + x;
      if (solid[at]) { image.data.set([rgb[at * 3], rgb[at * 3 + 1], rgb[at * 3 + 2], 255], at * 4); continue; }
      // contorno: una versione molto scura del colore vicino
      const near = [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].find(([i, j]) => i >= 0 && j >= 0 && i < width && j < height && solid[j * width + i]);
      if (!near) continue;
      const o = (near[1] * width + near[0]) * 3;
      image.data.set([rgb[o] * 0.16 + 12, rgb[o + 1] * 0.14 + 8, rgb[o + 2] * 0.16 + 12, 255], at * 4);
    }
    ctx.putImageData(image, 0, 0);
    return canvas;
  }
}
