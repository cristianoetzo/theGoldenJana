import * as THREE from 'three';
import { ball, bend, limb, loft, surface, tone, tube, type Paint, type V3 } from './model';
import { arm as limbs, hand, head, skirt, flap, stride } from './people';

/** Le figure del gioco come statuine: circa un'unità per pixel, piedi a zero, sguardo verso +z. */

/** Un arto, un corno, una coda: un tubo solo che si assottiglia lungo i punti. */
const sweep = (points: V3[], from: number, to: number, paint: Paint, more: Parameters<typeof tube>[3] = {}) => tube(points, points.map((_, i) => from + (to - from) * i / (points.length - 1)), paint, more);
/** Corpo di bestia, dalla coda al muso: anelli [z, mezza larghezza, mezza altezza, altezza del centro]. */
const barrel = (rings: [z: number, rx: number, ry: number, y: number][], paint: Paint, nu = 56, nv = 70) => {
  const at = (t: number, k: number) => { const n = rings.length - 1, i = Math.min(n - 1, Math.floor(t * n)), f = t * n - i, v = (j: number) => rings[Math.min(n, Math.max(0, j))][k]; return v(i) + 0.5 * f * (v(i + 1) - v(i - 1) + f * (2 * v(i - 1) - 5 * v(i) + 4 * v(i + 1) - v(i + 2) + f * (3 * (v(i) - v(i + 1)) + v(i + 2) - v(i - 1)))); };
  return surface((u, v) => { const a = u * Math.PI * 2; return [Math.sin(a) * at(v, 1), at(v, 3) + Math.cos(a) * at(v, 2), at(v, 0)]; }, paint, nu, nv);
};

/** Ombra: un cencio di buio che fluttua, con occhi chiari e dita lunghe. */
export function shade(step: number): THREE.Group {
  const all = new THREE.Group(), sway = flap(step, -1, 1);
  const dark = (u: number, v: number, p: THREE.Vector3) => (Math.sin(u * 44 + v * 5) > 0.55 ? '#43345f' : Math.sin(p.y * 0.9 + p.x) > 0.8 ? '#33284c' : '#1d1530');
  all.add(surface((u, v) => { // il corpo si sfilaccia verso il basso
    const a = u * Math.PI * 2, tail = v ** 1.4, r = (Math.sin(Math.min(1, v * 2.4 + 0.02) * Math.PI / 2) * 10.5) * (1 - tail * 0.72) * (1 + Math.sin(a * 7) * 0.16 * v);
    return [Math.sin(a) * r + sway * tail * 5, 46 - v * (42 + Math.sin(a * 5 + sway) * 5 * v), Math.cos(a) * r * 0.9 - tail * 7];
  }, dark, 70, 44));
  all.add(ball([0, 37, 4.4], [6.8, 7.2, 5.4], (_u, _v, p) => (p.z > 5 && Math.abs(p.y - 33.4 - Math.sin(p.x * 2.6) * 0.5) < 0.42 && Math.abs(p.x) < 3.6 ? '#8a70bc' : '#140e20')));
  for (let i = 0; i < 9; i++) { const a = 2.2 + i * 0.24, x = Math.sin(a) * 9; all.add(sweep([[x, 30 - (i % 3) * 5, Math.cos(a) * 8 - 1], [x * 1.35 + sway * 2, 24 - (i % 3) * 6, Math.cos(a) * 12 - 4], [x * 1.3 + sway * 4, 15 - (i % 3) * 6, Math.cos(a) * 12 - 8]], 1.8, 0.1, i % 2 ? '#33284c' : '#241a38', { nu: 10 })); } // brandelli
  for (const s of [-1, 1]) {
    const eye = surface((u, v) => { const x = (u - 0.5) * 5, k = Math.sqrt(Math.max(0, 1 - (u * 2 - 1) ** 2)); return [s * 3.1 + x * 0.9, 38.4 + x * s * 0.42 + (v - 0.5) * 4 * k, 10.5 - Math.abs(s * 3.1 + x) * 0.32]; }, (u, v) => (Math.hypot(u - 0.5, (v - 0.5) * 0.7) < 0.17 ? '#ffffff' : '#c9b2ff'), 20, 10);
    all.add(eye);
    const wrist: V3 = [s * 15.4, 24 + sway * s * 2, 8];
    all.add(sweep([[s * 5, 33, 0], [s * 10.5, 30 + sway * s, 3], wrist], 3.2, 1.3, dark, { folds: 0.05 }));
    for (const k of [-1.5, -0.5, 0.5, 1.5]) all.add(sweep([wrist, [s * (17 + k * 0.8), 20.5 + sway * s * 2 + Math.abs(k) * 0.6, 11 + k], [s * (16.6 + k * 1.3), 14.4 + sway * s * 2 + Math.abs(k), 12.4 + k * 1.6]], 0.85, 0.2, '#8a70bc', { nu: 8 }));
  }
  return all;
}

/** Sirbone d'ombra: un cinghiale nero, setole viola lungo la schiena e zanne chiare. */
export function boar(step: number): THREE.Group {
  const all = new THREE.Group(), swing = stride(step), bone: Paint = (_u, v) => (v < 0.3 ? '#b8a27c' : '#f8efd8');
  const coat: Paint = (u, v, p) => { const k = Math.sin(p.z * 2.1 + Math.sin(p.y * 1.4 + p.x) * 1.7 + p.y * 0.9); return k > 0.72 ? '#6a5488' : k > 0.3 ? '#43344f' : p.y < 13 ? '#241b30' : Math.sin(u * 70 + v * 30) > 0.6 ? '#2c2239' : '#372a45'; };
  all.add(barrel([[-22.5, 0.5, 0.5, 22], [-21, 5.4, 6.4, 21.5], [-15, 9.6, 10, 20.6], [-5, 10.6, 10.6, 21.5], [4, 11.6, 13.2, 23.6], [10, 10.4, 12.4, 24.2], [16, 7.6, 8.8, 23], [22, 5.6, 6, 20.6], [28, 4.3, 4.2, 19], [31, 4, 3.6, 18.8], [31.4, 0.2, 0.2, 18.8]], coat));
  all.add(ball([0, 18.9, 31.2], [4.1, 3.5, 1.3], (_u, _v, p) => (Math.hypot(Math.abs(p.x) - 1.6, (p.y - 18.9) * 0.7) < 0.75 ? '#1a0d18' : p.y > 21 ? '#6a4458' : '#a06c84'), 34));
  for (const s of [-1, 1]) {
    all.add(ball([s * 6.5, 25.2, 18.6], [1.5, 1.3, 1.8], (_u, _v, p) => (Math.hypot(p.y - 25.4, p.z - 19) < 0.7 ? '#fff0b0' : '#ff4a3a'), 18), sweep([[s * 4, 28.6, 16.4], [s * 6.8, 27.8, 18.8], [s * 6.6, 26.4, 21.4]], 1, 0.4, '#1d1528', { nu: 10 }));
    all.add(surface((u, v) => { const w = Math.sin(u * Math.PI) * (1 - v) ** 0.7 * 3.4; return [s * (5 + v * 5.4) + s * (u - 0.5) * 1.6, 31 + v * 8.6, 11 + Math.cos(u * Math.PI) * -w + v * -1.4 + Math.sin(u * Math.PI) * 1.2]; }, (u, v) => (u > 0.24 && u < 0.76 && v > 0.1 ? '#8a5a72' : '#2c2239'), 16, 16));
    all.add(sweep([[s * 3.4, 17, 27], [s * 6.8, 17.6, 29.6], [s * 8, 21.4, 30.4], [s * 6.8, 25.4, 29.6]], 1.5, 0.15, bone), sweep([[s * 3.2, 19.8, 28], [s * 5, 21, 29.4], [s * 5, 23.4, 29.6]], 0.8, 0.1, bone, { nu: 10 }));
    for (const [z, k] of [[8, 1], [-14, -1]]) {
      const at = z + swing * s * k * 5, lift = Math.max(0, -swing * s * k) * 2.4, top: V3 = [s * 5.8, 19, z], foot: V3 = [s * 6.2, 3 + lift, at], knee = bend(top, foot, 8.6, 8.6, [0, 0, k]);
      all.add(tube([top, [(top[0] + knee[0]) / 2, (top[1] + knee[1]) / 2, (top[2] + knee[2]) / 2], knee, foot], [5.4, 4.6, 2.7, 1.9], coat), sweep([foot, [foot[0], foot[1] - 1.2, at + 0.4], [foot[0], 0.7 + lift, at + 1.6]], 1.9, 2.1, '#120d1a', { nu: 12 }));
    }
  }
  for (let i = 0; i < 30; i++) { // la cresta di setole, a ciuffi disordinati
    const z = 17 - i * 1.25, y = 22 + 12.4 * Math.exp(-(((z - 5) / 17) ** 2)) + (z < -8 ? 0.8 : 0), tall = 9.4 * Math.exp(-(((z - 4) / 15) ** 2)) + 1.8;
    for (const x of [-1.9, 0, 1.9]) all.add(sweep([[x, y - 1.5, z], [x * 1.5, y + tall * 0.6, z - 1.8], [x * (1.9 + (i % 3) * 0.5), y + tall * (0.86 + (i % 4) * 0.08), z - 5]], 0.95, 0.1, (_u, v) => (v > 0.62 ? '#c09aff' : v > 0.3 ? '#7a5cb4' : '#43345f'), { nu: 6, nv: 12 }));
  }
  all.add(sweep([[0, 25, -21], [1 + swing, 24, -25], [2 + swing * 3, 18, -26]], 0.9, 0.5, '#2c2239', { nu: 10 }), ball([2.2 + swing * 3, 16.4, -26], [1.1, 2.2, 1.1], '#6a5488', 10));
  return all;
}

/** Sa Mangiadora de Memorias: radici e capelli bianchi, una maschera incrinata, dita lunghissime. */
export function eater(step: number): THREE.Group {
  const all = new THREE.Group(), sway = stride(step);
  const root = (u: number, v: number) => (Math.sin(u * 82 + v * 9) > 0.62 ? '#5d6b4c' : Math.sin(u * 40 - v * 14) > 0.5 ? '#3a3a34' : '#24272a');
  all.add(surface((u, v) => { // la veste finisce in radici
    const a = u * Math.PI * 2, r = (8 + 11 * v ** 1.6) * (1 + Math.sin(a * 9) * 0.22 * v ** 2);
    return [Math.sin(a) * r + sway * v, 42 - v * 41.5, Math.cos(a) * r * 0.86];
  }, root, 100, 36));
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; all.add(limb([Math.sin(a) * 16, 5, Math.cos(a) * 14], [Math.sin(a + 0.3) * 24, 0.6, Math.cos(a + 0.3) * 20], 2.2, 0.5, '#3f4236')); }
  all.add(ball([0, 46, 0], [9.5, 11, 7.4], root), limb([0, 54, 0], [0, 60, 2], 3.4, 3, '#cfd4cc'));
  // capelli: una cortina bianca che scende dietro e ai lati
  all.add(surface((u, v) => { const a = (0.13 + u * 0.74) * Math.PI * 2, r = Math.sin(Math.min(1, v * 3.4) * Math.PI / 2) * (8 + v * 4) * (1 + Math.sin(a * 15) * 0.07); return [Math.sin(a) * r, 75 - v * 44, Math.cos(a) * r * 0.92 + 0.6]; }, (u, _v) => (Math.sin(u * 110) > 0.3 ? '#e6ebe6' : '#b3bdb8'), 90, 40));
  all.add(ball([0, 66, 3], [6.6, 8.2, 5.4], (_u, _v, p) => (Math.abs(p.x - 1.5 - Math.sin(p.y * 1.1) * 1.1) < 0.45 && p.y > 62 ? '#2a2a30' : '#efe9da'), 34)); // la maschera, con la crepa
  for (const s of [-1, 1]) {
    all.add(ball([s * 2.7, 67.4, 7.3], [1.9, 2.5, 1.2], '#11141a', 16), ball([s * 2.7, 67, 8.4], [0.8, 0.9, 0.5], '#7af0d8', 10));
    const arm: V3[] = [[s * 8.6, 52, 1], [s * 18, 42 + sway * s, 5], [s * 21, 28 + sway * s * 2, 12]];
    all.add(sweep([[s * 5, 53, 0], ...arm], 4, 1.5, root, { folds: 0.07 }), limb([s * 20.4, 30.6 + sway * s * 2, 10.8], [s * 21, 28 + sway * s * 2, 12], 1.8, 1.9, '#cfd4cc'));
    for (const k of [-1.5, -0.5, 0.5, 1.5]) all.add(sweep([[s * 21, 28.6 + sway * s * 2, 12], [s * (22 + k * 1.4), 21.6 + sway * s * 2, 15.4 + k], [s * (21 + k * 1.9), 12.4 + Math.abs(k) + sway * s * 2, 15 + k * 1.4]], 0.9, 0.15, (_u, v) => (v > 0.72 ? '#6a6f68' : Math.abs(v - 0.45) < 0.05 ? '#a4aaa2' : '#dfe4dc'), { nu: 8 }));
    const horn: V3[] = [[s * 4.5, 73, 0], [s * 9, 81, -1], [s * 8, 89, 0]];
    all.add(sweep(horn, 1.8, 0.3, '#6a5640'), sweep([[s * 8.6, 80, -1], [s * 12, 82, 0], [s * 15, 86, 1]], 1.1, 0.2, '#6a5640'), sweep([[s * 6.6, 76.6, -0.6], [s * 10, 76.4, 1], [s * 12.6, 79, 2]], 0.9, 0.15, '#6a5640'));
  }
  all.add(limb([-1.8, 61.4, 7.4], [1.8, 61.4, 7.4], 0.6, 0.6, '#11141a'));
  return all;
}

