import * as THREE from 'three';
import { ball, limb, surface, tone, type Paint, type V3 } from './model';

/** Le figure del gioco come statuine: circa un'unità per pixel, piedi a zero, sguardo verso +z. */

/** Ombra: un cencio di buio che fluttua, con occhi chiari e dita lunghe. */
export function shade(step: number): THREE.Group {
  const all = new THREE.Group(), sway = step ? 1 : -1;
  const dark = (u: number, v: number, p: THREE.Vector3) => (Math.sin(u * 44 + v * 5) > 0.55 ? '#43345f' : Math.sin(p.y * 0.9 + p.x) > 0.8 ? '#33284c' : '#1d1530');
  all.add(surface((u, v) => { // il corpo si sfilaccia verso il basso
    const a = u * Math.PI * 2, tail = v ** 1.4, r = (Math.sin(Math.min(1, v * 2.4 + 0.02) * Math.PI / 2) * 10.5) * (1 - tail * 0.72) * (1 + Math.sin(a * 7) * 0.16 * v);
    return [Math.sin(a) * r + sway * tail * 5, 46 - v * (42 + Math.sin(a * 5 + sway) * 5 * v), Math.cos(a) * r * 0.9 - tail * 7];
  }, dark, 70, 44));
  all.add(ball([0, 37, 4.4], [6.8, 7.2, 5.4], '#0c0815'));
  for (const s of [-1, 1]) {
    all.add(ball([s * 3, 38.4, 8.9], [2, 1.35, 0.9], (_u, _v, p) => (Math.abs(p.x - s * 3) < 0.7 ? '#ffffff' : '#c9b2ff'), 16));
    all.add(limb([s * 8, 31, 2], [s * 15, 25 + sway * s * 2, 7], 2.6, 1.6, dark));
    for (const k of [-1, 0, 1]) all.add(limb([s * 15, 25 + sway * s * 2, 7], [s * (17 + k), 19 + sway * s * 2 + Math.abs(k), 10 + k * 2], 0.9, 0.25, '#7a62a8'));
  }
  return all;
}

/** Sirbone d'ombra: un cinghiale nero, setole viola lungo la schiena e zanne chiare. */
export function boar(step: number): THREE.Group {
  const all = new THREE.Group(), swing = [0, 1, 0, -1][step % 4] * (step ? 1 : 0), bone = '#efe4c8';
  const coat = (u: number, v: number, p: THREE.Vector3) => (Math.sin(p.x * 2.3 + p.y * 3.1) * Math.sin(p.z * 2.6 - p.y) > 0.6 ? '#51406b' : Math.sin(u * 70 + v * 30) > 0.7 ? '#392c4c' : '#261d34');
  all.add(ball([0, 21, -5], [10.5, 11, 16], coat, 32), ball([0, 25, 7], [10.5, 12, 10], coat, 30), limb([0, 24, 12], [0, 20, 25], 8, 4.6, coat), limb([0, 20.4, 23], [0, 19, 30], 4.6, 4.2, '#4a3550'), ball([0, 19, 30.4], [4.1, 3.6, 1.6], '#8a5a72', 18));
  for (const s of [-1, 1]) {
    all.add(ball([s * 1.6, 19.4, 32], [0.9, 1, 0.5], '#1a0d18', 8), ball([s * 5.1, 25, 20.6], [1.5, 1.4, 1.5], '#ff4a3a', 14), ball([s * 5.5, 25.4, 21.6], [0.6, 0.6, 0.6], '#ffe0a0', 8), limb([s * 5, 31, 12], [s * 8.4, 37, 10], 2.8, 0.5, '#3a2c4a'));
    const tusk: V3[] = [[s * 3.6, 17.6, 27], [s * 6.6, 19.6, 29.4], [s * 6.8, 24, 30]];
    tusk.slice(1).forEach((p, i) => all.add(limb(tusk[i], p, 1.4 - i * 0.5, 0.9 - i * 0.7, bone)));
    for (const [z, k] of [[9, 1], [-14, -1]]) {
      const at = z + swing * s * k * 4.5, lift = Math.max(0, -swing * s * k) * 2;
      all.add(limb([s * 6, 18, z], [s * 6.2, 8 + lift, (z + at) / 2], 4.4, 2.6, coat), limb([s * 6.2, 8.6 + lift, (z + at) / 2], [s * 6.2, 1.4 + lift, at], 2.3, 1.7, '#1a1424'), ball([s * 6.2, 1.4 + lift, at + 0.8], [1.9, 1.5, 2.4], '#0f0b16', 12));
    }
  }
  for (let i = 0; i < 15; i++) { const z = 15 - i * 2.4, y = 24 + Math.sin(Math.min(1, (17 - z) / 9) * Math.PI / 2) * 11.6 - Math.max(0, i - 6) * 0.7; for (const x of [-1.6, 1.6]) all.add(limb([x, y - 1.5, z], [x * 1.6, y + 6.5 - Math.abs(i - 5) * 0.4, z - 4], 1.1, 0.15, i % 2 ? '#8a6cc0' : '#5f4a8a')); }
  all.add(limb([0, 25, -20], [2 + swing * 2, 20, -25], 0.9, 0.5, '#261d34'));
  return all;
}

