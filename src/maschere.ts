import * as THREE from 'three';
import { BACK, billboard, Kit, mat, pixelTexture, SIDE, tex, worldX, worldZ, type Scenery } from './kit';
import * as paint from './scenery-paint';
import { COLUMNS, CORNERS, DEEP_WELL, MIRROR, PLACES, PYRE, STALLS, type Place } from './tuning';

/** I luoghi del capitolo III: la piazza della festa, i vicoli e il santuario sotto la città. */
const front = -BACK, edge = BACK - 8;
const place = (id: Place['id']) => PLACES.find((p) => p.id === id)!;
const FLAGS = ['#d8402e', '#ffd06a', '#5fae8a', '#f3ead8', '#8a5ab8', '#e07a3a'];
const cloth = (color: string) => new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide });
const FACES = Array.from({ length: 8 }, (_, i) => paint.wallMask(i + 1));

/** Una maschera appesa al muro. */
function hang(k: Kit, x: number, y: number, z: number, size: number, kind: number): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(11 * size, 14 * size), new THREE.MeshLambertMaterial({ map: pixelTexture(FACES[kind % FACES.length]), alphaTest: 0.5 }));
  m.castShadow = true;
  return k.add(m, x, y, z);
}

/** Festoni di bandierine tra due punti. */
function bunting(k: Kit, a: THREE.Vector3, b: THREE.Vector3, sag: number): void {
  const n = Math.round(a.distanceTo(b) / 8), shape = new THREE.Shape([new THREE.Vector2(-2.6, 0), new THREE.Vector2(2.6, 0), new THREE.Vector2(0, -6.4)]), flag = new THREE.ShapeGeometry(shape);
  const at = (t: number) => a.clone().lerp(b, t).setY(a.y + (b.y - a.y) * t - Math.sin(t * Math.PI) * sag);
  for (let i = 0; i < n; i++) {
    const p = at(i / n), q = at((i + 1) / n), m = p.clone().lerp(q, 0.5), rope = k.box(mat.wood(), p.distanceTo(q) + 0.2, 0.5, 0.5, m.x, m.y, m.z);
    rope.rotation.set(0, -Math.atan2(q.z - p.z, q.x - p.x), 0); rope.rotateZ(Math.atan2(q.y - p.y, Math.hypot(q.x - p.x, q.z - p.z)));
    const f = new THREE.Mesh(flag, cloth(FLAGS[i % FLAGS.length])); f.castShadow = true;
    k.add(f, m.x, m.y, m.z + 0.3);
  }
}

/** Le case che salgono sulla montagna, dietro la prima fila. */
function terraces(k: Kit, seed: number, lit: boolean): void {
  const { r } = k;
  for (let row = 0; row < 3; row++) for (let x = -250 + row * 22; x < 250; x += r.between(58, 82)) {
    if (row === 0 && Math.abs(x) < 34) continue;
    const w = Math.round(r.between(46, 66)), left = Math.round(x);
    k.house({ x0: left, x1: left + w, z: edge - 62 - row * 44, y: 26 + row * 26, depth: 34, height: Math.round(r.between(28, 40)), rise: r.between(11, 16), seed: seed + row * 9 + Math.round(x), openings: [{ kind: lit ? 'window' : 'hole', x: 9, y: 15, w: 8, h: 9 }, { kind: r.next() > 0.4 ? 'window' : 'hole', x: 30, y: 14, w: 8, h: 9 }] });
  }
}

function crag(k: Kit, tones: string[]): void {
  const m = billboard(pixelTexture(paint.mountains(9, 460, 96, tones)), 460, 96, 1.7);
  m.material.fog = false; m.castShadow = false;
  m.position.set(0, 74, edge - 240);
  k.group.add(m);
}

