import * as THREE from 'three';
import { ball, limb, surface, tone, type Paint, type V3 } from './model';

/** Le figure del gioco come statuine: circa un'unità per pixel, piedi a zero, sguardo verso +z. */

export function devil(step: number): THREE.Group {
  const all = new THREE.Group(), skin = '#cf4526', dark = '#8e2817', fur = '#4a2a1e', bone = '#efe4c8';
  const paint = (_u: number, _v: number, p: THREE.Vector3) => (Math.sin(p.x * 2.1 + p.y * 3.7) * Math.sin(p.z * 2.9 + p.y) > 0.72 ? '#e2683e' : skin);
  const swing = [0, 1, 0, -1][step % 4] * (step ? 1 : 0);
  for (const s of [-1, 1]) {
    const z = swing * s * 4.5, y = Math.max(0, -swing * s) * 2.5;
    all.add(limb([s * 5, 20, 0], [s * 6, 9 + y, z + 2], 5, 3.4, fur), limb([s * 6, 10 + y, z + 2], [s * 6, 3 + y, z - 1], 3, 2.4, tone(fur, 0.8)), ball([s * 6, 2 + y, z + 1.5], [3.2, 2.2, 4.2], '#1d1412'));
    all.add(limb([s * 9, 33, 0], [s * 15.5, 26, 3], 3.8, 3.2, paint), limb([s * 15.5, 26, 3], [s * 13.5, 21, 11], 3.2, 2.6, paint), ball([s * 13.5, 20.5, 12], [3, 2.8, 3], skin));
    // corna curve, orecchie, occhi
    const horn: V3[] = [[s * 6.5, 53, 0], [s * 11.5, 58, -1], [s * 14.5, 64, 0], [s * 14, 71, 3]];
    horn.slice(1).forEach((p, i) => all.add(limb(horn[i], p, 3.2 - i * 0.9, 2.4 - i * 0.95, (_u, v) => (Math.sin(v * 18 + i) > 0.4 ? '#b9a67e' : bone))));
    all.add(limb([s * 9, 45, -1], [s * 17, 48, -2], 2.8, 0.4, dark));
    all.add(ball([s * 4.1, 46.4, 9], [2.8, 2.1, 2], (_u, _v, p) => (Math.hypot(p.x - s * 3.8, p.y - 46.2) < 1.15 ? '#1a0d08' : '#ffe070'), 24));
    all.add(limb([s * 1.6, 47.7, 11], [s * 7.4, 50.4, 9], 1.3, 1, dark));
  }
  all.add(ball([0, 28, 0], [10.5, 11, 8], paint), ball([0, 27, 3.4], [7.5, 8, 5.6], '#e27a4a'), ball([0, 19, 0], [9.8, 6.5, 8], (u, v) => (Math.sin(u * 60 + v * 9) > 0 ? fur : tone(fur, 1.4))));
  all.add(ball([0, 45, 1], [10.8, 9.6, 9.4], paint), ball([0, 41.5, 8], [5.6, 4.2, 4], '#dc5c36'), ball([0, 43.6, 12], [1.9, 1.3, 1], dark, 14));
  all.add(ball([0, 39.8, 10], [4.8, 1.6, 2], (_u, _v, p) => (Math.sin(p.x * 3.4) > 0 && p.y > 39.6 ? '#fff6dc' : '#3a0d0a'), 34), limb([0, 37, 9], [0, 31, 10], 2, 0.3, '#24140f'));
  const tail: V3[] = [[0, 20, -7], [4, 14, -14], [11, 15, -17], [16, 23, -16]];
  tail.slice(1).forEach((p, i) => all.add(limb(tail[i], p, 1.7 - i * 0.3, 1.5 - i * 0.3, dark)));
  all.add(ball([17, 26, -16], [3, 3.4, 1.2], dark, 14));
  return all;
}