/** Il pipistrello delle gallerie, orecchie grandi e ali con le vene azzurre. */
export function bat(step: number): THREE.Group {
  const all = new THREE.Group(), up = flap(step, -0.55, 1);
  const fur = (u: number, v: number) => (Math.sin(u * 60 + v * 34) > 0.5 ? '#5b4a58' : '#372c3a');
  all.add(ball([0, 26, 0], [6, 7.6, 5.6], fur), ball([0, 34.5, 2.6], [5.4, 5, 4.8], fur), ball([0, 33, 7], [2.4, 1.9, 1.5], '#a8747c', 14));
  for (const s of [-1, 1]) {
    all.add(limb([s * 3, 37, 1.6], [s * 6.4, 48, 0], 3, 0.5, '#5b4a58'), limb([s * 3.2, 38, 2.8], [s * 5.9, 45.6, 1.6], 1.7, 0.3, '#b98a94'), ball([s * 2.4, 35.8, 6.4], [1.3, 1.3, 0.9], '#8fe4ff', 12), limb([s * 0.9, 31.8, 7.6], [s * 1, 29.8, 8], 0.5, 0.1, '#fff6e6'), limb([s * 2, 19.6, 1], [s * 2.6, 15.6, 2.4], 0.9, 0.3, '#2a212c'));
    all.add(surface((u, v) => { // ala: dita e membrana smerlata
      const reach = 4 + u * 27, lift = Math.sin(u * 1.9) * 15 * up, hem = 16 * (1 - u ** 2.4 * 0.94) * (1 - 0.24 * Math.abs(Math.sin(u * Math.PI * 3)));
      return [s * reach, 31 + lift - v * hem, -1 - u * 5 + v * 1.4];
    }, (u, v) => (v < 0.09 || Math.abs(Math.sin(u * Math.PI * 3)) < 0.13 ? '#241b28' : Math.sin(u * 30 + v * 20) > 0.86 ? '#6fc6ea' : '#6d4c66'), 48, 18));
  }
  return all;
}

/** Argia: il ragno delle leggende, nero a macchie rosse, con i cristalli cresciuti sul dorso. */
export function argia(step: number): THREE.Group {
  const all = new THREE.Group(), swing = stride(step);
  const shell = (u: number, v: number, p: THREE.Vector3) => (Math.sin(u * 25.1) * Math.sin(v * 15) > 0.62 ? '#e0402c' : Math.sin(p.x * 3 + p.y * 2.4) > 0.8 ? '#463a4c' : '#211a27');
  all.add(ball([0, 19, -11], [12.5, 11, 13], shell, 40), ball([0, 14.5, 5], [7.4, 6, 7.6], '#2a2130'), ball([0, 14, 12], [4.4, 3.8, 3], '#3a2e40', 18));
  for (const s of [-1, 1]) {
    for (const [x, y, r] of [[1.5, 15.6, 1.1], [3.4, 16.4, 0.85], [4.6, 14.6, 0.7]]) all.add(ball([s * x, y, 14.4 - x * 0.4], [r, r, 0.7], '#ff5a3c', 10));
    all.add(limb([s * 2, 11.8, 13.4], [s * 1.2, 7.6, 16.6], 1.3, 0.2, '#e9dcc0'));
    for (let i = 0; i < 4; i++) {
      const z = 9 - i * 5, lift = Math.max(0, swing * s * (i % 2 ? 1 : -1)) * 3.4, out = 23 + (i === 1 || i === 2 ? 2 : 0), reach = [15, 4, -9, -22][i] + swing * s * (i % 2 ? 1 : -1) * 2.6;
      const knee: V3 = [s * 15, 25 + lift, (z + reach) / 2];
      all.add(tube([[s * 5, 14.6, z], [s * 10, 21 + lift, z * 0.6 + knee[2] * 0.4], knee, [s * (out - 3.4), 13 + lift, (knee[2] + reach) / 2], [s * out, 0.4 + lift, reach]], [2, 1.75, 1.7, 1.15, 0.25], (_u, v) => (Math.abs(v - 0.5) < 0.05 || Math.abs(v - 0.74) < 0.03 || Math.abs(v - 0.27) < 0.025 ? '#e0402c' : v > 0.5 ? '#4a3c52' : '#352a3c'), { nu: 12, nv: 50 }));
      for (let n = 1; n < 6; n++) { const t = n / 6, h: V3 = [knee[0] + (s * out - knee[0]) * t, knee[1] * (1 - t) + lift * t, knee[2] + (reach - knee[2]) * t]; all.add(limb([h[0], h[1], h[2]], [h[0] + s * 2.6, h[1] + 1, h[2] + (n % 2 ? 1.2 : -1.2)], 0.3, 0.08, '#6a5a72')); } // peli
    }
  }
  ([[0, 28, -10, 0, 43, -13, 3.6], [-5, 27, -7, -11, 38, -6, 2.6], [5.4, 27, -8, 12, 37, -9, 2.7], [-3, 27, -17, -7, 37, -23, 2.4], [4, 27, -17, 7, 38, -24, 2.3], [1, 28, -4, 2.4, 36, 0, 1.9]]).forEach(([a, b, c, d, e, f, r], i) => all.add(limb([a, b, c], [d, e, f], r, 0.15, i % 2 ? '#c8f4ff' : '#4fb0e4', true)));
  return all;
}

/** Sa Cosa de Suta: roccia nera, un occhio solo e braccia che non finiscono mai. */
export function deep(step: number): THREE.Group {
  const all = new THREE.Group(), sway = stride(step);
  const crust = (u: number, v: number, p: THREE.Vector3) => (Math.sin(p.x * 0.55 + Math.sin(p.y * 0.4) * 2) * Math.sin(p.y * 0.5 + p.z * 0.3) > 0.74 ? '#7a4ad0' : Math.sin(u * 50 + v * 37) > 0.6 ? '#2c2838' : '#15121d');
  all.add(surface((u, v) => { // un monte che respira
    const a = u * Math.PI * 2, r = (12 + 25 * v ** 0.7) * (1 + Math.sin(a * 7 + v * 5) * 0.1 + Math.sin(a * 3 - v * 8) * 0.07);
    return [Math.sin(a) * r * Math.min(1, v * 6), 74 - v * 73.5, Math.cos(a) * r * 0.74 * Math.min(1, v * 6)];
  }, crust, 90, 50));
  all.add(ball([0, 50, 17], [12.5, 11.5, 7], (_u, _v, p) => { // l'occhio, ad anelli
    const d = Math.hypot(p.x - sway * 1.5, (p.y - 50) * 1.05);
    return d < 1.9 ? '#0a0610' : d < 4.6 ? '#ffffff' : d < 6.4 ? '#c89aff' : d < 8 ? '#5a2ab0' : d < 9.6 ? '#e4d4ff' : '#4a3a68';
  }, 44));
  all.add(surface((u, v) => { const a = Math.PI * (u * 1.1 - 0.05); return [Math.cos(a) * 14, 50 + Math.sin(a) * 13 + v * 3, 17 + Math.sin(v * Math.PI) * 6 + 2]; }, '#221d2e', 40, 8));
  for (let i = -5; i <= 5; i++) all.add(limb([i * 3.2, 31 - Math.abs(i) * 0.5, 23 - Math.abs(i) * 0.6], [i * 3.1, 25 - Math.abs(i % 2) * 2, 27 - Math.abs(i) * 0.6], 1.5, 0.15, '#ddd2f2'));
  for (const s of [-1, 1]) {
    const arm: V3[] = [[s * 21, 48, 2], [s * 40, 52 + sway * s * 2, 6], [s * 47, 28, 16], [s * 42, 8, 26]];
    all.add(sweep([[s * 12, 46, 0], ...arm], 9, 4, crust, { folds: 0.05 }));
    for (const k of [-1.5, -0.5, 0.5, 1.5]) all.add(sweep([[s * 42 + k * 1.8, 9.6, 26], [s * 42 + k * 4, 9, 32], [s * 41 + k * 5, 0.8, 37 - Math.abs(k) * 2]], 2.3, 0.2, (_u, v) => (v > 0.5 ? '#e8dcff' : '#3a2f52'), { nu: 12 }));
  }
  ([[0, 72, -2, 0, 92, -5, 5], [-10, 66, 0, -20, 84, -3, 4.4], [11, 66, -1, 22, 82, -4, 4.2], [-20, 54, -4, -35, 70, -8, 4], [20, 54, -4, 36, 68, -8, 3.8], [-6, 70, 6, -9, 82, 9, 3]]).forEach(([a, b, c, d, e, f, r], i) => all.add(limb([a, b, c], [d, e, f], r, 0.2, i % 2 ? '#c89aff' : '#6a3ad0', true)));
  return all;
}

/**
 * Gorru: mezzo busto che esce dalla montagna, mani a terra e ceppi ai polsi. Gli occhi ad anelli sono
 * quelli dei Giganti di Mont'e Prama. Il passo 1 è addormentato, con gli occhi spenti.
 */
export function giant(step: number): THREE.Group {
  const all = new THREE.Group(), awake = step !== 1, iron = '#4a4440';
  const stone = (_u: number, _v: number, p: THREE.Vector3) => {
    const vein = Math.abs(Math.sin(p.x * 0.09 + Math.sin(p.y * 0.13) * 1.6)) < 0.045 && p.z > 0, spot = Math.sin(p.x * 0.5 + p.z * 0.31) * Math.sin(p.y * 0.43 - p.x * 0.2);
    return vein ? (awake ? '#ffb45a' : '#4a443c') : p.y > 90 && spot > 0.5 && p.z < 14 ? '#6f7d48' : spot > 0.55 ? '#a39c8a' : spot < -0.6 ? '#6b6659' : Math.sin(p.y * 0.8) > 0.9 ? '#77715f' : '#8b8574';
  };
  all.add(ball([0, 40, -8], [40, 48, 27], stone, 60), ball([0, 72, -4], [47, 31, 28], stone, 60), limb([0, 88, 0], [0, 108, 4], 17, 14, stone));
  all.add(ball([0, 121, 5], [19, 24, 18], stone, 50), limb([-15, 131, 18], [15, 131, 18], 4.6, 4.6, stone), limb([0, 130, 21], [0, 114, 26], 3.4, 5, stone), limb([-7, 105, 20], [7, 105, 20], 1.6, 1.6, '#3d3830'));
  for (const s of [-1, 1]) {
    all.add(ball([s * 8.6, 123, 19.4], [6.4, 6.4, 3.6], (_u, _v, p) => { const d = Math.hypot(p.x - s * 8.6, p.y - 123); return d < 1.7 ? (awake ? '#fff6d0' : '#2a2620') : d < 3 ? '#2a2620' : d < 4.6 ? (awake ? '#ffc45a' : '#5a5446') : '#2a2620'; }, 40));
    for (const [x, z] of [[17, 6], [19, 0], [17, -6]]) all.add(limb([s * x, 134, z], [s * (x + 3), 92, z + 6], 3.4, 2.4, (_u, v) => (Math.sin(v * 60) > 0 ? '#7c7564' : '#595345'))); // le trecce
    all.add(ball([s * 45, 84, -2], [20, 19, 19], stone, 40), limb([s * 52, 80, 0], [s * 66, 46, 16], 15, 12.5, stone), ball([s * 66, 45, 16], [13, 13, 13], stone, 30), limb([s * 66, 45, 16], [s * 60, 14, 38], 12, 14.5, stone));
    all.add(limb([s * 62.4, 26, 30], [s * 60.8, 18, 36], 16.6, 17.4, iron, true));
    all.add(ball([s * 60, 11, 42], [15, 9, 13], stone, 30));
    for (let i = -2; i <= 1; i++) all.add(limb([s * 60 + i * 7 + 3, 9, 46], [s * 58 + i * 8 + 3, 3, 62 - Math.abs(i) * 2], 5, 3.8, stone));
  }
  return all;
}

// ---- persone: circa 62 unità, la stessa scala per tutte ----

/** Gonna o tonaca a pieghe, dalla vita all'orlo. */
const robe = (top: number, waist: number, hem: number, folds: number, paint: Paint, floor = 0.5) => surface((u, v) => {
  const a = u * Math.PI * 2, r = (waist + (hem - waist) * v ** 0.75) * (1 + Math.sin(a * folds) * 0.06 * v);
  return [Math.sin(a) * r, top + (floor - top) * v, Math.cos(a) * r * 0.86];
}, paint, 90, 30);

/** Panno che copre testa e spalle e lascia libero il viso. */
const hood = (y: number, size: number, drop: number, paint: Paint) => surface((u, v) => {
  const a = (0.115 + u * 0.77) * Math.PI * 2, b = Math.min(1, v * 1.5) * Math.PI * 0.55, low = Math.max(0, v - 0.62) / 0.38;
  const r = Math.sin(b) * size + low * 4.5;
  return [Math.sin(a) * r, y + Math.cos(b) * size * 1.12 - low * drop, Math.cos(a) * r * 0.95];
}, paint, 40, 36);

/** Punte delle corna di Su Erchitu, dove ardono le candele. */
export const CANDLES: V3[] = [[-17, 68, 27], [17, 68, 27]];

