import * as THREE from 'three';
import { ball, folded, limb, surface, tone, type V3 } from './model';

/** Le figure del gioco come statuine: circa un'unità per pixel, piedi a zero, sguardo verso +z. */

export interface Pose { stride: number; lift: number; sway: number; bob: number; lean: number; arm: 'rest' | 'back' | 'swing' | 'end' }
const STILL: Pose = { stride: 0, lift: 0, sway: 0, bob: 0, lean: 0, arm: 'rest' };

export const WALK = 6;
export const POSES: Record<string, Pose> = {
  idle: STILL,
  ...Object.fromEntries(Array.from({ length: WALK }, (_, i) => {
    const a = i / WALK * Math.PI * 2;
    return [`walk${i}`, { ...STILL, stride: Math.sin(a), lift: Math.cos(a), sway: Math.sin(a) * 0.13, bob: Math.abs(Math.cos(a)) * 2, lean: 0.05 }];
  })),
  whip0: { ...STILL, arm: 'back', stride: -0.5, lean: -0.05 },
  whip1: { ...STILL, arm: 'swing', stride: 0.9, lean: 0.12 },
  whip2: { ...STILL, arm: 'end', stride: 0.9, lean: 0.1 },
  dash: { ...STILL, stride: 1.3, lean: 0.3, sway: -0.16, arm: 'back' },
};

const C = {
  linen: '#fbf8f0', skin: '#e2a677', hair: '#1e1210', red: '#e02a1c', black: '#25222e', green: '#3f9f3a', gold: '#f2b93e',
  purple: '#6d5cc8', blue: '#2c5fd0', rose: '#d8365c', leaf: '#4f9c46', silver: '#c9ccd2', wood: '#6b4128',
};
const wrap = (u: number) => (u > 0.5 ? u - 1 : u) * Math.PI * 2; // angolo dal davanti: 0 di fronte, positivo alla sua sinistra

/** Fiori ricamati lungo il bordo del grembiule: angolo e altezza. */
const FLOWERS: [number, number, number][] = [
  ...[-0.52, -0.3, -0.08, 0.14, 0.36].map((a, i): [number, number, number] => [a, 0.8, i % 2 ? 0.05 : 0.062]),
  [-0.53, 0.67, 0.055], [-0.54, 0.54, 0.045], [0.5, 0.71, 0.08], [0.53, 0.57, 0.06], [0.54, 0.45, 0.045],
];

function skirtColor(a: number, t: number): string {
  if (t > 0.975) return C.red;
  if (t > 0.91) return C.black;
  const edge = 0.98 - t * 0.05;
  if (Math.abs(a) < edge) {
    const inner = Math.abs(a) < 0.68, panel = t < 0.85;
    if (!inner || !panel) return tone(C.green, 1 + 0.16 * Math.sin(a * 30));
    if (Math.abs(a) > 0.63 || t > 0.832) return C.gold;
    for (const [fa, ft, r] of FLOWERS) {
      const d = Math.hypot(a - fa, (ft - t) * 1.9);
      if (d < r) return d < r * 0.35 ? '#ffd9a0' : C.rose;
      if (d < r * 1.5) return Math.sin(a * 60 + t * 90) > 0.1 ? C.leaf : Math.sin(a * 90) > 0.6 ? C.blue : C.black;
    }
    return C.black;
  }
  return t > 0.8 && t < 0.822 ? C.gold : C.black;
}

function torsoColor(a: number, y: number): string {
  const s = Math.abs(a);
  if (y > 71 && s < 1.1) return C.skin;
  if (s < 0.6) return s < 0.17 && Math.sin(y * 3.2) > 0.2 ? '#d9dae4' : s > 0.28 && Math.sin(a * 34) > 0.55 ? '#dfe0ea' : C.linen;
  if (s < 0.78) return C.purple;
  if (s < 1.14) return C.black;
  if (y < 58) return C.black;
  return Math.abs(s - 2.4) < 0.3 && y > 60 && y < 64 && Math.sin(a * 40) > 0 ? C.gold : C.red;
}

