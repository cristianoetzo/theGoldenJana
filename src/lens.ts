import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

/**
 * Ciò che sta tra la scena e lo schermo: sfocatura di ciò che è lontano dal piano a fuoco, bagliore, colori.
 * La sfocatura lavora a metà risoluzione, dove quattro pixel diventano uno, e l'ultimo passaggio riprende dalla
 * scena intera ciò che è a fuoco. Lì si sommano anche bagliore e ritocco dei colori, in una volta sola:
 * sui telefoni ogni passaggio a schermo intero costa.
 */
const vertexShader = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
/** Quanto è sfocato un punto, da 0 a 1. */
const amount = `
  uniform sampler2D tDepth; uniform float near, far, focus, sharp, falloff, tilt, haze;
  float amount(vec2 uv) {
    float z = texture2D(tDepth, uv).x * 2.0 - 1.0;
    float d = 2.0 * near * far / (far + near - z * (far - near));
    float band = smoothstep(0.3, 0.52, abs(uv.y - 0.46)) * tilt; // tilt-shift: bordo alto e basso sempre morbidi
    return clamp(max(max((abs(d - focus) - sharp) / falloff, band), haze), 0.0, 1.0);
  }`;
/** Dimezza l'immagine e tiene accanto al colore quanto è sfocato. */
const halve = `
  uniform sampler2D tColor; varying vec2 vUv;
  ${amount}
  void main() { gl_FragColor = vec4(texture2D(tColor, vUv).rgb, amount(vUv)); }`;
/** Due passate, orizzontale e verticale: chi è a fuoco non sporca chi non lo è. */
const smear = `
  uniform sampler2D tColor; uniform vec2 dir; uniform float radius; varying vec2 vUv;
  void main() {
    vec4 mid = texture2D(tColor, vUv);
    vec3 sum = mid.rgb; float total = 1.0;
    vec2 reach = dir * radius * max(mid.a, 0.35) / 7.0;
    for (int i = -7; i <= 7; i++) {
      if (i == 0) continue;
      vec4 c = texture2D(tColor, vUv + reach * float(i));
      float w = exp(-float(i * i) / 22.0) * min(1.0, max(mid.a, c.a - abs(float(i)) / 7.0 * 0.35));
      sum += c.rgb * w; total += w;
    }
    gl_FragColor = vec4(sum / total, mid.a);
  }`;
/** Scena, sfocatura e bagliore insieme, poi il ritocco: contrasto, toni caldi nelle luci, bordi più scuri. */
const develop = `
  uniform sampler2D tSharp, tSoft, tGlow; uniform float sway; varying vec2 vUv;
  ${amount}
  vec3 light(vec2 uv) {
    float k = smoothstep(0.0, 0.35, amount(uv));
    vec3 c = mix(texture2D(tSharp, uv).rgb + texture2D(tGlow, uv).rgb, texture2D(tSoft, uv).rgb, k); // il bagliore è già sommato in tSoft
    return linearToOutputTexel(vec4(toneMapping(c), 1.0)).rgb;
  }
  void main() {
    vec3 c;
    if (haze > 0.002) { // il mirto fa vedere doppio
      vec2 off = vec2(0.012 + 0.006 * sin(sway), 0.004 * cos(sway * 0.7)) * haze;
      c = mix(light(vUv + off), light(vUv - off), 0.5);
    } else c = light(vUv);
    float l = dot(c, vec3(0.299, 0.587, 0.114));
    c = mix(vec3(l), c, 1.06);
    c = mix(c, c * c * (3.0 - 2.0 * c), 0.3);
    c *= mix(vec3(0.93, 0.97, 1.08), vec3(1.03, 1.0, 0.95), smoothstep(0.1, 0.75, l));
    vec2 p = vUv - 0.5;
    gl_FragColor = vec4(c * (1.0 - dot(p, p) * 0.95), 1.0);
  }`;

export class Lens {
  /** Dove si disegna la scena. */
  readonly target: THREE.WebGLRenderTarget;
  /** Distanza a fuoco, quanto attorno resta nitido, in quanto spazio si sfoca, e la vista annebbiata dal mirto. */
  readonly focus = { value: 370 }; readonly sharp = { value: 84 }; readonly falloff = { value: 170 }; readonly haze = { value: 0 }; readonly sway = { value: 0 };
  private readonly half: THREE.WebGLRenderTarget;
  private readonly soft: THREE.WebGLRenderTarget;
  private readonly bloom = new UnrealBloomPass(new THREE.Vector2(640, 360), 0.38, 0.6, 0.92);
  private readonly halve: FullScreenQuad;
  private readonly smear: FullScreenQuad;
  private readonly develop: FullScreenQuad;

  constructor(private readonly renderer: THREE.WebGLRenderer, private readonly camera: THREE.PerspectiveCamera) {
    const plain = { type: THREE.HalfFloatType, depthBuffer: false };
    this.target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(1, 1) });
    this.half = new THREE.WebGLRenderTarget(1, 1, plain);
    this.soft = new THREE.WebGLRenderTarget(1, 1, plain);
    const depth = { tDepth: { value: this.target.depthTexture }, near: { value: camera.near }, far: { value: camera.far }, focus: this.focus, sharp: this.sharp, falloff: this.falloff, tilt: { value: 0.55 }, haze: this.haze };
    const quad = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, toneMapped = false) => new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, toneMapped, depthTest: false, depthWrite: false }));
    this.halve = quad(halve, { ...depth, tColor: { value: this.target.texture } });
    this.smear = quad(smear, { tColor: { value: null }, dir: { value: new THREE.Vector2() }, radius: { value: 0.013 } });
    this.develop = quad(develop, { ...depth, tSharp: { value: this.target.texture }, tSoft: { value: this.soft.texture }, tGlow: { value: this.bloom.renderTargetsHorizontal[0].texture }, sway: this.sway }, true);
  }

  /** samples: quanto si smussano i bordi (0 per niente). */
  resize(width: number, height: number, samples: number): void {
    if (this.target.samples !== samples) { this.target.samples = samples; this.target.dispose(); }
    this.target.setSize(width, height);
    const w = Math.max(1, Math.round(width / 2)), h = Math.max(1, Math.round(height / 2));
    this.half.setSize(w, h); this.soft.setSize(w, h);
    this.bloom.setSize(width, height);
  }

  render(scene: THREE.Scene): void {
    const { renderer, half, soft, target } = this, { tColor, dir, radius } = (this.smear.material as THREE.ShaderMaterial).uniforms;
    const pass = (quad: FullScreenQuad, to: THREE.WebGLRenderTarget | null) => { renderer.setRenderTarget(to); quad.render(renderer); };
    renderer.setRenderTarget(target);
    renderer.render(scene, this.camera);
    radius.value = 0.013 + this.haze.value * 0.004;
    pass(this.halve, soft);
    tColor.value = soft.texture; dir.value.set(1 / this.camera.aspect, 0);
    pass(this.smear, half);
    tColor.value = half.texture; dir.value.set(0, 1);
    pass(this.smear, soft);
    this.bloom.render(renderer, half, soft, 0, false);
    pass(this.develop, null);
  }
}