/** Su Erchitu: un bue bianco con una stella in fronte, i campanacci e due candele sulle corna. */
export function ox(step: number): THREE.Group {
  const all = new THREE.Group(), swing = stride(step), dark = '#3f353a';
  const coat: Paint = (_u, _v, p) => { const k = Math.sin(p.x * 0.7 + p.z * 0.33) * Math.sin(p.y * 0.45 + p.z * 0.21), hair = Math.sin(p.y * 2.6 + Math.sin(p.z * 1.2 + p.x) * 1.5); return p.y < 14 ? '#c4b6aa' : k > 0.55 ? '#cfc4bc' : hair > 0.8 ? '#d9cec2' : p.y < 23 ? '#ddd2c6' : '#f6f0e6'; };
  // groppa, costato, il gibbo potente delle spalle, il collo
  all.add(barrel([[-33.5, 0.4, 0.4, 36], [-32, 6.4, 7.6, 34.6], [-26, 10.8, 12.4, 33], [-14, 12.4, 13.2, 32], [-2, 13, 14, 33], [8, 13.2, 16, 36.6], [15, 11.4, 14.6, 38.6], [21, 9, 11, 41], [27, 7.6, 8.4, 44]], coat, 64, 80));
  all.add(surface((u, v) => { const z = 6 + u * 21; return [Math.sin(v * Math.PI) * (2 - u) * 0.8 * (v < 0.5 ? 1 : 1), 29 + u * 9 - Math.sin(u * Math.PI) * 9 * v + Math.sin(u * 30) * 0.4 * v, z + v * 2]; }, (u, _v) => (Math.sin(u * 44) > 0.2 ? '#e4d8cc' : '#bfb0a4'), 40, 10)); // la giogaia
  for (const s of [-1, 1]) for (const [z, k] of [[11, 1], [-23, -1]]) {
    const at = z + swing * s * k * 6, lift = Math.max(0, -swing * s * k) * 3, top: V3 = [s * 7, 30, z], foot: V3 = [s * 7.6, 5 + lift, at], knee = bend(top, foot, 13, 13, [0, 0, k]);
    all.add(tube([top, [(top[0] + knee[0]) / 2, (top[1] + knee[1]) / 2 + 1, (top[2] + knee[2]) / 2], knee, [(knee[0] + foot[0]) / 2, (knee[1] + foot[1]) / 2, (knee[2] + foot[2]) / 2], foot], [7, 5.8, 3.5, 2.5, 3], coat), ball(knee, [3.2, 2.8, 3.2], coat, 16));
    for (const h of [-1, 1]) all.add(sweep([[foot[0] + h * 1.2, foot[1], at], [foot[0] + h * 1.4, 2.6 + lift, at + 0.8], [foot[0] + h * 1.6, 0.8 + lift, at + 2.4]], 1.7, 2, dark, { nu: 12 }));
  }
  // la testa: fronte larga, muso umido, occhi bassi sotto le ciglia
  all.add(barrel([[22, 0.4, 0.4, 46], [23, 5.6, 6.4, 46], [28, 6.9, 7.2, 45.4], [33, 5.9, 6.4, 43.4], [38, 4.6, 5, 40.4], [42, 4.7, 4.4, 38.4], [44.4, 3.9, 3.4, 37.8], [45, 0.2, 0.2, 37.8]], (u, v, p) => (p.z > 40.6 ? (Math.sin(p.x * 3) * Math.sin(p.y * 3) > 0.6 ? '#b88478' : '#d2a094') : (coat as (u: number, v: number, p: THREE.Vector3) => string)(u, v, p)), 50, 50));
  for (let i = 0; i < 17; i++) { const a = i * 2.4, q = Math.sqrt(i / 17) * 5; all.add(sweep([[Math.sin(a) * q, 50.4 - Math.abs(Math.cos(a) * q) * 0.2, 28 + Math.cos(a) * q * 0.7], [Math.sin(a) * q * 1.2, 52.4, 29.4 + Math.cos(a) * q * 0.7], [Math.sin(a) * q * 1.35, 51.4, 31.6 + Math.cos(a) * q * 0.5]], 1.7, 0.5, i % 3 ? '#fffaf0' : '#d8ccbe', { nu: 8, nv: 12 })); } // il ciuffo
  for (const s of [-1, 1]) {
    all.add(ball([s * 2.3, 38.6, 44.6], [1.05, 1.3, 0.6], '#3a1f1e', 12), ball([s * 6, 46, 32.6], [1.3, 1.7, 1.9], (_u, _v, p) => (Math.hypot(p.y - 46.6, p.z - 33.4) < 0.6 ? '#ffb060' : '#140c10'), 20), sweep([[s * 5, 48.4, 30.6], [s * 6.9, 48.2, 33], [s * 6.2, 46.8, 35.4]], 1, 0.5, '#d8ccbe', { nu: 10 }));
    all.add(surface((u, v) => { const w = Math.sin(Math.min(1, v * 1.1 + 0.12) * Math.PI) * 2.9; return [s * (6 + v * 9.6), 48.4 - v * 3 + (u - 0.5) * w * 1.5, 26.4 - v * 2 + Math.sin(u * Math.PI) * w * 0.5]; }, (u, v) => (u > 0.22 && u < 0.8 && v > 0.14 && v < 0.9 ? '#d8a89c' : '#e4d8cc'), 14, 18)); // orecchie
    all.add(tube([[s * 3.6, 50.6, 27], [s * 9.6, 52.6, 27], [s * 15, 54, 27.4], [s * 17.6, 58, 27.4], [s * 17, 62.6, 27]], [2.9, 2.7, 2.2, 1.6, 1.3], (_u, v) => (v < 0.1 ? '#a8926e' : v > 0.78 ? '#332a30' : Math.sin(v * 60) > 0.7 ? '#b8a078' : '#dccaa2'), { nv: 60 }));
    all.add(limb([s * 17, 61, 27], [s * 17, 66.4, 27], 1.8, 1.55, (u, v) => (Math.sin(u * 19) > 0.7 && v < 0.7 ? '#ffffff' : '#ffefc8')));
  }
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, long = i % 2 ? 2 : 3.6; all.add(sweep([[0, 46.8, 37.4], [Math.cos(a) * long * 0.5, 46.8 + Math.sin(a) * long * 0.5, 37.4 - Math.sin(a) * long * 0.45], [Math.cos(a) * long, 46.8 + Math.sin(a) * long, 37 - Math.sin(a) * long * 0.9]], 1.1, 0.1, '#a8323a', { nu: 6, nv: 10 })); } // la stella in fronte, come sulle maschere dei Boes
  all.add(surface((u, v) => { const a = u * Math.PI * 2; return [Math.sin(a) * 10.8, 40 + Math.cos(a) * 12.6, 18.4 + v * 3.4 - Math.cos(a) * 3]; }, (u, v) => (v < 0.2 || v > 0.8 ? '#4a2e1c' : Math.sin(u * 90) > 0.5 ? '#ffd06a' : '#8a2f2a'), 80, 8));
  for (const x of [-6.6, 0, 6.6]) all.add(tube([[x, 30 + Math.abs(x) * 0.5, 22.6], [x, 27 + Math.abs(x) * 0.5, 24], [x, 22 + Math.abs(x) * 0.5, 24.4]], [1.4, 2.7, 3.4], (_u, v) => (v > 0.86 ? '#6a4418' : v < 0.2 ? '#f0cc80' : '#c08a3c'), { metal: true }));
  all.add(sweep([[0, 40, -32], [0.6, 36, -36.4], [2 + swing * 2, 26, -36.6], [2 + swing * 3, 17, -35.6]], 1.7, 0.9, coat), sweep([[2 + swing * 3, 18, -35.6], [2.4 + swing * 3.4, 13, -36], [2 + swing * 4, 7, -35.4]], 1.4, 0.4, dark));
  return all;
}

// ---- capitolo III: la città delle maschere ----

/** Una maschera sul viso: legno liscio con gli occhi vuoti e la bocca chiusa. */
const mask = (y: number, z: number, color: string, mark: string) => {
  const g = new THREE.Group();
  g.add(ball([0, y, z], [5.7, 7.6, 3.6], (_u, _v, p) => {
    const x = Math.abs(p.x), h = p.y - y;
    if (Math.hypot((x - 2.4) / 1.5, (h - 1.6) / 0.9) < 1) return '#0d0a10';
    if (x < 1.8 && Math.abs(h + 3.9) < 0.45) return '#2a1c1c';
    if (Math.abs(x - 2.5) < 0.45 && h < 0 && h > -3) return mark;
    return h > 4.6 ? mark : color;
  }, 36), limb([0, y + 2, z + 2.8], [0, y - 1.4, z + 4.2], 0.8, 1.2, tone(color, 0.92)));
  return g;
};

/** Su Guvernadore: toga fino a terra, maschera d'oro senza bocca, lo specchio delle emozioni. */
export function governor(step: number): THREE.Group {
  const all = new THREE.Group(), sway = stride(step), gold = '#e0b050';
  all.add(robe(48, 9, 18, 15, (u, v) => { const f = Math.min(u, 1 - u); return f < 0.05 ? gold : f < 0.09 ? '#6a1f3a' : v > 0.93 ? gold : Math.sin(u * 94) > 0.4 ? '#4a1f42' : '#341530'; }));
  all.add(ball([0, 45, 0], [11.6, 8.6, 7.6], '#4a1f42'), surface((u, v) => { const a = (0.1 + u * 0.8) * Math.PI * 2; return [Math.sin(a) * (6 + v * 7), 48 + v * 15, Math.cos(a) * (5 + v * 6) - v * 3]; }, (u, v) => (v > 0.9 ? gold : Math.sin(u * 70) > 0.3 ? '#8a2f4a' : '#6a1f3a'), 40, 14)); // il collare a ventaglio
  all.add(ball([0, 57, 0], [5.4, 6.6, 5.6], '#1c1418'), ball([0, 57, 3], [6.2, 8.6, 4], (_u, _v, p) => { const x = Math.abs(p.x), h = p.y - 57; return Math.hypot((x - 2.6) / 1.9, (h - 1.4) / 0.7) < 1 ? '#140c14' : x < 0.5 && h > 2 ? '#9a6a20' : gold; }, 40, true), limb([0, 58.4, 6.4], [0, 54.6, 7.6], 0.9, 1.3, '#f0c868', true));
  for (const [x, h] of [[-5, 70], [-2.5, 75], [0, 79], [2.5, 75], [5, 70]]) all.add(limb([x * 0.7, 63, 0.4], [x * 1.5, h, -1], 1.5, 0.3, gold, true));
  for (const s of [-1, 1]) all.add(tube([[s * 6, 49, 0], [s * 12, 47, 0.6], [s * 15.4, 40, 5 + sway * s], [s * 9.6, 38, 13]], [4, 4.6, 4.8, 5.6], (u, v) => (v > 0.94 ? gold : v > 0.87 ? '#6a1f3a' : tone('#4a1f42', Math.sin(v * 24 + u * 6) > 0.5 ? 1.3 : 1)), { folds: 0.05, nv: 60 }), hand([s * 9, 38, 14], [s * 6, 39.6, 18], s, '#d8cfc6', 0.8, 1.15));
  all.add(ball([0, 40, 17], [8.4, 8.4, 1.6], gold, 34, true), ball([0, 40, 17.9], [6.8, 6.8, 1.4], (_u, _v, p) => (Math.sin(p.x * 0.8 + p.y * 1.1) > 0.4 ? '#d8c8ff' : '#8a6ad8'), 34, true)); // lo specchio
  return all;
}

/** Sa Caratza: la maschera di tutte le maschere, senza nessuno dietro. */
export function visage(): THREE.Group {
  const all = new THREE.Group(), wood = (_u: number, _v: number, p: THREE.Vector3) => {
    const x = Math.abs(p.x), h = p.y - 44;
    if (Math.hypot((x - 10) / 6, (h - 6) / (3.6 + (x - 10) * 0.12)) < 1) return Math.hypot((x - 10) / 2.4, (h - 6) / 2.4) < 1 ? '#fff0b0' : '#0d0714';
    if (Math.hypot(x / 10, (h + 16) / 5.4) < 1) return Math.sin(p.x * 1.9) > 0.55 ? '#efe4c8' : '#12080f';
    if (Math.abs(x - 10 - Math.sin(h * 0.4)) < 1.2 && h < 1 && h > -24) return '#ffc94a';
    if (Math.abs(p.x - 2 - Math.sin(h * 0.6) * 1.6) < 0.7 && h > 12) return '#b58cff';
    return Math.sin(p.y * 0.55 + Math.sin(p.x * 0.24) * 2) > 0.82 ? '#6a4632' : h > 22 ? '#8a2f35' : '#8f6244';
  };
  all.add(ball([0, 44, 0], [25, 33, 13], wood, 90), limb([0, 54, 11], [0, 36, 19], 2.6, 5, '#7d5238'));
  for (const s of [-1, 1]) {
    all.add(limb([s * 4, 59, 11.6], [s * 18, 56, 8.6], 2.4, 1.2, '#3a231a'), ball([s * 14, 36, 8], [5.4, 4.4, 4.4], '#a87450', 24));
    const horn: V3[] = [[s * 14, 70, -1], [s * 26, 76, -2], [s * 32, 86, -2], [s * 28, 96, -1]];
    all.add(sweep(horn, 5, 0.5, (_u, v) => (v > 0.76 ? '#2a1c1a' : Math.sin(v * 58) > 0.6 ? '#b09c70' : '#e4d4ac'), { nv: 60 }));
  }
  for (let i = 0; i < 11; i++) { const a = -1.5 + i * 0.3, x = Math.sin(a) * 23; all.add(limb([x, 26 + Math.abs(x) * 0.4, -4], [x * 1.25 + Math.sin(i * 3) * 4, 4 + (i % 3) * 4, -8], 2.6, 0.4, i % 2 ? '#8a2f35' : '#33284c')); } // i nastri
  ([[-34, 60, '#efe8dc'], [35, 50, '#c9b8a8'], [-31, 28, '#d9b25c'], [31, 22, '#efe8dc']] as const).forEach(([x, y, c]) => { const m = mask(0, 0, c, '#8a2f35'); m.position.set(x, y, -6); m.rotation.z = x * 0.012; all.add(m); }); // i volti rubati
  return all;
}

// ---- capitolo IV: il laghetto tra le vigne ----