export function buildPiazza(): Scenery {
  const k = new Kit(61), { r } = k, { chest, exit } = place('piazza'), px = worldX(PYRE.x), pz = worldZ(PYRE.y), alley = worldX(exit!.x);
  k.nearFrom = 20;
  const warm = [['#9a8c84', '#b8aa9e', '#665a58'], ['#a69890', '#c2b4a6', '#6e605c'], ['#8c7e7a', '#a89a92', '#5c5050']];
  k.ground(paint.cobbles(61, 15, warm, [['#c8b89c', '#e2d4b8', '#8a7a68'], ['#bcab92', '#d8c8ac', '#80705e']], ['#4c4244', '#584c4a', '#403638', '#5c5a40'], (x, y) => Math.min(Math.abs(Math.hypot(x - PYRE.x, (y - PYRE.y) * 1.1) - 34) - 5, Math.abs(Math.hypot(x - PYRE.x, (y - PYRE.y) * 1.1) - 66) - 4, Math.hypot(x - PYRE.x, y - PYRE.y) > 66 ? Math.abs(x - 144) - 9 : 9)), '#4c4244');
  crag(k, ['#4a3862', '#5a4470', '#3e2f56', '#6a507c']);
  terraces(k, 61, true);

  // ---- le case della piazza: il vicolo sta tra le prime due ----
  k.house({ x0: -200, x1: alley - 66, z: edge, depth: 44, height: 56, rise: 20, seed: 62, openings: [{ kind: 'window', x: 26, y: 30, w: 11, h: 13 }, { kind: 'door', x: 60, y: 0, w: 14, h: 18 }] });
  k.house({ x0: alley - 66, x1: alley - 14, z: edge + 3, depth: 44, height: 48, rise: 18, seed: 63, openings: [{ kind: 'door', x: 8, y: 0, w: 14, h: 18 }, { kind: 'window', x: 30, y: 27, w: 11, h: 12 }] });
  k.house({ x0: alley + 14, x1: alley + 92, z: edge + 2, depth: 46, height: 62, rise: 20, seed: 64, openings: [{ kind: 'door', x: 31, y: 0, w: 17, h: 22 }, { kind: 'window', x: 10, y: 36, w: 11, h: 14 }, { kind: 'window', x: 34, y: 36, w: 11, h: 14 }, { kind: 'window', x: 57, y: 36, w: 11, h: 14 }] });
  k.house({ x0: alley + 92, x1: alley + 156, z: edge, depth: 44, height: 46, rise: 18, seed: 65, openings: [{ kind: 'cellar', x: 9, y: 0, w: 18, h: 16 }, { kind: 'window', x: 14, y: 26, w: 10, h: 11 }, { kind: 'window', x: 42, y: 26, w: 10, h: 11 }] });
  k.house({ x0: alley + 156, x1: alley + 236, z: edge + 4, depth: 44, height: 54, rise: 20, seed: 66, openings: [{ kind: 'door', x: 14, y: 0, w: 14, h: 18 }, { kind: 'window', x: 14, y: 30, w: 10, h: 12 }] });
  k.arch(alley, edge, 11, 18, 8, 28, 40);
  k.box(mat.dark(), 28, 60, 2, alley, 0, edge - 44);
  k.shutters(alley - 30.5, 27, edge + 3, 11, 12);
  for (const x of [15.5, 62.5]) k.shutters(alley + 14 + x, 36, edge + 2, 11, 14);
  // il balcone del governatore, con il drappo e la grande maschera
  k.box(mat.wood(), 62, 2.4, 11, alley + 53, 31, edge + 7);
  for (let x = -29; x <= 29; x += 3.2) k.box(mat.iron(), 0.8, 9, 0.8, alley + 53 + x, 33, edge + 12);
  k.box(mat.iron(), 60, 1.2, 1.2, alley + 53, 42, edge + 12);
  k.box(cloth('#6a1f3a'), 26, 17, 0.6, alley + 53, 17, edge + 13); k.box(cloth('#e0b050'), 26, 1.6, 0.8, alley + 53, 16, edge + 13);
  hang(k, alley + 53, 26.5, edge + 14, 1.25, 5);
  [[-178, 46], [-152, 24], [-120, 46], [alley - 48, 36], [alley + 24, 26], [alley + 82, 26], [alley + 126, 38], [alley + 146, 20], [alley + 200, 40], [alley + 212, 22]].forEach(([x, y], i) => hang(k, x, y, edge + 5, 0.95 + (i % 3) * 0.12, i));
  k.lantern(alley - 14, 24, edge + 5);

  // ---- "sa tuva": il grande fuoco della festa ----
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; k.block(px + Math.cos(a) * 15, 1.6, pz + Math.sin(a) * 13, 6.4, 3.4, 4.6, Math.PI / 2 - a, 0, r.pick(['#8c8280', '#7a706e', '#9a8f8a'])); }
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, log = k.box(mat.wood(), 4.4, 26, 4.4, px + Math.cos(a) * 6.4, 0, pz + Math.sin(a) * 5.6); log.rotation.set(-Math.sin(a) * 0.3, a, Math.cos(a) * 0.3); }
  k.fires.push([px, 6, pz, 1.5]);
  k.lamp(px, 24, pz + 8, '#ff9a3c');

  // ---- i banchi con le maschere in vendita ----
  STALLS.forEach((s, i) => {
    const x = worldX(s.x), z = worldZ(s.y), tone = FLAGS[i % 3], low = z > 30;
    k.box(mat.wood(), 25, 8, 11, x, 0, z);
    if (low) { for (let n = 0; n < 5; n++) k.box(cloth(FLAGS[(n + i) % 6]), 3.4, 2.4, 6, x - 9 + n * 4.5, 8, z); return; } // davanti il banco è senza tenda
    for (const a of [-12, 12]) k.box(mat.wood(), 1.6, 29, 1.6, x + a, 0, z - 4);
    for (let n = 0; n < 6; n++) { const strip = k.box(cloth(n % 2 ? '#f3ead8' : tone), 4.6, 0.8, 17, x - 11.5 + n * 4.6, 26, z); strip.rotation.x = 0.24; }
    for (let n = 0; n < 4; n++) hang(k, x - 9 + n * 6, 17, z - 3, 0.62, i * 3 + n);
    for (let n = 0; n < 3; n++) k.basket(x - 7 + n * 7, z + 8, 0.6);
  });

  // ---- festoni, lampioni di carta, botti ----
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  for (const [a, b] of [[v(-160, 52, edge + 6), v(-34, 60, edge + 6)], [v(alley + 96, 58, edge + 6), v(alley + 230, 52, edge + 6)], [v(-150, 50, -10), v(alley + 14, 58, edge + 6)], [v(alley + 92, 58, edge + 6), v(156, 50, -16)]]) bunting(k, a, b, 9);
  for (const [x, z] of [[-150, -10], [156, -16]]) k.box(mat.wood(), 3, 52, 3, x, 0, z);
  k.lamp(-104, 26, -34, '#ffb45a');
  for (const [x, z] of [[-128, edge + 12], [-119, edge + 14], [60, edge + 12], [136, edge + 14]]) k.barrel(x, z);
  for (const [x, z] of [[-60, edge + 13], [88, edge + 13]]) k.pot(x, z);
  for (const s of [-1, 1]) { k.wall(s * (SIDE + 18), BACK, s * (SIDE + 18), 30, 14, 7); for (let i = 0; i < 4; i++) k.plant(tex.sill(), 34, 18, s * (SIDE + 18), 14, -54 + i * 24, 0.9); }
  k.wall(-240, front + 44, -26, front + 44, 8, 8); k.wall(26, front + 44, 240, front + 44, 8, 8);
  k.haze('mist', [[-150, 46, edge - 90, 300, 60], [150, 50, edge - 100, 300, 60]], 0.3, '#d88aa0');
  k.chest(worldX(chest.x), worldZ(chest.y));
  k.slabs(place('piazza').finds);
  return k.finish({ pitch: 0.4, aim: 24 });
}