/** Manica: rosso ricamato, fascia nera, righe bianche e viola. */
const sleevePaint = (upper: boolean) => (u: number, v: number): string => {
  if (upper) {
    if (v < 0.42) return C.red;
    const k = Math.sin(u * 25) * Math.sin(v * 26);
    return k > 0.45 ? '#ffd98a' : k < -0.6 ? C.blue : k > 0.2 ? '#f07a3a' : C.red;
  }
  if (v < 0.22) return C.black;
  if (v < 0.42) return Math.sin(u * 50) > 0 ? C.linen : C.purple;
  if (v < 0.55) return C.black;
  return C.linen;
};

function arm(shoulder: V3, elbow: V3, wrist: V3): THREE.Object3D[] {
  const mid = (k: number): V3 => [elbow[0] + (wrist[0] - elbow[0]) * k, elbow[1] + (wrist[1] - elbow[1]) * k, elbow[2] + (wrist[2] - elbow[2]) * k];
  return [
    limb(shoulder, elbow, 4.6, 4.4, sleevePaint(true), false, 0.6), ball(elbow, [4.3, 4.3, 4.3], C.black),
    limb(elbow, wrist, 4.3, 2.6, sleevePaint(false)), ball([mid(0.62)[0], mid(0.62)[1] - 1.6, mid(0.62)[2]], [4.3, 4.6, 4.3], (u) => (Math.sin(u * 44) > 0.5 ? '#dcdde8' : C.linen)),
    ball(mid(0.96), [2.9, 1.9, 2.9], (u) => (Math.sin(u * 38) > 0 ? C.gold : '#b52a2a')), ball(mid(1.12), [2.3, 2.9, 2.2], C.skin),
  ];
}