/** S'Annegau: chi è rimasto a cercare qualcuno in fondo all'acqua, e l'acqua gli è cresciuta addosso. */
export function reeds(step: number): THREE.Group {
  const all = new THREE.Group(), swing = stride(step), go = step > 0;
  const mud: Paint = (u, v, p) => { // fango scuro e lucido, con l'alga che cola a strisce
    const run = Math.sin(u * 44 + Math.sin(p.y * 0.35) * 1.3), clot = Math.sin(p.y * 1.2 + p.x * 1.7) * Math.sin(p.x * 0.9 - p.y * 0.6);
    return run > 0.78 ? '#8fae58' : run > 0.35 ? '#5a7a48' : clot > 0.6 ? '#2a4440' : v > 0.9 ? '#2a3a30' : '#3c5a50';
  };
  const weed = (at: V3, long: number, k: number) => all.add(sweep([at, [at[0] * 1.05 + Math.sin(k) * 0.6, at[1] - long * 0.5, at[2] + 0.5], [at[0] * 1.02 + swing * 0.8, at[1] - long, at[2] - 0.2]], 0.75, 0.15, k % 3 ? '#7f9a4a' : '#4f7a58', { nu: 7, flat: 0.5 }));
  for (const s of [-1, 1]) {
    const z = swing * s * 5.5, lift = go ? Math.max(0, -swing * s) * 2.5 : 0, top: V3 = [s * 4.4, 27, 0], foot: V3 = [s * 6, 3 + lift, z], knee = bend(top, foot, 12.6, 12.6, [s * 0.3, 0, 1]);
    all.add(tube([top, knee, foot], [5.4, 4.4, 3.2], mud, { folds: 0.05 }), tube([[s * 6, 2.4 + lift, z - 1.6], [s * 6.2, 2.2 + lift, z + 2.4], [s * 6.8, 1.3 + lift, z + 6.4]], [2.8, 3, 1.4], '#2a3a30'));
    // braccia lunghe d'annegato, gonfie d'acqua, con le mani palmate
    const wrist: V3 = [s * 17, 20.6, 9 - swing * s * 4];
    all.add(tube([[s * 6, 46.6, 0], [s * 12, 44, 0.6], [s * 16.6, 33, 4], wrist], [4.6, 4.6, 3.8, 2.5], mud, { folds: 0.07 }));
    for (let i = 0; i < 4; i++) all.add(sweep([wrist, [s * (15.6 + i * 1.7), 15.6, 12.4 - swing * s * 4], [s * (14.6 + i * 2.3), 10.4 + Math.abs(i - 1.5) * 0.8, 13.4 - swing * s * 4]], 1.05, 0.2, '#9fc4a8', { nu: 9 }));
    all.add(surface((u, v) => [s * (15.6 + u * 5), 18.6 - v * 5 + Math.sin(u * Math.PI * 3) * 0.5, 11.4 + v * 1.4 - swing * s * 4], '#5f8a78', 10, 6));
    for (let i = 0; i < 6; i++) weed([s * (11 + i * 1), 43.6 - i * 3.6, 3.4 + i * 0.5], 9 + (i % 3) * 2, i);
  }
  all.add(loft([[50, 4, 3.6], [47, 9.4, 6.6], [41, 11.8, 8.6, 0.8], [33, 11, 8.6, 1], [26, 11.4, 8.4, 0.4], [17, 13, 9.4, 0]], mud, { folds: 9, depth: 0.12, nu: 110, nv: 60 }));
  // il viso: pallido, gonfio, con le orbite nere e la bocca che cola acqua
  all.add(surface((u, v) => {
    const a = (u - 0.5) * Math.PI * 2, b = v * Math.PI, x = Math.sin(a) * Math.sin(b) * 6, y = Math.cos(b) * 7, k = Math.cos(a) * Math.sin(b), dent = k > 0 ? 1.7 * Math.exp(-(((Math.abs(x) - 2.6) / 1.5) ** 2) - (((y - 0.8) / 1.3) ** 2)) + 1.3 * Math.exp(-((x / 1.6) ** 2) - (((y + 3.4) / 1.4) ** 2)) : 0;
    return [x, 55 + y, 3.4 + k * 6 - dent];
  }, (u, v, p) => {
    const x = Math.abs(p.x), y = p.y - 55;
    if (p.z < 5) return mudOf(u, v, p);
    const eye = Math.hypot((x - 2.6) / 1.7, (y - 0.8) / 1.35), jaw = Math.hypot(p.x / 1.7, (y + 3.5) / 1.6);
    if (eye < 0.6) return '#e4fff4';
    if (eye < 1 || jaw < 1) return '#0c1a1c';
    if (x < 1.2 && y < -4.6) return '#8fe0d8';
    return y > 3.6 || x > 5 ? mudOf(u, v, p) : Math.sin(p.x * 2 + p.y * 1.3) > 0.8 ? '#7fa898' : '#a4c4b0';
  }, 80, 60));
  for (let i = 0; i < 15; i++) { const a = -2.9 + i * 0.415; if (Math.abs(a) < 0.55) { all.add(sweep([[Math.sin(a) * 4, 61, 4], [Math.sin(a) * 6, 58.6, 9], [Math.sin(a) * 9, 53, 8.8]], 1, 0.15, '#4f7a58', { nu: 8, flat: 0.5 })); continue; } all.add(sweep([[Math.sin(a) * 3, 61.4, 3 + Math.cos(a) * 3], [Math.sin(a) * 7.4, 55, 3 + Math.cos(a) * 6.8], [Math.sin(a) * 8.6, 44 - (i % 3) * 3, 3 + Math.cos(a) * 7]], 1.5, 0.3, i % 3 ? '#4f7a58' : '#86a050', { nu: 8, flat: 0.6 })); } // capelli d'alga
  for (let i = 0; i < 13; i++) { // canne e giunchi cresciuti sulla schiena
    const a = i * 2.4, x = Math.sin(a) * 8.6, z = -4 - (i % 4) * 1.4, h = 64 + (i * 7) % 15;
    all.add(sweep([[x * 0.8, 40, z], [x * 1.05, 54, z - 2], [x * 1.6 + Math.sin(i + swing) * 0.9, h, z - 3]], 0.9, 0.35, i % 3 ? '#8fa050' : '#c4b468', { nu: 8 }));
    if (i % 3 === 0) all.add(sweep([[x * 1.4, h - 9, z - 2.8], [x * 1.5, h - 5, z - 3], [x * 1.58, h - 1, z - 3]], 1.5, 1.4, '#7a4a28', { nu: 12 }));
  }
  for (const [x, y, z] of [[-6, 44, 8.4], [5, 37, 10], [-4, 29, 10], [8, 27, 8]] as V3[]) { // ninfee, e un fiore
    all.add(surface((u, v) => { const a = 0.3 + u * 5.7, r = v * 2.7; return [x + Math.sin(a) * r, y + Math.cos(a) * r * 0.8, z + 1 - v * 0.6]; }, (_u, v) => (v > 0.85 ? '#5f8a3a' : '#8fbe50'), 22, 6));
    if (x < 0) for (let i = 0; i < 5; i++) { const a = i * 1.26; all.add(ball([x + Math.sin(a) * 0.9, y + Math.cos(a) * 0.9, z + 1.6], [0.8, 0.8, 0.5], i % 2 ? '#ffd8e4' : '#f0a0bc', 8)); }
  }
  return all;
}
const mudOf = (_u: number, _v: number, p: THREE.Vector3) => (Math.sin(p.x * 2 + p.y) > 0.4 ? '#5a7a48' : '#2f4a42');

/** Su Maimone, guardiano dell'acqua: un bronzetto nuragico alto come una casa, con quattro occhi e quattro braccia. */
export function bronze(): THREE.Group {
  const all = new THREE.Group();
  const cast = (u: number, v: number, p: THREE.Vector3) => (Math.sin(p.y * 0.5 + p.x * 0.7) * Math.sin(p.x * 0.4 - p.y * 0.23) > 0.62 ? '#5fae94' : Math.sin(u * 30 + v * 17) > 0.8 ? '#e0b060' : '#a87434');
  const metal = (a: V3, b: V3, ra: number, rb: number, c: Paint = cast) => all.add(limb(a, b, ra, rb, c, true));
  for (const s of [-1, 1]) {
    metal([s * 6, 34, 0], [s * 7, 4, 0], 5.4, 4, (_u, v) => (Math.sin(v * 44) > 0.55 ? '#6a4418' : '#b8843c')); // schinieri a fasce
    all.add(ball([s * 7, 2.4, 2.6], [4.4, 2.6, 7], cast, 20, true));
  }
  all.add(surface((u, v) => { const a = u * Math.PI * 2, r = 9.6 + v * 4; return [Math.sin(a) * r, 46 - v * 20, Math.cos(a) * r * 0.72]; }, (u, v) => (v > 0.88 ? '#e0b060' : Math.sin(u * 82) > 0.2 ? '#8a5a26' : '#b07c38'), 60, 16, true));
  all.add(ball([0, 53, 0], [12.4, 13, 8], (u, v, p) => (p.z > 0 && Math.sin(p.y * 1.5) > 0.35 && Math.abs(p.x) < 8 ? '#e6bc6c' : cast(u, v, p)), 40, true)); // corazza a strisce
  metal([0, 62, 0], [0, 69, 0.6], 4, 3.8);
  all.add(ball([0, 75, 0.6], [6.6, 9, 6.6], cast, 36, true));
  for (const s of [-1, 1]) for (const y of [77.6, 73.4]) all.add(ball([s * 2.8, y, 6.4], [2, 1.5, 1.2], '#6a4418', 16, true), ball([s * 2.8, y, 7.3], [1.1, 0.9, 0.7], '#a8fff0', 12)); // quattro occhi
  metal([0, 78, 6.4], [0, 70.6, 8.8], 1, 1.7);
  metal([-2.2, 68.4, 6.2], [2.2, 68.4, 6.2], 0.6, 0.6, '#4a2c10');
  all.add(ball([0, 80, 0], [7.6, 6, 7.6], '#c08c40', 30, true)); metal([0, 80, 7], [0, 88, 0], 1.6, 1.2, '#e0b060'); // elmo crestato
  for (const s of [-1, 1]) {
    const horn: V3[] = [[s * 5, 83, 1], [s * 13, 88, 3], [s * 19, 99, 5], [s * 20, 113, 4]];
    all.add(sweep(horn, 2.7, 0.9, (_u, v) => (Math.sin(v * 50) > 0.7 ? '#e6bc6c' : '#c08a40'), { metal: true, nv: 60 }));
    all.add(ball([s * 20, 114.6, 4], [2.6, 2.6, 2.6], '#e6bc6c', 16, true));
    metal([s * 11, 60, 1], [s * 21, 49, 5], 4.2, 3.4); metal([s * 21, 49, 5], [s * 19, 41, 15], 3.4, 2.6); // braccia basse, con gli scudi
    all.add(ball([s * 19, 41, 18], [10.4, 10.4, 2.4], (_u, _v, p) => { const d = Math.hypot(p.x - s * 19, p.y - 41); return d < 2.4 ? '#f0cc80' : Math.sin(d * 1.9) > 0.3 ? '#b07c38' : '#5fae94'; }, 40, true), ball([s * 19, 41, 21], [2.4, 2.4, 2], '#f0cc80', 14, true));
    metal([s * 10, 64, -1], [s * 22, 70, 0], 4, 3.2); metal([s * 22, 70, 0], [s * 26, 82, 4], 3.2, 2.5); // braccia alte, con le spade
    metal([s * 23.6, 82, 4.6], [s * 29, 84, 4.6], 1.1, 1.1, '#6a4418'); metal([s * 26.3, 83, 4.6], [s * 31, 108, 5], 2, 0.3, '#d8c08a');
  }
  return all;
}

/** S'Abba Muda: l'acqua che non restituisce nessuno. Dentro si muovono i volti di chi è rimasto. */
export function water(): THREE.Group {
  const all = new THREE.Group();
  const deep = (u: number, v: number, p: THREE.Vector3) => { const w = Math.sin(u * 44 + v * 16 + Math.sin(v * 11) * 2); return Math.sin(p.x * 5.1) * Math.sin(p.y * 4.3 + p.z) > 0.965 ? '#ffffff' : w > 0.86 ? '#bff4f4' : w > 0.45 ? '#3f8fae' : p.y < 12 ? '#2a6a8a' : '#173f66'; };
  all.add(surface((u, v) => { const a = u * Math.PI * 2, r = 13 + Math.sin(v * 5.2) * 4 + v ** 5 * 17 + Math.sin(a * 5 + v * 9) * 1.3; return [Math.sin(a) * r, 74 * (1 - v) + 0.5, Math.cos(a) * r * 0.8]; }, deep, 110, 70, true));
  all.add(ball([0, 76, 1], [13.4, 15, 11.4], deep, 60, true));
  const visage = (x: number, y: number, z: number, k: number, pale: string) => { // un volto che affiora
    all.add(ball([x, y, z], [4.6 * k, 6 * k, 2.6 * k], (_u, _v, p) => { const dx = Math.abs(p.x - x) / k, h = (p.y - y) / k; return Math.abs(h - 1 + ((dx - 1.9) / 1.5) ** 2 * -0.7 + 0.5) < 0.42 && Math.abs(dx - 1.9) < 1.4 ? '#1a3a58' : dx < 0.6 && h < 1 && h > -1.8 ? '#ffffff' : Math.hypot(dx / 4.6, h / 6) > 0.86 ? '#7fc4d0' : pale; }, 40)); // occhi chiusi, e nessuna bocca
  };
  visage(0, 77, 10, 1.75, '#dff6f4');
  for (const [x, y, z, k] of [[-8, 52, 11, 0.95], [7, 44, 12, 1], [-4, 31, 12, 0.85], [11, 25, 12, 0.8], [-13, 19, 13, 0.85]]) visage(x, y, z, k, '#8fc8d0');
  all.add(surface((u, v) => { // l'onda che le fa da cappuccio, e sta sempre per rompersi
    const a = (0.16 + u * 0.68) * Math.PI * 2, b = v * Math.PI * 0.62, r = Math.sin(b) * (18 + Math.sin(u * 26) * 1.2);
    return [Math.sin(a) * r, 78 + Math.cos(b) * 21 + Math.sin(u * 17) * (1 - v) * 1.5, Math.cos(a) * r * 0.9 + (1 - v) * 7 - 1];
  }, (u, v, p) => (u < 0.05 || u > 0.95 || Math.sin(u * 60 + v * 14) > 0.86 ? '#e8ffff' : Math.sin(u * 60 + v * 14) > 0.4 ? '#4a9ab8' : deep(u, v, p)), 70, 40, true));
  for (let i = 0; i < 8; i++) { const a = -1.3 + i * 0.37; all.add(ball([Math.sin(a) * 19, 88 + Math.cos(a) * 13 + (i % 3) * 3, 5], [1.5, 2.2, 1.5], '#bff4f4', 10, true)); } // spruzzi
  for (const s of [-1, 1]) {
    const arm: V3[] = [[s * 11, 62, 3], [s * 26, 60, 7], [s * 34, 46, 13], [s * 28, 34, 21]];
    all.add(sweep([[s * 5, 60, 1], ...arm], 7.4, 2.4, deep, { metal: true, folds: 0.05, nv: 70 }));
    for (let i = 0; i < 4; i++) all.add(sweep([[s * 28.6, 35, 20.4], [s * (23 + i * 3.6), 30, 25.4], [s * (20 + i * 5), 20 + Math.abs(i - 1.5) * 1.8, 26]], 1.8, 0.25, '#a8f0f4', { metal: true, nu: 10 }));
  }
  return all;
}

// ---- capitolo V: l'isola senza vento ----