/** Sa Mangiadora de Memorias: radici e capelli bianchi, una maschera incrinata, dita lunghissime. */
export function eater(step: number): THREE.Group {
  const all = new THREE.Group(), sway = [0, 1, 0, -1][step % 4] * (step ? 1 : 0);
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
    arm.slice(1).forEach((p, i) => all.add(limb(arm[i], p, 3.2 - i * 0.7, 2.3 - i * 0.8, root)));
    for (const k of [-1.5, -0.5, 0.5, 1.5]) all.add(limb([s * 21, 28 + sway * s * 2, 12], [s * (21.5 + k * 1.6), 15 + Math.abs(k) + sway * s * 2, 15 + k], 0.95, 0.2, '#cfd4cc'));
    const horn: V3[] = [[s * 4.5, 73, 0], [s * 9, 81, -1], [s * 8, 89, 0]];
    horn.slice(1).forEach((p, i) => all.add(limb(horn[i], p, 1.7 - i * 0.6, 1.1 - i * 0.8, '#5a4a38'))); all.add(limb([s * 9, 81, -1], [s * 15, 85, 1], 1, 0.2, '#5a4a38'));
  }
  all.add(limb([-1.8, 61.4, 7.4], [1.8, 61.4, 7.4], 0.6, 0.6, '#11141a'));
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

/** Nonna Elene: gonna scura con la balza, grembiule, scialle e bastone. */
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

/** Gli uomini: berritta, camicia bianca, corpetto d'orbace, ragas nere. Il viandante è vecchio, con la mastruca e il bastone. */
export const shepherd = (step: number) => man(step, false);
export const wanderer = (step: number) => man(step, true);
function man(step: number, old: boolean): THREE.Group {
  const beard = old ? '#e4e0d8' : '#33241d';
  const all = new THREE.Group(), skin = '#c98f68', white = '#ece4d4', black = '#26222c', swing = [0, 1, 0, -1][step % 4] * (step ? 1 : 0);
  for (const s of [-1, 1]) {
    const z = swing * s * 5, lift = Math.max(0, -swing * s) * 2.5;
    all.add(limb([s * 4, 30, 0], [s * 4.6, 15 + lift, z * 0.6 + 1], 5, 4.2, white), limb([s * 4.6, 16 + lift, z * 0.6 + 1], [s * 4.8, 3 + lift, z], 3.6, 3, '#3a2c26'), ball([s * 4.8, 1.8 + lift, z + 2], [2.9, 1.9, 4.6], '#241a16', 18));
    all.add(limb([s * 8.5, 47, 0], [s * 12.4, 38, 1 - swing * s * 2], 3.7, 3.4, white), limb([s * 12.4, 38, 1 - swing * s * 2], [s * 11, 29.5, 5 - swing * s * 4], 3.4, 2.5, white), ball([s * 11, 28.4, 5.6 - swing * s * 4], [2.2, 2.4, 2.2], skin, 14));
  }
  all.add(robe(34, 7.4, 10.6, 13, (u) => (Math.sin(u * 81) > 0.4 ? '#383240' : black), 22));
  all.add(ball([0, 41, 0], [9, 11, 6.6], (_u, _v, p) => (Math.abs(p.x) < 1.8 && p.z > 0 ? white : Math.abs(p.x) < 2.9 && p.z > 0 ? '#c9261a' : '#2f2a36')), limb([0, 34, 0], [0, 35.6, 0], 7.6, 7.6, '#7a4a2a'));
  all.add(ball([0, 55, 0.6], [5.4, 6.4, 5.6], skin), ball([0, 51.8, 2.6], [old ? 5.4 : 4.9, old ? 6.4 : 3.9, old ? 4.8 : 4.2], beard), limb([-1.7, 52.6, 6.6], [1.7, 52.6, 6.6], 0.6, 0.6, '#9a5a4a'), ball([0, 54.8, 6.4], [1.2, 1.5, 1.3], '#b87c58', 14), ...eyes(56.4, 5.6, 2.2, '#1e130f'));
  for (const s of [-1, 1]) all.add(limb([s * 1.2, 58, 5.8], [s * 3.5, 58.2, 5], 0.6, 0.5, beard));
  if (old) {
    all.add(robe(49, 9.6, 12.6, 9, (u, v) => (Math.sin(u * 60 + v * 22) * Math.sin(v * 30 - u * 40) > 0.1 ? '#d9cbb0' : '#a8967a'), 27), limb([15, 0.5, 9 + swing * 2], [12.4, 47, 7], 1, 1.3, '#7a5332'));
  }
  const cap: V3[] = [[0, 58, -0.5], [0, 64, -2], [4.5, 64.5, -4.5], [8.4, 58, -5]];
  cap.slice(1).forEach((p, i) => all.add(limb(cap[i], p, [6.4, 5.4, 4][i], [5.4, 4, 2.6][i], black)));
  return all;
}