export function atzara(pose: Pose): THREE.Group {
  const all = new THREE.Group(), body = new THREE.Group();

  for (const side of [-1, 1]) { // scarpe con la fibbia
    const z = pose.stride * side * 8 + 6, y = Math.max(0, pose.lift * side) * 3;
    all.add(ball([side * 6, 2.6 + y, z], [4, 2.7, 6], '#30231f'), ball([side * 6, 4.6 + y, z + 2], [1.7, 0.9, 1.3], C.gold, 10));
  }

  const WAIST = 50, HEM = 8.5;
  const skirt = surface((u, v) => {
    const a = wrap(u), r = 9.5 + 12.5 * v ** 0.85 + Math.sin(a * 34) * 0.75 * Math.min(1, v * 2);
    const drop = (WAIST - HEM) * v, kick = Math.max(0, Math.cos(a)) * Math.abs(pose.stride) * 3.2 * v * v;
    return [Math.sin(a) * r + pose.sway * drop, WAIST - drop, Math.cos(a) * r * 0.9 + kick - pose.lean * drop * 0.6];
  }, (u, v) => { const a = wrap(u); return tone(skirtColor(a, v), 0.8 + 0.3 * Math.sin(a * 34) + (v < 0.12 ? -0.2 : 0)); }, 420, 90);
  body.add(skirt);

  body.add(surface((u, v) => { // busto
    const a = wrap(u), y = 50 + v * 24;
    const r = v < 0.62 ? 8.6 + Math.sin(v / 0.62 * Math.PI / 2) * 2.4 : 11 - ((v - 0.62) / 0.38) ** 1.7 * 7;
    const chest = Math.max(0, Math.cos(a)) * Math.exp(-(((v - 0.52) / 0.2) ** 2)) * 2;
    return [Math.sin(a) * r * 1.08, y, Math.cos(a) * r * 0.76 + chest];
  }, (u, _v, p) => torsoColor(wrap(u), p.y), 160, 60));
  body.add(surface((u, v) => { // fascia verde drappeggiata
    const a = wrap(u), r = 9.9 + Math.sin(v * Math.PI) * 1.3 + Math.sin(v * 20 + a) * 0.35;
    return [Math.sin(a) * r * 1.05, 46.5 + v * 8.5, Math.cos(a) * r * 0.86];
  }, (u, v) => tone(C.green, 1.05 + 0.25 * Math.sin(v * 20 + wrap(u))), 90, 40));
  for (const side of [-1, 1]) { // falde ricamate con la frangia rossa
    body.add(ball([side * 5.6, 43, 9.4], [6.2, 7.6, 1.8], (_u, _v, p) => {
      const x = p.x - side * 5.6, y = p.y - 43, d = Math.hypot(x / 6.2, y / 7.6);
      if (d > 0.8) return Math.sin(Math.atan2(y, x) * 30) > 0 ? C.red : '#8f1614';
      if (d > 0.62) return C.gold;
      const k = Math.sin(x * 1.9 + 1) * Math.sin(y * 1.7);
      return k > 0.45 ? '#f3dfa8' : k < -0.6 ? C.blue : k > 0 ? '#c2342c' : '#a8231f';
    }, 60));
    body.add(ball([side * 7.4, 66, 8], [1.7, 1.7, 1], (u) => [C.gold, C.rose, C.leaf, C.blue][Math.floor(u * 12) % 4], 16)); // coccarde
  }
  for (let i = -4; i <= 4; i++) body.add(ball([i * 1.05, 70 - (4 - Math.abs(i)) * 0.75, 7.6 + (4 - Math.abs(i)) * 0.35], [0.75, 0.75, 0.75], C.gold, 8, true));
  for (const side of [-1, 1]) body.add(ball([side * 1.1, 66, 9.8], [1.3, 1.3, 1], C.gold, 12, true));

  // il suo braccio sinistro è sul fianco, con il fiocco blu; il destro regge lo scettro
  body.add(...arm([10, 68, 0], [19.5, 57, -1], [11, 49, 5]));
  for (const [dx, dy] of [[0, 1.8], [1.7, 0], [0, -1.8], [-1.7, 0]]) body.add(ball([21.5 + dx, 60 + dy, 3], [1.7, 1.7, 1.3], C.blue, 12));
  const reach: Record<Pose['arm'], [V3, V3, V3]> = { // gomito, polso, punta dello scettro
    rest: [[-18, 57, 1], [-19, 45, 8], [-33, 33, 17]],
    back: [[-18, 66, -5], [-19, 78, -10], [-23, 96, -20]],
    swing: [[-15, 63, 10], [-10, 62, 21], [-4, 64, 40]],
    end: [[-9, 60, 12], [2, 56, 20], [17, 50, 33]],
  };
  const [elbow, wrist, tip] = reach[pose.arm];
  body.add(...arm([-10, 68, 0], elbow, wrist));
  const along = (k: number): V3 => [wrist[0] + (tip[0] - wrist[0]) * k, wrist[1] + (tip[1] - wrist[1]) * k, wrist[2] + (tip[2] - wrist[2]) * k];
  body.add(limb(along(-0.35), along(0.42), 1.2, 1.3, C.wood), limb(along(0.38), along(0.8), 1.5, 1.7, (_u, v) => (Math.sin(v * 40) > 0.3 ? '#eceef2' : '#9a9ea8'), true));
  body.add(ball(along(0.9), [3.6, 3.6, 3.6], (u, v) => (Math.sin(u * 38) > -0.1 || v < 0.2 || v > 0.8 ? '#eceef2' : '#5a5d68'), 30, true), ball(along(1.12), [1.5, 1.5, 1.5], C.silver, 12, true));

  // borsetta ricamata
  body.add(limb([12, 49, 7], [16.5, 36, 9], 0.6, 0.6, C.gold));
  body.add(ball([17, 29, 9.5], [5.2, 6.8, 3], (_u, _v, p) => {
    const d = Math.hypot((p.x - 17) / 5.2, (p.y - 29) / 6.8);
    if (p.y > 32 || d > 0.8) return C.gold;
    return d < 0.34 ? C.rose : Math.sin(p.x * 3 + p.y * 2) > 0.5 ? C.leaf : C.black;
  }, 36));

  // testa
  const head = new THREE.Group();
  head.add(limb([0, 70, 0.5], [0, 78, 1.5], 3.6, 3.8, tone(C.skin, 0.8)));
  head.add(surface((u, v) => {
    const a = wrap(u), b = v * Math.PI, jaw = 1 - Math.max(0, -Math.cos(b)) * 0.3;
    const x = Math.sin(a) * Math.sin(b) * 7 * jaw, y = 82 + Math.cos(b) * 9.2, z = 2 + Math.cos(a) * Math.sin(b) * 7.2;
    const nose = Math.exp(-((x / 1.2) ** 2) - ((y - 80.4) / 1.8) ** 2) * (z > 2 ? 1.4 : 0);
    return [x, y, z + nose];
  }, (_u, _v, p) => {
    const x = Math.abs(p.x), y = p.y;
    if (p.z < 3 || y > 88.3) return C.hair;
    const eye = Math.hypot((x - 2.95) / 1.85, (y - 82.3) / 1.45);
    if (eye < 1) return Math.hypot(x - 2.85, (y - 82.3) * 0.8) < 1.05 ? (p.x + 2.85 * -Math.sign(p.x) < -0.2 && y > 82.6 ? '#fff' : '#2a1510') : '#fffaf0';
    if (eye < 1.38 && y > 82.5) return '#3a1f18'; // ciglia
    if (x > 1.5 && x < 5 && Math.abs(y - (86 - (x - 3.2) ** 2 * 0.2)) < 0.36) return '#4a2a20'; // sopracciglia ad arco
    if (x < 2 && Math.abs(y - (77 + x * x * 0.12)) < 0.85 - x * 0.28) return y > 77.1 + x * x * 0.12 ? '#b84a44' : '#d8695e'; // un accenno di sorriso
    if (Math.hypot(x - 4.4, y - 79) < 1.6) return '#ec9f7e';
    return C.skin;
  }, 150, 150));
  const P: Record<string, V3> = {
    A: [-19, 99, -1], B: [-7.5, 90.5, 6.5], C: [1.5, 98, 6], D: [19, 91.5, -3], E: [14, 77, -2.5], F: [-17, 72, -2], K: [-6.4, 73.5, 5.5], L: [6.4, 73.5, 5.5],
    TL: [-7.6, 83, 4], TR: [7.6, 83, 4], FR: [0, 90.6, 8], BT: [0, 95, -7], BM: [0, 84, -12.5], BL: [0, 66, -9.5], SL: [-11, 82, -6], SR: [11, 82, -6], LL: [-10, 68, -6], LR: [10, 68, -6],
  };
  head.add(folded(P, ['A B TL', 'A TL F', 'TL K F', 'A F SL', 'SL F LL', 'A B BT', 'B C BT', 'C D BT', 'A BT SL', 'SL BT BM', 'D BT SR', 'SR BT BM', 'B FR TL', 'B C FR', 'C D FR', 'FR D TR',
    'D E TR', 'TR E L', 'D E SR', 'SR E LR', 'SL LL BM', 'LL BL BM', 'SR LR BM', 'LR BL BM'], C.linen));
  head.add(surface((u, v) => { // soggolo attorno al collo
    const a = wrap(u), r = 6.6 + v * 3.4 + Math.sin(a * 5 + v * 7) * 0.4;
    return [Math.sin(a) * r, 73.6 - v * 6, 2 + Math.cos(a) * r * 0.92];
  }, (_u, v) => (Math.sin(v * 17) > 0.6 ? '#cfd0dc' : C.linen), 60, 24));
  head.scale.setScalar(1.17); // un po' più grande del vero: il viso deve leggersi
  head.position.set(0, -12.4, 0);
  body.add(head);

  body.position.y = pose.bob;
  body.rotation.x = pose.lean;
  all.add(body);
  return all;
}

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