/** Una pupia de filu: una bambola di lana grande come una persona, mossa da fili che salgono nel nulla. */
export function pupia(step: number): THREE.Group {
  const all = new THREE.Group(), sway = flap(step, -1, 1);
  const wool: Paint = (u, v, p) => { const w = Math.sin(v * 58 + u * 7); return Math.sin(p.x * 2.1 + p.y * 1.3) * Math.sin(p.y * 0.9 - p.z) > 0.8 ? '#a8323a' : w > 0.55 ? '#fff8e6' : w < -0.6 ? '#a8977c' : '#dccdae'; };
  all.add(surface((u, v) => { const a = u * Math.PI * 2, r = 5.4 + v ** 0.8 * 8.4 + Math.sin(a * 9) * 0.8 * v; return [Math.sin(a) * r + sway * v * 2.4, 34 - v * (22 + Math.sin(a * 6 + sway) * 3 * v), Math.cos(a) * r * 0.85]; }, (u, v) => (v > 0.88 ? '#6a1f2c' : v > 0.6 && v < 0.68 ? '#ffd06a' : Math.sin(u * 76) > 0.35 ? '#c23a44' : '#982a38'), 80, 26)); // la gonnella rossa
  all.add(ball([0, 39, 0], [6.6, 8.6, 5.6], wool, 40), limb([0, 33, 0], [0, 34.6, 0], 6.4, 6.4, '#ffd06a'), ball([sway, 54, 1], [8.2, 8.6, 7.4], wool, 46));
  all.add(limb([-4, 38, 5], [3, 44, 4.6], 0.5, 0.5, '#6a1f2c'), limb([-3, 43, 5], [3, 37.6, 5], 0.5, 0.5, '#6a1f2c')); // la cucitura sul petto
  const x0 = sway;
  all.add(ball([x0 - 3.1, 55, 7.6], [2.1, 2.1, 1], (_u, _v, p) => (Math.hypot(p.x - x0 + 3.1, p.y - 55) < 0.7 ? '#fff2c0' : '#1c1420'), 18), ball([x0 + 3.1, 55, 7.6], [1.7, 1.7, 1], (_u, _v, p) => (Math.hypot(p.x - x0 - 3.1, p.y - 55) < 0.6 ? '#fff2c0' : '#2f4a6a'), 18)); // due bottoni diversi
  for (let i = 0; i < 5; i++) all.add(limb([x0 - 3 + i * 1.5, 50.8 - Math.sin(i / 4 * Math.PI) * 0.9, 7.8], [x0 - 3 + i * 1.5, 49.2 - Math.sin(i / 4 * Math.PI) * 0.9, 7.6], 0.32, 0.32, '#6a1f2c')); // la bocca cucita
  for (let i = 0; i < 16; i++) { const a = -2.5 + i / 15 * 5; all.add(limb([x0 + Math.sin(a) * 5, 60.6 + Math.cos(a), -1], [x0 + Math.sin(a) * 9.6, 49 + Math.cos(i * 2) * 3, -2 - Math.cos(a) * 3], 1.5, 0.7, i % 2 ? '#7a4a2a' : '#96602f')); } // capelli di lana
  for (const s of [-1, 1]) {
    const up = s * sway > 0 ? 7 : 0, hand: V3 = [s * 17, 41 + up, 7];
    all.add(limb([s * 6, 45, 0], [s * 12.6, 38 + up * 0.5, 3], 3, 2.6, wool), limb([s * 12.6, 38 + up * 0.5, 3], hand, 2.6, 2.1, wool), ball(hand, [2.7, 2.7, 2.7], '#fff8e6', 16));
    for (let i = -1; i <= 1; i++) all.add(limb(hand, [s * (20 + i), 33 + up + Math.abs(i) * 2, 9 + i * 2], 0.7, 0.3, '#dccdae'));
    all.add(limb([s * 4 + sway, 15, 0], [s * 4.6 + sway * 2.6, 3, 1 + s * sway], 2.2, 1.7, wool), ball([s * 4.8 + sway * 2.8, 2.4, 2.4 + s * sway], [2.3, 1.7, 3.2], '#3a2430', 14));
    all.add(limb(hand, [s * 13, 88, -2], 0.36, 0.36, '#fff2c0', true));
  }
  all.add(limb([x0, 62, 0], [0, 88, -2], 0.42, 0.42, '#fff2c0', true));
  return all;
}

/** Càvuru de relitu: un granchio che ha preso per guscio la chiglia di una barca, con il filo annodato addosso. */
export function crab(step: number): THREE.Group {
  const all = new THREE.Group(), swing = stride(step);
  const shell: Paint = (_u, _v, p) => (Math.sin(p.x * 1.9 + p.y) * Math.sin(p.z * 1.7 + p.y * 2.1) > 0.72 ? '#ffb27a' : p.y < 13 ? '#a8472e' : Math.sin(p.x * 0.8) > 0.8 ? '#e87a46' : '#c85a36');
  const plank: Paint = (u, v, p) => (Math.sin(p.y * 1.55) > 0.86 ? '#2c2a30' : p.y > 33 && p.y < 37 ? '#e8dcc0' : Math.sin(u * 40 + p.x) * Math.sin(v * 31) > 0.72 ? '#6f8f7a' : Math.sin(p.x * 0.5 + p.y) > 0.5 ? '#3f7a94' : '#2f6480');
  all.add(ball([0, 16, 2], [20, 8.4, 14], shell, 44));
  all.add(surface((u, v) => { const a = u * Math.PI * 2, b = v * Math.PI * 0.52, sharp = 1 + Math.abs(Math.sin(a)) ** 6 * 0.22; return [Math.sin(a) * Math.sin(b) * 25 * sharp, 17 + Math.cos(b) * 27, Math.cos(a) * Math.sin(b) * 15 - 3]; }, plank, 80, 44)); // la barca rovesciata
  all.add(limb([-30, 18, -3], [30, 18, -3], 1.7, 1.7, '#8a5a34'), limb([-20, 40, -3], [20, 40, -3], 1.4, 1.4, '#8a5a34'), limb([8, 40, -4], [15, 63, -8], 1.6, 1.1, '#7a5236')); // un moncone d'albero
  all.add(surface((u, v) => [15 - u * 15 + v * 2, 61 - u * 8 - v * (12 + Math.sin(u * 9) * 3), -8 + Math.sin(u * 8 + v * 4) * 1.6], (u) => (Math.sin(u * 20) > 0 ? '#e8dcc0' : '#c25040'), 24, 16)); // uno straccio di vela
  for (const s of [-1, 1]) {
    all.add(limb([s * 5, 20, 14], [s * 6, 27.5, 18], 1.1, 0.9, '#e87a46'), ball([s * 6, 28.6, 18.4], [2.5, 2.5, 2.5], (_u, _v, p) => (Math.hypot(p.x - s * 6, p.y - 28.4) < 1.1 && p.z > 18.4 ? '#1a1016' : '#fff0b0'), 20));
    for (let i = 0; i < 3; i++) { const z = 7 - i * 8, k = swing * (i % 2 ? 1 : -1) * s * 2.6; all.add(limb([s * 17, 15, z], [s * 30, 21 + k, z + k], 2.6, 2.1, shell), limb([s * 30, 21 + k, z + k], [s * 36.5, 1, z + 2 + k * 1.5], 2.1, 0.6, '#a8472e')); }
    const big = s > 0 ? 1.32 : 1, y = 21 + swing * s * 2;
    all.add(limb([s * 16, 17, 10], [s * 27, y, 18], 3.4, 3, shell), ball([s * 29, y + 3, 22], [6 * big, 7.6 * big, 4.8 * big], shell, 30));
    all.add(limb([s * 31, y + 7 * big, 22], [s * 26, y + 18 * big, 24], 3.2 * big, 0.6, '#e87a46'), limb([s * 25.6, y + 5 * big, 23], [s * 21.4, y + 15 * big, 25], 2.4 * big, 0.5, '#ffd0a0'));
  }
  for (let i = 0; i < 9; i++) { const a = i * 0.7; all.add(limb([Math.sin(a) * 24, 23 + (i % 4) * 4, 11 * Math.abs(Math.cos(a)) - 1], [Math.sin(a + 2.1) * 21, 30 - (i % 3) * 5, 13 * Math.abs(Math.cos(a + 2.1)) + 1], 0.42, 0.42, '#fff2c0', true)); }
  return all;
}

/** Sa Filonzana: la vecchia di Ottana, gobba e vestita di nero, con la maschera di legno, il fuso e le forbici. */
export function spinner(): THREE.Group {
  const all = new THREE.Group(), top = new THREE.Group(), thread = '#fff2c0', sleeve: Paint = (u, v) => (v > 0.93 ? '#c9a24a' : tone('#3a3050', Math.sin(v * 26 + u * 7) > 0.5 ? 1.25 : 0.9));
  const cloth: Paint = (u, v) => (v > 0.95 ? '#c9a24a' : v > 0.89 ? '#5a1f34' : Math.sin(u * 96) > 0.35 ? '#352c42' : '#1c1726');
  all.add(robe(44, 10.5, 23, 17, cloth), surface((u, v) => { const a = (u - 0.5) * 0.9; return [Math.sin(a) * (9 + v * 8), 42 - v * 33, Math.cos(a) * (9.4 + v * 8.6)]; }, (u, v) => (v > 0.9 ? '#c9a24a' : Math.sin(u * 22) * Math.sin(v * 20) > 0.55 ? '#8f2f45' : '#43324f'), 26, 24)); // il grembiule
  top.add(ball([0, 12, 0], [13.4, 15, 11], '#211b2c'), ball([0, 21, -8], [12.6, 12, 11], '#262032')); // la gobba
  top.add(surface((u, v) => { const a = u * Math.PI * 2, r = 6 + v * 14; return [Math.sin(a) * r, 28 - v * (22 + Math.cos(a * 11) * 1.6), Math.cos(a) * r * 0.92 - 1]; }, (u, v) => (v > 0.94 ? '#ffd06a' : v > 0.7 && Math.sin(u * 70) * Math.sin(v * 50) > 0.45 ? '#c2404a' : Math.sin(u * 62) > 0.5 ? '#3d3350' : '#282035'), 80, 26)); // lo scialle
  top.add(ball([0, 33, 6], [7.4, 9.6, 6], (_u, _v, p) => { // la maschera di pero selvatico
    const x = Math.abs(p.x), h = p.y - 33;
    if (Math.hypot((x - 3) / 2, (h - 1.8 + x * 0.14) / 1.05) < 1) return Math.hypot(x - 3, h - 1.5) < 0.75 ? '#fff6c8' : '#0c080e';
    if (Math.abs(h + 5.4 + x * 0.22) < 0.6 && x < 3.6) return '#120a0e';
    return Math.sin(h * 2.3 + Math.sin(x * 0.9) * 1.6) > 0.74 ? '#5a3624' : h > 4.6 ? '#8a5a3e' : '#a86e4a';
  }, 56), limb([0, 35, 11], [0, 28.6, 17.4], 1.5, 2, '#b47a52'), limb([0, 26, 10], [0, 22.6, 13.4], 2.6, 1.5, '#a06a46'), ball([3.4, 29.6, 11], [1, 1, 1], '#3a2218', 10));
  for (const s of [-1, 1]) top.add(limb([s * 1.4, 37.4, 11.4], [s * 5.4, 37.8, 9.4], 1, 0.6, '#d8d4d0'));
  top.add(hood(34.6, 9.6, 16, (_u, v) => (v > 0.93 ? '#ffd06a' : '#17131f')));
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) top.add(limb([s * (5 + i * 0.7), 40 - i, 8 - i], [s * (8 + i), 20 - i * 3, 9 - i], 0.9, 0.3, i % 2 ? '#a8a4b0' : '#e4e0e6'));
  top.position.y = 42; top.rotation.x = 0.26;
  all.add(top);
  // braccio sinistro: la conocchia con la lana; braccio destro: le forbici
  all.add(tube([[-8, 63, 5], [-15, 60, 8], [-22.6, 52, 15], [-21, 55.4, 23]], [5.4, 5.2, 4.4, 3.4], sleeve, { folds: 0.06 }), hand([-20.8, 56.6, 24], [-22, 58, 27], -1, '#c4a08a', 1.1, 1.5));
  all.add(limb([-19, 28, 24], [-25, 90, 21], 1.1, 0.9, '#8a5a34'), ball([-25, 84, 21], [6.6, 11, 6.6], (u, v) => (Math.sin(v * 44 + u * 12) > 0.3 ? '#ffffff' : '#d8d0c4'), 36), limb([-24.6, 77, 21], [-24.8, 78.6, 21], 5.6, 5.6, '#c2404a'));
  all.add(tube([[8, 63, 5], [15, 60, 8], [23.6, 53, 15], [26.6, 46, 23]], [5.4, 5.2, 4.4, 3.4], sleeve, { folds: 0.06 }), hand([26.8, 45, 24.4], [27, 42, 27.6], 1, '#c4a08a', 1.1, 1.5));
  for (const s of [-1, 1]) {
    const ring = (i: number): V3 => { const a = i / 10 * Math.PI * 2; return [27 + s * 3.6 + Math.cos(a) * 3, 39 + Math.sin(a) * 3.6, 27]; };
    for (let i = 0; i < 10; i++) all.add(limb(ring(i), ring(i + 1), 0.8, 0.8, '#8a94a8', true));
    all.add(limb([27 + s * 1.6, 42.6, 27], [27 - s * 1, 49, 28], 1.4, 1.7, '#8a94a8', true), limb([27 - s * 1, 49, 28], [27 + s * 8, 76, 30], 2.4, 0.3, '#e6ecf6', true));
  }
  // il filo che va dalla conocchia al fuso, e quelli di tutti gli altri
  all.add(limb([-24, 74, 25], [-6, 45, 27], 0.45, 0.45, thread, true), limb([-6, 45, 27], [-6, 22, 27], 0.4, 0.4, thread, true), limb([-6, 25, 27], [-6, 12, 27], 0.9, 0.9, '#8a5a34'), ball([-6, 19, 27], [3.2, 4.4, 3.2], '#fff8e6', 20), limb([-6, 14, 27], [-6, 13, 27], 4, 4, '#8a5a34'));
  for (let i = 0; i < 13; i++) { const a = -1.25 + i / 12 * 2.5; all.add(limb([Math.sin(a) * 9, 66 + Math.cos(a) * 6, -10], [Math.sin(a) * 46, 68 + Math.cos(a) * 44, -15], 0.36, 0.28, i % 4 === 1 ? '#ff8a8a' : i % 4 === 3 ? '#9fe8f0' : thread, true)); }
  return all;
}