export function buildVicoli(): Scenery {
  const k = new Kit(71), { r } = k, { chest } = place('vicoli'), wx = worldX(DEEP_WELL.x), wz = worldZ(DEEP_WELL.y);
  k.nearFrom = 22;
  k.ground(paint.cobbles(71, 12, [['#6a6a80', '#8486a0', '#44445a'], ['#747288', '#8e8ca6', '#4a485e'], ['#5e6078', '#787c96', '#3c3e54']], [['#9a90a0', '#b8aebc', '#665e74'], ['#8e8698', '#aaa2b2', '#5e5870']], ['#30303f', '#3a3a4a', '#2a2a38', '#3c463c'], (x, y) => Math.min(Math.abs(x - 144 - Math.sin(y / 24) * 12) - 10, y < 100 ? Math.abs(y - 74 - (x - 144) * 0.12) - 8 : 9)), '#30303f');
  crag(k, ['#232a50', '#2c3560', '#1c2244', '#363f6c']);
  terraces(k, 71, false);

  // ---- case strette, con una scala che sale nel buio ----
  const row = [[-206, -142, 58], [-142, -86, 70], [-86, -44, 54], [-12, 40, 66], [40, 96, 56], [96, 146, 72], [146, 212, 58]];
  row.forEach(([x0, x1, h], i) => k.house({ x0, x1, z: edge + (i % 2) * 4, depth: 44, height: h, rise: 18, seed: 72 + i, openings: [{ kind: i % 3 === 1 ? 'cellar' : 'door', x: 8, y: 0, w: 13, h: 17 }, { kind: i % 2 ? 'window' : 'hole', x: 26, y: 30, w: 9, h: 11 }, { kind: i % 3 ? 'hole' : 'window', x: 10, y: 34, w: 8, h: 10 }] }));
  for (let i = 0; i < 9; i++) k.block(-28, i * 1.7 + 0.8, edge + 2 - i * 5, 31, 1.7 + i * 0.1, 5.4, 0, 0, r.pick(['#8a889c', '#9896aa', '#7c7a90']));
  k.box(mat.dark(), 40, 90, 2, -28, 10, edge - 46);
  for (const [i, [x, y]] of [[-160, 30], [-112, 48], [-64, 34], [8, 26], [62, 24], [118, 50], [172, 32]].entries()) hang(k, x, y, edge + 6, 1, i + 2);
  k.lantern(-44, 24, edge + 4);

  // ---- spigoli di case che fanno da vicoli ----
  CORNERS.forEach((c, i) => {
    const x = worldX(c.x), z = worldZ(c.y);
    if (i === 2) { k.jar(x - 4, z, 1.1); k.jar(x + 6, z + 1, 0.8); return; }
    if (z > 30) { k.barrel(x - 4, z, 1); k.barrel(x + 6, z + 2, 0.8); k.basket(x, z + 8, 0.9); return; }
    if (i < 2) { k.block(x, 9, z, 20, 18, 21, 0, 0, i ? '#8a869a' : '#7e7a90'); k.block(x, 18.6, z, 22, 2, 23, 0, 0, '#a8a4b6'); if (i) k.plant(tex.sill(), 34, 18, x, 19, z + 8, 0.7); else k.pot(x, z, 0.9, 19.5); }
    else k.cart(x, z, 0.5);
  });

  // ---- il pozzo che scende sotto la città ----
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; for (let y = 0; y < 3; y++) k.block(wx + Math.cos(a + y * 0.2) * 12, y * 3.6 + 1.8, wz + Math.sin(a + y * 0.2) * 11, 5.6, 3.6, 4.4, Math.PI / 2 - a - y * 0.2, 0, r.pick(['#9a98ae', '#88869c', '#aaa8bc'])); }
  const deep = new THREE.Mesh(new THREE.CircleGeometry(10, 16).rotateX(-Math.PI / 2), mat.dark());
  k.add(deep, wx, 7, wz);
  for (const s of [-1, 1]) k.box(mat.wood(), 2.6, 32, 2.6, wx + s * 12, 6, wz);
  k.box(mat.wood(), 31, 3, 3, wx, 37, wz);
  for (const s of [-1, 1]) k.box(mat.wood(), 34, 1.6, 11, wx, 39, wz + s * 4).rotation.x = s * 0.55;
  const glow = new THREE.Mesh(new THREE.CircleGeometry(9.4, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color('#7af0d0').multiplyScalar(1.3), transparent: true, opacity: 0.75 }));
  k.add(glow, wx, 9.6, wz);
  k.lamp(wx, 18, wz + 9, '#7af0d0');

  // ---- panni stesi da una casa all'altra, manifesti, lanterne ----
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  bunting(k, v(-140, 60, edge + 8), v(-50, 52, edge + 8), 7); bunting(k, v(44, 54, edge + 9), v(144, 60, edge + 9), 8);
  ['#f3ead8', '#8fb7d6', '#d98f86', '#f3ead8', '#b8a4d0', '#e9d9a8'].forEach((c, i) => { k.box(cloth(c), 8, i % 2 ? 11 : 8, 0.5, -138 + i * 10, i % 2 ? 33 : 36, edge + 11); });
  k.box(mat.wood(), 66, 0.6, 0.6, -113, 44, edge + 11);
  const bill = paint.wantedBill();
  for (const [x, y, tilt] of [[-12 + 30, 17, 0.06], [74, 18, -0.08], [-128, 16, 0.05]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(9, 12), new THREE.MeshLambertMaterial({ map: pixelTexture(bill) })); m.rotation.z = tilt; k.add(m, x, y, edge + 6); }
  k.box(mat.wood(), 2.4, 34, 2.4, 118, 0, 6); k.lantern(118, 30, 8);
  for (const s of [-1, 1]) { k.wall(s * (SIDE + 16), BACK, s * (SIDE + 16), 26, 26, 8); for (let i = 0; i < 3; i++) k.barrel(s * (SIDE + 6), 30 + i * 11, 0.9); }
  k.wall(-240, front + 44, -28, front + 44, 8, 8); k.wall(28, front + 44, 240, front + 44, 8, 8);
  k.haze('mist', [[-130, 14, edge + 20, 220, 40], [130, 14, edge + 26, 220, 40], [0, 50, edge - 80, 420, 80]], 0.3, '#8a9ad8');
  k.chest(worldX(chest.x), worldZ(chest.y));
  k.slabs(place('vicoli').finds); k.trial(place('vicoli').trial!);
  return k.finish({ pitch: 0.42, aim: 24 }, (time) => { glow.material.opacity = 0.6 + Math.sin(time * 1.7) * 0.2; });
}

