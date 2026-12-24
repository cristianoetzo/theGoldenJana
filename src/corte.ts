import * as THREE from 'three';
import { BACK, billboard, Kit, mat, pixelTexture, SIDE, tex, worldX, worldZ, type Scenery } from './kit';
import * as paint from './scenery-paint';
import { CART, FOUNTAIN, PLACES, TABLES, WELL } from './tuning';

/** Arcu de Luna, la piazza della fontana: due case di pietra, l'arco verso la vigna, la fontana al centro. */
export function buildCorte(): Scenery {
  const k = new Kit(21), { r } = k, place = PLACES[0], front = -BACK, face = BACK - 12;
  k.ground(paint.courtGround());

  // ---- la collina dietro l'arco: sentiero, filari, nuraghe ----
  const W = 560, D = 260, edge = BACK - 20, gate = worldX(place.exit!.x);
  const rise = (z: number) => THREE.MathUtils.smoothstep(edge - z, 20, 190) * 34;
  const height = (x: number, z: number) => rise(z) + Math.sin(x / 40) * 2 * Math.min(1, (edge - z) / 60) - 0.1;
  const path = (z: number) => gate + Math.sin((edge - z) / 34) * 16 * Math.min(1, (edge - z) / 40);
  k.hill(paint.hillGround(W, D, (z) => path(edge - z) + W / 2, (x, z) => Math.abs(x - W / 2 - gate) < 92 && z > 26 && z < 130), W, edge, D, height);
  for (const s of [-1, 1]) for (let row = 0; row < 5; row++) { const z = edge - 34 - row * 21, x = path(z) + s * 20; k.vines([x, z], [x + s * 66, z], 9, height, 0.6); }
  k.nuraghe(gate + 42, height(gate + 42, edge - 142) - 2, edge - 142, 27, 44);
  for (const [x, z, s] of [[-40, 120, 0.8], [6, 150, 0.7], [110, 128, 0.8], [-120, 100, 1], [170, 110, 1]]) k.tree(r.pick(tex.olive()), x, height(x, edge - z), edge - z, s);

  // ---- casa grande, con la scala esterna ----
  k.house({ x0: -196, x1: -66, z: face, depth: 46, height: 54, rise: 21, seed: 4, openings: [
    { kind: 'door', x: 12, y: 0, w: 13, h: 17 }, { kind: 'window', x: 34, y: 28, w: 11, h: 13 }, { kind: 'window', x: 62, y: 28, w: 11, h: 13 },
    { kind: 'cellar', x: 103, y: 0, w: 14, h: 14 }, { kind: 'door', x: 104, y: 24, w: 12, h: 19 }, { kind: 'window', x: 48, y: 8, w: 8, h: 9 },
  ] });
  k.shutters(-156.5, 28, face, 11, 13);
  k.shutters(-128.5, 28, face, 11, 13);
  k.lantern(-114, 25, face);
  const steps = 10, foot = -142, tread = 4.6;
  for (let i = 0; i < steps; i++) { // gradini di pietra che salgono verso destra
    const x = foot + i * tread, h = (i + 1) * 2.4;
    k.block(x, h / 2, face + 6, tread + 0.1, h, 11, 0, 0, r.pick(['#b5aa92', '#a89d86', '#bfb49c']));
    k.block(x, h + 0.2, face + 6.2, tread + 0.7, 1, 12, 0, 0, '#d6ccb4');
  }
  const top = foot + steps * tread;
  k.box(mat.wood(), 32, 2, 13, top + 13.5, 22, face + 6.5);
  for (const x of [top + 0.5, top + 27]) k.box(mat.wood(), 2, 22, 2, x, 0, face + 11.5);
  const rail = (x0: number, y0: number, x1: number, y1: number, n: number) => {
    const len = Math.hypot(x1 - x0, y1 - y0), bar = k.box(mat.wood(), len, 1.5, 1.7, (x0 + x1) / 2, (y0 + y1) / 2 + 9, face + 12.2);
    bar.rotation.z = Math.atan2(y1 - y0, x1 - x0);
    for (let i = 0; i <= n; i++) k.box(mat.wood(), i % n ? 0.9 : 1.8, 9.6, i % n ? 0.9 : 1.8, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, face + 12.2);
  };
  rail(foot - 1, 2.4, top - 1, 24, 9);
  rail(top - 1, 24, top + 28, 24, 8);
  k.barrel(top + 13, face + 5, 0.9);

  // ---- ala bassa accanto all'arco, coperta di vite ----
  k.house({ x0: -66, x1: 8, z: face - 3, depth: 40, height: 42, rise: 18, seed: 8, openings: [
    { kind: 'door', x: 20, y: 0, w: 14, h: 17 }, { kind: 'window', x: 22, y: 26, w: 10, h: 10 }, { kind: 'window', x: 52, y: 25, w: 10, h: 11 }, { kind: 'window', x: 54, y: 6, w: 7, h: 8 },
  ] });
  k.shutters(-39, 26, face - 3, 10, 10);
  k.shutters(-9, 25, face - 3, 10, 11, false);
  const creeper = (x: number, y: number, z: number, w: number, h: number, seed: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: pixelTexture(paint.ivy(w * 2, h * 2, seed)), alphaTest: 0.5, side: THREE.DoubleSide }));
    k.add(m, x, y - h / 2, z);
  };
  creeper(-4, 43, face - 2, 26, 40, 3);

  // ---- arco verso la vigna, con il cancello di legno ----
  k.arch(gate, face - 2, 13, 17, 8, 52, 41);
  creeper(gate - 14, 43, face + 3.4, 26, 26, 6);
  creeper(gate + 18, 42, face + 3.4, 18, 34, 9);
  const leaves = [-1, 1].map((s) => {
    const hinge = k.add(new THREE.Group(), gate + s * 12.6, 0, face - 1);
    k.box(mat.wood(), 12.2, 25, 1.4, -s * 6.3, 0.5, 0, hinge);
    for (const y of [5, 18]) k.box(mat.iron(), 11.6, 1.3, 0.6, -s * 6.3, y, 0.9, hinge);
    return hinge;
  });

  // ---- casa della loggia: cantina, bucato, balcone ----
  k.house({ x0: 60, x1: 124, z: face - 8, depth: 40, height: 43, rise: 18, seed: 15, openings: [{ kind: 'cellar', x: 10, y: 0, w: 19, h: 15 }, { kind: 'door', x: 28, y: 23, w: 11, h: 16 }, { kind: 'window', x: 44, y: 6, w: 8, h: 9 }] });
  k.box(mat.wood(), 60, 2, 11, 92, 21, face - 2.5);
  for (const x of [63, 82, 102, 121]) k.box(mat.wood(), 2, x === 63 || x === 121 ? 42 : 21, 2, x, x === 63 || x === 121 ? 0 : 22, face + 2);
  for (let x = 65; x < 121; x += 3.4) k.box(mat.wood(), 0.8, 8, 0.8, x, 23, face + 2);
  k.box(mat.wood(), 60, 1.4, 1.6, 92, 31, face + 2);
  ['#8fb7d6', '#f4f1e6', '#d98f86', '#f4f1e6', '#e9d9a8'].forEach((c, i) => k.box(new THREE.MeshLambertMaterial({ color: c }), 6, i % 2 ? 8 : 6, 0.5, 70 + i * 8.5, i % 2 ? 31 : 33, face - 1));
  for (const x of [70, 96]) { k.box(mat.clay(), 14, 2.4, 3, x, 24, face + 4); k.plant(tex.sill(), 34, 18, x, 25.4, face + 6, 0.95); }
  for (const x of [73, 80]) k.barrel(x, face - 3, 0.85);

  k.house({ x0: 124, x1: 204, z: face, depth: 46, height: 50, rise: 20, seed: 19, openings: [
    { kind: 'door', x: 14, y: 0, w: 14, h: 18 }, { kind: 'door', x: 15, y: 26, w: 12, h: 17 }, { kind: 'window', x: 46, y: 27, w: 11, h: 13 }, { kind: 'window', x: 48, y: 7, w: 8, h: 9 },
  ] });
  k.shutters(175.5, 27, face, 11, 13);
  k.box(mat.wood(), 26, 1.8, 9, 145, 24, face + 4.5);
  for (let x = 133; x < 158; x += 2.8) k.box(mat.wood(), 0.8, 8, 0.8, x, 25, face + 8.6);
  k.box(mat.wood(), 26, 1.4, 1.6, 145, 33, face + 8.6);
  k.plant(tex.sill(), 34, 18, 138, 28, face + 10, 0.8); k.plant(tex.sill(), 34, 18, 151, 28, face + 10, 0.8);
  k.lantern(161, 21, face);

  // ---- fontana ----
  const fx = worldX(FOUNTAIN.x), fz = worldZ(FOUNTAIN.y), pale = new THREE.MeshLambertMaterial({ map: mat.stone().map, color: '#cfc5ad', flatShading: true });
  const octagon = (profile: [number, number][]) => { k.lathe(pale, profile, fx, 0, fz, 8).rotation.y = Math.PI / 8; };
  octagon([[24.5, 0], [24.5, 2.4], [21.5, 2.4], [21.5, 4], [20.5, 4], [20.5, 10], [21.8, 10], [21.8, 12.4], [17.6, 12.4], [17.6, 5]]);
  const ripples = pixelTexture(paint.waterTile(), true);
  ripples.repeat.set(1.3, 1.3);
  const water = new THREE.Mesh(new THREE.CircleGeometry(17.8, 8, Math.PI / 8).rotateX(-Math.PI / 2), new THREE.MeshPhongMaterial({ map: ripples, color: '#cfeef0', specular: '#ffe0a8', shininess: 90 }));
  water.position.set(fx, 9.6, fz); water.receiveShadow = true;
  k.group.add(water);
  k.box(pale, 12, 11, 12, fx, 5, fz); k.box(pale, 9, 15, 9, fx, 16, fz); k.box(pale, 12, 2.6, 12, fx, 30, fz); k.box(pale, 7, 2, 7, fx, 32.6, fz);
  k.lathe(pale, [[2, 0], [3.2, 2.4], [2.8, 4.6], [0.9, 6.4], [0, 7.6]], fx, 34.4, fz, 8);
  const jets = new THREE.InstancedMesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), new THREE.MeshBasicMaterial({ color: '#b6ecf5' }), 78), dummy = new THREE.Object3D();
  jets.frustumCulled = false;
  k.group.add(jets);
  k.props.getti = jets;
  // l'acqua annerita: pece lucida con riflessi viola
  const pitch = new THREE.Mesh(new THREE.CircleGeometry(17.8, 8, Math.PI / 8).rotateX(-Math.PI / 2), new THREE.MeshPhongMaterial({ color: '#0b0712', specular: '#6a4aa0', shininess: 40 }));
  pitch.position.set(fx, 9.9, fz);
  k.group.add(pitch);
  k.props.nera = pitch;
  // la luna piena dell'epilogo
  const moon = k.props.luna = new THREE.Mesh(new THREE.PlaneGeometry(52, 52), new THREE.MeshBasicMaterial({ map: pixelTexture(paint.moon()), alphaTest: 0.5, fog: false }));
  moon.position.set(-74, 150, BACK - 262); moon.visible = false;
  const flower = k.props.fiore = billboard(pixelTexture(paint.flowers(30, '#ffffff', '#f4c64a')), 26, 22, 0.42);
  flower.position.set(worldX(163), 0, worldZ(111)); flower.visible = false; k.group.add(flower);
  const sky = new Float32Array(240 * 3), scatter = (n: number) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };
  for (let i = 0; i < 240; i++) sky.set([scatter(i + 1) * 660 - 330, 80 + scatter(i + 900) * 170, BACK - 266], i * 3);
  const stars = k.props.stelle = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(sky, 3)), new THREE.PointsMaterial({ color: '#dfe6ff', size: 1.9, fog: false, transparent: true, opacity: 0 }));
  stars.visible = false; k.group.add(moon, stars);
  // il villaggio come appare nella visione di Sa Filonzana: travi bruciate e pietre cadute
  const ruin = k.props.rovina = k.add(new THREE.Group(), 0, 0, 0), burnt = new THREE.MeshLambertMaterial({ map: mat.wood().map, color: '#4a3a3c' });
  for (const [x, z, long, lean, yaw] of [[-104, -62, 62, 0.5, 0.3], [-86, -58, 54, -0.7, -0.2], [-128, -30, 48, 0.24, 0.9], [92, -62, 66, -0.46, -0.3], [112, -58, 50, 0.8, 0.2], [58, 16, 44, 0.08, 0.6], [-52, 34, 40, 0.06, -0.5], [128, 6, 46, 0.3, -0.9]]) { const b = k.box(burnt, long, 5, 5, x, 3 + Math.abs(Math.sin(lean)) * long / 2, z, ruin); b.rotation.set(0, yaw, lean); }
  for (const [x, z, s] of [[-96, -52, 13], [-112, -46, 9], [-78, -48, 8], [102, -50, 14], [86, -46, 9], [122, -44, 8], [48, 26, 7], [-60, 42, 6], [70, 8, 5], [-34, -40, 6], [30, -44, 7]]) k.rock(x, z, s, 0, ['#8a8078', '#746a66', '#9a8e84'], ruin);
  ruin.visible = false;
  jets.visible = false;
  const flow = (time: number) => {
    for (let i = 0; i < jets.count; i++) {
      const t = (i / 26 + time * 1.1) % 1, a = [Math.PI / 2, Math.PI * 1.02, -0.06][i % 3], out = 5 + t * 8.4;
      dummy.position.set(fx + Math.cos(a) * out, 25 + t * 2 - t * t * 17.4, fz + Math.sin(a) * out);
      dummy.scale.setScalar(0.9 + ((i * 7) % 5) * 0.09); dummy.updateMatrix();
      jets.setMatrixAt(i, dummy.matrix);
    }
    jets.instanceMatrix.needsUpdate = true;
    ripples.offset.set(Math.sin(time * 0.5) * 0.04, time * 0.03);
  };

  // ---- pozzo, carro, tavoli ----
  const wx = worldX(WELL.x), wz = worldZ(WELL.y);
  for (let row = 0; row < 3; row++) for (let i = 0; i < 11; i++) { const a = (i + row / 2) / 11 * Math.PI * 2; k.block(wx + Math.cos(a) * 8, row * 4 + 2, wz + Math.sin(a) * 8, 4.6, 3.8, 3.6, Math.PI / 2 - a); }
  k.add(new THREE.Mesh(new THREE.CylinderGeometry(6.6, 6.6, 9, 14), mat.dark()), wx, 4.5, wz);
  for (const s of [-1, 1]) k.box(mat.wood(), 2, 29, 2, wx + s * 8, 0, wz);
  k.box(mat.wood(), 21, 2.2, 2.2, wx, 27, wz);
  k.box(mat.basket(), 0.7, 14, 0.7, wx, 14, wz);
  k.lathe(mat.wood(), [[0, 0], [2, 0], [2.6, 4], [2.1, 4], [1.8, 1], [0, 1]], wx, 11, wz, 10);
  k.basket(wx - 9, wz + 13, 0.8);
  k.cart(worldX(CART.x) - 2, worldZ(CART.y), 0.5);
  for (const t of TABLES) k.table(worldX(t.x), worldZ(t.y));

  // ---- muretti attorno, più bassi davanti per non coprire il gioco ----
  k.wall(-SIDE - 7, BACK + 4, -SIDE - 7, front + 4, 13, 7);
  k.wall(SIDE + 7, 12, SIDE + 7, front + 4, 13, 7);
  k.wall(-SIDE - 9, front + 12, -34, front + 12, 8, 7);
  k.wall(34, front + 12, SIDE + 9, front + 12, 8, 7);

  // ---- vita quotidiana lungo i muri ----
  for (const [x, z, s] of [[-66, 5, 1], [-58, 9, 0.8], [30 + gate, 9, 1], [38 + gate, 12, 0.85]]) k.jar(x, face + z, s);
  for (const [x, z, s] of [[-28, 6, 0.85], [-20, 8, 1]]) k.basket(x, face + z, s);
  for (const [x, z, s] of [[-7, 7, 1.1], [gate - 20, 8, 1], [122, 9, 1.2], [166, 9, 1.1], [-172, 9, 1]]) k.pot(x, face + z, s);
  for (const [x, z] of [[-134, -78], [-123, -80]]) k.barrel(x, z);
  k.basket(-128, -69, 0.9);
  for (const [x, z, s] of [[-64, 14, 1], [64, 15, 1.1], [88, 14, 1]]) k.basket(x, front + z - 14, s);

  // pergola a destra, oltre il pozzo
  const px = SIDE + 22;
  for (const x of [px - 14, px + 26]) for (const z of [BACK + 14, BACK + 74]) k.box(mat.wood(), 2.6, 30, 2.6, x, 0, z);
  for (let z = BACK + 10; z <= BACK + 78; z += 8.5) k.box(mat.wood(), 48, 1.6, 1.6, px + 6, 31, z);
  for (const x of [px - 14, px + 26]) k.box(mat.wood(), 2, 2, 70, x, 29.4, BACK + 44);
  for (let i = 0; i < 44; i++) k.plant(r.pick(tex.vine()), 60, 62, px + r.between(-14, 28), 20, BACK + r.between(8, 80), r.between(0.4, 0.56), r.next() > 0.5);
  for (const [x, z] of [[2, 26], [13, 24], [6, 38]]) k.barrel(px + x, BACK + z);
  k.box(mat.wood(), 22, 1.6, 7, px + 8, 6, BACK + 58);
  for (const x of [px, px + 16]) k.box(mat.wood(), 1.6, 6, 6, x, 0, BACK + 58);

  // ---- verde fuori dai muri ----
  for (const [x, z, s, t] of [[-186, -30, 1.15, 0], [-196, 48, 1.1, 1], [212, 34, 1.1, 1], [198, 82, 0.9, 0]]) k.tree(tex.olive()[t], x, 0, z, s);
  for (const [x, z, s] of [[-166, 14, 0.9], [-172, 84, 1], [168, 62, 0.9]]) k.plant(r.pick(tex.cactus()), 56, 60, x, 0, z, s, r.next() > 0.5);
  for (let x = -220; x < 230; x += r.between(26, 44)) if (Math.abs(x) > 30) k.bush(x, 0, front + r.between(38, 54), r.between(0.8, 1.1), 0.3);
  const outside = (x: number, z: number) => Math.abs(x) > SIDE + 13 || (z > front + 18 && Math.abs(x) > 26);
  k.scatter(paint.tuft(1), 90, outside);
  k.scatter(paint.tuft(2), 90, outside);
  k.scatter(paint.flowers(4, '#e8543a', '#ffe08a'), 34, outside);

  k.lamp(80, 14, face + 4);
  k.haze('beam', [[-120, 70, -60, 60, 190], [-62, 70, -30, 34, 190], [10, 70, -70, 50, 190]], 0.13);
  k.chest(worldX(PLACES[0].chest.x), worldZ(PLACES[0].chest.y));
  k.slabs(PLACES[0].finds);
  return k.finish({ pitch: 0.5, aim: 20 }, (time, open) => {
    flow(time);
    leaves.forEach((h, i) => { h.rotation.y = (i ? -1 : 1) * open * 1.75; });
  });
}