/** Su Telargiu: il telaio che ha imparato a decidere da solo. Nel panno teso si apre un volto. */
export function loom(): THREE.Group {
  const all = new THREE.Group();
  const wood: Paint = (u, v, p) => (Math.sin(p.y * 0.7 + p.x * 0.9 + Math.sin(p.y * 0.2) * 3) > 0.82 ? '#3a2218' : Math.sin(u * 19 + v * 8) > 0.7 ? '#a86a3c' : '#7a4a2a');
  const beam = (a: V3, b: V3, r: number) => all.add(limb(a, b, r, r, wood));
  for (const s of [-1, 1]) {
    beam([s * 31, 2, 0], [s * 28, 100, -2], 4.6); beam([s * 31, 4, -14], [s * 31, 4, 14], 4);
    all.add(ball([s * 28, 102, -2], [6, 6, 6], (_u, _v, p) => (Math.hypot(p.x - s * 28, p.y - 102) < 2 ? '#fff2c0' : '#8a5230'), 26));
    const horn: V3[] = [[s * 28, 104, -2], [s * 39, 113, -1], [s * 42, 126, 2]];
    horn.slice(1).forEach((p, i) => all.add(limb(horn[i], p, 3.4 - i, 2.4 - i * 1.6, i ? '#e8dcc0' : '#8a5230')));
  }
  beam([-37, 95, -1], [37, 95, -1], 5); beam([-36, 17, 1], [36, 17, 1], 5); beam([-32, 84, 3], [32, 84, 3], 2);
  // il panno: rosso e nero come i tappeti sardi, con un volto tessuto
  all.add(surface((u, v) => [(u - 0.5) * 52, 91 - v * 71, 2 + Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 11], (_u, _v, p) => {
    const x = Math.abs(p.x), h = p.y - 58;
    if (Math.hypot((x - 10.5) / 6.6, (h - 5 + (x - 10.5) * 0.24) / 4.4) < 1) return Math.hypot((x - 10.5) / 2.4, (h - 5) / 3) < 1 ? '#fff6c8' : '#100a14';
    if (x < 14 && Math.abs(h + 14 + Math.cos(x * 0.16) * 3) < 3.4) return Math.sin(p.x * 1.7) > 0.1 ? '#fff2c0' : '#100a14';
    if (x < 2.2 && h < 3 && h > -7) return '#ffd06a';
    if (h > 25 || h < -29 || x > 23.4) return Math.sin(p.x * 1.2) * Math.sin(p.y * 1.2) > 0 ? '#ffd06a' : '#1c1420';
    const lozenge = (Math.abs(((p.x + 60) % 9) - 4.5) + Math.abs(((p.y + 60) % 9) - 4.5));
    return lozenge < 1.7 ? '#ffd06a' : lozenge < 3.2 ? '#1f3a4a' : Math.sin(p.y * 2.4) > 0.3 ? '#a8283a' : '#8a1f30';
  }, 130, 150));
  for (let i = 0; i < 25; i++) { const x = -26 + i * 2.17; all.add(limb([x, 95, 1], [x, 88, 3], 0.4, 0.4, '#fff2c0', true), limb([x, 20, 3], [x + Math.sin(i * 2.3) * 2.4, 1 + (i * 5) % 8, 7 + (i % 3)], 0.6, 0.3, i % 3 ? '#fff2c0' : '#ff8a8a', true)); } // l'ordito e le frange
  for (const s of [-1, 1]) { // le braccia: matasse che reggono spola e pettine
    const arm: V3[] = [[s * 29, 74, 4], [s * 44, 70, 8], [s * 50, 54, 16]];
    for (let k = 0; k < 3; k++) arm.slice(1).forEach((p, i) => all.add(limb([arm[i][0], arm[i][1] + Math.sin(k * 2) * 1.6, arm[i][2] + Math.cos(k * 2) * 1.6], [p[0], p[1] + Math.sin(k * 2 + 1) * 1.6, p[2] + Math.cos(k * 2 + 1) * 1.6], 2, 1.8, (u, v) => (Math.sin(v * 40 + u * 10) > 0 ? '#fff2c0' : '#c2404a'))));
    if (s < 0) all.add(limb([-50, 68, 18], [-50, 54, 18], 0.6, 4.4, '#a86a3c'), limb([-50, 54, 18], [-50, 38, 18], 4.4, 0.4, '#c8894f'), ball([-50, 54, 21.6], [2, 4.6, 1.4], '#ff8a8a', 16)); // la spola
    else { all.add(limb([40, 53, 18], [60, 53, 18], 2.6, 2.6, wood)); for (let i = 0; i < 8; i++) all.add(limb([41 + i * 2.6, 52, 18], [41 + i * 2.6, 36, 19], 0.9, 0.3, '#e6ecf6', true)); } // il pettine
  }
  for (let i = 0; i < 12; i++) { const a = -1.2 + i / 11 * 2.4; all.add(limb([Math.sin(a) * 25, 96, -4], [Math.sin(a) * 54, 104 + Math.cos(a) * 26, -9], 0.4, 0.3, i % 3 ? '#fff2c0' : '#9fe8f0', true)); }
  return all;
}

// ---- capitolo VI: il santuario dimenticato ----

/** Ammutadori: il demone che si siede sul petto di chi dorme. Accovacciato, pesante, con una pila di berrette rosse. */
export function nightmare(step: number): THREE.Group {
  const all = new THREE.Group(), sway = flap(step, -1, 1), skin: Paint = (u, v, p) => (Math.sin(p.x * 1.9 + Math.sin(p.y * 1.1) * 1.4) * Math.sin(p.y * 1.5 + p.z) > 0.86 ? '#8094d0' : Math.sin(u * 30 + v * 22) > 0.7 ? '#35407a' : p.y < 14 ? '#35407a' : '#5463a8');
  all.add(ball([0, 19, 0], [14, 14, 11], skin, 40), ball([0, 14, 8], [9.4, 8.6, 6], (_u, _v, p) => (Math.sin(p.y * 2.4) > 0.7 ? '#7f8cc8' : '#a0aadc'), 30)); // il pancione
  all.add(ball([sway * 0.8, 35, 5], [10.6, 8.8, 9], skin, 44));
  for (const s of [-1, 1]) {
    all.add(ball([s * 4 + sway * 0.8, 36.6, 12.2], [3.5, 2.7, 1.8], (_u, _v, p) => { const d = Math.hypot(p.x - s * 4 - sway * 0.8, p.y - 36.2); return d < 0.95 ? '#1a0f2c' : d < 2 ? '#ffd84a' : '#fff4c0'; }, 26));
    all.add(surface((u, v) => { const a = u * Math.PI; return [s * 4 + sway * 0.8 + Math.cos(a) * 3.9, 37 + Math.sin(a) * 3 - v * 0.6, 12.4 + Math.sin(a) * 0.6 + v * 1.2]; }, '#35407a', 18, 5)); // palpebre pesanti
    all.add(limb([s * 9, 37, 3], [s * 19, 42 + sway * s, -1], 3.4, 0.4, skin), limb([s * 9.6, 37.4, 4], [s * 16, 40.6 + sway * s, 1], 1.8, 0.3, '#c890b8')); // orecchie
    const knee: V3 = [s * 17, 22 + (s === sway ? 1.6 : 0), 9];
    all.add(tube([[s * 6, 11, 1], [s * 12.6, 18, 5], knee, [s * 15.4, 11, 11.6], [s * 13.6, 3, 11.4]], [5.4, 5.6, 4.7, 3.5, 2.7], skin), ball([s * 14, 2, 15], [4.4, 2, 6.4], '#2a3264', 18));
    const fist: V3 = [s * 9.4, 6.4, 19];
    all.add(tube([[s * 8, 29, 2], [s * 15, 26, 3], [s * 21.6, 17, 10.6], fist], [4.6, 4.8, 3.9, 2.6], skin), ball(fist, [3.2, 2.7, 3.4], '#5a69ae', 18));
    for (const k of [-1, 0, 1]) all.add(sweep([fist, [s * (8.8 + k * 2), 5.2, 23], [s * (8.4 + k * 2.8), 0.8, 25 - Math.abs(k)]], 1.3, 0.15, (_u, v) => (v > 0.55 ? '#f0ecff' : '#5a69ae'), { nu: 9 }));
  }
  all.add(surface((u, v) => { const x = (u - 0.5) * 13; return [x + sway * 0.8, 30.8 - Math.cos(x * 0.22) * 1.4 + v * 1.7, 13.2 - Math.abs(x) * 0.2]; }, (u) => (Math.sin(u * 50) > 0.1 ? '#fff4e0' : '#160c22'), 40, 4)); // il ghigno
  all.add(ball([sway * 0.8, 34, 14], [1.7, 1.5, 1.6], '#6a78bc', 14));
  for (let i = 0; i < 7; i++) { // le berrette, una dentro l'altra
    const y = 41 + i * 3.7, x = sway * 0.8 + Math.sin(i * 0.55 + sway * 0.4) * i * 0.55, r = 8.6 - i * 0.86;
    all.add(limb([x, y, 3 - i * 0.3], [x + 0.3, y + 5, 2.6 - i * 0.3], r, r * 0.86, i % 2 ? '#b8242c' : '#d83a34'), limb([x, y, 3 - i * 0.3], [x, y + 1.2, 3 - i * 0.3], r + 0.7, r + 0.7, '#7a141e'));
  }
  all.add(limb([sway * 3, 67, 0.6], [8 + sway * 2, 61, 2], 2.4, 1, '#d83a34'), ball([9 + sway * 2, 59.4, 2.4], [2.2, 2.2, 2.2], '#ffd84a', 14));
  return all;
}

/** Idolo incrinato: una dea madre di marmo, piatta e a croce, che l'Ombra fa camminare. */
export function idol(step: number): THREE.Group {
  const all = new THREE.Group(), body = new THREE.Group(), rock = stride(step);
  const marble: Paint = (_u, _v, p) => {
    const crack = Math.abs(Math.sin(p.x * 0.23 + Math.sin(p.y * 0.21) * 1.9 + p.y * 0.05)), red = Math.sin(p.x * 0.5 + 2) * Math.sin(p.y * 0.37) > 0.66;
    return p.z > 0 && crack < 0.055 ? '#b46aff' : p.z > 0 && crack < 0.13 ? '#5a4668' : red && Math.sin(p.x * 3 + p.y * 2.4) > 0.1 ? '#c89078' : p.z > 0 && p.y > 4 && p.y < 34 && Math.abs(Math.abs(p.x) - 10.4 + Math.sin(p.y * 0.35) * 0.8) < 0.55 ? '#8a7a68' : Math.sin(p.y * 1.9 + Math.sin(p.x * 0.5) * 2) > 0.94 ? '#c4b8a4' : '#e6dccb';
  };
  body.add(loft([[59, 5.6, 5], [55, 13, 7], [48, 14.4, 8], [39, 11, 7.2], [32, 13.6, 8.4], [26, 16, 9.4], [17, 13.6, 8.6], [8, 10, 7.6], [1, 9.4, 7.4], [0.6, 0.2, 0.2]], marble, { nu: 100, nv: 100 }));
  body.add(tube([[-32, 49, 0], [-24, 50.6, 0], [-10, 51, 0], [10, 51, 0], [24, 50.6, 0], [32, 49, 0]], [4.6, 6, 7.4, 7.4, 6, 4.6], marble, { flat: 0.78, nv: 90, nu: 34 }));
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) body.add(limb([s * 31, 46.6 + i * 1.7, 3.4], [s * 35.4, 46 + i * 2.1, 3], 0.85, 0.5, marble)); // le braccia a croce
  for (const s of [-1, 1]) body.add(ball([s * 6.4, 45, 6.6], [4.4, 4.2, 3.4], marble, 24));
  body.add(limb([0, 56, 0], [0, 66, 0], 6, 5.6, marble), ball([0, 73, 0], [9, 11.6, 6.8], marble, 44), limb([0, 78, 5.4], [0, 69, 9], 1.3, 2.4, '#efe6d6'));
  for (const s of [-1, 1]) body.add(ball([s * 4, 74.4, 5.7], [1.9, 1.2, 1.4], '#e4c4ff', 16, true), limb([s * 1.6, 77.6, 6.2], [s * 7, 77.2, 4.2], 0.8, 0.6, '#b8a894'));
  for (let i = 0; i < 3; i++) body.add(surface((u, v) => { const a = (u - 0.5) * 2.2; return [Math.sin(a) * (10.6 + i * 1.6), 58 - i * 2.6 - Math.cos(a) * 3.4 - v * 1, Math.cos(a) * 7 + 1.8]; }, '#a83a2c', 26, 3)); // la collana dipinta d'ocra
  body.add(surface((u, v) => { const t = u * 14, r = 0.6 + t * 0.36 + v * 0.8; return [Math.cos(t) * r, 26 + Math.sin(t) * r, 9.6 - r * 0.22]; }, '#a83a2c', 120, 2)); // la spirale sul ventre
  body.rotation.z = rock * 0.09;
  all.add(body);
  for (let i = 0; i < 6; i++) { const a = i * 1.05; all.add(ball([Math.sin(a) * 17, 2.4 + (i % 2) * 1.4, Math.cos(a) * 9], [3 - (i % 3) * 0.6, 2.2, 2.6], i % 2 ? '#b8a894' : '#d6c8b4', 8)); }
  return all;
}

/** Sa Musca Macedda: grande come un bue, con gli occhi rossi e la corazza d'oro del tesoro che custodiva. */
export function fly(step: number): THREE.Group {
  const all = new THREE.Group(), up = flap(step, -0.5, 1);
  const shell: Paint = (u, v, p) => (Math.sin(p.x * 0.8 + p.y * 0.5) * Math.sin(p.y * 0.9 - p.z * 0.6) > 0.72 ? '#5fe0b0' : Math.sin(u * 44 + v * 18) > 0.75 ? '#3a5a50' : '#1c2c30');
  const gold: Paint = (_u, _v, p) => (Math.sin(p.y * 1.4 + p.x * 0.3) > 0.55 ? '#ffe08a' : Math.sin(p.x * 2.1 + p.y) > 0.8 ? '#8a5414' : '#d8982e');
  all.add(ball([0, 52, -2], [19, 17, 17], shell, 50));
  all.add(surface((u, v) => { // l'addome ad anelli, pesante, curvo in avanti
    const a = u * Math.PI * 2, r = Math.sin(Math.min(1, v * 1.35 + 0.25) * Math.PI * 0.62) * (18 - v * 9) * (1 + Math.max(0, Math.sin(v * 38)) * 0.09);
    return [Math.sin(a) * r, 43 - v * 34 + Math.cos(a) * 2, -4 + Math.sin(v * 1.9) * 15 + Math.cos(a) * r * 0.8];
  }, (u, v, p) => (Math.sin(v * 38) > 0.35 ? gold(u, v, p) : shell(u, v, p)), 60, 70, true));
  all.add(limb([0, 12, 11], [0, -1, 24], 3.6, 0.2, '#fff0c0', true)); // il pungiglione
  all.add(ball([0, 72, 8], [13.6, 11.6, 10.6], shell, 40));
  for (const s of [-1, 1]) {
    all.add(ball([s * 10.4, 75, 11], [9, 10.6, 8.4], (u, v) => (Math.sin(u * 95) * Math.sin(v * 62) > 0.55 ? '#ffb27a' : Math.hypot(u - (s > 0 ? 0.12 : 0.88), v - 0.36) < 0.09 ? '#ffffff' : '#d8241c'), 70, true)); // gli occhi a faccette
    all.add(limb([s * 3, 80, 16], [s * 6, 90, 22], 1, 0.7, '#3a5a50'), limb([s * 6, 90, 22], [s * 13, 95, 24], 0.7, 0.2, '#ffd86a'));
    all.add(limb([s * 4, 63, 16], [s * 2, 55, 25], 2.2, 1.2, '#7a4a2a'), limb([s * 2, 55, 25], [s * 3.4, 49, 26], 1.2, 2, '#c8745a'));
    for (let w = 0; w < 2; w++) all.add(surface((u, v) => { // le ali: vetro venato
      const reach = 10 + u * (w ? 34 : 50), lift = Math.sin(u * 1.5) * (w ? 14 : 34) * up, wide = Math.sin(Math.min(1, u * 1.12 + 0.08) * Math.PI) ** 0.6 * (w ? 13 : 17);
      return [s * reach, 60 - w * 7 + lift + (v - 0.5) * wide * 1.5, -9 - u * 9 - w * 4 + (v - 0.5) * wide * 0.5];
    }, (u, v) => (v < 0.05 || v > 0.95 || Math.abs(Math.sin(u * 12 + v * 4)) < 0.12 || Math.abs(v - 0.5 + Math.sin(u * 5) * 0.12) < 0.035 ? '#5a4a3a' : Math.sin(u * 9 + v * 7) > 0.5 ? '#e8fff4' : '#a8dcd0'), 60, 26, true));
    for (let i = 0; i < 3; i++) { // le zampe pelose
      const knee: V3 = [s * (27 + i * 3), 50 - i * 9, 14 - i * 7], foot: V3 = [s * (22 + i * 6), 20 - i * 7 + up * s * 1.6, 24 - i * 9];
      all.add(limb([s * 14, 48 - i * 5, 8 - i * 5], knee, 2.8, 2.2, shell), limb(knee, foot, 2.2, 0.8, '#2a3c40'), ball(knee, [2.8, 2.8, 2.8], '#d8982e', 14, true));
      for (let n = 1; n < 5; n++) { const t = n / 5, x = knee[0] + (foot[0] - knee[0]) * t, y = knee[1] + (foot[1] - knee[1]) * t, z = knee[2] + (foot[2] - knee[2]) * t; all.add(limb([x, y, z], [x + s * 3.4, y + 1.4, z], 0.5, 0.1, '#5fe0b0')); }
    }
  }
  for (let i = 0; i < 9; i++) { const a = -1.3 + i * 0.325; all.add(ball([Math.sin(a) * 17, 59 - Math.cos(a) * 5, 13 + Math.cos(a) * 3], [2.5, 2.5, 1.3], i % 3 === 1 ? '#e0402c' : '#ffd86a', 16, true)); } // la collana rubata al tesoro
  for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 9 + (i % 4) * 2.2; all.add(limb([Math.sin(a) * r, 64, -4 + Math.cos(a) * 6], [Math.sin(a) * r * 1.3, 73 + (i % 3) * 2, -8 + Math.cos(a) * 8], 0.8, 0.1, '#3a5a50')); }
  return all;
}