const TUFF = ['#8a5a4c', '#7a4e44', '#9a6858', '#6a423c'];

export function buildSantuario(): Scenery {
  const k = new Kit(83), { r } = k, { chest, exit } = place('santuario'), mx = worldX(MIRROR.x), mz = worldZ(MIRROR.y), gx = worldX(exit!.x);
  k.nearFrom = 30;
  k.ground(paint.cobbles(83, 26, [['#8a5e50', '#a87a66', '#583a34'], ['#7e5448', '#9a6e5c', '#4e322e'], ['#94685a', '#b28472', '#5e4038']], [['#b88e6e', '#d6ae8a', '#7c5a48'], ['#ac8264', '#cca27e', '#745242']], ['#3a2422', '#442c28', '#2e1c1c'], (x, y) => Math.min(Math.abs(Math.hypot(x - 144, (y - 88) * 1.2) - 46) - 5, y < 60 ? Math.abs(x - 144) - 13 : 9)), '#2e1c1c');
  k.box(mat.dark(), 900, 320, 2, 0, -2, edge - 90);

  // ---- la parete della domus: false porte, corna in rilievo, spirali d'ocra ----
  const gap = (x: number, y: number) => Math.abs(x - gx) < 17 && y < 34;
  k.cave(-240, edge - 14, 240, edge - 14, 130, 20, TUFF, gap);
  for (const s of [-1, 1]) k.cave(s * (SIDE + 28), edge, s * (SIDE + 58), front + 6, 74, 21, TUFF);
  const carved = new THREE.MeshLambertMaterial({ map: mat.stone().map, color: '#c08a74', flatShading: true });
  for (const x of [-98, -48, 48]) {
    k.box(carved, 30, 40, 6, x, 0, edge + 1); k.box(mat.dark(), 15, 25, 1, x, 0, edge + 4.4);
    k.box(carved, 36, 5, 9, x, 40, edge + 2);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const horn = k.box(carved, 6.4 - i, 5.4, 3, x + s * (4 + i * 3.2), 48 + i * i * 0.8, edge + 3); horn.rotation.z = -s * (1.1 - i * 0.24); }
  }
  const band = (x: number, y: number, z: number, w: number, seed: number, yaw = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 17), new THREE.MeshLambertMaterial({ map: pixelTexture(paint.ochre(seed, w * 2, 34)), alphaTest: 0.5 })); m.rotation.y = yaw; k.add(m, x, y, z); };
  k.box(carved, 70, 22, 6, 0, 46, edge + 1); band(0, 57, edge + 4.4, 68, 3);
  for (const x of [-73, 73]) { k.box(carved, 15, 44, 7, x, 0, edge + 1); }

  // ---- il muro delle maschere ----
  for (let i = 0; i < 46; i++) { const x = -132 + (i % 23) * 12 + r.between(-2, 2), y = 66 + Math.floor(i / 23) * 17 + r.between(-3, 3); if (Math.abs(x - gx) > 8) hang(k, x, y, edge + 8, r.between(0.9, 1.25), i * 5 + 3).rotation.z = r.between(-0.12, 0.12); }

  // ---- la stele con lo specchio ----
  for (const [w, y] of [[44, 0], [32, 3]]) k.box(carved, w, 3, w * 0.62, mx, y, mz);
  k.box(carved, 25, 40, 8, mx, 6, mz - 2); k.box(carved, 18, 6, 7.4, mx, 46, mz - 2);
  const carve = (lit: boolean) => k.add(new THREE.Mesh(new THREE.PlaneGeometry(20, 26), lit ? new THREE.MeshBasicMaterial({ map: pixelTexture(paint.spiral()), color: new THREE.Color('#ffcf7a').multiplyScalar(2), alphaTest: 0.5 }) : new THREE.MeshLambertMaterial({ map: pixelTexture(paint.spiral()), color: '#4a2e28', alphaTest: 0.5 })), mx, 28, mz + 2.4);
  k.props.spenta = carve(false);
  k.props.canto = carve(true);
  k.props.canto.visible = false;

  // ---- pilastri scolpiti e bracieri ----
  COLUMNS.forEach((c, i) => {
    const x = worldX(c.x), z = worldZ(c.y);
    if (z > 30) { k.box(carved, 15, 15, 15, x, 0, z); k.box(carved, 17, 2.4, 17, x, 15, z); return; }
    k.box(carved, 17, 5, 17, x, 0, z); k.box(carved, 12, 66, 12, x, 5, z); k.box(carved, 17, 5, 17, x, 70, z);
    band(x, 34, z + 6.3, 17, 7 + i);
  });
  for (const [x, z] of [[-34, edge + 16], [34, edge + 16]]) { k.lathe(mat.iron(), [[4, 0], [1.4, 2], [1.4, 13], [6, 17], [6, 19], [0, 18]], x, 0, z, 10); k.fires.push([x, 18, z, 0.8]); k.lamp(x, 30, z + 6, '#ff9a4a'); }
  k.lamp(100, 26, -20, '#ffb06a');

  // ---- il muro che non c'è: dietro si vede la scala ----
  const veil = k.props.velo = k.add(new THREE.Group(), 0, 0, 0);
  for (let i = 0; i < 26; i++) k.rock(gx - 17 + (i % 6) * 7 + r.between(-2, 2), edge - 8 + r.between(-2, 2), r.between(8, 11), Math.floor(i / 6) * 8, TUFF, veil);
  k.box(mat.dark(), 40, 46, 2, gx, 0, edge - 44);
  for (let i = 0; i < 7; i++) k.box(carved, 30, 2.6 * (i + 1), 5, gx, 0, edge - 6 - i * 5);
  for (const [x, z] of [[-112, 20], [112, 36], [-70, 70], [84, 66], [-120, -44]]) k.rock(x, z, r.between(3, 5), 0, TUFF);
  for (const [x, z] of [[-124, -22], [-118, -12], [124, 6]]) k.jar(x, z, 1);
  for (let x = -220; x < 230; x += 34) if (Math.abs(x) > 30) k.rock(x, front + 46, r.between(8, 13), -3, TUFF);
  k.haze('beam', [[gx, 60, edge + 26, 30, 150], [0, 80, -50, 44, 200]], 0.12, '#ffd8a0');
  k.haze('mist', [[-130, 10, 0, 200, 34], [130, 10, 10, 200, 34]], 0.22, '#d89a80');
  k.chest(worldX(chest.x), worldZ(chest.y));
  k.slabs(place('santuario').finds);
  return k.finish({ pitch: 0.4, aim: 25 });
}