export function fly(up: boolean): THREE.Group {
  const all = new THREE.Group(), shell = (_u: number, _v: number, p: THREE.Vector3) => (Math.sin(p.z * 1.5) > 0.35 ? '#2f2450' : '#6a52a8');
  all.add(ball([0, 11, -6], [6.6, 6.2, 10], shell), ball([0, 13, 4], [6, 6, 6], '#54408c'), ball([0, 13, 10.5], [4.6, 4.4, 4], '#3a2c62'));
  for (const s of [-1, 1]) {
    all.add(ball([s * 4, 15, 12], [3.7, 4.2, 3.6], (u, v) => (Math.sin(u * 60) * Math.sin(v * 40) > 0.4 ? '#ff7a5c' : '#d42a1c')));
    all.add(limb([s * 1.4, 9.6, 14], [s * 0.6, 5.6, 16], 0.8, 0.5, '#1a1326'));
    for (const z of [-3, 2, 6]) all.add(limb([s * 4, 9, z], [s * 9, 6, z + 1], 0.8, 0.6, '#1a1326'), limb([s * 9, 6, z + 1], [s * 10.5, 0.5, z + 2], 0.6, 0.4, '#1a1326'));
    const h = up ? 15 : 1.5;
    all.add(surface((u, v) => {
      const w = Math.sin(Math.min(1, v * 1.08) * Math.PI) ** 0.6 * 5.6;
      return [s * (2.5 + v * 19), 17 + h * v ** 1.2 + (u - 0.5) * 1.4 * w, -1 - v * 7 - (u - 0.5) * 1.4 * w];
    }, (u, v) => (Math.sin(v * 24) > 0.86 || Math.abs(u - 0.3) < 0.06 ? '#93a6cc' : '#eaf2ff'), 24, 34));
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

const eyes = (y: number, z: number, gap: number, color: string) => [-1, 1].map((s) => ball([s * gap, y, z], [0.95, 0.85, 0.7], color, 12));

/** Tzia Grazia: gonna scura con la balza, grembiule, scialle e bastone. */
export function elder(step: number): THREE.Group {
  const all = new THREE.Group(), top = new THREE.Group(), skin = '#d8a27e', sway = [0, 1, 0, -1][step % 4] * (step ? 1 : 0);
  all.add(robe(33, 8.5, 15, 15, (u, v) => {
    const front = Math.min(u, 1 - u) < 0.12;
    if (front && v < 0.84) return v > 0.76 ? '#d9b25c' : Math.sin(u * 160) > 0.7 ? '#6b5a86' : '#57486f';
    return v > 0.86 ? (v > 0.95 ? '#3a2028' : '#8f2f35') : Math.sin(u * 94) > 0.3 ? '#3d3445' : '#2f2836';
  }));
  top.add(ball([0, 9, 0], [9.5, 11, 7.6], '#efe6d6'), ball([0, 21, 2], [5.6, 6.6, 5.8], (_u, _v, p) => (Math.sin(p.y * 4) > 0.86 && p.z > 5 ? '#bf8765' : skin)));
  top.add(surface((u, v) => { // scialle incrociato sul petto
    const a = u * Math.PI * 2, r = 4 + v * 8.6;
    return [Math.sin(a) * r, 17.5 - v * (13 + Math.cos(a) * 3), Math.cos(a) * r * 0.92 + 0.8];
  }, (u, v) => (v > 0.93 ? '#d9b25c' : v > 0.78 && Math.sin(u * 60) > 0.4 ? '#c9503a' : '#5a2f38'), 60, 24));
  top.add(hood(21.4, 7.2, 9, (_u, v) => (v > 0.94 ? '#8f2f35' : '#2b2531')), ball([0, 25.6, 5.2], [4.4, 1.9, 2.2], '#d8d4d0'), ball([0, 20.4, 8], [1.2, 1.6, 1.3], '#c88f6c', 14), limb([-1.8, 17.4, 7.3], [1.8, 17.4, 7.3], 0.5, 0.5, '#9a5a4a'));
  for (const s of [-1, 1]) top.add(ball([s * 2.4, 22, 7.2], [1.25, 0.65, 0.9], '#f2e8dc', 12), ball([s * 2.3, 21.9, 7.9], [0.6, 0.6, 0.4], '#3a241c', 10), limb([s * 1.1, 23.6, 7.5], [s * 3.8, 23.3, 6.6], 0.5, 0.4, '#b9b2ac'), limb([s * 1.6, 20.6, 7.6], [s * 3.9, 20.4, 6.3], 0.4, 0.3, '#a8704f'), limb([s * 1.7, 19.2, 7.6], [s * 2.5, 16.8, 6.8], 0.35, 0.3, '#a8704f'));
  top.position.y = 32; top.rotation.x = 0.24;
  all.add(top);
  all.add(limb([9, 45, 3], [13.5, 36, 9], 3.4, 2.6, '#efe6d6'), ball([13.6, 35, 10.4], [2.1, 2.2, 2.1], skin, 16), limb([13.6 + sway, 0.5, 13 + sway * 2], [13.4, 38, 9.6], 0.9, 1.1, '#7a5332'));
  all.add(limb([-9, 45, 3], [-9.5, 35, 10], 3.4, 2.6, '#efe6d6'), ball([-7.6, 34, 11], [2.1, 2.1, 2.1], skin, 16));
  return all;
}

/** Sa Filonzana: curva, in nero, maschera di legno, conocchia di lana e fuso. */
export function filonzana(step: number): THREE.Group {
  const all = new THREE.Group(), top = new THREE.Group(), wool = '#ece4d2', spin = step * 0.6;
  const wood = (_u: number, _v: number, p: THREE.Vector3) => (Math.sin(p.y * 2.6 + Math.sin(p.x) * 1.4) > 0.55 ? '#5c3820' : '#8f5e35');
  all.add(robe(34, 9, 16, 11, (u, v) => (v > 0.9 && Math.sin(u * 140) > 0 ? '#15121a' : Math.sin(u * 69) > 0.45 ? '#37303f' : '#231e29')));
  top.add(ball([0, 8, -1], [10, 11, 8.5], '#2a2430'), ball([0, 13, -7], [8.5, 8.5, 7], '#2f2836')); // la gobba
  top.add(hood(20, 8, 12, (_u, v) => (v > 0.93 ? '#4a4056' : '#1c1822')));
  top.add(ball([0, 19.4, 3], [5.6, 7.4, 5.2], wood), limb([0, 21, 7.4], [0, 16.6, 13], 1.9, 0.9, wood), ball([0, 12.6, 6], [2.7, 2.2, 2.8], wood, 16), limb([-3.4, 14.8, 7], [3.4, 14.8, 7], 0.8, 0.8, '#1a0f0a'));
  for (const s of [-1, 1]) top.add(limb([s * 1.2, 23.8, 7.2], [s * 4.8, 24.6, 5.4], 1, 0.7, '#4a2c18'), ball([s * 2.5, 21.6, 7.4], [1.35, 1.1, 0.9], '#120a08', 12), ball([s * 2.5, 21.6, 8.1], [0.55, 0.5, 0.4], '#ffd05a', 10));
  top.position.y = 32; top.rotation.x = 0.42;
  all.add(top);
  // conocchia nella sinistra, fuso che gira appeso alla destra
  all.add(limb([-10, 42, 5], [-14, 35, 12], 3.4, 2.4, '#2a2430'), ball([-14, 34, 13.4], [2, 2, 2], '#8f5e35', 14), limb([-14, 22, 13], [-16, 56, 13], 0.8, 0.7, '#7a5332'), ball([-16, 53, 13], [4, 6.4, 4], (_u, _v, p) => (Math.sin(p.y * 3 + p.x) > 0.2 ? wool : '#c9bfa8'), 22));
  all.add(limb([10, 42, 5], [15, 38, 13], 3.4, 2.4, '#2a2430'), ball([15.4, 37.6, 14.4], [2, 2, 2], '#8f5e35', 14), limb([-13, 50, 14.5], [15, 38, 15], 0.45, 0.45, wool), limb([15.5, 37, 15], [15.5, 20, 15], 0.45, 0.45, wool));
  all.add(limb([15.5, 20, 15], [15.5, 10, 15], 0.6, 0.4, '#7a5332'), ball([15.5, 15, 15], [2.6 + Math.sin(spin) * 0.5, 2.6, 2.6], wool, 16), ball([15.5, 11.6, 15], [3, 0.7, 3], '#5c3820', 14));
  return all;
}

/** Bore: berritta, camicia bianca, corpetto d'orbace, ragas nere sui calzoni bianchi. */
export function shepherd(step: number): THREE.Group {
  const all = new THREE.Group(), skin = '#c98f68', white = '#ece4d4', black = '#26222c', swing = [0, 1, 0, -1][step % 4] * (step ? 1 : 0);
  for (const s of [-1, 1]) {
    const z = swing * s * 5, lift = Math.max(0, -swing * s) * 2.5;
    all.add(limb([s * 4, 30, 0], [s * 4.6, 15 + lift, z * 0.6 + 1], 5, 4.2, white), limb([s * 4.6, 16 + lift, z * 0.6 + 1], [s * 4.8, 3 + lift, z], 3.6, 3, '#3a2c26'), ball([s * 4.8, 1.8 + lift, z + 2], [2.9, 1.9, 4.6], '#241a16', 18));
    all.add(limb([s * 8.5, 47, 0], [s * 12.4, 38, 1 - swing * s * 2], 3.7, 3.4, white), limb([s * 12.4, 38, 1 - swing * s * 2], [s * 11, 29.5, 5 - swing * s * 4], 3.4, 2.5, white), ball([s * 11, 28.4, 5.6 - swing * s * 4], [2.2, 2.4, 2.2], skin, 14));
  }
  all.add(robe(34, 7.4, 10.6, 13, (u) => (Math.sin(u * 81) > 0.4 ? '#383240' : black), 22));
  all.add(ball([0, 41, 0], [9, 11, 6.6], (_u, _v, p) => (Math.abs(p.x) < 1.8 && p.z > 0 ? white : Math.abs(p.x) < 2.9 && p.z > 0 ? '#c9261a' : '#2f2a36')), limb([0, 34, 0], [0, 35.6, 0], 7.6, 7.6, '#7a4a2a'));
  all.add(ball([0, 55, 0.6], [5.4, 6.4, 5.6], skin), ball([0, 51.8, 2.6], [4.9, 3.9, 4.2], '#33241d'), limb([-1.7, 52.6, 6.6], [1.7, 52.6, 6.6], 0.6, 0.6, '#9a5a4a'), ball([0, 54.8, 6.4], [1.2, 1.5, 1.3], '#b87c58', 14), ...eyes(56.4, 5.6, 2.2, '#1e130f'));
  for (const s of [-1, 1]) all.add(limb([s * 1.2, 58, 5.8], [s * 3.5, 58.2, 5], 0.6, 0.5, '#33241d'));
  const cap: V3[] = [[0, 58, -0.5], [0, 64, -2], [4.5, 64.5, -4.5], [8.4, 58, -5]];
  cap.slice(1).forEach((p, i) => all.add(limb(cap[i], p, [6.4, 5.4, 4][i], [5.4, 4, 2.6][i], black)));
  return all;
}

/** Punte delle corna di Su Erchitu, dove ardono le candele. */
export const CANDLES: V3[] = [[-17, 68, 27], [17, 68, 27]];

/** Su Erchitu: un bue bianco con una stella in fronte, i campanacci e due candele sulle corna. */
export function ox(step: number): THREE.Group {
  const all = new THREE.Group(), swing = [0, 1, 0, -1][step % 4] * (step ? 1 : 0), dark = '#4a3f44';
  const coat = (_u: number, _v: number, p: THREE.Vector3) => (Math.sin(p.x * 0.7 + p.z * 0.33) * Math.sin(p.y * 0.45 + p.z * 0.21) > 0.55 ? '#cfc6bd' : p.y < 20 ? '#d6ccc0' : '#f1ebe0');
  all.add(ball([0, 32, -6], [12.5, 13.5, 24], coat, 36), ball([0, 37, 10], [12, 13.5, 12], coat, 30), ball([0, 32, -24], [11, 12, 9], coat), limb([0, 37, 14], [0, 43, 26], 9.5, 7, coat));
  for (const s of [-1, 1]) for (const [z, k] of [[13, 1], [-22, -1]]) {
    const at = z + swing * s * k * 5, lift = Math.max(0, -swing * s * k) * 2.5;
    all.add(limb([s * 7, 28, z], [s * 7.6, 13 + lift, (z + at) / 2], 5.4, 3.4, coat), limb([s * 7.6, 14 + lift, (z + at) / 2], [s * 7.6, 3.4 + lift, at], 3.2, 2.7, coat), limb([s * 7.6, 4 + lift, at], [s * 7.6, 0.4 + lift, at + 0.8], 3.1, 3.6, dark));
  }
  all.add(ball([0, 45, 29], [7.4, 7.6, 8], coat), limb([0, 43, 32], [0, 38, 41], 6.4, 4.8, coat), ball([0, 37.6, 41.5], [5.1, 4, 3.4], '#c99c92', 18));
  for (const s of [-1, 1]) {
    all.add(ball([s * 2.2, 38.4, 44.4], [1, 0.9, 0.7], '#4a2a28', 10), ball([s * 5.7, 46.4, 33.4], [1.6, 1.7, 1.7], '#1a1014', 14), ball([s * 6.2, 46.9, 34.4], [0.6, 0.6, 0.6], '#ff9a4a', 8), limb([s * 6, 49, 26], [s * 14, 46.5, 24], 2.6, 1.2, '#dccfc4'));
    const horn: V3[] = [[s * 4.6, 51, 27], [s * 12, 52.4, 27], [s * 16.4, 56, 27], [s * 17, 61, 27]];
    horn.slice(1).forEach((p, i) => all.add(limb(horn[i], p, 2.8 - i * 0.5, 2.4 - i * 0.55, i === 2 ? '#3a2f34' : '#cbb68e')));
    all.add(limb([s * 17, 60.6, 27], [s * 17, 66.4, 27], 1.7, 1.6, '#fff6dc'));
  }
  // stella in fronte, come sulle maschere dei Boes
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; all.add(limb([Math.cos(a) * 3, 47.6 + Math.sin(a) * 3, 37], [-Math.cos(a) * 3, 47.6 - Math.sin(a) * 3, 37], 0.7, 0.7, '#8f2f35')); }
  // cinghia di campanacci al collo
  all.add(surface((u, v) => { const a = u * Math.PI * 2; return [Math.sin(a) * 10.4, 39 + Math.cos(a) * 11, 18.5 + v * 3 - Math.cos(a) * 3]; }, '#5a3a24', 40, 4));
  for (const x of [-6, 0, 6]) all.add(limb([x, 31 + Math.abs(x) * 0.5, 23], [x, 24 + Math.abs(x) * 0.5, 23.6], 1.6, 3, '#b8873e', true));
  const tail: V3[] = [[0, 38, -32], [1.5, 28, -36], [2 + swing * 2, 16, -35]];
  tail.slice(1).forEach((p, i) => all.add(limb(tail[i], p, 1.6 - i * 0.4, 1.3 - i * 0.3, coat)));
  all.add(ball([2 + swing * 2, 13.5, -35], [2.2, 4, 2.2], dark, 14));
  return all;
}