/** Sa Chena Nùmene: quella senza nome. Una donna altissima di veli grigi, col viso liscio e i nomi degli altri che le cadono di dosso. */
export function nameless(): THREE.Group {
  const all = new THREE.Group();
  const veil: Paint = (u, v, p) => { // righe di scrittura cancellata sul panno
    const row = Math.sin(p.y * 1.25), word = Math.sin(p.x * 2.7 + Math.floor(p.y / 5) * 9.1) * Math.sin(p.x * 0.9 + Math.floor(p.y / 5) * 3.3);
    return v > 0.95 ? '#6a4a9a' : row > 0.82 && word > 0.12 && p.z > 0 ? '#5a4a78' : Math.sin(u * 88) > 0.45 ? '#dcd8e8' : Math.sin(u * 88) < -0.7 ? '#8a84a4' : '#b8b2cc';
  };
  all.add(surface((u, v) => { const a = u * Math.PI * 2, r = 10 + v ** 1.5 * 25 + Math.sin(a * 11 + v * 3) * (0.6 + v * 2.2); return [Math.sin(a) * r, 74 - v * (72 + Math.sin(a * 7) * 3), Math.cos(a) * r * 0.72]; }, veil, 130, 70));
  all.add(ball([0, 78, 0], [13, 15, 9], veil, 44), limb([0, 88, 0], [0, 97, 1], 4, 3.6, '#e8e4f0'));
  // al posto del cuore, una porta aperta sul buio
  all.add(surface((u, v) => [(u - 0.5) * 11, 86 - v * 17, 8.6 + Math.sin(v * Math.PI) * 1.4], (u, v) => (u < 0.13 || u > 0.87 || v < 0.1 ? '#c8442a' : Math.sin(u * 20) * Math.sin(v * 22) > 0.9 ? '#c89aff' : '#0c0716'), 26, 32));
  // il viso: liscio, senza niente, con una crepa
  all.add(ball([0, 107, 2], [9, 12, 8.4], (_u, _v, p) => { const c = Math.abs(p.x - 2.6 - Math.sin(p.y * 0.8) * 1.3); return p.z > 4 && c < 0.42 && p.y > 101 ? '#8a5ad0' : Math.sin(p.y * 0.6 + p.x * 0.3) > 0.93 ? '#d8d0e0' : '#f6f2f4'; }, 54));
  for (const s of [-1, 1]) all.add(ball([s * 3.4, 108.4, 9.1], [2.2, 1.5, 0.9], '#cfc6da', 18)); // dove dovrebbero stare gli occhi
  all.add(surface((u, v) => { const a = (0.14 + u * 0.72) * Math.PI * 2, r = Math.sin(Math.min(1, v * 3.2) * Math.PI / 2) * (10.8 + v * 13) * (1 + Math.sin(a * 13 + v * 4) * 0.07); return [Math.sin(a) * r, 121 - v * 88, Math.cos(a) * r * 0.8 - v * 4]; }, (u, v) => (v > 0.93 ? '#8a5ad0' : Math.sin(u * 130 + v * 5) > 0.25 ? '#f4f6ff' : '#a8a4c4'), 110, 60)); // capelli d'argento
  for (const s of [-1, 1]) {
    const arm: V3[] = [[s * 12, 86, 2], [s * 29, 78, 8], [s * 37, 92, 18]];
    all.add(sweep([[s * 7, 87, 0], ...arm], 5, 1.7, '#efeaf4'));
    all.add(surface((u, v) => { const x = 13 + u * 21; return [s * x, 84 - Math.sin(u * 3) * 6 + u * 4 - v * (18 + u * 26 + Math.sin(u * 22) * 3), 4 + u * 8 + Math.sin(u * 14 + v * 5) * 2]; }, veil, 40, 30)); // le maniche
    for (let i = 0; i < 4; i++) all.add(sweep([[s * 37, 91, 17.6], [s * (35 + i * 2), 98 - Math.abs(i - 1.5), 21.6], [s * (32.6 + i * 4.2), 106 - Math.abs(i - 1.5) * 2.4, 21]], 1.35, 0.2, '#fbf7f9', { nu: 10 }));
  }
  // i nomi: striscioline che si staccano e volano via
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 24 + (i * 7) % 26, y = 14 + (i * 13) % 112, x = Math.sin(a) * r, z = -6 + Math.cos(a) * 9, w = 3 + (i % 3) * 1.4; all.add(surface((u, v) => [x + (u - 0.5) * w * 2, y + (v - 0.5) * 2.6 + Math.sin(u * 4 + i) * 1.2, z + Math.sin(u * 5) * 0.8], (u, v) => (Math.abs(v - 0.5) < 0.2 && Math.sin(u * 26) > -0.2 ? '#4a3a68' : '#fff6e0'), 16, 6)); }
  return all;
}

// ---- capitolo VII: la montagna del primo canto ----

/** Un'anima de Sa Reula: tunica bianca di penitente, il cappuccio, e il lume che apre il corteo. */
export function penitent(step: number): THREE.Group {
  const all = new THREE.Group(), sway = stride(step), cloth = '#e4e9f3';
  all.add(skirt({ color: cloth, hem: '#8a96b8', top: 33, waist: 7.4, wide: 15.4, folds: 15, floor: 0.6, sway }));
  all.add(loft([[50, 3.4, 3.2], [47.4, 7, 5], [44, 8.8, 6.2, 0.2], [38, 8.4, 6.6, 0.4], [32.4, 7.6, 6.3]], (u, v) => tone(cloth, Math.sin(u * 95 + v * 3) > 0.5 ? 1.08 : Math.sin(u * 95 + v * 3) < -0.6 ? 0.76 : 0.96)));
  const cord: Paint = (u, v) => (Math.sin(v * 90 + u * 6) > 0 ? '#c8a468' : '#8a6638');
  for (const y of [32.4, 33.8]) all.add(tube(Array.from({ length: 17 }, (_, i) => [Math.sin(i / 16 * Math.PI * 2) * 8.3, y, Math.cos(i / 16 * Math.PI * 2) * 6.9 + 0.2] as V3), Array(17).fill(0.75), (u, v) => (Math.sin(v * 200 + u * 6) > 0 ? '#c8a468' : '#8a6638'), { nu: 7, nv: 120 })); // la corda dei penitenti
  for (const [x, l] of [[3.4, 16], [5, 12]]) all.add(sweep([[x, 33, 7.4], [x + 0.5, 33 - l * 0.5, 9.4], [x + 0.7 + sway * 0.8, 33 - l, 11.4]], 0.75, 0.7, cord, { nu: 7 }), ball([x + 0.7 + sway * 0.8, 32.4 - l, 11.6], [1.4, 1.7, 1.4], '#a07c44', 12));
  // sotto il cappuccio: un viso consumato, appena un'ombra, e due occhi d'acqua
  const face = head({ skin: '#4a4a70', man: true, old: true, hair: '#2c2a48', glow: '#a8f0ff', tears: '#8fe4ff', lips: '#38365a' });
  face.position.set(0, 55, 1.2); all.add(face);
  all.add(surface((u, v) => { const a = (0.125 + u * 0.75) * Math.PI * 2, b = Math.min(1, v * 1.4) * 1.95, low = Math.max(0, v - 0.66) / 0.34, tip = Math.max(0, 0.2 - v) * 5, w = 1 + Math.sin(a * 9) * 0.03 * low; return [Math.sin(a) * (Math.sin(b) * 7 + low * 4) * w, 55.4 + Math.cos(b) * 8.6 + tip * 2.4 - low * 7.4, Math.cos(a) * (Math.sin(b) * 7.4 + low * 3) * w - tip * 7 + 0.4]; }, (u, v) => (Math.min(u, 1 - u) < 0.025 || v > 0.965 ? '#8a96b8' : tone(cloth, Math.sin(u * 44 + v * 7) > 0.5 ? 1.08 : Math.sin(u * 44 + v * 7) < -0.6 ? 0.8 : 0.97)), 90, 50));
  const sleeve = { shirt: cloth, skin: '#9aa6c8', puff: 1.9, thick: 1.12, cuff: '#8a96b8' };
  all.add(limbs(-1, [-12.6, 39.4, 11], [-12.6, 43, 14], { ...sleeve, curl: 1.1 }), limbs(1, [13, 38 + sway, 11], [17, 39.6 + sway, 16], { ...sleeve, curl: 0.15 }));
  // il lume che apre il corteo, con la cera che cola
  all.add(tube([[-12.8, 38, 14.4], [-12.8, 45, 14.4], [-12.8, 53, 14.4]], [1.4, 1.35, 1.2], (u, v) => (Math.sin(u * 19 + v * 4) > 0.75 ? '#ffffff' : '#ffeabc')), ball([-12.8, 38, 14.4], [3.4, 0.8, 3.4], '#c08a3c', 20, true), sweep([[-12.8, 53, 14.4], [-12.8, 55.6, 14.6], [-12.5, 60, 14.4]], 1.5, 0.1, (_u, v) => (v < 0.4 ? '#fffbe0' : '#ffb84a')));
  return all;
}

/** Stria: la strega che prende la forma del barbagianni. */
export function owl(step: number): THREE.Group {
  const all = new THREE.Group(), up = flap(step, -0.7, 1);
  const plume: Paint = (u, v, p) => (Math.sin(p.x * 2.1 + Math.floor(p.y * 0.55) * 2) * Math.sin(p.y * 1.7) > 0.62 ? '#6a4a3a' : Math.sin(u * 36 + v * 24) > 0.6 ? '#f4dcb0' : p.z > 4 ? '#fff4dc' : '#c89858');
  all.add(ball([0, 30, 0], [13.6, 18, 11.4], plume, 60), ball([0, 50, 2], [13, 12, 10.6], plume, 50));
  // il disco del viso, a cuore
  all.add(surface((u, v) => { const a = u * Math.PI * 2, r = v * (10.4 - Math.max(0, Math.cos(a)) ** 6 * 3.4); return [Math.sin(a) * r * 1.08, 50.4 + Math.cos(a) * r, 13 - (r / 10) ** 2 * 3.2]; }, (_u, v) => (v > 0.9 ? '#8a5a34' : v > 0.8 ? '#d8a868' : '#fff8ea'), 60, 20));
  for (const s of [-1, 1]) {
    all.add(ball([s * 4.3, 51.6, 12.6], [2.9, 3.2, 1.8], '#1a0f1c', 22, true), ball([s * 4.3, 51.4, 14], [1.6, 1.9, 0.8], '#d83a5a', 14), ball([s * 3.7, 52.6, 14.5], [0.6, 0.6, 0.4], '#ffffff', 8));
    all.add(limb([s * 5, 60, 4], [s * 10, 71, 1], 2.8, 0.3, '#8a5a34'));
    // le ali, con le penne che si aprono come dita
    all.add(surface((u, v) => {
      const reach = 11 + u * 40, lift = Math.sin(u * 1.7) * 24 * up, chord = (15 + Math.sin(u * Math.PI) * 9) * (1 + (v > 0.75 ? Math.sin(u * 34) * 0.16 : 0));
      return [s * reach, 41 + lift - v * chord - u * u * (up < 0 ? 4 : -4), -1 - u * 6 + v * 3];
    }, (u, v) => (v > 0.94 ? '#5a3a2c' : Math.abs(Math.sin(u * 17)) < 0.12 && v > 0.35 ? '#7a5238' : Math.sin(v * 15 + u * 5) > 0.55 ? '#a87444' : v < 0.3 ? '#d8a868' : '#f8e6c4'), 80, 26));
    for (const k of [-1, 0, 1]) all.add(limb([s * 5 + k * 1.6, 13, 5], [s * 5 + k * 2.6, 7, 10], 1.2, 0.2, '#3a2a2c'));
    all.add(limb([s * 5, 19, 2], [s * 5, 12, 5], 2.8, 1.8, '#d8b080'));
  }
  all.add(limb([0, 50, 13.4], [0, 45, 16], 1.8, 0.3, '#e0a080'));
  all.add(surface((u, v) => { const a = u * Math.PI * 2, r = 9.4 + v * 7; return [Math.sin(a) * r, 42 - v * (9 + Math.cos(a) * 3), Math.cos(a) * r * 0.86 + 0.6]; }, (u, v) => (v > 0.86 ? (Math.sin(u * 90) > 0 ? '#c9261a' : '#1a1420') : v > 0.7 ? '#d9b25c' : '#241c2c'), 70, 14)); // lo scialle nero: è pur sempre una donna
  for (let i = 0; i < 7; i++) { const a = -0.9 + i * 0.3; all.add(limb([Math.sin(a) * 7, 14, -6], [Math.sin(a) * 15, 1 + Math.abs(a) * 4, -13], 2.4, 0.8, i % 2 ? '#c89858' : '#f4dcb0')); }
  return all;
}

