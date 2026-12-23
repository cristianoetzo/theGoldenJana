import * as THREE from 'three';
import { ball, limb, surface, tone, type V3 } from './model';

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