/** Le Janas e la madre: veste lunga, corpetto ricamato, velo e capelli sciolti. */
const lady = (skirt: string, trim: string, veil: string, hair: string) => (step: number): THREE.Group => {
  const all = new THREE.Group(), skin = '#ecc4a0', sway = [0, 1, 0, -1][step % 4] * (step ? 1 : 0);
  all.add(robe(36, 6.6, 14.5, 13, (u, v) => (v > 0.88 ? trim : Math.sin(u * 82) > 0.45 ? tone(skirt, 1.35) : skirt)));
  all.add(ball([0, 42, 0], [7.4, 9.4, 5.6], (_u, _v, p) => (p.z > 0 && Math.abs(p.x) < 2.4 ? '#fbf4e6' : p.z > 0 && Math.abs(p.x) < 3.4 ? trim : tone(skirt, 0.8))), limb([0, 48, 0], [0, 52, 0.6], 2.4, 2.2, skin));
  for (const s of [-1, 1]) all.add(limb([s * 7, 47, 0], [s * 10.6, 38, 3 + sway * s], 3, 3.2, '#fbf4e6'), limb([s * 10.6, 38, 3 + sway * s], [s * 4.4, 34, 8.4], 2.6, 1.7, '#fbf4e6'), ball([s * 3.4, 33.8, 9], [1.6, 1.6, 1.6], skin, 12));
  all.add(ball([0, 57, 0.8], [5, 6, 5.2], skin), hood(57.8, 6.6, 15, (_u, v) => (v > 0.92 ? trim : v > 0.55 ? tone(veil, 0.92) : veil)), ball([0, 60.8, 2.8], [4.8, 2.4, 3.4], hair));
  for (const s of [-1, 1]) all.add(ball([s * 2, 57.4, 5.4], [0.8, 0.95, 0.6], '#3a2418', 10), limb([s * 1.1, 59.2, 5.6], [s * 3, 59.2, 5], 0.4, 0.3, hair), limb([s * 4.4, 60, 2], [s * 5, 47, 4], 1.4, 0.7, hair));
  all.add(limb([-1, 54, 5.6], [1, 54, 5.6], 0.45, 0.45, '#b8544a'), ball([0, 47.4, 6], [1.3, 1.3, 0.6], '#dfe6f2', 12, true)); // il pendente
  return all;
};
export const jana = lady('#a8322c', '#ffd86a', '#fff6e0', '#d9dde6');
export const mother = lady('#5a78a8', '#ffe9b0', '#ffffff', '#4a3020');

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