const NIGHT: Paint = (u, v, p) => (Math.sin(p.x * 3.7 + p.y * 2.3) * Math.sin(p.y * 4.1 - p.x * 1.9) > 0.965 ? '#ffffff' : Math.sin(u * 60 + v * 9) > 0.72 ? '#3c2a68' : Math.sin(u * 24 - v * 12) > 0.6 ? '#281a4a' : '#150e2a');

/** Il Re dell'Ombra come si mostra: un bambino scalzo con una tunica troppo grande e una corona di spine. */
export function boy(step: number): THREE.Group {
  const all = new THREE.Group(), swing = stride(step), skin = '#dccfe4', cloth = '#ddd6e8';
  for (const s of [-1, 1]) { // i piedi nudi
    const z = swing * s * 4, up = Math.max(0, -swing * s) * 1.6;
    all.add(tube([[s * 3, 14, z * 0.3], [s * 3.1, 7, z * 0.7], [s * 3.2, 2.6 + up, z - 0.4]], [2, 1.7, 1.3], skin), tube([[s * 3.2, 1.6 + up, z - 1.2], [s * 3.3, 1.7 + up, z + 1.6], [s * 3.7, 1 + up, z + 4.6]], [1.3, 1.5, 1.1], skin, { nu: 14 }));
    for (let i = 0; i < 4; i++) all.add(ball([s * (2.6 + i * 0.62), 0.9 + up, z + 5.2 - i * 0.3], [0.5, 0.5, 0.7], tone(skin, 0.92), 8));
  }
  all.add(surface((u, v) => { const a = u * Math.PI * 2, fold = Math.sin(a * 11 + v * 1.4), r = (5.4 + v ** 0.8 * 6) * (1 + fold * 0.055 * v), rag = Math.sin(a * 17) * Math.sin(a * 5 + 1); return [Math.sin(a) * r + swing * v * v, 38 - v * (30 + rag * 1.8), Math.cos(a) * r * 0.86]; }, (u, v, p) => { const f = Math.sin(u * Math.PI * 22 + v * 1.4); return v > 0.955 ? '#6a5a98' : Math.hypot((p.x + 4) / 2.2, (p.y - 20) / 1.8) < 1 && p.z > 0 ? '#a898c4' : tone(cloth, f > 0.45 ? 1.1 : f < -0.45 ? 0.72 : 0.94); }, 150, 44));
  all.add(loft([[45, 3.6, 3.2], [43, 6.2, 4.4], [39, 6.4, 5, 0.2], [35.6, 5.7, 5]], (u, v) => (v < 0.1 ? '#6a5a98' : tone(cloth, Math.sin(u * 100) > 0.4 ? 1 : 0.82))), limb([0, 43, 0], [0, 48, 0.4], 2, 1.9, tone(skin, 0.86)));
  for (const s of [-1, 1]) all.add(limbs(s, [s * 4.4, 30.6, 8.4], [s * 0.6, 30, 10.6], { shirt: cloth, skin, puff: 1.4, thick: 0.86, curl: 0.9, cuff: '#8a7ab0' }, [s * 5.6, 41.6, 0], undefined, 8.2));
  all.add(loft([[31.6, 3.6, 2.8, 11], [30.4, 3.9, 3, 11], [28.6, 2.6, 2.2, 11], [27.8, 0.2, 0.2, 11]], (_u, v) => (v < 0.2 ? '#4a2a1c' : '#b87a4e'), { nv: 14 })); // un lume di terracotta, spento
  const face = head({ skin, child: true, hair: '#1f1530', iris: '#7a4ad8', brow: '#1f1530', lips: '#a8648a', tears: '#b48aff' }), curls = new THREE.Group();
  for (let i = 0; i < 66; i++) { const a = i * 2.39996, k = i / 66, b = Math.acos(1 - k * 1.4), front = Math.cos(a) > 0.25; if (front && b > 0.98) continue; if (Math.abs(Math.sin(a)) > 0.9 && b > 1.7) continue; curls.add(ball([Math.sin(a) * Math.sin(b) * 4.9, 0.8 + Math.cos(b) * 5.5, Math.cos(a) * Math.sin(b) * 5.2 - 0.3], [1.5, 1.35, 1.5], (u, v) => (Math.sin(u * 12 + v * 13 + i) > 0.4 ? '#4a3870' : '#1f1530'), 12)); }
  face.add(curls); face.scale.setScalar(1.3); face.position.set(0, 53.2, 0.8); face.rotation.x = 0.08;
  for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2; face.add(sweep([[Math.sin(a) * 4.4, 4.6, Math.cos(a) * 4.6 - 0.4], [Math.sin(a) * 5.2, 6.6, Math.cos(a) * 5.4 - 0.4], [Math.sin(a + 0.16) * 5, 9 + (i % 2) * 2, Math.cos(a + 0.16) * 5.2 - 0.4]], 0.8, 0.05, (_u, v) => (v > 0.6 ? '#b0a0e0' : '#5a4a86'), { metal: true, nu: 8 })); }
  face.add(tube(Array.from({ length: 15 }, (_, i) => [Math.sin(i / 14 * Math.PI * 2) * 4.8, 4.8 + Math.sin(i * 2.6) * 0.3, Math.cos(i / 14 * Math.PI * 2) * 5 - 0.4] as V3), Array(15).fill(0.6), '#6a5a98', { nu: 7, metal: true })); // la corona di spine
  all.add(face);
  return all;
}

/** Su Re de s'Ombra: il bambino, e dietro di lui l'ombra incoronata che lo segue da secoli. */
export function king(): THREE.Group {
  const all = new THREE.Group(), child = boy(0);
  child.scale.setScalar(0.86); child.position.set(0, 6, 17);
  all.add(child);
  all.add(surface((u, v) => { const a = u * Math.PI * 2, r = 10 + v ** 1.3 * 27 + Math.sin(a * 9 + v * 4) * (1 + v * 2.4); return [Math.sin(a) * r, 92 - v * (91 + Math.sin(a * 7) * 3), Math.cos(a) * r * 0.56 - 9]; }, NIGHT, 130, 80));
  all.add(ball([0, 90, -9], [25, 13, 11], NIGHT, 50), ball([0, 109, -7], [11, 13, 10], NIGHT, 50));
  for (const s of [-1, 1]) {
    all.add(ball([s * 4.4, 110, 2], [3.1, 1.7, 1.2], '#e4d0ff', 20), ball([s * 4.2, 110, 3], [1.2, 1.2, 0.6], '#8a5ae0', 12));
    // le braccia scendono ad arco e chiudono il bambino fra le mani
    const arm: V3[] = [[s * 21, 90, -6], [s * 39, 74, 4], [s * 33, 44, 20], [s * 21, 38, 28]];
    all.add(sweep([[s * 10, 91, -8], ...arm], 9.4, 3, NIGHT, { folds: 0.04, nv: 80 }));
    for (let i = 0; i < 5; i++) { const f: V3 = [s * (17 - i * 0.6), 45 - i * 5, 33]; all.add(limb([s * 22, 40 - i * 1.4, 28], f, 1.9, 1.4, '#281a4a'), limb(f, [s * (10 - i * 0.4), 43 - i * 5.4, 35], 1.4, 0.2, '#b48aff')); }
    const horn: V3[] = [[s * 7, 119, -7], [s * 16, 130, -9], [s * 15, 145, -8]];
    all.add(sweep(horn, 3.4, 0.2, (_u, v) => (Math.sin(v * 40) > 0.6 ? '#8a7ac0' : '#5a4a86'), { metal: true }));
  }
  for (let i = 0; i < 7; i++) { const a = -1.05 + i * 0.35; all.add(limb([Math.sin(a) * 9.4, 119, -7 + Math.cos(a) * 7], [Math.sin(a) * 13, 131 + (i === 3 ? 9 : i % 2 ? 1 : 4), -8 + Math.cos(a) * 8], 2, 0.15, '#8a7ac0', true)); }
  all.add(limb([0, 117.6, -7], [0, 120.6, -7], 11.4, 11.8, '#4a3a78', true));
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; all.add(limb([Math.sin(a) * 34, 3, Math.cos(a) * 19 - 9], [Math.sin(a + 0.24) * 50, 0.6, Math.cos(a + 0.24) * 28 - 5], 4, 0.4, '#1c1238')); } // l'ombra si allarga a terra
  return all;
}

/** Su Re Ismentigadu, il re dimenticato: una montagna di volti che piangono, con il bambino chiuso nel petto. */
export function sorrow(): THREE.Group {
  const all = new THREE.Group();
  const stone: Paint = (u, v, p) => (Math.sin(p.x * 0.7 + Math.sin(p.y * 0.4) * 2) * Math.sin(p.y * 0.62 - p.x * 0.2) > 0.8 ? '#7a5ac8' : Math.sin(u * 50 + v * 31) > 0.7 ? '#4a3c6a' : p.y < 26 ? '#231a3a' : '#332850');
  all.add(surface((u, v) => { const a = u * Math.PI * 2, r = (24 + v * 25) * (1 + Math.sin(a * 7 + v * 6) * 0.08 + Math.sin(a * 13 - v * 9) * 0.05); return [Math.sin(a) * r, 78 - v * 78, Math.cos(a) * r * 0.62 - 5]; }, stone, 120, 70));
  all.add(ball([0, 82, -5], [35, 26, 20], stone, 70), ball([0, 112, 2], [15, 16, 13], stone, 54));
  // il viso: due occhi di pianto e una bocca aperta
  for (const s of [-1, 1]) {
    all.add(ball([s * 6, 114, 13], [4.2, 3, 2], '#120a20', 22), ball([s * 6, 113.6, 14.8], [2, 1.7, 0.8], '#e4d0ff', 14));
    all.add(surface((u, v) => [s * (6 + v * 2.4) + (u - 0.5) * (2.6 + v * 2), 111 - v * 33, 15 - v * v * 1 + Math.sin(v * 3) * 4], (u, v) => (Math.sin(v * 22 + u * 3) > 0.5 ? '#ffffff' : '#8fd8ff'), 6, 30, true)); // lacrime come cascate
    all.add(limb([s * 2.4, 119, 13.6], [s * 10.6, 117, 10], 1.6, 1.2, '#4a3c6a'));
    const arm: V3[] = [[s * 31, 88, -2], [s * 51, 72, 6], [s * 50, 40, 20], [s * 45, 25, 27]];
    all.add(sweep([[s * 18, 88, -4], ...arm], 14.6, 6.4, stone, { folds: 0.045, nv: 90 }));
    for (let i = 0; i < 4; i++) all.add(sweep([[s * (40 + i * 3.6), 26, 27], [s * (38.4 + i * 4.8), 17, 33], [s * (37 + i * 5.4), 6, 32]], 3.3, 0.4, (_u, v) => (v > 0.7 ? '#c8a8ff' : '#5a4a86'), { nu: 14 }));
    for (let i = 0; i < 4; i++) all.add(limb([s * (11 + i * 8), 98 - i * 5, -12], [s * (17 + i * 13), 129 - i * 9 + (i % 2) * 7, -22], 4.6 - i * 0.5, 0.2, i % 2 ? '#a98af8' : '#6a4ac0', true)); // cristalli sulla schiena
  }
  all.add(ball([0, 105, 14], [4.4, 3.6, 2], '#120a20', 20));
  for (let i = 0; i < 7; i++) { const a = -1.05 + i * 0.35; if (i === 2) continue; all.add(limb([Math.sin(a) * 13, 122, Math.cos(a) * 10], [Math.sin(a) * 17, 134 + (i % 2 ? 0 : 6), Math.cos(a) * 11], 2.4, 0.2, '#8a7ac0', true)); } // la corona, con una punta spezzata
  // il petto aperto, con la luce e il bambino rannicchiato
  all.add(surface((u, v) => { const a = u * Math.PI * 2, r = v * 14; return [Math.sin(a) * r, 74 + Math.cos(a) * r * 1.22, 18.4 - v * 1.4]; }, (u, v) => (v > 0.86 + Math.sin(u * 60) * 0.06 ? '#b48aff' : v > 0.6 ? '#4a2a7a' : '#2a1650'), 60, 16));
  const child = boy(0); child.scale.setScalar(0.4); child.position.set(0, 61, 21); all.add(child);
  // i volti di chi ha pianto, uno sull'altro
  for (let i = 0; i < 58; i++) {
    const a = -1.5 + ((i * 0.618) % 1) * 3, y = 7 + (i * 11.7) % 78, r = 47 - y * 0.3;
    if (Math.abs(a) < 0.42 && y > 50) continue;
    const x = Math.sin(a) * r, z = Math.cos(a) * r * 0.62 - 3, c = ['#cfc4e4', '#a898cc', '#e8def4', '#8a7ab4'][i % 4], k = 0.8 + (i % 3) * 0.22;
    all.add(surface((u, v) => { const t = (u - 0.5) * 3, w = Math.sin(Math.min(1, v * 1.02 + 0.01) * Math.PI) ** 0.6, h = v * 2 - 1; return [x + Math.sin(t) * 4 * k * w * (h > 0 ? 1 - h * 0.35 : 1), y - h * 5.4 * k, z + Math.cos(t) * 2.8 * w + (Math.abs(u - 0.5) < 0.09 && h > -0.3 && h < 0.2 ? 0.7 : 0)]; }, (u, v) => (Math.abs(Math.sin(u * 9)) > 0.985 ? tone(c, 0.8) : tone(c, v < 0.2 ? 0.85 : 1)), 20, 20));
    for (const s of [-1, 1]) all.add(ball([x + s * 1.5 * k, y + 1 * k, z + 2.2], [0.8 * k, 0.6 * k, 0.6], '#1a1030', 8), limb([x + s * 1.5 * k, y + 0.4, z + 2.4], [x + s * 1.7 * k, y - 3 * k, z + 1.9], 0.34, 0.2, '#8fd8ff'));
    all.add(ball([x, y - 2.4 * k, z + 2.2], [0.9 * k, 1.1 * k, 0.6], '#1a1030', 8));
  }
  return all;
}
